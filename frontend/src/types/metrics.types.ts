// Mirrors backend/src/model/metrics.model.ts. Shapes only — no logic.
export type MetricTile = {
  key: string
  label: string
  value: number | null
  display: string
}

export type MetricSummaryResponse = {
  from: string
  to: string
  asOf: string
  tiles: MetricTile[]
}
