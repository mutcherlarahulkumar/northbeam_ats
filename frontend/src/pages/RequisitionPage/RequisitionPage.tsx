import { Link } from 'react-router-dom'

import { AppHeader } from '@/components/AppHeader'
import { ApplicationsTable } from '@/components/ApplicationsTable'

import { useRequisitionPage } from './RequisitionPage.hooks'
import { styles } from './RequisitionPage.styles'

export function RequisitionPage() {
  const { reqId } = useRequisitionPage()

  return (
    <>
      <AppHeader />
      <main style={styles.main}>
        <Link to="/" style={styles.back}>
          ← All requisitions
        </Link>
        <h1 style={styles.heading}>{reqId}</h1>
        <ApplicationsTable key={reqId} scope={{ reqId }} />
      </main>
    </>
  )
}
