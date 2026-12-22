/* Giao diện "Tàu Xuyên Âu": bản đồ, chợ thẻ, bài cầm xoè quạt, hoạt ảnh. Luật nằm trong engine.js. */
(function () {
  'use strict';
  const C = Common, T = TTR, E = T.G, A = TTRArt, $ = C.$;
  const PC = {
    red: { n: 'Đỏ', c: '#c63a2f', d: '#7a1d16', l: '#ee8a7c' }, blue: { n: 'Xanh dương', c: '#2b64b5', d: '#173a6e', l: '#86b1ee' },
    green: { n: 'Xanh lá', c: '#2f8a4c', d: '#17502b', l: '#86cf98' }, yellow: { n: 'Vàng', c: '#e3b12c', d: '#8f6a0c', l: '#ffe08a' },
    black: { n: 'Đen', c: '#4a4441', d: '#171412', l: '#9a918a' }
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
      let slots = '', sh = '';
      const fill = T.HEX[r.color], side = shade(fill, 0.58), ink = r.color === 'white' || r.color === 'yellow' || r.color === 'gray' ? '#231710' : '#fff8e6';
      r.slots.forEach(function (c, k) {
        const ang = c.ang.toFixed(1), box = 'x="' + (-c.len / 2) + '" y="-8" width="' + c.len + '" height="16" rx="3"';
        sh += '<rect transform="translate(' + (c.x + 3).toFixed(1) + ' ' + (c.y + 6).toFixed(1) + ') rotate(' + ang + ')" ' + box + '/>';
        slots += '<g transform="translate(' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ')">' +
          '<rect class="side" transform="translate(0 3.4) rotate(' + ang + ')" ' + box + ' fill="' + side + '"/><g transform="rotate(' + ang + ')">' +
          (r.tunnel ? '<rect x="' + (-c.len / 2 - 1.5) + '" y="-11.5" width="' + (c.len + 3) + '" height="23" rx="2" fill="none" stroke="#2a1a10" stroke-width="3" stroke-dasharray="6 5"/>' : '') +
          '<rect class="base" ' + box + ' fill="' + fill + '"/><rect class="lit" x="' + (-c.len / 2 + 2) + '" y="-6.5" width="' + (c.len - 4) + '" height="4" rx="2"/></g>' +
          (k < r.ferry ? '<circle r="9" fill="#173f5f" stroke="#fff8e6" stroke-width="1.6"/><text y="5" text-anchor="middle" font-size="14" fill="#ffd95a">★</text>'
            : r.color !== 'gray' ? '<text y="4.5" text-anchor="middle" font-size="12" font-weight="700" fill="' + ink + '">' + T.SYM[r.color] + '</text>' : '') + '</g>';
      });
      shadows += '<g data-s="' + r.id + '">' + sh + '</g>';
      routes += '<g class="rt" data-r="' + r.id + '" tabindex="0" role="button" aria-label="Tuyến ' + cityName(r.a) + ' đến ' + cityName(r.b) + ', ' + r.len + ' ô, ' + T.COLOR_NAME[r.color] + (r.tunnel ? ', đường hầm' : '') + (r.ferry ? ', phà' : '') + '">' +
        '<path class="glow" d="' + r.path + '"/><g class="slots">' + slots + '</g><path class="hit" d="' + r.path + '"/></g>';
    });
    let s = '<defs><linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4cf" stop-opacity=".2"/><stop offset=".5" stop-color="#fff4cf" stop-opacity="0"/><stop offset="1" stop-color="#170c04" stop-opacity=".28"/></linearGradient></defs>' +
      '<image href="../../assets/art/eu.jpg" width="1600" height="1100"/><rect width="1600" height="1100" fill="url(#sun)" pointer-events="none"/>' +
      '<g id="shadows">' + shadows + '</g><g id="routes">' + routes;
    s += '</g><g id="trains"></g><g id="cities">';
    let labels = '';
    Object.keys(T.CITIES).forEach(function (id) {
      const c = T.CITIES[id];
      // chốt thành phố hình trụ: bóng đổ, thân tối, mặt trên sáng
      s += '<g class="city" data-c="' + id + '" transform="translate(' + c.x + ' ' + c.y + ')" tabindex="0" role="button" aria-label="Thành phố ' + c.name + '"><ellipse class="csh" cx="5" cy="9" rx="16" ry="12"/><circle class="ring" r="22"/><circle cy="5" r="13.7" fill="#4f1209"/><circle r="12" fill="#a8301f" stroke="#f8eed3" stroke-width="3.5"/><circle cx="-3" cy="-3" r="5" fill="#fff" opacity=".22"/><circle r="4" fill="#f8eed3"/></g>';
      const p = { r: [17, 7, 'start'], l: [-17, 7, 'end'], t: [0, -19, 'middle'], b: [0, 33, 'middle'] }[c.lab] || [0, 33, 'middle'];
      labels += '<text class="cl" data-l="' + id + '" x="' + (c.x + p[0]) + '" y="' + (c.y + p[1]) + '" text-anchor="' + p[2] + '">' + c.name + '</text>';
    });
    s += '</g><g id="stations"></g><g id="labels">' + labels + '</g><g id="anim"></g>';
    svg.innerHTML = s;
  }
  function highlight(ids, on) {
    ids.forEach(function (id) {
      const c = svg.querySelector('[data-c="' + id + '"]'), l = svg.querySelector('[data-l="' + id + '"]');
      if (c) c.classList.toggle('hl', on);
      if (l) l.classList.toggle('hl', on);
    });
  }
  function carsFor(r, p, anim) {
    const g = el('g', {});
    r.slots.forEach(function (c, k) {
      const car = el('g', anim ? { class: 'car-in', style: 'animation-delay:' + (k * 0.12) + 's' } : {}, A.carPiece(c.x, c.y, c.ang, c.len, pc(p)));
      g.appendChild(car);
    });
    return g;
  }
  function stationAt(city, p, anim) {
    const c = T.CITIES[city];
    return el('g', anim ? { class: 'stn-in' } : {}, '<g transform="translate(' + c.x + ' ' + (c.y - 6) + ')" style="pointer-events:none">' + A.stationPiece(pc(p)) + '</g>');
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
      if (o >= 0 && !drawn[r.id]) { drawn[r.id] = 1; $('#trains').appendChild(carsFor(r, o, false)); }
    });
    Object.keys(V.station).forEach(function (c) {
      if (!stDrawn[c]) { stDrawn[c] = 1; $('#stations').appendChild(stationAt(c, V.station[c], false)); }
    });
  }

  /* ---------- người chơi, chợ thẻ, bài cầm, vé ---------- */
  // góc bàn của mỗi người: tên, điểm và đồ chơi thật bày ra trước mặt (toa tàu, nhà ga, vé úp, bài cầm úp)
  const stnIcon = function (p) { return '<svg class="stn-i" viewBox="-23 -33 50 52" aria-hidden="true">' + A.stationPiece(pc(p)) + '</svg>'; };
  function playerCard(p) {
    const P = V.P[p], turn = (V.phase === 'play' || V.phase === 'tunnel') && V.cur === p, c = pc(p);
    const n = CARDS.reduce(function (s, k) { return s + P.hand[k]; }, 0), nt = P.tickets.length;
    const rep = function (k, max, f) { let s = ''; for (let i = 0; i < Math.min(k, max); i++) s += f(i, Math.min(k, max)); return s; };
    const fan = p ? '<div class="fan" title="' + n + ' lá trên tay"><span class="fan-in">' + rep(n, 9, function (i, m) { return '<i style="--k:' + (i - (m - 1) / 2) + '">' + A.back(true) + '</i>'; }) + '</span><b class="q">' + n + '</b></div>' : '';
    return '<div class="pl' + (turn ? ' turn' : '') + '" data-p="' + p + '" style="--c:' + c.c + ';--cd:' + c.d + ';--cl:' + c.l + '"><div class="pl-top"><span class="ava">' + AVA[p] + '</span><span class="nm">' + V.names[p] + '</span><span class="sc" title="Điểm tuyến đã xây">' + P.score + '</span></div>' +
      '<div class="kit">' + fan + '<div class="cars" title="Còn ' + P.trains + ' toa tàu"><span class="heap">' + rep(P.trains, 45, function () { return '<i></i>'; }) + '</span><b class="q">' + P.trains + '</b></div>' +
      '<div class="bits"><span class="stns" title="Còn ' + P.stations + ' nhà ga">' + rep(P.stations, 3, function () { return stnIcon(p); }) + '</span><span class="tks-d" title="' + nt + ' vé đích">' + rep(nt, 4, function () { return A.ticketBack(); }) + '<b class="q">' + nt + '</b></span></div></div></div>';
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
    let s = '<button type="button" id="tdeck" class="' + (mine && V.sub === 0 && V.tdeck.length ? '' : 'off') + '"' + (mine && V.sub === 0 && V.tdeck.length ? '' : ' disabled') + ' aria-label="Rút 3 vé đích mới, còn ' + V.tdeck.length + ' vé" title="Rút 3 vé đích">' + A.ticketBack() + '<span class="cnt">' + V.tdeck.length + '</span></button>';
    V.faceUp.forEach(function (c, i) {
      const ok = mine && c && !(V.sub === 1 && c === 'loco');
      s += '<button type="button" class="fu' + (c ? '' : ' empty') + '" data-i="' + i + '"' + (ok ? '' : ' disabled') + ' aria-label="' + (c ? 'Lấy lá ' + T.COLOR_NAME[c] : 'Ô trống') + '">' + A.card(c || 'red') + '</button>';
    });
    s += '<button type="button" id="deck" class="' + (more ? 'can-draw' : '') + '"' + (more ? '' : ' disabled') + ' aria-label="Rút 1 lá từ chồng bài, còn ' + V.deck.length + ' lá">' + A.back() + '<span class="cnt">' + V.deck.length + '</span></button>';
    $('#market').innerHTML = s;
  }
  function renderHand(ghost) { C.glide('.hg', 'data-c', function () { drawHand(ghost); }); }
  function drawHand(ghost) {
    const h = V.P[0].hand, have = CARDS.filter(function (c) { return h[c] > 0; }), mid = (have.length - 1) / 2;
    $('#hand').innerHTML = have.length ? have.map(function (c, i) {
      const layers = Math.min(4, h[c]);
      let s = '';
      for (let k = 0; k < layers; k++) s += A.card(c, true).replace('class="tc"', 'class="tc" style="transform:translate(' + (k * 3) + 'px,' + (-k * 3) + 'px)' + (ghost === c && k === layers - 1 ? ';visibility:hidden' : '') + '"');
      return '<button type="button" class="hg' + (pick === c ? ' on' : '') + (ghost === c && h[c] === 1 ? ' ghost' : '') + '" data-c="' + c + '" style="--a:' + ((i - mid) * 3.4).toFixed(1) + 'deg;--y:' + (Math.pow(i - mid, 2) * 1.3).toFixed(1) + 'px" aria-label="' + h[c] + ' lá ' + T.COLOR_NAME[c] + '">' + s + '<span class="n">' + h[c] + '</span></button>';
    }).join('') : '<span class="hand-empty">Chưa có lá nào trên tay</span>';
  }
  function renderTickets() {
    // nhà ga cho mượn tuyến của người khác: chọn cách mượn có lợi nhất như lúc tính điểm cuối ván
    const via = Object.keys(V.station).some(function (c) { return V.station[c] === 0; }) ? E.bestStations(V, 0).use : null;
    $('#tickets').innerHTML = V.P[0].tickets.map(function (id) {
      const t = T.TICKETS[id], own = E.connected(V, 0, t.a, t.b), done = own || (!!via && E.connected(V, 0, t.a, t.b, via));
      return '<li tabindex="0" data-t="' + id + '" class="' + (done ? 'done' : '') + (done && !own ? ' via' : '') + '"' + (done && !own ? ' title="Hoàn thành nhờ mượn tuyến qua nhà ga"' : '') + '><i>' + (done ? '✓' : '') + '</i><span>' + cityName(t.a) + ' → ' + cityName(t.b) + '</span><b>' + t.pts + '</b></li>';
    }).join('');
  }
  function renderStatus() {
    const st = $('#status');
    let msg;
    if (V.phase === 'setup') msg = 'Chọn vé đích để bắt đầu';
    else if (V.phase === 'over') msg = 'Ván đấu kết thúc';
    else if (V.cur === 0) msg = V.sub === 1 ? 'Rút thêm 1 lá nữa' : 'Lượt của bạn: rút thẻ, bấm tuyến để xây, bấm thành phố để đặt ga';
    else msg = V.names[V.cur] + ' đang đi…';
    if (V.final > 0 && V.phase !== 'over') msg = 'Lượt cuối! ' + msg;
    st.textContent = note ? '🤖 ' + note : msg;
    st.classList.toggle('ai', !!note);
    st.classList.toggle('me', !note && V.cur === 0 && V.phase === 'play');
    $('#log').innerHTML = V.log.slice(-3).map(function (l) { return '<li></li>'; }).join('');
    V.log.slice(-3).forEach(function (l, i) { $('#log').children[i].textContent = l.msg; });
  }
  function renderAll() {
    if (!V) return;
    renderBoard(); renderPlayers(); renderMarket(); renderHand(); renderTickets(); renderStatus();
    $('#bResult').hidden = V.phase !== 'over';
  }

  /* ---------- bảng hỏi trên bản đồ ---------- */
  function sheet(html, mid, handler) {
    sheetEl.hidden = false;
    sheetEl.className = mid ? 'mid' : '';
    sheetEl.innerHTML = '<div class="box">' + html + '</div>';
    onSheet = handler;
  }
  function closeSheet() { sheetEl.hidden = true; sheetEl.innerHTML = ''; onSheet = null; }
  sheetEl.addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (b && b.classList.contains('x')) return closeSheet();
    if (b && onSheet) onSheet(b);
  });
  const xBtn = '<button type="button" class="x" aria-label="Đóng">✕</button>';
  // Mặc định chỉ hiện cách tốn ít Đầu máy nhất của mỗi màu (và trả toàn Đầu máy); các cách khác mở bằng một nút
  function payButtons(opts) {
    const first = {};
    const basic = opts.map(function (o) { if (o.color === null) return true; if (first[o.color]) return false; first[o.color] = 1; return true; });
    const hidden = basic.filter(function (x) { return !x; }).length;
    return '<div class="row">' + opts.map(function (o, i) {
      return '<button type="button" class="pay' + (basic[i] ? '' : ' alt') + '"' + (basic[i] ? '' : ' hidden') + ' data-o="' + i + '" aria-label="Trả ' + (o.n ? o.n + ' lá ' + T.COLOR_NAME[o.color] : '') + (o.loco ? ' ' + o.loco + ' Đầu máy' : '') + '">' +
        (o.n ? A.card(o.color) + '<b>×' + o.n + '</b>' : '') + (o.loco ? A.card('loco') + '<b>×' + o.loco + '</b>' : '') + '</button>';
    }).join('') + '</div>' + (hidden ? '<div class="row"><button type="button" class="cbtn line" data-more="1">Dùng nhiều Đầu máy hơn</button></div>' : '');
  }
  function showMore(b) {
    sheetEl.querySelectorAll('.pay.alt').forEach(function (x) { x.hidden = false; });
    b.parentElement.remove();
  }
  function showPay(id) {
    const R = T.ROUTES[id], opts = E.payOptions(G, 0, id);
    sheet(xBtn + '<h3>' + cityName(R.a) + ' – ' + cityName(R.b) + '</h3><p>' + R.len + ' ô ' + T.COLOR_NAME[R.color].toLowerCase() + ', được ' + T.SCORE[R.len] + ' điểm' +
      (R.tunnel ? '. <b>Đường hầm</b>: có thể phải trả thêm' : '') + (R.ferry ? '. <b>Phà</b>: cần ít nhất ' + R.ferry + ' Đầu máy' : '') + '</p><p>Bấm cách trả bài để xây:</p>' + payButtons(opts), false,
    function (b) { if (b.dataset.more) showMore(b); else if (b.dataset.o != null) act(function () { return E.claim(G, id, opts[+b.dataset.o]); }); });
  }
  function onRoute(id) {
    if (!G || busy) return;
    const R = T.ROUTES[id];
    if (G.owner[id] >= 0) return C.toast(G.names[G.owner[id]] + ' đã xây tuyến này.');
    if (!myTurn()) return C.toast('Chưa đến lượt bạn.');
    if (G.sub === 1) return C.toast('Bạn đang rút bài, hãy rút lá thứ hai.');
    if (E.isBlocked(G, id, 0)) return C.toast(G.n <= 3 ? 'Ván 2–3 người: tuyến đôi chỉ dùng được một bên.' : 'Bạn đã xây một bên của tuyến đôi này.');
    if (G.P[0].trains < R.len) return C.toast('Bạn không còn đủ ' + R.len + ' toa tàu.');
    if (!E.payOptions(G, 0, id).length) return C.toast('Chưa đủ bài: cần ' + R.len + ' lá ' + (R.color === 'gray' ? 'cùng một màu' : T.COLOR_NAME[R.color].toLowerCase()) + (R.ferry ? ', trong đó ' + R.ferry + ' Đầu máy' : ' (Đầu máy thay được)') + '.', 3200);
    showPay(id);
  }
  function onCity(id) {
    if (!G || busy) return;
    if (G.station[id] !== undefined) return C.toast('Nhà ga của ' + G.names[G.station[id]] + '.');
    if (!myTurn() || G.sub !== 0) return C.toast(cityName(id));
    if (G.P[0].stations <= 0) return C.toast('Bạn đã dùng hết nhà ga.');
    const opts = E.stationOptions(G, 0, id), k = E.stationCost(G, 0);
    if (!opts.length) return C.toast('Đặt ga ở ' + cityName(id) + ' cần ' + k + ' lá cùng màu.');
    sheet(xBtn + '<h3>Đặt nhà ga ở ' + cityName(id) + '?</h3><p>Tốn ' + k + ' lá cùng màu. Ga cho bạn mượn 1 tuyến của người khác khi tính vé. Mỗi ga chưa đặt được 4 điểm.</p>' + payButtons(opts), false,
      function (b) { if (b.dataset.more) showMore(b); else if (b.dataset.o != null) act(function () { return E.station(G, id, opts[+b.dataset.o]); }); });
  }
  function showTickets() {
    const pd = G.pend[0], chosen = {};
    sheet('<h3>' + (G.phase === 'setup' ? 'Chọn vé đích' : 'Vé đích mới') + '</h3><p>Giữ ít nhất ' + pd.min + ' vé. Nối được thì cộng điểm, không nối được thì bị trừ.</p><div class="tks">' +
      pd.ids.map(function (id) { return '<button type="button" data-k="' + id + '" aria-pressed="false">' + A.ticket(T.TICKETS[id]) + '</button>'; }).join('') +
      '</div><div class="row"><button type="button" class="cbtn" id="keep" disabled>Giữ vé đã chọn</button></div>', false, function (b) {
      if (b.dataset.k != null) {
        const id = +b.dataset.k;
        chosen[id] = !chosen[id];
        b.classList.toggle('on', chosen[id]); b.setAttribute('aria-pressed', String(chosen[id]));
        const n = pd.ids.filter(function (i) { return chosen[i]; }).length, k = $('#keep');
        k.disabled = n < pd.min; k.textContent = n ? 'Giữ ' + n + ' vé' : 'Giữ vé đã chọn';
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
      b.onpointerenter = b.onfocus = function () { highlight([t.a, t.b], true); };
      b.onpointerleave = b.onblur = function () { highlight([t.a, t.b], false); };
    });
  }
  function flips(cards, color) {
    return '<div class="flips">' + cards.map(function (c, i) {
      const hit = c === 'loco' || (color && c === color);
      return '<span class="flip' + (hit ? ' hit' : '') + '" style="animation-delay:' + (i * 0.28) + 's"><span>' + A.card(c) + '</span><span>' + A.back() + '</span></span>';
    }).join('') + '</div>';
  }
  function showTunnel() {
    const t = G.tunnel, ways = t.ways || (t.more ? [t.more] : []), col = t.pay.color;
    // trả thêm bằng lá cùng màu hoặc Đầu máy: nếu có nhiều cách thì cho bạn chọn
    const wayBtn = function (w, i) {
      return '<button type="button" class="pay" data-pay="1" data-w="' + i + '" aria-label="Trả thêm ' + (w.n ? w.n + ' lá ' + T.COLOR_NAME[col] : '') + (w.loco ? ' ' + w.loco + ' Đầu máy' : '') + ' và xây">' +
        (w.n ? A.card(col) + '<b>×' + w.n + '</b>' : '') + (w.loco ? A.card('loco') + '<b>×' + w.loco + '</b>' : '') + '</button>';
    };
    sheet('<h3>Đường hầm!</h3>' + flips(t.revealed, col) + '<p>Có ' + t.extra + ' lá trùng màu, phải trả thêm ' + t.extra + ' lá.' + (ways.length ? (ways.length > 1 ? ' Chọn cách trả thêm:' : '') : ' Bạn không đủ bài.') + '</p>' +
      (ways.length > 1 ? '<div class="row">' + ways.map(wayBtn).join('') + '</div>' : '') + '<div class="row">' +
      (ways.length === 1 ? '<button type="button" class="cbtn" data-pay="1" data-w="0">Trả thêm và xây</button>' : '') + '<button type="button" class="cbtn line" data-pay="0">Bỏ, giữ bài (mất lượt)</button></div>', true,
    function (b) { if (b.dataset.pay != null) act(function () { return E.tunnelPay(G, b.dataset.pay === '1', b.dataset.w != null ? +b.dataset.w : null); }); });
  }
  function showEnd() {
    const R = G.result, win = R.winners.indexOf(0) >= 0;
    let rows = '';
    R.rank.forEach(function (p) {
      const x = R.players[p], isWin = R.winners.indexOf(p) >= 0;
      rows += '<tr class="' + (isWin ? 'win' : '') + '"><td><span class="dot" style="background:' + pc(p).c + '"></span>' + G.names[p] + (isWin ? ' 🏆' : '') + '</td><td>' + x.routePts + '</td><td>' + (x.ticketPts > 0 ? '+' : '') + x.ticketPts + '</td><td>' + x.stationPts + '</td><td>' + (x.bonus ? '+10' : '0') + ' <small>(' + x.longest + ' toa)</small></td><td class="tot">' + x.total + '</td></tr>' +
        '<tr class="sub ' + (isWin ? 'win' : '') + '"><td colspan="6">' + x.tickets.map(function (t) { return (t.done ? '✅ ' : '❌ ') + cityName(t.a) + '–' + cityName(t.b) + ' ' + t.pts; }).join(' &nbsp; ') + '</td></tr>';
    });
    sheet('<h3>' + (win ? (R.winners.length > 1 ? 'Hoà! Bạn đồng hạng nhất' : 'Bạn thắng!') : R.winners.map(function (p) { return G.names[p]; }).join(', ') + ' thắng') + '</h3>' +
      '<table class="score"><thead><tr><th>Người chơi</th><th>Tuyến</th><th>Vé</th><th>Ga</th><th>Đường dài nhất</th><th>Tổng</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="row"><button type="button" class="cbtn line" data-a="map">Xem bản đồ</button><button type="button" class="cbtn" data-a="new">Ván mới</button></div>', true,
    function (b) { if (b.dataset.a === 'map') closeSheet(); else if (b.dataset.a === 'new') showLobby(); });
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
    const c = el('circle', { class: 'smoke', cx: x, cy: y - 16, r: 7 });
    $('#anim').appendChild(c);
    setTimeout(function () { c.remove(); }, 1000);
  }
  function runTrain(r, p) {
    if (calm()) { $('#trains').appendChild(carsFor(r, p, false)); return Promise.resolve(); }
    const loco = el('g', { style: 'pointer-events:none' }, A.locoPiece(pc(p))), cars = el('g', {});
    $('#trains').appendChild(cars);
    $('#anim').appendChild(loco);
    const dur = (380 + r.len * 150) * pace * C.slow, done = [];
    let t0 = null, last = 0;
    C.sfx('train');
    return new Promise(function (res) {
      let ended = false;
      const finish = function () {
        if (ended) return; ended = true;
        r.slots.forEach(function (c, k) { if (!done[k]) cars.appendChild(el('g', {}, A.carPiece(c.x, c.y, c.ang, c.len, pc(p)))); });
        loco.remove(); res();
      };
      const step = function (now) {
        if (ended) return;
        if (t0 === null) t0 = now;
        const f = Math.min(1, (now - t0) / dur), at = r.at(f);
        loco.setAttribute('transform', 'translate(' + at.x.toFixed(1) + ' ' + at.y.toFixed(1) + ')');
        const rot = 'rotate(' + at.ang.toFixed(1) + ')' + (Math.abs(at.ang) > 90 ? ' scale(1,-1)' : '');
        loco.querySelectorAll('.rot').forEach(function (n) { n.setAttribute('transform', rot); });
        r.slots.forEach(function (c, k) {
          if (!done[k] && f >= Math.min(1, (k + 0.5) / r.len + 0.16)) { done[k] = 1; cars.appendChild(el('g', { class: 'car-in' }, A.carPiece(c.x, c.y, c.ang, c.len, pc(p)))); C.sfx('piece'); }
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
    const jobs = [];
    const count = {};
    cards.forEach(function (c) { V.P[p].hand[c]--; });
    const to = rectOf('#deck');
    cards.slice(0, 6).forEach(function (c, i) {
      let from;
      if (p === 0) from = rectOf('.hg[data-c="' + c + '"] .tc') || rectOf('#hand');
      else { const r = rectOf(panel(p)); from = r && { left: r.left + r.width / 2 - 20, top: r.top + 8, width: 40, height: 62 }; }
      count[c] = 1;
      jobs.push(wait(i * 90).then(function () { C.sfx('deal'); return fly(from, to, A.card(c, true), { rot: -90, dur: 430 }); }));
    });
    if (p === 0) renderHand();
    await Promise.all(jobs);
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
          V.deck.pop();
        }
        V.faceUp[e.slot] = e.card; renderMarket();
      } else if (e.t === 'reshuffle') {
        // hết chồng rút: chồng bỏ được xáo lại thành chồng rút mới
        V.deck = new Array(e.n).fill('red'); V.discard = []; renderMarket(); C.sfx('shuffle');
        C.toast('Hết chồng bài: xáo lại ' + e.n + ' lá đã bỏ thành chồng mới.');
        await wait(300);
      } else if (e.t === 'flush') {
        C.toast('Có 3 Đầu máy lật ngửa: bỏ cả 5 lá và lật lại.');
        await wait(700);
        V.faceUp = G.faceUp.slice(); renderMarket();
      } else if (e.t === 'claim') {
        const r = T.ROUTES[e.route];
        await payCards(e.p, e.cards);
        if (my !== token) return;
        drawn[e.route] = 1; V.owner[e.route] = e.p;
        const node = svg.querySelector('[data-r="' + e.route + '"]');
        node.classList.add('taken'); node.classList.remove('can');
        await runTrain(r, e.p);
        V.P[e.p].trains -= r.len; V.P[e.p].score += T.SCORE[r.len];
        renderPlayers();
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
        const col = G.tunnel ? G.tunnel.pay.color : null;
        const claimed = ev.filter(function (x) { return x.t === 'claim'; })[0];
        const color = col || (claimed ? claimed.cards.filter(function (c) { return c !== 'loco'; })[0] : null);
        sheet('<h3>Đường hầm ' + cityName(T.ROUTES[e.route].a) + ' – ' + cityName(T.ROUTES[e.route].b) + '</h3>' + flips(e.revealed, color) + '<p>' + (e.extra ? 'Phải trả thêm ' + e.extra + ' lá.' : 'Không trùng lá nào, qua hầm!') + '</p>', true);
        C.sfx('flip');
        await C.pause(2400);
        closeSheet();
      } else if (e.t === 'tunnelFail') {
        C.sfx('out');
        C.toast(G.names[e.p] + ' không qua được đường hầm.');
        await wait(600);
      } else if (e.t === 'final') {
        await C.fx.banner('🚂', 'Lượt cuối!', '#7a2e1d');
      } else if (e.t === 'over') {
        C.sfx('win');
        await C.fx.banner('🏁', 'Tính điểm', '#7a2e1d');
      }
    }
  }

  /* ---------- nhịp chơi ---------- */
  async function act(fn) {
    if (busy || !G) return;
    const r = fn();
    if (!r.ok) return C.toast(r.msg);
    const my = token;
    busy = true; pick = null; closeSheet();
    Object.keys(fresh).forEach(function (k) { delete fresh[k]; });
    renderBoard(); renderMarket();
    await animate(my);
    if (my !== token) return;
    V = snap(); busy = false; renderAll();
    loop();
  }
  async function loop() {
    if (busy || !G) return;
    const my = token;
    if (G.phase === 'over') { C.setPlaying(false); V = snap(); renderAll(); showEnd(); return; }
    if (G.pend[0]) { renderAll(); showTickets(); return; }
    if (G.phase === 'tunnel' && G.tunnel.p === 0) { renderAll(); showTunnel(); return; }
    if (G.cur !== 0) { await aiMove(my); return; }
    if (!E.canAct(G, 0)) {
      C.toast('Bạn không còn nước đi nên bỏ lượt.');
      E.pass(G); G.ev = []; V = snap(); renderAll();
      setTimeout(function () { if (my === token) loop(); }, calm() ? 0 : 900);
      return;
    }
    renderAll();
  }

  // nước đi của máy: nghĩ, chỉ ra việc định làm, diễn hoạt ảnh chậm, rồi giữ lại cho người chơi xem
  async function aiMove(my) {
    const p = G.cur, second = G.sub === 1;
    busy = true; note = second ? G.names[p] + ' rút lá thứ hai…' : G.names[p] + ' đang suy nghĩ…'; renderAll();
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
    await C.pause(draw ? 800 : 1900);
    if (my !== token) return;
    note = ''; busy = false; renderAll();
    loop();
  }
  // đánh dấu tuyến máy vừa xây và kéo bản đồ tới đó nếu đang bị khuất
  function showRoute(id) {
    fresh[id] = 1;
    const m = T.ROUTES[id].at(0.5), q = toScreen(m.x, m.y), box = wrap.getBoundingClientRect();
    if (q.x < box.left + 40 || q.x > box.right - 40 || q.y < box.top + 60 || q.y > box.bottom - 40) { vb.x = m.x - vb.w / 2; vb.y = m.y - vb.w * 11 / 32; setVB(); }
    renderBoard();
  }

  /* ---------- bắt đầu, thoát ---------- */
  function showLock() { $('#lvChip').textContent = G ? '🔒 ' + G.n + ' người · ' + C.levelName(level) : '🔒'; $('#lvChip').hidden = !G; }
  function reset() { token++; note = ''; pace = 1; Object.keys(fresh).forEach(function (k) { delete fresh[k]; }); busy = false; pick = null; closeSheet(); $('#fx').innerHTML = ''; }
  function newGame(n, lv, color, seed) {
    reset();
    level = lv; C.store.set('ttr-level', lv);
    const others = Object.keys(PC).filter(function (c) { return c !== color; }).slice(0, n - 1);
    const names = ['Bạn'];
    for (let i = 1; i < n; i++) names.push(n === 2 ? 'Máy' : 'Máy ' + i);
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
    buildBoard(); fit(); renderAll(); $('#status').textContent = 'Chọn số người và cấp độ để bắt đầu'; $('#log').innerHTML = '';
    V = null;
    C.lobby({
      title: 'Tàu Xuyên Âu', sub: 'Xây đường sắt khắp châu Âu và nối các thành phố trên vé đích của bạn.', level: level,
      art: '<svg class="lby-art" viewBox="0 0 150 96" style="max-width:170px">' + A.card('loco').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg>',
      groups: [
        { id: 'n', label: 'Số người chơi (bạn và máy)', value: String(C.store.get('ttr-n', 2)), choices: [2, 3, 4, 5].map(function (n) { return { v: String(n), name: n + ' người', note: 'Bạn và ' + (n - 1) + ' máy' }; }) },
        { id: 'color', label: 'Màu đoàn tàu của bạn', value: C.store.get('ttr-color', 'red'), choices: Object.keys(PC).map(function (k) { return { v: k, name: PC[k].n, color: PC[k].c }; }) }
      ],
      onGuide: openGuide,
      onStart: function (v) { C.store.set('ttr-n', +v.n); C.store.set('ttr-color', v.color); C.sfx('shuffle'); newGame(+v.n, v.level, v.color); }
    });
  }
  async function askQuit() {
    if (G && G.phase !== 'over') { if (!(await C.confirmQuit())) return; }
    showLobby();
  }
  function openGuide() { C.openGuide({ title: 'Cách chơi Tàu Xuyên Âu', pages: window.TTRGuide() }); }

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
    if (b) { b.setAttribute('aria-pressed', String(d3)); b.textContent = d3 ? '🧊 3D' : '▭ 2D'; b.title = d3 ? 'Đang xem bàn nghiêng 3D, bấm để xem phẳng' : 'Đang xem phẳng, bấm để xem bàn nghiêng 3D'; }
  }
  // khung bản đồ khi chưa nghiêng: tâm, kích thước và cách vẽ viewBox vào svg (kiểu "meet", căn giữa)
  function geom() {
    let x = 0, y = 0, e = wrap;
    while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    // svg phủ kín phần trong viền của khung (position:absolute; inset:0)
    const W = wrap.clientWidth, H = wrap.clientHeight, vh = vb.w * 11 / 16, s = Math.min(W / vb.w, H / vh) || 1;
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
  function toScreen(mx, my) {
    const g = geom(), p = tilt.p, k = tilt.k, t = tilt.th * Math.PI / 180, sn = Math.sin(t), cs = Math.cos(t);
    const u = g.ox + (mx - vb.x) * g.s + g.sx - g.hw, v = g.oy + (my - vb.y) * g.s + g.sy - g.hh, d = t ? p / (p - k * v * sn) : 1;
    return { x: g.cx + k * u * d, y: g.cy + k * v * cs * d };
  }

  /* ---------- kéo và phóng bản đồ ---------- */
  let vb = { x: 0, y: 0, w: 1600 };
  const MINW = 360;
  function setVB() {
    vb.w = Math.max(MINW, Math.min(1600, vb.w));
    const h = vb.w * 11 / 16;
    vb.x = Math.max(0, Math.min(1600 - vb.w, vb.x));
    vb.y = Math.max(0, Math.min(1100 - h, vb.y));
    svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + h);
    $('#bFit').hidden = vb.w > 1590;
  }
  function fit() {
    vb = narrow() ? { x: 330, y: 200, w: 920 } : { x: 0, y: 0, w: 1600 };
    setVB(); apply3D();
  }
  function zoom(k, cx, cy) {
    const p = toMap(cx, cy), w = Math.max(MINW, Math.min(1600, vb.w * k)), r = w / vb.w;
    vb = { x: p.x - (p.x - vb.x) * r, y: p.y - (p.y - vb.y) * r, w: w };
    setVB();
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
    const dx = e.clientX - o.x, dy = e.clientY - o.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 8 && !svg.hasPointerCapture(e.pointerId)) { svg.setPointerCapture(e.pointerId); svg.classList.add('drag'); }
    if (ptr.size === 2) {
      const other = Array.from(ptr.entries()).filter(function (x) { return x[0] !== e.pointerId; })[0][1];
      const d0 = Math.hypot(o.x - other.x, o.y - other.y), d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 10 && d1 > 10) zoom(d0 / d1, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
    } else if (moved > 8) {
      const a = toMap(o.x, o.y), b = toMap(e.clientX, e.clientY);
      vb.x -= b.x - a.x; vb.y -= b.y - a.y; setVB();
    }
    o.x = e.clientX; o.y = e.clientY;
  });
  const up = function (e) { ptr.delete(e.pointerId); if (!ptr.size) svg.classList.remove('drag'); };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  function boardPick(e) {
    const c = e.target.closest('.city');
    if (c) return onCity(c.dataset.c);
    const r = e.target.closest('.rt');
    if (r) return onRoute(+r.dataset.r);
    if (!sheetEl.hidden && G && !G.pend[0] && G.phase === 'play') closeSheet();
  }
  svg.addEventListener('click', function (e) { if (moved > 8) return; boardPick(e); });
  svg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boardPick(e); } });
  $('#bFit').onclick = function () { vb = { x: 0, y: 0, w: 1600 }; setVB(); };
  $('#b3d').onclick = function () { d3 = !d3; C.store.set('ttr-3d', d3); C.sfx('click'); apply3D(); };
  addEventListener('resize', apply3D);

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
    if (!b || !myTurn()) return;
    pick = pick === b.dataset.c ? null : b.dataset.c;
    C.sfx('flip');
    renderHand(); renderBoard();
    if (pick && !svg.querySelector('.rt.can')) C.toast('Chưa đủ lá ' + T.COLOR_NAME[pick].toLowerCase() + ' để xây tuyến nào.');
  });
  const tk = $('#tickets');
  const hl = function (e, on) { const li = e.target.closest('li'); if (li) { const t = T.TICKETS[+li.dataset.t]; highlight([t.a, t.b], on); } };
  tk.addEventListener('pointerover', function (e) { hl(e, true); });
  tk.addEventListener('pointerout', function (e) { hl(e, false); });
  tk.addEventListener('focusin', function (e) { hl(e, true); });
  tk.addEventListener('focusout', function (e) { hl(e, false); });
  $('#bGuide').onclick = openGuide;
  $('#bQuit').onclick = askQuit;
  $('#bResult').onclick = function () { if (G && G.result) showEnd(); };
  C.soundButton($('#bSnd'));
  C.onGuide = openGuide;

  function start(data) {
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function () { return { G: G, level: level }; }); } catch (e) { /* bỏ qua */ }
    if (data && data.G && data.G.tdeck && data.G.colors) {
      reset(); G = data.G; level = data.level || level; G.ev = []; V = snap(); buildBoard(); fit(); renderAll(); showLock(); C.setPlaying(G.phase !== 'over'); loop();
    } else showLobby();
    C.autoGuide();
  }
  window.TTRUI = { state: function () { return G; }, busy: function () { return busy; }, newGame: newGame, route: onRoute, city: onCity, toMap: toMap, toScreen: toScreen };
  Common.launch(['../../assets/art/eu.jpg', '../../assets/art/ban.jpg'], start);
})();
