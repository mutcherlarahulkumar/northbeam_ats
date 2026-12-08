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
