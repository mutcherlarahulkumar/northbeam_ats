import type { Stage } from '@/types/requisitions.types'

import { useStageFilter } from './StageFilter.hooks'
import { styles } from './StageFilter.styles'

type Props = {
  value: Stage | undefined
  onChange: (stage: Stage | undefined) => void
}

export function StageFilter({ value, onChange }: Props) {
  const { stages, onSelect } = useStageFilter(onChange)

  return (
    <label style={styles.label}>
      Current stage
      <select style={styles.select} value={value ?? ''} onChange={onSelect}>
        <option value="">All stages</option>
        {stages.map((stage) => (
          <option key={stage} value={stage}>
            {stage}
          </option>
        ))}
      </select>
    </label>
  )
}
