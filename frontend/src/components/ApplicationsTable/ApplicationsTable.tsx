import { useApplicationsTable } from './ApplicationsTable.hooks'
import { styles } from './ApplicationsTable.styles'

export function ApplicationsTable({ reqId }: { reqId: string }) {
  const {
    applications,
    page,
    total,
    hasPrevious,
    hasNext,
    goPrevious,
    goNext,
    isLoading,
    isNotFound,
    isError,
    errorMessage,
  } = useApplicationsTable(reqId)

  if (isLoading) return <p style={styles.message}>Loading applications…</p>
  if (isNotFound) return <p style={styles.message}>Not found</p>
  if (isError) {
    return (
      <p role="alert" style={styles.error}>
        Could not load applications: {errorMessage}
      </p>
    )
  }

  return (
    <div style={styles.container}>
      {applications.length === 0 ? (
        <p style={styles.message}>No applications.</p>
      ) : (
        <div style={styles.wrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Application</th>
                <th style={styles.th}>Candidate</th>
                <th style={styles.th}>Current stage</th>
                <th style={styles.th}>Applied at</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.applicationId}>
                  <td style={styles.td}>{application.applicationId}</td>
                  <td style={styles.td}>{application.candidateName}</td>
                  <td style={styles.td}>{application.currentStage}</td>
                  <td style={styles.td}>{application.appliedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div style={styles.pager}>
        <button type="button" style={styles.button} onClick={goPrevious} disabled={!hasPrevious}>
          Previous
        </button>
        <span>
          Page {page} · {total} applications
        </span>
        <button type="button" style={styles.button} onClick={goNext} disabled={!hasNext}>
          Next
        </button>
      </div>
    </div>
  )
}
