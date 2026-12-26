/**
 * Buscador de diseños sublimados (ficha de producto y /personalizado).
 * Busca por nombre, tema, palabras de búsqueda y código, sin importar tildes, plurales ni errores pequeños
 * de escritura. Primero van las coincidencias y después los parecidos (mismo tema o parte de lo buscado).
 */
export interface SearchableDesign {
  name?: string
  title?: string
  code?: string
  theme?: string
  keywords?: string[] | null
  subcategory?: string
}

/** Campos que necesita el buscador, para las consultas a Sanity */
export const DESIGN_SEARCH_FIELDS = `title, code, theme, keywords`

const MAX_SIMILAR = 48

const normalize = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u200B-\u200D\u2060-\u2064\uFEFF]/g, "")
    .replace(/\.(jpe?g|png|webp)$/, "")

/** Raíz igual para singular y plural: gatos/gato → gato, corazones/corazón → corazon, dulces/dulce → dulz, peces/pez → pez */
const stem = (w: string) =>
  w.length < 4 || /\d/.test(w) ? w : w.replace(/s$/, "").replace(/(?<=...)e$/, "").replace(/c$/, "z")

const STOPWORDS = new Set(["de", "del", "la", "las", "el", "los", "con", "y", "en", "a", "un", "una", "para", "por", "tela", "telas", "diseno", "disenos", "estampado", "estampados"].map(stem))
// Fondo y colores afinan la búsqueda, pero solos no hacen que dos diseños se parezcan
const WEAK = new Set(["fondo", "color", "blanco", "blanca", "negro", "negra", "rojo", "roja", "rosado", "rosada", "rosa", "azul", "verde", "amarillo", "amarilla", "beige", "gris", "cafe", "lila", "morado", "morada", "naranja", "fucsia", "crema", "claro", "clara", "oscuro", "oscura", "pastel", "grande", "pequeno", "pequena"].map(stem))

const words = (s: unknown) => normalize(s).split(/[^a-z0-9]+/).filter(Boolean).map(stem)
const compact = (s: unknown) => normalize(s).replace(/[^a-z0-9]/g, "")

/** ¿Se escriben casi igual? (una letra de diferencia, o dos en palabras largas) */
function almostEqual(a: string, b: string): boolean {
  const max = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0
  if (!max || Math.abs(a.length - b.length) > max) return false
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length] <= max
}

function indexDesign(d: SearchableDesign) {
  const fields: [string[], number][] = [
    [words(d.theme), 5],
    [words(d.title), 4],
    [(d.keywords || []).flatMap(words), 3],
    [words(d.subcategory), 2],
    [words(d.name), 2],
  ]
  return { fields, code: compact(d.code), file: compact(d.name) }
}

/** Puntos de una palabra buscada contra un diseño (0 = no aparece) */
function wordScore(index: ReturnType<typeof indexDesign>, word: string, fuzzy: boolean): number {
  let best = 0
  for (const [list, weight] of index.fields) {
    for (const w of list) {
      const hit = w === word ? 1 : word.length >= 3 && w.startsWith(word) ? 0.8 : fuzzy && !/\d/.test(word) && almostEqual(word, w) ? 0.5 : 0
      best = Math.max(best, hit * weight)
    }
  }
  return best
}

/** Cuánto se reutiliza la lista ya descargada: así una página abierta no muestra diseños ya desactivados */
export const SEARCH_POOL_MS = 60_000

export function searchDesigns<T extends SearchableDesign>(designs: T[], search: string): { matches: T[]; similar: T[] } {
  const terms = words(search).filter((w) => !STOPWORDS.has(w))
  if (!terms.length) return { matches: designs, similar: [] }
  const indexed = designs.map((design) => ({ design, index: indexDesign(design) }))
  const byScore = (list: { design: T; score: number }[]) => list.sort((a, b) => b.score - a.score).map((x) => x.design)

  // 1. Código («CA-355», «ca 355», «355»): el exacto primero y luego sus variantes (CA-355A)
  const code = compact(search)
  let found: { design: T; score: number }[] = []
  if (/\d/.test(code)) {
    found = indexed
      .map(({ design, index }) => ({
        design,
        score:
          index.code === code ? 4
          : index.code.startsWith(code) ? 3
          : code.length >= 3 && (index.code.includes(code) || index.file.includes(code)) ? 2
          // «2026» también está en un nombre como «Navidad 2026»
          : terms.every((t) => index.fields.slice(0, 3).some(([list]) => list.includes(t))) ? 1
          : 0,
      }))
      .filter((x) => x.score > 0)
  }

  // 2. Palabras: deben aparecer todas. Solo si una no existe en ningún diseño se acepta mal escrita
  const known = terms.map((t) => indexed.some(({ index }) => wordScore(index, t, false) > 0))
  const scored = indexed.map(({ design, index }) => {
    const scores = terms.map((t, i) => wordScore(index, t, !known[i]))
    return { design, scores, hits: scores.filter(Boolean).length, score: scores.reduce((a, b) => a + b, 0) }
  })
  if (!found.length) found = scored.filter((x) => x.hits === terms.length)
  const matches = byScore(found)

  // 3. Parecidos: el tema de los primeros resultados y los que tienen parte de lo buscado (no solo el color)
  const byCode = found.length > 0 && /\d/.test(code)
  const strong = terms.map((t) => !byCode && !WEAK.has(t))
  const themes = new Set(matches.slice(0, 3).map((d) => normalize(d.theme)).filter(Boolean))
  const taken = new Set(matches)
  const similar = byScore(
    scored
      .filter((x) => !taken.has(x.design))
      .map((x) => {
        const sameTheme = themes.has(normalize(x.design.theme))
        const related = sameTheme || x.scores.some((s, i) => s > 0 && strong[i])
        return { design: x.design, score: related ? x.score + (sameTheme ? 10 : 0) : 0 }
      })
      .filter((x) => x.score > 0)
  ).slice(0, MAX_SIMILAR)
  return { matches, similar }
}

/** Nombre que ve el cliente: «Abejas y girasoles», o el del archivo sin extensión ni «(1)» si aún no tiene */
export const designTitle = (d?: SearchableDesign | null): string =>
  d?.title ||
  (d?.name || "")
    .replace(/[\u200B-\u200D\u2060-\u2064\uFEFF]/g, "")
    .trim()
    .replace(/\.(jpe?g|png|webp|gif|avif|tiff?)$/i, "")
    .replace(/(\s*-?\s*copia|\s*\(\d+\)|~\d+)+$/i, "")
    .trim() ||
  "Diseño"

/**
 * Nombre que llega al carrito y al pedido: el del archivo, como siempre (con él se despacha).
 * Si el archivo no trae el código (ej. «Captura de pantalla…»), se le pone delante.
 */
export function designOrderName(d: SearchableDesign): string {
  const name = d.name || ""
  return d.code && !compact(name).includes(compact(d.code)) ? `${d.code} (${name})` : name
}
