import { parse } from "groq-js"

/**
 * Qué puede consultar el navegador en Sanity a través de /api/sanity.
 *
 * La base de datos también guarda pedidos, usuarios y contactos. El proxy consulta con el token del
 * servidor, así que solo deja pasar consultas en las que TODO `*` está filtrado por un tipo de esta lista.
 * Si una página nueva consulta otro tipo desde el navegador, hay que agregarlo aquí (nunca tipos con
 * datos de clientes: order, user, whatsappLead, b2bLead, pqr, smsLog, clienteMayorista, aiSearchLog...).
 */
export const PUBLIC_TYPES: ReadonlySet<string> = new Set([
  "calculadoraSettings",
  "category",
  "eventConfig",
  "eventSettings",
  "globalSettings",
  "header",
  "homeBanners",
  "homeConocenos",
  "homeServices",
  "imagenSublimada",
  "product",
  "storeAvatar",
  "usage",
  "whatsappSettings",
])

// Funciones que solo calculan sobre lo ya filtrado. Quedan fuera las que leen otros documentos (documents::get...)
const SAFE_FUNCTIONS: ReadonlySet<string> = new Set([
  "global::coalesce", "global::count", "global::dateTime", "global::defined", "global::length", "global::lower",
  "global::now", "global::path", "global::references", "global::round", "global::select", "global::string", "global::upper",
])
const SAFE_PIPES: ReadonlySet<string> = new Set(["order"])

const MAX_QUERY_LENGTH = 30_000

// Los parámetros se analizan como texto fijo: así `_type == $tipo` nunca cuenta como tipo público
const PARAM_PLACEHOLDER = "\u0000param"

const isScalar = (v: unknown) => v === null || ["string", "number", "boolean"].includes(typeof v)
// Un objeto como parámetro ({"_ref": "id"}) se podría abrir con -> y llegar a cualquier documento
const isPlainParam = (v: unknown) => isScalar(v) || (Array.isArray(v) && v.every(isScalar))

type Node = Record<string, any>
const isNode = (v: unknown): v is Node => typeof v === "object" && v !== null

const isTypeField = (n: Node) => n?.type === "AccessAttribute" && n.name === "_type" && !n.base
const isPublicType = (n: Node) => n?.type === "Value" && typeof n.value === "string" && PUBLIC_TYPES.has(n.value)

/** El filtro obliga a que `_type` sea público: `_type == "x"` o `_type in ["x"]`, solo o unido con &&. */
function requiresPublicType(expr: Node): boolean {
  if (expr?.type === "Group") return requiresPublicType(expr.base)
  if (expr?.type === "And") return requiresPublicType(expr.left) || requiresPublicType(expr.right)
  if (expr?.type !== "OpCall") return false
  if (expr.op === "==") {
    return (isTypeField(expr.left) && isPublicType(expr.right)) || (isTypeField(expr.right) && isPublicType(expr.left))
  }
  return (
    expr.op === "in" &&
    isTypeField(expr.left) &&
    expr.right?.type === "Array" &&
    expr.right.elements.length > 0 &&
    expr.right.elements.every((e: Node) => !e.isSplat && isPublicType(e.value))
  )
}

function isSafe(node: unknown): boolean {
  if (Array.isArray(node)) return node.every(isSafe)
  if (!isNode(node)) return true
  switch (node.type) {
    case "Everything":
      return false // un * sin filtro de tipo público (los permitidos se consumen en "Filter")
    case "Value":
      return true
    case "Filter":
      if (node.base?.type === "Everything") return requiresPublicType(node.expr) && isSafe(node.expr)
      break
    case "FuncCall":
      if (!SAFE_FUNCTIONS.has(`${node.namespace}::${node.name}`)) return false
      return isSafe(node.args)
    case "PipeFuncCall":
      if (!SAFE_PIPES.has(node.name)) return false
      return isSafe(node.base) && isSafe(node.args)
    case "ObjectAttributeValue":
    case "ObjectConditionalSplat":
      // Una referencia armada a mano ({"_ref": "id"}->) permitiría abrir cualquier documento
      if (node.name === "_ref") return false
      break
    case "Parameter":
      return true
  }
  return Object.entries(node).every(([key, value]) => key === "func" || isSafe(value))
}

/** true si la consulta solo puede devolver documentos de tipos públicos. */
export function isPublicQuery(query: unknown, params: Record<string, unknown> = {}): query is string {
  if (typeof query !== "string" || !query.trim() || query.length > MAX_QUERY_LENGTH) return false
  if (/\bfn\b/.test(query) || !Object.values(params).every(isPlainParam)) return false
  try {
    const placeholders = Object.fromEntries(Object.keys(params).map((k) => [k, PARAM_PLACEHOLDER]))
    return isSafe(parse(query, { params: placeholders }))
  } catch {
    return false
  }
}
