import { defineField, defineType } from 'sanity'
import { ShoppingBag } from 'lucide-react'

export const homeStore = defineType({
    name: 'homeStore',
    title: 'Configuración Tienda Inicio',
    type: 'document',
    icon: ShoppingBag,
    fields: [
        defineField({
            name: 'sublimadosProducts',
            title: 'Productos Sublimados (Inicio)',
            description: 'Selecciona los productos destacados que se mostrarán de primero en la pestaña SUBLIMADOS de la página de inicio (el catálogo rellenará las demás posiciones).',
            type: 'array',
            of: [
                {
                    type: 'reference',
                    to: [{ type: 'product' }]
                }
            ],
            validation: (Rule) => Rule.max(24)
        }),
        defineField({
            name: 'unicolorProducts',
            title: 'Productos Unicolor (Inicio)',
            description: 'Selecciona los productos destacados que se mostrarán de primero en la pestaña UNICOLOR de la página de inicio (el catálogo rellenará las demás posiciones agrupadas).',
            type: 'array',
            of: [
                {
                    type: 'reference',
                    to: [{ type: 'product' }]
                }
            ],
            validation: (Rule) => Rule.max(24)
        }),
        defineField({
            name: 'ofertasProducts',
            title: 'Telas de Ofertas (Inicio)',
            description: 'Telas que salen de primero en la sección "Ofertas" y en la pestaña OFERTAS del inicio, en este orden (arrástralas para ordenarlas). Después se completan con las telas rebajadas (precio de oferta o promoción activa).',
            type: 'array',
            of: [{ type: 'reference', to: [{ type: 'product' }], options: { disableNew: true } }],
            validation: (Rule) => Rule.max(24).unique(),
        }),
        defineField({
            name: 'ofertasOnlySelected',
            title: 'Ofertas: mostrar solo las elegidas',
            description: 'Encendido: "Ofertas" muestra únicamente las telas de arriba. Apagado: primero las elegidas y luego las demás rebajadas.',
            type: 'boolean',
            initialValue: false,
        }),
        defineField({
            name: 'bestSellersProducts',
            title: 'Telas de "Lo más vendido" (Inicio)',
            description: 'Telas que salen de primero en "Lo más vendido", en este orden. Después se completan con las más vendidas según los pedidos.',
            type: 'array',
            of: [{ type: 'reference', to: [{ type: 'product' }], options: { disableNew: true } }],
            validation: (Rule) => Rule.max(24).unique(),
        }),
        defineField({
            name: 'bestSellersOnlySelected',
            title: 'Lo más vendido: mostrar solo las elegidas',
            description: 'Encendido: "Lo más vendido" muestra únicamente las telas de arriba.',
            type: 'boolean',
            initialValue: false,
        }),
    ],
    preview: {
        prepare() {
            return {
                title: 'Configuración Tienda Inicio',
            }
        }
    }
})
