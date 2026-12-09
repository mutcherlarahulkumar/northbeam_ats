import { z } from 'zod';
import { MAX_PAGE_SIZE, stageSchema } from './requisitions.model.js';

/** GET /api/candidates query. q matches the name; stage keeps people with an application currently at that stage. */
export const candidatesQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  stage: stageSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(25),
});
export type CandidatesQuery = z.infer<typeof candidatesQuerySchema>;

/** One person in the directory. candidateId is one of the person's candidate records, used for the profile link. */
export const candidateListItemSchema = z.object({
  candidateId: z.string(),
  name: z.string(),
  applicationCount: z.number().int(),
  currentStages: z.array(stageSchema),
});
export type CandidateListItem = z.infer<typeof candidateListItemSchema>;

export const candidatesResponseSchema = z.object({
  items: z.array(candidateListItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
export type CandidatesResponse = z.infer<typeof candidatesResponseSchema>;

export const candidateParamsSchema = z.object({
  candidateId: z.string().regex(/^[A-Za-z0-9-]{1,32}$/),
});
export type CandidateParams = z.infer<typeof candidateParamsSchema>;

export const candidateApplicationSchema = z.object({
  applicationId: z.string(),
  reqId: z.string(),
  requisitionTitle: z.string(),
  department: z.string(),
  currentStage: stageSchema,
  appliedAt: z.string(),
});
export type CandidateApplication = z.infer<typeof candidateApplicationSchema>;

/** A person's profile: only the applications the signed-in user may see. No phone, email or surrogate keys. */
export const candidateProfileSchema = z.object({
  candidateId: z.string(),
  name: z.string(),
  applications: z.array(candidateApplicationSchema),
});
export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
