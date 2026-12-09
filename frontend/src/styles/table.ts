import type { CSSProperties } from 'react'

import { theme } from './theme'

const cell: CSSProperties = {
  padding: `${theme.space(2)} ${theme.space(3)}`,
  borderBottom: `1px solid ${theme.color.border}`,
}

/** The table look shared by every list in the app. Components spread these into their own .styles.ts. */
export const tableStyles = {
  container: { display: 'flex', flexDirection: 'column', gap: theme.space(3) },
  toolbar: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: theme.space(3) },
  wrapper: {
    overflowX: 'auto',
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
  },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: theme.font.size.sm },
  th: { ...cell, textAlign: 'left', color: theme.color.muted, fontWeight: 500, whiteSpace: 'nowrap' },
  thNumber: { ...cell, textAlign: 'right', color: theme.color.muted, fontWeight: 500 },
  td: cell,
  tdNumber: { ...cell, textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
  link: { color: theme.color.text, fontWeight: 500 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: theme.space(1) },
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
  input: {
    padding: `${theme.space(1)} ${theme.space(2)}`,
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    font: 'inherit',
    fontSize: theme.font.size.sm,
    minWidth: 220,
  },
  message: { color: theme.color.muted },
  error: { color: theme.color.danger },
} satisfies Record<string, CSSProperties>
