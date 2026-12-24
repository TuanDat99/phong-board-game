// Bố cục trên máy tính và điện thoại: bàn 3D của Tàu Xuyên Âu phải bấm trúng thành phố, các game vào được bàn chơi.
const { test, expect } = require('@playwright/test');
const { prepare, youFirst } = require('./helpers');

test('Tàu Xuyên Âu: bàn 3D và phẳng đều bấm trúng thành phố', async ({ page }, info) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await page.locator('.lby-go').click();
  await page.locator('#sheet [data-k]').nth(0).click();
  await page.locator('#sheet [data-k]').nth(1).click();
  await page.locator('#keep').click();
  for (const mode of ['3d', 'flat']) {
    const d3 = await page.evaluate(() => document.body.classList.contains('d3'));
    if ((mode === '3d') !== d3) await page.locator('#b3d').click();
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
      const box = document.querySelector('#boardWrap').getBoundingClientRect();
      let seen = 0, hit = 0, maxOff = 0;
      Object.keys(TTR.CITIES).forEach((id) => {
        const c = TTR.CITIES[id], p = TTRUI.toScreen(c.x, c.y);
        if (p.x < box.left + 20 || p.x > box.right - 20 || p.y < box.top + 20 || p.y > box.bottom - 20) return;
        seen++;
        const g = document.elementFromPoint(p.x, p.y);
        if (g && g.closest('.city') && g.closest('.city').dataset.c === id) hit++;
        const top = document.querySelectorAll('[data-c="' + id + '"] circle[stroke]')[0].getBoundingClientRect();
        maxOff = Math.max(maxOff, Math.hypot(top.left + top.width / 2 - p.x, top.top + top.height / 2 - p.y));
      });
      return { seen, hit, maxOff };
    });
    expect(r.seen).toBeGreaterThan(10);
    expect(r.hit, mode + ' ' + JSON.stringify(r)).toBe(r.seen);
    expect(r.maxOff).toBeLessThan(2);
  }
  await page.locator('#b3d').click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath('ttr-3d.png') });
  expect(errors).toEqual([]);
});

for (const g of ['loveletter', 'geisha']) {
  test(g + ': vào được bàn chơi, không tràn ngang và tải đủ ảnh', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/' + g + '/index.html?fast');
    await page.locator('.lby-go').click();
    await expect(page.locator('#deck')).toBeVisible();
    const check = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      broken: [...document.querySelectorAll('img')].filter((im) => !im.complete || im.naturalWidth === 0).map((im) => im.getAttribute('src'))
    }));
    expect(check.overflow, g + ' bị tràn ngang').toBeLessThanOrEqual(2);
    expect(check.broken, g + ' có ảnh lỗi').toEqual([]);
    expect(errors).toEqual([]);
  });
}

// bốn lá bài từng rớt thành hai hàng, đẩy nút Vòng tiếp theo ra khỏi màn hình
test('Thư Tình: hết vòng thì nút Vòng tiếp theo nằm trong màn hình laptop, 2 đến 4 người', async ({ page }) => {
  const errors = await prepare(page);
  for (const n of [2, 3, 4]) {
    await page.goto('games/loveletter/index.html?fast' + (n === 3 ? '&lang=en' : ''));
    await page.locator('.lby [data-g="n"] [data-v="' + n + '"]').click();
    await youFirst(page);
    await page.locator('.lby-go').click();
    await page.waitForFunction(() => !LLUI.busy() && LLUI.state() && LLUI.state().cur === 0, null, { timeout: 15000 });
    await page.evaluate(() => {
      const S = LLUI.state(), all = (x) => S.hands.map(() => x);
      S.phase = 'play'; S.cur = 0; S.drawn = true; S.out = all(false); S.protect = all(false);
      S.hands = S.hands.map((_, i) => i ? [i + 1] : [4, 8]); S.discards = S.hands.map(() => []); S.deck = [];
      LLUI.redraw();
    });
    await page.locator('.hc[data-i="0"]').click();
    await page.locator('#bar [data-pl]').click();
    const next = page.locator('#ov [data-act="next"]');
    await expect(next).toBeVisible();
    for (const [w, h] of [[1366, 768], [1366, 640], [1280, 600], [1024, 700]]) {
      await page.setViewportSize({ width: w, height: h });
      const r = await page.evaluate(() => {
        const b = document.querySelector('#ov [data-act="next"]').getBoundingClientRect(), box = document.querySelector('.ov-box');
        return { button: b.bottom <= innerHeight, hidden: box.scrollHeight - box.clientHeight };
      });
      expect(r.button, n + ' người, ' + w + '×' + h + ', phần bị khuất ' + r.hidden).toBe(true);
      expect(r.hidden, n + ' người, ' + w + '×' + h).toBeLessThanOrEqual(2);
    }
  }
  expect(errors).toEqual([]);
});
