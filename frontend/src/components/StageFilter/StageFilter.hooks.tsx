import type { ChangeEvent } from 'react'

import type { Stage } from '@/types/requisitions.types'

export const STAGES: Stage[] = ['Applied', 'Screen', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn']

/** '' in the select means every stage. */
export function useStageFilter(onChange: (stage: Stage | undefined) => void) {
  return {
    stages: STAGES,
    onSelect: (event: ChangeEvent<HTMLSelectElement>) =>
      onChange(event.target.value === '' ? undefined : (event.target.value as Stage)),
  }
}
