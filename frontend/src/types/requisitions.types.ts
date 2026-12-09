// Mirrors backend/src/model/requisitions.model.ts. Shapes only — no logic.
export type Stage = 'Applied' | 'Screen' | 'Interview' | 'Offer' | 'Hired' | 'Rejected' | 'Withdrawn'

export type StageCounts = {
  applied: number
  screen: number
  interview: number
  offer: number
  hired: number
  rejected: number
  withdrawn: number
}

export type RequisitionSummary = {
  reqId: string
  title: string
  department: string
  status: string
  stageCounts: StageCounts
}

export type RequisitionsResponse = {
  items: RequisitionSummary[]
}

export type ApplicationListItem = {
  applicationId: string
  candidateId: string
  candidateName: string
  reqId: string
  requisitionTitle: string
  currentStage: Stage
  appliedAt: string
}

export type ApplicationsResponse = {
  items: ApplicationListItem[]
  page: number
  pageSize: number
  total: number
}
