import { NextResponse } from "next/server"
import { getBestSellerSlugs } from "@/lib/best-seller"

export const revalidate = 3600

/** Slugs de la tela más vendida (para la etiqueta "MÁS VENDIDO" de las tarjetas y la ficha). */
export async function GET() {
  const slugs = await getBestSellerSlugs()
  return NextResponse.json({ slugs }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } })
}
