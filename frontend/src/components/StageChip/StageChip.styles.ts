import type { CSSProperties } from 'react'

import { theme } from '@/styles/theme'

export const styles = {
  chip: (palette: { color: string; background: string }): CSSProperties => ({
    display: 'inline-block',
    padding: `1px ${theme.space(2)}`,
    borderRadius: 999,
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '18px',
    whiteSpace: 'nowrap',
    color: palette.color,
    background: palette.background,
  }),
} satisfies Record<string, (...args: never[]) => CSSProperties>
