/* Trọng tài dùng chung cho các test SaiGonMonopoly: soi bất biến sau mỗi nước đi và tính lại kết quả bằng công thức riêng, không dùng hàm của engine. */
'use strict';
const assert = require('node:assert');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games', 'saigon');
require(path.join(DIR, 'data.js'));
require(path.join(DIR, 'engine.js'));
require(path.join(DIR, 'ai.js'));
const SG = globalThis.SG,
  T = SG.TILES,
  eq = assert.strictEqual,
  is = assert.ok;

// bất biến sau mọi nước đi
function sound(G, tag) {
  let h = 0,
    H = 0;
  T.forEach((t, i) => {
    if (G.h[i] === 5) H++;
    else h += G.h[i];
    if (G.owner[i] >= 0) {
      is(t.price, tag + ' ô không bán có chủ');
      is(!G.P[G.owner[i]].out, tag + ' người đã thua còn đất');
    }
    if (G.h[i])
      is(
        // kiểu Sài Gòn: nhà của ô nào tính riêng ô đó; luật gốc: cả bộ một chủ, không ô nào thế chấp
        G.rule.spot
          ? t.k === 'st' && G.owner[i] >= 0 && !G.mort[i]
          : SG.SETS[t.g].every((x) => G.owner[x] === G.owner[i] && !G.mort[x]),
        tag + ' nhà trên bộ không hợp lệ'
      );
    if (G.mort[i]) is(G.owner[i] >= 0 && !G.h[i], tag + ' thế chấp sai');
  });
  eq(h + G.bank.house, 32, tag + ' nhà phố');
  eq(H + G.bank.hotel, 12, tag + ' biệt thự');
  is(G.bank.house >= 0 && G.bank.hotel >= 0, tag + ' kho nhà âm');
  SG.SETS.forEach((S) => {
    if (G.rule.spot) return;
    const v = S.map((i) => G.h[i]);
    is(Math.max(...v) - Math.min(...v) <= 1, tag + ' xây không đều');
  });
  G.P.forEach((P) => {
    is(P.cash >= 0 && Number.isInteger(P.cash), tag + ' tiền ' + P.cash);
    is(P.jail >= 0 && P.jail <= 3);
    if (P.jail) eq(P.pos, 10);
  });
  ['c', 'x'].forEach((d) => {
    const all = G.decks[d].concat(
      ...G.P.map((P) =>
        P.free.filter((x) => x === d).map(() => SG.CARDS.findIndex((c) => c.d === d && c.e[0] === 'free'))
      )
    );
    eq(all.length, SG.CARDS.filter((c) => c.d === d && (G.rule.fest || !c.fest)).length, tag + ' số lá bài');
    eq(new Set(all).size, all.length, tag + ' lá bài trùng');
  });
  is(G.pot >= 0 && (G.rule.pot || !G.pot), tag + ' hũ');
  if (G.fest >= 0) is(G.owner[G.fest] >= 0 && !G.mort[G.fest], tag + ' lễ hội');
}
// chấm lại kết quả ván
function verdict(G, tag, outs) {
  const R = G.result,
    live = G.P.map((P, p) => p).filter((p) => !G.P[p].out),
    worth = (p) =>
      G.P[p].cash +
      T.reduce((s, t, i) => s + (G.owner[i] !== p ? 0 : t.price / (G.mort[i] ? 2 : 1) + G.h[i] * (t.build || 0)), 0);
  const sets = (p) => SG.SETS.filter((S) => S.every((i) => G.owner[i] === p)).length;
  is(!G.debts.length && !G.auc && !G.aucq.length && !G.mq.length && !G.offer, tag + ' còn việc dở dang');
  eq(R.rank.length, G.n);
  assert.deepStrictEqual(
    R.rank.map((r) => r.p).sort(),
    G.P.map((_, p) => p)
  );
  if (R.reason === 'last_survivor') {
    eq(live.length, 1, tag);
    assert.deepStrictEqual(R.winners, live);
  } else {
    const key = (p) => [worth(p), G.P[p].cash, sets(p)],
      cmp = (a, b) => {
        const x = key(a),
          y = key(b);
        return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
      };
    const best = live.slice().sort(cmp);
    assert.deepStrictEqual(R.winners.slice().sort(), best.filter((p) => !cmp(best[0], p)).sort(), tag + ' người thắng');
    R.rank
      .filter((r) => !r.out)
      .forEach((r, k, a) => {
        eq(r.worth, worth(r.p), tag + ' tài sản ròng');
        if (k) is(cmp(a[k - 1].p, r.p) <= 0, tag + ' xếp hạng');
      });
  }
  // người phá sản đứng cuối, ai trụ lâu hơn đứng trên
  if (outs)
    assert.deepStrictEqual(
      R.rank.filter((r) => r.out).map((r) => r.p),
      outs.slice().reverse(),
      tag + ' thứ tự phá sản'
    );
}
/* chơi tới hết ván. o: tham số newGame, hoặc một ván G dựng sẵn; opt: { step(G, p), max: số bước, rounds: số vòng tối đa } */
function play(o, opt) {
  opt = opt || {};
  const G = o.P ? o : SG.newGame(o),
    tag0 = 'ván ' + (opt.tag || o.seed),
    st = {
      steps: 0,
      auc: 0,
      trade: 0,
      cards: new Set(),
      outs: G.P.map((P, p) => p).filter((p) => G.P[p].out),
      whole: 0,
      chain: 0
    };
  sound(G, tag0 + ' lúc chia');
  const cap = opt.max || 15000;
  while (G.phase !== 'over' && st.steps++ < cap && !(opt.rounds && G.round > opt.rounds)) {
    const p = SG.actor(G),
      tag = tag0 + ' bước ' + st.steps;
    is(p >= 0 && !G.P[p].out, tag);
    if (opt.step) opt.step(G, p);
    else is(SG.aiStep(G, p), tag + ' kẹt ở ' + G.phase);
    G.ev.forEach((e) => {
      if (e.t === 'auc') st.auc++;
      if (e.t === 'trade') st.trade++;
      if (e.t === 'card') st.cards.add(e.id);
      if (e.t === 'out') st.outs.push(e.p);
    });
    sound(G, tag);
    G.ev = [];
  }
  if (G.phase !== 'over')
    assert.fail(
      tag0 +
        ' không kết thúc: pha ' +
        G.phase +
        ', luật ' +
        JSON.stringify(G.rule) +
        ', vòng ' +
        G.round +
        ', bước ' +
        st.steps +
        ', giao dịch ' +
        st.trade +
        ', số bộ ' +
        G.P.map((_, p) => SG.SETS.filter((S) => S.every((i) => G.owner[i] === p)).length) +
        ', tiền ' +
        G.P.map((P) => P.cash)
    );
  verdict(G, tag0, st.outs);
  G.st = st;
  return G;
}
/* người bấm bừa: mỗi lượt chọn ngẫu nhiên một nước hợp lệ (thế chấp bừa, trả giá kỳ quặc, gạ đổi và nhận/từ chối ngẫu nhiên).
   kinds (nếu có) đếm từng loại nước đã đi */
function chaos(seed, kinds) {
  let r = seed;
  const rnd = (n) => {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0;
    return (r >>> 9) % n;
  };
  return (G, p) => {
    const i = SG.LOTS[rnd(28)],
      q = rnd(G.n),
      lots = (x) => SG.lotsOf(G, x).filter(() => rnd(5) === 0),
      side = (x) => ({ cash: rnd(3) ? 0 : rnd(40) * 100, lots: lots(x), free: 0 }),
      o = { from: p, to: q, give: side(p), get: side(q), auto: rnd(2) === 1 };
    const all = {
        roll: () => SG.roll(G),
        payJail: () => SG.payJail(G),
        useFree: () => SG.useFree(G),
        buy: () => SG.buy(G),
        decline: () => SG.decline(G),
        bid: () => SG.bid(G, p, G.auc ? G.auc.bid + (1 + rnd(12)) * 100 : 100),
        pass: () => SG.pass(G, p),
        build: () => SG.build(G, p, i),
        sell: () => SG.sell(G, p, i),
        mortgage: () => SG.mortgage(G, p, i),
        redeem: () => SG.redeem(G, p, i),
        bus: () => SG.bus(G, G.dice ? SG.busSteps(G)[rnd(2)] : 3),
        goAny: () => SG.goAny(G, rnd(40)),
        setFest: () => SG.setFest(G, i),
        keepMort: () => SG.keepMort(G, rnd(2) === 1),
        payDebt: () => SG.payDebt(G),
        bankrupt: () => SG.bankrupt(G),
        endTurn: () => SG.endTurn(G),
        answer: () => SG.answer(G, rnd(2) === 1),
        propose: () => SG.propose(G, o)
      },
      names = Object.keys(all);
    if (G.phase === 'bus' && !G.offer && rnd(3) === 0) {
      SG.bus(G, SG.busSteps(G)[rnd(SG.busSteps(G).length)]);
      return;
    }
    for (let k = 0; k < 40; k++) {
      const n = names[rnd(names.length)];
      if (all[n]().ok) {
        if (kinds) kinds[n] = (kinds[n] || 0) + 1;
        return;
      }
    }
    SG.aiStep(G, p);
  };
}
module.exports = { SG, sound, verdict, play, chaos };
