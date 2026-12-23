/**
 * Bot de WhatsApp oficial (API de Meta) del panel de K&T. Envía plantillas de Telas Real aprobadas por Meta.
 *
 * Se activa con KT_WHATSAPP_KEY (la llave de "Conexión con la tienda" del panel). Mientras exista esa llave,
 * todos los mensajes salen por aquí y ninguno por el bot anterior de Railway: así no llegan dobles.
 */

const DEFAULT_URL = "https://panel.kytcode.lat/api/tienda/notificar"
const TIMEOUT_MS = 30_000
const MAX_VALUE_LENGTH = 500

export type KtTemplate =
  | "telasreal_pago_recibido"
  | "telasreal_pedido_contraentrega"
  | "telasreal_pedido_confirmado"
  | "telasreal_pedido_enviado"
  | "telasreal_pedido_en_camino"
  | "telasreal_pedido_listo_recoger"
  | "telasreal_calificar_pedido"
  | "telasreal_carrito_recordatorio"
  | "telasreal_carrito_descuento"

export interface KtMessage {
  template: KtTemplate
  phone: string
  /** Variables de la plantilla, en orden ({{1}}, {{2}}...) */
  values: Array<string | number>
  /** Con la misma plantilla, referencia y teléfono el panel envía una sola vez aunque se reintente */
  reference: string
  /** Abre la encuesta: la respuesta 1 a 5 vuelve a /api/whatsapp/survey */
  survey?: boolean
}

const apiKey = () => (process.env.KT_WHATSAPP_KEY || "").trim()

export const isKtWhatsAppEnabled = (): boolean => Boolean(apiKey())

/** WHATSAPP_ENABLED=false solo apaga el bot anterior. El oficial se apaga quitando KT_WHATSAPP_KEY. */
export const isWhatsAppActive = (): boolean => isKtWhatsAppEnabled() || process.env.WHATSAPP_ENABLED !== "false"

/** Celular con indicativo (+57 si es un número colombiano de 10 dígitos). "" si no es válido. */
export function internationalPhone(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "").replace(/^00/, "")
  if (digits.length === 10) return digits.startsWith("3") ? `+57${digits}` : ""
  return digits.length >= 11 && digits.length <= 15 ? `+${digits}` : ""
}

// Meta rechaza variables vacías, con saltos de línea o con muchos espacios seguidos
const cleanValue = (value: string | number) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_VALUE_LENGTH)
const cleanReference = (value: string) => String(value).replace(/[^\w#.-]/g, "-").slice(0, 80)

export async function sendKtTemplate(message: KtMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const phone = internationalPhone(message.phone)
  if (!phone) return { success: false, error: "El teléfono del cliente no es un celular válido" }

  try {
    const res = await fetch(process.env.KT_WHATSAPP_URL || DEFAULT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey()}` },
      body: JSON.stringify({
        plantilla: message.template,
        telefono: phone,
        valores: message.values.map(cleanValue),
        referencia: cleanReference(message.reference),
        ...(message.survey ? { encuesta: true } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data?.ok) {
      return { success: false, error: data?.error || `El panel de WhatsApp respondió ${res.status}` }
    }
    return { success: true, messageId: data.id }
  } catch (err: any) {
    return { success: false, error: `No se pudo conectar con el panel de WhatsApp: ${err?.message || err}` }
  }
}
