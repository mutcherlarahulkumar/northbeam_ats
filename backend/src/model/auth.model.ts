import { z } from 'zod';

export const userRoleSchema = z.enum(['admin', 'recruiter', 'hiring_manager']);
export type UserRole = z.infer<typeof userRoleSchema>;

/** Claims carried in the access token. `sub` is the user id. */
export const authTokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: userRoleSchema,
});
export type AuthTokenPayload = z.infer<typeof authTokenPayloadSchema>;

/** The authenticated user as seen by handlers (res.locals.user). */
export type AuthUser = {
  id: string;
  role: UserRole;
};

/** POST /api/auth/login body. */
export const loginBodySchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});
export type LoginBody = z.infer<typeof loginBodySchema>;

/** The user as the API returns it: no email, no surrogate keys. */
export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: userRoleSchema,
});
export type PublicUser = z.infer<typeof publicUserSchema>;

/** POST /api/auth/login response. */
export const loginResponseSchema = z.object({
  token: z.string(),
  user: publicUserSchema,
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;
