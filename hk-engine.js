/* Phố Geisha: luật Hanamikoji (7 Geisha, 21 lá vật phẩm, 4 hành động: Bí mật, Đổi chác, Tặng quà, Thi đấu) và máy 3 mức độ. */
(function (g) {
  const HK = g.HK = {};
  const VAL = [2, 2, 2, 3, 3, 4, 5];
  HK.VAL = VAL;
  HK.ACTIONS = ['Bí mật', 'Đổi chác', 'Tặng quà', 'Thi đấu'];
  HK.NEED = [1, 2, 3, 4];
  const PN = ['Bạn', 'Máy'];

  function rnd(G) {
    G.seed = (G.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(G, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(G) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function say(G, p, msg) { G.log.push({ p: p, msg: msg }); if (G.log.length > 60) G.log.shift(); }
  function zeros() { return [0, 0, 0, 0, 0, 0, 0]; }

  HK.newGame = function (opts) {
    opts = opts || {};
    const G = { seed: (opts.seed != null ? opts.seed : (Math.random() * 4294967296) >>> 0) | 0, level: opts.level || 'medium', round: 0, starter: 0, phase: 'idle',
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
    say(G, -1, 'Vòng ' + G.round + ': ' + PN[G.cur] + ' đi trước.');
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
    if (!HK.canUse(G, p, a)) return { ok: false, msg: 'Không dùng được hành động này.' };
    const idx = (act.cards || []).slice();
    if (idx.length !== HK.NEED[a] || new Set(idx).size !== idx.length || idx.some(function (i) { return i < 0 || i >= G.hands[p].length; })) return { ok: false, msg: 'Chọn đúng ' + HK.NEED[a] + ' lá cho hành động này.' };
    const types = idx.map(function (i) { return G.hands[p][i]; });
    idx.slice().sort(function (x, y) { return y - x; }).forEach(function (i) { G.hands[p].splice(i, 1); });
    G.used[p][a] = true;
    if (a === 0) {
      G.secret[p] = types[0];
      G.ev.push({ t: 'secret', p: p, card: types[0] });
      say(G, p, PN[p] + ' úp 1 lá làm Bí mật.');
      finishTurn(G);
    } else if (a === 1) {
      G.trade[p] = types;
      G.ev.push({ t: 'trade', p: p, cards: types });
      say(G, p, PN[p] + ' đổi chác: úp bỏ 2 lá.');
      finishTurn(G);
    } else if (a === 2) {
      G.pend = { kind: 'gift', by: p, cards: types };
      G.step = 'respond';
      G.ev.push({ t: 'gift', p: p, cards: types });
      say(G, p, PN[p] + ' tặng quà: lật ngửa 3 lá cho ' + PN[1 - p].toLowerCase() + ' chọn.');
    } else {
      const gr = act.groups || [[0, 1], [2, 3]];
      const ok = gr.length === 2 && gr[0].length === 2 && gr[1].length === 2 && new Set(gr[0].concat(gr[1])).size === 4;
      if (!ok) { // hoàn tác
        types.forEach(function (t) { G.hands[p].push(t); }); G.hands[p].sort(); G.used[p][a] = false;
        return { ok: false, msg: 'Hãy chia 4 lá thành 2 cặp.' };
      }
      G.pend = { kind: 'comp', by: p, groups: [[types[gr[0][0]], types[gr[0][1]]], [types[gr[1][0]], types[gr[1][1]]]] };
      G.step = 'respond';
      G.ev.push({ t: 'comp', p: p, groups: G.pend.groups });
      say(G, p, PN[p] + ' thi đấu: chia 4 lá thành 2 cặp cho ' + PN[1 - p].toLowerCase() + ' chọn.');
    }
    return { ok: true };
  };
  HK.respond = function (G, choice) {
    if (G.phase !== 'play' || G.step !== 'respond' || !G.pend) return { ok: false, msg: 'Chưa cần chọn.' };
    const by = G.pend.by, q = 1 - by;
    if (G.pend.kind === 'gift') {
      if (!(choice >= 0 && choice < 3)) return { ok: false, msg: 'Chọn một trong 3 lá.' };
      const cs = G.pend.cards;
      G.board[q][cs[choice]]++;
      cs.forEach(function (t, i) { if (i !== choice) G.board[by][t]++; });
      G.ev.push({ t: 'giftTaken', by: by, q: q, choice: choice, cards: cs });
      say(G, q, PN[q] + ' nhận 1 lá, ' + PN[by].toLowerCase() + ' giữ 2 lá còn lại.');
    } else {
      if (!(choice === 0 || choice === 1)) return { ok: false, msg: 'Chọn một trong 2 cặp.' };
      const gr = G.pend.groups;
      gr[choice].forEach(function (t) { G.board[q][t]++; });
      gr[1 - choice].forEach(function (t) { G.board[by][t]++; });
      G.ev.push({ t: 'compTaken', by: by, q: q, choice: choice, groups: gr });
      say(G, q, PN[q] + ' chọn một cặp, ' + PN[by].toLowerCase() + ' nhận cặp còn lại.');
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
    if (w >= 0) { G.phase = 'gameEnd'; G.winner = w; say(G, -1, PN[w] + ' thắng ván đấu!'); }
    else { G.phase = 'roundEnd'; say(G, -1, 'Hết vòng ' + G.round + ', chưa ai đạt mục tiêu.'); }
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
    const o = 1 - p, c = [];
    for (let t = 0; t < 7; t++) c.push(VAL[t]);
    G.hands[p].forEach(function (t) { c[t]--; });
    if (G.secret[p] >= 0) c[G.secret[p]]--;
    G.trade[p].forEach(function (t) { c[t]--; });
    for (let t = 0; t < 7; t++) { c[t] -= G.board[0][t] + G.board[1][t]; }
    if (G.pend) { (G.pend.kind === 'gift' ? G.pend.cards : G.pend.groups[0].concat(G.pend.groups[1])).forEach(function (t) { if (G.pend.by !== p) c[t]--; }); }
    return c.map(function (x) { return Math.max(0, x); });
  }
  const sig = function (x) { return 1 / (1 + Math.exp(-x)); };
  // Giá trị thế trận theo góc nhìn p (càng cao càng tốt cho p)
  function evalFor(G, p, bMe, bOpp, handCnt, secretMe, extraHidden) {
    const o = 1 - p;
    const un = unseenOf(G, p);
    let U = 0;
    for (let t = 0; t < 7; t++) U += un[t];
    const deck = G.deck.length;
    const oppHand = G.hands[o].length + (G.pend && G.pend.by === p ? 0 : 0);
    const oppHidden = oppHand + (G.secret[o] >= 0 ? 1 : 0);
    const qOpp = U ? Math.min(1, (oppHidden + 0.5 * deck) / U) : 0;
    const qMe = U ? (0.5 * deck) / U : 0;
    let v = 0;
    for (let t = 0; t < 7; t++) {
      const mine = bMe[t] + (secretMe === t ? 1 : 0) + (extraHidden ? extraHidden[t] : 0) + 0.8 * handCnt[t] + 0.8 * un[t] * qMe;
      const theirs = bOpp[t] + 0.8 * un[t] * qOpp;
      const m = mine - theirs;
      const sp = Math.sqrt(0.7 + 0.3 * (handCnt[t] + un[t]));
      const pw = sig(1.6 * (m - 0.5) / sp), pl = sig(1.6 * (-m - 0.5) / sp);
      let pt = 1 - pw - pl;
      if (pt < 0) pt = 0;
      const f = G.favor[t];
      const mineP = pw + (f === p ? pt : 0), oppP = pl + (f === o ? pt : 0);
      v += (VAL[t] + 1.3) * (mineP - oppP);
    }
    return v;
  }
  function viewEval(G, p, opts) {
    opts = opts || {};
    const bMe = (opts.bMe || G.board[p]).slice(), bOpp = (opts.bOpp || G.board[1 - p]).slice();
    const h = opts.hand || G.hands[p];
    return evalFor(G, p, bMe, bOpp, counts(h), opts.secret != null ? opts.secret : G.secret[p], opts.extra);
  }
  function addTo(b, cards) { const c = b.slice(); cards.forEach(function (t) { c[t]++; }); return c; }
  function without(hand, idxs) { return hand.filter(function (_, i) { return idxs.indexOf(i) < 0; }); }

  // Người nhận chọn khi được Tặng quà / Thi đấu
  function respondScores(G, q) {
    const by = G.pend.by;
    const out = [];
    if (G.pend.kind === 'gift') {
      const cs = G.pend.cards;
      cs.forEach(function (t, i) {
        const mine = addTo(G.board[q], [t]), opp = addTo(G.board[by], cs.filter(function (_, j) { return j !== i; }));
        out.push(viewEval(G, q, { bMe: mine, bOpp: opp }));
      });
    } else {
      G.pend.groups.forEach(function (gr, i) {
        const mine = addTo(G.board[q], gr), opp = addTo(G.board[by], G.pend.groups[1 - i]);
        out.push(viewEval(G, q, { bMe: mine, bOpp: opp }));
      });
    }
    return out;
  }
  function chooseRespond(G, q, level) {
    const sc = respondScores(G, q);
    if (level === 'easy') return Math.floor(rnd(G) * sc.length);
    let b = 0;
    sc.forEach(function (s, i) { s += rnd(G) * (level === 'medium' ? 0.35 : 0.05); if (s > sc[b] + (b === i ? 0 : 0)) b = i; });
    let best = 0, bs = -1e9;
    sc.forEach(function (s, i) { const x = s + rnd(G) * (level === 'medium' ? 0.35 : 0.05); if (x > bs) { bs = x; best = i; } });
    return best;
  }
  HK.aiRespond = function (G, q) { return chooseRespond(G, q, G.level); };

  // Sinh các nước đi (đã đánh giá nhanh) cho người p
  function candidates(G, p, withScore) {
    const hand = G.hands[p], list = [];
    const n = hand.length;
    for (let a = 0; a < 4; a++) {
      if (!HK.canUse(G, p, a)) continue;
      if (a === 0) {
        const seen = {};
        for (let i = 0; i < n; i++) {
          if (seen[hand[i]]) continue; seen[hand[i]] = 1;
          const s = withScore ? viewEval(G, p, { hand: without(hand, [i]), secret: hand[i] }) + 0.45 : 0;
          list.push({ a: 0, cards: [i], s: s });
        }
      } else if (a === 1) {
        const seen = {};
        combos(n, 2).forEach(function (c) {
          const k = hand[c[0]] + ',' + hand[c[1]]; if (seen[k]) return; seen[k] = 1;
          const s = withScore ? viewEval(G, p, { hand: without(hand, c) }) - 0.6 : 0;
          list.push({ a: 1, cards: c, s: s });
        });
      } else if (a === 2) {
        const seen = {};
        combos(n, 3).forEach(function (c) {
          const ts = c.map(function (i) { return hand[i]; });
          const k = ts.slice().sort().join(','); if (seen[k]) return; seen[k] = 1;
          let s = 0;
          if (withScore) {
            const rest = without(hand, c);
            s = 1e9;
            ts.forEach(function (_, ch) {
              const opp = addTo(G.board[1 - p], [ts[ch]]), mine = addTo(G.board[p], ts.filter(function (_, j) { return j !== ch; }));
              const e = viewEval(G, p, { hand: rest, bMe: mine, bOpp: opp });
              if (e < s) s = e;
            });
          }
          list.push({ a: 2, cards: c, s: s });
        });
      } else {
        const seen = {};
        combos(n, 4).forEach(function (c) {
          const ts = c.map(function (i) { return hand[i]; });
          const splits = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
          splits.forEach(function (sp) {
            const A = [ts[sp[0][0]], ts[sp[0][1]]].sort().join(''), B = [ts[sp[1][0]], ts[sp[1][1]]].sort().join('');
            const k = [A, B].sort().join('|') + '#' + ts.slice().sort().join(''); if (seen[k]) return; seen[k] = 1;
            let s = 0;
            if (withScore) {
              const rest = without(hand, c);
              const gA = [ts[sp[0][0]], ts[sp[0][1]]], gB = [ts[sp[1][0]], ts[sp[1][1]]];
              const e1 = viewEval(G, p, { hand: rest, bMe: addTo(G.board[p], gA), bOpp: addTo(G.board[1 - p], gB) });
              const e2 = viewEval(G, p, { hand: rest, bMe: addTo(G.board[p], gB), bOpp: addTo(G.board[1 - p], gA) });
              s = Math.min(e1, e2);
            }
            list.push({ a: 3, cards: c, groups: sp, s: s });
          });
        });
      }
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
  // Chính sách nhanh dùng khi mô phỏng: chọn ngẫu nhiên hành động, lá theo quy tắc đơn giản
  function chooseQuick(G, p) {
    const avail = [];
    for (let a = 0; a < 4; a++) if (HK.canUse(G, p, a)) avail.push(a);
    const a = avail[Math.floor(rnd(G) * avail.length)];
    const hand = G.hands[p];
    const order = hand.map(function (t, i) { return i; }).sort(function (x, y) { return VAL[hand[y]] - VAL[hand[x]] || hand[y] - hand[x]; });
    if (a === 0) return { a: 0, cards: [order[0]] };
    if (a === 1) return { a: 1, cards: [order[order.length - 1], order[order.length - 2]] };
    if (a === 2) return { a: 2, cards: [order[0], order[Math.floor(order.length / 2)], order[order.length - 1]] };
    const k = order.length;
    return { a: 3, cards: [order[0], order[1], order[k - 1], order[k - 2]], groups: [[0, 3], [1, 2]] };
  }
  function simState(G, p, seed) {
    const o = 1 - p;
    const S = JSON.parse(JSON.stringify(G));
    S.seed = seed; S.log = []; S.ev = []; S.level = 'medium';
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
