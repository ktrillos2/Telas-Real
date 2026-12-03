/**
 * Fechas comerciales de las colecciones de temporada (Sanity → Colecciones Comerciales) y de las
 * etiquetas de los diseños sublimados. Se usan en el admin (plantillas "Nueva colección de…",
 * acción "Duplicar para otra fecha", etiquetas de los diseños) y en la web (colores de cada tema).
 */

export type CollectionTheme =
  | "navidad"
  | "halloween"
  | "amor"
  | "madres"
  | "padres"
  | "escolar"
  | "mundial"
  | "marca"
  | "oscuro"

export const THEME_OPTIONS: Array<{ title: string; value: CollectionTheme }> = [
  { title: "Navidad (verde y rojo)", value: "navidad" },
  { title: "Halloween (naranja y morado)", value: "halloween" },
  { title: "Amor y amistad (vino y rosado)", value: "amor" },
  { title: "Día de la Madre (rosado y lila)", value: "madres" },
  { title: "Día del Padre (azul y arena)", value: "padres" },
  { title: "Mes escolar (azul y amarillo)", value: "escolar" },
  { title: "Mundial / fútbol (verde cancha y amarillo)", value: "mundial" },
  { title: "Telas Real (azul de la marca)", value: "marca" },
  { title: "Oscuro elegante (negro y dorado, Black Friday)", value: "oscuro" },
]

export const COLLECTION_THEMES: CollectionTheme[] = THEME_OPTIONS.map((t) => t.value)

export interface CommercialDate {
  /** También es la etiqueta de los diseños (imagenSublimada.tags) */
  id: string
  /** Nombre en el admin */
  name: string
  title: string
  highlight: string
  subtitle: string
  theme: CollectionTheme
  /** Ventana habitual [mes, día] (hora de Colombia). Sin fechas = la colección queda sin programar */
  from?: [number, number]
  to?: [number, number]
  /** Palabras de la subcategoría de un diseño que también cuentan como esta fecha (ej. "NAVIDAD TENDENCIA") */
  aliases: string[]
}

export const COMMERCIAL_DATES: CommercialDate[] = [
  {
    id: "navidad",
    name: "Navidad",
    title: "Telas para Navidad",
    highlight: "Navidad",
    subtitle: "Diseños perfectos para pijamas, sacos, decoración y manualidades",
    theme: "navidad",
    from: [11, 1],
    to: [1, 7],
    aliases: ["navidad", "navideño", "navideña", "navideños", "navideñas", "christmas", "decembrino"],
  },
  {
    id: "halloween",
    name: "Halloween",
    title: "Telas para Halloween",
    highlight: "Halloween",
    subtitle: "Disfraces, decoración y accesorios para la noche más divertida del año",
    theme: "halloween",
    from: [9, 25],
    to: [11, 1],
    aliases: ["halloween", "día de brujas", "brujas", "disfraces"],
  },
  {
    id: "escolar",
    name: "Mes escolar",
    title: "Telas para el regreso a clases",
    highlight: "regreso a clases",
    subtitle: "Uniformes, morrales, cartucheras y forros para el colegio",
    theme: "escolar",
    from: [1, 2],
    to: [2, 28],
    aliases: ["escolar", "colegio", "regreso a clases", "uniformes", "temporada escolar"],
  },
  {
    id: "madres",
    name: "Día de la Madre",
    title: "Telas para el Día de la Madre",
    highlight: "Madre",
    subtitle: "Regalos, pijamas y detalles hechos a mano para mamá",
    theme: "madres",
    from: [4, 15],
    to: [5, 31],
    aliases: ["madres", "día de la madre", "día de madres", "mamá", "mamás"],
  },
  {
    id: "padres",
    name: "Día del Padre",
    title: "Telas para el Día del Padre",
    highlight: "Padre",
    subtitle: "Camisas, pijamas y regalos para papá",
    theme: "padres",
    from: [6, 1],
    to: [6, 30],
    aliases: ["padres", "día del padre", "papá", "papás"],
  },
  {
    id: "amor",
    name: "Amor y amistad",
    title: "Telas para Amor y Amistad",
    highlight: "Amor y Amistad",
    subtitle: "Detalles, cojines y regalos para compartir en septiembre",
    theme: "amor",
    from: [8, 25],
    to: [9, 30],
    aliases: ["amor y amistad", "san valentín", "corazones", "amistad"],
  },
  {
    id: "mundial",
    name: "Mundial / fútbol",
    title: "Telas para alentar a la Selección",
    highlight: "Selección",
    subtitle: "Camisetas, banderas y uniformes para vivir el fútbol",
    theme: "mundial",
    aliases: ["mundial", "fútbol", "selección", "copa américa"],
  },
  {
    id: "blackfriday",
    name: "Black Friday",
    title: "Black Friday en telas",
    highlight: "Black Friday",
    subtitle: "Precios especiales por tiempo limitado",
    theme: "oscuro",
    from: [11, 20],
    to: [12, 2],
    aliases: ["black friday", "blackfriday", "cyber monday"],
  },
]

/** Etiquetas para los diseños: las fechas comerciales y algunas temáticas frecuentes */
export const DESIGN_TAG_OPTIONS: Array<{ title: string; value: string }> = [
  ...COMMERCIAL_DATES.map((d) => ({ title: d.name, value: d.id })),
  { title: "Infantil", value: "infantil" },
  { title: "Animales", value: "animales" },
  { title: "Flores", value: "flores" },
  { title: "Cuadros", value: "cuadros" },
]

export function normalizeTag(v: unknown): string {
  return String(v ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

/** Etiqueta + sus alias tal cual (con tildes) y sin tildes: para buscar en las subcategorías de los diseños */
export function tagAliases(tag: string): string[] {
  const id = normalizeTag(tag)
  const date = COMMERCIAL_DATES.find((d) => d.id === id)
  const raw = [id, ...(date?.aliases || [])].map((a) => a.toLowerCase().trim()).filter(Boolean)
  return Array.from(new Set([...raw, ...raw.map(normalizeTag)].filter(Boolean)))
}

/**
 * ¿El diseño lleva alguna de estas etiquetas? Cuenta la etiqueta del diseño o una subcategoría que
 * contenga la fecha (ej. "NAVIDAD TENDENCIA 🎅" = Navidad, "EQUIPOS DE FUTBOL" = Mundial / fútbol).
 */
export function designHasTag(design: { tags?: string[] | null; subcategory?: string | null }, tags: string[]): boolean {
  const own = new Set((design.tags || []).map(normalizeTag).filter(Boolean))
  const sub = ` ${normalizeTag(design.subcategory)} `
  return tags.some((t) => {
    const id = normalizeTag(t)
    if (own.has(id)) return true
    return sub.trim() !== "" && tagAliases(t).some((a) => sub.includes(` ${normalizeTag(a)} `))
  })
}

/** Fechas de la próxima temporada (o la actual si ya empezó), en hora de Colombia */
export function nextSeasonDates(date: CommercialDate, now = new Date()): { startDate?: string; endDate?: string } {
  if (!date.from || !date.to) return {}
  const iso = (y: number, [m, d]: [number, number], end: boolean) =>
    new Date(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${end ? "23:59:00" : "00:00:00"}-05:00`).toISOString()
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const crossesYear = date.to[0] < date.from[0]
    const startDate = iso(y, date.from, false)
    const endDate = iso(crossesYear ? y + 1 : y, date.to, true)
    if (new Date(endDate) > now) return { startDate, endDate }
  }
  return {}
}
