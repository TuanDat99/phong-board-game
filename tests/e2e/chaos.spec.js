// Bấm loạn trên giao diện thật của Tàu Xuyên Âu, Thư Tình Hoàng Cung và Phố Geisha (SaiGonMonopoly có monkey.spec.js riêng).
// Cứ mỗi lúc game chờ bạn thì đóng hết những gì đang mở rồi soi: nút để trả lời phải còn đó, nếu không là treo ván.
//   npx playwright test chaos            hạt giống cố định
//   SOAK=5 npx playwright test chaos     chạy 5 phút, hạt giống mới mỗi lần
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

const MIN = +process.env.SOAK || 0;

// chạy trong trang. o = { game, seed, n, level, ms }
async function chaos(o) {
  let a = o.seed | 0;
  const rnd = (n) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const U = window[o.game + 'UI'], trail = [];
  // phần tử đang hiện và bấm trúng được, không bị lớp khác che
  const hit = (e) => {
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (e.disabled || r.width < 2 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null;
    const h = document.elementFromPoint(x, y);
    return h && (h === e || e.contains(h) || (e.matches('.rt,.city,.hc,#deck') && e.contains(h.closest('.rt,.city,.hc,#deck')))) ? { e: h, x: x, y: y } : null;
  };
  const see = (q) => [...document.querySelectorAll(q)].filter(hit);
  const click = (e) => {
    const p = hit(e);
    if (!p) return false;
    trail.push(e.id || e.dataset.act || e.dataset.a || e.dataset.k || e.getAttribute('class') || e.tagName);
    p.e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, detail: 1 }));
    return true;
  };
  const esc = () => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  // bảng giữa bàn: có nút xác nhận (Mục sư cho xem bài) thì chỉ nút đó mới đóng được, còn lại bấm đâu cũng đóng
  const shut = (ov) => { if (ov && !ov.hidden && !ov.querySelector('[data-act]')) (ov.querySelector('[data-ok]') || ov).click(); };
  const layer = () => document.querySelector('.cf-wrap,.gd-wrap,.lby');
  const drawer = () => { const b = document.querySelector('#bNote[aria-pressed="true"]'); if (b) click(b); };
  const over = () => /^(over|gameEnd)$/.test(U.state().phase);
  // game có đang chờ bạn không, và chờ bằng nút nào
  const need = {
    TTR: (G) => G.pend[0] ? '#sheet [data-k]' : G.phase === 'tunnel' && G.tunnel.p === 0 ? '#sheet [data-pay],#sheet [data-stay]' : G.phase === 'play' && G.cur === 0 ? '#deck,#tdeck,.fu,.rt.can' : '',
    LL: (G) => G.phase === 'roundEnd' ? '#ov [data-act="next"]' : G.phase === 'play' && G.cur === 0 ? (G.drawn ? '.hc' : '#deck') : '',
    HK: (G) => G.phase === 'roundEnd' ? '#ov [data-act="next"],#bar [data-act="next"]' : G.phase !== 'play' ? '' : G.step === 'respond' ? (G.pend.by === 1 ? '[data-ch]' : '') : G.cur === 0 ? (G.step === 'draw' ? '#deck' : '#bar [data-a],.hc') : ''
  }[o.game];
  const sign = () => { const G = U.state(); return JSON.stringify([G.phase, G.cur, G.turnNo, G.turns, G.round, G.step, G.sub, G.drawn, G.log.length, U.busy()]); };
  // chờ tới lượt bạn phải làm gì đó; 12 giây không nhúc nhích là kẹt
  const settled = async () => {
    let last = '', since = Date.now();
    while (!over()) {
      const G = U.state(), ask = need(G);
      if (ask && (!U.busy() || G.phase === 'roundEnd') && (G.phase !== 'roundEnd' || see(ask).length)) return '';
      // bảng báo của máy (vd. xem lá bài) đóng bằng một cú bấm
      const ov = document.querySelector('#ov');
      shut(ov);
      if (layer()) esc();
      const s = sign();
      if (s !== last) { last = s; since = Date.now(); } else if (Date.now() - since > 12000) return 'đứng yên 12 giây, đang chờ "' + ask + '": ' + s;
      await nap(15);
    }
    return '';
  };
  // đóng hết những gì đóng được rồi xem nút trả lời còn không
  const check = async () => {
    for (let k = 0; k < 6; k++) {
      if (layer()) esc();
      drawer(); // sổ ghi kéo ra che bộ bài
      const x = see('#sheet .x')[0], ov = document.querySelector('#ov');
      if (x) click(x);
      shut(ov);
      if (!layer()) break;
      await nap(20);
    }
    const G = U.state(), ask = need(G);
    if (over() || U.busy() || !ask || see(ask).length) return '';
    await nap(400); // hộp đang mở ra
    return U.busy() || need(U.state()) !== ask || see(ask).length ? '' : 'chờ bạn bấm "' + ask + '" mà không thấy trên màn hình';
  };
  for (let i = 0; i < 200 && !U.state(); i++) await nap(20);
  const t0 = Date.now();
  let checks = 0;
  while (!over() && Date.now() - t0 < o.ms) {
    let bad = await settled();
    if (!bad && (o.all || !rnd(3))) { bad = await check(); checks++; }
    const odd = /undefined|NaN|\[object|Infinity/.exec(document.body.innerText);
    if (!bad && odd) bad = 'chữ lạ trên màn hình: ' + odd[0];
    if (bad) return { bad: bad, trail: trail.slice(-16) };
    if (over()) break;
    for (let k = rnd(5) + 1; k; k--) {
      const main = see(need(U.state()) || 'x-khong').concat(see('#payGo,#keep,#bar button,#sheet .pay,.pick,[data-ok],[data-act="next"]'));
      const all = see('button,.hc,#deck,.zoomable,.gcard,.it,.pick,.city,.rt,.hg,.fu,.pl,#tickets li').filter((e) => !e.matches('#bQuit,#bNew,[data-act="new"],[data-act="lobby"],[data-a="new"],[data-lang],.lang *,.lang'));
      const list = main.length && rnd(3) ? main : all;
      if (!list.length || !rnd(14)) esc(); else click(list[rnd(list.length)]);
      if (!rnd(8) && list.length) { const e = list[rnd(list.length)]; click(e); click(e); }
      if (!rnd(4)) await nap(rnd(20));
    }
    if (document.querySelector('.cf-wrap')) esc();
    await nap(4);
  }
  return { bad: '', over: over(), clicks: trail.length, checks: checks };
}

const GAMES = [
  ['TTR', 'ttr', [2, 4]],
  ['LL', 'loveletter', [2, 4]],
  ['HK', 'geisha', [2, 2]]
];
for (const [id, dir, ns] of GAMES) {
  for (const lane of [0, 1]) {
    test('Bấm loạn ' + dir + ', luồng ' + lane + (lane ? ' (có hoạt ảnh)' : ''), async ({ page }) => {
      const span = MIN ? MIN * 60000 : 40000, end = Date.now() + span;
      test.setTimeout(span + 120000);
      const errors = await prepare(page), base = MIN ? Math.floor(Math.random() * 1e9) : 500 + lane * 50;
      let games = 0, clicks = 0, checks = 0;
      for (let k = 0; Date.now() < end && (MIN || k < 6); k++) {
        await page.goto('about:blank');
        await page.goto('games/' + dir + '/index.html?' + (lane ? 'a' : 'fast') + (k % 2 ? '&lang=en' : ''));
        await page.locator('.lby-go').waitFor();
        const seed = base + k, o = { game: id, seed: seed, n: ns[k % 2], all: !!lane, ms: Math.max(8000, end - Date.now()) };
        const n = page.locator('.lby [data-g="n"] [data-v="' + o.n + '"]');
        if (await n.count()) await n.click();
        await page.locator('.lby-go').click();
        const r = await page.evaluate(chaos, o), tag = 'hạt giống ' + seed + (r.trail ? ', các cú bấm cuối: ' + r.trail.join(' → ') : '');
        expect(r.bad, tag).toBe('');
        expect(errors, tag).toEqual([]);
        games++; clicks += r.clicks; checks += r.checks;
      }
      console.log('  bấm loạn ' + dir + (lane ? ' có hoạt ảnh' : '') + ': ' + games + ' ván, ' + clicks + ' cú bấm, ' + checks + ' lần soi nút trả lời');
      expect(checks).toBeGreaterThan(lane ? 1 : 20);
    });
  }
}
