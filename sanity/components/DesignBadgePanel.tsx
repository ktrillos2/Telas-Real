import React, { useMemo, useState } from 'react'
import { useClient } from 'sanity'
import { Tag } from 'lucide-react'
import { BulkBadgeStylePanel, EMPTY_BADGE_STYLE, type BadgeStyleDraft, type BadgeStyleMode } from './BulkBadgeStylePanel'

/**
 * Herramienta "Diseños Sublimados" → "Etiqueta de los diseños": pone (o quita) una etiqueta como
 * NUEVO / HALLOWEEN a los diseños seleccionados, sin importar la tela. Sale sobre la miniatura del
 * diseño en todas las telas sublimadas, en el asistente de sublimación y en las colecciones.
 */
const bareId = (id: string) => id.replace(/^drafts\./, '')
const toIso = (v: string) => (v ? new Date(v).toISOString() : undefined)

export function DesignBadgePanel({ selectedIds, designs }: { selectedIds: string[]; designs: any[] }) {
  const client = useClient({ apiVersion: '2024-01-01' })
  const [text, setText] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [styleMode, setStyleMode] = useState<BadgeStyleMode>('keep')
  const [style, setStyle] = useState<BadgeStyleDraft>(EMPTY_BADGE_STYLE)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const ids = useMemo(() => Array.from(new Set(selectedIds.map(bareId))), [selectedIds])
  const first = useMemo(() => designs.find((d) => bareId(d._id) === ids[0]), [designs, ids])

  const apply = async (remove = false) => {
    if (ids.length === 0 || (!remove && !text.trim())) return
    if (to && from && new Date(to) <= new Date(from)) {
      setMessage({ ok: false, text: '"Hasta" debe ser después de "Desde".' })
      return
    }
    setMessage(null)
    setSaving(true)
    try {
      // Se edita el publicado y, si existe, también el borrador (para que no se pierda al publicar)
      const existing: string[] = await client.fetch(`*[_id in $all]._id`, { all: [...ids, ...ids.map((i) => `drafts.${i}`)] })
      const tx = client.transaction()
      for (const id of existing) {
        if (remove) {
          tx.patch(id, (p) => p.unset(['badge', 'badgeStartDate', 'badgeEndDate', 'badgeStyle']))
          continue
        }
        tx.patch(id, (p) => {
          let q = p.set({ badge: text.trim() })
          q = from ? q.set({ badgeStartDate: toIso(from) }) : q.unset(['badgeStartDate'])
          q = to ? q.set({ badgeEndDate: toIso(to) }) : q.unset(['badgeEndDate'])
          if (styleMode === 'set') q = q.set({ badgeStyle: { _type: 'object', ...style } })
          if (styleMode === 'reset') q = q.unset(['badgeStyle'])
          return q
        })
      }
      await tx.commit()
      const n = new Set(existing.map(bareId)).size
      setMessage({ ok: true, text: remove ? `Etiqueta quitada de ${n} diseño(s).` : `Etiqueta "${text.trim()}" puesta en ${n} diseño(s). Se ve en la web en unos minutos.` })
    } catch (e: any) {
      console.error(e)
      setMessage({ ok: false, text: `No se pudo guardar: ${e?.message || e}` })
    } finally {
      setSaving(false)
    }
  }

  const field: React.CSSProperties = { width: '100%', padding: '10px 12px', borderRadius: 6, border: '1px solid #d1d5db', color: '#111827', background: 'white', boxSizing: 'border-box' }
  const label: React.CSSProperties = { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4b5563', marginBottom: 6, textTransform: 'uppercase' }
  const btn = (primary: boolean, disabled: boolean): React.CSSProperties => ({
    padding: '10px 16px', borderRadius: 6, fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
    border: primary ? 'none' : '1px solid #d1d5db', background: primary ? '#E50914' : 'white', color: primary ? 'white' : '#374151',
  })

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 20, background: 'white', marginBottom: 24 }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', color: '#111827', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Tag size={18} /> Etiqueta de los diseños (sin importar la tela)
      </h3>
      <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: '#6b7280' }}>
        Selecciona diseños en la lista y ponles una etiqueta (ej. NUEVO, HALLOWEEN, TOP). Sale sobre la miniatura del diseño en todas las
        telas sublimadas, en el asistente de sublimación y en las colecciones. Varias etiquetas: sepáralas con coma.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 14 }}>
        <div>
          <label style={label}>Texto de la etiqueta</label>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej. NUEVO" maxLength={40} style={field} />
        </div>
        <div>
          <label style={label}>Visible desde (opcional)</label>
          <input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} style={field} />
        </div>
        <div>
          <label style={label}>Visible hasta (opcional)</label>
          <input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} style={field} />
        </div>
      </div>
      <BulkBadgeStylePanel
        mode={styleMode}
        onModeChange={setStyleMode}
        value={style}
        onChange={setStyle}
        previewText={text}
        previewProduct={first ? { title: first.name, imageUrl: first.imageUrl } : null}
      />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" disabled={saving || ids.length === 0 || !text.trim()} onClick={() => apply(false)} style={btn(true, saving || ids.length === 0 || !text.trim())}>
          {saving ? 'Guardando…' : `Poner etiqueta a ${ids.length} diseño(s)`}
        </button>
        <button type="button" disabled={saving || ids.length === 0} onClick={() => apply(true)} style={btn(false, saving || ids.length === 0)}>
          Quitar etiqueta
        </button>
        {ids.length === 0 && <span style={{ fontSize: '0.8rem', color: '#92400e' }}>Primero selecciona diseños en la lista.</span>}
      </div>
      {message && (
        <p style={{ margin: '12px 0 0', fontSize: '0.85rem', padding: '10px 12px', borderRadius: 6, background: message.ok ? '#ecfdf5' : '#fef2f2', color: message.ok ? '#065f46' : '#991b1b' }}>
          {message.text}
        </p>
      )}
    </div>
  )
}
