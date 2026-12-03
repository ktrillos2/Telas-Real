import { NextRequest, NextResponse, after } from "next/server"
import { createClient } from "next-sanity"
import { aiSearch, getAdvisorSettings, type AiSearchResult, type ChatTurn } from "@/lib/ai-search"
import { apiVersion, dataset, projectId } from "@/sanity/env"

const writeClient = createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN })

const key = () => Math.random().toString(36).slice(2, 12)

/**
 * Guarda la conversación en Sanity → Asesor de telas (IA) → Conversaciones de los clientes.
 * Toda la conversación del chat queda en un solo documento (un id por conversación).
 */
async function saveQuery(query: string, conversationId: string, page: string, result: AiSearchResult) {
  if (!process.env.SANITY_API_TOKEN) return
  const settings = await getAdvisorSettings()
  if (!settings.saveQueries) return
  const now = new Date().toISOString()
  const messages = [
    { _key: key(), _type: "chatMessage", role: "user", text: query, at: now },
    {
      _key: key(),
      _type: "chatMessage",
      role: "assistant",
      text: result.answer,
      products: result.products.map((p) => p.name),
      notAvailable: Boolean(result.notAvailable),
      at: now,
    },
  ]
  const id = `aichat-${conversationId || crypto.randomUUID()}`
  await writeClient.createIfNotExists({ _id: id, _type: "aiSearchLog", query, page: page || undefined, createdAt: now, messages: [], messageCount: 0 })
  const patch = writeClient
    .patch(id)
    .setIfMissing({ messages: [], messageCount: 0 })
    .append("messages", messages)
    .inc({ messageCount: 1 })
    .set({ updatedAt: now })
  if (result.notAvailable) patch.set({ notAvailable: true })
  await patch.commit()
}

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
  let history: ChatTurn[] = []
  let page = ""
  let conversationId = ""
  try {
    const body = await req.json()
    query = String(body?.query || "").trim()
    history = (Array.isArray(body?.history) ? body.history : [])
      .slice(-6)
      .map((h: any): ChatTurn => (typeof h === "string" ? { role: "user", text: h } : { role: h?.role === "assistant" ? "assistant" : "user", text: String(h?.text || "") }))
    conversationId = String(body?.conversationId || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64)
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
    after(() => saveQuery(query, conversationId, page, result).catch((e) => console.error("[api/ai-search] no se guardó la consulta", e)))
    const { fromCache: _fromCache, ...publicResult } = result
    return NextResponse.json(publicResult)
  } catch (error) {
    console.error("[api/ai-search]", error)
    return NextResponse.json({ error: "No pudimos completar la búsqueda." }, { status: 500 })
  }
}
