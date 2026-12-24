/* SaiGonMonopoly: 7 thế giao dịch khó rồi đánh tiếp tới khi còn một người (S22), 300 ván rút luật ngẫu nhiên (S23a),
   100 ván có người bấm bừa (S23b). docs/SAIGONOPOLY-TEST-PLAN.md, nhóm 6: ván nào cũng phải kết thúc được */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, play, chaos } = require('./saigon-referee.js');
const T = SG.TILES,
  eq = assert.strictEqual,
  is = assert.ok,
  KEYS = ['speed', 'fest', 'pot', 'go2', 'noAuc'],
  LEVELS = ['easy', 'medium', 'hard'],
  END = { rounds: 250, max: 4000 };
const lots = (l, cash, free) => ({ cash: cash || 0, lots: l || [], free: free || 0 }),
  sets = (G, p) => SG.SETS.filter((S) => S.every((i) => G.owner[i] === p)).length;

// bàn trống tới lượt người 0, xếp đất theo own = [[ô của người 0], [ô của người 1], …]; ô còn lại ngân hàng giữ
function table(s, own, o) {
  const G = SG.newGame(
    Object.assign(
      { seed: s * 41 + 3, mode: 'last', speed: false, fest: false, levels: ['medium', 'medium', 'hard', 'easy'] },
      o
    )
  );
  G.ev = [];
  G.cur = 0;
  G.phase = G.then = 'roll';
  own.forEach((list, p) => list.forEach((i) => (G.owner[i] = p)));
  return G;
}
const deal = (G, give, get, to) => SG.propose(G, { from: 0, to: to || 1, give, get, auto: true });
// mỗi thế 10 ván: dựng thế, giao dịch, soi kết quả, rồi máy đánh tiếp tới khi còn đúng một người
function ends(name, make, step) {
  test('Sài Gòn S22: ' + name, () => {
    for (let s = 1; s <= 10; s++) {
      const tag = name + ' #' + s,
        G = play(make(s, tag), Object.assign({ tag }, END, step && { step: step(tag) }));
      eq(G.result.reason, 'last_survivor', tag);
    }
  });
}

ends('đổi bộ lấy bộ, hai bên cùng đủ bộ', (s, tag) => {
  const G = table(s, [
    [16, 18, 24],
    [21, 23, 19],
    [6, 11],
    [8, 13]
  ]);
  G.rule.spot = false; // đủ bộ là xây được ngay, đứng đâu cũng được
  is(deal(G, lots([24]), lots([19])).yes, tag);
  is(SG.hasSet(G, 0, 3) && SG.hasSet(G, 1, 4), tag);
  eq(SG.build(G, 0, 16).ok, true, tag + ' xây được ngay');
  eq(SG.build(G, 1, 21).ok, false, tag + ' chưa tới lượt thì chưa xây');
  return G;
});

ends('ba lô lẻ, 1.500đ và giấy bảo lãnh lấy Đường Tự Do', (s, tag) => {
  const G = table(s, [
      [9, 14, 27],
      [39, 6, 11],
      [16, 21],
      [18, 31]
    ]),
    [A, B] = G.P,
    card = SG.CARDS.findIndex((c) => c.d === 'c' && c.e[0] === 'free');
  G.decks.c.splice(G.decks.c.indexOf(card), 1);
  A.free.push('c');
  is(deal(G, lots([9, 14, 27], 1500, 1), lots([39])).yes, tag);
  eq(G.owner[39], 0);
  [9, 14, 27].forEach((i) => eq(G.owner[i], 1, tag));
  eq(A.cash, SG.START - 1500);
  eq(B.cash, SG.START + 1500);
  assert.deepStrictEqual([A.free, B.free], [[], ['c']], tag);
  return G;
});

ends('hai bên cùng nhận đất thế chấp', (s, tag) => {
  const G = table(s, [
      [6, 24],
      [11, 27],
      [16, 21],
      [18, 31]
    ]),
    [A, B] = G.P;
  G.mort[24] = G.mort[27] = true;
  is(deal(G, lots([24], 600), lots([27])).yes, tag);
  // hỏi người nhận đề nghị trước, rồi tới người gửi; chưa trả lời thì chưa ai đi được
  eq(G.phase, 'mort', tag);
  eq(SG.actor(G), 1, tag);
  eq(SG.roll(G).ok, false, tag);
  const b = B.cash,
    a = A.cash;
  SG.keepMort(G, s % 2 === 0);
  eq(G.mort[24], s % 2 === 1, tag);
  eq(b - B.cash, s % 2 ? 120 : 1320, tag + ' giữ thì nộp 10%, chuộc thì 110%');
  eq(SG.actor(G), 0, tag);
  eq(G.phase, 'mort', tag);
  SG.keepMort(G, s % 3 === 0);
  eq(G.mort[27], s % 3 !== 0, tag);
  eq(a - A.cash, s % 3 ? 130 : 1430, tag);
  eq(G.phase, 'roll', tag + ' trả lại lượt cho người 0');
  eq(G.cur, 0, tag);
  return G;
});

ends('bán đất trả nợ, thoát phá sản', (s, tag) => {
  const G = table(
      s,
      [
        [14, 27, 24],
        [37, 39],
        [26, 29, 6],
        [18, 31]
      ],
      { spot: false }
    ),
    A = G.P[0];
  A.cash = 100;
  G.h[37] = G.h[39] = 2;
  G.bank.house -= 4;
  G.debts.push({ p: 0, to: 1, amt: T[39].rent[2], why: 'rent', i: 39 });
  G.phase = 'debt';
  const due = G.debts[0].amt;
  eq(SG.payDebt(G).ok, false, tag);
  // ô cuối của bộ màu với người mua, nên người mua chịu trả giá cao
  is(deal(G, lots([27]), lots([], due), 2).yes, tag);
  is(SG.hasSet(G, 2, 5), tag);
  if (G.phase === 'debt') is(SG.payDebt(G).ok, tag);
  is(!A.out && !G.debts.length, tag);
  eq(A.cash, 100, tag + ' nợ trả đúng bằng tiền bán đất');
  return G;
});

ends('mặc cả: gửi lại đúng giá máy đòi thì máy phải gật', (s, tag) => {
  const G = table(s, [
    [6, 24, 5],
    [8, 27, 21],
    [16, 29],
    [18, 31]
  ]);
  let r = null;
  // trả thấp dần tới lúc máy không gật nữa mà đòi thêm
  for (let cash = 4000; cash > 0 && !(r && r.counter); cash -= 100) {
    const X = JSON.parse(JSON.stringify(G));
    r = deal(X, lots([], cash), lots([8]));
  }
  is(r.counter, tag + ' máy phải mặc cả');
  const c = r.counter;
  eq(SG.judge(G, c).yes, true, tag);
  is(SG.propose(G, c).yes, tag);
  eq(G.owner[8], 0, tag);
  return G;
});

// người 0 từ chối mọi đề nghị: cùng một đề nghị phải cách nhau ít nhất 5 vòng
let asked = 0;
ends(
  'từ chối rồi thì 5 vòng sau máy mới hỏi lại',
  (s) =>
    table(s, [
      [19, 24, 27, 34],
      [16, 18, 9],
      [21, 23, 11],
      [26, 29, 31, 32]
    ]),
  (tag) => {
    const seen = {};
    return (G, p) => {
      if (!G.offer) return is(SG.aiStep(G, p), tag + ' kẹt ở ' + G.phase);
      const k = SG.core.tradeKey(G.offer);
      asked++;
      is(seen[k] == null || G.round - seen[k] >= 5, tag + ' hỏi lại quá sớm: ' + k);
      seen[k] = G.round;
      eq(SG.answer(G, false).ok, true);
    };
  }
);
test('Sài Gòn S22: máy có gạ đổi đất thật', () => is(asked >= 10, 'chỉ hỏi ' + asked + ' lần'));

ends('đổi đất trong Khám Chí Hòa rồi xây luôn', (s, tag) => {
  const G = table(
      s,
      [
        [16, 18, 27],
        [26, 29, 19],
        [6, 11],
        [8, 13]
      ],
      { spot: false }
    ),
    A = G.P[0];
  A.pos = 10;
  A.jail = 1 + (s % 3);
  is(deal(G, lots([27]), lots([19])).yes, tag);
  is(SG.build(G, 0, 19).ok, tag);
  eq(G.h[19], 1);
  eq(A.jail, 1 + (s % 3), tag + ' vẫn còn trong khám');
  return G;
});

ends('đổi ô đang mở Lễ Hội', (s, tag) => {
  const G = table(
    s,
    [
      [24, 6],
      [27, 11],
      [16, 21],
      [18, 31]
    ],
    { fest: true }
  );
  G.fest = 24;
  const r = SG.rent(G, 24, 7);
  eq(r, T[24].rent[0] * 2);
  is(deal(G, lots([24], 600), lots([27])).yes, tag);
  eq(G.owner[24], 1, tag);
  eq(G.fest, 24, tag + ' lễ hội đi theo ô đất');
  eq(SG.rent(G, 24, 7), r, tag + ' vẫn ×2, không thành ×4');
  return G;
});

/* ---------- S23 ---------- */
// bộ rút ngẫu nhiên riêng của phép thử, không đụng tới G.seed
function lottery(seed) {
  let r = seed;
  return (n) => {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    return (r >>> 10) % n;
  };
}
const draw = (rnd) => {
  const o = {};
  KEYS.forEach((k) => (o[k] = rnd(2) === 1));
  return o;
};
const four = (f) => [0, 1, 2, 3].map(f);
// tên ván in ra khi hỏng: đủ để dựng lại đúng ván đó
const label = (o) =>
  o.mode +
  ' ' +
  o.n +
  ' người, luật ' +
  KEYS.map((k) => +!!o[k]).join('') +
  ' (' +
  KEYS.join(',') +
  '), seed ' +
  o.seed;

test('Sài Gòn S23a: 300 ván rút ngẫu nhiên luật, số người, mức máy, nhân vật', (t) => {
  const rnd = lottery(20261223),
    n = { fast: 0, classic: 0, last: 0 };
  let long = 0;
  for (let g = 0; g < 300; g++) {
    const mode = ['fast', 'classic', 'last'][rnd(3)],
      chars = [0, 1, 2, 3, 4, 5].sort(() => rnd(3) - 1).slice(0, 4),
      o = Object.assign(
        { seed: g * 97 + 13, n: 2 + rnd(3), mode, chars, levels: four(() => LEVELS[rnd(3)]) },
        draw(rnd)
      ),
      G = play(o, Object.assign({ tag: label(o) }, END));
    n[mode]++;
    if (mode === 'last') {
      eq(G.result.reason, 'last_survivor', label(o));
      long = Math.max(long, G.round);
    }
  }
  is(n.fast > 60 && n.classic > 60 && n.last > 60, JSON.stringify(n));
  t.diagnostic(JSON.stringify(n) + ', ván Tới Cùng dài nhất ' + long + ' vòng');
});

test('Sài Gòn S23b: 60 ván Tới Cùng có 1–2 người bấm bừa giữa đám máy', (t) => {
  const rnd = lottery(77);
  let long = 0;
  for (let g = 0; g < 60; g++) {
    const bots = 1 + (g % 2),
      n = Math.min(4, bots + 2 + rnd(2)),
      o = Object.assign({ seed: g * 53 + 11, n, mode: 'last', levels: four(() => LEVELS[rnd(3)]) }, draw(rnd)),
      wild = chaos(g * 977 + 5),
      first = rnd(n),
      seats = [first, (first + 1 + rnd(n - 1)) % n].slice(0, bots),
      tag = label(o) + ', bấm bừa ghế ' + seats;
    const G = play(
      o,
      Object.assign({ tag }, END, {
        step(G, p) {
          if (seats.includes(p)) wild(G, p);
          else is(SG.aiStep(G, p), tag + ' kẹt ở ' + G.phase);
        }
      })
    );
    eq(G.result.reason, 'last_survivor', tag);
    long = Math.max(long, G.round);
  }
  t.diagnostic('dài nhất ' + long + ' vòng');
});

test('Sài Gòn S23b: 40 ván cả bốn người bấm bừa', () => {
  const rnd = lottery(5);
  for (let g = 0; g < 40; g++) {
    const o = Object.assign({ seed: g * 61 + 7, n: 4, mode: g % 2 ? 'classic' : 'fast' }, draw(rnd)),
      G = play(o, { tag: label(o), step: chaos(g * 313 + 9) });
    is(G.round <= (g % 2 ? 80 : 45) + 1, label(o));
    G.P.forEach((_, p) => is(sets(G, p) >= 0));
  }
});

// lỗi thật S23b tìm ra: đang được hỏi mở Lễ Hội ở đâu mà thế chấp nốt ô cuối thì hết ô để chọn, ván đứng luôn
test('Sài Gòn: phải chọn ô Lễ Hội xong mới được thế chấp', () => {
  const G = table(1, [[5], [], [], []], { fest: true });
  G.phase = 'fest';
  eq(SG.mortgage(G, 0, 5).ok, false);
  is(SG.setFest(G, 5).ok);
  eq(G.fest, 5);
});

test('Sài Gòn S24: lô thế chấp đi vòng rồi quay lại thì chỉ hỏi chuộc một lần, trả tiền một lần', () => {
  // người 2 đang nợ người 0; người 0 đang chờ trả lời lô 14 thì đổi lô đó sang người 2, rồi người 2 phá sản trả hết về
  const G = SG.newGame({ n: 3, seed: 4, mode: 'last', speed: false, fest: false });
  G.ev = [];
  G.owner[14] = 0;
  G.mort[14] = true;
  G.mq = [{ p: 0, i: 14 }];
  G.cur = 2;
  G.phase = 'debt';
  G.then = 'after';
  G.P[2].cash = 300;
  G.debts = [{ p: 2, to: 0, amt: 9000, why: 'rent', i: 14 }];
  const bag = (cash, lots) => ({ cash, lots, free: 0 });
  assert.ok(SG.propose(G, { from: 2, to: 0, give: bag(100, []), get: bag(0, [14]) }).wait);
  assert.ok(SG.answer(G, true).ok);
  assert.strictEqual(G.owner[14], 2);
  assert.ok(SG.bankrupt(G).ok);
  assert.strictEqual(G.owner[14], 0);
  assert.strictEqual(G.phase, 'mort');
  assert.deepStrictEqual(G.mq, [{ p: 0, i: 14 }]);
  const before = G.P[0].cash;
  assert.ok(SG.keepMort(G, true).ok);
  assert.strictEqual(before - G.P[0].cash, 880);
  assert.notStrictEqual(G.phase, 'mort');
  assert.strictEqual(SG.keepMort(G, true).ok, false);
});
