// Phố Geisha: thẻ đổi nét mặt khi được thích, nhận quà, và nghi thức chấm điểm cuối vòng.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

const ART = [1, 0, 1, 0, 1, 1, 1]; // cô nào đã có tranh "được thích"
const myTurn = (page, step) => page.waitForFunction((s) => HKUI.state() && !HKUI.busy() && HKUI.state().cur === 0 && HKUI.state().step === s, step, { timeout: 60000 });
async function open(page, q) {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html' + (q || ''));
  await page.locator('.lby-go').click();
  await myTurn(page, 'draw');
  return errors;
}
// còn đúng một nước: bạn hạ lá Mặt nạ làm Bí mật là hết vòng. fav: ai đang được ủng hộ trước khi chấm
const lastMove = (page, fav, board) => page.evaluate(([fav, board]) => {
  Object.assign(HKUI.state(), { cur: 0, step: 'act', round: 2, deck: [], turns: [3, 4], hands: [[6], []], secret: [-1, 4], trade: [[0, 1], [2, 3]], pend: null, board,
    used: [[false, true, true, true], [true, true, true, true]] });
  HKUI.redraw(fav);
}, [fav, board]);
const playSecret = async (page) => {
  await page.locator('.abtn[data-a="0"]').click();
  await page.locator('.hc').first().click();
  await page.locator('[data-do="ok"]').click();
};
const BOARD = [[2, 1, 1, 2, 0, 1, 2], [0, 1, 1, 1, 1, 1, 2]], FAV = [1, 0, -1, 1, -1, 0, -1];
const left = (page) => page.evaluate(() => document.querySelectorAll('.fx-orb,.fx-plus,.j-score,#table[data-show]').length);

test('Thẻ Geisha: thích bạn thì cười, nghiêng về máy thì không; ảnh nào cũng tải được', async ({ page }) => {
  const errors = await open(page, '?fast');
  for (const fav of [[0, 0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1], [-1, -1, -1, -1, -1, -1, -1], [0, 1, -1, 0, 1, -1, 0]]) {
    const r = await page.evaluate(async (fav) => {
      HKUI.redraw(fav);
      await Promise.all([...document.querySelectorAll('#board .gcard img')].map((i) => i.decode()));
      return [...document.querySelectorAll('#board .gcard')].map((g) => {
        const f = g.querySelector('.g-fav');
        return { me: g.classList.contains('charmed'), opp: g.classList.contains('rival'), art: +!!f, smile: f ? +getComputedStyle(f).opacity : null };
      });
    }, fav);
    r.forEach((g, t) => expect(g, 'Geisha ' + t + ', dấu ' + fav[t]).toEqual({ me: fav[t] === 0, opp: fav[t] === 1, art: ART[t], smile: ART[t] ? +(fav[t] === 0) : null }));
  }
  // hình phóng to và hộp chi tiết giữ đúng nét mặt đang có trên bàn
  await page.locator('#board .gcard[data-g="6"]').hover();
  await expect(page.locator('.zoomcard .gcard.charmed .g-fav')).toHaveCount(1);
  await page.locator('#board .gcard[data-g="4"]').hover();
  await expect(page.locator('.zoomcard .gcard.rival')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Nhận quà: chữ +1, +2 đúng bên, vẽ lại bàn không cắt ngang, xong thì tự gỡ', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => {
    window.plus = new Set();
    new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((e) => { if (e.classList && e.classList.contains('fx-plus')) window.plus.add(e.className.split(' ')[1] + e.textContent); }))).observe(document.querySelector('#fx'), { childList: true });
    Object.assign(HKUI.state(), { cur: 1, step: 'respond', turns: [2, 3], pend: { by: 1, kind: 'gift', cards: [6, 5, 5] } });
    HKUI.redraw();
  });
  await page.locator('[data-ch="0"]').click();
  await page.locator('.fx-plus').first().waitFor();
  // bàn vừa vẽ lại (tới lượt mới) mà thẻ vẫn đang nảy
  expect(await page.evaluate(() => { HKUI.redraw(); return document.querySelector('#board .gcard[data-g="6"]').getAnimations().length; })).toBeGreaterThan(0);
  expect((await page.evaluate(() => [...window.plus])).sort()).toEqual(['me+1', 'opp+2']);
  await expect(page.locator('.fx-plus')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Chấm điểm: tỷ số, lời báo và số trên bảng tên đúng từng cột; nút Kết quả không lộ trước ai thắng', async ({ page }) => {
  const errors = await open(page);
  await lastMove(page, FAV, BOARD);
  await playSecret(page);
  await page.waitForFunction(() => document.querySelector('#table').dataset.show === 'spot', null, { timeout: 20000 });
  await expect(page.locator('#bResult')).toBeHidden();
  await page.waitForFunction(() => document.querySelectorAll('.j-score').length === 7, null, { timeout: 30000 });
  await expect(page.locator('#bResult')).toBeHidden();
  // tính tay: Bí mật của bạn là Mặt nạ (6), của máy là Sáo trúc (4)
  expect(await page.evaluate(() => [...document.querySelectorAll('.j-score')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()))).toEqual(
    ['2–0 Đổi chủ!', '1–1 Hòa · Giữ', '1–1 Hòa', '2–1 Đổi chủ!', '0–2', '1–1 Hòa · Giữ', '3–2']);
  // tỷ số không che mặt (nửa trên thẻ) và không che tên
  const hid = await page.evaluate(() => [...document.querySelectorAll('#board .col')].filter((c) => {
    const j = c.querySelector('.j-score').getBoundingClientRect(), g = c.querySelector('.gcard').getBoundingClientRect(), n = c.querySelector('.g-nm b').getBoundingClientRect();
    return j.top < g.top + g.height * 0.5 || j.bottom > n.top + 3;
  }).length);
  expect(hid).toBe(0);
  await expect(page.locator('#meZone .info.champ')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('#meZone .prog')).toContainText('5/4 Geisha');
  await expect(page.locator('#meZone .prog')).toContainText('16/11');
  await expect(page.locator('#oppZone .prog')).toContainText('1/4 Geisha');
  await expect(page.locator('#oppZone .prog')).toContainText('3/11');
  await expect(page.locator('#ov .win-t')).toHaveText('Bạn thắng!');
  await expect(page.locator('#bResult')).toBeVisible();
  expect(await left(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('Bỏ ván giữa lúc chấm điểm: không sót chữ bay, ván mới sạch dấu', async ({ page }) => {
  const errors = await open(page);
  await lastMove(page, FAV, BOARD);
  await playSecret(page);
  await page.waitForFunction(() => document.querySelectorAll('.j-score').length === 4, null, { timeout: 30000 });
  await page.evaluate(() => HKUI.newGame());
  expect(await left(page)).toBe(0);
  await page.waitForTimeout(2500); // các hẹn giờ của ván cũ có chạy nốt thì cũng không được đụng vào ván mới
  expect(await page.evaluate(() => [HKUI.state().round, document.querySelectorAll('.charmed,.rival,.fav.me,.fav.opp').length, document.querySelector('#ov').hidden])).toEqual([1, 0, true]);
  expect(errors).toEqual([]);
});

test('Giảm chuyển động: nét mặt vẫn đổi nhưng không có gì bay hay thở; vòng sau giữ dấu ♥', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page);
  await lastMove(page, [-1, -1, -1, -1, -1, -1, -1], [[1, 0, 1, 0, 0, 1, 0], [0, 0, 1, 1, 0, 1, 0]]);
  await page.evaluate(() => { window.flew = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((e) => { if (/fx-(orb|plus|ring|petal|heart|spark)/.test(e.className)) window.flew++; }))).observe(document.body, { childList: true, subtree: true }); });
  await playSecret(page);
  await page.locator('#ov [data-act="next"]').click({ timeout: 30000 });
  await page.waitForFunction(() => HKUI.state().round === 3);
  expect(await page.evaluate(() => [...document.querySelectorAll('#board .gcard')].map((g) => (g.classList.contains('charmed') ? 0 : g.classList.contains('rival') ? 1 : -1)))).toEqual([0, -1, -1, 1, 1, -1, 0]);
  expect(await page.evaluate(() => [window.flew, document.querySelectorAll('#board .g-art').length && [...document.querySelectorAll('#board .g-art')].reduce((n, e) => n + e.getAnimations().length, 0)])).toEqual([0, 0]);
  expect(errors).toEqual([]);
});
