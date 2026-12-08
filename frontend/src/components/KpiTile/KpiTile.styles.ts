import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  tile: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(2),
    padding: theme.space(4),
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
  },
  label: {
    fontSize: theme.font.size.sm,
    color: theme.color.muted,
  },
  value: (hasValue: boolean): CSSProperties => ({
    fontSize: theme.font.size.lg,
    fontWeight: 600,
    color: hasValue ? theme.color.text : theme.color.muted,
  }),
} satisfies Record<string, CSSProperties | ((...args: never[]) => CSSProperties)>
