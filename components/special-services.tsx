"use client"

import { useState, useEffect } from "react"
import { Scissors, Truck, Palette, Sparkles, X } from "lucide-react"
import { useHomeData } from "@/lib/hooks/useHomeData"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const WHATSAPP_ASESORIA = "https://wa.me/573159021516?text=Hola%2C%20quiero%20asesor%C3%ADa%20para%20elegir%20una%20tela"
const DEFAULT_LINKS: Record<string, string> = {
  scissors: "/calculadora",
  truck: "/politica-de-envios",
  palette: WHATSAPP_ASESORIA,
  sparkles: "/personalizado",
}

export function SpecialServices() {
  const { data, loading } = useHomeData()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Default services as fallback
  const defaultServices = [
    {
      icon: Scissors,
      title: "Corte a Medida",
      description: "Cortamos tus telas a la medida exacta, sin desperdicios",
      link: "/calculadora",
    },
    {
      icon: Truck,
      title: "Envíos Nacionales",
      description: "Enviamos a todo Colombia con los mejores tiempos de entrega",
      link: "/politica-de-envios",
    },
    {
      icon: Palette,
      title: "Asesoría Personalizada",
      description: "Nuestros expertos te ayudan a elegir la tela perfecta para tu proyecto",
      link: WHATSAPP_ASESORIA,
    },
    {
      icon: Sparkles,
      title: "Telas Personalizadas",
      description: "Sublimamos tus diseños en telas de alta calidad",
      link: "/personalizado",
    },
  ]

  // ... (rest of the logic stays similar but simplified for the thin look)
  const iconMap: Record<string, any> = {
    scissors: Scissors,
    truck: Truck,
    palette: Palette,
    sparkles: Sparkles
  }

  let services: Array<{ icon: any; title: string; description: string; link?: string }> = defaultServices

  if ((data?.acf?.servicios_especiales?.servicios?.length ?? 0) > 0 && data?.acf?.servicios_especiales?.servicios) {
    services = data.acf.servicios_especiales.servicios.map((s: any) => ({
      icon: iconMap[s.icon] || Scissors,
      title: s.titulo,
      description: s.descripcion,
      // Enlace del admin; si está vacío, el de siempre según el ícono (corte, envíos, asesoría, sublimación)
      link: typeof s.link === "string" && s.link.trim() ? s.link.trim() : DEFAULT_LINKS[s.icon],
    }))
  }

  // Franja compacta: va debajo de las telas, encima de "Qué dicen nuestros clientes"
  return (
    <section className="border-y border-border/60 bg-primary/5 py-6" aria-label="Servicios especiales">
      <div className="container mx-auto px-4">
        <h2 className="sr-only">Servicios Especiales</h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
          {services.map((service, index) => {
            const Icon = service.icon
            const content = (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium leading-tight text-foreground group-hover:text-primary">{service.title}</h3>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{service.description}</p>
                </div>
              </>
            )
            const link = service.link
            const cls = "group -m-2 flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-primary/10"
            return (
              <li key={index} className={link ? "" : "flex items-start gap-3"}>
                {!link ? content : /^https?:\/\//i.test(link) ? (
                  <a href={link} target="_blank" rel="noopener noreferrer" className={cls}>{content}</a>
                ) : (
                  <Link href={link} className={cls}>{content}</Link>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
