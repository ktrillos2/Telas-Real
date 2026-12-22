/** Página de rastreo de la transportadora. "" si no hay guía o no se conoce la página de esa transportadora. */
export function trackingLink(carrier: unknown, trackingNumber: unknown): string {
  const guide = String(trackingNumber ?? "").trim()
  if (!guide) return ""
  const name = String(carrier ?? "").normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()
  // Interrapidísimo no recibe la guía en el enlace: el cliente la escribe en "Sigue tu envío", en su página de inicio
  if (name.includes("interrapid")) return "https://interrapidisimo.com/"
  if (!name || name.includes("coordinadora")) {
    return `https://www.coordinadora.com/rastreo/rastreo-de-guia/detalle-de-rastreo/?guia=${encodeURIComponent(guide)}`
  }
  return ""
}
