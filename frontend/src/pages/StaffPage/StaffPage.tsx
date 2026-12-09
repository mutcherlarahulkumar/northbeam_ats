import { Link } from 'react-router-dom'

import { AppHeader } from '@/components/AppHeader'
import { ApplicationsTable } from '@/components/ApplicationsTable'
import { RequisitionsTable } from '@/components/RequisitionsTable'

import { useStaffPage } from './StaffPage.hooks'
import { styles } from './StaffPage.styles'

export function StaffPage() {
  const { userId, profile, roleLabel, isLoading, isNotFound, isError, errorMessage } = useStaffPage()

  return (
    <>
      <AppHeader />
      <main style={styles.main}>
        <Link to="/people" style={styles.back}>
          ← People
        </Link>
        {isLoading && <p style={styles.message}>Loading…</p>}
        {isNotFound && <p style={styles.message}>Not found</p>}
        {isError && !isNotFound && (
          <p role="alert" style={styles.error}>
            Could not load this person: {errorMessage}
          </p>
        )}
        {profile && (
          <>
            <h1 style={styles.heading}>{profile.user.name}</h1>
            <p style={styles.meta}>
              {roleLabel}
              {profile.user.department ? ` · ${profile.user.department}` : ''}
            </p>
            <h2 style={styles.subheading}>Requisitions</h2>
            {profile.requisitions.length === 0 ? (
              <p style={styles.message}>No requisitions to show.</p>
            ) : (
              <RequisitionsTable requisitions={profile.requisitions} />
            )}
            {profile.requisitions.length > 0 && (
              <>
                <h2 style={styles.subheading}>Applications</h2>
                <ApplicationsTable key={userId} scope={{ userId }} showRequisition />
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
