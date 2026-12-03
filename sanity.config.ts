'use client'

/**
 * This configuration is used to for the Sanity Studio that’s mounted on the `/app/admin/[[...tool]]/page.tsx` route
 */

import {visionTool} from '@sanity/vision'
import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {presentationTool} from 'sanity/presentation'

// Go to https://www.sanity.io/docs/api-versioning to learn how API versioning works
import {apiVersion, dataset, projectId} from './sanity/env'
import {schema} from './sanity/schemaTypes'
import {structure} from './sanity/structure'
import { SalesDashboard } from './sanity/components/SalesDashboard'
import { ReviewsSyncTool } from './sanity/components/ReviewsSyncTool'
import { BulkEditProducts } from './sanity/components/BulkEditProducts'
import { CalculadoraReport } from './sanity/components/CalculadoraReport'
import { BulkEditSublimados } from './sanity/components/BulkEditSublimados'
import { AutoColorGroups } from './sanity/components/AutoColorGroups'
import { DEFAULT_EVENT_TERMS } from './lib/event-terms-default'
import { SmsSender } from './sanity/components/SmsSender'
import WholesaleManagerWrapper from './sanity/components/WholesaleManager'
import { ChartBar, Star, Edit, Calculator, MessageSquare, Users, Layers, Scale } from 'lucide-react'
import { VolumePricingTool } from './sanity/components/VolumePricingTool'
import { DuplicateForDateAction } from './sanity/components/DuplicateForDateAction'
import { COMMERCIAL_DATES, nextSeasonDates } from './lib/commercial-dates'

// Documentos únicos del admin (los .documentId(...) de sanity/structure.ts)
const SINGLETON_IDS = new Set([
  'abandonedCartSettings', 'aiAdvisorSettings', 'benefitEvent', 'calculadoraSettings', 'conocenos-page', 'empresasPage', 'eventConfig',
  'fabricSettings', 'footer', 'globalSettings', 'header', 'homeBanners', 'homeConocenos', 'homeServices', 'homeStore',
  'personalizadoCTA', 'personalizadoFeatures', 'personalizadoHero', 'personalizadoInfo', 'personalizadoRequirements',
  'popupConfig', 'storeSettings', 'volumePricingSettings', 'whatsappMessages', 'whatsappSettings',
])

export default defineConfig({
  basePath: '/admin',
  projectId,
  dataset,
  // Add and edit the content schema in the './sanity/schemaTypes' folder
  schema: {
    types: schema.types,
    templates: (prev) => [
      // "Términos de Eventos" nuevo: precargado con el concurso de disfraces para editar a partir de ahí
      ...prev.map((t) =>
        t.id === 'eventTerms'
          ? {
              ...t,
              value: {
                title: DEFAULT_EVENT_TERMS.title,
                slug: { _type: 'slug', current: DEFAULT_EVENT_TERMS.slug },
                isActive: true,
                intro: DEFAULT_EVENT_TERMS.intro,
                lastUpdated: DEFAULT_EVENT_TERMS.lastUpdated,
                sections: DEFAULT_EVENT_TERMS.sections,
              },
            }
          : t
      ),
      // "+" en Catálogo → 🧻 Rollos cerrados: producto ya marcado como rollo
      { id: 'product-roll', title: 'Rollo cerrado', schemaType: 'product', value: { soldByRoll: true, title: 'Rollo ' } },
      // "+ → Colección de Halloween / Madres / Mundial…": colección precargada con textos, colores, fechas y etiqueta
      ...COMMERCIAL_DATES.map((d) => ({
        id: `commercialCollection-${d.id}`,
        title: `Colección de ${d.name}`,
        schemaType: 'commercialCollection',
        value: () => ({
          title: d.title,
          highlight: d.highlight,
          subtitle: d.subtitle,
          slug: {
            _type: 'slug',
            current: d.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
          },
          theme: d.theme,
          isActive: true,
          showOnHome: true,
          homeOrder: 1,
          showBanner: true,
          bannerStyle: 'muestrario',
          buttonText: 'Ver todas las telas',
          designTags: [d.id],
          ...nextSeasonDates(d),
        }),
      })),
      {
        id: 'imagenSublimada-by-category',
        title: 'Imagen Sublimada por Categoría',
        schemaType: 'imagenSublimada',
        parameters: [{ name: 'category', title: 'Categoría', type: 'string' }],
        value: ({ category }: { category: string }) => ({
          category,
          isActive: true,
        })
      }
    ]
  },
  document: {
    actions: (prev, context) => {
      // Documentos únicos (ajustes, popups, encabezado…): sin Borrar, Duplicar ni Despublicar.
      // Antes se podía borrar "Gestión de Popups" y la web se quedaba sin popups.
      if (context.documentId && SINGLETON_IDS.has(context.documentId.replace(/^drafts\./, ''))) {
        return prev.filter((action: any) => !['delete', 'duplicate', 'unpublish'].includes(action.action))
      }
      // Colecciones de temporada: "Duplicar para otra fecha" (Halloween, Madres, Mundial…)
      if (context.schemaType === 'commercialCollection') {
        return [...prev, DuplicateForDateAction]
      }
      // Prevent deleting the 'hilos' and 'tijeras' categories
      if (context.schemaType === 'category' && context.documentId && ['cat-hilos', 'cat-tijeras'].includes(context.documentId)) {
        return prev.filter((action: any) => action.action !== 'delete')
      }
      return prev
    }
  },
  tools: [
    {
      name: 'dashboard',
      title: 'Dashboard',
      icon: ChartBar,
      component: SalesDashboard,
    },
    {
      name: 'reviews-sync',
      title: 'Reseñas',
      icon: Star,
      component: ReviewsSyncTool,
    },
    {
      name: 'bulk-edit',
      title: 'Edición Masiva',
      icon: Edit,
      component: BulkEditProducts,
    },
    {
      name: 'precios-volumen',
      title: 'Precios por volumen',
      icon: Scale,
      component: VolumePricingTool,
    },
    {
      name: 'agrupar-colores',
      title: 'Agrupar Colores',
      icon: Layers,
      component: AutoColorGroups,
    },
    {
      name: 'calculadora-report',
      title: 'Reporte Calculadora',
      icon: Calculator,
      component: CalculadoraReport,
    },
    {
      name: 'bulk-edit-sublimados',
      title: 'Diseños Sublimados',
      icon: Edit,
      component: BulkEditSublimados,
    },
    {
      name: 'sms-sender',
      title: 'Enviar SMS',
      icon: MessageSquare,
      component: SmsSender,
    },
    {
      name: 'wholesale-manager',
      title: 'Gestión Mayoristas',
      icon: Users,
      component: WholesaleManagerWrapper,
    }
  ],
  plugins: [
    structureTool({structure}),
    // Vision is for querying with GROQ from inside the Studio
    // https://www.sanity.io/docs/the-vision-plugin
    visionTool({defaultApiVersion: apiVersion}),
    presentationTool({
      previewUrl: {
        draftMode: {
          enable: '/api/draft-mode/enable',
        },
      },
      resolve: {
        mainDocuments: [
          {
            route: '/blog/:slug',
            filter: `_type == "post" && slug.current == $slug`,
          },
        ],
        locations: {
          post: (doc: any) => {
            const href = doc?.slug?.current ? `/blog/${doc.slug.current}` : '/blogs'
            return {
              locations: [
                {
                  title: doc.title || 'Untitled',
                  href,
                },
                {
                  title: 'Blogs Index',
                  href: '/blogs',
                },
              ],
            }
          },
        } as any,
      },
    }),
  ],
})
