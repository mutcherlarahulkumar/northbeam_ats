import type { Stage } from '@/types/requisitions.types'

import { useStageChip } from './StageChip.hooks'
import { styles } from './StageChip.styles'

export function StageChip({ stage }: { stage: Stage }) {
  const { label, palette } = useStageChip(stage)
  return <span style={styles.chip(palette)}>{label}</span>
}
