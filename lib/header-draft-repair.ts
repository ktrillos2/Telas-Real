import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"

/**
 * Arreglo único (2026-12-23): el menú de la web se copió al Encabezado publicado, pero no a su borrador
 * (la consulta usaba la perspectiva «published» y no lo veía). El admin mostraba el borrador con el menú viejo.
 * Se pone al borrador el menú publicado, conservando lo editado en él y las opciones nuevas.
 * Se puede borrar cuando el borrador ya esté corregido.
 */
type MenuDoc = { _id: string; _rev: string; menu?: any[]; menuManaged?: boolean; menuLegacyJson?: string }

export function mergeDraftMenu(published: MenuDoc, draft: MenuDoc): any[] {
  const draftMenu = draft.menu || []
  const legacy: any[] = JSON.parse(published.menuLegacyJson || "[]")
  const known = new Set([...(published.menu || []), ...legacy].map((m) => m._key))
  // Opciones publicadas, en su orden; si el borrador tiene la misma opción, gana su versión
  const menu = (published.menu || []).map((m) => draftMenu.find((d) => d._key === m._key) || m)
  // Opciones nuevas del borrador (ej. «Listos para Usar»): después de Telas
  const added = draftMenu.filter((m) => !known.has(m._key))
  const telas = menu.findIndex((m) => /tela/i.test(m.label || ""))
  menu.splice(telas < 0 ? menu.length : telas + 1, 0, ...added)
  return menu
}

const makeClient = () => createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN, perspective: "raw" })

let done = false
export async function repairHeaderDraft(db: Pick<ReturnType<typeof makeClient>, "fetch" | "patch"> = makeClient()): Promise<void> {
  if (done || !process.env.SANITY_API_TOKEN) return
  done = true
  try {
    const docs = await db.fetch<MenuDoc[]>(`*[_id in ["header", "drafts.header"]]{ _id, _rev, menu, menuManaged, menuLegacyJson }`)
    const published = docs.find((d) => d._id === "header")
    const draft = docs.find((d) => d._id === "drafts.header")
    if (!published?.menuManaged || !draft || draft.menuManaged) return
    await db
      .patch(draft._id)
      .ifRevisionId(draft._rev)
      .set({ menu: mergeDraftMenu(published, draft), menuManaged: true, menuLegacyJson: JSON.stringify(draft.menu || []) })
      .commit()
    console.log("[menú] Borrador del encabezado puesto al día")
  } catch (error) {
    done = false // se reintenta en la próxima carga (ej. si alguien estaba editando)
    console.error("[menú] No se pudo poner al día el borrador del encabezado:", error)
  }
}
