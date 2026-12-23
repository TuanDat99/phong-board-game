// Trang không được làm lộ bài úp: giữ nguyên những gì người chơi được biết, tráo hết bài ẩn rồi vẽ lại.
// Hai lần vẽ phải ra CÙNG MỘT trang (HTML), nếu khác thì rê chuột, đọc aria-label hay mở mã nguồn trang là thấy bài của máy.
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => { page.on('pageerror', (e) => { throw e; }); });
// hàm dùng chung trong trang: xáo, và HTML đã bỏ các id SVG (đếm tăng dần nên lần vẽ nào cũng khác)
const HELP = () => {
  window.mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  window.page = () => document.body.innerHTML.replace(/(\bid="|url\((?:&quot;)?#|href="#)[^")&]*/g, '$1');
  window.firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= a.length && a.length === b.length ? '' : a.slice(Math.max(0, i - 160), i + 60) + ' ≠ ' + b.slice(i, i + 60); };
};

test('Thư Tình: tráo bài trên tay máy, bộ bài và lá bỏ úp thì trang không đổi', async ({ page }) => {
  await page.goto('games/loveletter/index.html?fast'); await page.locator('.lby-go').click(); await page.evaluate(HELP);
  const r = await page.evaluate(() => {
    const LL = window.LL, bad = []; let n = 0, seen = 0;
    for (let g = 0; g < 24; g++) {
      window.LLUI.newGame(); const G = window.LLUI.state(), N = 2 + g % 3;
      Object.assign(G, LL.newGame({ n: N, seed: g + 5, level: 'medium' }));
      for (let k = 0; k < 14 && G.phase === 'play'; k++) {
        LL.beginTurn(G); LL.play(G, LL.aiChoose(G, G.cur));
        if (G.phase !== 'play') break;
        for (const drawn of [false, true]) {
          if (drawn) LL.beginTurn(G);
          window.LLUI.redraw(); const a = window.page();
          const keep = JSON.stringify(G), pool = G.deck.slice(), blind = G.hands.map((_, q) => q).filter((q) => q && !G.out[q] && G.know[0][q] == null);
          blind.forEach((q) => pool.push(...G.hands[q])); if (G.removed) pool.push(G.removed);
          window.mix(pool);
          blind.forEach((q) => { G.hands[q] = G.hands[q].map(() => pool.pop()); }); if (G.removed) G.removed = pool.pop(); G.deck = pool;
          window.LLUI.redraw(); const d = window.firstDiff(a, window.page()); if (d) bad.push(d);
          n++; if (document.querySelector('.lc.peek')) seen++;
          Object.assign(G, JSON.parse(keep));
        }
      }
    }
    return { n, seen, bad: bad.slice(0, 3) };
  });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThan(150);
});

test('Phố Geisha: tráo bài, Bí mật, Đổi chác của máy thì trang không đổi; rê chuột lên lá úp không phóng to', async ({ page }) => {
  await page.goto('games/geisha/index.html?fast'); await page.locator('.lby-go').click(); await page.evaluate(HELP);
  const r = await page.evaluate(() => {
    const HK = window.HK, bad = []; let n = 0, hid = 0;
    for (let g = 0; g < 30; g++) {
      window.HKUI.newGame(); const G = window.HKUI.state();
      Object.assign(G, HK.newGame({ seed: g + 5, level: 'medium' }));
      for (let k = 0; k < 40 && G.phase === 'play'; k++) {
        if (G.step === 'draw') HK.draw(G); else if (G.step === 'respond') HK.respond(G, HK.aiRespond(G, 1 - G.pend.by)); else HK.act(G, HK.toAct(HK.aiChoose(G, G.cur)));
        if (G.phase !== 'play') break;
        window.HKUI.redraw(); const a = window.page(), keep = JSON.stringify(G);
        const pool = window.mix(G.deck.concat(G.hands[1], G.trade[1], [G.removed], G.secret[1] >= 0 ? [G.secret[1]] : []));
        G.hands[1] = G.hands[1].map(() => pool.pop()); G.trade[1] = G.trade[1].map(() => pool.pop());
        if (G.secret[1] >= 0) { G.secret[1] = pool.pop(); hid++; }
        G.removed = pool.pop(); G.deck = pool;
        window.HKUI.redraw(); const d = window.firstDiff(a, window.page()); if (d) bad.push(d);
        n++; Object.assign(G, JSON.parse(keep));
      }
    }
    window.HKUI.newGame(); Object.assign(window.HKUI.state(), { cur: 0, step: 'act', secret: [6, 5], trade: [[0, 1], [2, 3]] }); window.HKUI.redraw();
    return { n, hid, bad: bad.slice(0, 3) };
  });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThan(300); expect(r.hid).toBeGreaterThan(100);
  // lá của mình thì phóng to được, lá úp của máy thì không
  const big = page.locator('.zoomcard');
  await page.locator('[data-k="s0"] .lc').hover(); await expect(big).toBeVisible();
  for (const k of ['s1', 't1-0', 't1-1', 'rem', 'h1-0']) {
    await page.mouse.move(2, 400); await expect(big).toHaveCount(0);
    await page.locator('[data-k="' + k + '"] .lc').hover(); await page.waitForTimeout(700); await expect(big).toHaveCount(0);
  }
});

test('Phố Geisha: lúc máy úp Bí mật và Đổi chác (hoạt ảnh thật) cũng không có tên lá trong trang', async ({ page }) => {
  await page.goto('games/geisha/index.html'); await page.locator('.lby-go').click();
  await page.waitForFunction(() => window.HKUI.state() && !window.HKUI.busy() && window.HKUI.state().cur === 0 && window.HKUI.state().step === 'draw', null, { timeout: 90000 });
  await page.evaluate(() => {
    window.leaks = []; window.flew = 0;
    new MutationObserver(() => {
      document.querySelectorAll('#fx .fly .lc, [data-k="s1"] .lc, [data-k^="t1-"] .lc').forEach((c) => {
        if (c.closest('.fly')) window.flew++;
        if (c.dataset.t != null) window.leaks.push(c.dataset.t);
      });
    }).observe(document.body, { childList: true, subtree: true });
    // máy chỉ còn Bí mật và Đổi chác; bạn dùng Bí mật cho nhanh. Hai ván ép thế nối nhau
    const G = window.HKUI.state();
    Object.assign(G, { cur: 0, step: 'act', turns: [2, 2], used: [[false, false, true, true], [false, false, true, true]] });
    window.HKUI.redraw();
  });
  const mine = async (a, need) => {
    await page.waitForFunction(() => !window.HKUI.busy() && window.HKUI.state().cur === 0, null, { timeout: 60000 });
    if (await page.evaluate(() => window.HKUI.state().step === 'draw')) { await page.locator('#deck').click(); await page.waitForFunction(() => !window.HKUI.busy() && window.HKUI.state().step === 'act', null, { timeout: 20000 }); }
    await page.locator('.abtn[data-a="' + a + '"]').click();
    for (let i = 0; i < need; i++) await page.locator('.hc[data-i="' + i + '"]').click();
    await page.evaluate(() => { window.leaks = []; window.flew = 0; });
    await page.locator('[data-do="ok"]').click();
    await page.waitForFunction((x) => window.HKUI.state().turns[1] > x, need + 1, { timeout: 60000 });
    await page.waitForTimeout(1200);
  };
  await mine(0, 1);
  const r = await page.evaluate(() => { const G = window.HKUI.state(); return { used: G.used[1], flew: window.flew }; });
  expect(r.used[0] || r.used[1]).toBe(true); expect(r.flew).toBeGreaterThan(1);
  // lá bay của chính mình (Bí mật của bạn) thì có tên lá là đúng: chỉ được có đúng lá đó
  const own = await page.evaluate(() => String(window.HKUI.state().secret[0]));
  expect((await page.evaluate(() => window.leaks)).filter((t) => t !== own)).toEqual([]);
});

test('Tàu Xuyên Âu: tráo bài, vé của máy và cả hai chồng rút thì trang không đổi', async ({ page }) => {
  await page.goto('games/ttr/index.html?fast'); await page.locator('.lby-go').click(); await page.evaluate(HELP);
  const r = await page.evaluate(() => {
    const E = window.TTR.G, bad = []; let n = 0;
    window.TTRUI.newGame(5, 'medium', 'red', 1);
    for (let g = 0; g < 4; g++) {
      const G = window.TTRUI.state(); Object.assign(G, E.newGame({ n: 2 + g, seed: g + 5, level: 'medium' }));
      for (let q = 0; q < G.n; q++) E.keepTickets(G, q, G.pend[q].ids.slice(0, 2));
      for (let k = 0; k < 160 && G.phase !== 'over'; k++) {
        if (!E.aiStep(G, G.cur)) E.pass(G);
        G.ev = [];
        if (k % 20 || G.phase !== 'play') continue;
        window.TTRUI.redraw(); const a = window.page(), keep = JSON.stringify(G);
        const cards = G.deck.slice(), tix = G.tdeck.slice(), sizes = G.P.map((_, q) => E.handSize(G, q));
        G.P.forEach((P, q) => { if (!q) return; Object.keys(P.hand).forEach((c) => { while (P.hand[c]) { P.hand[c]--; cards.push(c); } }); tix.push(...P.tickets); });
        window.mix(cards); window.mix(tix);
        G.P.forEach((P, q) => { if (!q) return; for (let i = 0; i < sizes[q]; i++) P.hand[cards.pop()]++; P.tickets = P.tickets.map(() => tix.pop()); });
        G.deck = cards; G.tdeck = tix;
        window.TTRUI.redraw(); const d = window.firstDiff(a, window.page()); if (d) bad.push(d);
        n++; Object.assign(G, JSON.parse(keep));
      }
    }
    return { n, bad: bad.slice(0, 3) };
  });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThan(20);
});
