import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  // Owner role: migrations, the pipeline and seeding. Bypasses row-level security; never used to serve a request.
  DATABASE_URL: z.string().url(),
  // northbeam_api role: what the API connects as. Row-level security applies to it.
  API_DATABASE_URL: z.string().url(),
  // Password given to every seeded demo user (npm run seed:users). Only the seed script needs it.
  DEMO_PASSWORD: z.string().min(8).optional(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // The logger depends on env, so this is the one place console is used.
  console.error('Invalid environment configuration:', z.treeifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
