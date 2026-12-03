import { colorField, fontField, effectField } from './styleFields'
import { BADGE_SHAPES } from '../../lib/badge-style'

import { defineField, defineType } from 'sanity'
import { Image } from 'lucide-react'
import { CategorySublimadaInput } from '../components/CategorySublimadaInput'
import { DESIGN_TAG_OPTIONS } from '../../lib/commercial-dates'

export const imagenSublimada = defineType({
    name: 'imagenSublimada',
    title: 'Imágenes Sublimadas',
    type: 'document',
    icon: Image,
    // Sin borradores: lo que se crea o edita queda publicado de inmediato. Antes los diseños
    // creados/editados sin pulsar "Publish" se veían activos en el admin pero no en la tienda.
    liveEdit: true,
    fields: [
        defineField({
            name: 'name',
            title: 'Nombre del Archivo',
            type: 'string',
        }),
        defineField({
            name: 'image',
            title: 'Imagen',
            type: 'image',
            options: {
                hotspot: true,
            },
        }),
        defineField({
            name: 'category',
            title: 'Categoría (Tela Sublimada)',
            type: 'string',
            description: 'Selecciona o escribe el tipo de tela sublimada para este diseño',
            components: {
                input: CategorySublimadaInput,
            },
        }),
        defineField({
            name: 'subcategory',
            title: 'Subcategoría',
            type: 'string',
        }),
        defineField({
            name: 'tags',
            title: 'Fechas / etiquetas',
            type: 'array',
            of: [{ type: 'string' }],
            options: { list: DESIGN_TAG_OPTIONS, layout: 'grid' },
            description:
                'Para armar colecciones por fecha comercial sin importar la tela (Colecciones Comerciales → "Agregar solos los diseños de estas fechas"). También sirve una subcategoría con el mismo nombre.',
        }),
        defineField({
            name: 'badge',
            title: 'Etiqueta del diseño (opcional)',
            type: 'string',
            description: 'Texto corto sobre la miniatura del diseño en cualquier tela (ej. NUEVO, HALLOWEEN, TOP). Varias separadas por coma. Se pone en masa desde la herramienta "Diseños Sublimados" → "Etiqueta de los diseños".',
        }),
        defineField({
            name: 'badgeStartDate',
            title: 'Etiqueta visible desde (opcional)',
            type: 'datetime',
            hidden: ({ document }) => !document?.badge,
        }),
        defineField({
            name: 'badgeEndDate',
            title: 'Etiqueta visible hasta (opcional)',
            type: 'datetime',
            hidden: ({ document }) => !document?.badge,
        }),
        defineField({
            name: 'badgeStyle',
            title: 'Estilo de la etiqueta',
            type: 'object',
            description: 'Vacío = rojo con letra blanca.',
            hidden: ({ document }) => !document?.badge,
            options: { collapsible: true, collapsed: true },
            fields: [
                colorField('bgColor', 'Color de fondo'),
                colorField('textColor', 'Color del texto'),
                fontField('font', 'Tipografía'),
                effectField('effect', 'Efecto'),
                colorField('effectColor', 'Color del brillo / borde'),
                defineField({
                    name: 'shape',
                    title: 'Forma',
                    type: 'string',
                    options: { list: BADGE_SHAPES.map((x) => ({ title: x.title, value: x.value })), layout: 'radio', direction: 'horizontal' },
                    initialValue: 'pill',
                }),
            ],
        }),
        defineField({
            name: 'isActive',
            title: 'Activo',
            description: 'Activa o desactiva este diseño para que sea visible (o no).',
            type: 'boolean',
            initialValue: true,
        }),
    ],
    preview: {
        select: {
            title: 'name',
            subtitle: 'category',
            media: 'image',
        },
    },
})
