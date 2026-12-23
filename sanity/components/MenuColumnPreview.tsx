import { useEffect, useState } from 'react'
import { Badge, Card, Flex, Stack, Text } from '@sanity/ui'
import { useClient, type StringInputProps } from 'sanity'
import { MENU_CATALOGS, type MenuCatalog } from '../../lib/menu-catalogs'
import { isMenuCategory } from '../../lib/site-menu'

const WHERE: Record<MenuCatalog, string> = {
  usage: 'Se edita en Telas y productos → Usos.',
  tone: 'Se edita en Telas y productos → Tonos.',
  category: 'Se edita en Telas y productos → Categorías.',
  offer: 'Son las 4 telas con precio rebajado más recientes que estén disponibles.',
}

/** «Tipo de Contenido» de una columna del Mega Menú + lo que esa columna muestra hoy en la web */
export function MenuColumnTypeInput(props: StringInputProps) {
  const client = useClient({ apiVersion: '2024-01-01' })
  const type = props.value && props.value in MENU_CATALOGS ? (props.value as MenuCatalog) : null
  const [loaded, setLoaded] = useState<{ type: MenuCatalog; names: string[]; failed?: boolean } | null>(null)

  useEffect(() => {
    if (!type) return
    let stale = false
    client
      .fetch<{ name?: string; slug?: string }[]>(`${MENU_CATALOGS[type]}{ "name": coalesce(name, title), "slug": slug.current }`, {}, { perspective: 'published' })
      .then((rows) => {
        if (stale) return
        const shown = type === 'category' ? rows.filter((r) => r.slug && isMenuCategory(r.slug)) : rows
        setLoaded({ type, names: shown.map((r) => String(r.name || '').split('|')[0].trim()).filter(Boolean) })
      })
      .catch((error) => {
        console.error('[Mega Menú] No se pudo leer el catálogo:', error)
        if (!stale) setLoaded({ type, names: [], failed: true })
      })
    return () => {
      stale = true
    }
  }, [client, type])

  return (
    <Stack space={3}>
      {props.renderDefault(props)}
      {type && (
        <Card padding={3} radius={2} border tone="primary">
          <Stack space={3}>
            <Text size={1} weight="semibold">
              Esta columna se llena sola. Hoy muestra en la web:
            </Text>
            {loaded?.type === type ? (
              <Flex gap={2} wrap="wrap">
                {loaded.names.length ? loaded.names.map((n, i) => <Badge key={i} fontSize={1} padding={2}>{n}</Badge>) : <Text size={1} muted>{loaded.failed ? 'No se pudo cargar la lista. Cierra la columna y ábrela de nuevo.' : 'Nada por ahora.'}</Text>}
              </Flex>
            ) : (
              <Text size={1} muted>Cargando…</Text>
            )}
            <Text size={1} muted>{WHERE[type]}</Text>
          </Stack>
        </Card>
      )}
    </Stack>
  )
}
