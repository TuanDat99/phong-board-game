/* SaiGonMonopoly: kiểm thử bằng bảng quyết định. Mỗi bảng liệt kê đủ mọi tổ hợp điều kiện, rồi so ván thật với "người chấm":
   một bản luật viết lại từ đầu bằng cách khác, chỉ dùng số trong bảng ô và bảng thẻ, không gọi hàm luật nào của engine.
     S28  36 lá thẻ × 3 ô rút × ai giữ đất × Lễ Hội × luật nhà × đôi hay không × giàu nghèo × số người
     S29  tiền thuê khi có Lễ Hội, và mọi việc làm Lễ Hội dời đi, đi theo chủ mới hoặc mất
     S30  dừng ở từng ô trong 40 ô: phải mở bảng nào, của ai
     S31  ai thắng: bảng so tài sản, tiền mặt, số bộ, thứ tự phá sản
     S33  được xây nhà khi nào: ai giữ ô nào × thế chấp × số nhà × kho nhà × tiền × lúc nào
     S34  thẻ tiện ích gần nhất khi ô đó đang thế chấp; thứ tự trả tiền cho nhiều người
     S36  xây kiểu Sài Gòn: đứng đúng ô, từng ô một, nhiều nấc một lần dừng
     S37  Khám Chí Hòa: ba cách ra khám × số giấy × lượt thứ mấy × tiền × 36 cặp xúc xắc; đổi giấy, phá sản khi còn giấy
     S38  sổ thống kê cuối ván: tiền thuê từng người, từng ô, số lần vào khám, cộng lại từ diễn biến */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, sound } = require('./saigon-referee.js');
const T = SG.TILES,
  CARDS = SG.CARDS,
  eq = assert.strictEqual,
  is = assert.ok,
  copy = (x) => JSON.parse(JSON.stringify(x));
const kin = (i) => T.map((t, k) => k).filter((k) => T[k].k === T[i].k && T[k].g === T[i].g);

/* ---------- Người chấm ---------- */
// p đi `steps` bước (đã tung), dbl: ra đôi. Trả lại bàn sau khi xong mọi việc tự động, kèm việc đang chờ người quyết định.
function judge(G0, p, steps, dbl) {
  const S = copy(G0),
    X = { dseed: S.dseed },
    debts = [],
    R = { wait: '', drawn: [], jailed: false };
  let sum = steps;
  const alive = (q) => !S.P[q].out,
    pay = (from, to, amt, why) => amt && debts.push({ p: from, to, amt, why });
  function rent(i, how) {
    const o = S.owner[i],
      t = T[i],
      mine = kin(i).filter((k) => S.owner[k] === o).length;
    let r;
    if (t.k === 'rr') r = { 1: 250, 2: 500, 3: 1000, 4: 2000 }[mine] * (how === 'rr' ? 2 : 1);
    else if (t.k === 'ut') r = how === 'ut' ? (SG.die(X) + SG.die(X)) * 100 : sum * (mine === 2 ? 100 : 40);
    else r = t.rent[S.h[i]] * (S.h[i] === 0 && mine === kin(i).length ? 2 : 1);
    return S.fest === i ? r * 2 : r;
  }
  function walk(k, how) {
    const P = S.P[p],
      to = (P.pos + k + 40) % 40;
    if (k > 0 && to < P.pos) P.cash += to === 0 && S.rule.go2 ? 4000 : 2000;
    P.pos = to;
    stop(to, how);
  }
  // số bước tới ô gần nhất phía trước thoả điều kiện
  const until = (ok) => {
    let k = 1;
    while (!ok((S.P[p].pos + k) % 40)) k++;
    return k;
  };
  const prison = () => {
    Object.assign(S.P[p], { pos: 10, jail: 1 });
    R.jailed = true;
  };
  const party = () => {
    if (T.some((t, i) => t.price && S.owner[i] === p && !S.mort[i] && i !== S.fest)) R.wait = 'fest';
  };
  function stop(i, how) {
    const t = T[i];
    if (t.k === 'tax') pay(p, -1, { 4: 2000, 38: 1000 }[i], 'tax');
    if (i === 30) prison();
    if (i === 20 && S.rule.pot) {
      S.P[p].cash += S.pot;
      S.pot = 0;
    } else if (i === 20 && S.rule.fest) party();
    if (t.k === 'c' || t.k === 'x') card(t.k);
    if (!t.price) return;
    if (S.owner[i] === -1) R.wait = 'buy';
    else if (S.owner[i] !== p && !S.mort[i]) pay(p, S.owner[i], rent(i, how), 'rent');
  }
  function card(d) {
    const id = S.decks[d].shift(),
      [k, a, b] = CARDS[id].e,
      P = S.P[p],
      rest = S.P.map((_, q) => q).filter((q) => q !== p && alive(q));
    R.drawn.push(id);
    if (k !== 'free') S.decks[d].push(id);
    if (k === 'free') P.free.push(d);
    if (k === 'get') P.cash += a;
    if (k === 'pay') pay(p, -1, a, 'card');
    if (k === 'each') rest.forEach((q) => pay(p, q, a, 'card'));
    if (k === 'from') rest.forEach((q) => pay(q, p, a, 'card'));
    if (k === 'fix')
      pay(
        p,
        -1,
        T.reduce((s, t, i) => s + (S.owner[i] !== p ? 0 : S.h[i] === 5 ? b : S.h[i] * a), 0),
        'card'
      );
    if (k === 'jail') prison();
    if (k === 'fest') party();
    if (k === 'back') walk(-a, '');
    if (k === 'go')
      walk(
        until((i) => i === a),
        ''
      );
    if (k === 'rr')
      walk(
        until((i) => i % 10 === 5),
        'rr'
      );
    if (k === 'ut')
      walk(
        until((i) => i === 12 || i === 28),
        'ut'
      );
    if (k === 'rrfest') {
      P.cash += a;
      walk(
        until((i) => i % 10 === 5),
        ''
      );
    }
  }
  walk(steps, '');
  sum = steps;
  // trả nợ theo thứ tự; ai thiếu tiền thì dừng lại chờ người đó xoay
  while (debts.length) {
    const d = debts[0];
    if (S.P[d.p].cash < d.amt) return Object.assign(R, { S, phase: 'debt', actor: d.p, owe: d.amt, to: d.to });
    S.P[d.p].cash -= d.amt;
    if (d.to >= 0) S.P[d.to].cash += d.amt;
    else if (S.rule.pot) S.pot += d.amt;
    debts.shift();
  }
  return Object.assign(R, { S, phase: R.wait || (dbl && !R.jailed ? 'roll' : 'end'), actor: p });
}

/* ---------- Dựng bàn ---------- */
// hạt giống xúc xắc cho từng cặp số cần dùng
const SEED = {};
function seedFor(a, b) {
  const key = a + ',' + b;
  for (let s = 1; !SEED[key]; s++) {
    const X = { dseed: s };
    if (SG.die(X) === a && SG.die(X) === b) SEED[key] = s;
  }
  return SEED[key];
}
const WORLDS = {
  'chưa ai mua': () => {},
  'của mình hết': (G) => fill(G, () => 0),
  'của người khác': (G) => fill(G, () => 1),
  'của người khác, đang thế chấp': (G) => {
    fill(G, () => 1);
    SG.LOTS.forEach((i) => (G.mort[i] = true));
  },
  'của người khác, có nhà': (G) => {
    fill(G, () => 1);
    // 32 nhà và 12 biệt thự không đủ cho cả 22 ô: bộ này nhà, bộ kia biệt thự, bộ rẻ nhất để trống
    SG.SETS.forEach((S, k) => S.forEach((i) => build(G, i, k % 2 ? 5 : k ? 2 : 0)));
  },
  'chia lung tung': (G) => fill(G, (i) => (i * 7) % Math.min(3, G.n)),
  'mình có nhà': (G) => {
    fill(G, () => 0);
    SG.SETS.forEach((S, k) => S.forEach((i) => build(G, i, k === 1 || k === 4 ? 5 : k === 2 ? 4 : k === 3 ? 3 : 0)));
  }
};
const fill = (G, who) => SG.LOTS.forEach((i) => (G.owner[i] = who(i)));
function build(G, i, h) {
  G.h[i] = h;
  if (h === 5) G.bank.hotel--;
  else G.bank.house -= h;
}
const RICH = [30000, 30000, 30000, 30000],
  PURSE = {
    'ai cũng dư tiền': RICH,
    'mình hết tiền': [0, 30000, 30000, 30000],
    'người khác hết tiền': [30000, 0, 0, 0]
  };

// tung (a, b) từ chỗ đứng sao cho dừng ở ô `at`, rồi so mọi thứ với người chấm
function check(G, at, a, b, tag) {
  G.cur = 0;
  G.ev = [];
  G.dseed = seedFor(a, b);
  G.P[0].pos = (at - a - b + 40) % 40;
  const X = { dseed: G.dseed };
  SG.die(X);
  SG.die(X);
  const want = judge(Object.assign(copy(G), { dseed: X.dseed }), 0, a + b, a === b);
  is(SG.roll(G).ok, tag);
  const got = {
      phase: G.phase,
      actor: SG.actor(G),
      cash: G.P.map((P) => P.cash),
      pos: G.P[0].pos,
      jail: G.P[0].jail,
      free: G.P.map((P) => P.free.join()),
      pot: G.pot,
      fest: G.fest,
      decks: G.decks,
      owe: G.phase === 'debt' ? G.debts[0].amt : 0,
      to: G.phase === 'debt' ? G.debts[0].to : 0,
      drawn: G.ev.filter((e) => e.t === 'card').map((e) => e.id)
    },
    S = want.S;
  assert.deepStrictEqual(
    got,
    {
      phase: want.phase,
      actor: want.actor,
      cash: S.P.map((P) => P.cash),
      pos: S.P[0].pos,
      jail: S.P[0].jail,
      free: S.P.map((P) => P.free.join()),
      pot: S.pot,
      fest: S.fest,
      decks: S.decks,
      owe: want.owe || 0,
      to: want.owe ? want.to : 0,
      drawn: want.drawn
    },
    tag
  );
  sound(G, tag);
  return want;
}

/* ---------- S28 ---------- */
test('Sài Gòn S28: bảng quyết định 36 lá thẻ, đủ mọi tổ hợp', (t) => {
  let n = 0;
  const seen = {};
  const base = {};
  const fresh = (players, rule) => {
    const k = players + JSON.stringify(rule);
    return copy(
      (base[k] = base[k] || SG.newGame(Object.assign({ n: players, seed: 11, mode: 'last', speed: false }, rule)))
    );
  };
  CARDS.forEach((c) =>
    T.filter((x) => x.k === c.d).forEach((sq) =>
      Object.keys(WORLDS).forEach((world) =>
        Object.keys(PURSE).forEach((purse) =>
          [0, 1, 2, 3].forEach((house) =>
            [false, true].forEach((party) =>
              [
                [1, 2],
                [1, 1]
              ].forEach((d) => {
                const players = 2 + (n % 3),
                  G = fresh(players, { fest: true, pot: !!(house & 1), go2: !!(house & 2) }),
                  tag = [
                    c.title,
                    'ô ' + sq.i,
                    world,
                    purse,
                    'luật ' + house,
                    party ? 'Lễ Hội ở ô tới' : '',
                    d,
                    players + ' người'
                  ].join(' | ');
                WORLDS[world](G);
                G.P.forEach((P, p) => (P.cash = PURSE[purse][p]));
                // cứ 4 ca thì một ca có sẵn một người đã phá sản
                if (players === 4 && n % 4 === 0) {
                  Object.assign(G.P[3], { out: true, cash: 0, at: 11 });
                }
                if (G.rule.pot) G.pot = 700;
                const D = G.decks[c.d];
                D.unshift(D.splice(D.indexOf(c.id), 1)[0]);
                if (party) {
                  // đặt Lễ Hội đúng vào ô mà lá bài đưa tới
                  const at = judge(
                    Object.assign(copy(G), {
                      P: copy(G.P).map((P, p) => (p ? P : Object.assign(P, { pos: (sq.i - d[0] - d[1] + 40) % 40 })))
                    }),
                    0,
                    d[0] + d[1],
                    false
                  ).S.P[0].pos;
                  if (!T[at].price || G.owner[at] < 0 || G.mort[at]) return;
                  G.fest = at;
                }
                const want = check(G, sq.i, d[0], d[1], tag);
                seen[want.phase] = (seen[want.phase] || 0) + 1;
                n++;
              })
            )
          )
        )
      )
    )
  );
  t.diagnostic(n + ' tổ hợp; việc phải làm sau khi rút: ' + JSON.stringify(seen));
  is(n > 20000);
  ['buy', 'fest', 'debt', 'roll', 'end'].forEach((k) => is(seen[k] > 100, 'chưa gặp ' + k));
});

/* ---------- S29 ---------- */
test('Sài Gòn S29: tiền thuê khi có Lễ Hội: mọi ô × mọi mức nhà × Lễ Hội ở đâu', (t) => {
  let n = 0;
  SG.LOTS.forEach((i) => {
    const K = kin(i),
      levels = T[i].k === 'st' ? [0, 1, 2, 3, 4, 5] : [0];
    for (let have = 1; have <= K.length; have++)
      levels.forEach((h) => {
        if (h && have < K.length) return; // chưa đủ bộ thì không có nhà
        ['không có', 'ở đây', 'ô cùng bộ', 'ô khác xa'].forEach((where) =>
          [false, true].forEach((pawned) => {
            const own = [i].concat(K.filter((x) => x !== i)).slice(0, have),
              G = SG.newGame({ n: 3, seed: 3, mode: 'last', speed: false, fest: true }),
              other = K.find((x) => x !== i && own.includes(x)),
              far = SG.LOTS.find((x) => !K.includes(x));
            if ((where === 'ô cùng bộ' || pawned) && other == null) return;
            if (pawned && h) return;
            own.forEach((x) => (G.owner[x] = 1));
            K.forEach((x) => h && build(G, x, h));
            if (pawned) G.mort[other] = true; // ô kia thế chấp: vẫn tính đủ bộ, vẫn tính số bến
            if (where === 'ở đây') G.fest = i;
            if (where === 'ô cùng bộ') {
              if (pawned) return;
              G.fest = other;
            }
            if (where === 'ô khác xa') {
              G.owner[far] = 1;
              G.fest = far;
            }
            G.P.forEach((P) => (P.cash = 60000));
            const want = check(
              G,
              i,
              1,
              2,
              T[i].name + ' có ' + have + ', nhà ' + h + ', Lễ Hội ' + where + (pawned ? ', ô kia cầm' : '')
            );
            // và công thức: đúng gấp đôi khi Lễ Hội ở đây
            if (where === 'ở đây') {
              const flat = copy(G);
              flat.fest = -1;
              eq(60000 - want.S.P[0].cash - (i < 3 ? -2000 : 0), 2 * SG.rent(flat, i, 3), 'gấp đúng hai lần');
            }
            n++;
          })
        );
      });
  });
  t.diagnostic(n + ' tổ hợp');
  is(n > 600);
});

test('Sài Gòn S29: Lễ Hội dời đi, theo chủ mới, hoặc mất', () => {
  const party = (spot) => {
    const G = SG.newGame({ n: 3, seed: 3, mode: 'last', speed: false, fest: true, spot });
    G.cur = 0;
    G.P[0].pos = 16; // kiểu Sài Gòn: đứng đúng ô mới xây được
    G.phase = G.then = 'end';
    G.ev = [];
    [16, 18, 19].forEach((i) => (G.owner[i] = 0));
    G.owner[5] = 1;
    G.owner[1] = 2;
    G.fest = 16;
    return G;
  };
  const R = (G, i) => SG.rent(G, i, 7);
  // [việc xảy ra, ô có Lễ Hội sau đó, tiền thuê ô 16]
  const rows = [
    ['không làm gì', () => {}, 16, 140 * 2 * 2],
    ['xây nhà trên ô Lễ Hội', (G) => is(SG.build(G, 0, 16).ok), 16, 700 * 2],
    [
      'xây rồi bán lại',
      (G) => {
        is(SG.build(G, 0, 16).ok);
        is(SG.sell(G, 0, 16).ok);
      },
      16,
      560
    ],
    ['thế chấp ô Lễ Hội thì hội tan', (G) => is(SG.mortgage(G, 0, 16).ok), -1, 0],
    [
      'thế chấp rồi chuộc: hội không tự mở lại',
      (G) => {
        is(SG.mortgage(G, 0, 16).ok);
        is(SG.redeem(G, 0, 16).ok);
      },
      -1,
      280
    ],
    ['thế chấp ô khác trong bộ: hội còn, vẫn tính đủ bộ', (G) => is(SG.mortgage(G, 0, 18).ok), 16, 560],
    [
      'đổi ô Lễ Hội cho người khác: hội theo đất, chủ mới thu gấp đôi, không còn đủ bộ',
      (G) => {
        const o = {
          from: 0,
          to: 1,
          give: { cash: 0, lots: [16], free: 0 },
          get: { cash: 0, lots: [5], free: 0 },
          auto: false
        };
        G.offer = o;
        is(SG.answer(G, true).ok);
        eq(G.owner[16], 1);
      },
      16,
      280
    ],
    [
      'chủ phá sản vì nợ người khác: hội theo đất về chủ nợ',
      (G) => {
        G.P[0].cash = 0;
        G.debts = [{ p: 0, to: 1, amt: 99999, why: 'rent', i: 5 }];
        G.phase = 'debt';
        is(SG.bankrupt(G).ok);
        eq(G.owner[16], 1);
      },
      16,
      560
    ],
    [
      'chủ phá sản vì nợ ngân hàng: đất về ngân hàng, hội tan',
      (G) => {
        G.P[0].cash = 0;
        G.debts = [{ p: 0, to: -1, amt: 99999, why: 'tax', i: -1 }];
        G.phase = 'debt';
        is(SG.bankrupt(G).ok);
        eq(G.owner[16], -1);
      },
      -1,
      0
    ],
    [
      'mở hội ở ô khác: ô cũ về giá thường',
      (G) => {
        G.phase = G.then = 'fest';
        is(!SG.setFest(G, 16).ok, 'không mở lại đúng ô đang có hội');
        is(!SG.setFest(G, 5).ok, 'không mở hội trên đất người khác');
        is(!SG.setFest(G, 39).ok, 'không mở hội trên đất trống');
        is(SG.setFest(G, 19).ok);
      },
      19,
      280
    ]
  ];
  [true, false].forEach((spot) =>
    rows.forEach(([what, f, fest, rent]) => {
      const G = party(spot);
      f(G);
      eq(G.fest, fest, what + ': ô Lễ Hội');
      eq(R(G, 16), rent, what + ': tiền thuê');
    })
  );
});

test('Sài Gòn S29: khi nào mở bảng chọn ô Lễ Hội', () => {
  // [đất của mình, đất đang cầm, ô đang có hội, luật Lễ Hội, luật hũ, dừng ô 20 thì mở gì, rút lá Lễ Hội thì mở gì]
  const rows = [
    [[16], [], -1, true, false, 'fest', 'fest'],
    [[16], [], -1, true, true, 'end', 'fest'], // có hũ thì ô 20 là hũ, lá Lễ Hội vẫn chạy
    [[16], [], -1, false, false, 'end', null], // tắt luật: không có lá Lễ Hội trong chồng
    [[16], [], -1, false, true, 'end', null],
    [[], [], -1, true, false, 'end', 'end'], // chưa có đất
    [[16], [16], -1, true, false, 'end', 'end'], // có đất nhưng cầm hết
    [[16], [], 16, true, false, 'end', 'end'], // ô duy nhất đang có hội rồi
    [[16, 5], [5], 16, true, false, 'end', 'end'],
    [[16, 5], [], 16, true, false, 'fest', 'fest'],
    [[12], [], -1, true, false, 'fest', 'fest'] // tiện ích cũng mở hội được
  ];
  rows.forEach(([own, pawn, fest, rf, rp, corner, card], k) => {
    const make = () => {
      const G = SG.newGame({ n: 3, seed: 3, mode: 'last', speed: false, fest: rf, pot: rp });
      own.forEach((i) => (G.owner[i] = 0));
      pawn.forEach((i) => (G.mort[i] = true));
      G.fest = fest;
      G.pot = rp ? 900 : 0;
      return G;
    };
    let G = make();
    check(G, 20, 1, 2, 'dòng ' + k + ' ô 20');
    eq(G.phase, corner, 'dòng ' + k + ' ô 20');
    if (rf && !rp && corner === 'end')
      is(
        G.ev.some((e) => e.t === 'nofest'),
        'phải báo là không có ô nào để mở'
      );
    CARDS.filter((c) => c.e[0] === 'fest').forEach((c) => {
      G = make();
      const at = G.decks[c.d].indexOf(c.id);
      eq(at >= 0, rf, 'lá Lễ Hội chỉ có khi bật luật');
      if (card == null) return;
      G.decks[c.d].unshift(G.decks[c.d].splice(at, 1)[0]);
      check(G, c.d === 'c' ? 7 : 17, 1, 2, 'dòng ' + k + ' ' + c.title);
      eq(G.phase, card, 'dòng ' + k + ' ' + c.title);
    });
  });
});

/* ---------- S30 ---------- */
test('Sài Gòn S30: dừng ở từng ô trong 40 ô thì mở đúng bảng, đúng người', (t) => {
  let n = 0;
  const seen = {};
  T.forEach((sq) =>
    Object.keys(WORLDS).forEach((world) =>
      Object.keys(PURSE).forEach((purse) =>
        [0, 1, 2, 3, 4, 5, 6, 7].forEach((rule) =>
          [
            [1, 2],
            [2, 2]
          ].forEach((d) => {
            const G = SG.newGame({
              n: 2 + (n % 3),
              seed: 20 + (n % 50),
              mode: 'last',
              speed: false,
              fest: !!(rule & 1),
              pot: !!(rule & 2),
              go2: !!(rule & 4)
            });
            WORLDS[world](G);
            G.P.forEach((P, p) => (P.cash = PURSE[purse][p]));
            if (G.rule.pot) G.pot = 1200;
            const want = check(G, sq.i, d[0], d[1], ['ô ' + sq.i, world, purse, 'luật ' + rule, d].join(' | '));
            seen[want.phase] = (seen[want.phase] || 0) + 1;
            n++;
          })
        )
      )
    )
  );
  t.diagnostic(n + ' tổ hợp; ' + JSON.stringify(seen));
  is(n === 40 * 7 * 3 * 8 * 2);
});

/* ---------- S31 ---------- */
test('Sài Gòn S31: ai thắng, xếp hạng ra sao', () => {
  // mỗi người: tiền mặt, đất, đất đang cầm, nhà trên từng ô đất; out = thứ tự phá sản (1 là thua trước)
  const seat = (cash, lots, o) => Object.assign({ cash, lots: lots || [], pawn: [], h: 0, out: 0 }, o);
  // [tên, các ghế, hạng của từng ghế]
  const rows = [
    ['tiền mặt nhiều hơn', [seat(5000), seat(4000), seat(3000)], [1, 2, 3]],
    ['đất tính nguyên giá', [seat(1000, [39]), seat(4900), seat(5100)], [2, 3, 1]],
    ['đất cầm tính nửa giá', [seat(1000, [39], { pawn: [39] }), seat(3100), seat(2900)], [2, 1, 3]],
    ['nhà tính theo giá xây', [seat(0, [1, 3], { h: 2 }), seat(3100), seat(3300)], [2, 3, 1]],
    ['biệt thự tính 5 nấc', [seat(0, [1, 3], { h: 5 }), seat(6100), seat(6300)], [2, 3, 1]],
    ['bằng tài sản: nhiều tiền mặt hơn đứng trên', [seat(1000, [6]), seat(2000), seat(1900)], [2, 1, 3]],
    ['bằng hết: đồng hạng nhất', [seat(3000), seat(3000), seat(100)], [1, 1, 3]],
    ['ba người bằng hết', [seat(3000), seat(3000), seat(3000)], [1, 1, 1]],
    ['giấy bảo lãnh không tính tiền', [seat(3000, [], { free: ['c'] }), seat(3000), seat(2000)], [1, 1, 3]],
    [
      'người phá sản đứng dưới dù thua sau cùng',
      [seat(0), seat(0, [], { out: 1 }), seat(0, [], { out: 2 }), seat(10)],
      [2, 4, 3, 1]
    ]
  ];
  rows.forEach(([name, seats, want]) => {
    const G = SG.newGame({ n: seats.length, seed: 5, mode: 'classic', speed: false, fest: false });
    G.P.forEach((P, p) => {
      const s = seats[p];
      P.cash = s.cash;
      P.free = s.free || [];
      s.lots.forEach((i) => {
        G.owner[i] = p;
        if (s.h) build(G, i, s.h);
      });
      s.pawn.forEach((i) => (G.mort[i] = true));
      if (s.out) Object.assign(P, { out: true, at: 100 + s.out });
    });
    // hết vòng 80: người cuối bấm xong lượt thì ván dừng và chấm điểm
    const live = seats.map((s, p) => p).filter((p) => !seats[p].out);
    G.round = 80;
    G.cur = live[live.length - 1];
    G.played = live.slice(0, -1);
    G.phase = G.then = 'end';
    is(SG.endTurn(G).ok, name);
    eq(G.phase, 'over', name);
    eq(G.result.reason, 'round_cap');
    const no = [];
    G.result.rank.forEach((r) => (no[r.p] = r.no));
    assert.deepStrictEqual(no, want, name);
    assert.deepStrictEqual(
      G.result.winners.slice().sort(),
      want.map((x, p) => (x === 1 ? p : -1)).filter((p) => p >= 0),
      name + ': người thắng'
    );
  });
  // bộ màu phân định khi tài sản và tiền mặt bằng nhau: hai ô nâu (đủ bộ, 1.200đ) so với hai ô lẻ cùng 1.200đ
  const G = SG.newGame({ n: 2, seed: 5, mode: 'classic', speed: false, fest: false });
  G.P[0].cash = 1000;
  G.P[1].cash = 1000;
  G.owner[9] = 0; // 1.200đ
  G.owner[1] = G.owner[3] = 1; // 600đ + 600đ, đủ bộ
  SG.finish(G);
  assert.deepStrictEqual(G.result.winners, [1], 'nhiều bộ màu hơn thì thắng');

  // còn một người thì thắng ngay, dù đang dở lượt ai, dù người đó nghèo
  [0, 1, 2].forEach((last) => {
    const H = SG.newGame({ n: 3, seed: 5, mode: 'last', speed: false });
    const [a, b] = [0, 1, 2].filter((p) => p !== last);
    Object.assign(H.P[a], { out: true, cash: 0, at: 11 });
    H.P[b].cash = 0;
    H.P[last].cash = 0;
    H.cur = b;
    H.debts = [{ p: b, to: -1, amt: 2000, why: 'tax', i: -1 }];
    H.phase = 'debt';
    is(SG.bankrupt(H).ok);
    eq(H.phase, 'over');
    eq(H.result.reason, 'last_survivor');
    assert.deepStrictEqual(H.result.winners, [last]);
    assert.deepStrictEqual(
      H.result.rank.map((r) => r.p),
      [last, b, a]
    );
  });
});

/* ---------- S33: được xây nhà khi nào ---------- */
// Luật gốc: giữ đủ mọi ô cùng màu, không ô nào trong bộ đang thế chấp, xây đều (không ô nào ít nhà hơn ô định xây),
// ngân hàng còn nhà (hay biệt thự), đủ tiền, và đang là lượt mình (trước khi tung hoặc trước khi xong lượt). Quân đứng đâu cũng được.
test('S33: xây nhà, mọi tổ hợp ai giữ ô nào × thế chấp × số nhà × kho × tiền × lúc nào', () => {
  // bộ màu là các ô cùng màu nằm gần nhau trên bàn, đúng vị trí của Monopoly
  const SETS = ['1,3', '6,8,9', '11,13,14', '16,18,19', '21,23,24', '26,27,29', '31,32,34', '37,39'].map((s) =>
    s.split(',').map(Number)
  );
  assert.deepStrictEqual(copy(SG.SETS), SETS);
  SETS.forEach((S, k) => S.forEach((i) => is(T[i].k === 'st' && T[i].g === k)));
  eq(T.filter((t) => t.k === 'st').length, 22);

  const G = SG.newGame({ n: 3, seed: 9, mode: 'last', speed: false, spot: false });
  G.ev = [];
  const base = JSON.stringify(G);
  let n = 0,
    yes = 0;
  SETS.forEach((S, k) => {
    const rows = []; // mọi thế nhà hợp lệ của bộ: chênh nhau nhiều nhất một nấc
    for (let a = 0; a <= 5; a++)
      for (let m = 0; m < 1 << S.length; m++) {
        const h = S.map((_, j) => a + ((m >> j) & 1));
        if (Math.max(...h) <= 5 && (m === 0 || Math.min(...h) === a)) rows.push(h);
      }
    rows.forEach((h) =>
      ['đủ', 'thiếu, còn trống', 'thiếu, người khác giữ'].forEach((own) =>
        [-1, 0, 1].forEach((mort) =>
          [
            [0, 0],
            [0, 3],
            [5, 0],
            [5, 3]
          ].forEach(([house, hotel]) =>
            [T[S[0]].build - 1, T[S[0]].build].forEach((cash) =>
              ['roll', 'end', 'buy', 'fest', 'máy đi'].forEach((when) =>
                S.forEach((i, j) => {
                  const g = JSON.parse(base);
                  g.cur = when === 'máy đi' ? 1 : 0;
                  g.phase = when === 'máy đi' ? 'end' : when;
                  g.P[0].pos = (n * 7) % 40;
                  g.P[0].cash = cash;
                  S.forEach((x, y) => {
                    g.owner[x] = 0;
                    g.h[x] = h[y];
                  });
                  const gone = S[(j + 1) % S.length];
                  if (own !== 'đủ') g.owner[gone] = own === 'thiếu, còn trống' ? -1 : 2;
                  if (mort >= 0) g.mort[S[(j + mort) % S.length]] = true;
                  g.bank = { house, hotel };
                  const up = h[j] === 4,
                    want =
                      own === 'đủ' &&
                      mort < 0 &&
                      h[j] < 5 &&
                      h.every((x) => x >= h[j]) &&
                      (up ? hotel > 0 : house > 0) &&
                      cash >= T[i].build &&
                      (when === 'roll' || when === 'end'),
                    tag = [T[i].name, h, own, mort, house, hotel, cash, when].join(' | '),
                    r = SG.build(g, 0, i);
                  eq(r.ok, want, tag + ' → ' + r.msg);
                  n++;
                  if (!want) {
                    is(r.msg, tag);
                    eq(g.P[0].cash, cash, tag);
                    eq(g.h[i], h[j], tag);
                    if (own !== 'đủ' && (when === 'roll' || when === 'end')) is(r.msg.includes(T[gone].name), tag);
                    return;
                  }
                  yes++;
                  eq(g.P[0].cash, cash - T[i].build, tag);
                  eq(g.h[i], h[j] + 1, tag);
                  // lên biệt thự thì trả 4 nhà phố về kho
                  assert.deepStrictEqual(
                    copy(g.bank),
                    up ? { house: house + 4, hotel: hotel - 1 } : { house: house - 1, hotel },
                    tag
                  );
                  // danh sách bộ đang xây được (để hiện nút Xây nhà) phải có bộ này trước khi xây
                  g.P[0].cash = cash;
                  g.h[i] = h[j];
                  g.bank = { house, hotel };
                  assert.deepStrictEqual(copy(SG.sites(g, 0)), [k], tag);
                })
              )
            )
          )
        )
      )
    );
  });
  console.log('# ' + n + ' tổ hợp xây nhà, ' + yes + ' được xây');
  is(yes > 500);
});

/* ---------- S34: hai chi tiết từ báo cáo QA ---------- */
test('S34: tiện ích gần nhất đang thế chấp thì không lắc xúc xắc; trả nhiều người thì theo chiều vòng chơi', () => {
  const top = (G, k) => {
    const id = CARDS.findIndex((c) => c.e[0] === k),
      deck = G.decks[CARDS[id].d];
    deck.splice(deck.indexOf(id), 1);
    deck.unshift(id);
    return CARDS[id];
  };
  // đi tới ô thẻ của đúng chồng bằng một lần tung; thử các hạt giống cho tới khi trúng
  const land = (kind, set) => {
    for (let seed = 1; seed < 4000; seed++) {
      const G = SG.newGame({ n: 4, seed, mode: 'last', speed: false });
      G.ev = [];
      const c = top(G, kind);
      G.cur = 2;
      G.phase = 'roll';
      G.P[2].pos = c.d === 'c' ? 0 : 10;
      set(G);
      SG.roll(G);
      const card = G.ev.find((e) => e.t === 'card');
      if (card && CARDS[card.id] === c && !G.ev[0].dbl) return { G, c };
    }
    throw new Error('không tung trúng ô thẻ: ' + kind);
  };
  [true, false].forEach((mort) => {
    const { G } = land('ut', (g) =>
      [12, 28].forEach((i) => {
        g.owner[i] = 0;
        g.mort[i] = mort;
      })
    );
    eq(G.ev.filter((e) => e.t === 'roll' && e.util).length, mort ? 0 : 1);
    eq(G.ev.filter((e) => e.t === 'rent').length, mort ? 0 : 1);
  });
  const { G, c } = land('each', (g) => (g.P[2].cash = 0));
  // thiếu tiền: chủ nợ xếp hàng từ người ngay sau: 3, rồi 0, rồi 1
  assert.deepStrictEqual(
    G.debts.map((d) => d.to),
    [3, 0, 1]
  );
  is(G.debts.every((d) => d.amt === c.e[1]));
});

/* ---------- S36: xây kiểu Sài Gòn ---------- */
// Đứng đúng ô nào xây ô đó, và phải là vừa dừng ở đó (không phải đầu lượt sau, chưa tung). Không cần đủ bộ, không cần xây đều.
// Ba vòng đầu: vòng mấy thì tới mấy nhà. Biệt thự thì phải đủ bộ. Ô khác trong bộ có thế chấp hay có nhà cũng không ảnh hưởng.
const saigon = (o) => {
  const G = SG.newGame(Object.assign({ n: 3, seed: 9, mode: 'last', speed: false, spot: true }, o));
  G.ev = [];
  G.log = [];
  G.cur = 0;
  G.phase = G.then = 'end';
  return G;
};
test('Sài Gòn S36: xây kiểu Sài Gòn, mọi tổ hợp chủ đất × đứng đâu × số nhà × vòng × thế chấp × kho × tiền × lúc nào', (t) => {
  const base = JSON.stringify(saigon());
  let n = 0,
    yes = 0;
  SG.SETS.forEach((S, k) =>
    [0, 1, 2, 3, 4, 5].forEach((h) =>
      ['đủ bộ', 'thiếu', 'của người khác', 'chưa ai mua'].forEach((own) =>
        ['đúng ô', 'ô cùng bộ', 'nơi khác'].forEach((stand) =>
          [1, 2, 3, 4, 40].forEach((round) =>
            ['không', 'ô này', 'ô cùng bộ'].forEach((mort) =>
              [
                [0, 0],
                [0, 3],
                [5, 0]
              ].forEach(([house, hotel]) =>
                [T[S[0]].build - 1, T[S[0]].build].forEach((cash) =>
                  [
                    ['end', 0],
                    ['roll', 1],
                    ['roll', 0]
                  ].forEach(([phase, dbl]) => {
                    const i = S[n % S.length],
                      mate = S[(n + 1) % S.length],
                      G = JSON.parse(base);
                    if (own === 'đủ bộ') S.forEach((x) => (G.owner[x] = 0));
                    else {
                      G.owner[i] = own === 'thiếu' ? 0 : own === 'chưa ai mua' ? -1 : 1;
                      G.owner[mate] = n % 2 ? 1 : -1;
                    }
                    G.h[i] = h;
                    if (mort !== 'không') G.mort[mort === 'ô này' ? i : mate] = true;
                    else G.h[mate] = G.owner[mate] < 0 ? 0 : n % 5; // nhà ô bên cạnh cao thấp gì cũng kệ
                    G.P[0].pos = stand === 'đúng ô' ? i : stand === 'ô cùng bộ' ? mate : 0;
                    Object.assign(G, { phase, then: phase, dbl, round, bank: { house, hotel } });
                    G.P[0].cash = cash;
                    const hotelNow = h === 4,
                      want =
                        (own === 'đủ bộ' || own === 'thiếu') &&
                        stand === 'đúng ô' &&
                        (phase === 'end' || dbl > 0) &&
                        mort !== 'ô này' &&
                        h < 5 &&
                        (hotelNow ? own === 'đủ bộ' && hotel > 0 : h + 1 <= round && house > 0) &&
                        cash >= T[i].build,
                      tag = [T[i].name, h, own, stand, 'vòng ' + round, mort, house, hotel, cash, phase, dbl].join(
                        ' | '
                      ),
                      was = JSON.stringify(G),
                      sites = copy(SG.sites(G, 0)),
                      r = SG.build(G, 0, i);
                    n++;
                    eq(r.ok, want, tag + ' → ' + r.msg);
                    if (!want) {
                      is(r.msg, tag);
                      eq(JSON.stringify(G), was, tag + ': bị từ chối thì ván không đổi');
                      return;
                    }
                    yes++;
                    assert.deepStrictEqual(sites, [k], tag + ': nút Xây nhà phải sáng');
                    eq(G.P[0].cash, cash - T[i].build, tag);
                    eq(G.h[i], h + 1, tag);
                    assert.deepStrictEqual(
                      copy(G.bank),
                      hotelNow ? { house: house + 4, hotel: hotel - 1 } : { house: house - 1, hotel },
                      tag
                    );
                  })
                )
              )
            )
          )
        )
      )
    )
  );
  t.diagnostic(n + ' tổ hợp, ' + yes + ' được xây');
  is(n > 100000 && yes > 1000);
});

test('Sài Gòn S36: xây liền mấy nấc trong một lần dừng: đúng nấc, đúng tiền, đúng lý do dừng lại', () => {
  const [a, b, c] = [31, 32, 34]; // build 2.000đ
  // [vòng, nhà sẵn có, tiền, đủ bộ, kho nhà, lên được tới nấc mấy, lý do phải có chữ]
  [
    [1, 0, 90000, true, 32, 1, 'Vòng 1'],
    [2, 0, 90000, true, 32, 2, 'Vòng 2'],
    [3, 1, 90000, false, 32, 3, 'Vòng 3'],
    [4, 0, 90000, false, 32, 4, 'Đủ bộ màu'],
    [4, 0, 90000, true, 32, 5, ''],
    [9, 0, 5999, true, 32, 2, 'Không đủ tiền'],
    [9, 0, 90000, true, 3, 3, 'hết nhà phố'],
    [9, 2, 1999, true, 32, 2, 'Không đủ tiền']
  ].forEach(([round, h, cash, full, house, top, why]) => {
    const G = saigon();
    G.round = round;
    G.owner[a] = 0;
    if (full) G.owner[b] = G.owner[c] = 0;
    G.h[a] = h;
    G.bank.house = house;
    G.P[0].pos = a;
    G.P[0].cash = cash;
    const tag = [round, h, cash, full, house].join(' | '),
      up = SG.upTo(G, 0, a);
    eq(up.h, top, tag);
    is(why ? up.why.includes(why) : !up.why, tag + ' → ' + up.why);
    while (SG.build(G, 0, a).ok);
    eq(G.h[a], top, tag);
    eq(G.P[0].cash, cash - (top - h) * 2000, tag);
  });
});

test('Sài Gòn S36: bán nhà, thế chấp, đổi đất tính riêng từng ô', () => {
  const [a, b, c] = [31, 32, 34];
  const make = () => {
    const G = saigon();
    [a, b, c].forEach((i) => (G.owner[i] = 0));
    G.h[a] = 4;
    G.h[b] = 1;
    G.bank.house = 27;
    G.owner[5] = 1;
    G.P[0].cash = 1000;
    return G;
  };
  let G = make();
  is(SG.sell(G, 0, b).ok, 'bán ô thấp trước cũng được');
  eq(G.P[0].cash, 2000);
  is(SG.mortgage(G, 0, c).ok, 'ô bên cạnh có nhà vẫn thế chấp được');
  is(SG.mortgage(G, 0, b).ok);
  is(!SG.mortgage(G, 0, a).ok, 'ô đang có nhà thì không');
  eq(G.h[a], 4);
  // đổi ô trống đi, ô có nhà ở lại; ô có nhà thì không đổi được
  G = make();
  const offer = (lot) => ({
    from: 0,
    to: 1,
    give: { cash: 0, lots: [lot], free: 0 },
    get: { cash: 0, lots: [5], free: 0 }
  });
  is(SG.badTrade(G, offer(a)), 'ô có nhà');
  eq(SG.badTrade(G, offer(c)), '', 'ô trống cùng bộ');
  G.offer = Object.assign(offer(c), { auto: false });
  is(SG.answer(G, true).ok);
  assert.deepStrictEqual([G.owner[c], G.owner[a], G.h[a], G.h[b]], [1, 0, 4, 1]);
  sound(G, 'S36 đổi đất');
  // hai người cùng có nhà trong một bộ màu
  G.cur = 1;
  G.round = 9;
  G.P[1].pos = c;
  is(SG.build(G, 1, c).ok);
  sound(G, 'S36 hai chủ một bộ');
  // biệt thự: kho còn đủ 4 nhà thì lùi một nấc, thiếu thì lùi tới mức kho còn, chỉ đụng ô đó; tiền vẫn nửa giá mỗi nấc
  [
    [4, 4],
    [2, 2],
    [0, 0]
  ].forEach(([house, left]) => {
    const H = make();
    H.h[a] = 5;
    H.h[b] = 3;
    H.bank = { house, hotel: 11 };
    is(SG.sell(H, 0, a).ok);
    assert.deepStrictEqual([H.h[a], H.h[b], H.h[c]], [left, 3, 0], 'kho ' + house);
    eq(H.P[0].cash, 1000 + (5 - left) * 1000, 'kho ' + house);
    assert.deepStrictEqual(copy(H.bank), { house: house - left, hotel: 12 });
  });
});

test('Sài Gòn S36: đầu lượt sau, quân còn đậu trên ô cũ thì cả máy cũng không xây thêm', () => {
  ['easy', 'medium', 'hard'].forEach((lv) => {
    for (let seed = 1; seed <= 40; seed++) {
      const G = saigon({ seed, levels: [lv, lv, lv] });
      G.owner[39] = 0;
      G.P[0].pos = 39;
      G.P[0].cash = 40000;
      G.round = 20;
      G.phase = G.then = 'roll';
      assert.deepStrictEqual(copy(SG.sites(G, 0)), []);
      while (G.cur === 0 && G.phase === 'roll' && !G.ev.some((e) => e.t === 'roll')) is(SG.aiStep(G, SG.actor(G)));
      eq(G.h[39], 0, lv + ' #' + seed);
    }
  });
});

test('Sài Gòn S36: Tới Cùng từ vòng 61 hết tiền qua Bến Thành; luật gốc và nhịp có hạn vòng thì vẫn nhận', () => {
  [
    ['last', true, 60, 2000],
    ['last', true, 61, 0],
    ['last', true, 400, 0],
    ['last', false, 61, 2000],
    ['classic', true, 61, 2000]
  ].forEach(([mode, spot, round, amt]) => {
    const G = saigon({ mode, spot });
    G.round = round;
    G.phase = G.then = 'roll';
    G.P[0].pos = 38;
    const P = G.P[0].cash;
    SG.roll(G);
    const got = G.ev.filter((e) => e.t === 'cash' && e.why === 'go').reduce((s, e) => s + e.amt, 0);
    eq(got, amt, [mode, spot, round].join(' | '));
    is(P);
  });
});

/* ---------- S37: Khám Chí Hòa ---------- */
const PAPER = { c: 0, x: 0 };
Object.keys(PAPER).forEach((d) => (PAPER[d] = CARDS.findIndex((c) => c.d === d && c.e[0] === 'free')));
// giao giấy bảo lãnh cho từng người và rút đúng các lá đó khỏi chồng bài
function papers(G, ...hands) {
  hands.forEach((h, p) => {
    G.P[p].free = h.slice();
    h.forEach((d) => (G.decks[d] = G.decks[d].filter((x) => x !== PAPER[d])));
  });
}
test('Sài Gòn S37: ra khám, mọi tổ hợp cách ra × số giấy × lượt × tiền × xúc xắc', (t) => {
  let n = 0;
  for (const spot of [true, false])
    for (const hand of [[], ['c'], ['x'], ['c', 'x'], ['x', 'c']])
      for (const turn of [1, 2, 3])
        for (const cash of [0, 200, 499, 500, 501, 8000])
          for (const act of ['useFree', 'payJail', 'roll'])
            for (let a = 1; a <= 6; a++)
              for (let b = 1; b <= 6; b++) {
                const G = SG.newGame({ n: 3, seed: 5, mode: 'last', speed: false, fest: false, spot }),
                  X = G.P[0],
                  tag = [spot, hand, turn, cash, act, a, b].join(' | ');
                G.ev = [];
                G.cur = 0;
                G.phase = G.then = 'roll';
                fill(G, () => 0); // tới ô nào cũng là đất nhà, không phải trả gì
                Object.assign(X, { pos: 10, jail: turn, cash });
                papers(G, hand);
                G.dseed = seedFor(a, b);
                const decks = copy(G.decks),
                  was = JSON.stringify(G),
                  can = act === 'useFree' ? hand.length > 0 : act === 'payJail' ? cash >= 500 : true;
                let left = hand.slice(),
                  money = cash,
                  out = false; // đã ra khám trước khi tung
                n++;
                if (act !== 'roll') {
                  const r = SG[act](G);
                  eq(r.ok, can, tag);
                  if (!can) {
                    is(r.msg, tag);
                    eq(JSON.stringify(G), was, tag + ': bị từ chối mà ván đổi');
                    continue;
                  }
                  out = true;
                  if (act === 'payJail') money -= 500;
                  else {
                    const d = left.pop();
                    decks[d].push(PAPER[d]); // giấy vừa dùng về đáy đúng chồng của nó
                  }
                  assert.deepStrictEqual([X.jail, X.cash, X.free, G.phase, X.pos], [0, money, left, 'roll', 10], tag);
                  assert.deepStrictEqual(copy(G.decks), decks, tag);
                  const now = JSON.stringify(G);
                  for (const again of ['useFree', 'payJail']) eq(SG[again](G).ok, false, tag + ': ra khám hai lần');
                  eq(JSON.stringify(G), now, tag);
                }
                G.ev = [];
                is(SG.roll(G).ok, tag);
                const dbl = a === b,
                  free = out || dbl, // được đi mà không mất thêm đồng nào
                  fine = !free && turn === 3;
                if (fine && money < 500) {
                  // lượt cuối, không ra đôi, thiếu tiền phạt: xoay tiền xong mới được đi
                  assert.deepStrictEqual([G.phase, X.pos, X.jail, G.debts[0].amt], ['debt', 10, 0, 500], tag);
                  eq(SG.payDebt(G).ok, false, tag);
                  is(SG.mortgage(G, 0, 39).ok, tag);
                  money += 2000;
                  is(SG.payDebt(G).ok, tag);
                }
                if (fine) money -= 500;
                const moves = G.ev.filter((e) => e.t === 'move'),
                  card = [17, 22].includes(10 + a + b); // tới ô rút thẻ: chỉ soát tới lúc rút
                if (!free && !fine) {
                  assert.deepStrictEqual(
                    [X.jail, X.pos, X.cash, G.phase, moves.length],
                    [turn + 1, 10, money, 'end', 0],
                    tag
                  );
                } else {
                  eq(moves[0].to, 10 + a + b, tag);
                  if (!card) {
                    // tung đôi để ra khám thì hết lượt; ra khám trước rồi mới tung đôi thì được tung tiếp
                    assert.deepStrictEqual(
                      [X.jail, X.pos, X.cash, G.phase, G.dbl],
                      [0, 10 + a + b, money, out && dbl ? 'roll' : 'end', out && dbl ? 1 : 0],
                      tag
                    );
                  }
                }
                if (!card) assert.deepStrictEqual(X.free, left, tag);
                sound(G, tag);
              }
  eq(n, 2 * 5 * 3 * 6 * 3 * 36);
  t.diagnostic(n + ' tổ hợp');
});

test('Sài Gòn S37: sai lúc thì không dùng được giấy, không nộp phạt được', () => {
  for (const phase of ['roll', 'end', 'buy', 'debt', 'auction', 'over'])
    for (const jail of [0, 1])
      for (const act of ['useFree', 'payJail']) {
        const G = SG.newGame({ n: 3, seed: 5, mode: 'last', speed: false });
        Object.assign(G, { cur: 0, phase, then: phase });
        if (phase === 'debt') G.debts = [{ p: 0, to: 1, amt: 100, why: 'rent', i: -1 }];
        if (phase === 'auction') G.auc = { i: 24, bid: 0, by: -1, turn: 0, in: [true, true, true] };
        if (phase === 'buy') G.P[0].pos = 24;
        else Object.assign(G.P[0], { pos: 10, jail });
        papers(G, ['c']);
        const was = JSON.stringify(G),
          r = SG[act](G);
        eq(r.ok, phase === 'roll' && jail === 1, [phase, jail, act].join(' | '));
        if (!r.ok) eq(JSON.stringify(G), was, [phase, jail, act].join(' | '));
      }
});

test('Sài Gòn S37: đổi giấy bảo lãnh, mọi tổ hợp số giấy đưa và nhận', () => {
  const HANDS = [
    [[], []],
    [['c'], []],
    [['c', 'x'], []],
    [['x'], ['c']],
    [[], ['x']],
    [[], ['c', 'x']]
  ];
  for (const [mine, his] of HANDS)
    for (const give of [-1, 0, 1, 2, 3, 0.5])
      for (const get of [-1, 0, 1, 2, 3, 0.5]) {
        const G = SG.newGame({ n: 3, seed: 5, mode: 'last', speed: false });
        G.ev = [];
        G.cur = 1;
        G.phase = G.then = 'end';
        G.owner[1] = 1; // lô đất kèm theo để hai bên luôn có thứ đưa ra
        G.owner[3] = 0;
        papers(G, his, mine);
        const tag = [mine, his, give, get].join(' | '),
          was = JSON.stringify(G),
          r = SG.propose(G, {
            from: 1,
            to: 0,
            give: { cash: 0, lots: [1], free: give },
            get: { cash: 0, lots: [3], free: get }
          }),
          can = Number.isInteger(give + get) && give % 1 === 0 && give >= 0 && get >= 0;
        eq(r.ok, can && give <= mine.length && get <= his.length, tag);
        if (!r.ok) {
          is(r.msg, tag);
          eq(JSON.stringify(G), was, tag);
          continue;
        }
        is(SG.answer(G, true).ok, tag);
        assert.deepStrictEqual(
          [G.P[1].free.length, G.P[0].free.length],
          [mine.length - give + get, his.length - get + give],
          tag
        );
        assert.deepStrictEqual([...G.P[0].free, ...G.P[1].free].sort(), [...mine, ...his].sort(), tag);
        sound(G, tag);
      }
});

test('Sài Gòn S37: phá sản khi còn giấy bảo lãnh: nợ người thì giao người, nợ ngân hàng thì về đáy chồng bài', () => {
  for (const hand of [[], ['c'], ['x'], ['c', 'x'], ['x', 'c']])
    for (const has of [[], ['c'], ['x']])
      for (const to of [1, -1]) {
        if (has.some((d) => hand.includes(d))) continue; // mỗi chồng chỉ có một lá
        const G = SG.newGame({ n: 3, seed: 5, mode: 'last', speed: false });
        G.ev = [];
        G.cur = 0;
        papers(G, hand, has);
        G.P[0].cash = 40;
        G.phase = 'debt';
        G.then = 'end';
        G.debts = [{ p: 0, to, amt: 900, why: to < 0 ? 'tax' : 'rent', i: -1 }];
        const decks = copy(G.decks),
          tag = [hand, has, to].join(' | ');
        is(SG.bankrupt(G).ok, tag);
        assert.deepStrictEqual(G.P[0].free, [], tag);
        assert.deepStrictEqual(G.P[1].free, to < 0 ? has : [...has, ...hand], tag);
        if (to < 0) hand.forEach((d) => decks[d].push(PAPER[d]));
        assert.deepStrictEqual(copy(G.decks), decks, tag);
        sound(G, tag);
      }
});

test('Sài Gòn S38: ba con số cuối ván khớp với từng lần trả thuê và từng lần vào khám', () => {
  let rents = 0,
    jails = 0;
  for (let s = 1; s <= 120; s++) {
    const n = 2 + (s % 3),
      G = SG.newGame({ n, seed: s * 7919, mode: ['last', 'fast', 'classic'][s % 3], level: ['easy', 'medium'][s % 2] }),
      got = Array(n).fill(0),
      jail = Array(n).fill(0),
      lot = {};
    while (G.phase !== 'over') {
      G.ev = [];
      G.log = [];
      SG.aiStep(G, SG.actor(G));
      G.ev.forEach((e) => {
        if (e.t === 'jail') {
          jails++;
          jail[e.p]++;
        }
        if (e.t !== 'pay' || e.why !== 'rent') return;
        rents++;
        got[e.to] += e.amt;
        lot[e.i] = (lot[e.i] || 0) + e.amt;
      });
    }
    assert.deepStrictEqual(copy(G.tally), { got, lot, jail }, 'hạt giống ' + s);
  }
  is(rents > 5000 && jails > 500, rents + ' lần trả thuê, ' + jails + ' lần vào khám');
});
