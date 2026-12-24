/* SaiGonMonopoly S32: 1.000 ván máy đấu máy, soát mọi popup người chơi sẽ thấy và chấm lại người thắng (cách làm ở saigon-popup.js).
   S35: số tiền thuê ghi trên sổ đỏ, bảng Nhà đất, dòng báo và nhật ký phải bằng đúng số tiền bị trừ, nhất là khi có Lễ Hội ×2. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { games, text, P } = require('./saigon-popup.js');
const { SG } = require('./saigon-referee.js');

const GAMES = +process.env.GAMES || 1000;

test('Sài Gòn S32: ' + GAMES + ' ván máy đấu máy: popup đúng, ván nào cũng kết thúc, đúng người thắng', async (t) => {
  const all = await games(GAMES, 5);
  assert.strictEqual(all.length, GAMES);
  const sum = (f) => all.reduce((s, g) => s + f(g), 0),
    kinds = {};
  all.forEach((g) => Object.keys(g.seen).forEach((k) => (kinds[k] = (kinds[k] || 0) + g.seen[k])));
  ['assets', 'buy', 'auction', 'bus', 'any', 'fest', 'mort', 'debt', 'offer', 'site', 'jail'].forEach((k) =>
    assert.ok(kinds[k] >= GAMES / 25, 'ít gặp popup ' + k + ': ' + kinds[k])
  );
  // ghế nào cũng có cơ hội như nhau khi các máy cùng mức: lệch không quá 4 độ lệch chuẩn
  const seats = [2, 3, 4].map((n) => {
    const G = all.filter((g) => g.even && g.n === n && g.win.length === 1),
      wins = Array.from({ length: n }, (_, p) => G.filter((g) => g.win[0] === p).length),
      sd = Math.sqrt((G.length * (n - 1)) / (n * n));
    wins.forEach((w) =>
      assert.ok(Math.abs(w - G.length / n) <= 4 * sd + 1, n + ' người, số ván thắng từng ghế ' + wins)
    );
    return n + ' người: ' + wins.join('/');
  });
  const R = all.map((g) => g.rounds).sort((a, b) => a - b);
  t.diagnostic(
    sum((g) => g.step) +
      ' nước, ' +
      sum((g) => g.popups) +
      ' popup, bấm thử hết nút ở ' +
      sum((g) => g.pressed) +
      ' popup'
  );
  t.diagnostic('popup đã gặp: ' + JSON.stringify(kinds));
  t.diagnostic(
    'còn một người: ' +
      all.filter((g) => g.why === 'last_survivor').length +
      ' ván; hết vòng, chấm điểm: ' +
      all.filter((g) => g.why === 'round_cap').length +
      '; đồng hạng nhất: ' +
      all.filter((g) => g.win.length > 1).length
  );
  t.diagnostic(
    'số vòng: giữa ' +
      R[R.length >> 1] +
      ', dài nhất ' +
      R[R.length - 1] +
      '; số ván thắng từng ghế (máy cùng mức) ' +
      seats.join(', ')
  );
});

/* ---------- S35: chữ ghi trên giấy = tiền bị trừ ---------- */
const T = SG.TILES,
  kin = (i) => T.map((t, k) => k).filter((k) => T[k].k === T[i].k && T[k].g === T[i].g),
  num = (s) => +s.replace(/\D/g, ''),
  cells = (html, cls) => {
    const m = new RegExp('<tr class="' + cls + '"><td>(.*?)</td><td>(.*?)</td>').exec(html);
    return m && { label: text(m[1]), val: text(m[2]) };
  };
// đọc công thức "3 nhà · Lễ Hội ×2" như một người chơi rồi tự tính ra tiền
function read(why, i, sum) {
  let r = 0,
    k = 1;
  why
    .split(' · ')
    .filter(Boolean)
    .forEach((w) => {
      const n = parseInt(w, 10);
      if (/^\d bến$/.test(w)) r = 125 * 2 ** n;
      else if (/^\d tiện ích$/.test(w)) r = [0, 40, 100][n] * sum;
      else if (w === 'Cơ Hội') r = 100 * sum;
      else if (w === 'xúc xắc ' + sum) return;
      else if (/^\d nhà$/.test(w)) r = T[i].rent[n];
      else if (w === 'Biệt thự') r = T[i].rent[5];
      else if (w === 'đủ bộ ×2') r = T[i].rent[0] * 2;
      else if (w === 'Lễ Hội ×2' || w === 'Cơ Hội ×2') k *= 2;
      else throw new Error('không hiểu “' + w + '” trong “' + why + '”');
    });
  return (r || T[i].rent[0]) * k;
}

test('Sài Gòn S35: tiền thuê ghi trên sổ đỏ, bảng Nhà đất, nhật ký bằng đúng tiền bị trừ, có Lễ Hội hay không', (t) => {
  let seen = 0,
    walks = 0;
  const base = () => {
    const G = SG.newGame({ n: 3, seed: 7, mode: 'last', speed: false, fest: true });
    G.ev = [];
    G.log = [];
    G.cur = 0;
    G.phase = G.then = 'roll';
    return G;
  };
  SG.LOTS.forEach((i) => {
    const mates = kin(i).filter((k) => k !== i);
    for (let own = 0; own <= mates.length; own++)
      for (let h = 0; h <= (T[i].k === 'st' && own === mates.length ? 5 : 0); h++)
        for (const fest of [i, mates[0], -1])
          for (const mort of [false, true]) {
            if (mort && (h || fest === i)) continue; // có nhà thì không thế chấp được; thế chấp thì Lễ Hội tan
            const G = base();
            G.owner[i] = 1;
            mates.slice(0, own).forEach((k) => {
              G.owner[k] = 1;
              G.h[k] = Math.max(0, h - 1);
            });
            G.h[i] = h;
            G.fest = fest;
            G.mort[i] = mort;
            const tag = T[i].name + ', cùng bộ ' + own + ', nhà ' + h + ', Lễ Hội ' + fest + (mort ? ', thế chấp' : '');
            // dẫm lên thật: đặt quân cách đó đúng số điểm sẽ tung ra
            const Z = JSON.parse(JSON.stringify(G)),
              probe = JSON.parse(JSON.stringify(G));
            SG.roll(probe);
            const d = probe.dice[0] + probe.dice[1];
            Z.P[0].pos = (i - d + 40) % 40;
            Z.P[0].cash = 90000;
            SG.roll(Z);
            const paid = Z.ev.filter((e) => e.t === 'pay' && e.why === 'rent'),
              note = Z.ev.filter((e) => e.t === 'rent');
            assert.strictEqual(paid.length, mort ? 0 : 1, tag + ': số lần trả tiền thuê');
            const deed = globalThis.SGArt.deed(i, G),
              pays = cells(deed, 'pays'),
              list = text(P.assets(G, 1, {}));
            assert.strictEqual(!!pays, fest === i, tag + ': dòng Đang thu chỉ có khi mở Lễ Hội ở đây');
            if (!mort) {
              const amt = paid[0].amt,
                dice = T[i].k === 'ut' ? d : 1,
                on = cells(deed, 'on');
              assert.strictEqual(num(on.val) * dice * (fest === i ? 2 : 1), amt, tag + ': dòng tô đậm trên sổ đỏ');
              if (pays) assert.strictEqual(num(pays.val) * dice, amt, tag + ': dòng Đang thu');
              const said = new RegExp(T[i].name + ' Thuê ([\\d.]+)đ').exec(list);
              assert.ok(said, tag + ': bảng Nhà đất thiếu tiền thuê');
              assert.strictEqual(num(said[1]) * dice, amt, tag + ': bảng Nhà đất');
              // công thức trong dòng báo và nhật ký
              assert.strictEqual(read(note[0].note, i, d), amt, tag + ': công thức “' + note[0].note + '”');
              const log = JSON.stringify(Z.log);
              assert.ok(log.includes(T[i].name + (note[0].note ? ': ' + note[0].note : '') + ')'), tag + ': nhật ký');
              walks++;
            }
            seen++;
          }
  });
  // hai lá Cơ Hội nhân tiền: bến gần nhất ×2, tiện ích gần nhất 100đ mỗi điểm
  const cards = { rr2: 0, ut10: 0 };
  for (const kind of ['rr', 'ut'])
    for (let seed = 1; seed < 400; seed++)
      for (const fest of [true, false]) {
        const G = SG.newGame({ n: 3, seed, mode: 'last', speed: false, fest: true }),
          id = SG.CARDS.findIndex((c) => c.e[0] === kind),
          deck = G.decks.c;
        deck.splice(deck.indexOf(id), 1);
        deck.unshift(id);
        SG.LOTS.forEach((i) => (G.owner[i] = 1));
        G.owner[12] = 2;
        G.ev = [];
        G.cur = 0;
        G.phase = 'roll';
        G.P[0].cash = 90000;
        const to = kind === 'rr' ? 15 : 12;
        if (fest) G.fest = to;
        SG.roll(G);
        const card = G.ev.find((e) => e.t === 'card'),
          e = G.ev.find((x) => x.t === 'rent' && x.i === to);
        if (!card || card.id !== id || !e) continue;
        const roll = G.ev.filter((x) => x.t === 'roll').pop(),
          sum = roll.d[0] + roll.d[1];
        assert.strictEqual(read(e.note, to, sum), e.amt, 'lá ' + kind + ': “' + e.note + '”');
        assert.strictEqual(e.amt, (kind === 'rr' ? 4000 : 100 * sum) * (fest ? 2 : 1), 'lá ' + kind);
        assert.ok(e.note.includes('Cơ Hội'), 'phải nói rõ là do lá Cơ Hội');
        cards[kind === 'rr' ? 'rr2' : 'ut10']++;
      }
  assert.ok(cards.rr2 > 5 && cards.ut10 > 5, 'chưa gặp đủ hai lá nhân tiền: ' + JSON.stringify(cards));
  t.diagnostic(seen + ' thế đất, ' + walks + ' lần trả tiền thật, lá thẻ ' + JSON.stringify(cards));
});
