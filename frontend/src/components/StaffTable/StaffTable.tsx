import { Link } from 'react-router-dom'

import type { UserRole } from '@/types/auth.types'

import { useStaffTable } from './StaffTable.hooks'
import { styles } from './StaffTable.styles'

export function StaffTable({ role }: { role: UserRole }) {
  const { staff, roleLabel, isLoading, isError, errorMessage } = useStaffTable(role)

  if (isLoading) return <p style={styles.message}>Loading…</p>
  if (isError) {
    return (
      <p role="alert" style={styles.error}>
        Could not load people: {errorMessage}
      </p>
    )
  }
  if (staff.length === 0) return <p style={styles.message}>No one to show.</p>

  return (
    <div style={styles.wrapper}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Name</th>
            <th style={styles.th}>Role</th>
            <th style={styles.th}>Department</th>
          </tr>
        </thead>
        <tbody>
          {staff.map((member) => (
            <tr key={member.userId}>
              <td style={styles.td}>
                <Link to={`/staff/${encodeURIComponent(member.userId)}`} style={styles.link}>
                  {member.name}
                </Link>
              </td>
              <td style={styles.td}>{roleLabel}</td>
              <td style={styles.td}>{member.department ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
