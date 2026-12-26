import { NextResponse } from "next/server"
import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"

/** Carga única (2026-12-26): código de los delantales y manteles. Solo escribe estos datos fijos y si aún no hay código. Se borra al terminar. */
const CODES: Record<string, string> = {
  SoSvBm1BaGrwKVZqRPzBVr: "DEL-1",
  SoSvBm1BaGrwKVZqRPzCwh: "DEL-2",
  x4xSeZjdHGRPkJqS2YwbWH: "DEL-3",
  SoSvBm1BaGrwKVZqRPzG43: "DEL-4",
  x4xSeZjdHGRPkJqS2Ywf2h: "DEL-5",
  Z6ylNhl3k2IBklUqpQ1Cjh: "MAN-1",
  Z6ylNhl3k2IBklUqpQ1DI6: "MAN-2",
  Z6ylNhl3k2IBklUqpQ1DuK: "MAN-3",
  oRkVCKh5Q11nFwtU8gXeXF: "MAN-4",
  Z6ylNhl3k2IBklUqpQ1Elq: "MAN-5",
  oRkVCKh5Q11nFwtU8gXfPC: "MAN-6",
}

export async function POST() {
  const token = process.env.SANITY_API_TOKEN
  if (!token) return NextResponse.json({ error: "Falta el token" }, { status: 500 })
  const db = createClient({ projectId, dataset, apiVersion, useCdn: false, token })
  try {
    const ids = await db.fetch<string[]>(`*[_type == "imagenSublimada" && _id in $ids && !defined(code)]._id`, { ids: Object.keys(CODES) })
    const tx = db.transaction()
    for (const id of ids) tx.patch(id, (p) => p.setIfMissing({ code: CODES[id] }))
    if (ids.length) await tx.commit()
    return NextResponse.json({ updated: ids.length })
  } catch (error) {
    console.error("[diseños] No se pudieron cargar los códigos:", error)
    return NextResponse.json({ error: "No se pudo cargar" }, { status: 500 })
  }
}
