// Chơi trọn ván qua giao diện thật cho từng game và từng số người chơi (?fast tắt hoạt ảnh).
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

for (const n of [2, 3, 5]) {
  test('Tàu Xuyên Âu ' + n + ' người: chơi hết ván', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/ttr/index.html?fast');
    const r = await page.evaluate(([n]) => window.__ttrBot(n, 'medium'), [n]);
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, n: n });
    expect(errors).toEqual([]);
  });
}

for (const n of [2, 3, 4]) {
  test('Thư Tình Hoàng Cung ' + n + ' người: chơi hết ván', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/loveletter/index.html?fast');
    const r = await page.evaluate(([n]) => window.__llBot(n, 'medium'), [n]);
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, n: n });
    expect(errors).toEqual([]);
  });
}

test('Phố Geisha: chơi hết ván', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html?fast');
  const r = await page.evaluate(() => window.__hkBot('medium'));
  expect(r, JSON.stringify(r)).toMatchObject({ ok: true });
  expect(errors).toEqual([]);
});

// chạy với hoạt ảnh thật vài lượt để bắt lỗi chỉ xảy ra khi có hoạt ảnh
test('Tàu Xuyên Âu 2 người: có hoạt ảnh, 90 giây đầu không kẹt', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html');
  const r = await page.evaluate(() => window.__ttrBot(2, 'easy', { ms: 90000 }));
  expect(r.stuck && r.why !== 'hết giờ', JSON.stringify(r)).toBeFalsy();
  expect(errors).toEqual([]);
});
test('Thư Tình Hoàng Cung 2 người: có hoạt ảnh, 2 vòng không kẹt', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/loveletter/index.html');
  const r = await page.evaluate(() => window.__llBot(2, 'easy', { rounds: 2, ms: 200000 }));
  expect(r.stuck && r.why !== 'hết giờ', JSON.stringify(r)).toBeFalsy();
  expect(errors).toEqual([]);
});
