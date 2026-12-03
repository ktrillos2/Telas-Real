/**
 * Promoción por metros / kilos (Sanity → "eventSettings").
 *
 * El mismo cálculo se usa en el carrito (components/cart-sidebar.tsx), en el checkout
 * (app/checkout/page.tsx) y al crear el pedido (app/actions/order.ts), para que el total
 * cobrado en Wompi coincida con el "Total a Pagar" que vio el cliente.
 *
 * Este módulo no importa Sanity: es puro y se puede usar en cliente y servidor.
 */

export type PromotionTier = {
  name?: string
  minKg?: number
  maxKg?: number
  discountType?: "percentage" | "fixed"
  discountValue?: number
  requiresCombo?: boolean
  comboCategorySlug?: string
  comboMinQuantity?: number
  description?: string
  /** Telas a las que aplica esta mecánica (vacío = las del evento) */
  applicableCategories?: string[] | null
  applicableProducts?: string[] | null
}

export type PromotionSettings = {
  isActive?: boolean
  title?: string
  campaignName?: string
  discountType?: "percentage" | "fixed"
  discountPercentage?: number
  discountPromoPercentage?: number
  discountUnit?: "meter" | "kg"
  startDate?: string
  endDate?: string
  eventTag?: string
  discountNoPromo?: number
  discountPromo?: number
  termsAndConditions?: string
  applicableCategories?: string[] | null
  applicableProducts?: string[] | null
  tiers?: PromotionTier[] | null
}

export type PromotionCartItem = {
  name?: string
  slug?: string
  categorySlugs?: string[]
  price: number
  quantity: number
  unit?: string
  weightKg?: number
  hasPromo?: boolean
}

export type PromotionResult = {
  /** Descuento total en COP (0 si no hay promoción activa o no aplica) */
  discount: number
  isActive: boolean
  isMeterUnit: boolean
  isPercentagePromo: boolean
  appliedTierName: string
  /** Metros (o kg estimados) de tela participante */
  totalApplicableUnits: number
  totalApplicableKg: number
  threadCount: number
}

/**
 * Promoción activa, publicada (sin borradores) y con la misma forma en cliente y servidor.
 * Si hubiera varias activas, todos toman la editada más recientemente.
 */
export const ACTIVE_PROMOTION_QUERY = `*[_type == "eventSettings" && isActive == true && !(_id in path("drafts.**"))] | order(_updatedAt desc)[0]{
  isActive,
  title,
  campaignName,
  discountType,
  discountPercentage,
  discountPromoPercentage,
  discountUnit,
  startDate,
  endDate,
  eventTag,
  discountNoPromo,
  discountPromo,
  termsAndConditions,
  "applicableCategories": applicableCategories[]->slug.current,
  "applicableProducts": applicableProducts[]->slug.current,
  "tiers": tiers[]{
    name,
    minKg,
    maxKg,
    discountType,
    discountValue,
    requiresCombo,
    "comboCategorySlug": comboCategory->slug.current,
    comboMinQuantity,
    description,
    "applicableCategories": applicableCategories[]->slug.current,
    "applicableProducts": applicableProducts[]->slug.current
  }
}`

export function isPromotionActive(settings: PromotionSettings | null | undefined, now: Date = new Date()): boolean {
  if (!settings?.isActive) return false
  const start = settings.startDate ? new Date(settings.startDate) : null
  const end = settings.endDate ? new Date(settings.endDate) : null
  if (start && now < start) return false
  if (end && now > end) return false
  return true
}

const isThreadItem = (item: PromotionCartItem) =>
  (item.categorySlugs?.some((s) => /hilo/i.test(s)) ?? false) ||
  (item.name?.toLowerCase().includes("hilo") ?? false) ||
  (item.slug?.includes("hilo") ?? false)

export function calculatePromotionDiscount(
  items: PromotionCartItem[],
  settings: PromotionSettings | null | undefined,
  now: Date = new Date()
): PromotionResult {
  const isMeterUnit = settings?.discountUnit !== "kg"
  const isPercentagePromo =
    settings?.discountType === "percentage" ||
    (!settings?.discountType && !settings?.discountNoPromo && !!settings?.discountPercentage)

  const result: PromotionResult = {
    discount: 0,
    isActive: false,
    isMeterUnit,
    isPercentagePromo,
    appliedTierName: "",
    totalApplicableUnits: 0,
    totalApplicableKg: 0,
    threadCount: 0,
  }

  if (!settings || !isPromotionActive(settings, now)) return result
  result.isActive = true

  const applicableCategories = settings.applicableCategories || []
  const applicableProducts = settings.applicableProducts || []
  const hasApplicableCategories = applicableCategories.length > 0
  const hasApplicableProducts = applicableProducts.length > 0

  let unitsNoPromo = 0
  let unitsPromo = 0
  let applicableFabricKg = 0
  let applicableFabricSubtotal = 0
  let threadCount = 0

  for (const item of items || []) {
    const quantity = Number(item.quantity) || 0
    const price = Number(item.price) || 0
    const isThread = isThreadItem(item)
    if (isThread) threadCount += quantity

    const matchesCategory = hasApplicableCategories && (item.categorySlugs?.some((slug) => applicableCategories.includes(slug)) ?? false)
    const matchesProduct = hasApplicableProducts && !!item.slug && applicableProducts.includes(item.slug)
    const matches = (!hasApplicableCategories && !hasApplicableProducts) || matchesCategory || matchesProduct

    if (matches && !isThread) {
      const itemKg = item.unit === "kg" ? quantity : quantity * (Number(item.weightKg) || 0.35)
      applicableFabricKg += itemKg
      // Con mecánicas por tramos, una tela ya rebajada (precio de oferta o precio del evento) no se descuenta otra vez
      if (!(item.hasPromo && settings.tiers?.length)) applicableFabricSubtotal += price * quantity

      const unitCount = isMeterUnit ? quantity : itemKg
      if (item.hasPromo) unitsPromo += unitCount
      else unitsNoPromo += unitCount
    }
  }

  result.totalApplicableUnits = unitsNoPromo + unitsPromo
  result.totalApplicableKg = applicableFabricKg
  result.threadCount = threadCount

  let discount = 0
  if (isPercentagePromo && baseIsAutomaticPrice(settings)) {
    // El % base ya va en el precio de cada tela (tienda, ficha y carrito): no se descuenta otra vez
    discount = 0
  } else if (isPercentagePromo) {
    const tiers = settings.tiers
    if (tiers && tiers.length > 0) {
      let matchedTier: PromotionTier | null = null

      // Preferencia al tramo combo si se cumple la cantidad de hilos.
      // Las mecánicas de precio automático (sin kilos ni combo) ya van en el precio de cada tela.
      for (const tier of tiers.filter((t) => !isPriceTier(t))) {
        const minKg = tier.minKg ?? 0
        const maxKg = tier.maxKg ?? Infinity
        const withinRange = applicableFabricKg >= minKg && (applicableFabricKg <= maxKg || maxKg === 0)
        if (!withinRange) continue

        if (tier.requiresCombo) {
          if (threadCount >= (tier.comboMinQuantity || 1)) {
            matchedTier = tier
            break
          }
        } else if (!matchedTier) {
          matchedTier = tier
        }
      }

      if (matchedTier) {
        result.appliedTierName = `${matchedTier.name || settings.eventTag || "PROMO"} (${matchedTier.discountValue}${matchedTier.discountType === "fixed" ? "$" : "%"})`
        discount =
          matchedTier.discountType === "fixed"
            ? Math.floor(applicableFabricKg) * (matchedTier.discountValue || 0)
            : Math.round(applicableFabricSubtotal * ((matchedTier.discountValue || 0) / 100))
      } else if (applicableFabricKg >= 1 && settings.discountPercentage) {
        result.appliedTierName = `${settings.eventTag || "PROMO"} (${settings.discountPercentage}%)`
        discount = Math.round(applicableFabricSubtotal * (settings.discountPercentage / 100))
      }
    } else {
      const pct = settings.discountPercentage || 0
      result.appliedTierName = `${settings.eventTag || "PROMO"} (${pct}%)`
      discount = Math.round(applicableFabricSubtotal * (pct / 100))
    }
  } else {
    // Monto fijo por metro / kg
    discount =
      Math.floor(unitsNoPromo) * (settings.discountNoPromo || 0) +
      Math.floor(unitsPromo) * (settings.discountPromo || 0)
  }

  result.discount = Math.max(0, discount)
  return result
}

// ---------------------------------------------------------------------------
// Precio automático del evento
// ---------------------------------------------------------------------------

/** Mecánica de "precio automático": % sin kilos mínimos/máximos ni combo. Se ve en el precio de cada tela. */
export function isPriceTier(t: PromotionTier | null | undefined): boolean {
  return (
    !!t &&
    t.discountType !== "fixed" &&
    Number(t.discountValue) > 0 &&
    !(Number(t.minKg) > 0) &&
    !(Number(t.maxKg) > 0) &&
    !t.requiresCombo
  )
}

/**
 * El "Porcentaje de Descuento Base" también es precio automático (rebaja el precio de todas las telas
 * participantes en la tienda, la ficha y el carrito) cuando la promoción es en % y no tiene mecánicas por
 * kilos o combo. Antes solo se descontaba al final del carrito y las telas seguían mostrando el precio normal.
 */
export function baseIsAutomaticPrice(settings: PromotionSettings | null | undefined): boolean {
  if (!settings) return false
  const isPercentage =
    settings.discountType === "percentage" || (!settings.discountType && !settings.discountNoPromo && !!settings.discountPercentage)
  if (!isPercentage || !(Number(settings.discountPercentage) > 0)) return false
  return !(settings.tiers || []).some((t) => !isPriceTier(t))
}

const hasList = (l?: string[] | null) => Array.isArray(l) && l.filter(Boolean).length > 0
const inList = (l: string[] | null | undefined, product: { slug?: string; categorySlugs?: string[] }) =>
  (!!product.slug && (l || []).includes(product.slug)) || (product.categorySlugs || []).some((c) => (l || []).includes(c))

/**
 * % de descuento del evento para una tela. Las mecánicas con sus propias categorías/productos mandan
 * sobre las generales (que usan las del evento). Si varias aplican, gana la de mayor %.
 */
export function eventPercentFor(
  product: { slug?: string; categorySlugs?: string[] },
  settings: PromotionSettings | null | undefined,
  now: Date = new Date()
): number {
  if (!settings || !isPromotionActive(settings, now)) return 0
  const tiers = (settings.tiers || []).filter(isPriceTier)
  // % base como mecánica general (usa las categorías/productos del evento; vacías = todas las telas)
  // (los hilos quedan por fuera, como en el descuento del carrito)
  const isThread = /hilo/i.test(product.slug || "") || (product.categorySlugs || []).some((c) => /hilo/i.test(c))
  if (baseIsAutomaticPrice(settings) && !isThread) {
    tiers.push({ name: settings.eventTag || settings.title, discountType: "percentage", discountValue: Number(settings.discountPercentage) })
  }
  if (!tiers.length) return 0
  const own = tiers.filter((t) => hasList(t.applicableCategories) || hasList(t.applicableProducts))
  const ownMatch = own.filter((t) => inList([...(t.applicableCategories || []), ...(t.applicableProducts || [])], product))
  if (ownMatch.length) return Math.max(...ownMatch.map((t) => Number(t.discountValue)))
  const eventLimited = hasList(settings.applicableCategories) || hasList(settings.applicableProducts)
  const matchesEvent = !eventLimited || inList([...(settings.applicableCategories || []), ...(settings.applicableProducts || [])], product)
  if (!matchesEvent) return 0
  // Telas del evento que no están en ninguna lista: la mecánica sin lista; si todas tienen lista, la de mayor %
  // (así ninguna tela participante queda sin descuento por olvidarla en una mecánica)
  const generic = tiers.filter((t) => !own.includes(t))
  const pool = generic.length ? generic : tiers
  return Math.max(...pool.map((t) => Number(t.discountValue)))
}

/** Precio con el % del evento, redondeado a $50. */
export function applyEventPercent(price: number, pct: number): number {
  const p = Number(price) || 0
  if (!(pct > 0) || p <= 0) return p
  return Math.max(50, Math.round((p * (1 - pct / 100)) / 50) * 50)
}

/**
 * Precio de venta a mostrar y cobrar. El % del evento se aplica sobre el precio de oferta manual
 * si lo hay (los dos descuentos se suman), o sobre el precio normal si no.
 * Ej.: normal $8.500, oferta $4.500, evento 17,24 % → $3.700.
 * Devuelve el precio rebajado (o 0 si no hay rebaja).
 */
export function effectiveSalePrice(
  regularPrice: number,
  manualSalePrice: number | null | undefined,
  product: { slug?: string; categorySlugs?: string[] },
  settings: PromotionSettings | null | undefined
): number {
  const regular = Number(regularPrice) || 0
  const manual = Number(manualSalePrice) || 0
  const base = manual > 0 && manual < regular ? manual : regular
  const pct = eventPercentFor(product, settings)
  const price = pct > 0 ? applyEventPercent(base, pct) : base
  return price < regular ? price : 0
}
