import { useState } from 'react'

import type { UserRole } from '@/types/auth.types'

export type PeopleTab = 'candidates' | UserRole

export const TABS: { key: PeopleTab; label: string }[] = [
  { key: 'candidates', label: 'Candidates' },
  { key: 'hiring_manager', label: 'Hiring managers' },
  { key: 'recruiter', label: 'Recruiters' },
  { key: 'admin', label: 'Admins' },
]

/** The tabs only choose which list to show; what each list contains is decided by the API for the signed-in user. */
export function usePeoplePage() {
  const [tab, setTab] = useState<PeopleTab>('candidates')
  return { tabs: TABS, tab, setTab }
}
