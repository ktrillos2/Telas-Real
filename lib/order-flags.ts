import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"
import { receivedEmailKind } from "@/lib/received-email"

/**
 * Marcas "una sola vez" en el pedido (ej. confirmationEmailSent). Varios procesos pueden intentar
 * lo mismo a la vez (webhook de Wompi, verificación del checkout, página de confirmación): solo el
 * que reserva la marca con ifRevisionId lo hace. Si falla, se libera para reintentar.
 */

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN })

/** Reserva la marca; devuelve el pedido si este proceso la obtuvo, o null si ya estaba puesta. */
export async function claimOrderFlag(rawOrderId: string, flag: string): Promise<any | null> {
  const orderId = String(rawOrderId || "").replace(/^drafts\./, "")
  if (!orderId) return null
  for (let attempt = 0; attempt < 4; attempt++) {
    const order = await client.fetch(`*[_id == $id][0]`, { id: orderId })
    if (!order || order[flag] === true) return null
    try {
      await client.patch(orderId).ifRevisionId(order._rev).set({ [flag]: true }).commit()
      return order
    } catch {
      // Otro proceso modificó el pedido entre la lectura y la escritura: volver a mirar
    }
  }
  return null
}

/** Libera la marca (el envío falló) para que se pueda reintentar. */
export async function releaseOrderFlag(rawOrderId: string, flag: string): Promise<void> {
  const orderId = String(rawOrderId || "").replace(/^drafts\./, "")
  if (!orderId) return
  await client.patch(orderId).set({ [flag]: false }).commit().catch(() => {})
}

/**
 * Reserva el correo de pedido recibido con lo que va a decir (lib/received-email.ts).
 * `release` deja el pedido como estaba si el envío falla, para que el siguiente intento lo repita.
 */
export async function claimReceivedEmail(orderId: string, content: string, paymentMethod: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const order = await client.fetch(`*[_id == $id][0]{ _rev, receivedEmailSent, receivedEmailContent }`, { id: orderId })
    const kind = order && receivedEmailKind(order, content, paymentMethod)
    if (!kind) return null
    try {
      await client.patch(orderId).ifRevisionId(order._rev).set({ receivedEmailSent: true, receivedEmailContent: content }).commit()
    } catch {
      continue // Otro proceso modificó el pedido entre la lectura y la escritura: volver a mirar
    }
    const previous = kind === "new" ? { receivedEmailSent: false } : { receivedEmailContent: order.receivedEmailContent }
    const release = async () => {
      for (let i = 0; i < 4; i++) {
        const now = await client.fetch(`*[_id == $id][0]{ _rev, receivedEmailContent }`, { id: orderId }).catch(() => null)
        // Otro intento ya reservó un correo más nuevo: no se toca
        if (now?.receivedEmailContent !== content) return
        try {
          await client.patch(orderId).ifRevisionId(now._rev).set(previous).commit()
          return
        } catch {
          // El pedido cambió entre la lectura y la escritura: volver a mirar
        }
      }
    }
    return { kind, release }
  }
  return null
}
