// Mirrors backend/src/model/auth.model.ts. Shapes only — no logic.
export type UserRole = 'admin' | 'recruiter' | 'hiring_manager'

export type PublicUser = {
  id: string
  name: string
  role: UserRole
}

export type LoginResponse = {
  token: string
  user: PublicUser
}
