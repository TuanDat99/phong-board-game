/* SaiGonMonopoly: người chơi bấm bậy, phá game, câu giờ (kịch bản S16–S19 trong docs/SAIGONOPOLY-TEST-PLAN.md).
   Nước sai phải bị từ chối kèm lý do, và ván không được đổi dù chỉ một chút. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, play, sound } = require('./saigon-referee.js');

const LEVELS = ['hard', 'medium', 'hard', 'medium'];
const TRI = [16, 18, 19]; // một bộ ba ô

const own = (G, p, lots) => {
  lots.forEach((i) => {
    G.owner[i] = p;
  });
};
const bare = (o) => {
  const G = SG.newGame(Object.assign({ seed: 5, mode: 'last', speed: false, levels: LEVELS }, o));
  G.ev = [];
  G.cur = 0; // tới lượt ghế 0, để nước sai bị chặn vì chính nó chứ không phải vì sai lượt
  return G;
};
const side = (cash = 0, lots = [], free = 0) => ({ cash, lots, free });
const deal = (from, to, give, get) => ({ from, to, give, get });

// gọi một nước sai: bị từ chối, có lý do, ván y nguyên
function refused(G, name, f) {
  const before = JSON.stringify(G);
  let r;
  assert.doesNotThrow(() => {
    r = f();
  }, name);
  assert.strictEqual(r && r.ok, false, name + ' phải bị từ chối');
  assert.ok(typeof r.msg === 'string' && r.msg.length > 5, name + ' phải nói lý do');
  assert.strictEqual(JSON.stringify(G), before, name + ' không được làm đổi ván');
}

test('Sài Gòn S16: đề nghị giao dịch bẩn đều bị từ chối, ván không đổi', () => {
  const G = bare();
  own(G, 0, [1, 5, 6, 8, 9]);
  own(G, 1, [39, 15, 11]);
  own(G, 3, [12]);
  G.h[6] = G.h[8] = G.h[9] = 1;
  G.bank.house -= 3;
  G.mort[39] = true;
  G.P[2].out = true;
  G.P[2].cash = 0;
  G.P[0].cash = 1000;
  const bad = {
    'không có gì': undefined,
    'thiếu hai bên': { from: 0, to: 1 },
    'thiếu danh sách đất': { from: 0, to: 1, give: { cash: 100 }, get: side(0, [15]) },
    'hai bên đều trống': deal(0, 1, side(), side()),
    'bên mình trống': deal(0, 1, side(), side(0, [15])),
    'xin đất không trả gì': deal(0, 1, side(0, []), side(0, [15])),
    'cho không': deal(0, 1, side(0, [5]), side()),
    'cụm đang có nhà': deal(0, 1, side(0, [6]), side(0, [15])),
    'trùng ô': deal(0, 1, side(0, [1, 1]), side(0, [15])),
    'tiền âm': deal(0, 1, side(-500, [1]), side(0, [15])),
    'tiền NaN': deal(0, 1, side(NaN, [1]), side(0, [15])),
    'tiền vô hạn': deal(0, 1, side(Infinity), side(0, [15])),
    'tiền lẻ 123đ': deal(0, 1, side(123), side(0, [15])),
    'tiền là chữ': deal(0, 1, { cash: '500', lots: [], free: 0 }, side(0, [15])),
    'quá tiền đang có': deal(0, 1, side(1100), side(0, [15])),
    'hai bên cùng bù tiền': deal(0, 1, side(500), side(300, [15])),
    'người đã phá sản': deal(0, 2, side(100), side(100)),
    'với chính mình': deal(0, 0, side(100), side(0, [1])),
    'người không có thật': deal(0, 7, side(100), side(0, [15])),
    'thay mặt người khác': deal(1, 3, side(100), side(0, [12])),
    'đất của người thứ ba': deal(0, 1, side(500), side(0, [12])),
    'ô không bán được': deal(0, 1, side(500), side(0, [0])),
    'ô không có thật': deal(0, 1, side(500), side(0, [99])),
    'giấy bảo lãnh không có': deal(0, 1, side(0, [], 1), side(0, [15])),
    // Đường Tự Do đang thế chấp: 10% của 2.000đ là 200đ, đưa hết 1.000đ thì không còn tiền nộp
    'không đủ phí đất thế chấp': deal(0, 1, side(1000), side(0, [39]))
  };
  Object.keys(bad).forEach((k) => refused(G, k, () => SG.propose(G, bad[k])));
  // đúng luật nhưng quá bèo: máy từ chối, không đổi chủ, và vẫn nghe đề nghị kế tiếp
  for (let n = 0; n < 20; n++) {
    const r = SG.propose(G, deal(0, 1, side(100), side(0, [39])));
    assert.ok(r.ok && !r.yes, 'máy không được bán Đường Tự Do giá 100đ');
  }
  assert.strictEqual(G.owner[39], 1);
  assert.strictEqual(G.P[0].cash, 1000);
  assert.ok(SG.propose(G, deal(0, 1, side(0, [5]), side(0, [15]))).ok);
  sound(G, 'S16');
});

/* Mỗi pha chỉ cho đúng vài nước. Bảng này ghi riêng, không lấy từ engine. */
const MANAGE = ['sell', 'mortgage'];
const ALLOWED = {
  roll: ['roll', 'payJail', 'useFree', 'build', 'redeem', 'propose'].concat(MANAGE),
  end: ['endTurn', 'build', 'redeem', 'propose'].concat(MANAGE),
  buy: ['buy', 'decline'].concat(MANAGE),
  auction: ['bid', 'pass'].concat(MANAGE),
  debt: ['payDebt', 'bankrupt', 'propose'].concat(MANAGE),
  mort: ['keepMort'].concat(MANAGE),
  bus: ['bus'].concat(MANAGE),
  any: ['goAny'].concat(MANAGE),
  fest: ['setFest'].concat(MANAGE),
  offer: ['answer'],
  over: []
};
// tham số hợp lý nhất cho từng nước, để nếu bị từ chối thì chỉ vì sai lúc hoặc sai người
function moves(G, p) {
  const mine = SG.lotsOf(G, p);
  const q = G.P.findIndex((P, x) => x !== p && !P.out);
  const lot = (f) => (mine.length ? (mine.find(f) ?? mine[0]) : 1);
  return {
    roll: () => SG.roll(G),
    payJail: () => SG.payJail(G),
    useFree: () => SG.useFree(G),
    buy: () => SG.buy(G),
    decline: () => SG.decline(G),
    bid: () => SG.bid(G, p, (G.auc ? G.auc.bid : 0) + 100),
    pass: () => SG.pass(G, p),
    build: () =>
      SG.build(
        G,
        p,
        lot((i) => !SG.whyNotBuild(G, p, i))
      ),
    redeem: () =>
      SG.redeem(
        G,
        p,
        lot((i) => G.mort[i])
      ),
    sell: () =>
      SG.sell(
        G,
        p,
        lot((i) => SG.sellPlan(G, p, i).ok)
      ),
    mortgage: () =>
      SG.mortgage(
        G,
        p,
        lot((i) => !SG.whyNotMortgage(G, p, i))
      ),
    bus: () => SG.bus(G, SG.busSteps(G)[0] ?? 3),
    goAny: () => SG.goAny(G, (G.P[p].pos + 7) % 40),
    setFest: () => SG.setFest(G, SG.festLots(G, p)[0] ?? 1),
    keepMort: () => SG.keepMort(G, false),
    payDebt: () => SG.payDebt(G),
    bankrupt: () => SG.bankrupt(G),
    endTurn: () => SG.endTurn(G),
    answer: () => SG.answer(G, true),
    propose: () => SG.propose(G, { from: p, to: q, give: side(100), get: side(0, SG.lotsOf(G, q).slice(0, 1)) })
  };
}
const BY_SEAT = ['bid', 'pass', 'build', 'redeem', 'sell', 'mortgage', 'propose']; // những nước có ghi rõ người bấm

test('Sài Gòn S17: bấm lệch pha hoặc bấm hộ người khác đều bị từ chối, ở mọi pha của ván', () => {
  const seen = {};
  const step = (G, p) => {
    const kind = G.offer ? 'offer' : G.phase;
    const mine = moves(G, p);
    seen[kind] = (seen[kind] || 0) + 1;
    if (seen[kind] <= 150) {
      Object.keys(mine).forEach((k) => {
        if (!ALLOWED[kind].includes(k)) refused(G, kind + ': ' + k, mine[k]);
      });
      G.P.forEach((_, q) => {
        if (q === p) return;
        const his = moves(G, q);
        BY_SEAT.forEach((k) => refused(G, kind + ': ghế ' + q + ' ' + k + ' hộ ghế ' + p, his[k]));
      });
    }
    if (G.offer) SG.answer(G, false);
    else assert.ok(SG.aiStep(G, p));
  };
  for (let seed = 1; seed <= 40; seed++) {
    const G = SG.newGame({ seed, mode: 'last', speed: true, fest: true, levels: LEVELS });
    play(G, { step, tag: 'S17 #' + seed });
    const end = moves(G, 0);
    Object.keys(end).forEach((k) => refused(G, 'hết ván: ' + k, end[k]));
  }
  Object.keys(ALLOWED).forEach((k) => {
    if (k !== 'over') assert.ok(seen[k] >= 5, 'chưa gặp pha ' + k + ' ' + JSON.stringify(seen));
  });
});

test('Sài Gòn S17: chưa hết của thì không được khai phá sản; xúc xắc và ô đến sai đều bị chặn', () => {
  const G = bare();
  own(G, 0, TRI);
  G.h[16] = 3;
  G.h[18] = G.h[19] = 2;
  G.bank.house -= 7;
  G.P[0].cash = 50;
  G.debts = [{ p: 0, to: 1, amt: 2000, why: 'rent', i: 39 }];
  G.cur = 0;
  G.phase = 'debt';
  G.then = 'end';
  refused(G, 'phá sản gian', () => SG.bankrupt(G));
  refused(G, 'trả khi chưa đủ tiền', () => SG.payDebt(G));
  // bán bớt là trả được: không ai bị loại, đất vẫn của mình
  while (G.P[0].cash < 2000) assert.ok(SG.sell(G, 0, TRI.slice().sort((a, b) => G.h[b] - G.h[a])[0]).ok);
  assert.ok(SG.payDebt(G).ok);
  assert.ok(!G.P[0].out && TRI.every((i) => G.owner[i] === 0));

  const B = bare({ speed: true });
  assert.deepStrictEqual(SG.busSteps(B), []); // chưa tung thì chưa có bước nào
  B.phase = 'bus';
  B.dice = [2, 5];
  B.cur = 0;
  [undefined, null, 0, -2, 3, 40, NaN, '2'].forEach((n) => refused(B, 'Xe Lam đi ' + n, () => SG.bus(B, n)));
  B.phase = 'any';
  [-1, 40, 1.5, NaN, undefined, '7', B.P[0].pos].forEach((i) => refused(B, 'tới ô ' + i, () => SG.goAny(B, i)));
  B.phase = 'fest';
  own(B, 0, [1]);
  B.mort[1] = true;
  [-1, 40, 0, 1, 39, undefined].forEach((i) => refused(B, 'Lễ Hội ở ' + i, () => SG.setFest(B, i)));
  B.phase = 'end';
  [-1, 40, 99, null, undefined, NaN].forEach((i) => {
    ['build', 'sell', 'mortgage', 'redeem'].forEach((k) => refused(B, k + ' ô ' + i, () => SG[k](B, 0, i)));
    refused(B, 'ghế ' + i, () => SG.mortgage(B, i, 1));
  });
});

test('Sài Gòn S18: phá phách trong đấu giá', () => {
  const G = bare();
  G.phase = 'buy';
  G.cur = 0;
  G.P[0].pos = 39;
  G.P.forEach((P) => {
    P.cash = 1000;
  });
  G.P[3].out = true;
  G.P[3].cash = 0;
  assert.ok(SG.decline(G).ok);
  assert.strictEqual(G.phase, 'auction');
  assert.strictEqual(G.auc.turn, 0);
  assert.ok(SG.bid(G, 0, 300).ok);
  assert.strictEqual(G.auc.turn, 1);
  [300, 350, 0, -100, 1100, NaN, Infinity, undefined, '500'].forEach((x) =>
    refused(G, 'trả ' + x, () => SG.bid(G, 1, x))
  );
  [0, 2, 3, -1, 9].forEach((p) => {
    refused(G, 'ghế ' + p + ' trả ngoài lượt', () => SG.bid(G, p, 600));
    refused(G, 'ghế ' + p + ' bỏ cuộc ngoài lượt', () => SG.pass(G, p));
  });
  assert.ok(SG.pass(G, 1).ok);
  assert.strictEqual(G.auc.turn, 2);
  assert.ok(SG.bid(G, 2, 400).ok);
  assert.strictEqual(G.auc.turn, 0); // ghế 3 đã phá sản, ghế 1 đã rút
  assert.ok(SG.bid(G, 0, 500).ok);
  assert.strictEqual(G.auc.turn, 2, 'người đã rút không được gọi lại');
  refused(G, 'đã rút còn trả', () => SG.bid(G, 1, 900));
  assert.ok(SG.pass(G, 2).ok);
  assert.strictEqual(G.owner[39], 0);
  assert.strictEqual(G.P[0].cash, 500);

  // ai cũng bỏ cuộc: đất ở lại ngân hàng, lượt đi tiếp
  const N = bare();
  N.phase = 'buy';
  N.cur = 0;
  N.P[0].pos = 39;
  SG.decline(N);
  for (let p = 0; p < 4; p++) assert.ok(SG.pass(N, p).ok);
  assert.strictEqual(N.owner[39], -1);
  assert.ok(!N.auc && N.phase !== 'auction');
});

test('Sài Gòn S18: phá sản về ngân hàng mở 5 phiên đấu giá liền nhau, không mất lô nào', () => {
  const lots = [5, 11, 21, 31, 37];
  const G = bare();
  own(G, 0, lots);
  lots.forEach((i) => {
    G.mort[i] = true;
  });
  G.P[0].cash = 0;
  G.debts = [{ p: 0, to: -1, amt: 9000, why: 'tax', i: -1 }];
  G.cur = 0;
  G.phase = 'debt';
  G.then = 'end';
  assert.ok(SG.bankrupt(G).ok);
  refused(G, 'người phá sản trả giá', () => SG.bid(G, 0, 100));
  const sold = [];
  for (let k = 0; k < 5; k++) {
    assert.strictEqual(G.phase, 'auction', 'phiên ' + (k + 1));
    const i = G.auc.i;
    sold.push(i);
    assert.ok(!G.mort[i], 'đất về ngân hàng phải sạch thế chấp');
    // phiên lẻ: người đầu trả 100đ rồi hai người kia rút; phiên chẵn: cả ba rút
    if (k % 2 === 0) assert.ok(SG.bid(G, G.auc.turn, 100).ok);
    let guard = 0;
    while (G.auc && G.auc.i === i && guard++ < 5) assert.ok(SG.pass(G, G.auc.turn).ok);
    assert.strictEqual(G.owner[i] >= 0, k % 2 === 0);
    sound(G, 'S18 phiên ' + k);
  }
  assert.deepStrictEqual(
    sold.slice().sort((a, b) => a - b),
    lots
  );
  assert.ok(!G.auc && !G.aucq.length && G.phase !== 'auction');
});

test('Sài Gòn S19: người chơi câu giờ, giữ nhà, từ chối mọi giao dịch: máy không hỏi dai, ván vẫn kết thúc', () => {
  let offers = 0;
  let trades = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const G = bare({ seed, spot: seed % 2 > 0, levels: ['medium', 'hard', 'hard', 'medium'] });
    own(G, 0, TRI);
    TRI.forEach((i) => {
      G.h[i] = 4;
    });
    G.bank.house -= 12;
    own(G, 0, [21, 31]);
    G.P[0].cash = 9000;
    const asked = {};
    const step = (g, p) => {
      if (p !== 0) {
        assert.ok(SG.aiStep(g, p));
        if (g.offer) {
          const key = g.offer.give.lots + '>' + g.offer.get.lots;
          offers++;
          if (asked[key] != null)
            assert.ok(g.round - asked[key] >= 5, 'hỏi lại sau ' + (g.round - asked[key]) + ' vòng');
          asked[key] = g.round;
        }
        g.ev.forEach((e) => {
          if (e.t === 'trade') trades++;
        });
        return;
      }
      if (g.offer) assert.ok(SG.answer(g, false).ok);
      else if (g.phase === 'roll')
        assert.ok(SG.roll(g).ok); // trong khám cũng chỉ tung, không nộp phạt
      else if (g.phase === 'end') assert.ok(SG.endTurn(g).ok);
      else assert.ok(SG.aiStep(g, 0));
    };
    play(G, { step, rounds: 250, max: 6000, tag: 'S19 #' + seed });
  }
  assert.ok(offers > 0, 'máy phải có lúc hỏi mua');
  assert.ok(trades > 0, 'bị từ chối thì máy phải giao dịch với nhau');
});
