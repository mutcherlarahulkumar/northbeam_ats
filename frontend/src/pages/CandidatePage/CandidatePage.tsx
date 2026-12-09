import { Link } from 'react-router-dom'

import { AppHeader } from '@/components/AppHeader'
import { StageChip } from '@/components/StageChip'

import { useCandidatePage } from './CandidatePage.hooks'
import { styles } from './CandidatePage.styles'

export function CandidatePage() {
  const { profile, isLoading, isNotFound, isError, errorMessage } = useCandidatePage()

  return (
    <>
      <AppHeader />
      <main style={styles.main}>
        <Link to="/people" style={styles.back}>
          ← People
        </Link>
        {isLoading && <p style={styles.message}>Loading candidate…</p>}
        {isNotFound && <p style={styles.message}>Not found</p>}
        {isError && !isNotFound && (
          <p role="alert" style={styles.error}>
            Could not load candidate: {errorMessage}
          </p>
        )}
        {profile && (
          <>
            <h1 style={styles.heading}>{profile.name}</h1>
            <h2 style={styles.subheading}>Applications</h2>
            {profile.applications.length === 0 ? (
              <p style={styles.message}>No applications.</p>
            ) : (
              <div style={styles.wrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Application</th>
                      <th style={styles.th}>Requisition</th>
                      <th style={styles.th}>Department</th>
                      <th style={styles.th}>Current stage</th>
                      <th style={styles.th}>Applied at</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.applications.map((application) => (
                      <tr key={application.applicationId}>
                        <td style={styles.td}>{application.applicationId}</td>
                        <td style={styles.td}>
                          <Link to={`/requisitions/${encodeURIComponent(application.reqId)}`} style={styles.link}>
                            {application.reqId}
                          </Link>{' '}
                          {application.requisitionTitle}
                        </td>
                        <td style={styles.td}>{application.department}</td>
                        <td style={styles.td}>
                          <StageChip stage={application.currentStage} />
                        </td>
                        <td style={styles.td}>{application.appliedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </>
  )
}
