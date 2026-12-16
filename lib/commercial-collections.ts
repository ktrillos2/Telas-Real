import { groq, stegaClean } from "next-sanity"
import { ACTIVE_BADGE_PROJECTION } from "@/lib/badge"
import type { BadgeStyle } from "@/lib/badge-style"
import { cachedClient, client } from "@/sanity/lib/client"
import { urlFor } from "@/sanity/lib/image"
import { productPublicPath } from "@/lib/product-url"
import { COLLECTION_THEMES, designHasTag, normalizeTag, tagAliases, type CollectionTheme } from "@/lib/commercial-dates"

export type { CollectionTheme } from "@/lib/commercial-dates"

/**
 * Colecciones comerciales de temporada (ej. "Telas para Navidad").
 * Cada tarjeta apunta a una variante de un producto existente (un diseño sublimado o un color),
 * sin duplicar fichas ni inventario.
 */

/** Estilo del banner generado (Muestrario, Guirnalda y Regalo son los de Navidad). */
export type BannerStyle = "muestrario" | "guirnalda" | "regalo" | "imagen" | "clasico"

/** Retazo de tela del banner (Muestrario / Guirnalda) */
export interface BannerFabric {
  key: string
  code: string
  href: string
  imageUrl: string
}

export interface CollectionCard {
  key: string
  kind: "design" | "color"
  title: string
  subtitle: string
  href: string
  /** Foto principal de la tarjeta (ambiente, diseño o producto) */
  imageUrl: string
  /** Diseño en el círculo (solo cuando la foto principal es de ambiente) */
  circleUrl?: string
  /** Etiqueta del diseño (sin importar la tela) */
  badge?: string
  badgeStyle?: BadgeStyle | null
  alt: string
}

export interface CommercialCollection {
  id: string
  title: string
  highlight?: string
  subtitle?: string
  slug: string
  theme: CollectionTheme
  buttonText: string
  bannerUrl?: string
  bannerMobileUrl?: string
  bannerAlt?: string
  /** Fondo con foto y colores propios (editables en el admin) */
  bannerBackgroundUrl?: string
  bannerOverlay: number
  bannerStyle: BannerStyle
  /** false = banner oculto (solo se muestran las tarjetas) */
  showBanner: boolean
  /** Texto pequeño sobre el título ("" = oculto, undefined = el del estilo) */
  eyebrow?: string
  /** Telas del abanico o de los banderines */
  fabrics: BannerFabric[]
  colors: { bg?: string; bg2?: string; title?: string; accent?: string; text?: string; buttonBg?: string; buttonText?: string }
  /** A dónde llevan el botón y el banner */
  link: string
  items: CollectionCard[]
  /** Tarjetas de ambiente del inicio (si hay, se muestran en el inicio en vez de las variantes) */
  homeCards: CollectionCard[]
}

const VISIBLE_FILTER = `_type == "commercialCollection" && isActive != false && defined(slug.current)
  && (!defined(startDate) || dateTime(startDate) <= dateTime(now()))
  && (!defined(endDate) || dateTime(endDate) > dateTime(now()))
  && !(_id in path("drafts.**"))`

const PROJECTION = `{
  _id, title, highlight, subtitle, "slug": slug.current, theme, buttonText,
  bannerImage, "bannerAlt": bannerImage.alt, bannerImageMobile, bannerBackground, bannerOverlay,
  bannerStyle, bannerEyebrow, showBanner, useBackgroundPhoto,
  "bannerDesigns": bannerDesigns[]->{ _id, name, isActive, image, "dims": image.asset->metadata.dimensions },
  bgColor, bgColor2, titleColor, accentColor, textColor, buttonBg, buttonTextColor, buttonLink,
  "homeCards": homeCards[defined(image.asset)]{ _key, title, subtitle, link, image },
  designTags,
  "items": items[]{
    _key, kind, title, subtitle, image,
    "product": product->{
      _id, title, "slug": slug.current, stockStatus, stock_status, "image": images[0]
    },
    "design": design->{ _id, name, isActive, image, category, "dims": image.asset->metadata.dimensions, ${ACTIVE_BADGE_PROJECTION} }
  }
}`

const THEMES: CollectionTheme[] = COLLECTION_THEMES

// ---------------------------------------------------------------------------------------------
// Diseños sin importar la tela: tarjetas de diseño sin tela elegida y diseños por etiqueta
// (fecha comercial). Cada diseño lleva a la tela sublimada de su categoría.
// ---------------------------------------------------------------------------------------------
const MAX_AUTO_DESIGNS = 48

/** Telas sublimadas y diseños candidatos de las etiquetas (la subcategoría se confirma después con designHasTag) */
const fabricsAndTaggedQuery = (patternCount: number) => groq`{
  "fabrics": *[_type == "product" && !(_id in path("drafts.**")) && defined(coalesce(customDesignCategory, designCategory))]
    | order(_createdAt asc){
      _id, title, "slug": slug.current, stockStatus, stock_status, "image": images[0], "cat": coalesce(customDesignCategory, designCategory)
    },
  "designs": ${
    patternCount === 0
      ? "[]"
      : `*[_type == "imagenSublimada" && isActive != false && defined(image.asset) && !(_id in path("drafts.**"))
      && (count(tags[@ in $tags]) > 0 || ${Array.from({ length: patternCount }, (_, i) => `subcategory match $p${i}`).join(" || ")})]
      | order(_createdAt desc)[0...400]{ _id, name, isActive, image, category, subcategory, tags, "dims": image.asset->metadata.dimensions, ${ACTIVE_BADGE_PROJECTION} }`
  }
}`

/** Completa la tela de las tarjetas de diseño que no la tienen y suma los diseños de las etiquetas elegidas. */
async function resolveDesignFabrics(docs: any[]): Promise<any[]> {
  const list = (docs || []).filter(Boolean)
  const tags = Array.from(new Set(list.flatMap((d) => (d.designTags || []).map(normalizeTag)).filter(Boolean))) as string[]
  const missingFabric = list.some((d) => (d.items || []).some((i: any) => i?.kind !== "color" && !i?.product && i?.design))
  if (!tags.length && !missingFabric) return list

  // Subcategorías que contienen la fecha ("NAVIDAD TENDENCIA", "EQUIPOS DE FUTBOL"…), con y sin tildes
  const patterns = tags.length ? Array.from(new Set(tags.flatMap((t) => tagAliases(t)))).slice(0, 40) : []
  const params: Record<string, unknown> = { tags }
  patterns.forEach((p, i) => (params[`p${i}`] = p))
  const data = await cachedClient.fetch<any>(fabricsAndTaggedQuery(patterns.length), params)
  const fabrics: any[] = (data?.fabrics || []).filter((p: any) => p?.slug && !isSoldOut(p))
  const byCat = new Map<string, any>()
  for (const f of fabrics) {
    const k = normalizeTag(f.cat)
    if (k && !byCat.has(k)) byCat.set(k, f)
  }
  // Tela que acepta todos los diseños ("TODOS"), como respaldo
  const anyFabric = byCat.get("todos")
  const fabricFor = (category?: string) => byCat.get(normalizeTag(category)) || anyFabric || null

  return list.map((doc) => {
    const items = (doc.items || []).map((it: any) =>
      it?.kind !== "color" && !it?.product && it?.design ? { ...it, product: fabricFor(it.design.category) } : it
    )
    const docTags: string[] = (doc.designTags || []).map(normalizeTag).filter(Boolean)
    if (docTags.length) {
      const taken = new Set(items.map((i: any) => i?.design?._id).filter(Boolean))
      const auto = (data?.designs || [])
        .filter((d: any) => !taken.has(d._id) && designHasTag(d, docTags))
        .map((d: any) => ({ _key: `auto-${d._id}`, kind: "design", product: fabricFor(d.category), design: d }))
        .filter((i: any) => i.product)
        .slice(0, MAX_AUTO_DESIGNS)
      items.push(...auto)
    }
    return { ...doc, items }
  })
}
const BANNER_STYLES: BannerStyle[] = ["muestrario", "guirnalda", "regalo", "imagen", "clasico"]
const MAX_BANNER_FABRICS = 13

/** Centro del diseño (70 %), sin el código impreso en las esquinas. */
const fabricImg = (design: any): string | undefined => {
  if (!design?.image?.asset) return undefined
  try {
    const w = Number(design.dims?.width), h = Number(design.dims?.height)
    let b = urlFor(design.image).auto("format").quality(80)
    if (w > 0 && h > 0) {
      const cw = Math.round(w * 0.7), ch = Math.round(h * 0.7)
      b = b.rect(Math.round((w - cw) / 2), Math.round((h - ch) / 2), cw, ch)
    }
    return b.width(560).url()
  } catch {
    return undefined
  }
}

/** "N-150A.jpg" → "N-150A"; "TM-7009.2 - copia (1).jpeg" → "TM-7009.2" */
export function cleanDesignName(name?: string): string {
  return String(name || "")
    .replace(/\.(jpe?g|png|webp|gif|tiff?)$/i, "")
    .replace(/(\s*-?\s*copia|\s*\(\d+\)|~\d+)+$/gi, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** "Piel de Durazno Sublimado X Metros | Brush" → "Piel de Durazno Sublimado" */
export function shortProductName(title?: string): string {
  return String(title || "").split(/\s+x\s+metros?/i)[0].split("|")[0].trim()
}

const hex = (c?: string) => (c && /^#[0-9a-fA-F]{6}$/.test(c) ? c : undefined)

const isSoldOut = (p: any) => p?.stockStatus === "outOfStock" || p?.stock_status === "outofstock"

const img = (source: any, w: number, h?: number): string | undefined => {
  if (!source?.asset) return undefined
  try {
    let b = urlFor(source).width(w)
    if (h) b = b.height(h).fit("crop")
    return b.url()
  } catch {
    return undefined
  }
}

/** Convierte el documento de Sanity en tarjetas listas para pintar (descarta las incompletas o agotadas). */
export function mapCollection(doc: any): CommercialCollection | null {
  if (!doc?.slug || !doc?.title) return null
  const items: CollectionCard[] = []
  const seen = new Set<string>()
  // Retazos del banner sacados de las tarjetas (si no se eligieron telas propias)
  const itemFabrics: BannerFabric[] = []
  const hrefByDesign = new Map<string, string>()

  for (const it of doc.items || []) {
    const product = it?.product
    if (!product?.slug || isSoldOut(product)) continue
    const kind: "design" | "color" = it.kind === "color" ? "color" : "design"
    const design = kind === "design" ? it.design : null
    if (kind === "design" && (!design?._id || design.isActive === false || !design.image?.asset)) continue

    const base = productPublicPath(product.slug)
    const href = design ? `${base}${base.includes("?") ? "&" : "?"}diseno=${encodeURIComponent(design._id)}` : base
    if (seen.has(href)) continue
    seen.add(href)

    const lifestyle = img(it.image, 600, 750)
    const variantImage = design ? img(design.image, 600, 750) : img(product.image, 600, 750)
    const imageUrl = lifestyle || variantImage
    if (!imageUrl) continue

    const productName = shortProductName(product.title) || String(product.title || "").trim()
    const designName = cleanDesignName(design?.name)
    const title = String(it.title || (design ? `Diseño ${designName}` : productName)).trim()
    const subtitle = String(it.subtitle || (design ? productName : "Color liso")).trim()

    if (design) {
      if (!hrefByDesign.has(design._id)) hrefByDesign.set(design._id, href)
      const fabricUrl = fabricImg(design)
      if (fabricUrl) itemFabrics.push({ key: `i-${it._key || href}`, code: cleanDesignName(stegaClean(design.name)), href, imageUrl: fabricUrl })
    }

    items.push({
      key: it._key || href,
      kind,
      title,
      subtitle,
      href,
      imageUrl,
      circleUrl: lifestyle && design ? img(design.image, 160, 160) : undefined,
      alt: design ? `Tela ${productName} con diseño ${designName}` : `Tela ${productName}`,
      ...(design?.badge ? { badge: stegaClean(String(design.badge)), badgeStyle: design.badgeStyle || null } : {}),
    })
  }

  const link = /^(\/|https?:\/\/)/i.test(String(doc.buttonLink || "").trim()) ? String(doc.buttonLink).trim() : `/colecciones/${doc.slug}`
  const chosenFabrics: BannerFabric[] = (doc.bannerDesigns || [])
    .filter((d: any) => d?._id && d.isActive !== false)
    .map((d: any): BannerFabric | null => {
      const imageUrl = fabricImg(d)
      return imageUrl ? { key: `d-${d._id}`, code: cleanDesignName(stegaClean(d.name)), href: hrefByDesign.get(d._id) || link, imageUrl } : null
    })
    .filter(Boolean) as BannerFabric[]
  const bannerBackgroundUrl = img(doc.bannerBackground, 1600)
  // stegaClean: en desarrollo y en las vistas previas de Vercel Sanity agrega caracteres invisibles a los textos
  const styleRaw = stegaClean(doc.bannerStyle)
  const themeRaw = stegaClean(doc.theme)
  const bannerStyle: BannerStyle = doc.useBackgroundPhoto === true && bannerBackgroundUrl
    ? "imagen"
    : BANNER_STYLES.includes(styleRaw)
    ? styleRaw
    : bannerBackgroundUrl
    ? "imagen"
    : // Sin estilo elegido: el abanico de retazos (toma los colores del tema) si hay diseños para armarlo
      themeRaw === "navidad" || !THEMES.includes(themeRaw) || chosenFabrics.length + itemFabrics.length >= 3
    ? "muestrario"
    : "clasico"
  const eyebrowRaw = typeof doc.bannerEyebrow === "string" ? doc.bannerEyebrow.trim() : ""

  return {
    id: doc._id,
    title: String(doc.title).trim(),
    highlight: doc.highlight?.trim() || undefined,
    subtitle: doc.subtitle?.trim() || undefined,
    slug: doc.slug,
    theme: THEMES.includes(themeRaw) ? themeRaw : "navidad",
    buttonText: doc.buttonText?.trim() || "Ver todas las telas",
    bannerUrl: img(doc.bannerImage, 1600),
    bannerMobileUrl: img(doc.bannerImageMobile, 800),
    bannerAlt: doc.bannerAlt?.trim() || undefined,
    bannerBackgroundUrl,
    bannerStyle,
    showBanner: doc.showBanner !== false,
    eyebrow: stegaClean(eyebrowRaw) === "-" ? "" : eyebrowRaw || undefined,
    fabrics: (chosenFabrics.length ? chosenFabrics : itemFabrics).slice(0, MAX_BANNER_FABRICS),
    bannerOverlay: Math.min(90, Math.max(0, Number(doc.bannerOverlay ?? 35) || 0)),
    colors: {
      bg: hex(doc.bgColor), bg2: hex(doc.bgColor2), title: hex(doc.titleColor), accent: hex(doc.accentColor),
      text: hex(doc.textColor), buttonBg: hex(doc.buttonBg), buttonText: hex(doc.buttonTextColor),
    },
    link,
    items,
    homeCards: (doc.homeCards || [])
      .map((c: any): CollectionCard | null => {
        const imageUrl = img(c.image, 600, 600)
        if (!imageUrl || !c.title) return null
        const link = String(c.link || "").trim()
        const safe = /^(\/|https?:\/\/)/i.test(link) ? link : `/colecciones/${doc.slug}`
        return { key: c._key, kind: "design", title: String(c.title).trim(), subtitle: String(c.subtitle || "").trim(), href: safe, imageUrl, alt: String(c.title).trim() }
      })
      .filter(Boolean) as CollectionCard[],
  }
}

// ---------------------------------------------------------------------------------------------
// Colecciones iniciales: se crean una sola vez (ids fijos + createIfNotExists) cuando aún no hay
// ninguna, para que "Telas para Navidad" aparezca ya armada y se edite desde el admin.
// ---------------------------------------------------------------------------------------------
const SEED_NAVIDAD_ID = "commercialCollection-telas-para-navidad"
// La colección de Halloween creada antes ya no se usa: se borra si sigue vacía (no toca una que se haya llenado)
const OLD_HALLOWEEN_ID = "commercialCollection-telas-para-halloween"
const NAVIDAD_COLOR_SLUGS = ["tela-brush-rojo-cereza-colombia", "tela-brush-verde-oscuro-colombia", "tela-brush-blanco-colombia"]
let seedAttempted = false

const ref = (id: string) => ({ _type: "reference", _ref: id, _weak: true })

// En el admin, «Colecciones de temporada» es una lista ordenable: una colección sin «orderRank»
// sale gris y no se puede abrir. Se le asigna un puesto al final (también a su borrador).
async function fixMissingOrderRank(writer: typeof client) {
  const missing = await writer.fetch<{ _id: string }[]>(
    groq`*[_type == "commercialCollection" && !defined(orderRank)] | order(coalesce(homeOrder, 999) asc, _createdAt asc){ _id }`
  )
  if (!missing?.length) return
  const tx = writer.transaction()
  const bare = (id: string) => id.replace(/^drafts\./, "")
  const order = Array.from(new Set(missing.map((d) => bare(d._id))))
  for (const d of missing) {
    // Rangos altos ("0|y…") para quedar después de las que ya tienen puesto
    const n = order.indexOf(bare(d._id))
    tx.patch(d._id, (p) => p.setIfMissing({ orderRank: `0|y${String(n).padStart(5, "0")}:` }))
  }
  await tx.commit().catch((e: any) => console.error("[colecciones] No se pudo asignar el orden:", e))
}

async function ensureDefaultCollections(): Promise<boolean> {
  if (seedAttempted) return false
  seedAttempted = true
  try {
    const writer = client.withConfig({ useCdn: false })
    const oldHalloween = await writer.fetch<string[]>(
      groq`*[_id in [$id, "drafts." + $id] && count(coalesce(items, [])) == 0]._id`,
      { id: OLD_HALLOWEEN_ID }
    )
    if (oldHalloween?.length) {
      const tx = writer.transaction()
      oldHalloween.forEach((id) => tx.delete(id))
      await tx.commit().catch((e: any) => console.error("[colecciones] No se pudo borrar Halloween:", e))
    }
    await fixMissingOrderRank(writer)
    const existing = await writer.fetch<number>(groq`count(*[_type == "commercialCollection"])`)
    if (existing > 0) return false

    const data = await writer.fetch<any>(
      groq`{
        "designs": *[_type == "imagenSublimada" && isActive != false && defined(image.asset) && !(_id in path("drafts.**"))
          && (subcategory match "*navid*" || name match "*navid*")] | order(_createdAt desc)[0...60]{ _id, category },
        "fabrics": *[_type == "product" && !(_id in path("drafts.**")) && defined(designCategory)]{ _id, designCategory, customDesignCategory },
        "colors": *[_type == "product" && !(_id in path("drafts.**")) && slug.current in $colorSlugs]{ _id, "slug": slug.current }
      }`,
      { colorSlugs: NAVIDAD_COLOR_SLUGS }
    )
    const norm = (v?: string) => String(v || "").toLowerCase().trim()
    const fabricFor = (category?: string) =>
      (data?.fabrics || []).find((f: any) => norm(f.designCategory) === norm(category) || norm(f.customDesignCategory) === norm(category))
    const key = () => Math.random().toString(36).slice(2, 12)

    const designItems = (data?.designs || [])
      .map((d: any) => ({ d, fabric: fabricFor(d.category) }))
      .filter((x: any) => x.fabric)
      .map(({ d, fabric }: any) => ({ _key: key(), _type: "collectionItem", kind: "design", product: ref(fabric._id), design: ref(d._id) }))
    const colorItems = NAVIDAD_COLOR_SLUGS.map((slug) => (data?.colors || []).find((c: any) => c.slug === slug))
      .filter(Boolean)
      .map((c: any) => ({ _key: key(), _type: "collectionItem", kind: "color", product: ref(c._id) }))

    // Primero algunos diseños, luego los colores lisos y después el resto de diseños
    const items = [...designItems.slice(0, 5), ...colorItems, ...designItems.slice(5)]

    await writer
      .transaction()
      .createIfNotExists({
        _id: SEED_NAVIDAD_ID,
        _type: "commercialCollection",
        orderRank: "0|100000:",
        title: "Telas para Navidad",
        highlight: "Navidad",
        subtitle: "Diseños y colores perfectos para pijamas, decoración, manteles y regalos",
        slug: { _type: "slug", current: "telas-para-navidad" },
        isActive: true,
        showOnHome: true,
        homeOrder: 1,
        endDate: "2027-01-07T04:59:00.000Z",
        theme: "navidad",
        buttonText: "Ver todas las telas",
        items,
      })
      .commit()
    return true
  } catch (error) {
    console.error("[colecciones] No se pudieron crear las colecciones iniciales:", error)
    return false
  }
}

// ---------------------------------------------------------------------------------------------
// Tarjetas de ambiente de "Telas para Navidad" (noviembre 2026): se suben una sola vez desde
// public/colecciones/navidad a Sanity y quedan editables en el admin (marca homeCardsSeed).
// ---------------------------------------------------------------------------------------------
const NAVIDAD_HOME_SEED = "navidad-2026-v1"
const NAVIDAD_HOME_CARDS = [
  { file: "pijamas-navidenas", title: "Tela para pijamas navideñas" },
  { file: "sacos-navidenos", title: "Tela para sacos navideños" },
  { file: "cojines-navidenos", title: "Tela para cojines navideños" },
  { file: "decoracion-navidena", title: "Tela para decoración navideña" },
  { file: "manteles-y-caminos", title: "Tela para manteles y caminos de mesa" },
  { file: "manualidades-y-accesorios", title: "Tela para manualidades y accesorios" },
]
let navidadHomeChecked = false

export async function ensureNavidadHomeCards(): Promise<void> {
  if (navidadHomeChecked) return
  navidadHomeChecked = true
  try {
    const writer = client.withConfig({ useCdn: false })
    const doc = await writer.fetch<any>(groq`*[_id == $id][0]{ _id, homeCardsSeed, "hasCards": count(coalesce(homeCards, [])) > 0 }`, { id: SEED_NAVIDAD_ID })
    if (!doc || doc.homeCardsSeed === NAVIDAD_HOME_SEED) return
    const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.telasreal.com").replace(/\/$/, "")
    const cards: any[] = []
    if (!doc.hasCards) {
      for (const c of NAVIDAD_HOME_CARDS) {
        const res = await fetch(`${site}/colecciones/navidad/${c.file}.jpg`)
        if (!res.ok) throw new Error(`No se pudo leer ${c.file}.jpg (${res.status})`)
        const asset = await writer.assets.upload("image", Buffer.from(await res.arrayBuffer()), { filename: `${c.file}.jpg`, contentType: "image/jpeg" })
        cards.push({
          _key: c.file,
          _type: "homeCard",
          title: c.title,
          subtitle: "Diseños variados · Brush Sublimado",
          image: { _type: "image", asset: { _type: "reference", _ref: asset._id } },
        })
      }
    }
    const tx = writer.transaction()
    tx.patch(SEED_NAVIDAD_ID, (p) =>
      p.set({
        homeCardsSeed: NAVIDAD_HOME_SEED,
        ...(cards.length ? { homeCards: cards, subtitle: "Diseños perfectos para pijamas, sacos, decoración y manualidades" } : {}),
        isActive: true,
        showOnHome: true,
      })
    )
    // La sección de colecciones se muestra en el inicio (Ajustes de la tienda)
    tx.patch("storeSettings", (p) => p.set({ showCommercialCollections: true }))
    await tx.commit()
    console.log("[colecciones] Tarjetas de Navidad cargadas:", cards.length)
  } catch (error) {
    navidadHomeChecked = false
    console.error("[colecciones] No se pudieron cargar las tarjetas de Navidad:", error)
  }
}

// ---------------------------------------------------------------------------------------------
// Estilo del banner de Navidad (noviembre 2026): una sola vez deja elegido "Muestrario" y una
// selección de telas que se ven bien en retazos (cuadros, nórdicos, renos). Luego se cambia en el admin.
// ---------------------------------------------------------------------------------------------
const NAVIDAD_BANNER_SEED = "navidad-2026-estilos-v1"
const NAVIDAD_BANNER_DESIGNS = [
  "TL-3496", "N-166A", "TL-790", "N-124J", "TL-3548", "TM-7013.2", "N-162A", "N-179A", "TL-2788",
  "N-121C", "TL-3542", "V-144C", "N-93A",
]
let navidadBannerChecked = false

export async function ensureNavidadBannerStyle(): Promise<void> {
  if (navidadBannerChecked) return
  navidadBannerChecked = true
  try {
    const writer = client.withConfig({ useCdn: false })
    const doc = await writer.fetch<any>(
      groq`*[_id == $id][0]{ bannerStyleSeed, bannerStyle, "hasDesigns": count(coalesce(bannerDesigns, [])) > 0,
        "designs": items[kind == "design" && defined(design._ref)]{ "id": design._ref, "name": design->name } }`,
      { id: SEED_NAVIDAD_ID }
    )
    if (!doc || doc.bannerStyleSeed === NAVIDAD_BANNER_SEED) return
    const byName = new Map<string, string>()
    for (const d of doc.designs || []) {
      const name = cleanDesignName(d.name)
      if (name && !byName.has(name)) byName.set(name, d.id)
    }
    const picked = NAVIDAD_BANNER_DESIGNS.map((n) => byName.get(n)).filter(Boolean) as string[]
    await writer
      .patch(SEED_NAVIDAD_ID)
      .set({
        bannerStyleSeed: NAVIDAD_BANNER_SEED,
        ...(doc.bannerStyle ? {} : { bannerStyle: "muestrario" }),
        ...(doc.hasDesigns || !picked.length
          ? {}
          : { bannerDesigns: picked.map((id) => ({ _key: id.slice(-12), _type: "reference", _ref: id, _weak: true })) }),
      })
      .commit()
  } catch (error) {
    navidadBannerChecked = false
    console.error("[colecciones] No se pudo dejar el estilo del banner de Navidad:", error)
  }
}

/** Colecciones activas marcadas para el inicio, en el orden definido en el admin. */
export async function getHomeCollections(): Promise<CommercialCollection[]> {
  try {
    if (!seedAttempted) {
      const created = await ensureDefaultCollections()
      if (created) {
        const fresh = await client
          .withConfig({ useCdn: false })
          .fetch<any[]>(groq`*[${VISIBLE_FILTER} && showOnHome != false] | order(defined(orderRank) desc, orderRank asc, coalesce(homeOrder, 99) asc, _createdAt desc)[0...4]${PROJECTION}`)
        return (await resolveDesignFabrics(fresh || [])).map(mapCollection).filter((c): c is CommercialCollection => !!c && c.items.length > 0)
      }
    }
    const docs = await cachedClient.fetch<any[]>(
      groq`*[${VISIBLE_FILTER} && showOnHome != false] | order(defined(orderRank) desc, orderRank asc, coalesce(homeOrder, 99) asc, _createdAt desc)[0...4]${PROJECTION}`
    )
    return (await resolveDesignFabrics(docs || [])).map(mapCollection).filter((c): c is CommercialCollection => !!c && c.items.length > 0)
  } catch (error) {
    console.error("Error fetching commercial collections:", error)
    return []
  }
}

/** Una colección activa (para /colecciones/<slug>). */
export async function getCollection(slug: string): Promise<CommercialCollection | null> {
  try {
    const doc = await cachedClient.fetch<any>(groq`*[${VISIBLE_FILTER} && slug.current == $slug][0]${PROJECTION}`, { slug })
    if (!doc) return null
    const [resolved] = await resolveDesignFabrics([doc])
    return mapCollection(resolved)
  } catch (error) {
    console.error("Error fetching commercial collection:", error)
    return null
  }
}

/** Slugs de colecciones activas (sitemap). */
export async function listCollectionSlugs(): Promise<Array<{ slug: string; _updatedAt?: string }>> {
  try {
    // Con la sección oculta en el inicio, el mantenimiento (borrar la colección vacía de Halloween) corre desde aquí
    await ensureDefaultCollections()
    return (await cachedClient.fetch<any[]>(groq`*[${VISIBLE_FILTER}]{ "slug": slug.current, _updatedAt }`)) || []
  } catch {
    return []
  }
}
