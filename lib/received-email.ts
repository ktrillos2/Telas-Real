/**
 * Correo interno "Nuevo pedido - Pendiente de pago". Si el cliente vuelve atrás y cambia el carrito, se
 * reutiliza el mismo pedido: hay que avisar el cambio, pero no repetir el correo en cada reintento de pago.
 */

type Item = { name?: string; designName?: string; customDesignUrl?: string; quantity?: number; price?: number }

/** Resumen de lo que dice el correo (productos y total), sin importar el orden del carrito. */
export function receivedEmailContent(items: Item[], total: number): string {
  const lines = items.map((i) => JSON.stringify([i.name || "", i.designName || "", Number(i.quantity), Number(i.price), ...(i.customDesignUrl ? [i.customDesignUrl] : [])]))
  return JSON.stringify([lines.sort(), Number(total)])
}

/** Qué correo toca: "new" (primera vez), "updated" (cambió lo ya avisado) o null (nada nuevo que decir). */
export function receivedEmailKind(
  order: { receivedEmailSent?: boolean; receivedEmailContent?: string },
  content: string,
  paymentMethod: string,
): "new" | "updated" | null {
  if (order.receivedEmailSent !== true) return "new"
  // Contraentrega se avisa al confirmarse, con los productos finales
  if (paymentMethod === "cod" || !order.receivedEmailContent) return null
  return order.receivedEmailContent === content ? null : "updated"
}
