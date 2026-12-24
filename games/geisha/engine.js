/* Phố Geisha: luật Hanamikoji (7 Geisha, 21 lá vật phẩm, 4 hành động: Bí mật, Đổi chác, Tặng quà, Thi đấu) và máy 3 mức độ. */
(function (g) {
  const tr = g.tr || function (s) { return s; }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const HK = g.HK = {};
  const VAL = [2, 2, 2, 3, 3, 4, 5];
  HK.VAL = VAL;
  HK.ACTIONS = [tr('Bí mật'), tr('Đổi chác'), tr('Tặng quà'), tr('Thi đấu')];
  HK.NEED = [1, 2, 3, 4];
  const PN = [tr('Bạn'), tr('Máy')];

  function rnd(G) {
    G.seed = (G.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(G, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(G) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function say(G, p, msg) { G.log.push({ p: p, msg: tr.log ? tr.log(msg) : msg }); if (G.log.length > 60) G.log.shift(); }
  function zeros() { return [0, 0, 0, 0, 0, 0, 0]; }

  HK.newGame = function (opts) {
    opts = opts || {};
    const cr = g.crypto && g.crypto.getRandomValues, seed = opts.seed != null ? opts.seed : cr ? g.crypto.getRandomValues(new Uint32Array(1))[0] : Math.random() * 4294967296;
    const G = { seed: seed | 0, level: opts.level || 'medium', round: 0, starter: 0, phase: 'idle',
      favor: [-1, -1, -1, -1, -1, -1, -1], log: [], ev: [], result: null, winner: -1,
      cur: 0, step: 'draw', deck: [], removed: -1, hands: [[], []], board: [zeros(), zeros()], secret: [-1, -1], trade: [[], []], used: [[false, false, false, false], [false, false, false, false]], turns: [0, 0], pend: null };
    G.starter = rnd(G) < 0.5 ? 0 : 1;
    HK.newRound(G);
    return G;
  };
  HK.newRound = function (G) {
    G.round++;
    const d = [];
    for (let t = 0; t < 7; t++) for (let k = 0; k < VAL[t]; k++) d.push(t);
    shuffle(G, d);
    G.removed = d.pop();
    G.hands = [d.splice(0, 6).sort(), d.splice(0, 6).sort()];
    G.deck = d;
    G.board = [zeros(), zeros()]; G.secret = [-1, -1]; G.trade = [[], []];
    G.used = [[false, false, false, false], [false, false, false, false]];
    G.turns = [0, 0]; G.pend = null; G.cur = G.starter; G.step = 'draw'; G.phase = 'play'; G.result = null; G.ev = [];
    say(G, -1, tr('Vòng ') + G.round + ': ' + PN[G.cur] + tr(' đi trước.'));
  };
  HK.draw = function (G) {
    if (G.phase !== 'play' || G.step !== 'draw') return false;
    const c = G.deck.pop();
    G.hands[G.cur].push(c);
    G.hands[G.cur].sort();
    G.step = 'act';
    G.ev.push({ t: 'draw', p: G.cur, card: c });
    return true;
  };

  // Nước đi hợp lệ: hành động còn dùng được và đủ lá trên tay
  HK.canUse = function (G, p, a) { return G.phase === 'play' && G.step === 'act' && G.cur === p && !G.used[p][a] && G.hands[p].length >= HK.NEED[a]; };

  /* act: { a: 0..3, cards: [chỉ số trong tay], groups: [[x,y],[z,w]] (chỉ số trong cards, cho Thi đấu) } */
  HK.act = function (G, act) {
    const p = G.cur, a = act.a;
    if (!HK.canUse(G, p, a)) return { ok: false, msg: tr('Không dùng được hành động này.') };
    const idx = (act.cards || []).slice();
    if (idx.length !== HK.NEED[a] || new Set(idx).size !== idx.length || idx.some(function (i) { return !Number.isInteger(i) || i < 0 || i >= G.hands[p].length; })) return { ok: false, msg: tr('Chọn đúng ') + HK.NEED[a] + tr(' lá cho hành động này.') };
    const types = idx.map(function (i) { return G.hands[p][i]; });
    idx.slice().sort(function (x, y) { return y - x; }).forEach(function (i) { G.hands[p].splice(i, 1); });
    G.used[p][a] = true;
    if (a === 0) {
      G.secret[p] = types[0];
      G.ev.push({ t: 'secret', p: p, card: types[0] });
      say(G, p, PN[p] + tr(' úp 1 lá làm Bí mật.'));
      finishTurn(G);
    } else if (a === 1) {
      G.trade[p] = types;
      G.ev.push({ t: 'trade', p: p, cards: types });
      say(G, p, PN[p] + tr(' đổi chác: úp bỏ 2 lá.'));
      finishTurn(G);
    } else if (a === 2) {
      G.pend = { kind: 'gift', by: p, cards: types };
      G.step = 'respond';
      G.ev.push({ t: 'gift', p: p, cards: types });
      say(G, p, PN[p] + tr(' tặng quà: lật ngửa 3 lá cho ') + PN[1 - p].toLowerCase() + tr(' chọn.'));
    } else {
      const gr = act.groups || [[0, 1], [2, 3]];
      const ok = gr.length === 2 && gr[0].length === 2 && gr[1].length === 2 && [0, 1, 2, 3].every(function (i) { return gr[0].concat(gr[1]).indexOf(i) >= 0; });
      if (!ok) { // hoàn tác
        types.forEach(function (t) { G.hands[p].push(t); }); G.hands[p].sort(); G.used[p][a] = false;
        return { ok: false, msg: tr('Hãy chia 4 lá thành 2 cặp.') };
      }
      G.pend = { kind: 'comp', by: p, groups: [[types[gr[0][0]], types[gr[0][1]]], [types[gr[1][0]], types[gr[1][1]]]] };
      G.step = 'respond';
      G.ev.push({ t: 'comp', p: p, groups: G.pend.groups });
      say(G, p, PN[p] + tr(' thi đấu: chia 4 lá thành 2 cặp cho ') + PN[1 - p].toLowerCase() + tr(' chọn.'));
    }
    return { ok: true };
  };
  HK.respond = function (G, choice) {
    if (G.phase !== 'play' || G.step !== 'respond' || !G.pend) return { ok: false, msg: tr('Chưa cần chọn.') };
    const by = G.pend.by, q = 1 - by;
    if (G.pend.kind === 'gift') {
      if (!(choice === 0 || choice === 1 || choice === 2)) return { ok: false, msg: tr('Chọn một trong 3 lá.') };
      const cs = G.pend.cards;
      G.board[q][cs[choice]]++;
      cs.forEach(function (t, i) { if (i !== choice) G.board[by][t]++; });
      G.ev.push({ t: 'giftTaken', by: by, q: q, choice: choice, cards: cs });
      say(G, q, PN[q] + tr(' nhận 1 lá, ') + PN[by].toLowerCase() + tr(' giữ 2 lá còn lại.'));
    } else {
      if (!(choice === 0 || choice === 1)) return { ok: false, msg: tr('Chọn một trong 2 cặp.') };
      const gr = G.pend.groups;
      gr[choice].forEach(function (t) { G.board[q][t]++; });
      gr[1 - choice].forEach(function (t) { G.board[by][t]++; });
      G.ev.push({ t: 'compTaken', by: by, q: q, choice: choice, groups: gr });
      say(G, q, PN[q] + tr(' chọn một cặp, ') + PN[by].toLowerCase() + tr(' nhận cặp còn lại.'));
    }
    G.pend = null;
    finishTurn(G);
    return { ok: true };
  };
  function finishTurn(G) {
    G.turns[G.cur]++;
    if (G.turns[0] >= 4 && G.turns[1] >= 4) return scoreRound(G);
    G.cur = 1 - G.cur; G.step = 'draw';
  }
  function tally(G) {
    const gc = [0, 0], ch = [0, 0];
    for (let i = 0; i < 7; i++) if (G.favor[i] >= 0) { gc[G.favor[i]]++; ch[G.favor[i]] += VAL[i]; }
    return { geishas: gc, charm: ch };
  }
  HK.tally = tally;
  function winnerOf(t) {
    const w = [t.geishas[0] >= 4 || t.charm[0] >= 11, t.geishas[1] >= 4 || t.charm[1] >= 11];
    if (w[0] && w[1]) return t.charm[0] >= 11 ? 0 : 1;
    return w[0] ? 0 : w[1] ? 1 : -1;
  }
  HK.winnerOf = winnerOf;
  function scoreRound(G) {
    const before = G.favor.slice();
    const secrets = G.secret.slice();
    for (let p = 0; p < 2; p++) if (G.secret[p] >= 0) G.board[p][G.secret[p]]++;
    const rows = [];
    for (let i = 0; i < 7; i++) {
      const a = G.board[0][i], b = G.board[1][i];
      if (a > b) G.favor[i] = 0; else if (b > a) G.favor[i] = 1;
      rows.push({ g: i, a: a, b: b, before: before[i], after: G.favor[i] });
    }
    const t = tally(G), w = winnerOf(t);
    G.result = { rows: rows, secrets: secrets, trade: [G.trade[0].slice(), G.trade[1].slice()], removed: G.removed, geishas: t.geishas, charm: t.charm, winner: w };
    G.ev.push({ t: 'score' });
    if (w >= 0) { G.phase = 'gameEnd'; G.winner = w; say(G, -1, PN[w] + tr(' thắng ván đấu!')); }
    else { G.phase = 'roundEnd'; say(G, -1, tr('Hết vòng ') + G.round + tr(', chưa ai đạt mục tiêu.')); }
  }
  HK.nextRound = function (G) {
    if (G.phase !== 'roundEnd') return false;
    G.starter = 1 - G.starter;
    HK.newRound(G);
    return true;
  };

  /* ---------- trí tuệ nhân tạo ---------- */
  function combos(n, k) {
    const out = [];
    (function rec(start, cur) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (let i = start; i < n; i++) { cur.push(i); rec(i + 1, cur); cur.pop(); }
    })(0, []);
    return out;
  }
  function counts(arr) { const c = zeros(); arr.forEach(function (t) { c[t]++; }); return c; }
  // Lá chưa biết theo góc nhìn của p: gồm bài trên tay đối thủ, Bí mật/Đổi chác của họ, lá bỏ đi và bộ bài
  function unseenOf(G, p) {
    const c = [];
    for (let t = 0; t < 7; t++) c.push(VAL[t]);
    G.hands[p].forEach(function (t) { c[t]--; });
    if (G.secret[p] >= 0) c[G.secret[p]]--;
    G.trade[p].forEach(function (t) { c[t]--; });
    for (let t = 0; t < 7; t++) { c[t] -= G.board[0][t] + G.board[1][t]; }
    if (G.pend) { (G.pend.kind === 'gift' ? G.pend.cards : G.pend.groups[0].concat(G.pend.groups[1])).forEach(function (t) { c[t]--; }); }
    return c.map(function (x) { return Math.max(0, x); });
  }
  const sig = function (x) { return 1 / (1 + Math.exp(-x)); };
  // Bàn cờ theo góc nhìn p: phần chung cho mọi nước đang xét, tính một lần
  let lensId = 0;
  function lens(G, p) {
    const un = unseenOf(G, p), deck = G.deck.length, oppHidden = G.hands[1 - p].length + (G.secret[1 - p] >= 0 ? 1 : 0);
    let U = 0;
    for (let t = 0; t < 7; t++) U += un[t];
    return { id: ++lensId, p: p, favor: G.favor, un: un, qOpp: U ? Math.min(1, (oppHidden + 0.5 * deck) / U) : 0, qMe: U ? (0.5 * deck) / U : 0 };
  }
  // Điểm của Geisha t khi mình có a lá, đối thủ có b lá trước mặt cô ấy và trên tay mình còn h lá
  function worth(L, t, a, b, h) {
    const mine = a + 0.8 * h + 0.8 * L.un[t] * L.qMe, theirs = b + 0.8 * L.un[t] * L.qOpp, m = mine - theirs;
    const sp = Math.sqrt(0.7 + 0.3 * (h + L.un[t]));
    const pw = sig(1.6 * (m - 0.5) / sp), pl = sig(1.6 * (-m - 0.5) / sp), pt = Math.max(0, 1 - pw - pl), f = L.favor[t];
    return (VAL[t] + 1.3) * ((pw + (f === L.p ? pt : 0)) - (pl + (f === 1 - L.p ? pt : 0)));
  }
  // Giá trị thế trận (càng cao càng tốt cho p). Hàng trăm nước chỉ khác nhau vài ô, nên điểm từng Geisha được nhớ lại (mỗi số lá đều dưới 8)
  const memo = new Float64Array(7 * 512), mark = new Int32Array(7 * 512);
  function view(L, me, opp, hand, secret) {
    let v = 0;
    for (let t = 0; t < 7; t++) {
      const a = me[t] + (secret === t ? 1 : 0), k = t * 512 + a * 64 + opp[t] * 8 + hand[t];
      if (mark[k] !== L.id) { mark[k] = L.id; memo[k] = worth(L, t, a, opp[t], hand[t]); }
      v += memo[k];
    }
    return v;
  }
  function addTo(b, cards) { const c = b.slice(); cards.forEach(function (t) { c[t]++; }); return c; }
  function less(b, cards) { const c = b.slice(); cards.forEach(function (t) { c[t]--; }); return c; }
  // Mã của một nhóm lá, không kể thứ tự
  function bag(cards) { return cards.reduce(function (s, t) { return s + (1 << (3 * t)); }, 0); }

  // Người nhận chọn khi được Tặng quà / Thi đấu
  function respondScores(G, q) {
    const by = G.pend.by, L = lens(G, q), hand = counts(G.hands[q]);
    const score = function (mine, theirs) { return view(L, addTo(G.board[q], mine), addTo(G.board[by], theirs), hand, G.secret[q]); };
    if (G.pend.kind === 'gift') {
      const cs = G.pend.cards;
      return cs.map(function (t, i) { return score([t], cs.filter(function (_, j) { return j !== i; })); });
    }
    return G.pend.groups.map(function (gr, i) { return score(gr, G.pend.groups[1 - i]); });
  }
  function chooseRespond(G, q, level) {
    const sc = respondScores(G, q);
    if (level === 'easy') return Math.floor(rnd(G) * sc.length);
    let best = 0, bs = -1e9;
    sc.forEach(function (s, i) { const x = s + rnd(G) * (level === 'medium' ? 0.35 : 0.05); if (x > bs) { bs = x; best = i; } });
    return best;
  }
  HK.aiRespond = function (G, q) { return chooseRespond(G, q, G.level); };

  // Sinh các nước đi (đã đánh giá nhanh) cho người p. Hai nước đánh ra cùng những lá thì chỉ giữ một
  const SPLITS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  function candidates(G, p, withScore) {
    const hand = G.hands[p], n = hand.length, list = [], L = lens(G, p), H = counts(hand), B = G.board[p], O = G.board[1 - p];
    const pick = function (c) { return c.map(function (i) { return hand[i]; }); };
    const fresh = function (seen, k) { return !seen.has(k) && !!seen.add(k); };
    const score = function (rest, mine, theirs, secret) { return view(L, mine.length ? addTo(B, mine) : B, theirs.length ? addTo(O, theirs) : O, rest, secret == null ? G.secret[p] : secret); };
    for (let a = 0; a < 4; a++) {
      if (!HK.canUse(G, p, a)) continue;
      const seen = new Set();
      combos(n, HK.NEED[a]).forEach(function (c) {
        const ts = pick(c);
        if (a < 3 && !fresh(seen, bag(ts))) return;
        const rest = withScore ? less(H, ts) : null;
        if (a === 0) list.push({ a: 0, cards: c, s: withScore ? score(rest, [], [], ts[0]) + 0.45 : 0 });
        else if (a === 1) list.push({ a: 1, cards: c, s: withScore ? score(rest, [], []) - 0.6 : 0 });
        else if (a === 2) {
          // đối thủ lấy lá có lợi nhất cho họ
          const s = withScore ? Math.min.apply(null, ts.map(function (t, k) { return score(rest, ts.filter(function (_, j) { return j !== k; }), [t]); })) : 0;
          list.push({ a: 2, cards: c, s: s });
        } else {
          SPLITS.forEach(function (sp) {
            const A = [ts[sp[0][0]], ts[sp[0][1]]], C = [ts[sp[1][0]], ts[sp[1][1]]], x = bag(A), y = bag(C);
            if (!fresh(seen, Math.min(x, y) * 2097152 + Math.max(x, y))) return;
            list.push({ a: 3, cards: c, groups: sp, s: withScore ? Math.min(score(rest, A, C), score(rest, C, A)) : 0 });
          });
        }
      });
    }
    return list;
  }
  HK.candidates = candidates;

  function chooseEasy(G, p) {
    const cand = candidates(G, p, false);
    return cand[Math.floor(rnd(G) * cand.length)];
  }
  function chooseMedium(G, p, noise) {
    const cand = candidates(G, p, true);
    const bias = [0.5, -0.5, 0.4, 0.2];
    let best = cand[0], bs = -1e18;
    cand.forEach(function (c) { const s = c.s + bias[c.a] + rnd(G) * noise; if (s > bs) { bs = s; best = c; } });
    return best;
  }
  const dup = function (a) { return a.slice(); };
  function simState(G, p, seed) {
    const o = 1 - p;
    // chép tay các mảng mà lúc chơi thử có sửa: nhanh hơn chép qua JSON nhiều lần
    const S = Object.assign({}, G, { seed: seed, log: [], ev: [], level: 'medium', result: null, favor: dup(G.favor), hands: G.hands.map(dup), board: G.board.map(dup), secret: dup(G.secret), trade: G.trade.map(dup), used: G.used.map(dup), turns: dup(G.turns) });
    const un = unseenOf(G, p), pool = [];
    for (let t = 0; t < 7; t++) for (let k = 0; k < un[t]; k++) pool.push(t);
    shuffle(S, pool);
    S.hands[o] = pool.splice(0, G.hands[o].length);
    if (G.secret[o] >= 0) S.secret[o] = pool.pop();
    if (G.trade[o].length) S.trade[o] = pool.splice(0, G.trade[o].length);
    S.removed = pool.pop();
    S.deck = pool;
    return S;
  }
  function roundValue(S, p) {
    if (S.phase === 'play') return 0;
    if (S.phase === 'gameEnd') return S.winner === p ? 60 : -60;
    let v = 0;
    for (let t = 0; t < 7; t++) { const f = S.favor[t]; if (f === p) v += VAL[t] + 1.3; else if (f === 1 - p) v -= VAL[t] + 1.3; }
    return v;
  }
  function playOut(S, p, cand) {
    HK.act(S, cand.a === 3 ? { a: 3, cards: cand.cards, groups: cand.groups } : { a: cand.a, cards: cand.cards });
    let guard = 0;
    while (S.phase === 'play' && guard++ < 30) {
      if (S.step === 'respond') { HK.respond(S, chooseRespond(S, 1 - S.pend.by, 'medium')); continue; }
      if (S.step === 'draw') { HK.draw(S); continue; }
      const q = S.cur, c = chooseMedium(S, q, 1.0);
      HK.act(S, HK.toAct(c));
    }
    return roundValue(S, p);
  }
  function chooseHard(G, p) {
    const cand = candidates(G, p, true);
    const bias = [0.5, -0.5, 0.4, 0.2];
    cand.forEach(function (c) { c.s += bias[c.a]; });
    // giữ lại các nước tốt nhất của mỗi hành động
    const top = [];
    for (let a = 0; a < 4; a++) {
      cand.filter(function (c) { return c.a === a; }).sort(function (x, y) { return y.s - x.s; }).slice(0, HK.HARD_TOP || 3).forEach(function (c) { top.push(c); });
    }
    if (top.length === 1) return top[0];
    const N = HK.HARD_N || 24;
    let best = top[0], bs = -1e18;
    top.forEach(function (c) {
      let tot = 0;
      for (let i = 0; i < N; i++) {
        const S = simState(G, p, (G.seed ^ (i * 104729 + 7)) | 0);
        tot += playOut(S, p, c);
      }
      const s = tot / N + c.s * 0.6;
      if (s > bs) { bs = s; best = c; }
    });
    return best;
  }
  HK.aiChoose = function (G, p) {
    if (G.level === 'easy') return chooseEasy(G, p);
    if (G.level === 'hard') return chooseHard(G, p);
    return chooseMedium(G, p, 0.5);
  };
  HK.toAct = function (c) { return c.a === 3 ? { a: 3, cards: c.cards, groups: c.groups } : { a: c.a, cards: c.cards }; };
})(typeof window !== 'undefined' ? window : globalThis);
