// SaiGonMonopoly: người bấm bừa trên giao diện thật. Nạp thế cờ dị (hết tiền, cả bàn thế chấp, kho cạn nhà…) rồi bấm
// ngẫu nhiên mọi nút người chơi bấm được, và soi: trang có lỗi không, có kẹt không, số trên màn hình có khớp ván không.
//   npm run test:e2e                          vài thế cờ cố định
//   SOAK=10 npx playwright test monkey        chạy 10 phút với hạt giống mới mỗi lần
//   SEED=123 npx playwright test monkey       dựng lại một hạt giống
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');
const { sound } = require('../saigon-referee.js');
const { wildGame } = require('../saigon-soak.js');

const MIN = +process.env.SOAK || 0,
  LANES = MIN ? 6 : 2,
  FIXED = process.env.SEED ? [+process.env.SEED] : null,
  SIZES = [
    { width: 1366, height: 768 },
    { width: 1280, height: 800 },
    { width: 1100, height: 700 }
  ];

// chạy trong trang: bấm ngẫu nhiên `many` lần, trả chuỗi mô tả chỗ hỏng hoặc '' nếu ổn
async function monkey([seed, many]) {
  let a = seed | 0;
  const rnd = (n) => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) % n;
    },
    nap = (ms) => new Promise((r) => setTimeout(r, ms)),
    $$ = (q) => [...document.querySelectorAll(q)],
    trail = (window.__trail = []);
  // chỉ những thứ người chơi thật sự bấm trúng: đang hiện, không bị lớp khác che
  const reach = () =>
    $$('button, [data-do], [data-act], .tl').filter((e) => {
      if (e.disabled || e.id === 'bQuit' || /^(lobby|new|again|setup)$/.test(e.dataset.do || '')) return false;
      const r = e.getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      if (r.width < 2 || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      const hit = document.elementFromPoint(x, y);
      return !!hit && (hit === e || e.contains(hit));
    });
  const name = (e) =>
    (e.dataset.do || e.dataset.act || e.id || e.className || e.tagName) + (e.dataset.i ? ':' + e.dataset.i : '');
  const asking = () => $$('.cf-wrap,.gd-wrap,.lby').length > 0;
  // chờ tới lúc người chơi phải quyết định. Kẹt = 10 giây liền ván không nhúc nhích; bạn đã phá sản thì máy tự chơi, không phải chờ
  const settled = async () => {
    let sign = '';
    for (let k = 0; k < 500; k++) {
      const G = SGUI.state();
      if (!G) return 'mất ván';
      if (G.phase === 'over' || G.P[0].out || asking()) return '';
      if (!SGUI.busy() && SG.actor(G) === 0) return '';
      if (document.querySelector('#cardv [data-do]')) return '';
      const now = [
        G.round,
        G.cur,
        G.phase,
        G.ev.length,
        G.seed,
        G.log.length,
        G.P.map((P) => P.cash + ':' + P.pos)
      ].join();
      if (now !== sign) k = 0;
      sign = now;
      await nap(20);
    }
    const G = SGUI.state();
    return 'đứng yên 10 giây ở pha ' + G.phase + ', người ' + SG.actor(G) + ', busy ' + SGUI.busy();
  };
  const wrong = () => {
    const G = SGUI.state(),
      txt = document.body.innerText,
      odd = /undefined|NaN|\[object|Infinity/.exec(txt);
    if (odd) return 'chữ lạ trên màn hình: …' + txt.slice(Math.max(0, odd.index - 60), odd.index + 40);
    if (SGUI.busy() || G.phase === 'over') return '';
    for (let p = 0; p < G.n; p++) {
      const w = document.querySelector('#pl' + p);
      if (!w) return 'thiếu thẻ người ' + p;
      const cash = w.querySelector('.cash').textContent,
        pips = w.querySelectorAll('.pips [data-i]').length,
        lots = SG.lotsOf(G, p).length;
      if (!G.P[p].out && cash !== SG.fmt(G.P[p].cash))
        return 'tiền trên thẻ ' + p + ' là ' + cash + ', trong ván ' + G.P[p].cash;
      if (pips !== lots) return 'thẻ ' + p + ' hiện ' + pips + ' lô, trong ván ' + lots;
    }
    const line = (list) => list.sort().join(),
      seen = line(
        SGUI.view()
          .signs()
          .list.map((x) => x.i + ':' + x.w)
      ),
      own = line(SG.LOTS.filter((i) => G.owner[i] >= 0).map((i) => i + ':' + G.owner[i]));
    if (seen !== own) return 'biển chủ đất ' + seen + ' khác ván ' + own;
    // thỉnh thoảng đóng hết các hộp đang mở: nút trả lời phải còn đó, nếu không là treo ván
    return SG.actor(G) === 0 && !asking() && !rnd(3) ? window.__sgClear(rnd(3)) : '';
  };
  const MAIN = /^(roll|end|buy|decline|bid|pass|cardok|send|accept|refuse|paydebt|bankrupt|bus|keepmort)$/;
  for (let k = 0; k < many; k++) {
    const list = reach(),
      go = list.filter((e) => MAIN.test(e.dataset.do || '')),
      dice = rnd(14),
      bar = document.querySelector('#tRange');
    if (dice === 0) {
      const key = ['Escape', ' ', 'Enter', 'Escape'][rnd(4)];
      trail.push('phím ' + key);
      (document.activeElement || document.body).dispatchEvent(
        new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true })
      );
    } else if (dice === 1 && bar) {
      bar.value = +bar.min + (rnd(100) * (+bar.max - +bar.min)) / 99;
      trail.push('kéo ' + bar.value);
      bar.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (list.length) {
      const e = go.length && rnd(3) ? go[rnd(go.length)] : list[rnd(list.length)],
        r = e.getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2,
        at = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'mouse' };
      trail.push(name(e));
      e.dispatchEvent(new PointerEvent('pointerover', at));
      e.dispatchEvent(new PointerEvent('pointerdown', at));
      if (e.isConnected) e.dispatchEvent(new MouseEvent('click', Object.assign({ detail: 1 }, at)));
      // bấm dồn: cú thứ hai rơi vào đúng chỗ đó, dù ở đó giờ là nút khác
      if (!rnd(6)) {
        const h = document.elementFromPoint(x, y);
        if (h && !h.closest('#bQuit,[data-do="lobby"],[data-do="new"]'))
          h.dispatchEvent(new MouseEvent('click', Object.assign({ detail: 2 }, at)));
      }
    }
    if (rnd(4)) await nap(rnd(12));
    else {
      const bad = (await settled()) || wrong();
      if (bad) return bad;
    }
    if (SGUI.state().phase === 'over') break;
  }
  return (await settled()) || wrong();
}

for (let lane = 0; lane < LANES; lane++) {
  const kind = lane % 2 ? '3d' : 'flat';
  test('Bấm bừa trên giao diện thật, bàn ' + kind + (MIN ? ', luồng ' + lane : ''), async ({ page }) => {
    test.setTimeout(MIN * 60000 + 240000);
    const errors = await prepare(page);
    await page.setViewportSize(SIZES[lane % 3]);
    await page.goto('games/saigon/index.html?fast&view=' + kind + (lane % 4 === 2 ? '&lang=en' : ''));
    await page.locator('.lby-go').waitFor();
    const end = Date.now() + MIN * 60000,
      base = MIN ? Math.floor(Math.random() * 1e9) : 7000 + lane * 100;
    let games = 0,
      clicks = 0;
    for (let k = 0; MIN ? Date.now() < end : k < (FIXED ? FIXED.length : 8); k++) {
      const seed = FIXED ? FIXED[k] : base + k,
        G = wildGame(seed);
      sound(G, 'thế ' + seed);
      await page.evaluate((g) => {
        window.Common.closeLobby();
        SGUI.loadSnapshot(g);
      }, G);
      const bad = await page.evaluate(monkey, [seed, 160]),
        trail = await page.evaluate(() => window.__trail),
        tag = 'hạt giống ' + seed + ' (' + kind + '), các nút cuối: ' + trail.slice(-14).join(' → ');
      clicks += trail.length;
      games++;
      expect(bad, tag).toBe('');
      expect(errors, tag).toEqual([]);
      sound(await page.evaluate(() => JSON.parse(JSON.stringify(SGUI.state()))), tag);
      // hộp Hướng dẫn hay hộp hỏi lại còn mở thì đóng trước khi sang thế cờ khác
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
    }
    console.log('  bấm bừa ' + kind + ': ' + games + ' thế cờ, ' + clicks + ' cú bấm');
  });
}
