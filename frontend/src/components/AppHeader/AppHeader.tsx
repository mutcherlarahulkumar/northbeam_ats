import { Link, NavLink } from 'react-router-dom'

import { useAppHeader } from './AppHeader.hooks'
import { styles } from './AppHeader.styles'

export function AppHeader() {
  const { userName, logout } = useAppHeader()

  return (
    <header style={styles.header}>
      <nav style={styles.nav}>
        <Link to="/" style={styles.brand}>
          Northbeam ATS
        </Link>
        <NavLink to="/" end style={({ isActive }) => styles.navLink(isActive)}>
          Dashboard
        </NavLink>
        <NavLink to="/people" style={({ isActive }) => styles.navLink(isActive)}>
          People
        </NavLink>
      </nav>
      <div style={styles.user}>
        <span>{userName}</span>
        <button type="button" style={styles.button} onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  )
}
