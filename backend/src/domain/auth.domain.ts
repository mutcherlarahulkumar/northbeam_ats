import { query, withUserContext } from '../db/db.js';
import type { PublicUser } from '../model/auth.model.js';

export type UserWithPasswordHash = PublicUser & { passwordHash: string };

/**
 * Login lookup by email. It runs before anyone is authenticated, so it cannot run in a user context; it reads only
 * gold.dim_user (no row-level security) and app.user_credentials, on the API role.
 * Returns null unless exactly one user has this email.
 */
export async function findUserWithPasswordHashByEmail(email: string): Promise<UserWithPasswordHash | null> {
  const rows = await query<UserWithPasswordHash>(
    `SELECT u.user_id AS id, u.name, u.role, c.password_hash AS "passwordHash"
     FROM gold.dim_user u
     JOIN app.user_credentials c ON c.user_id = u.user_id
     WHERE lower(u.email) = lower($1)
     LIMIT 2`,
    [email],
  );
  return rows.length === 1 ? rows[0]! : null;
}

/** The signed-in user's own profile, read in their user context. */
export async function findUserById(userId: string): Promise<PublicUser | null> {
  return withUserContext(userId, async (client) => {
    const { rows } = await client.query<PublicUser>(
      'SELECT user_id AS id, name, role FROM gold.dim_user WHERE user_id = $1',
      [userId],
    );
    return rows[0] ?? null;
  });
}
