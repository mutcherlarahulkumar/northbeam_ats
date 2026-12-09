import type { CSSProperties } from 'react'

import { tableStyles } from '@/styles/table'
import { theme } from '@/styles/theme'

export const styles = {
  label: { display: 'inline-flex', alignItems: 'center', gap: theme.space(2), fontSize: theme.font.size.sm },
  select: { ...tableStyles.input, minWidth: 160 },
} satisfies Record<string, CSSProperties>
