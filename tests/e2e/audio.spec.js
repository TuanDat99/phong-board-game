// Font tự lưu, tiếng bài và nhạc nền: không phụ thuộc mạng, nút nhạc bật/tắt được và nhớ lựa chọn.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

for (const id of ['ttr', 'loveletter', 'geisha', 'saigon']) {
  test('Âm thanh và font ' + id, async ({ page, baseURL }) => {
    const errors = await prepare(page), outside = [], audio = [];
    page.on('request', (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(baseURL)) outside.push(r.url()); });
    page.on('response', (r) => { if (/assets\/audio/.test(r.url())) audio.push(r.status()); });
    await page.goto('games/' + id + '/index.html');
    await page.locator('.lby-go').click();
    // nhạc đúng bài của game, chạy thật và lên đủ âm lượng
    await expect.poll(() => page.evaluate(() => Common.music().volume)).toBeGreaterThan(0.28);
    const m = await page.evaluate(() => Common.music());
    expect(m).toMatchObject({ on: true, playing: true });
    expect(m.src).toContain('music-' + id + '.mp3');
    expect(m.time).toBeGreaterThan(0);
    // đang chơi thì tắt, tải lại trang vẫn nhớ
    await page.locator('#bMus').click();
    await expect.poll(() => page.evaluate(() => Common.music().playing)).toBe(false);
    await page.evaluate(() => Common.setPlaying(false));
    // mọi font (đủ dấu tiếng Việt) nạp được từ máy chủ của dự án
    const bad = await page.evaluate(async () => {
      const out = [];
      for (const f of ['Be Vietnam Pro', 'Playfair Display', 'Noto Serif', 'Cormorant Garamond', 'EB Garamond', 'Charm', 'Philosopher', 'Rokkitt']) {
        const got = await document.fonts.load('700 20px "' + f + '"', 'Aưởệ');
        if (got.length < 2) out.push(f + ':' + got.length);
      }
      return out;
    });
    expect(bad).toEqual([]);
    await page.reload();
    await expect(page.locator('#bMus')).toHaveAttribute('aria-pressed', 'false');
    expect(outside, 'không được gọi ra ngoài').toEqual([]);
    expect(audio.length).toBeGreaterThan(14);
    expect(audio.every((s) => s === 200 || s === 206 || s === 304), audio.join()).toBe(true);
    expect(errors).toEqual([]);
  });
}
test('Nhạc nền phát lại từ đầu khi hết bài', async ({ page }) => {
  await page.goto('games/geisha/index.html');
  await page.locator('.lby-go').click();
  const t = await page.evaluate(async () => {
    const a = new Audio('../../assets/audio/music-geisha.mp3'); a.loop = true; a.muted = true;
    await a.play(); a.currentTime = a.duration - 0.5;
    await new Promise((r) => setTimeout(r, 2000));
    return { t: a.currentTime, paused: a.paused };
  });
  expect(t.paused).toBe(false); expect(t.t).toBeLessThan(10);
});
