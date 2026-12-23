import { NextRequest, NextResponse } from "next/server"

/**
 * Destino del botón «Modificar dirección» de los avisos de WhatsApp: abre el WhatsApp de e-commerce con el
 * número del pedido ya escrito. Lo usan mensajes ya enviados: no cambiar la ruta.
 */
export function GET(req: NextRequest) {
  const pedido = req.nextUrl.searchParams.get("pedido") || ""
  const numero = /^[\w-]{1,40}$/.test(pedido) ? ` #${pedido}` : ""
  const texto = `Hola, necesito modificar la dirección de mi pedido${numero} de Telas Real.`
  return NextResponse.redirect(`https://wa.me/573159021516?text=${encodeURIComponent(texto)}`, 307)
}
