// Kiểm tra luật trên giao diện thật: nút bấm, hướng dẫn, ảnh/SVG, tình huống đặc biệt và đóng/mở bảng kết quả.
const { test, expect } = require('@playwright/test');
const { prepare, youFirst } = require('./helpers');

test('Cả 4 game: ảnh đều tải đủ, không trùng id SVG <defs>, hộp Hướng dẫn mở/duyệt/đóng bằng bàn phím', async ({ page }) => {
  const errors = await prepare(page);
  for (const id of ['ttr', 'loveletter', 'geisha', 'saigon']) {
    await page.goto('games/' + id + '/index.html?fast');
    if (id === 'loveletter') await youFirst(page);
    await page.locator('.lby-go').click();
    if (id === 'ttr') {
      await page.locator('#sheet [data-k]').nth(0).click();
      await page.locator('#sheet [data-k]').nth(1).click();
      await page.locator('#keep').click();
    }
    await page.waitForTimeout(300);
    // Mọi ảnh đã tải thành công & không trùng SVG id trong <defs>
    const health = await page.evaluate(() => {
      const brokenImgs = [...document.querySelectorAll('img')].filter((im) => !im.complete || im.naturalWidth === 0).map((im) => im.getAttribute('src'));
      const defsIds = [...document.querySelectorAll('svg defs [id]')].map((el) => el.id);
      const dupIds = defsIds.filter((x, i) => defsIds.indexOf(x) !== i);
      return { brokenImgs, dupIds };
    });
    expect(health.brokenImgs, id + ' ảnh lỗi').toEqual([]);
    expect(health.dupIds, id + ' trùng SVG id').toEqual([]);

    // Mở hướng dẫn, bấm mũi tên chuyển trang, đóng bằng Escape
    await page.locator('#bGuide').click();
    await expect(page.locator('.gd-wrap')).toBeVisible();
    const before = await page.locator('.gd-count').textContent();
    await page.keyboard.press('ArrowRight');
    const after = await page.locator('.gd-count').textContent();
    expect(after).not.toBe(before);
    await page.keyboard.press('Escape');
    await expect(page.locator('.gd-wrap')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('Thư Tình Hoàng Cung (UI): cầm 2 lá giống nhau bấm lá bên phải (i=1), Nữ bá tước bắt buộc, và Cận vệ không khóa nút', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/loveletter/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await page.locator('.lby-go').click();

  // Ép trạng thái (cùng một lệnh với ván mới để máy chưa kịp đi) cầm [1, 1] (2 Cận vệ) và mọi lá 2..8 đã lộ hết -> bấm lá bên phải (data-i="1") vẫn có đủ 7 nút đoán không bị disabled
  await page.evaluate(() => {
    LLUI.newGame();
    const S = LLUI.state();
    S.phase = 'play'; S.cur = 0; S.drawn = true; S.protect = [false, false]; S.out = [false, false];
    S.hands = [[1, 1], [1]]; S.faceUp = [6, 7, 8];
    S.discards = [[2, 2, 3, 3], [4, 4, 5, 5]]; S.deck = [1, 1, 1]; S.removed = 1;
    LLUI.redraw();
  });
  await page.locator('.hc[data-i="1"]').click();
  const btns = page.locator('#bar .gbtn[data-pl]');
  await expect(btns).toHaveCount(7);
  for (let i = 0; i < 7; i++) await expect(btns.nth(i)).toBeEnabled();
  await btns.first().click();
  await expect.poll(() => page.evaluate(() => LLUI.state().discards[0].length)).toBeGreaterThan(0);

  // Mở ván mới sạch để test Nữ bá tước bắt buộc khi cầm [5, 7]
  await page.evaluate(() => {
    LLUI.newGame();
    const S = LLUI.state();
    S.phase = 'play'; S.cur = 0; S.drawn = true; S.protect = [false, false]; S.out = [false, false];
    S.hands = [[5, 7], [2]]; S.deck = [1, 1, 3];
    LLUI.redraw();
  });
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(0);
  await page.locator('.hc[data-i="1"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Tàu Xuyên Âu (UI): bấm lá trên tay làm sáng tuyến hợp lệ, rê vé làm sáng 2 thành phố, bấm tuyến mở bảng trả bài', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await page.locator('.lby-go').click();
  await page.locator('#sheet [data-k]').nth(0).click();
  await page.locator('#sheet [data-k]').nth(1).click();
  await page.locator('#keep').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // Cho người chơi đủ bài đỏ để chắc chắn có tuyến xây được, rồi bấm nhóm bài đỏ trên tay
  const routeId = await page.evaluate(() => {
    const S = TTRUI.state();
    S.P[0].hand.red = 6; S.P[0].hand.loco = 2;
    const r = TTR.ROUTES.find((x) => (x.color === 'red' || x.color === 'gray') && !x.tunnel && S.owner[x.id] === -1 && TTR.G.affordable(S, 0, x.id));
    TTRUI.route(r.id);
    return r.id;
  });
  expect(routeId).toBeGreaterThanOrEqual(0);
  await expect(page.locator('#sheet .pay')).not.toHaveCount(0);
  await page.locator('#sheet .x').click();
  await expect(page.locator('#sheet')).toBeHidden();

  // Rê vào vé đích đầu tiên -> 2 thành phố được gắn class .hl
  await page.locator('#tickets li').first().hover();
  expect(await page.locator('#cities .city.hl').count()).toBe(2);
  expect(errors).toEqual([]);
});

test('Phố Geisha (UI): chọn Thi đấu, đổi cách chia cặp A/B và xem lại bàn khi hết ván mở lại được 🏆 Kết quả', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html?fast');
  await page.locator('.lby-go').click();
  await page.evaluate(() => {
    HKUI.newGame();
    const S = HKUI.state();
    S.phase = 'play'; S.cur = 0; S.step = 'act'; S.hands[0] = [0, 1, 2, 3, 4, 5, 6];
    S.used[0] = [false, false, false, false];
    HKUI.redraw();
  });
  await page.locator('#bar [data-a="3"]').click();
  for (let i = 0; i < 4; i++) await page.locator('.hc[data-i="' + i + '"]').click();
  const pairBtn = page.locator('#bar [data-do="pair"]');
  await expect(pairBtn).toBeVisible();
  const t1 = await page.locator('#bar .t').textContent();
  await pairBtn.click();
  const t2 = await page.locator('#bar .t').textContent();
  expect(t2).not.toBe(t1);
  await page.locator('#bar [data-do="cancel"]').click();

  // Trạng thái gameEnd -> nút 🏆 Kết quả hiện lên và mở lại được bảng tổng kết
  await page.evaluate(() => {
    const S = HKUI.state();
    S.phase = 'gameEnd'; S.winner = 0; S.favor = [0, 0, 0, 0, 1, 1, 1];
    S.result = { rows: [0, 1, 2, 3, 4, 5, 6].map((g) => ({ g, a: g < 4 ? 1 : 0, b: g < 4 ? 0 : 1, before: -1, after: g < 4 ? 0 : 1 })), secrets: [0, 4], trade: [[], []], removed: 6, geishas: [4, 3], charm: [9, 12], winner: 0 };
    Common.setPlaying(false);
    HKUI.redraw();
  });
  await expect(page.locator('#bResult')).toBeVisible();
  await page.locator('#bResult').click();
  await expect(page.locator('#ov .ov-box')).toBeVisible();
  await page.locator('#ov [data-act="close"]').click();
  await expect(page.locator('#ov')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Trang chủ: vào game ẩn thanh điều hướng, bấm Thoát hỏi xác nhận, hủy bỏ quay lại ván', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('index.html');
  await page.locator('#grid button[data-go="geisha"]').first().click();
  const frame = page.frameLocator('#v-geisha iframe');
  await frame.locator('.lby-go').click();
  await expect(page.locator('body')).toHaveClass(/ingame/);
  // Bấm nút Thoát trong game -> hiện hộp xác nhận, bấm Chơi tiếp vẫn ở trong ván
  await frame.locator('#bQuit').click();
  await expect(frame.locator('.cf-wrap')).toBeVisible();
  await frame.locator('.cf-wrap [data-no]').click();
  await expect(frame.locator('.cf-wrap')).toHaveCount(0);
  await expect(page.locator('body')).toHaveClass(/ingame/);
  // Bấm Thoát lần nữa -> xác nhận Hủy ván -> thanh trang chủ hiện lại
  await frame.locator('#bQuit').click();
  await frame.locator('.cf-wrap [data-yes]').click();
  await expect(page.locator('body')).not.toHaveClass(/ingame/);
  // về thẳng trang chủ, khung game được gỡ hẳn, không dừng ở màn chọn cấp độ
  await expect(page.locator('#v-home')).toHaveClass(/on/);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const g of ['ttr', 'loveletter', 'geisha', 'saigon']) {
  test(g + ': mở game riêng (không qua trang chủ) thì Hủy ván cũng về trang chủ', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/' + g + '/index.html?fast');
    await page.locator('.lby-go').click();
    await page.locator({ ttr: '#sheet [data-k]', saigon: '.pl' }[g] || '#deck').first().waitFor();
    await page.locator('#bQuit').click();
    await page.locator('.cf-wrap [data-yes]').click();
    await expect(page.locator('#grid article')).toHaveCount(4);
    expect(errors).toEqual([]);
  });
}

test('Thư Tình: đoán đúng chữ xanh lá có ✓, đoán sai chữ đỏ có ✕', async ({ page }) => {
  await page.goto('games/loveletter/index.html?fast'); await page.locator('.lby-go').click();
  for (const [guess, cls, mark] of [[3, 'hit', '✓'], [5, 'miss', '✕']]) {
    // chép lại bảng ngay khi nó hiện (chế độ ?fast đóng bảng sau vài chục mili giây)
    const r = await page.evaluate((guess) => {
      window.LLUI.newGame(); const G = window.LLUI.state();
      Object.assign(G, { cur: 0, drawn: true, phase: 'play' }); G.hands[0] = [1, 2]; G.hands[1] = [3];
      window.LLUI.redraw();
      return new Promise((res) => {
        new MutationObserver((_, o) => { const e = document.querySelector('#ov .res'); if (!e) return; o.disconnect(); res({ cls: e.className, rgb: getComputedStyle(e).color.match(/\d+/g).map(Number), mark: getComputedStyle(e, '::before').content }); }).observe(document.querySelector('#ov'), { childList: true, subtree: true });
        document.querySelector('.hc[data-i="0"]').click();
        [...document.querySelectorAll('[data-pl]')].find((b) => JSON.parse(b.dataset.pl).guess === guess).click();
      });
    }, guess);
    expect(r.cls).toContain(cls); expect(r.mark).toContain(mark);
    if (cls === 'hit') expect(r.rgb[1]).toBeGreaterThan(r.rgb[0]); else expect(r.rgb[0]).toBeGreaterThan(r.rgb[1]);
  }
});

// vòng ô điểm trên viền bàn: quân của ai phải đứng đúng ô bằng điểm người đó, quá 100 thì sang vòng hai (vành vàng)
for (const [w, h] of [[1366, 768], [1536, 864]]) test('Tàu Xuyên Âu: đường điểm quanh bàn khớp điểm từng người (' + w + '×' + h + ')', async ({ page }) => {
  const errors = await prepare(page);
  await page.setViewportSize({ width: w, height: h });
  await page.goto('games/ttr/index.html?fast'); await page.locator('.lby-go').waitFor();
  await page.evaluate(() => { window.Common.closeLobby(); window.TTRUI.newGame(4, 'easy', 'red', 5); document.querySelector('#keep') && document.querySelectorAll('#sheet [data-k]').forEach((b) => b.click()); document.querySelector('#keep').click(); });
  await page.waitForFunction(() => !window.TTRUI.busy() && window.TTRUI.state().cur === 0 && window.TTRUI.state().phase === 'play');
  const read = (score) => page.evaluate((score) => {
    const G = window.TTRUI.state(); G.P.forEach((p, i) => { p.score = score[i]; }); window.TTRUI.redraw();
    const cells = [...document.querySelectorAll('#track .tk-c rect')].map((c) => c.getBoundingClientRect());
    return { cells: cells.length, at: G.P.map((_, i) => { const m = document.querySelector('#track [data-m="' + i + '"]'), t = m.querySelector('.tk-t').getBoundingClientRect(), x = t.left + t.width / 2, y = t.top + t.height / 2; return { cell: cells.findIndex((c) => x >= c.left - 1 && x <= c.right + 1 && y >= c.top - 1 && y <= c.bottom + 1) + 1, lap: m.classList.contains('lap'), x, y }; }) };
  }, score);
  let r = await read([0, 1, 29, 30]);
  expect(r.cells).toBe(100); expect(r.at.map((a) => a.cell)).toEqual([100, 1, 29, 30]); expect(r.at.some((a) => a.lap)).toBe(false);
  r = await read([31, 50, 64, 80]); expect(r.at.map((a) => a.cell)).toEqual([31, 50, 64, 80]);
  r = await read([99, 100, 104, 137]); expect(r.at.map((a) => a.cell)).toEqual([99, 100, 4, 37]); expect(r.at.map((a) => a.lap)).toEqual([false, true, true, true]);
  // bốn người cùng điểm: quân xếp so le, không che khuất hẳn nhau
  r = await read([12, 12, 12, 12]); for (let i = 1; i < 4; i++) expect(Math.hypot(r.at[i].x - r.at[i - 1].x, r.at[i].y - r.at[i - 1].y)).toBeGreaterThan(4);
  // xây thật một tuyến: quân đi thêm đúng số điểm của tuyến
  const add = await page.evaluate(() => { const G = window.TTRUI.state(), T = window.TTR; Object.keys(G.P[0].hand).forEach((c) => { G.P[0].hand[c] = 0; }); G.P[0].hand.loco = 8; window.TTRUI.redraw(); const x = T.ROUTES.find((q) => q.len === 4 && !q.tunnel && T.G.canClaim(G, 0, q.id)); window.TTRUI.route(x.id); document.querySelector('#sheet .pay').click(); document.querySelector('#payGo').click(); return T.SCORE[4]; });
  await page.waitForFunction((n) => +document.querySelector('.pl[data-p="0"] .sc').textContent === n, 12 + add);
  await page.waitForFunction(() => !window.TTRUI.busy() && window.TTRUI.state().cur === 0);
  const back = await page.evaluate(() => { const G = window.TTRUI.state(), m = document.querySelector('#track [data-m="0"] .tk-t').getBoundingClientRect(), c = document.querySelectorAll('#track .tk-c rect')[G.P[0].score - 1].getBoundingClientRect(); return Math.hypot(m.left + m.width / 2 - c.left - c.width / 2, m.top + m.height / 2 - c.top - c.height / 2); });
  expect(back).toBeLessThan(20);
  expect(errors).toEqual([]);
});

// Chrome sắp lại toàn bộ mảnh của tấm bản đồ mỗi khi có thứ gì chuyển động; mỗi phần tử có transform/opacity/filter riêng là một mảnh.
// Trước đây có khoảng 2.700 mảnh nên máy yếu còn 16–25 khung/giây. Đếm mảnh thì ổn định hơn đo tốc độ.
test('Tàu Xuyên Âu: bản đồ cuối ván không có nhiều mảnh rời, thứ chuyển động nằm ở lớp riêng', async ({ page }) => {
  await page.goto('games/ttr/index.html'); await page.locator('.lby-go').waitFor();
  await page.evaluate(() => { window.Common.closeLobby(); window.TTRUI.newGame(4, 'easy', 'red', 5); document.querySelectorAll('#sheet [data-k]').forEach((b) => b.click()); document.querySelector('#keep').click(); });
  await page.waitForFunction(() => !window.TTRUI.busy() && window.TTRUI.state().cur === 0 && window.TTRUI.state().phase === 'play');
  const n = await page.evaluate(() => {
    const G = window.TTRUI.state(), T = window.TTR; T.ROUTES.forEach((x, i) => { if (i % 3 && !(x.twin >= 0 && G.owner[x.twin] >= 0)) G.owner[x.id] = i % 4; }); G.station = { par: 1, wie: 2 }; window.TTRUI.redraw();
    return [...document.querySelectorAll('#board *')].filter((e) => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.transform !== 'none' || s.opacity !== '1' || s.filter !== 'none' || s.willChange !== 'auto'; }).length;
  });
  expect(n).toBeLessThan(120);
  // đang xây tuyến: đầu máy và toa rơi ở #anim, không ở trong bản đồ; xong thì #anim sạch
  await page.evaluate(() => { const G = window.TTRUI.state(), T = window.TTR; G.P[0].hand.loco = 8; window.TTRUI.redraw(); const x = T.ROUTES.find((q) => q.len >= 3 && !q.tunnel && T.G.canClaim(G, 0, q.id)); window.TTRUI.route(x.id); [...document.querySelectorAll('#sheet .pay')].pop().click(); document.querySelector('#payGo').click(); });
  await page.waitForFunction(() => document.querySelector('#anim .car-in'));
  expect(await page.evaluate(() => document.querySelector('#board').getAnimations({ subtree: true }).length)).toBe(0);
  await page.waitForFunction(() => !document.querySelector('#anim').children.length, null, { timeout: 20000 });
});

test('Tàu Xuyên Âu: hết ván thì thẻ người chơi, quân trên đường điểm và bảng điểm cùng một số; vé hỏng có ✕ đỏ', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast'); await page.locator('.lby-go').waitFor();
  await page.evaluate(() => { window.Common.closeLobby(); window.TTRUI.newGame(3, 'easy', 'red', 5); document.querySelectorAll('#sheet [data-k]').forEach((b) => b.click()); document.querySelector('#keep').click(); });
  await page.waitForFunction(() => !window.TTRUI.busy() && window.TTRUI.state().cur === 0 && window.TTRUI.state().phase === 'play');
  await page.evaluate(() => { const G = window.TTRUI.state(); G.P.forEach((p, i) => { p.score = [88, 60, 41][i]; }); G.final = 1; G.sub = 1; window.TTRUI.redraw(); document.querySelector('#deck').click(); });
  await page.waitForFunction(() => window.TTRUI.state().phase === 'over' && document.querySelector('table.score'));
  const r = await page.evaluate(() => {
    const G = window.TTRUI.state(), cells = [...document.querySelectorAll('#track .tk-c rect')].map((c) => c.getBoundingClientRect());
    return { total: G.result.players.map((x) => x.total), card: G.P.map((_, i) => +document.querySelector('.pl[data-p="' + i + '"] .sc').textContent), cell: G.P.map((_, i) => { const t = document.querySelector('#track [data-m="' + i + '"] .tk-t').getBoundingClientRect(), x = t.left + t.width / 2, y = t.top + t.height / 2; return cells.findIndex((c) => x >= c.left - 1 && x <= c.right + 1 && y >= c.top - 1 && y <= c.bottom + 1) + 1; }), lost: [...document.querySelectorAll('#tickets li')].map((e) => e.className + e.querySelector('i').textContent) };
  });
  expect(r.card).toEqual(r.total); expect(r.cell).toEqual(r.total.map((n) => ((n % 100) + 100) % 100 || 100));
  expect(r.lost.length).toBeGreaterThan(0); r.lost.forEach((x) => expect(x).toBe('lost✕'));
  expect(errors).toEqual([]);
});

test('Tàu Xuyên Âu: mất tin thả chuột (Chrome trên MacBook) thì bản đồ không dính theo con trỏ', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast');
  await page.locator('.lby-go').click();
  await page.locator('#sheet [data-k]').nth(0).click();
  await page.locator('#sheet [data-k]').nth(1).click();
  await page.locator('#keep').click();
  const box = await page.locator('#board').boundingBox(),
    x = box.x + box.width / 2,
    y = box.y + box.height / 2,
    view = () => page.locator('#board').getAttribute('viewBox');
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -400); // phóng to thì mới kéo được; chờ phóng xong hẳn
  for (let was = ''; was !== (was = await view()); ) await page.waitForTimeout(300);
  // nuốt tin thả chuột trước khi trang kịp nghe, như lỗi trên máy thật
  await page.evaluate(() => {
    window.__mute = '';
    for (const t of ['pointerup', 'lostpointercapture']) addEventListener(t, (e) => { if (window.__mute.includes(t)) e.stopImmediatePropagation(); }, true);
  });
  for (const mute of ['', 'pointerup', 'pointerup lostpointercapture']) {
    const start = await view();
    await page.evaluate((m) => { window.__mute = m; }, mute);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 40, y - 20, { steps: 4 });
    const held = await view();
    expect(held, 'đang giữ chuột thì bản đồ đi theo').not.toBe(start);
    await page.mouse.up();
    await page.mouse.move(x + 60, y + 40, { steps: 5 });
    expect(await view(), 'đã thả chuột thì bản đồ đứng yên, nuốt: ' + (mute || 'không')).toBe(held);
    await expect(page.locator('#board')).not.toHaveClass(/drag/);
  }
  expect(errors).toEqual([]);
});
