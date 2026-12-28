import { useCallback, useRef } from 'react'
import { useClient } from 'sanity'
import { ADMIN_HELP_KEY_HEADER, ADMIN_HELP_KEY_ID } from '../../lib/admin-map'

/**
 * `fetch` para las rutas de la web que solo puede usar el admin (lib/admin-key.ts).
 * Agrega la clave privada, que solo se puede leer en Sanity con sesión en el admin.
 */
export function useAdminFetch() {
  const client = useClient({ apiVersion: '2024-01-01' })
  const keyRef = useRef<string | null>(null)

  return useCallback(
    async (url: string, init: RequestInit = {}): Promise<Response> => {
      const readKey = async () => {
        const key = await client
          .fetch<string | null>(`*[_id == $id][0].key`, { id: ADMIN_HELP_KEY_ID }, { perspective: 'raw' })
          .catch(() => null)
        keyRef.current = typeof key === 'string' && key ? key : null
      }
      const send = () => {
        const headers = new Headers(init.headers)
        if (keyRef.current) headers.set(ADMIN_HELP_KEY_HEADER, keyRef.current)
        return fetch(url, { ...init, headers })
      }

      if (!keyRef.current) await readKey()
      const res = await send()
      if (res.status !== 401) return res
      // La clave aún no existía (el servidor la crea con la primera llamada) o cambió: se lee otra vez
      await readKey()
      return keyRef.current ? send() : res
    },
    [client]
  )
}
