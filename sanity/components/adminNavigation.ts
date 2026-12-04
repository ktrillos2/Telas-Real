import { useCallback } from 'react'
import { useRouter } from 'sanity/router'
import { adminHref, isExternalAdminPage } from '../../lib/admin-map'

/** Evento para abrir el chat de ayuda desde cualquier parte del admin (ej. la Guía) */
export const OPEN_HELP_CHAT_EVENT = 'admin-help:open'

export const openHelpChat = (question?: string) => {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(OPEN_HELP_CHAT_EVENT, { detail: { question } }))
}

/**
 * Lleva a una opción del mapa del admin (lib/admin-map.ts) sin recargar la página.
 * Las páginas aparte (ej. /admin/whatsapp) se abren en otra pestaña.
 */
export function useAdminNavigate() {
  let router: ReturnType<typeof useRouter> | null = null
  try {
    router = useRouter()
  } catch {
    router = null // fuera del router del admin: se navega con una recarga normal
  }

  return useCallback(
    (path: string) => {
      const href = adminHref(path)
      if (isExternalAdminPage(path)) {
        window.open(href, '_blank', 'noopener')
        return
      }
      if (router) router.navigateUrl({ path: href })
      else window.location.assign(href)
    },
    [router]
  )
}
