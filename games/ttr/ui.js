/* Giao diện "Tàu Xuyên Âu": bản đồ, chợ thẻ, bài cầm xoè quạt, hoạt ảnh. Luật nằm trong engine.js. */
(function () {
  'use strict';
  const C = Common, T = TTR, E = T.G, A = TTRArt, $ = C.$;
  const PC = {
    red: { n: tr('Đỏ'), c: '#c63a2f', d: '#7a1d16', l: '#ee8a7c' }, blue: { n: tr('Xanh dương'), c: '#2b64b5', d: '#173a6e', l: '#86b1ee' },
    green: { n: tr('Xanh lá'), c: '#2f8a4c', d: '#17502b', l: '#86cf98' }, yellow: { n: tr('Vàng'), c: '#e3b12c', d: '#8f6a0c', l: '#ffe08a', e: '#5c3e05' },
    black: { n: tr('Đen'), c: '#4a4441', d: '#171412', l: '#9a918a', h: '#e6dfd5' }
  };
  const AVA = ['🙂', '🤖', '🦊', '🐼', '🦉'];
  const CARDS = T.COLORS.concat('loco');
  const calm = C.fx.calm;
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, calm() ? 0 : ms * C.slow); }); };
  const NS = 'http://www.w3.org/2000/svg';

  T.layout();
  const svg = $('#board'), sheetEl = $('#sheet');
  const $$ = function (q) { return [].slice.call(document.querySelectorAll(q)); };
  let note = '', pace = 1;
  const fresh = {}; // tuyến máy vừa xây, nhấp nháy đến khi bạn đi tiếp
  let G = null, V = null, level = C.store.get('ttr-level', 'medium'), busy = false, token = 0, pick = null, onSheet = null;
  let drawn = {}, stDrawn = {};
  let nameKey = '', nameAt = {}; // chỗ đặt tên thành phố, tính lại khi đổi cỡ phóng hoặc đổi vé

  const snap = function () { return JSON.parse(JSON.stringify(G)); };
  const myTurn = function () { return !!G && !busy && G.phase === 'play' && G.cur === 0 && !G.pend[0]; };
  const el = function (tag, attrs, html) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html) e.innerHTML = html;
    return e;
  };
  const cityName = function (c) { return T.CITIES[c].name; };
  const pc = function (p) { return PC[V.colors[p]]; };

  /* ---------- bản đồ ---------- */
  // màu tối hơn cho mặt bên của ô nổi khối
  const shade = function (hex, k) {
    const n = parseInt(hex.slice(1), 16), f = function (v) { return Math.round(v * k).toString(16).padStart(2, '0'); };
    return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
  };
  // Ánh sáng chiếu từ góc trên bên trái: mỗi ô tuyến là một viên gạch nổi (mặt trên, mặt bên tối, bóng đổ xuống phải)
  function buildBoard() {
    drawn = {}; stDrawn = {};
    let shadows = '', routes = '';
    T.ROUTES.forEach(function (r) {
      // ký hiệu màu (cho người khó phân biệt màu) chỉ in ở ô giữa tuyến, in kín mọi ô thì rối mắt
      // các ô của một tuyến gộp thành từng lớp: bóng đổ, mặt bên, viền hầm, mặt trên, vệt sáng (xem A.rrect)
      let sh = '', side = '', edge = '', base = '', lit = '', mark = '';
      const fill = T.HEX[r.color], ink = r.color === 'white' || r.color === 'yellow' || r.color === 'gray' ? '#231710' : '#fff8e6';
      r.slots.forEach(function (c, k) {
        const box = function (dx, dy) { return A.rrect(c.x + dx, c.y + dy, c.ang, -c.len / 2, -8, c.len, 16, 3); };
        sh += box(3, 6); side += box(0, 3.4); base += box(0, 0);
        lit += A.rrect(c.x, c.y, c.ang, -c.len / 2 + 2, -6.5, c.len - 4, 4, 2);
        if (r.tunnel) edge += A.rrect(c.x, c.y, c.ang, -c.len / 2 - 1.5, -11.5, c.len + 3, 23, 2);
        const at = ' x="' + c.x.toFixed(1) + '" text-anchor="middle" y="';
        if (k < r.ferry) mark += '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="9" fill="#173f5f" stroke="#fff8e6" stroke-width="1.6"/><text' + at + (c.y + 5).toFixed(1) + '" font-size="14" fill="#ffd95a">★</text>';
        else if (r.color !== 'gray' && k === (r.len >> 1)) mark += '<text' + at + (c.y + 4.5).toFixed(1) + '" font-size="12" font-weight="700" fill="' + ink + '">' + T.SYM[r.color] + '</text>';
      });
      const slots = '<path class="side" d="' + side + '" fill="' + shade(fill, 0.58) + '"/>' + (edge ? '<path d="' + edge + '" fill="none" stroke="#2a1a10" stroke-width="3" stroke-dasharray="6 5"/>' : '') +
        '<path class="base" d="' + base + '" fill="' + fill + '"/><path class="lit" d="' + lit + '"/>' + mark;
      shadows += '<path data-s="' + r.id + '" d="' + sh + '"/>';
      routes += '<g class="rt" data-r="' + r.id + tr('" tabindex="0" role="button" aria-label="Tuyến ') + cityName(r.a) + tr(' đến ') + cityName(r.b) + ', ' + r.len + tr(' ô, ') + T.COLOR_NAME[r.color] + (r.tunnel ? tr(', đường hầm') : '') + (r.ferry ? tr(', phà') : '') + '">' +
        '<path class="glow" d="' + r.path + '"/><g class="slots">' + slots + '</g><path class="hit" d="' + r.path + '"/></g>';
    });
    let s = '<defs><linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c4" stop-opacity=".16"/><stop offset=".5" stop-color="#fff0c4" stop-opacity="0"/><stop offset="1" stop-color="#1c0f06" stop-opacity=".3"/></linearGradient></defs>' +
      '<image href="../../assets/art/eu.jpg" width="1600" height="1100"/><rect width="1600" height="1100" fill="url(#sun)" pointer-events="none"/>' +
      A.mapDecor() +
      '<g id="shadows">' + shadows + '</g><g id="halo"></g><g id="routes">' + routes;
    s += '</g><g id="owned"></g><g id="ends"></g><g id="trains"></g><g id="cities">';
    let labels = '';
    Object.keys(T.CITIES).forEach(function (id) {
      const c = T.CITIES[id];
      // chốt thành phố kiểu đinh tán đồng cổ: bóng đổ, chân đồng sẫm, vành đồng thau, tâm sơn mài đỏ đô
      const dot = function (dx, dy, r, rest) { return '<circle cx="' + (c.x + dx).toFixed(1) + '" cy="' + (c.y + dy).toFixed(1) + '" r="' + r + '" ' + rest + '/>'; };
      s += '<g class="city" data-c="' + id + tr('" tabindex="0" role="button" aria-label="Thành phố ') + c.name + '"><ellipse class="csh" cx="' + (c.x + 5).toFixed(1) + '" cy="' + (c.y + 9).toFixed(1) + '" rx="16" ry="12"/>' +
        dot(0, 5, 13.8, 'fill="#3b200d"') + dot(0, 0, 12.6, 'fill="#d9b15c" stroke="#3b200d" stroke-width="1.6"') + dot(0, 0, 8.6, 'fill="#94261c" stroke="#f7e8c4" stroke-width="1.6"') + dot(-2.6, -2.6, 3.6, 'fill="#fff" fill-opacity=".28"') + dot(0, 0, 2.8, 'fill="#f8ecd0"') + '</g>';
      labels += '<b data-l="' + id + '">' + c.name + '</b>';
    });
    s += '</g><g id="stations"></g>';
    svg.innerHTML = s; $('#anim').innerHTML = '';
    $('#names').innerHTML = labels; nameKey = '';
  }
  function highlight(ids, on) {
    ids.forEach(function (id) {
      const c = svg.querySelector('[data-c="' + id + '"]'), l = $('#names [data-l="' + id + '"]');
      if (c) c.classList.toggle('hl', on);
      const old = $('#anim [data-ring="' + id + '"]'), at = T.CITIES[id];
      if (old) old.remove();
      if (on && at) $('#anim').appendChild(el('circle', { class: 'ring', 'data-ring': id, cx: at.x, cy: at.y, r: 22 }));
      if (l) l.classList.toggle('hl', on);
    });
  }
  /* ---------- đường sáng và cung vé trên bản đồ (vẽ trong SVG nên tự nghiêng theo bàn 3D) ---------- */
  // ghép các tuyến theo thứ tự đi thành một nét liền, bắt đầu từ thành phố from
  function trailPath(ids, from) {
    let at = from, d = '';
    ids.forEach(function (id) {
      const r = T.ROUTES[id], fwd = r.a === at;
      for (let k = 0; k <= 12; k++) { const q = r.at(fwd ? k / 12 : 1 - k / 12); d += (d ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); }
      at = fwd ? r.b : r.a;
    });
    return d;
  }
  async function lightTrail(ids, from, ms) {
    if (calm() || !ids || !ids.length) return;
    const d = ' pathLength="1" d="' + trailPath(ids, from) + '"/>', g = el('g', { class: 'beam' }, '<path class="bm-g"' + d + '<path class="bm-c"' + d + '<path class="bm-s"' + d);
    $('#anim').appendChild(g);
    const run = [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], opt = { duration: ms, easing: 'cubic-bezier(.45,.1,.4,1)', fill: 'both' };
    g.children[0].animate(run, opt); g.children[1].animate(run, opt);
    await C.fx.play(g.children[2], [{ strokeDashoffset: 0.06 }, { strokeDashoffset: -1 }], opt);
    C.fx.play(g, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).then(function () { g.remove(); });
  }
  // soi mạng lưới: chỉ để sáng những đoàn tàu, nhà ga mà keep(g) đúng, còn lại mờ đi; null thì trở lại bình thường
  function spot(keep) {
    svg.classList.toggle('scan', !!keep);
    svg.querySelectorAll('#halo > path, #owned > g, #trains > g, #stations > g').forEach(function (g) { g.classList.toggle('on', !!keep && !!keep(g)); });
    stacks.forEach(function (q) { q.dim = !!keep && !keep(q.g); });
  }
  // cung đứt nét chạy từ thành phố này sang thành phố kia của một vé; null thì xoá
  function showArc(id) {
    const old = $('#anim .arc');
    if (old) old.remove();
    if (id == null) return spot(null);
    const t = T.TICKETS[id], a = T.CITIES[t.a], b = T.CITIES[t.b];
    // làm nổi các tuyến của mình đang nối tới một trong hai đầu vé
    const at = {}, ids = {};
    at[t.a] = at[t.b] = 1;
    for (let more = true; more;) {
      more = false;
      T.ROUTES.forEach(function (r) { if (V.owner[r.id] === 0 && !ids[r.id] && (at[r.a] || at[r.b])) { ids[r.id] = at[r.a] = at[r.b] = 1; more = true; } });
    }
    spot(Object.keys(ids).length ? function (g) { return ids[g.dataset.o]; } : null);
    const d = ' d="M' + a.x + ' ' + a.y + 'Q' + (a.x + b.x) / 2 + ' ' + ((a.y + b.y) / 2 - Math.min(140, Math.hypot(b.x - a.x, b.y - a.y) * 0.18)) + ' ' + b.x + ' ' + b.y + '"/>';
    $('#anim').appendChild(el('g', { class: 'arc' }, '<path class="arc-b"' + d + '<path class="arc-d"' + d));
  }
  // hết ván, xem lại bản đồ: nền vàng dưới đường dài nhất, quầng đứt nét màu người mượn dưới tuyến mượn qua nhà ga
  function renderEnds() {
    $('#ends').innerHTML = V.phase !== 'over' || !G.result ? '' : G.result.players.map(function (x) {
      return (x.bonus && x.path ? '<path class="end-long" d="' + trailPath(x.path.ids, x.path.from) + '"/>' : '') +
        Object.keys(x.via || {}).map(function (c) { return '<path class="end-via" stroke="' + pc(x.p).l + '" d="' + T.ROUTES[x.via[c]].path + '"/>'; }).join('');
    }).join('');
  }
  // đoàn tàu của một tuyến: ô cuối là đầu máy, các ô trước là toa. Toa ở xa (cao hơn) vẽ trước để khối gần che khối xa
  function pieceAt(r, k, p) { const c = r.slots[k]; return A[k === r.len - 1 ? 'locoPiece' : 'carPiece'](c.x, c.y, c.ang, c.len, pc(p)); }
  function putCar(g, r, k, p, cls) {
    const y = r.slots[k].y, e = el('g', { 'data-y': y.toFixed(1), class: cls || '' }, pieceAt(r, k, p));
    g.insertBefore(e, [].filter.call(g.children, function (n) { return +n.dataset.y > y; })[0] || null);
  }
  // chỗ đứng của cả đoàn trong lớp #trains: tuyến nào nằm thấp hơn trên màn hình thì vẽ sau; kèm dải sáng màu người xây bên dưới
  function trainGroup(r, p) {
    const y = r.at(0.5).y, box = $('#trains'), g = el('g', { 'data-y': y.toFixed(1), 'data-o': r.id, 'data-p': p }), o = pc(p);
    box.insertBefore(g, [].filter.call(box.children, function (n) { return +n.dataset.y > y; })[0] || null);
    // quầng sáng nằm dưới mọi ô tuyến nên không che màu của tuyến đôi bên cạnh
    if (!svg.querySelector('#halo [data-o="' + r.id + '"]')) $('#halo').appendChild(el('path', { 'data-o': r.id, 'data-p': p, d: r.path, stroke: o.h || o.l }));
    if (!svg.querySelector('#owned [data-o="' + r.id + '"]')) $('#owned').appendChild(el('g', { 'data-o': r.id, 'data-p': p, style: '--ph:' + (o.h || o.l) + ';--pe:' + (o.e || o.h || o.l) + ';--pd:' + o.d }, '<path class="ow3" d="' + r.path + '"/><path class="ow2" d="' + r.path + '"/><path class="ow1" d="' + r.path + '"/>'));
    svg.querySelector('[data-r="' + r.id + '"]').style.setProperty('--ph', o.h || o.l);
    return g;
  }
  function placeTrain(r, p) { const g = trainGroup(r, p); r.slots.forEach(function (c, k) { putCar(g, r, k, p); }); }
  function stationAt(city, p, anim) {
    const c = T.CITIES[city];
    return el('g', { class: anim ? 'stn-in' : '', 'data-p': p }, '<g transform="translate(' + c.x + ' ' + (c.y - 6) + ')" style="pointer-events:none">' + A.stationPiece(pc(p)) + '</g>');
  }
  function renderBoard() {
    const mine = myTurn() && G.sub === 0;
    T.ROUTES.forEach(function (r) {
      const node = svg.querySelector('[data-r="' + r.id + '"]'), o = V.owner[r.id], bl = o < 0 && E.isBlocked(V, r.id, 0);
      node.classList.toggle('taken', o >= 0);
      node.classList.toggle('blocked', bl);
      svg.querySelector('[data-s="' + r.id + '"]').classList.toggle('dim', o >= 0 || bl);
      let can = false;
      if (mine && pick && E.affordable(G, 0, r.id)) can = E.payOptions(G, 0, r.id).some(function (x) { return pick === 'loco' ? x.loco > 0 : x.color === pick; });
      node.classList.toggle('can', can);
      node.classList.toggle('fresh', !!fresh[r.id]);
      if (o >= 0 && !drawn[r.id]) { drawn[r.id] = 1; placeTrain(r, o); }
    });
    layStacks();
    Object.keys(V.station).forEach(function (c) {
      if (!stDrawn[c]) { stDrawn[c] = 1; $('#stations').appendChild(stationAt(c, V.station[c], false)); }
    });
  }

  /* ---------- vòng ô điểm trên viền bàn ---------- */
  // 100 ô chạy theo chiều kim đồng hồ từ góc trên bên trái; ô 100 cũng là vạch xuất phát. Quân của ai đứng ở ô bằng điểm người đó,
  // quá 100 điểm thì đi tiếp vòng hai (quân có vành vàng). Vẽ theo pixel của khung, đổi cỡ khung thì vẽ lại.
  const track = $('#track');
  let trk = null, marks = [];
  const lap = function (n) { return ((n % 100) + 100) % 100; };
  function cellAt(n) {
    const t = trk, i = lap(n), A = t.A, D = 50 - A, back = i >= 50, j = back ? i - 50 : i;
    // nửa vòng đầu: cạnh trên rồi cạnh phải; nửa sau là nửa đầu quay 180 độ
    const x = j === 0 ? t.b / 2 : j < A ? t.b + (j - 0.5) * t.cw : t.W - t.b / 2, y = j <= A ? t.b / 2 : t.b + (j - A - 0.5) * t.ch;
    return { x: back ? t.W - x : x, y: back ? t.H - y : y, w: j > 0 && j < A ? t.cw : t.b, h: j > A && j < A + D ? t.ch : t.b, side: j >= A };
  }
  function layTrack() {
    const W = wrap.offsetWidth, H = wrap.offsetHeight, b = wrap.clientLeft;
    if (!W || !b || (trk && trk.W === W && trk.H === H && trk.b === b)) return;
    const A = W > H ? 30 : 20;
    trk = { W: W, H: H, b: b, A: A, cw: (W - 2 * b) / (A - 1), ch: (H - 2 * b) / (49 - A) };
    let cells = '', nums = '';
    for (let n = 1; n <= 100; n++) {
      const c = cellAt(n), ten = n % 10 === 0, five = n % 5 === 0;
      const cls = n === 100 ? 'st' : ten ? 'tn' : five ? 'fv' : (n % 2 ? 'od' : '');
      cells += '<rect class="' + cls + '" x="' + (c.x - c.w / 2 + 0.5).toFixed(1) + '" y="' + (c.y - c.h / 2 + 0.5).toFixed(1) + '" width="' + (c.w - 1).toFixed(1) + '" height="' + (c.h - 1).toFixed(1) + '" rx="2.5"/>';
      if (five) nums += '<text class="' + (ten ? 'lt' : '') + '" x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '">' + n + '</text>';
    }
    track.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    track.innerHTML = '<g class="tk-c">' + cells + '</g><g class="tk-n" font-size="' + Math.min(11, b * 0.56, trk.cw * 0.62).toFixed(1) + '">' + nums + '</g><g class="tk-m"></g>';
    marks = [];
    if (V) renderTrack();
  }
  const scoreOf = function (p) { return V.phase === 'over' && V.result ? V.result.players[p].total : V.P[p].score; };
  // nhiều quân chung một ô thì xếp so le dọc theo cạnh bàn để vẫn thấy đủ màu
  function markSpot(p, n) {
    const mates = V.P.map(function (_, q) { return q; }).filter(function (q) { return lap(scoreOf(q)) === lap(n); }), c = cellAt(n), k = mates.length > 1 ? (mates.indexOf(p) - (mates.length - 1) / 2) * trk.b * 0.42 : 0;
    return 'translate(' + (c.x + (c.side ? 0 : k)).toFixed(1) + 'px,' + (c.y + (c.side ? k : 0)).toFixed(1) + 'px)';
  }
  function renderTrack() {
    if (!trk) return layTrack();
    const box = track.lastChild, r = trk.b * 0.4;
    if (box.children.length !== V.n || box.dataset.c !== V.colors.join()) {
      // vẽ quân của bạn sau cùng để luôn nằm trên
      box.dataset.c = V.colors.join(); marks = [];
      box.innerHTML = V.P.map(function (_, i) { const p = V.n - 1 - i, o = pc(p); return '<g data-m="' + p + '"><ellipse cx="1.5" cy="' + (r * 0.55).toFixed(1) + '" rx="' + (r * 1.08).toFixed(1) + '" ry="' + (r * 0.85).toFixed(1) + '" fill="#000" opacity=".4"/><circle cy="2" r="' + r.toFixed(1) + '" fill="' + o.d + '"/><circle class="tk-t" r="' + r.toFixed(1) + '" fill="' + o.c + '" stroke="' + (p ? o.l : '#fff') + '"/><circle r="' + (r * 0.34).toFixed(1) + '" fill="' + (p ? o.l : '#fff') + '"/></g>'; }).join('');
    }
    V.P.forEach(function (_, p) {
      const e = box.querySelector('[data-m="' + p + '"]'), to = scoreOf(p), from = marks[p], end = markSpot(p, to);
      e.classList.toggle('lap', to >= 100);
      e.style.transform = end; marks[p] = to;
      if (from === undefined || from === to || calm()) return;
      // nhảy từng ô; đi xa (cộng điểm cuối ván) thì mỗi bước vài ô cho gọn
      const n = Math.abs(to - from), s = to > from ? 1 : -1, step = Math.ceil(n / 24), fr = [];
      for (let k = 0; k < n; k += step) { const c = cellAt(from + s * k); fr.push({ transform: 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px)', easing: 'cubic-bezier(.4,0,.3,1)' }); }
      fr.push({ transform: end });
      C.fx.play(e, fr, { duration: Math.min(2400, 260 + fr.length * 95) });
    });
  }

  /* ---------- khói tàu ---------- */
  // Mọi đầu máy trên bàn đều nhả khói. Vẽ chung trên một canvas phẳng: cuối ván có tới 60 đoàn tàu, mỗi đoàn vài hoạt ảnh SVG thì máy yếu sẽ giật.
  const smk = $('#smoke'), pen2 = smk.getContext('2d'), PUFF = document.createElement('canvas');
  let stacks = [], puffs = [], smkAt = { x: 0, y: 0 }, smkRun = false, smkT = 0; // puffs: khói đoàn tàu đang chạy để lại dọc đường
  (function () {
    const c = PUFF.getContext('2d'), f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    PUFF.width = PUFF.height = 64;
    f.addColorStop(0, 'rgba(255,253,248,1)'); f.addColorStop(0.68, 'rgba(247,241,230,.95)'); f.addColorStop(0.84, 'rgba(206,196,182,.6)'); f.addColorStop(1, 'rgba(150,138,122,0)');
    c.fillStyle = f; c.fillRect(0, 0, 64, 64);
  })();
  // gom vị trí ống khói (theo bản đồ) của các đoàn tàu đang nằm trên bàn
  function layStacks() {
    stacks = [].map.call(svg.querySelectorAll('#trains > g'), function (g) {
      const c = T.ROUTES[g.dataset.o].slots.slice(-1)[0], q = A.stackAt(c.x, c.y, c.ang, c.len);
      return { g: g, mx: q.x, my: q.y, at: (+g.dataset.o * 0.37) % 1, dim: svg.classList.contains('scan') && !g.classList.contains('on') };
    });
    placeSmoke();
  }
  // đổi sang toạ độ màn hình; gọi lại mỗi khi bàn đổi góc, phóng to hoặc kéo
  function placeSmoke(g0) {
    if (!wrap.clientWidth) return;
    const g = g0 || geom(), h = viewH(), top = toScreen(vb.x, vb.y, g), l = toScreen(vb.x, vb.y + h, g), r = toScreen(vb.x + vb.w, vb.y + h, g);
    const x = Math.min(top.x, l.x), y = top.y - 24, W = Math.ceil(r.x - x), H = Math.ceil(l.y - y);
    if (smk.width !== W || smk.height !== H) { smk.width = W; smk.height = H; }
    smkAt = { x: x, y: y };
    smk.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    stacks.forEach(function (q) {
      const p = toScreen(q.mx, q.my, g);
      q.x = p.x - x; q.y = p.y - y; q.s = p.s;
      q.off = q.mx < vb.x || q.mx > vb.x + vb.w || q.my < vb.y - 10 || q.my > vb.y + h;
    });
    wakeSmoke();
  }
  function wakeSmoke() { if (!smkRun && (stacks.length || puffs.length) && !calm()) { smkRun = true; requestAnimationFrame(drawSmoke); } }
  function drawSmoke(now) {
    if (!(stacks.length || puffs.length) || calm()) { smkRun = false; pen2.clearRect(0, 0, smk.width, smk.height); return; }
    requestAnimationFrame(drawSmoke);
    if (now - smkT < 30) return; // khói bay chậm, khoảng 30 hình/giây là đủ mượt
    smkT = now;
    pen2.clearRect(0, 0, smk.width, smk.height);
    puffs = puffs.filter(function (q) { return now - q.t < 1100; });
    puffs.forEach(function (q) {
      const f = Math.max(0, now - q.t) / 1100, r = (7 + 13 * f) * q.s;
      pen2.globalAlpha = 0.95 * (1 - f);
      pen2.drawImage(PUFF, q.x + 8 * f * q.s - smkAt.x - r, q.y - 34 * f * q.s - smkAt.y - r, r * 2, r * 2);
    });
    stacks.forEach(function (q) {
      if (q.off) return;
      for (let i = 0; i < 4; i++) {
        const f = (now / 2800 + q.at + i / 4) % 1, a = f < 0.12 ? f / 0.12 : 1 - (f - 0.12) / 0.88, r = (5 + 12 * f) * q.s;
        pen2.globalAlpha = a * (q.dim ? 0.12 : 0.92);
        pen2.drawImage(PUFF, q.x + (11 * f + Math.sin(f * 6 + i) * 1.6) * q.s - r, q.y - 40 * f * q.s - r, r * 2, r * 2);
      }
    });
  }

  /* ---------- người chơi, chợ thẻ, bài cầm, vé ---------- */
  // góc bàn của mỗi người: tên, điểm và đồ chơi thật bày ra trước mặt (toa tàu, nhà ga, vé úp, bài cầm úp)
  const stnIcon = function (p) { return '<svg class="stn-i" viewBox="-23 -33 50 52" aria-hidden="true">' + A.stationPiece(pc(p)) + '</svg>'; };
  function playerCard(p) {
    const P = V.P[p], turn = (V.phase === 'play' || V.phase === 'tunnel') && V.cur === p, c = pc(p);
    const n = CARDS.reduce(function (s, k) { return s + P.hand[k]; }, 0), nt = P.tickets.length;
    const rep = function (k, max, f) { let s = ''; for (let i = 0; i < Math.min(k, max); i++) s += f(i, Math.min(k, max)); return s; };
    const fan = p ? '<div class="fan" title="' + n + tr(' lá trên tay"><span class="fan-in">') + rep(n, 9, function (i, m) { return '<i style="--k:' + (i - (m - 1) / 2) + '">' + A.back(true) + '</i>'; }) + '</span><b class="q">' + n + '</b></div>' : '';
    return '<div class="pl' + (turn ? ' turn' : '') + '" data-p="' + p + '" style="--c:' + c.c + ';--cd:' + c.d + ';--cl:' + c.l + '"><div class="pl-top"><span class="ava">' + AVA[p] + '</span><span class="nm">' + V.names[p] + '</span><span class="sc" title="' + (V.phase === 'over' ? tr('Tổng điểm') : tr('Điểm tuyến đã xây')) + '">' + scoreOf(p) + '</span></div>' +
      '<div class="kit">' + fan + tr('<div class="cars" title="Còn ') + P.trains + tr(' toa tàu"><span class="heap">') + rep(P.trains, 45, function () { return '<i></i>'; }) + '</span><b class="q">' + P.trains + '</b></div>' +
      tr('<div class="bits"><span class="stns" title="Còn ') + P.stations + tr(' nhà ga">') + rep(P.stations, 3, function () { return stnIcon(p); }) + '</span><span class="tks-d" title="' + nt + tr(' vé đích">') + rep(nt, 4, function () { return A.ticketBack(); }) + '<b class="q">' + nt + '</b></span></div></div></div>';
  }
  function renderPlayers() {
    // ngồi theo chiều kim đồng hồ: bạn ở dưới, đi lên mép trái rồi vòng sang mép phải
    const left = [], right = [], k = Math.ceil((V.n - 1) / 2);
    for (let p = 1; p < V.n; p++) if (p <= k) left.unshift(p); else right.push(p);
    $('#players').innerHTML = '<div class="sideL">' + left.map(playerCard).join('') + '</div><div class="sideR">' + right.map(playerCard).join('') + '</div>';
    document.body.dataset.n = V.n;
    $('#mine').innerHTML = playerCard(0);
  }
  function renderMarket() {
    const mine = myTurn(), more = mine && (V.deck.length + V.discard.length > 0);
    let s = '<button type="button" id="tdeck" class="' + (mine && V.sub === 0 && V.tdeck.length ? '' : 'off') + '"' + (mine && V.sub === 0 && V.tdeck.length ? '' : ' disabled') + tr(' aria-label="Rút 3 vé đích mới, còn ') + V.tdeck.length + tr(' vé" title="Rút 3 vé đích">') + A.ticketBack() + '<span class="cnt">' + V.tdeck.length + '</span></button>';
    V.faceUp.forEach(function (c, i) {
      const ok = mine && c && !(V.sub === 1 && c === 'loco');
      s += '<button type="button" class="fu' + (c ? '' : ' empty') + '" data-i="' + i + '"' + (ok ? '' : ' disabled') + ' aria-label="' + (c ? tr('Lấy lá ') + T.COLOR_NAME[c] : tr('Ô trống')) + '">' + A.card(c || 'red') + '</button>';
    });
    s += '<button type="button" id="deck" class="' + (more ? 'can-draw' : '') + '"' + (more ? '' : ' disabled') + tr(' aria-label="Rút 1 lá từ chồng bài, còn ') + V.deck.length + tr(' lá">') + A.back() + '<span class="cnt">' + V.deck.length + '</span></button>';
    // chồng bài đã trả: màu xám, nằm riêng ở góc dưới chợ; hết chồng rút thì được xáo lại và lên màu
    const dn = V.discard.length;
    s += '<div id="dump" class="dead' + (dn ? '' : ' none') + (dumped ? ' fresh' : '') + tr('" role="img" title="Bài đã bỏ. Hết chồng rút thì xáo lại để dùng tiếp." aria-label="Chồng bài đã bỏ: ') + dn + '">' + V.discard.slice(-3).map(function (c) { return A.card(c); }).join('') + (dn ? '<span class="cnt">' + dn + '</span>' : '') + '</div>';
    $('#market').innerHTML = s;
  }
  // bỏ các lá này vào chồng bài đã trả: hiện đủ màu rồi phai dần sang xám
  let dumped = false;
  function dump(cards) { V.discard = V.discard.concat(cards); dumped = true; renderMarket(); dumped = false; }
  // chồng bỏ trên điện thoại dựng đứng, trên máy tính nằm ngang
  const upright = function (r) { return !!r && r.height > r.width; };
  function renderHand(ghost) { C.glide('.hg', 'data-c', function () { drawHand(ghost); }); }
  function drawHand(ghost) {
    const h = V.P[0].hand, have = CARDS.filter(function (c) { return h[c] > 0; }), mid = (have.length - 1) / 2;
    $('#hand').innerHTML = have.length ? have.map(function (c, i) {
      const layers = Math.min(4, h[c]);
      let s = '';
      for (let k = 0; k < layers; k++) s += A.card(c, true).replace('class="tc"', 'class="tc" style="transform:translate(' + (k * 3) + 'px,' + (-k * 3) + 'px)' + (ghost === c && k === layers - 1 ? ';visibility:hidden' : '') + '"');
      return '<button type="button" class="hg' + (pick === c ? ' on' : '') + (ghost === c && h[c] === 1 ? ' ghost' : '') + '" data-c="' + c + '" style="--a:' + ((i - mid) * 3.4).toFixed(1) + 'deg;--y:' + (Math.pow(i - mid, 2) * 1.3).toFixed(1) + 'px" aria-label="' + h[c] + tr(' lá ') + T.COLOR_NAME[c] + '">' + s + '<span class="n">' + h[c] + '</span></button>';
    }).join('') : tr('<span class="hand-empty">Chưa có lá nào trên tay</span>');
  }
  // vé của bạn đã nối xong: id -> 1 (toàn tuyến của mình) hoặc 2 (nhờ mượn tuyến qua nhà ga)
  function ticketState(S) {
    // nhà ga cho mượn tuyến của người khác: chọn cách mượn có lợi nhất như lúc tính điểm cuối ván
    const via = Object.keys(S.station).some(function (c) { return S.station[c] === 0; }) ? E.bestStations(S, 0).use : null, done = {};
    S.P[0].tickets.forEach(function (id) {
      const t = T.TICKETS[id];
      if (E.connected(S, 0, t.a, t.b)) done[id] = 1; else if (via && E.connected(S, 0, t.a, t.b, via)) done[id] = 2;
    });
    return { done: done, use: via };
  }
  function renderTickets() {
    const st = ticketState(V).done;
    showArc(null);
    $('#tickets').innerHTML = V.P[0].tickets.map(function (id) {
      const t = T.TICKETS[id], own = st[id] === 1, done = !!st[id], lost = !done && V.phase === 'over';
      return '<li tabindex="0" data-t="' + id + '" class="' + (done ? 'done' : lost ? 'lost' : '') + (done && !own ? ' via' : '') + '"' + (done && !own ? tr(' title="Hoàn thành nhờ mượn tuyến qua nhà ga"') : '') + '><i>' + (done ? '✓' : lost ? '✕' : '') + '</i><span>' + cityName(t.a) + ' → ' + cityName(t.b) + '</span><b>' + t.pts + '</b></li>';
    }).join('');
    // hai đầu của vé chưa xong được đóng khung để liếc là thấy, các thành phố còn lại chỉ là chữ nhạt
    const want = {};
    V.P[0].tickets.forEach(function (id) { if (!st[id]) want[T.TICKETS[id].a] = want[T.TICKETS[id].b] = 1; });
    $$('#names [data-l]').forEach(function (e) { e.classList.toggle('want', !!want[e.dataset.l]); });
    placeNames();
  }
  function renderStatus() {
    const st = $('#status');
    let msg;
    if (V.phase === 'setup') msg = tr('Chọn vé đích để bắt đầu');
    else if (V.phase === 'over') msg = tr('Ván đấu kết thúc');
    else if (V.cur === 0) msg = V.sub === 1 ? tr('Rút thêm 1 lá nữa') : tr('Đến lượt bạn');
    else msg = V.names[V.cur] + tr(' đang đi…');
    if (V.final > 0 && V.phase !== 'over') msg = tr('Lượt cuối! ') + msg;
    st.textContent = note || msg;
    st.classList.toggle('ai', !!note);
    st.classList.toggle('me', !note && V.cur === 0 && V.phase === 'play');
    document.body.classList.toggle('last-round', V.final > 0 && V.phase !== 'over');
    $('#log').innerHTML = V.log.slice(-3).map(function (l) { return '<li></li>'; }).join('');
    V.log.slice(-3).forEach(function (l, i) { $('#log').children[i].textContent = l.msg; });
  }
  function renderAll() {
    if (!V) return;
    renderBoard(); renderPlayers(); renderMarket(); renderHand(); renderTickets(); renderStatus(); renderEnds(); renderTrack();
    $('#bResult').hidden = V.phase !== 'over';
  }

  /* ---------- bảng hỏi trên bản đồ ---------- */
  function sheet(html, mid, handler) {
    sheetEl.hidden = false;
    sheetEl.className = mid ? 'mid' : '';
    sheetEl.innerHTML = '<div class="box">' + html + '</div>';
    onSheet = handler;
  }
  function closeSheet() { if (V) showArc(null); sheetEl.hidden = true; sheetEl.innerHTML = ''; onSheet = null; }
  sheetEl.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (b && b.classList.contains('x')) return closeSheet();
    if (b && b.dataset.k != null && C.again(e)) return;
    if (b && onSheet) onSheet(b);
  });
  const xBtn = tr('<button type="button" class="x" aria-label="Đóng">') + C.icon('close') + '</button>';
  // Các cách trả bài. Mặc định chỉ hiện cách tốn ít Đầu máy nhất của mỗi màu (và trả toàn Đầu máy); các cách khác mở, đóng bằng một nút
  function payButtons(opts, all) {
    const first = {};
    const basic = opts.map(function (o) { if (all || o.color === null) return true; if (first[o.color]) return false; first[o.color] = 1; return true; });
    const hidden = basic.filter(function (x) { return !x; }).length;
    return '<div class="row pays">' + opts.map(function (o, i) {
      return '<button type="button" class="pay' + (basic[i] ? '' : ' alt') + '"' + (basic[i] ? '' : ' hidden') + ' aria-pressed="false" data-o="' + i + tr('" aria-label="Trả ') + (o.n ? o.n + tr(' lá ') + T.COLOR_NAME[o.color] : '') + (o.loco ? ' ' + o.loco + tr(' Đầu máy') : '') + '">' +
        (o.n ? A.card(o.color) + '<b>×' + o.n + '</b>' : '') + (o.loco ? A.card('loco') + '<b>×' + o.loco + '</b>' : '') + '</button>';
    }).join('') + '</div>' + (hidden ? '<div class="row"><button type="button" class="cbtn line" data-more="1" aria-expanded="false">' + tr('Dùng nhiều Đầu máy hơn') + '</button></div>' : '');
  }
  // Bảng trả bài dùng chung cho tuyến, nhà ga và phần trả thêm ở đường hầm: bấm một cách để chọn, đổi bao nhiêu lần cũng được.
  // Chỉ nút chính (#payGo) mới thật sự trả. o: {go: chữ nút chính, side: nút phụ, sel: cách chọn sẵn, all, mid, foot, on(i): vừa chọn, done(i), other(nút)}
  function paySheet(head, opts, o) {
    let sel = -1;
    const pays = function () { return Array.from(sheetEl.querySelectorAll('.pay')); };
    const choose = function (i) {
      sel = i; $('#payGo').disabled = i < 0;
      pays().forEach(function (x) { const on = +x.dataset.o === i; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      if (o.on) o.on(i);
    };
    sheet(head + payButtons(opts, o.all) + '<div class="row end">' + o.side + '<button type="button" class="cbtn" id="payGo" disabled>' + o.go + '</button></div>' + (o.foot || ''), o.mid, function (b) {
      if (b.id === 'payGo') { if (sel >= 0) o.done(sel); return; }
      if (b.dataset.back) { C.sfx('click'); return closeSheet(); }
      if (b.dataset.o != null) { C.sfx('click'); return choose(+b.dataset.o); }
      if (b.dataset.more) {
        const open = b.getAttribute('aria-expanded') !== 'true';
        C.sfx('click');
        pays().forEach(function (x) { if (x.classList.contains('alt')) x.hidden = !open; });
        b.setAttribute('aria-expanded', String(open)); b.textContent = open ? tr('Thu gọn') : tr('Dùng nhiều Đầu máy hơn');
        // thu gọn mà cách đang chọn bị ẩn thì quay về cách ít Đầu máy nhất của màu đó
        if (!open && sel >= 0 && pays()[sel].hidden) choose(opts.findIndex(function (x) { return x.color === opts[sel].color; }));
        return;
      }
      if (o.other) o.other(b);
    });
    choose(o.sel == null ? -1 : o.sel);
  }
  // Chọn sẵn khi không có gì phải nghĩ: chỉ có một màu trả được, hoặc bạn đang nhấc đúng màu đó trên tay
  function firstWay(opts) {
    const cs = opts.map(function (o) { return o.color; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    return pick && cs.indexOf(pick) >= 0 ? opts.findIndex(function (o) { return o.color === pick; }) : cs.length < 2 ? 0 : -1;
  }
  const backBtn = tr('<button type="button" class="cbtn line" data-back="1">Quay lại</button>');
  function showPay(id) {
    const R = T.ROUTES[id], opts = E.payOptions(G, 0, id);
    paySheet(xBtn + '<h3>' + cityName(R.a) + ' – ' + cityName(R.b) + '</h3><p>' + R.len + tr(' ô ') + T.COLOR_NAME[R.color].toLowerCase() + tr(', được ') + T.SCORE[R.len] + tr(' điểm') +
      (R.color === 'gray' ? tr('. Các lá phải cùng một màu') : '') + (R.ferry ? tr('. <b>Phà</b>: cần ít nhất ') + R.ferry + tr(' Đầu máy', 'locoEnd') : '') + '.</p>' +
      (R.tunnel ? tr('<p class="tun"><b>Đường hầm</b>: đặt bài xong thì lật 3 lá trên chồng bài. Cứ mỗi lá trùng màu bạn trả, hoặc là Đầu máy, bạn phải trả thêm 1 lá.</p>') + '<p class="spare" id="spare" aria-live="polite"></p>' : ''), opts,
    { go: R.tunnel ? tr('Đào hầm') : tr('Xây tuyến', 'goClaim'), side: backBtn, sel: firstWay(opts), on: R.tunnel ? function (i) { showSpare(opts[i]); } : null, done: function (i) { act(function () { return E.claim(G, id, opts[i]); }); } });
  }
  // điền số và màu vào câu đã dịch: fill('Trả {n} lá', { n: 2 })
  const fill = function (s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); };
  // số lá còn lại dùng để trả thêm được sau khi đã đặt cách trả o (toàn Đầu máy thì chỉ Đầu máy mới tính)
  const spareOf = function (o) { const h = G.P[0].hand; return (o.color ? h[o.color] - o.n : 0) + h.loco - o.loco; };
  // trước khi đào: cho biết còn dư mấy lá, tức là chịu được mấy lá trúng. Lật tối đa 3 lá nên dư từ 3 là chắc chắn qua
  function showSpare(o) {
    const e = $('#spare'), n = o ? spareOf(o) : 0;
    e.className = 'spare' + (!o ? '' : n >= 3 ? ' ok' : n ? ' risk' : ' none');
    e.textContent = !o ? '' : fill(n >= 3 ? tr('Bạn còn {n} lá để trả thêm: chắc chắn qua được.') : n ? tr('Bạn còn {n} lá để trả thêm. Trúng nhiều hơn thì mất lượt, bài được trả lại.') : tr('Bạn không còn lá nào để trả thêm. Chỉ cần trúng 1 lá là mất lượt, bài được trả lại.'), { n: n });
  }
  function onRoute(id) {
    if (!G || busy) return;
    const R = T.ROUTES[id];
    if (G.owner[id] >= 0) return C.toast(G.names[G.owner[id]] + tr(' đã xây tuyến này.'));
    if (!myTurn()) return C.toast(tr('Chưa đến lượt bạn.'));
    if (G.sub === 1) return C.toast(tr('Bạn đang rút bài, hãy rút lá thứ hai.'));
    if (E.isBlocked(G, id, 0)) return C.toast(G.n <= 3 ? tr('Ván 2–3 người: tuyến đôi chỉ dùng được một bên.') : tr('Bạn đã xây một bên của tuyến đôi này.'));
    if (G.P[0].trains < R.len) return C.toast(tr('Bạn không còn đủ ') + R.len + tr(' toa tàu.'));
    if (!E.payOptions(G, 0, id).length) return C.toast(tr('Chưa đủ bài: cần ') + R.len + tr(' lá ') + (R.color === 'gray' ? tr('cùng một màu') : T.COLOR_NAME[R.color].toLowerCase()) + (R.ferry ? tr(', trong đó ') + R.ferry + tr(' Đầu máy', 'locoEnd') : tr(' (Đầu máy thay được)')) + '.', 3200);
    showPay(id);
  }
  function onCity(id) {
    if (!G || busy) return;
    if (G.station[id] !== undefined) return C.toast(tr('Nhà ga của ') + G.names[G.station[id]] + '.');
    if (!myTurn() || G.sub !== 0) return C.toast(cityName(id));
    if (G.P[0].stations <= 0) return C.toast(tr('Bạn đã dùng hết nhà ga.'));
    const opts = E.stationOptions(G, 0, id), k = E.stationCost(G, 0);
    if (!opts.length) return C.toast(tr('Đặt ga ở ') + cityName(id) + tr(' cần ') + k + tr(' lá cùng màu.'));
    paySheet(xBtn + tr('<h3>Đặt nhà ga ở ') + cityName(id) + tr('?</h3><p>Tốn ') + k + tr(' lá cùng màu. Ga cho bạn mượn 1 tuyến của người khác khi tính vé. Mỗi ga chưa đặt được 4 điểm.</p>'), opts,
      { go: tr('Đặt nhà ga'), side: backBtn, sel: firstWay(opts), done: function (i) { act(function () { return E.station(G, id, opts[i]); }); } });
  }
  function showTickets() {
    const pd = G.pend[0], chosen = {};
    sheet('<h3>' + (G.phase === 'setup' ? tr('Chọn vé đích') : tr('Vé đích mới')) + tr('</h3><p>Giữ ít nhất ') + pd.min + tr(' vé. Nối được thì cộng điểm, không nối được thì bị trừ.</p><div class="tks">') +
      pd.ids.map(function (id) { return '<button type="button" data-k="' + id + '" aria-pressed="false">' + A.ticket(T.TICKETS[id]) + '</button>'; }).join('') +
      tr('</div><div class="row"><button type="button" class="cbtn" id="keep" disabled>Giữ vé đã chọn</button></div>'), false, function (b) {
      if (b.dataset.k != null) {
        const id = +b.dataset.k;
        chosen[id] = !chosen[id];
        b.classList.toggle('on', chosen[id]); b.setAttribute('aria-pressed', String(chosen[id]));
        const n = pd.ids.filter(function (i) { return chosen[i]; }).length, k = $('#keep');
        k.disabled = n < pd.min; k.textContent = n ? tr('Giữ ') + n + tr(' vé', 'sel') : tr('Giữ vé đã chọn');
        C.sfx('click');
        return;
      }
      if (b.id !== 'keep') return;
      const keep = pd.ids.filter(function (i) { return chosen[i]; });
      pd.ids.forEach(function (i) { highlight([T.TICKETS[i].a, T.TICKETS[i].b], false); });
      if (G.phase === 'setup') {
        E.keepTickets(G, 0, keep); G.ev = []; closeSheet(); V = snap(); renderAll(); C.sfx('train'); loop();
      } else act(function () { return E.keepTickets(G, 0, keep); });
    });
    sheetEl.querySelectorAll('[data-k]').forEach(function (b) {
      const t = T.TICKETS[+b.dataset.k];
      b.onpointerenter = b.onfocus = function () { highlight([t.a, t.b], true); showArc(+b.dataset.k); };
      b.onpointerleave = b.onblur = function () { highlight([t.a, t.b], false); showArc(null); };
    });
  }
  function flips(cards, color) {
    return '<div class="flips">' + cards.map(function (c, i) {
      const hit = c === 'loco' || (color && c === color);
      return '<span class="flip' + (hit ? ' hit' : '') + '" style="--d:' + (i * 0.28) + 's"><span>' + A.card(c) + '</span><span>' + A.back() + '</span>' + (hit ? '<b class="p1">+1</b>' : '') + '</span>';
    }).join('') + '</div>';
  }
  // ba lá lật lên với âm cao dần, lá trùng màu thì thêm tiếng trầm đúng lúc nó rung đỏ
  function flipSounds(cards, color) {
    const my = token, at = function (ms, name, step) { setTimeout(function () { if (my === token) C.sfx(name, step); }, ms); };
    cards.forEach(function (c, i) { at(i * 280 + 200, 'flip', i * 2); if (c === 'loco' || (color && c === color)) at(i * 280 + 880, 'deny'); });
  }
  function showTunnel() {
    const t = G.tunnel, ways = t.ways || (t.more ? [t.more] : []), col = t.pay.color;
    const quit = function () { act(function () { return E.tunnelPay(G, false); }); };
    const R = T.ROUTES[t.route], word = { n: t.extra, c: '<b>' + T.COLOR_NAME[col || 'loco'] + '</b>', k: spareOf(t.pay) };
    const head = tr('<h3>Đường hầm ') + cityName(R.a) + ' – ' + cityName(R.b) + '</h3>' + flips(t.revealed, col) + '<p class="late">' +
      fill(col ? tr('Bạn trả bằng bài {c}. Lật trúng {n} lá {c} hoặc Đầu máy nên phải trả thêm {n} lá.') : tr('Bạn trả toàn {c}. Lật trúng {n} lá {c} nên phải trả thêm {n} lá.'), word) +
      (ways.length ? '' : '</p><p class="late"><b>' + (word.k ? fill(tr('Bạn chỉ còn {k} lá trả được, không đủ.'), word) : tr('Bạn không còn lá nào để trả.')) + '</b> ' + tr('Bài vừa đặt được trả lại hết cho bạn, chỉ mất lượt này.')) + '</p>';
    flipSounds(t.revealed, col);
    if (!ways.length) return sheet(head + tr('<div class="row end"><button type="button" class="cbtn" data-pay="0">Nhận lại bài, hết lượt</button></div>'), true, function (b) { if (b.dataset.pay) quit(); });
    // trả thêm bằng lá cùng màu hoặc Đầu máy tuỳ bạn; bỏ hầm thì mất lượt nên hỏi lại một lần, vẫn quay lại được
    paySheet(head, ways.map(function (w) { return { color: w.n ? col : null, n: w.n, loco: w.loco }; }), {
      all: true, mid: true, sel: 0, go: tr('Trả thêm và xây'), side: tr('<button type="button" class="cbtn line" data-pay="0">Bỏ hầm (mất lượt)</button>'),
      foot: tr('<div class="row end" id="giveUp" hidden><p>Bài được trả lại hết, nhưng tuyến chưa xây và bạn mất lượt này.</p><button type="button" class="cbtn line" data-stay="1">Quay lại</button><button type="button" class="cbtn" data-give="1">Bỏ hầm</button></div>'),
      done: function (i) { act(function () { return E.tunnelPay(G, true, i); }); },
      other: function (b) {
        if (b.dataset.give) return quit();
        C.sfx('click');
        const ask = b.dataset.pay === '0';
        sheetEl.querySelector('.pays').hidden = ask; sheetEl.querySelector('.row.end').hidden = ask; $('#giveUp').hidden = !ask;
      }
    });
  }
  function showEnd(first) {
    const R = G.result, win = R.winners.indexOf(0) >= 0;
    let rows = '';
    R.rank.forEach(function (p) {
      const x = R.players[p], isWin = R.winners.indexOf(p) >= 0;
      rows += '<tr class="' + (isWin ? 'win' : '') + '"><td><span class="dot" style="background:' + pc(p).c + '"></span>' + G.names[p] + (isWin ? C.icon('trophy') : '') + '</td><td>' + x.routePts + '</td><td>' + (x.ticketPts > 0 ? '+' : '') + x.ticketPts + '</td><td>' + x.stationPts + '</td><td>' + (x.bonus ? '+10' : '0') + ' <small>(' + x.longest + tr(' toa)') + '</small></td><td class="tot">' + x.total + '</td></tr>' +
        '<tr class="sub ' + (isWin ? 'win' : '') + '"><td colspan="6">' + x.tickets.map(function (t) { return (t.done ? '<i class="yes">✓</i> ' : '<i class="no">✕</i> ') + cityName(t.a) + '–' + cityName(t.b) + ' ' + t.pts; }).join(' &nbsp; ') + '</td></tr>';
    });
    sheet('<h3>' + (win ? (R.winners.length > 1 ? tr('Hoà! Bạn đồng hạng nhất') : tr('Bạn thắng!')) : R.winners.map(function (p) { return G.names[p]; }).join(', ') + tr(' thắng')) + '</h3>' +
      tr('<table class="score"><thead><tr><th>Người chơi</th><th>Tuyến</th><th>Vé</th><th>Ga</th><th>Đường dài nhất</th><th>Tổng</th></tr></thead><tbody>') + rows + '</tbody></table>' +
      tr('<div class="row"><button type="button" class="cbtn line" data-a="map">Xem bản đồ</button><button type="button" class="cbtn" data-a="new">Ván mới</button></div>'), true,
    function (b) {
      if (b.dataset.a === 'new') return showLobby();
      if (b.dataset.a !== 'map') return;
      closeSheet();
      const via = R.players.some(function (x) { return x.via && Object.keys(x.via).length; });
      C.toast(tr('Nền vàng: đường dài nhất.') + (via ? tr(' Quầng đứt nét: tuyến mượn qua nhà ga.') : ''), 5000);
    });
    if (first) sheetEl.querySelectorAll('td.tot').forEach(function (td, i) { C.fx.countUp(td, 0, +td.textContent, 700 + i * 250); });
  }
  // cuối ván: ánh sáng chạy dọc đường dài nhất trước khi mở bảng điểm
  async function showLongest(my) {
    const best = G.result.players.filter(function (x) { return x.bonus && x.path; });
    if (calm() || !best.length) return;
    C.toast(tr('Đường dài nhất: ') + best.map(function (x) { return G.names[x.p]; }).join(', ') + ', ' + best[0].longest + tr(' ô liền nhau, +10 điểm'), 3600);
    const n = best[0].path.ids.length;
    for (let i = 0; i < Math.min(n, 11); i++) setTimeout(function () { if (my === token) C.sfx('note', i); }, i * 1700 / Math.min(n, 11));
    await Promise.all(best.map(function (x) { return lightTrail(x.path.ids, x.path.from, 1800); }));
    if (my !== token) return;
    best.forEach(function (x) { plusScore(T.ROUTES[x.path.ids[x.path.ids.length - 1]], x.p, 10); });
    await C.pause(900);
  }
  // vé vừa nối xong: đường sáng chạy qua các tuyến, dòng vé nảy lên và bung sao, chuông nhà ga
  async function celebrate(before, my) {
    if (calm()) return;
    const now = ticketState(V), news = V.P[0].tickets.filter(function (id) { return now.done[id] && !before.done[id]; });
    if (!news.length) return;
    renderAll();
    for (const id of news) {
      const t = T.TICKETS[id], li = $('#tickets li[data-t="' + id + '"]');
      highlight([t.a, t.b], true); C.sfx('bell');
      C.toast(tr('Xong vé ') + cityName(t.a) + ' → ' + cityName(t.b) + ': +' + t.pts + tr(' điểm cuối ván'), 2600);
      li.scrollIntoView({ block: 'nearest' });
      C.fx.play(li, [{ scale: 1 }, { scale: 1.09, offset: 0.3 }, { scale: 0.98, offset: 0.6 }, { scale: 1 }], { duration: 620, easing: 'ease-out' });
      C.fx.burst(rectOf(li), 'star', ['#ffd257', '#fff0b0'], 12);
      await lightTrail(E.pathBetween(V, 0, t.a, t.b, now.use), t.a, 1000);
      highlight([t.a, t.b], false);
      if (my !== token) return;
    }
  }

  /* ---------- hoạt ảnh ---------- */
  const rectOf = function (sel) { const n = typeof sel === 'string' ? $(sel) : sel; return n ? n.getBoundingClientRect() : null; };
  // nhấc lá bài lên rồi trượt vào chỗ; "to" là thẻ dựng thì xoay theo
  function fly(from, to, front, o) {
    o = o || {};
    if (calm() || !from || !to) return Promise.resolve();
    const d = document.createElement('div');
    d.className = 'fly';
    d.style.cssText = 'left:' + from.left + 'px;top:' + from.top + 'px;width:' + from.width + 'px;height:' + from.height + 'px';
    d.innerHTML = '<div class="in"><span>' + front + '</span>' + (o.flip ? '<span>' + A.back(o.upright) + '</span>' : '') + '</div>';
    $('#fx').appendChild(d);
    const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height / 2 - from.top - from.height / 2;
    const rot = o.rot || 0, k = rot ? to.width / from.height : to.width / from.width, dur = pace * C.slow * (o.dur || 520);
    if (o.flip) d.firstChild.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }], { duration: dur * 0.6, fill: 'both', easing: 'ease-out' });
    const a = d.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)' },
      { transform: 'translate(' + dx * 0.12 + 'px,' + (dy * 0.08 - 34) + 'px) scale(1.18) rotate(' + (rot * 0.15 - 5) + 'deg)', offset: 0.3 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ') rotate(' + rot + 'deg)' }
    ], { duration: dur, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
    return new Promise(function (res) {
      let done = false;
      const end = function () { if (done) return; done = true; d.remove(); res(); };
      a.onfinish = end; setTimeout(end, dur + 250);
    });
  }
  function smoke(x, y) {
    const p = toScreen(x, y - 16);
    puffs.push({ x: p.x, y: p.y, s: p.s, t: performance.now() });
    wakeSmoke();
  }
  function runTrain(r, p) {
    if (calm()) { placeTrain(r, p); return Promise.resolve(); }
    // toa rơi xuống cũng ở lớp #anim; chạy xong cả đoàn mới ghép vào bản đồ một lần
    const loco = el('g'), fall = el('g'), cars = trainGroup(r, p);
    $('#anim').append(fall, loco);
    const dur = (380 + r.len * 150) * pace * C.slow, done = [], way = [];
    // đầu máy đi bằng WAAPI (card đồ hoạ tự di chuyển). Đổi transform bằng JS mỗi khung thì trình duyệt phải sắp lại cả bản đồ, máy yếu sẽ giật
    for (let k = 0; k <= 24; k++) { const q = r.at(k / 24); way.push({ transform: 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)' }); }
    let t0 = null, last = 0, turn = 999;
    C.sfx('train');
    return new Promise(function (res) {
      let ended = false;
      const finish = function () {
        if (ended) return; ended = true;
        r.slots.forEach(function (c, k) { putCar(cars, r, k, p); });
        loco.remove(); fall.remove(); res();
      };
      const step = function (now) {
        if (ended) return;
        if (t0 === null) { t0 = now; loco.animate(way, { duration: dur, fill: 'forwards' }); }
        const f = Math.min(1, (now - t0) / dur), at = r.at(f);
        if (Math.abs(at.ang - turn) > 4) { turn = at.ang; loco.innerHTML = A.locoPiece(0, 0, turn, 40, pc(p)); }
        r.slots.forEach(function (c, k) {
          if (!done[k] && f >= Math.min(1, (k + 0.5) / r.len + 0.16)) { done[k] = 1; putCar(fall, r, k, p, 'car-in'); C.sfx('piece', k); }
        });
        if (now - last > 90) { last = now; smoke(at.x, at.y); }
        if (f < 1) requestAnimationFrame(step); else setTimeout(finish, 180);
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 900);
    });
  }
  function plusScore(r, p, pts) {
    if (calm()) return;
    const m = r.at(0.5), g = el('g', {}, '<text class="plus" x="' + m.x + '" y="' + (m.y - 20) + '" text-anchor="middle" fill="' + pc(p).l + '">+' + pts + '</text>');
    $('#anim').appendChild(g);
    setTimeout(function () { g.remove(); }, 1400);
  }
  const panel = function (p) { return $('.pl[data-p="' + p + '"]'); };
  async function payCards(p, cards) {
    const jobs = [], my = token;
    const count = {};
    cards.forEach(function (c) { V.P[p].hand[c]--; });
    const to = rectOf('#dump');
    cards.slice(0, 6).forEach(function (c, i) {
      let from;
      if (p === 0) from = rectOf('.hg[data-c="' + c + '"] .tc') || rectOf('#hand');
      else { const r = rectOf(panel(p)); from = r && { left: r.left + r.width / 2 - 20, top: r.top + 8, width: 40, height: 62 }; }
      count[c] = 1;
      jobs.push(wait(i * 90).then(function () { C.sfx('deal'); return fly(from, to, A.card(c, true) + (c === 'loco' ? '<i class="shim"></i>' : ''), { rot: upright(to) ? 0 : -90, dur: 430 }); }));
    });
    if (p === 0) renderHand();
    await Promise.all(jobs);
    if (my === token) dump(cards);
  }
  async function animate(my) {
    const ev = G.ev.splice(0);
    for (const e of ev) {
      if (my !== token) return;
      if (e.t === 'draw') {
        const deckSide = e.slot < 0, src = deckSide ? $('#deck') : $('.fu[data-i="' + e.slot + '"]');
        const from = rectOf(src);
        if (!deckSide) { V.faceUp[e.slot] = null; renderMarket(); } else V.deck.pop();
        C.sfx('deal');
        V.P[e.p].hand[e.card]++;
        if (e.p === 0) {
          renderHand(e.card);
          const tc = document.querySelectorAll('.hg[data-c="' + e.card + '"] .tc'), to = tc.length ? rectOf(tc[tc.length - 1]) : null;
          await fly(from, to, A.card(e.card), { rot: 90, flip: deckSide, dur: 620 });
          renderHand();
        } else {
          const r = rectOf(panel(e.p));
          await fly(from, r && { left: r.left + r.width / 2 - 18, top: r.top + r.height / 2 - 12, width: 36, height: 23 }, deckSide ? A.back() : A.card(e.card), { dur: 480 });
          renderPlayers();
        }
      } else if (e.t === 'refill') {
        const slot = $('.fu[data-i="' + e.slot + '"]');
        if (e.card) {
          C.sfx('flip');
          await fly(rectOf('#deck'), rectOf(slot), A.card(e.card), { flip: true, dur: 380 });
          if (my !== token) return;
          V.deck.pop();
        }
        V.faceUp[e.slot] = e.card; renderMarket();
      } else if (e.t === 'reshuffle') {
        // hết chồng rút: chồng bỏ được xáo lại thành chồng rút mới
        const from = rectOf('#dump'), back = V.discard.slice(-4), up = upright(from);
        V.discard = []; renderMarket();
        C.toast(tr('Hết chồng bài: xáo lại ') + e.n + tr(' lá đã bỏ thành chồng mới.'));
        await Promise.all(back.map(function (c, i) { return wait(i * 90).then(function () { return fly(from, rectOf('#deck'), '<b class="regain">' + A.card(c, up) + '</b>', { rot: up ? -90 : 0, dur: 520 }); }); }));
        if (my !== token) return;
        V.deck = new Array(e.n).fill('red'); renderMarket();
        await C.fx.riffle(rectOf('#deck'), A.back());
        await wait(150);
      } else if (e.t === 'flush') {
        C.toast(tr('Có 3 Đầu máy lật ngửa: bỏ cả 5 lá và lật lại.'));
        await wait(700);
        if (my !== token) return;
        const to = rectOf('#dump'), old = V.faceUp.slice(), at = old.map(function (c, i) { return rectOf('.fu[data-i="' + i + '"]'); });
        V.faceUp = [null, null, null, null, null]; renderMarket();
        await Promise.all(old.map(function (c, i) { return c ? wait(i * 70).then(function () { C.sfx('deal'); return fly(at[i], to, A.card(c, false), { rot: upright(to) ? 90 : 0, dur: 420 }); }) : null; }));
        if (my !== token) return;
        dump(old.filter(Boolean));
        V.faceUp = G.faceUp.slice(); renderMarket();
      } else if (e.t === 'claim') {
        const r = T.ROUTES[e.route];
        await payCards(e.p, e.cards);
        if (my !== token) return;
        drawn[e.route] = 1; V.owner[e.route] = e.p;
        const node = svg.querySelector('[data-r="' + e.route + '"]');
        node.classList.add('taken'); node.classList.remove('can');
        await runTrain(r, e.p);
        if (my !== token) return;
        V.P[e.p].trains -= r.len; V.P[e.p].score += T.SCORE[r.len];
        renderPlayers(); renderTrack();
        C.fx.countUp($('.sc', panel(e.p)), V.P[e.p].score - T.SCORE[r.len], V.P[e.p].score);
        plusScore(r, e.p, T.SCORE[r.len]);
        await wait(350);
      } else if (e.t === 'station') {
        await payCards(e.p, e.cards);
        if (my !== token) return;
        stDrawn[e.city] = 1; V.station[e.city] = e.p;
        $('#stations').appendChild(stationAt(e.city, e.p, true));
        C.sfx('piece');
        C.fx.ring(rectOf(svg.querySelector('[data-c="' + e.city + '"]')), pc(e.p).c);
        await wait(600);
      } else if (e.t === 'tickets') {
        if (e.p !== 0) await C.pause(600);
      } else if (e.t === 'tunnel') {
        // đường hầm của bạn còn chờ trả thêm: bảng có nút sẽ mở ngay sau đó (showTunnel), không lật 3 lá hai lần
        if (e.p === 0 && G.phase === 'tunnel') continue;
        sheet(tr('<h3>Đường hầm ') + cityName(T.ROUTES[e.route].a) + ' – ' + cityName(T.ROUTES[e.route].b) + '</h3>' + flips(e.revealed, e.color) + '<p class="late' + (e.extra ? '' : ' ok') + '">' + G.names[e.p] + (e.extra ? tr(' phải trả thêm ') + e.extra + tr(' lá.') : tr(' không trúng lá nào, qua hầm luôn!')) + '</p>', true);
        flipSounds(e.revealed, e.color);
        await C.pause(2600);
        if (my !== token) return; // đã sang ván khác: đừng đóng nhầm bảng của ván mới
        closeSheet();
      } else if (e.t === 'tunnelFail') {
        C.sfx('out');
        C.toast(G.names[e.p] + tr(' không qua được đường hầm: nhận lại bài, mất lượt.'));
        await wait(600);
      } else if (e.t === 'final') {
        C.sfx('whistle');
        await C.fx.banner('🚂', tr('Lượt cuối!'), '#7a2e1d');
      } else if (e.t === 'over') {
        C.sfx('win');
        await C.fx.banner('🏁', tr('Tính điểm'), '#7a2e1d');
        if (my !== token) return;
        await showLongest(my);
      }
    }
  }

  /* ---------- nhịp chơi ---------- */
  async function act(fn) {
    if (busy || !G) return;
    const before = ticketState(V), r = fn();
    if (!r.ok) return C.toast(r.msg);
    const my = token;
    busy = true; pick = null; closeSheet();
    Object.keys(fresh).forEach(function (k) { delete fresh[k]; });
    renderBoard(); renderMarket();
    await animate(my);
    if (my !== token) return;
    V = snap();
    await celebrate(before, my);
    if (my !== token) return;
    busy = false; renderAll();
    loop();
  }
  async function loop() {
    if (busy || !G) return;
    const my = token;
    if (G.phase === 'over') { C.setPlaying(false); V = snap(); renderAll(); showEnd(true); return; }
    if (G.pend[0]) { renderAll(); showTickets(); return; }
    if (G.phase === 'tunnel' && G.tunnel.p === 0) { renderAll(); showTunnel(); return; }
    if (G.cur !== 0) { await aiMove(my); return; }
    if (!E.canAct(G, 0)) {
      C.toast(tr('Bạn không còn nước đi nên bỏ lượt.'));
      E.pass(G); G.ev = []; V = snap(); renderAll();
      setTimeout(function () { if (my === token) loop(); }, calm() ? 0 : 900);
      return;
    }
    renderAll();
  }

  // nước đi của máy: nghĩ, chỉ ra việc định làm, diễn hoạt ảnh chậm, rồi giữ lại cho người chơi xem
  async function aiMove(my) {
    const p = G.cur, second = G.sub === 1, before = ticketState(V);
    busy = true; note = second ? G.names[p] + tr(' rút lá thứ hai…') : G.names[p] + tr(' đang suy nghĩ…'); renderAll();
    await C.pause(second ? 300 : 800);
    if (my !== token) return;
    const mark = G.log[G.log.length - 1];
    if (!E.aiStep(G, p)) E.pass(G);
    const text = G.log.slice(G.log.indexOf(mark) + 1).map(function (m) { return m.msg; }).join(' ');
    note = text; renderStatus();
    const draw = G.ev.filter(function (e) { return e.t === 'draw'; })[0];
    const claim = G.ev.filter(function (e) { return e.t === 'claim'; })[0];
    if (draw) {
      const src = draw.slot < 0 ? $('#deck') : $('.fu[data-i="' + draw.slot + '"]');
      if (src) src.classList.add('ai-pick');
    }
    if (claim) showRoute(claim.route);
    await C.pause(700);
    if (my !== token) return;
    pace = 1.25;
    await animate(my);
    pace = 1;
    $$('.ai-pick').forEach(function (n) { n.classList.remove('ai-pick'); });
    if (my !== token) return;
    V = snap(); renderAll();
    await celebrate(before, my);
    if (my !== token) return;
    await C.pause(draw ? 800 : 1900);
    if (my !== token) return;
    note = ''; busy = false; renderAll();
    loop();
  }
  // đánh dấu tuyến máy vừa xây và kéo bản đồ tới đó nếu đang bị khuất
  function showRoute(id) {
    fresh[id] = 1;
    const m = T.ROUTES[id].at(0.5), q = toScreen(m.x, m.y), box = wrap.getBoundingClientRect();
    if (q.x < box.left + 40 || q.x > box.right - 40 || q.y < box.top + 60 || q.y > box.bottom - 40) { vb.x = m.x - vb.w / 2; vb.y = m.y - viewH() / 2; setVB(); }
    renderBoard();
  }

  /* ---------- bắt đầu, thoát ---------- */
  function showLock() { $('#lvChip').textContent = G ? C.levelName(level) : ''; $('#lvChip').hidden = !G; }
  function reset() { token++; note = ''; pace = 1; Object.keys(fresh).forEach(function (k) { delete fresh[k]; }); busy = false; pick = null; closeSheet(); $('#fx').innerHTML = ''; }
  function newGame(n, lv, color, seed) {
    reset();
    level = lv; C.store.set('ttr-level', lv);
    const others = Object.keys(PC).filter(function (c) { return c !== color; }).slice(0, n - 1);
    const names = [tr('Bạn')];
    for (let i = 1; i < n; i++) names.push(n === 2 ? tr('Máy') : tr('Máy ') + i);
    G = E.newGame({ n: n, level: lv, names: names, colors: [color].concat(others), seed: seed });
    for (let p = 1; p < n; p++) E.aiStep(G, p);
    G.ev = []; V = snap();
    buildBoard(); fit(); renderAll(); showLock(); C.setPlaying(true);
    loop();
  }
  function showLobby() {
    reset();
    G = null; C.setPlaying(false); showLock();
    // bàn trống phía sau màn bắt đầu
    V = E.newGame({ n: 2, seed: 7 }); V.pend = [null, null];
    buildBoard(); fit(); renderAll(); $('#status').textContent = ''; $('#log').innerHTML = '';
    V = null;
    C.lobby({
      title: tr('Tàu Xuyên Âu'), level: level,
      groups: [
        { id: 'n', label: tr('Số người chơi'), value: String(C.store.get('ttr-n', 2)), choices: [2, 3, 4, 5].map(function (n) { return { v: String(n), name: n }; }) },
        { id: 'color', label: tr('Màu tàu'), value: C.store.get('ttr-color', 'red'), choices: Object.keys(PC).map(function (k) { return { v: k, name: PC[k].n, color: PC[k].c }; }) }
      ],
      onGuide: openGuide,
      onStart: function (v) { C.store.set('ttr-n', +v.n); C.store.set('ttr-color', v.color); C.sfx('shuffle'); newGame(+v.n, v.level, v.color); }
    });
  }
  async function askQuit() {
    if (G && G.phase !== 'over') { if (!(await C.confirmQuit())) return; }
    C.goHome();
  }
  function openGuide() { C.openGuide({ title: tr('Cách chơi Tàu Xuyên Âu'), pages: window.TTRGuide() }); }

  /* ---------- bàn nghiêng 3D ---------- */
  // Bàn chơi nghiêng ra sau như đặt trên mặt bàn thật: transform = perspective(p) rotateX(th) scale(k), gốc ở tâm khung.
  // Phép nghiêng làm getScreenCTM sai, nên toạ độ chuột <-> bản đồ tự tính bằng phép chiếu ngược dưới đây.
  const wrap = $('#boardWrap');
  let d3 = C.store.get('ttr-3d', true), tilt = { p: 1, th: 0, k: 1 };
  const narrow = function () { return matchMedia('(max-width:699px),(max-aspect-ratio:1/1)').matches; };
  function apply3D() {
    tilt = !d3 ? { p: 1, th: 0, k: 1 } : narrow() ? { p: 1500, th: 10, k: 0.975 } : { p: 1900, th: 15, k: 0.955 };
    document.body.classList.toggle('d3', d3);
    wrap.style.transform = d3 ? 'perspective(' + tilt.p + 'px) rotateX(' + tilt.th + 'deg) scale(' + tilt.k + ')' : '';
    const b = $('#b3d');
    if (b) { b.setAttribute('aria-pressed', String(d3)); b.innerHTML = C.icon(d3 ? 'cube' : 'flat'); b.title = d3 ? tr('Đang xem bàn nghiêng 3D, bấm để xem phẳng') : tr('Đang xem phẳng, bấm để xem bàn nghiêng 3D'); b.setAttribute('aria-label', b.title); }
  }
  // chiều cao vùng bản đồ đang xem: khung đứng (điện thoại) thì lấy cao hơn cho kín khung, tối đa bằng cả bản đồ
  function viewH() { const W = wrap.clientWidth; return Math.max(vb.w * 11 / 16, W ? Math.min(1100, vb.w * wrap.clientHeight / W) : 0); }
  // khung bản đồ khi chưa nghiêng: tâm, kích thước và cách vẽ viewBox vào svg (kiểu "meet", căn giữa)
  function geom() {
    let x = 0, y = 0, e = wrap;
    while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    // svg phủ kín phần trong viền của khung (position:absolute; inset:0)
    const W = wrap.clientWidth, H = wrap.clientHeight, vh = viewH(), s = Math.min(W / vb.w, H / vh) || 1;
    return { cx: x + wrap.offsetWidth / 2, cy: y + wrap.offsetHeight / 2, hw: wrap.offsetWidth / 2, hh: wrap.offsetHeight / 2,
      sx: wrap.clientLeft, sy: wrap.clientTop, s: s, ox: (W - vb.w * s) / 2, oy: (H - vh * s) / 2 };
  }
  // màn hình -> bản đồ
  function toMap(X, Y) {
    const g = geom(), p = tilt.p, k = tilt.k, t = tilt.th * Math.PI / 180, sn = Math.sin(t), cs = Math.cos(t);
    const xp = X - g.cx, yp = Y - g.cy;
    const v = t ? yp * p / (k * (p * cs + yp * sn)) : yp / k, u = t ? xp * (p - k * v * sn) / (k * p) : xp / k;
    return { x: vb.x + (u + g.hw - g.sx - g.ox) / g.s, y: vb.y + (v + g.hh - g.sy - g.oy) / g.s };
  }
  // bản đồ -> màn hình
  function toScreen(mx, my, g0) {
    const g = g0 || geom(), p = tilt.p, k = tilt.k, t = tilt.th * Math.PI / 180, sn = Math.sin(t), cs = Math.cos(t);
    const u = g.ox + (mx - vb.x) * g.s + g.sx - g.hw, v = g.oy + (my - vb.y) * g.s + g.sy - g.hh, d = t ? p / (p - k * v * sn) : 1;
    return { x: g.cx + k * u * d, y: g.cy + k * v * cs * d, s: g.s * k * d };
  }

  /* ---------- kéo và phóng bản đồ ---------- */
  let vb = { x: 0, y: 0, w: 1600 }, moved3 = false; // moved3: người chơi đã tự kéo hoặc phóng, khung đổi cỡ thì giữ nguyên chỗ đang xem
  const MINW = 360;
  function setVB() {
    vb.w = Math.max(MINW, Math.min(1600, vb.w));
    const h = viewH();
    vb.x = Math.max(0, Math.min(1600 - vb.w, vb.x));
    vb.y = Math.max(0, Math.min(1100 - h, vb.y));
    [svg, $('#anim')].forEach(function (e) { e.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + h); });
    $('#bFit').hidden = vb.w > 1590;
    placeNames(); placeSmoke(); layTrack();
  }
  function fit() {
    const w = Math.min(920, 1100 * wrap.clientWidth / (wrap.clientHeight || 1) || 920);
    moved3 = false;
    vb = narrow() ? { x: 790 - w / 2, y: 200, w: w } : { x: 0, y: 0, w: 1600 };
    apply3D(); setVB();
  }
  /* ---------- tên thành phố: lớp chữ phẳng, đặt theo phép chiếu của bàn ---------- */
  const pen = document.createElement('canvas').getContext('2d');
  // bốn chỗ có thể đặt tên quanh chốt: [lệch ngang, lệch dọc] theo đơn vị bản đồ, phần chữ nằm trái/phải của điểm đó
  const SPOT = { r: [18, 0, 0], l: [-18, 0, -1], t: [0, -23, -0.5], b: [0, 24, -0.5] };
  function placeNames() {
    const list = $$('#names [data-l]');
    if (!list.length || !wrap.clientWidth) return;
    const g = geom(), fs = Math.max(11.5, Math.min(17.5, 28 * g.s)), at = {}, L = g.cx - wrap.clientWidth / 2, R = g.cx + wrap.clientWidth / 2;
    const lead = toScreen(vb.x, vb.y + viewH(), g), end = toScreen(vb.x + vb.w, vb.y + viewH(), g);
    list.forEach(function (e) { const c = T.CITIES[e.dataset.l]; at[e.dataset.l] = toScreen(c.x, c.y, g); });
    const box = function (id, k, w) { const p = at[id], q = SPOT[k], x = p.x + q[0] * p.s + q[2] * w, y = p.y + q[1] * p.s * (q[1] ? Math.max(1, 0.5 / p.s) : 1); return { x: x, y: y, l: x - 1, r: x + w + 1, t: y - fs * 0.56, b: y + fs * 0.56 }; };
    const key = [Math.round(vb.w), Math.round(g.s * 500), d3, list.map(function (e) { return e.classList.contains('want') ? 1 : 0; }).join('')].join('|');
    const width = {};
    pen.font = '800 100px "EB Garamond",Georgia,serif';
    list.forEach(function (e) { width[e.dataset.l] = pen.measureText(e.textContent).width * fs * 1.06 / 100 + (e.classList.contains('want') ? fs * 0.8 : 0); });
    if (key !== nameKey) {
      // tên của vé đặt trước; tên nào đụng tên khác hoặc đụng chốt khác thì thử ba phía còn lại, hết chỗ thì ẩn đến khi phóng to
      nameKey = key; nameAt = {};
      const used = [], hit = function (a, b) { return a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b; };
      list.slice().sort(function (a, b) { return b.classList.contains('want') - a.classList.contains('want'); }).forEach(function (e) {
        const id = e.dataset.l, home = SPOT[T.CITIES[id].lab] ? T.CITIES[id].lab : 'b', far = function (k, dots) {
          const m = box(id, k, width[id]);
          if (used.some(function (u) { return hit(u, m); })) return null;
          return dots && Object.keys(at).some(function (o) { const p = at[o], r = 11 * p.s; return o !== id && hit({ l: p.x - r, r: p.x + r, t: p.y - r, b: p.y + r }, m); }) ? null : m;
        };
        const seq = [home, 'r', 'l', 't', 'b'], ok = seq.filter(function (k) { return far(k, true); })[0] || seq.filter(function (k) { return far(k, false); })[0] || (e.classList.contains('want') ? home : '');
        nameAt[id] = ok;
        if (ok) used.push(box(id, ok, width[id]));
      });
    }
    $('#names').style.setProperty('--fs', fs.toFixed(2) + 'px');
    const out = list.map(function (e) {
      const id = e.dataset.l, c = T.CITIES[id], k = nameAt[id], pad = 6;
      if (!k || c.x < vb.x + pad || c.x > vb.x + vb.w - pad || c.y < vb.y + pad || c.y > vb.y + viewH() - pad) return null;
      const b = box(id, k, width[id]);
      if (b.r > R - 8) b.x -= b.r - R + 8;
      if (b.l < L + 8) b.x += L + 8 - b.l;
      return b;
    });
    list.forEach(function (e, i) { const b = out[i]; e.style.visibility = b ? '' : 'hidden'; if (b) e.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px) translateY(-50%)'; });
    // hai nút của bản đồ đứng ở góc dưới của bàn
    $('#b3d').style.transform = 'translate(' + (lead.x + 10).toFixed(0) + 'px,' + (lead.y - 10).toFixed(0) + 'px) translateY(-100%)';
    $('#bFit').style.transform = 'translate(' + (end.x - 10).toFixed(0) + 'px,' + (end.y - 10).toFixed(0) + 'px) translate(-100%,-100%)';
  }
  function zoom(k, cx, cy) {
    const p = toMap(cx, cy), w = Math.max(MINW, Math.min(1600, vb.w * k)), r = w / vb.w;
    vb = { x: p.x - (p.x - vb.x) * r, y: p.y - (p.y - vb.y) * r, w: w };
    moved3 = true; setVB();
  }
  // con lăn chuột: phóng êm về phía con trỏ, mỗi khung hình đi một phần quãng còn lại
  let zLeft = 0, zAt = null, zRun = false;
  function zStep() {
    const d = Math.abs(zLeft) < 0.004 ? zLeft : zLeft * 0.2;
    zLeft -= d; zoom(Math.exp(d), zAt.x, zAt.y);
    if (zLeft) requestAnimationFrame(zStep); else zRun = false;
  }
  $('#boardWrap').addEventListener('wheel', function (e) {
    if (e.target.closest('.box')) return;
    e.preventDefault();
    const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    zLeft = Math.max(-1.2, Math.min(1.2, zLeft + Math.max(-240, Math.min(240, px)) * 0.0022));
    zAt = { x: e.clientX, y: e.clientY };
    if (!zRun) { zRun = true; requestAnimationFrame(zStep); }
  }, { passive: false });
  const ptr = new Map();
  let moved = 0;
  svg.addEventListener('pointerdown', function (e) { if (!ptr.size) moved = 0; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  svg.addEventListener('pointermove', function (e) {
    const o = ptr.get(e.pointerId);
    if (!o) return;
    if (e.pointerType === 'mouse' && !e.buttons) { up(e); return; } // Chrome trên MacBook hay nuốt pointerup: đã thả nút thì buông bản đồ ra
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8 && !svg.hasPointerCapture(e.pointerId)) { svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); }
    if (ptr.size === 2) {
      const other = Array.from(ptr.entries()).filter(function (x) { return x[0] !== e.pointerId; })[0][1];
      const d0 = Math.hypot(o.x - other.x, o.y - other.y), d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 10 && d1 > 10) zoom(d0 / d1, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
    } else if (moved > 8) {
      const a = toMap(o.x, o.y), b = toMap(e.clientX, e.clientY);
      vb.x -= b.x - a.x; vb.y -= b.y - a.y; moved3 = true; setVB();
    }
    o.x = e.clientX; o.y = e.clientY;
  });
  const up = function (e) { ptr.delete(e.pointerId); if (!ptr.size) svg.classList.remove('drag'); };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('lostpointercapture', up);
  addEventListener('blur', function () { ptr.clear(); svg.classList.remove('drag'); });
  function boardPick(e) {
    const c = e.target.closest('.city');
    if (c) return onCity(c.dataset.c);
    const r = e.target.closest('.rt');
    if (r) return onRoute(+r.dataset.r);
    if (!sheetEl.hidden && G && !G.pend[0] && G.phase === 'play') closeSheet();
  }
  svg.addEventListener('click', function (e) { if (moved > 8) return; boardPick(e); });
  svg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boardPick(e); } });
  $('#bFit').onclick = function () { vb = { x: 0, y: 0, w: 1600 }; moved3 = true; setVB(); };
  $('#b3d').onclick = function () { d3 = !d3; C.store.set('ttr-3d', d3); C.sfx('click'); apply3D(); hideNames(); };
  // bàn đang nghiêng dần thì chữ tạm ẩn, nghiêng xong hiện lại đúng chỗ
  let namesT = 0;
  function hideNames() { const o = $('#over'); o.classList.add('mv'); clearTimeout(namesT); namesT = setTimeout(function () { setVB(); o.classList.remove('mv'); }, calm() ? 0 : 620); }
  const refit = function () { if (moved3) { apply3D(); setVB(); } else fit(); };
  addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(wrap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { nameKey = ''; placeNames(); });

  /* ---------- nút và thẻ ---------- */
  $('#market').addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (!b || b.disabled || !myTurn()) return;
    if (b.id === 'deck') act(function () { return E.drawDeck(G); });
    else if (b.id === 'tdeck') act(function () { return E.drawTickets(G); });
    else act(function () { return E.drawFaceUp(G, +b.dataset.i); });
  });
  $('#hand').addEventListener('click', function (e) {
    const b = e.target.closest('.hg');
    if (!b || !myTurn() || C.again(e)) return;
    pick = pick === b.dataset.c ? null : b.dataset.c;
    C.sfx('flip');
    renderHand(); renderBoard();
    if (pick && !svg.querySelector('.rt.can')) C.toast(tr('Chưa đủ lá ') + T.COLOR_NAME[pick].toLowerCase() + tr(' để xây tuyến nào.'));
  });
  const tk = $('#tickets');
  const hl = function (e, on) { const li = e.target.closest('li'); if (li) { const t = T.TICKETS[+li.dataset.t]; highlight([t.a, t.b], on); showArc(on ? +li.dataset.t : null); } };
  tk.addEventListener('pointerover', function (e) { hl(e, true); });
  tk.addEventListener('pointerout', function (e) { hl(e, false); });
  tk.addEventListener('focusin', function (e) { hl(e, true); });
  tk.addEventListener('focusout', function (e) { hl(e, false); });
  // rê (hoặc chạm giữ) vào thẻ người chơi: chỉ để sáng mạng lưới của người đó. Nghe ở cả trang vì thẻ được vẽ lại liên tục
  let seen = null;
  const look = function (p) { if (p === seen) return; seen = p; spot(p == null ? null : function (g) { return g.dataset.p === p; }); };
  document.addEventListener('pointerover', function (e) { const c = V && e.target.closest('.pl[data-p]'); look(c ? c.dataset.p : null); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.pointerType === 'touch') look(null); }); });
  $('#bGuide').onclick = openGuide;
  $('#bQuit').onclick = askQuit;
  $('#bResult').onclick = function () { if (G && G.result) showEnd(); };
  C.soundButton($('#bSnd'));
  C.fx.ambient('sun', wrap);
  C.onGuide = openGuide;

  function start(data) {
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function () { return { G: G, level: level }; }); } catch (e) { /* bỏ qua */ }
    if (data && data.G && data.G.tdeck && data.G.colors) {
      reset(); G = data.G; level = data.level || level; G.ev = []; V = snap(); buildBoard(); fit(); renderAll(); showLock(); C.setPlaying(G.phase !== 'over'); loop();
    } else showLobby();
    C.autoGuide();
  }
  window.TTRUI = { redraw: function () { busy = false; V = snap(); renderAll(); }, state: function () { return G; }, busy: function () { return busy; }, newGame: newGame, route: onRoute, city: onCity, toMap: toMap, toScreen: toScreen };
  Common.launch(['../../assets/art/eu.jpg', '../../assets/art/ban.jpg', '../../assets/art/ttr-poster.jpg'], start);
})();
