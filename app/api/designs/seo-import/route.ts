import { NextResponse } from "next/server"
import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"
import rows from "@/lib/design-seo-data.json"

/**
 * Carga única (2026-12-24) de la «Base SEO Diseños Sublimados»: nombre, tema, palabras y código.
 * Solo escribe los datos fijos de lib/design-seo-data.json y solo en diseños que aún no tienen nombre,
 * así que repetirla no cambia nada. Se borra cuando termine la carga.
 */
export const maxDuration = 60

export async function POST() {
  const token = process.env.SANITY_API_TOKEN
  if (!token) return NextResponse.json({ error: "Falta el token" }, { status: 500 })
  const db = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  try {
    const pending = new Set(await db.fetch<string[]>(`*[_type == "imagenSublimada" && !defined(title)]._id`))
    const todo = rows.flatMap((r) => r.ids.filter((id) => pending.has(id)).map((id) => ({ id, r })))
    for (let i = 0; i < todo.length; i += 100) {
      const tx = db.transaction()
      for (const { id, r } of todo.slice(i, i + 100)) {
        tx.patch(id, (p) => p.setIfMissing({ title: r.title, theme: r.theme, keywords: r.keywords, ...(r.code ? { code: r.code } : {}) }))
      }
      await tx.commit({ visibility: "async" })
    }
    return NextResponse.json({ updated: todo.length })
  } catch (error) {
    console.error("[diseños] No se pudo cargar la base SEO:", error)
    return NextResponse.json({ error: "No se pudo cargar" }, { status: 500 })
  }
}
