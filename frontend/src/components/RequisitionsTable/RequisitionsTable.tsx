import { Link } from 'react-router-dom'

import type { RequisitionSummary } from '@/types/requisitions.types'

import { STAGE_COLUMNS, useRequisitionsTable } from './RequisitionsTable.hooks'
import { styles } from './RequisitionsTable.styles'

export function RequisitionsTable({ requisitions: given }: { requisitions?: RequisitionSummary[] }) {
  const { requisitions, isLoading, isError, errorMessage } = useRequisitionsTable(given)

  if (isLoading) return <p style={styles.message}>Loading requisitions…</p>
  if (isError) {
    return (
      <p role="alert" style={styles.error}>
        Could not load requisitions: {errorMessage}
      </p>
    )
  }
  if (requisitions.length === 0) return <p style={styles.message}>No requisitions.</p>

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Requisition</th>
            <th style={styles.th}>Title</th>
            <th style={styles.th}>Department</th>
            <th style={styles.th}>Status</th>
            {STAGE_COLUMNS.map((column) => (
              <th key={column.key} style={styles.thNumber}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {requisitions.map((requisition) => (
            <tr key={requisition.reqId}>
              <td style={styles.td}>
                <Link to={`/requisitions/${encodeURIComponent(requisition.reqId)}`} style={styles.link}>
                  {requisition.reqId}
                </Link>
              </td>
              <td style={styles.td}>{requisition.title}</td>
              <td style={styles.td}>{requisition.department}</td>
              <td style={styles.td}>{requisition.status}</td>
              {STAGE_COLUMNS.map((column) => (
                <td key={column.key} style={styles.tdNumber}>
                  {requisition.stageCounts[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
