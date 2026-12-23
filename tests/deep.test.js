/* Kiểm tra sâu: tính lại bằng một cách KHÁC hẳn engine rồi so, trên bàn cờ và ván đấu ngẫu nhiên.
   Khác nhau ở bất kỳ đâu nghĩa là một trong hai bên hiểu sai luật (docs/rules/<id>.md). */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games');
['ttr/map.js', 'ttr/map-pos.js', 'ttr/engine.js', 'loveletter/engine.js', 'geisha/engine.js'].forEach((f) => require(path.join(DIR, f)));
const T = globalThis.TTR, E = T.G, LL = globalThis.LL, HK = globalThis.HK;
const eq = assert.deepStrictEqual, is = assert.ok;
const copy = (x) => JSON.parse(JSON.stringify(x));
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const any = (r, a) => a[Math.floor(r() * a.length)];
const sum = (a) => a.reduce((s, x) => s + x, 0);

/* ==================== Tàu Xuyên Âu ==================== */
const CITY = Object.keys(T.CITY_DATA);
// nhóm thành phố nối nhau, bằng cách gộp nhóm (engine thì đi loang từ một thành phố)
function groups(ids) {
  const up = {}; CITY.forEach((c) => { up[c] = c; });
  const root = (c) => { while (up[c] !== c) c = up[c]; return c; };
  ids.forEach((id) => { up[root(T.ROUTES[id].a)] = root(T.ROUTES[id].b); });
  return (a, b) => root(a) === root(b);
}
// đường dài nhất bằng quy hoạch động trên tập tuyến: đi hết tập S và dừng ở v được không (engine thì thử từng đường)
function longestBySets(ids) {
  const n = ids.length, r = ids.map((id) => T.ROUTES[id]), ends = Array.from({ length: 1 << n }, () => new Set());
  let best = 0;
  r.forEach((x, i) => { ends[1 << i].add(x.a); ends[1 << i].add(x.b); });
  for (let s = 1; s < 1 << n; s++) {
    if (!ends[s].size) continue;
    best = Math.max(best, sum(r.map((x, i) => (s >> i & 1 ? x.len : 0))));
    r.forEach((x, i) => { if (s >> i & 1) return; if (ends[s].has(x.a)) ends[s | 1 << i].add(x.b); if (ends[s].has(x.b)) ends[s | 1 << i].add(x.a); });
  }
  return best;
}
const owned = (G, p) => T.ROUTES.filter((x) => G.owner[x.id] === p).map((x) => x.id);
// một mảng tuyến dính nhau (dễ có vòng, ngã ba), lan ra từ một thành phố
function patch(r, n) {
  const got = new Set(), at = [any(r, CITY)];
  for (let k = 0; k < 300 && got.size < n; k++) {
    const id = any(r, T.ADJ[any(r, at)]), x = T.ROUTES[id];
    if (x.twin >= 0 && got.has(x.twin)) continue;
    got.add(id); at.push(x.a, x.b);
  }
  return [...got];
}

test('TTR đường dài nhất: 400 mạng ngẫu nhiên có vòng và ngã ba, khớp cách tính bằng tập con', () => {
  const r = dice(1);
  for (let k = 0; k < 400; k++) {
    const G = E.newGame({ n: 3, seed: k }), ids = patch(r, 1 + Math.floor(r() * 10));
    ids.forEach((id) => { G.owner[id] = 1; });
    const got = E.longestRoute(G, 1);
    eq(got.len, longestBySets(ids), ids.join());
    eq(sum(got.ids.map((id) => T.ROUTES[id].len)), got.len); eq(new Set(got.ids).size, got.ids.length);
    eq(E.longestRoute(G, 0).len, 0);
  }
});

test('TTR nối vé: mọi cặp thành phố trên 60 bàn ngẫu nhiên, khớp cách gộp nhóm', () => {
  const r = dice(2);
  for (let k = 0; k < 60; k++) {
    const G = E.newGame({ n: 4, seed: k });
    T.ROUTES.forEach((x) => { const o = Math.floor(r() * 6) - 1; G.owner[x.id] = o > 3 ? -1 : o; });
    for (let p = 0; p < 4; p++) {
      const same = groups(owned(G, p));
      for (let i = 0; i < 80; i++) {
        const a = any(r, CITY), b = any(r, CITY);
        eq(E.connected(G, p, a, b), same(a, b)); eq(E.pathBetween(G, p, a, b) !== null, same(a, b));
      }
    }
  }
});

// thử hết mọi cách cho từng ga mượn 0 hoặc 1 tuyến của người khác, không hai ga mượn cùng một tuyến
function stationsByHand(G, p) {
  const cities = Object.keys(G.station).filter((c) => G.station[c] === p), mine = owned(G, p);
  let ways = [[]];
  cities.forEach((c) => {
    const can = T.ROUTES.filter((x) => (x.a === c || x.b === c) && G.owner[x.id] >= 0 && G.owner[x.id] !== p).map((x) => x.id);
    ways = ways.flatMap((w) => [w].concat(can.filter((id) => !w.includes(id)).map((id) => w.concat(id))));
  });
  return ways.map((w) => {
    const same = groups(mine.concat(w)), done = G.P[p].tickets.map((id) => T.TICKETS[id]).filter((t) => same(t.a, t.b));
    return { s: 2 * sum(done.map((t) => t.pts)) - sum(G.P[p].tickets.map((id) => T.TICKETS[id].pts)), done: done.length };
  }).sort((a, b) => b.s - a.s || b.done - a.done)[0];
}
test('TTR nhà ga: 250 bàn đông, 0–3 ga, chọn được cách mượn tốt nhất trong mọi cách', () => {
  const r = dice(3); let helped = 0;
  for (let k = 0; k < 250; k++) {
    const G = E.newGame({ n: 4, seed: k });
    T.ROUTES.forEach((x) => { G.owner[x.id] = r() < 0.2 ? -1 : r() < 0.4 ? 2 : Math.floor(r() * 4); });
    for (let i = 0; i < k % 4; i++) G.station[any(r, CITY)] = 2;
    G.station[any(r, CITY)] = 1;
    G.P[2].tickets = Array.from({ length: 6 }, () => Math.floor(r() * T.TICKETS.length)).filter((x, i, a) => a.indexOf(x) === i);
    const got = E.bestStations(G, 2), want = stationsByHand(G, 2);
    eq([got.s, got.done], [want.s, want.done], 'bàn ' + k);
    eq(new Set(Object.values(got.via)).size, Object.values(got.via).length);
    Object.entries(got.via).forEach(([c, id]) => { is(T.ROUTES[id].a === c || T.ROUTES[id].b === c); is(G.owner[id] >= 0 && G.owner[id] !== 2); });
    if (Object.keys(got.via).length) helped++;
  }
  is(helped > 30, String(helped));
});

// "trọng tài": chỉ nghe G.ev, tự ghi sổ riêng, cuối ván tự cộng điểm
function referee(G) {
  const S = { trains: G.P.map(() => 45), st: G.P.map(() => 3), route: G.P.map(() => 0), hand: G.P.map((P) => Object.assign({}, P.hand)), turns: [], trigger: -1 };
  return {
    S,
    hear(ev, p, turnOver) {
      ev.forEach((e) => {
        if (e.t === 'draw') S.hand[e.p][e.card]++;
        if (e.t === 'claim' || e.t === 'station') e.cards.forEach((c) => { S.hand[e.p][c]--; is(S.hand[e.p][c] >= 0); });
        if (e.t === 'claim') { const n = T.ROUTES[e.route].len; S.trains[e.p] -= n; S.route[e.p] += { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 }[n]; is(S.trains[e.p] >= 0); }
        if (e.t === 'station') { eq(e.cards.length, 4 - S.st[e.p]); S.st[e.p]--; }
      });
      if (turnOver) { S.turns.push(p); if (S.trigger < 0 && S.trains[p] <= 2) S.trigger = S.turns.length; }
    },
    check(G) {
      G.P.forEach((P, p) => { eq(P.hand, S.hand[p]); eq([P.trains, P.stations, P.score], [S.trains[p], S.st[p], S.route[p]]); });
      const cards = sum(G.P.map((_, p) => E.handSize(G, p))) + G.deck.length + G.discard.length + G.faceUp.filter(Boolean).length + (G.tunnel ? G.tunnel.revealed.length : 0);
      eq(cards, 110);
      // tuyến đôi: 2–3 người chỉ một làn; 4–5 người thì không ai có cả hai làn
      T.ROUTES.forEach((x) => { if (x.twin >= 0 && G.owner[x.id] >= 0 && G.owner[x.twin] >= 0) { is(G.n >= 4); is(G.owner[x.id] !== G.owner[x.twin]); } });
    }
  };
}
// một nước đi hợp lệ bất kỳ (kể cả nước dở: gom bài, bỏ hầm, đặt ga bừa)
function railMove(G, r) {
  const p = G.cur;
  if (G.phase === 'tunnel') return E.tunnelPay(G, r() < 0.8, G.tunnel.ways.length ? Math.floor(r() * G.tunnel.ways.length) : null);
  if (G.pend[p]) return E.keepTickets(G, p, G.pend[p].ids.slice(0, G.pend[p].min + Math.floor(r() * 2)));
  if (G.sub === 0) {
    const can = T.ROUTES.filter((x) => E.affordable(G, p, x.id)).map((x) => x.id);
    if (can.length && r() < 0.75) { const id = any(r, can); return E.claim(G, id, any(r, E.payOptions(G, p, id))); }
    if (r() < 0.04 && G.tdeck.length) return E.drawTickets(G);
    if (r() < 0.05) { const c = any(r, CITY), o = E.stationOptions(G, p, c); if (o.length) return E.station(G, c, any(r, o)); }
  }
  const up = [0, 1, 2, 3, 4].filter((i) => G.faceUp[i] && (G.sub === 0 || G.faceUp[i] !== 'loco'));
  if (up.length && r() < 0.5) return E.drawFaceUp(G, any(r, up));
  if (G.deck.length + G.discard.length) return E.drawDeck(G);
  if (up.length) return E.drawFaceUp(G, any(r, up));
  if (G.sub === 0 && G.tdeck.length) return E.drawTickets(G);
  return E.pass(G);
}
test('TTR cả ván: trọng tài ghi sổ riêng khớp từng nước; lượt cuối đúng 1 lượt mỗi người; điểm và người thắng tự tính lại', () => {
  let byTunnel = 0;
  for (const n of [2, 3, 4, 5]) for (let g = 0; g < 14; g++) {
    const r = dice(g * 17 + n), G = E.newGame({ n, seed: g * 41 + n, level: ['easy', 'medium', 'hard'][g % 3] });
    for (let q = 0; q < n; q++) E.keepTickets(G, q, G.pend[q].ids.slice(0, 2 + g % 3));
    const J = referee(G); G.ev = [];
    let steps = 0;
    while (G.phase !== 'over' && steps++ < 6000) {
      const p = G.cur, turn = G.turnNo;
      if (g % 2 && p % 2) { if (!E.aiStep(G, p)) E.pass(G); } else { const res = railMove(G, r); is(res.ok, res.msg); }
      const ev = G.ev.splice(0), had = J.S.trigger;
      J.hear(ev, p, G.turnNo !== turn || G.phase === 'over');
      if (had < 0 && J.S.trigger > 0 && ev.some((e) => e.t === 'claim' && T.ROUTES[e.route].tunnel)) byTunnel++;
      if (steps % 5 === 0 || G.phase === 'over') J.check(G);
    }
    eq(G.phase, 'over');
    const S = J.S;
    if (S.trigger > 0) {
      const last = S.turns.slice(S.trigger), by = S.turns[S.trigger - 1];
      eq(last, Array.from({ length: n }, (_, i) => (by + 1 + i) % n), 'sau khi có người còn ≤ 2 toa, mỗi người đúng một lượt, người đó đi cuối');
    }
    const long = G.P.map((_, p) => E.longestRoute(G, p).len), top = Math.max(...long);
    const total = G.P.map((P, p) => S.route[p] + stationsByHand(G, p).s + 4 * S.st[p] + (top > 0 && long[p] === top ? 10 : 0));
    G.result.players.forEach((x, p) => { eq(x.total, total[p]); if (owned(G, p).length <= 12) eq(long[p], longestBySets(owned(G, p))); });
    is(G.result.winners.every((w) => total[w] === Math.max(...total)));
  }
  is(byTunnel > 0, 'phải có ván mà đường hầm mở ra lượt cuối');
});

/* ==================== Thư Tình Hoàng Cung ==================== */
test('LL cả ván: điều được biết luôn đúng, được bảo vệ đúng tới lượt sau, người thắng tự tính lại, vòng sau người thắng đi trước', () => {
  let rounds = 0, ties = 0, sure = 0;
  for (const n of [2, 3, 4]) for (let g = 0; g < 60; g++) {
    const r = dice(g * 7 + n), G = LL.newGame({ n, seed: g * 19 + n });
    const safe = Array(n).fill(false), tokens = Array(n).fill(0);
    for (let k = 0; k < 900 && G.phase === 'play'; k++) {
      const p = G.cur, was = copy(G);
      is(!G.out[p], 'người bị loại không được đi');
      LL.beginTurn(G); safe[p] = false;
      eq(G.protect.map((x, q) => !!x && !G.out[q]), safe.map((x, q) => x && !G.out[q]));
      eq(G.hands[p].length, 2); eq(G.deck.length, was.deck.length - 1);
      const plays = LL.legalPlays(G, p), hand = G.hands[p].slice();
      plays.forEach((x) => { if (x.target != null && x.target !== p) is(!G.out[x.target] && !safe[x.target]); });
      // Nữ bá tước: tự xét lại từ tay bài
      if (hand.includes(7) && (hand.includes(5) || hand.includes(6))) is(plays.every((x) => hand[x.i] === 7)); else eq(new Set(plays.map((x) => x.i)).size, 2);
      const pl = any(r, plays), card = hand[pl.i];
      G.ev = [];
      is(LL.play(G, pl).ok);
      if (card === 4) safe[p] = true;
      eq(G.discards[p][was.discards[p].length], card);
      const live = G.hands.map((h, q) => (G.out[q] ? 0 : h.length));
      if (G.phase === 'play') {
        eq(live.filter((x) => x === 1).length, G.out.filter((x) => !x).length);
        eq(sum(live) + G.deck.length + sum(G.discards.map((d) => d.length)) + G.faceUp.length + (G.removed ? 1 : 0), 16);
        const c = {}; [].concat(...G.hands, G.deck, ...G.discards, G.faceUp, G.removed || []).forEach((v) => { c[v] = (c[v] || 0) + 1; });
        eq(c, { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1 });
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && !G.out[b] && G.know[a][b] != null) { eq(G.know[a][b], G.hands[b][0], 'người ' + a + ' biết sai lá của ' + b); sure++; }
        // vừa xem bằng Mục sư thì phải nhớ
        if (card === 2 && pl.target != null) eq(G.know[p][pl.target], G.hands[pl.target][0]);
        continue;
      }
      // hết vòng: tự tính người thắng
      rounds++;
      const R = G.result, alive = G.out.map((x, q) => q).filter((q) => !G.out[q]);
      const best = alive.map((q) => [R.hands[q][0] * 100 + (alive.length > 1 ? sum(G.discards[q]) : 0), q]), top = Math.max(...best.map((x) => x[0]));
      const win = best.filter((x) => x[0] === top).map((x) => x[1]);
      eq(R.winners.slice().sort(), win); if (win.length > 1) ties++;
      is(alive.length === 1 || G.deck.length === 0, 'còn nhiều người thì chỉ hết vòng khi hết bài');
      win.forEach((w) => { tokens[w]++; }); eq(G.tokens, tokens);
      const goal = { 2: 7, 3: 5, 4: 4 }[n];
      eq(G.phase === 'gameEnd', tokens.some((t) => t >= goal));
      if (G.phase === 'gameEnd') break;
      LL.nextRound(G); safe.fill(false);
      is(win.includes(G.cur), 'người thắng vòng trước đi trước');
      eq([G.faceUp.length, G.deck.length], n === 2 ? [3, 10] : [0, 15 - n]);
    }
    eq(G.phase, 'gameEnd');
  }
  is(rounds > 900 && sure > 1000, [rounds, ties, sure].join());
});

/* ==================== Phố Geisha ==================== */
test('HK cả ván: đủ 21 lá sau mỗi bước, sổ riêng khớp bàn, dấu ủng hộ và người thắng tự tính lại; trả lời bậy không đổi gì', () => {
  const VAL = [2, 2, 2, 3, 3, 4, 5]; let rounds = 0, far = 0;
  for (let g = 0; g < 150; g++) {
    const r = dice(g + 3), G = HK.newGame({ seed: g * 23 + 1 });
    let fav = Array(7).fill(-1), first = G.cur;
    for (let round = 0; round < 60; round++) {
      const board = [Array(7).fill(0), Array(7).fill(0)], hidden = [-1, -1], used = [new Set(), new Set()], order = [];
      while (G.phase === 'play') {
        const p = G.cur;
        if (G.step === 'draw') { eq(HK.act(G, { a: 0, cards: [0] }).ok, false, 'chưa rút thì chưa được dùng thẻ'); order.push(p); is(HK.draw(G)); is(!HK.draw(G)); continue; }
        if (G.step === 'respond') {
          const P = G.pend, q = 1 - P.by, sets = P.kind === 'gift' ? P.cards.map((t) => [t]) : P.groups.map((x) => x.slice());
          const was = JSON.stringify(G);
          [-1, sets.length, 0.5, NaN, null, undefined, '0', [0]].forEach((bad) => { eq(HK.respond(G, bad).ok, false); });
          eq(HK.act(G, { a: 0, cards: [0] }).ok, false); eq(HK.draw(G), false);
          eq(JSON.stringify(G), was);
          const ch = Math.floor(r() * sets.length);
          sets.forEach((s, i) => s.forEach((t) => { board[i === ch ? q : P.by][t]++; }));
          is(HK.respond(G, ch).ok); continue;
        }
        const free = [0, 1, 2, 3].filter((a) => !used[p].has(a) && G.hands[p].length > a), a = any(r, free);
        eq([0, 1, 2, 3].filter((x) => HK.canUse(G, p, x)), free);
        const idx = G.hands[p].map((_, i) => i).sort(() => r() - 0.5).slice(0, a + 1), took = idx.map((i) => G.hands[p][i]);
        const act = { a, cards: idx }; if (a === 3) act.groups = any(r, [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]]);
        is(HK.act(G, act).ok); used[p].add(a);
        if (a === 0) hidden[p] = took[0];
        if (a === 2) eq(G.pend.cards, took);
        if (a === 3) eq(G.pend.groups, act.groups.map((x) => x.map((i) => took[i])));
        if (G.phase === 'play') {
          eq(G.board, board);
          const c = Array(7).fill(0); [].concat(G.deck, ...G.hands, ...G.trade, G.removed, G.secret.filter((x) => x >= 0), G.pend ? (G.pend.cards || G.pend.groups.flat()) : []).forEach((t) => { c[t]++; });
          eq(c.map((x, t) => x + board[0][t] + board[1][t]), VAL);
        }
      }
      rounds++;
      eq(order, Array.from({ length: 8 }, (_, i) => (first + i) % 2)); eq([used[0].size, used[1].size, G.deck.length], [4, 4, 0]);
      hidden.forEach((t, p) => { board[p][t]++; });
      eq(G.board, board); eq([sum(board[0]) + sum(board[1])], [16]);
      fav = fav.map((f, t) => (board[0][t] > board[1][t] ? 0 : board[1][t] > board[0][t] ? 1 : f)); eq(G.favor, fav);
      const pts = [0, 1].map((p) => sum(fav.map((f, t) => (f === p ? VAL[t] : 0)))), num = [0, 1].map((p) => fav.filter((f) => f === p).length);
      const win = pts[0] >= 11 ? 0 : pts[1] >= 11 ? 1 : num[0] >= 4 ? 0 : num[1] >= 4 ? 1 : -1;
      eq(G.phase, win < 0 ? 'roundEnd' : 'gameEnd'); eq(G.winner, win);
      if (win >= 0) break;
      far = Math.max(far, round + 2);
      HK.nextRound(G); first = 1 - first; eq(G.cur, first); eq(G.favor, fav);
    }
    eq(G.phase, 'gameEnd');
  }
  is(rounds > 200 && far >= 3, rounds + ' vòng, ván dài nhất ' + far);
});

/* ==================== Cả ba: lưu giữa chừng rồi chơi tiếp ==================== */
test('Lưu và mở lại ở mọi bước: ván đi tiếp y như không hề dừng', () => {
  const same = (make, step, over, max) => {
    const A = make(); let B = make();
    for (let k = 0; k < max && !over(A); k++) { step(A); B = copy(B); step(B); if (k % 10 === 0) eq(copy(B), copy(A)); }
    eq(copy(B), copy(A));
  };
  for (let g = 0; g < 4; g++) {
    same(() => E.newGame({ n: 2 + g, seed: g + 900 }), (G) => { const w = G.pend.findIndex((x) => x); if (!E.aiStep(G, w >= 0 ? w : G.cur)) E.pass(G); }, (G) => G.phase === 'over', 900);
    same(() => LL.newGame({ n: 2 + g % 3, seed: g + 900 }), (G) => { if (G.phase === 'roundEnd') return LL.nextRound(G); LL.beginTurn(G); return LL.play(G, LL.aiChoose(G, G.cur)); }, (G) => G.phase === 'gameEnd', 400);
    same(() => HK.newGame({ seed: g + 900 }), (G) => {
      if (G.phase === 'roundEnd') return HK.nextRound(G);
      if (G.step === 'draw') return HK.draw(G);
      if (G.step === 'respond') return HK.respond(G, HK.aiRespond(G, 1 - G.pend.by));
      return HK.act(G, HK.toAct(HK.aiChoose(G, G.cur)));
    }, (G) => G.phase === 'gameEnd', 300);
  }
});
