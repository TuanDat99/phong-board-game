/* Kiểm tra sâu luật Phố Geisha (Hanamikoji): giả lập đa vòng (3–5+ vòng) với trọng tài độc lập,
   các thế góc chết vòng 4–5, chống AI nhìn lén bài ẩn, sức mạnh và thời gian nghĩ của máy.
   Chạy mặc định (300 trận, <10s): npm test
   Chạy tổng lực (1.000 trận):     SOAK=1 node --test tests/geisha-edge.test.js */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { performance } = require('perf_hooks');

require(path.join(__dirname, '..', 'games', 'geisha', 'engine.js'));
const HK = globalThis.HK;

// Điểm Hấp dẫn chuẩn luật Hanamikoji — trọng tài tự giữ bảng riêng, không đọc từ engine
const VAL = [2, 2, 2, 3, 3, 4, 5];
const SOAK = process.env.SOAK === '1';

function tagOf(seed, lvl0, lvl1, round) {
  return 'seed=' + seed + ', cấp độ=' + lvl0 + '/' + lvl1 + ', vòng=' + round;
}

// Kiểm tra bảo toàn đúng 21 lá vật phẩm ở mọi thời điểm
function check21(G, tag, phaseNote) {
  const c = [0, 0, 0, 0, 0, 0, 0];
  const add = (t) => {
    assert.ok(Number.isInteger(t) && t >= 0 && t < 7, tag + ' (' + phaseNote + '): mã lá không hợp lệ ' + t);
    c[t]++;
  };
  G.hands[0].forEach(add);
  G.hands[1].forEach(add);
  G.deck.forEach(add);
  if (G.removed >= 0) add(G.removed);
  if (G.phase === 'play') {
    if (G.secret[0] >= 0) add(G.secret[0]);
    if (G.secret[1] >= 0) add(G.secret[1]);
  }
  G.trade[0].forEach(add);
  G.trade[1].forEach(add);
  for (let p = 0; p < 2; p++) {
    for (let t = 0; t < 7; t++) {
      assert.ok(G.board[p][t] >= 0, tag + ' (' + phaseNote + '): số lá trên bàn âm ở Geisha ' + t);
      c[t] += G.board[p][t];
    }
  }
  if (G.pend) {
    const arr = G.pend.kind === 'gift' ? G.pend.cards : G.pend.groups[0].concat(G.pend.groups[1]);
    arr.forEach(add);
  }
  for (let t = 0; t < 7; t++) {
    assert.strictEqual(c[t], VAL[t], tag + ' (' + phaseNote + '): lệch tổng số lá Geisha ' + t + ' (' + c[t] + ' != ' + VAL[t] + ')');
  }
}

// Trọng tài độc lập tự tính lại số Geisha, điểm Hấp dẫn và người thắng (không gọi HK.tally / HK.winnerOf)
function refScore(favor, board) {
  const next = favor.slice();
  let tiesKept = 0, zeroTiesKept = 0, steals = 0;
  for (let i = 0; i < 7; i++) {
    const a = board[0][i], b = board[1][i], before = favor[i];
    if (a > b) next[i] = 0;
    else if (b > a) next[i] = 1;
    else if (before >= 0) {
      tiesKept++;
      if (a === 0 && b === 0) zeroTiesKept++;
    }
    if (before >= 0 && next[i] !== before) steals++;
  }
  const gc = [0, 0], ch = [0, 0];
  for (let i = 0; i < 7; i++) {
    if (next[i] >= 0) { gc[next[i]]++; ch[next[i]] += VAL[i]; }
  }
  const w0 = gc[0] >= 4 || ch[0] >= 11;
  const w1 = gc[1] >= 4 || ch[1] >= 11;
  let winner = -1, simultaneous = false;
  if (w0 && w1) {
    simultaneous = true;
    winner = ch[0] >= 11 ? 0 : 1;
  } else if (w0) winner = 0;
  else if (w1) winner = 1;
  return { next, gc, ch, winner, simultaneous, tiesKept, zeroTiesKept, steals };
}

function playMatch(seed, lvl0, lvl1) {
  const G = HK.newGame({ seed, level: lvl0 });
  let prevStarter = G.starter;
  let shadowFavor = [-1, -1, -1, -1, -1, -1, -1];
  let simWins = 0, tiesKept = 0, zeroTiesKept = 0, steals = 0, maxHardMs = 0;

  for (let r = 1; r <= 15; r++) {
    const tag = tagOf(seed, lvl0, lvl1, r);
    assert.strictEqual(G.round, r, tag + ': số vòng không khớp');
    if (r > 1) {
      assert.strictEqual(G.starter, 1 - prevStarter, tag + ': vòng sau không đảo người đi trước');
      prevStarter = G.starter;
    }
    assert.strictEqual(G.hands[0].length, 6, tag + ': đầu vòng người 0 không đủ 6 lá');
    assert.strictEqual(G.hands[1].length, 6, tag + ': đầu vòng người 1 không đủ 6 lá');
    assert.strictEqual(G.deck.length, 8, tag + ': đầu vòng chồng rút không đủ 8 lá');
    assert.ok(G.board[0].every((x) => x === 0) && G.board[1].every((x) => x === 0), tag + ': đầu vòng bàn vật phẩm chưa về 0');
    assert.deepStrictEqual(G.favor, shadowFavor, tag + ': dấu ủng hộ đầu vòng bị đổi sai');
    check21(G, tag, 'đầu vòng');

    // Trọng tài tự ghi sổ số lá trên bàn của riêng vòng này
    const shadowBoard = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
    const shadowSecret = [-1, -1];
    let steps = 0;
    while (G.phase === 'play') {
      assert.ok(++steps <= 40, tag + ': vòng bị lặp vô hạn quá 40 bước');
      if (G.step === 'draw') {
        const expCur = (G.starter + G.turns[0] + G.turns[1]) % 2;
        assert.strictEqual(G.cur, expCur, tag + ': sai thứ tự luân phiên lượt đi');
        assert.strictEqual(HK.draw(G), true, tag + ': không rút được bài');
        check21(G, tag, 'sau khi rút');
      } else if (G.step === 'act') {
        const p = G.cur;
        const lv = p === 0 ? lvl0 : lvl1;
        G.level = lv;
        const t0 = performance.now();
        const choice = HK.aiChoose(G, p);
        const dt = performance.now() - t0;
        if (lv === 'hard' && dt > maxHardMs) maxHardMs = dt;
        assert.ok(!G.used[p][choice.a], tag + ': máy dùng lại hành động ' + choice.a);
        const act = HK.toAct(choice);
        const types = act.cards.map((i) => G.hands[p][i]);
        const res = HK.act(G, act);
        assert.strictEqual(res.ok, true, tag + ': máy đi nước không hợp lệ (' + res.msg + ')');
        if (act.a === 0) shadowSecret[p] = types[0];
        check21(G, tag, 'sau hành động ' + act.a);
      } else if (G.step === 'respond') {
        const P = G.pend, by = P.by, q = 1 - by;
        G.level = q === 0 ? lvl0 : lvl1;
        const ch = HK.aiRespond(G, q);
        if (P.kind === 'gift') {
          shadowBoard[q][P.cards[ch]]++;
          P.cards.forEach((t, i) => { if (i !== ch) shadowBoard[by][t]++; });
        } else {
          P.groups[ch].forEach((t) => { shadowBoard[q][t]++; });
          P.groups[1 - ch].forEach((t) => { shadowBoard[by][t]++; });
        }
        const res = HK.respond(G, ch);
        assert.strictEqual(res.ok, true, tag + ': máy chọn quà không hợp lệ (' + res.msg + ')');
        check21(G, tag, 'sau khi chọn quà');
      }
    }

    // Hết vòng: đủ 4 lượt mỗi bên, sạch bài trên tay & chồng rút
    assert.deepStrictEqual(G.turns, [4, 4], tag + ': kết thúc vòng khi chưa đủ 4 lượt mỗi bên');
    assert.strictEqual(G.deck.length, 0, tag + ': hết vòng nhưng chồng rút vẫn còn lá');
    assert.strictEqual(G.hands[0].length, 0, tag + ': hết vòng nhưng người 0 còn bài trên tay');
    assert.strictEqual(G.hands[1].length, 0, tag + ': hết vòng nhưng người 1 còn bài trên tay');
    assert.ok(G.used[0].every(Boolean) && G.used[1].every(Boolean), tag + ': hết vòng nhưng chưa dùng đủ 4 hành động');
    check21(G, tag, 'cuối vòng');

    // Trọng tài cộng 2 lá Bí mật và tự chấm điểm lại toàn bộ
    for (let p = 0; p < 2; p++) if (shadowSecret[p] >= 0) shadowBoard[p][shadowSecret[p]]++;
    assert.deepStrictEqual(G.board, shadowBoard, tag + ': số lá cuối vòng lệch với sổ trọng tài');

    const ref = refScore(shadowFavor, shadowBoard);
    assert.deepStrictEqual(G.favor, ref.next, tag + ': dấu ủng hộ sau chấm điểm sai lệch');
    assert.deepStrictEqual(G.result.geishas, ref.gc, tag + ': số Geisha sau chấm điểm sai');
    assert.deepStrictEqual(G.result.charm, ref.ch, tag + ': điểm Hấp dẫn sau chấm điểm sai');
    assert.strictEqual(G.result.winner, ref.winner, tag + ': người thắng vòng tính sai');

    shadowFavor = ref.next;
    if (ref.simultaneous) simWins++;
    tiesKept += ref.tiesKept;
    zeroTiesKept += ref.zeroTiesKept;
    steals += ref.steals;

    if (ref.winner >= 0) {
      assert.strictEqual(G.phase, 'gameEnd', tag + ': đã đủ điều kiện thắng nhưng không sang gameEnd');
      assert.strictEqual(G.winner, ref.winner, tag + ': G.winner không khớp trọng tài');
      return { rounds: r, winner: ref.winner, simWins, tiesKept, zeroTiesKept, steals, maxHardMs };
    }
    assert.strictEqual(G.phase, 'roundEnd', tag + ': chưa ai thắng nhưng không ở trạng thái roundEnd');
    assert.strictEqual(HK.nextRound(G), true, tag + ': không chuyển được sang vòng tiếp theo');
  }
  assert.fail(tagOf(seed, lvl0, lvl1, 15) + ': ván đấu không kết thúc sau 15 vòng');
}

// Dựng nhanh thế lượt cuối (người 0 còn đúng hành động Bí mật với 1 lá) để kích hoạt chấm điểm chuẩn qua HK.act
function finishRoundWith(seed, roundNum, favorInit, board0, board1, sec0Card, sec1Card) {
  const G = HK.newGame({ seed, level: 'medium' });
  G.round = roundNum;
  G.favor = favorInit.slice();
  G.board = [board0.slice(), board1.slice()];
  G.secret = [-1, sec1Card];
  G.trade = [[0, 1], [2, 3]];
  G.used = [[false, true, true, true], [true, true, true, true]];
  G.turns = [3, 4];
  G.cur = 0;
  G.step = 'act';
  G.deck = [];
  G.hands = [[sec0Card], []];
  const r = HK.act(G, { a: 0, cards: [0] });
  assert.strictEqual(r.ok, true, tagOf(seed, 'medium', 'medium', roundNum) + ': không thể đánh lá Bí mật cuối vòng');
  return G;
}

/* ---------- G-S1: Giả lập đa vòng (300 trận mặc định, 1.000 trận khi SOAK=1) ---------- */
test('Phố Geisha G-S1: giả lập ' + (SOAK ? 1000 : 300) + ' trận đa vòng với trọng tài độc lập, bảo toàn 21 lá và 100% kết thúc', () => {
  const suites = SOAK
    ? [
      ['easy', 'easy', 300],
      ['medium', 'medium', 350],
      ['easy', 'medium', 150],
      ['medium', 'hard', 100],
      ['hard', 'hard', 100]
    ]
    : [
      ['easy', 'easy', 115],
      ['medium', 'medium', 115],
      ['easy', 'medium', 60],
      ['medium', 'hard', 6],
      ['hard', 'hard', 4]
    ];

  let idx = 0, totalMatches = 0, r3plus = 0, r4plus = 0, simWins = 0, tiesKept = 0, zeroTies = 0, steals = 0, maxHardMs = 0;
  for (const [a, b, n] of suites) {
    for (let i = 0; i < n; i++) {
      const seed = (++idx * 2654435761) >>> 0;
      const r = playMatch(seed, a, b);
      totalMatches++;
      if (r.rounds >= 3) r3plus++;
      if (r.rounds >= 4) r4plus++;
      simWins += r.simWins;
      tiesKept += r.tiesKept;
      zeroTies += r.zeroTiesKept;
      steals += r.steals;
      if (r.maxHardMs > maxHardMs) maxHardMs = r.maxHardMs;
      assert.ok(r.maxHardMs <= 2000, tagOf(seed, a, b, r.rounds) + ': máy Khó nghĩ quá 2 giây (' + r.maxHardMs.toFixed(0) + ' ms)');
    }
  }
  assert.ok(totalMatches >= (SOAK ? 1000 : 300), 'chưa chạy đủ số trận yêu cầu');
  assert.ok(r3plus > 10, 'phải gặp nhiều trận kéo dài từ vòng 3 trở lên (gặp ' + r3plus + ')');
  assert.ok(r4plus >= 1, 'phải gặp ít nhất 1 trận kéo dài tới vòng 4+ (gặp ' + r4plus + ')');
  assert.ok(simWins >= 5, 'phải gặp nhiều tình huống thắng đồng thời 11 điểm vs 4 Geisha (gặp ' + simWins + ')');
  assert.ok(tiesKept >= 50 && zeroTies >= 5 && steals >= 50, 'phải phủ đủ hòa giữ dấu, hòa 0-0 và cướp chủ');
});

/* ---------- G-S2: Các kịch bản ép góc chết Vòng 4–5 ---------- */
test('Phố Geisha G-S2: các thế góc chết vòng 4–5 (11 điểm thắng 4 Geisha, ngưỡng 10 điểm chưa thắng, hòa 0–0 giữ dấu, điểm không cộng dồn)', () => {
  // 1. Vòng 4 thắng đồng thời cả 2 chiều: 3 Geisha (12đ: 3+4+5) gặp 4 Geisha (9đ: 2+2+2+3) -> bên 12đ thắng
  const h1 = finishRoundWith(401, 4, [0, 0, 0, -1, 1, 1, -1], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1], 3, 6);
  assert.strictEqual(h1.phase, 'gameEnd', tagOf(401, 'medium', 'medium', 4) + ': phải kết thúc ván');
  assert.strictEqual(h1.winner, 1, tagOf(401, 'medium', 'medium', 4) + ': bên 12 điểm phải thắng bên 4 Geisha (9 điểm)');

  // 2. Vòng 5 cướp cô Anh 5đ + bốn ô hòa 0–0 giữ nguyên dấu cũ -> Bạn 12đ (3G) thắng Máy 4G (9đ)
  const h2 = finishRoundWith(402, 5, [1, 1, 1, 1, 0, 0, 1], [0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0, 1], 6, -1);
  assert.strictEqual(h2.phase, 'gameEnd', tagOf(402, 'medium', 'medium', 5) + ': phải kết thúc ván');
  assert.strictEqual(h2.winner, 0, tagOf(402, 'medium', 'medium', 5) + ': Bạn đạt 12 điểm phải thắng Máy có 4 Geisha (9 điểm)');
  assert.deepStrictEqual(h2.favor, [1, 1, 1, 1, 0, 0, 0], tagOf(402, 'medium', 'medium', 5) + ': bốn ô hòa 0–0 phải giữ nguyên chủ cũ');

  // 3. Ngưỡng sát: 11 điểm (3G: 2+4+5) thắng 10 điểm (4G: 2+2+3+3) ở cả hai vai
  const h3a = finishRoundWith(403, 4, [1, 1, 0, 1, 1, 0, -1], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], 6, -1);
  assert.strictEqual(h3a.winner, 0, tagOf(403, 'medium', 'medium', 4) + ': Bạn 11đ (3G) phải thắng Máy 10đ (4G)');
  const h3b = finishRoundWith(404, 4, [0, 0, 1, 0, 0, 1, -1], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1], 0, 6);
  assert.strictEqual(h3b.winner, 1, tagOf(404, 'medium', 'medium', 4) + ': Máy 11đ (3G) phải thắng Bạn 10đ (4G)');

  // 4. Đúng 4 Geisha (chỉ 9đ < 11đ) vẫn thắng khi đối thủ chưa đạt ngưỡng
  const h4 = finishRoundWith(405, 3, [0, 0, 0, -1, -1, 1, 1], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], 3, -1);
  assert.strictEqual(h4.phase, 'gameEnd', tagOf(405, 'medium', 'medium', 3) + ': đủ 4 Geisha phải thắng');
  assert.strictEqual(h4.winner, 0, tagOf(405, 'medium', 'medium', 3) + ': người đủ 4 Geisha (9đ) phải thắng');

  // 5. Chính xác 10 điểm (3G: 2+3+5 = 10đ) CHƯA ĐƯỢC THẮNG — bắt lỗi hạ ngưỡng 11 xuống 10
  const h5 = finishRoundWith(406, 3, [0, -1, -1, 0, -1, 1, -1], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0], 6, -1);
  assert.strictEqual(h5.phase, 'roundEnd', tagOf(406, 'medium', 'medium', 3) + ': mới 10 điểm (3 Geisha) không được thắng');
  assert.strictEqual(h5.winner, -1, tagOf(406, 'medium', 'medium', 3) + ': mới 10 điểm thì winner phải là -1');

  // 6. Không cộng dồn điểm qua vòng: đang có 9đ (4+5), vòng sau mất cô 4đ và thêm cô 2đ -> chỉ còn 7đ (chưa thắng)
  const h6 = finishRoundWith(407, 4, [-1, -1, -1, -1, -1, 0, 0], [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0], 0, -1);
  assert.strictEqual(h6.phase, 'roundEnd', tagOf(407, 'medium', 'medium', 4) + ': mất cô 4đ lấy cô 2đ chỉ còn 7đ, phải chơi tiếp');
  assert.strictEqual(h6.result.charm[0], 7, tagOf(407, 'medium', 'medium', 4) + ': điểm không được cộng dồn từ vòng trước');

  // 7. Hòa 1–1 trên ô đang thuộc Máy giữ nguyên cho Máy, và sang vòng sau dấu ủng hộ không bị xóa
  const h7 = finishRoundWith(408, 3, [-1, 1, -1, -1, -1, -1, 1], [0, 1, 0, 0, 0, 0, 1], [0, 1, 0, 0, 0, 0, 1], 0, -1);
  assert.strictEqual(h7.favor[1], 1, tagOf(408, 'medium', 'medium', 3) + ': hòa 1–1 phải giữ nguyên dấu của Máy ở Lan');
  assert.strictEqual(h7.favor[6], 1, tagOf(408, 'medium', 'medium', 3) + ': hòa 1–1 phải giữ nguyên dấu của Máy ở Anh');
  const prevFav = h7.favor.slice();
  assert.strictEqual(HK.nextRound(h7), true, tagOf(408, 'medium', 'medium', 3) + ': không sang được vòng 4');
  assert.deepStrictEqual(h7.favor, prevFav, tagOf(408, 'medium', 'medium', 4) + ': dấu ủng hộ bị xóa khi sang vòng mới');
});

/* ---------- G-S3: Chống gian lận AI (không nhìn lén bài ẩn) ---------- */
test('Phố Geisha G-S3: máy Trung bình và Khó không bao giờ nhìn lén bài trên tay, Bí mật, Đổi chác hay chồng rút', () => {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  let checked = 0;
  for (let k = 0; k < 30; k++) {
    const seed = 91000 + k * 13;
    const lv = k % 3 === 0 ? 'hard' : 'medium';
    const G = HK.newGame({ seed, level: lv });
    const steps = 1 + (k % 6);
    for (let s = 0; s < steps && G.phase === 'play'; s++) {
      if (G.step === 'draw') HK.draw(G);
      else if (G.step === 'act') HK.act(G, HK.toAct(HK.aiChoose(G, G.cur)));
      else if (G.step === 'respond') HK.respond(G, HK.aiRespond(G, 1 - G.pend.by));
    }
    if (G.phase !== 'play') continue;
    if (G.step === 'draw') HK.draw(G);

    const p = G.step === 'respond' ? 1 - G.pend.by : G.cur;
    const o = 1 - p;
    const g1 = clone(G), g2 = clone(G);
    // Xáo ngược toàn bộ tập lá ẩn đối với người chơi p (tay đối thủ, Bí mật/Đổi chác của đối thủ, lá bỏ úp, chồng rút)
    const hidden = g2.hands[o].concat(g2.secret[o] >= 0 ? [g2.secret[o]] : [], g2.trade[o], [g2.removed], g2.deck).reverse();
    let ptr = 0;
    g2.hands[o] = hidden.slice(ptr, ptr + g2.hands[o].length).sort(); ptr += g2.hands[o].length;
    if (g2.secret[o] >= 0) g2.secret[o] = hidden[ptr++];
    if (g2.trade[o].length) { g2.trade[o] = hidden.slice(ptr, ptr + g2.trade[o].length); ptr += g2.trade[o].length; }
    g2.removed = hidden[ptr++];
    g2.deck = hidden.slice(ptr);

    const tag = tagOf(seed, lv, lv, G.round);
    if (G.step === 'act') {
      assert.deepStrictEqual(HK.toAct(HK.aiChoose(g1, p)), HK.toAct(HK.aiChoose(g2, p)), tag + ': aiChoose đổi nước khi chỉ đổi bài ẩn');
    } else {
      assert.strictEqual(HK.aiRespond(g1, p), HK.aiRespond(g2, p), tag + ': aiRespond đổi lựa chọn khi chỉ đổi bài ẩn');
    }
    checked++;
  }
  assert.ok(checked >= 24, 'phải kiểm tra tối thiểu 24 thế trận chống nhìn lén (đã kiểm ' + checked + ')');
});

/* ---------- G-S4: Tương quan sức mạnh & hiệu năng máy ---------- */
test('Phố Geisha G-S4: máy Trung bình thắng áp đảo máy Dễ (>70%) và máy Khó nghĩ trong ngưỡng an toàn (<2s/nước)', () => {
  let medWin = 0;
  const N = 80;
  for (let i = 0; i < N; i++) {
    const seed = 700001 + i * 37;
    const r = playMatch(seed, 'easy', 'medium');
    if (r.winner === 1) medWin++;
  }
  const rate = medWin / N;
  assert.ok(rate > 0.7, 'máy Trung bình chỉ thắng máy Dễ ' + (rate * 100).toFixed(1) + '% (kỳ vọng >70%, seed gốc 700001)');

  // Kiểm riêng tốc độ máy Khó trên 6 trận (mỗi lượt < 2000ms)
  let worstMs = 0, worstSeed = 0, worstRound = 0;
  for (let i = 0; i < 6; i++) {
    const seed = 800001 + i * 97;
    const r = playMatch(seed, 'medium', 'hard');
    if (r.maxHardMs > worstMs) { worstMs = r.maxHardMs; worstSeed = seed; worstRound = r.rounds; }
  }
  assert.ok(worstMs <= 2000, tagOf(worstSeed, 'medium', 'hard', worstRound) + ': máy Khó nghĩ quá 2 giây (' + worstMs.toFixed(0) + ' ms)');
});
