/* SaiGonMonopoly: 4 máy tự đấu, 15 kịch bản trong docs/SAIGONOPOLY-TEST-PLAN.md mục 3. S1–S12 chơi tới khi còn đúng một người.
   Xem bảng số liệu từng kịch bản: node tests/saigon-sim.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, play, verdict, chaos } = require('./saigon-referee.js');
const T = SG.TILES,
  eq = assert.strictEqual,
  is = assert.ok,
  LV = { E: 'easy', M: 'medium', H: 'hard' },
  lv = (s) => s.split('').map((c) => LV[c]);
const MAX_ROUND = 250,
  MAX_STEP = 4000,
  KPI = [];
const mid = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1],
  avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

// chạy N ván của một kịch bản, gom số liệu; make(s) trả tham số newGame hoặc ván dựng sẵn
function run(name, N, make, opt) {
  const all = [];
  for (let s = 1; s <= N; s++) all.push(play(make(s), Object.assign({ tag: name + ' #' + s }, opt)));
  const r = all.map((G) => G.round),
    k = {
      name,
      N,
      med: mid(r),
      min: Math.min(...r),
      max: Math.max(...r),
      steps: Math.max(...all.map((G) => G.st.steps)),
      last: all.filter((G) => G.result.reason === 'last_survivor').length / N,
      auc: avg(all.map((G) => G.st.auc)),
      trade: avg(all.map((G) => G.st.trade))
    };
  KPI.push(k);
  return { all, k };
}
// chơi tới cùng: 100% còn đúng một người, không quá 250 vòng và 4.000 nước
function toEnd(name, N, make) {
  const r = run(name, N, make, { rounds: MAX_ROUND, max: MAX_STEP });
  eq(r.k.last, 1, name + ' phải còn đúng một người');
  return r;
}
const last = (levels, o) => (s) =>
  Object.assign({ seed: s * 31 + 7, mode: 'last', speed: false, fest: false, levels: lv(levels) }, o);
/* dựng sẵn thế bàn: f(G) xếp đất, tiền, nhà trên bàn trống; kho nhà tự tính lại */
const scene = (levels, f, o) => (s) => {
  const G = SG.newGame(last(levels, o)(s));
  G.ev = [];
  f(G, s);
  const n = G.h.reduce((a, h) => a + (h < 5 ? h : 0), 0),
    H = G.h.filter((h) => h === 5).length;
  G.bank = { house: 32 - n, hotel: 12 - H };
  if (G.P[G.cur].out) G.cur = G.P.findIndex((P) => !P.out);
  return G;
};
const own = (G, p, lots, h) =>
  lots.forEach((i) => {
    G.owner[i] = p;
    if (h != null && T[i].k === 'st') G.h[i] = h;
  });

test('Sài Gòn S1: tới cùng, 4 máy Trung bình', () => {
  toEnd('S1 MMMM, gốc', 30, last('MMMM', { spot: false }));
  const { k } = toEnd('S1 MMMM', 30, last('MMMM'));
  is(k.auc >= 2 && k.trade >= 1, JSON.stringify(k));
});
test('Sài Gòn S2: tới cùng, 4 máy Khó không hoà lạnh', () => {
  toEnd('S2 HHHH, gốc', 30, last('HHHH', { spot: false }));
  const { k } = toEnd('S2 HHHH', 30, last('HHHH'));
  is(k.auc >= 2 && k.trade >= 1, JSON.stringify(k));
});
test('Sài Gòn S3: tới cùng, 4 máy Dễ không đi vòng tròn mãi', () => {
  const { k } = toEnd('S3 EEEE', 60, last('EEEE'));
  is(k.auc >= 2, JSON.stringify(k));
});
test('Sài Gòn S4: tới cùng với luật Xe Lam, trung vị 18–45 vòng, kiểu Sài Gòn 25–60', () => {
  const a = toEnd('S4 Xe Lam, gốc', 40, last('MMHH', { speed: true, fest: true, spot: false })).k.med,
    b = toEnd('S4 Xe Lam', 40, last('MMHH', { speed: true, fest: true })).k.med;
  is(a >= 18 && a <= 45, 'luật gốc: trung vị ' + a);
  is(b >= 25 && b <= 60, 'kiểu Sài Gòn: trung vị ' + b);
});
test('Sài Gòn S5: tới cùng, bật mọi luật nhà bơm tiền', () => {
  toEnd('S5 lạm phát', 20, last('MMHH', { pot: true, go2: true, fest: true }));
});
test('Sài Gòn S6: tới cùng, tắt đấu giá', () => {
  const { k } = toEnd('S6 không đấu giá', 20, last('MMHH', { noAuc: true }));
  eq(k.auc, 0);
});

test('Sài Gòn S7: song đấu hai máy Khó giàu, mỗi bên 2 bộ', () => {
  toEnd(
    'S7 song đấu',
    20,
    scene('HHHH', (G, s) => {
      [2, 3].forEach((p, k) => {
        G.P[p].out = true;
        G.P[p].cash = 0;
        G.P[p].at = 10 + k;
      });
      G.P[0].cash = G.P[1].cash = 20000;
      own(G, s % 2, [16, 18, 19, 26, 27, 29], 1);
      own(G, 1 - (s % 2), [21, 23, 24, 31, 32, 34], 1);
      own(G, 0, [5, 15, 12]);
      own(G, 1, [25, 35, 28]);
    })
  );
});
test('Sài Gòn S8: kho chỉ còn 2 nhà phố', () => {
  let whole = 0;
  toEnd(
    'S8 hết nhà',
    20,
    scene('MHMH', (G) => {
      own(G, 0, [6, 8, 9], 4);
      own(G, 1, [11, 13, 14], 4);
      own(G, 2, [1, 3], 3);
      own(G, 3, [37, 39], 5);
      own(G, 2, [5, 15, 25]);
      own(G, 3, [35, 12, 28]);
      own(G, 0, [16]);
      own(G, 1, [18]);
      own(G, 2, [19]);
      own(G, 0, [21, 31]);
      own(G, 1, [23, 32]);
      own(G, 3, [24, 34, 26]);
      own(G, 2, [27, 29]);
      ['c', 'x'].forEach((d) => {
        const fix = G.decks[d].filter((i) => SG.CARDS[i].e[0] === 'fix');
        G.decks[d] = fix.concat(G.decks[d].filter((i) => !fix.includes(i)));
      });
      G.P.forEach((P) => {
        P.cash = 4000;
      });
      if (SG.sellPlan(G, 3, 39).whole || G.h.reduce((a, h) => a + (h < 5 ? h : 0), 0) === 30) whole++;
    })
  );
  eq(whole, 20, 'thế bàn phải có 30 nhà đã xây');
});
test('Sài Gòn S9: phá sản dây chuyền và 10 phiên đấu giá liền nhau', () => {
  // người 0 giữ 10 lô (7 lô thế chấp), 300đ; nợ một người chơi hoặc nợ ngân hàng
  const set = (toBank) =>
    scene('MMHH', (G, s) => {
      const L = [6, 8, 11, 13, 16, 18, 21, 23, 26, 27];
      own(G, 0, L);
      L.slice(0, 7).forEach((i) => {
        G.mort[i] = true;
      });
      own(G, 1, [37, 39], 5);
      G.P.forEach((P, p) => {
        P.cash = p ? 600 + ((s * 137) % 10) * 100 : 300;
      });
      if (toBank) {
        G.P[0].cash = 0;
        G.debts = [{ p: 0, to: -1, amt: 20000, why: 'tax', i: -1 }];
      } else G.debts = [{ p: 0, to: 1, amt: 20000, why: 'rent', i: 39 }];
      G.cur = 0;
      G.phase = 'debt';
      G.then = 'end';
    });
  const a = toEnd('S9a nợ người', 10, set(false)),
    b = toEnd('S9b nợ ngân hàng', 10, set(true));
  a.all.concat(b.all).forEach((G) => eq(G.result.rank[3].p, 0));
  is(Math.min(...b.all.map((G) => G.st.auc)) >= 10, 'phải mở 10 phiên đấu giá');
});
test('Sài Gòn S10: đất bị xé lẻ, không ai có bộ nào: phải tự đổi đất để phá băng', () => {
  const { k } = toEnd(
    'S10 xé lẻ',
    20,
    scene('MMHH', (G, s) => {
      SG.SETS.forEach((S, g) => S.forEach((i, j) => own(G, (g + j + s) % 4, [i])));
      [5, 15, 25, 35].forEach((i, j) => own(G, j, [i]));
      own(G, s % 4, [12]);
      own(G, (s + 1) % 4, [28]);
      G.P.forEach((P) => {
        P.cash = 8000;
      });
      SG.SETS.forEach((S) => is(new Set(S.map((i) => G.owner[i])).size > 1));
    })
  );
  is(k.trade >= 2, 'giao dịch mỗi ván ' + k.trade);
});
test('Sài Gòn S11: chủ 4 bến và 2 tiện ích đấu với các cụm đất màu', () => {
  toEnd(
    'S11 bến xe',
    20,
    scene('MMHH', (G, s) => {
      const o = (x) => (x + s) % 4;
      own(G, o(0), [5, 15, 25, 35, 12, 28]);
      own(G, o(1), [6, 8, 9, 31, 32]);
      own(G, o(2), [16, 18, 19, 37]);
      own(G, o(3), [21, 23, 24, 1]);
      own(G, o(1), [39, 3]);
      own(G, o(2), [11, 13, 34]);
      own(G, o(3), [14, 26, 27]);
      own(G, o(1), [29]);
      G.P.forEach((P) => {
        P.cash = 6000;
      });
    })
  );
});
test('Sài Gòn S12: cả 36 lá bài đều được rút trong ván thật', () => {
  const { all } = toEnd(
      'S12 36 lá',
      20,
      scene(
        'MMHH',
        (G, s) => {
          G.P.forEach((P, p) => {
            P.pos = [2, 7, 17, 22, 28, 33, 36][(p + s) % 7];
          });
        },
        { fest: true }
      )
    ),
    seen = new Set();
  all.forEach((G) => G.st.cards.forEach((c) => seen.add(c)));
  eq(seen.size, 36);
});
test('Sài Gòn: tới cùng với 2 và 3 người, đủ ba mức máy', () => {
  ['EE', 'MM', 'HH', 'EEE', 'MMM', 'HHH', 'EMH'].forEach((x) => toEnd('Tới cùng ' + x, 12, last(x, { n: x.length })));
});

test('Sài Gòn S13: Khó hơn Trung bình hơn Dễ, xoay đủ bốn ghế', () => {
  // mỗi mức độ ngồi đủ bốn ghế; đếm số ván thắng và hạng trung bình trên mỗi ghế
  const win = { easy: 0, medium: 0, hard: 0 },
    place = { easy: 0, medium: 0, hard: 0 },
    seats = { easy: 1, medium: 1, hard: 2 },
    N = 800,
    order = ['EMHH', 'HEMH', 'HHEM', 'MHHE'];
  [
    ['S13 Nhanh', 'fast'],
    ['S13 Tới cùng', 'last']
  ].forEach(([name, mode]) =>
    run(name, N / 2, (s) => ({ seed: s * 53, mode, levels: lv(order[s % 4]) })).all.forEach((G) => {
      G.result.winners.forEach((p) => {
        win[G.P[p].lv]++;
      });
      G.result.rank.forEach((r) => {
        place[G.P[r.p].lv] += r.no;
      });
    })
  );
  const w = (l) => win[l] / seats[l] / N,
    q = (l) => place[l] / seats[l] / N,
    say = JSON.stringify({ win, place });
  is(w('hard') > w('medium') && w('medium') > w('easy'), say);
  is(q('hard') < q('medium') && q('medium') < q('easy'), say);
});
test('Sài Gòn S14: chạm giới hạn vòng thì dừng đúng cuối vòng và chấm điểm đúng', () => {
  const fair = (o) => {
    const G = SG.newGame(o),
      turns = G.P.map(() => 0);
    let k = 0;
    while (G.phase !== 'over' && k++ < 5000) {
      SG.aiStep(G, SG.actor(G));
      G.ev.forEach((e) => {
        if (e.t === 'turn') turns[e.p]++;
      });
      G.ev = [];
    }
    if (G.result.reason === 'round_cap') {
      const n = turns.filter((_, p) => !G.P[p].out);
      is(Math.max(...n) - Math.min(...n) <= 1, 'số lượt ' + turns);
      eq(G.round, G.cap + 1);
    }
    return G;
  };
  for (let s = 1; s <= 20; s++) {
    fair({ seed: s, mode: 'fast', levels: lv('MMHH') });
    fair({ seed: s, mode: 'classic', levels: lv('EEMM') });
  }
  const f = run('S14 Nhanh 45', 60, (s) => ({ seed: s * 7, mode: 'fast', levels: lv('MMHH') })).k;
  is(f.max <= 46 && f.last >= 0.4, 'xong sớm ' + f.last);
  const c = run('S14 Cổ điển 80', 20, (s) => ({ seed: s * 7, mode: 'classic', levels: lv('MMHH') })).k;
  is(c.max <= 81);
  // hoà: tài sản ròng → tiền mặt → số bộ màu → đồng hạng
  const tie = (want, f2) => {
    const G = SG.newGame({ seed: 3, mode: 'classic' });
    f2(G);
    SG.finish(G);
    verdict(G, 'hoà');
    assert.deepStrictEqual(G.result.winners, want);
    return G.result.rank.map((r) => r.no);
  };
  assert.deepStrictEqual(
    tie([0, 1, 2, 3], () => {}),
    [1, 1, 1, 1]
  ); // giống hệt nhau
  const set = (G, cash, ...lots) => {
    G.P.forEach((P, p) => {
      P.cash = cash[p];
      own(G, p, lots[p] || []);
    });
  };
  tie([2], (G) => set(G, [11000, 11500, 15000, 14999], [39], [37])); // cùng 15.000đ: nhiều tiền mặt hơn thắng
  tie([1], (G) => set(G, [10000, 10000, 100, 100], [9], [1, 3])); // cùng 11.200đ, cùng tiền mặt: có bộ màu thắng
  assert.deepStrictEqual(
    tie([0, 1], (G) => set(G, [10000, 10000, 100, 100], [5], [15])),
    [1, 1, 3, 3]
  ); // bằng nhau cả ba bậc
  tie([1], (G) => set(G, [5000, 6801, 0, 0], [39], [21])); // hơn 1 đồng cũng tính
});
test('Sài Gòn S15: 4 người bấm nước hợp lệ ngẫu nhiên', () => {
  const kinds = {};
  const bot = chaos(2024, kinds);
  run(
    'S15 bấm bừa',
    30,
    (s) => {
      const G = SG.newGame({
        seed: s,
        mode: ['fast', 'classic', 'last'][s % 3],
        speed: s % 3 !== 1,
        pot: !!(s & 1),
        go2: !!(s & 2),
        noAuc: !!(s & 4),
        fest: !!(s & 8)
      });
      G.cap = 60;
      return G;
    },
    { step: bot }
  );
  // phải đi qua gần hết các nước
  [
    'roll',
    'payJail',
    'buy',
    'decline',
    'bid',
    'pass',
    'build',
    'sell',
    'mortgage',
    'redeem',
    'bus',
    'goAny',
    'setFest',
    'keepMort',
    'payDebt',
    'bankrupt',
    'endTurn',
    'propose'
  ].forEach((k) => is(kinds[k], 'chưa thử ' + k + ' ' + JSON.stringify(kinds)));
});

test('Sài Gòn: số liệu các kịch bản', (t) => {
  KPI.forEach((k) =>
    t.diagnostic(
      k.name.padEnd(18) +
        ' ' +
        k.N +
        ' ván, vòng ' +
        k.min +
        '/' +
        k.med +
        '/' +
        k.max +
        ', nhiều nhất ' +
        k.steps +
        ' nước, còn một người ' +
        Math.round(k.last * 100) +
        '%, đấu giá ' +
        k.auc.toFixed(1) +
        ', giao dịch ' +
        k.trade.toFixed(1)
    )
  );
  is(KPI.length > 15);
});
