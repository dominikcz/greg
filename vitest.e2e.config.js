// Vitest config for slow end-to-end tests (`npm run test:e2e`): they start Vite and a
// headless browser, so they are excluded from the default `npm test`.
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['src/**/*.e2e.test.js'],
        // Their servers share the cache of Vite, and would rebuild it under each other.
        fileParallelism: false,
        testTimeout: 300000,
        hookTimeout: 300000,
    },
});
