import { Link } from 'react-router-dom'

import type { ApplicationsScope } from '@/api/requisitions.api'
import { StageChip } from '@/components/StageChip'
import { StageFilter } from '@/components/StageFilter'

import { useApplicationsTable } from './ApplicationsTable.hooks'
import { styles } from './ApplicationsTable.styles'

type Props = {
  scope: ApplicationsScope
  /** Show the requisition column (when the list spans several requisitions). */
  showRequisition?: boolean
}

export function ApplicationsTable({ scope, showRequisition = false }: Props) {
  const {
    applications,
    page,
    total,
    stage,
    onStageChange,
    hasPrevious,
    hasNext,
    goPrevious,
    goNext,
    isLoading,
    isNotFound,
    isError,
    errorMessage,
  } = useApplicationsTable(scope)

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
      <div style={styles.toolbar}>
        <StageFilter value={stage} onChange={onStageChange} />
      </div>
      {applications.length === 0 ? (
        <p style={styles.message}>No applications.</p>
      ) : (
        <div style={styles.wrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Application</th>
                <th style={styles.th}>Candidate</th>
                {showRequisition && <th style={styles.th}>Requisition</th>}
                <th style={styles.th}>Current stage</th>
                <th style={styles.th}>Applied at</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.applicationId}>
                  <td style={styles.td}>{application.applicationId}</td>
                  <td style={styles.td}>
                    <Link to={`/candidates/${encodeURIComponent(application.candidateId)}`} style={styles.link}>
                      {application.candidateName}
                    </Link>
                  </td>
                  {showRequisition && (
                    <td style={styles.td}>
                      <Link to={`/requisitions/${encodeURIComponent(application.reqId)}`} style={styles.link}>
                        {application.reqId}
                      </Link>{' '}
                      {application.requisitionTitle}
                    </td>
                  )}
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
