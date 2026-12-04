import { useMemo, useState } from 'react'
import { Box, Button, Card, Flex, Heading, Stack, Text, TextInput } from '@sanity/ui'
import { ArrowRight, ChevronDown, ChevronRight, MessageCircleQuestion, Search } from 'lucide-react'
import { ADMIN_MAP, ADMIN_SECTIONS, searchAdminMap, type AdminEntry } from '../../lib/admin-map'
import { openHelpChat, useAdminNavigate } from './adminNavigation'
import { StepList } from './StepList'

/**
 * Contenido → "Guía: ¿dónde está cada cosa?"
 * Todas las opciones del admin por sección, con buscador, pasos y botón "Ir".
 */
export function AdminGuidePane() {
  const [query, setQuery] = useState('')
  // undefined = la primera opción del resultado abierta; null = ninguna abierta
  const [openId, setOpenId] = useState<string | null | undefined>(undefined)
  const navigate = useAdminNavigate()

  const results = useMemo(() => (query.trim().length >= 2 ? searchAdminMap(query, 15).map((r) => r.entry) : null), [query])
  const openEntry = openId === undefined ? (results ? results[0]?.id : null) : openId
  const toggle = (id: string) => setOpenId(openEntry === id ? null : id)

  return (
    <Box padding={4} style={{ maxWidth: 760 }}>
      <Stack space={4}>
        <Stack space={3}>
          <Heading size={2}>Guía del admin</Heading>
          <Text size={1} muted>
            Busca lo que quieres cambiar y pulsa «Ir»: te lleva directo. Toca una opción para ver el paso a paso.
          </Text>
          <Flex gap={2} wrap="wrap">
            <Button
              mode="ghost"
              tone="primary"
              icon={MessageCircleQuestion}
              text="Preguntarle al chat de ayuda"
              onClick={() => openHelpChat(query.trim() || undefined)}
            />
          </Flex>
        </Stack>

        <TextInput
          icon={Search}
          placeholder="Ej.: cinta de anuncios, cupón, etiqueta, banner, número de WhatsApp…"
          value={query}
          onChange={(e) => {
            setQuery(e.currentTarget.value)
            setOpenId(undefined)
          }}
          clearButton={query.length > 0}
          onClear={() => {
            setQuery('')
            setOpenId(undefined)
          }}
        />

        {results ? (
          results.length ? (
            <Stack space={2}>
              {results.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  open={openEntry === entry.id}
                  onToggle={() => toggle(entry.id)}
                  onGo={() => navigate(entry.path)}
                />
              ))}
            </Stack>
          ) : (
            <Card padding={4} radius={2} tone="caution" border>
              <Stack space={3}>
                <Text size={1}>No encontré esa opción en la guía.</Text>
                <Box>
                  <Button mode="ghost" text="Preguntarle al chat de ayuda" onClick={() => openHelpChat(query.trim())} />
                </Box>
              </Stack>
            </Card>
          )
        ) : (
          <Stack space={5}>
            {ADMIN_SECTIONS.map((section) => {
              const entries = ADMIN_MAP.filter((e) => e.section === section.id)
              if (!entries.length) return null
              return (
                <Stack key={section.id} space={3}>
                  <Stack space={2}>
                    <Text size={2} weight="semibold">
                      {section.emoji} {section.title}
                    </Text>
                    <Text size={1} muted>
                      {section.description}
                    </Text>
                  </Stack>
                  <Stack space={2}>
                    {entries.map((entry) => (
                      <EntryRow
                        key={entry.id}
                        entry={entry}
                        open={openEntry === entry.id}
                        onToggle={() => toggle(entry.id)}
                        onGo={() => navigate(entry.path)}
                      />
                    ))}
                  </Stack>
                </Stack>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}

function EntryRow({ entry, open, onToggle, onGo }: { entry: AdminEntry; open: boolean; onToggle: () => void; onGo: () => void }) {
  return (
    <Card radius={2} border padding={3} tone={open ? 'primary' : 'default'}>
      <Flex align="flex-start" gap={3}>
        <Box flex={1} style={{ cursor: 'pointer' }} onClick={onToggle}>
          <Stack space={2}>
            <Flex align="center" gap={2}>
              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <Text size={1} weight="semibold">
                {entry.title}
              </Text>
            </Flex>
            <Text size={0} muted>
              {entry.route}
            </Text>
          </Stack>
        </Box>
        <Button fontSize={1} padding={2} tone="primary" iconRight={ArrowRight} text="Ir" onClick={onGo} />
      </Flex>
      {open && (
        <Box paddingTop={3} paddingLeft={4}>
          <Stack space={3}>
            <StepList steps={entry.steps} />
            {entry.tip && (
              <Text size={1} muted>
                💡 {entry.tip}
              </Text>
            )}
          </Stack>
        </Box>
      )}
    </Card>
  )
}
