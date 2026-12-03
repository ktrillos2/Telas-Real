"use server"

import { sendOrderEmail } from "@/lib/email-notifications";
import { v4 as uuidv4 } from 'uuid';
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { quoteCartShipping } from "@/lib/coordinadora/server-quote";
import { ACTIVE_PROMOTION_QUERY, calculatePromotionDiscount } from "@/lib/promotions";
import { calculateVolumeDiscount, combineWithPromotion } from "@/lib/volume-pricing";
import { getVolumePricing } from "@/lib/volume-pricing-server";
import { isUnitProduct } from "@/lib/utils";
import { after } from "next/server";
import { sendOrderWhatsAppOnce, type OrderWhatsAppKind } from "@/lib/whatsapp/order-notifications";
import { deductInventoryOnce } from "@/lib/inventory";
import { claimOrderFlag, releaseOrderFlag } from "@/lib/order-flags";
import { sendOpenAIConversionOnce } from "@/lib/openai-ads";
import { readGaIdentity, sendGA4PurchaseOnce, sendGA4RefundOnce, isGA4ServerPurchaseEnabled } from "@/lib/ga4";

const client = createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token: process.env.SANITY_API_TOKEN,
});

// WhatsApp del pedido después de responder: after() mantiene viva la función hasta terminar
// (sin esto, en Vercel el envío podía cortarse). El envío es único por pedido y tipo.
function queueOrderWhatsApp(orderId: string, kind: OrderWhatsAppKind) {
    after(() =>
        sendOrderWhatsAppOnce(orderId, kind).catch((e) => console.warn(`[order] WhatsApp ${kind} error:`, e))
    );
}

type CartProduct = { _id: string; slug?: string; stockStatus?: string; stock_status?: string };
const cleanDocId = (id: unknown) => String(id ?? '').replace(/^drafts\./, '');

/** Productos de Sanity (publicados, sin caché) que corresponden a los ítems del carrito. */
async function lookupCartProducts(items: any[]): Promise<CartProduct[]> {
    const ids = Array.from(new Set(items.map((i) => cleanDocId(i.id)).filter(Boolean)));
    const slugs = Array.from(new Set(items.map((i) => String(i.slug ?? '')).filter(Boolean)));
    if (ids.length === 0 && slugs.length === 0) return [];
    try {
        return await client.fetch(
            `*[_type == "product" && !(_id in path("drafts.**")) && (_id in $ids || slug.current in $slugs)]{ _id, "slug": slug.current, stockStatus, stock_status }`,
            { ids, slugs }
        );
    } catch (err) {
        // Si Sanity no responde no se bloquea la venta: se registra y se continúa
        console.warn('[createOrder] No se pudo consultar los productos del carrito:', err);
        return [];
    }
}

// Primero por id (color exacto de la tela); el slug puede ser el de la ficha agrupada
const productForItem = (item: any, products: CartProduct[]) =>
    products.find((p) => p._id === cleanDocId(item.id)) || products.find((p) => item.slug && p.slug === item.slug);

/** Productos del carrito marcados como agotados en Sanity. */
function findSoldOutItems(items: any[], products: CartProduct[]): Array<{ cartKey: string; name: string }> {
    const isOut = (p: CartProduct) => [p.stockStatus, p.stock_status].some((s) => String(s || '').toLowerCase() === 'outofstock');
    return items
        .map((item) => {
            const product = productForItem(item, products);
            return product && isOut(product) ? { cartKey: String(item.uniqueId ?? item.id ?? item.slug), name: String(item.name || product.slug) } : null;
        })
        .filter((x): x is { cartKey: string; name: string } => Boolean(x));
}

/** "https://cdn.sanity.io/images/<p>/<d>/<hash>-1257x894.jpg?..." → "image-<hash>-1257x894-jpg" */
function sanityAssetRef(url: unknown): string | null {
    const m = String(url || '').match(/cdn\.sanity\.io\/images\/[^/]+\/[^/]+\/([a-f0-9]+-\d+x\d+)\.([a-z0-9]+)/i);
    return m ? `image-${m[1]}-${m[2].toLowerCase()}` : null;
}

/**
 * Diseños sublimados del carrito que ya no están disponibles (desactivados o borrados en el admin).
 * El carrito vive en el navegador y puede tener diseños elegidos hace semanas.
 */
async function findInactiveDesignItems(items: any[]): Promise<Array<{ cartKey: string; name: string }>> {
    const withDesign = items
        .filter((item) => !item.isCustom && item.designUrl)
        .map((item) => ({ item, ref: sanityAssetRef(item.designUrl) }))
        .filter((x): x is { item: any; ref: string } => Boolean(x.ref));
    if (withDesign.length === 0) return [];
    try {
        const refs = Array.from(new Set(withDesign.map((x) => x.ref)));
        const activeRefs: string[] = await client.fetch(
            `*[_type == "imagenSublimada" && !(_id in path("drafts.**")) && isActive != false && image.asset._ref in $refs].image.asset._ref`,
            { refs }
        );
        const active = new Set(activeRefs || []);
        return withDesign
            .filter((x) => !active.has(x.ref))
            .map(({ item }) => ({
                cartKey: String(item.uniqueId ?? item.id ?? item.slug),
                name: `${String(item.designName || 'diseño').replace(/\.(jpe?g|png|webp)$/i, '')} (${String(item.name || '').split(' X Metros')[0]})`,
            }));
    } catch (err) {
        // Si Sanity no responde no se bloquea la venta
        console.warn('[createOrder] No se pudo validar los diseños del carrito:', err);
        return [];
    }
}

// Al confirmarse el pago (una sola vez por pedido), después de responder: descuento de inventario
// y conversión de compra para OpenAI Ads desde el servidor
function queueInventoryDeduction(orderId: string) {
    after(() =>
        deductInventoryOnce(orderId).catch((e) => console.warn('[order] Error descontando inventario:', e))
    );
    after(() =>
        sendOpenAIConversionOnce(orderId).catch((e) => console.warn('[order] Error con la conversión de OpenAI Ads:', e))
    );
    // Compra en GA4 desde el servidor: una vez por pedido real (pagado o contraentrega confirmado)
    after(() =>
        sendGA4PurchaseOnce(orderId).catch((e) => console.warn('[order] Error enviando la compra a GA4:', e))
    );
}

/** Pago confirmado: WhatsApp de confirmación + descuento de inventario. */
function queuePaymentConfirmed(orderId: string) {
    queueOrderWhatsApp(orderId, 'confirmation');
    queueInventoryDeduction(orderId);
}

export async function createOrder(
    formData: any, 
    items: any[], 
    paymentMethod: string = "wompi", 
    shouldCreateAccount: boolean = false,
    existingOrderId?: string | null
) {
    try {
        // Prevenir compra de productos de demostración no aptos para la venta
        const hasDemoItems = items.some((it: any) => 
            it.id === 'satin-colores-prueba' || 
            it.slug === 'satin-colores-prueba' || 
            (it.name && /demo/i.test(it.name))
        );
        if (hasDemoItems) {
            return { success: false, error: 'Uno o más productos en el carrito son solo de demostración y no están disponibles para la compra.' };
        }

        // El carrito vive en el navegador: un producto puede haberse agotado después de agregarlo.
        // Se valida contra Sanity (versión publicada, sin caché) antes de crear el pedido.
        const cartProducts = await lookupCartProducts(items);
        const soldOut = findSoldOutItems(items, cartProducts);
        if (soldOut.length > 0) {
            return {
                success: false,
                soldOutItems: soldOut.map((p) => p.cartKey),
                error: `${soldOut.length === 1 ? 'Este producto se agotó' : 'Estos productos se agotaron'}: ${soldOut.map((p) => p.name).join(', ')}. Quítalo${soldOut.length === 1 ? '' : 's'} del carrito para continuar con tu compra.`,
            };
        }

        // Diseños sublimados que se desactivaron después de agregarlos al carrito
        const inactiveDesigns = await findInactiveDesignItems(items);
        if (inactiveDesigns.length > 0) {
            const one = inactiveDesigns.length === 1;
            return {
                success: false,
                soldOutItems: inactiveDesigns.map((p) => p.cartKey),
                error: `${one ? 'Este diseño ya no está disponible' : 'Estos diseños ya no están disponibles'}: ${inactiveDesigns.map((p) => p.name).join(', ')}. ${one ? 'Lo quitamos' : 'Los quitamos'} del carrito; elige otro diseño para continuar con tu compra.`,
            };
        }

        const session = await getServerSession(authOptions);
        let userId = (session?.user as any)?.id;

        // Ensure user exists or create one if guest
        if (!userId && formData.email) {
            // Check if user already exists
            const existingUser = await client.fetch(`*[_type == "user" && email == $email][0]`, { email: formData.email });

            if (existingUser) {
                userId = existingUser._id;
            } else {
                // Create new user
                const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
                const bcrypt = require('bcrypt');
                const hashedPassword = await bcrypt.hash(tempPassword, 10);

                const newUser = await client.create({
                    _type: 'user',
                    name: `${formData.firstName} ${formData.lastName}`,
                    email: formData.email,
                    password: hashedPassword,
                    role: 'user',
                    forcePasswordChange: true,
                    billingAddress: {
                        firstName: formData.firstName,
                        lastName: formData.lastName,
                        company: formData.company,
                        address: formData.address,
                        apartment: formData.apartment,
                        city: formData.city,
                        region: formData.region,
                        zipCode: formData.zipCode,
                        phone: formData.phone,
                        email: formData.email,
                        documentId: formData.documentId
                    },
                    shippingAddress: {
                        firstName: formData.firstName,
                        lastName: formData.lastName,
                        company: formData.company,
                        address: formData.address,
                        apartment: formData.apartment,
                        city: formData.city,
                        region: formData.region,
                        zipCode: formData.zipCode,
                    }
                });
                userId = newUser._id;

                // Send Welcome Email
                try {
                    const { sendWelcomeEmail } = await import("@/lib/email-notifications");
                    await sendWelcomeEmail({ email: formData.email, name: `${formData.firstName} ${formData.lastName}` }, tempPassword);
                } catch (e) {
                    console.error("Failed to send welcome email:", e);
                }
            }
        }

        // Check if an existing pending/cancelled draft order already exists to prevent duplicate order creation
        let existingPendingOrder: any = null;

        if (existingOrderId) {
            const cleanId = String(existingOrderId).trim().replace(/^drafts\./, '');
            existingPendingOrder = await client.fetch(
                `*[_type == "order" && status in ["pending", "cancelled"] && (_id == $cleanId || orderNumber == $cleanId)][0]`,
                { cleanId }
            );
        }

        if (!existingPendingOrder && formData.email) {
            const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
            const cleanEmail = formData.email.trim().toLowerCase();
            const cleanPhone = (formData.phone || '').replace(/\D/g, '');
            existingPendingOrder = await client.fetch(
                `*[_type == "order" && status in ["pending", "cancelled"] && _createdAt > $fourHoursAgo && (
                    (defined(email) && lower(email) == $cleanEmail) ||
                    (defined(shippingAddress.email) && lower(shippingAddress.email) == $cleanEmail) ||
                    ($cleanPhone != "" && defined(shippingAddress.phone) && shippingAddress.phone match $cleanPhone)
                )] | order(_createdAt desc)[0]`,
                { cleanEmail, cleanPhone, fourHoursAgo }
            );
        }

        let orderNumber = existingPendingOrder?.orderNumber;

        if (!orderNumber) {
            // Query for the latest orders to determine the next order number, ignoring corrupted ones
            const recentOrdersQuery = `*[_type == "order"] | order(_createdAt desc)[0...50] { orderNumber }`;
            const recentOrders = await client.fetch(recentOrdersQuery);

            let nextNumber = 10001;
            if (recentOrders && recentOrders.length > 0) {
                for (const order of recentOrders) {
                    if (order.orderNumber) {
                        const numericPart = order.orderNumber.match(/\d+/);
                        if (numericPart) {
                            const parsed = parseInt(numericPart[0], 10);
                            // Asegurar que sea de longitud 5 (entre 10000 y 99999)
                            if (parsed >= 10000 && parsed <= 99999) {
                                nextNumber = Math.max(10001, parsed + 1);
                                break;
                            }
                        }
                    }
                }
            }
            orderNumber = String(nextNumber);
        }

        // Check for Beneficio Event
        let obsequio = undefined;
        try {
            const benefitConfig = await client.fetch(`*[_type == "benefitEvent"][0]`);
            if (benefitConfig && benefitConfig.isActive) {
                const now = new Date();
                const end = benefitConfig.endDate ? new Date(benefitConfig.endDate) : null;
                if (!end || now <= end) {
                    const orderTotal = items.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
                    let eligibleQuantity = 0;
                    if (orderTotal >= 250000) {
                        eligibleQuantity = 3;
                    } else if (orderTotal >= 100000 && orderTotal < 250000) {
                        eligibleQuantity = 1;
                    }

                    if (eligibleQuantity > 0) {
                        const pastPromoOrder = await client.fetch(`*[_type == "order" && email == $email && defined(obsequio) && status != "cancelled"][0]`, { email: formData.email });
                        if (!pastPromoOrder) {
                            let availableProducts = benefitConfig.liquidationProducts || [];
                            
                            if (benefitConfig.liquidationCategories && benefitConfig.liquidationCategories.length > 0) {
                                const categoryRefs = benefitConfig.liquidationCategories.map((c: any) => c._ref);
                                const productsFromCategories = await client.fetch(`*[_type == "product" && references($categoryRefs)]`, { categoryRefs });
                                const formattedProducts = productsFromCategories.map((p: any) => ({ _ref: p._id }));
                                availableProducts = [...availableProducts, ...formattedProducts];
                            }

                            if (availableProducts.length > 0) {
                                const randomRef = availableProducts[Math.floor(Math.random() * availableProducts.length)];
                                obsequio = {
                                    product: { _type: 'reference', _ref: randomRef._ref },
                                    quantity: eligibleQuantity
                                };
                            }
                        }
                    }
                }
            }
        } catch (error) {
            console.error("Error checking benefit config", error);
        }

        const isPickup = formData.deliveryMethod === 'pickup';
        const itemsSubtotal = items.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
        let serverShippingCost = 0;
        let shippingQuoteData: any = null;

        if (!isPickup && formData.daneCode) {
            try {
                shippingQuoteData = await quoteCartShipping({
                    destinationDane: String(formData.daneCode),
                    items: items.map((i: any) => ({
                        productId: String(i.id || i._id || ''),
                        slug: i.slug,
                        quantity: Number(i.quantity) || 1
                    }))
                });
                if (shippingQuoteData && typeof shippingQuoteData.amount === 'number') {
                    serverShippingCost = Math.round(shippingQuoteData.amount);
                }
            } catch (err: any) {
                console.warn("[createOrder] Aviso: No se obtuvo cotización server-side automática de Coordinadora:", err.message);
            }
        }

        // Promoción por metros / kg (eventSettings): mismo cálculo que el carrito y el checkout (lib/promotions.ts)
        let promoDiscount = 0;
        try {
            const promotionSettings = await client.fetch(ACTIVE_PROMOTION_QUERY);
            promoDiscount = Math.min(calculatePromotionDiscount(items, promotionSettings).discount, itemsSubtotal);
        } catch (err) {
            console.error("[createOrder] Error leyendo la promoción activa:", err);
            return { success: false, error: "No pudimos validar la promoción activa. Intenta nuevamente en unos segundos." };
        }

        // Precio por volumen (lista PRECIOS WEB): kilos = metros ÷ rendimiento por referencia; mismo cálculo que el carrito
        let volumeDiscount = 0;
        try {
            const { rows: priceRows, settings: volumeSettings } = await getVolumePricing({ fresh: true });
            const volume = calculateVolumeDiscount(
                items.map((i: any) => ({ id: i.id, name: i.name, slug: i.slug, price: Number(i.price) || 0, quantity: Number(i.quantity) || 0, isUnit: isUnitProduct(i), isRoll: i.isRoll === true })),
                priceRows,
                volumeSettings
            );
            const combined = combineWithPromotion(promoDiscount, volume.discount, volumeSettings);
            promoDiscount = combined.promo;
            volumeDiscount = Math.min(combined.volume, Math.max(0, itemsSubtotal - promoDiscount));
        } catch (err) {
            console.warn("[createOrder] No se pudo calcular el precio por volumen:", err);
        }

        // Cupón de descuento: se vuelve a validar en el servidor (vigencia, activo y productos que aplican)
        let couponCode: string | undefined;
        let couponDiscount = 0;
        if (formData.couponCode) {
            const { evaluateCoupon } = await import("@/lib/coupons");
            const couponResult = await evaluateCoupon(formData.couponCode, items, new Date(), {
                paymentMethod,
                // "Solo primera compra" / "Una vez por cliente": se reconoce al cliente por correo, celular o documento
                customer: { email: formData.email, phone: formData.phone, documentId: formData.documentId, excludeOrderNumber: orderNumber },
            });
            if (!couponResult.ok) {
                return {
                    success: false,
                    error: `El cupón ${couponResult.code} ya no se puede aplicar: ${couponResult.error} Quítalo del carrito para continuar.`
                };
            }
            couponCode = couponResult.code;
            couponDiscount = Math.min(couponResult.discount, itemsSubtotal);
        }

        // El valor del envío funciona como cotizadora aproximada y NO se agrega al costo total a pagar del pedido
        const finalOrderTotal = Math.max(0, itemsSubtotal - promoDiscount - volumeDiscount - couponDiscount);

        if (paymentMethod === 'cod') {
            if (isPickup) {
                return {
                    success: false,
                    error: "Los pedidos con retiro en tienda física únicamente pueden ser pagados en línea a través de Wompi."
                };
            }
            const { getStoreSettings } = await import("@/lib/store-settings-server");
            const { codMin: MIN_COD, codMax: MAX_COD } = await getStoreSettings({ fresh: true });
            if (finalOrderTotal < MIN_COD || finalOrderTotal > MAX_COD) {
                return {
                    success: false,
                    error: `El pago contraentrega solo está disponible para pedidos entre $${MIN_COD.toLocaleString('es-CO')} y $${MAX_COD.toLocaleString('es-CO')} COP.`
                };
            }
        }

        const orderStatus = paymentMethod === 'cod' ? 'processing' : 'pending';

        // Cookies de Google Analytics de esta visita: la compra se atribuye al mismo usuario y sesión
        const gaIdentity = await readGaIdentity();

        const orderDoc = {
            _type: 'order',
            ...gaIdentity,
            // true = la compra se envía a GA4 desde el servidor (el navegador ya no la manda: sin duplicados)
            ga4Server: isGA4ServerPurchaseEnabled(),
            orderNumber,
            date: new Date().toISOString(),
            status: orderStatus,
            paymentMethod: paymentMethod,
            deliveryMethod: isPickup ? 'pickup' : 'shipping',
            carrier: isPickup ? 'Recoger en Tienda (Bogotá Calle 12 # 38-65)' : 'Coordinadora Mercantil',
            email: formData.email, // Added root email field per schema
            total: finalOrderTotal,
            couponCode,
            couponDiscount: couponDiscount > 0 ? couponDiscount : undefined,
            promoDiscount: promoDiscount > 0 ? promoDiscount : undefined,
            volumeDiscount: volumeDiscount > 0 ? volumeDiscount : undefined,
            shippingProvider: isPickup ? 'pickup' : (shippingQuoteData ? 'coordinadora' : undefined),
            shippingCost: isPickup ? 0 : (serverShippingCost > 0 ? serverShippingCost : undefined), // Guardado como referencia informativa del flete estimado
            shippingEstimatedDays: isPickup ? undefined : shippingQuoteData?.estimatedBusinessDays,
            shippingOriginDane: isPickup ? undefined : (shippingQuoteData ? (process.env.COORDINADORA_ORIGEN_DANE || '11001000') : undefined),
            shippingDestinationDane: isPickup ? undefined : (formData.daneCode || undefined),
            shippingQuoteId: isPickup ? undefined : shippingQuoteData?.providerQuoteId,
            shippingQuotedAt: isPickup ? undefined : (shippingQuoteData ? new Date().toISOString() : undefined),
            user: userId ? { _type: 'reference', _ref: userId } : undefined,
            items: items.map((item: any) => {
                const linked = productForItem(item, cartProducts);
                return {
                _key: uuidv4(),
                name: item.name,
                // Vínculo al producto (débil: no impide borrarlo) para descontar inventario al pagar
                product: linked ? { _type: 'reference', _ref: linked._id, _weak: true } : undefined,
                quantity: item.quantity,
                price: item.price,
                image: item.image,
                productSlug: item.slug || undefined,
                designName: item.designName || (item.isCustom ? 'Diseño Personalizado' : undefined), 
                isCustom: !!item.isCustom,
                customDesignUrl: item.isCustom ? (item.designUrl || item.customDesignUrl) : undefined
                };
            }),
            obsequio,
            shippingAddress: {
                fullName: `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || formData.fullName || 'Cliente',
                documentId: String(formData.documentId || formData.cedula || formData.nit || existingPendingOrder?.shippingAddress?.documentId || '').trim(),
                company: formData.company || '',
                country: 'Colombia', 
                address: isPickup ? 'Calle 12 # 38-65 Telas Real' : (formData.address || ''),
                apartment: isPickup ? (formData.pickupAuthorizedPerson ? `Autorizado: ${formData.pickupAuthorizedPerson}` : 'Recoger en Tienda') : (formData.apartment || ''),
                department: isPickup ? 'Cundinamarca' : (formData.region || formData.department || 'Cundinamarca'), 
                city: isPickup ? 'Bogotá' : (formData.city || 'Bogotá'),
                daneCode: isPickup ? '11001000' : (formData.daneCode || ''),
                zipCode: isPickup ? '111611' : (formData.zipCode || ''),
                phone: formData.phone || ''
            },
            notes: formData.notes || formData.pickupAuthorizedPerson || undefined
        };

        let createdOrder: any = null;

        // If existing pending draft order exists, reuse and patch it
        if (existingPendingOrder) {
            const canonicalId = existingPendingOrder._id.replace(/^drafts\./, '');
            let reusePatch = client.patch(canonicalId).set({
                ...orderDoc,
                orderNumber: existingPendingOrder.orderNumber || orderNumber
            });
            // Si el intento anterior llevaba cupón y este no, se elimina para que no quede un descuento viejo
            if (!couponCode) reusePatch = reusePatch.unset(['couponCode', 'couponDiscount']);
            // Igual con la promoción: si ya no aplica, no debe quedar el descuento del intento anterior
            if (promoDiscount <= 0) reusePatch = reusePatch.unset(['promoDiscount']);
            if (volumeDiscount <= 0) reusePatch = reusePatch.unset(['volumeDiscount']);
            await reusePatch.commit();
            createdOrder = { _id: canonicalId, orderNumber: existingPendingOrder.orderNumber || orderNumber };
            try {
                await client.delete(`drafts.${canonicalId}`).catch(() => {});
            } catch (e) {}
        } else {
            createdOrder = await client.create(orderDoc);
        }

        // If order was confirmed (e.g. COD), cancel any older orphan pending draft orders of this customer from last 24h
        if (orderStatus === 'processing') {
            const customerEmail = (formData.email || '').trim().toLowerCase();
            const customerPhone = (formData.phone || '').replace(/\D/g, '');
            if (customerEmail || customerPhone) {
                try {
                    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
                    const orphanOrders = await client.fetch(
                        `*[_type == "order" && status == "pending" && _id != $currentId && !(_id in path("drafts.**")) && _createdAt > $oneDayAgo && (
                            (defined(email) && lower(email) == $customerEmail) ||
                            (defined(shippingAddress.email) && lower(shippingAddress.email) == $customerEmail) ||
                            (defined(shippingAddress.phone) && shippingAddress.phone match $customerPhone)
                        )]{ _id, orderNumber }`,
                        { currentId: createdOrder._id, customerEmail, customerPhone, oneDayAgo }
                    );
                    for (const orphan of orphanOrders) {
                        const orphanCanonicalId = orphan._id.replace(/^drafts\./, '');
                        console.log(`[createOrder] Auto-cancelling older orphan draft order ${orphanCanonicalId} (#${orphan.orderNumber}) because order #${createdOrder.orderNumber || createdOrder._id} was confirmed`);
                        await client.patch(orphanCanonicalId).set({
                            status: 'cancelled',
                            abandonedSkipReason: `Completado en pedido #${createdOrder.orderNumber || createdOrder._id}`,
                            abandonedEmailSent: true,
                            abandonedSmsSent: true
                        }).commit().catch(console.error);
                        await client.delete(`drafts.${orphanCanonicalId}`).catch(() => {});
                    }
                } catch (orphanErr) {
                    console.warn('[createOrder] Warning auto-cancelling older orphan drafts:', orphanErr);
                }
            }
        }

        // Update User Address if Authenticated and missing
        if (userId && session) {
            try {
                await client.patch(userId).set({
                    billingAddress: {
                        firstName: formData.firstName,
                        lastName: formData.lastName,
                        company: formData.company,
                        address: formData.address,
                        apartment: formData.apartment || "",
                        city: formData.city,
                        region: formData.region,
                        zipCode: formData.zipCode || "",
                        phone: formData.phone,
                        email: formData.email,
                        documentId: formData.documentId
                    }
                }).commit();
            } catch (patchError) {
                console.error("Failed to auto-save user address:", patchError);
            }
        }

        // Send Pending Order Email
        const emailOrder = {
            id: orderNumber || createdOrder.orderNumber || createdOrder._id,
            orderNumber: orderNumber,
            number: orderNumber,
            status: 'pending',
            date_created: orderDoc.date,
            total: orderDoc.total.toString(),
            currency: 'COP',
            documentId: orderDoc.shippingAddress.documentId || formData.documentId || formData.cedula || formData.nit || '',
            billing: {
                first_name: formData.firstName,
                last_name: formData.lastName,
                email: formData.email,
                phone: formData.phone,
                documentId: orderDoc.shippingAddress.documentId || formData.documentId || formData.cedula || formData.nit || '',
                document_id: orderDoc.shippingAddress.documentId || formData.documentId || formData.cedula || formData.nit || '',
                address_1: formData.address,
                city: formData.city,
                state: formData.region,
                postcode: formData.zipCode,
                country: 'CO'
            },
            shipping: orderDoc.shippingAddress,
            shippingAddress: orderDoc.shippingAddress,
            line_items: orderDoc.items.map(item => ({
                name: `${item.name}${item.designName ? ` (${item.designName})` : ''}`,
                quantity: item.quantity,
                price: item.price,
                total: (item.price * item.quantity).toString(),
                image: item.image,
                productSlug: item.productSlug
            })),
            payment_method: paymentMethod,
            payment_method_title: paymentMethod === 'cod' ? (isPickup ? 'Pago en Tienda' : 'Contraentrega') : 'Wompi',
            deliveryMethod: orderDoc.deliveryMethod,
            carrier: orderDoc.carrier,
            shippingCost: orderDoc.shippingCost
        };

        // Aviso de pedido recibido una sola vez por pedido (al reintentar el pago con Wompi se reutiliza
        // el mismo pedido y antes se repetía el correo)
        if (await claimOrderFlag(createdOrder._id, 'receivedEmailSent')) {
            try {
                const receivedResult: any = await sendOrderEmail(emailOrder as any, 'pending');
                if (!receivedResult?.success) await releaseOrderFlag(createdOrder._id, 'receivedEmailSent');
            } catch (emailErr) {
                console.error("Failed to send initial email:", emailErr);
                await releaseOrderFlag(createdOrder._id, 'receivedEmailSent');
            }
        }

        // Si es pedido contraentrega (confirmado al crearse), notificar compra por WhatsApp
        if (paymentMethod === 'cod' || orderStatus === 'processing') {
            queuePaymentConfirmed(createdOrder._id);
        }

        // Track purchase internally for Dashboard Metrics
        try {
            const dateString = new Date().toISOString().split('T')[0];
            const existingMetric = await client.fetch(`*[_type == "dailyMetrics" && date == $date][0]`, { date: dateString });
            if (existingMetric) {
                await client.patch(existingMetric._id).inc({ purchases: 1 }).commit();
            } else {
                await client.create({
                    _type: 'dailyMetrics',
                    date: dateString,
                    addsToCart: 0,
                    checkoutsStarted: 0,
                    purchases: 1,
                });
            }
        } catch (metricError) {
            console.error("Failed to track purchase metric:", metricError);
        }

        return { 
            success: true, 
            orderId: createdOrder._id, 
            orderNumber: createdOrder.orderNumber,
            total: finalOrderTotal,
            shippingCost: serverShippingCost,
            shippingQuoteId: shippingQuoteData?.providerQuoteId
        };

    } catch (error) {
        console.error("Error creating order:", error);
        return { success: false, error: "Failed to create order" };
    }
}

export async function updateOrderStatus(
    orderId: string, 
    status: string, 
    wompiDetails?: { 
        transactionId?: string; 
        wompiStatus?: string; 
        paymentMethodType?: string; 
        paymentDate?: string;
    }
) {
    try {
        const cleanOrderId = String(orderId || '').trim();
        const numericMatch = cleanOrderId.match(/\d+/);
        const numericRef = numericMatch ? numericMatch[0] : '';

        const existingOrder: any = await client.fetch(`*[_type == "order" && (
            _id == $cleanOrderId || 
            orderNumber == $cleanOrderId || 
            orderNumber == $numericRef ||
            wompiTransactionId == $cleanOrderId
        )][0]{
            ...,
            obsequio {
                quantity,
                product->{
                    title
                }
            }
        }`, { cleanOrderId, numericRef });

        if (!existingOrder) {
            console.error(`[updateOrderStatus] Order not found for id: ${orderId}`);
            return { success: false, error: "Order not found" };
        }

        const isStatusChange = existingOrder.status !== status;

        // Build complete patch data including Wompi fields
        const patchData: Record<string, any> = {
            status: status
        };

        if (wompiDetails?.transactionId) {
            patchData.wompiTransactionId = wompiDetails.transactionId;
        }
        if (wompiDetails?.wompiStatus) {
            patchData.wompiStatus = wompiDetails.wompiStatus;
        } else if (status === 'paid' && !existingOrder.wompiStatus) {
            patchData.wompiStatus = 'APPROVED';
        }

        if (wompiDetails?.paymentMethodType) {
            patchData.wompiPaymentMethodType = wompiDetails.paymentMethodType;
        }
        if (status === 'paid' && !existingOrder.paymentDate) {
            patchData.paymentDate = wompiDetails?.paymentDate || new Date().toISOString();
        }

        const canonicalId = existingOrder._id.replace(/^drafts\./, '');

        // Commit updates to Sanity canonical document
        await client.patch(canonicalId).set(patchData).commit();

        // Pedido cancelado que ya se había contado como compra en GA4: se registra el reembolso
        if (status === 'cancelled' && existingOrder.ga4PurchaseSent) {
            after(() => sendGA4RefundOnce(canonicalId).catch((e) => console.warn('[order] Error enviando reembolso a GA4:', e)));
        }

        // Delete draft twin if exists
        try {
            await client.delete(`drafts.${canonicalId}`).catch(() => {});
        } catch (e) {}

        // Auto-cancel any older orphan draft orders if status became 'paid' or 'processing'
        if (status === 'paid' || status === 'processing') {
            const customerEmail = (existingOrder.email || existingOrder.shippingAddress?.email || '').trim().toLowerCase();
            const customerPhone = (existingOrder.shippingAddress?.phone || '').replace(/\D/g, '');
            if (customerEmail || customerPhone) {
                try {
                    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
                    const orphanOrders = await client.fetch(
                        `*[_type == "order" && status == "pending" && _id != $canonicalId && !(_id in path("drafts.**")) && _createdAt > $oneDayAgo && (
                            (defined(email) && lower(email) == $customerEmail) ||
                            (defined(shippingAddress.email) && lower(shippingAddress.email) == $customerEmail) ||
                            (defined(shippingAddress.phone) && shippingAddress.phone match $customerPhone)
                        )]{ _id, orderNumber }`,
                        { canonicalId, customerEmail, customerPhone, oneDayAgo }
                    );
                    for (const orphan of orphanOrders) {
                        const orphanCanonicalId = orphan._id.replace(/^drafts\./, '');
                        console.log(`[updateOrderStatus] Auto-cancelling older orphan draft order ${orphanCanonicalId} (#${orphan.orderNumber}) because order #${existingOrder.orderNumber || canonicalId} is ${status}`);
                        await client.patch(orphanCanonicalId).set({
                            status: 'cancelled',
                            abandonedSkipReason: `Completado en pedido #${existingOrder.orderNumber || canonicalId}`,
                            abandonedEmailSent: true,
                            abandonedSmsSent: true
                        }).commit().catch(console.error);
                        await client.delete(`drafts.${orphanCanonicalId}`).catch(() => {});
                    }
                } catch (orphanErr) {
                    console.warn('[updateOrderStatus] Warning auto-cancelling older orphan drafts:', orphanErr);
                }
            }
        }

        // If status didn't change and wasn't newly paid, check if WhatsApp was pending before skipping
        if (!isStatusChange && (existingOrder.status === 'paid' || existingOrder.status === 'processing')) {
            if (!existingOrder.whatsappConfirmationSent) {
                queueOrderWhatsApp(canonicalId, 'confirmation');
            }
            if (!existingOrder.inventoryDeducted) {
                queueInventoryDeduction(canonicalId);
            }
            console.log(`Order ${orderId} status already ${status}. Patched metadata and skipping duplicate email.`);
            return { success: true };
        }

        // If status is 'paid' or 'processing', send email
        if (status === 'processing' || status === 'paid') {
            // Use the already fetched order
            const order = existingOrder;

            if (order) {
                const emailOrder = {
                    id: order.orderNumber || order._id,
                    orderNumber: order.orderNumber,
                    number: order.orderNumber,
                    date_created: order.date,
                    total: order.total,
                    payment_method: order.paymentMethod || 'wompi',
                    payment_method_title: order.paymentMethod === 'cod' ? ((order.deliveryMethod === 'pickup' || order.shippingProvider === 'pickup') ? 'Pago en Tienda' : 'Contraentrega') : 'Wompi',
                    deliveryMethod: order.deliveryMethod || (order.shippingProvider === 'pickup' ? 'pickup' : 'shipping'),
                    carrier: order.carrier,
                    shippingCost: order.shippingCost,
                    documentId: order.shippingAddress?.documentId || order.documentId || '',
                    shippingAddress: order.shippingAddress,
                    billing: {
                        first_name: order.shippingAddress?.fullName?.split(' ')[0] || "Cliente",
                        last_name: order.shippingAddress?.fullName?.split(' ').slice(1).join(' ') || "",
                        email: order.email || order.shippingAddress?.email, // Prefer root email
                        phone: order.shippingAddress?.phone,
                        documentId: order.shippingAddress?.documentId || order.documentId || '',
                        document_id: order.shippingAddress?.documentId || order.documentId || '',
                        address_1: order.shippingAddress?.address,
                        city: order.shippingAddress?.city,
                        state: order.shippingAddress?.department || "CO",
                        country: 'CO'
                    },
                    line_items: order.items?.map((item: any) => ({
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        total: (item.price * item.quantity).toString(),
                        image: item.image,
                        productSlug: item.productSlug
                    })) || []
                };

                // Correo de compra confirmada UNA sola vez: el webhook de Wompi, la verificación del
                // checkout y la página de confirmación llegan casi a la vez y cada uno lo enviaba
                const emailClaimed = emailOrder.billing.email ? await claimOrderFlag(canonicalId, 'confirmationEmailSent') : null;
                if (emailClaimed) {
                    try {
                        const { sendOrderEmail } = await import("@/lib/email-notifications");
                        const emailResult: any = await sendOrderEmail(emailOrder as any, 'processing'); // Use 'processing' template for now as 'paid' might not exist
                        if (!emailResult?.success) await releaseOrderFlag(canonicalId, 'confirmationEmailSent');
                    } catch (emailErr) {
                        console.error("Failed to send paid email:", emailErr);
                        await releaseOrderFlag(canonicalId, 'confirmationEmailSent');
                    }
                    
                    // Send Gift Email if applicable
                    if (order.obsequio && order.obsequio.product && order.obsequio.product.title) {
                        try {
                            const { sendGiftEmail } = await import("@/lib/email-notifications");
                            await sendGiftEmail(
                                { email: emailOrder.billing.email, name: emailOrder.billing.first_name },
                                { 
                                    productName: order.obsequio.product.title,
                                    quantity: order.obsequio.quantity,
                                    orderId: emailOrder.id
                                }
                            );
                        } catch (err) {
                            console.error("Failed to send gift email:", err);
                        }
                    }
                }

                // 2. Confirmación de compra por WhatsApp y descuento de inventario (cada uno una sola vez)
                if (!order.whatsappConfirmationSent) {
                    queueOrderWhatsApp(canonicalId, 'confirmation');
                }
                if (!order.inventoryDeducted) {
                    queueInventoryDeduction(canonicalId);
                }
            }
        }

        // Si el estado cambia a 'shipped' (Enviado), notificar despacho por WhatsApp
        if (status === 'shipped') {
            queueOrderWhatsApp(canonicalId, 'dispatch');
        }

        // Si el estado cambia a 'delivered' (Entregado / Completado), enviar agradecimiento y encuesta
        if (status === 'delivered') {
            queueOrderWhatsApp(canonicalId, 'survey');
        }

        return { success: true };
    } catch (error) {
        console.error("Error updating order status:", error);
        return { success: false, error: "Failed to update status" };
    }
}

export async function getOrderDetails(orderId: string) {
    try {
        const cleanOrderId = String(orderId || '').trim().replace(/^drafts\./, '');
        const numericMatch = cleanOrderId.match(/\d+/);
        const numericRef = numericMatch ? numericMatch[0] : '';

        const order: any = await client.fetch(`*[_type == "order" && !(_id in path("drafts.**")) && (
            _id == $cleanOrderId || 
            orderNumber == $cleanOrderId || 
            orderNumber == $numericRef ||
            wompiTransactionId == $cleanOrderId
        )][0]`, { cleanOrderId, numericRef });

        if (!order) return null;

        // Map to Confirmation Page expected structure
        return {
            _id: order._id,
            orderNumber: order.orderNumber ? String(order.orderNumber) : String(order._id),
            reference: order.orderNumber ? String(order.orderNumber) : String(order._id),
            email: order.email || order.shippingAddress?.email || '',
            status: order.status,
            total: order.total,
            totalPrice: order.total,
            ga4Server: order.ga4Server === true,
            items: order.items || [],
            shippingAddress: order.shippingAddress,
            deliveryMethod: order.deliveryMethod || (order.shippingProvider === 'pickup' ? 'pickup' : 'shipping'),
            shippingProvider: order.shippingProvider,
            carrier: order.carrier,
            shippingCost: order.shippingCost,
            notes: order.notes,
            wompiTransactionId: order.wompiTransactionId,
            wompiStatus: order.wompiStatus,
            paymentMethod: order.paymentMethod,
            formData: {
                firstName: order.shippingAddress?.fullName?.split(' ')[0] || '',
                lastName: order.shippingAddress?.fullName?.split(' ').slice(1).join(' ') || '',
                email: order.email || order.shippingAddress?.email || '',
                phone: order.shippingAddress?.phone || '',
                address: order.shippingAddress?.address || '',
                city: order.shippingAddress?.city || '',
                region: order.shippingAddress?.department || '',
                documentId: order.shippingAddress?.documentId || '',
                deliveryMethod: order.deliveryMethod || (order.shippingProvider === 'pickup' ? 'pickup' : 'shipping'),
            }
        };
    } catch (error) {
        console.error('Error fetching order details:', error);
        return null;
    }
}

/**
 * Automatically captures and saves draft checkout data when customer inputs email/phone,
 * enabling automated abandoned cart notifications if they leave without paying.
 */
export async function saveDraftCheckout(formData: any, items: any[], existingOrderId?: string | null) {
    if (!formData.email || !formData.email.includes('@') || !items || items.length === 0) {
        return { success: false, error: 'Invalid email or empty items' };
    }

    // Prevenir guardado de carritos con productos de demostración
    const hasDemoItems = items.some((it: any) => 
        it.id === 'satin-colores-prueba' || 
        it.slug === 'satin-colores-prueba' || 
        (it.name && /demo/i.test(it.name))
    );
    if (hasDemoItems) {
        return { success: false, error: 'Producto de demostración no apto para compra' };
    }

    try {
        const isPickup = formData.deliveryMethod === 'pickup';
        const orderTotal = items.reduce((sum: number, item: any) => sum + (item.price * item.quantity), 0);
        const cleanEmail = formData.email.trim().toLowerCase();
        const cleanPhone = (formData.phone || '').replace(/\D/g, '');

        let existing: any = null;

        // 1. Check by explicit order ID if provided
        if (existingOrderId) {
            const cleanId = String(existingOrderId).trim().replace(/^drafts\./, '');
            const byId = await client.fetch(
                `*[_type == "order" && !(_id in path("drafts.**")) && (_id == $cleanId || orderNumber == $cleanId)][0]{ _id, orderNumber, status }`,
                { cleanId }
            );
            // El pedido ya se confirmó (pagado, contraentrega, enviado...): el guardado automático que
            // llega tarde no debe crear otro pedido con los mismos datos
            if (byId && !['pending', 'cancelled'].includes(byId.status)) {
                return { success: true, orderId: byId._id, orderNumber: byId.orderNumber, alreadyConfirmed: true };
            }
            existing = byId;
        }

        // 1b. El cliente acaba de confirmar un pedido (últimos 30 min): no crear un borrador nuevo
        if (!existing && cleanEmail) {
            const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
            const confirmed = await client.fetch(
                `*[_type == "order" && !(_id in path("drafts.**")) && !(status in ["pending", "cancelled"]) && _createdAt > $thirtyMinutesAgo && (
                    (defined(email) && lower(email) == $cleanEmail) ||
                    (defined(shippingAddress.email) && lower(shippingAddress.email) == $cleanEmail) ||
                    ($cleanPhone != "" && defined(shippingAddress.phone) && shippingAddress.phone match $cleanPhone)
                )] | order(_createdAt desc)[0]{ _id, orderNumber }`,
                { cleanEmail, cleanPhone, thirtyMinutesAgo }
            );
            if (confirmed) {
                return { success: true, orderId: confirmed._id, orderNumber: confirmed.orderNumber, alreadyConfirmed: true };
            }
        }

        // 2. If not found by ID, search by customer email/phone within the last 4 hours to avoid duplicates
        if (!existing && cleanEmail) {
            const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString();
            existing = await client.fetch(
                `*[_type == "order" && status in ["pending", "cancelled"] && _createdAt > $fourHoursAgo && (
                    (defined(email) && lower(email) == $cleanEmail) ||
                    (defined(shippingAddress.email) && lower(shippingAddress.email) == $cleanEmail) ||
                    ($cleanPhone != "" && defined(shippingAddress.phone) && shippingAddress.phone match $cleanPhone)
                )] | order(_createdAt desc)[0]{ _id, orderNumber, status }`,
                { cleanEmail, cleanPhone, fourHoursAgo }
            );
        }

        const patchData = {
            email: formData.email,
            total: orderTotal,
            deliveryMethod: isPickup ? 'pickup' : 'shipping',
            carrier: isPickup ? 'Recoger en Tienda (Bogotá Calle 12 # 38-65)' : 'Coordinadora Mercantil',
            shippingProvider: isPickup ? 'pickup' : (formData.daneCode ? 'coordinadora' : undefined),
            items: items.map((item: any) => ({
                _key: uuidv4(),
                name: item.name,
                // Producto y diseño: permiten rearmar el carrito desde el enlace de recuperación
                product: item.id && !String(item.id).includes(' ') ? { _type: 'reference', _ref: cleanDocId(item.id), _weak: true } : undefined,
                productSlug: item.slug || undefined,
                designUrl: !item.isCustom && item.designUrl ? String(item.designUrl) : undefined,
                quantity: item.quantity,
                price: item.price,
                image: item.image,
                designName: item.designName || (item.isCustom ? 'Diseño Personalizado' : undefined),
                isCustom: !!item.isCustom,
                customDesignUrl: item.isCustom ? (item.designUrl || item.customDesignUrl) : undefined
            })),
            shippingAddress: {
                fullName: `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || formData.fullName || 'Cliente',
                documentId: String(formData.documentId || formData.cedula || formData.nit || existing?.shippingAddress?.documentId || '').trim(),
                company: formData.company || '',
                country: 'Colombia',
                address: isPickup ? 'Calle 12 # 38-65 Telas Real' : (formData.address || ''),
                apartment: isPickup ? (formData.pickupAuthorizedPerson ? `Autorizado: ${formData.pickupAuthorizedPerson}` : 'Recoger en Tienda') : (formData.apartment || ''),
                department: isPickup ? 'Cundinamarca' : (formData.region || formData.department || 'Cundinamarca'),
                city: isPickup ? 'Bogotá' : (formData.city || 'Bogotá'),
                daneCode: isPickup ? '11001000' : (formData.daneCode || ''),
                zipCode: isPickup ? '111611' : (formData.zipCode || ''),
                phone: formData.phone || ''
            },
            notes: formData.notes || formData.pickupAuthorizedPerson || undefined
        };

        // 3. If an existing draft order exists, UPDATE it without creating a new order
        if (existing) {
            const canonicalId = existing._id.replace(/^drafts\./, '');
            await client.patch(canonicalId).set({
                ...patchData,
                status: 'pending' // Reset to pending if it was previously marked cancelled
            }).commit();
            try {
                await client.delete(`drafts.${canonicalId}`).catch(() => {});
            } catch (e) {}
            return { success: true, orderId: canonicalId, orderNumber: existing.orderNumber };
        }

        // 4. Otherwise create a new pending draft order in Sanity
        const recentOrdersQuery = `*[_type == "order"] | order(_createdAt desc)[0...50] { orderNumber }`;
        const recentOrders = await client.fetch(recentOrdersQuery);

        let nextNumber = 10001;
        if (recentOrders && recentOrders.length > 0) {
            for (const order of recentOrders) {
                if (order.orderNumber) {
                    const numericPart = order.orderNumber.match(/\d+/);
                    if (numericPart) {
                        const parsed = parseInt(numericPart[0], 10);
                        if (parsed >= 10000 && parsed <= 99999) {
                            nextNumber = Math.max(10001, parsed + 1);
                            break;
                        }
                    }
                }
            }
        }

        const orderNumber = String(nextNumber);
        const orderDoc = {
            _type: 'order',
            orderNumber,
            date: new Date().toISOString(),
            status: 'pending',
            paymentMethod: 'wompi',
            abandonedSmsSent: false,
            abandonedEmailSent: false,
            ...patchData
        };

        const createdOrder = await client.create(orderDoc);
        return { success: true, orderId: createdOrder._id, orderNumber: createdOrder.orderNumber };
    } catch (e: any) {
        console.error("Error saving draft checkout:", e);
        return { success: false, error: e.message };
    }
}
