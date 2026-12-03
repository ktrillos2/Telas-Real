import { defineField, defineType } from 'sanity'
import { MessageSquare } from 'lucide-react'

/** Consulta de un cliente al "Asesor de telas" (la crea /api/ai-search). Solo lectura. */
export const aiSearchLog = defineType({
  name: 'aiSearchLog',
  title: 'Consulta al asesor',
  type: 'document',
  icon: MessageSquare,
  readOnly: true,
  fields: [
    defineField({ name: 'query', title: 'Pregunta del cliente', type: 'string' }),
    defineField({ name: 'history', title: 'Mensajes anteriores en el chat', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'answer', title: 'Respuesta del asesor', type: 'text', rows: 3 }),
    defineField({ name: 'didYouMean', title: 'Interpretación ("quisiste decir")', type: 'string' }),
    defineField({ name: 'products', title: 'Telas recomendadas', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'notAvailable', title: 'No lo tenemos', type: 'boolean' }),
    defineField({
      name: 'source',
      title: 'Origen',
      type: 'string',
      options: { list: [{ title: 'IA', value: 'ai' }, { title: 'Búsqueda por palabras (IA no respondió)', value: 'fallback' }, { title: 'Respuesta guardada (caché)', value: 'cache' }] },
    }),
    defineField({ name: 'page', title: 'Página', type: 'string' }),
    defineField({ name: 'createdAt', title: 'Fecha', type: 'datetime' }),
  ],
  orderings: [{ title: 'Más recientes', name: 'recent', by: [{ field: 'createdAt', direction: 'desc' }] }],
  preview: {
    select: { query: 'query', answer: 'answer', notAvailable: 'notAvailable', count: 'products.length', createdAt: 'createdAt' },
    prepare: ({ query, answer, notAvailable, createdAt }) => ({
      title: query || '(sin pregunta)',
      subtitle: `${notAvailable ? '🚫 No lo tenemos · ' : ''}${createdAt ? new Date(createdAt).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' : ''}${answer || ''}`,
    }),
  },
})
