import type { Metadata } from "next"
import { Check } from "lucide-react"
import { getOrderStatus } from "@/lib/order-status"

export const dynamic = "force-dynamic"

// El enlace lleva la firma del pedido: no se indexa ni se comparte con los sitios que se abren desde aquí
export const metadata: Metadata = {
  title: { absolute: "Estado de tu pedido | Telas Real" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

type Props = { params: Promise<{ numero: string }>; searchParams: Promise<{ t?: string | string[] }> }

const button = "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"

export default async function OrderStatusPage({ params, searchParams }: Props) {
  const [{ numero }, { t }] = await Promise.all([params, searchParams])
  const order = await getOrderStatus(numero, t)

  return (
    <main className="container mx-auto max-w-xl px-4 py-12">
      {!order ? (
        <>
          <h1 className="text-2xl font-light">No encontramos este pedido</h1>
          <p className="mt-3 text-muted-foreground">Abre el enlace completo desde el mensaje de WhatsApp que te enviamos, o escríbenos y te ayudamos.</p>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Pedido #{order.orderNumber}</p>
          <h1 className="mt-1 text-3xl font-light">{order.title}</h1>
          <p className="mt-3 text-muted-foreground">{order.description}</p>

          {order.step >= 0 && (
            <ol className="mt-8 space-y-4">
              {order.steps.map((label, i) => (
                <li key={label} aria-current={i === order.step ? "step" : undefined} className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${i <= order.step ? "bg-primary text-primary-foreground" : "border text-muted-foreground"}`}>
                    {i <= order.step ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={i === order.step ? "font-medium" : i < order.step ? "" : "text-muted-foreground"}>{label}</span>
                </li>
              ))}
            </ol>
          )}

          {order.trackingNumber && (
            <div className="mt-8 rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">{order.carrier}</p>
              <p className="mt-1 break-all font-medium">Guía {order.trackingNumber}</p>
              {order.trackingUrl && (
                <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className={`${button} mt-4 bg-primary text-primary-foreground hover:bg-primary/90`}>
                  Rastrear mi envío
                </a>
              )}
            </div>
          )}
        </>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {order?.canChangeAddress && (
          <a href={`/ayuda/direccion?pedido=${encodeURIComponent(order.orderNumber)}`} className={`${button} border hover:bg-muted`}>
            Modificar dirección
          </a>
        )}
        <a href="/ayuda/soporte" className={`${button} border hover:bg-muted`}>Necesito soporte</a>
      </div>
    </main>
  )
}
