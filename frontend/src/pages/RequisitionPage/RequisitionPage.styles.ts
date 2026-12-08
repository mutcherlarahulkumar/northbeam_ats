import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  main: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: theme.space(8),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(4),
  },
  back: {
    color: theme.color.muted,
    fontSize: theme.font.size.sm,
  },
  heading: {
    margin: 0,
    fontSize: theme.font.size.lg,
  },
} satisfies Record<string, CSSProperties>
