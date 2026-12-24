/* SaiGonMonopoly: chạy ngẫu nhiên liên tục, mỗi lần một loạt ván mới.
     npm run soak            1 phút
     npm run soak 30         30 phút
     node tests/saigon-soak.js replay 123456     dựng lại đúng ván của hạt giống 123456
   Mỗi hạt giống sinh ra trọn một ván: luật, số người, thế cờ mở đầu (một nửa là thế dị nhưng hợp lệ) và tính cách từng ghế.
   Gặp lỗi thì in hạt giống và ghi thế cờ ngay trước nước lỗi vào test-results/. */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const assert = require('node:assert');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { SG, sound, verdict, chaos } = require('./saigon-referee.js');
const { shadow } = require('./saigon-shadow.js');
const T = SG.TILES,
  is = assert.ok;
const KEYS = ['speed', 'fest', 'pot', 'go2', 'noAuc'],
  LV = ['easy', 'medium', 'hard'];

function dice(seed) {
  let a = seed | 0;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = (n) => Math.floor(f() * n);
  R.p = (x) => f() < x;
  R.of = (list) => list[R(list.length)];
  return R;
}
// thế cờ dị nhưng vẫn đúng luật: hết tiền, kho cạn nhà, thế chấp gần hết, cả bàn trong khám, sắp hết vòng…
function wild(G, R) {
  const live = [];
  G.P.forEach((P, p) => {
    if (G.n - p > 2 - live.length && R.p(0.15)) Object.assign(P, { out: true, cash: 0, at: p + 1 });
    else live.push(p);
  });
  const kind = R.of(['rải rác', 'đủ bộ', 'một người ôm hết', 'gần như trống']),
    boss = R.of(live),
    who = () => (R.p(0.1) ? -1 : R.of(live));
  G.owner = T.map(() => -1);
  SG.SETS.concat([
    [5, 15, 25, 35],
    [12, 28]
  ]).forEach((S) => {
    const one = who();
    S.forEach((i) => {
      G.owner[i] =
        kind === 'rải rác'
          ? who()
          : kind === 'đủ bộ'
            ? one
            : kind === 'một người ôm hết'
              ? R.p(0.85)
                ? boss
                : who()
              : R.p(0.08)
                ? who()
                : -1;
    });
  });
  const pawn = R.of([0, 0.25, 0.9]),
    tall = R.of([0, 2, 4, 5]);
  G.bank = { house: 32, hotel: 12 };
  SG.SETS.forEach((S) => {
    const o = G.owner[S[0]];
    if (o >= 0 && S.every((i) => G.owner[i] === o) && R.p(0.75)) {
      const lvl = Math.max(0, tall - R(2));
      S.forEach((i) => {
        const h = Math.min(5, lvl + (lvl < 5 && R.p(0.4) ? 1 : 0));
        if (h === 5 ? G.bank.hotel : G.bank.house >= h) G.h[i] = h;
      });
      // kho không đủ thì hạ đều cả bộ
      const low = Math.min(...S.map((i) => G.h[i]));
      S.forEach((i) => {
        G.h[i] = Math.min(G.h[i], low + 1);
        if (G.h[i] === 5 && G.bank.hotel) G.bank.hotel--;
        else {
          G.h[i] = Math.min(G.h[i], 4, G.bank.house);
          G.bank.house -= G.h[i];
        }
      });
      const v = S.map((i) => G.h[i]);
      if (Math.max(...v) - Math.min(...v) > 1)
        S.forEach((i) => {
          if (G.h[i] === 5) G.bank.hotel++;
          else G.bank.house += G.h[i];
          G.h[i] = 0;
        });
    }
  });
  if (G.rule.spot) {
    // kiểu Sài Gòn: đất lẻ cũng có nhà, cao thấp tuỳ ý, và nhà của ô này không cản ô kia thế chấp
    const Q = dice(G.seed ^ 0x77);
    T.forEach((t, i) => {
      const h = Q(5);
      if (t.k === 'st' && G.owner[i] >= 0 && !G.h[i] && Q.p(0.35) && G.bank.house >= h) {
        G.h[i] = h;
        G.bank.house -= h;
      }
    });
  }
  SG.LOTS.forEach((i) => {
    const S = SG.unit(G, i);
    if (G.owner[i] >= 0 && !(T[i].k === 'st' && S.some((k) => G.h[k])) && R.p(pawn)) G.mort[i] = true;
  });
  const purse = R.of([() => 0, () => R(6) * 50, () => R(30) * 100, () => 15000, () => R(1000) * 100]),
    jam = R.p(0.15);
  live.forEach((p) => {
    const P = G.P[p];
    P.cash = purse();
    P.pos = R(40);
    if (P.pos === 30 || jam || R.p(0.12)) Object.assign(P, { pos: 10, jail: 1 + R(3) });
    P.wait = R(4);
  });
  ['c', 'x'].forEach((d) => {
    const id = SG.CARDS.findIndex((c) => c.d === d && c.e[0] === 'free'),
      D = G.decks[d];
    if (R.p(0.4)) {
      D.splice(D.indexOf(id), 1);
      G.P[R.of(live)].free.push(d);
    }
    for (let k = R(D.length); k > 0; k--) D.push(D.shift());
  });
  if (G.rule.pot) G.pot = R(80) * 100;
  const lots = SG.LOTS.filter((i) => G.owner[i] >= 0 && !G.mort[i]);
  if (G.rule.fest && lots.length && R.p(0.5)) G.fest = R.of(lots);
  G.round = 1 + R(G.cap ? G.cap : 60);
  G.still = R(25);
  G.cur = R.of(live);
  G.dbl = G.P[G.cur].jail ? 0 : R(3);
}
// người chơi chuyên đi tới mép: trả hết tiền, thế chấp sạch, xây kiệt kho, đổi cả gia tài, nợ là buông luôn
function edgy(R) {
  return (G, p) => {
    const P = G.P[p],
      lots = SG.lotsOf(G, p),
      q = R(G.n),
      his = SG.lotsOf(G, q),
      bag = (c, l, f) => ({ cash: c, lots: l, free: f }),
      all = Math.floor(P.cash / 10) * 10;
    if (G.offer) return void SG.answer(G, R.p(0.8));
    if (G.phase === 'auction') {
      const top = Math.floor(P.cash / 100) * 100;
      if (R.p(0.7) && SG.bid(G, p, R.p(0.5) ? top : G.auc.bid + 100).ok) return;
      return void SG.pass(G, p);
    }
    if (G.phase === 'debt' && R.p(0.6) && SG.bankrupt(G).ok) return;
    if (G.phase === 'mort') return void (SG.keepMort(G, R.p(0.5)).ok || SG.keepMort(G, false));
    const tries = [
      () => SG.LOTS.some((i) => SG.build(G, p, i).ok),
      () => lots.some((i) => SG.mortgage(G, p, i).ok),
      () => lots.some((i) => SG.sell(G, p, i).ok),
      () => lots.some((i) => SG.redeem(G, p, i).ok),
      () =>
        SG.propose(G, {
          from: p,
          to: q,
          give: bag(all, [], 0),
          get: bag(0, his, G.P[q] ? G.P[q].free.length : 0),
          auto: R.p(0.5)
        }).ok,
      () =>
        SG.propose(G, {
          from: p,
          to: q,
          give: bag(0, lots, P.free.length),
          get: bag(R.p(0.5) ? 10 : 0, his.slice(0, 1), 0),
          auto: R.p(0.5)
        }).ok
    ];
    if (R.p(0.55) && R.of(tries)()) return;
    if (G.phase === 'buy' && SG[R.p(0.5) ? 'buy' : 'decline'](G).ok) return;
    is(SG.aiStep(G, p), 'kẹt ở ' + G.phase);
  };
}
const tidy = (G) => JSON.stringify(Object.assign({}, G, { log: 0, ev: 0 }));

// ván mở đầu của một hạt giống: luật, số người, nhịp chơi ngẫu nhiên; một nửa bắt đầu từ thế dị (odd = true thì luôn dị)
function start(seed, R, odd, spot) {
  const n = 2 + R(3),
    rule = {};
  KEYS.forEach((k) => (rule[k] = R.p(0.5)));
  // kiểu xây lấy từ một xúc xắc riêng: các hạt giống cũ vẫn dựng lại đúng ván cũ khi ép spot = false
  rule.spot = spot != null ? spot : dice(seed ^ 0x5a16).p(0.6);
  const mode = R.of(['fast', 'classic', 'last', 'last']),
    levels = LV.concat(LV).slice(R(3)),
    G = SG.newGame(Object.assign({ seed: seed & 0x3fffffff, n, mode, levels }, rule));
  G.ev = [];
  if (!R.p(0.5) && !odd) return { G, odd: false };
  wild(G, R);
  return { G, odd: true };
}
// chơi trọn một ván sinh từ hạt giống; trả số liệu, hoặc ném lỗi có kèm G ngay trước nước lỗi
function one(seed, spot) {
  const R = dice(seed),
    s0 = start(seed, R, false, spot),
    odd = s0.odd;
  let G = s0.G;
  const seats = G.P.map(() => R.of(['máy', 'máy', 'máy', 'bừa', 'mép'])),
    mind = seats.map((k) =>
      k === 'bừa' ? chaos(R(1e9)) : k === 'mép' ? edgy(R) : (g, p) => is(SG.aiStep(g, p), 'kẹt ở ' + g.phase)
    ),
    tag = 'hạt giống ' + seed + ' (' + seats.join(', ') + (odd ? ', thế dị' : '') + ')',
    see = shadow(G),
    outs = G.P.map((_, p) => p).filter((p) => G.P[p].out),
    first = G.round;
  let steps = 0,
    inRound = 0,
    round = G.round,
    before = '';
  try {
    sound(G, tag);
    while (G.phase !== 'over') {
      if (G.round !== round) {
        round = G.round;
        inRound = 0;
      }
      is(inRound++ < 6000, 'một vòng mà quá 6.000 nước, pha ' + G.phase);
      // ván quá dài (nhiều người phá phách) thì dừng và chấm điểm như nút Kết thúc
      if (round - first > 260) {
        SG.finish(G);
        break;
      }
      const p = SG.actor(G);
      is(p >= 0 && !G.P[p].out, 'tới lượt người đã thua');
      before = JSON.stringify(G);
      // thỉnh thoảng lưu rồi mở lại giữa chừng như khi tải lại trang
      if (steps % 97 === 5) G = JSON.parse(before);
      mind[p](G, p);
      const at = tag + ' bước ' + ++steps;
      G.ev.forEach((e) => e.t === 'out' && outs.push(e.p));
      see(G, G.ev, at);
      sound(G, at);
      G.ev = [];
      if (G.log.length > 60) G.log.length = 0;
      // nước sai luật thì không được làm đổi ván
      if (steps % 41 === 3 && G.phase !== 'over') {
        const s = tidy(G),
          i = R(42) - 1,
          x = R(G.n + 1),
          bad = [
            () => SG.build(G, x, i),
            () => SG.sell(G, x, i),
            () => SG.mortgage(G, x, i),
            () => SG.redeem(G, x, i),
            () => SG.bid(G, x, R(9) * 50 - 100),
            () => SG.goAny(G, i),
            () => SG.setFest(G, i),
            () => SG.bus(G, R(14) - 1),
            () => SG.bankrupt(G)
          ];
        const f = R.of(bad),
          copy = JSON.stringify(G);
        if (!f().ok) assert.strictEqual(tidy(G), s, at + ' nước sai luật mà ván bị đổi');
        else G = JSON.parse(copy);
      }
    }
    verdict(G, tag, outs);
  } catch (x) {
    if (!x.message.includes('hạt giống')) x.message = tag + ' bước ' + steps + ': ' + x.message;
    x.seed = seed;
    x.before = before;
    throw x;
  }
  return { steps, rounds: G.round - first, odd, why: G.result.reason };
}
module.exports = { one, wildGame: (seed, spot) => start(seed, dice(seed), true, spot).G };

// một luồng: chơi hết ván này tới ván khác cho tới giờ hẹn
function work() {
  const end = Date.now() + workerData.ms;
  let k = 0;
  const sum = { games: 0, steps: 0, odd: 0, long: 0, most: 0 };
  while (Date.now() < end) {
    const seed = (workerData.base + k++ * workerData.of) % 2147483647;
    try {
      const r = one(seed);
      sum.games++;
      sum.steps += r.steps;
      if (r.odd) sum.odd++;
      if (r.why === 'stopped') sum.long++;
      if (r.steps > sum.most) sum.most = r.steps;
    } catch (x) {
      parentPort.postMessage({ bad: { seed, msg: x.message.slice(0, 700), before: x.before } });
    }
  }
  parentPort.postMessage({ sum });
}
// chia việc cho nhiều luồng rồi gom kết quả
function lead() {
  const min = +process.argv[2] || 1,
    of = Math.max(1, Math.min(6, os.cpus().length - 2)),
    base = require('crypto').randomInt(1, 2000000000),
    all = { games: 0, steps: 0, odd: 0, long: 0, most: 0 },
    bad = [];
  let left = of;
  console.log('Chạy ngẫu nhiên ' + min + ' phút, ' + of + ' luồng, hạt giống từ ' + base);
  for (let w = 0; w < of; w++)
    new Worker(__filename, { workerData: { soak: true, ms: min * 60000, base: base + w, of } })
      .on('message', (m) => {
        if (m.bad) {
          bad.push(m.bad);
          if (bad.length <= 10) {
            console.log('\nLỖI ' + m.bad.msg + '\n  dựng lại: node tests/saigon-soak.js replay ' + m.bad.seed);
            const dir = path.join(__dirname, '..', 'test-results');
            fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(path.join(dir, 'soak-' + m.bad.seed + '.json'), m.bad.before || '');
          }
        }
        if (m.sum) for (const k in all) all[k] = k === 'most' ? Math.max(all[k], m.sum[k]) : all[k] + m.sum[k];
      })
      .on('error', (e) => {
        bad.push({ msg: e.stack });
        console.log(e.stack);
      })
      .on('exit', () => {
        if (--left) return;
        console.log(
          '\n' +
            all.games +
            ' ván xong (' +
            all.odd +
            ' ván từ thế dị), ' +
            all.steps +
            ' nước đi, ván dài nhất ' +
            all.most +
            ' nước, ' +
            all.long +
            ' ván dừng ở vòng 260, ' +
            bad.length +
            ' lỗi'
        );
        process.exit(bad.length ? 1 : 0);
      });
}
if (!isMainThread && workerData && workerData.soak) work();
else if (require.main === module) {
  if (process.argv[2] === 'replay') console.log(one(+process.argv[3]));
  else lead();
}
