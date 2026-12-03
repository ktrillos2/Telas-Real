
import { defineField, defineType } from 'sanity'
import { RollMatchesPreview } from '../components/RollMatchesPreview'
import { colorField, fontField, effectField } from './styleFields'
import { BADGE_SHAPES } from '../../lib/badge-style'
import { Tag } from 'lucide-react'
import { CategorySublimadaInput } from '../components/CategorySublimadaInput'

export const product = defineType({
    name: 'product',
    title: 'Productos',
    type: 'document',
    icon: Tag,
    fields: [
        // 1. Información Básica y SEO
        defineField({
            name: 'title',
            title: 'Título del Producto',
            type: 'string',
            validation: (Rule) => Rule.required(),
        }),
        defineField({
            name: 'slug',
            title: 'Slug',
            type: 'slug',
            options: {
                source: 'title',
                maxLength: 96,
            },
            validation: (Rule) => Rule.required().custom((value: any) => (value?.current && /\s/.test(value.current) ? 'El slug no puede contener espacios (genera URLs rotas). Usa guiones.' : true)),
        }),
        defineField({
            name: 'description',
            title: 'Descripción (HTML)',
            type: 'text', // Using text to store HTML content as string
            rows: 5,
        }),
        defineField({
            name: 'descriptionShort',
            title: 'Descripción Corta',
            type: 'text',
            rows: 3,
        }),
        defineField({
            name: 'seoTitle',
            title: 'Metatítulo (SEO)',
            type: 'string',
        }),
        defineField({
            name: 'seoDescription',
            title: 'Metadescripción (SEO)',
            type: 'text',
            rows: 3,
        }),
        defineField({
            name: 'badge',
            title: 'Etiqueta (Badge)',
            type: 'string',
            description: 'Texto corto para destacar el producto en la tienda (Ej: OFERTA, NUEVO, TOP).',
        }),
        defineField({
            name: 'offerBadgeText',
            title: 'Texto de la etiqueta de oferta',
            type: 'string',
            description: 'La etiqueta roja que sale sola cuando el producto tiene precio rebajado. Vacío = "OFERTA". Escribe "-" para no mostrarla. Se cambia en masa desde "Edición Masiva".',
        }),
        defineField({
            name: 'badgeStartDate',
            title: 'Etiqueta visible desde (opcional)',
            type: 'datetime',
            description: 'La etiqueta aparece a partir de esta fecha y hora. Vacío = desde ya.',
            hidden: ({ document }) => !document?.badge,
        }),
        defineField({
            name: 'badgeEndDate',
            title: 'Etiqueta visible hasta (opcional)',
            type: 'datetime',
            description: 'La etiqueta desaparece sola en esta fecha y hora. Vacío = sin fecha de fin.',
            hidden: ({ document }) => !document?.badge,
            validation: (Rule) =>
                Rule.custom((end, context) => {
                    const start = (context.document as any)?.badgeStartDate
                    return end && start && new Date(end as string) <= new Date(start) ? 'Debe ser posterior a "visible desde".' : true
                }),
        }),
        defineField({
            name: 'badgeStyle',
            title: 'Estilo de la etiqueta',
            type: 'object',
            description: 'Vacío = como siempre (rojo con letra blanca). También se cambia en masa desde "Edición Masiva".',
            hidden: ({ document }) => !document?.badge,
            options: { collapsible: true, collapsed: true },
            fields: [
                colorField('bgColor', 'Color de fondo'),
                colorField('textColor', 'Color del texto'),
                fontField('font', 'Tipografía'),
                effectField('effect', 'Efecto', { description: 'Neón = brillo alrededor; Resaltado = borde de color.' }),
                colorField('effectColor', 'Color del brillo / borde', {
                    hidden: ({ parent }: any) => !parent?.effect || parent?.effect === 'none' || parent?.effect === 'shadow',
                }),
                defineField({
                    name: 'shape',
                    title: 'Forma',
                    type: 'string',
                    options: { list: BADGE_SHAPES.map((x) => ({ title: x.title, value: x.value })), layout: 'radio', direction: 'horizontal' },
                    initialValue: 'pill',
                }),
            ],
        }),

        // 2. Precios
        defineField({
            name: 'price',
            title: 'Precio Normal',
            type: 'number',
            validation: (Rule) => Rule.required().min(0),
        }),
        defineField({
            name: 'salePrice',
            title: 'Precio Rebajado',
            type: 'number',
            description: 'Dejar en 0 si no hay oferta',
        }),
        defineField({
            name: 'pricePerKilo',
            title: 'Precio por Kilo',
            type: 'number',
            validation: (Rule) => Rule.min(0),
        }),
        defineField({
            name: 'rendimiento',
            title: 'Rendimiento Individual (m / kilo)',
            type: 'string',
            description: 'Rendimiento personalizado de esta tela (ej. "3.2" o "3.2 m/kg"). Si se deja vacío, tomará el rendimiento predeterminado de su categoría.',
        }),

        // 3. Inventario y Stock
        defineField({
            name: 'stockStatus',
            title: 'Estado de Stock',
            type: 'string',
            options: {
                list: [
                    { title: 'En Stock', value: 'inStock' },
                    { title: 'Agotado', value: 'outOfStock' },
                    { title: 'Bajo Pedido', value: 'onBackorder' },
                ],
                layout: 'radio'
            },
            initialValue: 'inStock'
        }),
        defineField({
            name: 'inventory',
            title: 'Cantidad de Stock',
            type: 'number',
        }),
        defineField({
            name: 'isVisible',
            title: 'Mostrar en tienda (Siempre visible)',
            description: 'Si está activo, el producto se mostrará en la tienda incluso si está agotado. Si está desactivado, el producto se ocultará automáticamente cuando se agote.',
            type: 'boolean',
            initialValue: false
        }),
        // Rollos cerrados: se crean desde Catálogo → 🧻 Rollos cerrados (ahí queda activado solo)
        defineField({
            name: 'soldByRoll',
            title: 'Producto de venta por rollo cerrado',
            type: 'boolean',
            initialValue: false,
            hidden: true,
        }),
        defineField({
            name: 'rollLink',
            title: '🧻 Telas por metros de este rollo',
            description: 'En la página de las telas que coincidan aparecerá "Metros | Rollo" y, al elegir rollo, se muestran las fotos y el precio de este producto. Entre filtros distintos deben cumplirse todos (ej. categoría Rib Y tono Claros); dentro de un mismo filtro basta con uno. Las telas elegidas a mano se vinculan siempre.',
            type: 'object',
            hidden: ({ document }) => !document?.soldByRoll,
            options: { collapsible: false },
            fields: [
                defineField({ name: 'categories', title: 'Categorías', type: 'array', of: [{ type: 'reference', to: [{ type: 'category' }], options: { disableNew: true } }] }),
                defineField({ name: 'usages', title: 'Usos', type: 'array', of: [{ type: 'reference', to: [{ type: 'usage' }], options: { disableNew: true } }] }),
                defineField({ name: 'tones', title: 'Tonos', type: 'array', of: [{ type: 'reference', to: [{ type: 'tone' }], options: { disableNew: true } }] }),
                defineField({
                    name: 'keywords',
                    title: 'Palabras en el nombre',
                    type: 'array',
                    of: [{ type: 'string' }],
                    options: { layout: 'tags' },
                    description: 'Ej: "rib pitillo". La tela debe tener todas las palabras de alguna de las etiquetas.',
                }),
                defineField({
                    name: 'products',
                    title: 'Telas elegidas a mano',
                    type: 'array',
                    of: [{ type: 'reference', to: [{ type: 'product' }], options: { disableNew: true, filter: 'soldByRoll != true' } }],
                }),
                defineField({
                    name: 'matches',
                    title: 'Telas vinculadas',
                    type: 'string',
                    readOnly: true,
                    components: { input: RollMatchesPreview },
                }),
            ],
        }),
        // Campo anterior (lista a mano): se sigue leyendo para no perder vínculos ya hechos
        defineField({
            name: 'rollFor',
            title: 'Tela por metros de este rollo (anterior)',
            type: 'array',
            of: [{ type: 'reference', to: [{ type: 'product' }], options: { disableNew: true } }],
            hidden: ({ document }) => !document?.soldByRoll || !(document as any)?.rollFor?.length,
            description: 'Vínculos hechos antes. Puedes pasarlos a "Telas elegidas a mano" y vaciar esta lista.',
        }),
        defineField({
            name: 'designSelectionEnabled',
            title: 'Habilitar Selección de Diseño (Sublimación)',
            description: 'Activa esta opción para que este producto funcione como Tela Sublimada (el cliente podrá elegir de la galería de diseños o subir su archivo PDF).',
            type: 'boolean',
            initialValue: false
        }),
        defineField({
            name: 'designCategory',
            title: 'Categoría de Diseños a Mostrar',
            description: 'Selecciona la categoría de diseños sublimados que se mostrarán para este producto en la tienda.',
            type: 'string',
            components: {
                input: CategorySublimadaInput,
            },
            hidden: ({ document }) => !document?.designSelectionEnabled
        }),
        defineField({
            name: 'customDesignCategory',
            title: 'Otra Categoría de Diseño (Texto Libre)',
            description: 'Opcional: Si deseas asignar una categoría personalizada que no esté en la lista superior, escribe su nombre exacto aquí.',
            type: 'string',
            hidden: ({ document }) => !document?.designSelectionEnabled
        }),

        // 4. Clasificación (Usos y Tonos)
        defineField({
            name: 'usages',
            title: 'Usos',
            description: 'Selecciona los usos aplicables para este producto',
            type: 'array',
            of: [{ type: 'reference', to: { type: 'usage' } }]
        }),
        defineField({
            name: 'tones',
            title: 'Tonos',
            description: 'Selecciona los tonos disponibles',
            type: 'array',
            of: [{ type: 'reference', to: { type: 'tone' } }]
        }),

        // 5. Atributos y Multimedia
        defineField({
            name: 'attributes',
            title: 'Atributos',
            type: 'array',
            of: [{
                type: 'object',
                fields: [
                    { name: 'name', type: 'string', title: 'Nombre (ej. Ancho)' },
                    { name: 'value', type: 'string', title: 'Valor (ej. 1.55 metros)' },
                    { name: 'visible', type: 'boolean', title: 'Visible', initialValue: true },
                    { name: 'global', type: 'boolean', title: 'Global', initialValue: true }
                ]
            }]
        }),
        defineField({
            name: 'images',
            title: 'Imágenes',
            type: 'array',
            of: [{
                type: 'image',
                options: { hotspot: true },
                fields: [
                    {
                        name: 'alt',
                        type: 'string',
                        title: 'Texto Alternativo (Alt)',
                        description: 'Descripción para SEO y accesibilidad (ej. "Tela algodón rojo estampado flores")',
                    }
                ]
            }],
        }),

        defineField({
            name: 'colorGroup',
            title: 'Grupo de colores',
            type: 'string',
            description: 'Los productos con el mismo grupo se muestran como una sola tela con selector de color (ej. "Jacquard Fit"). Se llena automáticamente desde la herramienta "Agrupar Colores". Déjalo vacío si la tela tiene un solo color.',
        }),
        defineField({
            name: 'variantLine',
            title: 'Línea / Subcategoría de color',
            type: 'string',
            description: 'Agrupa los colores de una misma tela en la ficha (ej. "Unicolor" o "Crispo" en Satín). Los colores con la misma línea se muestran juntos. Si se deja vacío y el nombre contiene "Crispo", se agrupa como Crispo.',
        }),
        defineField({
            name: 'specSheetImage',
            title: 'Imagen de Ficha Técnica (campo antiguo)',
            type: 'image',
            description: 'Ya no se usa: la ficha técnica va como una foto más en "Imágenes". En Edición Masiva → "Mover a las fotos" se pasa automáticamente.',
            hidden: ({ document }) => !document?.specSheetImage,
            fields: [
                {
                    name: 'alt',
                    type: 'string',
                    title: 'Texto Alternativo (Alt)',
                },
            ],
        }),

        defineField({
            name: 'categories',
            title: 'Categorías',
            type: 'array',
            of: [{ type: 'reference', to: { type: 'category' } }]
        }),

        // 6. Dimensiones y Peso para Envío (Coordinadora)
        defineField({
            name: 'shipping',
            title: 'Dimensiones y Peso para Envío (Coordinadora)',
            description: 'Dimensiones y peso físico real del producto para cotización exacta de fletes.',
            type: 'object',
            options: { collapsible: true, collapsed: false },
            fields: [
                {
                    name: 'weightKg',
                    title: 'Peso en Kilogramos (kg)',
                    description: 'Peso físico real por metro o unidad (ej: 0.35 para 350 gramos).',
                    type: 'number',
                    validation: (Rule) => Rule.min(0),
                },
                {
                    name: 'heightCm',
                    title: 'Alto (cm)',
                    description: 'Alto físico en centímetros.',
                    type: 'number',
                    validation: (Rule) => Rule.min(0),
                },
                {
                    name: 'widthCm',
                    title: 'Ancho (cm)',
                    description: 'Ancho físico en centímetros.',
                    type: 'number',
                    validation: (Rule) => Rule.min(0),
                },
                {
                    name: 'lengthCm',
                    title: 'Largo (cm)',
                    description: 'Largo físico en centímetros.',
                    type: 'number',
                    validation: (Rule) => Rule.min(0),
                },
                {
                    name: 'ubl',
                    title: 'Código UBL / Nivel de Empaque (Opcional)',
                    description: 'Código UBL si aplica (por defecto "0").',
                    type: 'string',
                    initialValue: '0',
                },
            ],
        }),
    ],
    preview: {
        select: {
            title: 'title',
            subtitle: 'price',
            media: 'images.0.asset'
        },
        prepare(selection) {
            const { title, subtitle, media } = selection
            return {
                title: title,
                subtitle: subtitle ? `$${subtitle}` : 'Sin precio',
                media: media
            }
        }
    }
})
