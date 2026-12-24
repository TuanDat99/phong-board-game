/* SaiGonMonopoly: quét hết 64 tổ hợp của 6 công tắc luật × 3 nhịp chơi = 192 cấu hình, mỗi cấu hình 6 ván, xoay 2/3/4 người và bốn đội hình máy
   (docs/SAIGONOPOLY-TEST-PLAN.md, S21). Xem bảng số liệu: node --test tests/saigon-matrix.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { SG, play } = require('./saigon-referee.js');
const T = SG.TILES,
  eq = assert.strictEqual,
  is = assert.ok;
const KEYS = ['speed', 'fest', 'pot', 'go2', 'noAuc', 'spot'],
  MODES = { fast: 45, classic: 80, last: Infinity },
  E = 'easy',
  M = 'medium',
  H = 'hard',
  TEAMS = [
    [E, E, E, E],
    [M, M, M, M],
    [H, H, H, H],
    [E, M, H, H]
  ],
  GAMES = 6;
const rows = [];

// chơi một ván, soi từng sự kiện xem công tắc nào tắt thì không được có việc của công tắc đó
function match(rule, mode, seed, n, levels, tag) {
  const G = SG.newGame(Object.assign({ seed, n, mode, levels }, rule)),
    seen = { auc: 0, potIn: 0, potOut: 0, fest: 0, third: 0, twice: 0, lone: 0 },
    dealt = T.filter((t, i) => G.owner[i] >= 0).length,
    from = [];
  eq(dealt, (G.rule.deal != null ? G.rule.deal : rule.speed) ? 2 * n : 0, tag + ' số đất chia sẵn');
  G.P.forEach((P, p) => {
    const spent = T.reduce((s, t, i) => s + (G.owner[i] === p ? t.price : 0), 0);
    eq(P.cash, SG.START - spent, tag + ' tiền sau khi chia đất');
  });
  eq(G.decks.c.length + G.decks.x.length, rule.fest ? 36 : 32, tag + ' số lá');
  play(G, {
    tag,
    // luật gốc với bốn máy Dễ và hũ tiền: đuôi dài nhất từng gặp là 444 vòng, vẫn có người thắng
    rounds: rule.spot ? 300 : 600,
    max: 15000,
    step(G, p) {
      const pot = G.pot,
        round = G.round;
      is(SG.aiStep(G, p), tag + ' kẹt ở ' + G.phase);
      G.ev.forEach((e) => {
        if (e.t === 'auc') seen.auc++;
        if (e.t === 'fest') seen.fest++;
        if (e.t === 'build' && SG.SETS[T[e.i].g].some((x) => G.owner[x] !== e.p)) seen.lone++; // xây khi chưa đủ bộ
        if (e.t === 'move') from[e.p] = e.to;
        if (e.t === 'roll' && e.d[2] != null) {
          is(rule.speed && round >= 2, tag + ' viên thứ ba xuất hiện sai lúc');
          seen.third++;
        }
        if (e.t === 'cash' && e.why === 'pot') seen.potOut++;
        if (e.t === 'cash' && e.why === 'go') {
          const twice = rule.go2 && from[e.p] === 0;
          eq(e.amt, twice ? 4000 : 2000, tag + ' tiền qua Bến Thành');
          if (twice) seen.twice++;
        }
      });
      if (G.pot > pot) seen.potIn++;
      if (!rule.pot) eq(G.pot, 0, tag + ' hũ tắt mà có tiền');
      if (!rule.fest) eq(G.fest, -1, tag + ' lễ hội tắt mà vẫn mở');
    }
  });
  if (rule.noAuc) eq(seen.auc, 0, tag + ' tắt đấu giá mà vẫn đấu giá');
  if (mode === 'last') eq(G.result.reason, 'last_survivor', tag);
  else is(G.round <= MODES[mode] + 1, tag + ' quá số vòng: ' + G.round);
  return { G, seen };
}

Object.keys(MODES).forEach((mode, m) => {
  test('Sài Gòn S21: đủ 64 tổ hợp luật, nhịp ' + mode, () => {
    const sum = {};
    for (let bits = 0; bits < 64; bits++) {
      const rule = {};
      KEYS.forEach((k, i) => (rule[k] = !!(bits & (1 << i))));
      const name = mode + ' ' + (KEYS.filter((k) => rule[k]).join('+') || 'không bật gì'),
        all = [];
      for (let g = 0; g < GAMES; g++) {
        const seed = 1000 * (m * 64 + bits) + g * 37 + 5,
          n = 2 + ((g + bits) % 3),
          team = TEAMS[(g + (bits >> 2)) % 4];
        all.push(match(rule, mode, seed, n, team, name + ' (mã ' + bits + ', seed ' + seed + ', ' + n + ' người)'));
      }
      KEYS.forEach((k) => {
        const s = (sum[k + +rule[k]] = sum[k + +rule[k]] || {
          auc: 0,
          potIn: 0,
          potOut: 0,
          fest: 0,
          third: 0,
          twice: 0,
          lone: 0
        });
        all.forEach((r) => Object.keys(s).forEach((x) => (s[x] += r.seen[x])));
      });
      rows.push({
        name,
        avg: all.reduce((s, r) => s + r.G.round, 0) / GAMES,
        max: Math.max(...all.map((r) => r.G.round)),
        steps: all.reduce((s, r) => s + r.G.st.steps, 0)
      });
    }
    // bật lên thì việc đó phải xảy ra thật, tắt đi thì không bao giờ
    is(sum.noAuc0.auc > 0 && sum.noAuc1.auc === 0, 'đấu giá');
    is(sum.pot1.potIn > 0 && sum.pot1.potOut > 0 && sum.pot0.potIn + sum.pot0.potOut === 0, 'hũ Thảo Cầm Viên');
    is(sum.fest1.fest > 0 && sum.fest0.fest === 0, 'lễ hội');
    is(sum.speed1.third > 0 && sum.speed0.third === 0, 'viên xúc xắc Xe Lam');
    is(sum.spot1.lone > 0 && sum.spot0.lone === 0, 'xây kiểu Sài Gòn');
    is(sum.go21.twice > 0 && sum.go20.twice === 0, 'Bến Thành ×2');
  });
});

test('Sài Gòn S21: số liệu', (t) => {
  eq(rows.length, 192);
  const by = rows.slice().sort((a, b) => b.avg - a.avg),
    line = (r) => r.name + ': trung bình ' + r.avg.toFixed(1) + ' vòng, dài nhất ' + r.max;
  t.diagnostic(rows.length * GAMES + ' trận, ' + rows.reduce((s, r) => s + r.steps, 0) + ' nước');
  by.slice(0, 5).forEach((r) => t.diagnostic('dài: ' + line(r)));
  by.slice(-5).forEach((r) => t.diagnostic('ngắn: ' + line(r)));
});
