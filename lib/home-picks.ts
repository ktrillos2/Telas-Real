import { stegaClean } from "next-sanity"
import { ACTIVE_BADGE_PROJECTION } from "@/lib/badge"
import { baseIsAutomaticPrice, effectiveSalePrice, isPriceTier, isPromotionActive, type PromotionSettings } from "@/lib/promotions"

/**
 * Telas elegidas a mano para las secciones del inicio (Sanity → "Configuración Tienda Inicio"):
 * Ofertas (sección y pestaña OFERTAS) y Lo más vendido. Las elegidas van primero, en el orden del admin,
 * y el catálogo completa el resto (o solo se muestran las elegidas si así se marca).
 */

/** Campos de producto que usan las tarjetas del inicio. */
export const HOME_PRODUCT_PROJECTION = `{
  _id,
  "name": title,
  "slug": slug.current,
  price,
  pricePerKilo,
  "salePrice": coalesce(salePrice, sale_price),
  "image": images[0].asset->url + "?auto=format&w=600&h=600&fit=crop&q=80",
  "imageAlt": images[0].alt,
  "images": images[0..5]{ "src": asset->url + "?auto=format&w=600&h=600&fit=crop&q=80", "id": _key },
  "categories": categories[]->{ "slug": slug.current },
  stockStatus,
  stock_status,
  ${ACTIVE_BADGE_PROJECTION},
  _createdAt,
  "categorySlugs": categories[]->slug.current,
  colorGroup,
  "colorGroupCount": count(*[_type == "product" && defined(^.colorGroup) && lower(colorGroup) == lower(^.colorGroup) && stockStatus != "outOfStock" && stock_status != "outofstock"])
}`

export const HOME_PICKS_QUERY = `*[_type == "homeStore"][0]{
  "ofertas": ofertasProducts[]->${HOME_PRODUCT_PROJECTION},
  "ofertasOnlySelected": ofertasOnlySelected == true,
  "bestSellers": bestSellersProducts[]->${HOME_PRODUCT_PROJECTION},
  "bestSellersOnlySelected": bestSellersOnlySelected == true
}`

export interface HomePicks {
  ofertas?: any[] | null
  ofertasOnlySelected?: boolean
  bestSellers?: any[] | null
  bestSellersOnlySelected?: boolean
}

// Agotada si cualquiera de los dos campos lo dice (igual que los filtros GROQ).
// stegaClean: en desarrollo y en las vistas previas de Vercel Sanity agrega caracteres invisibles al texto
export const isOutOfStock = (p: any) =>
  [p?.stockStatus, p?.stock_status].some((value) => {
    const status = String(stegaClean(value) || "").toLowerCase()
    return status === "outofstock" || status === "agotado" || status === "exhausted"
  })

/** Producto de Sanity → props de la tarjeta. */
export function mapHomeProduct(p: any) {
  return {
    id: p._id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    pricePerKilo: p.pricePerKilo,
    regularPrice: p.price,
    regular_price: p.price,
    salePrice: p.salePrice || p.sale_price,
    sale_price: p.salePrice || p.sale_price,
    image: p.image || "/placeholder.svg",
    images: p.images || [],
    imageAlt: p.imageAlt,
    categories: p.categories || [],
    is_in_stock: !isOutOfStock(p),
    badge: p.badge,
    badgeStyle: p.badgeStyle,
    offerBadgeText: p.offerBadgeText,
    _createdAt: p._createdAt,
    colorGroup: p.colorGroup,
    colorGroupCount: p.colorGroupCount,
    categorySlugs: p.categorySlugs,
  }
}

/** ¿La tela está rebajada? (precio de oferta, % del evento activo, etiqueta o categoría "oferta") */
export function isOfferProduct(p: any, promo?: PromotionSettings | null): boolean {
  const regular = Number(p.price ?? p.regularPrice) || 0
  const manual = Number(p.salePrice ?? p.sale_price) || 0
  if (manual > 0 && manual < regular) return true
  if (promo && effectiveSalePrice(regular, manual, { slug: p.slug, categorySlugs: p.categorySlugs || [] }, promo) > 0) return true
  if (p.badge && /oferta/i.test(String(p.badge))) return true
  return Boolean(p.categorySlugs?.some((c: string) => /oferta/i.test(c || "")))
}

/** Elegidas (sin agotadas ni repetidas) primero y luego el resto, o solo las elegidas. */
export function mergePicked<T extends { id?: string; slug?: string }>(selected: T[], rest: T[], onlySelected: boolean): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  const push = (p: T) => {
    const key = String(p.slug || p.id || "")
    if (!key || seen.has(key)) return
    seen.add(key)
    out.push(p)
  }
  selected.forEach(push)
  // "Solo las elegidas" sin ninguna elegida = se usa el catálogo (para no dejar la sección vacía)
  if (!onlySelected || out.length === 0) rest.forEach(push)
  return out
}

/**
 * Telas que la promoción activa rebaja en su precio (para buscarlas en Sanity sin traer todo el catálogo).
 * all = la promoción aplica a todas las telas.
 */
export function promotionScope(promo?: PromotionSettings | null): { all: boolean; cats: string[]; prods: string[] } {
  const none = { all: false, cats: [] as string[], prods: [] as string[] }
  if (!promo || !isPromotionActive(promo)) return none
  const priceTiers = (promo.tiers || []).filter(isPriceTier)
  const base = baseIsAutomaticPrice(promo)
  if (!priceTiers.length && !base) return none
  const list = (l?: string[] | null) => (l || []).filter(Boolean)
  const cats = new Set([...list(promo.applicableCategories), ...priceTiers.flatMap((t) => list(t.applicableCategories))])
  const prods = new Set([...list(promo.applicableProducts), ...priceTiers.flatMap((t) => list(t.applicableProducts))])
  // Sin categorías ni productos en el evento, toda tela queda rebajada (ver eventPercentFor)
  const eventLimited = list(promo.applicableCategories).length > 0 || list(promo.applicableProducts).length > 0
  return { all: !eventLimited, cats: [...cats], prods: [...prods] }
}

/** Filtro GROQ de telas posiblemente rebajadas (se confirma después con isOfferProduct). */
export const OFFER_CANDIDATE_FILTER = `(
  (defined(salePrice) && salePrice > 0) || (defined(sale_price) && sale_price > 0) ||
  badge match "*oferta*" || count((categories[]->slug.current)[@ match "*oferta*"]) > 0 ||
  $promoAll || slug.current in $promoProds || count((categories[]->slug.current)[@ in $promoCats]) > 0
)`

export const offerCandidateParams = (promo?: PromotionSettings | null) => {
  const scope = promotionScope(promo)
  return { promoAll: scope.all, promoCats: scope.cats, promoProds: scope.prods }
}
