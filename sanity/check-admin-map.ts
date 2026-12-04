/**
 * Verifica que la Guía y el chat de ayuda del admin (lib/admin-map.ts) lleven a opciones que existen:
 *  - cada dirección "structure/a;b;c" existe en el menú (sanity/structure.ts)
 *  - cada herramienta ("dashboard", "bulk-edit"…) existe en sanity.config.ts
 *  - no hay ids repetidos en una misma lista (Sanity fallaría)
 *  - los documentos únicos del menú están protegidos (SINGLETON_IDS) y sus tipos existen
 *
 * Uso:  NEXT_PUBLIC_SANITY_DATASET=production NEXT_PUBLIC_SANITY_PROJECT_ID=<id> npx tsx sanity/check-admin-map.ts
 */
import { readFileSync, existsSync } from "fs"
import { join } from "path"
import { ADMIN_MAP } from "../lib/admin-map"
import { structure } from "./structure"
import { schema } from "./schemaTypes"

const ROOT = join(__dirname, "..")
const errors: string[] = []

// ── StructureBuilder de mentira: registra las llamadas encadenadas ──
type FakeNode = { __kind: string; __args: any[]; __calls: Record<string, any[]>; [key: string]: any }
const fake = (kind: string, args: any[]): any => {
  const target: FakeNode = { __kind: kind, __args: args, __calls: {} }
  const proxy: any = new Proxy(target, {
    get(t, prop) {
      if (typeof prop === "symbol" || prop === "then") return undefined
      if (prop in t) return t[prop as string]
      return (...a: any[]) => {
        t.__calls[prop] = a
        return proxy
      }
    },
    set(t, prop, value) {
      t[prop as string] = value
      return true
    },
  })
  return proxy
}
const S: any = new Proxy({}, { get: (_t, prop: string) => (...a: any[]) => fake(prop, a) })
const context: any = {
  schema: { get: (name: string) => ({ name, title: name }) },
  getClient: () => ({ fetch: async () => [{ name: "Navidad" }, { name: "Infantil" }, { name: "Animal Print" }] }),
  perspectiveStack: [],
}

const paths = new Set<string>(["structure"])
const toolOptions: string[] = []
const documents: Array<{ schemaType: string; documentId: string }> = []
const listTypes = new Set<string>()

async function walk(list: FakeNode, prefix: string[]) {
  const items: any[] = list.__calls.items?.[0] || []
  const seen = new Set<string>()
  for (const item of items) {
    if (!item || item.__kind === "divider") continue
    const id: string | undefined = item.__calls.id?.[0]
    if (!id) {
      errors.push(`Opción sin id en ${prefix.join(";") || "(raíz)"}: ${item.__calls.title?.[0]}`)
      continue
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(id)) errors.push(`Id con caracteres no válidos: "${id}"`)
    if (seen.has(id)) errors.push(`Id repetido en ${prefix.join(";") || "(raíz)"}: "${id}"`)
    seen.add(id)
    const here = [...prefix, id]
    paths.add(`structure/${here.join(";")}`)

    let child = item.__calls.child?.[0]
    if (typeof child === "function") child = await child(id, {})
    if (!child) continue
    const kind = child.__kind
    if (kind === "list") await walk(child, here)
    else if (kind === "document") {
      documents.push({ schemaType: child.__calls.schemaType?.[0], documentId: child.__calls.documentId?.[0] })
    } else if (kind === "documentTypeList") listTypes.add(child.__args[0])
    else if (kind === "component") {
      const tool = child.__calls.options?.[0]?.tool
      if (tool) toolOptions.push(tool)
    }
  }
}

async function main() {
  const root = structure(S, context) as FakeNode
  await walk(root, [])

  // Herramientas de la barra de arriba (sanity.config.ts) + las de los plugins
  const config = readFileSync(join(ROOT, "sanity.config.ts"), "utf8")
  const toolsBlock = config.slice(config.indexOf("tools: (prev)"), config.indexOf("plugins: ["))
  const tools = new Set(["structure", "presentation", "vision", ...Array.from(toolsBlock.matchAll(/name: '([^']+)'/g), (m) => m[1])])

  const singletons = new Set(
    Array.from(config.slice(config.indexOf("SINGLETON_IDS"), config.indexOf("])")).matchAll(/'([^']+)'/g), (m) => m[1])
  )
  const schemaTypes = new Set((schema.types as any[]).map((t) => t.name))

  for (const e of ADMIN_MAP) {
    if (e.path.startsWith("/")) {
      const page = join(ROOT, "app", ...e.path.split("/").filter(Boolean), "page.tsx")
      if (!existsSync(page)) errors.push(`[${e.id}] página "${e.path}" no existe (${page})`)
    } else if (e.path.startsWith("structure")) {
      if (!paths.has(e.path)) errors.push(`[${e.id}] "${e.path}" no existe en el menú`)
    } else if (!tools.has(e.path)) {
      errors.push(`[${e.id}] herramienta "${e.path}" no existe en sanity.config.ts`)
    }
  }
  for (const t of toolOptions) if (!tools.has(t)) errors.push(`Acceso a herramienta inexistente: "${t}"`)
  for (const d of documents) {
    if (!singletons.has(d.documentId)) errors.push(`Documento único sin proteger en SINGLETON_IDS: "${d.documentId}"`)
    if (!schemaTypes.has(d.schemaType)) errors.push(`Tipo de documento inexistente: "${d.schemaType}"`)
  }
  for (const t of Array.from(listTypes)) if (!schemaTypes.has(t)) errors.push(`Lista de un tipo inexistente: "${t}"`)

  console.log(
    `Menú: ${paths.size} direcciones · ${documents.length} documentos únicos · ${listTypes.size} tipos de lista · ${toolOptions.length} accesos a herramientas`
  )
  console.log(`Mapa: ${ADMIN_MAP.length} opciones · herramientas: ${Array.from(tools).join(", ")}`)
  if (errors.length) {
    console.error(`\n✗ ${errors.length} problema(s):\n- ${errors.join("\n- ")}`)
    process.exit(1)
  }
  console.log("✓ Todas las direcciones del mapa existen")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
