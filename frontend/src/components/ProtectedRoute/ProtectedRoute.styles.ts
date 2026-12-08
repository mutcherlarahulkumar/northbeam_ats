import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  message: {
    padding: theme.space(8),
    color: theme.color.muted,
  },
  error: {
    padding: theme.space(8),
    color: theme.color.danger,
  },
} satisfies Record<string, CSSProperties>
