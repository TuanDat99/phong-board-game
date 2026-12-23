// Trang chủ mở được cả 4 game trong khung, và báo lỗi rõ ràng khi file game không tải được.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

test('Trang chủ mở từng game', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('index.html');
  await expect(page.locator('#grid article')).toHaveCount(4);
  for (const id of ['ttr', 'loveletter', 'geisha', 'saigon']) {
    // game đầu mở từ tấm tranh ở trang chủ, các game sau chuyển bằng thanh trên
    await page.locator((id === 'ttr' ? '#grid' : '#tabs') + ' button[data-go="' + id + '"]').first().click();
    const frame = page.frameLocator('#v-' + id + ' iframe');
    await expect(frame.locator('.lby-go')).toBeVisible({ timeout: 20000 });
  }
  expect(errors).toEqual([]);
});

test('Thiếu file game thì màn chờ báo cách chạy', async ({ page }) => {
  await page.route('**/games/ttr/engine.js', (r) => r.abort());
  await page.goto('games/ttr/index.html');
  await expect(page.locator('#boot')).toContainText('start.cmd');
});
