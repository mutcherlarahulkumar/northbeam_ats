// Mirrors backend/src/model/candidates.model.ts. Shapes only — no logic.
import type { Stage } from './requisitions.types'

export type CandidateListItem = {
  candidateId: string
  name: string
  applicationCount: number
  currentStages: Stage[]
}

export type CandidatesResponse = {
  items: CandidateListItem[]
  page: number
  pageSize: number
  total: number
}

export type CandidateApplication = {
  applicationId: string
  reqId: string
  requisitionTitle: string
  department: string
  currentStage: Stage
  appliedAt: string
}

export type CandidateProfile = {
  candidateId: string
  name: string
  applications: CandidateApplication[]
}
