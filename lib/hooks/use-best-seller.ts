"use client"

import { useEffect, useState } from "react"

/** Etiqueta automática "MÁS VENDIDO" (según los pedidos): una sola consulta por visita. */
export const BEST_SELLER_LABEL = "MÁS VENDIDO"
let cache: Promise<Set<string>> | null = null

function load(): Promise<Set<string>> {
  if (!cache) {
    cache = fetch("/api/best-seller")
      .then((r) => (r.ok ? r.json() : { slugs: [] }))
      .then((d) => new Set<string>((d?.slugs || []).map((s: string) => String(s).toLowerCase())))
      .catch(() => new Set<string>())
  }
  return cache
}

export function useIsBestSeller(...slugs: Array<string | null | undefined>): boolean {
  const [set, setSet] = useState<Set<string> | null>(null)
  useEffect(() => {
    let alive = true
    load().then((s) => alive && setSet(s))
    return () => { alive = false }
  }, [])
  if (!set || set.size === 0) return false
  return slugs.some((s) => !!s && set.has(String(s).toLowerCase()))
}
