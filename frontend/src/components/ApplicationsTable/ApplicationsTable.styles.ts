import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  wrapper: {
    overflowX: 'auto',
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: theme.font.size.sm,
  },
  th: {
    textAlign: 'left',
    padding: `${theme.space(2)} ${theme.space(3)}`,
    borderBottom: `1px solid ${theme.color.border}`,
    color: theme.color.muted,
    fontWeight: 500,
    whiteSpace: 'nowrap',
  },
  td: {
    padding: `${theme.space(2)} ${theme.space(3)}`,
    borderBottom: `1px solid ${theme.color.border}`,
  },
  pager: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  container: {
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
