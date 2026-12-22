// Test e2e chạy trên Chrome đã cài sẵn trong máy (channel: 'chrome'), không cần tải trình duyệt riêng.
// Chạy: npm run test:e2e
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 300000,
  fullyParallel: true,
  workers: 3,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8123/', channel: 'chrome', headless: true },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, testMatch: /layout\.spec/ }
  ],
  webServer: { command: 'node tools/serve.js 8123 --no-open', url: 'http://127.0.0.1:8123/index.html', reuseExistingServer: true, timeout: 20000 }
});
