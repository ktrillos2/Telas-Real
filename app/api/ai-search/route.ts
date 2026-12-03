import { NextRequest, NextResponse, after } from "next/server"
import { createClient } from "next-sanity"
import { aiSearch, getAdvisorSettings, type AiSearchResult } from "@/lib/ai-search"
import { apiVersion, dataset, projectId } from "@/sanity/env"

const writeClient = createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN })

/** Guarda la consulta en Sanity → Asesor de telas (IA) → Consultas de los clientes. */
async function saveQuery(query: string, history: string[], page: string, result: AiSearchResult) {
  if (!process.env.SANITY_API_TOKEN) return
  const settings = await getAdvisorSettings()
  if (!settings.saveQueries) return
  await writeClient.create({
    _type: "aiSearchLog",
    query,
    history,
    answer: result.answer,
    didYouMean: result.didYouMean || undefined,
    products: result.products.map((p) => p.name),
    notAvailable: Boolean(result.notAvailable),
    source: result.fromCache ? "cache" : result.source,
    page: page || undefined,
    createdAt: new Date().toISOString(),
  })
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Límite simple por IP para cuidar el consumo de la API de Groq
const hits = new Map<string, number[]>()
const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 12

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > MAX_PER_WINDOW
}

export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "anon"
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Demasiadas búsquedas seguidas. Intenta de nuevo en un minuto." }, { status: 429 })
  }

  let query = ""
  let history: string[] = []
  let page = ""
  try {
    const body = await req.json()
    query = String(body?.query || "").trim()
    history = Array.isArray(body?.history) ? body.history.map(String).slice(-3) : []
    page = String(body?.page || "").slice(0, 200)
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
  }
  if (query.length < 3 || query.length > 200) {
    return NextResponse.json({ error: "Escribe entre 3 y 200 caracteres." }, { status: 400 })
  }

  try {
    const result = await aiSearch(query, history)
    // Se guarda después de responder: el cliente no espera
    after(() => saveQuery(query, history, page, result).catch((e) => console.error("[api/ai-search] no se guardó la consulta", e)))
    const { fromCache: _fromCache, ...publicResult } = result
    return NextResponse.json(publicResult)
  } catch (error) {
    console.error("[api/ai-search]", error)
    return NextResponse.json({ error: "No pudimos completar la búsqueda." }, { status: 500 })
  }
}
