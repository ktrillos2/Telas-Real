import { defineArrayMember, defineField, defineType } from 'sanity'
import { MessageSquare } from 'lucide-react'

/** Conversación de un cliente con el "Asesor de telas" (la crea /api/ai-search). Solo lectura. */
export const aiSearchLog = defineType({
  name: 'aiSearchLog',
  title: 'Conversación con el asesor',
  type: 'document',
  icon: MessageSquare,
  readOnly: true,
  fields: [
    defineField({ name: 'query', title: 'Primera pregunta', type: 'string' }),
    defineField({
      name: 'messages',
      title: 'Conversación',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'chatMessage',
          fields: [
            defineField({ name: 'role', title: 'Quién', type: 'string', options: { list: [{ title: 'Cliente', value: 'user' }, { title: 'Asesor', value: 'assistant' }] } }),
            defineField({ name: 'text', title: 'Mensaje', type: 'text', rows: 2 }),
            defineField({ name: 'products', title: 'Telas recomendadas', type: 'array', of: [{ type: 'string' }] }),
            defineField({ name: 'notAvailable', title: 'No lo tenemos', type: 'boolean' }),
            defineField({ name: 'at', title: 'Hora', type: 'datetime' }),
          ],
          preview: {
            select: { role: 'role', text: 'text', products: 'products', notAvailable: 'notAvailable' },
            prepare: ({ role, text, products, notAvailable }) => ({
              title: `${role === 'user' ? '🧑 Cliente' : '🤖 Asesor'}: ${text || ''}`,
              subtitle: notAvailable ? '🚫 No lo tenemos' : Array.isArray(products) && products.length ? `Telas: ${products.join(', ')}` : undefined,
            }),
          },
        }),
      ],
    }),
    defineField({ name: 'messageCount', title: 'Preguntas del cliente', type: 'number' }),
    defineField({ name: 'notAvailable', title: 'Pidió algo que no tenemos', type: 'boolean' }),
    defineField({ name: 'page', title: 'Página donde empezó', type: 'string' }),
    defineField({ name: 'createdAt', title: 'Inicio', type: 'datetime' }),
    defineField({ name: 'updatedAt', title: 'Último mensaje', type: 'datetime' }),
    // Registros anteriores (una consulta por documento)
    defineField({ name: 'history', title: 'Mensajes anteriores (registro antiguo)', type: 'array', of: [{ type: 'string' }], hidden: ({ value }) => !value?.length }),
    defineField({ name: 'answer', title: 'Respuesta (registro antiguo)', type: 'text', rows: 3, hidden: ({ value }) => !value }),
    defineField({ name: 'products', title: 'Telas recomendadas (registro antiguo)', type: 'array', of: [{ type: 'string' }], hidden: ({ value }) => !value?.length }),
    defineField({ name: 'didYouMean', title: 'Interpretación', type: 'string', hidden: ({ value }) => !value }),
    defineField({ name: 'source', title: 'Origen', type: 'string', hidden: true }),
  ],
  orderings: [{ title: 'Más recientes', name: 'recent', by: [{ field: 'updatedAt', direction: 'desc' }, { field: 'createdAt', direction: 'desc' }] }],
  preview: {
    select: { query: 'query', count: 'messageCount', notAvailable: 'notAvailable', updatedAt: 'updatedAt', createdAt: 'createdAt', answer: 'answer' },
    prepare: ({ query, count, notAvailable, updatedAt, createdAt, answer }) => {
      const date = updatedAt || createdAt
      return {
        title: query || '(sin pregunta)',
        subtitle: [
          notAvailable ? '🚫 No lo tenemos' : '',
          count ? `${count} pregunta${count === 1 ? '' : 's'}` : '',
          date ? new Date(date).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) : '',
          !count && answer ? answer : '',
        ].filter(Boolean).join(' · '),
      }
    },
  },
})
