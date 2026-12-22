import { createHmac, timingSafeEqual } from "crypto"

/**
 * Enlace firmado a la página de un pedido. Los números de pedido son consecutivos, así que el número
 * solo no basta para ver nombre, dirección o documento: el enlace que recibe el cliente lleva esta firma.
 */

const secret = () => process.env.NEXTAUTH_SECRET || process.env.SANITY_API_TOKEN || ""

export function orderAccessToken(rawOrderId: string): string {
  const key = secret()
  if (!key) return ""
  const orderId = String(rawOrderId).replace(/^drafts\./, "")
  return createHmac("sha256", key).update(`pedido:${orderId}`).digest("hex").slice(0, 32)
}

export function isValidOrderAccessToken(rawOrderId: string, token: unknown): boolean {
  const expected = Buffer.from(orderAccessToken(rawOrderId))
  const provided = Buffer.from(typeof token === "string" ? token : "")
  return expected.length > 0 && provided.length === expected.length && timingSafeEqual(provided, expected)
}
