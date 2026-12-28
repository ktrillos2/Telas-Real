import { productReviewUrl, withProductSlugs } from "@/lib/review-links";
import { orderStatusLabel, isOrderStatusUpdate } from './order-status-labels';
import resend from './resend';

import OrderReceiptEmail from '@/components/email/order-receipt';
import NewAccountEmail from '@/components/email/new-account';

// Define a type that matches the WooCommerce order structure we expect
interface OrderDetails {
    id: number;
    status: string;
    date_created: string;
    total: string;
    payment_method: string;
    payment_method_title: string;
    billing: {
        first_name: string;
        last_name: string;
        email: string;
        phone: string;
        address_1: string;
        address_2: string;
        city: string;
        state: string;
        postcode: string;
        country: string;
    };
    line_items: Array<{
        name: string;
        quantity: number;
        total: string; // WooCommerce sends total as string
        price: number; // or calculate from total/qty
        image?: { src: string }; // Custom field if added, or fetch from product
    }>;
}

import { AdminOrderNotification } from '@/components/email/admin-order-notification';

// ... (keep interfaces)

export async function sendOrderEmail(order: any, status: string, messageOverride?: string) {
    if (!order || !order.billing || !order.billing.email) {
        console.error("Cannot send email: Missing validation data", order);
        return { success: false, error: "Missing order data" };
    }

    // Prefer clean 5-digit orderNumber (e.g. "10177") over internal Sanity _id ("NCbx9aK76edTfjgUnQqBqS")
    const cleanOrderId = String(order.orderNumber || order.number || order.id || 'N/A').replace(/^drafts\./, '');

    const customerDocument = 
        order.customerDocument ||
        order.documentId ||
        order.cedula ||
        order.billing?.documentId ||
        order.billing?.document_id ||
        order.billing?.cedula ||
        order.billing?.nit ||
        order.shipping?.documentId ||
        order.shippingAddress?.documentId ||
        '';

    const customerCity = 
        order.shippingCity ||
        order.billing?.city ||
        order.shipping?.city ||
        order.shippingAddress?.city ||
        '';

    const customerDepartment = 
        order.shippingDepartment ||
        order.billing?.state ||
        order.shipping?.department ||
        order.shippingAddress?.department ||
        '';

    const emailProps = {
        orderId: cleanOrderId,
        orderDate: order.date_created || new Date().toISOString(),
        customerName: `${order.billing.first_name || ''} ${order.billing.last_name || ''}`.trim() || 'Cliente',
        customerEmail: order.billing.email,
        customerPhone: order.billing.phone,
        customerDocument: customerDocument,
        items: (await withProductSlugs(order.line_items || [])).map((item: any) => ({
            name: item.name || "Producto",
            quantity: item.quantity,
            price: `$${Number(item.total || 0).toLocaleString('es-CO')}`,
            image: typeof item.image === 'string' ? item.image : item.image?.src || undefined,
            productSlug: item.productSlug,
            designName: item.designName,
            isCustom: item.isCustom,
            customDesignUrl: item.customDesignUrl || item.designUrl,
            // Enlace "Calificar" solo en correos de compra confirmada / enviada / entregada
            reviewUrl: ['processing', 'completed', 'shipped'].includes(status)
                ? productReviewUrl(item.productSlug, order.billing.first_name)
                : undefined
        })),
        subtotal: `$${Number(order.total || 0).toLocaleString('es-CO')}`,
        shippingCost: order.shippingCost ? `$${Number(order.shippingCost).toLocaleString('es-CO')}` : undefined,
        total: `$${Number(order.total || 0).toLocaleString('es-CO')}`,
        shippingAddress: order.billing.address_1 || order.shippingAddress?.address || 'Dirección registrada',
        shippingCity: customerCity,
        shippingDepartment: customerDepartment,
        status: status,
        paymentMethod: order.payment_method || 'wompi',
        paymentMethodTitle: order.payment_method_title,
        carrier: order.carrier || (order.deliveryMethod === 'pickup' ? 'Recoger en Tienda (Bogotá Calle 12 # 38-65)' : 'Coordinadora Mercantil'),
        deliveryMethod: order.deliveryMethod || (order.carrier && /recoger|pickup/i.test(order.carrier) ? 'pickup' : 'shipping'),
        trackingNumber: order.trackingNumber || order.tracking_number,
    };

    const adminEmail = 'tiendavirtual@telasreal.com';
    let subject = `Nuevo Pedido #${emailProps.orderId}`;
    let customMessage = messageOverride || "";

    // Logic to determine WHO gets an email and WHICH email they get
    let sendToUser = false;
    let sendToAdmin = false;

    if (status === 'pending' && emailProps.paymentMethod === 'wompi') {
        // Pending Wompi: Only Admin 
        sendToAdmin = true;
        subject = `Nuevo pedido #${emailProps.orderId} - Pendiente de pago`;
    } else if (status === 'pending' && emailProps.paymentMethod === 'cod') {
        // COD Pending: User + Admin (Order Received)
        sendToUser = true;
        sendToAdmin = true;
        subject = `Solicitud de Pedido #${emailProps.orderId} Recibida`;
        customMessage = "Hemos recibido tu solicitud. Pronto te contactaremos para validarla.";
    } else if (status === 'processing') {
        // Processing (Paid or Confirmed): User + Admin
        sendToUser = true;
        sendToAdmin = true;
        subject = `¡Pago Exitoso! Pedido #${emailProps.orderId} Confirmado`;
        customMessage = "Tu pago ha sido procesado correctamente.";
    } else if (status === 'completed' || status === 'shipped') {
        // Shipped: User only usually, but Admin might want copy (let's verify) -> User only for status update
        sendToUser = true;
        subject = `¡Tu pedido #${emailProps.orderId} ha sido enviado!`;
    } else if (status === 'cancelled' || status === 'failed') {
        sendToUser = true;
        sendToAdmin = true; // Admin should know about failures
        subject = `Actualización: Pedido #${emailProps.orderId} ${status === 'cancelled' ? 'Cancelado' : 'Fallido'}`;
    }

    const { render } = await import('@react-email/render');
    const results = [];

    try {
        // 1. Send to Customer (if applicable) using Premium Template
        if (sendToUser) {
            const userHtml = await render(OrderReceiptEmail({ ...emailProps, message: customMessage } as any));
            const userSend = await resend.emails.send({
                from: 'Telas Real <tiendavirtual@telasreal.com>',
                to: [emailProps.customerEmail],
                subject: subject, // Subject is contextual
                html: userHtml,
            });
            results.push({ type: 'user', data: userSend });
        }

        // 2. Send to Admin (if applicable) using Admin Template
        if (sendToAdmin) {
            const statusLabel = orderStatusLabel(status, emailProps.paymentMethod);
            const isUpdate = isOrderStatusUpdate(status);
            const adminHtml = await render(AdminOrderNotification({ ...emailProps, statusLabel, isStatusUpdate: isUpdate, isContentUpdate: order.contentUpdated === true }));
            const adminSend = await resend.emails.send({
                from: 'Telas Real <tiendavirtual@telasreal.com>',
                to: [adminEmail],
                // Nuevo pedido vs. cambio de estado de un pedido existente (para no confundirlo con otra compra)
                subject: isUpdate
                    ? `Actualización de estado - Pedido #${emailProps.orderId}: ${statusLabel} - ${emailProps.customerName}`
                    : `${order.contentUpdated ? 'Pedido actualizado' : 'Nuevo pedido'} #${emailProps.orderId} - ${statusLabel} - ${emailProps.customerName}`,
                html: adminHtml,
            });
            results.push({ type: 'admin', data: adminSend });
        }

        console.log(`Emails processed for order ${emailProps.orderId} (Status: ${status})`, results);
        
        // Check for errors in individual email results
        const errors = results.filter(r => (r.data as any).error);
        if (errors.length > 0) {
            console.error("Some emails failed to send:", JSON.stringify(errors, null, 2));
            return { success: false, error: "Partial failure in sending emails", results };
        }

        return { success: true, results };
    } catch (error: any) {
        console.error("Error sending emails:", error);
        return { 
            success: false, 
            error: error.message || "Unknown error",
            details: error
        };
    }
}

export async function sendWelcomeEmail(customer: { email: string; name: string }, temporaryPassword?: string) {
    try {
        const { render } = await import('@react-email/render');
        const loginUrl = 'https://telasreal.com/login';

        const emailHtml = await render(NewAccountEmail({
            customerName: customer.name,
            email: customer.email,
            temporaryPassword,
            loginUrl
        }));

        const data = await resend.emails.send({
            from: 'Telas Real <tiendavirtual@telasreal.com>',
            to: [customer.email],
            subject: 'Bienvenido a Telas Real - Tus credenciales',
            html: emailHtml,
        });

        return { success: true, data };
    } catch (error) {
        console.error("Error sending welcome email:", error);
        return { success: false, error };
    }
}

export async function sendGiftEmail(customer: { email: string; name: string }, gift: { productName: string, quantity: number, orderId: string }) {
    try {
        const { render } = await import('@react-email/render');
        const GiftEmailTemplate = (await import('@/components/email/gift-template')).default;

        const emailHtml = await render(GiftEmailTemplate({
            customerName: customer.name,
            productName: gift.productName,
            quantity: gift.quantity,
            orderId: gift.orderId
        }));

        const data = await resend.emails.send({
            from: 'Telas Real <tiendavirtual@telasreal.com>',
            to: [customer.email],
            subject: '¡Felicidades! Tienes un regalo en tu pedido 🎁',
            html: emailHtml,
        });

        return { success: true, data };
    } catch (error) {
        console.error("Error sending gift email:", error);
        return { success: false, error };
    }
}

export async function sendAbandonedCartEmail(params: {
    customerEmail: string;
    customerName: string;
    items: Array<{
        name: string;
        quantity: number;
        price: number | string;
        image?: string;
        productSlug?: string;
        designName?: string;
    }>;
    subtotal?: number | string;
    total?: number | string;
    orderId?: string | number;
    recoveryUrl?: string;
    logoUrl?: string;
}) {
    try {
        const { render } = await import('@react-email/render');
        const AbandonedCartEmail = (await import('@/components/email/abandoned-cart')).default;

        const emailHtml = await render(AbandonedCartEmail({
            customerName: params.customerName,
            items: params.items,
            subtotal: params.subtotal,
            total: params.total,
            orderId: params.orderId,
            recoveryUrl: params.recoveryUrl || 'https://www.telasreal.com/carrito',
            logoUrl: params.logoUrl
        }));

        const firstName = params.customerName ? params.customerName.split(' ')[0] : 'Hola';

        const data = await resend.emails.send({
            from: 'Telas Real <tiendavirtual@telasreal.com>',
            to: [params.customerEmail],
            subject: `${firstName}, las telas de tu carrito siguen disponibles | Telas Real`,
            html: emailHtml,
        });

        return { success: true, data };
    } catch (error: any) {
        console.error("Error sending abandoned cart email:", error);
        return { success: false, error: error.message || error };
    }
}
