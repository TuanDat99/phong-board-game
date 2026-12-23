/* Luật chơi và máy của "Tàu Xuyên Âu" cho 2–5 người (người chơi là số 0). Theo luật Ticket to Ride: Europe
   (đường hầm, phà, nhà ga). Không đụng tới giao diện; trạng thái G là JSON thuần, diễn biến nằm trong G.ev. */
(function (g) {
  const tr = g.tr || function (s) { return s; }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const T = g.TTR;
  const COLORS = T.COLORS, ROUTES = T.ROUTES, TICKETS = T.TICKETS, SCORE = T.SCORE, ADJ = T.ADJ;
  const CITY = Object.keys(T.CITY_DATA);
  const cname = function (c) { return T.CITY_DATA[c][0]; };
  const rname = function (r) { return cname(r.a) + ' – ' + cname(r.b); };

  /* ---------- tiện ích ---------- */
  function rnd(G) {
    G.seed = (G.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(G.seed ^ (G.seed >>> 15), 1 | G.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(G, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(G) * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const ok = function () { return { ok: true }; };
  const err = function (msg) { return { ok: false, msg: msg }; };
  function say(G, p, msg) { G.log.push({ p: p, msg: tr.log ? tr.log(msg) : msg, n: G.turnNo }); if (G.log.length > 90) G.log.shift(); }
  const who = function (G, p) { return G.names[p]; };
  function mkPlayer() {
    const h = {};
    COLORS.forEach(function (c) { h[c] = 0; });
    h.loco = 0;
    return { hand: h, trains: T.TRAINS, tickets: [], score: 0, stations: T.STATIONS };
  }
  const handSize = function (G, p) { const h = G.P[p].hand; return Object.keys(h).reduce(function (s, c) { return s + h[c]; }, 0); };

  /* ---------- bộ bài ---------- */
  function drawFromDeck(G) {
    if (!G.deck.length && G.discard.length) { G.deck = shuffle(G, G.discard); G.discard = []; G.ev.push({ t: 'reshuffle', n: G.deck.length }); }
    return G.deck.length ? G.deck.pop() : null;
  }
  const locoCount = function (G) { return G.faceUp.filter(function (c) { return c === 'loco'; }).length; };
  // 5 lá lật luôn giữ nguyên vị trí; đủ 3 Đầu máy thì bỏ cả 5 và lật lại
  function fixFaceUp(G) {
    for (let k = 0; k < 200; k++) {
      for (let i = 0; i < 5; i++) if (!G.faceUp[i]) G.faceUp[i] = drawFromDeck(G);
      const normal = G.deck.concat(G.discard, G.faceUp).filter(function (c) { return c && c !== 'loco'; }).length;
      if (locoCount(G) >= 3 && normal >= 3) {
        G.faceUp.forEach(function (c) { if (c) G.discard.push(c); });
        G.faceUp = [null, null, null, null, null];
        G.ev.push({ t: 'flush' });
        continue;
      }
      break;
    }
  }
  const canDrawMore = function (G) { return G.deck.length + G.discard.length > 0 || G.faceUp.some(function (c) { return c && c !== 'loco'; }); };

  /* ---------- ván mới ---------- */
  function newGame(opts) {
    opts = opts || {};
    const n = opts.n || 2;
    const G = {
      seed: (opts.seed != null ? opts.seed : (Math.random() * 4294967296) >>> 0) | 0,
      n: n, level: opts.level || 'medium', names: opts.names || [tr('Bạn'), tr('Máy 1'), tr('Máy 2'), tr('Máy 3'), tr('Máy 4')].slice(0, n),
      colors: opts.colors || ['red', 'blue', 'green', 'yellow', 'black'].slice(0, n),
      deck: [], discard: [], faceUp: [null, null, null, null, null], tdeck: [],
      owner: ROUTES.map(function () { return -1; }), station: {},
      P: [], pend: [], cur: 0, sub: 0, phase: 'setup', final: -1, tunnel: null,
      log: [], ev: [], last: null, turnNo: 0, passes: 0, result: null
    };
    COLORS.forEach(function (c) { for (let i = 0; i < 12; i++) G.deck.push(c); });
    for (let i = 0; i < 14; i++) G.deck.push('loco');
    shuffle(G, G.deck);
    for (let p = 0; p < n; p++) { G.P.push(mkPlayer()); for (let i = 0; i < 4; i++) G.P[p].hand[G.deck.pop()]++; }
    fixFaceUp(G);
    const long = shuffle(G, TICKETS.filter(function (t) { return t.long; }).map(function (t) { return t.id; }));
    G.tdeck = shuffle(G, TICKETS.filter(function (t) { return !t.long; }).map(function (t) { return t.id; }));
    for (let p = 0; p < n; p++) G.pend.push({ ids: [long.pop()].concat(G.tdeck.splice(0, 3)), min: 2 });
    G.ev = [];
    say(G, -1, tr('Mỗi người nhận 4 lá toa tàu, 1 vé đường dài và 3 vé thường. Giữ ít nhất 2 vé.'));
    return G;
  }

  /* ---------- tuyến đường ---------- */
  // Tuyến đôi: 2–3 người chỉ dùng được một bên; 4–5 người dùng cả hai nhưng một người không được xây cả hai.
  function isBlocked(G, id, p) {
    const t = ROUTES[id].twin;
    if (t < 0 || G.owner[t] === -1) return false;
    return G.n <= 3 || G.owner[t] === p;
  }
  const canClaim = function (G, p, id) { return G.owner[id] === -1 && !isBlocked(G, id, p) && G.P[p].trains >= ROUTES[id].len; };
  // Các cách trả bài: mỗi màu dùng ít Đầu máy nhất, thêm cách trả toàn Đầu máy
  function payOptions(G, p, id) {
    const R = ROUTES[id], h = G.P[p].hand, need = R.len, out = [];
    (R.color === 'gray' ? COLORS : [R.color]).forEach(function (c) {
      // từ cách tốn ít Đầu máy nhất đến cách thay nhiều Đầu máy nhất
      for (let n = Math.min(h[c], need - R.ferry); n > 0 && need - n <= h.loco; n--) out.push({ color: c, n: n, loco: need - n });
    });
    if (h.loco >= need) out.push({ color: null, n: 0, loco: need });
    return out;
  }
  const affordable = function (G, p, id) { return canClaim(G, p, id) && payOptions(G, p, id).length > 0; };
  // Nhà ga thứ 1, 2, 3 tốn 1, 2, 3 lá cùng màu (Đầu máy thay được)
  function stationCost(G, p) { return T.STATIONS - G.P[p].stations + 1; }
  function stationOptions(G, p, city) {
    if (G.station[city] !== undefined || G.P[p].stations <= 0) return [];
    const h = G.P[p].hand, k = stationCost(G, p), out = [];
    COLORS.forEach(function (c) { for (let n = Math.min(h[c], k); n > 0 && k - n <= h.loco; n--) out.push({ color: c, n: n, loco: k - n }); });
    if (h.loco >= k) out.push({ color: null, n: 0, loco: k });
    return out;
  }

  function connected(G, p, a, b, extra) {
    if (a === b) return true;
    const seen = {}; seen[a] = 1;
    const q = [a];
    while (q.length) {
      const u = q.shift();
      for (let i = 0; i < ADJ[u].length; i++) {
        const id = ADJ[u][i];
        if (G.owner[id] !== p && !(extra && extra[id])) continue;
        const R = ROUTES[id], v = R.a === u ? R.b : R.a;
        if (v === b) return true;
        if (!seen[v]) { seen[v] = 1; q.push(v); }
      }
    }
    return false;
  }
  // các tuyến nối a tới b theo thứ tự đi (ít tuyến nhất), hoặc null nếu chưa nối: để vẽ đường vé trên bản đồ
  function pathBetween(G, p, a, b, extra) {
    const from = {}, q = [a];
    from[a] = null;
    while (q.length && from[b] === undefined) {
      const u = q.shift();
      ADJ[u].forEach(function (id) {
        if (G.owner[id] !== p && !(extra && extra[id])) return;
        const R = ROUTES[id], v = R.a === u ? R.b : R.a;
        if (from[v] === undefined) { from[v] = { id: id, u: u }; q.push(v); }
      });
    }
    if (from[b] === undefined) return null;
    const out = [];
    for (let c = b; from[c]; c = from[c].u) out.unshift(from[c].id);
    return out;
  }
  function longestPath(G, p) { return longestRoute(G, p).len; }
  // đường dài nhất: số ô, thành phố xuất phát và các tuyến theo thứ tự đi
  function longestRoute(G, p) {
    const adj = {};
    ROUTES.forEach(function (r) { if (G.owner[r.id] === p) { (adj[r.a] = adj[r.a] || []).push(r); (adj[r.b] = adj[r.b] || []).push(r); } });
    // ngân sách bước tính chung cho mọi điểm xuất phát (đồ thị của một người nhỏ nên thực tế không chạm tới)
    let steps = 0;
    const used = {}, trail = [], best = { len: 0, from: null, ids: [] };
    function dfs(city, len, start) {
      if (len > best.len) { best.len = len; best.from = start; best.ids = trail.slice(); }
      if (++steps > 1500000) return;
      (adj[city] || []).forEach(function (r) {
        if (used[r.id]) return;
        used[r.id] = 1; trail.push(r.id);
        dfs(r.a === city ? r.b : r.a, len + r.len, start);
        used[r.id] = 0; trail.pop();
      });
    }
    // bắt đầu từ các đầu mút trước (bậc lẻ)
    Object.keys(adj).sort(function (a, b) { return (adj[b].length % 2) - (adj[a].length % 2); }).forEach(function (c) { dfs(c, 0, c); });
    return best;
  }

  /* ---------- hành động ---------- */
  function ready(G) { return G.phase === 'play' && !G.pend[G.cur]; }
  function takeCard(G, p, c, slot) {
    G.P[p].hand[c]++;
    G.passes = 0;
    G.ev.push({ t: 'draw', p: p, card: c, slot: slot });
    if (slot >= 0) {
      G.faceUp[slot] = null;
      G.faceUp[slot] = drawFromDeck(G);
      G.ev.push({ t: 'refill', slot: slot, card: G.faceUp[slot] });
      fixFaceUp(G);
    }
  }
  function afterDraw(G, endsTurn) {
    if (!endsTurn && G.sub === 0 && canDrawMore(G)) { G.sub = 1; return; }
    endTurn(G);
  }
  function drawFaceUp(G, i) {
    const p = G.cur;
    if (!ready(G)) return err(tr('Bây giờ chưa rút thẻ được.'));
    const c = G.faceUp[i];
    if (!c) return err(tr('Ô này đang trống.'));
    if (G.sub === 1 && c === 'loco') return err(tr('Lá thứ hai không được lấy Đầu máy đang lật ngửa.'));
    takeCard(G, p, c, i);
    say(G, p, who(G, p) + tr(' lấy lá ') + T.COLOR_NAME[c] + tr(' ở hàng lá lật.'));
    afterDraw(G, c === 'loco');
    return ok();
  }
  function drawDeck(G) {
    const p = G.cur;
    if (!ready(G)) return err(tr('Bây giờ chưa rút thẻ được.'));
    const c = drawFromDeck(G);
    if (!c) return err(tr('Bộ bài đã hết.'));
    takeCard(G, p, c, -1);
    say(G, p, p === 0 ? tr('Bạn rút lá ') + T.COLOR_NAME[c] + tr(' từ chồng bài.') : who(G, p) + tr(' rút 1 lá từ chồng bài.'));
    afterDraw(G, false);
    return ok();
  }
  function drawTickets(G) {
    const p = G.cur;
    if (!ready(G) || G.sub !== 0) return err(tr('Bây giờ chưa rút vé được.'));
    if (!G.tdeck.length) return err(tr('Hết vé đích.'));
    G.passes = 0;
    G.pend[p] = { ids: G.tdeck.splice(0, 3), min: 1 };
    G.ev.push({ t: 'tickets', p: p });
    return ok();
  }
  function keepTickets(G, p, keep) {
    const pd = G.pend[p];
    if (!pd) return err(tr('Không có vé nào để chọn.'));
    keep = keep.filter(function (id, i) { return pd.ids.indexOf(id) >= 0 && keep.indexOf(id) === i; });
    if (keep.length < pd.min) return err(tr('Phải giữ ít nhất ') + pd.min + tr(' vé.'));
    // vé không giữ lúc chuẩn bị bị bỏ hẳn; vé rút giữa ván mà không giữ thì xuống đáy chồng
    if (G.phase !== 'setup') pd.ids.forEach(function (id) { if (keep.indexOf(id) < 0) G.tdeck.push(id); });
    keep.forEach(function (id) { G.P[p].tickets.push(id); });
    G.pend[p] = null;
    say(G, p, who(G, p) + tr(' giữ ') + keep.length + tr(' vé đích.'));
    if (G.phase === 'setup') {
      if (G.pend.every(function (x) { return !x; })) { G.phase = 'play'; G.cur = Math.floor(rnd(G) * G.n); G.sub = 0; say(G, -1, tr('Tàu bắt đầu chạy! ') + who(G, G.cur) + tr(' đi trước.')); }
    } else endTurn(G);
    return ok();
  }
  function payOut(G, p, color, n, loco) {
    const h = G.P[p].hand, cards = [];
    for (let i = 0; i < n; i++) { h[color]--; cards.push(color); }
    for (let i = 0; i < loco; i++) { h.loco--; cards.push('loco'); }
    Array.prototype.push.apply(G.discard, cards);
    return cards;
  }
  function build(G, p, id, cards) {
    const R = ROUTES[id], P = G.P[p];
    P.trains -= R.len;
    P.score += SCORE[R.len];
    G.owner[id] = p;
    G.last = { p: p, route: id, n: G.turnNo };
    G.ev.push({ t: 'claim', p: p, route: id, cards: cards });
    say(G, p, who(G, p) + tr(' xây tuyến ') + rname(R) + ' (' + R.len + tr(' toa, +') + SCORE[R.len] + tr(' điểm).'));
    endTurn(G);
  }
  function claim(G, id, opt) {
    const p = G.cur, R = ROUTES[id];
    if (!ready(G) || G.sub !== 0) return err(tr('Bây giờ chưa xây được.'));
    if (G.owner[id] !== -1) return err(tr('Tuyến này đã có người xây.'));
    if (isBlocked(G, id, p)) return err(G.n <= 3 ? tr('Ván 2–3 người: tuyến đôi chỉ dùng được một bên.') : tr('Bạn đã xây một bên của tuyến đôi này rồi.'));
    if (G.P[p].trains < R.len) return err(tr('Không đủ toa tàu.'));
    const m = payOptions(G, p, id).filter(function (o) { return o.color === opt.color && o.loco === opt.loco; })[0];
    if (!m) return err(tr('Bài không đủ để xây tuyến này.'));
    G.passes = 0;
    if (!R.tunnel) { build(G, p, id, payOut(G, p, m.color, m.n, m.loco)); return ok(); }
    // đường hầm: lật 3 lá, mỗi lá trùng màu đã trả (hoặc Đầu máy) phải trả thêm 1
    const rev = [];
    for (let i = 0; i < 3; i++) { const c = drawFromDeck(G); if (c) rev.push(c); }
    const extra = rev.filter(function (c) { return c === 'loco' || (m.color && c === m.color); }).length;
    const h = G.P[p].hand;
    const freeColor = m.color ? h[m.color] - m.n : 0, freeLoco = h.loco - m.loco;
    // các cách trả thêm: người chơi tự chọn bao nhiêu lá màu, bao nhiêu Đầu máy (mặc định: dùng lá màu trước, giữ Đầu máy)
    const ways = [];
    for (let a = Math.min(freeColor, extra); a >= 0 && extra - a <= freeLoco; a--) ways.push({ n: a, loco: extra - a });
    G.tunnel = { p: p, route: id, pay: m, revealed: rev, extra: extra, more: ways[0] || null, ways: ways };
    G.phase = 'tunnel';
    G.ev.push({ t: 'tunnel', p: p, route: id, color: m.color, revealed: rev, extra: extra });
    if (!extra) return tunnelPay(G, true);
    return ok();
  }
  // way: chỉ số trong t.ways (cách trả thêm); bỏ trống thì dùng cách mặc định
  function tunnelPay(G, accept, way) {
    const t = G.tunnel;
    if (G.phase !== 'tunnel' || !t) return err(tr('Không có đường hầm nào đang chờ.'));
    const more = way == null ? t.more : (t.ways || [])[way];
    if (accept && way != null && !more) return err(tr('Cách trả này không hợp lệ.'));
    G.phase = 'play'; G.tunnel = null;
    Array.prototype.push.apply(G.discard, t.revealed);
    if (accept && more) {
      const cards = payOut(G, t.p, t.pay.color, t.pay.n + more.n, t.pay.loco + more.loco);
      build(G, t.p, t.route, cards);
    } else {
      say(G, t.p, who(G, t.p) + tr(' không qua được đường hầm ') + rname(ROUTES[t.route]) + tr(', giữ lại bài và mất lượt.'));
      G.ev.push({ t: 'tunnelFail', p: t.p, route: t.route });
      endTurn(G);
    }
    return ok();
  }
  function station(G, city, opt) {
    const p = G.cur;
    if (!ready(G) || G.sub !== 0) return err(tr('Bây giờ chưa xây nhà ga được.'));
    if (G.station[city] !== undefined) return err(tr('Thành phố này đã có nhà ga.'));
    const m = stationOptions(G, p, city).filter(function (o) { return o.color === opt.color && o.loco === opt.loco; })[0];
    if (!m) return err(tr('Bài không đủ để xây nhà ga.'));
    G.passes = 0;
    const cards = payOut(G, p, m.color, m.n, m.loco);
    G.P[p].stations--;
    G.station[city] = p;
    G.ev.push({ t: 'station', p: p, city: city, cards: cards });
    say(G, p, who(G, p) + tr(' xây nhà ga tại ') + cname(city) + '.');
    endTurn(G);
    return ok();
  }
  function canAct(G, p) {
    if (!ready(G) || G.cur !== p) return false;
    if (G.deck.length + G.discard.length > 0) return true;
    if (G.faceUp.some(function (c) { return c && (c !== 'loco' || G.sub === 0); })) return true;
    if (G.sub !== 0) return false;
    return G.tdeck.length > 0 || ROUTES.some(function (r) { return affordable(G, p, r.id); }) || CITY.some(function (c) { return stationOptions(G, p, c).length; });
  }
  function pass(G) {
    if (!ready(G)) return err(tr('Bây giờ chưa bỏ lượt được.'));
    if (canAct(G, G.cur)) return err(tr('Bạn vẫn còn nước đi nên chưa được bỏ lượt.'));
    G.passes++;
    say(G, G.cur, who(G, G.cur) + tr(' bỏ lượt (không còn nước đi).'));
    if (G.passes >= G.n) { finish(G); return ok(); }
    endTurn(G);
    return ok();
  }
  function endTurn(G) {
    const p = G.cur;
    // ô lật bị trống vì hết bài thì lấp lại ngay khi chồng bỏ có bài
    fixFaceUp(G);
    if (G.final > 0) {
      G.final--;
      if (G.final === 0) return finish(G);
    } else if (G.final < 0 && G.P[p].trains <= 2) {
      G.final = G.n;
      G.ev.push({ t: 'final', p: p });
      say(G, -1, who(G, p) + tr(' còn ') + G.P[p].trains + tr(' toa. Mỗi người được đi thêm đúng một lượt cuối.'));
    }
    G.cur = (p + 1) % G.n; G.sub = 0; G.turnNo++;
  }

  /* ---------- tính điểm ---------- */
  // Mỗi nhà ga mượn 1 tuyến của người khác nối vào thành phố đó; chọn cách có lợi nhất cho vé.
  // Bằng điểm thì chọn cách xong nhiều vé hơn (tiêu chí phân định đầu tiên khi hoà điểm chung cuộc).
  function bestStations(G, p) {
    const cities = Object.keys(G.station).filter(function (c) { return G.station[c] === p; });
    const tix = G.P[p].tickets.map(function (id) { return TICKETS[id]; });
    const score = function (ex) { return tix.reduce(function (s, t) { return s + (connected(G, p, t.a, t.b, ex) ? t.pts : -t.pts); }, 0); };
    const doneCount = function (ex) { return tix.filter(function (t) { return connected(G, p, t.a, t.b, ex); }).length; };
    let best = { s: score({}), done: doneCount({}), use: {}, via: {} };
    (function pick(i, ex, via) {
      if (i === cities.length) { const s = score(ex); if (s < best.s) return; const d = doneCount(ex); if (s > best.s || d > best.done) best = { s: s, done: d, use: Object.assign({}, ex), via: Object.assign({}, via) }; return; }
      pick(i + 1, ex, via);
      ADJ[cities[i]].forEach(function (id) {
        if (G.owner[id] < 0 || G.owner[id] === p || ex[id]) return;
        ex[id] = 1; via[cities[i]] = id;
        pick(i + 1, ex, via);
        delete ex[id]; delete via[cities[i]];
      });
    })(0, {}, {});
    return best;
  }
  function finish(G) {
    const lp = [];
    const lr = [];
    for (let p = 0; p < G.n; p++) { lr.push(longestRoute(G, p)); lp.push(lr[p].len); }
    const mx = Math.max.apply(null, lp);
    const pl = G.P.map(function (P, p) {
      const st = bestStations(G, p);
      const tix = P.tickets.map(function (id) { const t = TICKETS[id]; return { id: id, a: t.a, b: t.b, pts: t.pts, done: connected(G, p, t.a, t.b, st.use) }; });
      const tp = tix.reduce(function (s, t) { return s + (t.done ? t.pts : -t.pts); }, 0);
      const bonus = mx > 0 && lp[p] === mx ? 10 : 0;
      return {
        p: p, routePts: P.score, tickets: tix, ticketPts: tp, stationsLeft: P.stations, stationPts: P.stations * 4, via: st.via,
        longest: lp[p], path: { from: lr[p].from, ids: lr[p].ids }, bonus: bonus, total: P.score + tp + P.stations * 4 + bonus, trains: P.trains,
        doneCount: tix.filter(function (t) { return t.done; }).length
      };
    });
    // hoà điểm: nhiều vé hoàn thành hơn, rồi dùng ít nhà ga hơn, rồi người có đường dài nhất
    const key = function (x) { return [x.total, x.doneCount, x.stationsLeft, x.bonus]; };
    const cmp = function (a, b) { const A = key(a), B = key(b); for (let i = 0; i < 4; i++) if (A[i] !== B[i]) return B[i] - A[i]; return 0; };
    const rank = pl.slice().sort(cmp);
    G.phase = 'over';
    G.result = { players: pl, rank: rank.map(function (x) { return x.p; }), winners: rank.filter(function (x) { return cmp(x, rank[0]) === 0; }).map(function (x) { return x.p; }) };
    G.ev.push({ t: 'over' });
    say(G, -1, tr('Ván đấu kết thúc.'));
  }

  /* ---------- máy ---------- */
  function edgeCost(G, p, r, free) {
    if (G.owner[r.id] === p || (free && free === r.id)) return 0;
    if (G.owner[r.id] === -1 && !isBlocked(G, r.id, p)) return r.len;
    return Infinity;
  }
  function pathCost(G, p, a, b, free) {
    const dist = {}, prev = {}, done = {};
    dist[a] = 0;
    for (;;) {
      let u = null;
      for (const k in dist) if (!done[k] && (u === null || dist[k] < dist[u])) u = k;
      if (u === null) return null;
      done[u] = 1;
      if (u === b) break;
      ADJ[u].forEach(function (id) {
        const r = ROUTES[id];
        let w = edgeCost(G, p, r, free);
        if (w === Infinity) return;
        if (w > 0) {
          const h = G.P[p].hand;
          w += r.ferry * 0.5 + (r.tunnel ? 0.4 : 0) - (r.color !== 'gray' ? 0.03 * Math.min(h[r.color], r.len) : 0);
        }
        const v = r.a === u ? r.b : r.a;
        if (dist[v] === undefined || dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = id; }
      });
    }
    const routes = [];
    let c = b;
    while (c !== a) { const id = prev[c]; routes.push(id); const r = ROUTES[id]; c = r.a === c ? r.b : r.a; }
    routes.reverse();
    let cost = 0;
    routes.forEach(function (id) { if (G.owner[id] !== p && id !== free) cost += ROUTES[id].len; });
    return { cost: cost, routes: routes };
  }
  function plan(G, p) {
    const need = {};
    let open = 0, cost = 0;
    const blocked = [];
    G.P[p].tickets.forEach(function (tid) {
      const t = TICKETS[tid];
      if (connected(G, p, t.a, t.b)) return;
      const pc = pathCost(G, p, t.a, t.b);
      if (!pc || pc.cost > G.P[p].trains) { blocked.push(t); return; }
      open++;
      pc.routes.forEach(function (id) {
        if (G.owner[id] === p) return;
        if (!need[id]) cost += ROUTES[id].len;
        need[id] = (need[id] || 0) + t.pts / 10 + 1;
      });
    });
    return { need: need, open: open, cost: cost, blocked: blocked };
  }
  function aiPickTickets(G, p) {
    const pd = G.pend[p], me = G.P[p];
    const ev = pd.ids.map(function (id) {
      const t = TICKETS[id], pc = pathCost(G, p, t.a, t.b);
      return { id: id, pts: t.pts, long: t.long, cost: pc ? pc.cost : 99, routes: pc ? pc.routes : [] };
    });
    ev.sort(function (x, y) { return (y.pts - 0.8 * y.cost) - (x.pts - 0.8 * x.cost); });
    if (G.level === 'easy') shuffle(G, ev);
    const keep = [], used = {};
    let total = 0;
    ev.forEach(function (e, i) {
      let extra = 0;
      e.routes.forEach(function (rid) { if (!used[rid] && G.owner[rid] !== p) extra += ROUTES[rid].len; });
      const fits = extra <= me.trains * 0.62 - total && e.cost < 99;
      if (i < pd.min || fits) { keep.push(e.id); total += extra; e.routes.forEach(function (rid) { used[rid] = 1; }); }
    });
    keepTickets(G, p, keep);
  }
  function bestOption(G, p, id) {
    const opts = payOptions(G, p, id);
    if (!opts.length) return null;
    const h = G.P[p].hand;
    opts.sort(function (a, b) { return a.loco !== b.loco ? a.loco - b.loco : h[b.color || 'red'] - h[a.color || 'red']; });
    return opts[0];
  }
  function bestClaim(G, p, pool, scoreFn) {
    let best = null, bs = -1e9;
    pool.forEach(function (id) {
      if (!affordable(G, p, id)) return;
      const s = scoreFn(id);
      if (s > bs) { bs = s; best = id; }
    });
    return best;
  }
  function wishes(G, p, pl) {
    const h = G.P[p].hand, prio = {};
    COLORS.forEach(function (c) { prio[c] = 0; });
    Object.keys(pl.need).forEach(function (sid) {
      const r = ROUTES[+sid];
      let c = r.color;
      if (c === 'gray') { c = COLORS[0]; COLORS.forEach(function (x) { if (h[x] > h[c]) c = x; }); }
      prio[c] += pl.need[sid] * r.len * (r.color === 'gray' ? 0.5 : 1);
    });
    return prio;
  }
  function aiDraw(G, p, pl) {
    const h = G.P[p].hand, prio = wishes(G, p, pl), fu = G.faceUp;
    let want = null, ws = 0;
    COLORS.forEach(function (c) { const s = prio[c] - h[c] * 0.8; if (s > ws) { ws = s; want = c; } });
    if (!want) { want = COLORS[0]; COLORS.forEach(function (c) { if (h[c] > h[want]) want = c; }); }
    const idx = fu.indexOf(want);
    if (idx >= 0 && G.level !== 'easy') return drawFaceUp(G, idx);
    if (G.sub === 0) { const li = fu.indexOf('loco'); if (li >= 0 && h.loco < 4 && rnd(G) < 0.55) return drawFaceUp(G, li); }
    let bi = -1, bs = 0;
    fu.forEach(function (c, i) { if (c && c !== 'loco' && prio[c] - h[c] * 0.8 > bs) { bs = prio[c] - h[c] * 0.8; bi = i; } });
    if (bi >= 0 && rnd(G) < 0.8) return drawFaceUp(G, bi);
    if (G.deck.length + G.discard.length > 0) return drawDeck(G);
    for (let i = 0; i < 5; i++) if (fu[i] && (fu[i] !== 'loco' || G.sub === 0)) return drawFaceUp(G, i);
    return pass(G);
  }
  // Tuyến mong muốn đã bị người khác chiếm: tìm nhà ga cứu được vé
  function aiStation(G, p, pl) {
    if (G.P[p].stations <= 0 || !pl.blocked.length || G.level === 'easy') return false;
    const late = G.final > 0 || G.P[p].trains <= 14 || G.level === 'hard';
    if (!late) return false;
    for (const t of pl.blocked) {
      if (t.pts < 3 + 2 * stationCost(G, p)) continue;
      const mine = Object.keys(G.station).filter(function (c) { return G.station[c] === p; });
      for (const r of ROUTES) {
        if (G.owner[r.id] < 0 || G.owner[r.id] === p) continue;
        const pc = pathCost(G, p, t.a, t.b, r.id);
        if (!pc || pc.routes.indexOf(r.id) < 0 || pc.cost > G.P[p].trains || pc.cost > 8) continue;
        if (mine.some(function (c) { return r.a === c || r.b === c; })) continue;
        for (const c of [r.a, r.b]) {
          const o = stationOptions(G, p, c);
          if (o.length) return station(G, c, o.sort(function (a, b) { return a.loco - b.loco; })[0]).ok;
        }
      }
    }
    return false;
  }
  function openRoutes(G, p) { return ROUTES.filter(function (r) { return canClaim(G, p, r.id); }).map(function (r) { return r.id; }); }
  function aiStep(G, p) {
    if (G.phase === 'over') return false;
    if (G.phase === 'tunnel') { if (G.tunnel.p !== p) return false; return tunnelPay(G, !!G.tunnel.more).ok; }
    if (G.pend[p]) { aiPickTickets(G, p); return true; }
    if (G.phase !== 'play' || G.cur !== p) return false;
    const me = G.P[p], slip = ({ easy: 0.45, medium: 0.16 })[G.level] || 0;
    const pl = plan(G, p);
    const endgame = G.final > 0 || me.trains <= 7;
    if (G.sub === 0) {
      if (slip && rnd(G) < slip) {
        const aff = openRoutes(G, p).filter(function (id) { return affordable(G, p, id); });
        if (aff.length && rnd(G) < 0.5) { const id = aff[Math.floor(rnd(G) * aff.length)]; return claim(G, id, bestOption(G, p, id)).ok; }
        if (G.deck.length + G.discard.length > 0) return drawDeck(G).ok;
      }
      // 1. tuyến phục vụ vé
      let id = bestClaim(G, p, Object.keys(pl.need).map(Number), function (rid) { return pl.need[rid] * 4 + ROUTES[rid].len + SCORE[ROUTES[rid].len] * 0.3; });
      // 2. cứu vé bị chặn bằng nhà ga
      if (id === null && aiStation(G, p, pl)) return true;
      // 3. xong vé, cuối ván hoặc ôm quá nhiều bài: xây tuyến điểm cao
      if (id === null && (pl.open === 0 || endgame || handSize(G, p) > 16)) {
        const keepColors = wishes(G, p, pl);
        id = bestClaim(G, p, openRoutes(G, p), function (rid) {
          const r = ROUTES[rid];
          return SCORE[r.len] * 2 + (pl.need[rid] || 0) - (!endgame && r.color !== 'gray' && keepColors[r.color] ? 3 : 0);
        });
      }
      if (id !== null) return claim(G, id, bestOption(G, p, id)).ok;
      // 4. rút thêm vé khi còn nhiều toa
      if (pl.open === 0 && me.trains >= 14 && G.tdeck.length && G.final < 0 && G.level !== 'easy' && rnd(G) < 0.7) {
        drawTickets(G); aiPickTickets(G, p); return true;
      }
      if (!canDrawMore(G)) {
        const any = bestClaim(G, p, openRoutes(G, p), function (rid) { return SCORE[ROUTES[rid].len]; });
        if (any !== null) return claim(G, any, bestOption(G, p, any)).ok;
        for (const c of CITY) { const o = stationOptions(G, p, c); if (o.length) return station(G, c, o[0]).ok; }
        if (G.tdeck.length) { drawTickets(G); aiPickTickets(G, p); return true; }
      }
    }
    if (!canAct(G, p)) return pass(G).ok;
    return aiDraw(G, p, pl).ok;
  }

  T.G = {
    newGame: newGame, drawFaceUp: drawFaceUp, drawDeck: drawDeck, drawTickets: drawTickets, keepTickets: keepTickets,
    claim: claim, tunnelPay: tunnelPay, station: station, stationOptions: stationOptions, stationCost: stationCost, pass: pass,
    payOptions: payOptions, canClaim: canClaim, affordable: affordable, isBlocked: isBlocked, connected: connected,
    longestPath: longestPath, longestRoute: longestRoute, pathBetween: pathBetween, aiStep: aiStep, canDrawMore: canDrawMore, canAct: canAct, handSize: handSize, rname: rname, bestStations: bestStations
  };
})(typeof window !== 'undefined' ? window : globalThis);
