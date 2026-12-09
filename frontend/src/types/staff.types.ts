// Mirrors backend/src/model/staff.model.ts. Shapes only — no logic.
import type { UserRole } from './auth.types'
import type { RequisitionSummary } from './requisitions.types'

export type StaffMember = {
  userId: string
  name: string
  role: UserRole
  department: string | null
}

export type StaffListResponse = {
  items: StaffMember[]
}

export type StaffProfile = {
  user: StaffMember
  requisitions: RequisitionSummary[]
}
