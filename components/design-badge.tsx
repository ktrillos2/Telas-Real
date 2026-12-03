import { badgeInlineStyle, type BadgeStyle } from "@/lib/badge-style"

/**
 * Etiqueta de un diseño sublimado (ej. "NUEVO", "HALLOWEEN"), sin importar la tela.
 * Se pone en masa desde el admin: herramienta "Diseños Sublimados" → "Etiqueta de los diseños".
 */
export function DesignBadge({ badge, badgeStyle, size = "sm" }: { badge?: string | null; badgeStyle?: BadgeStyle | null; size?: "xs" | "sm" }) {
  const tags = String(badge || "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 2)
  if (!tags.length) return null
  return (
    <div className="pointer-events-none absolute left-1.5 top-1.5 z-10 flex flex-col items-start gap-1">
      {tags.map((t) => (
        <span
          key={t}
          className={`whitespace-nowrap font-bold uppercase tracking-wide shadow-md ${size === "xs" ? "px-1.5 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"}`}
          style={badgeInlineStyle(badgeStyle)}
        >
          {t}
        </span>
      ))}
    </div>
  )
}
