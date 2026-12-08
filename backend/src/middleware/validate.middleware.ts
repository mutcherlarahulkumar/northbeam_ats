import type { RequestHandler } from 'express';
import { z } from 'zod';
import { BadRequestError } from '../utils/errors.js';

type Schemas = {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
};

/**
 * Validates req.body / req.query / req.params against zod schemas.
 * Parsed values are stored on res.locals.validated so handlers only ever see
 * typed, validated input.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    const validated: Record<string, unknown> = {};

    for (const key of ['body', 'query', 'params'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (!result.success) {
        throw new BadRequestError(`Invalid request ${key}`, z.flattenError(result.error));
      }
      validated[key] = result.data;
    }

    res.locals.validated = validated;
    next();
  };
}
