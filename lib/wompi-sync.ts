import crypto from 'crypto'
import { createClient } from 'next-sanity'
import { apiVersion, dataset, projectId } from '@/sanity/env'
import { sendGiftEmail, sendOrderEmail } from '@/lib/email-notifications'
import { claimOrderFlag, releaseOrderFlag } from '@/lib/order-flags'

const sanityClient = createClient({
    projectId,
    dataset,
    apiVersion,
    useCdn: false,
    token: process.env.SANITY_API_TOKEN,
})

/**
 * Determines Wompi API Base URL (Sandbox vs Production).
 * Lo deciden únicamente las llaves del servidor.
 */
export function getWompiBaseUrl(): string {
    const privateKey = process.env.WOMPI_PRIVATE_KEY || ''
    const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY || ''

    if (privateKey.includes('test') || publicKey.includes('test') || privateKey.includes('sandbox')) {
        return 'https://sandbox.wompi.co/v1'
    }

    return 'https://production.wompi.co/v1'
}

/**
 * Fetches transaction details directly from Wompi API
 */
export async function fetchWompiTransaction(transactionId: string) {
    if (!transactionId) return null

    const baseUrl = getWompiBaseUrl()
    const privateKey = process.env.WOMPI_PRIVATE_KEY
    const publicKey = process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    }

    if (privateKey) {
        headers['Authorization'] = `Bearer ${privateKey}`
    } else if (publicKey) {
        headers['Authorization'] = `Bearer ${publicKey}`
    }

    try {
        const res = await fetch(`${baseUrl}/transactions/${encodeURIComponent(transactionId)}`, {
            headers,
            cache: 'no-store',
        })

        if (!res.ok) {
            console.error(`Wompi API fetch failed with status ${res.status}`)
            return null
        }

        const json = await res.json()
        return json?.data || null
    } catch (error) {
        console.error('Error fetching Wompi transaction:', error)
        return null
    }
}

/**
 * Validates the SHA-256 event signature sent by Wompi in webhooks
 */
export function validateWompiEventSignature(body: any): boolean {
    try {
        const { data, signature, timestamp } = body
        const eventsSecret = process.env.WOMPI_EVENTS_SECRET

        if (!eventsSecret) {
            console.error('WOMPI_EVENTS_SECRET is not configured')
            return false
        }

        if (!signature || !signature.properties || !signature.checksum) {
            console.error('Missing signature structure in Wompi webhook payload')
            return false
        }

        const properties: string[] = signature.properties
        let concatenatedValues = ''

        for (const prop of properties) {
            const parts = prop.split('.')
            let val: any = data
            for (const part of parts) {
                if (val !== undefined && val !== null) {
                    val = val[part]
                } else {
                    val = ''
                }
            }
            concatenatedValues += (val !== undefined && val !== null ? String(val) : '')
        }

        const rawString = `${concatenatedValues}${timestamp}${eventsSecret}`
        const calculatedChecksum = crypto.createHash('sha256').update(rawString).digest('hex')

        const isValid = calculatedChecksum.toLowerCase() === signature.checksum.toLowerCase()
        if (!isValid) {
            console.error('Wompi event signature mismatch:', {
                calculated: calculatedChecksum,
                received: signature.checksum,
            })
        }

        return isValid
    } catch (error) {
        console.error('Error validating Wompi event signature:', error)
        return false
    }
}

/** Estado que deja la transacción en el pedido, o null si no debe tocarlo. */
export function nextOrderStatus(order: any, transactionId: string, wompiStatus: string): string | null {
    const sameTransaction = Boolean(transactionId) && order.wompiTransactionId === transactionId
    const isOpen = !order.status || order.status === 'pending' || order.status === 'cancelled'

    if (wompiStatus === 'APPROVED') {
        // Pago ya aplicado y luego cancelado por el equipo: volver a abrir el enlace no lo revive
        if (order.status === 'cancelled' && sameTransaction && order.wompiStatus === 'APPROVED') return null
        // El equipo ya lo está preparando o ya salió: no retrocede a "pagado"
        const inProgress = ['shipped', 'delivered'].includes(order.status) || (order.status === 'processing' && order.paymentMethod !== 'cod')
        return inProgress ? order.status : 'paid'
    }
    if (wompiStatus === 'VOIDED' && sameTransaction && !['shipped', 'delivered'].includes(order.status)) return 'cancelled'
    // Un intento rechazado o pendiente no afecta un pedido que ya está confirmado
    if (!isOpen) return null
    if (['DECLINED', 'VOIDED', 'ERROR'].includes(wompiStatus)) return 'cancelled'
    return wompiStatus === 'PENDING' ? 'pending' : null
}

/** Cancela los borradores pendientes del mismo cliente (últimas 24 h) cuando ya confirmó un pedido. */
export async function cancelOrphanOrders(order: any): Promise<void> {
    const canonicalId = String(order._id).replace(/^drafts\./, '')
    const customerEmail = (order.email || order.shippingAddress?.email || '').trim().toLowerCase()
    const customerPhone = (order.shippingAddress?.phone || '').replace(/\D/g, '')
    if (!customerEmail && !customerPhone) return
    try {
        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
        const orphanOrders = await sanityClient.fetch(
            `*[_type == "order" && status == "pending" && _id != $canonicalId && !(_id in path("drafts.**")) && _createdAt > $oneDayAgo && (
                (defined(email) && lower(email) == $customerEmail) ||
                (defined(shippingAddress.email) && lower(shippingAddress.email) == $customerEmail) ||
                (defined(shippingAddress.phone) && shippingAddress.phone match $customerPhone)
            )]{ _id, orderNumber }`,
            { canonicalId, customerEmail, customerPhone, oneDayAgo }
        )
        for (const orphan of orphanOrders) {
            console.log(`[Orders] Auto-cancelling older orphan draft order ${orphan._id} (#${orphan.orderNumber}) because order #${order.orderNumber || canonicalId} was confirmed`)
            await sanityClient.patch(orphan._id).set({
                status: 'cancelled',
                abandonedSkipReason: `Completado en pedido #${order.orderNumber || canonicalId}`,
                abandonedEmailSent: true,
                abandonedSmsSent: true
            }).commit().catch(console.error)
            await sanityClient.delete(`drafts.${orphan._id}`).catch(() => {})
        }
    } catch (orphanErr) {
        console.warn('[Orders] Warning auto-cancelling older orphan drafts:', orphanErr)
    }
}

/**
 * Synchronizes Wompi Transaction data into the matching Sanity order
 */
export async function syncWompiTransactionToOrder(transaction: any) {
    if (!transaction) {
        return { success: false, error: 'No transaction data provided' }
    }

    const reference = transaction.reference ? String(transaction.reference).trim() : ''
    const transactionId = transaction.id ? String(transaction.id).trim() : ''
    const wompiStatus = (transaction.status || '').toUpperCase()
    const paymentMethodType = transaction.payment_method_type || transaction.payment_method?.type || ''
    const finalizedAt = transaction.finalized_at || new Date().toISOString()

    console.log(`[Wompi Sync] Processing transaction ${transactionId}, status: ${wompiStatus}, reference: ${reference}`)

    if (!reference && !transactionId) {
        return { success: false, error: 'Missing reference and transactionId' }
    }

    try {
        // Find order in Sanity by reference, orderNumber, or _id
        // Extracts numeric part from reference as well (e.g. "10025")
        const numericMatch = reference.match(/\d+/)
        const numericRef = numericMatch ? numericMatch[0] : ''

        const query = `*[_type == "order" && (
            _id == $reference || 
            orderNumber == $reference || 
            orderNumber == $numericRef ||
            wompiTransactionId == $transactionId ||
            orderNumber == $transactionId
        )][0]{
            ...,
            obsequio {
                quantity,
                product->{
                    title
                }
            }
        }`

        const existingOrder = await sanityClient.fetch(query, { reference, numericRef, transactionId })

        if (!existingOrder) {
            console.error(`[Wompi Sync] Order not found for reference "${reference}" or transaction "${transactionId}"`)
            return { success: false, error: `Order not found for reference ${reference}` }
        }

        console.log(`[Wompi Sync] Found order ${existingOrder._id} (No. ${existingOrder.orderNumber}), current status: ${existingOrder.status}`)

        const targetStatus = nextOrderStatus(existingOrder, transactionId, wompiStatus)
        if (!targetStatus) {
            console.log(`[Wompi Sync] Order ${existingOrder._id} stays "${existingOrder.status}" (Wompi: ${wompiStatus})`)
            return {
                success: true,
                orderId: existingOrder._id,
                orderNumber: existingOrder.orderNumber,
                status: existingOrder.status,
                wompiStatus,
            }
        }
        const isPaid = wompiStatus === 'APPROVED'
        const isNewPayment = isPaid && ['pending', 'cancelled'].includes(existingOrder.status || 'pending')

        // Build update patch
        const patchData: Record<string, any> = {
            status: targetStatus,
            wompiStatus: wompiStatus,
            wompiTransactionId: transactionId || existingOrder.wompiTransactionId,
            wompiPaymentMethodType: paymentMethodType || existingOrder.wompiPaymentMethodType,
        }

        if (isPaid) {
            patchData.paymentDate = finalizedAt
        }

        // Resolve canonical ID (strip drafts. if present)
        const canonicalId = existingOrder._id.replace(/^drafts\./, '')

        // Commit update to Sanity canonical document
        await sanityClient.patch(canonicalId).set(patchData).commit()
        console.log(`[Wompi Sync] Order ${canonicalId} updated to status "${targetStatus}" (Wompi: ${wompiStatus})`)

        // Clean any draft twin if it exists in Sanity
        try {
            await sanityClient.delete(`drafts.${canonicalId}`).catch(() => {})
        } catch (e) {}

        // If order was approved, auto-cancel any previous pending draft orders of this customer from last 24h
        if (isPaid) await cancelOrphanOrders(existingOrder)

        // If newly approved, trigger confirmation email and metrics (una sola vez: la página de
        // confirmación y el webhook pueden llegar a la vez; reserva la marca del pedido)
        if (isNewPayment && (await claimOrderFlag(canonicalId, 'confirmationEmailSent'))) {
            try {
                const emailOrder = {
                    id: existingOrder.orderNumber || existingOrder._id,
                    orderNumber: existingOrder.orderNumber,
                    number: existingOrder.orderNumber,
                    date_created: existingOrder.date || existingOrder._createdAt,
                    total: existingOrder.total,
                    payment_method: 'wompi',
                    payment_method_title: `Wompi (${paymentMethodType || 'Online'})`,
                    deliveryMethod: existingOrder.deliveryMethod || (existingOrder.shippingProvider === 'pickup' ? 'pickup' : 'shipping'),
                    carrier: existingOrder.carrier,
                    shippingCost: existingOrder.shippingCost,
                    documentId: existingOrder.shippingAddress?.documentId || existingOrder.documentId || '',
                    shippingAddress: existingOrder.shippingAddress,
                    billing: {
                        first_name: existingOrder.shippingAddress?.fullName?.split(' ')[0] || 'Cliente',
                        last_name: existingOrder.shippingAddress?.fullName?.split(' ').slice(1).join(' ') || '',
                        email: existingOrder.email || existingOrder.shippingAddress?.email,
                        phone: existingOrder.shippingAddress?.phone,
                        documentId: existingOrder.shippingAddress?.documentId || existingOrder.documentId || '',
                        document_id: existingOrder.shippingAddress?.documentId || existingOrder.documentId || '',
                        address_1: existingOrder.shippingAddress?.address,
                        city: existingOrder.shippingAddress?.city,
                        state: existingOrder.shippingAddress?.department || 'CO',
                        country: 'CO',
                    },
                    line_items: existingOrder.items?.map((item: any) => ({
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        total: (item.price * item.quantity).toString(),
                        image: item.image,
                        designName: item.designName,
                        isCustom: item.isCustom,
                        customDesignUrl: item.customDesignUrl || item.designUrl,
                        productSlug: item.productSlug
                    })) || [],
                }

                const emailResult: any = await sendOrderEmail(emailOrder as any, 'processing')
                if (!emailResult?.success) await releaseOrderFlag(canonicalId, 'confirmationEmailSent')
                console.log(`[Wompi Sync] Confirmation email sent for order ${existingOrder.orderNumber || existingOrder._id}`)
            } catch (emailErr) {
                console.error('[Wompi Sync] Error sending confirmation email:', emailErr)
                await releaseOrderFlag(canonicalId, 'confirmationEmailSent')
            }

            // Correo del obsequio de la promoción, junto con la confirmación de compra
            const giftName = existingOrder.obsequio?.product?.title
            const giftEmail = existingOrder.email || existingOrder.shippingAddress?.email
            if (giftName && giftEmail) {
                await sendGiftEmail(
                    { email: giftEmail, name: existingOrder.shippingAddress?.fullName?.split(' ')[0] || 'Cliente' },
                    { productName: giftName, quantity: existingOrder.obsequio.quantity, orderId: existingOrder.orderNumber || existingOrder._id }
                ).catch((giftErr) => console.error('[Wompi Sync] Error sending gift email:', giftErr))
            }

            // Track purchase in daily metrics
            try {
                const dateString = new Date().toISOString().split('T')[0]
                const existingMetric = await sanityClient.fetch(`*[_type == "dailyMetrics" && date == $date][0]`, { date: dateString })
                if (existingMetric) {
                    await sanityClient.patch(existingMetric._id).inc({ purchases: 1 }).commit()
                }
            } catch (metricErr) {
                console.error('[Wompi Sync] Metric tracking error:', metricErr)
            }
        }

        // Trigger WhatsApp confirmation notification if order is paid and not yet sent
        // Descuento de inventario al aprobarse el pago (una sola vez por pedido)
        if (isPaid && !existingOrder.inventoryDeducted) {
            try {
                const { deductInventoryOnce } = await import('@/lib/inventory')
                await deductInventoryOnce(canonicalId)
            } catch (invErr) {
                console.warn('[Wompi Sync] Error descontando inventario:', invErr)
            }
        }

        // Compra en GA4 desde el servidor (una sola vez por pedido)
        if (isPaid) {
            try {
                const { sendGA4PurchaseOnce } = await import('@/lib/ga4')
                await sendGA4PurchaseOnce(canonicalId)
            } catch (gaErr) {
                console.warn('[Wompi Sync] Error enviando la compra a GA4:', gaErr)
            }
        }

        // Conversión de compra para OpenAI Ads (una sola vez por pedido)
        if (isPaid) {
            try {
                const { sendOpenAIConversionOnce } = await import('@/lib/openai-ads')
                await sendOpenAIConversionOnce(canonicalId)
            } catch (oaErr) {
                console.warn('[Wompi Sync] Error con la conversión de OpenAI Ads:', oaErr)
            }
        }

        // Envío único: si la página de confirmación ya lo mandó, aquí no se repite
        if (isPaid && !existingOrder.whatsappConfirmationSent) {
            try {
                const { sendOrderWhatsAppOnce } = await import('@/lib/whatsapp/order-notifications')
                await sendOrderWhatsAppOnce(canonicalId, 'confirmation')
            } catch (wErr) {
                console.warn('[Wompi Sync] Error sending WhatsApp confirmation:', wErr)
            }
        }

        return {
            success: true,
            orderId: existingOrder._id,
            orderNumber: existingOrder.orderNumber,
            status: targetStatus,
            wompiStatus: wompiStatus,
        }
    } catch (error: any) {
        console.error('[Wompi Sync] Fatal error syncing order:', error)
        return { success: false, error: error.message || 'Unknown sync error' }
    }
}
