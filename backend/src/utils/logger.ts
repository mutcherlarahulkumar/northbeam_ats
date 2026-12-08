import { pino } from 'pino';
import { env } from '../config/env.js';

/**
 * App-wide structured logger. JSON in production, pretty-printed in development,
 * silent in tests. Use `req.log` inside request handling so lines carry the request id.
 */
export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  base: { service: 'northbeam-api' },
  // Never write tokens or passwords to logs.
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.token'],
    censor: '[REDACTED]',
  },
  ...(env.NODE_ENV === 'development'
    ? { transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:HH:MM:ss' } } }
    : {}),
});
