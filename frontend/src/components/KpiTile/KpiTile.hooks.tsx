import type { MetricTile } from '@/types/metrics.types'

/** A tile with no value (e.g. no hires in range) is shown muted; its display string is still the API's. */
export function useKpiTile(tile: MetricTile) {
  return {
    label: tile.label,
    display: tile.display,
    hasValue: tile.value !== null,
  }
}
