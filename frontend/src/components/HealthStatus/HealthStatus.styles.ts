import type { CSSProperties } from 'react'
import { theme } from '@/styles/theme'

export const styles = {
  container: {
    display: 'inline-flex',
    gap: theme.space(4),
    padding: `${theme.space(2)} ${theme.space(3)}`,
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
    fontSize: theme.font.size.sm,
  },
  item: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: theme.space(2),
  },
  dot: (up: boolean): CSSProperties => ({
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: up ? theme.color.ok : theme.color.danger,
  }),
} satisfies Record<string, CSSProperties | ((...args: never[]) => CSSProperties)>
