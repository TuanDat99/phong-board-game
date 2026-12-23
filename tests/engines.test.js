/* Kiểm tra luật của 3 game: cho máy tự đánh hàng trăm ván, mọi ván phải kết thúc và các bất biến luật phải đúng.
   Chạy: npm test   (dùng node:test có sẵn, không cần cài gì) */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const G = path.join(__dirname, '..', 'games');
require(path.join(G, 'ttr', 'map.js'));
require(path.join(G, 'ttr', 'map-pos.js'));
require(path.join(G, 'ttr', 'engine.js'));
require(path.join(G, 'loveletter', 'engine.js'));
require(path.join(G, 'geisha', 'engine.js'));
const T = globalThis.TTR, E = T.G, LL = globalThis.LL, HK = globalThis.HK;
const LEVELS = ['easy', 'medium', 'hard'];

/* ---------- Tàu Xuyên Âu ---------- */
function ttrCards(S) {
  let n = S.deck.length + S.discard.length + S.faceUp.filter(Boolean).length;
  S.P.forEach((P) => Object.keys(P.hand).forEach((c) => { n += P.hand[c]; }));
  if (S.tunnel) n += S.tunnel.revealed.length;
  return n;
}
function playTTR(n, level, seed) {
  const S = E.newGame({ n, level, seed });
  for (let p = 0; p < n; p++) E.aiStep(S, p);
  let steps = 0;
  while (S.phase !== 'over' && steps++ < 6000) {
    const p = S.phase === 'tunnel' ? S.tunnel.p : S.cur;
    if (!E.aiStep(S, p)) E.pass(S);
    S.ev = [];
    // tổng thẻ toa luôn là 110 (12 lá x 8 màu + 14 Đầu máy)
    assert.strictEqual(ttrCards(S), 110, 'mất hoặc thừa thẻ toa ở ván ' + seed);
    S.P.forEach((P, q) => {
      assert.ok(P.trains >= 0 && P.stations >= 0, 'toa/ga âm');
      Object.keys(P.hand).forEach((c) => assert.ok(P.hand[c] >= 0, 'bài âm: người ' + q + ' màu ' + c));
    });
    // 2–3 người: hai làn của tuyến đôi không được cùng có chủ
    if (n <= 3) T.ROUTES.forEach((r) => { if (r.twin >= 0) assert.ok(S.owner[r.id] < 0 || S.owner[r.twin] < 0, 'tuyến đôi bị xây cả hai bên khi chơi ' + n + ' người'); });
    // không ai xây cả hai làn của một tuyến đôi
    T.ROUTES.forEach((r) => { if (r.twin >= 0 && S.owner[r.id] >= 0) assert.notStrictEqual(S.owner[r.id], S.owner[r.twin]); });
    assert.ok(S.faceUp.filter((c) => c === 'loco').length < 3 || ttrCards(S) - S.P.reduce((a, P) => a + Object.values(P.hand).reduce((x, y) => x + y, 0), 0) < 8, 'còn 3 Đầu máy lật ngửa');
  }
  return S;
}
test('Tàu Xuyên Âu: 2–5 người, mọi ván kết thúc và giữ đúng luật', () => {
  for (const n of [2, 3, 4, 5]) {
    for (let s = 1; s <= (n === 2 ? 60 : 20); s++) {
      const S = playTTR(n, LEVELS[s % 3], s * 7 + n);
      assert.strictEqual(S.phase, 'over', n + ' người, ván ' + s + ' không kết thúc');
      const R = S.result;
      R.players.forEach((x) => assert.strictEqual(x.total, x.routePts + x.ticketPts + x.stationPts + x.bonus));
      // mỗi người được đi đúng 1 lượt cuối sau khi có người còn <= 2 toa (hoặc ván dừng vì cả bàn bỏ lượt)
      assert.ok(S.P.some((P) => P.trains <= 2) || S.passes >= n || S.final === 0);
    }
  }
});
test('Tàu Xuyên Âu: Đầu máy lật ngửa ở lá thứ hai bị cấm, lấy Đầu máy lật ngửa là hết lượt', () => {
  const S = E.newGame({ n: 2, seed: 3 });
  for (let p = 0; p < 2; p++) E.keepTickets(S, p, S.pend[p].ids.slice(0, 2));
  S.cur = 0; // người đi trước là ngẫu nhiên, test này cần người số 0
  S.faceUp = ['loco', 'red', 'blue', 'green', 'black'];
  assert.ok(E.drawFaceUp(S, 1).ok);
  assert.strictEqual(S.sub, 1);
  S.faceUp[0] = 'loco';
  assert.strictEqual(E.drawFaceUp(S, 0).ok, false);
  assert.ok(E.drawDeck(S).ok);
  assert.strictEqual(S.cur, 1);
  S.faceUp[0] = 'loco';
  assert.ok(E.drawFaceUp(S, 0).ok);
  assert.strictEqual(S.cur, 0, 'lấy Đầu máy lật ngửa phải hết lượt ngay');
});
test('Tàu Xuyên Âu: phà cần đủ Đầu máy, nhà ga tốn 1-2-3 lá', () => {
  const S = E.newGame({ n: 2, seed: 9 });
  for (let p = 0; p < 2; p++) E.keepTickets(S, p, S.pend[p].ids.slice(0, 2));
  S.cur = 0; // người đi trước là ngẫu nhiên, test này cần người số 0
  const ferry = T.ROUTES.find((r) => r.ferry >= 2);
  Object.keys(S.P[0].hand).forEach((c) => { S.P[0].hand[c] = 0; });
  S.P[0].hand.red = 8; S.P[0].hand.loco = ferry.ferry - 1;
  assert.strictEqual(E.payOptions(S, 0, ferry.id).length, 0, 'thiếu Đầu máy mà vẫn xây được phà');
  S.P[0].hand.loco = ferry.ferry;
  assert.ok(E.payOptions(S, 0, ferry.id).every((o) => o.loco >= ferry.ferry));
  assert.deepStrictEqual([1, 2, 3].map((k) => { S.P[0].stations = 4 - k; return E.stationCost(S, 0); }), [1, 2, 3]);
});

test('Tàu Xuyên Âu: đường hầm cho chọn trả thêm bằng lá màu hay Đầu máy', () => {
  const S = E.newGame({ n: 2, seed: 4 });
  for (let p = 0; p < 2; p++) E.keepTickets(S, p, S.pend[p].ids.slice(0, 2));
  S.cur = 0; // người đi trước là ngẫu nhiên, test này cần người số 0
  const r = T.ROUTES.find((x) => x.tunnel && x.color !== 'gray' && !x.ferry);
  Object.keys(S.P[0].hand).forEach((c) => { S.P[0].hand[c] = 0; });
  S.P[0].hand[r.color] = r.len + 2; S.P[0].hand.loco = 2;
  // 3 lá lật ra đều trùng màu: phải trả thêm 3
  S.deck.push(r.color, 'loco', r.color);
  assert.ok(E.claim(S, r.id, { color: r.color, loco: 0 }).ok);
  assert.strictEqual(S.phase, 'tunnel');
  assert.strictEqual(S.tunnel.extra, 3);
  assert.deepStrictEqual(S.tunnel.ways, [{ n: 2, loco: 1 }, { n: 1, loco: 2 }]);
  assert.ok(E.tunnelPay(S, true, 1).ok);
  assert.strictEqual(S.owner[r.id], 0);
  assert.strictEqual(S.P[0].hand.loco, 0, 'đã chọn trả 2 Đầu máy');
  assert.strictEqual(S.P[0].hand[r.color], 1);
});

test('Tàu Xuyên Âu: người đi trước ngẫu nhiên, vé trùng lặp không được tính hai lần', () => {
  const first = new Set();
  for (let s = 1; s <= 60; s++) {
    const S = E.newGame({ n: 3, seed: s });
    const id = S.pend[0].ids[0];
    assert.strictEqual(E.keepTickets(S, 0, [id, id]).ok, false, 'một vé lặp lại không đủ mức giữ 2 vé');
    for (let p = 0; p < 3; p++) assert.ok(E.keepTickets(S, p, S.pend[p].ids.slice(0, 2)).ok);
    first.add(S.cur);
  }
  assert.deepStrictEqual([...first].sort(), [0, 1, 2]);
});
test('Tàu Xuyên Âu: danh sách tuyến của đường dài nhất và đường nối vé là một chuỗi liền, đúng chủ', () => {
  const S = playTTR(3, 'medium', 4242);
  // đi lần lượt từng tuyến từ thành phố đầu, trả về [thành phố cuối, tổng số ô]
  const walk = (from, ids, ok) => ids.reduce((s, id) => {
    const r = T.ROUTES[id];
    assert.ok(r.a === s[0] || r.b === s[0], 'tuyến không nối tiếp'); assert.ok(ok(id), 'tuyến sai chủ');
    return [r.a === s[0] ? r.b : r.a, s[1] + r.len];
  }, [from, 0]);
  let tickets = 0;
  S.result.players.forEach((x) => {
    assert.strictEqual(new Set(x.path.ids).size, x.path.ids.length, 'một tuyến chỉ đi một lần');
    assert.strictEqual(walk(x.path.from, x.path.ids, (id) => S.owner[id] === x.p)[1], x.longest);
    assert.strictEqual(E.longestPath(S, x.p), x.longest);
    const use = E.bestStations(S, x.p).use;
    x.tickets.forEach((t) => {
      const ids = E.pathBetween(S, x.p, t.a, t.b, use);
      assert.strictEqual(!!ids, t.done);
      if (ids) { tickets++; assert.strictEqual(walk(t.a, ids, (id) => S.owner[id] === x.p || use[id])[0], t.b); }
    });
  });
  assert.ok(tickets > 0, 'ván mẫu phải có vé xong');
});
test('Tàu Xuyên Âu: nhà ga bằng điểm thì chọn cách xong nhiều vé hơn', () => {
  // tuyến x, y của đối thủ cùng nối vào thành phố có ga: x xong 1 vé 10 điểm, y xong 2 vé 5 điểm
  const S = E.newGame({ n: 2, seed: 5 });
  const adj = (c) => T.ROUTES.filter((r) => r.twin < 0 && (r.a === c || r.b === c));
  const hub = [...new Set(T.ROUTES.map((r) => r.a))].find((c) => adj(c).length >= 2);
  const [x, y] = adj(hub), far = (r) => (r.a === hub ? r.b : r.a), base = T.TICKETS.length;
  const mk = (id, b, pts) => ({ id: id, a: hub, b: b, pts: pts });
  T.TICKETS.push(mk(base, far(x), 10), mk(base + 1, far(y), 5), mk(base + 2, far(y), 5));
  try {
    for (const [i, j] of [[x, y], [y, x]]) {
      S.owner.fill(-1); S.owner[i.id] = 1; S.owner[j.id] = 1; S.station = { [hub]: 0 };
      S.P[0].tickets = [base, base + 1, base + 2];
      const b = E.bestStations(S, 0);
      assert.strictEqual(b.s, 0);
      assert.deepStrictEqual(Object.keys(b.use), [String(y.id)]);
    }
  } finally { T.TICKETS.length = base; }
});

/* ---------- Thư Tình Hoàng Cung ---------- */
test('Thư Tình Hoàng Cung: cầm 2 lá giống nhau thì đánh lá nào cũng được', () => {
  for (const v of [1, 2, 3, 4, 5]) for (const i of [0, 1]) {
    const S = LL.newGame({ n: 2, seed: 2 });
    S.cur = 0; S.drawn = true; S.hands = [[v, v], [6]]; S.protect = [false, false];
    const mine = LL.legalPlays(S, 0).filter((x) => x.i === i);
    assert.ok(mine.length, 'lá ' + v + ' ở vị trí ' + i + ' không có nước đi');
    mine.forEach((pl) => assert.ok(LL.play(JSON.parse(JSON.stringify(S)), pl).ok));
  }
});
test('Thư Tình Hoàng Cung: hết bộ bài thì Hoàng tử cho rút lá bỏ úp; Cận vệ được đoán cả lá đã lộ', () => {
  const S = LL.newGame({ n: 2, seed: 2 });
  S.cur = 0; S.deck = []; S.hands = [[5, 1], [3]]; S.removed = 7; S.protect = [false, false]; S.drawn = true;
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.deepStrictEqual(S.hands[1], [7]);
  assert.strictEqual(S.removed, 0);
  const S2 = LL.newGame({ n: 2, seed: 2 });
  S2.cur = 0; S2.drawn = true; S2.hands = [[1, 1], [1]]; S2.protect = [false, false];
  for (let g = 2; g <= 8; g++) assert.ok(LL.legalPlays(S2, 0).some((x) => x.guess === g), 'phải đoán được lá ' + g);
});
function playLL(n, level, seed) {
  const S = LL.newGame({ n, level, seed });
  assert.strictEqual(S.faceUp.length, n === 2 ? 3 : 0, '2 người phải bỏ ngửa 3 lá');
  let guard = 0;
  while (S.phase !== 'gameEnd' && guard++ < 4000) {
    if (S.phase === 'roundEnd') { LL.nextRound(S); assert.strictEqual(S.faceUp.length, n === 2 ? 3 : 0); continue; }
    LL.beginTurn(S);
    const p = S.cur;
    if (LL.mustCountess(S, p)) assert.ok(LL.legalPlays(S, p).every((x) => S.hands[p][x.i] === 7), 'phải đánh Nữ bá tước');
    LL.legalPlays(S, p).forEach((x) => { if (S.hands[p][x.i] === 1) assert.notStrictEqual(x.guess, 1, 'Cận vệ không được đoán Cận vệ'); });
    const r = LL.play(S, LL.aiChoose(S, p));
    assert.ok(r.ok, r.msg);
    // 16 lá luôn đủ
    const cnt = S.deck.length + (S.removed ? 1 : 0) + S.faceUp.length + S.hands.reduce((a, h) => a + h.length, 0) + S.discards.reduce((a, d) => a + d.length, 0);
    assert.strictEqual(cnt, 16, 'tổng số lá khác 16');
    S.ev = [];
  }
  return S;
}
test('Thư Tình Hoàng Cung: 2–4 người, đủ tim thì thắng (7/5/4)', () => {
  for (const n of [2, 3, 4]) {
    for (let s = 1; s <= 60; s++) {
      const S = playLL(n, s % 3 === 2 ? 'medium' : LEVELS[s % 2], s * 13 + n);
      assert.strictEqual(S.phase, 'gameEnd');
      assert.strictEqual(S.goal, { 2: 7, 3: 5, 4: 4 }[n]);
      assert.ok(Math.max.apply(null, S.tokens) >= S.goal);
    }
  }
});

/* ---------- Phố Geisha ---------- */
test('Phố Geisha: Thi đấu chia cặp sai thì bị từ chối và giữ nguyên bài', () => {
  const S = HK.newGame({ seed: 1 });
  HK.draw(S);
  const p = S.cur, before = S.hands[p].slice().sort();
  for (const groups of [[[0, 1], [2, 99]], [[0, 1], [1, 2]], [[0, 1, 2], [3]]]) {
    assert.strictEqual(HK.act(S, { a: 3, cards: [0, 1, 2, 3], groups: groups }).ok, false);
    assert.deepStrictEqual(S.hands[p].slice().sort(), before);
    assert.strictEqual(S.used[p][3], false);
  }
  assert.ok(HK.act(S, { a: 3, cards: [0, 1, 2, 3], groups: [[0, 3], [1, 2]] }).ok);
});
test('Phố Geisha: số thứ tự lá không hợp lệ thì bị từ chối, không đổi gì trên bàn', () => {
  const S = HK.newGame({ seed: 3 });
  HK.draw(S);
  const same = (fn, x) => { const before = JSON.stringify(S); assert.strictEqual(fn().ok, false, 'lọt giá trị ' + String(x)); assert.strictEqual(JSON.stringify(S), before); };
  const junk = [0.5, 1.5, -1, 99, NaN, '1', null, undefined];
  for (const x of junk) same(() => HK.act(S, { a: 2, cards: [0, 2, x] }), x);
  assert.ok(HK.act(S, { a: 2, cards: [0, 1, 2] }).ok);
  for (const x of junk.concat(3)) same(() => HK.respond(S, x), x);
  assert.ok(HK.respond(S, 2).ok);
  assert.strictEqual(S.board[0].concat(S.board[1]).reduce((a, b) => a + b, 0), 3);
});
test('Phố Geisha: 4 hành động mỗi vòng, thắng bằng 4 Geisha hoặc 11 điểm', () => {
  for (let s = 1; s <= 80; s++) {
    const S = HK.newGame({ level: s % 2 ? 'easy' : 'medium', seed: s });
    let guard = 0;
    while (S.phase !== 'gameEnd' && guard++ < 600) {
      if (S.phase === 'roundEnd') {
        assert.deepStrictEqual(S.used, [[true, true, true, true], [true, true, true, true]], 'mỗi người phải dùng đủ 4 hành động');
        HK.nextRound(S); continue;
      }
      if (S.step === 'draw') { HK.draw(S); continue; }
      if (S.step === 'respond') { assert.ok(HK.respond(S, HK.aiRespond(S, 1 - S.pend.by)).ok); continue; }
      assert.ok(HK.act(S, HK.toAct(HK.aiChoose(S, S.cur))).ok);
      S.ev = [];
    }
    assert.strictEqual(S.phase, 'gameEnd');
    const t = HK.tally(S), w = S.winner;
    assert.ok(t.geishas[w] >= 4 || t.charm[w] >= 11, 'người thắng chưa đạt mục tiêu');
    if (t.charm[1 - w] >= 11) assert.fail('cả hai cùng 11 điểm là không thể');
    if (t.geishas[1 - w] >= 4) assert.ok(t.charm[w] >= 11, 'đối thủ có 4 Geisha thì người thắng phải có 11 điểm');
  }
});

/* ============================================================================
   BỘ KIỂM THỬ ÉP GÓC (EDGE CASES, KẾT THÚC VÁN, PHÂN HÒA, CHỐNG GIAN LẬN AI)
   ============================================================================ */

function setupTTR(n, seed) {
  const S = E.newGame({ n, seed });
  for (let p = 0; p < n; p++) E.keepTickets(S, p, S.pend[p].ids.slice(0, 2));
  S.cur = 0;
  return S;
}
function zeroHandsTTR(S) { S.P.forEach((P) => Object.keys(P.hand).forEach((c) => { P.hand[c] = 0; })); }
function endTTRByPass(S) {
  S.deck = []; S.discard = []; S.faceUp = [null, null, null, null, null]; S.tdeck = [];
  zeroHandsTTR(S);
  for (let i = 0; i < S.n; i++) assert.ok(E.pass(S).ok);
  assert.strictEqual(S.phase, 'over');
  return S.result;
}
const findRoute = (a, b) => T.ROUTES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));

test('Tàu Xuyên Âu (edge): đường dài nhất với chu trình, hình số 8, chữ Y, cụm rời và 0 tuyến', () => {
  // Chu trình tam giác: lis-cad-mad
  let S = setupTTR(2, 101);
  const tri = [['lis', 'cad'], ['cad', 'mad'], ['lis', 'mad']].map(([a, b]) => findRoute(a, b));
  tri.forEach((r) => { S.owner[r.id] = 0; });
  assert.strictEqual(E.longestPath(S, 0), tri.reduce((s, r) => s + r.len, 0));

  // Hình số 8 chung thành phố mad: được đi qua mad 2 lần nhưng không lặp cạnh
  const loop2 = [['mad', 'pam'], ['pam', 'bar'], ['mad', 'bar']].map(([a, b]) => findRoute(a, b));
  loop2.forEach((r) => { S.owner[r.id] = 0; });
  assert.strictEqual(E.longestPath(S, 0), tri.concat(loop2).reduce((s, r) => s + r.len, 0));

  // 2 cụm rời nhau: chỉ tính cụm lớn hơn
  S = setupTTR(2, 102);
  const w = findRoute('lis', 'cad'), e = findRoute('erz', 'ank');
  S.owner[w.id] = 0; S.owner[e.id] = 0;
  assert.strictEqual(E.longestPath(S, 0), Math.max(w.len, e.len));

  // Hình chữ Y quanh par: chỉ lấy 2 nhánh dài nhất
  S = setupTTR(2, 103);
  const y = [['par', 'bre'], ['par', 'pam'], ['par', 'bru']].map(([a, b]) => findRoute(a, b));
  y.forEach((r) => { S.owner[r.id] = 0; });
  const lens = y.map((r) => r.len).sort((a, b) => b - a);
  assert.strictEqual(E.longestPath(S, 0), lens[0] + lens[1]);

  // 0 tuyến -> bonus = 0 cho mọi người
  S = setupTTR(2, 104);
  const R = endTTRByPass(S);
  assert.strictEqual(R.players[0].bonus, 0);
  assert.strictEqual(R.players[1].bonus, 0);
});

test('Tàu Xuyên Âu (edge): nhà ga không tính vào đường dài nhất, 1 ga mượn tối đa 1 tuyến nhưng phục vụ được nhiều vé, nối chuỗi 2 ga', () => {
  const r0 = findRoute('par', 'bru'), r1 = findRoute('par', 'bre'), r2 = findRoute('bru', 'ams'), r3 = findRoute('bru', 'fra');
  // Không tính vào longestPath
  let S = setupTTR(2, 105);
  S.owner[r0.id] = 0; S.owner[r1.id] = 1; S.station['par'] = 0;
  assert.strictEqual(E.longestPath(S, 0), r0.len);

  // 1 ga KHÔNG được mượn 2 tuyến khác nhau cùng lúc
  const base = T.TICKETS.length;
  try {
    S = setupTTR(2, 106);
    S.owner[r0.id] = 1; S.owner[r1.id] = 1; S.station['par'] = 0;
    T.TICKETS.push({ id: base, a: 'par', b: 'bru', pts: 6 }, { id: base + 1, a: 'par', b: 'bre', pts: 6 });
    S.P[0].tickets = [base, base + 1];
    let st = E.bestStations(S, 0);
    assert.strictEqual(S.P[0].tickets.filter((id) => E.connected(S, 0, T.TICKETS[id].a, T.TICKETS[id].b, st.use)).length, 1);

    // 1 ga ĐƯỢC dùng 1 tuyến mượn (par-bru) cho cả 2 vé (par-ams và par-fra)
    T.TICKETS.length = base;
    S = setupTTR(2, 107);
    S.owner[r0.id] = 1; S.owner[r2.id] = 0; S.owner[r3.id] = 0; S.station['par'] = 0;
    T.TICKETS.push({ id: base, a: 'par', b: 'ams', pts: 5 }, { id: base + 1, a: 'par', b: 'fra', pts: 5 });
    S.P[0].tickets = [base, base + 1];
    st = E.bestStations(S, 0);
    assert.strictEqual(S.P[0].tickets.filter((id) => E.connected(S, 0, T.TICKETS[id].a, T.TICKETS[id].b, st.use)).length, 2);

    // Nối chuỗi 2 ga ở lis và bar để mượn lis-mad và mad-bar
    T.TICKETS.length = base;
    S = setupTTR(2, 108);
    S.owner[findRoute('lis', 'mad').id] = 1; S.owner[findRoute('mad', 'bar').id] = 1;
    S.station['lis'] = 0; S.station['bar'] = 0;
    T.TICKETS.push({ id: base, a: 'lis', b: 'bar', pts: 8 });
    S.P[0].tickets = [base];
    assert.strictEqual(E.connected(S, 0, 'lis', 'bar', E.bestStations(S, 0).use), true);
  } finally { T.TICKETS.length = base; }

  // Không xây trùng thành phố, không trả trộn 2 màu, tối đa 3 ga
  S = setupTTR(2, 109); zeroHandsTTR(S);
  S.P[0].hand.red = 1; S.P[0].hand.blue = 1; S.P[0].hand.yellow = 1;
  assert.ok(E.station(S, 'par', { color: 'red', loco: 0 }).ok);
  S.P[1].hand.red = 3;
  assert.strictEqual(E.station(S, 'par', { color: 'red', loco: 0 }).ok, false);
  S.cur = 0;
  assert.strictEqual(E.stationOptions(S, 0, 'lon').length, 0); // 1 xanh + 1 vàng không xây được ga 2
  S.P[0].hand.loco = 1;
  assert.ok(E.station(S, 'lon', { color: 'blue', loco: 1 }).ok);
  S.cur = 0; S.P[0].hand.green = 3;
  assert.ok(E.station(S, 'ber', { color: 'green', loco: 0 }).ok);
  S.cur = 0; S.P[0].hand.loco = 5;
  assert.strictEqual(E.stationOptions(S, 0, 'rom').length, 0);
});

test('Tàu Xuyên Âu (edge): đường hầm toàn Đầu máy, deck rỗng, xáo giữa chừng, không đủ bài, chặn hành động khác', () => {
  const tun = T.ROUTES.find((r) => r.tunnel && r.color !== 'gray' && r.len === 2);
  const diff = tun.color === 'red' ? 'blue' : 'red';
  // Trả toàn Đầu máy -> lật ra màu tuyến không tính phụ phí
  let S = setupTTR(2, 110); zeroHandsTTR(S); S.P[0].hand.loco = 2;
  S.deck.push(tun.color, tun.color, diff);
  assert.ok(E.claim(S, tun.id, { color: null, loco: 2 }).ok);
  assert.strictEqual(S.phase, 'play'); assert.strictEqual(S.owner[tun.id], 0);

  // Không đủ bài trả thêm dù accept=true -> giữ bài, mất lượt; và trong phase=tunnel bị chặn mọi hành động khác
  S = setupTTR(2, 111); zeroHandsTTR(S); S.P[0].hand[tun.color] = 2;
  S.deck.push(tun.color, 'loco', tun.color);
  assert.ok(E.claim(S, tun.id, { color: tun.color, loco: 0 }).ok);
  assert.strictEqual(S.phase, 'tunnel');
  assert.strictEqual(E.drawDeck(S).ok, false);
  assert.strictEqual(E.drawFaceUp(S, 0).ok, false);
  assert.strictEqual(E.drawTickets(S).ok, false);
  assert.strictEqual(E.pass(S).ok, false);
  assert.ok(E.tunnelPay(S, true).ok);
  assert.strictEqual(S.owner[tun.id], -1); assert.strictEqual(S.P[0].hand[tun.color], 2); assert.strictEqual(S.cur, 1);

  // Deck + discard rỗng -> lật 0 lá, xây ngay
  S = setupTTR(2, 112); S.deck = []; S.discard = []; S.P[0].hand[tun.color] += 2;
  assert.ok(E.claim(S, tun.id, { color: tun.color, loco: 0 }).ok);
  assert.strictEqual(S.owner[tun.id], 0);

  // Hết deck giữa chừng khi lật 3 lá -> xáo chồng bỏ vẫn giữ đúng 110 lá
  S = setupTTR(2, 113);
  S.discard.push(...S.deck.splice(1));
  S.P[0].hand[tun.color] += 5;
  const total = ttrCards(S);
  assert.ok(E.claim(S, tun.id, { color: tun.color, loco: 0 }).ok);
  assert.strictEqual(ttrCards(S), total);
  if (S.phase === 'tunnel') { assert.strictEqual(S.tunnel.revealed.length, 3); assert.ok(E.tunnelPay(S, true).ok); }
  assert.strictEqual(ttrCards(S), total);
});

test('Tàu Xuyên Âu (edge): rút bài đặc biệt, vé bỏ setup vs giữa ván, kích hoạt vòng cuối & 4 tầng phân định hòa', () => {
  // Rút mù trúng Đầu máy vẫn được rút lá 2; đang sub=1 cấm xây/ga/vé
  let S = setupTTR(2, 114); S.deck.push('loco');
  assert.ok(E.drawDeck(S).ok);
  assert.strictEqual(S.cur, 0); assert.strictEqual(S.sub, 1);
  assert.strictEqual(E.drawTickets(S).ok, false);

  // Sau lá 1 chỉ còn Đầu máy ngửa và deck+discard rỗng -> tự hết lượt
  S = setupTTR(2, 115); S.deck = []; S.discard = []; S.faceUp = ['red', 'loco', 'loco', null, null];
  assert.ok(E.drawFaceUp(S, 0).ok);
  assert.strictEqual(S.cur, 1); assert.strictEqual(S.sub, 0);

  // Vé bỏ setup bị loại hẳn; vé bỏ giữa ván về đáy chồng
  S = E.newGame({ n: 2, seed: 116 });
  const dropped = S.pend[0].ids.slice(2);
  E.keepTickets(S, 0, S.pend[0].ids.slice(0, 2)); E.keepTickets(S, 1, S.pend[1].ids.slice(0, 2));
  dropped.forEach((id) => assert.strictEqual(S.tdeck.indexOf(id), -1));
  S.cur = 0; S.tdeck = S.tdeck.slice(0, 2);
  const [keepId, dropId] = S.tdeck.slice();
  assert.ok(E.drawTickets(S).ok); assert.ok(E.keepTickets(S, 0, [keepId]).ok);
  assert.strictEqual(S.tdeck[S.tdeck.length - 1], dropId);

  // Vòng cuối: người thứ 2 tụt <=2 toa không reset final; thất bại đường hầm ở lượt cuối vẫn kết thúc ván
  S = setupTTR(2, 117);
  const r2s = T.ROUTES.filter((r) => r.len === 2 && !r.tunnel && !r.ferry);
  const c0 = r2s[0].color === 'gray' ? 'red' : r2s[0].color, c1 = r2s[1].color === 'gray' ? 'blue' : r2s[1].color;
  S.P[0].trains = 4; S.P[0].hand[c0] = 5; S.P[1].trains = 3; S.P[1].hand[c1] = 5;
  assert.ok(E.claim(S, r2s[0].id, { color: c0, loco: 0 }).ok);
  assert.strictEqual(S.final, 2);
  assert.ok(E.claim(S, r2s[1].id, { color: c1, loco: 0 }).ok);
  assert.strictEqual(S.final, 1);
  E.drawDeck(S); E.drawDeck(S);
  assert.strictEqual(S.phase, 'over');

  S = setupTTR(2, 118); S.final = 1; zeroHandsTTR(S);
  const tun = T.ROUTES.find((r) => r.tunnel && r.color !== 'gray' && r.len === 2);
  S.P[0].hand[tun.color] = 2; S.deck.push('loco', 'loco', 'loco');
  assert.ok(E.claim(S, tun.id, { color: tun.color, loco: 0 }).ok);
  assert.ok(E.tunnelPay(S, false).ok);
  assert.strictEqual(S.phase, 'over');

  // 4 tầng phân định hòa tổng điểm: #1 vé xong -> #2 ít ga dùng -> #3 đường dài nhất -> đồng hạng nhất
  const base = T.TICKETS.length;
  try {
    S = setupTTR(2, 119);
    const r = r2s[0];
    T.TICKETS.push({ id: base, a: r.a, b: r.b, pts: 5 });
    S.owner[r.id] = 0; S.P[0].score = 0; S.P[0].tickets = [base]; S.P[0].stations = 3;
    S.P[1].score = 15; S.P[1].tickets = []; S.P[1].stations = 3;
    assert.deepStrictEqual(endTTRByPass(S).winners, [0]);
  } finally { T.TICKETS.length = base; }

  S = setupTTR(2, 120);
  S.P[0].score = 14; S.P[0].tickets = []; S.P[0].stations = 2; // 22đ, 2 ga thừa
  S.P[1].score = 10; S.P[1].tickets = []; S.P[1].stations = 3; // 22đ, 3 ga thừa
  assert.deepStrictEqual(endTTRByPass(S).winners, [1]);

  S = setupTTR(2, 121);
  S.owner[r2s[0].id] = 0; S.P[0].score = 0; S.P[0].tickets = []; S.P[0].stations = 3; // 22đ + đường dài nhất
  S.P[1].score = 10; S.P[1].tickets = []; S.P[1].stations = 3;                       // 22đ
  assert.deepStrictEqual(endTTRByPass(S).winners, [0]);

  S = setupTTR(2, 122);
  S.P[0].score = 10; S.P[0].tickets = []; S.P[0].stations = 3;
  S.P[1].score = 10; S.P[1].tickets = []; S.P[1].stations = 3;
  assert.deepStrictEqual(endTTRByPass(S).winners, [0, 1]);
});

test('Thư Tình Hoàng Cung (edge): đủ 8 nhân vật, tri thức G.know, hòa 3 người, đồng thắng và AI không gian lận', () => {
  // Cận vệ cấm đoán 1; Mục sư chỉ lộ cho người đánh; Nam tước so lá còn lại & hòa cùng biết
  let S = LL.newGame({ n: 3, seed: 201 });
  S.cur = 0; S.drawn = true; S.hands = [[1, 4], [6], [2]];
  assert.strictEqual(LL.play(S, { i: 0, target: 1, guess: 1 }).ok, false);
  S.hands = [[2, 5], [7], [1]];
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.strictEqual(S.know[0][1], 7); assert.strictEqual(S.know[1][0], null); assert.strictEqual(S.know[2][1], null);

  S = LL.newGame({ n: 2, seed: 202 });
  S.cur = 0; S.drawn = true; S.hands = [[3, 1], [2]];
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.strictEqual(S.out[0], true); // so 1 < 2 nên người đánh Nam tước bị loại

  S = LL.newGame({ n: 2, seed: 203 });
  S.cur = 0; S.drawn = true; S.hands = [[3, 6], [6]];
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.strictEqual(S.out[0], false); assert.strictEqual(S.out[1], false);
  assert.strictEqual(S.know[0][1], 6); assert.strictEqual(S.know[1][0], 6);

  // Cô hầu bảo vệ xuyên lượt; Hoàng tử bắt buộc nhắm mình nếu mọi đối thủ bảo vệ; ép bỏ Cô hầu không kích hoạt bảo vệ
  S = LL.newGame({ n: 2, seed: 204 });
  S.cur = 0; S.drawn = true; S.protect[1] = true; S.hands = [[5, 8], [4]];
  assert.deepStrictEqual(LL.legalPlays(S, 0).filter((x) => x.i === 0), [{ i: 0, target: 0 }]);
  assert.ok(LL.play(S, { i: 0, target: 0 }).ok);
  assert.strictEqual(S.out[0], true);

  S = LL.newGame({ n: 2, seed: 205 });
  S.cur = 0; S.drawn = true; S.hands = [[5, 2], [4]]; S.deck = [1, 3];
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.strictEqual(S.protect[1], false);

  // Hoàng tử ép bỏ Công chúa lúc hết bài -> loại ngay và KHÔNG rút lá removed
  S = LL.newGame({ n: 2, seed: 206 });
  S.cur = 0; S.drawn = true; S.hands = [[5, 2], [8]]; S.deck = []; S.removed = 6;
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.strictEqual(S.out[1], true); assert.strictEqual(S.removed, 6);

  // Nhà vua đổi lấy Công chúa không bị loại; xoay chuyển đúng tri thức người thứ 3
  S = LL.newGame({ n: 3, seed: 207 });
  S.cur = 1; S.drawn = true; S.hands = [[1], [6, 2], [8]]; S.know[0][1] = 2; S.know[0][2] = 8;
  assert.ok(LL.play(S, { i: 0, target: 2 }).ok);
  assert.strictEqual(S.out[1], false); assert.strictEqual(S.out[2], false);
  assert.strictEqual(S.hands[1][0], 8); assert.strictEqual(S.know[0][1], 8); assert.strictEqual(S.know[0][2], 2);

  // Nữ bá tước bắt buộc với Hoàng tử ngay cả khi mọi đối thủ bảo vệ; được giữ khi cầm cùng Công chúa
  S = LL.newGame({ n: 2, seed: 208 });
  S.cur = 0; S.drawn = true; S.protect[1] = true; S.hands = [[5, 7], [4]];
  assert.strictEqual(LL.play(S, { i: 0, target: 0 }).ok, false);
  assert.ok(LL.play(S, { i: 1 }).ok);
  S = LL.newGame({ n: 2, seed: 209 });
  S.cur = 0; S.drawn = true; S.hands = [[7, 8], [2]];
  assert.strictEqual(LL.mustCountess(S, 0), false);

  // Showdown 3 người: chỉ so tổng bỏ giữa người hòa lá cao nhất; hòa tuyệt đối cùng nhận tim và đồng thắng ván
  S = LL.newGame({ n: 3, seed: 210 });
  S.cur = 0; S.drawn = true; S.deck = []; S.hands = [[2, 4], [4], [1]]; S.discards = [[1], [5], [6, 7, 5]];
  assert.ok(LL.play(S, { i: 0, target: 1 }).ok);
  assert.deepStrictEqual(S.result.winners, [1]);

  S = LL.newGame({ n: 2, seed: 211 });
  S.tokens = [6, 6]; S.cur = 0; S.drawn = true; S.deck = []; S.hands = [[4, 6], [6]]; S.discards = [[1], [5]];
  assert.ok(LL.play(S, { i: 0 }).ok);
  assert.strictEqual(S.phase, 'gameEnd'); assert.deepStrictEqual(S.winners, [0, 1]);

  // AI không gian lận (Easy, Medium, Hard): đổi bài ẩn không làm đổi nước đi
  for (const level of LEVELS) {
    const A = LL.newGame({ n: 3, level, seed: 212 }); LL.beginTurn(A);
    const p = A.cur, B = JSON.parse(JSON.stringify(A));
    const others = [0, 1, 2].filter((q) => q !== p);
    const hid = [B.hands[others[0]][0], B.hands[others[1]][0], B.removed].concat(B.deck).reverse();
    B.hands[others[0]] = [hid[0]]; B.hands[others[1]] = [hid[1]]; B.removed = hid[2]; B.deck = hid.slice(3);
    assert.deepStrictEqual(LL.aiChoose(A, p), LL.aiChoose(B, p), 'LL AI ' + level + ' đọc trộm bài ẩn');
  }
});

test('Phố Geisha (edge): đủ 24 hoán vị thứ tự hành động, mọi kiểu thắng/hòa/nhiều vòng và AI không gian lận', () => {
  // 24 hoán vị thứ tự 4 hành động (4! = 24)
  const perms = [];
  (function gen(arr, cur) {
    if (!arr.length) { perms.push(cur); return; }
    arr.forEach((v, i) => gen(arr.filter((_, j) => j !== i), cur.concat(v)));
  })([0, 1, 2, 3], []);
  perms.forEach((order, idx) => {
    const S = HK.newGame({ seed: 300 + idx }), pOrd = [order, order.slice().reverse()], pi = [0, 0];
    while (S.phase === 'play') {
      if (S.step === 'draw') { assert.strictEqual(HK.draw(S), true); continue; }
      if (S.step === 'respond') { assert.ok(HK.respond(S, 0).ok); continue; }
      const p = S.cur, a = pOrd[p][pi[p]++], cards = Array.from({ length: HK.NEED[a] }, (_, i) => i);
      assert.ok(HK.act(S, a === 3 ? { a, cards, groups: [[0, 1], [2, 3]] } : { a, cards }).ok);
    }
    assert.deepStrictEqual(S.hands, [[], []]);
  });

  // Thắng 4 Geisha (<11đ), thắng 11đ (<4G), thắng đồng thời (11đ thắng 4G), Bí mật lật kèo, nhiều vòng giữ marker + đổi người đi trước
  const finishHK = (fav, b0, b1, s0, s1) => {
    const S = HK.newGame({ seed: 350 });
    S.favor = fav.slice(); S.board = [b0.slice(), b1.slice()]; S.secret = [s0, s1];
    S.turns = [4, 3]; S.cur = 1; S.step = 'act'; S.used = [[true, true, true, true], [true, false, true, true]]; S.hands = [[], [6, 6]];
    assert.ok(HK.act(S, { a: 1, cards: [0, 1] }).ok);
    return S;
  };
  let S = finishHK([-1, -1, -1, -1, -1, -1, -1], [1, 1, 1, 1, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0], -1, -1);
  assert.strictEqual(S.phase, 'gameEnd'); assert.strictEqual(S.winner, 0);

  S = finishHK([-1, -1, -1, -1, -1, -1, -1], [0, 1, 1, 0, 0, 0, 0], [1, 0, 0, 0, 0, 1, 1], -1, -1);
  assert.strictEqual(S.phase, 'gameEnd'); assert.strictEqual(S.winner, 1);

  S = finishHK([-1, -1, -1, -1, -1, -1, -1], [1, 1, 1, 1, 0, 0, 0], [0, 0, 0, 0, 1, 1, 1], -1, -1);
  assert.strictEqual(S.phase, 'gameEnd'); assert.strictEqual(S.winner, 1); // 12đ thắng 4 Geisha

  S = finishHK([-1, -1, -1, -1, -1, -1, -1], [1, 1, 1, 1, 0, 0, 0], [0, 0, 0, 1, 1, 0, 0], 3, 4);
  assert.strictEqual(S.phase, 'gameEnd'); assert.strictEqual(S.winner, 0); // Bí mật lật kèo

  S = finishHK([-1, -1, -1, -1, -1, -1, -1], [1, 1, 1, 0, 0, 0, 0], [0, 0, 0, 1, 1, 1, 0], -1, -1);
  assert.strictEqual(S.phase, 'roundEnd');
  assert.strictEqual(S.board[1][6], 0); // 2 lá Đổi chác [6, 6] không được tính điểm
  const prevStarter = S.starter;
  assert.strictEqual(HK.nextRound(S), true);
  assert.strictEqual(S.starter, 1 - prevStarter);
  assert.deepStrictEqual(S.favor, [0, 0, 0, 1, 1, 1, -1]);

  // AI không gian lận (Medium & Hard)
  HK.HARD_N = 8;
  for (const level of ['medium', 'hard']) {
    const A = HK.newGame({ level, seed: 360 }); HK.draw(A);
    const p = A.cur, o = 1 - p, B = JSON.parse(JSON.stringify(A));
    const hid = B.hands[o].concat(B.deck, [B.removed]).reverse();
    B.hands[o] = hid.slice(0, B.hands[o].length);
    B.deck = hid.slice(B.hands[o].length, hid.length - 1);
    B.removed = hid[hid.length - 1];
    assert.deepStrictEqual(HK.toAct(HK.aiChoose(A, p)), HK.toAct(HK.aiChoose(B, p)), 'HK AI ' + level + ' đọc trộm bài ẩn');
  }
});
