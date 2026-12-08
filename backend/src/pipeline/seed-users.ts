import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { closePool, ownerPool, withTransaction } from '../db/db.js';
import { logger } from '../utils/logger.js';

const API_ROLE = 'northbeam_api';
const BCRYPT_COST = 10;

/**
 * Demo accounts: every user in gold.dim_user gets a bcrypt hash of DEMO_PASSWORD (own salt per user).
 * Also sets the northbeam_api role's password from API_DATABASE_URL, so the API can connect and no password is
 * written into a migration. Runs as the owner. Safe to rerun.
 */
export async function seedUsers(): Promise<number> {
  const password = env.DEMO_PASSWORD;
  if (!password) throw new Error('DEMO_PASSWORD is not set');

  const apiUrl = new URL(env.API_DATABASE_URL);
  if (decodeURIComponent(apiUrl.username) !== API_ROLE) {
    throw new Error(`API_DATABASE_URL must connect as ${API_ROLE}`);
  }
  const apiPassword = decodeURIComponent(apiUrl.password);
  if (!apiPassword) throw new Error('API_DATABASE_URL has no password');

  return withTransaction(async (client) => {
    // ALTER ROLE cannot take bind parameters; escapeLiteral is the driver's safe quoting for a literal.
    await client.query(`ALTER ROLE ${API_ROLE} PASSWORD ${client.escapeLiteral(apiPassword)}`);

    const { rows: users } = await client.query<{ user_id: string }>('SELECT user_id FROM gold.dim_user ORDER BY user_id');
    for (const { user_id } of users) {
      const hash = await bcrypt.hash(password, BCRYPT_COST);
      await client.query(
        `INSERT INTO app.user_credentials (user_id, password_hash) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
        [user_id, hash],
      );
    }
    await client.query('DELETE FROM app.user_credentials WHERE user_id NOT IN (SELECT user_id FROM gold.dim_user)');
    logger.info({ users: users.length }, 'Seeded demo user credentials');
    return users.length;
  }, ownerPool);
}

// `npm run seed:users` runs this file directly; tests import seedUsers() instead.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    await seedUsers();
  } catch (err) {
    const { name, code } = err as { name?: string; code?: string };
    logger.error({ errorName: name, errorCode: code }, 'Seeding users failed');
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}
