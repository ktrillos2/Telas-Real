import { randomBytes, timingSafeEqual } from "crypto"
import { NextResponse } from "next/server"
import { createClient } from "next-sanity"
import { ADMIN_HELP_KEY_HEADER, ADMIN_HELP_KEY_ID } from "@/lib/admin-map"
import { apiVersion, dataset, projectId } from "@/sanity/env"

/**
 * Control de acceso de las rutas que solo usa el admin (/admin): ayuda con IA, mayoristas y despachos.
 * En el admin se llaman con `useAdminFetch` (sanity/components/useAdminFetch.ts), que agrega la clave.
 */

// ── Sesión del admin ──
// Quien tiene sesión en el admin (con cookie o con token) puede leer el documento privado
// "secrets.adminHelp" y manda su clave en cada llamada. Sin sesión no se puede leer.
// El servidor crea la clave y la cambia cada día: quien pierde el acceso al admin no puede leer
// la nueva. Cada servidor la recuerda 1 minuto y la vuelve a leer si no coincide (máx. cada 10 s),
// por si otro servidor la cambió. Las llamadas que llegan juntas comparten una sola lectura y, si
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

/** "ok" si la petición trae la clave del admin; "unavailable" si no se pudo leer la clave en Sanity. */
export async function checkAdminKey(req: Request): Promise<"ok" | "denied" | "unavailable"> {
  let expected: string | null = null
  try {
    expected = await helpKey()
  } catch (error) {
    console.error("Admin: no se pudo leer la clave:", (error as Error)?.message)
  }
  if (!expected) return "unavailable"
  const key = (req.headers.get(ADMIN_HELP_KEY_HEADER) || "").trim()
  if (!key) return "denied"
  if (sameKey(key, expected)) return "ok"
  if (keyCache && Date.now() - keyCache.at > 10_000) {
    // Otro servidor pudo cambiar la clave hace poco: se lee de nuevo antes de rechazar
    const latest = await helpKey(true).catch(() => null)
    if (latest && sameKey(key, latest)) return "ok"
  }
  return "denied"
}

/** Respuesta de rechazo si la petición no viene del admin; null si puede seguir. */
export async function rejectUnlessAdmin(req: Request): Promise<NextResponse | null> {
  const access = await checkAdminKey(req)
  if (access === "ok") return null
  return access === "denied"
    ? NextResponse.json({ success: false, error: "Inicia sesión en el admin para usar esta opción." }, { status: 401 })
    : NextResponse.json({ success: false, error: "No se pudo comprobar tu sesión del admin. Intenta de nuevo en un minuto." }, { status: 503 })
}
