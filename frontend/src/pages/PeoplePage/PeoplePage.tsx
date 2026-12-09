import { AppHeader } from '@/components/AppHeader'
import { CandidatesTable } from '@/components/CandidatesTable'
import { StaffTable } from '@/components/StaffTable'

import { usePeoplePage } from './PeoplePage.hooks'
import { styles } from './PeoplePage.styles'

export function PeoplePage() {
  const { tabs, tab, setTab } = usePeoplePage()

  return (
    <>
      <AppHeader />
      <main style={styles.main}>
        <h1 style={styles.heading}>People</h1>
        <div role="tablist" style={styles.tabs}>
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              style={styles.tab(tab === t.key)}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'candidates' ? <CandidatesTable /> : <StaffTable key={tab} role={tab} />}
      </main>
    </>
  )
}
