import { Image, Users, Folder, Building2, Settings, History, LifeBuoy, Briefcase, Star, CalendarDays, Plus } from 'lucide-react'
import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list'
import type { StructureResolver } from 'sanity/structure'
import { COMMERCIAL_DATES } from '../lib/commercial-dates'

export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('Panel Administrativo')
    .items([
      // 1. Diseños Sublimados (Categorizados dinámicamente)
      S.listItem()
        .title('Diseños Sublimados')
        .icon(Image)
        .child(async () => {
          let catNames: string[] = []
          try {
            const client = context.getClient({ apiVersion: '2024-01-01' })
            const registeredDocs = await client.fetch<Array<{ name: string }>>(
              `*[_type == "categoriaSublimada" && isActive != false && defined(name)] | order(order asc, name asc) { name }`
            )
            catNames = Array.from(
              new Set(
                (registeredDocs || [])
                  .map((c) => c.name?.trim().toUpperCase())
                  .filter(Boolean)
              )
            )
          } catch (error) {
            console.error('Error al cargar categorías sublimadas en structure:', error)
          }

          return S.list()
            .title('Organización de Diseños y Telas Sublimadas')
            .items([
              S.listItem()
                .title('Todas las Imágenes de Diseños')
                .child(S.documentTypeList('imagenSublimada').title('Todas las Imágenes')),
              S.listItem()
                .title('Categorías de Sublimación')
                .icon(Folder)
                .child(S.documentTypeList('categoriaSublimada').title('Categorías de Sublimación')),
              S.listItem()
                .title('Telas Sublimadas (Productos)')
                .child(
                  S.documentTypeList('product')
                    .title('Telas Sublimadas')
                    .filter('_type == "product" && (designSelectionEnabled == true || title match "*sublimad*" || count(categories[@->slug.current match "*sublimad*"]) > 0)')
                ),
              S.divider(),
              // Carpetas por Categoría (100% dinámicas según las categorías activas en Sanity)
              ...catNames.map((category) =>
                S.listItem()
                  .title(category)
                  .child(
                    S.documentTypeList('imagenSublimada')
                      .title(category)
                      .filter('_type == "imagenSublimada" && (category == $category || category match $category)')
                      .params({ category })
                      .initialValueTemplates([
                        S.initialValueTemplateItem('imagenSublimada-by-category', { category })
                      ])
                  )
              ),
              S.divider(),
              S.listItem()
                .title('Otras / Sin Categoría')
                .child(
                  S.documentTypeList('imagenSublimada')
                    .title('Otras')
                    .filter('_type == "imagenSublimada" && !(category in $catNames)')
                    .params({ catNames })
                ),
            ])
        }),

      S.divider(),

      // Página de Inicio Group
      S.listItem()
        .title('Página de Inicio')
        .child(
          S.list()
            .title('Secciones Inicio')
            .items([
              S.listItem()
                .title('Sección de Banners')
                .child(
                  S.document()
                    .schemaType('homeBanners')
                    .documentId('homeBanners')
                    .title('Sección de Banners')
                ),
              S.listItem()
                .title('Sección Conócenos')
                .child(
                  S.document()
                    .schemaType('homeConocenos')
                    .documentId('homeConocenos')
                    .title('Sección Conócenos')
                ),
              S.listItem()
                .title('Servicios Especiales')
                .child(
                  S.document()
                    .schemaType('homeServices')
                    .documentId('homeServices')
                    .title('Servicios Especiales')
                ),
              S.listItem()
                .title('Configuración Tienda Inicio')
                .child(
                  S.document()
                    .schemaType('homeStore')
                    .documentId('homeStore')
                    .title('Configuración Tienda Inicio')
                ),
            ])
        ),
      S.listItem()
        .title('Página Conócenos')
        .child(
          S.document()
            .schemaType('conocenosPage')
            .documentId('conocenos-page')
            .title('Contenido Conócenos')
        ),

      S.listItem()
        .title('Página Empresas (B2B)')
        .child(
          S.document()
            .schemaType('empresasPage')
            .documentId('empresasPage')
            .title('Contenido Empresas (B2B)')
        ),

      S.listItem()
        .title('Whatsapp')
        .child(
          S.list()
            .title('Whatsapp')
            .items([
              S.listItem()
                .title('Botón de WhatsApp de la web')
                .child(
                  S.document()
                    .schemaType('whatsappSettings')
                    .documentId('whatsappSettings')
                    .title('Configuración de WhatsApp')
                ),
              S.listItem()
                .title('Contactos desde la web (código de origen)')
                .child(
                  S.documentTypeList('whatsappLead')
                    .title('Contactos WhatsApp desde la web')
                    .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .title('Mensajes automáticos de pedidos')
                .child(
                  S.document()
                    .schemaType('whatsappMessages')
                    .documentId('whatsappMessages')
                    .title('Mensajes automáticos de WhatsApp')
                ),
            ])
        ),


      S.listItem()
        .title('Tiendas')
        .child(S.documentTypeList('store').title('Tiendas')),

      S.listItem()
        .title('Vacantes y Empleo (Trabaja con Nosotros)')
        .icon(Briefcase)
        .child(
          S.documentTypeList('jobVacancy')
            .title('Vacantes y Convocatorias')
            .defaultOrdering([
              { field: 'isOpen', direction: 'desc' },
              { field: 'order', direction: 'asc' },
              { field: '_createdAt', direction: 'desc' },
            ])
        ),

      S.listItem()
        .title('Videos Verticales (Reels)')
        .child(S.documentTypeList('shortVideo').title('Videos Verticales')),

      S.listItem()
        .title('Promociones y Eventos')
        .child(
          S.list()
            .title('Promociones y Eventos')
            .items([
              S.listItem()
                .title('⚡ Promociones Activas (Solo 1 a la vez)')
                .child(
                  S.documentTypeList('eventSettings')
                    .title('Promociones y Descuentos — Solo una puede estar activa')
                    .defaultOrdering([{ field: 'isActive', direction: 'desc' }, { field: 'title', direction: 'asc' }])
                ),
              // Arrastrar ⠿ cambia el orden en el inicio (campo orderRank)
              orderableDocumentListDeskItem({
                type: 'commercialCollection',
                id: 'colecciones-temporada',
                title: '🗓️ Colecciones de temporada (Navidad, Halloween, Madres…)',
                icon: CalendarDays,
                S,
                context,
                createIntent: false,
                // "+": colección en blanco o precargada para cada fecha comercial
                menuItems: [
                  S.menuItem()
                    .title('Nueva colección en blanco')
                    .icon(Plus)
                    .intent({ type: 'create', params: { type: 'commercialCollection', template: 'commercialCollection' } })
                    .serialize(),
                  ...COMMERCIAL_DATES.map((d) =>
                    S.menuItem()
                      .title(`Nueva: ${d.name}`)
                      .intent({ type: 'create', params: { type: 'commercialCollection', template: `commercialCollection-${d.id}` } })
                      .serialize()
                  ),
                ],
              }),
              S.listItem()
                .title('🛒 Recuperación de carritos abandonados')
                .child(
                  S.document()
                    .schemaType('abandonedCartSettings')
                    .documentId('abandonedCartSettings')
                    .title('Recuperación de carritos')
                ),
              S.listItem()
                .title('🎟️ Cupones de Descuento')
                .child(
                  S.documentTypeList('coupon')
                    .title('Cupones de Descuento')
                    .defaultOrdering([{ field: 'isActive', direction: 'desc' }, { field: '_createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .title('📜 Términos de Eventos')
                .child(
                  S.documentTypeList('eventTerms')
                    .title('Términos y condiciones de eventos')
                    .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .title('Evento: La Polla')
                .child(
                  S.document()
                    .schemaType('eventConfig')
                    .documentId('eventConfig')
                    .title('Configuración La Polla')
                ),
              S.listItem()
                .title('Beneficio Liquidación (Obsequio)')
                .child(
                  S.document()
                    .schemaType('benefitEvent')
                    .documentId('benefitEvent')
                    .title('Configuración de Beneficio')
                ),
            ])
        ),

      S.listItem()
        .title('Catálogo')
        .child(
          S.list()
            .title('Catálogo')
            .items([
              S.listItem()
                .title('Productos (Todos)')
                .child(S.documentTypeList('product').title('Todos los Productos')),

              // Rollos cerrados: producto aparte vinculado a telas por categoría, uso, tono, nombre o a mano
              S.listItem()
                .title('🧻 Rollos cerrados')
                .child(
                  S.documentTypeList('product')
                    .title('Rollos cerrados')
                    .filter('_type == "product" && soldByRoll == true')
                    .initialValueTemplates([S.initialValueTemplateItem('product-roll')])
                ),

              S.listItem()
                .title('Telas Sublimadas')
                .child(
                  S.documentTypeList('product')
                    .title('Telas Sublimadas')
                    .filter('_type == "product" && (designSelectionEnabled == true || title match "*sublimad*" || count(categories[@->slug.current match "*sublimad*"]) > 0)')
                ),

              S.listItem()
                .title('Categorías')
                .child(S.documentTypeList('category').title('Todas las Categorías')),
              S.listItem()
                .title('Usos')
                .child(S.documentTypeList('usage').title('Todos los Usos')),
              S.listItem()
                .title('Avatares de Usos (Tienda)')
                .child(
                  S.documentTypeList('storeAvatar')
                    .title('Avatares de Usos — círculos de la tienda')
                    .defaultOrdering([{ field: 'order', direction: 'asc' }])
                ),
              S.listItem()
                .title('Tonos')
                .child(S.documentTypeList('tone').title('Todos los Tonos')),
              S.listItem()
                .title('💲 Precios por volumen (lista PRECIOS WEB)')
                .child(
                  S.list()
                    .title('Precios por volumen')
                    .items([
                      S.listItem()
                        .title('Configuración (rangos de kilos)')
                        .child(S.document().schemaType('volumePricingSettings').documentId('volumePricingSettings').title('Configuración de precios por volumen')),
                      S.listItem()
                        .title('Referencias de la lista')
                        .child(S.documentTypeList('priceListItem').title('Referencias').defaultOrdering([{ field: 'name', direction: 'asc' }])),
                    ])
                ),
            ])
        ),

      S.listItem()
        .title('Reseñas de Productos (Clientes)')
        .icon(Star)
        .child(
          S.documentTypeList('productReview')
            .title('Reseñas de Productos')
            .defaultOrdering([{ field: 'createdAt', direction: 'desc' }])
        ),

      S.listItem()
        .title('Reseñas de Google')
        .child(S.documentTypeList('review').title('Reseñas de Google')),

      S.listItem()
        .title('Blog')
        .child(S.documentTypeList('post').title('Artículos')),

      // Página Personalizado Group
      S.listItem()
        .title('Página Personalizado')
        .child(
          S.list()
            .title('Secciones Personalizado')
            .items([
              S.listItem()
                .title('Hero')
                .child(
                  S.document()
                    .schemaType('personalizadoHero')
                    .documentId('personalizadoHero')
                    .title('Hero Personalizado')
                ),
              S.listItem()
                .title('Grilla de Características')
                .child(
                  S.document()
                    .schemaType('personalizadoFeatures')
                    .documentId('personalizadoFeatures')
                    .title('Grilla de Características')
                ),
              S.listItem()
                .title('Info y Tarifas')
                .child(
                  S.document()
                    .schemaType('personalizadoInfo')
                    .documentId('personalizadoInfo')
                    .title('Info y Tarifas')
                ),
              S.listItem()
                .title('Requisitos y Validación')
                .child(
                  S.document()
                    .schemaType('personalizadoRequirements')
                    .documentId('personalizadoRequirements')
                    .title('Requisitos y Validación')
                ),
              S.listItem()
                .title('Llamada a la Acción (CTA)')
                .child(
                  S.document()
                    .schemaType('personalizadoCTA')
                    .documentId('personalizadoCTA')
                    .title('Llamada a la Acción (CTA)')
                ),
            ])
        ),



      S.listItem()
        .title('Ventas')
        .child(
          S.list()
            .title('Ventas')
            .items([
              S.listItem()
                .title('Pedidos')
                .child(
                  S.list()
                    .title('Filtros de Pedidos')
                    .items([
                      S.listItem()
                        .title('Todos los Pedidos')
                        .child(
                          S.documentTypeList('order')
                            .title('Todos los Pedidos')
                            .defaultOrdering([
                              { field: 'date', direction: 'desc' },
                              { field: 'orderNumber', direction: 'desc' }
                            ])
                        ),
                      S.divider(),
                      S.listItem()
                        .title('Por Estado')
                        .child(
                          S.list()
                            .title('Estado del Pedido')
                            .items([
                              S.listItem()
                                .title('Pendientes')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Pendientes')
                                    .filter('_type == "order" && status == "pending"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Pagados')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Pagados')
                                    .filter('_type == "order" && status == "paid"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Procesando')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Procesando')
                                    .filter('_type == "order" && status == "processing"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Enviados')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Enviados')
                                    .filter('_type == "order" && status == "shipped"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Completados (Entregados)')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Completados (Entregados)')
                                    .filter('_type == "order" && status == "delivered"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Cancelados')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Cancelados')
                                    .filter('_type == "order" && status == "cancelled"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                            ])
                        ),
                      S.divider(),
                      S.listItem()
                        .title('Por Método de Pago')
                        .child(
                          S.list()
                            .title('Método de Pago')
                            .items([
                              S.listItem()
                                .title('Contraentrega')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Contraentrega')
                                    .filter('_type == "order" && paymentMethod == "cod"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                              S.listItem()
                                .title('Wompi')
                                .child(
                                  S.documentTypeList('order')
                                    .title('Wompi')
                                    .filter('_type == "order" && paymentMethod == "wompi"')
                                    .defaultOrdering([
                                      { field: 'date', direction: 'desc' },
                                      { field: 'orderNumber', direction: 'desc' }
                                    ])
                                ),
                            ])
                        )
                    ])
                ),
              S.listItem()
                .title('Usuarios')
                .child(S.documentTypeList('user').title('Todos los Usuarios')),
            ])
        ),

      // Asesor de telas con IA: instrucciones editables y consultas de los clientes
      S.listItem()
        .title('🤖 Asesor de telas (IA)')
        .child(
          S.list()
            .title('Asesor de telas (IA)')
            .items([
              S.listItem()
                .title('⚙️ Instrucciones y lo que no vendemos')
                .child(S.document().schemaType('aiAdvisorSettings').documentId('aiAdvisorSettings').title('Asesor de telas (IA)')),
              S.listItem()
                .title('💬 Conversaciones de los clientes')
                .child(
                  S.documentTypeList('aiSearchLog')
                    .title('Consultas al asesor')
                    .defaultOrdering([{ field: 'updatedAt', direction: 'desc' }, { field: 'createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .title('🚫 Conversaciones sin tela disponible')
                .child(
                  S.documentTypeList('aiSearchLog')
                    .title('No lo tenemos')
                    .filter('_type == "aiSearchLog" && notAvailable == true')
                    .defaultOrdering([{ field: 'updatedAt', direction: 'desc' }, { field: 'createdAt', direction: 'desc' }])
                ),
            ])
        ),
      S.divider(),

      // Formulario de Ventas Corporativas (/empresas)
      S.listItem()
        .title('Solicitudes B2B (Empresas)')
        .icon(Building2)
        .child(
          S.documentTypeList('b2bLead')
            .title('Solicitudes B2B')
            .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
        ),

      // PQR (Atención al Cliente)
      S.listItem()
        .title('PQR (Atención al Cliente)')
        .icon(LifeBuoy)
        .child(
          S.documentTypeList('pqr')
            .title('Solicitudes PQR (PQRS)')
            .defaultOrdering([
              { field: '_createdAt', direction: 'desc' }
            ])
        ),

      S.divider(),

      // Gestión Mayorista (ERP)
      S.listItem()
        .title('Gestión Mayorista (ERP)')
        .icon(Building2)
        .child(
          S.list()
            .title('Gestión Mayorista')
            .items([
              S.listItem()
                .title('Clientes Mayoristas')
                .icon(Building2)
                .child(
                  S.documentTypeList('clienteMayorista')
                    .title('Clientes Mayoristas')
                    .defaultOrdering([{ field: 'nombre', direction: 'asc' }])
                ),
              S.listItem()
                .title('Configuración Textil (Rendimiento)')
                .icon(Settings)
                .child(
                  S.document()
                    .schemaType('fabricSettings')
                    .documentId('fabricSettings')
                    .title('Configuración Textil Global')
                ),
              S.listItem()
                .title('Historial de Sincronización')
                .icon(History)
                .child(
                  S.documentTypeList('syncHistory')
                    .title('Historial de Sincronización')
                    .defaultOrdering([{ field: 'fecha', direction: 'desc' }])
                ),
            ])
        ),

      S.divider(),

      // Elementos Globales Divider/Group
      S.listItem()
        .title('Elementos Globales')
        .child(
          S.list()
            .title('Elementos Globales')
            .items([
              S.listItem()
                .title('Encabezado')
                .child(
                  S.document()
                    .schemaType('header')
                    .documentId('header')
                    .title('Encabezado')
                ),
              S.listItem()
                .title('Pie de Página')
                .child(
                  S.document()
                    .schemaType('footer')
                    .documentId('footer')
                    .title('Pie de Página')
                ),
              S.listItem()
                .title('Configuraciones Generales')
                .child(
                  S.document()
                    .schemaType('globalSettings')
                    .documentId('globalSettings')
                    .title('Configuraciones Generales')
                ),
              S.listItem()
                .title('⚙️ Ajustes de la tienda (contraentrega, menús, asesor IA, botones)')
                .child(
                  S.document()
                    .schemaType('storeSettings')
                    .documentId('storeSettings')
                    .title('Ajustes de la tienda')
                ),
              S.listItem()
                .title('Configuración Calculadora')
                .child(
                  S.document()
                    .schemaType('calculadoraSettings')
                    .documentId('calculadoraSettings')
                    .title('Configuración Calculadora')
                ),
              S.listItem()
                .title('Gestión de Popups (Urgencia / Promos) 🚀')
                .child(
                  S.document()
                    .schemaType('popupConfig')
                    .documentId('popupConfig')
                    .title('Gestión de Popups')
                ),
            ])
        ),
    ])
