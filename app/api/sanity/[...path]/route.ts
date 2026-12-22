import { NextRequest } from "next/server"
import { dataset, projectId, token } from "@/sanity/env"
import { isPublicQuery } from "@/lib/sanity-public-query"

/**
 * Proxy de solo lectura para las consultas GROQ del navegador (ver sanity/lib/client.ts).
 * Consulta la API CDN de Sanity con el token del servidor y guarda la respuesta en la caché de Vercel,
 * así muchas visitas comparten una sola consulta a Sanity.
 *
 * Solo pasan consultas sobre tipos públicos (lib/sanity-public-query.ts) y siempre lo publicado:
 * pedidos, usuarios y contactos nunca salen por aquí.
 */

const CACHE_SECONDS = 120
// Opciones que el cliente de Sanity puede pedir y no cambian qué documentos se ven
const ALLOWED_OPTIONS = ["returnQuery", "resultSourceMap"]

const authHeaders: Record<string, string> = token ? { authorization: `Bearer ${token}` } : {}

function sanityQueryUrl(path: string[], search: URLSearchParams): URL | null {
  // Solo /v{versión}/data/query/{dataset}: nada de mutaciones, assets ni otros endpoints
  const [version, data, endpoint, ds, ...rest] = path
  if (rest.length > 0 || !/^v\d{4}-\d{2}-\d{2}$/.test(version || "") || data !== "data" || endpoint !== "query" || ds !== dataset) {
    return null
  }
  const url = new URL(`https://${projectId}.apicdn.sanity.io/${version}/data/query/${ds}`)
  for (const name of ALLOWED_OPTIONS) {
    const value = search.get(name)
    if (value !== null) url.searchParams.set(name, value)
  }
  url.searchParams.set("perspective", "published")
  return url
}

/** Parámetros `$nombre=<json>` de la URL. Lanza un error si alguno no es JSON. */
function queryParams(search: URLSearchParams): Record<string, unknown> {
  const entries = Array.from(search.entries()).filter(([name]) => name.startsWith("$"))
  return Object.fromEntries(entries.map(([name, value]) => [name.slice(1), JSON.parse(value)]))
}

function respond(body: string, status: number, cacheable = false) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheable ? `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=600` : "no-store",
    },
  })
}
const respondError = (error: string, status: number) => respond(JSON.stringify({ error }), status)

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const search = req.nextUrl.searchParams
  const url = sanityQueryUrl((await params).path, search)
  if (!url) return respondError("NOT_FOUND", 404)

  const query = search.get("query")
  let values: Record<string, unknown>
  try {
    values = queryParams(search)
  } catch {
    return respondError("BAD_REQUEST", 400)
  }
  if (!isPublicQuery(query, values)) return respondError("QUERY_NOT_ALLOWED", 403)

  url.searchParams.set("query", query)
  for (const [name, value] of Object.entries(values)) url.searchParams.set(`$${name}`, JSON.stringify(value))
  try {
    const res = await fetch(url, { headers: { accept: "application/json", ...authHeaders }, next: { revalidate: CACHE_SECONDS } })
    return respond(await res.text(), res.status, res.ok)
  } catch {
    return respondError("SANITY_UNREACHABLE", 502)
  }
}

// Consultas muy largas (> 11 KB) el cliente las manda por POST: se reenvían sin caché
export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const url = sanityQueryUrl((await params).path, req.nextUrl.searchParams)
  if (!url) return respondError("NOT_FOUND", 404)

  const body = await req.json().catch(() => null)
  const query = body?.query
  const values = body?.params ?? {}
  if (typeof values !== "object" || Array.isArray(values)) return respondError("BAD_REQUEST", 400)
  if (!isPublicQuery(query, values)) return respondError("QUERY_NOT_ALLOWED", 403)

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json", ...authHeaders },
      body: JSON.stringify({ query, params: values }),
      cache: "no-store",
    })
    return respond(await res.text(), res.status)
  } catch {
    return respondError("SANITY_UNREACHABLE", 502)
  }
}
