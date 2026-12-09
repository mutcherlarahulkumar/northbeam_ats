import { theme } from '@/styles/theme'
import type { Stage } from '@/types/requisitions.types'

export function useStageChip(stage: Stage) {
  return { label: stage, palette: theme.stage[stage] }
}
