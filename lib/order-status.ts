import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"
import { isValidOrderAccessToken } from "@/lib/order-link"
import { trackingLink } from "@/lib/tracking"

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN })

export interface OrderStatusView {
  orderNumber: string
  title: string
  description: string
  /** Etapa actual en `steps`; -1 si el pedido está cancelado */
  step: number
  steps: string[]
  carrier: string
  trackingNumber: string
  trackingUrl: string
  /** La dirección se puede cambiar: es un envío y aún no sale de la bodega */
  canChangeAddress: boolean
}

/** Estado del pedido para quien tiene su enlace firmado. null si no existe o la firma no es de ese pedido. */
export async function getOrderStatus(orderNumber: string, token: unknown): Promise<OrderStatusView | null> {
  if (!/^[\w.-]{1,80}$/.test(orderNumber)) return null
  const order = await client.fetch(
    `*[_type == "order" && !(_id in path("drafts.**")) && (orderNumber == $orderNumber || _id == $orderNumber)][0]{
      _id, orderNumber, status, paymentMethod, deliveryMethod, shippingProvider, carrier, trackingNumber
    }`,
    { orderNumber }
  )
  if (!order || !isValidOrderAccessToken(order._id, token)) return null

  const isPickup = order.deliveryMethod === "pickup" || order.shippingProvider === "pickup"
  const isCod = order.paymentMethod === "cod"
  const steps = ["Recibido", "En preparación", isPickup ? "Listo para recoger" : "Enviado", "Entregado"]
  const preparing = isPickup
    ? "Estamos alistando tus telas. Te avisaremos por WhatsApp cuando puedas recogerlas."
    : "Estamos alistando tus telas. Te avisaremos por WhatsApp cuando salgan de nuestra bodega."

  const states: Record<string, { step: number; title: string; description: string }> = {
    pending: isCod
      ? { step: 1, title: "En preparación", description: preparing }
      : { step: 0, title: "Pendiente de pago", description: "Aún no vemos el pago de este pedido. Si ya pagaste, se confirma en unos minutos." },
    paid: { step: 1, title: "Pago recibido, en preparación", description: preparing },
    processing: { step: 1, title: "En preparación", description: preparing },
    shipped: isPickup
      ? { step: 2, title: "Listo para recoger", description: "Recógelo en la Calle 12 # 38-65, Bogotá, de lunes a viernes de 8:30 a. m. a 5:30 p. m. Presenta el número de pedido y tu documento de identidad." }
      : { step: 2, title: "Enviado", description: "Tu pedido ya salió de nuestra bodega. El tiempo estimado de entrega es de 1 a 3 días hábiles." },
    delivered: { step: 3, title: "Entregado", description: "Tu pedido fue entregado. ¡Gracias por tu compra!" },
    cancelled: { step: -1, title: "Cancelado", description: "Este pedido fue cancelado. Si crees que es un error, escríbenos." },
  }
  const state = states[order.status] || states.pending
  const dispatched = state.step >= 2 && !isPickup
  const trackingNumber = dispatched ? String(order.trackingNumber || "").trim() : ""

  return {
    orderNumber: String(order.orderNumber || order._id),
    ...state,
    steps,
    carrier: trackingNumber ? String(order.carrier || "Coordinadora Mercantil") : "",
    trackingNumber,
    trackingUrl: trackingLink(order.carrier, trackingNumber),
    canChangeAddress: !isPickup && (state.step === 0 || state.step === 1),
  }
}
