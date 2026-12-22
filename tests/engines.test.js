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
