import { NextResponse } from "next/server"
import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"

/**
 * Carga única (2026-12-26): nombre, tema y palabras de los delantales y manteles, que no venían en la base SEO.
 * Solo escribe estos datos fijos y solo si el diseño aún no tiene nombre. Se borra al terminar.
 */
const ROWS: [id: string, title: string, theme: string, keywords: string[]][] = [
  ["SoSvBm1BaGrwKVZqRPzBVr", "Delantal Mamá Noel fondo rojo", "Navidad", ["navidad", "navideño", "mamá noel", "señora claus", "regalos", "delantal"]],
  ["SoSvBm1BaGrwKVZqRPzCwh", "Delantal gallina fondo amarillo", "Gallinas", ["gallinas", "gallina", "gallinita", "pollo", "granja", "delantal"]],
  ["x4xSeZjdHGRPkJqS2YwbWH", "Delantal Papá Noel fondo verde", "Navidad", ["navidad", "navideño", "papá noel", "santa claus", "san nicolás", "delantal"]],
  ["SoSvBm1BaGrwKVZqRPzG43", "Delantal panadería fondo beige", "Panadería", ["panadería", "pan", "panes", "panadero", "repostería", "croissant", "trigo", "delantal"]],
  ["x4xSeZjdHGRPkJqS2Ywf2h", "Delantal vaquita con moño y corazones", "Vacas", ["vacas", "vaca", "vaquita", "granja", "moño", "corazones", "delantal"]],
  ["Z6ylNhl3k2IBklUqpQ1Cjh", "Mantel muñeco de nieve y flor de Navidad fondo azul", "Navidad", ["navidad", "navideño", "muñeco de nieve", "copos de nieve", "poinsettia", "mantel"]],
  ["Z6ylNhl3k2IBklUqpQ1DI6", "Mantel muñeco de nieve en esfera de cristal fondo azul", "Navidad", ["navidad", "navideño", "muñeco de nieve", "bola de nieve", "esfera", "copos de nieve", "mantel"]],
  ["Z6ylNhl3k2IBklUqpQ1DuK", "Mantel navideño a cuadros rojos y negros con regalos y esferas", "Navidad", ["navidad", "navideño", "cuadros", "escocés", "regalos", "esferas", "bolas de navidad", "mantel"]],
  ["oRkVCKh5Q11nFwtU8gXeXF", "Mantel navideño con farol y flores fondo blanco", "Navidad", ["navidad", "navideño", "farol", "linterna", "flores", "poinsettia", "madera", "mantel"]],
  ["Z6ylNhl3k2IBklUqpQ1Elq", "Mantel pesebre con estrellas fondo crema", "Navidad", ["navidad", "navideño", "pesebre", "nacimiento", "belén", "sagrada familia", "estrellas", "mantel"]],
  ["oRkVCKh5Q11nFwtU8gXfPC", "Mantel navideño con moños rojos y estrellas fondo crema", "Navidad", ["navidad", "navideño", "moños", "lazos", "estrellas", "mantel"]],
]

export async function POST() {
  const token = process.env.SANITY_API_TOKEN
  if (!token) return NextResponse.json({ error: "Falta el token" }, { status: 500 })
  const db = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  try {
    const pending = new Set(await db.fetch<string[]>(`*[_type == "imagenSublimada" && _id in $ids && !defined(title)]._id`, { ids: ROWS.map((r) => r[0]) }))
    const todo = ROWS.filter(([id]) => pending.has(id))
    const tx = db.transaction()
    for (const [id, title, theme, keywords] of todo) tx.patch(id, (p) => p.setIfMissing({ title, theme, keywords }))
    if (todo.length) await tx.commit()
    return NextResponse.json({ updated: todo.length })
  } catch (error) {
    console.error("[diseños] No se pudieron cargar los nombres:", error)
    return NextResponse.json({ error: "No se pudo cargar" }, { status: 500 })
  }
}
