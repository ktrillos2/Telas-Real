/**
 * Telas Real · Solicitudes B2B → Google Sheet
 *
 * Pega este código en el Sheet «Solicitudes B2B - Formulario Empresarial telasreal.com»:
 *   Extensiones → Apps Script → borra lo que haya, pega esto y guarda.
 * Si lo creaste como proyecto aparte (script.google.com → Nuevo proyecto), pon en SHEET_ID el ID del
 * Sheet: lo que va entre /d/ y /edit en su dirección.
 * Luego: Implementar → Nueva implementación → tipo «Aplicación web»
 *   - Ejecutar como: Yo
 *   - Quién tiene acceso: Cualquier usuario
 * Copia la URL que termina en /exec y ponla en Vercel como B2B_SHEET_WEBHOOK_URL.
 * La misma clave de abajo va en Vercel como B2B_SHEET_SECRET.
 */
const SECRET = 'PEGA_AQUI_LA_CLAVE'
const SHEET_NAME = 'Solicitudes'
const SHEET_ID = '' // vacío si el script se creó desde el Sheet (Extensiones → Apps Script)

function doPost(e) {
  let data = {}
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}')
  } catch (err) {
    return reply({ ok: false, error: 'json' })
  }
  if (!SECRET || data.secret !== SECRET) return reply({ ok: false, error: 'clave' })

  // Evita que un texto que empiece con = + - @ se tome como fórmula
  const text = (v) => {
    const s = String(v == null ? '' : v).slice(0, 3000)
    return /^[=+\-@]/.test(s) ? "'" + s : s
  }
  const intereses = Array.isArray(data.intereses) ? data.intereses.join(', ') : data.intereses

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    const book = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActive()
    const sheet = book.getSheetByName(SHEET_NAME) || book.getSheets()[0]
    sheet.appendRow([
      Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm'),
      text(data.nombre),
      text(data.correo),
      text(data.telefono),
      text(data.ciudad),
      text(intereses),
      text(data.volumen),
      text(data.necesidad),
    ])
  } finally {
    lock.releaseLock()
  }
  return reply({ ok: true })
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}
