// Phố Geisha: thẻ đổi nét mặt khi được thích, nhận quà, và nghi thức chấm điểm cuối vòng.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

test.setTimeout(90000);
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
  // tỷ số nằm ở mép dưới thẻ: không che tranh, không che tên, không đè trái tim
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#board .col')].filter((c) => {
    const box = (s) => c.querySelector(s).getBoundingClientRect(), j = box('.j-score'), f = box('.fav');
    return j.top < box('.gcard').bottom - 8 || j.top < box('.g-nm b').bottom - 3 || (c.querySelector('.fav.me') && f.bottom > j.top + 5);
  }).length), { timeout: 1500 }).toBe(0);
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

/* ---------- bảng kết quả ---------- */
const labels = (page) => page.evaluate(() => [...document.querySelectorAll('#ov .gstrip li')].map((e) => e.querySelector('.m-score').innerText.replace(/\s+/g, '') + ' ' + e.querySelector('.m-st').innerText + (e.classList.contains('me') ? ' ♥bạn' : e.classList.contains('opp') ? ' ♥máy' : '')));
const duel = (page) => page.evaluate(() => [...document.querySelectorAll('#ov .d-side p')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
// bảng nằm gọn trong màn hình, không phải cuộn, ảnh nào cũng tải được, chữ không tràn khỏi ô
const fits = (page) => page.evaluate(async () => {
  const b = document.querySelector('.ov-box'), r = b.getBoundingClientRect(), bad = [];
  await Promise.all([...b.querySelectorAll('img')].map((i) => i.decode().catch(() => bad.push('hỏng ảnh ' + i.src))));
  if (b.scrollHeight - b.clientHeight > 2 || r.top < 0 || r.bottom > innerHeight) bad.push('bảng tràn màn hình');
  b.querySelectorAll('.m-st,.d-side p,.m-it b,.sub,.row2 button').forEach((e) => { const p = e.parentElement.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.left < p.left - 2 || q.right > p.right + 2) bad.push('tràn ô: ' + e.innerText); });
  return bad;
});

for (const [w, h, q] of [[1366, 768, ''], [1280, 720, '?lang=en']]) {
  test('Hết vòng ở ' + w + 'x' + h + q + ': bảng đúng từng cột, xem lại bàn được, đi tiếp bằng nút trên thanh', async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const errors = await open(page, q ? q + '&fast' : '?fast');
    await lastMove(page, [-1, 1, 0, 1, -1, -1, -1], [[1, 0, 1, 2, 0, 0, 1], [1, 1, 1, 1, 1, 0, 2]]);
    await playSecret(page);
    await page.locator('#ov .hk-end').waitFor({ timeout: 30000 });
    if (!q) {
      expect(await labels(page)).toEqual(['1–1 Hòa', '0–1 Vẫn giữ ♥máy', '1–1 Hòa · Giữ ♥bạn', '2–1 Đổi chủ! ♥bạn', '0–2 Máy giành ♥máy', '0–0 Chưa ai', '2–2 Hòa']);
      expect(await duel(page)).toEqual(['2/4 Geisha 5/11 điểm', '2/4 Geisha 5/11 điểm']);
      await expect(page.locator('#ov .flips')).toContainText('Bí mật của bạn');
    } else expect(await page.locator('#ov').innerText()).not.toMatch(/undefined|[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
    expect(await fits(page)).toEqual([]);
    const starter = await page.evaluate(() => HKUI.state().starter);
    await expect(page.locator('#ov .sub b')).toHaveText(q ? (starter ? 'You start' : 'Bot starts') : starter ? 'Bạn đi trước' : 'Máy đi trước');
    // đóng bảng: Sổ ghi, Hướng dẫn mở được, nút Kết quả mở lại bảng
    await page.locator('#ov [data-act="close"]').click();
    await expect(page.locator('#ov')).toBeHidden();
    await page.locator('#bNote').click(); await expect(page.locator('#log')).toBeInViewport(); await page.locator('#bNote').click();
    await page.locator('#bResult').click(); await expect(page.locator('#ov .hk-end')).toBeVisible();
    await page.locator('#ov [data-act="close"]').click();
    await page.locator('#bar [data-act="next"]').click();
    await page.waitForFunction(() => HKUI.state().round === 3 && HKUI.state().phase === 'play');
    expect(await page.evaluate(() => HKUI.state().starter)).toBe(1 - starter);
    await expect(page.locator('#bResult')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test('Cả hai cùng đủ điều kiện: 11 điểm thắng 4 Geisha, bảng nói rõ vì sao, dù bên nào thắng', async ({ page }) => {
  const errors = await open(page, '?fast');
  // bạn 12 điểm (Trúc, Tùng, Anh), máy 4 Geisha 9 điểm
  await lastMove(page, [1, 1, 1, 1, -1, -1, -1], [[0, 0, 0, 0, 2, 2, 2], [1, 1, 1, 1, 0, 1, 1]]);
  await playSecret(page);
  await expect(page.locator('#ov .win-t')).toHaveText('Bạn thắng!', { timeout: 30000 });
  await expect(page.locator('#ov .sub')).toHaveText('12 điểm Hấp dẫn thắng 4 Geisha khi cả hai cùng đủ điều kiện');
  await expect(page.locator('#ov .d-side.me.won')).toHaveCount(1);
  expect(await duel(page)).toEqual(['3/4 Geisha 12/11 điểm', '4/4 Geisha 9/11 điểm']);
  expect(await fits(page)).toEqual([]);
  await page.locator('#ov [data-act="new"]').click(); await myTurn(page, 'draw');
  // đổi vai: máy 12 điểm (Trúc, Tùng, Anh), bạn 4 Geisha
  await lastMove(page, [-1, -1, -1, -1, -1, -1, -1], [[1, 1, 1, 2, 0, 0, 0], [0, 0, 0, 1, 1, 2, 3]]);
  await playSecret(page);
  await expect(page.locator('#ov .win-t')).toHaveText('Máy thắng!', { timeout: 30000 });
  await expect(page.locator('#ov .sub')).toHaveText('12 điểm Hấp dẫn thắng 4 Geisha khi cả hai cùng đủ điều kiện');
  await expect(page.locator('#ov .d-side.opp.won')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Số trên bảng tên nhảy từng nấc theo từng ngọc điểm; bị cướp thì trừ ngay', async ({ page }) => {
  const errors = await open(page);
  await lastMove(page, [1, 1, 1, 1, -1, -1, -1], [[1, 1, 1, 2, 0, 0, 0], [0, 0, 0, 1, 1, 0, 1]]);
  await page.evaluate(() => {
    window.seen = [[], []];
    const read = () => ['#meZone', '#oppZone'].forEach((z, p) => { const i = document.querySelectorAll(z + ' .prog i'), v = i.length && i[0].textContent; if (v && window.seen[p].at(-1) !== v) window.seen[p].push(v); });
    read(); new MutationObserver(read).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await playSecret(page);
  await page.locator('#ov .hk-end').waitFor({ timeout: 40000 });
  const [me, opp] = await page.evaluate(() => window.seen);
  expect(me).toEqual(['0', '1', '2', '3', '4']);
  expect(opp).toEqual(['4', '3', '2', '1', '0', '1']);
  expect(errors).toEqual([]);
});

/* ---------- ván mới ---------- */
test('Nút Ván mới: hỏi lại, bấm Chơi tiếp thì giữ nguyên ván; giữa lúc chấm điểm cũng về màn chọn cấp độ sạch sẽ', async ({ page }) => {
  const errors = await open(page);
  const before = await page.evaluate(() => JSON.stringify(HKUI.state()));
  await page.locator('#bNew').click();
  await page.locator('[data-no]').click();
  expect(await page.evaluate(() => JSON.stringify(HKUI.state()))).toBe(before);
  await lastMove(page, FAV, BOARD);
  await playSecret(page);
  await page.waitForFunction(() => document.querySelectorAll('.j-score').length === 3, null, { timeout: 30000 });
  await page.locator('#bNew').click();
  await page.locator('[data-yes]').click();
  await page.locator('.lby-go').waitFor();
  await page.waitForTimeout(1500); // hẹn giờ của ván cũ chạy nốt
  await expect(page.locator('#ov')).toBeHidden();
  await page.locator('.lby-go').click();
  await myTurn(page, 'draw');
  expect(await page.evaluate(() => [HKUI.state().round, document.querySelectorAll('.charmed,.rival,.g-live').length])).toEqual([1, 0]);
  expect(await left(page)).toBe(0);
  expect(errors).toEqual([]);
});

/* ---------- các cô cử động (live.js) ---------- */
const ink = (sel) => { const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) >>> 0; return h; };
test('Cử động: nhận quà thì diễn một lượt, vẽ lại bàn không ngắt, xong thì gỡ; phóng to thì diễn liên tục', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { Object.assign(HKUI.state(), { cur: 1, step: 'respond', turns: [2, 3], pend: { by: 1, kind: 'gift', cards: [6, 5, 5] } }); HKUI.redraw([-1, -1, -1, -1, -1, 0, -1]); });
  await page.locator('[data-ch="0"]').click();
  await page.locator('#board .gcard[data-g="5"] .g-live').waitFor();
  expect(await page.evaluate(() => { const c = document.querySelector('#board .gcard[data-g="5"] .g-live'); HKUI.redraw(); return c.isConnected && c === document.querySelector('#board .gcard[data-g="5"] .g-live') && document.querySelectorAll('#board .g-live').length; })).toBe(2);
  await expect(page.locator('#board .g-live')).toHaveCount(0, { timeout: 8000 });
  // hình phóng to: khung hình đổi liên tục, quá một lượt diễn vẫn còn chạy
  await page.locator('#board .gcard[data-g="4"]').hover();
  await page.locator('.zoomcard .g-live').waitFor();
  const a = await page.evaluate(ink, '.zoomcard .g-live');
  await page.waitForTimeout(4300);
  const b = await page.evaluate(ink, '.zoomcard .g-live'), size = await page.evaluate(() => { const c = document.querySelector('.zoomcard .g-live').getBoundingClientRect(), i = document.querySelector('.zoomcard .g-base').getBoundingClientRect(); return [c.left - i.left, c.top - i.top, c.width - i.width, c.height - i.height].map(Math.round); });
  expect(b).not.toBe(a);
  expect(size).toEqual([0, 0, 0, 0]); // canvas đè khít lên tranh
  expect(errors).toEqual([]);
});

test('Cử động: cả bảy cô vẽ được mọi mốc thời gian, đầu và cuối màn diễn trùng với tranh tĩnh; giảm chuyển động thì không diễn', async ({ page }) => {
  const errors = await open(page);
  const off = await page.evaluate(() => {
    const out = [];
    HKUI.redraw([0, 0, 0, 0, 0, 0, 0]);
    const grab = (a) => a.ctx.getImageData(0, 0, a.cv.width, a.cv.height).data;
    const diff = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 60) n++; return n / (x.length / 4); };
    document.querySelectorAll('#board .gcard').forEach((g, t) => {
      const a = HKLive.play(g); a.over = true;
      a.sctx.setTransform(1, 0, 0, 1, 0, 0); HKLive.frame(a, 0);
      const rest = grab(a); let most = 0;
      for (let s = 0.1; s < 2.6; s += 0.1) { HKLive.frame(a, s); most = Math.max(most, diff(rest, grab(a))); }
      HKLive.frame(a, 2.6);
      const end = diff(rest, grab(a));
      if (most < 0.02) out.push('cô ' + t + ' gần như đứng yên: ' + most);
      if (end > 0.002) out.push('cô ' + t + ' kết thúc lệch tranh tĩnh: ' + end);
      a.cv.remove();
    });
    return out;
  });
  expect(off).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => HKLive.play(document.querySelector('#board .gcard')))).toBe(null);
  expect(errors).toEqual([]);
});

test('Tấm bốn khung hình: có hk<t>-sheet.jpg thì chiếu đúng thứ tự 1 2 3 4 3 2 1 thay cho tranh uốn', async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(async () => {
    // tấm giả: bốn ô bốn màu
    const c = document.createElement('canvas'); c.width = 400; c.height = 600; const x = c.getContext('2d');
    ['#f00', '#0f0', '#00f', '#ff0'].forEach((f, i) => { x.fillStyle = f; x.fillRect(i % 2 * 200, (i >> 1) * 300, 200, 300); });
    HKUI.redraw([0, -1, -1, -1, -1, -1, -1]);
    const a = HKLive.play(document.querySelector('#board .gcard')); a.over = true;
    a.sheet = new Image(); a.sheet.src = c.toDataURL(); await a.sheet.decode();
    return [0, 1, 2, 3, 4, 5, 6].map((i) => { HKLive.frame(a, 2.6 * i / 6); const d = a.sctx.getImageData(a.src.width / 2, a.src.height / 2, 1, 1).data; return ({ '255,0,0': 1, '0,255,0': 2, '0,0,255': 3, '255,255,0': 4 })[[d[0], d[1], d[2]].join()] || 0; });
  });
  expect(seen).toEqual([1, 2, 3, 4, 3, 2, 1]);
});
