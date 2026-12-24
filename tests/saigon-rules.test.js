/* SaiGonMonopoly: từng tình huống theo sách luật (20 ca hay sai trong docs/SAIGONOPOLY-TEST-PLAN.md), xúc xắc công bằng, máy không nhìn trộm.
   Ván máy đấu máy nằm ở saigon-sim.test.js. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, play } = require('./saigon-referee.js');
const T = SG.TILES,
  eq = assert.strictEqual,
  is = assert.ok,
  copy = (x) => JSON.parse(JSON.stringify(x));
const LV = ['easy', 'medium', 'hard'];

test('Sài Gòn: cùng seed thì cùng ván', () => {
  eq(JSON.stringify(play({ n: 4, seed: 99 })), JSON.stringify(play({ n: 4, seed: 99 })));
});
/* người chơi bấm bừa: thử cả nước sai, nước sai không được đổi ván */
test('Sài Gòn: người bấm bừa không phá được luật', () => {
  let bad = 0,
    good = 0;
  for (let s = 1; s <= 40; s++) {
    let r = s * 7919;
    const rnd = (n) => {
      r = (r * 1103515245 + 12345) & 0x7fffffff;
      return (r >> 8) % n;
    };
    play(
      { n: 3, seed: s, level: 'medium', mode: ['fast', 'classic', 'last'][s % 3] },
      {
        step: (G, p) => {
          if (p) {
            SG.aiStep(G, p);
            return;
          }
          const i = rnd(40),
            q = 1 + rnd(2);
          const all = [
            () => SG.roll(G),
            () => SG.payJail(G),
            () => SG.useFree(G),
            () => SG.buy(G),
            () => SG.decline(G),
            () => SG.bid(G, 0, (rnd(30) + 1) * 100),
            () => SG.bid(G, 1, 100),
            () => SG.pass(G, 0),
            () => SG.build(G, 0, i),
            () => SG.sell(G, 0, i),
            () => SG.mortgage(G, 0, i),
            () => SG.redeem(G, 0, i),
            () => SG.bus(G, rnd(13)),
            () => SG.goAny(G, i),
            () => SG.setFest(G, i),
            () => SG.keepMort(G, rnd(2) === 1),
            () => SG.payDebt(G),
            () => SG.endTurn(G),
            () => SG.answer(G, rnd(2) === 1),
            () =>
              SG.propose(G, {
                from: 0,
                to: q,
                give: { cash: rnd(20) * 100, lots: SG.lotsOf(G, 0).filter(() => rnd(4) === 0), free: 0 },
                get: { cash: 0, lots: [SG.LOTS[rnd(28)]], free: 0 }
              })
          ];
          for (let k = 0; k < 60; k++) {
            const was = JSON.stringify(G),
              x = all[rnd(all.length)]();
            if (x.ok) {
              good++;
              return;
            }
            bad++;
            is(x.msg, 'nước sai phải có lý do');
            eq(JSON.stringify(G), was, 'nước sai làm đổi ván');
          }
          SG.aiStep(G, 0);
        }
      }
    );
  }
  is(bad > 3000 && good > 500, bad + ', ' + good);
});

/* ---------- Từng luật ---------- */
// bàn trống, tới lượt người 0, xúc xắc định sẵn
function table(o, dice) {
  const G = SG.newGame(Object.assign({ n: 3, seed: 5, mode: 'classic', level: 'medium', fest: false }, o));
  G.cur = 0;
  G.ev = [];
  if (dice) rig(G, dice);
  return G;
}
// tìm hạt giống xúc xắc cho ra đúng dãy cần
function rig(G, want) {
  for (let s = 1; s < 5e6; s++) {
    const X = { dseed: s };
    if (want.every((d) => SG.die(X) === d)) {
      G.dseed = s;
      return;
    }
  }
  throw new Error('không tìm được xúc xắc');
}
const own = (G, p, ...lots) =>
  lots.forEach((i) => {
    G.owner[i] = p;
  });

test('Sài Gòn luật: bảng 40 ô đúng 10 lần Monopoly', () => {
  eq(T.length, 40);
  eq(SG.LOTS.length, 28);
  eq(
    SG.LOTS.reduce((s, i) => s + T[i].price, 0),
    56900
  );
  assert.deepStrictEqual(SG.SETS, [
    [1, 3],
    [6, 8, 9],
    [11, 13, 14],
    [16, 18, 19],
    [21, 23, 24],
    [26, 27, 29],
    [31, 32, 34],
    [37, 39]
  ]);
  assert.deepStrictEqual(T[39].rent, [500, 2000, 6000, 14000, 17000, 20000]);
  assert.deepStrictEqual(T[19].rent, [160, 800, 2200, 6000, 8000, 10000]);
  eq(SG.CARDS.filter((c) => c.d === 'c' && !c.fest).length, 16);
  eq(SG.CARDS.filter((c) => c.d === 'x' && !c.fest).length, 16);
  eq(SG.CARDS.filter((c) => c.fest).length, 4);
});
test('Sài Gòn luật: tiền thuê ô phố, bến, tiện ích', () => {
  const G = table();
  own(G, 1, 1);
  eq(SG.rent(G, 1), 20);
  own(G, 1, 3);
  eq(SG.rent(G, 1), 40);
  eq(SG.rent(G, 3), 80);
  G.mort[3] = true;
  eq(SG.rent(G, 3), 0);
  eq(SG.rent(G, 1), 40, 'ô kia thế chấp thì ô này vẫn ×2');
  G.mort[3] = false;
  G.h[1] = 1;
  eq(SG.rent(G, 1), 100);
  eq(SG.rent(G, 3), 80);
  G.h[1] = 5;
  eq(SG.rent(G, 1), 2500);
  [5, 15, 25, 35].forEach((i, k) => {
    own(G, 2, i);
    eq(SG.rent(G, 5), [250, 500, 1000, 2000][k]);
  });
  G.mort[35] = true;
  eq(SG.rent(G, 5), 2000);
  own(G, 1, 12);
  eq(SG.rent(G, 12, 7), 280);
  own(G, 1, 28);
  eq(SG.rent(G, 12, 7), 700);
  G.fest = 12;
  eq(SG.rent(G, 12, 7), 1400);
});
test('Sài Gòn luật: tung đôi đi tiếp, đôi thứ ba vào khám và không đi nước đó', () => {
  const G = table({}, [2, 2, 5, 5, 3, 3]);
  own(G, 0, 14);
  SG.roll(G);
  eq(G.P[0].pos, 4);
  eq(G.phase, 'roll');
  eq(G.dbl, 1);
  eq(G.P[0].cash, 13000, 'thuế 2.000đ');
  SG.roll(G);
  eq(G.P[0].pos, 14);
  eq(G.phase, 'roll');
  eq(G.dbl, 2);
  SG.roll(G);
  eq(G.P[0].pos, 10);
  eq(G.P[0].jail, 1);
  eq(G.phase, 'end');
  eq(G.P[0].cash, 13000);
});
test('Sài Gòn luật: ra khám bằng đôi thì không được tung thêm; lượt 3 không đôi thì nộp 500đ rồi đi', () => {
  let G = table({}, [5, 5]);
  G.P[0].pos = 10;
  G.P[0].jail = 1;
  SG.roll(G);
  eq(G.P[0].jail, 0);
  eq(G.P[0].pos, 20);
  eq(G.phase, 'end');
  eq(G.P[0].cash, 15000);
  G = table({}, [1, 2, 2, 3, 4, 6]);
  G.P[0].pos = 10;
  G.P[0].jail = 1;
  SG.roll(G);
  eq(G.phase, 'end');
  eq(G.P[0].jail, 2);
  eq(G.P[0].pos, 10);
  G.phase = G.then = 'roll';
  SG.roll(G);
  eq(G.P[0].jail, 3);
  G.phase = G.then = 'roll';
  SG.roll(G);
  eq(G.P[0].jail, 0);
  eq(G.P[0].pos, 20);
  eq(G.P[0].cash, 14500);
  G = table({}, [1, 2]);
  G.P[0].pos = 10;
  G.P[0].jail = 1;
  is(SG.payJail(G).ok);
  eq(G.P[0].cash, 14500);
  eq(G.phase, 'roll');
  SG.roll(G);
  eq(G.P[0].pos, 13);
  eq(G.phase, 'buy');
  G = table();
  G.P[0].pos = 10;
  G.P[0].jail = 2;
  G.P[0].free = ['c'];
  const n = G.decks.c.length;
  is(SG.useFree(G).ok);
  eq(G.decks.c.length, n + 1);
  eq(G.P[0].jail, 0);
});
test('Sài Gòn luật: lượt 3 trong khám mà không có 500đ thì phải xoay tiền trước khi đi', () => {
  const G = table({}, [4, 6]);
  Object.assign(G.P[0], { pos: 10, jail: 3, cash: 100 });
  own(G, 0, 39);
  SG.roll(G);
  eq(G.phase, 'debt');
  eq(G.P[0].pos, 10);
  eq(SG.payDebt(G).ok, false);
  is(SG.mortgage(G, 0, 39).ok);
  is(SG.payDebt(G).ok);
  eq(G.P[0].pos, 20);
  eq(G.P[0].cash, 1600);
});
test('Sài Gòn luật: người trong khám vẫn thu tiền thuê', () => {
  const G = table({}, [1, 2]);
  own(G, 1, 3);
  G.P[1].pos = 10;
  G.P[1].jail = 1;
  SG.roll(G);
  eq(G.P[1].cash, 15040);
  eq(G.P[0].cash, 14960);
});
test('Sài Gòn luật: qua hay dừng ở Bến Thành nhận 2.000đ, luật nhà ×2 chỉ khi dừng đúng', () => {
  let G = table({}, [1, 2]);
  G.P[0].pos = 37;
  SG.roll(G);
  eq(G.P[0].pos, 0);
  eq(G.P[0].cash, 17000);
  G = table({ go2: true }, [1, 2]);
  G.P[0].pos = 37;
  SG.roll(G);
  eq(G.P[0].cash, 19000);
  G = table({ go2: true }, [1, 4]);
  G.P[0].pos = 39;
  SG.roll(G);
  eq(G.P[0].pos, 4);
  eq(G.P[0].cash, 15000, '+2.000đ rồi nộp thuế 2.000đ');
  G = table({}, [1, 2]);
  G.P[0].pos = 27;
  SG.roll(G);
  eq(G.P[0].jail, 1);
  eq(G.P[0].cash, 15000, 'vào khám không có tiền');
});
// ép lá trên cùng của chồng bài rồi dừng đúng ô bài
function cardAt(id, o, before) {
  const c = SG.CARDS[id],
    G = table(o, [1, 1]);
  G.P[0].pos = c.d === 'c' ? 5 : 31;
  G.decks[c.d] = [id].concat(G.decks[c.d].filter((x) => x !== id));
  if (before) before(G);
  SG.roll(G);
  return G;
}
test('Sài Gòn luật: từng lá Cơ Hội và Xổ Số làm đúng việc ghi trên lá', () => {
  const NET = {};
  SG.CARDS.forEach((c) => {
    if (c.e[0] === 'get') NET[c.id] = c.e[1];
    if (c.e[0] === 'pay') NET[c.id] = -c.e[1];
    if (c.e[0] === 'each') NET[c.id] = -2 * c.e[1];
    if (c.e[0] === 'from') NET[c.id] = 2 * c.e[1];
  });
  Object.keys(NET).forEach((id) => {
    const G = cardAt(+id, { fest: true });
    eq(G.P[0].cash, 15000 + NET[id], SG.CARDS[id].title);
    eq(G.P.reduce((s, P) => s + P.cash, 0) - 45000, /get|pay/.test(SG.CARDS[id].e[0]) ? NET[id] : 0);
  });
  let G = cardAt(0);
  eq(G.P[0].pos, 0);
  eq(G.P[0].cash, 17000);
  G = cardAt(1);
  eq(G.P[0].pos, 39);
  eq(G.phase, 'buy');
  eq(G.P[0].cash, 15000);
  G = cardAt(4);
  eq(G.P[0].pos, 5);
  eq(G.P[0].cash, 17000, 'từ ô 7 tới ô 5 phải qua Bến Thành');
  G = cardAt(5, {}, (g) => own(g, 1, 15));
  eq(G.P[0].pos, 15);
  eq(G.P[0].cash, 14500, 'bến gần nhất trả gấp đôi');
  G = cardAt(7, {}, (g) => own(g, 1, 12));
  eq(G.P[0].pos, 12);
  is(G.P[0].cash <= 15000 - 200 && (15000 - G.P[0].cash) % 100 === 0, 'tiện ích: 100 × xúc xắc mới');
  G = cardAt(8);
  eq(G.P[0].pos, 4);
  eq(G.P[0].cash, 13000, 'lùi vào ô thuế, không có tiền qua Bến Thành');
  G = cardAt(9);
  assert.deepStrictEqual(G.P[0].free, ['c']);
  is(!G.decks.c.includes(9));
  eq(G.decks.c[G.decks.c.length - 1] === 9, false);
  G = cardAt(10);
  eq(G.P[0].jail, 1);
  eq(G.P[0].pos, 10);
  eq(G.phase, 'end', 'đôi mà vào khám thì hết lượt');
  G = cardAt(11, {}, (g) => {
    own(g, 0, 1, 3, 37, 39);
    g.h[1] = 3;
    g.h[3] = 2;
    g.h[37] = 5;
    g.h[39] = 4;
    g.bank = { house: 23, hotel: 11 };
  });
  eq(G.P[0].cash, 15000 - 9 * 250 - 1000);
  G = cardAt(34, { fest: true });
  eq(G.P[0].pos, 15);
  eq(G.P[0].cash, 15300);
  eq(G.phase, 'buy');
});
test('Sài Gòn luật: không mua thì đấu giá cho cả bàn, kể cả người từ chối; không ai mua thì đất để trống', () => {
  let G = table({}, [1, 2]);
  SG.roll(G);
  eq(G.phase, 'buy');
  SG.decline(G);
  eq(G.phase, 'auction');
  eq(SG.actor(G), 0);
  eq(SG.bid(G, 0, 50).ok, false);
  eq(SG.bid(G, 0, 150).ok, false);
  eq(SG.bid(G, 1, 200).ok, false);
  eq(SG.bid(G, 0, 16000).ok, false);
  is(SG.bid(G, 0, 100).ok);
  eq(SG.bid(G, 1, 100).ok, false);
  is(SG.bid(G, 1, 300).ok);
  SG.pass(G, 2);
  SG.pass(G, 0);
  eq(G.owner[3], 1);
  eq(G.P[1].cash, 14700);
  eq(G.phase, 'end');
  G = table({}, [1, 2]);
  SG.roll(G);
  SG.decline(G);
  [0, 1, 2].forEach((p) => SG.pass(G, p));
  eq(G.owner[3], -1);
  eq(G.phase, 'end');
  G = table({ noAuc: true }, [1, 2]);
  SG.roll(G);
  SG.decline(G);
  eq(G.phase, 'end');
  eq(G.owner[3], -1);
});
test('Sài Gòn luật: xây đều, có ô thế chấp không được xây, hết nhà thì thôi', () => {
  const G = table();
  own(G, 0, 6, 8);
  is(!SG.build(G, 0, 6).ok, 'chưa đủ bộ');
  own(G, 0, 9);
  is(SG.build(G, 0, 6).ok);
  eq(SG.build(G, 0, 6).ok, false);
  is(SG.build(G, 0, 8).ok);
  is(SG.build(G, 0, 9).ok);
  is(SG.build(G, 0, 6).ok);
  eq(G.P[0].cash, 13000);
  eq(SG.sell(G, 0, 8).ok, false, 'phải bán ô nhiều nhà trước');
  is(SG.sell(G, 0, 6).ok);
  eq(G.P[0].cash, 13250);
  eq(SG.mortgage(G, 0, 6).ok, false, 'bộ còn nhà');
  [6, 8, 9].forEach((i) => is(SG.sell(G, 0, i).ok));
  is(SG.mortgage(G, 0, 6).ok);
  eq(SG.build(G, 0, 8).ok, false, 'bộ có ô thế chấp');
  eq(G.P[0].cash, 13250 + 750 + 500);
  is(SG.redeem(G, 0, 6).ok);
  eq(G.P[0].cash, 14500 - 550);
  G.bank.house = 0;
  eq(SG.build(G, 0, 6).ok, false);
  eq(SG.build(G, 1, 6).ok, false);
  G.bank.house = 20;
  G.h[6] = G.h[8] = G.h[9] = 4;
  is(SG.build(G, 0, 6).ok);
  eq(G.h[6], 5);
  eq(G.bank.house, 24);
  eq(G.bank.hotel, 11);
  G.bank.hotel = 0;
  eq(SG.build(G, 0, 8).ok, false);
});
test('Sài Gòn luật: bán biệt thự khi ngân hàng thiếu nhà thì hạ cả bộ', () => {
  const G = table();
  own(G, 0, 37, 39);
  G.h[37] = G.h[39] = 5;
  G.bank = { house: 6, hotel: 10 };
  let plan = SG.sellPlan(G, 0, 39);
  eq(plan.whole, false);
  G.bank.house = 3;
  plan = SG.sellPlan(G, 0, 39);
  is(plan.whole);
  assert.deepStrictEqual(plan.to.slice().sort(), [1, 2]);
  eq(plan.refund, 7 * 1000);
  is(SG.sell(G, 0, 39).ok);
  eq(G.bank.house, 0);
  eq(G.bank.hotel, 12);
  eq(G.h[37] + G.h[39], 3);
  eq(G.P[0].cash, 22000);
});
test('Sài Gòn luật: thiếu tiền thì xoay trước, phá sản cho người thì giao hết tài sản, đất thế chấp phải trả 10%', () => {
  const G = table({}, [1, 2]);
  own(G, 1, 3, 1);
  G.h[1] = G.h[3] = 5;
  G.bank.hotel = 10;
  own(G, 0, 39, 5);
  G.mort[5] = true;
  G.P[0].cash = 200;
  G.P[0].free = ['x'];
  G.decks.x = G.decks.x.filter((i) => SG.CARDS[i].e[0] !== 'free');
  SG.roll(G);
  eq(G.phase, 'debt');
  eq(SG.actor(G), 0);
  eq(SG.liquid(G, 0), 2200);
  is(SG.bankrupt(G).ok);
  is(G.P[0].out);
  eq(G.owner[39], 1);
  eq(G.owner[5], 1);
  eq(G.P[1].cash, 15200);
  assert.deepStrictEqual(G.P[1].free, ['x']);
  eq(G.phase, 'mort');
  eq(SG.actor(G), 1);
  const H = copy(G);
  SG.keepMort(G, false);
  eq(G.P[1].cash, 15100);
  is(G.mort[5]);
  SG.keepMort(H, true);
  eq(H.P[1].cash, 14100);
  is(!H.mort[5]);
  eq(G.phase, 'roll');
  is(G.cur !== 0);
});
test('Sài Gòn luật: phá sản vì ngân hàng thì gỡ thế chấp và đấu giá từng ô', () => {
  const G = table({}, [1, 3]);
  own(G, 0, 1, 39);
  G.mort[1] = true;
  G.mort[39] = true;
  G.P[0].cash = 100;
  SG.roll(G);
  eq(G.phase, 'debt');
  SG.bankrupt(G);
  eq(G.phase, 'auction');
  eq(G.auc.i, 1);
  is(!G.auc.in[0]);
  is(!G.mort[39]);
  SG.bid(G, SG.actor(G), 700);
  SG.pass(G, SG.actor(G));
  eq(G.auc.i, 39);
  SG.pass(G, SG.actor(G));
  SG.pass(G, SG.actor(G));
  eq(G.owner[39], -1);
  is(G.owner[1] > 0);
  eq(G.phase, 'roll');
});
test('Sài Gòn luật: người cuối cùng còn vốn thắng ngay', () => {
  const G = table({ n: 2 }, [1, 3]);
  G.P[0].cash = 0;
  SG.roll(G);
  SG.bankrupt(G);
  eq(G.phase, 'over');
  eq(G.result.reason, 'last_survivor');
  assert.deepStrictEqual(G.result.winners, [1]);
  eq(SG.actor(G), -1);
});
test('Sài Gòn luật: xúc xắc Xe Lam', () => {
  // mặt 4 = Phú Hộ, 6 = Xe Lam
  let G = table({ mode: 'fast', speed: true }, [1, 2, 4]);
  G.owner = G.owner.map(() => -1);
  G.P[0].cash = 15000;
  SG.roll(G);
  eq(G.dice[2], null, 'vòng 1 chưa dùng');
  const go = (d, f) => {
    const g = table({ mode: 'fast', speed: true }, d);
    g.owner = g.owner.map(() => -1);
    g.P[0].cash = 15000;
    g.round = 2;
    if (f) f(g);
    SG.roll(g);
    return g;
  };
  G = go([1, 2, 3]);
  eq(G.P[0].pos, 6);
  G = go([1, 3, 4]);
  eq(G.P[0].pos, 5, 'ô 4 thuế rồi tới ô trống kế tiếp');
  eq(G.phase, 'buy');
  G = go([1, 2, 4]);
  eq(G.P[0].pos, 3);
  SG.buy(G);
  eq(G.P[0].pos, 5);
  eq(G.phase, 'buy');
  G = go([1, 3, 4], (g) => {
    SG.LOTS.forEach((i) => own(g, 0, i));
    own(g, 1, 11);
    own(g, 2, 9);
    g.mort[9] = true;
  });
  eq(G.P[0].pos, 11, 'hết đất trống: tới ô phải trả tiền');
  eq(G.P[0].cash, 13000 - 100);
  G = go([2, 5, 6]);
  eq(G.phase, 'bus');
  assert.deepStrictEqual(SG.busSteps(G), [2, 5, 7]);
  eq(SG.bus(G, 3).ok, false);
  SG.bus(G, 5);
  eq(G.P[0].pos, 5);
  G = go([2, 2, 2]);
  eq(G.phase, 'any');
  SG.goAny(G, 39);
  eq(G.P[0].pos, 39);
  SG.buy(G);
  eq(G.phase, 'end', 'ba viên giống nhau không được tung thêm');
  eq(G.dbl, 0);
  G = go([1, 1, 2]);
  eq(G.P[0].pos, 4);
  eq(G.phase, 'roll', 'đôi vẫn chỉ xét hai viên thường');
});
/* Bảng "được tung thêm hay không" trong docs/SAIGONOPOLY-TEST-PLAN.md, dòng 5 và 6: mỗi dòng một thế bàn thật.
   Đất của người đi hết để khỏi vướng mua bán; chỉ ô nào cần mới bỏ trống. */
test('Sài Gòn luật: bảng tung thêm khi ra đôi, ba đôi, ra khám và ba mặt giống nhau', () => {
  const start = (dice, o) => {
    const G = table({ mode: 'fast', speed: true }, dice);
    G.owner = G.owner.map((x) => (x === null ? null : -1));
    SG.LOTS.forEach((i) => own(G, 0, i));
    G.P[0].cash = 15000;
    G.round = 2;
    if (o) o(G);
    return G;
  };
  const LAM = 6,
    RICH = 4;
  // 1. đôi thường, kèm mặt số, Xe Lam hay Ông Phú Hộ đều được tung thêm
  let G = start([1, 1, 3]);
  SG.roll(G);
  assert.deepStrictEqual([G.P[0].pos, G.phase, G.dbl], [5, 'roll', 1]);
  G = start([2, 2, LAM], (g) => (g.P[0].pos = 10));
  SG.roll(G);
  eq(G.phase, 'bus');
  is(SG.bus(G, 4).ok);
  assert.deepStrictEqual([G.P[0].pos, G.phase, G.dbl], [14, 'roll', 1]);
  G = start([4, 4, RICH], (g) => own(g, -1, 11));
  SG.roll(G);
  assert.deepStrictEqual([G.P[0].pos, G.phase], [11, 'buy'], 'Ông Phú Hộ dẫn tới đất trống');
  SG.buy(G);
  assert.deepStrictEqual([G.phase, G.dbl], ['roll', 1]);
  // 2. đôi lần ba: vào khám trước khi đi, không tiền Bến Thành, không xét viên thứ ba
  for (const third of [2, LAM, RICH]) {
    G = start([5, 5, third], (g) => {
      g.P[0].pos = 35;
      g.dbl = 2;
    });
    SG.roll(G);
    assert.deepStrictEqual([G.P[0].pos, G.P[0].jail, G.phase, G.P[0].cash], [10, 1, 'end', 15000]);
    is(!G.ev.some((e) => e.t === 'move' || e.t === 'go'), 'chưa kịp đi bước nào');
  }
  // 3. ra đôi rồi vào khám vì ô Vào Khám hay vì lá bài: mất lượt tung thêm, viên thứ ba cũng bỏ
  for (const third of [1, RICH]) {
    G = start([3, 3, third], (g) => {
      g.P[0].pos = third === 1 ? 23 : 24;
    });
    SG.roll(G);
    assert.deepStrictEqual([G.P[0].pos, G.P[0].jail, G.phase, G.P[0].cash], [10, 1, 'end', 15000]);
  }
  for (const id of SG.CARDS.filter((c) => c.e[0] === 'jail').map((c) => c.id)) {
    G = cardAt(id);
    assert.deepStrictEqual([G.P[0].pos, G.P[0].jail, G.phase], [10, 1, 'end'], SG.CARDS[id].title);
  }
  // 4. nộp 500đ hoặc dùng giấy bảo lãnh trước khi tung: như người ngoài, ra đôi được tung thêm
  for (const how of ['payJail', 'useFree']) {
    G = table({}, [4, 4]);
    own(G, 0, 18);
    G.P[0].pos = 10;
    G.P[0].jail = 2;
    if (how === 'useFree') G.P[0].free = ['c'];
    is(SG[how](G).ok, how);
    SG.roll(G);
    assert.deepStrictEqual([G.P[0].pos, G.P[0].jail, G.phase, G.dbl], [18, 0, 'roll', 1], how);
  }
  // 5. tung đôi để ra khám: đi đúng số đó rồi hết lượt, viên thứ ba không dùng
  G = start([4, 4, 3], (g) => {
    g.P[0].pos = 10;
    g.P[0].jail = 1;
  });
  SG.roll(G);
  assert.deepStrictEqual([G.P[0].pos, G.P[0].jail, G.phase, G.P[0].cash], [18, 0, 'end', 15000]);
  // 6. đã hai đôi rồi ra ba mặt giống nhau: không vào khám, tới ô tuỳ chọn rồi hết lượt
  G = start([2, 2, 5, 5, 3, 3, 3], (g) => {
    g.round = 1; // vòng 1 chưa có viên thứ ba
  });
  SG.roll(G);
  SG.roll(G);
  assert.deepStrictEqual([G.P[0].pos, G.phase, G.dbl], [14, 'roll', 2]);
  G.round = 2;
  SG.roll(G);
  assert.deepStrictEqual([G.phase, G.P[0].jail], ['any', 0]);
  is(SG.goAny(G, 39).ok);
  assert.deepStrictEqual([G.P[0].pos, G.phase], [39, 'end']);
  is(SG.endTurn(G).ok);
  assert.deepStrictEqual([G.cur, G.phase, G.dbl], [1, 'roll', 0], 'người sau đếm đôi lại từ đầu');
});
test('Sài Gòn luật: Lễ Hội chỉ một ô, hũ Thảo Cầm Viên', () => {
  let G = table({ fest: true }, [4, 6]);
  G.P[0].pos = 10;
  own(G, 0, 1);
  own(G, 1, 39);
  G.fest = 39;
  eq(SG.rent(G, 39), 1000);
  SG.roll(G);
  eq(G.phase, 'fest');
  eq(SG.setFest(G, 39).ok, false);
  is(SG.setFest(G, 1).ok);
  eq(SG.rent(G, 39), 500);
  eq(SG.rent(G, 1), 40);
  G = table({ pot: true }, [1, 3]);
  SG.roll(G);
  eq(G.pot, 2000);
  G.phase = G.then = 'roll';
  G.P[0].pos = 10;
  rig(G, [4, 6]);
  SG.roll(G);
  eq(G.P[0].cash, 15000);
  eq(G.pot, 0);
});
test('Sài Gòn luật: giao dịch', () => {
  const G = table(),
    o = (gc, gl, tc, tl) => ({
      from: 0,
      to: 1,
      give: { cash: gc, lots: gl, free: 0 },
      get: { cash: tc, lots: tl, free: 0 }
    });
  own(G, 0, 1, 6);
  own(G, 1, 3, 8, 11, 13, 14);
  G.h[11] = 1;
  G.h[13] = G.h[14] = 0;
  G.bank.house = 31;
  [
    o(0, [3], 0, [8]),
    o(99999, [], 0, [8]),
    o(100, [], 0, [11]),
    o(0, [], 0, [8]),
    o(100, [], 100, [8]),
    o(0, [1, 1], 0, [8])
  ].forEach((x) => eq(SG.propose(G, x).ok, false));
  const r = SG.propose(G, o(9000, [], 0, [8]));
  is(r.yes);
  eq(G.owner[8], 0);
  eq(G.P[0].cash, 6000);
  eq(G.P[1].cash, 24000);
  const c = SG.propose(G, o(300, [], 0, [3]));
  eq(c.yes, false);
  if (c.counter) {
    is(c.counter.give.cash > 300);
    is(SG.judge(G, c.counter).yes, 'đã mặc cả thì phải nhận giá đó');
  }
  G.cur = 1;
  G.phase = G.then = 'roll';
  const a = { from: 1, to: 0, give: { cash: 0, lots: [3], free: 0 }, get: { cash: 0, lots: [8], free: 0 } };
  is(SG.propose(G, a).wait);
  eq(SG.actor(G), 0);
  eq(SG.roll(G).ok, false, 'phải trả lời trước');
  SG.answer(G, false);
  eq(G.owner[3], 1);
  is(SG.propose(G, a).wait);
  SG.answer(G, true);
  eq(G.owner[3], 0);
  eq(G.owner[8], 1);
});

test('Sài Gòn luật: lùi 3 ô từ Cơ Hội 36 vào ô Xổ Số 33 thì rút tiếp, lùi không bao giờ có tiền Bến Thành', () => {
  const G = table({}, [1, 1]);
  G.P[0].pos = 34;
  G.decks.c = [8].concat(G.decks.c.filter((x) => x !== 8));
  const j = SG.CARDS.findIndex((c) => c.d === 'x' && c.e[0] === 'jail');
  G.decks.x = [j].concat(G.decks.x.filter((x) => x !== j));
  SG.roll(G);
  eq(G.P[0].jail, 1, 'lá Xổ Số rút tiếp phải có hiệu lực');
  eq(G.P[0].cash, 15000);
  eq(G.phase, 'end');
});
test('Sài Gòn luật: từ Cơ Hội 36 tới bến và tiện ích gần nhất phải vòng qua Bến Thành', () => {
  const at = (id, f) => {
    const G = table({}, [1, 1]);
    G.P[0].pos = 34;
    G.decks.c = [id].concat(G.decks.c.filter((x) => x !== id));
    f(G);
    SG.roll(G);
    return G;
  };
  let G = at(5, (g) => own(g, 1, 5, 15, 25, 35));
  eq(G.P[0].pos, 5);
  eq(G.P[0].cash, 15000 + 2000 - 4000, 'đủ 4 bến ×2 = 4.000đ');
  G = at(7, (g) => own(g, 1, 12));
  eq(G.P[0].pos, 12);
  const e = G.ev.filter((x) => x.t === 'roll')[1];
  is(e.util, 'phải tung xúc xắc mới');
  eq(G.P[0].cash, 17000 - 100 * (e.d[0] + e.d[1]));
  G = at(7, () => {});
  eq(G.phase, 'buy', 'tiện ích trống thì được mua');
});
test('Sài Gòn luật: đi thường tới Khám là thăm nuôi; người trong khám vẫn đấu giá, xây nhà, giao dịch', () => {
  let G = table({}, [4, 6]);
  SG.roll(G);
  eq(G.P[0].pos, 10);
  eq(G.P[0].jail, 0);
  eq(G.phase, 'end');
  G = table();
  Object.assign(G.P[0], { pos: 10, jail: 1 });
  own(G, 0, 1, 3, 5);
  own(G, 1, 6);
  is(SG.build(G, 0, 1).ok);
  is(
    SG.propose(G, { from: 0, to: 1, give: { cash: 9000, lots: [], free: 0 }, get: { cash: 0, lots: [6], free: 0 } }).yes
  );
  G = table({}, [1, 2]);
  Object.assign(G.P[1], { pos: 10, jail: 2 });
  SG.roll(G);
  SG.decline(G);
  SG.pass(G, 0);
  is(SG.bid(G, 1, 100).ok);
});
test('Sài Gòn luật: chỉ được phá sản khi bán và thế chấp hết vẫn không đủ', () => {
  const G = table({}, [1, 3]);
  own(G, 0, 39);
  G.P[0].cash = 100;
  G.mort[39] = false;
  G.owner[39] = 0;
  G.P[0].cash = 300;
  SG.roll(G);
  eq(G.phase, 'debt');
  eq(SG.liquid(G, 0), 2300);
  const was = JSON.stringify(G);
  eq(SG.bankrupt(G).ok, false);
  eq(JSON.stringify(G), was);
  is(SG.mortgage(G, 0, 39).ok);
  is(SG.payDebt(G).ok);
  eq(G.P[0].cash, 300);
});
test('Sài Gòn luật: phá sản dây chuyền: người nhận đất thế chấp không đủ 10% thì cũng phá sản, đất về đấu giá', () => {
  const G = table({ n: 3 }, [1, 2]);
  own(G, 1, 3);
  own(G, 0, 39, 37, 34, 32);
  [39, 37, 34, 32].forEach((i) => {
    G.mort[i] = true;
  });
  G.mort[3] = false;
  G.P[0].cash = 10;
  G.P[1].cash = 0;
  G.h[3] = 0;
  SG.roll(G);
  eq(G.phase, 'debt');
  is(SG.bankrupt(G).ok);
  eq(G.phase, 'mort');
  eq(SG.actor(G), 1);
  SG.keepMort(G, false);
  eq(G.phase, 'debt', 'thiếu 10%');
  eq(G.debts[0].to, -1);
  is(SG.mortgage(G, 1, 3).ok, 'còn ô 3 để thế chấp');
  eq(G.P[1].cash, 10 + 300);
  let k = 0;
  while (G.phase !== 'over' && G.phase !== 'auction' && k++ < 20) {
    if (G.phase === 'mort') SG.keepMort(G, false);
    else if (G.phase === 'debt') {
      if (!SG.payDebt(G).ok) SG.bankrupt(G);
    } else break;
  }
  if (G.P[1].out) {
    eq(G.phase, 'over');
    assert.deepStrictEqual(G.result.winners, [2]);
    assert.deepStrictEqual(
      G.result.rank.map((r) => r.p),
      [2, 1, 0]
    );
  }
  G.P.forEach((P) => is(P.cash >= 0));
});
test('Sài Gòn luật: mọi khoản thế chấp là số nguyên, chẵn 5 đồng', () => {
  SG.LOTS.forEach((i) => {
    eq(SG.mortVal(i), T[i].price / 2);
    eq(SG.redeemCost(i) * 10, SG.mortVal(i) * 11);
    eq(SG.redeemCost(i) % 5, 0);
  });
});
test('Sài Gòn luật: ba nhịp chơi', () => {
  const f = SG.newGame({ seed: 1, mode: 'fast' }),
    c = SG.newGame({ seed: 1, mode: 'classic' }),
    l = SG.newGame({ seed: 1, mode: 'last' }),
    l2 = SG.newGame({ seed: 1, mode: 'last', speed: false });
  assert.deepStrictEqual([f.cap, c.cap, l.cap, l2.cap], [45, 80, 0, 0]);
  assert.deepStrictEqual(
    [f.rule.spot, c.rule.spot, l.rule.spot],
    [true, false, true],
    'Cổ Điển mặc định xây theo luật gốc'
  );
  // số ô chia sẵn và xúc xắc mặc định của từng nhịp: xem S27 trong saigon-money.test.js
  assert.deepStrictEqual(
    [f, c, l, l2].map((G) => G.rule.speed),
    [false, false, false, false]
  );
  assert.strictEqual(SG.newGame({ seed: 1, mode: 'last', speed: true }).rule.speed, true, 'vẫn bật lên được');
  assert.deepStrictEqual(
    [c, l2].map((G) => G.owner.filter((x) => x >= 0).length),
    [0, 0]
  );
  l2.round = 5000;
  l2.cur = 3;
  l2.played = [0, 1, 2];
  l2.phase = l2.then = 'end';
  SG.endTurn(l2);
  eq(l2.round, 5001);
  eq(l2.phase, 'roll', 'Tới Cùng không có giới hạn vòng');
  eq(JSON.stringify(copy(l2)), JSON.stringify(l2));
});

/* ---------- Công bằng ---------- */
test('Sài Gòn công bằng: xúc xắc đều mặt, đôi 1/6, không lệ thuộc cấp độ hay người chơi', () => {
  const face = Array(7).fill(0);
  let dbl = 0;
  const N = 60000,
    X = { dseed: 12345 };
  for (let k = 0; k < N; k++) {
    const a = SG.die(X),
      b = SG.die(X);
    face[a]++;
    face[b]++;
    if (a === b) dbl++;
  }
  for (let f = 1; f < 7; f++) is(Math.abs(face[f] / N / 2 - 1 / 6) < 0.005, 'mặt ' + f + ': ' + face[f]);
  is(Math.abs(dbl / N - 1 / 6) < 0.008, 'đôi ' + dbl);
  const R = { real: true },
    seen = Array(7).fill(0);
  for (let k = 0; k < 12000; k++) seen[SG.die(R)]++;
  for (let f = 1; f < 7; f++) is(Math.abs(seen[f] / 12000 - 1 / 6) < 0.015, 'số thật, mặt ' + f);
  // cùng seed thì dãy xúc xắc giống nhau dù máy dễ hay khó
  const seq = (level) => {
    const G = SG.newGame({ n: 3, seed: 77, level, mode: 'classic' }),
      out = [];
    for (let k = 0; k < 4000 && out.length < 30; k++) {
      SG.aiStep(G, SG.actor(G));
      G.ev.forEach((e) => {
        if (e.t === 'roll') out.push(e.d[0], e.d[1]);
      });
      G.ev = [];
    }
    return out.slice(0, 30).join();
  };
  eq(seq('easy'), seq('hard'));
});
test('Sài Gòn công bằng: máy không nhìn chồng bài úp hay hạt giống xúc xắc', () => {
  let n = 0;
  for (let s = 1; s <= 12; s++) {
    const G = SG.newGame({ n: 3, seed: s * 17, level: LV[s % 3] });
    for (let k = 0; k < 250 && G.phase !== 'over'; k++) {
      const p = SG.actor(G),
        A = copy(G),
        B = copy(G);
      // đảo mọi thứ đang giấu: thứ tự hai chồng bài, xúc xắc sắp ra
      B.decks.c.reverse();
      B.decks.x.reverse();
      B.dseed = 987654 + k;
      SG.aiStep(A, p);
      SG.aiStep(B, p);
      // nước máy chọn = sự kiện đầu tiên (với lượt tung thì chỉ biết là đã chọn tung)
      const act = (X) => {
        const e = X.ev.slice(G.ev.length)[0];
        return e && e.t === 'roll' ? 'roll' : e;
      };
      assert.deepStrictEqual(act(A), act(B));
      n++;
      SG.aiStep(G, p);
      G.ev = [];
    }
  }
  is(n > 1000, String(n));
});

/* ---------- cố vấn trả nợ và chuộc đất (SG.rescuePlan, SG.bestRedeem) ---------- */
// ván trống, người 0 đang nợ ngân hàng `need`, giữ các ô `lots`, mỗi ô `h` căn nhà
function owing(cash, need, lots, h) {
  const G = SG.newGame({ n: 4, seed: 3, mode: 'classic' });
  G.owner = G.owner.map(() => -1);
  lots.forEach((i, k) => {
    G.owner[i] = 0;
    G.h[i] = h ? h[k] || 0 : 0;
    G.bank[G.h[i] === 5 ? 'hotel' : 'house'] -= G.h[i] === 5 ? 1 : G.h[i];
  });
  G.P[0].cash = cash;
  G.cur = 0;
  G.phase = 'debt';
  G.debts = [{ p: 0, to: -1, amt: need, why: 'tax', i: 4 }];
  return G;
}
// làm từng bước trên ván thật, bước nào cũng phải hợp lệ; trả về số tiền cuối cùng
function obey(G, plan) {
  plan.steps.forEach((s, k) => {
    const had = G.P[0].cash,
      r = SG[s.act](G, 0, s.i);
    is(r.ok, 'bước ' + (k + 1) + ' bị từ chối: ' + r.msg);
    eq(G.P[0].cash - had, s.gain);
  });
  return G.P[0].cash;
}
const brief = (plan) => plan.steps.map((s) => s.act + ' ' + s.i).join(', ');

test('Sài Gòn cố vấn: thiếu 700đ thì cầm Điện Lực (750đ), không cầm Lê Lợi (1.500đ), không đụng tới nhà', () => {
  [2, 3, 4].forEach((n) => {
    const G = owing(100, 800, [12, 31, 16, 18, 19], [0, 0, 3, 3, 3]);
    for (let p = n; p < 4; p++) G.P[p].out = true;
    const plan = SG.rescuePlan(G, 0, 800);
    eq(brief(plan), 'mortgage 12');
    assert.deepStrictEqual(
      [plan.ok, plan.short, plan.totalGain, plan.leftCash, plan.summary],
      [true, 700, 750, 50, 'loose_first']
    );
    eq(obey(G, plan), 850);
  });
  // vừa khít bằng hai ô lẻ thì hơn một ô dư nhiều; đủ tiền sẵn thì không gợi ý gì
  eq(SG.rescuePlan(owing(0, 1050, [1, 12, 39]), 0, 1050).totalGain, 1050);
  assert.deepStrictEqual(SG.rescuePlan(owing(900, 800, [12]), 0, 800).steps, []);
});
test('Sài Gòn cố vấn: buộc bán nhà thì hạ từ căn thứ tư, giữ mốc 3 nhà và bán đều', () => {
  const G = owing(0, 1200, [16, 18, 19, 21, 23, 24], [5, 4, 4, 3, 3, 3]),
    plan = SG.rescuePlan(G, 0, 1200);
  eq(plan.summary, 'keep_3h');
  obey(G, plan);
  is(G.P[0].cash >= 1200);
  is(
    [16, 18, 19, 21, 23, 24].every((i) => G.h[i] >= 3),
    'không ô nào tụt dưới 3 nhà'
  );
  // thiếu nhiều hơn: hy sinh một bộ, bộ kia còn nguyên
  const H = owing(0, 9000, [16, 18, 19, 21, 23, 24], [3, 3, 3, 3, 3, 3]),
    big = SG.rescuePlan(H, 0, 9000);
  eq(big.summary, 'keep_core');
  is(obey(H, big) >= 9000);
  is([3, 4].some((k) => SG.SETS[k].every((i) => H.h[i] === 3 && !H.mort[i])));
  // kho hết nhà: hạ một biệt thự là sập cả bộ, nên cầm đất khác nếu còn
  const K = owing(0, 900, [16, 18, 19, 5], [5, 5, 5, 0]);
  K.bank.house = 0;
  eq(brief(SG.rescuePlan(K, 0, 900)), 'mortgage 5');
  K.mort[5] = true;
  const all = SG.rescuePlan(K, 0, 900);
  eq(all.steps[0].tag, 'whole');
  is(obey(K, all) >= 900);
});
test('Sài Gòn cố vấn: đất trong bộ chưa xây chỉ cầm khi hết cách rẻ hơn; bán và cầm hết vẫn thiếu thì nói thẳng', () => {
  eq(brief(SG.rescuePlan(owing(0, 700, [16, 18, 19, 11, 13]), 0, 700)), 'mortgage 13');
  const G = owing(200, 9000, [1, 3, 12], [1, 0, 0]),
    was = copy(G),
    plan = SG.rescuePlan(G, 0, 9000);
  assert.deepStrictEqual(plan, {
    ok: false,
    need: 9000,
    short: 8800,
    totalGain: 250 + 300 + 300 + 750,
    leftCash: 200 + 1600 - 9000,
    steps: [],
    summary: 'short_all'
  });
  assert.deepStrictEqual(G, was, 'gợi ý không được đổi ván');
});
test('Sài Gòn cố vấn: 4.000 thế ngẫu nhiên: bước nào cũng hợp lệ, đủ tiền, không thừa bước, không đọc thông tin kín', () => {
  let r = 20261223,
    many = 0;
  const int = (n) => {
    r = (r * 1103515245 + 12345) & 0x7fffffff;
    return (r >> 8) % n;
  };
  for (let k = 0; k < 4000; k++) {
    const G = owing(int(300) * 10, 1, []);
    SG.LOTS.forEach((i) => (G.owner[i] = int(5) - 1));
    for (let j = int(4); j > 0; j--) SG.SETS[int(8)].forEach((i) => (G.owner[i] = 0));
    SG.SETS.forEach((S, g) => {
      const o = G.owner[S[0]],
        lv = int(6),
        up = int(S.length);
      if (o < 0 || !SG.hasSet(G, o, g) || int(4) === 0) return;
      const h = S.map((_, j) => Math.min(5, lv + (j < up ? 1 : 0))),
        n = h.reduce((a, x) => a + (x < 5 ? x : 0), 0),
        big = h.filter((x) => x === 5).length;
      if (n > G.bank.house || big > G.bank.hotel) return;
      S.forEach((i, j) => (G.h[i] = h[j]));
      G.bank.house -= n;
      G.bank.hotel -= big;
    });
    if (int(3) === 0) G.bank.house = Math.min(G.bank.house, int(6));
    SG.LOTS.forEach((i) => {
      if (int(5) === 0 && G.owner[i] >= 0 && !SG.sib(i).some((x) => G.h[x])) G.mort[i] = true;
    });
    const cash = G.P[0].cash,
      top = SG.liquid(G, 0),
      need = cash + 10 + int(Math.max(1, Math.floor((top - cash) / 10))) * 10;
    G.debts[0].amt = need;
    const plan = SG.rescuePlan(G, 0, need),
      blind = Object.assign(copy(G), { decks: null, seed: 0, dseed: 0 });
    assert.deepStrictEqual(SG.rescuePlan(blind, 0, need), plan);
    eq(plan.ok, top >= need);
    if (!plan.ok) continue;
    many = Math.max(many, plan.steps.length);
    const run = (skip) => {
      const H = copy(G);
      return plan.steps.every((s, j) => j === skip || SG[s.act](H, 0, s.i).ok) ? H.P[0].cash : -1;
    };
    eq(run(-1), cash + plan.totalGain);
    eq(plan.leftCash, run(-1) - need);
    is(plan.leftCash >= 0);
    plan.steps.forEach((_, j) => is(run(j) < need, 'thế ' + k + ': bỏ được bước ' + (j + 1) + ' trong ' + brief(plan)));
  }
  is(many > 12, 'có gặp thế phải làm nhiều bước');
});
test('Sài Gòn cố vấn: ô nên chuộc: mở khoá quyền xây, rồi ô trong đủ bộ, rồi ô thu tiền khá nhất mà vẫn còn 1.000đ', () => {
  const G = owing(1000, 1, [16, 18, 19, 5, 1]);
  G.debts = [];
  G.phase = 'roll';
  eq(SG.bestRedeem(G, 0), null);
  G.mort[16] = G.mort[5] = G.mort[1] = true;
  assert.deepStrictEqual(SG.bestRedeem(G, 0), { i: 16, cost: 990, reason: 'unlock_set' });
  G.P[0].cash = 980;
  eq(SG.bestRedeem(G, 0), null, 'chuộc xong không còn 1.000đ phòng thân');
  G.P[0].cash = 2500;
  G.mort[18] = true;
  eq(SG.bestRedeem(G, 0).reason, 'set_x2');
  G.owner[19] = 1;
  G.mort[16] = G.mort[18] = false;
  assert.deepStrictEqual(SG.bestRedeem(G, 0), { i: 5, cost: 1100, reason: 'high_roi' });
  G.phase = 'debt';
  eq(SG.bestRedeem(G, 0), null, 'đang nợ thì không chuộc');
  G.phase = 'end';
  G.cur = 1;
  eq(SG.bestRedeem(G, 0), null, 'chưa tới lượt');
});
