import { AppHeader } from '@/components/AppHeader'
import { KpiTile } from '@/components/KpiTile'
import { RequisitionsTable } from '@/components/RequisitionsTable'

import { useDashboardPage } from './DashboardPage.hooks'
import { styles } from './DashboardPage.styles'

export function DashboardPage() {
  const { tiles, isLoading, isError, errorMessage } = useDashboardPage()

  return (
    <>
      <AppHeader />
      <main style={styles.main}>
        <section style={styles.section}>
          <h1 style={styles.heading}>Dashboard</h1>
          {isLoading && <p style={styles.message}>Loading metrics…</p>}
          {isError && (
            <p role="alert" style={styles.error}>
              Could not load metrics: {errorMessage}
            </p>
          )}
          <div style={styles.tiles}>
            {tiles.map((tile) => (
              <KpiTile key={tile.key} tile={tile} />
            ))}
          </div>
        </section>
        <section style={styles.section}>
          <h2 style={styles.heading}>Requisitions</h2>
          <RequisitionsTable />
        </section>
      </main>
    </>
  )
}
