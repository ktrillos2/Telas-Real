import { createClient } from "next-sanity"
import { apiVersion, dataset, projectId } from "@/sanity/env"
import { buildSiteMenu, type NavItem } from "@/lib/site-menu"
import type { StoreSettings } from "@/lib/store-settings"

/**
 * Copia única: pasa al admin (Encabezado → Menú Principal) el menú tal como lo mostraba la web
 * (Personalizado, Insumos, Telas, opciones nuevas, De tu Interés y Sobre Nosotros) y marca
 * «menuManaged». Desde ahí la web muestra exactamente lo que diga el admin (lib/site-menu.ts).
 * El menú anterior queda guardado en «menuLegacyJson» por si hay que volver atrás.
 */
let attempted = false

const key = () => Math.random().toString(36).slice(2, 12)

export function toSanityMenu(items: NavItem[]) {
  return items.map((it) => {
    const cols = (it.megaMenuColumns || []).filter((c) => c.links.length > 0 || (c.contentType && c.contentType !== "manual" && c.contentType !== "links"))
    return {
      _key: String(it._key || key()),
      label: it.label,
      link: it.link || "",
      hasMegaMenu: Boolean(it.hasMegaMenu && cols.length > 0),
      ...(cols.length
        ? {
            megaMenuColumns: cols.map((c) => ({
              _key: key(),
              title: c.title || "",
              // «links» (De tu Interés, Sobre Nosotros, Insumos) se guarda como Enlaces Manuales
              contentType: c.contentType === "links" || !c.contentType ? "manual" : c.contentType,
              ...(c.contentType === "usage" || c.contentType === "tone" || c.contentType === "offer" || c.contentType === "category"
                ? {}
                : {
                    links: c.links.map((l) => ({
                      _key: key(),
                      label: l.label,
                      url: l.url,
                      highlight: Boolean(l.highlight),
                      ...(l.children?.length ? { children: l.children.map((s) => ({ _key: key(), _type: "megaMenuSubLink", label: s.label, url: s.url })) } : {}),
                    })),
                  }),
            })),
          }
        : {}),
    }
  })
}

export async function ensureManagedMenu<T extends { _rev?: string; menu?: any[]; menuManaged?: boolean } | null | undefined>(
  header: T,
  storeSettings: StoreSettings
): Promise<T> {
  if (!header || header.menuManaged || attempted || !process.env.SANITY_API_TOKEN) return header
  attempted = true
  try {
    const writer = createClient({ projectId, dataset, apiVersion, useCdn: false, token: process.env.SANITY_API_TOKEN })
    const docs = await writer.fetch<Array<{ _id: string; _rev: string; menu?: any[]; menuManaged?: boolean }>>(
      `*[_id in ["header", "drafts.header"]]{ _id, _rev, menu, menuManaged }`
    )
    const published = docs.find((d) => d._id === "header")
    if (!published || published.menuManaged) return header
    const menu = toSanityMenu(buildSiteMenu(published, storeSettings))
    const tx = writer.transaction()
    for (const d of docs) {
      if (d.menuManaged) continue
      tx.patch(d._id, (p) =>
        p.ifRevisionId(d._rev).set({ menu: d._id === "header" ? menu : toSanityMenu(buildSiteMenu(d, storeSettings)), menuManaged: true, menuLegacyJson: JSON.stringify(d.menu || []) })
      )
    }
    await tx.commit()
    return { ...header, menu, menuManaged: true }
  } catch (error) {
    console.error("[menú] No se pudo pasar el menú al admin:", error)
    return header
  }
}
