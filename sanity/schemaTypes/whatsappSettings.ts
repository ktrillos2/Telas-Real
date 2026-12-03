import { defineField, defineType } from 'sanity'
import { MessageCircle } from 'lucide-react'

export const whatsappSettings = defineType({
    name: 'whatsappSettings',
    title: 'Configuración de WhatsApp',
    type: 'document',
    icon: MessageCircle,
    fields: [
        defineField({
            name: 'whatsappNumber',
            title: 'WhatsApp de Contacto',
            type: 'string',
            description: 'Número de contacto general (ej: +573001234567). Los mensajes con código que salen de la web van al número de e-commerce (abajo).',
        }),
        defineField({
            name: 'ecommerceWhatsappNumber',
            title: 'WhatsApp de e-commerce (mensajes con código)',
            type: 'string',
            description:
                'Los mensajes que salen de la web con "Código: WEB-…" llegan aquí: "Comprar por WhatsApp" del carrito (pedidos y carritos), el botón de WhatsApp de la ficha y el botón flotante. Vacío = +57 315 902 1516.',
            initialValue: '+57 315 902 1516',
        }),
        defineField({
            name: 'whatsappMessage',
            title: 'Mensaje de WhatsApp',
            type: 'string',
            description: 'Mensaje predeterminado que aparecerá escrito al hacer clic en el botón flotante',
        }),
    ],
})
