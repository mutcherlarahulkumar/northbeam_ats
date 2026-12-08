import { Link } from 'react-router-dom'

import { useAppHeader } from './AppHeader.hooks'
import { styles } from './AppHeader.styles'

export function AppHeader() {
  const { userName, logout } = useAppHeader()

  return (
    <header style={styles.header}>
      <Link to="/" style={styles.brand}>
        Northbeam ATS
      </Link>
      <div style={styles.user}>
        <span>{userName}</span>
        <button type="button" style={styles.button} onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  )
}
