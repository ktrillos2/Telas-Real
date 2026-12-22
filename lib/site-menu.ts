import { stegaClean } from "next-sanity"
import type { MenuLink, StoreSettings } from "@/lib/store-settings"

/**
 * Menú principal de la web (escritorio y celular). Orden fijo: Personalizado, Insumos, Telas,
 * las opciones nuevas que se agreguen en Sanity (Encabezado → Menú Principal), De tu Interés y
 * Sobre Nosotros. Cada enlace puede tener sub-opciones ("opciones de las opciones").
 */

export interface NavLink {
  label: string
  url: string
  highlight?: boolean
  /** Sub-opciones del enlace */
  children?: NavLink[]
}

export interface NavColumn {
  title: string
  contentType?: "manual" | "usage" | "tone" | "offer" | "links" | "category"
  links: NavLink[]
}

export interface NavItem {
  _key: string
  label: string
  link?: string
  hasMegaMenu?: boolean
  megaMenuColumns?: NavColumn[]
  /** Opción nueva agregada en el admin (usa su propio enlace) */
  isCustom?: boolean
}

const DEFAULT_INSUMOS_LINKS: NavLink[] = [
  { label: "Todos los insumos", url: "/tienda?categoria=insumos" },
  { label: "Hilos", url: "/tienda?categoria=hilos" },
  { label: "Tijeras", url: "/tienda?categoria=tijeras" },
]

const label = (m: any) => String(m?.label || "").toLowerCase().trim()
/** Opciones que la web ya no muestra en el menú principal (tienen su propio lugar) */
const isHiddenItem = (m: any) => {
  const l = label(m)
  return l.includes("calculadora") || l === "ubicaciones" || l.includes("puntos")
}

function cleanLink(l: any): NavLink | null {
  if (!l?.label || !l?.url) return null
  const children = (Array.isArray(l.children) ? l.children : []).map(cleanLink).filter(Boolean) as NavLink[]
  return { label: String(l.label), url: String(l.url), highlight: !!l.highlight, ...(children.length ? { children } : {}) }
}

/** Columnas del admin limpias (enlaces sin texto o sin URL se descartan) */
/**
 * Qué muestra una columna del Mega Menú. Manda el «Tipo de Contenido» elegido en el admin
 * (Enlaces Manuales, Catálogo de Usos, Catálogo de Tonos, Ofertas). Solo si la columna no tiene
 * tipo se adivina por el título, como antes ("Usos", "Tonos", "Sublimados", "Ofertas").
 */
export type ColumnKind = "usage" | "tone" | "offer" | "sublimados" | "links"
export function columnKind(col: any): ColumnKind {
  // stegaClean: en desarrollo y en las vistas previas Sanity agrega caracteres invisibles al texto
  const t = stegaClean(col?.contentType)
  if (t === "usage" || t === "tone" || t === "offer") return t
  // Catálogo de Categorías: el servidor ya puso sus enlaces (fillCategoryColumns) y se dibuja como enlaces
  if (t === "manual" || t === "links" || t === "category") return "links"
  const title = String(stegaClean(col?.title) || "").toLowerCase()
  if (title.includes("uso")) return "usage"
  if (title.includes("tono")) return "tone"
  if (title.includes("sublimad")) return "sublimados"
  if (title.includes("oferta")) return "offer"
  return "links"
}

/** Categorías que no van en «Catálogo de Categorías»: las que ya tienen su lugar (Productos, Insumos) */
const isMenuCategory = (slug: string) => {
  const s = slug.toLowerCase()
  return !s.startsWith("productos") && !s.includes("sublimad") && !s.includes("unicolor") && !s.includes("hilo") && !s.includes("tijera") && !s.includes("insumo")
}

/**
 * Columnas «Catálogo de Categorías» del Mega Menú: se llenan con las categorías de tela activas que
 * tienen telas disponibles (Telas y productos → Categorías). Se hace en el servidor (app/layout.tsx).
 */
export function fillCategoryColumns<T extends { menu?: any[] } | null | undefined>(header: T, categories: { name?: string; slug?: string }[] | undefined): T {
  if (!header?.menu) return header
  const links = (categories || [])
    .map((c) => ({ name: stegaClean(c?.name), slug: stegaClean(c?.slug) }))
    .filter((c) => c.name && c.slug && isMenuCategory(c.slug))
    .map((c) => ({ label: String(c.name).trim(), url: `/tienda/${String(c.slug).trim().replace(/\s+/g, "-")}` }))
  return {
    ...header,
    menu: header.menu.map((m: any) =>
      Array.isArray(m?.megaMenuColumns) && m.megaMenuColumns.some((c: any) => stegaClean(c?.contentType) === "category")
        ? { ...m, megaMenuColumns: m.megaMenuColumns.map((c: any) => (stegaClean(c?.contentType) === "category" ? { ...c, contentType: "category", links } : c)) }
        : m
    ),
  }
}

function cleanColumns(cols: any): NavColumn[] {
  return (Array.isArray(cols) ? cols : []).map((c: any) => ({
    ...c,
    title: String(c?.title || ""),
    links: (Array.isArray(c?.links) ? c.links : []).map(cleanLink).filter(Boolean) as NavLink[],
  }))
}

const linksMenu = (base: any, key: string, text: string, link: string | undefined, links: MenuLink[] | NavLink[]): NavItem => ({
  ...(base || {}),
  _key: base?._key || key,
  label: base?.label || text,
  link: base?.link || link,
  hasMegaMenu: true,
  megaMenuColumns: [{ title: "", contentType: "links", links: (links as any[]).map(cleanLink).filter(Boolean) as NavLink[] }],
})

export function buildSiteMenu(config: { menu?: any[]; menuManaged?: boolean } | null | undefined, storeSettings: StoreSettings): NavItem[] {
  const menu: any[] = (config?.menu || []).filter((m) => m && m.label)

  // El admin manda (Encabezado → Menú Principal): se muestra tal cual, en su orden, sin opciones fijas
  // ni ocultas por nombre. «menuManaged» quedó activo el 2026-12-22, cuando el menú de la web se copió al admin.
  if (config?.menuManaged) {
    return menu
      .filter((m) => m.hideFromMenu !== true)
      .map((m) => {
        const cols = cleanColumns(m.megaMenuColumns).filter((c) => c.links.length > 0 || (c.contentType && c.contentType !== "manual"))
        return { ...m, isCustom: true, hasMegaMenu: !!m.hasMegaMenu && cols.length > 0, megaMenuColumns: cols }
      })
  }

  let telas = menu.find((m) => label(m).includes("tela") || label(m).includes("tienda"))
  let personalizado = menu.find((m) => label(m).includes("personaliz"))
  // Si el admin cambió los nombres, se usan las dos primeras opciones
  if (!telas && menu.length > 0) telas = menu[0]
  if (!personalizado && menu.length > 1) personalizado = menu[1]
  const nosotros = menu.find((m) => label(m).includes("nosotros") || label(m).includes("conocenos") || label(m).includes("conócenos"))
  const insumos = menu.find((m) => label(m).includes("insumo"))
  const interes = menu.find((m) => label(m).includes("interés") || label(m).includes("interes"))

  // Insumos: los enlaces del admin si los tiene; si no, Todos / Hilos / Tijeras
  const insumosLinks = cleanColumns(insumos?.megaMenuColumns).flatMap((c) => c.links)
  const insumosItem: NavItem = {
    ...(insumos || {}),
    _key: insumos?._key || "insumos",
    label: insumos?.label || "Insumos",
    link: "/tienda?categoria=insumos",
    hasMegaMenu: true,
    megaMenuColumns: [{ title: "", contentType: "manual", links: insumosLinks.length ? insumosLinks : DEFAULT_INSUMOS_LINKS }],
  }

  // De tu interés y Sobre Nosotros: enlaces de "Ajustes de la tienda" (+ los que se agreguen aquí en el admin)
  const extraLinks = (item: any) => cleanColumns(item?.megaMenuColumns).flatMap((c) => c.links)
  const deTuInteres = linksMenu({ _key: "de-tu-interes" }, "de-tu-interes", "De tu Interés", undefined, [
    ...storeSettings.interestLinks,
    ...extraLinks(interes),
  ])
  const sobreNosotros = linksMenu(nosotros, "sobre-nosotros", "Sobre Nosotros", "/conocenos", [
    ...storeSettings.aboutLinks,
    ...extraLinks(nosotros),
  ])

  const used = new Set([telas, personalizado, nosotros, insumos, interes].filter(Boolean))
  // Lo que ya está en De tu interés / Sobre Nosotros / Insumos no se repite como opción nueva
  // (ej. las antiguas "Blogs" o "Quienes Somos" del admin)
  const shown = [...(deTuInteres.megaMenuColumns?.[0]?.links || []), ...(sobreNosotros.megaMenuColumns?.[0]?.links || []), ...insumosItem.megaMenuColumns![0].links]
  const shownUrls = new Set(shown.map((l) => l.url.replace(/\/$/, "").toLowerCase()))
  const shownLabels = new Set(shown.map((l) => l.label.toLowerCase().trim()))
  const isDuplicate = (m: any) =>
    /qui[eé]nes somos/.test(label(m)) || shownLabels.has(label(m)) || (!!m.link && shownUrls.has(String(m.link).replace(/\/$/, "").toLowerCase()))
  // Opciones nuevas del admin (ej. "Navidad", "Mayoristas"): con desplegable si tienen columnas
  const extras: NavItem[] = menu
    .filter((m) => !used.has(m) && !isHiddenItem(m) && m.hideFromMenu !== true && !isDuplicate(m))
    .map((m) => {
      const cols = cleanColumns(m.megaMenuColumns).filter((c) => c.links.length > 0 || (c.contentType && c.contentType !== "manual"))
      // isCustom: el enlace es el del admin aunque el nombre diga "tela" o "insumos"
      return { ...m, isCustom: true, hasMegaMenu: !!m.hasMegaMenu && cols.length > 0, megaMenuColumns: cols }
    })

  const out: NavItem[] = []
  if (personalizado) out.push({ ...personalizado, megaMenuColumns: cleanColumns(personalizado.megaMenuColumns) })
  out.push(insumosItem)
  if (telas && telas !== personalizado) out.push({ ...telas, megaMenuColumns: cleanColumns(telas.megaMenuColumns) })
  out.push(...extras)
  out.push(deTuInteres)
  if (!nosotros || (nosotros !== telas && nosotros !== personalizado)) out.push(sobreNosotros)
  return out
}

/** Menús que son solo una lista de enlaces (De tu interés, Insumos, Sobre Nosotros…): desplegable compacto. */
export function isCompactMenu(item: any): boolean {
  if (item?._key === "de-tu-interes" || item?._key === "insumos") return true
  const cols = item?.megaMenuColumns || []
  return cols.length === 1 && (cols[0]?.contentType === "links" || ((cols[0]?.contentType || "manual") === "manual" && !cols[0]?.title))
}
