import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __DRAFTS__: 'false' },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
