import { defineField, defineType } from 'sanity'
import {
    ShoppingBag,
    Clock,
    CheckCircle2,
    Package,
    Truck,
    Home,
    XCircle,
    User,
    MapPin,
    Receipt
} from 'lucide-react'

export const order = defineType({
    name: 'order',
    title: 'Pedidos',
    type: 'document',
    icon: ShoppingBag,
    groups: [
        { name: 'details', title: 'Detalles del Pedido', icon: Receipt },
        { name: 'customer', title: 'Cliente y Envío', icon: User },
        { name: 'items', title: 'Productos', icon: ShoppingBag },
    ],
    fields: [
        defineField({
            name: 'orderNumber',
            title: 'Número de Orden',
            type: 'string',
            group: 'details',
            validation: (Rule) => Rule.required(),
        }),
        defineField({
            name: 'date',
            title: 'Fecha',
            type: 'datetime',
            group: 'details',
            initialValue: () => new Date().toISOString(),
        }),
        defineField({
            name: 'status',
            title: 'Estado',
            type: 'string',
            group: 'details',
            options: {
                list: [
                    { title: 'Pendiente', value: 'pending' },
                    { title: 'Pagado', value: 'paid' },
                    { title: 'Procesando', value: 'processing' },
                    { title: 'Enviado', value: 'shipped' },
                    { title: 'Entregado', value: 'delivered' },
                    { title: 'Cancelado', value: 'cancelled' },
                ],
                layout: 'dropdown'
            },
            initialValue: 'pending'
        }),
        defineField({
            name: 'abandonedSmsSent',
            title: 'SMS Carrito Abandonado Enviado',
            type: 'boolean',
            group: 'details',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'abandonedEmailSent',
            title: 'Email Carrito Abandonado Enviado',
            type: 'boolean',
            group: 'details',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'recovery1At',
            title: 'Recuperación de carrito: 1er mensaje',
            type: 'datetime',
            group: 'details',
            readOnly: true,
            hidden: ({ document }) => !document?.recovery1At,
        }),
        defineField({
            name: 'recovery2At',
            title: 'Recuperación de carrito: 2º mensaje',
            type: 'datetime',
            group: 'details',
            readOnly: true,
            hidden: ({ document }) => !document?.recovery2At,
        }),
        defineField({
            name: 'recoveryCoupon',
            title: 'Cupón de recuperación enviado',
            type: 'string',
            group: 'details',
            readOnly: true,
            hidden: ({ document }) => !document?.recoveryCoupon,
        }),
        defineField({
            name: 'abandonedNotifiedAt',
            title: 'Fecha Notificación Carrito Abandonado',
            type: 'datetime',
            group: 'details',
            hidden: true,
        }),
        defineField({
            name: 'paymentMethod',
            title: 'Método de Pago',
            type: 'string',
            group: 'details',
            options: {
                list: [
                    { title: 'Wompi', value: 'wompi' },
                    { title: 'Contraentrega', value: 'cod' },
                    { title: 'WhatsApp (pedido desde la web)', value: 'whatsapp' },
                ],
                layout: 'dropdown'
            },
            initialValue: 'wompi'
        }),
        defineField({
            name: 'whatsappCode',
            title: 'Código WhatsApp (origen web)',
            type: 'string',
            group: 'details',
            readOnly: true,
            description: 'Pedido armado en la web y enviado por WhatsApp. El cliente lo menciona en el chat.',
            hidden: ({ document }) => !document?.whatsappCode,
        }),
        defineField({
            name: 'deliveryMethod',
            title: 'Método de Entrega',
            type: 'string',
            group: 'details',
            options: {
                list: [
                    { title: 'Envío a Domicilio (Coordinadora)', value: 'shipping' },
                    { title: 'Recoger en Tienda (Bogotá Calle 12 # 38-65 Telas Real)', value: 'pickup' },
                ],
                layout: 'radio'
            },
            initialValue: 'shipping'
        }),
        defineField({
            name: 'notes',
            title: 'Notas del Pedido / Persona Autorizada para Recoger',
            type: 'text',
            rows: 2,
            group: 'customer',
            description: 'Instrucciones especiales de entrega o nombre y documento de la persona autorizada para retirar en tienda.'
        }),
        defineField({
            name: 'wompiTransactionId',
            title: 'ID Transacción Wompi',
            type: 'string',
            group: 'details',
            description: 'Identificador único de la transacción en Wompi.'
        }),
        defineField({
            name: 'wompiStatus',
            title: 'Estado Transacción Wompi',
            type: 'string',
            group: 'details',
            description: 'Último estado reportado por Wompi (APPROVED, PENDING, DECLINED, VOIDED, ERROR).'
        }),
        defineField({
            name: 'wompiPaymentMethodType',
            title: 'Método de Pago Wompi',
            type: 'string',
            group: 'details',
            description: 'Tipo de pago usado en Wompi (CARD, NEQUI, PSE, BANCOLOMBIA_TRANSFER, etc.).'
        }),
        defineField({
            name: 'paymentDate',
            title: 'Fecha de Pago Confirmado',
            type: 'datetime',
            group: 'details',
            description: 'Fecha y hora en que Wompi aprobó el pago.'
        }),
        defineField({
            name: 'total',
            title: 'Total',
            type: 'number',
            group: 'details',
        }),
        defineField({
            name: 'couponCode',
            title: 'Cupón aplicado',
            type: 'string',
            group: 'details',
            readOnly: true,
        }),
        defineField({
            name: 'couponDiscount',
            title: 'Descuento por cupón',
            type: 'number',
            group: 'details',
            readOnly: true,
        }),
        defineField({
            name: 'promoDiscount',
            title: 'Descuento por promoción (metros / kg)',
            type: 'number',
            group: 'details',
            readOnly: true,
        }),
        defineField({
            name: 'volumeDiscount',
            title: 'Descuento por volumen (precio mayorista por kilos)',
            type: 'number',
            group: 'details',
            readOnly: true,
        }),
        defineField({
            name: 'shippingProvider',
            title: 'Proveedor de Envío',
            type: 'string',
            group: 'details',
            initialValue: 'coordinadora',
        }),
        defineField({
            name: 'shippingCost',
            title: 'Costo de Envío',
            type: 'number',
            group: 'details',
        }),
        defineField({
            name: 'shippingEstimatedDays',
            title: 'Días Estimados de Entrega',
            type: 'number',
            group: 'details',
        }),
        defineField({
            name: 'shippingOriginDane',
            title: 'Código DANE Origen',
            type: 'string',
            group: 'details',
        }),
        defineField({
            name: 'shippingDestinationDane',
            title: 'Código DANE Destino',
            type: 'string',
            group: 'details',
        }),
        defineField({
            name: 'shippingQuoteId',
            title: 'ID Cotización Coordinadora',
            type: 'string',
            group: 'details',
        }),
        defineField({
            name: 'shippingQuotedAt',
            title: 'Fecha de Cotización de Envío',
            type: 'datetime',
            group: 'details',
        }),
        defineField({
            name: 'carrier',
            title: 'Transportadora Oficial',
            type: 'string',
            group: 'details',
            initialValue: 'Coordinadora Mercantil',
            description: 'Transportadora encargada del envío (ej: Coordinadora Mercantil).'
        }),
        defineField({
            name: 'trackingNumber',
            title: 'Número de Guía de Envío',
            type: 'string',
            group: 'details',
            description: 'Número de guía para rastreo en Coordinadora. Al cambiar el estado a "Enviado", se notificará al cliente automáticamente con el link de seguimiento.'
        }),
        defineField({
            name: 'whatsappConfirmationSent',
            title: 'WhatsApp Compra Enviado',
            type: 'boolean',
            group: 'details',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'whatsappDispatchSent',
            title: 'WhatsApp Despacho Enviado',
            type: 'boolean',
            group: 'details',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'whatsappSurveySent',
            title: 'WhatsApp Encuesta Enviado',
            type: 'boolean',
            group: 'details',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'receivedEmailSent',
            title: 'Correo de pedido recibido enviado',
            type: 'boolean',
            group: 'details',
            readOnly: true,
            hidden: true,
        }),
        defineField({
            name: 'receivedEmailContent',
            title: 'Productos y total del último correo de pedido recibido',
            type: 'string',
            group: 'details',
            readOnly: true,
            hidden: true,
        }),
        defineField({
            name: 'confirmationEmailSent',
            title: 'Correo de compra confirmada enviado',
            type: 'boolean',
            group: 'details',
            readOnly: true,
            hidden: true,
        }),
        defineField({
            name: 'openaiConversionSent',
            title: 'Conversión de OpenAI Ads enviada',
            type: 'boolean',
            group: 'details',
            readOnly: true,
            hidden: true,
        }),
        defineField({
            name: 'inventoryDeducted',
            title: 'Inventario descontado',
            type: 'boolean',
            group: 'details',
            readOnly: true,
            hidden: true,
            description: 'Se marca al descontar el stock de los productos cuando se confirma el pago.',
        }),
        defineField({
            name: 'surveyRating',
            title: 'Encuesta WhatsApp: calificación (1 a 5)',
            type: 'number',
            group: 'details',
            readOnly: true,
            description: 'Respuesta del cliente a la encuesta de satisfacción enviada al marcar el pedido como Entregado.',
        }),
        defineField({
            name: 'surveyComment',
            title: 'Encuesta WhatsApp: comentario',
            type: 'text',
            rows: 3,
            group: 'details',
            readOnly: true,
            hidden: ({ document }) => !document?.surveyComment,
        }),
        defineField({
            name: 'surveyAnsweredAt',
            title: 'Encuesta WhatsApp: fecha de respuesta',
            type: 'datetime',
            group: 'details',
            readOnly: true,
            hidden: ({ document }) => !document?.surveyAnsweredAt,
        }),
        defineField({
            name: 'surveyRawAnswer',
            title: 'Encuesta WhatsApp: mensaje original',
            type: 'string',
            group: 'details',
            readOnly: true,
            hidden: true,
        }),
        defineField({
            name: 'user',
            title: 'Usuario',
            type: 'reference',
            to: [{ type: 'user' }],
            group: 'customer',
        }),
        defineField({
            name: 'email',
            title: 'Email Principal',
            type: 'string',
            group: 'customer',
        }),

        defineField({
            name: 'shippingAddress',
            title: 'Información de Envío y Facturación',
            type: 'object',
            group: 'customer',
            fields: [
                { name: 'fullName', type: 'string', title: 'Nombre Completo' },
                { name: 'documentId', type: 'string', title: 'Documento de Identidad' },
                { name: 'country', type: 'string', title: 'País / Región', initialValue: 'Colombia' },
                { name: 'department', type: 'string', title: 'Departamento' },
                { name: 'city', type: 'string', title: 'Población / Ciudad' },
                { name: 'daneCode', type: 'string', title: 'Código DANE' },
                { name: 'address', type: 'string', title: 'Dirección de la calle' },
                { name: 'apartment', type: 'string', title: 'Apartamento, habitación, etc. (opcional)' },
                { name: 'zipCode', type: 'string', title: 'Código postal / ZIP (opcional)' },
                { name: 'phone', type: 'string', title: 'Celular' },
                { name: 'company', type: 'string', title: 'Nombre de la compañía (opcional)' },
            ],
            options: { collapsible: true, collapsed: false, columns: 2 }
        }),
        defineField({
            name: 'items',
            title: 'Productos',
            type: 'array',
            group: 'items',
            of: [
                {
                    type: 'object',
                    fields: [
                        { name: 'name', type: 'string', title: 'Producto' },
                        {
                            name: 'product',
                            type: 'reference',
                            to: [{ type: 'product' }],
                            title: 'Producto Referencia'
                        },
                        { name: 'quantity', type: 'number', title: 'Cantidad' },
                        { name: 'price', type: 'number', title: 'Precio' },
                        { name: 'image', type: 'string', title: 'Imagen URL' },
                        { name: 'productSlug', type: 'string', title: 'Slug del producto', readOnly: true, description: 'Se usa para el enlace de calificación del producto.' },
                        { name: 'isCustom', type: 'boolean', title: '¿Diseño Personalizado?', description: 'Indica si este ítem tiene un archivo PDF personalizado subido por el cliente.' },
                        { name: 'designName', type: 'string', title: 'Nombre del Diseño / Archivo PDF' },
                        { name: 'designUrl', type: 'string', title: 'Imagen del diseño (galería)', readOnly: true, hidden: true },
                        { 
                            name: 'customDesignUrl', 
                            type: 'url', 
                            title: 'Archivo de Diseño Personalizado (PDF descargable)',
                            description: 'Enlace directo para visualizar o descargar el archivo PDF del diseño.'
                        },
                    ],
                    options: { columns: 2 },
                    preview: {
                        select: {
                            title: 'name',
                            subtitle: 'quantity',
                            imageUrl: 'image',
                            isCustom: 'isCustom',
                            designName: 'designName',
                        },
                        prepare(selection) {
                            const { title, subtitle, imageUrl, isCustom, designName } = selection
                            const customBadge = isCustom ? ' [📄 PDF Personalizado]' : ''
                            const designInfo = designName ? ` • Archivo: ${designName}` : ''
                            return {
                                title: `${title || 'Producto sin nombre'}${customBadge}`,
                                subtitle: `Cantidad: ${subtitle || 0}${designInfo}`,
                                imageUrl: imageUrl
                            }
                        }
                    }
                }
            ]
        }),
        defineField({
            name: 'obsequio',
            title: 'Obsequio (Beneficio Aplicado)',
            type: 'object',
            group: 'items',
            fields: [
                { name: 'product', type: 'reference', to: [{ type: 'product' }], title: 'Producto Obsequiado' },
                { name: 'quantity', type: 'number', title: 'Cantidad (metros)' },
            ]
        }),
    ],
    orderings: [
        {
            title: 'Fecha del Pedido (Nuevo a Antiguo)',
            name: 'dateDesc',
            by: [
                { field: 'date', direction: 'desc' },
                { field: '_createdAt', direction: 'desc' }
            ]
        },
        {
            title: 'Número de Orden (Mayor a Menor)',
            name: 'orderNumberDesc',
            by: [
                { field: 'orderNumber', direction: 'desc' }
            ]
        },
        {
            title: 'Fecha de Creación',
            name: 'createdAtDesc',
            by: [
                { field: '_createdAt', direction: 'desc' }
            ]
        },
        {
            title: 'Última Edición',
            name: 'updatedAtDesc',
            by: [
                { field: '_updatedAt', direction: 'desc' }
            ]
        }
    ],
    preview: {
        select: {
            title: 'orderNumber',
            subtitle: 'user.name',
            date: 'date',
            status: 'status',
            total: 'total',
            paymentMethod: 'paymentMethod'
        },
        prepare(selection) {
            const { title, subtitle, date, status, total, paymentMethod } = selection

            const statusIcons = {
                pending: Clock,
                paid: CheckCircle2,
                processing: Package,
                shipped: Truck,
                delivered: Home,
                cancelled: XCircle,
            }

            const statusLabels = {
                pending: 'Pendiente',
                paid: 'Pagado',
                processing: 'Procesando',
                shipped: 'Enviado',
                delivered: 'Entregado',
                cancelled: 'Cancelado',
            }

            const paymentLabel = paymentMethod === 'cod' ? 'Contraentrega' : 'Wompi'
            const formattedDate = date ? new Date(date).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''

            return {
                title: `Pedido ${title || 'Sin Número'} - $${total || 0}`,
                subtitle: `${formattedDate} | ${statusLabels[status as keyof typeof statusLabels] || status} | ${paymentLabel}`,
                media: statusIcons[status as keyof typeof statusIcons] || ShoppingBag
            }
        }
    }
})
