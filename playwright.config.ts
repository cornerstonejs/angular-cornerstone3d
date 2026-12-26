import { defineConfig } from '@playwright/test';

// Tests the production build under a sub path, where a missing worker or codec file shows first.
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4202/subpath/' },
  webServer: {
    command: 'npm run preview:subpath',
    url: 'http://localhost:4202/subpath/',
    timeout: 120_000,
  },
});
