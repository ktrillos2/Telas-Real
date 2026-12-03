import { defineField, defineType } from 'sanity'
import { Sparkles } from 'lucide-react'
import { DEFAULT_ADVISOR_INSTRUCTIONS, DEFAULT_NOT_AVAILABLE, DEFAULT_NOT_AVAILABLE_ANSWER } from '../../lib/ai-advisor-defaults'

/**
 * Configuración del "Asesor de telas" (chat con IA de la tienda).
 * El formato técnico de la respuesta (JSON) lo pone el código; aquí solo se editan las reglas de venta.
 */
export const aiAdvisorSettings = defineType({
  name: 'aiAdvisorSettings',
  title: 'Asesor de telas (IA)',
  type: 'document',
  icon: Sparkles,
  fields: [
    defineField({
      name: 'instructions',
      title: 'Instrucciones del asesor (system prompt)',
      type: 'text',
      rows: 18,
      initialValue: DEFAULT_ADVISOR_INSTRUCTIONS,
      description:
        'Cómo debe recomendar: qué tela sirve para cada uso, tono, largo de las respuestas. Vacío = instrucciones por defecto. El asesor siempre recibe el catálogo real (telas en stock), así que no inventa productos ni precios.',
    }),
    defineField({
      name: 'notAvailable',
      title: 'Lo que NO vendemos / no recomendar',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      initialValue: DEFAULT_NOT_AVAILABLE,
      description:
        'Ej: tapicería, tapizar muebles, cuero, lona para carpas. Si el cliente pide esto, el asesor responde que no lo manejamos en lugar de recomendar otra tela.',
    }),
    defineField({
      name: 'notAvailableAnswer',
      title: 'Respuesta cuando no tenemos lo que pide',
      type: 'text',
      rows: 3,
      initialValue: DEFAULT_NOT_AVAILABLE_ANSWER,
      description: 'Base de la respuesta; la IA la adapta a lo que preguntó el cliente.',
    }),
    defineField({
      name: 'saveQueries',
      title: 'Guardar las consultas de los clientes',
      type: 'boolean',
      initialValue: true,
      description: 'Se guardan en "Consultas al asesor" (pregunta, respuesta y telas que recomendó).',
    }),
  ],
  preview: { prepare: () => ({ title: 'Asesor de telas (IA)' }) },
})
