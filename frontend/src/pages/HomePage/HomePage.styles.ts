import type { CSSProperties } from 'react'
import { theme } from '@/styles/theme'

export const styles = {
  page: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: theme.space(8),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(4),
  },
  title: {
    margin: 0,
    fontSize: theme.font.size.xl,
  },
  subtitle: {
    margin: 0,
    color: theme.color.muted,
  },
} satisfies Record<string, CSSProperties>
