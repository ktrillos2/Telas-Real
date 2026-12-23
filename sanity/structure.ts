import {
  Compass, ShoppingBag, Package, Users, ShoppingCart, Smartphone, Scissors, Tags, Percent, Info, Wrench,
  CalendarDays, Ticket, Megaphone, Gift, Trophy, ScrollText, Home, LayoutTemplate, PanelTop, PanelBottom,
  LifeBuoy, Building2, Star, MessageCircle, Bot, Settings, FileText, Video, MapPin, Briefcase, Calculator,
  Image, Folder, Boxes, Scale, CircleUser, Droplet, Store, Clock, Truck, CheckCircle2, XCircle, Wallet,
  Banknote, Globe, History, Images, Inbox, Ban, Cloud, ListChecks, Brush, Plus, Hourglass, MessagesSquare,
} from 'lucide-react'
import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list'
import type { StructureBuilder, StructureResolver } from 'sanity/structure'
import { COMMERCIAL_DATES } from '../lib/commercial-dates'
import { LEAD_SOURCES } from './schemaTypes/whatsappLead'
import { AdminGuidePane } from './components/AdminGuidePane'
import { ToolShortcutPane, type ToolShortcutOptions } from './components/ToolShortcutPane'

/**
 * Menú del admin, organizado por tareas. Cada opción tiene un id fijo: forma la dirección
 * (ej. /admin/structure/ventas;pedidos;pendientes) que usan la Guía y el chat de ayuda
 * (lib/admin-map.ts). Si cambias un id aquí, actualiza también el mapa
 * (scripts/check-admin-map.ts lo verifica).
 */

const ORDER_SORT = [
  { field: 'date', direction: 'desc' as const },
  { field: 'orderNumber', direction: 'desc' as const },
]

const LEAD_ICONS: Record<string, any> = { cart: ShoppingCart, floating: MessageCircle, product: Scissors, help: LifeBuoy }

/** Documento único (ajustes, encabezado, popups…): abre directamente el formulario */
const single = (S: StructureBuilder, id: string, title: string, schemaType: string, documentId: string, icon?: any) => {
  const item = S.listItem()
    .id(id)
    .title(title)
    .child(S.document().schemaType(schemaType).documentId(documentId).title(title))
  return icon ? item.icon(icon) : item
}

/** Acceso a una herramienta de la barra de arriba desde su sección del menú */
const tool = (S: StructureBuilder, id: string, title: string, options: ToolShortcutOptions) =>
  S.listItem()
    .id(id)
    .title(`Herramienta · ${title}`)
    .icon(Wrench)
    .child(S.component(ToolShortcutPane).id(`${id}-acceso`).title(options.toolTitle).options(options))

/** Lista de pedidos con un filtro */
const orders = (S: StructureBuilder, id: string, title: string, icon: any, filter?: string) =>
  S.listItem()
    .id(id)
    .title(title)
    .icon(icon)
    .child(
      (filter
        ? S.documentTypeList('order').title(title).filter(`_type == "order" && ${filter}`)
        : S.documentTypeList('order').title(title)
      ).defaultOrdering(ORDER_SORT)
    )

const slugId = (s: string) =>
  'cat-' +
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const SUBLIMATED_PRODUCTS_FILTER =
  '_type == "product" && (designSelectionEnabled == true || title match "*sublimad*" || count(categories[@->slug.current match "*sublimad*"]) > 0)'

export const structure: StructureResolver = (S, context) =>
  S.list()
    .title('Panel Telas Real')
    .items([
      // ───────────── Guía ─────────────
      S.listItem()
        .id('guia')
        .title('Guía: ¿dónde está cada cosa?')
        .icon(Compass)
        .child(S.component(AdminGuidePane).id('guia-panel').title('Guía del panel')),

      S.divider(),

      // ───────────── 1. Ventas y pedidos ─────────────
      S.listItem()
        .id('ventas')
        .title('Ventas y pedidos')
        .icon(ShoppingBag)
        .child(
          S.list()
            .title('Ventas y pedidos')
            .items([
              S.listItem()
                .id('pedidos')
                .title('Pedidos')
                .icon(Package)
                .child(
                  S.list()
                    .title('Pedidos')
                    .items([
                      orders(S, 'todos', 'Todos los pedidos', ListChecks),
                      S.divider(),
                      S.listItem()
                        .id('por-estado')
                        .title('Por estado')
                        .icon(Hourglass)
                        .child(
                          S.list()
                            .title('Pedidos por estado')
                            .items([
                              orders(S, 'pendientes', 'Pendientes', Clock, 'status == "pending"'),
                              orders(S, 'pagados', 'Pagados', Wallet, 'status == "paid"'),
                              orders(S, 'procesando', 'Procesando', Package, 'status == "processing"'),
                              orders(S, 'enviados', 'Enviados', Truck, 'status == "shipped"'),
                              orders(S, 'entregados', 'Completados (entregados)', CheckCircle2, 'status == "delivered"'),
                              orders(S, 'cancelados', 'Cancelados', XCircle, 'status == "cancelled"'),
                            ])
                        ),
                      S.listItem()
                        .id('por-pago')
                        .title('Por método de pago')
                        .icon(Banknote)
                        .child(
                          S.list()
                            .title('Pedidos por método de pago')
                            .items([
                              orders(S, 'contraentrega', 'Contraentrega', Banknote, 'paymentMethod == "cod"'),
                              orders(S, 'wompi', 'Wompi (pago en línea)', Wallet, 'paymentMethod == "wompi"'),
                            ])
                        ),
                    ])
                ),
              S.listItem()
                .id('clientes')
                .title('Clientes registrados')
                .icon(Users)
                .child(S.documentTypeList('user').title('Clientes registrados')),
              single(S, 'carritos-abandonados', 'Recuperación de carritos abandonados', 'abandonedCartSettings', 'abandonedCartSettings', ShoppingCart),
              S.listItem()
                .id('historial-sms')
                .title('Historial de SMS enviados')
                .icon(Smartphone)
                .child(
                  S.documentTypeList('smsLog')
                    .title('Historial de SMS')
                    .defaultOrdering([{ field: 'sentAt', direction: 'desc' }])
                ),
              S.divider(),
              tool(S, 'panel-ventas', 'Panel de ventas (gráficas y carritos)', {
                tool: 'dashboard',
                toolTitle: 'Panel de ventas',
                description: 'Ingresos, ticket promedio, pedidos por estado y por método de pago, y los carritos abandonados.',
                bullets: ['En los carritos abandonados puedes escribir por WhatsApp o enviar el correo y SMS de recuperación.'],
              }),
              tool(S, 'enviar-sms', 'Enviar un SMS', {
                tool: 'sms-sender',
                toolTitle: 'Enviar SMS',
                description: 'Envía un mensaje de texto a un número. Queda guardado en «Historial de SMS enviados».',
              }),
            ])
        ),

      // ───────────── 2. Telas y productos ─────────────
      S.listItem()
        .id('catalogo')
        .title('Telas y productos')
        .icon(Scissors)
        .child(
          S.list()
            .title('Telas y productos')
            .items([
              S.listItem()
                .id('productos')
                .title('Todos los productos')
                .icon(Package)
                .child(S.documentTypeList('product').title('Todos los productos')),
              S.listItem()
                .id('telas-sublimadas')
                .title('Telas sublimadas (productos)')
                .icon(Brush)
                .child(S.documentTypeList('product').title('Telas sublimadas').filter(SUBLIMATED_PRODUCTS_FILTER)),
              // Rollos cerrados: producto aparte vinculado a telas por categoría, uso, tono, nombre o a mano
              S.listItem()
                .id('rollos')
                .title('Rollos cerrados')
                .icon(Boxes)
                .child(
                  S.documentTypeList('product')
                    .title('Rollos cerrados')
                    .filter('_type == "product" && soldByRoll == true')
                    .initialValueTemplates([S.initialValueTemplateItem('product-roll')])
                ),
              S.divider(),
              S.listItem()
                .id('categorias')
                .title('Categorías')
                .icon(Folder)
                .child(S.documentTypeList('category').title('Categorías')),
              S.listItem()
                .id('usos')
                .title('Usos (pijamas, uniformes…)')
                .icon(Tags)
                .child(S.documentTypeList('usage').title('Usos')),
              S.listItem()
                .id('tonos')
                .title('Tonos (colores)')
                .icon(Droplet)
                .child(S.documentTypeList('tone').title('Tonos')),
              S.listItem()
                .id('avatares')
                .title('Círculos de usos en la tienda (avatares)')
                .icon(CircleUser)
                .child(
                  S.documentTypeList('storeAvatar')
                    .title('Círculos de usos de la tienda')
                    .defaultOrdering([{ field: 'order', direction: 'asc' }])
                ),
              S.divider(),
              S.listItem()
                .id('precios-volumen')
                .title('Precios por volumen (lista PRECIOS WEB)')
                .icon(Scale)
                .child(
                  S.list()
                    .title('Precios por volumen')
                    .items([
                      single(S, 'configuracion', 'Configuración (rangos de kilos y avisos)', 'volumePricingSettings', 'volumePricingSettings', Settings),
                      S.listItem()
                        .id('referencias')
                        .title('Referencias de la lista (precios por tela)')
                        .icon(ListChecks)
                        .child(S.documentTypeList('priceListItem').title('Referencias').defaultOrdering([{ field: 'name', direction: 'asc' }])),
                      tool(S, 'herramienta', 'Importar lista (Excel) y revisar precios', {
                        tool: 'precios-volumen',
                        toolTitle: 'Precios por volumen',
                        description: 'Muestra el precio web actual de cada referencia, los productos sin precio por volumen y permite «Importar una lista nueva (Excel)».',
                      }),
                    ])
                ),
              S.divider(),
              tool(S, 'edicion-masiva', 'Edición masiva de productos', {
                tool: 'bulk-edit',
                toolTitle: 'Edición masiva',
                description: 'Cambia muchos productos a la vez: marca los productos y llena solo lo que quieres cambiar.',
                bullets: [
                  'Precio normal, precio oferta, precio por kilo y rendimiento.',
                  'Etiquetas (badges), texto de la etiqueta OFERTA y fechas en que se ve.',
                  'Estado de stock, línea de color y agregar a una colección.',
                ],
              }),
              tool(S, 'agrupar-colores', 'Agrupar colores de una tela', {
                tool: 'agrupar-colores',
                toolTitle: 'Agrupar colores',
                description: 'Propone y guarda los grupos de colores de una misma tela (campo «Grupo de colores» de cada producto).',
              }),
            ])
        ),

      // ───────────── 3. Diseños sublimados (carpetas por categoría) ─────────────
      S.listItem()
        .id('disenos')
        .title('Diseños sublimados')
        .icon(Image)
        .child(async () => {
          let catNames: string[] = []
          try {
            const client = context.getClient({ apiVersion: '2024-01-01' })
            const registeredDocs = await client.fetch<Array<{ name: string }>>(
              `*[_type == "categoriaSublimada" && isActive != false && defined(name)] | order(order asc, name asc) { name }`
            )
            catNames = Array.from(new Set((registeredDocs || []).map((c) => c.name?.trim().toUpperCase()).filter(Boolean)))
          } catch (error) {
            console.error('Error al cargar categorías sublimadas en structure:', error)
          }

          const usedIds = new Set<string>()
          return S.list()
            .title('Diseños sublimados')
            .items([
              S.listItem()
                .id('todas')
                .title('Todos los diseños')
                .icon(Images)
                .child(S.documentTypeList('imagenSublimada').title('Todos los diseños')),
              S.listItem()
                .id('categorias-sublimacion')
                .title('Categorías de sublimación')
                .icon(Folder)
                .child(S.documentTypeList('categoriaSublimada').title('Categorías de sublimación')),
              S.listItem()
                .id('telas-sublimadas')
                .title('Telas sublimadas (productos)')
                .icon(Brush)
                .child(S.documentTypeList('product').title('Telas sublimadas').filter(SUBLIMATED_PRODUCTS_FILTER)),
              tool(S, 'subir-editar', 'Subir y editar diseños en grupo', {
                tool: 'bulk-edit-sublimados',
                toolTitle: 'Diseños sublimados',
                description: 'La herramienta para trabajar muchos diseños a la vez.',
                bullets: [
                  '«Crear / Subir Nuevos Diseños»: elige la categoría y sube las imágenes.',
                  '«Acciones Masivas»: activar u ocultar, cambiar categoría o subcategoría de los diseños marcados.',
                  '«Etiqueta de los diseños»: NUEVO, HALLOWEEN, TOP… sobre la miniatura.',
                ],
              }),
              S.divider(),
              // Una carpeta por cada categoría activa (se crean solas desde "Categorías de sublimación")
              ...catNames.map((category) => {
                let id = slugId(category)
                while (usedIds.has(id)) id += '-x'
                usedIds.add(id)
                return S.listItem()
                  .id(id)
                  .title(category)
                  .icon(Folder)
                  .child(
                    S.documentTypeList('imagenSublimada')
                      .title(category)
                      .filter('_type == "imagenSublimada" && (category == $category || category match $category)')
                      .params({ category })
                      .initialValueTemplates([S.initialValueTemplateItem('imagenSublimada-by-category', { category })])
                  )
              }),
              S.divider(),
              S.listItem()
                .id('sin-categoria')
                .title('Otras / sin categoría')
                .icon(Folder)
                .child(
                  S.documentTypeList('imagenSublimada')
                    .title('Otras / sin categoría')
                    .filter('_type == "imagenSublimada" && !(category in $catNames)')
                    .params({ catNames })
                ),
            ])
        }),

      // ───────────── 4. Promociones, cupones y temporadas ─────────────
      S.listItem()
        .id('promociones')
        .title('Promociones, cupones y temporadas')
        .icon(Percent)
        .child(
          S.list()
            .title('Promociones, cupones y temporadas')
            .items([
              S.listItem()
                .id('promocion-activa')
                .title('Promociones y descuentos (solo 1 activa)')
                .icon(Percent)
                .child(
                  S.documentTypeList('eventSettings')
                    .title('Promociones y descuentos — solo una puede estar activa')
                    .defaultOrdering([{ field: 'isActive', direction: 'desc' }, { field: 'title', direction: 'asc' }])
                ),
              // Arrastrar ⠿ cambia el orden en el inicio (campo orderRank)
              orderableDocumentListDeskItem({
                type: 'commercialCollection',
                id: 'colecciones-temporada',
                title: 'Colecciones de temporada (Navidad, Halloween…)',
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
                .id('cupones')
                .title('Cupones de descuento')
                .icon(Ticket)
                .child(
                  S.documentTypeList('coupon')
                    .title('Cupones de descuento')
                    .defaultOrdering([{ field: 'isActive', direction: 'desc' }, { field: '_createdAt', direction: 'desc' }])
                ),
              single(S, 'popups', 'Popups de la web (urgencia y promos)', 'popupConfig', 'popupConfig', Megaphone),
              S.divider(),
              single(S, 'obsequio', 'Beneficio de obsequio (liquidación)', 'benefitEvent', 'benefitEvent', Gift),
              single(S, 'la-polla', 'Evento La Polla', 'eventConfig', 'eventConfig', Trophy),
              S.listItem()
                .id('terminos-eventos')
                .title('Términos y condiciones de eventos')
                .icon(ScrollText)
                .child(
                  S.documentTypeList('eventTerms')
                    .title('Términos y condiciones de eventos')
                    .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
                ),
            ])
        ),

      S.divider(),

      // ───────────── 5. Páginas de la web ─────────────
      S.listItem()
        .id('paginas')
        .title('Páginas de la web')
        .icon(LayoutTemplate)
        .child(
          S.list()
            .title('Páginas de la web')
            .items([
              S.listItem()
                .id('inicio')
                .title('Página de inicio')
                .icon(Home)
                .child(
                  S.list()
                    .title('Página de inicio')
                    .items([
                      single(S, 'banners', 'Banners principales (carrusel)', 'homeBanners', 'homeBanners', Images),
                      single(S, 'vitrinas', 'Telas del inicio (sublimados, unicolor, ofertas, lo más vendido)', 'homeStore', 'homeStore', Store),
                      single(S, 'servicios', 'Servicios (corte, envíos, asesoría…)', 'homeServices', 'homeServices', ListChecks),
                      single(S, 'conocenos-inicio', 'Sección Conócenos del inicio', 'homeConocenos', 'homeConocenos', Info),
                    ])
                ),
              S.listItem()
                .id('personalizado')
                .title('Página Personalizado (sublimación a medida)')
                .icon(Brush)
                .child(
                  S.list()
                    .title('Página Personalizado')
                    .items([
                      single(S, 'hero', 'Portada (título y botón)', 'personalizadoHero', 'personalizadoHero'),
                      single(S, 'caracteristicas', 'Grilla de características', 'personalizadoFeatures', 'personalizadoFeatures'),
                      single(S, 'tarifas', 'Condiciones y tarifas', 'personalizadoInfo', 'personalizadoInfo'),
                      single(S, 'requisitos', 'Requisitos y validación del archivo', 'personalizadoRequirements', 'personalizadoRequirements'),
                      single(S, 'cta', 'Llamada a la acción (final)', 'personalizadoCTA', 'personalizadoCTA'),
                    ])
                ),
              single(S, 'conocenos', 'Página Conócenos (historia, misión, visión)', 'conocenosPage', 'conocenos-page', Info),
              single(S, 'empresas', 'Página Empresas (B2B)', 'empresasPage', 'empresasPage', Building2),
              single(S, 'calculadora', 'Calculadora de telas (equivalencias)', 'calculadoraSettings', 'calculadoraSettings', Calculator),
              tool(S, 'reporte-calculadora', 'Reporte de la calculadora', {
                tool: 'calculadora-report',
                toolTitle: 'Reporte calculadora',
                description: 'Visualiza y exporta los datos configurados para las telas en la calculadora.',
              }),
              S.divider(),
              S.listItem()
                .id('blog')
                .title('Blog (artículos)')
                .icon(FileText)
                .child(S.documentTypeList('post').title('Artículos del blog')),
              tool(S, 'vista-previa', 'Vista previa del blog', {
                tool: 'presentation',
                toolTitle: 'Vista previa blog',
                description: 'Mira cómo queda un artículo del blog en la web antes de publicarlo.',
              }),
              S.listItem()
                .id('videos')
                .title('Videos verticales (reels)')
                .icon(Video)
                .child(S.documentTypeList('shortVideo').title('Videos verticales')),
              S.listItem()
                .id('tiendas')
                .title('Tiendas físicas (direcciones y horarios)')
                .icon(MapPin)
                .child(S.documentTypeList('store').title('Tiendas físicas')),
              S.listItem()
                .id('vacantes')
                .title('Vacantes (Trabaja con nosotros)')
                .icon(Briefcase)
                .child(
                  S.documentTypeList('jobVacancy')
                    .title('Vacantes y convocatorias')
                    .defaultOrdering([
                      { field: 'isOpen', direction: 'desc' },
                      { field: 'order', direction: 'asc' },
                      { field: '_createdAt', direction: 'desc' },
                    ])
                ),
            ])
        ),

      // ───────────── 6. Encabezado, menú y pie de página ─────────────
      S.listItem()
        .id('encabezado-pie')
        .title('Encabezado, menú y pie de página')
        .icon(PanelTop)
        .child(
          S.list()
            .title('Encabezado, menú y pie de página')
            .items([
              single(S, 'encabezado', 'Encabezado: menú principal, cinta de anuncios y logo', 'header', 'header', PanelTop),
              single(S, 'pie-de-pagina', 'Pie de página: redes, contacto y enlaces', 'footer', 'footer', PanelBottom),
            ])
        ),

      S.divider(),

      // ───────────── 7. Atención al cliente y reseñas ─────────────
      S.listItem()
        .id('atencion')
        .title('Atención al cliente y reseñas')
        .icon(LifeBuoy)
        .child(
          S.list()
            .title('Atención al cliente y reseñas')
            .items([
              S.listItem()
                .id('pqr')
                .title('PQR (peticiones, quejas y reclamos)')
                .icon(Inbox)
                .child(S.documentTypeList('pqr').title('PQR').defaultOrdering([{ field: '_createdAt', direction: 'desc' }])),
              S.listItem()
                .id('b2b')
                .title('Solicitudes de empresas (B2B)')
                .icon(Building2)
                .child(S.documentTypeList('b2bLead').title('Solicitudes B2B').defaultOrdering([{ field: '_createdAt', direction: 'desc' }])),
              S.divider(),
              S.listItem()
                .id('resenas-productos')
                .title('Reseñas de productos (aprobar)')
                .icon(Star)
                .child(
                  S.documentTypeList('productReview')
                    .title('Reseñas de productos')
                    .defaultOrdering([{ field: 'createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .id('resenas-google')
                .title('Reseñas de Google')
                .icon(Globe)
                .child(S.documentTypeList('review').title('Reseñas de Google')),
              tool(S, 'sincronizar-google', 'Traer reseñas nuevas de Google', {
                tool: 'reviews-sync',
                toolTitle: 'Reseñas Google',
                description: '«Actualizar ahora» añade las reseñas nuevas de Google sin duplicar las que ya están.',
              }),
            ])
        ),

      // ───────────── 8. WhatsApp ─────────────
      S.listItem()
        .id('whatsapp')
        .title('WhatsApp')
        .icon(MessageCircle)
        .child(
          S.list()
            .title('WhatsApp')
            .items([
              single(S, 'boton', 'Botón de WhatsApp y números', 'whatsappSettings', 'whatsappSettings', MessageCircle),
              single(S, 'mensajes-automaticos', 'Mensajes automáticos (pedidos y bot)', 'whatsappMessages', 'whatsappMessages', MessagesSquare),
              S.listItem()
                .id('contactos')
                .title('Contactos desde la web (código de origen)')
                .icon(Users)
                .child(
                  S.list()
                    .title('Contactos desde la web')
                    .items([
                      S.listItem()
                        .id('todos')
                        .title('Todos')
                        .icon(Users)
                        .child(
                          S.documentTypeList('whatsappLead')
                            .title('Todos los contactos')
                            .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
                        ),
                      S.divider(),
                      // Un filtro por botón de la web (los mismos valores de «Botón» en el contacto)
                      ...LEAD_SOURCES.map((s) =>
                        S.listItem()
                          .id(`boton-${s.value}`)
                          .title(s.title)
                          .icon(LEAD_ICONS[s.value] || MessageCircle)
                          .child(
                            S.documentTypeList('whatsappLead')
                              .title(s.title)
                              .filter('_type == "whatsappLead" && source == $source')
                              .params({ source: s.value })
                              .defaultOrdering([{ field: '_createdAt', direction: 'desc' }])
                          )
                      ),
                    ])
                ),
            ])
        ),

      // ───────────── 9. Asesor de telas (IA) ─────────────
      S.listItem()
        .id('asesor-ia')
        .title('Asesor de telas (IA)')
        .icon(Bot)
        .child(
          S.list()
            .title('Asesor de telas (IA)')
            .items([
              single(S, 'instrucciones', 'Instrucciones y lo que no vendemos', 'aiAdvisorSettings', 'aiAdvisorSettings', Settings),
              S.listItem()
                .id('conversaciones')
                .title('Conversaciones de los clientes')
                .icon(MessagesSquare)
                .child(
                  S.documentTypeList('aiSearchLog')
                    .title('Conversaciones con el asesor')
                    .defaultOrdering([{ field: 'updatedAt', direction: 'desc' }, { field: 'createdAt', direction: 'desc' }])
                ),
              S.listItem()
                .id('sin-tela')
                .title('Conversaciones sin tela disponible')
                .icon(Ban)
                .child(
                  S.documentTypeList('aiSearchLog')
                    .title('No lo tenemos')
                    .filter('_type == "aiSearchLog" && notAvailable == true')
                    .defaultOrdering([{ field: 'updatedAt', direction: 'desc' }, { field: 'createdAt', direction: 'desc' }])
                ),
            ])
        ),

      S.divider(),

      // ───────────── 10. Mayoristas (ERP) ─────────────
      S.listItem()
        .id('mayoristas')
        .title('Mayoristas (ERP)')
        .icon(Building2)
        .child(
          S.list()
            .title('Mayoristas (ERP)')
            .items([
              S.listItem()
                .id('clientes-mayoristas')
                .title('Clientes mayoristas')
                .icon(Building2)
                .child(S.documentTypeList('clienteMayorista').title('Clientes mayoristas').defaultOrdering([{ field: 'nombre', direction: 'asc' }])),
              single(S, 'configuracion-textil', 'Configuración textil (rendimiento y precios base)', 'fabricSettings', 'fabricSettings', Settings),
              single(S, 'conexion-drive', 'Conexión con Google Drive', 'wholesaleDriveSettings', 'wholesaleDriveSettings', Cloud),
              S.listItem()
                .id('historial-sincronizacion')
                .title('Historial de sincronización')
                .icon(History)
                .child(S.documentTypeList('syncHistory').title('Historial de sincronización').defaultOrdering([{ field: 'fecha', direction: 'desc' }])),
              S.divider(),
              tool(S, 'crm', 'CRM de mayoristas (Google Drive y Excel)', {
                tool: 'wholesale-manager',
                toolTitle: 'Mayoristas CRM',
                description: 'Clientes mayoristas con su avance mensual, sincronización con Google Drive y «Importar mayoristas.xlsx».',
              }),
            ])
        ),

      // ───────────── 11. Configuración general ─────────────
      S.listItem()
        .id('configuracion')
        .title('Configuración general')
        .icon(Settings)
        .child(
          S.list()
            .title('Configuración general')
            .items([
              single(S, 'ajustes-tienda', 'Ajustes de la tienda (contraentrega, menús, asesor IA, botones, SEO)', 'storeSettings', 'storeSettings', Store),
              single(S, 'datos-generales', 'Datos generales (WhatsApp, correos, hora de despacho)', 'globalSettings', 'globalSettings', Globe),
            ])
        ),
    ])
