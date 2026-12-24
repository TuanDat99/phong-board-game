/* Thư Tình Hoàng Cung: luật Love Letter bản 16 lá cho 2–4 người (người chơi là số 0) và máy 3 mức độ. Trạng thái G là JSON thuần.
   2 người: bỏ 1 lá úp và 3 lá ngửa, cần 7 tim. 3 người: 5 tim. 4 người: 4 tim. */
(function (g) {
  const tr = g.tr || function (s) { return s; }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const LL = g.LL = {};
  const COUNTS = { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1 };
  LL.COUNTS = COUNTS;
  LL.NAMES = { 1: tr('Cận vệ'), 2: tr('Mục sư'), 3: tr('Nam tước'), 4: tr('Cô hầu'), 5: tr('Hoàng tử'), 6: tr('Nhà vua'), 7: tr('Nữ bá tước'), 8: tr('Công chúa') };
  LL.GOAL = { 2: 7, 3: 5, 4: 4 };
  LL.players = function (n) { return n === 2 ? [tr('Bạn'), tr('Máy')] : [tr('Bạn'), tr('Máy 1'), tr('Máy 2'), tr('Máy 3')].slice(0, n); };

  function rnd(G) {
    G.seed = (G.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(G, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(G) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fullDeck() { const d = []; for (let v = 1; v <= 8; v++) for (let k = 0; k < COUNTS[v]; k++) d.push(v); return d; }
  function say(G, p, msg) { G.log.push({ p: p, msg: tr.log ? tr.log(msg) : msg }); if (G.log.length > 60) G.log.shift(); }
  const each = function (n, f) { const a = []; for (let i = 0; i < n; i++) a.push(f(i)); return a; };
  const nameOf = function (G, p) { return G.names[p]; };

  LL.newGame = function (opts) {
    opts = opts || {};
    const n = opts.n || 2;
    const G = { seed: (opts.seed != null ? opts.seed : (Math.random() * 4294967296) >>> 0) | 0, level: opts.level || 'medium', n: n, goal: LL.GOAL[n], names: LL.players(n),
      tokens: each(n, function () { return 0; }), round: 0, starter: 0, phase: 'idle', log: [], ev: [], cur: 0, drawn: false, result: null, winner: -1 };
    G.starter = Math.floor(rnd(G) * n);
    LL.newRound(G);
    return G;
  };
  LL.newRound = function (G) {
    const n = G.n;
    G.round++;
    const d = shuffle(G, fullDeck());
    G.removed = d.pop();
    G.faceUp = n === 2 ? [d.pop(), d.pop(), d.pop()] : [];
    G.hands = each(n, function () { return [d.pop()]; });
    G.deck = d;
    G.discards = each(n, function () { return []; }); G.protect = each(n, function () { return false; }); G.out = each(n, function () { return false; });
    G.know = each(n, function () { return each(n, function () { return null; }); });
    G.cur = G.starter; G.drawn = false; G.phase = 'play'; G.result = null; G.ev = [];
    say(G, -1, tr('Vòng ') + G.round + ': ' + nameOf(G, G.cur) + tr(' đi trước.'));
  };
  LL.beginTurn = function (G) {
    if (G.phase !== 'play' || G.drawn) return false;
    const p = G.cur;
    G.protect[p] = false;
    G.hands[p].push(G.deck.pop());
    G.drawn = true;
    return true;
  };

  // Những đối thủ còn trong vòng và không được Cô hầu bảo vệ
  LL.targets = function (G, p) { const a = []; for (let q = 0; q < G.n; q++) if (q !== p && !G.out[q] && !G.protect[q]) a.push(q); return a; };
  LL.mustCountess = function (G, p) {
    const h = G.hands[p];
    return h.indexOf(7) >= 0 && (h.indexOf(5) >= 0 || h.indexOf(6) >= 0);
  };
  // Mọi nước đi hợp lệ theo vị trí lá trên tay: cầm 2 lá giống nhau thì đánh lá nào cũng được
  LL.legalPlays = function (G, p) {
    const h = G.hands[p], others = LL.targets(G, p), res = [];
    const must = LL.mustCountess(G, p);
    const add = function (pl) { res.push(pl); };
    for (let i = 0; i < h.length; i++) {
      const c = h[i];
      if (must && c !== 7) continue;
      if (c === 1) {
        if (others.length) others.forEach(function (o) { for (let v = 2; v <= 8; v++) add({ i: i, target: o, guess: v }); });
        else add({ i: i, none: true });
      } else if (c === 2 || c === 3 || c === 6) {
        if (others.length) others.forEach(function (o) { add({ i: i, target: o }); });
        else add({ i: i, none: true });
      } else if (c === 5) {
        add({ i: i, target: p });
        others.forEach(function (o) { add({ i: i, target: o }); });
      } else add({ i: i });
    }
    return res;
  };

  // Cho AI: 2 lá giống nhau thì chỉ xét một lá, khỏi tính trùng
  function distinctPlays(G, p) {
    const h = G.hands[p], legal = LL.legalPlays(G, p);
    return h[0] === h[1] ? legal.filter(function (x) { return x.i === 0; }) : legal;
  }

  function knockOut(G, p, why) {
    G.out[p] = true;
    const left = G.hands[p].splice(0);
    left.forEach(function (c) { G.discards[p].push(c); });
    G.ev.push({ t: 'out', p: p, cards: left, why: why });
    say(G, p, nameOf(G, p) + tr(' bị loại khỏi vòng này.'));
  }
  LL.play = function (G, pl) {
    const p = G.cur, h = G.hands[p];
    if (G.phase !== 'play' || !G.drawn) return { ok: false, msg: tr('Chưa đến lúc đánh bài.') };
    const legal = LL.legalPlays(G, p).filter(function (x) { return x.i === pl.i && (x.target == null ? pl.target == null : x.target === pl.target) && (x.guess || 0) === (pl.guess || 0); });
    if (!legal.length) return { ok: false, msg: LL.mustCountess(G, p) ? tr('Bạn cầm Nữ bá tước cùng Nhà vua hoặc Hoàng tử nên phải đánh Nữ bá tước.') : tr('Nước đi không hợp lệ.') };
    const c = h.splice(pl.i, 1)[0], N = LL.NAMES, me = nameOf(G, p);
    G.discards[p].push(c);
    G.ev.push({ t: 'play', p: p, card: c, target: pl.target });
    // ai từng biết lá này nằm trong tay p thì giờ không còn chắc nữa
    for (let q = 0; q < G.n; q++) if (G.know[q][p] === c) G.know[q][p] = null;
    const t = pl.target;
    if ((c === 1 || c === 2 || c === 3 || c === 6) && t == null) {
      G.ev.push({ t: 'noeffect', p: p, card: c });
      say(G, p, me + tr(' đánh ') + N[c] + tr(' nhưng không còn ai nhắm được (đang được bảo vệ).'));
    } else if (c === 1) {
      const hit = G.hands[t][0] === pl.guess;
      G.ev.push({ t: 'guard', p: p, target: t, guess: pl.guess, hit: hit });
      say(G, p, me + tr(' đánh Cận vệ, đoán ') + nameOf(G, t) + tr(' cầm ') + N[pl.guess] + (hit ? tr(' và đoán trúng!') : tr(' nhưng sai.')));
      if (hit) knockOut(G, t, 'guard');
    } else if (c === 2) {
      const seen = G.hands[t][0];
      G.know[p][t] = seen;
      G.ev.push({ t: 'priest', p: p, target: t, seen: seen });
      say(G, p, me + tr(' đánh Mục sư và xem bài của ') + nameOf(G, t) + '.');
    } else if (c === 3) {
      const a = h[0], b = G.hands[t][0];
      const loser = a < b ? p : b < a ? t : -1;
      G.ev.push({ t: 'baron', p: p, target: t, mine: a, theirs: b, loser: loser });
      say(G, p, me + tr(' đánh Nam tước, so bài với ') + nameOf(G, t) + (loser < 0 ? tr(': hòa.') : ': ' + nameOf(G, loser) + tr(' thấp hơn.')));
      if (loser < 0) { G.know[p][t] = b; G.know[t][p] = a; } else knockOut(G, loser, 'baron');
    } else if (c === 4) {
      G.protect[p] = true;
      G.ev.push({ t: 'handmaid', p: p });
      say(G, p, me + tr(' đánh Cô hầu, được bảo vệ đến lượt sau.'));
    } else if (c === 5) {
      const old = G.hands[t].splice(0)[0];
      G.discards[t].push(old);
      for (let q = 0; q < G.n; q++) G.know[q][t] = null;
      G.ev.push({ t: 'prince', p: p, target: t, discarded: old });
      say(G, p, me + tr(' đánh Hoàng tử') + (t === p ? tr(' lên chính mình') : '') + ': ' + nameOf(G, t) + tr(' bỏ ') + N[old] + '.');
      if (old === 8) { G.out[t] = true; G.ev.push({ t: 'out', p: t, cards: [], why: 'princess' }); }
      else {
        const fromRem = !G.deck.length;
        const nc = fromRem ? G.removed : G.deck.pop();
        if (fromRem) G.removed = 0;
        G.hands[t].push(nc);
        G.ev.push({ t: 'redraw', p: t, card: nc, fromRemoved: fromRem });
      }
    } else if (c === 6) {
      const mine = h[0], theirs = G.hands[t][0];
      G.hands[p] = [theirs]; G.hands[t] = [mine];
      for (let q = 0; q < G.n; q++) { if (q !== p && q !== t) { const x = G.know[q][p]; G.know[q][p] = G.know[q][t]; G.know[q][t] = x; } }
      G.know[p][t] = mine; G.know[t][p] = theirs;
      G.ev.push({ t: 'king', p: p, target: t });
      say(G, p, me + tr(' đánh Nhà vua và đổi bài với ') + nameOf(G, t) + '.');
    } else if (c === 7) {
      G.ev.push({ t: 'countess', p: p });
      say(G, p, me + tr(' đánh Nữ bá tước (không có hiệu ứng).'));
    } else if (c === 8) {
      G.ev.push({ t: 'princess', p: p });
      say(G, p, me + tr(' bỏ Công chúa và bị loại!'));
      knockOut(G, p, 'princess');
    }
    endTurn(G);
    return { ok: true };
  };

  const sum = function (a) { return a.reduce(function (s, x) { return s + x; }, 0); };
  function endTurn(G) {
    G.drawn = false;
    const alive = [];
    for (let q = 0; q < G.n; q++) if (!G.out[q]) alive.push(q);
    let winners = null, reason = '';
    if (alive.length === 1) { winners = alive; reason = 'out'; }
    else if (!G.deck.length) {
      const top = Math.max.apply(null, alive.map(function (q) { return G.hands[q][0]; }));
      winners = alive.filter(function (q) { return G.hands[q][0] === top; });
      reason = 'showdown';
      if (winners.length > 1) {
        const best = Math.max.apply(null, winners.map(function (q) { return sum(G.discards[q]); }));
        winners = winners.filter(function (q) { return sum(G.discards[q]) === best; });
        reason = 'discards';
      }
    }
    if (!winners) {
      let q = G.cur;
      do { q = (q + 1) % G.n; } while (G.out[q]);
      G.cur = q;
      return;
    }
    winners.forEach(function (w) { G.tokens[w]++; });
    G.result = { winners: winners, reason: reason, hands: G.hands.map(function (h) { return h.slice(); }), removed: G.removed || 0 };
    G.phase = 'roundEnd';
    say(G, -1, winners.length > 1 ? tr('Vòng ') + G.round + tr(' hòa, ') + winners.map(function (w) { return G.names[w]; }).join(tr(' và ')) + tr(' cùng nhận tim.') : nameOf(G, winners[0]) + tr(' thắng vòng ') + G.round + '.');
    const max = Math.max.apply(null, G.tokens);
    if (max >= G.goal) {
      // nhiều người cùng đủ tim trong một vòng hòa thì cùng thắng
      const lead = []; for (let q = 0; q < G.n; q++) if (G.tokens[q] === max) lead.push(q);
      G.phase = 'gameEnd'; G.winners = lead; G.winner = lead[0];
    }
  }
  LL.nextRound = function (G) {
    if (G.phase !== 'roundEnd') return false;
    const w = G.result.winners;
    G.starter = w[Math.floor(rnd(G) * w.length)];
    LL.newRound(G);
    return true;
  };

  /* ---------- trí tuệ nhân tạo (chỉ dùng thông tin mà người chơi p được biết) ---------- */
  const ALL = each(9, function (v) { return COUNTS[v] || 0; });
  function unseen(G, p) {
    const c = ALL.slice();
    const use = function (v) { if (c[v] > 0) c[v]--; };
    G.hands[p].forEach(use);
    G.discards.forEach(function (d) { d.forEach(use); });
    G.faceUp.forEach(use);
    return c;
  }
  // Như unseen nhưng bỏ thêm các lá p đã biết chắc đang nằm trong tay người khác (trừ người q đang được đoán)
  function unseenExcept(G, p, q) {
    const c = unseen(G, p);
    for (let r = 0; r < G.n; r++) {
      const k = G.know[p][r];
      if (r !== p && r !== q && !G.out[r] && k != null && c[k] > 0) c[k]--;
    }
    return c;
  }
  function distOf(G, p, q) {
    const d = [0, 0, 0, 0, 0, 0, 0, 0, 0], k = G.know[p][q];
    if (k != null) { d[k] = 1; return d; }
    const c = unseenExcept(G, p, q);
    let tot = 0;
    for (let v = 1; v <= 8; v++) tot += c[v];
    if (!tot) { d[1] = 1; return d; }
    for (let v = 1; v <= 8; v++) d[v] = c[v] / tot;
    return d;
  }
  function expectedDraw(G, p) {
    const c = unseenExcept(G, p, -1);
    let tot = 0, s = 0;
    for (let v = 1; v <= 8; v++) { tot += c[v]; s += c[v] * v; }
    return tot ? s / tot : 3;
  }
  // dist: bảng đoán bài từng người, dùng chung cho mọi nước đang xét trong cùng một lượt
  function scoreMedium(G, p, pl, dist) {
    const h = G.hands[p], c = h[pl.i], keep = h[1 - pl.i];
    const q = pl.target, other = q != null && q !== p, D = other ? dist[q] || (dist[q] = distOf(G, p, q)) : null;
    const late = G.deck.length <= G.n;
    let s = keep * (late ? 1.6 : 0.55);
    const lead = other ? G.tokens[q] * 0.25 : 0;
    if (c === 1) {
      if (!other) return s + 0.5;
      s += 11 * D[pl.guess] + 0.4 + lead;
      if (D[pl.guess] >= 0.99) s += 100;
    } else if (c === 2) {
      s += other ? (G.know[p][q] != null ? 0.2 : 3.2 + lead) : 0.3;
    } else if (c === 3) {
      if (!other) return s + 0.2;
      let w = 0, l = 0;
      for (let v = 1; v <= 8; v++) { if (keep > v) w += D[v]; else if (keep < v) l += D[v]; }
      s += 40 * (w - l) + (G.know[p][q] != null && keep > G.know[p][q] ? 60 : 0) + lead;
    } else if (c === 4) {
      s += 3.2 + (keep >= 6 ? 2.5 : 0) + (keep === 8 ? 4 : 0);
    } else if (c === 5) {
      if (other) {
        s += 80 * D[8] + 1.5 + lead;
        if (G.know[p][q] != null && G.know[p][q] >= 6) s += 3;
      } else {
        if (keep === 8) return -500;
        s += 0.9 * (expectedDraw(G, p) - keep) - 1.2;
        s -= keep * (late ? 0.4 : 0.1);
      }
    } else if (c === 6) {
      if (!other) return s + 0.2;
      let est = 0;
      for (let v = 1; v <= 8; v++) est += D[v] * v;
      s = (late ? 1.6 : 0.55) * est + (est - keep) * 1.2 - (keep === 8 ? 40 : 0) + 0.5 + lead;
      if (keep > est) s -= 6;
    } else if (c === 7) {
      s += 2.8 + (keep === 8 ? 2 : 0);
    } else if (c === 8) {
      return -1000;
    }
    return s;
  }
  function pickMax(G, items, scoreFn, noise) {
    let best = null, bs = -1e18;
    items.forEach(function (it) {
      const s = scoreFn(it) + (noise ? rnd(G) * noise : 0);
      if (s > bs) { bs = s; best = it; }
    });
    return best;
  }
  function chooseEasy(G, p) {
    const legal = distinctPlays(G, p);
    const safe = legal.filter(function (x) { return G.hands[p][x.i] !== 8; });
    const pool = safe.length ? safe : legal;
    return pool[Math.floor(rnd(G) * pool.length)];
  }
  function chooseMedium(G, p, noise) {
    const dist = [];
    return pickMax(G, distinctPlays(G, p), function (pl) { return scoreMedium(G, p, pl, dist); }, noise == null ? 0.6 : noise);
  }
  // Mức Khó: xáo ngẫu nhiên các lá chưa biết nhiều lần rồi chơi thử đến hết vòng
  const dup = function (a) { return a.slice(); };
  function cloneSim(G, p, seed) {
    // chép tay các mảng mà lúc chơi thử có sửa: nhanh hơn chép qua JSON nhiều lần, mỗi nước chép khoảng 900 bản
    const S = Object.assign({}, G, { log: [], ev: [], seed: seed, level: 'medium', result: null, winner: -1, goal: 99, hands: G.hands.map(dup), discards: G.discards.map(dup), know: G.know.map(dup), tokens: dup(G.tokens), protect: dup(G.protect), out: dup(G.out) });
    const pool = [], c = unseen(G, p);
    for (let v = 1; v <= 8; v++) for (let k = 0; k < c[v]; k++) pool.push(v);
    shuffle(S, pool);
    for (let q = 0; q < G.n; q++) {
      if (q === p || G.out[q]) continue;
      const k = G.know[p][q];
      if (k != null) { S.hands[q] = [k]; const ix = pool.indexOf(k); if (ix >= 0) pool.splice(ix, 1); }
    }
    for (let q = 0; q < G.n; q++) if (q !== p && !G.out[q] && G.know[p][q] == null) S.hands[q] = [pool.pop()];
    S.removed = G.removed ? pool.pop() : 0;
    S.deck = pool;
    // trong thế giới giả định, bài của người khác đã bị chia lại: điều họ "biết" về nhau không còn đúng.
    // Chỉ giữ điều họ biết về tay p (p không đổi bài trong mô phỏng nên vẫn đúng).
    for (let q = 0; q < G.n; q++) if (q !== p) for (let r = 0; r < G.n; r++) if (r !== p) S.know[q][r] = null;
    return S;
  }
  function rollout(S, p, first) {
    LL.play(S, first);
    let guard = 0;
    while (S.phase === 'play' && guard++ < 40) {
      LL.beginTurn(S);
      LL.play(S, chooseMedium(S, S.cur, 1.2));
    }
    if (S.phase === 'play') return 0;
    const w = S.result.winners;
    return w.indexOf(p) >= 0 ? 1 / w.length : 0;
  }
  function chooseHard(G, p) {
    const legal = distinctPlays(G, p);
    if (legal.length === 1) return legal[0];
    const N = Math.max(30, Math.min(70, Math.round(900 / legal.length)));
    let best = legal[0], bs = -1;
    legal.forEach(function (pl) {
      let tot = 0;
      for (let i = 0; i < N; i++) tot += rollout(cloneSim(G, p, (G.seed ^ (i * 7919 + 13)) | 0), p, pl);
      const s = tot / N + scoreMedium(G, p, pl, []) * 0.0009;
      if (s > bs) { bs = s; best = pl; }
    });
    return best;
  }
  LL.aiChoose = function (G, p) {
    if (G.level === 'easy') return chooseEasy(G, p);
    if (G.level === 'hard') return chooseHard(G, p);
    return chooseMedium(G, p, 0.6);
  };
})(typeof window !== 'undefined' ? window : globalThis);
