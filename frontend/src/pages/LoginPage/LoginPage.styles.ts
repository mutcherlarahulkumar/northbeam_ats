import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.space(4),
  },
  form: {
    width: '100%',
    maxWidth: 360,
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(4),
    padding: theme.space(8),
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    background: theme.color.surface,
  },
  title: {
    margin: 0,
    fontSize: theme.font.size.lg,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space(1),
    fontSize: theme.font.size.sm,
  },
  input: {
    padding: theme.space(2),
    border: `1px solid ${theme.color.border}`,
    borderRadius: theme.radius,
    font: 'inherit',
  },
  button: {
    padding: theme.space(2),
    border: 'none',
    borderRadius: theme.radius,
    background: theme.color.text,
    color: theme.color.surface,
    cursor: 'pointer',
    font: 'inherit',
  },
  error: {
    margin: 0,
    color: theme.color.danger,
    fontSize: theme.font.size.sm,
  },
} satisfies Record<string, CSSProperties>
