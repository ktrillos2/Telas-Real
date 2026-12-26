/**
 * Mapa del admin (/admin): dónde está cada opción y cómo se cambia, paso a paso.
 * Lo usan la "Guía" del menú (sanity/components/AdminGuidePane.tsx) y el chat de ayuda
 * flotante (sanity/components/AdminHelpChat.tsx + app/api/admin-help).
 *
 * `path` es la dirección dentro del admin, sin "/admin/":
 *  - "structure/ventas;pedidos;todos" → menú Contenido (los ids están en sanity/structure.ts)
 *  - "dashboard", "bulk-edit"…        → herramientas de la barra de arriba (sanity.config.ts)
 *  - "/admin/whatsapp"                → página aparte (empieza por "/")
 * scripts/check-admin-map.ts verifica que todas las direcciones existan.
 */

export type AdminSectionId =
  | "general"
  | "ventas"
  | "catalogo"
  | "disenos"
  | "promociones"
  | "paginas"
  | "encabezado-pie"
  | "atencion"
  | "whatsapp"
  | "asesor-ia"
  | "mayoristas"
  | "configuracion"

export type AdminEntry = {
  id: string
  section: AdminSectionId
  /** Qué se hace ahí, como lo diría alguien del equipo */
  title: string
  /** Dirección dentro del admin (ver arriba) */
  path: string
  /** Cómo llegar a mano */
  route: string
  /** Palabras con las que alguien lo buscaría */
  keywords: string[]
  /** Qué hacer una vez allí */
  steps: string[]
  tip?: string
}

export const ADMIN_SECTIONS: Array<{ id: AdminSectionId; title: string; emoji: string; description: string }> = [
  { id: "general", title: "Uso del admin", emoji: "🧭", description: "Publicar cambios, buscar y la barra de arriba" },
  { id: "ventas", title: "Ventas y pedidos", emoji: "🛒", description: "Pedidos, clientes, carritos abandonados y SMS" },
  { id: "catalogo", title: "Telas y productos", emoji: "🧵", description: "Productos, rollos, categorías, usos, tonos y precios por volumen" },
  { id: "disenos", title: "Diseños sublimados", emoji: "🎨", description: "Subir diseños, carpetas por categoría, etiquetas y fechas" },
  { id: "promociones", title: "Promociones, cupones y temporadas", emoji: "🏷️", description: "Descuentos, colecciones de temporada, cupones y popups" },
  { id: "paginas", title: "Páginas de la web", emoji: "🏠", description: "Inicio, Personalizado, Conócenos, Empresas, blog, videos, tiendas y vacantes" },
  { id: "encabezado-pie", title: "Encabezado, menú y pie de página", emoji: "🧩", description: "Cinta de anuncios, contador, menú principal, logo y pie de página" },
  { id: "atencion", title: "Atención al cliente y reseñas", emoji: "💬", description: "PQR, solicitudes B2B y reseñas" },
  { id: "whatsapp", title: "WhatsApp", emoji: "📲", description: "Botón, números, mensajes automáticos y contactos" },
  { id: "asesor-ia", title: "Asesor de telas (IA)", emoji: "🤖", description: "Instrucciones del asesor y conversaciones de los clientes" },
  { id: "mayoristas", title: "Mayoristas (ERP)", emoji: "🏢", description: "Clientes mayoristas, Google Drive y configuración textil" },
  { id: "configuracion", title: "Configuración general", emoji: "⚙️", description: "Contraentrega, botones de la web, menús y datos generales" },
]

const PUBLISH = "Pulsa «Publish» (abajo a la derecha) para que el cambio salga en la web."
const C = "Contenido →"

export const ADMIN_MAP: AdminEntry[] = [
  // ───────────────────────── Uso del admin ─────────────────────────
  {
    id: "guia",
    section: "general",
    title: "Guía del admin: dónde está cada cosa",
    path: "structure/guia",
    route: `${C} Guía: ¿dónde está cada cosa? (primera opción del menú)`,
    keywords: ["guia", "ayuda", "donde esta", "mapa", "indice", "todo el admin", "opciones del admin"],
    steps: ["Busca lo que quieres cambiar en el buscador de la guía.", "Pulsa «Ir» y el admin te lleva directo a esa opción."],
    tip: "También puedes preguntarle al chat de ayuda (botón redondo abajo en el centro).",
  },
  {
    id: "publicar",
    section: "general",
    title: "Guardar y publicar un cambio (o deshacerlo)",
    path: "structure",
    route: "Cualquier documento abierto, abajo a la derecha",
    keywords: ["publicar", "publish", "guardar", "no se ve el cambio", "no aparece en la web", "borrador", "draft", "deshacer", "descartar cambios"],
    steps: [
      "Lo que escribes se guarda solo como borrador mientras editas.",
      "Para que salga en la web pulsa «Publish» (abajo a la derecha). La web se actualiza en unos minutos.",
      "Para deshacer lo que no has publicado: abre el menú «⋯» junto a «Publish» y elige «Discard changes».",
    ],
    tip: "Si un cambio no aparece en la web, revisa que el botón diga «Published» y espera 1–2 minutos.",
  },
  {
    id: "buscar",
    section: "general",
    title: "Buscar cualquier producto, pedido o documento",
    path: "structure",
    route: "Lupa de la barra de arriba (o teclas Ctrl + K)",
    keywords: ["buscar", "busqueda", "encontrar", "lupa", "search", "donde quedo"],
    steps: ["Pulsa la lupa de la barra de arriba (o Ctrl + K).", "Escribe el nombre, número de pedido o palabra y abre el resultado."],
  },
  {
    id: "barra-herramientas",
    section: "general",
    title: "Herramientas de la barra de arriba (vistas personalizadas)",
    path: "structure/guia",
    route: "Barra de arriba del admin",
    keywords: ["herramientas", "vistas personalizadas", "barra de arriba", "pestañas de arriba", "vistas"],
    steps: [
      "«Contenido»: el menú con todas las secciones.",
      "«Panel de ventas», «Edición masiva», «Diseños sublimados», «Precios por volumen», «Agrupar colores».",
      "«Reseñas Google», «Enviar SMS», «Mayoristas CRM», «Reporte calculadora», «Vista previa blog» y «Consultas GROQ» (técnica).",
    ],
    tip: "Cada herramienta también tiene un acceso en su sección del menú Contenido (opciones «Herramienta · …»).",
  },

  // ───────────────────────── Ventas y pedidos ─────────────────────────
  {
    id: "pedidos-todos",
    section: "ventas",
    title: "Ver y buscar pedidos",
    path: "structure/ventas;pedidos;todos",
    route: `${C} Ventas y pedidos → Pedidos → Todos los pedidos`,
    keywords: ["pedidos", "pedido", "ordenes", "orden", "compras", "numero de pedido", "buscar pedido", "ventas"],
    steps: [
      "Busca por número de orden o nombre en el buscador de la lista.",
      "Abre el pedido: sus pestañas son «Detalles del Pedido», «Cliente y Envío» y «Productos».",
    ],
    tip: "En «Por estado» y «Por método de pago» están los pedidos ya filtrados.",
  },
  {
    id: "pedidos-pendientes",
    section: "ventas",
    title: "Ver los pedidos pendientes",
    path: "structure/ventas;pedidos;por-estado;pendientes",
    route: `${C} Ventas y pedidos → Pedidos → Por estado → Pendientes`,
    keywords: ["pendientes", "pedidos pendientes", "por despachar", "pedidos nuevos", "sin despachar"],
    steps: ["Ahí salen solo los pedidos con estado pendiente, el más reciente arriba.", "Abre uno para ver el cliente, la dirección y los productos."],
    tip: "En «Por estado» también están Pagados, Procesando, Enviados, Completados (entregados) y Cancelados.",
  },
  {
    id: "pedidos-por-estado",
    section: "ventas",
    title: "Pedidos por estado (pagados, procesando, enviados, entregados, cancelados)",
    path: "structure/ventas;pedidos;por-estado",
    route: `${C} Ventas y pedidos → Pedidos → Por estado`,
    keywords: ["pagados", "procesando", "enviados", "entregados", "completados", "cancelados", "estado del pedido"],
    steps: ["Elige el estado que quieres ver.", "Abre el pedido para ver o cambiar sus datos."],
  },
  {
    id: "pedidos-por-pago",
    section: "ventas",
    title: "Pedidos por método de pago (contraentrega o Wompi)",
    path: "structure/ventas;pedidos;por-pago",
    route: `${C} Ventas y pedidos → Pedidos → Por método de pago`,
    keywords: ["contraentrega", "contra entrega", "wompi", "pago en linea", "metodo de pago", "pago anticipado"],
    steps: ["Elige «Contraentrega» o «Wompi (pago en línea)».", "Abre el pedido para ver el detalle."],
  },
  {
    id: "pedido-estado",
    section: "ventas",
    title: "Cambiar el estado de un pedido (pagado, enviado, entregado…)",
    path: "structure/ventas;pedidos;todos",
    route: `${C} Ventas y pedidos → Pedidos → Todos los pedidos`,
    keywords: ["cambiar estado", "marcar como enviado", "marcar pagado", "entregado", "cancelar pedido", "estado"],
    steps: ["Busca y abre el pedido.", "En la pestaña «Detalles del Pedido» cambia «Estado».", PUBLISH],
  },
  {
    id: "pedido-guia",
    section: "ventas",
    title: "Poner la guía de envío y la transportadora de un pedido",
    path: "structure/ventas;pedidos;todos",
    route: `${C} Ventas y pedidos → Pedidos → Todos los pedidos`,
    keywords: ["guia", "numero de guia", "guia de envio", "transportadora", "coordinadora", "rastreo", "tracking", "despacho"],
    steps: ["Busca y abre el pedido.", "En «Detalles del Pedido» llena «Transportadora Oficial» y «Número de Guía de Envío».", PUBLISH],
  },
  {
    id: "clientes",
    section: "ventas",
    title: "Ver los clientes registrados (cuentas de usuario)",
    path: "structure/ventas;clientes",
    route: `${C} Ventas y pedidos → Clientes registrados`,
    keywords: ["clientes", "usuarios", "cuentas", "registrados", "rol", "contraseña", "correo del cliente", "direccion del cliente"],
    steps: ["Busca al cliente por nombre o correo.", "Ahí están sus datos, direcciones, «Número de Compras» y «Rol»."],
  },
  {
    id: "carritos-abandonados",
    section: "ventas",
    title: "Mensajes automáticos de carritos abandonados (y cupón de recuperación)",
    path: "structure/ventas;carritos-abandonados",
    route: `${C} Ventas y pedidos → Recuperación de carritos abandonados`,
    keywords: ["carrito abandonado", "carritos abandonados", "recuperar carrito", "recuperacion", "abandonaron", "cupon de recuperacion", "recordatorio"],
    steps: [
      "Pestaña «General»: «Envío automático activado», «Canal», horas del 1er y 2º mensaje, «Incentivo: % de descuento» y «Vigencia del cupón (horas)».",
      "Pestaña «Mensajes»: edita «Mensaje 1» y «Mensaje 2».",
      PUBLISH,
    ],
    tip: "Para ver los carritos abandonados y escribirles a mano usa «Panel de ventas» (barra de arriba).",
  },
  {
    id: "historial-sms",
    section: "ventas",
    title: "Ver los SMS que se han enviado",
    path: "structure/ventas;historial-sms",
    route: `${C} Ventas y pedidos → Historial de SMS enviados`,
    keywords: ["historial sms", "sms enviados", "mensajes de texto enviados", "labsmobile"],
    steps: ["Cada registro muestra número, mensaje, tipo, estado y fecha de envío (el más reciente arriba)."],
  },
  {
    id: "panel-ventas",
    section: "ventas",
    title: "Panel de ventas: ingresos, gráficas y carritos abandonados",
    path: "dashboard",
    route: "Barra de arriba → Panel de ventas",
    keywords: ["dashboard", "estadisticas", "graficas", "ingresos", "ticket promedio", "metricas", "reporte de ventas", "cuanto vendimos", "carritos abandonados"],
    steps: [
      "Muestra ingresos, ticket promedio, pedidos por estado y por método de pago.",
      "En los carritos abandonados puedes escribir por WhatsApp o enviar el correo y SMS de recuperación.",
    ],
  },
  {
    id: "enviar-sms",
    section: "ventas",
    title: "Enviar un SMS a un cliente",
    path: "sms-sender",
    route: "Barra de arriba → Enviar SMS",
    keywords: ["enviar sms", "sms", "mensaje de texto", "texto al celular"],
    steps: ["Escribe el número (ej. +57 300 000 0000) y el mensaje.", "Pulsa enviar; queda en «Historial de SMS enviados»."],
  },

  // ───────────────────────── Telas y productos ─────────────────────────
  {
    id: "productos",
    section: "catalogo",
    title: "Editar un producto (nombre, fotos, descripción, categorías)",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["producto", "productos", "tela", "telas", "editar producto", "fotos", "imagenes", "descripcion", "nombre del producto", "ficha"],
    steps: [
      "Busca el producto en el buscador de la lista y ábrelo.",
      "Cambia lo que necesites: «Título del Producto», «Imágenes», «Descripción (HTML)», «Descripción Corta», «Categorías», «Usos», «Tonos»…",
      PUBLISH,
    ],
  },
  {
    id: "producto-crear",
    section: "catalogo",
    title: "Crear un producto nuevo",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["crear producto", "nuevo producto", "agregar producto", "subir producto", "anadir tela", "tela nueva"],
    steps: [
      "Pulsa el «+» (Create) arriba de la lista.",
      "Llena «Título del Producto», pulsa «Generate» en «Slug», pon «Precio Normal», «Imágenes» y «Categorías».",
      PUBLISH,
    ],
    tip: "Para un rollo cerrado usa mejor Telas y productos → Rollos cerrados → «+».",
  },
  {
    id: "producto-etiqueta",
    section: "catalogo",
    title: "Poner, cambiar o quitar la etiqueta (badge / tag) de un producto",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["etiqueta", "etiquetas", "badge", "tag", "tags", "nuevo", "top", "cyber", "black friday", "sticker", "etiqueta del producto"],
    steps: [
      "Busca y abre el producto.",
      "En «Etiqueta (Badge)» escribe el texto (ej. NUEVO, TOP); para quitarla, déjala vacía.",
      "Opcional: «Etiqueta visible desde / hasta» y «Estilo de la etiqueta» (colores, tipografía y forma).",
      PUBLISH,
    ],
    tip: "Para muchos productos a la vez: barra de arriba → Edición masiva → «Etiquetas (Badges)».",
  },
  {
    id: "producto-etiqueta-oferta",
    section: "catalogo",
    title: "Cambiar o quitar la etiqueta roja de OFERTA de un producto",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["etiqueta oferta", "oferta roja", "quitar oferta", "texto de oferta", "etiqueta roja"],
    steps: [
      "Abre el producto.",
      "En «Texto de la etiqueta de oferta» escribe el texto (vacío = «OFERTA»; escribe «-» para no mostrarla).",
      PUBLISH,
    ],
    tip: "Esa etiqueta sale sola cuando el producto tiene «Precio Rebajado». En masa: Edición masiva → «Texto de la etiqueta OFERTA».",
  },
  {
    id: "producto-precio",
    section: "catalogo",
    title: "Cambiar el precio o poner precio rebajado a un producto",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["precio", "precios", "precio rebajado", "rebaja", "descuento de un producto", "precio por kilo", "valor", "poner en oferta"],
    steps: ["Abre el producto.", "Cambia «Precio Normal», «Precio Rebajado» (para ponerlo en oferta) o «Precio por Kilo».", PUBLISH],
    tip: "Para cambiar precios de muchos productos a la vez usa «Edición masiva» (barra de arriba).",
  },
  {
    id: "producto-stock",
    section: "catalogo",
    title: "Ocultar un producto, marcarlo agotado o cambiar el stock",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["agotado", "stock", "inventario", "ocultar producto", "esconder", "no mostrar", "bajo pedido", "visible", "mostrar en tienda"],
    steps: [
      "Abre el producto.",
      "En «Estado de Stock» elige En Stock, Agotado o Bajo Pedido, y en «Cantidad de Stock» pon el inventario.",
      "Usa «Mostrar en tienda (Siempre visible)»: encendido se ve aunque esté agotado; apagado se oculta solo cuando se agota.",
      PUBLISH,
    ],
  },
  {
    id: "producto-seo",
    section: "catalogo",
    title: "SEO de un producto (metatítulo y metadescripción para Google)",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["seo", "google", "metatitulo", "metadescripcion", "meta title", "meta description", "posicionamiento"],
    steps: ["Abre el producto.", "Llena «Metatítulo (SEO)» y «Metadescripción (SEO)».", PUBLISH],
  },
  {
    id: "producto-disenos",
    section: "catalogo",
    title: "Activar el selector de diseños en una tela sublimada",
    path: "structure/catalogo;telas-sublimadas",
    route: `${C} Telas y productos → Telas sublimadas (productos)`,
    keywords: ["selector de disenos", "seleccion de diseno", "tela sublimada", "mostrar disenos", "categoria de disenos", "sublimacion"],
    steps: [
      "Abre la tela sublimada.",
      "Enciende «Habilitar Selección de Diseño (Sublimación)» y elige la «Categoría de Diseños a Mostrar».",
      PUBLISH,
    ],
  },
  {
    id: "producto-envio",
    section: "catalogo",
    title: "Peso y medidas de un producto para el envío (Coordinadora)",
    path: "structure/catalogo;productos",
    route: `${C} Telas y productos → Todos los productos`,
    keywords: ["peso", "medidas", "envio", "coordinadora", "dimensiones", "alto", "ancho", "largo", "kilos de envio"],
    steps: ["Abre el producto.", "Llena «Dimensiones y Peso para Envío (Coordinadora)».", PUBLISH],
  },
  {
    id: "rollos",
    section: "catalogo",
    title: "Rollos cerrados: crear un rollo y vincularlo a las telas",
    path: "structure/catalogo;rollos",
    route: `${C} Telas y productos → Rollos cerrados`,
    keywords: ["rollo", "rollos", "rollo cerrado", "venta por rollo", "vender por rollo", "rollo completo"],
    steps: [
      "Pulsa el «+» arriba de la lista (el producto ya sale marcado como rollo).",
      "En «🧻 Telas por metros de este rollo» elige Categorías, Usos, Tonos, Palabras en el nombre o telas a mano; abajo ves las «Telas vinculadas».",
      "Pon precio e imágenes del rollo.",
      PUBLISH,
    ],
    tip: "El botón de rollo en la ficha se enciende en Precios por volumen → Configuración → «Venta por rollo cerrado en la ficha».",
  },
  {
    id: "categorias",
    section: "catalogo",
    title: "Categorías de productos (crear, activar o cambiar su SEO)",
    path: "structure/catalogo;categorias",
    route: `${C} Telas y productos → Categorías`,
    keywords: ["categoria", "categorias", "crear categoria", "activar categoria", "tipo de tela"],
    steps: ["Abre la categoría o pulsa «+» para crear una.", "Cambia «Activar Categoría», «Nombre», «Slug», «Descripción» o «Imagen»; el SEO está en la pestaña «SEO».", PUBLISH],
  },
  {
    id: "usos",
    section: "catalogo",
    title: "Usos de las telas (pijamas, uniformes, deportivo…)",
    path: "structure/catalogo;usos",
    route: `${C} Telas y productos → Usos`,
    keywords: ["usos", "uso", "para que sirve", "pijamas", "uniformes", "deportivo"],
    steps: ["Abre un uso o pulsa «+» para crear uno («Título del Uso» y «Slug»).", PUBLISH],
    tip: "Para asignarlo a una tela, ábrela en Todos los productos y agrégalo en «Usos».",
  },
  {
    id: "tonos",
    section: "catalogo",
    title: "Tonos / colores (nombre y color)",
    path: "structure/catalogo;tonos",
    route: `${C} Telas y productos → Tonos (colores)`,
    keywords: ["tono", "tonos", "color", "colores", "hex"],
    steps: ["Abre un tono o pulsa «+»: «Nombre del Tono», «Valor Hex (Color)» y «Slug».", PUBLISH],
  },
  {
    id: "avatares",
    section: "catalogo",
    title: "Círculos de usos en la tienda (avatares)",
    path: "structure/catalogo;avatares",
    route: `${C} Telas y productos → Círculos de usos en la tienda (avatares)`,
    keywords: ["avatares", "avatar", "circulos", "circulos de la tienda", "iconos de usos"],
    steps: [
      "Abre un círculo o pulsa «+».",
      "Pon «Imagen del Avatar», elige «Tipo de Filtro» y su enlace («Uso Vinculado», «Categoría Vinculada» o «Filtro o Término Personalizado»).",
      "Ajusta «Orden de Visualización» y enciende «Activo en la Tienda».",
      PUBLISH,
    ],
  },
  {
    id: "precios-volumen-config",
    section: "catalogo",
    title: "Precios por volumen: rangos de kilos, nombres de niveles y aviso en la ficha",
    path: "structure/catalogo;precios-volumen;configuracion",
    route: `${C} Telas y productos → Precios por volumen → Configuración`,
    keywords: ["precio por volumen", "precios por volumen", "mayorista", "kilos", "rangos", "nivel medio", "nivel alto", "premium", "precio preferencial"],
    steps: [
      "Enciende «Descuentos por volumen activos» y pon desde cuántos kilos empieza cada nivel (Medio, Alto, Premium).",
      "Para el aviso de la ficha: enciende «Mostrar el aviso de precio preferencial en la ficha» y escribe el «Texto del aviso en la ficha».",
      PUBLISH,
    ],
  },
  {
    id: "precios-volumen-referencias",
    section: "catalogo",
    title: "Precio por volumen de cada tela (lista PRECIOS WEB)",
    path: "structure/catalogo;precios-volumen;referencias",
    route: `${C} Telas y productos → Precios por volumen → Referencias de la lista`,
    keywords: ["referencias", "lista de precios", "precios web", "precio retail", "precio medio", "precio alto", "precio premium"],
    steps: [
      "Abre la referencia de la tela.",
      "Pestaña «Precios»: Retail, Medio, Alto y Premium por metro. Pestaña «Productos que la usan»: qué productos toma.",
      PUBLISH,
    ],
    tip: "Para cargar la lista completa desde Excel usa la herramienta «Precios por volumen» (barra de arriba).",
  },
  {
    id: "herramienta-precios-volumen",
    section: "catalogo",
    title: "Importar la lista de precios (Excel) y revisar precios por volumen",
    path: "precios-volumen",
    route: "Barra de arriba → Precios por volumen",
    keywords: ["importar precios", "excel", "lista nueva", "cargar lista", "precio web actual", "productos sin precio por volumen"],
    steps: ["Revisa el precio web actual de cada referencia.", "Usa «Importar una lista nueva (Excel)» para cargar la lista completa."],
  },
  {
    id: "edicion-masiva",
    section: "catalogo",
    title: "Cambiar precios, etiquetas o stock de muchos productos a la vez",
    path: "bulk-edit",
    route: "Barra de arriba → Edición masiva",
    keywords: ["edicion masiva", "masivo", "varios productos", "muchos productos", "todos los productos", "en grupo", "cambiar precios", "precio a todos"],
    steps: [
      "Marca los productos en el «Listado de Productos».",
      "En «Nuevos Valores a Aplicar» llena solo lo que quieres cambiar: precios, rendimiento, «Etiquetas (Badges)», texto de OFERTA, fechas, «Estado de Stock», línea de color.",
      "Pulsa «Aplicar». También puedes «Aplicar a una colección».",
    ],
  },
  {
    id: "agrupar-colores",
    section: "catalogo",
    title: "Agrupar los colores de una misma tela",
    path: "agrupar-colores",
    route: "Barra de arriba → Agrupar colores",
    keywords: ["agrupar colores", "grupo de colores", "variantes", "colores de una tela", "unificar colores"],
    steps: ["La herramienta propone grupos de telas con varios colores.", "Revisa el «Nombre del grupo» y aplícalo; con «Quitar del grupo» sacas una tela."],
  },

  // ───────────────────────── Diseños sublimados ─────────────────────────
  {
    id: "disenos-subir",
    section: "disenos",
    title: "Subir diseños nuevos y editarlos en grupo",
    path: "bulk-edit-sublimados",
    route: "Barra de arriba → Diseños sublimados",
    keywords: ["subir disenos", "subir imagenes", "nuevos disenos", "cargar disenos", "disenos en grupo", "activar disenos", "ocultar disenos", "cambiar categoria de disenos"],
    steps: [
      "«Crear / Subir Nuevos Diseños»: elige la categoría y sube las imágenes.",
      "«Acciones Masivas»: marca diseños en el listado y cambia estado (activo/oculto), categoría o subcategoría.",
    ],
    tip: "En la misma herramienta está «Etiqueta de los diseños» para ponerles NUEVO, HALLOWEEN, TOP…",
  },
  {
    id: "disenos-nombres",
    section: "disenos",
    title: "Cambiar el nombre, código, tema o palabras de búsqueda de un diseño",
    path: "bulk-edit-sublimados",
    route: "Barra de arriba → Diseños sublimados → Listado de Diseños Sublimados",
    keywords: ["nombre del diseno", "cambiar nombre de diseno", "codigo del diseno", "tema del diseno", "palabras de busqueda", "buscador de disenos", "disenos sin nombre", "renombrar diseno"],
    steps: [
      "Busca el diseño en el listado. Para ver los que faltan, elige «Activos sin nombre para el cliente» en el filtro de estados.",
      "Pulsa «Editar» y cambia «Nombre del diseño», «Código», «Tema» o «Palabras de búsqueda» (separadas por coma).",
      "Pulsa «Guardar Cambios»: queda publicado de una vez.",
    ],
    tip: "«Nombre del archivo» es el que llega al pedido: cámbialo solo si también cambia para despacho.",
  },
  {
    id: "diseno-etiqueta",
    section: "disenos",
    title: "Poner una etiqueta (badge / tag) a diseños sublimados",
    path: "bulk-edit-sublimados",
    route: "Barra de arriba → Diseños sublimados → Etiqueta de los diseños",
    keywords: ["etiqueta diseno", "etiqueta de los disenos", "badge diseno", "tag diseno", "nuevo", "halloween", "top"],
    steps: [
      "Marca los diseños en el listado.",
      "En «Etiqueta de los diseños» escribe el texto (varias separadas por coma) y, si quieres, las fechas visible desde / hasta.",
      "Pulsa «Poner etiqueta a … diseño(s)» (o «Quitar etiqueta»).",
    ],
    tip: "Uno solo: Contenido → Diseños sublimados → Todos los diseños → abre el diseño → «Etiqueta del diseño (opcional)».",
  },
  {
    id: "disenos-todos",
    section: "disenos",
    title: "Ver o editar un diseño (nombre, tema, palabras de búsqueda, categoría, activo)",
    path: "structure/disenos;todas",
    route: `${C} Diseños sublimados → Todos los diseños`,
    keywords: ["diseno", "disenos", "imagen sublimada", "editar diseno", "categoria del diseno", "subcategoria", "estampado", "nombre del diseno", "buscador de disenos", "palabras de busqueda", "tema del diseno", "codigo del diseno"],
    steps: [
      "Busca el diseño y ábrelo.",
      "Cambia lo que necesites: «Nombre del diseño», «Código», «Tema», «Palabras de búsqueda» (con estos lo encuentra el cliente), «Nombre del Archivo», «Imagen», «Categoría (Tela Sublimada)», «Subcategoría», «Fechas / etiquetas», «Etiqueta del diseño (opcional)» o «Activo».",
      PUBLISH,
    ],
  },
  {
    id: "diseno-fechas",
    section: "disenos",
    title: "Marcar diseños para una fecha (Navidad, Halloween…) sin importar la tela",
    path: "structure/disenos;todas",
    route: `${C} Diseños sublimados → Todos los diseños`,
    keywords: ["fechas", "fecha comercial", "navidad", "halloween", "madres", "amor y amistad", "etiquetas de fecha", "tags de fecha"],
    steps: ["Abre el diseño.", "En «Fechas / etiquetas» marca la fecha (ej. Navidad).", PUBLISH],
    tip: "Luego, en la colección de temporada, «Agregar solos los diseños de estas fechas / etiquetas» los trae todos.",
  },
  {
    id: "disenos-carpetas",
    section: "disenos",
    title: "Ver los diseños de una categoría (carpetas)",
    path: "structure/disenos",
    route: `${C} Diseños sublimados → (carpeta de la categoría)`,
    keywords: ["carpetas", "carpeta", "por categoria", "disenos de una categoria", "infantil", "navidad"],
    steps: ["Cada categoría activa es una carpeta.", "Lo que crees con «+» dentro de una carpeta ya queda en esa categoría."],
    tip: "Los diseños sin categoría están en «Otras / sin categoría».",
  },
  {
    id: "disenos-categorias",
    section: "disenos",
    title: "Crear o activar categorías de sublimación",
    path: "structure/disenos;categorias-sublimacion",
    route: `${C} Diseños sublimados → Categorías de sublimación`,
    keywords: ["categorias de sublimacion", "nueva categoria de disenos", "activar categoria", "orden de categorias"],
    steps: ["Abre una categoría o pulsa «+».", "Escribe el «Nombre de la Categoría», enciende «Activa» y ajusta el «Orden de Prioridad».", PUBLISH],
    tip: "Cada categoría activa aparece como carpeta en Diseños sublimados.",
  },
  {
    id: "disenos-sin-categoria",
    section: "disenos",
    title: "Diseños sin categoría",
    path: "structure/disenos;sin-categoria",
    route: `${C} Diseños sublimados → Otras / sin categoría`,
    keywords: ["sin categoria", "otras", "disenos sueltos"],
    steps: ["Abre el diseño y asígnale «Categoría (Tela Sublimada)».", PUBLISH],
  },

  // ───────────────────────── Promociones, cupones y temporadas ─────────────────────────
  {
    id: "promocion",
    section: "promociones",
    title: "Crear o activar una promoción de descuento (solo una activa)",
    path: "structure/promociones;promocion-activa",
    route: `${C} Promociones, cupones y temporadas → Promociones y descuentos`,
    keywords: ["promocion", "promociones", "descuento", "descuentos", "evento de descuento", "porcentaje", "rebaja general", "temporada de descuentos"],
    steps: [
      "Abre una promoción o pulsa «+».",
      "Enciende «Activar Promoción de Descuento», elige la «Modalidad de Descuento» y pon los porcentajes o montos (o «Mecánicas de Descuento / Rangos por Kilos (Tiers)»).",
      "Pon la «Etiqueta del Evento / Badge (Tag)», las categorías o productos participantes, la «Fecha de Inicio» y la «Fecha de Fin».",
      PUBLISH,
    ],
    tip: "Solo una promoción puede estar activa a la vez.",
  },
  {
    id: "colecciones",
    section: "promociones",
    title: "Colecciones de temporada (Navidad, Halloween, Madres…)",
    path: "structure/promociones;colecciones-temporada",
    route: `${C} Promociones, cupones y temporadas → Colecciones de temporada`,
    keywords: ["coleccion", "colecciones", "temporada", "navidad", "halloween", "madres", "padres", "mundial", "black friday", "fecha comercial", "coleccion comercial"],
    steps: [
      "Pulsa «+» y elige la fecha (sale precargada) o «Nueva colección en blanco».",
      "Pestañas: «General» (nombre, «Activa», «Mostrar en el inicio», fechas), «Banner», «Tarjetas del inicio» y «Tarjetas».",
      PUBLISH,
    ],
    tip: "Para repetir una colección en otra fecha: menú junto a «Publish» → «Duplicar para otra fecha».",
  },
  {
    id: "colecciones-orden",
    section: "promociones",
    title: "Cambiar el orden de las colecciones en el inicio",
    path: "structure/promociones;colecciones-temporada",
    route: `${C} Promociones, cupones y temporadas → Colecciones de temporada`,
    keywords: ["orden de colecciones", "ordenar colecciones", "arrastrar", "mover coleccion", "primero en el inicio"],
    steps: ["Arrastra cada colección desde el ícono ⠿ a su nuevo puesto.", "El orden se guarda solo y es el mismo del inicio."],
  },
  {
    id: "colecciones-inicio-onoff",
    section: "promociones",
    title: "Mostrar u ocultar todas las colecciones en el inicio",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Secciones y botones»`,
    keywords: ["ocultar colecciones", "mostrar colecciones", "colecciones en el inicio"],
    steps: ["Abre la pestaña «Secciones y botones».", "Enciende o apaga «Mostrar colecciones comerciales en el inicio».", PUBLISH],
  },
  {
    id: "subir-diseno-propio",
    section: "disenos",
    title: "Permitir o quitar «Subir mi propio diseño (PDF)» en las telas sublimadas",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Secciones y botones»`,
    keywords: ["subir diseño", "diseño propio", "diseño personalizado", "subir pdf", "desactivar subir", "quitar subir diseño", "personalizado"],
    steps: [
      "Abre la pestaña «Secciones y botones».",
      "Apaga (o enciende) «Telas sublimadas: permitir subir diseño propio (PDF)».",
      PUBLISH,
      "En unos minutos la ficha de las telas sublimadas solo deja elegir diseños de la galería.",
    ],
  },
  {
    id: "menu-insumos",
    section: "encabezado-pie",
    title: "Editar el menú «Insumos» (hilos, tijeras…) o agregarle opciones",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado → «Menú Principal»`,
    keywords: ["insumos", "hilos", "tijeras", "menu insumos", "agregar insumo", "no veo insumos"],
    steps: [
      "En «Menú Principal» abre «Insumos».",
      "En su columna de «Enlaces Manuales» agrega, quita o cambia los enlaces (ej. Hilos → /tienda?categoria=hilos).",
      PUBLISH,
    ],
  },
  {
    id: "cupones",
    section: "promociones",
    title: "Crear un cupón de descuento",
    path: "structure/promociones;cupones",
    route: `${C} Promociones, cupones y temporadas → Cupones de descuento`,
    keywords: ["cupon", "cupones", "codigo de descuento", "codigo promocional", "primera compra", "instagram", "influencer"],
    steps: [
      "Pulsa «+».",
      "Llena «Nombre interno», «Código del cupón» (escríbelo o pulsa «Generate»), «Descuento (%)» y «Forma de pago».",
      "Enciende «Activo» y pon las fechas «Válido desde» y «Válido hasta».",
      "Opcional: «Solo para la primera compra», «Una vez por cliente», «Usos máximos en total (opcional)», «Mínimo de metros de tela (opcional)» y «Aplica a».",
      PUBLISH,
    ],
  },
  {
    id: "popups",
    section: "promociones",
    title: "Popups de la web (agotamiento de productos y nuevas promociones)",
    path: "structure/promociones;popups",
    route: `${C} Promociones, cupones y temporadas → Popups de la web`,
    keywords: ["popup", "popups", "ventana emergente", "aviso emergente", "urgencia", "agotamiento", "promo emergente"],
    steps: [
      "Pestaña «⚙️ Activación General»: «Seleccionar Popup Activo en la Web» (o ninguno).",
      "Ajusta la pestaña del popup elegido («🔥 Popup: Agotamiento de Productos» o «🎉 Popup: Nuevas Promociones»), «⏱️ Frecuencia y Tiempos» y «🎨 Diseño».",
      PUBLISH,
    ],
  },
  {
    id: "obsequio",
    section: "promociones",
    title: "Beneficio de obsequio (liquidación)",
    path: "structure/promociones;obsequio",
    route: `${C} Promociones, cupones y temporadas → Beneficio de obsequio (liquidación)`,
    keywords: ["obsequio", "regalo", "liquidacion", "beneficio", "gratis"],
    steps: ["Enciende «Activar Beneficio» y llena «Fecha de Fin», «Productos en Liquidación (Obsequios)» y «Tipos de Tela en Liquidación».", PUBLISH],
  },
  {
    id: "la-polla",
    section: "promociones",
    title: "Evento La Polla",
    path: "structure/promociones;la-polla",
    route: `${C} Promociones, cupones y temporadas → Evento La Polla`,
    keywords: ["polla", "la polla", "concurso", "formulario del evento", "mundial"],
    steps: ["Enciende «Evento Activo» y llena «Título del Evento», «Descripción», «Enlace al Formulario», «Fecha de Inicio» y «Fecha de Fin».", PUBLISH],
  },
  {
    id: "terminos-eventos",
    section: "promociones",
    title: "Términos y condiciones de un evento o concurso",
    path: "structure/promociones;terminos-eventos",
    route: `${C} Promociones, cupones y temporadas → Términos y condiciones de eventos`,
    keywords: ["terminos", "condiciones", "terminos y condiciones", "reglas del concurso", "bases del concurso"],
    steps: ["Abre uno o pulsa «+» (sale precargado para editar).", "Edita las «Secciones» y usa «Publicada en la web» y «Mostrar en el footer» para mostrarla.", PUBLISH],
  },

  // ───────────────────────── Páginas de la web ─────────────────────────
  {
    id: "inicio-banners",
    section: "paginas",
    title: "Cambiar los banners principales del inicio (carrusel)",
    path: "structure/paginas;inicio;banners",
    route: `${C} Páginas de la web → Página de inicio → Banners principales`,
    keywords: ["banner", "banners", "carrusel", "slider", "imagen principal", "portada del inicio"],
    steps: ["Agrega, quita o reordena los banners de la lista «Banners».", PUBLISH],
  },
  {
    id: "inicio-vitrinas",
    section: "paginas",
    title: "Elegir las telas del inicio (sublimados, unicolor, ofertas y lo más vendido)",
    path: "structure/paginas;inicio;vitrinas",
    route: `${C} Páginas de la web → Página de inicio → Telas del inicio`,
    keywords: ["telas del inicio", "ofertas del inicio", "lo mas vendido", "mas vendidos", "unicolor", "sublimados del inicio", "vitrina"],
    steps: [
      "Elige las telas de «Productos Sublimados», «Productos Unicolor», «Telas de Ofertas» y «Lo más vendido».",
      "Con «mostrar solo las elegidas» salen únicamente las que pusiste.",
      PUBLISH,
    ],
  },
  {
    id: "inicio-servicios",
    section: "paginas",
    title: "Servicios del inicio (corte, envíos, asesoría…)",
    path: "structure/paginas;inicio;servicios",
    route: `${C} Páginas de la web → Página de inicio → Servicios`,
    keywords: ["servicios", "servicios especiales", "envios", "corte"],
    steps: ["Edita «Título de la Sección», «Descripción Corta» y «Lista de Servicios».", PUBLISH],
  },
  {
    id: "inicio-conocenos",
    section: "paginas",
    title: "Sección Conócenos del inicio",
    path: "structure/paginas;inicio;conocenos-inicio",
    route: `${C} Páginas de la web → Página de inicio → Sección Conócenos del inicio`,
    keywords: ["conocenos inicio", "seccion conocenos", "quienes somos inicio"],
    steps: ["Edita «Imagen de Fondo», «Título Principal», «Contenido», «Texto del Botón» y «Enlace del Botón».", PUBLISH],
  },
  {
    id: "inicio-seo",
    section: "paginas",
    title: "Texto SEO al final del inicio",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Texto SEO del inicio»`,
    keywords: ["texto seo", "seo del inicio", "texto al final", "texto para google"],
    steps: ["Abre la pestaña «Texto SEO del inicio».", "Enciende «Mostrar el texto SEO al final del inicio» y edita «Título de la sección», «Texto» y «Enlaces a categorías».", PUBLISH],
  },
  {
    id: "personalizado",
    section: "paginas",
    title: "Página Personalizado (sublimación a medida)",
    path: "structure/paginas;personalizado",
    route: `${C} Páginas de la web → Página Personalizado`,
    keywords: ["personalizado", "sublimacion a medida", "pagina personalizado", "tarifas de sublimacion", "requisitos del archivo"],
    steps: [
      "Elige la parte: Portada, Grilla de características, Condiciones y tarifas, Requisitos y validación del archivo o Llamada a la acción.",
      "Cambia los textos.",
      PUBLISH,
    ],
  },
  {
    id: "conocenos",
    section: "paginas",
    title: "Página Conócenos (historia, misión, visión y trayectoria)",
    path: "structure/paginas;conocenos",
    route: `${C} Páginas de la web → Página Conócenos`,
    keywords: ["conocenos", "quienes somos", "mision", "vision", "historia", "trayectoria", "timeline"],
    steps: ["Edita «Sección Hero», «Contenido Principal», «Sección Misión», «Sección Visión» y «Trayectoria (Timeline)».", PUBLISH],
  },
  {
    id: "empresas",
    section: "paginas",
    title: "Página Empresas (B2B)",
    path: "structure/paginas;empresas",
    route: `${C} Páginas de la web → Página Empresas (B2B)`,
    keywords: ["empresas", "b2b", "pagina empresas", "casos de exito", "estadisticas de empresas"],
    steps: ["Edita «Hero Section», «Sección de Introducción», «Estadísticas (Cifras)», «Casos de Éxito» y «Sección del Formulario».", PUBLISH],
  },
  {
    id: "calculadora",
    section: "paginas",
    title: "Calculadora de telas (equivalencias de cada tela)",
    path: "structure/paginas;calculadora",
    route: `${C} Páginas de la web → Calculadora de telas`,
    keywords: ["calculadora", "equivalencias", "rendimiento", "metros por kilo"],
    steps: ["Edita la lista «Telas (Equivalencias)».", PUBLISH],
    tip: "Para ver o exportar esos datos: barra de arriba → «Reporte calculadora».",
  },
  {
    id: "reporte-calculadora",
    section: "paginas",
    title: "Reporte de la calculadora (ver y exportar sus datos)",
    path: "calculadora-report",
    route: "Barra de arriba → Reporte calculadora",
    keywords: ["reporte calculadora", "exportar calculadora", "datos de la calculadora"],
    steps: ["Muestra las telas configuradas en la calculadora con su rendimiento (m/kg) y permite exportarlas."],
  },
  {
    id: "blog",
    section: "paginas",
    title: "Escribir o editar un artículo del blog",
    path: "structure/paginas;blog",
    route: `${C} Páginas de la web → Blog (artículos)`,
    keywords: ["blog", "articulo", "articulos", "post", "noticia", "entrada del blog"],
    steps: [
      "Abre el artículo o pulsa «+».",
      "Pestaña «Content»: «Title», «Slug» (Generate), «Main image», «Fecha de Publicación», video, PDF y «Body». Pestaña «SEO»: meta título y descripción.",
      PUBLISH,
    ],
    tip: "Para verlo antes de publicar: barra de arriba → «Vista previa blog».",
  },
  {
    id: "videos",
    section: "paginas",
    title: "Videos verticales (reels)",
    path: "structure/paginas;videos",
    route: `${C} Páginas de la web → Videos verticales (reels)`,
    keywords: ["videos", "video", "reels", "verticales", "tiktok", "shorts"],
    steps: ["Pulsa «+» o abre uno: «Título del Video», «Archivo de Video (MP4)», portada, «Producto Relacionado» y «Activo».", PUBLISH],
  },
  {
    id: "tiendas",
    section: "paginas",
    title: "Tiendas físicas: direcciones, teléfonos, horarios y mapa",
    path: "structure/paginas;tiendas",
    route: `${C} Páginas de la web → Tiendas físicas`,
    keywords: ["tiendas", "tienda fisica", "direccion", "horario", "horarios", "sedes", "ubicacion", "mapa", "puntos de venta"],
    steps: ["Abre la tienda: «Nombre de la Tienda», «Dirección», «Teléfono», «Horario», «URL del Mapa (Embed)».", PUBLISH],
  },
  {
    id: "vacantes",
    section: "paginas",
    title: "Publicar o cerrar una vacante (Trabaja con nosotros)",
    path: "structure/paginas;vacantes",
    route: `${C} Páginas de la web → Vacantes`,
    keywords: ["vacante", "vacantes", "empleo", "trabajo", "trabaja con nosotros", "convocatoria", "cargo"],
    steps: ["Pulsa «+» o abre una vacante.", "Llena el cargo, ciudad, requisitos y enciende o apaga «Convocatoria Abierta».", PUBLISH],
  },
  {
    id: "vista-previa",
    section: "paginas",
    title: "Vista previa del blog antes de publicar",
    path: "presentation",
    route: "Barra de arriba → Vista previa blog",
    keywords: ["vista previa", "previsualizar", "preview", "ver antes de publicar"],
    steps: ["Abre el artículo del blog y míralo como quedará en la web."],
  },

  // ───────────────────────── Encabezado, menú y pie ─────────────────────────
  {
    id: "cinta-anuncios",
    section: "encabezado-pie",
    title: "Cambiar la cinta de anuncios de arriba (ticker)",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado`,
    keywords: ["cinta", "cinta de anuncios", "ticker", "barra de anuncios", "anuncio de arriba", "mensaje de arriba", "franja", "texto que se mueve"],
    steps: [
      "Edita «Barra de Anuncios (Ticker)» o «Mensajes con estilos (varios colores, tipografías y neón)».",
      "Para el estilo abre «🎨 Diseño de la cinta»: colores, «Tipografía», «Efecto del texto», «Tamaño del texto» y «Velocidad (segundos por vuelta)».",
      "«¿Barra animada?» hace que el texto se mueva (o lo deja quieto).",
      PUBLISH,
    ],
  },
  {
    id: "contador",
    section: "encabezado-pie",
    title: "Contador regresivo del encabezado",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado`,
    keywords: ["contador", "cuenta regresiva", "countdown", "reloj", "temporizador"],
    steps: ["Enciende «¿Incluir Contador Regresivo?».", "Llena «Texto a la izquierda del contador» y «Fecha y Hora del Contador»; los colores están en «⏳ Diseño de la cuenta regresiva».", PUBLISH],
  },
  {
    id: "menu-principal",
    section: "encabezado-pie",
    title: "Cambiar el menú principal (opciones, sub-opciones y mega menú)",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado`,
    keywords: ["menu", "menu principal", "mega menu", "opciones del menu", "sub opciones", "navegacion", "agregar al menu"],
    steps: [
      "Baja a «Menú Principal» y abre la opción (o agrega una).",
      "Cambia «Etiqueta» y «Enlace (URL)»; usa «Ocultar del menú» para quitarla o «¿Tiene Mega Menú?» para sus «Columnas del Mega Menú» y «Sub-opciones (opcional)».",
      PUBLISH,
    ],
    tip: "Lo que ves en «Menú Principal» es exactamente el menú de la web, en el mismo orden (incluye Insumos, De tu Interés y Sobre Nosotros).",
  },
  {
    id: "logo",
    section: "encabezado-pie",
    title: "Cambiar el logo",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado`,
    keywords: ["logo", "logotipo", "marca", "imagen del logo"],
    steps: ["Cambia «Logo Principal».", PUBLISH],
    tip: "El logo del pie de página es «Logo Secundario (Footer)» en Pie de página.",
  },
  {
    id: "pie-de-pagina",
    section: "encabezado-pie",
    title: "Pie de página: redes sociales, contacto, enlaces y métodos de pago",
    path: "structure/encabezado-pie;pie-de-pagina",
    route: `${C} Encabezado, menú y pie de página → Pie de página`,
    keywords: ["pie de pagina", "footer", "redes sociales", "instagram", "facebook", "copyright", "metodos de pago", "enlaces del footer", "telefono del footer"],
    steps: [
      "Edita «Redes Sociales», «Información de Contacto», «Enlaces Columna 1 / 2», «Métodos de Pago (Imágenes)» o «Texto de Copyright».",
      PUBLISH,
    ],
  },
  {
    id: "menus-interes",
    section: "encabezado-pie",
    title: "Enlaces de los menús «De tu interés» y «Sobre Nosotros»",
    path: "structure/encabezado-pie;encabezado",
    route: `${C} Encabezado, menú y pie de página → Encabezado → «Menú Principal»`,
    keywords: ["de tu interes", "sobre nosotros", "menu de tu interes", "enlaces del menu"],
    steps: ["En «Menú Principal» abre «De tu Interés» o «Sobre Nosotros».", "En su columna de «Enlaces Manuales» agrega, quita o cambia los enlaces.", PUBLISH],
  },

  // ───────────────────────── Atención al cliente y reseñas ─────────────────────────
  {
    id: "pqr",
    section: "atencion",
    title: "Gestionar una PQR (petición, queja o reclamo)",
    path: "structure/atencion;pqr",
    route: `${C} Atención al cliente y reseñas → PQR`,
    keywords: ["pqr", "pqrs", "queja", "reclamo", "peticion", "radicado", "garantia", "devolucion"],
    steps: ["Abre la PQR (la más reciente arriba).", "Cambia «Estado de Atención» y escribe «Notas Internas del Equipo SAC».", PUBLISH],
  },
  {
    id: "b2b",
    section: "atencion",
    title: "Solicitudes de empresas (formulario B2B)",
    path: "structure/atencion;b2b",
    route: `${C} Atención al cliente y reseñas → Solicitudes de empresas (B2B)`,
    keywords: ["b2b", "solicitudes de empresas", "empresas interesadas", "cotizacion empresa", "lead"],
    steps: ["Abre la solicitud.", "Cambia «Estado» y escribe «Notas internas».", PUBLISH],
  },
  {
    id: "resenas-productos",
    section: "atencion",
    title: "Aprobar u ocultar reseñas de productos",
    path: "structure/atencion;resenas-productos",
    route: `${C} Atención al cliente y reseñas → Reseñas de productos`,
    keywords: ["resenas", "resena", "opiniones", "comentarios de clientes", "aprobar resena", "estrellas", "calificacion"],
    steps: ["Abre la reseña.", "Enciende «Visible en la Tienda (Aprobada)» para mostrarla o apágalo para ocultarla.", PUBLISH],
  },
  {
    id: "resenas-google",
    section: "atencion",
    title: "Mostrar u ocultar reseñas de Google",
    path: "structure/atencion;resenas-google",
    route: `${C} Atención al cliente y reseñas → Reseñas de Google`,
    keywords: ["resenas de google", "google reviews", "opiniones de google"],
    steps: ["Abre la reseña y enciende o apaga «Mostrar en la página».", PUBLISH],
  },
  {
    id: "sincronizar-google",
    section: "atencion",
    title: "Traer las reseñas nuevas de Google",
    path: "reviews-sync",
    route: "Barra de arriba → Reseñas Google",
    keywords: ["sincronizar resenas", "actualizar resenas", "traer resenas", "importar resenas de google"],
    steps: ["Pulsa «Actualizar ahora»: añade las reseñas nuevas sin duplicar las existentes."],
  },

  // ───────────────────────── WhatsApp ─────────────────────────
  {
    id: "whatsapp-numero",
    section: "whatsapp",
    title: "Cambiar el número de WhatsApp del botón y su mensaje",
    path: "structure/whatsapp;boton",
    route: `${C} WhatsApp → Botón de WhatsApp y números`,
    keywords: ["whatsapp", "numero de whatsapp", "boton de whatsapp", "celular", "numero de contacto", "mensaje de whatsapp"],
    steps: [
      "Cambia «WhatsApp de e-commerce (mensajes con código)»: es el número del botón flotante de la web.",
      "Si hace falta, cambia también «WhatsApp de Contacto» y «Mensaje de WhatsApp».",
      PUBLISH,
    ],
  },
  {
    id: "whatsapp-mensajes",
    section: "whatsapp",
    title: "Mensajes automáticos de WhatsApp (pedidos y respuestas del bot)",
    path: "structure/whatsapp;mensajes-automaticos",
    route: `${C} WhatsApp → Mensajes automáticos`,
    keywords: ["mensajes automaticos", "bot", "respuestas del bot", "mensaje de compra", "mensaje de despacho", "encuesta", "bienvenida", "menu del bot"],
    steps: [
      "Pestaña «Pedidos»: compra confirmada, pedido enviado, listo para recoger, entregado y encuesta.",
      "Pestaña «Respuestas del bot»: bienvenida, menú y cada opción.",
      PUBLISH,
    ],
  },
  {
    id: "whatsapp-contactos",
    section: "whatsapp",
    title: "Contactos que escribieron por WhatsApp desde la web",
    path: "structure/whatsapp;contactos",
    route: `${C} WhatsApp → Contactos desde la web`,
    keywords: ["contactos de whatsapp", "leads de whatsapp", "codigo de origen", "quien escribio", "compro por whatsapp", "filtrar contactos"],
    steps: ["Elige «Todos» o filtra por botón: carrito, botón flotante, ficha de producto o ayuda en la tienda.", "Cada contacto tiene su «Código de origen», botón y página.", "Marca «¿Compró?» y «Valor de la venta» para medir resultados.", PUBLISH],
  },
  {
    id: "whatsapp-bot-conexion",
    section: "whatsapp",
    title: "Conectar el bot de WhatsApp (código QR)",
    path: "/admin/whatsapp",
    route: "Página aparte: /admin/whatsapp (pide la contraseña del panel)",
    keywords: ["conectar whatsapp", "codigo qr", "qr", "bot desconectado", "vincular whatsapp", "conexion del bot"],
    steps: ["Entra con la contraseña del panel.", "Si el bot está desconectado, escanea el código QR desde WhatsApp del celular."],
  },

  // ───────────────────────── Asesor de telas (IA) ─────────────────────────
  {
    id: "asesor-instrucciones",
    section: "asesor-ia",
    title: "Instrucciones del asesor IA y lo que no vendemos",
    path: "structure/asesor-ia;instrucciones",
    route: `${C} Asesor de telas (IA) → Instrucciones y lo que no vendemos`,
    keywords: ["asesor", "asesor ia", "inteligencia artificial", "system prompt", "prompt", "instrucciones", "no vendemos", "tapizar", "chat de clientes"],
    steps: [
      "En «Instrucciones del asesor (system prompt)» escribe cómo debe responder.",
      "Llena «Lo que NO vendemos / no recomendar» y «Respuesta cuando no tenemos lo que pide».",
      PUBLISH,
    ],
  },
  {
    id: "asesor-conversaciones",
    section: "asesor-ia",
    title: "Ver las conversaciones de los clientes con el asesor",
    path: "structure/asesor-ia;conversaciones",
    route: `${C} Asesor de telas (IA) → Conversaciones de los clientes`,
    keywords: ["conversaciones", "consultas", "que preguntan", "chats de clientes", "historial del asesor"],
    steps: ["Cada conversación es un registro con todos sus mensajes (la más reciente arriba)."],
    tip: "En «Conversaciones sin tela disponible» están las que pidieron algo que no vendemos.",
  },
  {
    id: "asesor-boton",
    section: "asesor-ia",
    title: "Mostrar u ocultar el botón «Asesor IA» de la web y su saludo",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Asesor IA»`,
    keywords: ["boton asesor", "ocultar asesor", "saludo del asesor", "sugerencias del asesor"],
    steps: ["Abre la pestaña «Asesor IA».", 'Usa «Mostrar el botón "Asesor IA"» y edita «Saludo del asesor» y «Sugerencias para tocar».', PUBLISH],
  },

  // ───────────────────────── Mayoristas (ERP) ─────────────────────────
  {
    id: "mayoristas-crm",
    section: "mayoristas",
    title: "CRM de mayoristas: sincronizar con Google Drive e importar Excel",
    path: "wholesale-manager",
    route: "Barra de arriba → Mayoristas CRM",
    keywords: ["crm", "mayoristas", "sincronizar drive", "google drive", "importar mayoristas", "excel de mayoristas", "avance mensual"],
    steps: ["Revisa los clientes y su avance.", "Pulsa «🔄 Sincronizar Google Drive», «🔍 Escanear Drive» o «📥 Importar mayoristas.xlsx»."],
  },
  {
    id: "mayoristas-clientes",
    section: "mayoristas",
    title: "Editar un cliente mayorista (acuerdo, metas y usuarios del portal)",
    path: "structure/mayoristas;clientes-mayoristas",
    route: `${C} Mayoristas (ERP) → Clientes mayoristas`,
    keywords: ["cliente mayorista", "empresa mayorista", "acuerdo comercial", "meta mensual", "portal b2b", "usuarios del portal"],
    steps: [
      "Abre el cliente.",
      "Usa sus pestañas: «Seguimiento Mensual (ERP)», «Información General», «Acuerdo Comercial» y «Usuarios del Portal».",
      PUBLISH,
    ],
  },
  {
    id: "mayoristas-config-textil",
    section: "mayoristas",
    title: "Configuración textil (rendimiento y precios base)",
    path: "structure/mayoristas;configuracion-textil",
    route: `${C} Mayoristas (ERP) → Configuración textil`,
    keywords: ["configuracion textil", "rendimiento textil", "precio base", "metros por kilo"],
    steps: ["Ajusta «Rendimiento Textil (Metros por 1 KG)», «Precio Base Sugerido por KG / MT» y las notas.", PUBLISH],
  },
  {
    id: "mayoristas-drive",
    section: "mayoristas",
    title: "Conexión con Google Drive (hoja de mayoristas)",
    path: "structure/mayoristas;conexion-drive",
    route: `${C} Mayoristas (ERP) → Conexión con Google Drive`,
    keywords: ["conexion drive", "google sheets", "hoja de drive", "apps script", "webhook"],
    steps: ["Llena «URL de la Aplicación Web (Google Apps Script)» y «Nombre de la Hoja de Drive», y elige «¿Sincronizar automáticamente al abrir el CRM?».", PUBLISH],
  },
  {
    id: "mayoristas-historial",
    section: "mayoristas",
    title: "Historial de sincronización de mayoristas",
    path: "structure/mayoristas;historial-sincronizacion",
    route: `${C} Mayoristas (ERP) → Historial de sincronización`,
    keywords: ["historial de sincronizacion", "auditoria", "cambios de mayoristas"],
    steps: ["Cada registro muestra qué cambió, cuándo y desde dónde."],
  },

  // ───────────────────────── Configuración general ─────────────────────────
  {
    id: "contraentrega",
    section: "configuracion",
    title: "Compra mínima y máxima para pagar contraentrega",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Pagos»`,
    keywords: ["contraentrega", "contra entrega", "pago al recibir", "compra minima", "compra maxima", "monto minimo"],
    steps: ["Abre la pestaña «Pagos».", "Cambia «Contraentrega: compra mínima ($)» y «Contraentrega: compra máxima ($)».", PUBLISH],
  },
  {
    id: "botones-web",
    section: "configuracion",
    title: "Botón «Comprar por WhatsApp» del carrito y globito «¡Agregado al carrito!»",
    path: "structure/configuracion;ajustes-tienda",
    route: `${C} Configuración general → Ajustes de la tienda → pestaña «Secciones y botones»`,
    keywords: ["comprar por whatsapp", "boton del carrito", "agregado al carrito", "globito", "aviso del carrito"],
    steps: ["Abre la pestaña «Secciones y botones».", "Enciende o apaga cada opción.", PUBLISH],
  },
  {
    id: "datos-generales",
    section: "configuracion",
    title: "Correo de soporte, recordatorios y hora de corte de despacho",
    path: "structure/configuracion;datos-generales",
    route: `${C} Configuración general → Datos generales`,
    keywords: ["correo de soporte", "email", "recordatorios de despacho", "hora de corte", "despacho mismo dia"],
    steps: [
      "Cambia «Correo de Soporte», «Correo de Recordatorios de Despacho», «Activar Recordatorios de Despacho» o «Hora de Corte de Despacho Mismo Día».",
      PUBLISH,
    ],
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Utilidades (las usan la Guía, el chat y la API)
// ─────────────────────────────────────────────────────────────────────────────

export const ADMIN_BASE = "/admin"

/** Dirección completa (con /admin) de una opción del mapa */
export const adminHref = (path: string): string => (path.startsWith("/") ? path : `${ADMIN_BASE}/${path}`)

/** true si la dirección es una página aparte (no una herramienta del admin) */
export const isExternalAdminPage = (path: string): boolean => path.startsWith("/")

/**
 * Clave para usar la IA del chat de ayuda. Vive en un documento privado de Sanity
 * (un id con punto no se puede leer sin sesión): el admin la lee con la sesión de quien
 * está conectado (sirve con cookie o con token) y la manda en cada pregunta a app/api/admin-help.
 */
export const ADMIN_HELP_KEY_ID = "secrets.adminHelp"
export const ADMIN_HELP_KEY_HEADER = "x-admin-help-key"

const BY_ID = new Map(ADMIN_MAP.map((e) => [e.id, e]))
export const getAdminEntry = (id: string): AdminEntry | undefined => BY_ID.get(id)

export const sectionTitle = (id: AdminSectionId): string => ADMIN_SECTIONS.find((s) => s.id === id)?.title || id

/** minúsculas, sin tildes ni signos */
export const normalizeText = (s: string): string =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

// Palabras que no ayudan a encontrar la opción
const STOP = new Set(
  "a al algo alguna alguno como con cual cuales cuando de del desde donde el ella en entre es esa ese esta este esto hay la las le lo los mas me mi mis muy no o para pero por porque puedo puede que quiero quisiera se si sin sobre su sus tengo un una uno unos unas y ya cambio cambiar cambia hago hacer necesito ver veo modificar modifico editar edito poner pongo quitar quito admin panel opcion opciones parte seccion donde favor ayuda ayudame dime".split(
    " "
  )
)

const root = (w: string) => (w.length > 5 ? w.slice(0, 5) : w)

type Indexed = { entry: AdminEntry; keywords: string[]; title: string; titleWords: string[]; other: string[] }
let INDEX: Indexed[] | null = null
const index = (): Indexed[] => {
  if (INDEX) return INDEX
  INDEX = ADMIN_MAP.map((entry) => {
    const title = normalizeText(entry.title)
    return {
      entry,
      keywords: entry.keywords.map(normalizeText),
      title,
      titleWords: title.split(" "),
      other: normalizeText(`${entry.route} ${entry.steps.join(" ")} ${entry.tip || ""} ${sectionTitle(entry.section)}`).split(" "),
    }
  })
  return INDEX
}

/**
 * Busca las opciones del mapa que mejor responden la pregunta (sin IA).
 * Puntúa palabras clave, título, ruta y pasos; compara por raíz para tolerar plurales ("etiquetas" ≈ "etiqueta").
 */
export function searchAdminMap(query: string, limit = 6): Array<{ entry: AdminEntry; score: number }> {
  const q = normalizeText(query)
  if (!q) return []
  const words = q.split(" ").filter((w) => w.length > 1 && !STOP.has(w))
  const roots = Array.from(new Set(words.map(root)))
  const scored = index().map((it) => {
    let score = 0
    for (const kw of it.keywords) {
      // Frase completa de la palabra clave dentro de la pregunta
      if (kw.includes(" ") ? ` ${q} `.includes(` ${kw} `) : words.includes(kw)) score += kw.includes(" ") ? 8 : 5
    }
    for (const r of roots) {
      if (it.keywords.some((kw) => kw.split(" ").some((w) => w.startsWith(r)))) score += 3
      if (it.titleWords.some((w) => w.startsWith(r))) score += 2.5
      if (it.other.some((w) => w.startsWith(r))) score += 0.6
    }
    return { entry: it.entry, score }
  })
  return scored
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}
