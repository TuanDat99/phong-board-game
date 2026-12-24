/* SaiGonMonopoly: mọi khoản tiền phải bằng Monopoly gốc nhân ĐÚNG MỘT hệ số K (S26).
   Bảng STD dưới đây là đô-la, chép từ bảng giá gốc chứ không lấy từ data.js. Nguồn: docs/rules/saigon.md, mục Nguồn.
   Muốn đổi mệnh giá cả game (ví dụ ×100) thì đổi K ở đây rồi sửa game cho tới khi test xanh; đừng sửa lẻ từng số. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const { SG } = require('./saigon-referee.js');
const T = SG.TILES,
  K = 10;

// ô: [giá, tiền xây, thuê đất trống, 1 nhà, 2, 3, 4, khách sạn]
const STD = {
  1: [60, 50, 2, 10, 30, 90, 160, 250],
  3: [60, 50, 4, 20, 60, 180, 320, 450],
  6: [100, 50, 6, 30, 90, 270, 400, 550],
  8: [100, 50, 6, 30, 90, 270, 400, 550],
  9: [120, 50, 8, 40, 100, 300, 450, 600],
  11: [140, 100, 10, 50, 150, 450, 625, 750],
  13: [140, 100, 10, 50, 150, 450, 625, 750],
  14: [160, 100, 12, 60, 180, 500, 700, 900],
  16: [180, 100, 14, 70, 200, 550, 750, 950],
  18: [180, 100, 14, 70, 200, 550, 750, 950],
  19: [200, 100, 16, 80, 220, 600, 800, 1000],
  21: [220, 150, 18, 90, 250, 700, 875, 1050],
  23: [220, 150, 18, 90, 250, 700, 875, 1050],
  24: [240, 150, 20, 100, 300, 750, 925, 1100],
  26: [260, 150, 22, 110, 330, 800, 975, 1150],
  27: [260, 150, 22, 110, 330, 800, 975, 1150],
  29: [280, 150, 24, 120, 360, 850, 1025, 1200],
  31: [300, 200, 26, 130, 390, 900, 1100, 1275],
  32: [300, 200, 26, 130, 390, 900, 1100, 1275],
  34: [320, 200, 28, 150, 450, 1000, 1200, 1400],
  37: [350, 200, 35, 175, 500, 1100, 1300, 1500],
  39: [400, 200, 50, 200, 600, 1400, 1700, 2000]
};
const RR = [5, 15, 25, 35],
  UT = [12, 28],
  TAX = { 4: 200, 38: 100 };
const STREETS = Object.keys(STD).map(Number);
const PRICE = (i) => (STD[i] ? STD[i][0] : RR.includes(i) ? 200 : UT.includes(i) ? 150 : 0);

// so hết rồi mới báo, để thấy mọi chỗ lệch trong một lần chạy
function ledger() {
  const bad = [];
  let n = 0;
  return {
    eq: (what, got, want) => {
      n++;
      if (got !== want) bad.push(what + ': game ' + got + ', đúng ra ' + want);
    },
    end: (least) => {
      assert.deepStrictEqual(bad, []);
      assert.ok(n >= least, 'chỉ so được ' + n + ' số');
    }
  };
}
const table = () => {
  const G = SG.newGame({ n: 3, seed: 5, mode: 'classic', speed: false, fest: false });
  G.cur = 0;
  G.ev = [];
  return G;
};
const give = (G, p, lots) =>
  lots.forEach((i) => {
    G.owner[i] = p;
  });

test('Sài Gòn S26: giá, tiền xây, tiền thuê, thuế, vốn, lương, phạt đều đúng một hệ số', () => {
  const L = ledger();
  T.forEach((t, i) => {
    L.eq('giá ô ' + i, t.price || 0, PRICE(i) * K);
    L.eq('thuế ô ' + i, t.amt || 0, (TAX[i] || 0) * K);
    if (!STD[i]) return;
    L.eq('tiền xây ô ' + i, t.build, STD[i][1] * K);
    for (let h = 0; h <= 5; h++) L.eq('thuê ô ' + i + ' mức ' + h, t.rent[h], STD[i][2 + h] * K);
  });
  L.eq('vốn', SG.START, 1500 * K);
  L.eq('qua ô xuất phát', SG.SALARY, 200 * K);
  L.eq('phạt ra khám', SG.FINE, 50 * K);
  L.eq('số nhà', SG.HOUSES, 32);
  L.eq('số khách sạn', SG.HOTELS, 12);
  L.end(230);
});

test('Sài Gòn S26: tiền thật sự đổi tay khi dừng ô, xây, bán, thế chấp, chuộc', () => {
  const L = ledger();
  // tung 1 + 1 rồi dừng đúng ô i đang có chủ là người 1
  let seed = 1;
  for (; seed < 1e6; seed++) {
    const X = { dseed: seed };
    if (SG.die(X) === 1 && SG.die(X) === 1) break;
  }
  const land = (i, own, h) => {
    const G = table();
    give(G, 1, own);
    G.h[i] = h || 0;
    G.dseed = seed;
    G.P[0].pos = (i + 38) % 40;
    G.P[0].cash = G.P[1].cash = 50000;
    assert.ok(SG.roll(G).ok);
    assert.strictEqual(G.P[0].pos, i);
    L.eq('ô ' + i + ' trả bao nhiêu thì chủ nhận bấy nhiêu', G.P[0].cash + G.P[1].cash, 100000 + (i < 2 ? 200 * K : 0));
    return 50000 - G.P[0].cash + (i < 2 ? 200 * K : 0);
  };
  STREETS.forEach((i) => {
    const set = SG.SETS[T[i].g],
      s = STD[i];
    L.eq('lẻ ô ' + i, land(i, [i]), s[2] * K);
    L.eq('đủ bộ ô ' + i, land(i, set), s[2] * 2 * K);
    for (let h = 1; h <= 5; h++) L.eq('ô ' + i + ' nhà ' + h, land(i, set, h), s[2 + h] * K);
    const G = table();
    give(G, 0, set);
    G.phase = 'end';
    let c = G.P[0].cash;
    assert.ok(SG.build(G, 0, i).ok);
    L.eq('xây ô ' + i, c - G.P[0].cash, s[1] * K);
    c = G.P[0].cash;
    assert.ok(SG.sell(G, 0, i).ok);
    L.eq('bán nhà nửa giá ô ' + i, G.P[0].cash - c, (s[1] * K) / 2);
  });
  RR.forEach((i, k) =>
    RR.forEach((j) => {
      const own = RR.filter((x) => x !== j).slice(0, k);
      L.eq('bến ' + j + ' khi chủ có ' + (k + 1), land(j, own.concat(j)), 25 * Math.pow(2, k) * K);
    })
  );
  UT.forEach((i) => {
    L.eq('một tiện ích', land(i, [i]), 4 * 2 * K); // tung được 2 điểm
    L.eq('hai tiện ích', land(i, UT), 10 * 2 * K);
  });
  SG.LOTS.forEach((i) => {
    const G = table();
    give(G, 0, [i]);
    G.phase = 'end';
    let c = G.P[0].cash;
    assert.ok(SG.mortgage(G, 0, i).ok);
    L.eq('thế chấp nửa giá ô ' + i, G.P[0].cash - c, (PRICE(i) * K) / 2);
    c = G.P[0].cash;
    assert.ok(SG.redeem(G, 0, i).ok);
    L.eq('chuộc 110% ô ' + i, c - G.P[0].cash, Math.round((PRICE(i) * K * 55) / 100));
  });
  L.end(400);
});

// tiền của từng lá trong một chồng, đổi về đô-la gốc
const deck = (d) =>
  SG.CARDS.filter((c) => c.d === d && !c.fest)
    .map(
      (c) =>
        c.e[0] +
        (c.e[0] === 'go' || c.e[0] === 'back'
          ? ' ô ' + c.e[1]
          : c.e
              .slice(1)
              .map((x) => ' ' + x / K)
              .join(''))
    )
    .sort();
test('Sài Gòn S26: 16 lá Cơ Hội đúng tiền của bộ Chance gốc', () => {
  assert.deepStrictEqual(
    deck('c'),
    'go ô 0,go ô 39,go ô 24,go ô 11,go ô 5,rr,rr,ut,back ô 3,free,jail,fix 25 100,get 50,pay 15,each 50,get 150'
      .split(',')
      .sort()
  );
});

test('Sài Gòn S26: vốn đầu ván: tiền mặt cộng đất được chia luôn là 1.500 × hệ số', () => {
  ['last', 'fast', 'classic'].forEach((mode) =>
    [true, false].forEach((speed) => {
      for (let seed = 1; seed <= 60; seed++) {
        const G = SG.newGame({ n: 2 + (seed % 3), seed, mode, speed });
        G.P.forEach((P, p) => {
          const lots = SG.LOTS.filter((i) => G.owner[i] === p);
          assert.strictEqual(
            P.cash + lots.reduce((s, i) => s + PRICE(i) * K, 0),
            1500 * K,
            mode + ' ' + speed + ' seed ' + seed
          );
          assert.strictEqual(lots.length, (G.rule.deal != null ? G.rule.deal : speed) ? 2 : 0);
        });
      }
    })
  );
});

// nạp cả phần vẽ như trình duyệt, để đọc đúng chữ người chơi thấy
function page(lang) {
  const box = { location: { search: '?lang=' + lang }, console };
  box.window = box;
  vm.createContext(box);
  [
    'shared/lang.js',
    'shared/en.js',
    'games/saigon/en.js',
    'games/saigon/data.js',
    'games/saigon/engine.js',
    'games/saigon/art.js'
  ].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), box, { filename: f }));
  return box;
}
const plain = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
// mọi số tiền trong một câu, bỏ dấu phân cách hàng nghìn
const sums = (s) => (s.match(/\d[\d.,]*(?=[đ₫])/g) || []).map((x) => +x.replace(/[.,]/g, ''));

['vi', 'en'].forEach((lang) =>
  test('Sài Gòn S26: số tiền ghi trên Sổ Đỏ, thẻ và phần hướng dẫn khớp tiền thật (' + lang + ')', () => {
    const box = page(lang),
      A = box.SGArt,
      L = ledger();
    SG.LOTS.forEach((i) => {
      const p = PRICE(i) * K,
        s = STD[i];
      const want = s
        ? [s[2], s[2] * 2, s[3], s[4], s[5], s[6], s[7]].map((x) => x * K).concat(p, s[1] * K, p / 2)
        : RR.includes(i)
          ? [25, 50, 100, 200].map((x) => x * K).concat(p, p / 2)
          : [4 * K, 10 * K, p, p / 2];
      L.eq('Sổ Đỏ ô ' + i, sums(plain(A.deed(i))).join(' '), want.join(' '));
    });
    box.SG.CARDS.forEach((c, id) => {
      const e = SG.CARDS[id].e,
        said = sums(c.text);
      // thẻ đi tới ô khác và thẻ vào khám có thể nhắc tiền qua Bến Thành (nhận hoặc không nhận)
      const want =
        e[0] === 'go' || e[0] === 'jail'
          ? said.length || e[1] === 0
            ? [200 * K]
            : []
          : e[0] === 'ut'
            ? [10 * K]
            : e.slice(1).filter((x) => e[0] !== 'back' && typeof x === 'number');
      L.eq('chữ trên thẻ ' + id + ' “' + c.title + '”', said.join(' '), want.join(' '));
    });
    // hướng dẫn: con số nào cũng phải là một khoản có thật
    const src = fs.readFileSync(
      path.join(__dirname, '..', 'games/saigon', lang === 'vi' ? 'guide.js' : 'en.js'),
      'utf8'
    );
    const real = new Set(
      [1500, 200, 400, 50, 4, 10, 100]
        .map((x) => x * K)
        .concat(
          SG.CARDS.flatMap((c) => c.e.filter((x) => typeof x === 'number')),
          Object.values(TAX).map((x) => x * K)
        )
    );
    sums(src).forEach((x) =>
      L.eq('chữ trong ' + (lang === 'vi' ? 'guide.js' : 'en.js') + ' có số lạ ' + x, real.has(x), true)
    );
    L.end(70);
  })
);

/* ---------- S27: mặc định hai hay ba xúc xắc còn chờ chủ dự án chốt (docs/HANDOFF.md, mục 3.1a): chọn hai thì bỏ todo, giữ ba thì xoá test đầu ---------- */
const WAIT = { todo: 'chờ chủ dự án chốt hai hay ba xúc xắc' };
test('Sài Gòn S27: mặc định hai xúc xắc, vốn 15.000đ; chỉ nhịp Nhanh chia sẵn 2 ô và trừ đúng giá', WAIT, () => {
  ['last', 'fast', 'classic'].forEach((mode) => {
    const G = SG.newGame({ n: 4, seed: 9, mode });
    assert.strictEqual(G.rule.speed, false, mode + ' không có viên xúc xắc thứ ba');
    G.P.forEach((P, p) => {
      const lots = SG.LOTS.filter((i) => G.owner[i] === p);
      assert.strictEqual(lots.length, mode === 'fast' ? 2 : 0, mode + ' số ô chia sẵn');
      assert.strictEqual(P.cash + lots.reduce((s, i) => s + PRICE(i) * K, 0), 1500 * K);
    });
  });
});
test('Sài Gòn S27: 16 lá Xổ Số đúng tiền của bộ Community Chest từ 2008', () => {
  assert.deepStrictEqual(
    deck('x'),
    'go ô 0,get 200,get 100,get 100,get 100,get 50,get 25,get 20,get 10,from 10,free,jail,pay 50,pay 100,pay 50,fix 40 115'
      .split(',')
      .sort()
  );
});
test('Sài Gòn S27: tiền giấy bay ra cộng lại đúng bằng số tiền', () => {
  const A = page('vi').SGArt,
    L = ledger();
  assert.deepStrictEqual(
    Array.from(A.NOTES, (n) => n[0] / K),
    [500, 100, 50, 20, 10, 5, 1]
  );
  const all = new Set(
    STREETS.flatMap((i) => STD[i].concat(STD[i][2] * 2)).concat(25, 50, 100, 200, 15, 20, 10, 40, 115)
  );
  all.forEach((x) =>
    L.eq(
      'tờ tiền cho ' + x * K,
      A.split(x * K, 99).reduce((a, b) => a + b, 0),
      x * K
    )
  );
  L.end(60);
});
