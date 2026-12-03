/**
 * Vínculo "rollo cerrado" → telas por metros. Lo usan la ficha del producto (servidor) y la
 * vista previa del admin, para que ambos vinculen exactamente las mismas telas.
 */

export interface RollLink {
  categories?: string[]
  usages?: string[]
  tones?: string[]
  keywords?: string[]
  products?: string[]
}

export interface RollFabric {
  _id: string
  title?: string
  cats?: string[] | null
  usages?: string[] | null
  tones?: string[] | null
}

/** Proyección GROQ del rollo: referencias convertidas a ids */
export const ROLL_LINK_PROJECTION = `"rollLink": {
  "categories": rollLink.categories[]._ref,
  "usages": rollLink.usages[]._ref,
  "tones": rollLink.tones[]._ref,
  "keywords": rollLink.keywords,
  "products": array::compact([...coalesce(rollLink.products[]._ref, []), ...coalesce(rollFor[]._ref, [])])
}`

/** Proyección GROQ de una tela candidata */
export const ROLL_FABRIC_PROJECTION = `{ _id, title, "cats": categories[]._ref, "usages": usages[]._ref, "tones": tones[]._ref }`

const cleanId = (id: string) => String(id || "").replace(/^drafts\./, "")
const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

const list = (a?: (string | null)[] | null) => (Array.isArray(a) ? a.filter(Boolean).map((x) => cleanId(String(x))) : [])

/** ¿Tiene el rollo algún filtro (sin contar telas a mano)? */
export const hasRollFilters = (link?: RollLink | null) =>
  !!link && (list(link.categories).length > 0 || list(link.usages).length > 0 || list(link.tones).length > 0 || (link.keywords || []).some((k) => norm(k).trim()))

/**
 * Las telas elegidas a mano se vinculan siempre. Con filtros: deben cumplirse todos los filtros
 * usados (categoría Y uso Y tono Y palabras); dentro de cada filtro basta con uno.
 */
export function rollMatchesFabric(link: RollLink | null | undefined, fabric: RollFabric): boolean {
  if (!link) return false
  const id = cleanId(fabric._id)
  if (list(link.products).includes(id)) return true
  if (!hasRollFilters(link)) return false

  const anyOf = (wanted: string[], has?: string[] | null) => wanted.length === 0 || list(has).some((h) => wanted.includes(h))
  if (!anyOf(list(link.categories), fabric.cats)) return false
  if (!anyOf(list(link.usages), fabric.usages)) return false
  if (!anyOf(list(link.tones), fabric.tones)) return false

  const keywords = (link.keywords || []).map((k) => norm(k).trim()).filter(Boolean)
  if (keywords.length) {
    const title = norm(fabric.title)
    if (!keywords.some((k) => k.split(/\s+/).every((w) => title.includes(w)))) return false
  }
  return true
}
