import React, { useEffect, useState } from 'react'
import { useClient, useFormValue } from 'sanity'
import { Box, Card, Stack, Text } from '@sanity/ui'
import { hasRollFilters, rollMatchesFabric, ROLL_FABRIC_PROJECTION, type RollLink } from '../../lib/roll-link'

/** Muestra qué telas quedan vinculadas al rollo con los filtros elegidos (se actualiza al editar). */
export function RollMatchesPreview() {
  const client = useClient({ apiVersion: '2024-01-01' })
  const raw = useFormValue(['rollLink']) as any
  const legacy = useFormValue(['rollFor']) as any[] | undefined
  const selfId = String((useFormValue(['_id']) as string) || '').replace(/^drafts\./, '')
  const [fabrics, setFabrics] = useState<any[] | null>(null)

  useEffect(() => {
    client
      .fetch(`*[_type == "product" && soldByRoll != true && !(_id in path("drafts.**"))]${ROLL_FABRIC_PROJECTION} | order(title asc)`)
      .then(setFabrics)
      .catch(() => setFabrics([]))
  }, [client])

  const refs = (a: any) => (Array.isArray(a) ? a.map((r: any) => r?._ref).filter(Boolean) : [])
  const link: RollLink = {
    categories: refs(raw?.categories),
    usages: refs(raw?.usages),
    tones: refs(raw?.tones),
    keywords: Array.isArray(raw?.keywords) ? raw.keywords : [],
    products: [...refs(raw?.products), ...refs(legacy)],
  }

  if (!fabrics) return <Text size={1} muted>Buscando telas…</Text>
  const matches = fabrics.filter((f) => f._id !== selfId && rollMatchesFabric(link, f))
  if (!matches.length) {
    return (
      <Card padding={3} radius={2} tone="caution" border>
        <Text size={1}>
          {hasRollFilters(link) || link.products?.length ? 'Ninguna tela coincide con estos filtros.' : 'Elige categorías, usos, tonos, palabras o telas a mano.'}
        </Text>
      </Card>
    )
  }
  return (
    <Card padding={3} radius={2} tone="positive" border>
      <Stack space={2}>
        <Text size={1} weight="semibold">
          {matches.length} tela{matches.length === 1 ? '' : 's'} mostrarán la opción "Metros | Rollo":
        </Text>
        <Box style={{ maxHeight: 220, overflowY: 'auto' }}>
          <Stack space={2}>
            {matches.slice(0, 200).map((f) => (
              <Text key={f._id} size={1} muted>• {f.title}</Text>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Card>
  )
}
