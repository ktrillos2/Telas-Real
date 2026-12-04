/**
 * Revisión de configuración del admin: campos importantes vacíos o desactualizados.
 * La usa el chat de ayuda cuando preguntan «¿falta configurar algo?». Lee lo publicado
 * (lo que ve la web) con la sesión del admin; no cambia nada.
 */

export type ConfigIssue = {
  /** "importante": la web queda incompleta o usa un valor por defecto; "sugerido": mejora opcional */
  level: "importante" | "sugerido"
  text: string
  /** id de la tarea en lib/admin-map.ts (botón «Ir») */
  entryId: string
}

export const CONFIG_CHECK_QUERY = `{
  "wa": *[_id == "whatsappSettings"][0]{ whatsappNumber, ecommerceWhatsappNumber, whatsappMessage },
  "global": *[_id == "globalSettings"][0]{ supportEmail, reminderEmail, enableDispatchReminders, dispatchCutoffHour },
  "header": *[_id == "header"][0]{ "logo": defined(logo), "menu": count(menu), hasCountdown, countdownTarget },
  "footer": *[_id == "footer"][0]{ "phone": contactInfo.phone, "email": contactInfo.email, "socials": count(socials[defined(url)]) },
  "store": *[_id == "storeSettings"][0]{ "seoText": defined(homeSeoText) },
  "banners": *[_id == "homeBanners"][0]{ "active": count(banners[isActive != false]) },
  "home": *[_id == "homeStore"][0]{ "sub": count(sublimadosProducts), "uni": count(unicolorProducts) },
  "cart": *[_id == "abandonedCartSettings"][0]{ _id },
  "ai": *[_id == "aiAdvisorSettings"][0]{ "instructions": defined(instructions) }
}`

const empty = (v: unknown) => v === null || v === undefined || String(v).trim() === ""

/** Recibe el resultado de CONFIG_CHECK_QUERY y devuelve lo que falta, primero lo importante */
export function findConfigIssues(d: any, now = Date.now()): ConfigIssue[] {
  const out: ConfigIssue[] = []
  const add = (level: ConfigIssue["level"], text: string, entryId: string) => out.push({ level, text, entryId })
  const wa = d?.wa, g = d?.global, h = d?.header, f = d?.footer

  if (empty(wa?.whatsappNumber)) add("importante", "WhatsApp → «WhatsApp de Contacto» está vacío.", "whatsapp-numero")
  if (empty(wa?.ecommerceWhatsappNumber))
    add("importante", "WhatsApp → «WhatsApp de e-commerce (mensajes con código)» está vacío: los pedidos y carritos van al número por defecto +57 315 902 1516. Escríbelo para confirmarlo.", "whatsapp-numero")
  if (empty(wa?.whatsappMessage)) add("sugerido", "WhatsApp → «Mensaje de WhatsApp» del botón flotante está vacío.", "whatsapp-numero")

  if (empty(g?.supportEmail)) add("importante", "Datos generales → «Correo de Soporte» está vacío.", "datos-generales")
  if (g?.enableDispatchReminders && empty(g?.reminderEmail))
    add("importante", "Datos generales → los recordatorios de despacho están activos pero «Correo de Recordatorios» está vacío.", "datos-generales")
  if (empty(g?.dispatchCutoffHour)) add("sugerido", "Datos generales → «Hora de Corte de Despacho» está vacía (se usa 13 = 1:00 p. m.).", "datos-generales")

  if (h && !h.logo) add("importante", "Encabezado → falta el «Logo Principal».", "logo")
  if (h && !h.menu) add("importante", "Encabezado → el «Menú Principal» está vacío.", "menu-principal")
  if (h?.hasCountdown && h.countdownTarget && Date.parse(h.countdownTarget) < now)
    add("importante", "Encabezado → el contador regresivo está activo con una fecha que ya pasó.", "contador")

  if (empty(f?.phone) || empty(f?.email)) add("importante", "Pie de página → falta el teléfono o el correo de contacto.", "pie-de-pagina")
  if (f && !f.socials) add("sugerido", "Pie de página → no hay redes sociales con enlace.", "pie-de-pagina")

  if (d?.banners && !d.banners.active) add("importante", "Inicio → no hay banners activos en el carrusel principal.", "inicio-banners")
  if (d?.home && (!d.home.sub || !d.home.uni)) add("sugerido", "Inicio → «Nuestra Tienda» no tiene telas elegidas para Sublimados o Unicolor (se llenan solas).", "inicio-vitrinas")
  if (d?.store && !d.store.seoText) add("sugerido", "Inicio → el texto SEO del final de la página está vacío (ayuda a salir en Google).", "inicio-seo")

  if (!d?.cart) add("sugerido", "Recuperación de carritos abandonados → aún no se ha guardado su configuración.", "carritos-abandonados")
  if (!d?.ai?.instructions) add("sugerido", "Asesor de telas (IA) → «Instrucciones del asesor» está vacío.", "asesor-instrucciones")

  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === "importante" ? -1 : 1))
}

/** ¿La pregunta es «qué falta configurar»? (habla de configuración/campos y de algo faltante) */
export const isConfigCheckQuestion = (q: string) =>
  /(config\w*|campos?|ajustes?)/i.test(q) && /(falt\w*|pendient\w*|vac[ií]\w*|incomplet\w*|revis\w*|chequ\w*|algo)/i.test(q)
