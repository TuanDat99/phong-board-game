// Chơi được khi không có mạng, và hiệu ứng không để lại rác, không cản tay người chơi.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { prepare } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..');
const GAMES = [['ttr', (() => window.__ttrBot(2, 'easy'))], ['loveletter', (() => window.__llBot(3, 'easy'))], ['geisha', (() => window.__hkBot('easy'))], ['saigon', (() => window.__sgBot({ n: 3, level: 'easy' }))]];

test('Mã nguồn không trỏ ra mạng để tải gì', () => {
  const bad = [], walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => {
    const p = path.join(d, f.name);
    if (f.isDirectory()) return walk(p);
    if (!/\.(js|css|html)$/.test(f.name)) return;
    // chỉ những chỗ làm trình duyệt tải về: url(), src/href, import, fetch
    const m = fs.readFileSync(p, 'utf8').match(/(url\(\s*['"]?|\b(src|href)\s*=\s*['"]|@import\s+['"]?|\bimport\s*\(?\s*['"]|fetch\(\s*['"])(https?:)?\/\/[^'")\s]+/g);
    if (m) bad.push(path.relative(ROOT, p) + ': ' + m.join(', '));
  });
  ['hub', 'games', 'shared', 'assets/fonts'].forEach((d) => walk(path.join(ROOT, d)));
  expect(bad).toEqual([]);
  expect(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')).not.toMatch(/(src|href)\s*=\s*['"](https?:)?\/\//);
});

for (const [id, bot] of GAMES) {
  test('Chặn mạng ngoài vẫn chơi hết ván: ' + id, async ({ page, baseURL }) => {
    const errors = await prepare(page), outside = [];
    await page.route((u) => /^http/.test(u.href) && !u.href.startsWith(baseURL), (r) => { outside.push(r.request().url()); return r.abort(); });
    await page.goto('games/' + id + '/index.html?fast');
    const r = await page.evaluate(bot);
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true });
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
    // tắt hoạt ảnh thì không có lớp hiệu ứng nào
    expect(await page.locator('.amb, .fx-riffle, #aim').count()).toBe(0);
  });

  if (id === 'saigon') continue; // mặt bàn gỗ đứng yên, không có lớp không khí; hiệu ứng riêng soát ở saigon.spec.js
  test('Lớp không khí không chặn chuột và tôn trọng "giảm chuyển động": ' + id, async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/' + id + '/index.html');
    await page.locator('.lby-go').click();
    const amb = page.locator('.amb');
    await expect(amb).toHaveCount(1);
    await expect(amb).toHaveAttribute('aria-hidden', 'true');
    expect(await amb.evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
    // hiệu ứng xáo bài tự dọn sau khi chia
    await expect(page.locator('.fx-riffle')).toHaveCount(0);
    await page.evaluate(() => Common.setPlaying(false));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.locator('.lby-go').click();
    await page.waitForTimeout(600);
    await expect(amb).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('Phố Geisha: dùng hành động thì có dấu son, bỏ chọn thì hết báo trước', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html');
  await page.locator('.lby-go').click();
  await page.waitForFunction(() => HKUI.state() && !HKUI.busy() && HKUI.state().cur === 0 && HKUI.state().step === 'draw', null, { timeout: 40000 });
  await page.locator('#deck').click();
  await page.waitForFunction(() => !HKUI.busy());
  await page.locator('.abtn[data-a="0"]').click();
  await page.locator('.hc').first().click();
  await page.locator('[data-do="ok"]').click();
  await expect(page.locator('.abtn[data-a="0"] .hanko')).toHaveCount(1);
  await expect(page.locator('.stack[data-plus]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
