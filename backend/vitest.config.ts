import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Database tests share one database and rebuild its tables, so test files must not run at the same time.
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://northbeam:northbeam@localhost:5432/northbeam_test',
      JWT_SECRET: 'test-secret-at-least-32-characters-long',
    },
  },
});
