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
  heading: { margin: 0, fontSize: theme.font.size.lg },
  tabs: { display: 'flex', gap: theme.space(1), borderBottom: `1px solid ${theme.color.border}` },
  tab: (active: boolean): CSSProperties => ({
    padding: `${theme.space(2)} ${theme.space(3)}`,
    border: 'none',
    borderBottom: `2px solid ${active ? theme.color.text : 'transparent'}`,
    marginBottom: -1,
    background: 'none',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: theme.font.size.sm,
    fontWeight: active ? 600 : 400,
    color: active ? theme.color.text : theme.color.muted,
  }),
} satisfies Record<string, CSSProperties | ((...args: never[]) => CSSProperties)>
