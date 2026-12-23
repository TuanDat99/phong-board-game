/* Mười người chơi giả, mỗi người một tính, ngồi chung bàn đấu với nhau ở cả 3 game.
   Trọng tài ở đây có bộ luật RIÊNG (viết lại từ docs/rules, không gọi hàm luật của engine): trước mỗi nước nó tự liệt kê
   nước nào được đi, rồi thử cả nước đúng lẫn nước bậy trên bản sao. Game cho nước sai, chặn nước đúng, hay báo lỗi mà vẫn
   làm đổi bàn cờ đều bị bắt. Chơi nhiều hơn: GAMES=20 node --test tests/players.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games');
['ttr/map.js', 'ttr/map-pos.js', 'ttr/engine.js', 'loveletter/engine.js', 'geisha/engine.js'].forEach((f) => require(path.join(DIR, f)));
const T = globalThis.TTR, E = T.G, LL = globalThis.LL, HK = globalThis.HK;
const eq = assert.deepStrictEqual, is = assert.ok, MORE = +process.env.GAMES || 1;
const copy = (x) => JSON.parse(JSON.stringify(x));
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const any = (r, a) => a[Math.floor(r() * a.length)];
const top = (a, f) => a.reduce((b, x) => (b === undefined || f(x) > f(b) ? x : b), undefined);
const seats = (r, n) => { const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; for (let i = 9; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const NAME = ['An cẩn thận', 'Bình thường', 'Chi mới chơi', 'Dũng liều', 'Em ôm bài', 'Phúc mê vé', 'Giang mê nhà ga', 'Hà bấm loạn', 'Khoa sợ hầm', 'Lan phá đám'];

/* ---------- Tàu Xuyên Âu ---------- */
const CITY = Object.keys(T.CITY_DATA);
function railLegal(G) {
  const p = G.cur, h = G.P[p].hand, out = [];
  if (G.phase === 'tunnel') {
    const t = G.tunnel, left = (c) => h[c] - (c === t.pay.color ? t.pay.n : c === 'loco' ? t.pay.loco : 0);
    out.push({ k: 'tunnel', yes: false });
    for (let l = 0; l <= t.extra; l++) { const n = t.extra - l; if (l <= left('loco') && (n === 0 || (t.pay.color && n <= left(t.pay.color)))) out.push({ k: 'tunnel', yes: true, n, l }); }
    return out;
  }
  if (G.pend[p]) return [{ k: 'keep' }];
  G.faceUp.forEach((c, i) => { if (c && !(G.sub === 1 && c === 'loco')) out.push({ k: 'up', i }); });
  if (G.deck.length + G.discard.length) out.push({ k: 'deck' });
  if (G.sub === 1) return out;
  if (G.tdeck.length) out.push({ k: 'tickets' });
  T.ROUTES.forEach((x) => {
    if (G.owner[x.id] >= 0 || G.P[p].trains < x.len) return;
    if (x.twin >= 0 && G.owner[x.twin] >= 0 && (G.n < 4 || G.owner[x.twin] === p)) return;
    for (let l = x.ferry || 0; l <= Math.min(x.len, h.loco); l++) {
      if (l === x.len) out.push({ k: 'claim', id: x.id, color: null, loco: l });
      else T.COLORS.forEach((c) => { if ((x.color === 'gray' || x.color === c) && h[c] >= x.len - l) out.push({ k: 'claim', id: x.id, color: c, loco: l }); });
    }
  });
  const cost = 4 - G.P[p].stations;
  if (cost <= 3) CITY.forEach((c) => {
    if (G.station[c] !== undefined) return;
    for (let l = 0; l <= Math.min(cost, h.loco); l++) {
      if (l === cost) out.push({ k: 'station', c, color: null, loco: l }); else T.COLORS.forEach((x) => { if (h[x] >= cost - l) out.push({ k: 'station', c, color: x, loco: l }); });
    }
  });
  return out.length ? out : [{ k: 'pass' }];
}
const railDo = (G, m) => ({
  up: () => E.drawFaceUp(G, m.i), deck: () => E.drawDeck(G), tickets: () => E.drawTickets(G), pass: () => E.pass(G),
  claim: () => E.claim(G, m.id, { color: m.color, loco: m.loco }), station: () => E.station(G, m.c, { color: m.color, loco: m.loco }),
  keep: () => E.keepTickets(G, G.cur, m.ids || G.pend[G.cur].ids.slice(0, 1)),
  tunnel: () => (m.yes ? E.tunnelPay(G, true, G.tunnel ? G.tunnel.ways.findIndex((w) => w.n === m.n && w.loco === m.l) : 0) : E.tunnelPay(G, false))
})[m.k]();
const railKey = (m) => [m.k, m.i, m.id, m.c, m.color, m.loco, m.yes, m.n, m.l].join();
// một nước bất kỳ trong mọi thứ bấm được, phần lớn là nước sai
function railAny(G, r) {
  const col = any(r, T.COLORS.concat(null)), loco = Math.floor(r() * 5);
  return any(r, [{ k: 'up', i: Math.floor(r() * 5) }, { k: 'deck' }, { k: 'tickets' }, { k: 'pass' }, { k: 'claim', id: Math.floor(r() * T.ROUTES.length), color: col, loco }, { k: 'claim', id: Math.floor(r() * T.ROUTES.length), color: col, loco: 0 }, { k: 'station', c: any(r, CITY), color: col, loco: Math.floor(r() * 4) }]);
}
function railPick(who, G, ms, r) {
  const p = G.cur, of = (k) => ms.filter((m) => m.k === k), len = (m) => T.ROUTES[m.id].len, cards = E.handSize(G, p);
  const claims = of('claim'), draw = of('up').concat(of('deck')), thrifty = (a) => a.filter((m) => m.loco === Math.min(...a.filter((x) => x.id === m.id && x.c === m.c).map((x) => x.loco)));
  if (G.phase === 'tunnel') return who === 8 ? ms[0] : ms[ms.length - 1];
  if (G.pend[p]) return { k: 'keep', ids: G.pend[p].ids.slice(0, who === 5 ? 3 : 1) };
  if (who === 3 && claims.length) return top(claims, len);
  if (who === 4 && cards < 24 && draw.length) return any(r, draw);
  if (who === 5 && of('tickets').length && r() < 0.12) return of('tickets')[0];
  if (who === 6 && of('station').length && r() < 0.25) return any(r, thrifty(of('station')));
  if (who === 7) return any(r, ms);
  if (who === 8) { const flat = claims.filter((m) => !T.ROUTES[m.id].tunnel); if (flat.length) return top(thrifty(flat), len); }
  if (who === 9 && claims.length) { const near = claims.filter((m) => { const x = T.ROUTES[m.id]; return T.ADJ[x.a].concat(T.ADJ[x.b]).some((id) => G.owner[id] >= 0 && G.owner[id] !== p); }); if (near.length) return any(r, near); }
  if (claims.length && (cards > 12 || r() < 0.5)) return top(thrifty(claims), len);
  return draw.length ? any(r, draw) : any(r, ms);
}
test('Tàu Xuyên Âu: 10 người chơi đấu chéo bàn 2–5 người, trọng tài soát từng nước', () => {
  let moves = 0, wrong = 0, mixes = 0, mixed = 0; const won = Array(10).fill(0), sat = Array(10).fill(0), ends = { toa: 0, 'bí': 0 };
  for (let g = 0; g < 28 * MORE; g++) {
    let mix = 0, last = null;
    const r = dice(g + 11), n = 2 + g % 4, who = seats(r, n), G = E.newGame({ n, seed: g * 53 + 7 });
    for (let q = 0; q < n; q++) E.keepTickets(G, q, G.pend[q].ids.slice(0, 2));
    for (let k = 0; k < 5000 && G.phase !== 'over'; k++) {
      const p = G.cur, ms = railLegal(G), ok = new Set(ms.map(railKey));
      if (G.phase === 'play' && !G.pend[p]) {
        for (let i = 0; i < 3; i++) {
          const m = railAny(G, r), S = copy(G), was = JSON.stringify(S), res = railDo(S, m);
          eq(res.ok, ok.has(railKey(m)), NAME[who[p]] + ' thử ' + JSON.stringify(m) + ': ' + res.msg);
          if (!res.ok) { is(res.msg); eq(JSON.stringify(S), was, 'báo lỗi mà bàn cờ vẫn đổi'); wrong++; }
        }
        // danh sách trả bài trên giao diện phải đúng bằng danh sách của trọng tài
        const id = Math.floor(r() * T.ROUTES.length), c = any(r, CITY);
        eq(G.sub === 0 && E.canClaim(G, p, id) ? E.payOptions(G, p, id).length : 0, ms.filter((m) => m.id === id).length);
        if (G.sub === 0) eq(E.stationOptions(G, p, c).length, ms.filter((m) => m.c === c).length);
      }
      const e = who[p] < 3, m = e ? null : railPick(who[p], G, ms, r), had = G.turnNo;
      if (e) { G.level = ['hard', 'medium', 'easy'][who[p]]; if (!E.aiStep(G, p)) E.pass(G); } else { const res = railDo(G, m); is(res.ok, NAME[who[p]] + ' ' + JSON.stringify(m) + ': ' + res.msg); }
      // lấy 1 Đầu máy ngửa là hết lượt; lá thường thì còn lá thứ hai
      const d = G.ev.filter((x) => x.t === 'draw')[0];
      if (d && G.phase === 'play' && m && m.k === 'up' && d.card === 'loco') eq(G.turnNo, had + 1);
      // hết chồng rút thì xáo chồng bỏ thành chồng mới và ván vẫn tiếp tục; lúc nào cũng đủ 110 lá
      mix += G.ev.filter((x) => x.t === 'reshuffle').length;
      eq(G.deck.length + G.discard.length + G.faceUp.filter(Boolean).length + G.P.reduce((s, _, q) => s + E.handSize(G, q), 0) + (G.tunnel ? G.tunnel.revealed.length : 0), 110);
      if (G.ev.some((x) => x.t === 'final')) { is(G.P[p].trains <= 2, 'báo lượt cuối khi còn ' + G.P[p].trains + ' toa'); last = G.turnNo; }
      G.ev = []; moves++;
    }
    // chỉ có hai cách hết ván: có người còn từ 2 toa trở xuống (rồi mỗi người đúng một lượt cuối), hoặc cả bàn không ai đi được nước nào
    if (last === null) { is(G.passes >= n, 'hết ván mà không ai còn ≤ 2 toa'); ends['bí']++; } else { if (G.passes < n) eq(G.turnNo - last, n - 1); ends.toa++; }
    mixes += mix; if (mix) mixed++;
    eq(G.phase, 'over', 'bàn ' + who.map((w) => NAME[w]).join(', ') + ' không kết thúc');
    who.forEach((w) => { sat[w]++; }); G.result.winners.forEach((p) => { won[who[p]]++; });
  }
  is(moves > 3000 && wrong > 3000, moves + ' nước, ' + wrong + ' lần thử nước sai');
  is(mixed > 5, 'ít ván phải xáo lại bài quá: ' + mixed);
  if (MORE > 1) console.log('TTR xáo lại ' + mixes + ' lần trong ' + mixed + '/' + 28 * MORE + ' ván · hết ván vì: ' + JSON.stringify(ends));
  if (MORE > 1) console.log('TTR ' + moves + ' nước, ' + wrong + ' nước sai bị chặn · ' + NAME.map((x, i) => x + ' ' + won[i] + '/' + sat[i]).join(' · '));
});

/* ---------- Thư Tình Hoàng Cung ---------- */
function letterLegal(G) {
  const p = G.cur, h = G.hands[p], must = h.includes(7) && (h.includes(5) || h.includes(6)), out = [];
  const foes = G.hands.map((_, q) => q).filter((q) => q !== p && !G.out[q] && !G.protect[q]);
  h.forEach((v, i) => {
    if (must && v !== 7) return;
    if ([4, 7, 8].includes(v)) out.push({ i });
    else if (v === 5) foes.concat(p).forEach((q) => out.push({ i, target: q }));
    else if (!foes.length) out.push({ i, none: true });
    else foes.forEach((q) => { if (v === 1) for (let c = 2; c <= 8; c++) out.push({ i, target: q, guess: c }); else out.push({ i, target: q }); });
  });
  return out;
}
const letKey = (m) => [m.i, m.target == null ? '-' : m.target, m.guess || 0].join();
function letterPick(who, G, ms, r) {
  const h = G.hands[G.cur], v = (m) => h[m.i], safe = ms.filter((m) => v(m) !== 8 && !(v(m) === 5 && m.target === G.cur && h[1 - m.i] === 8)), a = safe.length ? safe : ms;
  if (who === 3) return top(a, (m) => [0, 5, 1, 9, 0, 6, 4, 1, 0][v(m)] + r());         // Dũng: so bài, tấn công
  if (who === 4) return top(a, (m) => (v(m) === 4 ? 9 : -v(m)) + r());                   // Em: giữ lá to
  if (who === 5) return top(a, (m) => (v(m) === 2 ? 9 : 0) + r());                       // Phúc: thích xem trộm
  if (who === 6) return top(a, (m) => (v(m) === 4 ? 9 : 0) + r());                       // Giang: thích được bảo vệ
  if (who === 8) return top(a, (m) => (v(m) === 3 ? -9 : 0) + r());                      // Khoa: sợ so bài
  if (who === 9) return top(a, (m) => (m.target != null ? G.tokens[m.target] * 3 : 0) + r()); // Lan: nhắm người dẫn đầu
  return any(r, ms);                                                                     // Hà: bấm loạn, kể cả tự bỏ Công chúa
}
test('Thư Tình: 10 người chơi đấu chéo bàn 2–4 người, thử mọi cách đánh kể cả cách sai', () => {
  let moves = 0, wrong = 0; const won = Array(10).fill(0), sat = Array(10).fill(0);
  for (let g = 0; g < 60 * MORE; g++) {
    const r = dice(g + 5), n = 2 + g % 3, who = seats(r, n), G = LL.newGame({ n, seed: g * 71 + 3 });
    for (let k = 0; k < 1500 && G.phase !== 'gameEnd'; k++) {
      if (G.phase === 'roundEnd') { LL.nextRound(G); continue; }
      LL.beginTurn(G);
      const p = G.cur, ms = letterLegal(G), ok = new Set(ms.map(letKey)), was = JSON.stringify(G);
      eq(new Set(LL.legalPlays(G, p).map(letKey)), ok);
      if (k % 4 === 0) for (let i = 0; i < 2; i++) for (const target of [undefined, 0, 1, 2, 3]) for (const guess of [undefined, 1, 2, 5, 8, 9]) {
        const m = { i, target, guess }; if (ok.has(letKey(m))) continue;
        // đoán kèm một lá không phải Cận vệ thì con số thừa; chỉ xét nước mà bỏ số đi vẫn sai
        if (G.hands[p][i] !== 1 && ok.has(letKey({ i, target }))) continue;
        const S = JSON.parse(was); eq(LL.play(S, m).ok, false, NAME[who[p]] + ' ' + JSON.stringify([G.hands[p], m])); eq(JSON.stringify(S), was); wrong++;
      }
      if (who[p] < 3) { G.level = ['medium', 'medium', 'easy'][who[p]]; is(LL.play(G, LL.aiChoose(G, p)).ok); } else is(LL.play(G, letterPick(who[p], G, ms, r)).ok);
      G.ev = []; moves++;
    }
    eq(G.phase, 'gameEnd'); who.forEach((w) => { sat[w]++; }); won[who[G.winner]]++;
  }
  is(moves > 3000 && wrong > 20000, moves + ', ' + wrong);
  if (MORE > 1) console.log('LL ' + moves + ' nước, ' + wrong + ' nước sai bị chặn · ' + NAME.map((x, i) => x + ' ' + won[i] + '/' + sat[i]).join(' · '));
});

/* ---------- Phố Geisha ---------- */
const VAL = [2, 2, 2, 3, 3, 4, 5], PAIRS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
function streetPick(who, G, r) {
  const p = G.cur, h = G.hands[p], free = [0, 1, 2, 3].filter((a) => !G.used[p][a] && h.length > a);
  const order = h.map((_, i) => i).sort((x, y) => (who === 4 || who === 6 ? VAL[h[x]] - VAL[h[y]] : who === 3 ? VAL[h[y]] - VAL[h[x]] : r() - 0.5));
  const a = who === 3 ? free[free.length - 1] : who === 8 ? free[0] : any(r, free);
  return { a, cards: order.slice(0, a + 1), groups: a === 3 ? any(r, PAIRS) : undefined };
}
test('Phố Geisha: 10 người chơi đấu vòng tròn, thử cả nước sai', () => {
  let moves = 0, wrong = 0; const won = Array(10).fill(0), sat = Array(10).fill(0);
  for (let g = 0; g < 90 * MORE; g++) {
    const r = dice(g + 9), a = g % 10, who = [a, (a + 1 + Math.floor(g / 10) % 9) % 10], G = HK.newGame({ seed: g * 37 + 2 });
    for (let k = 0; k < 2000 && G.phase !== 'gameEnd'; k++) {
      if (G.phase === 'roundEnd') { HK.nextRound(G); continue; }
      const p = G.step === 'respond' ? 1 - G.pend.by : G.cur, lv = ['hard', 'medium', 'easy'][who[p]]; G.level = lv === 'hard' ? 'medium' : lv || 'medium';
      const was = JSON.stringify(G), h = G.hands[G.cur].length;
      [0, 1, 2, 3].forEach((x) => { eq(HK.canUse(G, G.cur, x), G.step === 'act' && !G.used[G.cur][x] && h > x); eq(HK.canUse(G, 1 - G.cur, x), false); });
      const bad = [{ a: 4, cards: [0] }, { a: -1, cards: [] }, { a: 0, cards: [] }, { a: 0, cards: [h] }, { a: 1, cards: [0, 0] }, { a: 2, cards: [0, 1] }, { a: 3, cards: [0, 1, 2, 3], groups: [[0, 1], [1, 2]] }, { a: 3, cards: [0, 1, 2, 3], groups: [[0, 1, 2], [3]] }];
      if (G.step === 'act') [0, 1, 2, 3].forEach((x) => { if (G.used[p][x]) bad.push({ a: x, cards: Array.from({ length: x + 1 }, (_, i) => i) }); });
      if (k % 3 === 0) bad.forEach((m) => { eq(HK.act(G, m).ok, false, JSON.stringify(m)); eq(JSON.stringify(G), was); wrong++; });
      if (G.step === 'draw') is(HK.draw(G));
      else if (G.step === 'respond') { const n = G.pend.kind === 'gift' ? 3 : 2; is(HK.respond(G, who[p] < 3 ? HK.aiRespond(G, p) : Math.floor(r() * n)).ok); } else is(HK.act(G, who[p] < 3 ? HK.toAct(HK.aiChoose(G, p)) : streetPick(who[p], G, r)).ok);
      G.ev = []; moves++;
    }
    eq(G.phase, 'gameEnd'); who.forEach((w) => { sat[w]++; }); won[who[G.winner]]++;
  }
  is(moves > 3000 && wrong > 3000, moves + ', ' + wrong);
  if (MORE > 1) console.log('HK ' + moves + ' nước, ' + wrong + ' nước sai bị chặn · ' + NAME.map((x, i) => x + ' ' + won[i] + '/' + sat[i]).join(' · '));
});
