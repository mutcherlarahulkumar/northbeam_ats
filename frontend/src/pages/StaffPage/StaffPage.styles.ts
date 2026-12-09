import type { CSSProperties } from 'react'

import { tableStyles } from '@/styles/table'
import { theme } from '@/styles/theme'

export const styles = {
  ...tableStyles,
  main: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: theme.space(8),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(4),
  },
  back: { color: theme.color.muted, fontSize: theme.font.size.sm },
  heading: { margin: 0, fontSize: theme.font.size.lg },
  subheading: { margin: 0, fontSize: theme.font.size.md },
  meta: { margin: 0, color: theme.color.muted, fontSize: theme.font.size.sm },
} satisfies Record<string, CSSProperties>
