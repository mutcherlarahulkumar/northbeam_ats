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
  thNumber: {
    textAlign: 'right',
    padding: `${theme.space(2)} ${theme.space(3)}`,
    borderBottom: `1px solid ${theme.color.border}`,
    color: theme.color.muted,
    fontWeight: 500,
  },
  td: {
    padding: `${theme.space(2)} ${theme.space(3)}`,
    borderBottom: `1px solid ${theme.color.border}`,
  },
  tdNumber: {
    padding: `${theme.space(2)} ${theme.space(3)}`,
    borderBottom: `1px solid ${theme.color.border}`,
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums',
  },
  link: {
    color: theme.color.text,
    fontWeight: 500,
  },
  message: {
    color: theme.color.muted,
  },
  error: {
    color: theme.color.danger,
  },
} satisfies Record<string, CSSProperties>
