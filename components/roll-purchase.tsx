"use client"

import { Minus, Plus, Package, Ruler } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { RollInfo, RollQuote } from "@/lib/volume-pricing"

export type SaleMode = "meters" | "roll"

const money = (n: number) => `$${Math.round(n).toLocaleString("es-CO")}`

/** "Por metros | Rollo cerrado": cómo quiere comprar el cliente. */
export function SaleModeToggle({
  mode,
  onChange,
  roll,
  disabled,
}: {
  mode: SaleMode
  onChange: (mode: SaleMode) => void
  roll: RollInfo
  disabled?: boolean
}) {
  const options: Array<{ value: SaleMode; title: string; hint: string; Icon: typeof Ruler }> = [
    { value: "meters", title: "Por metros", hint: "Cortes a tu medida", Icon: Ruler },
    { value: "roll", title: "Rollo cerrado", hint: `Desde ${money(roll.tiers[0]?.pricePerMeter || 0)}/m`, Icon: Package },
  ]
  return (
    <div role="radiogroup" aria-label="¿Cómo quieres comprar esta tela?" className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
      {options.map(({ value, title, hint, Icon }) => {
        const active = mode === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(value)}
            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left transition-colors disabled:opacity-50 ${
              active ? "bg-white text-foreground shadow-sm ring-1 ring-primary/40" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className={`h-5 w-5 shrink-0 ${active ? "text-primary" : ""}`} aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-tight">{title}</span>
              <span className="block truncate text-xs font-light">{hint}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Venta por rollo cerrado: rango de precios (los 3 últimos de la lista) según cuántos rollos lleva,
 * contador de rollos y equivalencia en metros. El total lo muestra la ficha con rollQuote.
 */
export function RollPurchase({
  roll,
  quote,
  rolls,
  onRollsChange,
  disabled,
}: {
  roll: RollInfo
  quote: RollQuote
  rolls: number
  onRollsChange: (rolls: number) => void
  disabled?: boolean
}) {
  // Niveles con su rango de rollos (si dos niveles arrancan en el mismo número de rollos, queda el mejor)
  const ranges = roll.tiers.reduce<RollInfo["tiers"]>((acc, t) => {
    const last = acc[acc.length - 1]
    if (last && last.fromRolls >= t.fromRolls) acc[acc.length - 1] = t
    else acc.push(t)
    return acc
  }, [])
  const rangeText = (i: number) => {
    const from = ranges[i].fromRolls
    const next = ranges[i + 1]?.fromRolls
    if (!next) return `${from === 1 ? "1 rollo" : `${from} rollos`} o más`
    if (next - 1 === from) return from === 1 ? "1 rollo" : `${from} rollos`
    return `${from} a ${next - 1} rollos`
  }
  const kgText = roll.kg.toLocaleString("es-CO", { maximumFractionDigits: 1 })

  return (
    <div className="space-y-4 rounded-xl border border-primary/25 bg-primary/5 p-4">
      <div className="flex items-start gap-3">
        <Package className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="text-sm">
          <p className="font-medium text-foreground">
            Rollo cerrado de aprox. {kgText} kg <span className="font-light text-muted-foreground">(≈ {roll.meters.toLocaleString("es-CO")} m)</span>
          </p>
          <p className="mt-0.5 text-xs font-light text-muted-foreground">
            Con el rollo completo pagas desde el precio {roll.tiers[0]?.label}, y entre más rollos, mejor precio.
          </p>
        </div>
      </div>

      <ul className="divide-y overflow-hidden rounded-lg border bg-white text-sm" aria-label="Precios por rollo cerrado">
        {ranges.map((t, i) => {
          const active = t.tier === quote.tier
          return (
            <li key={t.tier} className={`flex items-center justify-between gap-3 px-3 py-2 ${active ? "bg-primary/10 font-semibold text-primary" : ""}`}>
              <span>
                {rangeText(i)}
                <span className={`ml-2 text-xs ${active ? "" : "text-muted-foreground"}`}>{t.label}</span>
              </span>
              <span className="whitespace-nowrap">{money(t.pricePerMeter)} / m</span>
            </li>
          )
        })}
      </ul>

      <div>
        <p className="mb-2 text-base font-normal">Rollos:</p>
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" className="h-12 w-12" disabled={disabled || rolls <= 1} onClick={() => onRollsChange(Math.max(1, rolls - 1))} aria-label="Un rollo menos">
            <Minus className="h-4 w-4" />
          </Button>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            value={rolls}
            onChange={(e) => onRollsChange(Math.max(1, Number.parseInt(e.target.value) || 1))}
            className="h-12 w-24 text-center"
            disabled={disabled}
            aria-label="Número de rollos"
          />
          <Button variant="outline" size="icon" className="h-12 w-12" disabled={disabled} onClick={() => onRollsChange(rolls + 1)} aria-label="Un rollo más">
            <Plus className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">≈ {quote.meters.toLocaleString("es-CO")} m</span>
        </div>
      </div>
    </div>
  )
}
