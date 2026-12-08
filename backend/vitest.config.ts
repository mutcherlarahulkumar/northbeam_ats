import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgres://northbeam:northbeam@localhost:5432/northbeam_test',
      JWT_SECRET: 'test-secret-at-least-32-characters-long',
    },
  },
});
