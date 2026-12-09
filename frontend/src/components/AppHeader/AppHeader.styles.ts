import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${theme.space(3)} ${theme.space(8)}`,
    borderBottom: `1px solid ${theme.color.border}`,
    background: theme.color.surface,
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space(5),
  },
  navLink: (isActive: boolean): CSSProperties => ({
    fontSize: theme.font.size.sm,
    color: isActive ? theme.color.text : theme.color.muted,
    fontWeight: isActive ? 600 : 400,
    textDecoration: 'none',
  }),
  brand: {
    fontWeight: 600,
    fontSize: theme.font.size.md,
    color: theme.color.text,
    textDecoration: 'none',
  },
  user: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space(3),
    fontSize: theme.font.size.sm,
  },
  button: {
    padding: `${theme.space(1)} ${theme.space(3)}`,
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
    cursor: 'pointer',
    font: 'inherit',
  },
} satisfies Record<string, CSSProperties | ((...args: never[]) => CSSProperties)>
