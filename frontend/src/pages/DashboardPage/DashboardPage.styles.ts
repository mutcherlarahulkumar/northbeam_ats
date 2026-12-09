import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  main: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: theme.space(8),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(6),
  },
  heading: {
    margin: 0,
    fontSize: theme.font.size.lg,
  },
  tiles: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: theme.space(3),
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(3),
  },
  message: {
    color: theme.color.muted,
  },
  error: {
    color: theme.color.danger,
  },
} satisfies Record<string, CSSProperties>
