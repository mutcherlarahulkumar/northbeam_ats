import type { MetricTile } from '@/types/metrics.types'

import { useKpiTile } from './KpiTile.hooks'
import { styles } from './KpiTile.styles'

export function KpiTile({ tile }: { tile: MetricTile }) {
  const { label, display, hasValue } = useKpiTile(tile)

  return (
    <div style={styles.tile}>
      <span style={styles.label}>{label}</span>
      <span style={styles.value(hasValue)}>{display}</span>
    </div>
  )
}
