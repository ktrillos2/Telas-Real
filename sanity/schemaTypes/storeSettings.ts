import { defineArrayMember, defineField, defineType } from 'sanity'
import { SlidersHorizontal } from 'lucide-react'

const menuLink = defineArrayMember({
  type: 'object',
  name: 'menuLink',
  fields: [
    defineField({ name: 'label', title: 'Texto', type: 'string', validation: (R) => R.required() }),
    defineField({ name: 'url', title: 'Enlace', type: 'string', description: 'Ruta de la web (ej. /preguntas-frecuentes) o enlace completo.', validation: (R) => R.required() }),
    defineField({ name: 'highlight', title: 'Destacado', type: 'boolean', initialValue: false }),
    defineField({
      name: 'children',
      title: 'Sub-opciones (opcional)',
      type: 'array',
      description: 'Opciones de esta opción del menú: se muestran debajo, con sangría.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'menuSubLink',
          fields: [
            defineField({ name: 'label', title: 'Texto', type: 'string', validation: (R) => R.required() }),
            defineField({ name: 'url', title: 'Enlace', type: 'string', validation: (R) => R.required() }),
          ],
          preview: { select: { title: 'label', subtitle: 'url' } },
        }),
      ],
    }),
  ],
  preview: { select: { title: 'label', subtitle: 'url', h: 'highlight' }, prepare: ({ title, subtitle, h }) => ({ title: `${h ? '⭐ ' : ''}${title}`, subtitle }) },
})

/** Ajustes que antes estaban fijos en el código (ver lib/store-settings.ts). */
export const storeSettings = defineType({
  name: 'storeSettings',
  title: 'Ajustes de la tienda',
  type: 'document',
  icon: SlidersHorizontal,
  groups: [
    { name: 'pagos', title: 'Pagos', default: true },
    { name: 'menus', title: 'Menús' },
    { name: 'ia', title: 'Asesor IA' },
    { name: 'web', title: 'Secciones y botones' },
    { name: 'seo', title: 'Texto SEO del inicio' },
  ],
  fields: [
    defineField({ name: 'codMin', title: 'Contraentrega: compra mínima ($)', type: 'number', group: 'pagos', initialValue: 60000 }),
    defineField({ name: 'codMax', title: 'Contraentrega: compra máxima ($)', type: 'number', group: 'pagos', initialValue: 100000 }),
    defineField({
      name: 'interestLinks',
      title: 'Menú "De tu interés"',
      description: 'Ya no se usa: los enlaces del menú se editan en Encabezado → Menú Principal.',
      type: 'array',
      group: 'menus',
      of: [menuLink],
    }),
    defineField({ name: 'aboutLinks', title: 'Menú "Sobre Nosotros"', description: 'Ya no se usa: los enlaces del menú se editan en Encabezado → Menú Principal.', type: 'array', group: 'menus', of: [menuLink] }),
    defineField({ name: 'aiEnabled', title: 'Mostrar el botón "Asesor IA"', type: 'boolean', group: 'ia', initialValue: true }),
    defineField({ name: 'aiWelcome', title: 'Saludo del asesor', type: 'text', rows: 3, group: 'ia' }),
    defineField({ name: 'aiSuggestions', title: 'Sugerencias para tocar', type: 'array', of: [{ type: 'string' }], group: 'ia' }),
    defineField({
      name: 'showCommercialCollections',
      title: 'Mostrar colecciones comerciales en el inicio',
      type: 'boolean',
      group: 'web',
      initialValue: false,
      description: 'Ej. "Telas para Navidad". Las colecciones se editan en Promociones y Eventos → Colecciones Comerciales.',
    }),
    defineField({ name: 'showWhatsappCheckout', title: 'Botón "Comprar por WhatsApp" en el carrito', type: 'boolean', group: 'web', initialValue: true }),
    defineField({
      name: 'allowCustomDesignUpload',
      title: 'Telas sublimadas: permitir subir diseño propio (PDF)',
      description: 'Apágalo para que en la ficha de las telas sublimadas solo se puedan elegir diseños de la galería (se oculta el botón «Subir mi propio diseño»).',
      type: 'boolean',
      group: 'web',
      initialValue: true,
    }),
    defineField({ name: 'showAddedBubble', title: 'Globito "¡Agregado al carrito!"', type: 'boolean', group: 'web', initialValue: true }),
    defineField({ name: 'homeSeoEnabled', title: 'Mostrar el texto SEO al final del inicio', type: 'boolean', group: 'seo', initialValue: true }),
    defineField({
      name: 'homeSeoTitle',
      title: 'Título de la sección',
      type: 'string',
      group: 'seo',
      description: 'Usa la búsqueda principal, ej. "Telas por metro y por rollo en Colombia". Vacío = texto por defecto.',
    }),
    defineField({
      name: 'homeSeoText',
      title: 'Texto',
      type: 'text',
      rows: 10,
      group: 'seo',
      description: 'Separa los párrafos con una línea en blanco. Escribe natural, mencionando "telas por metro", "por rollo", "al por mayor", ciudades y tipos de tela. Vacío = texto por defecto.',
    }),
    defineField({
      name: 'homeSeoLinks',
      title: 'Enlaces a categorías',
      type: 'array',
      group: 'seo',
      of: [menuLink],
      description: 'Botones debajo del texto hacia las categorías más buscadas. Vacío = enlaces por defecto.',
    }),
  ],
  preview: { prepare: () => ({ title: 'Ajustes de la tienda' }) },
})
