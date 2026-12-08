import { HealthStatus } from '@/components/HealthStatus'
import { styles } from './HomePage.styles'

export function HomePage() {
  return (
    <main style={styles.page}>
      <h1 style={styles.title}>Northbeam ATS</h1>
      <p style={styles.subtitle}>Hiring pipeline analytics</p>
      <HealthStatus />
    </main>
  )
}
