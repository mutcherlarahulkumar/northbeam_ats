import { Link } from 'react-router-dom'

import { StageChip } from '@/components/StageChip'
import { StageFilter } from '@/components/StageFilter'

import { useCandidatesTable } from './CandidatesTable.hooks'
import { styles } from './CandidatesTable.styles'

export function CandidatesTable() {
  const {
    candidates,
    total,
    page,
    search,
    stage,
    onSearchChange,
    onStageChange,
    hasPrevious,
    hasNext,
    goPrevious,
    goNext,
    isLoading,
    isError,
    errorMessage,
  } = useCandidatesTable()

  return (
    <div style={styles.container}>
      <div style={styles.toolbar}>
        <input
          style={styles.input}
          type="search"
          placeholder="Search by name"
          aria-label="Search candidates by name"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <StageFilter value={stage} onChange={onStageChange} />
      </div>
      {isLoading && <p style={styles.message}>Loading candidates…</p>}
      {isError && (
        <p role="alert" style={styles.error}>
          Could not load candidates: {errorMessage}
        </p>
      )}
      {!isLoading && !isError && candidates.length === 0 && <p style={styles.message}>No candidates.</p>}
      {candidates.length > 0 && (
        <div style={styles.wrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Candidate</th>
                <th style={styles.thNumber}>Applications</th>
                <th style={styles.th}>Current stages</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate) => (
                <tr key={candidate.candidateId}>
                  <td style={styles.td}>
                    <Link to={`/candidates/${encodeURIComponent(candidate.candidateId)}`} style={styles.link}>
                      {candidate.name}
                    </Link>
                  </td>
                  <td style={styles.tdNumber}>{candidate.applicationCount}</td>
                  <td style={styles.td}>
                    <span style={styles.chips}>
                      {candidate.currentStages.map((s) => (
                        <StageChip key={s} stage={s} />
                      ))}
                    </span>
                  </td>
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
          Page {page} · {total ?? '…'} people
        </span>
        <button type="button" style={styles.button} onClick={goNext} disabled={!hasNext}>
          Next
        </button>
      </div>
    </div>
  )
}
