import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, fullyParallel: true, workers: 3, reporter: 'list',
  use: { baseURL: 'http://localhost:4174', actionTimeout: 6_000, viewport: { width: 360, height: 800 } },
  webServer: { command: 'npx vite build --mode uji --outDir dist-uji && npx vite preview --outDir dist-uji --port 4174 --strictPort', port: 4174, reuseExistingServer: false },
});
