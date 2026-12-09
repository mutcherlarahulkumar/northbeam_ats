import { z } from 'zod';
import { userRoleSchema } from './auth.model.js';
import type { RequisitionSummary } from './requisitions.model.js';

/** GET /api/staff query. Unknown keys are dropped. */
export const staffQuerySchema = z.object({
  role: userRoleSchema.optional(),
});
export type StaffQuery = z.infer<typeof staffQuerySchema>;

/** A staff member as the directory shows them. No email. */
export const staffMemberSchema = z.object({
  userId: z.string(),
  name: z.string(),
  role: userRoleSchema,
  department: z.string().nullable(),
});
export type StaffMember = z.infer<typeof staffMemberSchema>;

export const staffListResponseSchema = z.object({
  items: z.array(staffMemberSchema),
});
export type StaffListResponse = z.infer<typeof staffListResponseSchema>;

export const staffParamsSchema = z.object({
  userId: z.string().regex(/^[A-Za-z0-9-]{1,32}$/),
});
export type StaffParams = z.infer<typeof staffParamsSchema>;

/** A staff member and the requisitions they own (as hiring manager or recruiter) that the signed-in user may see. */
export type StaffProfile = {
  user: StaffMember;
  requisitions: RequisitionSummary[];
};
