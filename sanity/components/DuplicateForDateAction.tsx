import { useState } from 'react'
import { useClient, type DocumentActionComponent } from 'sanity'
import { useRouter } from 'sanity/router'
import { Button, Card, Grid, Stack, Text } from '@sanity/ui'
import { Copy } from 'lucide-react'
import { newCollectionRank } from '../schemaTypes/commercialCollection'
import { COMMERCIAL_DATES, nextSeasonDates, type CommercialDate } from '../../lib/commercial-dates'

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/**
 * Colecciones Comerciales → "Duplicar para otra fecha": crea una colección nueva (borrador) con el mismo
 * armado (orden en el inicio, banner, botón) para otra fecha comercial, con sus colores, textos, fechas
 * de la próxima temporada y los diseños etiquetados con esa fecha. Las tarjetas se eligen después.
 */
export const DuplicateForDateAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion: '2024-01-01' })
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const source: any = props.draft || props.published

  const create = async (date: CommercialDate) => {
    setBusy(true)
    setError('')
    try {
      // Dirección libre: telas-para-halloween, o telas-para-halloween-2027 si ya existe
      const base = slugify(date.title)
      const year = new Date(nextSeasonDates(date).startDate || Date.now()).getFullYear()
      const taken: string[] = await client.fetch(`*[_type == "commercialCollection" && slug.current match $p].slug.current`, { p: `${base}*` })
      let slug = base
      if (taken.includes(slug)) slug = `${base}-${year}`
      for (let i = 2; taken.includes(slug); i++) slug = `${base}-${year}-${i}`

      const id = `drafts.${crypto.randomUUID()}`
      const style = source?.bannerStyle
      await client.create({
        _id: id,
        _type: 'commercialCollection',
        // Sin puesto en la lista ordenable la copia saldría gris y no se podría abrir
        orderRank: await newCollectionRank(() => client),
        title: date.title,
        highlight: date.highlight,
        subtitle: date.subtitle,
        slug: { _type: 'slug', current: slug },
        theme: date.theme,
        isActive: true,
        showOnHome: source?.showOnHome !== false,
        homeOrder: source?.homeOrder ?? 1,
        showBanner: source?.showBanner !== false,
        // Guirnalda y Regalo son de Navidad: en otras fechas se usa el Muestrario con los colores del tema
        bannerStyle: date.id !== 'navidad' && (style === 'guirnalda' || style === 'regalo') ? 'muestrario' : style || 'muestrario',
        bannerOverlay: source?.bannerOverlay ?? 35,
        buttonText: source?.buttonText || 'Ver todas las telas',
        designTags: [date.id],
        ...nextSeasonDates(date),
      })
      setOpen(false)
      router.navigateIntent('edit', { id: id.replace(/^drafts\./, ''), type: 'commercialCollection' })
    } catch (e: any) {
      setError(e?.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  return {
    label: 'Duplicar para otra fecha',
    icon: Copy,
    disabled: !source,
    onHandle: () => setOpen(true),
    dialog: open && {
      type: 'dialog',
      header: 'Duplicar para otra fecha comercial',
      onClose: () => setOpen(false),
      content: (
        <Stack space={4}>
          <Text size={1} muted>
            Se crea una colección nueva (como borrador) con el mismo armado de esta, los colores y textos de la fecha elegida,
            programada para su próxima temporada y con los diseños etiquetados con esa fecha. Revisa, agrega tarjetas si quieres y
            pulsa "Publish". Se prende y apaga con "Activa".
          </Text>
          <Grid columns={[1, 2]} gap={2}>
            {COMMERCIAL_DATES.map((d) => (
              <Button key={d.id} mode="ghost" text={d.name} disabled={busy} onClick={() => create(d)} />
            ))}
          </Grid>
          {error && (
            <Card tone="critical" padding={3} radius={2}>
              <Text size={1}>No se pudo crear: {error}</Text>
            </Card>
          )}
        </Stack>
      ),
    },
  }
}
