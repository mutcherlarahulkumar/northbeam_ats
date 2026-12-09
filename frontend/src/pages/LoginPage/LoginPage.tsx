import { useLoginPage } from './LoginPage.hooks'
import { styles } from './LoginPage.styles'

export function LoginPage() {
  const { email, password, onEmailChange, onPasswordChange, onSubmit, isSubmitting, errorMessage } = useLoginPage()

  return (
    <main style={styles.page}>
      <form style={styles.form} onSubmit={onSubmit}>
        <h1 style={styles.title}>Sign in to Northbeam ATS</h1>
        <label style={styles.field}>
          Email
          <input
            style={styles.input}
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
          />
        </label>
        <label style={styles.field}>
          Password
          <input
            style={styles.input}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
          />
        </label>
        {errorMessage && (
          <p role="alert" style={styles.error}>
            {errorMessage}
          </p>
        )}
        <button type="submit" style={styles.button} disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
