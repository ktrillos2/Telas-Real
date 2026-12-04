import { Badge, Box, Flex, Stack, Text } from '@sanity/ui'

/** Pasos numerados (1, 2, 3…) de la Guía del admin y del chat de ayuda */
export function StepList({ steps }: { steps: string[] }) {
  if (!steps.length) return null
  return (
    <Stack as="ol" space={2} style={{ margin: 0, padding: 0, listStyle: 'none' }}>
      {steps.map((step, i) => (
        <Flex as="li" key={i} gap={2} align="flex-start">
          <Box style={{ flex: 'none', minWidth: 22, textAlign: 'center' }}>
            <Badge tone="primary" radius="full" fontSize={0}>
              {i + 1}
            </Badge>
          </Box>
          <Box flex={1} paddingTop={1}>
            <Text size={1}>{step}</Text>
          </Box>
        </Flex>
      ))}
    </Stack>
  )
}
