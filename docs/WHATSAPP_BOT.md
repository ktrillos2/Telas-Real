# WhatsApp de Telas Real

## Bot oficial (API de Meta, panel de K&T) — diciembre 2026

Los avisos al cliente salen por el número oficial de Telas Real con plantillas aprobadas por Meta (`lib/whatsapp/kt.ts`).
**Se activa con `KT_WHATSAPP_KEY` en Vercel.** Con la llave, todo sale por aquí y nada por el bot anterior (sin mensajes dobles); sin ella, sigue el bot de Railway.

| Momento | Plantilla | Variables |
|---|---|---|
| Pago aprobado | `telasreal_pago_recibido` | nombre, pedido, total, enlace |
| Contraentrega | `telasreal_pedido_contraentrega` | nombre, pedido, total, enlace |
| Pedido en proceso que no figura pagado en línea (WhatsApp) | `telasreal_pedido_confirmado` | nombre, pedido, total, enlace |
| Enviado con guía | `telasreal_pedido_enviado` | nombre, pedido, transportadora, guía, enlace de rastreo |
| Enviado sin guía o con transportadora sin página de rastreo conocida | `telasreal_pedido_en_camino` | nombre, pedido |
| Listo para recoger en tienda | `telasreal_pedido_listo_recoger` | nombre, pedido |
| Entregado | `telasreal_calificar_pedido` (encuesta 1 a 5) | nombre, pedido |
| Carrito abandonado sin / con cupón | `telasreal_carrito_recordatorio` / `telasreal_carrito_descuento` | nombre, total, enlace / nombre, descuento, cupón, enlace |

Activación:
1. En el panel de K&T: Telas Real → Configurar → «Conexión con la tienda» → crear la llave.
2. En Vercel (Production): `KT_WHATSAPP_KEY` con esa llave, y volver a desplegar.
3. En el panel, dirección del aviso `https://www.telasreal.com/api/whatsapp/survey` y, como secreto, la misma llave: así las calificaciones quedan en el pedido.
4. Probar con «Enviar mensaje de prueba» en `/admin/whatsapp`. Después se puede apagar el servicio de Railway.

- El momento de cada aviso, el horario y los reintentos no cambian (ver «Automatizaciones»). El panel además envía cada plantilla una sola vez por pedido.
- El texto es el de la plantilla: los «Mensajes automáticos» de Sanity solo aplican al bot anterior.
- Para volver al bot anterior: borrar `KT_WHATSAPP_KEY` y volver a desplegar.

---

# Bot anterior — diagnóstico y migración a Baileys

## Problema reportado

En local el bot enviaba mensajes. En Railway los logs mostraban "conectado" y "enviado", pero el mensaje nunca llegaba.

## Causas encontradas en el bot anterior (whatsapp-web.js)

1. **Reportaba "enviado" sin confirmación.** `/send` esperaba solo 3,5 s a `sendMessage`. Si no respondía, lo daba por enviado (`sent = { id: 'enviado' }`) y devolvía `success: true`. En Railway, con menos CPU y Chromium más lento, eso pasaba siempre: el log decía "Entregado" aunque el mensaje nunca saliera.
2. **Versión de WhatsApp Web fijada a mano** (`2.3000.1049703040-alpha`, descargada de un repositorio de terceros). Cuando WhatsApp la deja de aceptar, la sesión "conecta", pero los envíos quedan pendientes.
3. **Chromium headless en un contenedor** con un User-Agent de Windows falso. Es frágil por memoria, por `/dev/shm` y por la detección de automatización. En local se usaba el Google Chrome del Mac, que se comporta distinto.
4. **Errores silenciados.** `uncaughtException` y `unhandledRejection` solo mostraban una advertencia, así que los fallos internos de Puppeteer no se veían.
5. **Sesión en disco efímero.** `.wwebjs_auth` se perdía en cada despliegue si no había un Volume.
6. **Posible restricción de la cuenta (error 463).** WhatsApp puede bloquear temporalmente que una cuenta vinculada inicie chats nuevos. whatsapp-web.js no lo mostraba; el mensaje simplemente no salía.

## Solución implementada: Baileys

`@whiskeysockets/baileys` 7.0.0-rc14 (la etiqueta `latest` en npm, de julio de 2026) habla directamente con los servidores de WhatsApp por WebSocket, el mismo protocolo que WhatsApp Web, **sin navegador**.

- **Sin Chromium ni Puppeteer.** La imagen es mucho más liviana y no hay procesos de navegador que se cuelguen.
- **Versión del protocolo automática** (`fetchLatestBaileysVersion`).
- **Confirmación real.** `/send` solo responde `success: true` cuando el servidor de WhatsApp confirma la recepción (✓). Si no, devuelve un error con código:

| Código | HTTP | Significado |
|---|---|---|
| `NOT_CONNECTED` | 503 | El bot no está vinculado o perdió la conexión |
| `NOT_ON_WHATSAPP` | 422 | El número no tiene WhatsApp |
| `ACCOUNT_RESTRICTED` | 429 | WhatsApp restringió a la cuenta para iniciar chats nuevos (error 463) |
| `ACK_TIMEOUT` | 504 | WhatsApp no confirmó en 20 s |
| `SEND_ERROR` | 502 | Otro rechazo del servidor |

- **Reintentos de cifrado** (`getMessage`). Se guardan los mensajes enviados recientes para reenviarlos si el teléfono del destinatario lo pide. Así se evita el "Esperando el mensaje" en el celular del cliente.
- **Identificadores LID** resueltos por la librería (antes había un ID `@lid` escrito a mano en el código).
- **Reconexión** con espera creciente. Si la sesión se cierra desde el celular, se borra y se genera un QR nuevo.
- **QR protegido.** La página pública `/` ya no muestra el QR sin el token (`/?token=SECRETO`), porque cualquiera que lo escaneara podía vincular su propio celular al bot. El panel `/admin/whatsapp` sigue funcionando igual.
- **Código de vinculación** como alternativa al QR: `POST /pairing-code { "phone": "3001234567" }`. En el celular: Dispositivos vinculados → Vincular con número de teléfono.
- **`GET /health`** para el healthcheck de Railway.

El contrato HTTP que usa Next.js (`/status`, `/qr`, `/send`, `/test`, `/logout`, `/refresh-qr`) no cambió.

## Configuración en Railway (obligatoria)

1. **Volume.** Crear un Volume en el servicio del bot montado en `/data`. Sin él, cada despliegue borra la sesión y hay que volver a escanear el QR. La imagen ya usa `WHATSAPP_AUTH_PATH=/data/baileys_auth`.
2. **Variables del servicio:**
   - `WHATSAPP_API_SECRET`: un valor largo y aleatorio (por ejemplo, `openssl rand -hex 32`). **El mismo** debe estar en Vercel (Next.js). Es **obligatorio**: el código ya no tiene un valor por defecto y, sin él, el bot rechaza todas las peticiones (503) y la web no puede enviar mensajes.
   - **Rotarlo:** el valor que estaba escrito en el código quedó en el historial de git y lo detectó el escáner de secretos ("Generic High Entropy Secret"). Hay que generar uno nuevo; no reutilizar el anterior.
   - `WHATSAPP_TEST_MODE=false` cuando se quiera que el bot responda a todos los clientes.
   - Opcional: `WHATSAPP_LOG_LEVEL=info` para diagnosticar.
3. **Una sola instancia.** No tener el bot corriendo en local y en Railway con la misma sesión. Con una sola réplica, si aparece `connectionReplaced` en los logs, había otra instancia conectada.
4. Tras el primer despliegue, **volver a vincular** el número: la sesión de whatsapp-web.js no es compatible con Baileys. Hacerlo desde `/admin/whatsapp`, desde `https://<bot>.up.railway.app/?token=SECRETO` o con el código de vinculación.

## Desarrollo local

```bash
cd services/whatsapp-bot && npm install   # solo la primera vez
cd ../.. && pnpm whatsapp:bot
```

## Si aparece `ACCOUNT_RESTRICTED` (error 463)

No es un fallo del código: WhatsApp limita a la cuenta para iniciar conversaciones nuevas. Suele pasar con números nuevos o que envían muchos mensajes a contactos que nunca les han escrito. Qué hacer:
- Esperar a que se levante la restricción y reducir el volumen de mensajes a contactos nuevos.
- Usar un número con historial (no recién creado).
- Para notificaciones de pedidos a gran escala, la vía estable es la **API oficial de WhatsApp Business (Cloud API de Meta)**. Requiere verificar el negocio y aprobar plantillas, y cobra por conversación, pero no tiene riesgo de bloqueo. Baileys y whatsapp-web.js son clientes no oficiales: WhatsApp puede restringir o banear cuentas que los usen para envíos masivos.

## Automatizaciones (octubre 2026)

| Momento | Mensaje | Cómo se dispara |
|---|---|---|
| Pago aprobado (Wompi) o pedido contraentrega / pago en tienda | Confirmación de compra con detalle, total y enlace al pedido | Al confirmarse el pago (webhook de Wompi o página de confirmación). Reintento por cron si el bot estaba caído. |
| Estado **Enviado** en el admin | Despacho con transportadora y guía (o "listo para recoger" si es recogida en tienda) | Cron `/api/cron/order-whatsapp` cada 10 min |
| Estado **Entregado** en el admin | Agradecimiento + encuesta 1 a 5 + enlaces para reseñar los productos | Cron `/api/cron/order-whatsapp` cada 10 min |
| El cliente responde la encuesta | Agradecimiento según la nota; la nota queda en el pedido ("Encuesta WhatsApp") | Bot → `POST /api/whatsapp/survey` |
| Nota de 3 o menos | El bot pide el motivo; correo de alerta a `SURVEY_ALERT_EMAIL` (por defecto tiendavirtual@telasreal.com) con la nota y luego con el comentario | Bot → `POST /api/whatsapp/survey` |

- Cada mensaje de pedido se envía **una sola vez** (marcas `whatsappConfirmationSent`, `whatsappDispatchSent`, `whatsappSurveySent`, reservadas con `ifRevisionId`).
- El cron solo mira pedidos modificados en los últimos 3 días y solo envía de 7:00 a. m. a 8:59 p. m. (hora Colombia).
- El bot no repite el menú más de una vez cada 6 h por chat y se queda callado 12 h en un chat donde un asesor escribió desde el celular.
- Las encuestas pendientes se guardan en `/data/bot-state.json` (Volume) y se pueden responder durante 7 días.

### Variables nuevas
- Vercel: `CRON_SECRET` (recomendado; Vercel lo envía a los cron), `SURVEY_ALERT_EMAIL` (opcional).
- Railway: `WHATSAPP_WEB_URL` (opcional, por defecto `https://www.telasreal.com`): dirección de la web a la que el bot envía las calificaciones.

## Textos editables (Sanity → Whatsapp → Mensajes automáticos)

- Documento único `whatsappMessages`. Pestaña **Pedidos**: compra confirmada (envío / recoger en tienda), pedido enviado, listo para recoger y encuesta. Pestaña **Respuestas del bot**: bienvenida, menú, opciones 1 a 5 y agradecimientos de la encuesta.
- Variables entre llaves: `{nombre}`, `{pedido}`, `{total}`, `{productos}`, `{direccion}`, `{transportadora}`, `{guia}`, `{enlaceRastreo}`, `{enlacePedido}`, `{enlacesResena}`, `{nota}`, `{estrellas}`. Las líneas cuya variable queda vacía (ej. sin guía) se quitan solas.
- Campo vacío = texto por defecto (`lib/whatsapp/messages.ts`; las respuestas del bot también en `services/whatsapp-bot/bot-replies.mjs`, mantener iguales).
- Los mensajes de pedidos los arma la web (cambios en máximo ~1 min). El bot lee sus respuestas de `GET /api/whatsapp/messages` (con `WHATSAPP_API_SECRET`) al iniciar y cada 5 minutos.

## Sin respuestas automáticas (octubre 2026)

El bot **no responde** los mensajes que escriben los clientes (los atiende el equipo desde el celular). Solo envía las automatizaciones por cambio de estado del pedido (compra confirmada, enviado / listo para recoger, entregado con encuesta) y el mensaje de prueba del panel. Si el cliente responde la encuesta con un número del 1 al 5, la nota se guarda en el pedido en silencio; con nota de 3 o menos, el siguiente mensaje (en 2 horas) se guarda como comentario y llega el correo de alerta. Los textos del menú del bot quedan ocultos en Sanity.
