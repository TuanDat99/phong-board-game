/* Chơi công bằng: máy không được nhìn trộm.
   Cách thử: ở mỗi lượt, giữ nguyên những gì người đang đi được biết, tráo ngẫu nhiên TẤT CẢ phần còn lại
   (bài trên tay người khác, vé của họ, lá úp, thứ tự chồng rút). Máy phải chọn y hệt nước cũ; chọn khác tức là đã nhìn bài.
   Phần màn hình (trang không được lộ lá úp) nằm ở tests/e2e/fair.spec.js. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games');
['ttr/map.js', 'ttr/map-pos.js', 'ttr/engine.js', 'loveletter/engine.js', 'geisha/engine.js'].forEach((f) => require(path.join(DIR, f)));
const T = globalThis.TTR, E = T.G, LL = globalThis.LL, HK = globalThis.HK;
const copy = (x) => JSON.parse(JSON.stringify(x));
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- tráo phần p không được biết ---------- */
function swapLetters(G, p, r) {
  const S = copy(G), pool = S.deck.slice(), blind = [];
  for (let q = 0; q < S.n; q++) if (q !== p && !S.out[q] && S.know[p][q] == null) { blind.push(q); pool.push(...S.hands[q]); }
  if (S.removed) pool.push(S.removed);
  mix(r, pool);
  blind.forEach((q) => { S.hands[q] = S.hands[q].map(() => pool.pop()); });
  if (S.removed) S.removed = pool.pop();
  S.deck = pool;
  // người khác đã xem lá nào thì lá đó đổi theo tay bài mới
  for (let a = 0; a < S.n; a++) for (let b = 0; b < S.n; b++) if (a !== p && S.know[a][b] != null && blind.includes(b)) S.know[a][b] = S.hands[b][0];
  return S;
}
function swapStreet(G, p, r) {
  const S = copy(G), o = 1 - p, pool = S.deck.concat(S.hands[o], S.trade[o], [S.removed], S.secret[o] >= 0 ? [S.secret[o]] : []);
  mix(r, pool);
  S.hands[o] = S.hands[o].map(() => pool.pop()).sort();
  S.trade[o] = S.trade[o].map(() => pool.pop());
  if (S.secret[o] >= 0) S.secret[o] = pool.pop();
  S.removed = pool.pop(); S.deck = pool;
  return S;
}
function swapRail(G, p, r) {
  const S = copy(G), cards = S.deck.slice(), tix = S.tdeck.slice(), others = S.P.map((_, q) => q).filter((q) => q !== p);
  others.forEach((q) => {
    const h = S.P[q].hand; Object.keys(h).forEach((c) => { for (let i = 0; i < h[c]; i++) cards.push(c); });
    tix.push(...S.P[q].tickets); if (S.pend[q]) tix.push(...S.pend[q].ids);
  });
  mix(r, cards); mix(r, tix);
  others.forEach((q) => {
    const h = S.P[q].hand; let n = E.handSize(S, q);
    Object.keys(h).forEach((c) => { h[c] = 0; });
    while (n--) h[cards.pop()]++;
    S.P[q].tickets = S.P[q].tickets.map(() => tix.pop());
    if (S.pend[q]) S.pend[q].ids = S.pend[q].ids.map(() => tix.pop());
  });
  S.deck = cards; S.tdeck = tix;
  return S;
}

test('Máy Thư Tình: tráo hết bài ẩn thì vẫn đánh y như cũ (3 mức, 2–4 người)', () => {
  let looked = 0, changed = 0;
  for (const level of ['easy', 'medium', 'hard']) for (const n of [2, 3, 4]) for (let g = 0; g < (level === 'hard' ? 2 : 25); g++) {
    const r = dice(g * 31 + n), G = LL.newGame({ n, seed: g * 101 + n, level });
    for (let k = 0; k < (level === 'hard' ? 14 : 60) && G.phase === 'play'; k++) {
      LL.beginTurn(G);
      const p = G.cur, S = swapLetters(G, p, r), a = LL.aiChoose(copy(G), p), b = LL.aiChoose(S, p);
      assert.deepStrictEqual(b, a, level + ' ' + n + ' người, ván ' + g + ' lượt ' + k);
      looked++; if (JSON.stringify(S.hands) !== JSON.stringify(G.hands)) changed++;
      LL.play(G, a);
      if (G.phase === 'roundEnd') LL.nextRound(G);
    }
  }
  assert.ok(looked > 1500 && changed > looked / 2, looked + ' lượt, ' + changed + ' lượt có bài đổi');
});

test('Máy Phố Geisha: tráo hết bài ẩn thì vẫn chọn y như cũ, cả lúc ra bài lẫn lúc nhận quà (3 mức)', () => {
  let looked = 0;
  HK.HARD_N = 6;
  try {
    for (const level of ['easy', 'medium', 'hard']) for (let g = 0; g < (level === 'hard' ? 5 : 40); g++) {
      const r = dice(g + 7), G = HK.newGame({ seed: g * 77 + 5, level });
      for (let k = 0; k < 40 && G.phase === 'play'; k++) {
        if (G.step === 'draw') { HK.draw(G); continue; }
        const reply = G.step === 'respond', p = reply ? 1 - G.pend.by : G.cur, f = reply ? HK.aiRespond : HK.aiChoose;
        const a = f(copy(G), p);
        for (let i = 0; i < 2; i++) { assert.deepStrictEqual(f(swapStreet(G, p, r), p), a, level + ' ván ' + g + ' bước ' + k); looked++; }
        if (reply) HK.respond(G, a); else HK.act(G, HK.toAct(a));
        if (G.phase === 'roundEnd') HK.nextRound(G);
      }
    }
  } finally { delete HK.HARD_N; }
  assert.ok(looked > 1500, String(looked));
});

test('Máy Tàu Xuyên Âu: tráo bài, vé của người khác và cả hai chồng rút thì vẫn đi y như cũ (3 mức, 2–5 người)', () => {
  // chỉ so việc máy CHỌN làm; lá rút lên được và 3 lá lật ở hầm thì dĩ nhiên khác nhau
  const choice = (S, p) => {
    const early = !!S.pend[p], had = S.P[p].tickets.length;
    S.ev = []; E.aiStep(S, p);
    if (early) return S.P[p].tickets.slice(had);
    const e = S.ev.filter((x) => x.t !== 'reshuffle')[0] || {};
    return [e.t, e.slot, e.route, e.city, e.cards];
  };
  let looked = 0;
  for (const level of ['easy', 'medium', 'hard']) for (const n of [2, 3, 4, 5]) for (let g = 0; g < 2; g++) {
    const r = dice(g * 13 + n), G = E.newGame({ n, seed: g * 997 + n, level });
    for (let k = 0; k < 900 && G.phase !== 'over'; k++) {
      const w = G.pend.findIndex((x) => x), p = w >= 0 ? w : G.cur;
      if (k % 3 === 0 || w >= 0) { assert.deepStrictEqual(choice(swapRail(G, p, r), p), choice(copy(G), p), level + ' ' + n + ' người, bước ' + k); looked++; }
      if (!E.aiStep(G, p)) E.pass(G);
    }
    assert.strictEqual(G.phase, 'over');
  }
  assert.ok(looked > 1000, String(looked));
});

test('Nhật ký và lời báo không kể bài úp của máy', () => {
  // Tàu Xuyên Âu: máy rút úp, giữ vé
  const names = Object.values(T.COLOR_NAME), cities = Object.values(T.CITY_DATA).map((c) => c[0]);
  assert.ok(names.length === 10 && cities.length > 40 && cities.every(Boolean));
  for (let g = 0; g < 6; g++) {
    const G = E.newGame({ n: 4, seed: g + 50, level: 'hard' });
    for (let k = 0; k < 700 && G.phase !== 'over'; k++) {
      const w = G.pend.findIndex((x) => x), p = w >= 0 ? w : G.cur;
      G.log = []; G.ev = [];
      if (!E.aiStep(G, p)) E.pass(G);
      const blind = p > 0 && G.ev.some((e) => e.t === 'draw' && e.slot < 0), tix = p > 0 && (w >= 0 || G.ev.some((e) => e.t === 'tickets'));
      const said = G.log.filter((l) => l.p === p).map((l) => l.msg).join(' ');
      if (blind) assert.ok(!names.some((c) => said.includes('lá ' + c)), said);
      if (tix) assert.ok(!cities.some((c) => said.includes(c)), said);
    }
  }
  // Thư Tình: Mục sư, Nhà vua của máy với máy, Nam tước hoà không được nói tên lá đang cầm
  const court = (hands) => { const S = LL.newGame({ n: 3, seed: 3 }); S.hands = hands; S.cur = 1; S.drawn = true; S.know = S.know.map((x) => x.map(() => null)); S.discards = [[], [], []]; S.log = []; return S; };
  [[[4], [2, 8], [7]], [[4], [6, 8], [7]], [[4], [3, 5], [5]]].forEach((hands) => {
    const S = court(hands), c = hands[1][0], pl = { i: 0, target: 2 };
    assert.ok(LL.play(S, pl).ok);
    const said = S.log.map((l) => l.msg).join(' ');
    Object.entries(LL.NAMES).forEach(([v, nm]) => { if (+v !== c) assert.ok(!said.includes(nm), said); });
  });
  // Phố Geisha: Bí mật và Đổi chác chỉ nói số lá
  const H = HK.newGame({ seed: 4 }); H.cur = 1; H.step = 'draw'; HK.draw(H); H.log = [];
  HK.act(H, { a: 0, cards: [0] }); assert.strictEqual(H.log[0].msg, 'Máy úp 1 lá làm Bí mật.');
});
