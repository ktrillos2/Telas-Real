# CHANGELOG AI - Telas Real

## 2026-12-28 — Rutas de mayoristas y despachos con clave
- `/api/mayorista/drive-sync`, `/api/sync/google-to-sanity` y `/api/sync/sanity-to-google` solo responden con sesión en el admin (`lib/admin-key.ts`; en el admin se llaman con `useAdminFetch`). Antes cualquiera podía borrar los mayoristas. El webhook de Sanity sigue entrando, sin devolver datos.
- `/api/cron/dispatch-reminders` ya no devuelve pedidos ni acepta otro correo sin clave. Los recordatorios automáticos siguen igual; con `CRON_SECRET` en Vercel quedan cerrados del todo.
- El recordatorio de despachos salía con el nombre del cliente en blanco; ya lo muestra.

## 2026-12-28 — Correo cuando el cliente cambia el pedido antes de pagar
- El aviso interno «Nuevo pedido - Pendiente de pago» salía una sola vez: si el cliente volvía y cambiaba el carrito, quedaba con los productos viejos (pedido 10549). Ahora llega otro, «Pedido actualizado», solo si cambian los productos o el total (`lib/received-email.ts`).

## 2026-12-28 — Delantales, manteles y cojines por unidad
- `isFinishedProduct` (`lib/utils.ts`): los productos cuyo nombre o enlace empieza por delantal, mantel, cojín o «combo cojín» se venden por unidad en ficha, tarjetas, carrito, checkout y confirmación. No cuentan como hilos en los descuentos.
- Correos de pedido, carrito abandonado y recordatorio de despacho dicen unidades cuando corresponde (también hilos y tijeras).

## 2026-12-26 — Admin: nombre, código, tema y palabras de cada diseño en una sola ventana
- «Diseños sublimados» → «Editar» (`BulkEditSublimados.tsx`) permite cambiar lo que ve y busca el cliente; antes solo el nombre del archivo. Filtro «Activos sin nombre para el cliente» y búsqueda sin tildes.
- Delantales y manteles con nombre, código (DEL-1 a DEL-5, MAN-1 a MAN-6), tema y palabras de búsqueda (no venían en el Excel).

## 2026-12-26 — Galería de diseños: sin extensión del archivo
- Los diseños sin «Nombre del diseño» muestran el del archivo sin «.webp», «.jpg» ni «(1)» (`designTitle`). Al pedido sigue llegando el nombre completo.

## 2026-12-24 — Buscador de diseños sublimados con nombres y palabras SEO
- Cada diseño (`imagenSublimada`) tiene ahora «Nombre del diseño», «Código», «Tema» y «Palabras de búsqueda», cargados de la «Base SEO Diseños Sublimados» (447 filas, 661 publicaciones). La ruta de carga se eliminó al terminar.
- El buscador de la ficha de producto y de /personalizado busca por todo eso sin importar tildes, plurales ni errores pequeños, y después de las coincidencias muestra los parecidos (`lib/design-search.ts`).
- La galería muestra el nombre del diseño. Al pedido sigue llegando el nombre del archivo; si no trae el código, se le agrega (`designOrderName`).

## 2026-12-23 — Botones de soporte en los avisos de WhatsApp
- `/ayuda/soporte` y `/ayuda/duda` (`next.config.mjs`) abren el WhatsApp de e-commerce con un mensaje escrito. Son el destino de los botones «Necesito soporte» y «Tengo una duda» de las plantillas de Meta: no cambiar esas rutas.
- Botones «Ver estado de mi pedido» y «Modificar dirección»: el bot responde con el enlace de ese pedido. `/pedido/<número>?t=<firma>` muestra el estado y la guía, sin datos personales, y `/ayuda/direccion` abre el WhatsApp con el número del pedido escrito.
- Las plantillas nuevas (`_v2` y `_tienda`) van en `withButtons` (`lib/whatsapp/kt.ts`). Mientras Meta no las apruebe, el panel envía la anterior: no hay que publicar de nuevo cuando lleguen las aprobaciones.

## 2026-12-23 — Mega Menú: el admin muestra lo que hay en cada columna
- Encabezado → Menú Principal: cada opción y cada columna muestran su contenido (antes «Untitled»), y las columnas que se llenan solas (Usos, Tonos, Categorías, Ofertas) listan lo que se ve hoy en la web y dónde se edita (`sanity/components/MenuColumnPreview.tsx`).
- La web y el admin usan las mismas consultas (`lib/menu-catalogs.ts`). Se corrigió el texto de «Ocultar del menú» y se eliminó `lib/header-draft-repair.ts`: el borrador ya quedó al día.

## 2026-12-23 — Contactos de WhatsApp: filtro por botón
- WhatsApp → «Contactos desde la web» se abre con filtros: Todos, Comprar por WhatsApp (carrito), Botón flotante, Ficha de producto, Ayuda en la tienda y Otro (`sanity/structure.ts`; la lista sale de `LEAD_SOURCES` en `sanity/schemaTypes/whatsappLead.ts`).
- «Habla con nuestros especialistas» se registra como «Ayuda en la tienda» (antes «Otro»).

## 2026-12-23 — Los avisos de pedidos salen por el WhatsApp oficial
- `WHATSAPP_ENABLED=false` ya solo apaga el bot anterior de Railway. Antes también frenaba, sin aviso, los mensajes del bot oficial aunque `KT_WHATSAPP_KEY` estuviera configurada; la prueba de `/admin/whatsapp` sí salía porque no miraba esa variable.

## 2026-12-23 — Menú del admin distinto a la web: borrador del Encabezado
- La copia del menú del 2026-12-22 no incluyó el borrador del Encabezado, y el admin mostraba ese borrador con el menú viejo. `lib/header-draft-repair.ts` (arreglo único, desde `app/layout.tsx`) le pone el menú publicado, conservando lo editado en Telas y las opciones nuevas («Listos para Usar», después de Telas). El menú que tenía el borrador queda en `menuLegacyJson`.

## 2026-12-22 — Tienda: «Habla con nuestros especialistas» lleva mensaje y código
- El enlace de WhatsApp del encabezado de la tienda (`app/tienda/ClientTiendaPage.tsx`) agrega el código de origen (WEB-…), llega al WhatsApp de e-commerce (antes al número general) y queda en «Contactos desde la web».

## 2026-12-22 — Correcciones de la revisión de Codex
- Galería de diseños (`components/design-selector.tsx`): se descartan respuestas viejas al buscar o pasar de página rápido (podía quedarse cargando), y un diseño preseleccionado por enlace ya no deja a otro sin página.
- Formulario B2B: el correo ya no espera al Google Sheet, y no falla si no llegan productos de interés.
- Menú: la copia del menú al admin ya se hizo en producción (2026-12-22), así que se eliminó `lib/site-menu-server.ts`.

## 2026-12-22 — Tienda: el primer toque en un avatar ya no se pierde
- Los avatares son enlaces reales: si se tocan antes de que la página termine de cargar, el navegador abre la tienda con ese filtro (antes ese toque se perdía). Ya cargada, filtran al instante.
- Dentro de `/tienda` la dirección cambia sin ir al servidor: la respuesta tardía de un toque anterior apagaba el avatar recién tocado. Desde `/usos/…` se sigue navegando (`replaceStoreUrl` en `app/tienda/ClientTiendaPage.tsx`).

## 2026-12-22 — Menú principal: lo que dice el admin es lo que se ve en la web
- Antes la web armaba sola Insumos, De tu Interés y Sobre Nosotros (con enlaces de Ajustes de la tienda), reordenaba y ocultaba por nombre Quienes Somos, Ubicaciones, Blogs y Calculadora: el admin no coincidía con la web.
- Copia única (`lib/site-menu-server.ts`, desde `app/layout.tsx`): al cargar la web, el servidor guarda en Encabezado → Menú Principal el menú tal como se veía (Personalizado, Insumos, Telas, De tu Interés, Sobre Nosotros) y marca `menuManaged`. El menú anterior queda en `menuLegacyJson`.
- Desde ahí `buildSiteMenu` muestra el menú del admin tal cual (orden, nombres, enlaces, «Ocultar del menú»); se quitaron los filtros por nombre del encabezado y del menú del celular. Los enlaces de «Menús» en Ajustes de la tienda quedan marcados como «Ya no se usa». Guía actualizada.

## 2026-12-22 — Mensaje de prueba de WhatsApp a cualquier celular
- `/admin/whatsapp`: el mensaje de prueba acepta un celular opcional; vacío, llega al número de control. Sigue exigiendo la contraseña y el texto siempre es el de prueba.

## 2026-12-22 — Avisos por el WhatsApp oficial y pedidos más seguros
- **WhatsApp:** con `KT_WHATSAPP_KEY` los avisos de pedido, la encuesta y los carritos abandonados salen por el número oficial (API de Meta, panel de K&T) con plantillas aprobadas, y no por el bot de Railway. Sin la llave todo sigue igual. Detalle en `docs/WHATSAPP_BOT.md`.
- **Rastreo:** el enlace corresponde a la transportadora del pedido (`lib/tracking.ts`); antes siempre era el de Coordinadora.
- **Datos privados:** `/api/sanity` consulta con el token del servidor y solo acepta consultas de tipos públicos (`lib/sanity-public-query.ts`). Con esto el dataset de Sanity puede pasar a privado sin afectar la web. Si una página nueva consulta otro tipo desde el navegador, se agrega en ese archivo.
- **Página del pedido:** los datos de entrega solo se muestran con el enlace firmado (`lib/order-link.ts`), la transacción del pago o la sesión del cliente.
- **Pagos:** el estado del pedido sale siempre de lo que responde Wompi; un pedido enviado o entregado no retrocede; solo se firma el total guardado del pedido; `/api/wompi/signature` devuelve únicamente la firma.

## 2026-12-19 — Formulario B2B → Google Sheet
- Cada solicitud de la página Empresas (B2B) se copia como fila en el Sheet «Solicitudes B2B» (pestaña Solicitudes: fecha, nombre, correo, teléfono, ciudad, productos de interés, volumen y necesidad). Va en paralelo con el guardado en Sanity y el correo; si el Sheet falla, la solicitud sigue (`sendToSheet` en `app/api/b2b/route.ts`).
- El script del Sheet está en `docs/google-sheet-b2b.gs`. Se activa con `B2B_SHEET_WEBHOOK_URL` y `B2B_SHEET_SECRET` en Vercel (la misma clave va en el script).

## 2026-12-19 — Brush Standard / Premium: un diseño ya no se cobra con el precio de la otra tela
- Causa: la ficha del Brush Premium mostraba también los diseños de «BRUSH STANDARD SUBLIMADO» (búsqueda por palabras, corregida el 16-dic), y un diseño Standard elegido ahí se cobraba a $14.200. Pedidos afectados: 10508 (2 líneas) y 10525 (1 línea, probablemente de un carrito armado antes del arreglo).
- El asistente de sublimación también buscaba por palabras: ahora compara la categoría exacta (`components/sublimacion-wizard.tsx`).
- Al agregar al carrito, la ficha rechaza un diseño de otra categoría (`app/producto/[slug]/ClientProductView.tsx`).
- El precio por volumen no mezcla telas: el Standard cuenta en «BRUSH STANDARD» y el Premium en «BRUSH», sin importar cuál sea mayoría.

## 2026-12-19 — «Selecciona tu Diseño»: las flechas pasan de página y el contador avanza
- Cada página es lo que se ve (8 diseños en computador, 6 en celular). Las flechas, «Anterior / Siguiente» y deslizar el dedo pasan de página, y «Página X de Y» cambia (antes las flechas solo desplazaban dentro de 40 diseños y el contador seguía en «1 de 2»). Se piden al servidor bloques de 48 diseños (`components/design-selector.tsx`).

## 2026-12-18 — Tienda: los avatares responden siempre
- Al tocar un avatar estando en una categoría (/tienda/crepe…) o una búsqueda (/tienda/telas/brush) la página se recargaba entera: los avatares desaparecían ~2 s y volvían con el carrusel al inicio, así que los toques se perdían o caían en otro avatar. Ahora la dirección cambia sin recargar (`replaceStoreUrl` en `app/tienda/ClientTiendaPage.tsx`), como ya pasaba en /tienda.
- La «x» del avatar activo quitaba el avatar y el uso en dos pasos y el segundo deshacía el primero: ahora se quitan juntos.
- Las consultas de telas descartan respuestas viejas que llegan tarde (antes podían dejar el avatar filtrando sobre las telas de la categoría anterior).

## 2026-12-18 — Mega Menú: columna «Catálogo de Categorías»
- Nuevo «Tipo de Contenido» en las columnas del Mega Menú: «Catálogo de Categorías (tipos de tela)». Se llena solo con las categorías activas que tienen telas disponibles (Telas y productos → Categorías), enlazando a /tienda/<categoría>. No incluye Sublimados/Unicolor (columna Productos), Hilos/Tijeras (Insumos) ni Listo para Usar.
- Se llena en el servidor (`fillCategoryColumns` en `lib/site-menu.ts`, desde `app/layout.tsx`), con lista desplazable en computador y en 2 columnas en celular. El ancho del Mega Menú se ajusta al número de columnas.
- Las comparaciones del tipo limpian los caracteres invisibles de Sanity (stega) en desarrollo y vistas previas.

## 2026-12-18 — Mega Menú: cada columna muestra lo que dice su «Tipo de Contenido»
- La web decidía qué mostrar en cada columna por el título («Usos», «Tonos», «Sublimados», «Oferta») e ignoraba el «Tipo de Contenido» del admin. Ahora manda el tipo (`columnKind` en `lib/site-menu.ts`, usado en `components/header.tsx` y `components/mobile-menu-item.tsx`); el título solo se usa si la columna no tiene tipo.
- En el admin, «Tipo de Contenido» explica qué muestra cada opción y dónde se editan los catálogos (Telas y productos → Usos / Tonos).

## 2026-12-18 — Menú «Insumos»: cómo editarlo desde el admin
- La descripción de «Menú Principal» (Encabezado) explica que «Insumos» lo arma la web (Todos los insumos / Hilos / Tijeras) mientras no exista un elemento «Insumos» en la lista, y cómo agregarlo para editar sus enlaces.
- Nueva tarea en la Guía y el chat de ayuda: «Editar el menú Insumos (hilos, tijeras…) o agregarle opciones».

## 2026-12-16 — Cada tela sublimada muestra solo los diseños de su categoría
- «Selecciona tu Diseño» (`components/design-selector.tsx`) compara la categoría exacta (sin importar mayúsculas). Se quitó el respaldo por palabras: con él, «BRUSH SUBLIMADO» (Premium) también mostraba los 54 diseños de «BRUSH STANDARD SUBLIMADO». Ahora el Premium muestra sus 355 y el Standard sus 54. Las demás telas sublimadas no cambian.

## 2026-12-16 — Colecciones de temporada: ya se pueden abrir y editar
- En «Colecciones de temporada» (lista ordenable) una colección sin puesto (`orderRank`) salía gris y no se podía abrir, con el aviso «1/1 documentos no tienen orden». Le pasaba a «Telas para Navidad», que la web creó sola sin ese campo.
- La web le pone puesto a las colecciones que no lo tienen (`lib/commercial-collections.ts`), y toda colección nueva ya lo trae: la creada por la web, las de «+ → Nueva: Halloween / Madres…» y las de «Duplicar para otra fecha».

## 2026-12-14 — Ficha de telas sublimadas: diseños más pequeños y sin barra
- «Selecciona tu Diseño» (`components/design-selector.tsx`): diseños más pequeños (2 filas de 4 en computador, de 3 en celular), sin la barra de desplazamiento horizontal; se mueven con las flechas (o deslizando en el celular). La paginación de abajo (Anterior / Siguiente) sigue igual.

## 2026-12-11 — Opción para quitar «Subir mi propio diseño» en las telas sublimadas
- Nuevo interruptor en Configuración general → Ajustes de la tienda → «Secciones y botones»: «Telas sublimadas: permitir subir diseño propio (PDF)». Apagado, la ficha de las telas sublimadas oculta el botón y solo deja elegir diseños de la galería (`components/design-selector.tsx`). Por defecto sigue encendido.
- Nueva tarea en la Guía y en el chat de ayuda: «Permitir o quitar Subir mi propio diseño».

## 2026-12-04 — Chat de ayuda: «¿Falta configurar algo?»
- El chat de ayuda del admin (ahora abajo en el centro) revisa la configuración publicada cuando preguntan si falta configurar algo (o por campos vacíos) y lista lo pendiente, «Importante» primero, con botón «Ir» a cada pantalla (`lib/admin-checks.ts`).
- Revisa: números y mensaje de WhatsApp, correos y hora de corte (Datos generales), logo, menú y contador vencido del encabezado, contacto y redes del pie, banners activos, telas del inicio, texto SEO del inicio, carritos abandonados e instrucciones del asesor IA. No cambia nada.

## 2026-12-04 — Etiqueta de los diseños: el panel de estilo ya no se monta
- Diseños sublimados → «Etiqueta de los diseños»: en una pantalla ancha la tarjeta queda angosta (~360px) y la vista previa tapaba los colores; además se montaban los títulos Tipografía, Efecto y Forma.
- El panel de estilo (`sanity/components/BulkBadgeStylePanel.tsx`) ahora se acomoda al ancho: si no cabe al lado, la vista previa baja debajo de los colores, y las listas y los botones pasan a otra fila. En Edición masiva se ve igual que antes.

## 2026-12-04 — Las telas agotadas ya no aparecen en el inicio
- «Nuestra Tienda» (inicio): las telas elegidas a mano en «Configuración Tienda Inicio» para Unicolor y Sublimados ya no se muestran si están agotadas (antes salían con la etiqueta «AGOTADO», ej. Lino Poliester Crudo PFD). El catálogo de la pestaña Sublimados también deja fuera las agotadas (antes solo las ponía al final).
- Rollo cerrado: la opción «Rollo cerrado» de la ficha de una tela solo aparece si el rollo está disponible.
- Blog: una tela recomendada dentro de un artículo no se muestra si está agotada (se quita antes de armar el carrusel, sin dejar huecos).
- `isOutOfStock` (`lib/home-picks.ts`) limpia los caracteres invisibles que Sanity agrega en desarrollo y en las vistas previas de Vercel; antes ahí una tela agotada se veía como disponible. Además revisa los dos campos de stock (`stockStatus` y `stock_status`): basta con que uno diga agotado, igual que los filtros de las consultas.
- La ficha de una tela agotada sigue abriendo desde un enlace directo y dice «Agotado».

## 2026-12-04 — Admin reorganizado, Guía y chat de ayuda
- Menú «Contenido» agrupado por tema: Guía, Ventas y pedidos, Telas y productos, Diseños sublimados, Promociones/cupones/temporadas, Páginas de la web, Encabezado/menú/pie de página, Atención al cliente y reseñas, WhatsApp, Asesor de telas (IA), Mayoristas (ERP) y Configuración general. Cada opción tiene id fijo (direcciones estables) y se conservan filtros, órdenes, plantillas y documentos únicos.
- Herramientas de la barra de arriba (vistas personalizadas) con nombres claros y en orden de uso: Panel de ventas, Edición masiva, Diseños sublimados, Precios por volumen, Agrupar colores, Reseñas Google, Enviar SMS, Mayoristas CRM, Reporte calculadora, Vista previa blog y Consultas GROQ. Cada una tiene además un acceso «Herramienta · …» dentro de su sección del menú.
- Nueva «Guía: ¿dónde está cada cosa?» (primera opción del menú): buscador, paso a paso numerado y botón «Ir» para 91 tareas del admin (`lib/admin-map.ts`).
- Chat flotante de ayuda (botón redondo abajo en el centro en /admin): dice dónde está cada cosa, con pasos y botones para ir. Usa IA (Groq) solo con sesión del admin, sea por cookie o por token: el admin lee una clave del documento privado `secrets.adminHelp` y la manda a `/api/admin-help`. El servidor crea la clave con la primera pregunta y la cambia cada día: quien pierde el acceso al admin deja de poder usarla. Si la clave no coincide, el servidor la vuelve a leer (por si otro servidor la cambió), y las peticiones que llegan juntas comparten una sola lectura a Sanity. Máx. 60 preguntas con sesión cada 10 min por conexión (las que no traen la clave no cuentan). Si la IA no responde, contesta con la guía. No guarda nada (no va a «Conversaciones» del asesor de telas).
- Nuevo acceso en Mayoristas: «Conexión con Google Drive» (antes no estaba en el menú).
- El botón de WhatsApp, la barra inferior del celular y los popups de la web ya no aparecen dentro de /admin.
- `sanity/check-admin-map.ts` verifica que cada dirección de la guía exista en el menú y en la barra de arriba.

## 2026-12-03 — Diseños: 6 a la vista con flechas; calculadora desplegable
- Selector de diseños (celular y escritorio): 6 diseños visibles (2 filas de 3) y el resto se desliza de lado a lado, con flechas ‹ ›. "Subir mi propio diseño (PDF)" pasa a ser un botón encima de la galería.
- "Calculadora de equivalencia" ahora es desplegable (cerrada por defecto).

## 2026-12-03 — Diseños sublimados en celular: 2 filas deslizables
- En celular el selector de diseños muestra 2 filas de 3 que se deslizan de lado a lado (con imán por tarjeta y aviso "Desliza para ver más"), en lugar de una cuadrícula larga hacia abajo. Desde tablet sigue la cuadrícula de 4-5 por fila.

## 2026-12-03 — Asesor de telas: una conversación por registro y contexto completo
- Toda la conversación del chat se guarda en un solo documento (`aichat-<id>`), con los mensajes del cliente y del asesor, telas recomendadas y "no lo tenemos". Lista ordenada por último mensaje.
- La IA recibe los últimos 6 mensajes (cliente y asesor), no solo las preguntas del cliente, y la regla de seguir el mismo tema: si antes se dijo "no lo tenemos" (ej. tapizar), no recomienda telas para eso en el siguiente mensaje.

## 2026-12-03 — Rollos cerrados: vincular por categoría, uso, tono o nombre
- Nuevo en Catálogo: "🧻 Rollos cerrados". El "+" crea un producto ya marcado como rollo; el interruptor "Producto de venta por rollo cerrado" ya no aparece en las telas normales.
- El rollo se vincula a telas con filtros (categorías, usos, tonos, palabras en el nombre) y/o telas elegidas a mano (`rollLink`). Con varios filtros deben cumplirse todos; dentro de un filtro basta con uno. Vista previa en vivo con las telas vinculadas.
- `rollFor` (lista anterior) se sigue leyendo. Lógica compartida en `lib/roll-link.ts` (ficha del producto y vista previa del admin).

## 2026-12-03 — Asesor de telas (IA): consultas guardadas y prompt editable
- Nuevo en el admin: "🤖 Asesor de telas (IA)" con instrucciones editables (system prompt), lista "Lo que NO vendemos" (por defecto tapicería / tapizar muebles), respuesta para esos casos y opción de guardar consultas.
- Si la pregunta menciona algo de esa lista (tapizar, tapicería, tapizado…), se responde sin IA y sin recomendar telas. La IA también puede marcar "notAvailable" cuando ninguna tela sirve.
- Cada consulta se guarda (`aiSearchLog`): pregunta, mensajes anteriores, respuesta, telas recomendadas, página y origen (IA, caché o respaldo). Lista aparte de "Consultas sin tela disponible".
- El formato JSON de la respuesta sigue fijo en código; al editar la configuración se invalida la caché de respuestas.

## 2026-12-03 — Ficha de producto: información debajo de colores/diseños y desplegables
- "Ideal para", tonos, descripción corta y el aviso de precio preferencial (kilos) se muestran debajo del selector de colores; en sublimados, debajo de "Selecciona tu Diseño".
- "Detalles del Producto", "Recomendaciones generales de cuidado" y "Nota de calidad textil" ahora son desplegables (cerrados por defecto).

## 2026-12-03 — Ordenar colecciones arrastrando + vista previa grande en Edición Masiva

- Colecciones de temporada: la lista del panel ahora se ordena arrastrando (plugin `@sanity/orderable-document-list` 1.x, campo `orderRank`). El inicio usa ese orden; las colecciones sin orden usan el antiguo "Orden en el inicio" (campo oculto).
- El menú "+" de la lista mantiene "Nueva colección en blanco" y una opción por cada fecha comercial.
- Edición Masiva de diseños sublimados: vista previa de 48 px a 120 px, cargando una miniatura de 240 px (antes se descargaba la imagen original) y con carga diferida.
## 2026-12-03 — "MÁS VENDIDO" según los pedidos
- Se quita la etiqueta fija de Brush en `lib/unified-fabrics.ts`. Ahora "MÁS VENDIDO" la lleva la tela con más metros vendidos en pedidos confirmados de los últimos 90 días, todos sus colores juntos (`lib/best-seller.ts`, `/api/best-seller`, `useIsBestSeller`), en las tarjetas y en la ficha. Se recalcula cada hora. Hoy: Tela Satín (92 m), luego Crepe (78) y Brush Standard (67).

## 2026-12-03 — Imágenes de diseños más livianas
- Diseño grande: 1600 px q90 → 1200 px q82 (≈ la mitad de peso, se ve igual en pantalla). Miniaturas de la galería q85 → q78. La miniatura del carrito ya no carga el diseño grande (300 px). Medido: diseño pesado 446 KB → 227 KB; miniatura 60 KB → ~50 KB.

## 2026-12-03 — Edición Masiva: aplicar a una colección
- Selector "Aplicar a una colección" en Edición Masiva: selecciona las telas de la colección (ej. Telas para Navidad: 55 telas) y, con la casilla marcada, pone la misma etiqueta, fechas y estilo en sus diseños (75), sin importar la tela.

## 2026-12-03 — Etiquetas por diseño sin importar la tela
- Diseños sublimados con etiqueta propia (texto, fechas desde/hasta y estilo). Se pone en masa en la herramienta "Diseños Sublimados" → "Etiqueta de los diseños" (`DesignBadgePanel`), o una por una en Imágenes Sublimadas → "Etiqueta del diseño". Sale sobre la miniatura del diseño en todas las telas sublimadas (`design-selector`), en el asistente de sublimación y en las tarjetas de las colecciones (`components/design-badge.tsx`).

## 2026-12-03 — Servicios del inicio con enlace
- La franja de servicios (Corte a medida, Envíos, Asesoría, Telas personalizadas) ahora es clicable. Campo "Enlace (opcional)" en Página de Inicio → Servicios Especiales; vacío usa el enlace por defecto del ícono: /calculadora, /politica-de-envios, WhatsApp 315 902 1516 y /personalizado.

## 2026-12-03 — Rollo ligado a la tela: "Por metros | Rollo cerrado"
- Nuevo campo en el producto de rollo: "Tela por metros de este rollo" (basta un color). En la página de esa tela aparece "Por metros | Rollo cerrado"; al elegir rollo se muestran las fotos del producto de rollo y el carrito lleva ese producto (con el color elegido), su precio y los rangos de la lista de precios por volumen.

## 2026-12-03 — Rollo cerrado solo en productos aparte
- La venta por rollo ya no sale en las telas normales (vuelven a solo metros). Nuevo campo en Productos: "Producto de venta por rollo cerrado"; en esos productos la ficha muestra directamente el selector de rollos con los rangos Mayorista → Alto volumen → Premium. El producto toma los precios de su referencia en Precios por volumen (por nombre o en "Productos asignados a mano").

## 2026-12-03 — Aviso de precio preferencial sin metros
- El aviso de la ficha ya no dice "(unos N m de esta tela)": queda "Recuerda: si llevas más de 25 kilos, el precio cambia y tienes un precio preferencial." (texto por defecto en `lib/volume-pricing.ts` y en el admin).

## 2026-12-03 — Rollo cerrado, colecciones de temporada, mega menú con sub-opciones y cupones de primera compra
- **Venta por rollo cerrado** (ficha de producto): selector "Por metros | Rollo cerrado". El rollo se cobra desde el precio Mayorista (2.ª lista) y baja a Alto volumen / Premium según los rollos (rangos "1 a 3 rollos", "4 a 15"...). En el carrito y el checkout se cuenta en rollos enteros; el servidor vuelve a calcular el precio (`isRoll`, mínimo precio medio si se compra el rollo completo). Admin: Precios por volumen → "Venta por rollo cerrado" y "Kilos de un rollo cerrado" (general y por referencia).
- `stegaClean` en la lista de precios: en desarrollo y vistas previas de Vercel ninguna palabra coincidía con las telas (caracteres invisibles de Sanity).
- **Colecciones de temporada** (antes solo Navidad): plantillas "Colección de Halloween / Mes escolar / Madres / Padres / Amor y amistad / Mundial / Black Friday" con colores y textos propios; acción "Duplicar para otra fecha"; se prende/apaga con "Activa" y fechas. Banner Muestrario con los colores de cada tema.
- **Diseños por fecha sin importar la tela**: campo "Fechas / etiquetas" en Imágenes Sublimadas y "Agregar solos los diseños de estas fechas" en la colección; cada diseño usa su propia tela. La herramienta Diseños Sublimados etiqueta en bloque y agrega con tela automática. También cuentan las subcategorías (ej. "NAVIDAD TENDENCIA", "EQUIPOS DE FUTBOL").
- **Mega menú**: opciones nuevas desde Encabezado → Menú Principal (se muestran entre Telas y De tu Interés), sub-opciones en cada enlace, "Destacar" y "Ocultar del menú". Los menús de Ajustes de la tienda también aceptan sub-opciones. Menú armado en `lib/site-menu.ts` (escritorio y celular); el menú actual no cambia.
- **Cupones**: "Solo para la primera compra", "Una vez por cliente" y "Usos máximos en total", verificados al crear el pedido (cuentan solo pedidos pagados/enviados/entregados; cliente por correo, celular o documento).
- **Promoción masiva**: el "Porcentaje de Descuento Base" ahora rebaja el precio de todas las telas participantes (tienda, ficha y carrito), no solo al final del carrito.
- **Ofertas y Lo más vendido**: telas elegidas a mano en Configuración Tienda Inicio (orden, "mostrar solo las elegidas").
- **Inicio**: Servicios arriba de "Qué dicen nuestros clientes"; Navidad con el mismo ancho que las demás secciones y menos espacios entre secciones.
- **Diseños sublimados**: imágenes de más calidad (1600 px) y más grandes en el selector y el asistente; miniaturas recortadas aparte.
- **Carritos abandonados**: los mensajes con código van al WhatsApp de e-commerce (315 902 1516, editable en Ajustes de WhatsApp).

## 2026-12-01 — Reseñas en telas unificadas
- Error "references non-existent document tela-satin-x-metros-elegante": la ficha unificada enviaba su id (no es un documento de Sanity) y Sanity rechazaba la reseña. Ahora la ficha envía el id del color elegido y la API solo enlaza el producto si existe (por id o por slug); si no, la reseña se guarda igual por slug/familia. Referencia débil (`weak`) para no bloquear el borrado de productos.
- El aviso de error ya no muestra el texto técnico de Sanity: "No pudimos publicar tu reseña" con descripción, igual que el aviso de éxito. El formulario conserva lo escrito.

## 2026-12-01 — Blog: paginador y buscador funcionando
- `/blogs`: siempre pedía los 9 primeros artículos, así que "Siguiente" repetía la misma página. Ahora usa el total de artículos, muestra números de página (1 2 … 4), Anterior/Siguiente con rel prev/next, y una página fuera de rango muestra la última.
- El buscador del blog ahora busca (título y descripción, `?q=`), muestra cuántos resultados hay y "Ver todos"; los resultados no se indexan. Canonical por página (`/blogs?page=2`).

## 2026-11-30 — Sin aviso blanco y negro al agregar desde las tarjetas
- `product-card.tsx`: se quitan los avisos (toast) de "¡Agregando tela al carrito!", "Tela actualizada" y "Se eliminó"; queda la burbuja verde "¡Agregado al carrito!" y el contador − 1 m + de la tarjeta.

## 2026-11-30 — Avatares: sin fallos en vistas previas
- `stegaClean` sobre el filtro personalizado del avatar: en desarrollo y vistas previas de Vercel Sanity agrega caracteres invisibles al texto y los avatares de un solo término (Oficina, Vestidos) quedaban en 0. Verificado en producción y local: Deportivo 12, Camisetas 22, Oficina 11, Vestidos 16, Pijamas 82, Sets 23.

## 2026-11-28 — Dashboard: CSV de pedidos con los filtros
- Nuevo botón "Descargar CSV Pedidos (N)": exporta los pedidos que se ven con los filtros (estado, método de pago, período y búsqueda), o solo los marcados si hay seleccionados. Columnas: pedido, fecha, estado, pago, entrega, cliente y contacto, dirección, productos, metros, subtotal, descuentos, cupón, envío, total, transportadora, guía y notas. El archivo se nombra con los filtros (ej. pedidos_cancelado_todos.csv).
- El botón verde que existía exporta el catálogo de productos para Google (no pedidos); ahora se llama "CSV Catálogo de Productos (Google)".

## 2026-11-26 — Banner de colecciones: prender/apagar y foto de fondo con interruptor
- Sanity → Colección → Banner: "Mostrar el banner" (apagado = sin banner; en el inicio queda el título oculto para Google y en la página de la colección el título simple) y "Usar mi foto de fondo" (encendido + foto subida = banner con la foto y el texto encima, sin importar el estilo).
- Los campos del banner (texto pequeño, telas del banner, imagen de fondo) ya no se ocultan según el estilo: siempre se ven.

## 2026-11-26 — Avatares de la tienda: varias telas separadas por comas
- Tienda: el "Filtro o Término Personalizado" del avatar se separa por comas (también ; o salto de línea) y muestra las telas que coincidan con cualquiera. Antes se buscaba el texto completo con las comas y el avatar quedaba en 0 productos (ej. Deportivo: "Licra deportiva, Poly Licra, Savegre, Pithaya").
- Sanity: la ayuda del campo lo explica.

## 2026-11-24 — Precio del evento en todas las vistas
- Fichas de telas unificadas (ej. Acetato): cada color trae sus categorías (`categorySlugs` en `UnifiedColorVariant`); antes la ficha usaba la categoría genérica de la tela unificada, no encontraba la mecánica del evento y mostraba solo la oferta manual ($4.500 en vez de $3.700). El carrito también recibe esas categorías.
- Carrito: al abrir la web recalcula el precio de cada tela con el precio actual (oferta + % del evento) desde Sanity (`CartContext`). Antes conservaba el precio del momento en que se agregó. Los diseños personalizados no se tocan.

## 2026-11-24 — Google Merchant y catálogo de Meta con el precio de la web
- `lib/feed-prices.ts`: el precio rebajado de `/api/products/feed` (catálogo CSV) y de la sincronización de Merchant (`lib/google-merchant.ts`) usa `effectiveSalePrice` con la promoción activa (oferta manual + % del evento), igual que la web. Antes solo enviaba la oferta manual.
- Si la rebaja viene del evento se envía `sale_price_effective_date` (inicio/fin del evento) para que Google la quite sola al terminar. Nueva columna en el CSV.

## 2026-11-24 — El % del evento se suma al precio de oferta
- `effectiveSalePrice` (lib/promotions.ts): el % de la mecánica de precio automático se aplica sobre el precio de oferta manual si existe (antes la oferta manual mandaba y el evento no se aplicaba). Ej. Acetato $8.500 → oferta $4.500 → BLACK DAYS 17,24 % → $3.700. Afecta tarjetas, ficha, carrito, checkout, videos, sublimación y asesor IA (todos usan esta función).
- Hoy afecta 139 telas de "BLACK DAYS TELAS VARIAS"; ninguna de la mecánica del 50 % tiene oferta manual.

## 2026-11-24 — Documentos únicos del admin sin Borrar
- "Gestión de Popups" (popupConfig) apareció borrado en Sanity y la web se quedó sin popups. Se restaura desde el admin ("Restore most recent revision" + Publish).
- `lib/restore-deleted-docs.ts`: el admin no dejaba usar "Restore" ni "Publish". Ahora el servidor (con SANITY_API_TOKEN), si "popupConfig" no existe, busca en el historial de Sanity su última versión y la vuelve a publicar (una vez por despliegue; se llama desde `app/layout.tsx`).
- `sanity.config.ts`: los documentos únicos (ajustes, popups, encabezado, pie, páginas…) ya no muestran Borrar, Duplicar ni Despublicar.

## 2026-11-24 — Banner de Navidad: 3 estilos con telas reales o imagen de fondo
- Sanity → Colecciones Comerciales → Banner → "Estilo del banner": Muestrario (abanico de retazos con tornillo de latón), Guirnalda (banderines cosidos sobre luces desenfocadas), Regalo (cuadro búfalo con cinta de satén y etiqueta), Imagen de fondo (la foto subida, texto encima) o Solo colores. La imagen completa del banner, si se sube, sigue reemplazando todo.
- "Telas del banner": diseños del abanico (9) y de los banderines (13); vacío = primeros diseños de las tarjetas. Cada retazo lleva a su tela. "Texto pequeño sobre el título" editable ("-" lo oculta).
- `components/christmas-banners.tsx` + `.module.css`; fondos en public/colecciones/navidad (fondo-luces.jpg, cuadro-bufalo.jpg); cursiva Fraunces solo en estos banners. Se quitan los dibujos SVG (`christmas-decor.tsx`).
- `ensureNavidadBannerStyle` (una vez, marca bannerStyleSeed): deja Muestrario y una selección de telas que lucen en retazos. `stegaClean` en estilo, tema, nombres y palabra destacada (en desarrollo y vistas previas la palabra destacada no se encontraba).

## 2026-11-24 — Flechas en la galería y decoración navideña en el banner
- Ficha: flechas izquierda/derecha sobre la foto principal y arriba/abajo en la columna de miniaturas (si hay más de 4).
- Banner de colecciones con tema Navidad: decoración dibujada en SVG (rama de pino, esferas, arbolito con luces, regalo y copos de nieve; `components/christmas-decor.tsx`). Se puede apagar en Sanity ("Decoración dibujada del tema") y se oculta si hay imagen de fondo. En celular solo copos.

## 2026-11-24 — Colección de Navidad editable, inicio reordenado, servicios compactos, atributos y galería
- Colecciones comerciales: nuevas "Tarjetas del inicio" (foto de ambiente, título, texto, enlace) que el inicio muestra en vez de las variantes; las variantes siguen en /colecciones/<slug>. Banner editable: imagen de fondo con oscurecido, colores propios (fondo/degradado, título, palabra destacada, subtítulo, botón) y enlace del botón.
- Navidad: 6 fotos en public/colecciones/navidad y carga única a Sanity (`ensureNavidadHomeCards`, marca homeCardsSeed) con títulos del diseño; activa la sección en Ajustes de la tienda.
- Inicio: telas primero (colecciones, pestañas, más vendidos, ofertas, testimonios) y Servicios Especiales al final en una franja compacta.
- `lib/fix-text.ts`: corrige nombres/valores de atributos dañados al mostrarlos (Composici?n, Poli?ster, Tama?o…) en ficha, tienda y fichas unificadas.
- Ficha: la foto principal queda cuadrada aunque haya muchas miniaturas; la columna de miniaturas se desplaza.

## 2026-11-24 — Black Days: ninguna tela del evento queda sin descuento
- `eventPercentFor`: si una tela participante no está en ninguna mecánica con lista propia, toma la mecánica sin lista o, si todas tienen lista, la de mayor %. Antes quedaban sin descuento (Plush y Jacquard Gaia).
- Sanity avisa en las mecánicas cuántas categorías/productos del evento no están en ninguna lista.

## 2026-11-24 — Texto de la etiqueta OFERTA editable (también en masa)
- Producto: nuevo campo `offerBadgeText` (vacío = OFERTA, "-" la oculta). Tarjetas y ficha lo usan (`lib/offer-label.ts`).
- Edición Masiva: campo "Texto de la etiqueta OFERTA" (CLEAR vuelve a OFERTA), filtro "Solo con etiqueta OFERTA" (oferta manual o promoción activa) y la columna Oferta muestra el precio rebajado y el texto de la etiqueta.
- La ficha ahora muestra la etiqueta de oferta también cuando el precio baja por la promoción.

## 2026-11-23 — Precio de la promo en todos los lugares
- Nuevo hook `useEventSalePrice` (`lib/hooks/use-event-price.ts`). Videos (producto relacionado), asistente de sublimación (lista de telas, precio por metro, total, carrito y cotización por WhatsApp) y asesor/búsqueda IA (`lib/ai-search.ts`, en el servidor) muestran el precio con la promo.

## 2026-11-23 — Promo automática por mecánica
- Las mecánicas en % sin kilos ni combo son "precio automático": el precio rebajado se ve solo en tarjetas, ficha, carrito y checkout (`effectiveSalePrice` en `lib/promotions.ts`, redondeo a $50).
- Cada mecánica puede tener sus propias categorías/productos (nuevos campos en Sanity); si no, usa las del evento. Las propias mandan; si hay varias, gana el mayor %.
- El precio de oferta manual manda sobre el del evento. Corregido doble descuento: el % por tramos del carrito ya no se aplica a telas ya rebajadas, y las mecánicas de precio automático no se vuelven a descontar en el carrito.
- Mecánicas por kilos o combo siguen funcionando como descuento en el carrito.

## 2026-11-23 — Estilo de la etiqueta también en la ficha del producto
- `ClientProductView` aplica `badgeStyle` a las etiquetas sobre la foto (antes siempre rojo). Las fichas unificadas pasan `badgeStyle` de la variante.

## 2026-11-23 — Recuadro de promoción en la ficha con las mecánicas reales
- Antes decía siempre "desde un 3.5% hasta un 5% ... (+ combo de hilos)" (texto fijo de otra promoción). Ahora usa la descripción de las mecánicas del evento o, si no hay una común, arma el texto con sus porcentajes, kilos mínimos y combo. La etiqueta usa eventTag o el nombre de la mecánica (ya no "KI LOVERS" fijo).

## 2026-11-23 — Rendimiento de la categoría en las fichas unificadas
- `lib/unified-fabrics.ts`: si el producto no tiene rendimiento ni precio por kilo propios, se toman de su categoría (antes salía un 3.2 fijo; Brush Premium tiene 3.30).

## 2026-11-23 — Cuenta regresiva con diseño editable
- Sanity → Encabezado → "Diseño de la cuenta regresiva": color de fondo (o degradado con un segundo color), color del texto, color del tiempo, tipografía, efecto (neón, resaltado, sombra) y tamaño. Vacío = como antes (azul de la marca, letra blanca).

## 2026-11-23 — Etiquetas con colores y estilo (también en Edición Masiva)
- Producto: nuevo objeto `badgeStyle` (fondo, texto, tipografía, efecto neón/borde/sombra, forma píldora/redondeada/recta). Vacío = rojo de siempre.
- `lib/badge-style.ts` arma el estilo; `ACTIVE_BADGE_PROJECTION` devuelve `badgeStyle` y la tarjeta lo aplica a las etiquetas propias (OFERTA no cambia).
- Edición Masiva: panel "Estilo de la etiqueta" (No cambiar / Aplicar este estilo / Volver al rojo) con colores rápidos y tarjeta de vista previa con la foto del primer producto seleccionado (`sanity/components/BulkBadgeStylePanel.tsx`).

## 2026-11-21 — Inicio sin el texto SEO
- Se quita del inicio la sección "Telas por metro y por rollo en Colombia" (`HomeSeoText`). El componente y los campos de Ajustes de la tienda quedan sin uso.

## 2026-11-20 — Pedidos por WhatsApp con datos del cliente
- Antes de "Comprar por WhatsApp" se abre un formulario (`components/whatsapp-order-dialog.tsx`): nombre y correo obligatorios; celular, ciudad y dirección opcionales. Se recuerdan en el navegador y se completan con la cuenta si hay sesión.
- `/api/whatsapp/lead` guarda esos datos en el pedido (`shippingAddress`, `email`) y lo vincula al usuario (sesión o cuenta con ese correo). Los datos también van en el mensaje de WhatsApp.
- Antes estos pedidos llegaban vacíos al admin porque el botón creaba el pedido sin pedir datos.

## 2026-11-19 — Arreglo: el admin no abría (Schema errors en header.ticker)
- Sanity no permite mezclar textos simples y objetos en un mismo arreglo. `ticker` vuelve a ser solo textos y los mensajes con estilos pasan a `tickerRich` (si tiene mensajes, reemplaza a los simples). Validado con `sanity schema validate`.

## 2026-11-19 — Conócenos: banner limpio
- Se quitan el subtítulo, el título y la línea sobre el banner, y el oscurecido (brightness 0.4). El H1 queda oculto para SEO.

## 2026-11-19 — Cinta y popup editables, megamenú, checkout y texto SEO del inicio
- Cinta superior (Sanity → Encabezado): color de fondo y texto, tipografía (Montserrat, Bebas Neue, Playfair, Pacifico, Tilt Neon), tamaño, velocidad, efectos (neón, resaltado, sombra) y mensajes con varios trozos de distinto color/estilo y enlace opcional. Se pausa al pasar el mouse.
- Popup (Sanity → Popup): fondo de color, degradado o imagen con oscurecido, borde, colores y tipografía del título con efectos, colores de texto, botón y etiqueta.
- Megamenú: animación de entrada (fade + zoom + deslizamiento escalonado), subrayado animado y flecha que gira; los desplegables compactos tienen ancho fijo y el hover ocupa toda la fila; pequeña espera al salir para no cerrarse en el hueco.
- Checkout: en "Tu Orden" se puede cambiar la cantidad o quitar cada producto (`components/checkout-item-controls.tsx`).
- Inicio: texto visible "Telas por metro y por rollo en Colombia" con enlaces a las telas más buscadas, editable en Ajustes de la tienda → Texto SEO del inicio (`components/home-seo-text.tsx`).

## 2026-11-19 — SEO de la página de inicio
- Título: "Telas por Metro y Rollo en Colombia | Sublimación | Telas Real" (la palabra clave primero, la marca al final). Descripción con telas por metro/rollo, al por mayor, envíos y Bogotá. Keywords y H1 alineados.

## 2026-11-19 — GA4 en carritos recuperados
- `/recuperar-carrito`: al volver a armar el carrito ya no se envían `add_to_cart` / AddToCart ni la métrica interna (se inflaban con cada recuperación); `addItem(item, qty, { silent: true })`.
- Nuevo evento GA4 `cart_recovered` (valor, pedido, paso del recordatorio, cupón).
- La redirección al checkout conserva los `utm_*` para que la sesión y la compra queden atribuidas a "recuperacion / whatsapp|sms|email" aunque gtag.js cargue después.

## 2026-11-19 — WhatsApp sin "(Enviado desde telasreal.com)"
- `lib/whatsapp-origin.ts`: el mensaje termina en el código de origen (y el número de pedido si aplica); se quita la línea "(Enviado desde telasreal.com)".

## 2026-11-19 — Ficha: aviso de precio preferencial en vez de la tabla
- `components/volume-price-table.tsx`: se quita la tabla "Precio por volumen" y se muestra un aviso: "Recuerda: si llevas más de 25 kilos (unos N m de esta tela), el precio cambia y tienes un precio preferencial." Si la cantidad elegida ya alcanza un nivel, lo confirma.
- Texto editable en Sanity (Configuración de precios por volumen → "Texto del aviso en la ficha", con {kg} y {metros}).

## 2026-11-19 — Nuevas poses de la mascota
- `public/mascota/`: tres poses nuevas de la mascota original (cortando tela, pedido listo, cosiendo), generadas a partir del personaje base.

## 2026-11-19 — Precios por volumen (lista PRECIOS WEB) y ajustes editables
- Nuevos tipos `priceListItem` (124 referencias de la hoja "RECOMENDACIÓN WEB": rendimiento m/kg y precio por metro Retail / Medio / Alto / Premium) y `volumePricingSettings` (rangos 25 / 80 / 400 kg, nombres de niveles, acumular con promociones, tabla en ficha). Se cargan solos en Sanity la primera vez (`lib/price-list-seed.json`, ids fijos).
- `lib/volume-pricing.ts`: cada producto se asocia a su referencia por palabras del nombre (editables: "a|b", "!x") + tipo sublimado/colores, o a mano. Kilos = metros ÷ rendimiento, sumando todos los colores de la misma referencia; se aplica el precio del nivel alcanzado. Mismo cálculo en carrito, checkout y `createOrder` (campo `volumeDiscount`). Si hay promoción por metros/kg, se aplica el mayor (configurable).
- Ficha: tabla "Precio por volumen" (desde cuántos metros/kg y precio por metro, nivel actual resaltado). Carrito: línea "Precio por volumen" y aviso de cuántos metros faltan para el siguiente nivel.
- Herramienta del admin "Precios por volumen": productos SIN precio por volumen marcados, referencias que no están en la web, precio web distinto al Retail (botón para actualizar) e importación de una lista nueva desde Excel.
- `storeSettings` ("Ajustes de la tienda", se crea con los valores actuales): rango de contraentrega (checkout + servidor), menús "De tu interés" y "Sobre Nosotros", asesor IA (activar, saludo, sugerencias), colecciones comerciales en el inicio, botón "Comprar por WhatsApp" y globito del carrito.

## 2026-11-19 — URGENTE: se restaura "Añadir al carrito" en la ficha de producto
- El commit 9622d71 (quitar el aviso "¡Producto añadido!") borró por error el cuerpo de `handleAddToCart` (desde el aviso de "selecciona un diseño" hasta el final): el botón no agregaba nada. Se restaura el archivo y se quita solo el aviso.

## 2026-11-19 — Recuperación automática de carritos abandonados
- Cron horario (`/api/cron/abandoned-cart`, `lib/cart-recovery.ts`): 1er mensaje ~1 h después y 2º ~24 h después con cupón único pequeño (`VUELVE-<pedido>`, 5% por defecto, vence en 48 h). Canal: WhatsApp (bot) y si falla SMS LabsMobile; además correo. Solo de 8 a. m. a 8 p. m.; no escribe a quien ya compró en 7 días; pedidos "WhatsApp" excluidos.
- Incluye pagos rechazados por Wompi (el cliente intentó pagar).
- Enlace firmado `/recuperar-carrito` que rearma el carrito (con el diseño elegido), aplica el cupón y lleva al checkout; con UTM (recuperacion / whatsapp|sms|email) para medir en GA4.
- Configurable en Sanity: Promociones y Eventos → "Recuperación de carritos abandonados" (activar/pausar, canal, horas, % y vigencia del cupón, textos con variables). Envío manual desde el panel de ventas manda el 1º o el 2º según corresponda.
- Los borradores del checkout guardan producto, slug e imagen del diseño para poder rearmar el carrito.

## 2026-11-19 — WhatsApp como canal de venta medible
- Código de origen por visitante (ej. `WEB-7KQ2M`, `lib/whatsapp-origin.ts`) al final de cada mensaje: botón flotante (con el producto y enlace si está en una ficha), "Solicitar cotización por WhatsApp" (producto, cantidad, color/diseño y enlace) y carrito.
- Cada contacto queda en Sanity: Whatsapp → "Contactos desde la web (código de origen)" (`whatsappLead`), con botón, página, producto, valor y casilla "¿Compró?" + valor de la venta. Evento GA4 `generate_lead` con el código.
- Carrito: botón "Comprar por WhatsApp" crea un pedido pendiente con método "WhatsApp" (número de pedido + código en el mensaje). Al confirmarlo el equipo (Pagado / En proceso) cuenta como venta en GA4, descuenta inventario y envía la confirmación como cualquier pedido. No recibe recordatorios de carrito abandonado.

## 2026-11-19 — GA4: compra registrada desde el servidor (cuadra con pedidos reales)
- `lib/ga4.ts`: evento `purchase` por Measurement Protocol una sola vez por pedido (marca `ga4PurchaseSent`), solo cuando el pedido es real: pago Wompi aprobado (webhook/sincronización) o contraentrega confirmado. Si luego se cancela, se envía `refund`.
- Se guarda en el pedido el `_ga` (client_id) y la sesión GA4 de la visita para atribuir la compra al usuario y a su fuente de tráfico.
- Respaldo en el cron de cada 10 min: pedidos marcados pagados/confirmados en el admin que aún no se contaron, y reembolsos de cancelados.
- Sin duplicados: los pedidos con `ga4Server` ya no disparan el `purchase` del navegador. Antes: solo se contaba si el cliente llegaba a /confirmation (se perdían pagos) y se repetía al abrir la confirmación en otra sesión.
- Requiere `GA4_API_SECRET` en Vercel (si falta, todo sigue como antes con el evento del navegador).

## 2026-11-19 — Imágenes de producto, banners programables, avatares y menú Sobre Nosotros
- Ficha de producto: con una sola imagen se reserva el espacio de miniaturas en escritorio, así la foto principal tiene el mismo tamaño en todos los productos.
- Banners del inicio: cada banner tiene "Activo", "Mostrar desde" y "Mostrar hasta"; el carrusel solo muestra los vigentes. (Las etiquetas ya tenían fechas desde el 13-nov.)
- Avatares de Usos (círculos de la tienda): ahora visibles y editables en Catálogo → "Avatares de Usos (Tienda)" (el tipo existía pero no tenía entrada en el admin).
- Menú "Sobre Nosotros" con desplegable: Conócenos, Establecimientos (destacado), Ventas corporativas B2B y Trabaja con nosotros (escritorio y celular). Enlaces destacados también en el menú del celular.

## 2026-11-19 — Carrito fijo, globito, B2B en Sanity, footer, FAQ y contraentrega
- Carrito lateral: total y botón "Finalizar compra" fijos abajo (sticky) mientras se revisan los productos.
- Globito "¡Agregado al carrito!" sobre el ícono del carrito (header y barra inferior del celular) + contador animado; `lastAdded` en CartContext.
- Formulario B2B: además del correo, cada solicitud se guarda en Sanity (`b2bLead`, "Solicitudes B2B (Empresas)") con estado y notas.
- Footer: "Términos de eventos y promociones" solo aparece si hay términos vigentes.
- Menú "De tu interés": "Preguntas frecuentes" primero y destacada.
- Contraentrega: rango $60.000 – $100.000 (antes desde $50.000), en checkout y en el servidor.

## 2026-11-18 — Conócenos: sin título por defecto
- Si el título del banner está vacío en Sanity ya no se muestra "Conoce Telas Real"; queda solo un H1 oculto (Google / lectores de pantalla).

## 2026-11-13 — IA en buscador + chat, y siempre con recomendaciones
- La IA vuelve al buscador (panel "Asesor de telas con IA") además del chat flotante.
- Prompt mejorado: cojines, cortinas, manteles, disfraces, mascotas, etc. cuentan como proyectos de telas (guía de qué tela usar por proyecto); nunca responde solo "solo puedo ayudarte con telas".
- "Creo que quisiste decir: …" cuando la búsqueda es ambigua o con errores (campo `didYouMean`), y siempre recomienda: si la IA no elige telas, se completa con coincidencias por palabras (con sinónimos de proyectos) o con las telas más surtidas.

## 2026-11-13 — Nuevo ícono del botón "Asesor IA"
- Ícono propio (burbuja de chat blanca con destellos de IA), botón en degradado azul con halo, punto verde "en línea" con pulso suave y texto "¿Qué tela necesitas?" en escritorio.

## 2026-11-13 — Asesor IA como chat flotante (abajo a la izquierda)
- `components/ai-chat-widget.tsx`: botón "Asesor IA" abajo a la izquierda (WhatsApp sigue a la derecha) que abre un chat con sugerencias, respuestas y telas recomendadas con enlace. Oculto en checkout y /videos.
- El chat manda los últimos 3 mensajes del cliente como contexto (ej. "¿y en rojo?"). Se quita el panel de IA del buscador (vuelve a su comportamiento normal).

## 2026-11-13 — /empresas mostraba contenido viejo
- Había dos documentos `empresasPage`: el del admin (`empresasPage`) y uno antiguo del seed (`empresas-page`). La página tomaba el primero que llegaba (el viejo). Ahora prioriza el del admin.
- `/api/seed-b2b` usa el mismo id y `createIfNotExists` (ya no puede sobrescribir lo editado en el admin).

## 2026-11-12 — Correos a la tienda: estados en español y "Actualización de estado"
- Sin "[Admin]" en el asunto. Nuevo pedido: "Nuevo pedido #N - Pendiente de pago - Cliente". Cambios: "Actualización de estado - Pedido #N: Pagado - En preparación - Cliente".
- El correo de actualización aclara "Este pedido ya existía: solo cambió su estado… No es una compra nueva." Estado mostrado en español (`lib/order-status-labels.ts`), también en el correo del cliente. Fecha en formato Colombia.

## 2026-11-12 — Checkout: no permitir diseños sublimados desactivados
- Caso pedido #10401: LOTSO TL-2048 y HELLO KITTY VACAS TL-2344 estaban inactivos desde el 27-oct y llegaron en un pedido del 12-nov (carrito guardado en el navegador desde antes).
- `createOrder` valida cada diseño del carrito contra Sanity (por la imagen del diseño): si está desactivado o borrado, no crea el pedido, avisa al cliente y lo quita del carrito (mismo flujo que productos agotados).

## 2026-11-09 — Inicio: colecciones debajo de Servicios Especiales y ocultas
- "Telas para Navidad" pasa a ir después de "Servicios Especiales".
- Se oculta de momento con `SHOW_COMMERCIAL_COLLECTIONS = false` en `app/page.tsx`; la página `/colecciones/telas-para-navidad` y el admin siguen funcionando.

## 2026-11-09 — Buscador con IA (Groq)
- `POST /api/ai-search` + `lib/ai-search.ts`: la IA (Groq, modelo `openai/gpt-oss-20b` con razonamiento bajo; cambiable con `GROQ_MODEL`) interpreta la búsqueda y elige entre las ~40 familias de tela REALES del catálogo (resumen con usos, elasticidad, tacto, tonos y precio desde). Productos, precios y enlaces salen siempre de Sanity.
- Si el cliente pide un color, enlaza ese color exacto (`?color=`); si no, la ficha general de la tela.
- Ahorro: caché de respuestas 6 h por pregunta, catálogo en memoria 10 min, límite de 12 búsquedas/min por IP, se ejecuta solo con descripciones (3+ palabras) o si la búsqueda normal no encuentra nada (o con el botón "Preguntar a la IA").
- Respaldo sin IA (sin `GROQ_API_KEY` o si Groq falla): búsqueda por palabras sobre el mismo catálogo.
- Buscador: panel "Asesor de telas con IA" con respuesta corta, telas recomendadas y "Ver más en el catálogo".

## 2026-11-09 — Fechas de activación/desactivación de etiquetas (badges)
- Producto: campos "Etiqueta visible desde" y "Etiqueta visible hasta" (aparecen cuando el producto tiene etiqueta).
- Todas las consultas de la web usan `ACTIVE_BADGE_PROJECTION` (`lib/badge.ts`): la etiqueta solo se muestra dentro de su vigencia (tienda, inicio, ficha, carruseles, telas unificadas).
- Edición masiva de productos: fechas desde/hasta para varios productos a la vez, opción "Quitar fechas" y vigencia visible en la tabla (en rojo si ya venció).

## 2026-11-09 — Se quita "Telas para Halloween"
- Ya no se crea la colección de Halloween; la que se creó (vacía) se borra sola en el siguiente render del inicio. Se quita también el tema de colores Halloween.

## 2026-11-09 — Colecciones comerciales (Navidad, Halloween…)
- Nuevo tipo `commercialCollection` en el admin ("Promociones y Eventos → 🎄 Colecciones Comerciales"): activar/desactivar, mostrar en el inicio, orden, fechas desde/hasta, colores del banner (Navidad, Halloween, Amor, Marca, Oscuro) o imagen de banner propia (escritorio/celular), texto del botón y tarjetas ordenables.
- Cada tarjeta apunta a una variante de un producto existente (diseño de una tela sublimada o color de una tela), sin duplicar fichas ni inventario. Referencias débiles: borrar un diseño/producto no queda bloqueado; las tarjetas incompletas o agotadas se ocultan solas.
- Inicio: primera sección después del banner principal (banner de la colección + carrusel de tarjetas, 6 por fila en escritorio, deslizable en celular). Página `/colecciones/<slug>` con todas las tarjetas, metadatos, JSON-LD CollectionPage/ItemList y sitemap.
- Ficha de producto: `?diseno=<id>` preselecciona ese diseño en el selector (aparece primero aunque esté en otra página de la galería).
- Herramienta "Diseños Sublimados": panel "Agregar a una Colección Comercial" para añadir varios diseños seleccionados de una vez.
- Se crean una sola vez "Telas para Navidad" (activa hasta el 6 de enero, con los diseños navideños y Brush rojo cereza/verde oscuro/blanco) y "Telas para Halloween" (inactiva).

## 2026-11-09 — Footer: columna "Términos y Condiciones"
- La tercera columna del footer ahora es "Términos y Condiciones": términos de compra + todas las páginas de términos creadas en el admin (sin límite de 6) + enlace al listado.
- Nuevos campos en "Términos de Eventos": "Mostrar en el footer" y "Fecha de vencimiento"; el enlace se oculta del footer al pasar la fecha (la página sigue disponible).

## 2026-11-05 — SEO/GEO: segunda parte
- Barrios de Bogotá (Policarpa, San Andresito, Alquería…) ya no se toman como ciudades; 301 de sus páginas antiguas a `/puntos-atencion/bogota`.
- Texto introductorio por defecto en categorías sin descripción; meta description recortada.
- JSON-LD: Service (`/personalizado`, `/empresas`), WebApplication (`/calculadora`), AboutPage (`/conocenos`), Blog (`/blogs`).

## 2026-11-05 — SEO/GEO: auditoría del sitio publicado (tanda 3)
- Sitemap, `llms.txt` y feed de Merchant sin borradores; uso con "ñ" ya no da 404; eventos en sitemap y `llms.txt`.
- `llms.txt`: telas principales (ancho, composición, usos), telas por uso y eventos.
- H1 de `/conocenos`, `alt` descriptivo en tarjetas, `og:image` en tienda/categorías/usos/ciudades/conócenos/sublimación.
- Ficha agrupada con título/descripción generales; `?color=` inválido con canonical a la ficha; títulos sin espacios dobles ni marca duplicada; descripciones ≤ 158.
- `sameAs` con LinkedIn y Pinterest. Detalle en `docs/SEO_GEO_MEJORAS.md` (tanda 3).

## 2026-11-05 — Píxel y conversiones de OpenAI Ads
- Píxel `oaiq` (ID QosBtdJVB1s28LprXFpBLy, `NEXT_PUBLIC_OPENAI_ADS_PIXEL_ID`) en `components/tracking-pixels.tsx`.
- Evento `order_created` en la página de confirmación (junto a Meta y GA4) con `event_id: order_<número>`, monto en COP.
- API de conversiones desde el servidor (`lib/openai-ads.ts`) al confirmarse el pago, una vez por pedido (`openaiConversionSent`), mismo id que el navegador para deduplicar. Requiere `OPENAI_CONVERSIONS_API_KEY`; sin ella no envía nada.
- Monto en unidades menores (×100, como el ejemplo de OpenAI en USD); `NEXT_PUBLIC_OPENAI_ADS_AMOUNT_IN_MINOR_UNITS=false` para enviarlo en pesos.

## 2026-10-29 — Correo de compra duplicado
- Causa: al aprobarse un pago con Wompi, el correo "¡Pago Exitoso! Pedido confirmado" lo podían enviar a la vez el webhook de Wompi, la verificación del checkout (`/api/wompi/verify`) y `updateOrderStatus` (checkout y página de confirmación); cada uno comprobaba el estado por separado y, si llegaban juntos, enviaban todos.
- `lib/order-flags.ts` (`claimOrderFlag` / `releaseOrderFlag`): marca única en el pedido reservada con `ifRevisionId`. El correo de compra confirmada usa `confirmationEmailSent` (en `updateOrderStatus` y `wompi-sync`) y el de pedido recibido `receivedEmailSent` (al reintentar el pago se reutiliza el pedido y antes se repetía). Si el envío falla, la marca se libera.

## 2026-10-29 — Footer: columna "Eventos y Promociones"
- Nueva columna en el footer con los términos y condiciones de eventos publicados (documentos `eventTerms` activos, hasta 6, más recientes primero) y el enlace "Ver todos" a `/terminos-eventos`. Sin eventos publicados muestra solo "Términos y condiciones de eventos".
- Footer en 4 columnas en escritorio (acordeón en móvil); "Contáctanos" en dos líneas para que el teléfono no se parta.

## 2026-10-29 — Pedidos duplicados por el guardado automático del checkout
- Causa: el guardado automático (borrador "pendiente" mientras el cliente llena el formulario) podía llegar después de confirmar la compra; como el pedido ya no estaba "pendiente", `saveDraftCheckout` no lo encontraba y creaba otro pedido con los mismos datos.
- `saveDraftCheckout`: si el id corresponde a un pedido ya confirmado, o el cliente (correo/teléfono) confirmó un pedido en los últimos 30 min, no crea nada (`alreadyConfirmed`).
- Checkout: al pagar con Wompi o confirmar contraentrega se cancela el guardado pendiente, se espera el que esté en curso y no se guardan más borradores.

## 2026-10-29 — El bot de WhatsApp ya no responde mensajes de clientes
- `handleIncomingMessage` no envía nada: sin menú, sin opciones, sin agradecimientos. Solo guarda en silencio la calificación de la encuesta (`getSurveyRating`) y el comentario tras una nota baja.
- WhatsApp sale únicamente por cambio de estado del pedido (confirmación, enviado/listo para recoger, entregado) y por el mensaje de prueba del panel.
- La encuesta invita a contar en el chat si algo salió mal; los textos del menú del bot quedan ocultos en Sanity.

## 2026-10-29 — Mensajes automáticos de WhatsApp editables en Sanity
- Nuevo documento "Whatsapp → Mensajes automáticos (pedidos y bot)" (`whatsappMessages`) con variables `{nombre}`, `{pedido}`, `{total}`, etc. Campo vacío = texto por defecto.
- Los mensajes de pedidos se arman en la web (`lib/whatsapp/messages.ts` + `lib/whatsapp/service.ts`) y se envían como texto final; el bot lee sus respuestas desde `GET /api/whatsapp/messages` cada 5 min.
- Revisión de textos: unidades correctas (hilos/tijeras "und", telas "m"), precio "$77.500" sin espacio, confirmación distinta para recoger en tienda (con tiempo de alistamiento), despacho sin guía ya no muestra un enlace de rastreo vacío.

## 2026-10-28 — Cupones: forma de pago y mínimo de metros
- Nuevos campos del cupón: "Forma de pago" (todas / solo pago anticipado en línea / solo contraentrega) y "Mínimo de metros de tela" (opcional; suma solo telas que aplican, sin hilos ni tijeras).
- `evaluateCoupon(code, items, now, { paymentMethod })` valida la forma de pago (en `createOrder` con la forma real) y el mínimo de metros (`MIN_METERS`). Regla compartida en `lib/coupon-rules.ts`.
- Carrito: el cupón muestra sus condiciones; si faltan metros se conserva con descuento 0 y el descuento vuelve al cumplir.
- Checkout: si el cupón no aplica con la forma de pago elegida, no descuenta y lo indica ("solo aplica con pago anticipado en línea"); al cambiar de forma de pago se recalcula.

## 2026-10-28 — Inventario: descontar al confirmarse el pago
- `lib/inventory.ts` → `deductInventoryOnce(orderId)`: al confirmarse el pago (Wompi aprobado, contraentrega/pago en tienda, página de confirmación) descuenta la cantidad de cada producto una sola vez por pedido (marca `inventoryDeducted` reservada con `ifRevisionId`). Solo productos con "Cantidad de Stock" > 0; si llega a 0 pasa a "Agotado". Pedidos creados antes del 28-oct-2026 no se descuentan (`INVENTORY_TRACKING_SINCE`).
- Las líneas del pedido ahora guardan la referencia (débil) al producto; pedidos sin referencia se resuelven por `productSlug`.
- Cron `/api/cron/order-whatsapp` reintenta descuentos pendientes de los últimos 2 días.
- Webhook `/api/webhooks/sanity-inventory` desactivado (410): no tenía autenticación y no descontaba nada.

## 2026-10-28 — No vender productos agotados
- `createOrder` valida el stock contra Sanity (publicado, sin caché) antes de crear el pedido: si algún producto del carrito está "Agotado" devuelve error con `soldOutItems`. Antes no se validaba y un producto que se agotó después de agregarlo al carrito (el carrito vive en el navegador) se podía pagar.
- Checkout: quita del carrito los productos agotados y muestra el aviso.

## 2026-10-27 — Editar en bloque las fichas técnicas existentes
- Edición Masiva → "Fichas técnicas actuales (editar en bloque)" (`sanity/components/SpecSheetGallery.tsx`): agrupa los productos por la imagen de ficha que tienen en sus fotos; por grupo: reemplazar imagen en todos, quitar de todos, ver productos y quitar de uno. Buscador por producto.

## 2026-10-27 — Ficha técnica como foto del producto
- La carga masiva de imagen de ficha técnica (Edición Masiva) ahora la agrega como última foto del producto (`images`, alt "Ficha técnica …"); subir otra la reemplaza y "Quitar ficha de las fotos" la elimina. Antes iba al campo `specSheetImage` y se mostraba como recuadro grande en la pestaña "Ficha Técnica".
- Botón "Mover a las fotos (N)" que pasa las fichas ya subidas al campo antiguo a las fotos y vacía `specSheetImage`. El campo antiguo queda oculto en el formulario cuando está vacío.

## 2026-10-27 — Diseños sublimados activos que no se veían en la tienda
- Causa: el panel "Diseños Sublimados" muestra el borrador si existe; la tienda solo ve documentos publicados. Diseños creados/editados sin publicar aparecían "Activo" en el admin y no en la página.
- Panel: cada diseño sabe si la tienda lo ve (`webVisible`). Aviso rojo con "Publicar todos" (copia el borrador al publicado y borra el borrador), filtro "No visibles en la tienda" y etiqueta por fila.
- Prevención: `liveEdit: true` en `imagenSublimada` (sin borradores; todo cambio queda publicado).

## 2026-10-27 — Diseños sublimados: filtro por categoría con espacios sobrantes
- El conteo del menú quitaba espacios ("SUAVETINA SUBLIMADA (32)") pero el filtro de la lista no, así que diseños guardados con la categoría "SUAVETINA SUBLIMADA " no aparecían. Ahora todo usa `normCat` (sin espacios sobrantes, mayúsculas), incluido renombrar/eliminar categoría.
- Aviso con botón "Corregir nombres" que limpia en Sanity las categorías/subcategorías con espacios sobrantes.

## 2026-10-27 — Cupones por tela (subcategoría)
- Nuevo alcance "Telas (subcategorías)" y listas "Telas" (Rib Pitillo, Rib 2x2, Brush, Satín... desde `UNIFIED_FABRIC_CONFIGS`) y "Otras telas (grupos de colores)". Aplican a todos los colores de la tela. También disponibles en "Combinado".

## 2026-10-27 — Cupones combinados
- Nuevo alcance "Combinado" en cupones: aplica si el producto cumple cualquiera de las listas (categorías, productos, usos, colores). Ej.: categorías Seda de Mango, Wafer y Suavetina + productos Rib Pitillo y Rib 2x2.
- En "Productos", elegir un color de una tela con varios colores (configuración fija o grupo de colores) incluye todos los colores de esa tela.

## 2026-10-26 — Revisión de las automatizaciones de WhatsApp
- **Enviado / Entregado no se enviaban nunca:** solo se disparaban desde `updateOrderStatus`, que no se llama al cambiar el estado en Sanity. Nuevo cron `/api/cron/order-whatsapp` (cada 10 min, 7 a. m.–9 p. m. Colombia) que envía despacho y encuesta pendientes y reintenta confirmaciones fallidas.
- **Envío único:** `lib/whatsapp/order-notifications.ts` reserva la marca del pedido con `ifRevisionId` antes de enviar (webhook de Wompi y página de confirmación ya no duplican) y la libera si falla. Los envíos desde server actions usan `after()` para no cortarse en Vercel. Antes la marca se ponía aunque el envío fallara.
- **Encuesta:** las calificaciones se guardan en el pedido (`surveyRating`, `surveyComment`, `surveyAnsweredAt`) vía `POST /api/whatsapp/survey`; nota ≤ 3 → el bot pide el motivo y se envía correo de alerta. Encuestas pendientes persistidas en `/data/bot-state.json`; se responden hasta 7 días.
- **Bot:** "2", "bien", etc. solo cuentan como calificación si hay encuesta pendiente (antes un "2" del menú se tomaba como nota 2/5); el menú automático máximo cada 6 h por chat; silencio 12 h si un asesor escribió desde el celular; dirección y horario corregidos (Calle 12 # 38-65, L-V 8:30–5:30).
- **Plantillas:** contraentrega dice "Total a pagar"; pedidos para recoger reciben "listo para recoger" en vez de guía; sin guía no se envía enlace de rastreo roto.
- `/api/orders/notify-whatsapp` ahora exige sesión del panel o `WHATSAPP_API_SECRET` (estaba abierto).

## 2026-10-25 — Contraseña para el panel de WhatsApp
- `/admin/whatsapp` pide contraseña (`WHATSAPP_ADMIN_PASSWORD` en Vercel). Al entrar se guarda una cookie firmada httpOnly por 12 h; cambiar la contraseña cierra todas las sesiones. Botón "Cerrar sesión".
- `/api/whatsapp` (estado, QR, desconectar, mensaje de prueba) responde 401 sin sesión. Sin la variable configurada, el panel queda bloqueado.
- Nuevos: `lib/whatsapp/admin-auth.ts`, `app/api/whatsapp/login/route.ts`.

## 2026-10-25 — WhatsApp: mensaje de prueba a número fijo y sin exponer teléfonos
- `/admin/whatsapp`: botón único "Enviar mensaje de prueba". El destino (573116360057, o `WHATSAPP_PING_PHONE`) se define en el servidor (`/api/whatsapp`, acción `ping`); el navegador solo recibe si se envió o no.
- Se quitó la acción `send` de `/api/whatsapp` (ruta sin autenticación que permitía enviar cualquier mensaje a cualquier número desde el WhatsApp de la tienda).
- El estado (`GET /api/whatsapp`) ya no incluye el número de prueba y enmascara los teléfonos del historial; los errores ocultan números.

## 2026-10-24 — Concurso de disfraces creado en Sanity automáticamente
- Si el documento del concurso no existe, la página `/terminos-eventos/...` (o el listado) lo crea en Sanity con `createIfNotExists` (id fijo `eventTerms-gran-concurso-de-disfraces`). Queda en el admin para editarlo; nunca pisa ediciones.
- Punto 3: pueden participar mayores y menores; los menores con autorización del padre, madre o acudiente.

## 2026-10-24 — Términos y condiciones de eventos editables
- Nuevo tipo de documento "Términos de Eventos" (`eventTerms`) en Promociones y Eventos: nombre, dirección (slug), publicada sí/no, descripción, vigencia y secciones con texto enriquecido (negrita, viñetas).
- Páginas públicas `/terminos-eventos` (listado) y `/terminos-eventos/<slug>` con el diseño de las páginas legales.
- Al crear un documento nuevo viene precargado con el "I Gran Concurso de Disfraces Telas Real" (`lib/event-terms-default.ts`); mientras no se publique en el admin, `/terminos-eventos/gran-concurso-de-disfraces-telas-real` muestra ese contenido.

## 2026-10-22 — Consultas del navegador a través del sitio (menos API CDN Requests)
- El cliente de Sanity en el navegador consulta `/api/sanity/...` (mismo dominio) en vez de Sanity directo. La ruta (`app/api/sanity/[...path]/route.ts`) reenvía solo consultas de lectura del dataset, sin token, y las guarda 2 minutos en la caché de Vercel (`s-maxage=120`), así todas las visitas comparten una consulta.
- Mutaciones, assets y otros datasets se rechazan (404). Consultas largas por POST se reenvían sin caché.
- `/api/sanity/` excluido del middleware.

## 2026-10-22 — Menos ancho de banda de Sanity
- Tarjetas de producto: solo se descarga la primera foto; las demás de la galería al tocar/pasar el mouse (8 tarjetas: de 32 a 8 imágenes).
- Carrusel principal: solo descarga la diapositiva actual y la siguiente; el video solo existe en la diapositiva visible (antes se bajaban todos los videos e imágenes al entrar). `<picture>` para que el celular no baje también el banner de escritorio.
- Imágenes que se pedían en tamaño original ahora llevan tamaño: fotos de reseñas (miniatura 160 px / ampliada 1600 px), resultados del buscador, popups, productos del layout y miniaturas de videos.
- Videos: `preload="metadata"` en miniaturas y visor.
- Consultas del layout (todas las páginas), ficha de producto y tienda con caché de 2 minutos (`cachedClient` en `sanity/lib/client.ts`); antes el layout consultaba Sanity en cada visita (`revalidate: 0`).

## 2026-10-22 — Agrupar colores automáticamente por nombre
- Nuevo campo de producto "Grupo de colores" (`colorGroup`): los productos con el mismo grupo se muestran como una sola tela con selector de color (tarjeta y ficha), igual que Brush/Satín/Rib.
- Nueva herramienta del admin "Agrupar Colores" (`sanity/components/AutoColorGroups.tsx`): propone los grupos a partir del nombre ("Jacquard Fit Negro" + "Jacquard Fit Azul" → "Jacquard Fit"), permite renombrar, desmarcar colores y aplicar uno o todos; también deshacer grupos. Excluye telas con configuración fija, sublimados, hilos, tijeras y telas de un solo color.
- Lógica de detección en `lib/color-groups.ts`; ficha agrupada en `findColorGroupConfig` (`lib/unified-fabrics.ts`); los listados traen `colorGroup` y `colorGroupCount` para agrupar aunque el carrusel muestre un solo color.
- Al abrir un color por su URL individual se redirige (temporal) a la ficha del grupo con ese color.

## 2026-10-22 — Bot WhatsApp: el QR ya no se queda congelado
- Al cerrarse la conexión se borra el QR anterior (antes la página seguía mostrando un código vencido que no servía para escanear).
- Si el QR vence sin escanearse (WhatsApp cierra con 408 tras ~1 min), se pide uno nuevo en 1 s en lugar de esperar con espera creciente hasta 60 s.
- La página del bot muestra hace cuántos segundos se generó el código y "Generando un código nuevo..." mientras reconecta.

## 2026-10-22 — Diseños sublimados en Rib 2x2
- La galería de diseños no mostraba nada para la categoría "RIB 2*2 SUBLIMADO": en GROQ `match` el `*` es comodín. Ahora se compara la categoría exacta (sin distinguir mayúsculas) y, como respaldo, por palabras sin asteriscos (`components/design-selector.tsx`, `components/sublimacion-wizard.tsx`).

## 2026-10-22 — Checkout móvil, tiempo de recogida y filtro de pedidos enviados
- Checkout: en móvil el formulario ya no se desborda (columna `grid-cols-1` + `min-w-0`, padding del resumen ajustado). Verificado a 320–414 px.
- Checkout (Recoger en tienda): el mensaje "Tiempo de recogida de tu pedido" ahora aparece debajo de la dirección de la Sede Bogotá; la dirección ya no se corta.
- Admin → Pedidos → Por Estado: nuevo filtro "Enviados" (`status == "shipped"`).

## [2026-10-22] - Confirmación del pedido: WhatsApp de atención
- [`app/confirmation/page.tsx`](app/confirmation/page.tsx): el aviso "¿Necesitas ayuda o actualizar algo de tu pedido?" usa siempre la línea +57 315 902 1516 (antes tomaba el número de ventas configurado en Sanity).

## [2026-10-22] - Botón de calificar también en pedidos sin slug guardado
- [`lib/review-links.ts`](lib/review-links.ts): `withProductSlugs` completa el producto de cada ítem a partir del nombre cuando el pedido no guardó `productSlug` (pedidos creados antes del cambio u otras vías): telas agrupadas por color por su nombre base ("Tela Satín X Metros | Tela Elegante (Amarillo Pastel)" → Satín) y productos por título exacto.
- Se usa en el correo de compra ([`lib/email-notifications.ts`](lib/email-notifications.ts)) y en los WhatsApp de compra y entrega ([`lib/whatsapp/service.ts`](lib/whatsapp/service.ts)).

## [2026-10-22] - Selector de tipo (línea) en las telas por color
- **Campo `variantLine`** ("Línea / Subcategoría de color") en el producto ([`sanity/schemaTypes/product.ts`](sanity/schemaTypes/product.ts)); también editable en bloque desde Edición Masiva ("Línea de color", `CLEAR` para quitar).
- **Agrupación** ([`lib/unified-fabrics.ts`](lib/unified-fabrics.ts)): cada color toma su línea del campo o, si falta y el nombre dice "Crispo", queda como Crispo. Si una tela tiene alguna línea, los demás colores quedan como "Unicolor". El nombre del color se limpia ("Crispo Negro" → "Negro").
- **Ficha** ([`app/producto/[slug]/ClientProductView.tsx`](app/producto/[slug]/ClientProductView.tsx)): botones "Tipo" (ej. Unicolor | Crispo) sobre los colores; siempre hay uno seleccionado y solo se muestran sus colores. Al cambiar de tipo se selecciona el primer color disponible de ese tipo.

## [2026-10-22] - Diseños sublimados: filtro por estado
- [`sanity/components/BulkEditSublimados.tsx`](sanity/components/BulkEditSublimados.tsx): selector "Todos los Estados / Activos / Inactivos" (con conteo) junto a los filtros de categoría y subcategoría.

## [2026-10-22] - Cupones por color
- [`sanity/schemaTypes/coupon.ts`](sanity/schemaTypes/coupon.ts): nueva opción "Colores" en "Aplica a", con selección de tonos.
- [`lib/coupons.ts`](lib/coupons.ts): el descuento aplica a los productos que tengan alguno de los tonos elegidos.

## [2026-10-22] - Cotización de Coordinadora con cajas estándar
- [`lib/coordinadora/boxes.ts`](lib/coordinadora/boxes.ts): 4 cajas — 22×16×11 (hasta 4 kg), 33×15×16 (hasta 6 kg), 50×38×42 (hasta 32 kg) y 164×100×20 (hasta 131 kg).
- [`lib/coordinadora/server-quote.ts`](lib/coordinadora/server-quote.ts): se calcula el peso del carrito (telas: metros ÷ rendimiento m/kg del producto o su categoría; hilos/insumos: peso por unidad) y se cotiza con la caja más pequeña que lo soporta. Pedidos de más de 131 kg se reparten en varias cajas. Ya no se usan las medidas de cada tela.
- El checkout muestra el empaque estimado y el peso aproximado del pedido en la información de envío.

## [2026-10-22] - Enlaces para calificar los productos comprados
- **Ficha del producto** ([`components/product-reviews.tsx`](components/product-reviews.tsx)): con `?calificar=1` (y opcional `&nombre=`) se abre el formulario de reseña y la página baja a la sección `#resenas`.
- **Pedido**: cada ítem guarda `productSlug` ([`app/actions/order.ts`](app/actions/order.ts), [`sanity/schemaTypes/order.ts`](sanity/schemaTypes/order.ts)).
- **Correo de compra** ([`components/email/order-receipt.tsx`](components/email/order-receipt.tsx)): botón "⭐ Calificar este producto" en cada tela, en los correos de compra confirmada, enviada o entregada.
- **WhatsApp** ([`lib/whatsapp/service.ts`](lib/whatsapp/service.ts), [`services/whatsapp-bot/templates.mjs`](services/whatsapp-bot/templates.mjs)): sección "Califica tus telas" con un enlace por producto en la confirmación de compra y en el mensaje de pedido entregado. Requiere volver a desplegar el bot en Railway.
- Los enlaces solo llevan el primer nombre del cliente (nunca correo ni teléfono) ([`lib/review-links.ts`](lib/review-links.ts)).

## [2026-10-22] - Ficha técnica en PDF, textos del producto/checkout y eliminación de diseños
- **Imprimir / Descargar PDF** ([`components/product-spec-sheet.tsx`](components/product-spec-sheet.tsx)): ya no imprime toda la página; genera un documento A4 propio con logo, fecha, tabla de especificaciones, cuidados, imagen de la ficha del fabricante, nota de calidad y pie con datos de la empresa.
- **Nota de Calidad Textil**: letra más grande.
- **Precio por kilo**: se quitó "(rollo cerrado y mayoristas)" en la vista del producto y en la ficha.
- **Recoger en tienda** ([`app/checkout/page.tsx`](app/checkout/page.tsx)): nuevo mensaje "Tiempo de recogida de tu pedido" (2 horas; compras después de las 4:00 p. m. se recogen al día siguiente).
- **Diseños sublimados** ([`sanity/components/BulkEditSublimados.tsx`](sanity/components/BulkEditSublimados.tsx)): botón "Eliminar Seleccionados" y "Eliminar" en la edición individual, con confirmación escribiendo ELIMINAR; borra publicado y borrador e informa si alguno no se pudo eliminar.

## [2026-10-22] - Cupones de descuento
- **Sanity** → Promociones y Eventos → 🎟️ Cupones de Descuento ([`sanity/schemaTypes/coupon.ts`](sanity/schemaTypes/coupon.ts)): código (botón "Generate" crea uno aleatorio `TR-XXXXXX`), % de descuento, activo/inactivo, vigencia desde–hasta y alcance: toda la tienda, productos, categorías o usos. La vista de lista muestra si está vigente, programado, vencido o pausado.
- **Validación en el servidor** ([`lib/coupons.ts`](lib/coupons.ts), [`app/api/coupons/validate`](app/api/coupons/validate/route.ts)): sin CDN para que activar/desactivar se refleje de inmediato; el descuento se calcula solo sobre los productos que aplican.
- **Carrito y checkout** ([`components/coupon-box.tsx`](components/coupon-box.tsx), [`lib/contexts/CartContext.tsx`](lib/contexts/CartContext.tsx)): reemplaza el cupón de prueba (lista fija que no descontaba nada). El cupón queda guardado en el carrito, se recalcula al agregar/quitar productos o cambiar cantidades y se muestra la línea de descuento en el total.
- **Pedido** ([`app/actions/order.ts`](app/actions/order.ts)): el cupón se revalida al crear el pedido y se descuenta del total cobrado en Wompi / contraentrega; el pedido guarda `couponCode` y `couponDiscount`.

## [2026-10-22] - Búsqueda, tarjetas de producto y nombres de color
- **Búsqueda**: el título mostraba `Resultados para "piel%20de%20durazno"`; el término ahora se decodifica en el cliente ([`app/tienda/ClientTiendaPage.tsx`](app/tienda/ClientTiendaPage.tsx)) y en el servidor ([`app/tienda/tienda-server.tsx`](app/tienda/tienda-server.tsx)), lo que además separa bien las palabras al filtrar.
- **Tarjetas de producto** ([`components/product-card.tsx`](components/product-card.tsx)): el nombre ya no se recorta con "…"; se muestra completo.
- **Variaciones de color** ([`lib/unified-fabrics.ts`](lib/unified-fabrics.ts)): el selector de color (hover, título "Variación de color" y "Disponible en color…") muestra solo el color ("Arabesco") y no el nombre de la tela ("Piel de Durazno Arabesco"). Se quita "Tela", el nombre base de la tela y, en Brush, "Piel de Durazno".

## [2026-10-22] - Ficha técnica: se quitan las tarjetas destacadas
- [`components/product-spec-sheet.tsx`](components/product-spec-sheet.tsx): se eliminó el bloque de tarjetas superiores (Ancho útil, Composición, Rendimiento, Gramaje, Elasticidad, etc.) de la vista del producto. Los datos siguen en la tabla "Detalle de Especificaciones".

## [2026-10-22] - Imagen de ficha técnica con carga masiva
- **Campo nuevo `specSheetImage`** ("Imagen de Ficha Técnica") en el producto ([`sanity/schemaTypes/product.ts`](sanity/schemaTypes/product.ts)).
- **Web** ([`components/product-spec-sheet.tsx`](components/product-spec-sheet.tsx)): la imagen se muestra en la pestaña "Ficha Técnica" con enlaces para ver en tamaño completo y descargar. En telas agrupadas por color se usa la del color seleccionado o, si no tiene, la de otro color de la misma tela.
- **Edición Masiva → Fichas Técnicas** ([`sanity/components/BulkSpecSheetPanel.tsx`](sanity/components/BulkSpecSheetPanel.tsx)):
  - Subir una imagen para todos los productos seleccionados (se sube una sola vez).
  - Subir varias imágenes juntas: cada archivo se asigna al producto cuyo slug coincide con el nombre del archivo (`tela-rib-pitillo-blanco.jpg`), con vista previa de coincidencias.
  - Quitar la imagen de los seleccionados.
  - Miniatura de la imagen en la columna "Ficha Técnica" del listado.
- Probado en navegador: asignar y quitar (productos devueltos a su estado original), carga múltiple por nombre y visualización en la ficha.

## [2026-10-21] - Corrección: la Edición Masiva se caía al abrir
- **Causa**: algunos productos tienen entradas nulas o sin nombre en `attributes`; la nueva columna "Ficha Técnica" leía `a.name` sobre `null` y Sanity Studio mostraba "The bulk-edit tool crashed".
- [`sanity/components/BulkSpecSheetPanel.tsx`](sanity/components/BulkSpecSheetPanel.tsx): lectura tolerante de atributos (`readAttributes`, `countSpecFields`), normalización segura de títulos/slugs nulos o numéricos; al guardar se conservan las entradas existentes y solo se descartan las nulas.
- [`sanity/components/BulkEditProducts.tsx`](sanity/components/BulkEditProducts.tsx): el panel de fichas va dentro de un límite de errores para que un fallo no tumbe toda la herramienta; búsqueda segura con títulos no textuales.
- Ficha de producto en la web: se ignoran atributos nulos o sin nombre.
- Probado en navegador con el componente real y datos irregulares: carga, cambio de precio y reversión, ficha por formulario y por CSV con reversión.

## [2026-10-21] - Edición Masiva: carga de fichas técnicas
- **Nuevo panel "Fichas Técnicas"** en Admin → Edición Masiva ([`sanity/components/BulkSpecSheetPanel.tsx`](sanity/components/BulkSpecSheetPanel.tsx)):
  - Formulario con Ancho, Composición, Gramaje, Elasticidad, Tacto, Presentación, Tipo de hilado, Cuidados y un dato libre, que se aplica a los productos seleccionados (los vacíos no cambian; `CLEAR` borra).
  - Plantilla CSV descargable (seleccionados o todos, con los valores actuales) para completar en Excel/Google Sheets y subir; muestra un resumen antes de aplicar y reporta filas sin producto. Acepta separador `,` o `;`.
  - Columna "Ficha Técnica" en el listado con el avance (p. ej. 5/8).
- **Telas agrupadas por color** ([`lib/unified-fabrics.ts`](lib/unified-fabrics.ts)): la ficha técnica ahora usa los atributos cargados en Sanity para el color seleccionado; antes mostraba solo los valores fijos del código.

## [2026-10-21] - Bot de WhatsApp: migración de whatsapp-web.js a Baileys
- **Causa del "enviado pero nunca llega" en Railway**: `/send` daba por enviado cualquier mensaje que no respondiera en 3,5 s, con Chromium headless y una versión de WhatsApp Web fijada a mano.
- **Nuevo cliente** ([`services/whatsapp-bot/whatsapp-client.mjs`](services/whatsapp-bot/whatsapp-client.mjs)): Baileys 7 por WebSocket, sin navegador; solo reporta éxito con la confirmación del servidor de WhatsApp y devuelve errores claros (`NOT_ON_WHATSAPP`, `ACCOUNT_RESTRICTED` 463, `ACK_TIMEOUT`…).
- Reintentos de cifrado (`getMessage`), LID resueltos por la librería, reconexión con espera creciente, QR protegido con token, código de vinculación (`POST /pairing-code`) y `GET /health`.
- Dependencias aisladas en `services/whatsapp-bot/package.json`; `Dockerfile.whatsapp` sin Chromium; sesión en Volume (`/data/baileys_auth`).
- `lib/whatsapp/service.ts` muestra el motivo del fallo enviado por el bot.
- **Seguridad**: se eliminó el secreto compartido escrito en el código (alerta "Generic High Entropy Secret"); `WHATSAPP_API_SECRET` es obligatorio en Railway y Vercel, y el token se compara en tiempo constante. El valor anterior debe rotarse.
- Guía de despliegue y diagnóstico en [`docs/WHATSAPP_BOT.md`](docs/WHATSAPP_BOT.md).

## [2026-10-21] - SEO competitivo (vs. Casatextil) y medición GA4
- **URLs canónicas de producto**: la URL antigua de cada color redirige (301) a la ficha agrupada `?color=`; tarjetas, menú, buscador, carrito, popups, blog, videos, sitemap y Merchant enlazan a la URL canónica (`lib/product-url.ts`).
- **Landings por uso** (`app/usos/[slug]/page.tsx`): páginas indexables "Telas para X" con título, H1, canonical y schema propios; el menú de usos enlaza a ellas y se incluyen en el sitemap.
- **Categorías**: títulos "Telas X por Metro en Colombia" y H1 "Telas X por metro". La lógica de la tienda se movió a `app/tienda/tienda-server.tsx` para reutilizarla.
- **Ficha**: relacionados de la misma categoría, `alt` descriptivo cuando el guardado es un nombre de archivo, aclaración del precio por metro frente al precio por kilo.
- **GA4/Meta**: `purchase` también para pedidos contraentrega (antes no se registraban), sin valores $0 ni pedidos de `lastOrder` viejos; `page_path` corregido (faltaba `?`); sin PageView duplicado al cargar.
- **Merchant API**: un producto sin precio ya no rompe la sincronización completa.
- Documentación completa en [`docs/SEO_GEO_MEJORAS.md`](docs/SEO_GEO_MEJORAS.md).

## [2026-10-21] - SEO técnico y GEO: canonicals, sitemap, schema, SEO local y feed de Merchant Center
- **Canonicals autorreferentes ([`app/layout.tsx`](app/layout.tsx))**: se eliminó `alternates.canonical: "/"` del layout raíz, que hacía que FAQ, políticas, blog, puntos de atención y demás páginas sin canonical propio declararan la home como canónica. Ahora cada página declara su propia URL (FAQ, políticas, términos, privacidad, envíos, PQR, videos, personalizado, empresas, calculadora, blogs, blog/[slug], puntos de atención). Se quitó también `og:url` fijo a la home.
- **Títulos sin marca duplicada**: los títulos que ya incluían "Telas Real" usan `title.absolute` para evitar "… | Telas Real | Telas Real".
- **Slugs con espacios ([`middleware.ts`](middleware.ts), [`lib/seo.ts`](lib/seo.ts), [`lib/seo-server.ts`](lib/seo-server.ts))**: redirección 301 de `/producto`, `/tienda/<categoría>` y `/blog` con espacios (p. ej. `/tienda/%20tela-toalla-colombia`) a la URL limpia; las páginas resuelven el slug original guardado en Sanity. Sanity ahora valida que los slugs de producto, categoría y post no tengan espacios.
- **Búsqueda interna**: `/tienda/<cat>/<término>`, `?search=`, `?q=` y colecciones por parámetros (`titulo`, `productos`, `categorias`) son `noindex, follow` con canonical a la categoría o `/tienda`.
- **Categorías**: H1 con el nombre real de la categoría (antes "Nuestra Tienda") y texto introductorio desde Sanity; JSON-LD `BreadcrumbList` + `CollectionPage`/`ItemList`. Categorías inexistentes → `noindex`.
- **/conocenos**: los datos se obtienen en el servidor; el H1 y el contenido ya vienen en el HTML inicial (antes solo había un skeleton de carga).
- **Sitemap ([`app/sitemap.ts`](app/sitemap.ts))**: slugs limpios y codificados, solo categorías activas con productos disponibles, sin `categoriaSublimada` (no resuelven en /tienda y su canonical era /tienda), variantes de telas unificadas en su URL canónica `?color=`, landings por ciudad, `/blogs` y deduplicación.
- **robots.txt**: se eliminó el bloqueo de `/_next/` (impedía a Google cargar JS/CSS), se agregaron rutas privadas (login, registro, pedidos) y bots de IA actuales (ClaudeBot, Claude-SearchBot, Google-Extended, Perplexity-User…).
- **Redirecciones 301 ([`next.config.mjs`](next.config.mjs))**: `/privacidad` y `/terminos` ya no van a la home sino a las nuevas páginas legales; se agregaron rutas heredadas comunes (políticas, devoluciones, envíos, faq, nosotros, tiendas, `/categoria-producto/*`, `/product/*`).
- **Datos estructurados**: `FAQPage` en /preguntas-frecuentes (las respuestas ahora siempre están en el HTML, solo se ocultan visualmente); `BlogPosting` + `BreadcrumbList` en artículos; producto con breadcrumb por categoría, `material`, `category`, `shippingDetails` y `hasMerchantReturnPolicy` (5 días, según TyC); `Organization` con razón social, NIT, dirección y email; tiendas con `openingHoursSpecification` válido y `addressLocality`.
- **SEO local ([`app/puntos-atencion/[ciudad]/page.tsx`](app/puntos-atencion/[ciudad]/page.tsx))**: nueva landing por ciudad generada desde las tiendas de Sanity (sedes, mapa, horarios, categorías, FAQ local con schema, enlaces a otras ciudades), enlazada desde /puntos-atencion e incluida en el sitemap.
- **GEO ([`app/llms.txt/route.ts`](app/llms.txt/route.ts))**: `/llms.txt` con datos verificables de la marca, políticas, sedes por ciudad, categorías y guías.
- **Ficha técnica ([`components/product-spec-sheet.tsx`](components/product-spec-sheet.tsx))**: gramaje (atributo "Gramaje" o estimado con ancho × rendimiento) y sección de cuidados (atributo "Cuidados" o recomendaciones según composición).
- **Feed ([`app/api/products/feed/route.ts`](app/api/products/feed/route.ts))**: enlaces con dominio canónico y slugs limpios, color inferido (atributo, tono, nombre de variante o título), `identifier_exists=no`, `item_group_id` para variantes, exclusión de productos sin imagen y reporte `?diagnostico` con productos excluidos/incompletos.

## [2026-10-01] - Hero Banners: Enlace de Redirección Opcional y Soporte de Deslizamiento Táctil Móvil
- **Redirección Clickeable en Todo el Banner ([`components/hero-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/hero-carousel.tsx), [`sanity/schemaTypes/homeBanners.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/schemaTypes/homeBanners.ts))**:
  - Se configuró el campo opcional `link` (`Enlace de Redirección (Opcional)`) en el esquema de Sanity (`homeBanners`), permitiendo registrar enlaces internos (ej: `/tienda`, `/producto/...`) o externos (ej: `https://...`).
  - Al hacer clic en cualquier parte del banner activo, el usuario es redirigido a la URL configurada. Si el campo se deja vacío, el banner se renderiza como elemento estándar sin enlace ni cursor pointer.
  - Los enlaces externos abren con seguridad en nueva pestaña (`target="_blank"` y `rel="noopener noreferrer"`), mientras que las rutas internas y de dominio propio navegan fluidamente en la misma ventana.
- **Soporte de Gestos Táctiles Móviles / Swipe Nativo (Regla 15)**:
  - Implementado soporte de deslizamiento con el dedo en pantallas táctiles (`onTouchStart`, `onTouchMove`, `onTouchEnd`).
  - Detección inteligente de arrastre vs. toque: si el usuario desliza horizontalmente más de 40px para cambiar de diapositiva, se previene la navegación accidental por clic (`e.preventDefault()` y `e.stopPropagation()`).
  - Si el usuario realiza un tap/toque rápido sin desplazamiento, se ejecuta normalmente la redirección al enlace.
- **Pausa en Hover y Controles Accesibles**:
  - El autoplay de 10 segundos se pausa automáticamente al colocar el cursor sobre el carrusel en escritorio (`onMouseEnter`/`onMouseLeave`).
  - Los botones de navegación (flechas) y los puntos de paginación aíslan sus clics (`e.stopPropagation()`) para no disparar la redirección del banner.

## [2026-10-01] - Checkout: Separación Lateral y Corrección Responsive en Detalles de Facturación
- **Simetría y Margen Lateral Unificado ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Se unificó el espaciado lateral del contenedor principal `<main>` a `px-5 sm:px-6 lg:px-8` para igualar con precisión los márgenes del encabezado móvil.
  - Se corrigió el desbordamiento horizontal en el encabezado de "Detalles de facturación y entrega" cuando el selector de dirección guardada (`savedCustomer`) estaba activo: se reemplazó la fila rígida con `flex-col sm:flex-row sm:items-center gap-3` y `w-full sm:w-64`, evitando que el ancho forzado de 256px empujara los inputs contra los bordes de la pantalla.
  - Se alineó el padding lateral de la barra flotante persistente de pago a `px-5 sm:px-6` para mantener una cuadrícula visual homogénea de arriba a abajo.

## [2026-10-01] - UI Header Móvil: Ajuste de Tamaño y Separación Lateral del Logotipo
- **Mayor Presencia de Marca y Margen Lateral ([`components/header.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/header.tsx))**:
  - Se incrementó el tamaño visual del logo en móviles de `h-8 sm:h-9` (32px) a `h-10 sm:h-11` (40px/44px), aumentando su legibilidad e impacto.
  - Se aumentó la separación del costado izquierdo mediante `px-5 sm:px-6` en el contenedor y `pl-1 sm:pl-2` en el enlace del logotipo, evitando que quede pegado al borde de la pantalla.
  - Se optimizó la altura del encabezado móvil a `h-16` para brindar un balance vertical armónico y proporcional.

## [2026-10-01] - Checkout Móvil: Botón Flotante Persistente de Pago con Valor
- **Sticky Pay Bar en Móviles ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx), [`components/mobile-nav.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/mobile-nav.tsx), [`components/whatsapp-button.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/whatsapp-button.tsx))**:
  - Implementada una barra inferior flotante (`fixed bottom-0 left-0 right-0 z-40 lg:hidden`) con efecto `backdrop-blur-md` y soporte para safe-area de iOS/Android.
  - El botón exhibe el texto de acción **PAGAR** junto a un icono de candado (`<Lock />`) y el **valor actualizado en tiempo real** (`$XX.XXX COP`), adaptándose inmediatamente a cupones, promociones y cambios en el carrito.
  - Al presionarlo, dispara de forma nativa la validación del formulario (`<form id="checkout-form">`); si faltan campos obligatorios, enfoca y traslada la vista al campo correspondiente con notificación interactiva (`toast`).
  - Se ocultó el menú inferior global de navegación (`MobileNav`) en `/checkout` para eliminar distracciones y evitar solapamientos con la barra de pago.
  - Se elevó la posición del botón flotante de WhatsApp a `bottom-24` en `/checkout` para mantener una separación simétrica y cómoda por encima de la barra de pago.
  - Se añadió `pb-28` al contenedor `<main>` en móvil para evitar que los elementos finales queden ocultos tras la barra flotante.

## [2026-10-01] - Checkout: Recoger en Tienda Exclusivo con Pago en Línea (Wompi)
- **Política de Pago Exclusivo en Línea para Retiro en Sede Física ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx), [`app/actions/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/actions/order.ts))**:
  - Al seleccionar "Recoger en Tienda", se establece obligatoriamente como método de pago el pago en línea (Wompi).
  - Se deshabilitó la opción de pago en tienda física / contraentrega cuando el modo de entrega es "Recoger en Tienda", mostrando badge explicativo `"No disponible · Solo pago en línea"` y feedback interactivo (`toast.info`) para orientar al cliente.
  - La tarjeta de Wompi muestra el badge `"Requerido para retiro en tienda"` con mensaje contextual explicando que el pago previo garantiza el corte y empaque de las telas.
  - Se añadieron notas informativas en la tarjeta de selección de entrega y en el acordeón desplegable `"Información sobre retiro en tienda"`.
  - Validación reforzada a nivel de servidor (`createOrder` en `app/actions/order.ts`) y frontend (`handleSubmitOrder`), rechazando cualquier intento de crear pedidos con retiro en tienda mediante pago contraentrega.

## [2026-09-26] - Fix Responsive Desplegable Selector PQRS y Select Global
- **Corrección de Desbordamiento y Ancho Responsivo en Menú Desplegable ([`components/pqr-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/pqr-form.tsx), [`components/ui/select.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/ui/select.tsx))**:
  - Se corrigió el desbordamiento horizontal en el desplegable (`SelectContent`) del campo "Tipo de Solicitud (PQRS)" en móviles, donde las opciones con descripciones largas expandían la caja más allá de la pantalla, recortando el texto a la derecha ("relacionad", "atención,", "comprom", "for", "positiv") y desalineando el menú hacia el borde izquierdo de la pantalla (x=0).
  - Solución:
    1. Se fijó el ancho de `SelectContent` a `w-[var(--radix-select-trigger-width)] min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]`, logrando que el menú desplegable tenga exactamente el mismo ancho que el trigger y quede alineado simétricamente con los inputs superiores e inferiores en cualquier resolución.
    2. Se configuró `*:[span]:last:w-full *:[span]:last:min-w-0` y `max-w-(--radix-select-content-available-width)` en `components/ui/select.tsx`, eliminando el comportamiento de ancho intrínseco no acotado de Radix Popper.
    3. En cada `SelectItem`, se habilitó `w-full min-w-0` con `whitespace-normal break-words leading-relaxed` para las descripciones y se reubicó el checkmark (`[&>span:first-child]:top-3.5 [&>span:first-child]:right-3`) alineado con el título del tipo de solicitud en vez de centrado en medio de múltiples renglones.

## [2026-09-26] - Fix Visual PQRS: Alineación y Renderizado del Selector de Tipo de Solicitud
- **Corrección de Overflow y Texto en Selector PQRS ([`components/pqr-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/pqr-form.tsx))**:
  - Se corrigió el desbordamiento en el disparador (`SelectTrigger`) del campo "Tipo de Solicitud (PQRS)", donde el título de la opción ("Petición") se salía verticalmente sobre el borde superior y la descripción multilinea colisionaba con `line-clamp-1` y `flex items-center`.
  - Solución:
    1. Se enlazó explícitamente el título de la opción seleccionada (`selectedTipoInfo?.title`) en `SelectValue`, garantizando que dentro del campo cerrado se muestre de forma limpia y perfectamente centrada en una sola línea, alineándose con el selector adyacente de Tienda/Canal.
    2. Se agregó `textValue={item.title}` a cada `SelectItem` para preservar la navegación por teclado (typeahead) y accesibilidad.
    3. Se eliminó la tarjeta redundante inferior con título duplicado y se reemplazó por la descripción explicativa en texto gris claro (`text-xs text-gray-400 mt-1 pl-0.5 leading-relaxed min-h-[32px]`), manteniendo una simetría vertical perfecta entre las dos columnas del formulario.

## [2026-09-25] - Checkout: Desactivación Temporal de Términos y Política de Datos
- **Fricción Cero en Checkout ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Se desactivaron y removieron de la vista los checkboxes obligatorios de *"He leído y acepto los términos y condiciones del sitio web"* y *"He leído y acepto la política de tratamiento de datos"*.
  - Se eliminaron las validaciones bloqueantes en `handleSubmit`, permitiendo que el cliente proceda directamente al pago sin requerir marcar dichas casillas.
  - Limpieza de estados y componentes UI huérfanos (`Checkbox`, `acceptTerms`, `acceptDataPolicy`).

## [2026-09-25] - Checkout: Eliminación de Barra de Confianza Inferior
- **Limpieza Visual ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Se eliminó la barra inferior con los distintivos "Compra segura", "Mejores precios" y "Envío rápido" para mantener el flujo de checkout completamente enfocado en la conversión, eliminando elementos redundantes al final de la página.
  - Limpieza de importaciones no utilizadas en `lucide-react`.

## [2026-09-25] - Fix Visual Checkout: Recorte de Badge Circular de Cantidad en Miniaturas
- **Corrección de Clipping por Overflow ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Se resolvió el bug donde el badge circular negro de cantidad (`item.quantity`) sobre la miniatura del producto quedaba cortado en su borde superior por la caja de scroll.
  - Causa del bug: El uso de coordenadas negativas relativas al marco de la foto dentro de un scroll container con `overflow-y-auto` provocaba que cualquier pixel proyectado hacia arriba o a la derecha fuera recortado con un corte horizontal plano al inicio del scroll.
  - Solución:
    1. Se implementó una capa de resguardo en la miniatura (`pt-1.5 pr-1.5`) para posicionar el badge en coordenadas seguras (`top-0 right-0 z-10`).
    2. Se expandió el padding del scroll container (`pt-2 pr-2 pb-1`) tanto en la versión móvil (`max-h-[340px]`) como de escritorio (`max-h-[380px]`).
    3. Se ajustó el padding horizontal del badge (`px-1.5`) y `ring-2 ring-white dark:ring-neutral-900` para garantizar círculos perfectos de 1 dígito y pastillas fluidas de 2 o más dígitos sin que ningún elemento visual sea recortado.


## [2026-09-25] - UI/UX Checkout & Carrito: Sustitución de Emojis por Iconos SVG Lucide React
- **Iconografía Unificada en Checkout ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Reemplazado emoji de camión `🚚` en el acordeón de envío por `<Truck className="w-4 h-4 text-primary shrink-0" />`.
  - Reemplazado emoji de boleto `🎟️` en el acordeón de cupón por `<Tag className="w-4 h-4 text-primary shrink-0" />`.
  - Reemplazado emoji de edificio `🏬` en el acordeón de retiro en tienda por `<Store className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />`.
  - Reemplazado emoji informativo `ℹ️` en las condiciones de pago contraentrega por `<Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />`.
  - Reemplazados emojis en la barra de confianza inferior (`🔒`, `✓`, `🚚`) por `<ShieldCheck className="w-4 h-4 text-primary shrink-0" />`, `<Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />` y `<Truck className="w-4 h-4 text-primary shrink-0" />`.
- **Iconografía en Carrito Lateral ([`components/cart-sidebar.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/cart-sidebar.tsx))**:
  - Eliminado emoji de hilo del texto y añadida la insignia vectorial `<Tag className="w-3.5 h-3.5 text-amber-600 shrink-0" />` en el banner de incentivo de combo.

## [2026-09-25] - Módulo Sanity: Promociones por Precio Fijo o Porcentaje, Rangos por Kilos y Campaña KI LOVERS (25 al 30 de Sep)
- **Esquema de Sanity Studio (`sanity/schemaTypes/eventSettings.ts`, `sanity/structure.ts`)**:
  - Habilitada la selección de **Modalidad de Descuento (`discountType`)**: permite elegir libremente entre **％ Porcentaje (%)** o **💲 Monto Fijo ($ COP)**.
  - Implementado sistema de **Mecánicas / Rangos de Descuento por Volumen (`tiers`)**:
    - Permite definir rangos en kilos (`minKg`, `maxKg`) con porcentaje o monto específico de descuento.
    - Soporte para mecánicas de combo (`requiresCombo`), vinculación de categorías complementarias (ej: `cat-hilos`) y cantidad mínima requerida (ej: 3 hilos).
  - Incluidos campos para el **Nombre de la Campaña (`campaignName`)** y **Términos y Condiciones completos (`termsAndConditions`)**.
  - Valores predeterminados configurados para la campaña oficial **KI LOVERS – Amor y Amistad (25 al 30 de Sep)**:
    - *KI LOVERS:* 3.5% de Dcto por compras de 1Kg a 10Kg de tela participante.
    - *KI LOVERS DUO:* 5% de Dcto por compras de 10Kg a 20Kg de tela participante + 3 hilos en cualquier color.
    - Telas participantes: Brush Standard, Brush Premium, Suavetina, Satín, Antifluido, Poly Licra, Seda de Mango (Unicolor y Sublimado).
    - T&C legales completos prellenados.
- **Motor de Descuentos en Tienda (`components/cart-sidebar.tsx`, `app/checkout/page.tsx`, `lib/contexts/HomeDataContext.tsx`)**:
  - Detección automática del peso en kilos de telas participantes en el carrito y conteo de unidades de hilos para validar el cumplimiento de las mecánicas y combos.
  - Cálculo dinámico del porcentaje de descuento sobre el subtotal de telas aplicables.
  - Mensaje inteligente de incentivo de compra (upsell) en el carrito cuando el cliente tiene entre 10 y 20 kg de tela para animarlo a agregar los 3 hilos y ganar el 5%.
  - Resumen del checkout y carrito sincronizados, exhibiendo el nombre de la mecánica (ej: `KI LOVERS (3.5%)` o `KI LOVERS DUO (5%)`) y los kg participantes.
- **Ficha de Producto (`app/producto/[slug]/ClientProductView.tsx`)**:
  - Banner dinámico que informa los beneficios de la campaña activa y los porcentajes de descuento vigentes sobre la referencia visualizada.

## [2026-09-25] - Checkout: Desaturación Visual, Acordeones de Envío y Cupón, Resumen Superior Móvil y Pasarelas Simplificadas
- **Resumen del Pedido Superior Móvil ("Estilo La Poción / Shopify") ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Implementada barra colapsable fijada en la parte superior en vista móvil (`lg:hidden`) con el total de compra en COP visible en todo momento.
  - Al expandir, despliega la lista de productos con miniatura y badge circular negro en la esquina de la foto con el contador numérico de metros/unidades (`item.quantity`), input de cupón de descuento con botón de aplicación inmediata, desglose de subtotales, envío y total general, junto al botón de acción `[ FINALIZAR COMPRA ]`.
- **Explicaciones en Desplegables Cerrados por Defecto ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - `🚚 Información sobre tu envío ⌄`: Agrupa la cotización aproximada del flete, el peso estimado del pedido en kg y las condiciones de despacho de Coordinadora Mercantil en un acordeón limpio con rotación de flecha chevron.
  - `🏬 Información sobre retiro en tienda ⌄`: Agrupa la dirección de la sede física Bogotá, horario continuo y requisitos de retiro.
  - `🎟️ ¿Tienes un cupón de descuento? ⌄`: Desplegable de cupón cerrado por defecto.
- **Simplificación de Pasarelas de Pago ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - **Pago en línea con Wompi:** Se eliminaron los 6 logos en imagen para dejar una tipografía sutil y limpia: `Nequi · Daviplata · Bancolombia · PSE · Visa · Mastercard`.
  - **Pago contraentrega:** Subtítulo `Efectivo al recibir`. Sus condiciones y advertencias particulares se muestran **exclusivamente cuando el usuario selecciona este método**, desapareciendo por completo si se elige Wompi.
- **Barra de Confianza Minimalista ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Se eliminaron las dos tarjetas pesadas inferiores ("Tu información" y "¿Por Qué Comprar Con Nosotros?") que sobrecargaban la página, sustituyéndolas por una barra horizontal limpia: `🔒 Compra segura · ✓ Mejores precios · 🚚 Envío rápido`.

## [2026-09-25] - PQRS: Clasificación de Solicitudes, 14 Tiendas y Generación de Radicado Automático
- **Módulo y Formulario PQRS ([`app/pqr/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/pqr/page.tsx), [`components/pqr-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/pqr-form.tsx), [`lib/pqr.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/pqr.ts))**:
  - Incorporada la casilla de selección del **Tipo de Solicitud (PQRS)** con 5 tipos oficiales y su descripción explicativa en letra gris clara:
    - *Petición:* Solicitud de información, documentos, aclaraciones o una gestión relacionada con nuestros productos o servicios.
    - *Queja:* Manifestación de inconformidad relacionada principalmente con la atención, el trato o el comportamiento recibido.
    - *Reclamo:* Solicitud de solución frente a un producto, servicio, cobro, entrega o compromiso que consideras incumplido o defectuoso.
    - *Sugerencia:* Propuesta o recomendación para mejorar un producto, servicio, proceso o forma de atención.
    - *Felicitación:* Reconocimiento a una persona, equipo, tienda, producto o experiencia positiva.
  - Incorporada la casilla de selección para las **14 tiendas y canales de atención**: *T1 E-commerce*, *T2 Tienda Alquería*, *T3 Tienda Cúcuta*, *T4 Tienda Alquería CAI*, *T5 Tienda Policarpa The Store*, *T6 Tienda Medellín*, *T7 Tienda Pereira*, *T8 Tienda Bucaramanga*, *T9 Tienda Policarpa*, *T10 Tienda Medellín The Showroom*, *T11 Tienda Barranquilla*, *T12 Tienda Cali*, *Tienda Cali Centro*, *T13 Tienda Pereira 2*.
  - Mensaje introductorio oficial incorporado en la página y en el formulario:
    > *"En Telas Real tu opinión es importante. A través de este formulario puedes registrar peticiones, quejas, reclamos, sugerencias o felicitaciones. Cada solicitud recibe un número de caso para facilitar su clasificación, seguimiento y trazabilidad."*
- **Generador de Número de Radicado Consecutivo Oficial ([`lib/pqr.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/pqr.ts), [`app/api/pqr/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/pqr/route.ts))**:
  - Implementado algoritmo determinista bajo la nomenclatura `{PREFIJO}{CONSECUTIVO_4_DIGITOS}-{AÑO}`:
    - Petición: Inicia en `P0001-2026`
    - Queja: Inicia en `Q0001-2026`
    - Reclamo: Inicia en `R0004-2026`
    - Sugerencia: Inicia en `S0001-2026`
    - Felicitación: Inicia en `F0001-2026`
  - Consulta automática contra Sanity para autoincrementar consecutivamente sin colisiones ni duplicados.
- **Pantalla de Confirmación y Notificación por Correo ([`components/pqr-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/pqr-form.tsx), [`components/emails/pqr-template.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/emails/pqr-template.tsx))**:
  - Al completar la solicitud, el usuario recibe una pantalla de confirmación interactiva con su número de caso asignado, botón de copiado rápido y resumen de datos.
  - La plantilla de correo de Resend incluye tarjeta destacada con el radicado, tipo de solicitud y tienda/canal de atención, enviando copia tanto a Servicio al Cliente como al correo del solicitante.
- **Esquema de Sanity Studio ([`sanity/schemaTypes/pqr.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/schemaTypes/pqr.ts))**:
  - Campos `radicado`, `tipo` y `tienda` agregados en modo solo lectura para auditoría y visualización directa en la lista de documentos de Sanity Studio.

## [2026-09-25] - Recogida en Tienda: Actualización de Horario de Atención (Lunes a Viernes de 8:30 AM a 5:30 PM)
- **Horario Oficial de Recogida ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx), [`app/confirmation/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/confirmation/page.tsx), [`components/email/order-receipt.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/email/order-receipt.tsx), [`components/store-locations.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/store-locations.tsx))**:
  - Actualizado el horario de atención para la opción "Recoger en Tienda - Bogotá Calle 12 # 38-65 Telas Real" a **Lunes a Viernes: 8:30 AM - 5:30 PM** en la constante `STORE_PICKUP_OPTION` y la tarjeta de aviso del checkout.
  - Sincronizado en la pantalla de confirmación post-compra (`/confirmation`), en el correo transaccional de confirmación de pedido (`order-receipt.tsx`) y en la lista de puntos de atención (`store-locations.tsx`).

## [2026-09-25] - Checkout: Actualización de Rango de Pago Contraentrega ($50.000 a $100.000 COP)
- **Umbral Mínimo y Máximo de Contraentrega / Pago en Tienda ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx), [`app/actions/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/actions/order.ts))**:
  - Se actualizó la constante `MIN_COD_AMOUNT` de $20.000 a **$50.000 COP**, manteniendo el tope máximo en **$100.000 COP**.
  - Los mensajes informativos de advertencia para Contraentrega y Retiro en Tienda ahora reflejan explícitamente el rango válido entre **$50.000** y **$100.000 COP** con separadores de miles de Colombia (`es-CO`).
  - Se añadió sincronización reactiva en checkout: si un usuario tiene preseleccionado COD y el total queda fuera del rango permitido ($50.000 - $100.000 COP), la pasarela se conmuta automáticamente a Wompi.
  - Validación reforzada al enviar el formulario en `handleSubmit` y validación defensiva en el servidor en `createOrder` para garantizar la integridad de las órdenes con método COD.

## [2026-09-24] - Navegación Móvil y Buscador: Botón Tienda en Barra Inferior y Animación Ultra Suave Down to Up
- **Navegación Móvil ([`components/mobile-nav.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/mobile-nav.tsx))**:
  - Reemplazado el cuarto elemento de la barra inferior móvil ("Mi cuenta") por el acceso directo a **"Tienda"** (`/tienda` con icono `Store`).
  - La barra móvil ahora cuenta con los accesos directos más frecuentados: **Inicio**, **Ofertas**, **Carrito**, **Tienda** y **Menú**.
  - **"Mi cuenta"** fue integrado elegantemente en la parte superior del drawer del **Menú** móvil, permitiendo acceso tanto para usuarios autenticados (con su nombre, email y enlace directo a `/cuenta`) como para usuarios sin sesión (tarjeta interactiva con disparador de inicio de sesión/registro).
- **Animación Suave Down to Up en Buscador Modal ([`app/globals.css`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/globals.css))**:
  - Actualizada la animación de apertura del buscador modal (`@keyframes search-modal-in`) para emerger fluidamente de abajo hacia arriba (`translate3d(0, 38px, 0) scale(0.982)` a `translate3d(0, 0, 0) scale(1)`) combinado con un suave desvanecimiento progresivo (`fade-in`).
  - Curva de desaceleración ultra fluida estilo Apple (`cubic-bezier(0.16, 1, 0.3, 1)`) en 0.42s y aceleración por GPU (`translate3d` y `will-change`), garantizando 60-120 FPS sin tirones en dispositivos móviles y de escritorio.
  - Sincronización armónica con el desenfoque del backdrop y los contenidos internos.

## [2026-09-24] - Detalle de Producto: Visualización del Ancho bajo el Precio
- **Ficha Técnica en Encabezado ([`app/producto/[slug]/ClientProductView.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/ClientProductView.tsx))**:
  - Incorporada la extracción dinámica del atributo `Ancho` (`anchoAttr`) desde los atributos del producto, de la variante o campos nativos.
  - Se añadió la viñeta `• Ancho: {ancho}` en la lista de especificaciones inmediatamente debajo del precio (junto a facturación en kilo, rendimiento y precio por kilo).
  - Si el producto tiene ancho definido, la lista se visualiza incluso si la tela no se vende por kilo.

## [2026-09-24] - Cabecera Móvil y Buscador: Logo a la Izquierda, Botón a la Derecha y Animación Spotlight
- **Diseño del Header Móvil ([`components/header.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/header.tsx))**:
  - En móviles (`lg:hidden`), se reemplazó la barra de búsqueda ancha por una barra balanceada con el logo de **Telas Real** a la izquierda y el botón circular de búsqueda con icono interactivo a la derecha.
  - Al pulsar el botón de búsqueda, se abre directamente el buscador modal.
  - Se mantiene el indicador de pulso sutil cuando hay una búsqueda activa.
- **Rediseño y Animación Suave del Buscador Modal ([`components/search-modal.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/search-modal.tsx), [`app/globals.css`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/globals.css))**:
  - **Fondo Glassmorphism**: Fondo oscuro semitraslúcido (`bg-slate-950/70`) con desenfoque dinámico (`backdrop-blur-md`) que se desvanece suavemente (`animate-search-backdrop`).
  - **Entrada Spotlight con Curva de Aceleración Apple**: La ventana de búsqueda flotante ahora desciende suavemente con escala sutil (`-24px scale(0.97)` a `0px scale(1)`) usando la curva `cubic-bezier(0.16, 1, 0.3, 1)`.
  - **Entrada Escalonada de Contenidos**: Las sugerencias de autocompletado, historial reciente y búsquedas populares se desvanecen con un ligero retraso de entrada (`0.06s`) para una sensación de fluidez y profundidad premium.
  - Soporte completo para accesibilidad y `prefers-reduced-motion`.

## [2026-09-24] - Catálogo y Tarjetas: Listado Individual de Productos y Eliminación de Badges de Color
- **Visualización Completa de Productos en Tienda ([`app/tienda/[[...slug]]/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/[[...slug]]/page.tsx), [`app/tienda/ClientTiendaPage.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/ClientTiendaPage.tsx), [`components/best-sellers.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/best-sellers.tsx), [`components/offers-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/offers-carousel.tsx), [`components/new-arrivals-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/new-arrivals-carousel.tsx), [`components/product-tabs.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-tabs.tsx))**:
  - En la lista de productos de `/tienda` y en los carruseles se muestran todos los productos tal cual existen en inventario (cada color como su propio ítem independiente con su foto y título real).
  - Al hacer clic o abrir cualquier producto de la tienda, el detalle (`/producto/[slug]`) se abre automáticamente con la familia completa de colores disponibles y con la **variación de color seleccionada** activa de inmediato.
- **Eliminación Definitiva de Badges de Cantidad de Colores ([`components/product-card.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-card.tsx), [`lib/unified-fabrics.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/unified-fabrics.ts))**:
  - Eliminados todos los badges que indicaban cantidad de colores (e.g. `9 COLORES`, `18 COLORES`, `50+ COLORES`) de las tarjetas de producto.
  - El badge "Más Vendido" ya no se combina con conteo de colores; se normalizó para decir estrictamente **"MÁS VENDIDO"** de forma limpia.
  - Filtro estricto en `ProductCard` que descarta cualquier badge textual que mencione colores o variantes.

## [2026-09-24] - Catálogo: Sidebar de Filtros Móviles Sobre Menú Inferior
- **Superposición y Acceso Directo de Filtros en Móvil ([`components/mobile-filters-sidebar.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/mobile-filters-sidebar.tsx))**:
  - **Jerarquía de Capas (Z-Index)**: Elevado el sidebar de filtros a `z-[70]` y su fondo traslúcido a `z-[60]`, garantizando que se desplieguen estrictamente por encima de la barra de navegación móvil inferior (`MobileNav` `z-50`), evitando que el menú tape el botón de acción.
  - **Footer Fijo / Pinned**: El botón "Aplicar Filtros" ahora se encuentra fijado en un contenedor inferior dedicado (`flex-shrink-0 border-t bg-background shadow-md`), con soporte para áreas seguras (`pb-[max(1rem,env(safe-area-inset-bottom))]`), manteniéndose visible y accesible en todo momento sin requerir desplazarse hasta el final del contenido.
  - **Bloqueo de Scroll de Fondo**: Se agregó bloqueo de desplazamiento (`document.body.style.overflow = "hidden"`) mientras los filtros están abiertos para una experiencia móvil fluida sin saltos de página.

## [2026-09-24] - Selector de Colores: Muestra Seleccionada Circular Fija e Inamovible
- **Optimización de Interacción en Selector de Variantes ([`app/producto/[slug]/ClientProductView.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/ClientProductView.tsx))**:
  - **Eliminado Bloqueo de Colores Adyacentes**: Se corrigió el comportamiento donde la muestra seleccionada permanecía expandida en forma de píldora horizontal permanente, lo cual cubría o perturbaba la visibilidad de los 2 o 3 colores vecinos en la grilla.
  - **Muestra Circular con Indicador de Selección**: El color seleccionado permanece como un círculo perfecto (`w-10 h-10`), resaltado nítidamente con anillo primario doble (`border-primary ring-2 ring-primary ring-offset-2 scale-105`) y un distintivo badge de verificación (`Check` blanco con sombra) en el centro de su miniatura.
  - **Expansión Flotante Exclusiva en Hover**: La píldora con el nombre del color ahora se expande como overlay flotante únicamente al pasar el cursor (`isHovered`), replegándose suavemente al salir, dejando el 100% de la paleta de colores siempre visible y estática.
  - **Información del Tono Activo en Encabezado**: El nombre del color seleccionado (ej. `Mostaza Picante [Disponible]`) se mantiene visible y destacado en la tarjeta superior inmediatamente encima de la paleta.

## [2026-09-24] - Tienda: Reducción y Optimización de Espaciados Verticales
- **Compactación de Secciones en Catálogo ([`app/tienda/ClientTiendaPage.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/ClientTiendaPage.tsx))**:
  - Reducido el padding vertical de la sección de Usos / Avatares de `py-8` con `pt-5 pb-5` a un espaciado equilibrado `py-3 md:py-4` y `py-1` interno.
  - Compactada la barra de categorías / subcategorías de `py-8` a `py-2.5 md:py-3.5`, ajustando la altura de los botones a `h-[46px] md:h-[54px]`.
  - Eliminado el padding excesivo `pb-16` (64px de espacio muerto) en la barra de botones móviles "Filtros" y "Ordenar por".
  - Reducido el padding superior de la sección de productos y del encabezado para un flujo visual continuo sin huecos en blanco.
  - Ocultado el banner/tarjeta de búsqueda activa en móviles (`hidden md:block`), maximizando el espacio de pantalla para el catálogo y productos.
  - Eliminadas las comillas en el término de búsqueda activo en la barra móvil del encabezado (`components/header.tsx`), mostrándose directamente el texto limpio.


- **Visualización Jerárquica en Tarjetas de Producto ([`components/product-card.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-card.tsx), [`components/blog/product-card-ref.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/blog/product-card-ref.tsx))**:
  - Detección y división automática del nombre de producto mediante el separador `|` (ej. `"Granito de Arroz Blanco X Metros | Tela Texturizada"`).
  - Título principal (`mainTitle`) mostrado como encabezado de la tarjeta con `line-clamp-1` y sin el corte abrupto del texto secundario.
  - Subtítulo posterior al `|` (`subtitle`, ej. `"Tela Texturizada"`) mostrado de forma pequeña y estilizada (`text-[11px] sm:text-xs text-muted-foreground font-normal`) justo debajo del título principal.
  - Eliminada la fila redundante de previsualización cromática bajo el título (mini círculos superpuestos y badge `X colores`), dejando la tarjeta más limpia y enfocada en el título, subtítulo y precio, mientras se conserva el badge principal en la imagen y el botón de paleta.
  - La vista detallada de producto (`/producto/[slug]`) se mantiene intacta según la instrucción expresa del usuario.

## [2026-09-24] - Selector de Colores: Superposición Flotante sin Desplazamiento de Grilla
- **Arquitectura de Ranura Fija y Superposición ([`app/producto/[slug]/ClientProductView.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/ClientProductView.tsx))**:
  - **Grilla Estática Inamovible**: Cada muestra de color se ubica en un contenedor con dimensiones fijas (`w-10 h-10 flex-shrink-0`), asegurando que la grilla de círculos permanezca completamente estática y ningún color se mueva o reordene al expandirse la palabra.
  - **Superposición Flotante (Overlay)**: El botón expandido se posiciona de forma absoluta (`absolute top-0 h-10 w-max z-20/z-40 shadow-md bg-background`), sobreponiéndose elegantemente por encima de los círculos adyacentes.
  - **Detección Dinámica de Borde (Expansión Inteligente)**: Mediante cálculo reactivo del espacio disponible respecto al contenedor (`spaceOnRight < 175`), si una muestra se encuentra cerca del borde derecho se expande hacia la izquierda (`right-0 flex-row-reverse`), garantizando que jamás se recorte ni provoque barras de desplazamiento horizontal.
  - **Transparencia de Eventos de Puntero**: El texto expandido de la variante seleccionada incluye `pointer-events-none` cuando no está en hover directo, permitiendo colocar el cursor o hacer clic directamente en cualquier círculo que se encuentre visualmente debajo sin bloqueo alguno.
  - **Accesibilidad y Foco**: Compatible con navegación por teclado (`onFocus`/`onBlur`, `focus-visible:ring-2`), soporte para `motion-reduce:transition-none` y compatibilidad táctil nativa en móviles.


- **Módulo Central de Historial y Autocompletado ([`lib/search-history.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/search-history.ts))**:
  - Implementadas funciones seguras con SSR para `localStorage` (`getSearchHistory`, `saveSearchHistory`, `removeSearchHistoryItem`, `clearSearchHistory`).
  - Límite de 8 búsquedas recientes con deduplicación insensible a mayúsculas y ordenamiento cronológico inverso (lo más reciente al principio).
  - Algoritmo de sugerencias de autocompletado en tiempo real `getAutocompleteSuggestions` basado en catálogo textil y búsquedas previas.
- **Buscador Modal Interactivo ([`components/search-modal.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/search-modal.tsx))**:
  - **Historial en LocalStorage**: Muestra sección "Búsquedas recientes" con ícono de reloj, eliminación individual por término y botón "Borrar historial".
  - **Sugerencias de Autocompletado**: Al escribir, despliega chips con sugerencias dinámicas de telas coincidentes que ejecutan la búsqueda al hacer clic.
  - **Persistencia de Término**: Mantiene la palabra en el input al presionar Enter o reabrir el buscador, permitiendo limpiar con botón `X` o buscar con botón dedicado.
- **Página de Catálogo y Banner de Búsqueda Activa ([`app/tienda/ClientTiendaPage.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/ClientTiendaPage.tsx))**:
  - Incorporada barra interactiva de búsqueda dentro del catálogo que mantiene visible el término buscado (`"{effectiveSearch}"`) y el conteo de telas encontradas.
  - Formulario integrado para refinar la búsqueda directamente desde la tienda o quitar el filtro mediante botón "Quitar búsqueda".
- **Indicador en Cabecera ([`components/header.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/header.tsx))**:
  - En móviles, el botón del buscador refleja el término activo actual (ej. `"{effectiveSearch}"` con badge "Búsqueda activa").
  - En escritorio, el ícono de búsqueda resalta cuando hay una consulta en curso y pre-carga la palabra en el modal.

- **Registro Centralizado de Telas Unificadas ([`lib/unified-fabrics.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/unified-fabrics.ts))**:
  - Arquitectura modular que consolida 14 familias de telas multicolor: Satín (18 colores), Wafer (12 colores), Seda de Mango (11 colores), Rib Pitillo (9 colores), Rib Tradicional (9 colores), Crepe Liviano (9 colores), Brush Standard (9 colores), Licra Deportiva (6 colores), Uvita (6 colores), Poly Licra (5 colores), Cartago (4 colores), Acetato (4 colores), Hilos de Coser 40/02 (12 colores) y Brush Piel de Durazno (50+ colores).
  - Funciones utilitarias exportadas: `findUnifiedFabricConfig`, `isMasterUnifiedSlug`, `getUnifiedProductData`, y `groupCatalogProducts`.
- **Ruta de Detalle de Producto Dinámica y SEO ([`app/producto/[slug]/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/page.tsx))**:
  - Resuelve tanto los slugs maestros (ej. `/producto/tela-satin-x-metros-elegante`) como cualquier URL histórica o individual de color (ej. `/producto/tela-satin-azul-rey-tela-elegante`).
  - Preselecciona automáticamente el tono correspondiente sin romper indexación previa en Google Search Console ni enlaces externos.
  - Generación de datos estructurados Schema.org `ProductGroup` con `hasVariant` y precios de oferta.
- **Vista Interactiva del Producto ([`app/producto/[slug]/ClientProductView.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/ClientProductView.tsx))**:
  - Réplica fiel de la experiencia de usuario de Brush: muestras circulares de tono, buscador en tiempo real, filtros por familia cromática, estado de stock por variante y sincronización de URL (`?color=...`) y `document.title`.
  - **Galería Móvil Táctil Swipe y Puntos de Paginación**: En dispositivos móviles, la galería principal permite deslizar las imágenes de lado a lado con el dedo (gesto táctil nativo con `scroll-snap` y `touch-pan-x`).
  - **Indicadores de Puntos Pequeños**: Incorporada píldora flotante con puntos pequeños ("dots") que señalan la cantidad de imágenes y la foto activa, con animación fluida y posibilidad de toque directo para saltar entre fotos.
  - Agregado al carrito y checkout 100% operativos con el producto real y su respectivo ID de Sanity.
- **Tarjetas de Producto Enriquecidas ([`components/product-card.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-card.tsx))**:
  - Soporte de propiedades `hasColorVariants`, `variantsCount` y `colorPreviewTones`.
  - Despliegue de badges dinámicos (ej. `18 COLORES`), mini previsualización de 5 puntos cromáticos y botón rápido con ícono `Palette` que guía fluidamente a la elección de color.
- **Agrupación en Tienda y Carousels ([`app/tienda/[[...slug]]/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/[[...slug]]/page.tsx), [`app/tienda/ClientTiendaPage.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/tienda/ClientTiendaPage.tsx), [`components/offers-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/offers-carousel.tsx), [`components/best-sellers.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/best-sellers.tsx), [`components/product-tabs.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-tabs.tsx), [`components/new-arrivals-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/new-arrivals-carousel.tsx))**:
  - Aplicación de `groupCatalogProducts` que reduce la saturación del catálogo de ~196 items repetidos a una vista limpia y curada de ~60 productos destacados con selector de color integrado.
- **Sitemap XML ([`app/sitemap.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/sitemap.ts))**:
  - Incorporadas todas las URLs maestras unificadas con prioridad alta (0.9) para maximizar la indexación en motores de búsqueda.

## [2026-09-24] - Implementación de Opción "Recoger en Tienda" (Bogotá Calle 12 # 38-65)
- **Selector de Método de Entrega en Checkout ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx))**:
  - Incorporadas tarjetas interactivas de selección entre **Envío a Domicilio** (Coordinadora) y **Recoger en Tienda** (`OPCIÓN - RECOGER EN TIENDA - BOGOTÁ CALLE 12 # 38-65 Telas Real`).
  - Al seleccionar retiro en tienda:
    - Se omite la cotización automática de Coordinadora y el costo de flete es estrictamente $0 COP (Gratis).
    - Se ocultan los campos innecesarios de dirección domiciliaria, departamento, ciudad y código postal.
    - Se muestra la tarjeta informativa oficial con dirección de recogida, horario de atención (Lunes a Sábado: 8:00 AM - 6:00 PM) y campo opcional para autorizar a un tercero a retirar el pedido.
    - El método de pago en efectivo se adapta a "Pagar en Tienda al Retirar" y el botón de acción cambia a "CONFIRMAR PEDIDO PARA RETIRO".
    - Cumplimiento estricto con la jerarquía semántica (H1 único `Finalizar Compra`, Regla 6) y micro-interacciones fluidas.
- **Acciones del Servidor y Persistencia en Sanity ([`app/actions/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/actions/order.ts) y [`sanity/schemaTypes/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/schemaTypes/order.ts))**:
  - Campos `deliveryMethod` (`'shipping' | 'pickup'`) y `notes` incorporados al esquema de Sanity y al tipado de pedidos.
  - En `createOrder` y `saveDraftCheckout`, cuando el pedido es para retiro en tienda, se asigna `shippingProvider: 'pickup'`, `carrier: 'Recoger en Tienda (Bogotá Calle 12 # 38-65)'`, `shippingCost: 0` y la dirección física de la sede central en Bogotá.
  - `getOrderDetails` expone `deliveryMethod`, `carrier`, `shippingCost` y `notes` hacia la página de confirmación.
- **Página de Confirmación Post-Pago ([`app/confirmation/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/confirmation/page.tsx))**:
  - Mensajes de estado adaptados para indicar al cliente que sus telas serán alistadas para recoger en la sede de Bogotá.
  - Resumen de orden muestra línea de "Recoger en Tienda - $0 COP (Gratis)".
  - Ficha de información muestra la tarjeta verde destacada con el punto oficial de retiro y recordatorio de notificación.
- **Plantillas de Correo Electrónico y Sincronización Wompi ([`components/email/order-receipt.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/email/order-receipt.tsx), [`components/email/admin-order-notification.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/email/admin-order-notification.tsx), [`lib/email-notifications.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/email-notifications.ts), [`lib/wompi-sync.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/wompi-sync.ts))**:
  - Los correos a cliente y a administración indican explícitamente cuando el pedido es para retiro en tienda, omitiendo el cálculo de flete de Coordinadora y detallando el punto físico.
- **Microservicio WhatsApp Bot ([`lib/whatsapp/service.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/whatsapp/service.ts) y [`services/whatsapp-bot/templates.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/templates.mjs))**:
  - La plantilla `ORDER_CONFIRMATION` reconoce dinámicamente si el pedido es para retiro en tienda y muestra "🏬 Punto de Recogida: Calle 12 # 38-65, Bogotá" en vez de dirección de envío domiciliario.
- **Actualización de Ubicaciones ([`components/store-locations.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/store-locations.tsx))**:
  - Dirección central actualizada a "Calle 12 # 38-65, Bogotá".

## [2026-09-21] - Optimización de Subida Streaming y Notificación Visual de PQR Multimedia
- **Endpoint de Streaming Directo a Sanity CDN ([`app/api/pqr/upload/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/pqr/upload/route.ts))**:
  - Implementado endpoint dedicado para transferencia binaria directa (`duplex: 'half'`) hacia Sanity CDN, eliminando la sobrecarga de memoria en Node.js y resolviendo el error `TypeError: Failed to parse body as FormData` con archivos grandes (>5 MB - 50 MB).
  - Soporta videos de hasta 50 MB (MP4, MOV, WEBM) y fotos/documentos de hasta 15 MB con sanitización estricta de nombres y detección automática de tipo MIME.
- **Ruta Principal de Registro PQR ([`app/api/pqr/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/pqr/route.ts))**:
  - Soporte de payload JSON optimizado con referencias de activos ya subidos, además de fallback para `multipart/form-data`.
  - Uso de cliente de escritura dedicado con `useCdn: false` y token administrativo para garantizar consistencia y persistencia inmediata en Sanity.
  - Renderizado HTML robusto mediante `@react-email/render` para compatibilidad total con React 19 y Next.js 15, evitando fallos en Resend.
- **Formulario PQR Reactivo ([`components/pqr-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/pqr-form.tsx))**:
  - Flujo de subida individual progresivo con indicador de estado dinámico en vivo (ej. `Subiendo video (1 de 2)...`).
  - Limpieza segura de URLs de objeto y reseteo completo del estado al culminar con éxito.
- **Plantilla de Correo Enriquecida ([`components/emails/pqr-template.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/emails/pqr-template.tsx))**:
  - Previsualización gráfica embebida de imágenes (`<Img>`) en el cuerpo del correo con enlace a alta resolución.
  - Tarjetas de video distintivas con botón de reproducción directa en el navegador desde el CDN de Sanity.
- **Panel de PQR en Sanity Studio ([`sanity/structure.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/structure.ts) y [`sanity/schemaTypes/pqr.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/schemaTypes/pqr.ts))**:
  - Incorporada la sección `PQR (Atención al Cliente)` en el menú principal del Studio con icono descriptivo y listado ordenado cronológicamente por fecha de radicación.
  - Campos enriquecidos para gestión de solicitudes: estado de atención (`🟡 Pendiente de Revisión`, `🔵 En Proceso`, `🟢 Resuelto`, `🔴 Cerrado`), visor de evidencias multimedia (fotos, videos y PDFs) y campo de notas internas para el equipo de SAC.
  - Destinatario configurable por entorno (`PQR_NOTIFICATION_EMAIL` / `ADMIN_EMAIL`) con fallback al correo oficial `sac@telasreal.com`.

## [2026-09-21] - Soporte de Múltiples Imágenes y Videos en Sistema PQR
- **Esquema de Sanity (`sanity/schemaTypes/pqr.ts`)**:
  - Se agregó el campo `evidencias` como array de archivos (`type: 'array', of: [{ type: 'file' }]`) con soporte para imágenes (`image/*`), videos (`video/*`) y documentos (`.pdf`).
  - Se mantuvo el campo `evidencia` original para retrocompatibilidad con registros históricos en Sanity.
- **Formulario Interactivo PQR (`components/pqr-form.tsx`)**:
  - Reemplazado el input estático de un solo archivo por un módulo de carga múltiple con soporte para arrastrar y soltar (Drag & Drop), explorador nativo y selección de múltiples archivos.
  - Validación dinámica por tipo de archivo: fotos (JPG, PNG, WEBP), videos (MP4, MOV, WEBM) y documentos (PDF).
  - Límites de tamaño: hasta 50 MB por video y 15 MB por imagen o PDF, permitiendo hasta 10 archivos en total por solicitud.
  - Previsualización en tiempo real: miniaturas reales para fotos, reproductor/badge de video con ícono de película para videos y tarjeta con formato y peso.
  - Botón de eliminación individual con animación suave y limpieza de Object URLs para evitar fugas de memoria.
- **Procesamiento y Almacenamiento en CDN (`app/api/pqr/route.ts`)**:
  - Soporte de subida concurrente y sanitización de nombres de archivo a Sanity CDN (`client.assets.upload('file', ...)`).
  - Almacenamiento estructurado de referencias en el documento `pqr` en Sanity.
  - Cómputo inteligente de adjuntos para correo: los archivos con peso total seguro (<12 MB) se adjuntan directamente en Resend, y todos los archivos sin excepción se proporcionan con enlaces directos de descarga y visualización en alta definición desde el CDN de Sanity.
- **Plantilla de Correo Electrónico (`components/emails/pqr-template.tsx`)**:
  - Lista estructurada de evidencias con identificación visual (íconos, tipo de evidencia, nombre del archivo, tamaño formateado) y botón de descarga directa para el equipo de Servicio al Cliente (SAC).

## [2026-09-21] - Corrección de Sincronización QR de WhatsApp en Despliegue (Railway)
- **Fijación de Versión Remota (`webVersionCache`) y User-Agent ([`services/whatsapp-bot/index.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/index.mjs))**:
  - Se configuró `webVersionCache` apuntando a `wppconnect-team/wa-version` remoto para evitar que Puppeteer cargue versiones experimentales de WhatsApp Web que rompen la detección interna de autenticación.
  - Se agregó un User-Agent realista de Chrome de escritorio en los argumentos de Puppeteer para prevenir bloqueos o congelamientos durante la carga en entornos Linux/Docker.
  - Se implementó el listener para el evento `loading_screen`, registrando el porcentaje exacto de descarga de chats y actualizando de inmediato el estado del bot a `AUTHENTICATED` para limpiar el QR en cuanto el celular lo lee.
  - Se hizo configurable la ruta de autenticación mediante `process.env.WWEBJS_AUTH_PATH || './.wwebjs_auth'` para soportar volúmenes persistentes en Railway/Render.
- **Prevención de Caché en Vercel/Next.js ([`app/api/whatsapp/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/whatsapp/route.ts))**:
  - Se forzó la ruta como dinámica (`export const dynamic = 'force-dynamic'`, `export const revalidate = 0`).
  - Se agregaron encabezados HTTP `Cache-Control: no-store, no-cache, must-revalidate` para garantizar que el panel de administración consulte siempre el estado en vivo del microservicio sin recibir datos obsoletos desde el CDN de Vercel.
- **Retroalimentación Visual en Panel Admin ([`app/admin/whatsapp/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/admin/whatsapp/page.tsx))**:
  - Se añadió la tarjeta visual del estado `AUTHENTICATED` ("¡Código escaneado! Sincronizando chats...") con indicador animado, evitando que el usuario vuelva a ver el QR o un mensaje genérico de reinicio mientras WhatsApp Web termina de sincronizarse.

## [2026-09-17] - Simplificación Minimalista del Panel Admin WhatsApp
- **Diseño Concentrado en QR y Estado ([`app/admin/whatsapp/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/admin/whatsapp/page.tsx))**:
  - Se eliminaron todas las secciones no solicitadas (tarjetas de plantillas, previsualizaciones de mensajes, banners explicativos y tablas de historial).
  - Si el bot no está conectado, la pantalla muestra exclusivamente una tarjeta centrada con el **código QR** e instrucciones de escaneo.
  - Si el bot ya está conectado, la pantalla muestra exclusivamente el **estado de conexión activo (`🟢 WhatsApp Conectado`)**, el número vinculado y el botón de **🔌 Desconectarse**.
- **Endpoint de Desconexión Remota ([`services/whatsapp-bot/index.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/index.mjs), [`lib/whatsapp/service.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/whatsapp/service.ts) y [`app/api/whatsapp/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/whatsapp/route.ts))**:
  - Implementado `POST /logout` en el microservicio para cerrar la sesión activa de WhatsApp Web de forma limpia y generar un nuevo código QR inmediatamente.
  - Eliminado el bloqueo artificial 403 que impedía el acceso en producción a `/api/whatsapp`.

## [2026-09-17] - Encuesta de Satisfacción en WhatsApp sin Enlaces (Respuesta Numérica 1 a 5)
- **Eliminación de Enlaces wa.me en Plantilla de Encuesta ([`services/whatsapp-bot/templates.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/templates.mjs))**:
  - Se eliminaron todos los enlaces largos (`https://wa.me/...`) que hacían ver el mensaje sobrecargado y poco estético.
  - Se rediseñó la plantilla `SATISFACTION_SURVEY` con una presentación limpia y directa que invita al cliente a responder simplemente con un número del 1 al 5 en el chat:
    - `*5* ⭐⭐⭐⭐⭐ Excelente`
    - `*4* ⭐⭐⭐⭐ Muy buena`
    - `*3* ⭐⭐⭐ Buena`
    - `*2* ⭐⭐ Regular`
    - `*1* ⭐ Mala`
- **Reconocimiento Inteligente y Contexto de Respuestas ([`services/whatsapp-bot/bot-replies.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/bot-replies.mjs) y [`services/whatsapp-bot/index.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/index.mjs))**:
  - Implementado `registerSurveySent` para rastrear los números a los que se les ha despachado la encuesta (tanto en `/send` como en `/test`).
  - El bot reconoce la respuesta con dígitos simples (`1`, `2`, `3`, `4`, `5`), estrellas emoji (`⭐⭐⭐⭐⭐`), o palabras clave (`excelente`, `buena`, etc.) y genera la respuesta de agradecimiento personalizada según la calificación.
  - Se separó el contexto del menú principal del contexto de calificación para evitar colisiones entre las opciones 1 a 5 del menú de atención y los puntajes de la encuesta.

## [2026-09-17] - Corrección de Enlace de Redirección de Pedido en WhatsApp
- **Enlace de Seguimiento en Plantilla de WhatsApp ([`services/whatsapp-bot/templates.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/templates.mjs) y [`lib/whatsapp/service.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/whatsapp/service.ts))**:
  - Se corrigió el enlace del pedido en la plantilla `ORDER_CONFIRMATION` que apuntaba a `/orders/${orderNumber}` (ruta 404 inexistente).
  - Ahora redirige de forma transparente a la pantalla de confirmación oficial con los parámetros correctos:
    - Pagos aprobados: `${siteUrl}/confirmation?orderId=${orderNumber}&status=APPROVED`
    - Contraentrega (COD): `${siteUrl}/confirmation?orderId=${orderNumber}&status=PROCESSING&payment_method=cod`
  - La pantalla de confirmación carga automáticamente los detalles del pedido, artículos, dirección, transportadora y estado desde Sanity.
- **Filtrado Estricto de Variaciones en Servidor ([`app/producto/[slug]/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/page.tsx))**:
  - En la consulta GROQ y en el mapeo de productos unificados (Brush, Satín), se añadieron los filtros `stockStatus != "outOfStock" && stock_status != "outofstock"` tanto en la base de datos como en memoria.
  - Las variaciones sin stock dejan de cargarse por completo en `colorVariants`, evitando opciones deshabilitadas o con tachado `✕`.
  - La variante inicial seleccionada (`targetVariant`) ahora resuelve exclusivamente hacia una variante con existencias disponibles, incluso si un cliente accede directamente a la URL de un slug o color agotado.
  - El badge superior y las descripciones del producto ahora calculan dinámicamente el número real de colores disponibles para despacho inmediato.
- **Selector de Colores y Swatches ([`app/producto/[slug]/ClientProductView.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/producto/[slug]/ClientProductView.tsx))**:
  - `inStockColorVariants`: Filtra y garantiza que solo se muestren variaciones disponibles para compra.
  - **Diseño de Muestras Circulares Redondas (`rounded-full`) sin Espacios Blancos**:
    - Las muestras no seleccionadas ahora son **círculos perfectos** (`h-10 w-10 rounded-full`), eliminando por completo cualquier espacio en blanco residual. La foto de la tela cubre la totalidad del círculo de borde a borde.
    - Al pasar el cursor (hover) o al estar seleccionada, el círculo se expande suavemente hacia la derecha en una píldora estilizada revelando el nombre del color con animación fluida (*slide right*).
    - Se aumentó la separación visual entre la miniatura circular y el texto del nombre (`pl-3.5 pr-4.5`, `max-w-[220px]`).
    - Se aumentó el tamaño de letra de las variantes a `text-sm font-semibold` (14px) en los botones y `text-lg` en el encabezado de selección, ofreciendo una lectura mucho más clara, destacada y cómoda en cualquier dispositivo.
    - La variante activa permanece expandida con su nombre y el borde de color primario.
  - El encabezado de la sección ahora incluye una miniatura con la textura real del color seleccionado.
  - Las familias de tonos disponibles (`availableToneFamilies`) y la búsqueda por texto solo consideran variaciones con existencias activas.
  - Eliminados los estados visuales de agotado (`✕`, bordes punteados, baja opacidad) en la cuadrícula de muestras; todos los botones son completamente interactivos y permiten añadir al carrito y comprar de inmediato.
  - El contador de la sección ahora refleja con precisión los colores disponibles (ej. `32 colores disponibles`).

## [2026-09-17] - Rediseño Premium de la Plantilla de Correo de Pedido Confirmado
- **Header con Logo Oficial**:
  - Incorporado el logotipo oficial de alta resolución de Telas Real (`https://www.telasreal.com/images/design-mode/image.png`) con enlace a la web principal y subtítulo de marca.
- **Estructura y Organización Visual Mejorada ([`components/email/order-receipt.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/email/order-receipt.tsx))**:
  - Encabezado con barra de acento superior según el estado de la orden (verde esmeralda para pagos aprobados, ámbar para contraentrega, azul para despachos).
  - Insignia de estado destacada (`✓ PAGO APROBADO`, `✓ PEDIDO CONTRAENTREGA CONFIRMADO`).
  - Tarjeta resumen de metadatos (No. de Pedido, Fecha, Método de Pago y Estado).
  - Tabla de productos refinada con miniaturas de telas, cantidades de metraje, etiquetas de diseño/personalizado y precios alineados.
  - Tarjeta de desglose económico (Subtotal, Flete estimado de Coordinadora, Total COP).
  - Bloque logístico de 2 columnas: Dirección completa de entrega con teléfono y datos de transportadora (Coordinadora) con número de guía.
  - Botón principal de seguimiento del pedido en cuenta.
  - Barra de soporte directo con enlace dinámico a WhatsApp oficial con mensaje pre-rellenado.
  - Bloque de garantías y confianza (Envíos asegurados, calidad textil, compra segura).
  - Footer corporativo con copyright dinámico (`new Date().getFullYear()`) y firma obligatoria "Desarrollado por K&T ♥" con enlace a `https://www.kytcode.lat`.
- **Soporte de Metadatos en el Despacho ([`lib/email-notifications.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/email-notifications.ts))**:
  - Propagación de ciudad, departamento, transportadora y títulos legibles de métodos de pago.

## [2026-09-17] - Automatización de Notificaciones WhatsApp en Compras Wompi y Envíos Locales
- **Envíos Directos al Celular del Pedido en Local**:
  - Modificado [`services/whatsapp-bot/index.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/index.mjs) para que respete el número celular colocado en cualquier pedido de prueba local (`payload.phone`), enviando el mensaje directamente al celular del cliente sin forzar la redirección al teléfono de prueba.
  - Implementado `registerAllowedRecipient` en [`services/whatsapp-bot/bot-replies.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/services/whatsapp-bot/bot-replies.mjs) para que cualquier número al que se le envíe un pedido pueda interactuar y recibir respuestas automáticas del bot.
- **Integración de WhatsApp en Pagos Wompi**:
  - En [`lib/wompi-sync.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/lib/wompi-sync.ts), agregado el disparo de `notifyOrderConfirmationViaWhatsApp` cuando Wompi aprueba el pago, garantizando que los pedidos pagados con tarjeta/PSE reciban WhatsApp de confirmación.
  - En [`app/actions/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/actions/order.ts), agregado respaldo para no omitir WhatsApp si el pedido ya fue marcado como pagado por el webhook.
  - Agregado timeout defensivo de 8s en `sendMessage` y 12s en `fetch` para evitar bloqueos por acuse de recibo.

## [2026-09-17] - Limpieza de Sombras y Fondos en Imagen de Página 404
- **Página de Error 404 ([`app/not-found.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/not-found.tsx))**:
  - Eliminado el efecto de sombra `drop-shadow-xl sm:drop-shadow-2xl` sobre la imagen del camaleón y el rollo de tela, permitiendo una visualización limpia e integrada con el lienzo.
  - Eliminada la sombra ovalada inferior de suelo (`animate-shadow-breathe`).
  - Retirados los resplandores de fondo coloreados (`bg-emerald-400/10` y `bg-amber-200/15`) para garantizar un fondo blanco puro y nítido.
  - Fondo de la sección normalizado a `bg-white dark:bg-zinc-950`.

## [2026-09-17] - Corrección de Bucle de Carga al Hacer Clic en el Logo del Header
- **Problema Solucionado**:
  - Al hacer clic en el logo del header cuando el usuario ya se encontraba en la página de inicio (`/`), Next.js App Router desencadenaba una navegación redundante con petición RSC (`revalidate: 0`), causando que el navegador y el carrusel hero se quedaran en un estado de carga continua / bucle de carga giratorio.
- **Header Desktop ([`components/header.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/header.tsx))**:
  - Implementado manejador dedicado `handleLogoClick` que verifica `pathname === '/'`:
    - Si el usuario ya está en el inicio, ejecuta `e.preventDefault()` y realiza un scroll suave hacia arriba (`window.scrollTo({ top: 0, behavior: 'smooth' })`), eliminando por completo cualquier petición de red o bucle de recarga.
    - Si el usuario viene de otra página, ejecuta la navegación hacia `/` sin prefetch innecesario (`prefetch={false}`).
- **Barra Móvil ([`components/mobile-nav.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/mobile-nav.tsx))**:
  - Aplicada la misma lógica en el botón "Inicio": si ya está en `/`, previene recarga y hace scroll suave a la parte superior.
- **Hero Carousel ([`components/hero-carousel.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/hero-carousel.tsx))**:
  - Implementada memoria caché en memoria (`cachedHeroBanners`) a nivel de módulo: en navegaciones subsecuentes o retornos al inicio, los banners se presentan instantáneamente sin retrasos ni ruedas de carga.
  - Sustituido el spinner giratorio invasivo por un placeholder skeleton elegante con pulso suave.
- **Skeletons y Streaming en Inicio ([`app/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/page.tsx) y [`components/product-tabs-skeleton.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/product-tabs-skeleton.tsx))**:
  - Integrado `<Suspense>` con fallback skeleton para el bloque de productos, permitiendo un streaming instantáneo de la cabecera e inicio.
  - Reemplazado el spinner de carga en `ProductTabsSkeleton` por tarjetas skeleton modernas con efecto pulso.

- **Ruta `/mayorista` ([`app/mayorista/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/mayorista/page.tsx))**:
  - Desactivada temporalmente en la web pública mediante `notFound()`.
  - Respaldo completo de la lógica ERP preservado en [`app/mayorista/page.tsx.bak`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/mayorista/page.tsx.bak) para reactivación inmediata cuando se requiera.
- **Navegación y Enlaces Públicos Limpios**:
  - Encabezado ([`components/header.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/header.tsx)): Enlace del icono de usuario normalizado directamente hacia `/cuenta`.
  - Barra Móvil ([`components/mobile-nav.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/mobile-nav.tsx)): Icono de usuario normalizado con enlace `/cuenta` y etiqueta "Mi cuenta".
  - Login ([`app/login/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/login/page.tsx) y [`components/auth-drawer.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/auth-drawer.tsx)): Desactivada la redirección automática hacia `/mayorista`, enviando a los usuarios a `/cuenta`.
  - Mi Cuenta ([`app/cuenta/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/cuenta/page.tsx)): Desactivada la redirección forzada y oculto el botón "Panel Mayorista".
- **Backend y Sanity Studio Intactos**:
  - Todas las herramientas administrativas, esquemas de Sanity (`clienteMayorista`, `fabricSettings`, `syncHistory`) y APIs de sincronización bidireccional continúan listas en el backend para cuando se active nuevamente el portal al público.

## [2026-09-17] - Desactivación Temporal de Página de Políticas
- **Ruta `/politicas` ([`app/politicas/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/politicas/page.tsx))**:
  - Desactivada temporalmente invocando `notFound()`.
  - Respaldo íntegro preservado en [`app/politicas/page.tsx.bak`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/politicas/page.tsx.bak) para reactivación o actualización futura.
- **Navegación y Enlaces Limpios**:
  - Retirados enlaces a políticas en [`components/footer.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/footer.tsx).
  - Eliminados enlaces muertos en casillas de verificación de checkout ([`app/checkout/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/checkout/page.tsx)) y formulario B2B ([`components/forms/b2b-form.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/components/forms/b2b-form.tsx)).
  - Retiradas las rutas de políticas en [`app/sitemap.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/sitemap.ts) para evitar errores 404 en motores de búsqueda (SEO).
  - Redireccionadas rutas `/privacidad` y `/terminos` hacia `/` en [`next.config.mjs`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/next.config.mjs).

## [2026-09-17] - Refactorización Integral ERP Mayorista y Sincronización Bidireccional Sanity <-> Google Sheets

### Añadido y Arquitectura Implementada
- **Motor Matemático Central Puro (`lib/wholesale/fabricCalculator.ts`)**:
  - Implementación de `calculateFabricProgress({ objetivoKg, kgCumplido, rendimiento, precioKg })`.
  - Cálculo estricto de reglas de negocio:
    - Metros cumplidos: $mt = kg \times rendimiento$ (ej: $400 \times 3.3 = 1320$ MT).
    - Faltante KG: $\max(0, objetivoKg - kgCumplido)$ (ej: $684.5 - 400 = 284.5$ KG).
    - Faltante Metros: $faltanteKg \times rendimiento$ (ej: $284.5 \times 3.3 = 938.85$ MT).
    - Cumplimiento: `SI` cuando $kgCumplido \ge objetivoKg$, de lo contrario `NO`.
    - Eliminación de dependencias del frontend: la interfaz solo envía `{ clienteId, mes, kgCumplido }`.
- **Configuración Global de Rendimiento Textil (`sanity/schemaTypes/fabricSettings.ts`)**:
  - Documento singleton en Sanity con `rendimientoKgMetro: 3.3`, `precioKgDefault: 37950` y `precioMtDefault: 11500`.
  - Centraliza el rendimiento textil para todos los clientes sin duplicar valores.
- **Entidad Maestra `clienteMayorista` (`sanity/schemaTypes/clienteMayorista.ts`)**:
  - Desacoplamiento de la empresa y sus cuentas de usuario (soporte multi-usuario por cliente corporativo).
  - Estructura con `nombre`, `codigoCliente`, `nit`, `objetivoMensual`, `acuerdoPrecio`, `meses` y usuarios asociados vía `references`.
  - Enriquecido con el componente personalizado de edición rápida `WholesaleProgressEditor`.
- **Auditoría e Historial de Sincronización (`sanity/schemaTypes/syncHistory.ts`)**:
  - Registro inmutable de cada cambio: fecha, cliente, mes, año, origen (`sanity` | `google_sheets`), valor anterior, valor nuevo, métricas calculadas y estado (`exitoso` | `conflicto` | `error`).
- **Componente Personalizado en Sanity Studio (`sanity/components/WholesaleProgressEditor.tsx`)**:
  - Vista integrada en Studio con selector de mes/año, objetivo mensual (solo lectura), campo editable de **KG Entregados** y cálculos automáticos reactivos en tiempo real (Metros, Faltante KG, Faltante MT, Dinero, Cumplimiento SI/NO) con botón de guardado y feedback interactivo.
- **Servicio Centralizado (`lib/wholesale/wholesaleService.ts`)**:
  - `getFabricSettings()`: Consulta de rendimiento en Sanity.
  - `updateClientProgress()`: Lógica central para actualizar meses, generar registros de auditoría y despachar actualizaciones a Google Sheets.
  - `syncGoogleSheet()`: Envío formateado hacia Google Apps Script.
- **Rutas API de Sincronización Bidireccional**:
  - `/api/sync/sanity-to-google`: Recibe actualizaciones desde Sanity Studio o webhooks y las propaga a Google Sheets.
  - `/api/sync/google-to-sanity`: Lee el libro de Google Sheets, detecta cambios, ejecuta `calculateFabricProgress()`, genera historial en `syncHistory` y actualiza Sanity en lotes.
- **Google Apps Script Sincronizador (`public/drive-scripts/mayoristas-sync.js`)**:
  - Soporte de columnas internas de identificación: `ID_CLIENTE`, `ID_SANITY`, `UPDATED_AT`, `MES_NUMERO`.
- **Estructura del Desk en Sanity (`sanity/structure.ts`)**:
  - Nuevo grupo **Gestión Mayorista (ERP)** con accesos directos a Clientes Mayoristas, Configuración Textil Global e Historial de Sincronización.
- **Portal del Cliente Mayorista (`app/mayorista/page.tsx`)**:
  - Adaptación para consultar la entidad corporativa `clienteMayorista` vinculada al usuario autenticado, mostrando cuota en tiempo real calculada exclusivamente por el backend.

## [2026-09-17] - Automatización Integral de WhatsApp (Persistencia QR, Modo Pruebas Local y Notificaciones por Estado)

### Añadido y Mejorado
- **Persistencia de Sesión con Código QR Escaneado 1 Sola Vez**:
  - Se eliminó la causa raíz que forzaba re-escanear el código QR (bloqueos zombi de Chrome `SingletonLock`, `SingletonCookie`, `SingletonSocket`).
  - Se implementó `cleanResidualSessionLocks()` en `services/whatsapp-bot/index.mjs` que purga automáticamente bloqueos residuales antes de inicializar Puppeteer.
  - Se configuró `LocalAuth` con `clientId: 'session'` fijo y flags de aislamiento estables para Chromium.
  - Se añadió cierre limpio y sincronizado (`handleShutdown`) en señales `SIGINT` y `SIGTERM` para que Chrome preserve las cookies en disco al apagarse el bot.
- **Protección de Privacidad y Restricción a Entorno Local**:
  - El panel de control [`app/admin/whatsapp/page.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/admin/whatsapp/page.tsx) y la ruta API [`app/api/whatsapp/route.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/api/whatsapp/route.ts) ahora detectan si la petición proviene de producción y bloquean el acceso mostrando una pantalla segura de bloqueo (403 Forbidden). El panel de pruebas solo es accesible en `localhost:3000`.
- **Modo de Prueba Seguro (`WHATSAPP_TEST_MODE=true`)**:
  - Todo mensaje generado por compras o cambios de estado es interceptado automáticamente y reenviado al teléfono de pruebas (`WHATSAPP_TEST_PHONE=3014453123`).
  - Se incluye el encabezado de seguridad `🧪 [MODO PRUEBA LOCAL - Destino Original: +57 {teléfono} ({cliente})]`, imposibilitando mensajes accidentales a clientes reales mientras se prueba.
- **Disparadores Automáticos por Estado del Pedido**:
  - **Compra Confirmada**: Dispara `ORDER_CONFIRMATION` al pagar por Wompi (`status: 'paid'`) o crear pedido Contraentrega (`status: 'processing'`) en [`app/actions/order.ts`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/app/actions/order.ts).
  - **Pedido Enviado**: Dispara `ORDER_DISPATCH` con transportadora (**Coordinadora Mercantil**), número de guía (`trackingNumber`) y enlace de rastreo en tiempo real cuando el pedido pasa a `shipped` tanto desde código como desde [`SalesDashboard.tsx`](file:///Users/keynerstebantri/Desktop/Trabajos/Telas-Real/sanity/components/SalesDashboard.tsx).
  - **Pedido Completado**: Dispara `SATISFACTION_SURVEY` con mensaje de agradecimiento y encuesta interactiva al pasar a `delivered`.
- **Encuesta Interactiva 1-Toque (Sin necesidad de teclear)**:
  - Se adaptó la plantilla de encuesta con enlaces de acción directa `wa.me` para cada nivel de estrellas (1 a 5), permitiendo al cliente calificar con 1 solo toque desde su celular.
  - El bot procesa la respuesta en `services/whatsapp-bot/bot-replies.mjs` y responde automáticamente agradeciendo la puntuación.
- **Endpoint API Dedicado (`app/api/orders/notify-whatsapp/route.ts`)**:
  - Nuevo endpoint para invocar, reenviar o actualizar guías de rastreo de pedidos y despachar WhatsApp al instante.
- **Campos en Schema de Sanity (`sanity/schemaTypes/order.ts`)**:
  - Agregados `carrier` (Transportadora), `trackingNumber` (Número de Guía Coordinadora) y banderas de auditoría de envío WhatsApp.

## [2026-09-17] - Ajuste Responsive y Ampliación de Tipografía en Cotizador de Envíos (Checkout)

### Mejorado
- **Tipografía y Legibilidad en Cotización de Envío Coordinadora (`app/checkout/page.tsx`)**:
  - Se aumentó el tamaño de fuente de la cabecera a `text-[15px] sm:text-base font-bold`, con icono `Truck` de 20px (`w-5 h-5`).
  - Subtítulo ampliado de `text-[11px]` a `text-xs sm:text-sm` ("Cotización aproximada · Pago al recibir").
  - Tiempo de entrega estimado ampliado a `text-xs sm:text-sm font-medium` con icono `Clock` en tono esmeralda accesible.
  - Precio estimado de envío ampliado de `text-sm` a `text-base sm:text-lg font-bold`.
  - Etiqueta "Valor aproximado" agrandada de `text-[10px]` a `text-xs font-semibold px-2.5 py-0.5 rounded-full`.
  - Cuadro informativo azul explicativo ampliado de `text-[11px]` a `text-xs sm:text-sm leading-relaxed`, con icono de paquete alineado superior y destacados en negrita clara para "Cotizador de envío:" y "No se cobra en este pedido".
  - Ampliadas notas de pie de cálculo de peso y advertencias de flete a `text-xs`.
- **Diseño Adaptativo Móvil (Vista Cel)**:
  - Se desacopló la fila rígida horizontal que comprimía el título contra el precio en pantallas estrechas (`<400px`).
  - En móviles, el bloque ahora adopta una disposición fluida en columna con una barra de precio y distintivo espaciada (`bg-muted/40 p-2.5 rounded-xl`), manteniendo en desktop la distribución lateral compacta (`sm:flex-col sm:items-end sm:bg-transparent`).

## [2026-09-17] - Unificación de Productos Brush con Variaciones de Color, SEO y GEO

### Añadido
- **Unificación de Catálogo Brush (`app/producto/[slug]/page.tsx`)**:
  - Unificación de **52 productos individuales de Brush (Piel de Durazno)** en 1 solo producto padre navegable en `/producto/tela-brush-piel-de-durazno` (y alias `/producto/tela-brush-colores-prueba`).
  - Resolución inversa transparente: Cualquier acceso a los 52 slugs individuales de cada color (ej. `/producto/tela-brush-negro-colombia`) resuelve automáticamente en la vista unificada con dicho color preseleccionado, preservando al 100% el posicionamiento previo en Google.
- **Optimización de SEO Dinámico por Variación**:
  - `generateMetadata` dinámico según la variación activa (`?color=...`), con títulos y descripciones individualizados por tono textil.
  - Generación de datos estructurados Schema.org `ProductGroup` y `hasVariant` con colección de `Product` y `Offer` por variación.
  - Canónicas inteligentes hacia la variación activa.
- **Optimización GEO para Colombia**:
  - Meta-etiquetas de geolocalización nacional (`geo.region: CO`, `geo.placename: Colombia`, coordenadas ICBM).
  - Schema.org con `areaServed` para Colombia y logística Coordinadora.
  - Banner interactivo de confianza GEO en la ficha de producto con mención a cobertura en Bogotá, Medellín, Cali, Barranquilla, Bucaramanga, Pereira y más de 1.100 municipios.
- **Selector Avanzado de Variaciones de Color (`ClientProductView.tsx`)**:
  - Buscador reactivo en vivo de tonos (ej: "Negro", "Lila", "Menta").
  - Píldoras de filtro por familias de color (Azules, Rojos/Rosados, Verdes, Amarillos/Cálidos, Neutros/Medios, Oscuros, Neón, Morados).
  - Indicadores visuales de stock por tono (Disponible vs Agotado).
  - Actualización sin recarga de URL en el navegador (`window.history.replaceState`) para compartir enlaces directos a colores específicos.
  - Sincronización real con el carrito de compras: cada variante añade al carrito su ID original de Sanity para completar pagos con Wompi o Contraentrega.

## [2026-09-17] - Corrección Urgente de Checkout y Desbloqueo de Pagos (Wompi y Contraentrega)

### Corregido
- **Desbloqueo de Botón de Pago en Móviles y Desktop (`app/checkout/page.tsx`)**:
  - Se eliminó el bloqueo rígido `disabled={!acceptTerms || !acceptDataPolicy}` que inhabilitaba la interacción (`pointer-events-none`) sin explicarle al usuario la causa en dispositivos táctiles.
  - Los términos y política de datos ahora vienen marcados (`true`) por defecto para reducir la fricción en el funnel.
  - Si un usuario desmarca las casillas e intenta pagar, el sistema ya no se queda congelado: dispara un `toast` informativo y realiza auto-scroll suave directo a la casilla correspondiente.
- **Eliminación de Error Silencioso de Validación Radix UI Select**:
  - Se retiró el atributo `required` nativo de los componentes `<Select>` de Departamento y Ciudad que inyectaba inputs ocultos inalcanzables (`An invalid form control with name='' is not focusable`), provocando que el navegador abortara el envío silenciosamente.
  - Se implementó validación programática amigable campo por campo con feedback visual vía `sonner` (`toast.error`) y enfoque automático al campo faltante.
- **Carga Asíncrona Resiliente de Pasarela Wompi**:
  - Función `ensureWompiLoaded()` para garantizar que `WidgetCheckout` esté disponible antes de invocar la apertura del modal, eliminando errores de red intermitentes.
  - Saneamiento estricto de teléfono móvil (`cleanPhone`: 10 dígitos colombianos sin código internacional duplicado) y documento de identidad (`cleanDoc`: alfanumérico) requeridos por el widget de Wompi.
  - Prevención de desorientación de usuario: se eliminó el scroll forzado a la cabecera al pulsar pagar y se corrigió el cierre del modal de Wompi (si el usuario cierra el modal sin pagar, no es redirigido a confirmación vacía, sino que permanece en el checkout con un aviso claro).
  - Liberación segura de banderas de estado (`isTransactionProcessing.current` e `isLoading`) en todos los bloques `finally` para impedir que el botón quede bloqueado permanentemente tras un reintento.
- **Umbral de Pago Contraentrega**:
  - Se redujo el monto mínimo de Contraentrega de $50.000 a $20.000 COP para permitir pedidos comunes de pocas unidades o metraje accesible.

## [2026-09-17] - Rediseño de Página de Error 404 con Mascota Textil

### Añadido
- **Componente `components/not-found-search.tsx`**: Barra de búsqueda interactiva cliente para recuperación inmediata de usuarios extraviados en la página 404.
- **Animaciones en `app/globals.css`**: Keyframes `.animate-float-gentle` y `.animate-shadow-breathe` con soporte estricto a accesibilidad `@media (prefers-reduced-motion: reduce)`.
- **`PROJECT_CONTEXT.md`**: Documento de contexto del proyecto según directrices globales.

### Modificado
- **`app/not-found.tsx`**:
  - Implementación de la imagen 3D de la mascota camaleón descansando sobre el rollo de tela (`public/404.png`).
  - Estructuración responsiva optimizada: Grid de 2 columnas para PC y flujo vertical armónico para pantallas móviles.
  - Corrección de semántica HTML5 (uso de `<section>` en lugar de `<main>` anidado dentro de `RootLayout`).
  - Jerarquía estricta de encabezados con un único `<h1>` para SEO.
  - Inclusión de metadata de página para SEO.
  - Píldoras de navegación rápida con scroll horizontal táctil en móviles.
- **`app/producto/[slug]/not-found.tsx`**:
  - Corrección semántica del contenedor principal a `<section>`.
