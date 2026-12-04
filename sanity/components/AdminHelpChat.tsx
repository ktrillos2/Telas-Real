import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Box, Button, Card, Flex, Spinner, Stack, Text, TextArea } from '@sanity/ui'
import { ArrowRight, Compass, Send, X } from 'lucide-react'
import { useClient, type LayoutProps } from 'sanity'
import { ADMIN_HELP_KEY_HEADER, ADMIN_HELP_KEY_ID, getAdminEntry, searchAdminMap, type AdminEntry } from '../../lib/admin-map'
import { CONFIG_CHECK_QUERY, findConfigIssues, isConfigCheckQuestion } from '../../lib/admin-checks'
import { OPEN_HELP_CHAT_EVENT, useAdminNavigate } from './adminNavigation'
import { StepList } from './StepList'

/**
 * Chat de ayuda flotante del admin (botón redondo abajo en el centro).
 * Dice dónde está cada opción, el paso a paso y trae botones para ir.
 * No guarda nada: es solo para ubicarse (no va a "Conversaciones" del asesor de telas).
 * La IA corre en app/api/admin-help; si no responde, se usa la guía (lib/admin-map.ts).
 */

type HelpLink = { id: string; title: string; path: string; route: string }
type Msg =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; steps: string[]; links: HelpLink[]; ai: boolean }

const SUGGESTIONS = [
  '¿Falta configurar algo?',
  '¿Dónde cambio la cinta de anuncios de arriba?',
  '¿Cómo le pongo una etiqueta a un producto?',
  'Crear un cupón de descuento',
  'Subir diseños sublimados nuevos',
  'Cambiar el número de WhatsApp',
  'Ver los pedidos pendientes',
  'Cambiar precios de muchos productos',
  'Cambiar el orden de las colecciones de temporada',
]

const toLink = (e: AdminEntry): HelpLink => ({ id: e.id, title: e.title, path: e.path, route: e.route })

const postQuestion = (key: string | null, body: string) =>
  fetch('/api/admin-help', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { [ADMIN_HELP_KEY_HEADER]: key } : {}) },
    body,
  })

/** Respuesta con la guía, sin IA (si la IA no está disponible) */
function localAnswer(question: string): Msg {
  const found = searchAdminMap(question, 3).map((r) => r.entry)
  const top = found[0]
  if (!top) {
    return {
      role: 'assistant',
      text: 'No encontré esa opción. Prueba con otras palabras (ej. «cupón», «banner», «etiqueta», «cinta de anuncios») o mira la Guía del admin.',
      steps: [],
      links: [toLink(getAdminEntry('guia')!)],
      ai: false,
    }
  }
  return {
    role: 'assistant',
    text: `Está en: ${top.route}.`,
    steps: [...top.steps, ...(top.tip ? [`Consejo: ${top.tip}`] : [])],
    links: found.map(toLink),
    ai: false,
  }
}

/** Layout del admin: el Studio normal + el chat de ayuda */
export function AdminLayout(props: LayoutProps) {
  return (
    <>
      {props.renderDefault(props)}
      <AdminHelpChat />
    </>
  )
}

export function AdminHelpChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const navigate = useAdminNavigate()
  const client = useClient({ apiVersion: '2024-01-01' })
  const keyRef = useRef<string | null>(null)

  // Clave de la IA: un documento privado que solo se lee con sesión en el admin (cookie o token)
  const readKey = useCallback(async (): Promise<string | null> => {
    try {
      const key = await client.fetch<string | null>(`*[_id == $id][0].key`, { id: ADMIN_HELP_KEY_ID }, { perspective: 'raw' })
      return typeof key === 'string' && key ? key : null
    } catch {
      return null
    }
  }, [client])

  // «¿Falta configurar algo?»: revisa lo publicado y lista los campos importantes vacíos, con botón para ir
  const checkConfig = useCallback(async (): Promise<Msg> => {
    const data = await client.fetch(CONFIG_CHECK_QUERY, {}, { perspective: 'published' })
    const issues = findConfigIssues(data)
    if (!issues.length) {
      return { role: 'assistant', text: 'Revisé la configuración principal (WhatsApp, datos generales, encabezado, pie de página, inicio, carritos y asesor IA) y no encontré campos importantes vacíos.', steps: [], links: [], ai: true }
    }
    const important = issues.filter((i) => i.level === 'importante').length
    const links = Array.from(new Set(issues.map((i) => i.entryId)))
      .map((id) => getAdminEntry(id))
      .filter((e): e is AdminEntry => Boolean(e))
      .map(toLink)
    return {
      role: 'assistant',
      text: `Revisé lo publicado y encontré ${issues.length} cosa(s) por revisar (${important} importante(s)):`,
      steps: issues.map((i) => `${i.level === 'importante' ? '⚠️ Importante' : '💡 Sugerido'} · ${i.text}`),
      links,
      ai: true,
    }
  }, [client])

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim()
      if (!question || loading) return
      const history = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }))
      setMessages((prev) => [...prev, { role: 'user', text: question }])
      setInput('')
      setLoading(true)
      let reply: Msg
      if (isConfigCheckQuestion(question)) {
        try {
          reply = await checkConfig()
        } catch {
          reply = { role: 'assistant', text: 'No pude leer la configuración en este momento. Intenta de nuevo en un rato.', steps: [], links: [], ai: true }
        }
        setMessages((prev) => [...prev, reply])
        setLoading(false)
        return
      }
      try {
        const body = JSON.stringify({ question, history })
        if (!keyRef.current) keyRef.current = await readKey()
        let res = await postQuestion(keyRef.current, body)
        if (res.status === 401) {
          // La clave aún no existía (el servidor la crea con la primera pregunta) o cambió: se lee otra vez
          keyRef.current = await readKey()
          if (keyRef.current) res = await postQuestion(keyRef.current, body)
        }
        if (!res.ok) throw new Error(String(res.status))
        const data = await res.json()
        reply = {
          role: 'assistant',
          text: String(data?.answer || ''),
          steps: Array.isArray(data?.steps) ? data.steps.map(String) : [],
          links: Array.isArray(data?.links) ? data.links : [],
          ai: Boolean(data?.ai),
        }
        if (!reply.text) reply = localAnswer(question)
      } catch {
        reply = localAnswer(question)
      }
      setMessages((prev) => [...prev, reply])
      setLoading(false)
    },
    [loading, messages, readKey, checkConfig]
  )

  // Abrir desde la Guía ("Preguntarle al chat de ayuda"), con o sin pregunta
  const askRef = useRef(ask)
  askRef.current = ask
  useEffect(() => {
    const onOpen = (e: Event) => {
      setOpen(true)
      const q = (e as CustomEvent<{ question?: string }>).detail?.question
      if (q) askRef.current(q)
    }
    window.addEventListener(OPEN_HELP_CHAT_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_HELP_CHAT_EVENT, onOpen)
  }, [])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      ask(input)
    }
    if (e.key === 'Escape') setOpen(false)
  }

  return (
    <>
      {open && (
        <div
          style={{
            position: 'fixed',
            left: '50%',
            transform: 'translateX(-50%)',
            bottom: 72,
            zIndex: 900,
            width: 'min(400px, calc(100vw - 24px))',
            height: 'min(580px, calc(100vh - 120px))',
          }}
        >
          <Card shadow={4} radius={3} border style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Card padding={3} tone="primary" borderBottom>
              <Flex align="center" gap={3}>
                <Compass size={20} />
                <Stack space={2} flex={1}>
                  <Text size={2} weight="semibold">
                    Ayuda del admin
                  </Text>
                  <Text size={1} muted>
                    Te digo dónde está cada cosa. No se guarda.
                  </Text>
                </Stack>
                <Button mode="bleed" icon={X} padding={2} aria-label="Cerrar la ayuda" onClick={() => setOpen(false)} />
              </Flex>
            </Card>

            <div ref={listRef} style={{ flex: 1, overflowY: 'auto' }}>
              <Box padding={3}>
                <Stack space={3}>
                  {messages.length === 0 && (
                    <Stack space={3}>
                      <Text size={1}>
                        Pregúntame dónde cambiar algo y te doy el paso a paso con un botón para ir. Por ejemplo:
                      </Text>
                      <Flex gap={2} wrap="wrap">
                        {SUGGESTIONS.map((s) => (
                          <Button key={s} mode="ghost" fontSize={1} padding={2} text={s} onClick={() => ask(s)} />
                        ))}
                      </Flex>
                    </Stack>
                  )}

                  {messages.map((m, i) =>
                    m.role === 'user' ? (
                      <Flex key={i} justify="flex-end">
                        <Card padding={3} radius={3} tone="primary" style={{ maxWidth: '85%' }}>
                          <Text size={1}>{m.text}</Text>
                        </Card>
                      </Flex>
                    ) : (
                      <Card key={i} padding={3} radius={3} border>
                        <Stack space={3}>
                          <Text size={1}>{m.text}</Text>
                          <StepList steps={m.steps} />
                          {m.links.length > 0 && (
                            <Stack space={2}>
                              {m.links.map((l) => (
                                <Button
                                  key={l.id}
                                  mode="ghost"
                                  tone="primary"
                                  padding={2}
                                  title={l.route}
                                  onClick={() => navigate(l.path)}
                                >
                                  <Flex align="center" gap={2} style={{ whiteSpace: 'normal', textAlign: 'left' }}>
                                    <Box flex={1}>
                                      <Text size={1} weight="medium">
                                        Ir: {l.title}
                                      </Text>
                                    </Box>
                                    <ArrowRight size={16} style={{ flex: 'none' }} />
                                  </Flex>
                                </Button>
                              ))}
                            </Stack>
                          )}
                          {!m.ai && (
                            <Text size={0} muted>
                              Respuesta tomada de la Guía del admin.
                            </Text>
                          )}
                        </Stack>
                      </Card>
                    )
                  )}

                  {loading && (
                    <Flex align="center" gap={2}>
                      <Spinner muted />
                      <Text size={1} muted>
                        Buscando…
                      </Text>
                    </Flex>
                  )}
                </Stack>
              </Box>
            </div>

            <Card padding={2} borderTop>
              <Flex gap={2} align="flex-end">
                <Box flex={1}>
                  <TextArea
                    ref={inputRef}
                    rows={2}
                    fontSize={1}
                    padding={2}
                    placeholder="Ej.: ¿dónde cambio el banner del inicio?"
                    value={input}
                    onChange={(e) => setInput(e.currentTarget.value)}
                    onKeyDown={onKeyDown}
                    style={{ resize: 'none' }}
                  />
                </Box>
                <Button tone="primary" icon={Send} padding={3} aria-label="Enviar" disabled={loading || !input.trim()} onClick={() => ask(input)} />
              </Flex>
            </Card>
          </Card>
        </div>
      )}

      <div style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 12, zIndex: 900 }}>
        <Button
          tone="primary"
          radius="full"
          padding={0}
          icon={open ? <X size={22} /> : <Compass size={24} />}
          aria-label={open ? 'Cerrar la ayuda' : 'Ayuda: ¿dónde está…?'}
          title="Ayuda: ¿dónde está cada cosa?"
          onClick={() => setOpen((v) => !v)}
          style={{ width: 48, height: 48, boxShadow: '0 6px 18px rgba(0,0,0,.25)' }}
        />
      </div>
    </>
  )
}
