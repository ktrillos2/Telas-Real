import { NextRequest, NextResponse } from "next/server"
import { randomBytes, timingSafeEqual } from "crypto"
import { createClient } from "next-sanity"
import {
  ADMIN_HELP_KEY_HEADER,
  ADMIN_HELP_KEY_ID,
  ADMIN_MAP,
  getAdminEntry,
  searchAdminMap,
  sectionTitle,
  type AdminEntry,
} from "@/lib/admin-map"
import { apiVersion, dataset, projectId } from "@/sanity/env"

/**
 * Chat de ayuda del admin (botón redondo abajo a la izquierda en /admin).
 * Dice dónde está cada opción y el paso a paso, con botones para ir.
 * Solo responde a personas con sesión en el admin y NO guarda nada
 * (no va a "Asesor de telas (IA) → Conversaciones").
 */

export const dynamic = "force-dynamic"

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b" // el mismo del asesor de telas

type Turn = { role: "user" | "assistant"; text: string }
type HelpLink = { id: string; title: string; path: string; route: string }

const toLink = (e: AdminEntry): HelpLink => ({ id: e.id, title: e.title, path: e.path, route: e.route })

// ── Sesión del admin ──
// Quien tiene sesión en el admin (con cookie o con token) puede leer el documento privado
// "secrets.adminHelp" y manda su clave en cada pregunta. Sin sesión no se puede leer.
// El servidor crea la clave y la cambia cada día: quien pierde el acceso al admin no puede leer
// la nueva. Cada servidor la recuerda 1 minuto y la vuelve a leer si no coincide (máx. cada 10 s),
// por si otro servidor la cambió. Las preguntas que llegan juntas comparten una sola lectura y, si
// Sanity falla, se espera 30 s: así nadie puede gastar consultas a Sanity mandando muchas peticiones.
const sanity = process.env.SANITY_API_TOKEN
  ? createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN, perspective: "raw" })
  : null
const KEY_MAX_AGE = 24 * 60 * 60_000
let keyCache: { key: string; until: number; at: number } | null = null
let keyRetryAt = 0
let keyLoading: Promise<string> | null = null

type KeyDoc = { _rev: string; key?: string; rotatedAt?: string } | null

async function helpKey(refresh = false): Promise<string | null> {
  if (!refresh && keyCache && keyCache.until > Date.now()) return keyCache.key
  if (!sanity || keyRetryAt > Date.now()) return null
  keyLoading ??= loadKey(sanity).finally(() => {
    keyLoading = null
  })
  return keyLoading
}

async function loadKey(db: NonNullable<typeof sanity>): Promise<string> {
  try {
    const read = () => db.fetch<KeyDoc>(`*[_id == $id][0]{ _rev, key, rotatedAt }`, { id: ADMIN_HELP_KEY_ID })
    let doc = await read()
    if (!doc?.key || !(Date.now() - Date.parse(doc.rotatedAt || "") < KEY_MAX_AGE)) {
      const fresh = { key: randomBytes(24).toString("hex"), rotatedAt: new Date().toISOString() }
      if (doc) {
        // Si otro servidor la cambió al mismo tiempo, este cambio falla y se usa la suya
        await db
          .patch(ADMIN_HELP_KEY_ID)
          .ifRevisionId(doc._rev)
          .set(fresh)
          .commit()
          .catch((error) => console.warn("Ayuda del admin: no se cambió la clave:", (error as Error)?.message))
      } else {
        await db.createIfNotExists({ _id: ADMIN_HELP_KEY_ID, _type: "adminHelpKey", ...fresh })
      }
      doc = await read()
    }
    if (!doc?.key) throw new Error("el documento no tiene clave")
    keyCache = { key: doc.key, until: Date.now() + 60_000, at: Date.now() }
    return doc.key
  } catch (error) {
    keyRetryAt = Date.now() + 30_000
    throw error
  }
}

function sameKey(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

// ── Límite por conexión para cuidar el consumo de Groq (solo preguntas con sesión) ──
const hits = new Map<string, number[]>()
function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60_000)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 2000) hits.clear()
  return recent.length > 60
}

// ── Respuesta sin IA: lo más parecido del mapa ──
function localAnswer(found: AdminEntry[]) {
  const top = found[0]
  if (!top) {
    const guide = getAdminEntry("guia")!
    return {
      answer: "No encontré esa opción. Prueba con otras palabras (ej. «cupón», «banner», «etiqueta», «cinta de anuncios») o revisa la Guía del admin.",
      steps: [] as string[],
      links: [toLink(guide)],
      ai: false,
    }
  }
  return {
    answer: `Está en: ${top.route}.`,
    steps: [...top.steps, ...(top.tip ? [`Consejo: ${top.tip}`] : [])],
    links: found.slice(0, 3).map(toLink),
    ai: false,
  }
}

const SYSTEM_PROMPT = `Eres la ayuda interna del panel administrativo (Sanity Studio en /admin) de la tienda de telas Telas Real.
Tu único trabajo: decirle a alguien del equipo DÓNDE está cada opción del admin y CÓMO cambiarla, paso a paso.

Reglas:
- Usa solo el MAPA DEL ADMIN que te doy. Nunca inventes menús, pestañas, campos ni botones.
- Escribe en español de Colombia, claro y corto, tuteando.
- "answer": 1 o 2 frases: dónde está (la ruta del mapa) y qué se hace ahí.
- "steps": de 2 a 6 pasos concretos. El primero dice cómo llegar (la ruta exacta del mapa). Usa los nombres de campos y pestañas tal cual, entre «».
- Si el cambio se publica, el último paso es pulsar «Publish».
- "links": de 1 a 3 ids del mapa a los que conviene ir, el más útil primero. Solo ids que existan en el mapa.
- Si preguntan algo que el mapa no cubre o que no es del admin, dilo en "answer" sin inventar y pon en "links" lo más parecido o "guia".
- No des datos de clientes, ventas ni pedidos: solo ubicación y pasos.
- Si la pregunta sigue la conversación (ej. "¿y para quitarla?"), responde sobre el mismo tema.

Responde SOLO con JSON: {"answer": "...", "steps": ["...", "..."], "links": ["id"]}`

function describe(e: AdminEntry): string {
  return [
    `[${e.id}] ${e.title}`,
    `  Sección: ${sectionTitle(e.section)} · Ruta: ${e.route}`,
    `  Pasos: ${e.steps.map((s, i) => `${i + 1}) ${s}`).join(" ")}`,
    e.tip ? `  Consejo: ${e.tip}` : "",
  ]
    .filter(Boolean)
    .join("\n")
}

async function askGroq(question: string, history: Turn[], candidates: AdminEntry[]) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error("GROQ_API_KEY no configurada")
  const detailIds = new Set(candidates.map((c) => c.id))
  const others = ADMIN_MAP.filter((e) => !detailIds.has(e.id))
    .map((e) => `${e.id}: ${e.title}`)
    .join("\n")
  const conversation = history.length
    ? `CONVERSACIÓN ANTERIOR:\n${history.map((h) => `${h.role === "user" ? "Usuario" : "Ayuda"}: ${h.text}`).join("\n")}\n\n`
    : ""

  const body: Record<string, unknown> = {
    model: MODEL,
    temperature: 0.2,
    max_completion_tokens: 900,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `MAPA DEL ADMIN — opciones más relacionadas (con detalle):\n${candidates.map(describe).join("\n")}\n\nOTRAS OPCIONES DEL MAPA (id: título):\n${others}\n\n${conversation}PREGUNTA: ${question}`,
      },
    ],
  }
  if (MODEL.startsWith("openai/gpt-oss")) body.reasoning_effort = "low"

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`Groq ${res.status}`)
  const data = await res.json()
  const content: string = data?.choices?.[0]?.message?.content || ""
  const json = content.match(/\{[\s\S]*\}/)?.[0]
  if (!json) throw new Error("Respuesta sin JSON")
  return JSON.parse(json)
}

export async function POST(req: NextRequest) {
  let expected: string | null = null
  try {
    expected = await helpKey()
  } catch (error) {
    console.error("Ayuda del admin: no se pudo leer la clave:", (error as Error)?.message)
  }
  if (!expected) {
    return NextResponse.json({ error: "La ayuda con IA no está disponible ahora." }, { status: 503 })
  }
  const key = (req.headers.get(ADMIN_HELP_KEY_HEADER) || "").trim()
  let valid = Boolean(key) && sameKey(key, expected)
  if (!valid && key && keyCache && Date.now() - keyCache.at > 10_000) {
    // Otro servidor pudo cambiar la clave hace poco: se lee de nuevo antes de rechazar
    const latest = await helpKey(true).catch(() => null)
    valid = latest ? sameKey(key, latest) : false
  }
  if (!valid) {
    return NextResponse.json({ error: "Inicia sesión en el admin para usar la ayuda con IA." }, { status: 401 })
  }
  // El límite cuenta solo las preguntas con sesión: así nadie sin clave puede agotárselo a otro
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "anon"
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Muchas preguntas seguidas. Espera unos minutos." }, { status: 429 })
  }

  let question = ""
  let history: Turn[] = []
  try {
    const body = await req.json()
    question = String(body?.question || "").trim().slice(0, 400)
    history = (Array.isArray(body?.history) ? body.history : [])
      .slice(-6)
      .map((h: any): Turn => ({ role: h?.role === "assistant" ? "assistant" : "user", text: String(h?.text || "").slice(0, 600) }))
      .filter((h: Turn) => h.text)
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
  }
  if (question.length < 2) {
    return NextResponse.json({ error: "Escribe tu pregunta." }, { status: 400 })
  }

  // Opciones del mapa más parecidas (con la pregunta anterior si la nueva es corta, ej. "¿y para quitarla?")
  const found = searchAdminMap(question, 8).map((r) => r.entry)
  if (found.length < 4) {
    const prev = history.filter((h) => h.role === "user").slice(-1)[0]?.text || ""
    for (const r of prev ? searchAdminMap(`${prev} ${question}`, 8) : []) {
      if (!found.some((e) => e.id === r.entry.id)) found.push(r.entry)
    }
  }

  try {
    const out = await askGroq(question, history, found.slice(0, 8))
    const answer = String(out?.answer || "").trim().slice(0, 700)
    const steps = (Array.isArray(out?.steps) ? out.steps : [])
      .map((s: unknown) => String(s || "").trim().slice(0, 400))
      .filter(Boolean)
      .slice(0, 8)
    const ids: string[] = Array.from(new Set<string>((Array.isArray(out?.links) ? out.links : []).map((x: unknown) => String(x))))
    let links = ids.map((id) => getAdminEntry(id)).filter((e): e is AdminEntry => Boolean(e)).slice(0, 3).map(toLink)
    if (!links.length && found[0]) links = [toLink(found[0])]
    if (!answer) return NextResponse.json(localAnswer(found))
    return NextResponse.json({ answer, steps, links, ai: true })
  } catch (error) {
    console.error("Ayuda del admin: sin IA, se responde con el mapa:", (error as Error)?.message)
    return NextResponse.json(localAnswer(found))
  }
}
