/**
 * Precios por volumen (lista "PRECIOS WEB"): cada referencia de tela tiene precio por metro en 4 niveles
 * según los kilos que se compran (Retail, Medio, Alto, Premium). Como se vende por metro, los kilos se
 * calculan con el rendimiento (m/kg): kg = metros ÷ rendimiento. Así el descuento es el mismo pidiendo
 * en metros o en kilos.
 *
 * Funciones puras: las usan el carrito, el checkout, la ficha y el servidor (createOrder) con los mismos datos.
 */

export type VolumeTierKey = "retail" | "medio" | "alto" | "premium"

export interface PriceListRow {
  _id?: string
  reference?: string
  name: string
  /** sublimado | colores | blanco | crudo */
  tipo: string
  /** Rendimiento en metros por kilo */
  yieldPerKg?: number | null
  retail?: number | null
  medio?: number | null
  alto?: number | null
  premium?: number | null
  /** Palabras que debe tener el nombre del producto ("a|b" = cualquiera, "!x" = no debe tener x) */
  matchTerms?: string[]
  /** Productos asignados a mano (ids) que usan esta fila aunque el nombre no coincida */
  extraProductIds?: string[]
  /** Productos que NO deben usar esta fila */
  excludedProductIds?: string[]
  isActive?: boolean
  /** Kilos de un rollo cerrado de esta tela (vacío = los de la configuración general) */
  rollKg?: number | null
}

export interface VolumeSettings {
  enabled: boolean
  medioFromKg: number
  altoFromKg: number
  premiumFromKg: number
  /** ¿Se suma con las promociones por metros/kg? Si no, se aplica el mayor de los dos */
  stackWithPromotions: boolean
  showTableOnProduct: boolean
  /** Aviso de la ficha. {kg} = kilos del primer nivel, {metros} = metros equivalentes de esa tela */
  productNotice: string
  labels: Record<VolumeTierKey, string>
  /** Venta por rollo cerrado en la ficha: se cobra desde el 2º precio (Medio) aunque no llegue a sus kilos */
  rollSalesEnabled: boolean
  /** Kilos de un rollo cerrado cuando la tela no tiene los suyos */
  defaultRollKg: number
}

export const DEFAULT_VOLUME_SETTINGS: VolumeSettings = {
  enabled: true,
  medioFromKg: 25,
  altoFromKg: 80,
  premiumFromKg: 400,
  stackWithPromotions: false,
  showTableOnProduct: true,
  productNotice: "Recuerda: si llevas más de {kg} kilos (unos {metros} m de esta tela), el precio cambia y tienes un precio preferencial.",
  labels: { retail: "Por cortes", medio: "Mayorista", alto: "Alto volumen", premium: "Premium" },
  rollSalesEnabled: true,
  defaultRollKg: 25,
}

export const TIER_ORDER: VolumeTierKey[] = ["retail", "medio", "alto", "premium"]

export function mergeVolumeSettings(doc: any): VolumeSettings {
  const s = { ...DEFAULT_VOLUME_SETTINGS, labels: { ...DEFAULT_VOLUME_SETTINGS.labels } }
  if (!doc) return s
  if (typeof doc.enabled === "boolean") s.enabled = doc.enabled
  for (const k of ["medioFromKg", "altoFromKg", "premiumFromKg"] as const) {
    if (Number(doc[k]) > 0) s[k] = Number(doc[k])
  }
  if (typeof doc.stackWithPromotions === "boolean") s.stackWithPromotions = doc.stackWithPromotions
  if (typeof doc.showTableOnProduct === "boolean") s.showTableOnProduct = doc.showTableOnProduct
  if (typeof doc.productNotice === "string" && doc.productNotice.trim()) s.productNotice = doc.productNotice.trim()
  if (typeof doc.rollSalesEnabled === "boolean") s.rollSalesEnabled = doc.rollSalesEnabled
  if (Number(doc.defaultRollKg) > 0) s.defaultRollKg = Number(doc.defaultRollKg)
  for (const k of TIER_ORDER) {
    const v = doc[`label_${k}`] ?? doc.labels?.[k]
    if (typeof v === "string" && v.trim()) s.labels[k] = v.trim()
  }
  return s
}

// ---------------------------------------------------------------------------------------------
// Producto → fila de la lista
// ---------------------------------------------------------------------------------------------
export function normalizeText(s: unknown): string {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/jaquard|juquard/g, "jacquard")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

/** Se agrega al nombre de la línea del carrito comprada como rollo cerrado */
export const ROLL_NAME_SUFFIX = " · Rollo cerrado"

/** Nombre del producto sin "X Metros", el descriptor "| Tela Deportiva", "| Tela Liviana"… ni "· Rollo cerrado" */
function productText(name: string): string {
  const t = String(name || "")
    .replace(/\s*·\s*rollo cerrado\b/i, " ")
    .replace(/\|\s*tela\s+[^|(]*/i, " ")
    .replace(/\s+x\s+metros?/i, " ")
  return ` ${normalizeText(t)} `
}

const STRONG_WORDS = ["licrado", "uniforme", "standard", "neon", "crudo", "terry", "pro", "perla", "crispo", "pitillo", "rayas", "conejo"]

export interface MatchableProduct {
  id?: string
  name: string
  slug?: string
  isSublimated?: boolean
}

export function isSublimatedProduct(p: { name?: string; slug?: string; designSelectionEnabled?: boolean; isSublimated?: boolean }): boolean {
  return Boolean(p.isSublimated || p.designSelectionEnabled || /sublimad/i.test(`${p.name || ""} ${p.slug || ""}`))
}

/** Fila de la lista que corresponde al producto (o null si no hay). */
export function matchPriceRow(rows: PriceListRow[], product: MatchableProduct): PriceListRow | null {
  const id = String(product.id || "").replace(/^drafts\./, "")
  const active = rows.filter((r) => r.isActive !== false)
  if (id) {
    const manual = active.find((r) => r.extraProductIds?.includes(id))
    if (manual) return manual
  }
  const text = productText(product.name)
  const sub = isSublimatedProduct(product)
  let best: { score: number; row: PriceListRow } | null = null
  for (const row of active) {
    if (id && row.excludedProductIds?.includes(id)) continue
    if ((row.tipo === "sublimado") !== sub) continue
    const terms = row.matchTerms || []
    if (terms.length === 0) continue
    let ok = true
    const words: string[] = []
    for (const term of terms) {
      if (term.startsWith("!")) {
        if (text.includes(` ${term.slice(1)} `)) ok = false
        continue
      }
      const alts = term.split("|").map((a) => a.trim()).filter(Boolean)
      if (!alts.some((a) => text.includes(` ${a} `))) ok = false
      words.push(...alts)
    }
    if (!ok) continue
    let penalty = 0
    for (const q of [...STRONG_WORDS, "blanco"]) {
      if (text.includes(` ${q} `) && !words.includes(q)) penalty += STRONG_WORDS.includes(q) ? 3 : 1
    }
    const score = terms.filter((t) => !t.startsWith("!")).length * 10 - penalty
    if (!best || score > best.score) best = { score, row }
  }
  return best?.row || null
}

// ---------------------------------------------------------------------------------------------
// Niveles
// ---------------------------------------------------------------------------------------------
export function tierForKg(kg: number, s: VolumeSettings): VolumeTierKey {
  if (kg >= s.premiumFromKg) return "premium"
  if (kg >= s.altoFromKg) return "alto"
  if (kg >= s.medioFromKg) return "medio"
  return "retail"
}

/** Precio por metro del nivel; si el nivel no tiene precio, usa el nivel anterior que sí tenga. */
export function priceForTier(row: PriceListRow, tier: VolumeTierKey): number | null {
  for (let i = TIER_ORDER.indexOf(tier); i >= 0; i--) {
    const v = Number(row[TIER_ORDER[i]])
    if (v > 0) return v
  }
  return null
}

/** Tabla para mostrar en la ficha: precio por metro y desde cuántos metros / kilos aplica cada nivel. */
export function tierTable(row: PriceListRow, s: VolumeSettings, yieldOverride?: number | null) {
  const y = Number(row.yieldPerKg || yieldOverride) || 0
  const fromKg: Record<VolumeTierKey, number> = { retail: 0, medio: s.medioFromKg, alto: s.altoFromKg, premium: s.premiumFromKg }
  return TIER_ORDER.map((tier) => {
    const price = Number(row[tier]) || 0
    return {
      tier,
      label: s.labels[tier],
      pricePerMeter: price,
      pricePerKg: price && y ? Math.round(price * y) : 0,
      fromKg: fromKg[tier],
      fromMeters: y ? Math.ceil(fromKg[tier] * y) : 0,
    }
  }).filter((t) => t.pricePerMeter > 0)
}

// ---------------------------------------------------------------------------------------------
// Rollo cerrado
// ---------------------------------------------------------------------------------------------
/** Nivel desde el que se cobra un rollo cerrado (la "segunda lista") */
export const ROLL_MIN_TIER: VolumeTierKey = "medio"

export interface RollInfo {
  /** Kilos de un rollo */
  kg: number
  /** Metros de un rollo (kilos × rendimiento, redondeado hacia arriba) */
  meters: number
  /** Rendimiento (metros por kilo) con el que el carrito pasa los metros a kilos */
  yieldPerKg: number
  /** Niveles que aplican a rollos (los últimos 3 de la lista) con su precio por metro */
  tiers: Array<{ tier: VolumeTierKey; label: string; pricePerMeter: number; fromKg: number; fromRolls: number }>
}

/**
 * Datos del rollo cerrado de una tela, o null si no se vende por rollo
 * (venta por rollo apagada, sin rendimiento o sin precio desde el 2º nivel).
 */
export function rollInfo(row: PriceListRow | null | undefined, s: VolumeSettings, yieldOverride?: number | null): RollInfo | null {
  if (!row || !s.enabled || !s.rollSalesEnabled) return null
  const y = Number(row.yieldPerKg || yieldOverride) || 0
  const kg = Number(row.rollKg) > 0 ? Number(row.rollKg) : s.defaultRollKg
  if (!(y > 0) || !(kg > 0) || !(Number(row[ROLL_MIN_TIER]) > 0)) return null
  const meters = Math.ceil(kg * y)
  const fromKg: Record<VolumeTierKey, number> = { retail: 0, medio: 0, alto: s.altoFromKg, premium: s.premiumFromKg }
  const tiers = TIER_ORDER.slice(TIER_ORDER.indexOf(ROLL_MIN_TIER))
    .map((tier) => ({
      tier,
      label: s.labels[tier],
      pricePerMeter: Number(row[tier]) || 0,
      fromKg: fromKg[tier],
      // Mismos kilos que cuenta el carrito: metros ÷ rendimiento
      fromRolls: Math.max(1, Math.ceil((fromKg[tier] * y) / meters - 1e-9)),
    }))
    .filter((t) => t.pricePerMeter > 0)
  return { kg, meters, yieldPerKg: y, tiers }
}

/** Nivel que se cobra: el de los kilos, pero un rollo cerrado nunca baja del 2º nivel. */
export function tierWithRoll(tier: VolumeTierKey, isRoll: boolean): VolumeTierKey {
  if (!isRoll) return tier
  return TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf(ROLL_MIN_TIER) ? ROLL_MIN_TIER : tier
}

export interface RollQuote {
  rolls: number
  meters: number
  tier: VolumeTierKey
  label: string
  pricePerMeter: number
  total: number
  /** Total al precio normal (0 si no hay ahorro) */
  before: number
}

/**
 * Precio de N rollos cerrados en la ficha (el carrito lo recalcula igual con calculateVolumeDiscount).
 * basePricePerMeter = precio por metro que va al carrito (con la oferta o el % del evento si los hay):
 * si ya es más bajo que el del nivel, se respeta.
 */
export function rollQuote(roll: RollInfo, rolls: number, s: VolumeSettings, basePricePerMeter: number): RollQuote {
  const n = Math.max(1, Math.floor(rolls) || 1)
  const meters = n * roll.meters
  const tier = tierWithRoll(tierForKg(meters / roll.yieldPerKg, s), true)
  const pick = roll.tiers.filter((t) => TIER_ORDER.indexOf(t.tier) <= TIER_ORDER.indexOf(tier)).pop() || roll.tiers[0]
  const base = Number(basePricePerMeter) || 0
  const pricePerMeter = base > 0 ? Math.min(base, pick.pricePerMeter) : pick.pricePerMeter
  return {
    rolls: n,
    meters,
    tier: pick.tier,
    label: pick.label,
    pricePerMeter,
    total: Math.round(pricePerMeter * meters),
    before: base > pricePerMeter ? Math.round(base * meters) : 0,
  }
}

// ---------------------------------------------------------------------------------------------
// Descuento del carrito
// ---------------------------------------------------------------------------------------------
export interface VolumeCartItem {
  id?: string | number
  name: string
  slug?: string
  price: number
  quantity: number
  isUnit?: boolean
  isSublimated?: boolean
  designSelectionEnabled?: boolean
  /** Línea comprada como rollo(s) cerrado(s): se cobra desde el 2º nivel */
  isRoll?: boolean
}

export interface VolumeGroup {
  rowName: string
  kg: number
  meters: number
  tier: VolumeTierKey
  tierLabel: string
  discount: number
  /** Metros que faltan para el siguiente nivel (para animar a comprar más) */
  metersToNext?: number
  nextTierLabel?: string
}

export interface VolumeResult {
  discount: number
  groups: VolumeGroup[]
}

/**
 * Se suman los metros de todos los colores de la misma referencia (ej. 30 kg en distintos colores
 * de Brush cuentan juntos) y se aplica el precio del nivel alcanzado a cada línea.
 */
export function calculateVolumeDiscount(items: VolumeCartItem[], rows: PriceListRow[], s: VolumeSettings): VolumeResult {
  const result: VolumeResult = { discount: 0, groups: [] }
  if (!s.enabled || !rows?.length || !items?.length) return result

  const byRow = new Map<PriceListRow, VolumeCartItem[]>()
  for (const item of items) {
    if (item.isUnit || !(Number(item.quantity) > 0)) continue
    const row = matchPriceRow(rows, {
      id: item.id != null ? String(item.id) : undefined,
      name: item.name,
      slug: item.slug,
      isSublimated: isSublimatedProduct(item),
    })
    if (!row || !(Number(row.yieldPerKg) > 0)) continue
    if (!byRow.has(row)) byRow.set(row, [])
    byRow.get(row)!.push(item)
  }

  for (const [row, lines] of byRow) {
    const meters = lines.reduce((sum, it) => sum + Number(it.quantity), 0)
    const kg = meters / Number(row.yieldPerKg)
    const tier = tierForKg(kg, s)
    // Rollo cerrado: la línea se cobra al menos al 2º nivel si tiene al menos un rollo completo
    // (los metros del rollo salen de la lista del servidor, no de lo que mande el navegador)
    const roll = rollInfo(row, s)
    let discount = 0
    let lineTier: VolumeTierKey = tier
    for (const it of lines) {
      const isRoll = Boolean(it.isRoll && roll && Number(it.quantity) >= roll.meters)
      const t = tierWithRoll(tier, isRoll)
      if (TIER_ORDER.indexOf(t) > TIER_ORDER.indexOf(lineTier)) lineTier = t
      const tierPrice = t !== "retail" ? priceForTier(row, t) : null
      if (!tierPrice) continue
      const diff = Number(it.price) - tierPrice
      if (diff > 0) discount += diff * Number(it.quantity)
    }
    discount = Math.round(discount)
    const next = TIER_ORDER[TIER_ORDER.indexOf(lineTier) + 1]
    const nextKg = next === "medio" ? s.medioFromKg : next === "alto" ? s.altoFromKg : next === "premium" ? s.premiumFromKg : 0
    const group: VolumeGroup = { rowName: row.name, kg, meters, tier: lineTier, tierLabel: s.labels[lineTier], discount }
    if (next && nextKg && Number(row[next]) > 0) {
      group.metersToNext = Math.max(0, Math.ceil(nextKg * Number(row.yieldPerKg) - meters))
      group.nextTierLabel = s.labels[next]
    }
    result.groups.push(group)
    result.discount += discount
  }
  return result
}

/** Promoción por metros/kg y precio por volumen: se suman o se aplica solo el mayor (según la configuración). */
export function combineWithPromotion(promoDiscount: number, volumeDiscount: number, s: VolumeSettings) {
  if (s.stackWithPromotions) return { promo: promoDiscount, volume: volumeDiscount }
  return volumeDiscount > promoDiscount ? { promo: 0, volume: volumeDiscount } : { promo: promoDiscount, volume: 0 }
}

export const PRICE_LIST_QUERY = `{
  "rows": *[_type == "priceListItem" && !(_id in path("drafts.**")) && isActive != false]{
    _id, reference, name, tipo, yieldPerKg, retail, medio, alto, premium, matchTerms, isActive, rollKg,
    "extraProductIds": extraProducts[]._ref, "excludedProductIds": excludedProducts[]._ref
  },
  "settings": *[_id == "volumePricingSettings"][0]
}`
