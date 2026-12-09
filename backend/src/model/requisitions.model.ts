import { z } from 'zod';

export const stageSchema = z.enum(['Applied', 'Screen', 'Interview', 'Offer', 'Hired', 'Rejected', 'Withdrawn']);
export type Stage = z.infer<typeof stageSchema>;

/** GET /api/requisitions takes no query parameters; anything sent is dropped, so it cannot change the result. */
export const requisitionsQuerySchema = z.object({});

/** Applications per current stage on one requisition. */
export const stageCountsSchema = z.object({
  applied: z.number().int(),
  screen: z.number().int(),
  interview: z.number().int(),
  offer: z.number().int(),
  hired: z.number().int(),
  rejected: z.number().int(),
  withdrawn: z.number().int(),
});
export type StageCounts = z.infer<typeof stageCountsSchema>;

export const requisitionSummarySchema = z.object({
  reqId: z.string(),
  title: z.string(),
  department: z.string(),
  status: z.string(),
  stageCounts: stageCountsSchema,
});
export type RequisitionSummary = z.infer<typeof requisitionSummarySchema>;

export const requisitionsResponseSchema = z.object({
  items: z.array(requisitionSummarySchema),
});
export type RequisitionsResponse = z.infer<typeof requisitionsResponseSchema>;

/** :reqId path parameter. */
export const requisitionParamsSchema = z.object({
  reqId: z.string().regex(/^[A-Za-z0-9-]{1,32}$/),
});
export type RequisitionParams = z.infer<typeof requisitionParamsSchema>;

export const MAX_PAGE_SIZE = 50;

/** Paged application list query (requisition and staff pages). stage narrows to applications currently at that stage. */
export const applicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(25),
  stage: stageSchema.optional(),
});
export type ApplicationsQuery = z.infer<typeof applicationsQuerySchema>;

/** One application in the list. No phone, email or surrogate keys. appliedAt is the source's local time, no zone. */
export const applicationListItemSchema = z.object({
  applicationId: z.string(),
  candidateId: z.string(),
  candidateName: z.string(),
  reqId: z.string(),
  requisitionTitle: z.string(),
  currentStage: stageSchema,
  appliedAt: z.string(),
});
export type ApplicationListItem = z.infer<typeof applicationListItemSchema>;

export const applicationsResponseSchema = z.object({
  items: z.array(applicationListItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
export type ApplicationsResponse = z.infer<typeof applicationsResponseSchema>;
