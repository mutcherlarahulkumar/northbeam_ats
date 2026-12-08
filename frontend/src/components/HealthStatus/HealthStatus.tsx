import { useHealthStatus } from './HealthStatus.hooks'
import { styles } from './HealthStatus.styles'

export function HealthStatus() {
  const { isLoading, apiUp, databaseUp } = useHealthStatus()

  if (isLoading) return <div style={styles.container}>Checking…</div>

  return (
    <div style={styles.container}>
      <span style={styles.item}>
        <span style={styles.dot(apiUp)} /> API
      </span>
      <span style={styles.item}>
        <span style={styles.dot(databaseUp)} /> Database
      </span>
    </div>
  )
}
