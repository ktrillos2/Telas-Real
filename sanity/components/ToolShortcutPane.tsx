import { Box, Button, Card, Flex, Heading, Stack, Text } from '@sanity/ui'
import { ArrowRight } from 'lucide-react'
import { useAdminNavigate } from './adminNavigation'

export type ToolShortcutOptions = {
  /** nombre de la herramienta en sanity.config.ts (ej. "bulk-edit") */
  tool: string
  /** cómo se llama en la barra de arriba */
  toolTitle: string
  description: string
  bullets?: string[]
}

/**
 * Acceso, dentro del menú Contenido, a una herramienta de la barra de arriba
 * (Panel de ventas, Edición masiva, Diseños sublimados…), para encontrarla en su sección.
 */
export function ToolShortcutPane(props: { options?: Record<string, unknown> }) {
  const navigate = useAdminNavigate()
  const options = props.options as ToolShortcutOptions | undefined
  if (!options?.tool) return null
  return (
    <Box padding={4} style={{ maxWidth: 640 }}>
      <Card padding={4} radius={3} border tone="primary">
        <Stack space={4}>
          <Heading size={1}>{options.toolTitle}</Heading>
          <Text size={1}>{options.description}</Text>
          {options.bullets?.length ? (
            <Stack space={2}>
              {options.bullets.map((b) => (
                <Flex key={b} gap={2} align="flex-start">
                  <Text size={1}>•</Text>
                  <Box flex={1}>
                    <Text size={1}>{b}</Text>
                  </Box>
                </Flex>
              ))}
            </Stack>
          ) : null}
          <Box>
            <Button tone="primary" iconRight={ArrowRight} text={`Abrir ${options.toolTitle}`} onClick={() => navigate(options.tool)} />
          </Box>
          <Text size={1} muted>
            También está en la barra de arriba: «{options.toolTitle}».
          </Text>
        </Stack>
      </Card>
    </Box>
  )
}
