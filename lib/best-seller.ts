import { groq } from "next-sanity"
import { cachedClient } from "@/sanity/lib/client"
import { findUnifiedFabricConfig } from "@/lib/unified-fabrics"

/**
 * Etiqueta "MÁS VENDIDO": la lleva la tela que más metros vendió en los pedidos confirmados de los
 * últimos 90 días (todos sus colores cuentan juntos). Se recalcula sola cada hora; no se edita a mano.
 * Devuelve los slugs donde debe salir: la tarjeta agrupada (ej. tela-brush-piel-de-durazno) y cada color.
 */
const CONFIRMED = ["paid", "processing", "shipped", "delivered", "completed"]
const DAYS = 90

export async function getBestSellerSlugs(): Promise<string[]> {
  try {
    const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000).toISOString()
    const items: Array<{ slug?: string; colorGroup?: string; name?: string; quantity?: number }> = await cachedClient.fetch(
      groq`*[_type == "order" && !(_id in path("drafts.**")) && status in $statuses && dateTime(_createdAt) > dateTime($since)].items[]{
        "slug": coalesce(product->slug.current, productSlug),
        "colorGroup": product->colorGroup,
        name, quantity
      }`,
      { statuses: CONFIRMED, since },
      { next: { revalidate: 3600 } } as any
    )

    const totals = new Map<string, { meters: number; slugs: Set<string>; colorGroup?: string }>()
    for (const it of items || []) {
      const slug = String(it?.slug || "").trim().toLowerCase()
      const qty = Number(it?.quantity) || 0
      // Insumos (hilos, tijeras) no compiten con las telas
      if (!slug || qty <= 0 || /hilo|tijera|insumo/.test(slug)) continue
      const config = findUnifiedFabricConfig(slug)
      const group = !config && it.colorGroup ? String(it.colorGroup).trim().toLowerCase() : ""
      const key = config ? `u:${config.unifiedSlug}` : group ? `g:${group}` : `p:${slug}`
      const entry = totals.get(key) || { meters: 0, slugs: new Set<string>(), colorGroup: group || undefined }
      entry.meters += qty
      entry.slugs.add(slug)
      if (config) entry.slugs.add(config.unifiedSlug)
      totals.set(key, entry)
    }

    let best: { meters: number; slugs: Set<string>; colorGroup?: string } | null = null
    for (const e of totals.values()) if (!best || e.meters > best.meters) best = e
    if (!best) return []

    // Grupo de colores (herramienta "Agrupar Colores"): la etiqueta sale en todos sus colores
    if (best.colorGroup) {
      const members: string[] = await cachedClient.fetch(
        groq`*[_type == "product" && !(_id in path("drafts.**")) && lower(colorGroup) == $g].slug.current`,
        { g: best.colorGroup },
        { next: { revalidate: 3600 } } as any
      )
      for (const m of members || []) if (m) best.slugs.add(String(m).toLowerCase())
    }
    return Array.from(best.slugs)
  } catch (err) {
    console.error("[más vendido] No se pudo calcular:", err)
    return []
  }
}
