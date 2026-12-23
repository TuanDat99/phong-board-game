/* Thư Tình Hoàng Cung: giao diện, hoạt ảnh bốc/đánh bài và hướng dẫn */
(function () {
  'use strict';
  const $ = Common.$, A = LLArt;
  let NM = [tr('Bạn'), tr('Máy')], players = +Common.store.get('ll-players', 2) || 2, tsel = -1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FAST = /[?&]fast/.test(location.search);
  const SPEED = FAST ? 0.012 : reduce ? 0.2 : Common.slow;
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, Math.max(1, ms * SPEED)); }); };
  let note = '', pace = 1, recap = [], decided = ''; // decided: vì sao người bị loại gần nhất bị loại, đọc ở màn hết vòng
  let G = null, busy = false, sel = -1, epoch = 0, level = Common.store.get('ll-level', 'medium'), prevTok = [0, 0];
  const hold = new Set();
  const nm = function (v) { return LL.NAMES[v]; };
  const calm = Common.fx.calm;
  let guarded = []; // ai đang được Cô hầu bảo vệ ở lần vẽ trước, để biết lúc nào vòng khiên vỡ

  /* ---------- dựng giao diện ---------- */
  function hearts(n, pop, big) {
    let s = '';
    const goal = G.goal;
    for (let i = 0; i < goal; i++) s += '<svg class="ht' + (i < n ? ' on' : '') + (pop && i === n - 1 ? ' pop' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/></svg>';
    return '<div class="hearts' + (big ? ' big' : '') + '" role="img" aria-label="' + n + tr(' trái tim trên ') + goal + '">' + s + '</div>';
  }
  function info(p) {
    const turn = G.phase === 'play' && G.cur === p;
    const st = G.out[p] ? tr('<span class="chip out">Bị loại</span>') : G.protect[p] ? tr('<span class="chip shield">Được bảo vệ</span>') : turn ? tr('<span class="chip turn">Đang đi</span>') : '';
    return '<div class="info' + (turn ? ' act' : '') + '" data-p="' + p + '">' + (G.protect[p] && !G.out[p] ? '<i class="aura" aria-hidden="true"><u></u></i>' : '') + '<div class="av" aria-hidden="true">' + ['🙂', '🤖', '🦊', '🐼'][p] + '</div><div><b>' + NM[p] + '</b>' + hearts(G.tokens[p], prevTok[p] < G.tokens[p]) + '<div class="chips">' + st + '</div></div></div>';
  }
  function discs(p) {
    return G.discards[p].map(function (v, i) {
      const k = 'd' + p + '-' + i;
      return '<span class="dc zoomable' + (hold.has(k) ? ' hold' : '') + '" data-k="' + k + '" data-v="' + v + '">' + A.card(v, { cls: 'tiny dead' }) + '</span>';
    }).join('');
  }
  function myHand() {
    const h = G.hands[0], n = h.length, must = G.phase === 'play' && G.cur === 0 && G.drawn && LL.mustCountess(G, 0);
    return h.map(function (v, i) {
      const k = 'h0-' + i;
      return '<button type="button" class="hc' + (i === sel ? ' sel' : '') + (must && v !== 7 ? ' dim' : '') + (hold.has(k) ? ' hold' : '') + '" data-i="' + i + '" data-k="' + k + '" style="--r:' + (n === 1 ? 0 : i === 0 ? -3.5 : 3.5) + 'deg" aria-label="' + nm(v) + tr(', số ') + v + (i === sel ? tr(', đang chọn') : '') + '">' + A.card(v) + '</button>';
    }).join('');
  }
  function oppHand(p) {
    const h = G.hands[p], known = G.know[0][p];
    return h.map(function (v, i) {
      const k = 'h' + p + '-' + i, peek = known != null && h.length === 1 && known === v && !busy;
      return '<span class="' + (peek ? 'up' : '') + (hold.has(k) ? ' hold' : '') + '" data-k="' + k + '">' + (peek ? A.card(v, { cls: 'peek' }) : A.card(null, { down: true })) + '</span>';
    }).join('');
  }
  function deckHTML() {
    const n = G.deck.length, layers = Math.min(9, Math.ceil(n / 1.6)), sh = [];
    for (let i = 1; i <= layers; i++) sh.push(i + 'px ' + i + 'px 0 ' + (i % 2 ? '#2d0b17' : '#8a2a44'));
    const can = !busy && G.phase === 'play' && G.cur === 0 && !G.drawn;
    return '<button type="button" id="deck" class="deck' + (can ? ' can' : '') + (n ? '' : ' empty') + '" data-k="deck" style="--stack:' + (sh.join(',') || '0 0 0 transparent') + tr('" aria-label="Bộ bài, còn ') + n + tr(' lá') + (can ? tr('. Bấm để rút bài') : '') + '">' + A.card(null, { down: true }) + '<span class="cnt">' + n + '</span></button>';
  }
  function mid() {
    const fu = G.faceUp.map(function (v, i) { return '<span class="zoomable ' + (hold.has('fu' + i) ? 'hold' : '') + '" data-k="fu' + i + '" data-v="' + v + '">' + A.card(v, { cls: 'tiny dead' }) + '</span>'; }).join('');
    // lá đã bỏ khỏi vòng gom ở góc bàn, màu xám; lá úp được rút lại (hết bộ bài) thì lên màu và chỗ đó để trống
    return '<div class="slot deckbox">' + deckHTML() + '</div><div class="out">' +
      tr('<span title="Lá bỏ úp đầu vòng, không ai được xem" class="') + (hold.has('rem') ? 'hold' : '') + '" data-k="rem">' + (G.removed ? A.card(null, { down: true, cls: 'dead' }) : tr('<span class="gone">đã rút</span>')) + '</span>' +
      (G.faceUp.length ? tr('<div class="fus" title="Ba lá bỏ ngửa, không dùng trong vòng này">') + fu + '</div>' : '') + '</div>';
  }
  function unseenCounts() {
    const c = {};
    for (let v = 1; v <= 8; v++) c[v] = LL.COUNTS[v];
    const use = function (v) { if (c[v] > 0) c[v]--; };
    G.hands[0].forEach(use); G.discards.forEach(function (d) { d.forEach(use); }); G.faceUp.forEach(use);
    return c;
  }
  function renderSide() {
    const c = unseenCounts(), kn = G.know[0].filter(function (x, q) { return q && x != null && !G.out[q]; });
    let s = '';
    for (let v = 1; v <= 8; v++) {
      let p = '';
      for (let k = 0; k < LL.COUNTS[v]; k++) p += '<u class="' + (k < c[v] ? '' : 'off') + '"></u>';
      s += '<li class="' + (c[v] ? '' : 'zero') + '"><i style="background:' + A.HUE[v] + '">' + v + '</i><span>' + nm(v) + (kn.indexOf(v) >= 0 ? ' ' + Common.icon('eye') : '') + tr('</span><span class="pips" aria-label="còn ') + c[v] + tr(' lá">') + p + '</span></li>';
    }
    $('#unseen').innerHTML = s;
    $('#log').innerHTML = G.log.slice(-14).map(function (e) { return '<li class="' + (e.p < 0 ? 'sys' : 'p' + e.p) + '">' + e.msg + '</li>'; }).join('');
    const lg = $('#log'); lg.scrollTop = lg.scrollHeight;
    $('#round').textContent = tr('Vòng ') + G.round;
  }
  // chỗ ngồi quanh bàn: 2 người thì đối diện, 3 người thì hai bên, 4 người thì trái, đối diện, phải
  function place(p) { return G.n === 2 ? 'top' : G.n === 3 ? ['', 'left', 'right'][p] : ['', 'left', 'top', 'right'][p]; }
  function seat(p) {
    const at = place(p), rot = at === 'left' ? 90 : at === 'right' ? -90 : 180;
    return '<div class="seat at-' + at + (G.out[p] ? ' gone-p' : '') + (G.phase === 'play' && G.cur === p ? ' act' : '') + '" data-seat="' + p + '" data-side="' + rot + '">' + info(p) + '<div class="hand opp">' + oppHand(p) + '</div><div class="disc">' + discs(p) + '</div></div>';
  }
  function render() { Common.glide('.hc', 'data-k', draw); }
  function draw() {
    $('#bResult').hidden = !(G && G.phase === 'gameEnd');
    if (!G) return;
    const top = $('#oppRow');
    $('#table').dataset.n = G.n;
    top.className = 'seats'; top.style.setProperty('--k', G.n - 1);
    let h = ''; for (let p = 1; p < G.n; p++) h += seat(p);
    top.innerHTML = h;
    // chỉ khi ghế thật sự nằm hai bên bàn (màn hình ngang) thì lá mới đặt ngang
    if (matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)').matches) top.querySelectorAll('.at-left .hand>span:not(.up),.at-right .hand>span:not(.up)').forEach(function (e) { e.dataset.rot = e.closest('.seat').dataset.side; });
    $('#mid').innerHTML = mid();
    $('#meRow').innerHTML = info(0) + '<div class="hand">' + myHand() + '</div><div class="disc">' + discs(0) + '</div>';
    renderSide(); renderBar();
    prevTok = G.tokens.slice();
    // khiên hết hạn (tới lượt của người đó) thì vỡ thành hạt sáng
    const now = G.protect.map(function (x, p) { return !!x && !G.out[p]; });
    if (G.phase === 'play') now.forEach(function (on, p) {
      if (on || !guarded[p] || G.out[p]) return;
      const e = document.querySelector('.info[data-p="' + p + '"]');
      if (e) { Common.fx.burst(e.getBoundingClientRect(), 'spark', ['#8ff5cf', '#e2fff4', '#3fcf9f'], 18); Common.sfx('shatter'); }
    });
    guarded = now;
  }

  /* ---------- thanh hướng dẫn thao tác ---------- */
  function plBtn(label, pl, cls) { return '<button type="button" class="cbtn ' + (cls || '') + '" data-pl=\'' + JSON.stringify(pl) + '\'>' + label + '</button>'; }
  const seatEl = function (p) { return p === 0 ? $('#meRow') : document.querySelector('[data-seat="' + p + '"]'); };
  function markTargets(list) {
    document.querySelectorAll('.pick').forEach(function (e) { e.classList.remove('pick'); });
    list.forEach(function (p) { const e = seatEl(p); if (e) e.classList.add('pick'); });
  }
  // mũi tên cong từ lá đang chọn tới người bị nhắm (ván 3–4 người); q < 0 thì xoá
  function aim(q) {
    let s = $('#aim');
    const card = document.querySelector('.hc.sel'), seat = q > 0 && G && G.n > 2 && seatEl(q);
    if (/[?&]fast/.test(location.search) || !card || !seat) { if (s) s.remove(); return; }
    if (!s) {
      s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.id = 'aim'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<defs><marker id="aimh" viewBox="0 0 12 12" refX="7" refY="6" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M1 1L11 6L1 11L4 6Z"/></marker></defs><path class="a0"/><path class="a1" marker-end="url(#aimh)"/>';
      document.body.appendChild(s);
    }
    const c = card.getBoundingClientRect(), t = (seat.querySelector('.hand .lc') || seat).getBoundingClientRect(), x0 = c.left + c.width / 2, y0 = c.top + 6, x2 = t.left + t.width / 2, y2 = t.top + t.height / 2;
    // dừng ở mép ghế, không đè lên lá của họ
    const len = Math.hypot(x2 - x0, y2 - y0) || 1, k = Math.max(0.5, 1 - (Math.min(t.width, t.height) / 2 + 12) / len), x1 = x0 + (x2 - x0) * k, y1 = y0 + (y2 - y0) * k;
    const d = 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'Q' + ((x0 + x1) / 2 + (x2 < x0 ? 1 : -1) * len * 0.1).toFixed(1) + ' ' + (Math.min(y0, y1) - len * 0.12).toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1);
    s.querySelectorAll('path[class]').forEach(function (p) { p.setAttribute('d', d); });
  }
  function renderBar() {
    drawBar();
    // đã chọn mục tiêu thì mũi tên ở lại; đợi lá trên tay nhấc lên xong mới đo chỗ
    const q = tsel, s = sel;
    aim(-1);
    if (q > 0 && s >= 0 && !busy) setTimeout(function () { if (q === tsel && s === sel && !busy) aim(q); }, 60);
  }
  function drawBar() {
    const b = $('#bar');
    markTargets([]);
    b.classList.toggle('ai', !!note);
    if (note) { b.innerHTML = '<p class="bar-msg ainote">' + note + '</p>'; return; }
    if (!G || G.phase !== 'play') { b.innerHTML = tr('<p class="bar-msg">Vòng đã kết thúc.</p>'); return; }
    const outMsg = G.out[0] ? tr('Bạn đã bị loại ở vòng này, chờ các máy đấu tiếp. ') : '';
    if (busy) { b.innerHTML = '<p class="bar-msg">' + outMsg + (G.cur !== 0 ? NM[G.cur] + tr(' đang chơi<span class="dots"></span>') : '…') + '</p>'; return; }
    if (G.cur !== 0) { b.innerHTML = ''; return; }
    if (!G.drawn) { b.innerHTML = (recap.length ? tr('<p class="recap">Lượt trước: ') + recap.join(' ') + '</p>' : '') + tr('<p class="bar-msg big">Bấm <b>bộ bài</b> để rút</p>'); return; }
    const must = LL.mustCountess(G, 0);
    if (sel < 0 || G.hands[0][sel] == null) {
      b.innerHTML = '<p class="bar-msg">' + (must ? tr('Bạn cầm Nữ bá tước cùng Nhà vua hoặc Hoàng tử nên <b>phải đánh Nữ bá tước</b>.') : tr('Chọn <b>một lá</b> để đánh')) + '</p>';
      return;
    }
    const v = G.hands[0][sel], legal = LL.legalPlays(G, 0).filter(function (x) { return x.i === sel; }), none = legal.some(function (x) { return x.none; });
    const foes = []; legal.forEach(function (x) { if (x.target != null && x.target !== 0 && foes.indexOf(x.target) < 0) foes.push(x.target); });
    let ch;
    if (none) ch = plBtn(tr('Đánh (đối thủ đều được bảo vệ nên không có tác dụng)'), { i: sel, none: true });
    else if (v === 1 || v === 2 || v === 3 || v === 6) {
      const t = foes.length === 1 ? foes[0] : foes.indexOf(tsel) >= 0 ? tsel : -1;
      const pickRow = foes.length > 1 ? tr('<div class="choices"><span>Nhắm vào:</span>') + foes.map(function (q) { return '<button type="button" class="gbtn' + (q === t ? ' on' : '') + '" data-t="' + q + '"><b>' + NM[q] + '</b><small>' + G.tokens[q] + ' ❤</small></button>'; }).join('') + '</div>' : '';
      if (foes.length > 1) markTargets(foes);
      if (t < 0) ch = pickRow;
      else if (v === 1) {
        const c = unseenCounts();
        // Luật cho đoán bất kỳ lá nào trừ Cận vệ, kể cả lá đã lộ hết: nút chỉ làm mờ chứ không khoá,
        // nếu khoá thì khi mọi lá 2–8 đều đã lộ (dễ gặp khi chơi 2 người) người chơi cầm 2 Cận vệ sẽ kẹt.
        ch = pickRow + tr('<div class="choices"><span>Đoán lá ') + NM[t] + tr(' đang cầm:</span>') + [2, 3, 4, 5, 6, 7, 8].map(function (g) { return '<button type="button" class="gbtn' + (c[g] ? '' : ' zero') + '" data-pl=\'' + JSON.stringify({ i: sel, target: t, guess: g }) + '\'' + (c[g] ? '' : tr(' title="Lá này đã lộ hết, đoán sẽ trượt"')) + '><b>' + g + ' · ' + nm(g) + tr('</b><small>còn ') + c[g] + tr(' lá</small></button>'); }).join('') + '</div>';
      } else {
        // Nam tước và Nhà vua dùng lá CÒN LẠI trên tay: ghi rõ lá đó trên nút để khỏi nhầm với lá vừa đánh
        const keep = G.hands[0][1 - sel], mine = nm(keep) + ' (' + keep + ')';
        const lab = { 2: tr('Xem bài của '), 3: tr('So lá ') + mine + tr(' của bạn với '), 6: tr('Đổi lá ') + mine + tr(' của bạn với ') }[v];
        ch = pickRow + plBtn(lab + NM[t], { i: sel, target: t });
      }
    } else if (v === 5) {
      ch = (foes.length ? foes.map(function (q) { return plBtn(tr('Bắt ') + NM[q] + tr(' bỏ bài'), { i: sel, target: q }); }).join('') : tr('<span>Đối thủ đều đang được bảo vệ.</span>')) + plBtn(tr('Tự bỏ bài của mình'), { i: sel, target: 0 }, 'line');
      markTargets(foes);
    } else if (v === 8) ch = plBtn(tr('Vẫn bỏ Công chúa (bạn sẽ bị loại)'), { i: sel }, 'danger');
    else ch = plBtn(tr('Đánh ') + nm(v), { i: sel });
    b.innerHTML = '<div class="bar-card">' + A.card(v, { cls: 'sm' }) + '<span><b>' + nm(v) + ' (' + v + ')</b>: ' + A.FX[v] + '</span></div><div class="choices">' + ch + '</div>';
  }

  /* ---------- hiệu ứng ---------- */
  function toast(m) { Common.toast(m, 2300); }
  function rectOf(k) {
    const e = document.querySelector('[data-k="' + k + '"]');
    if (!e) return null;
    return Common.box(e.querySelector('.lc') || e);
  }
  function unhold(k) { hold.delete(k); const e = document.querySelector('[data-k="' + k + '"]'); if (e) { e.classList.remove('hold'); e.classList.add('fresh'); } }
  function fly(v, from, to, o) {
    o = o || {};
    return new Promise(function (res) {
      if (!from || !to || SPEED < 0.05) { res(); return; }
      const w = document.createElement('div');
      w.className = 'fly'; w.style.left = to.left + 'px'; w.style.top = to.top + 'px';
      w.innerHTML = A.card(v, { down: false });
      const lc = w.firstChild; lc.style.setProperty('--cw', to.width + 'px');
      $('#fx').appendChild(w);
      const inn = lc.querySelector('.lc-in'), dur = (o.dur || 640) * SPEED * pace;
      const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = from.width / to.width, ra = from.rot || 0, rb = to.rot || 0, lift = o.lift != null ? o.lift : -40, r0 = o.rot || 0;
      const mx = dx * 0.5, my = dy * 0.5 + lift;
      const a = w.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(' + (ra + r0) + 'deg)' },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(' + ((s + 1) / 2 * 1.07) + ') rotate(' + ((ra + rb) / 2 + r0 * 0.3 - 4) + 'deg)', offset: 0.45 },
        { transform: 'translate(0,0) scale(1) rotate(' + rb + 'deg)' }
      ], { duration: dur, easing: 'cubic-bezier(.42,.05,.25,1)' });
      inn.animate([{ transform: 'rotateY(' + (o.downFrom ? 180 : 0) + 'deg)' }, { transform: 'rotateY(' + (o.downFrom ? 180 : 0) + 'deg)', offset: 0.18 }, { transform: 'rotateY(' + (o.downTo ? 180 : 0) + 'deg)', offset: 0.78 }, { transform: 'rotateY(' + (o.downTo ? 180 : 0) + 'deg)' }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      Common.sfx(o.sfx || 'deal');
      if (o.downFrom !== o.downTo) setTimeout(function () { Common.sfx('flip'); }, dur * 0.45);
      let done = false;
      const fin = function () { if (done) return; done = true; if (!o.keep) w.remove(); res(w); };
      a.onfinish = fin; setTimeout(fin, dur + 150);
    });
  }
  function deckRect() { return Common.box(document.querySelector('#deck .lc')); }
  function showOv(html, o) {
    o = o || {};
    return new Promise(function (res) {
      const ov = $('#ov'); let done = false, t = null;
      ov.innerHTML = '<div class="ov-box" role="dialog" aria-live="polite">' + tr.log(html) + '</div>';
      ov.hidden = false;
      const fin = function () { if (done) return; done = true; clearTimeout(t); ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; res(); };
      ov._fin = fin;
      requestAnimationFrame(function () { requestAnimationFrame(function () { ov.querySelectorAll('.lc.flipin').forEach(function (c) { setTimeout(function () { c.classList.remove('down'); Common.sfx('flip'); }, 120 * SPEED); }); }); });
      if (o.ms) t = setTimeout(fin, Math.max(20, o.ms * SPEED * pace));
      else if (SPEED < 0.05 && !o.keep) t = setTimeout(fin, 40);
      ov.onclick = function (e) { if (o.hold ? e.target.closest('[data-ok]') : true) fin(); };
    });
  }
  const cardFig = function (v, cap, cls) { return '<figure class="' + (cls || '') + '">' + A.card(v, { down: true, cls: 'flipin xl' }) + (cap ? '<figcaption>' + cap + '</figcaption>' : '') + '</figure>'; };

  /* hiệu ứng riêng của từng lá khi đánh ra */
  const FXC = { 1: ['⚔️', '#a93b2a'], 2: ['👁️', '#2b7a72'], 3: ['⚖️', '#7d2f4c'], 4: ['🛡️', '#3f67a8'], 5: ['🌀', '#2a6f8e'], 6: ['👑', '#a5651a'], 7: ['🎭', '#6b3f92'], 8: ['💌', '#b53f6b'] };
  function cardFx(v, who, centre, target) {
    const F = Common.fx, me = seatEl(who), foe = seatEl(target != null && target !== who ? target : (who === 0 ? 1 : 0));
    const r = function (e) { return e ? e.getBoundingClientRect() : null; };
    if (v === 1) { F.slash(r(foe)); F.burst(r(foe), 'spark', ['#fff2c0', '#ffb347'], 16); }
    else if (v === 2) F.ring(r(foe), '#59d8c8');
    else if (v === 3) { F.burst(centre, 'spark', ['#ffd978', '#ff7d5c'], 34); F.shake($('#table')); }
    else if (v === 4) F.ring(r(me), '#8ec5ff');
    else if (v === 5) { F.burst(centre, 'star', ['#8fd3ff', '#fff1a8'], 18); F.ring(centre, '#8fd3ff'); }
    else if (v === 6) F.burst(centre, 'star', ['#ffd257', '#fff0b0'], 28);
    else if (v === 7) F.burst(centre, 'petal', ['#c79bff', '#f3d27c'], 26);
    else F.burst(centre, 'heart', ['#ff6f9c', '#ffb3c8'], 26);
  }

  // so bài của Nam tước: hai lá lao vào nhau, loé sáng, rồi lá thắng nhô lên viền vàng, lá thua nghiêng xuống đóng dấu
  async function duel(loser, delay) {
    const box = $('#ov .ov-box'), fig = box ? [].slice.call(box.querySelectorAll('.duel figure')) : [];
    if (fig.length !== 2) return;
    await Common.pause(delay);
    if (!box.isConnected) return;
    const r = fig.map(function (x) { return x.querySelector('.lc').getBoundingClientRect(); }), gap = Math.max(0, (r[1].left - r[0].right) / 2) + r[0].width * 0.06, flat = Math.abs(r[0].top - r[1].top) < 40;
    fig.forEach(function (x, i) {
      const s = (i ? -1 : 1) * (flat ? 1 : 0);
      Common.fx.play(x, [{ transform: 'none' }, { transform: 'translateX(' + -s * 34 + 'px) rotate(' + -s * 5 + 'deg)', offset: 0.42, easing: 'cubic-bezier(.7,0,1,.6)' }, { transform: 'translateX(' + s * gap + 'px) rotate(' + s * 4 + 'deg)', offset: 0.62, easing: 'ease-out' }, { transform: 'translateX(' + -s * 12 + 'px)', offset: 0.82 }, { transform: 'none' }], { duration: 760 });
    });
    await Common.pause(470);
    if (!box.isConnected) return;
    Common.sfx('clash');
    Common.fx.burst({ left: (r[0].right + r[1].left) / 2 - 1, top: (r[0].top + r[1].bottom) / 2 - 1, width: 2, height: 2 }, 'spark', ['#fff8d8', '#ffd257', '#ff8a5c'], 30);
    Common.fx.shake(box);
    await Common.pause(330);
    if (!box.isConnected) return;
    if (loser >= 0) fig.forEach(function (x) {
      const lost = +x.dataset.p === loser;
      x.classList.add(lost ? 'lose' : 'won', lost ? 'fell' : 'rose');
      if (lost) x.insertAdjacentHTML('beforeend', '<span class="stamp">' + tr('THUA') + '</span>');
    });
    Common.sfx(loser >= 0 ? 'seal' : 'place');
    box.querySelector('.res').classList.remove('late');
  }
  // con dấu sáp đóng "cộp" lên trái tim vừa giành được
  async function waxSeal(E) {
    if (calm()) return;
    const list = [].slice.call(document.querySelectorAll('#ov .hearts.big .ht.pop'));
    list.forEach(function (h) { h.classList.add('wait'); });
    await Common.pause(620);
    if (E !== epoch) return;
    list.forEach(function (h) {
      if (!h.isConnected) return;
      const r = h.getBoundingClientRect(), s = document.createElement('div');
      s.className = 'fx-p wax'; s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
      s.innerHTML = '<svg viewBox="0 0 64 64"><path d="M32 3c6 0 8 4 13 5s10 3 11 9 5 8 5 14-5 8-6 14-6 9-12 10-7 6-13 6-8-5-13-6S7 51 6 45 2 37 3 31s4-9 6-14 6-8 11-9S26 3 32 3Z" fill="#a4161f"/><circle cx="32" cy="32" r="20" fill="#c3222d" stroke="#7d0d15" stroke-width="2"/><path d="M32 44s-12-8-12-16a6.6 6.6 0 0 1 12-4 6.6 6.6 0 0 1 12 4c0 8-12 16-12 16Z" fill="none" stroke="#ffc9a8" stroke-width="2.6"/></svg>';
      document.body.appendChild(s);
      Common.fx.play(s, [{ transform: 'translate(-50%,-50%) scale(3.2) rotate(-24deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.92) rotate(0deg)', opacity: 1, offset: 0.26, easing: 'ease-out' }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.62 }, { transform: 'translate(-50%,-90%) scale(1.25)', opacity: 0 }], { duration: 980, easing: 'cubic-bezier(.6,0,1,.7)', fill: 'forwards' }).then(function () { s.remove(); });
      setTimeout(function () {
        if (E !== epoch) return;
        h.classList.remove('wait'); Common.sfx('seal'); Common.fx.burst(r, 'spark', ['#ffe9a8', '#ffd257', '#ff8fa6'], 20);
      }, 255);
    });
    setTimeout(function () { if (E === epoch) Common.sfx('heart'); }, 420);
  }

  /* ---------- diễn hoạt từng sự kiện ---------- */
  async function handle(e, who, fromR, lens, E) {
    if (E !== epoch) return;
    const t = e.target;
    if (e.t === 'play') {
      const k = 'd' + who + '-' + lens[who];
      const tb = $('#table').getBoundingClientRect(), cw = Math.min(190, tb.width * 0.42, innerHeight * 0.36);
      const top = Math.max(70, Math.min(innerHeight - cw * 1.8, tb.top + tb.height / 2 - cw * 0.87));
      const centre = { left: tb.left + tb.width / 2 - cw / 2, top: top, width: cw, height: cw * 1.75 };
      if (Common.fx.calm()) await fly(e.card, fromR, rectOf(k), { downFrom: who !== 0, downTo: false, rot: who ? 6 : -6, sfx: 'place', dur: 560 });
      else {
        // lá bài bay ra giữa bàn, phóng to, phát hiệu ứng rồi mới nằm xuống chồng bỏ
        const big = await fly(e.card, fromR, centre, { downFrom: who !== 0, downTo: false, rot: who ? 8 : -8, sfx: 'flip', dur: 480, keep: true });
        if (who !== 0) await Common.pause(900);
        if (E !== epoch) return;
        cardFx(e.card, who, centre, e.target);
        const tg = e.target != null && e.target !== who ? ' → ' + NM[e.target] : '';
        await Common.fx.banner(FXC[e.card][0], NM[who] + tr(' đánh ') + nm(e.card) + tg, FXC[e.card][1], who ? 2100 : 1600);
        if (big) big.remove();
        if (E !== epoch) return;
        await fly(e.card, centre, rectOf(k), { downFrom: false, downTo: false, sfx: 'place', dur: 380, lift: -18 });
      }
      unhold(k);
    } else if (e.t === 'guard') {
      if (e.hit) decided = NM[who] + tr(' đoán trúng lá ') + nm(e.guess) + tr(' của ') + (NM[t] === tr('Bạn') ? tr('bạn') : NM[t]) + '.';
      await showOv('<h3>' + NM[who] + tr(' đánh Cận vệ</h3><p>') + NM[who] + tr(' đoán ') + NM[t] + tr(' đang cầm:</p><div class="ov-cards">') + cardFig(e.guess, nm(e.guess)) + '</div><p class="res ' + (e.hit ? 'hit' : 'miss') + '">' + (e.hit ? tr('Đoán TRÚNG! ') + NM[t] + tr(' bị loại.') : tr('Đoán trượt, không có gì xảy ra.')) + '</p>', { ms: 2300 });
    } else if (e.t === 'priest') {
      if (who === 0) await showOv(tr('<h3>Mục sư cho bạn xem bài</h3><p>Lá ') + NM[t] + tr(' đang cầm là:</p><div class="ov-cards">') + cardFig(e.seen, nm(e.seen)) + tr('</div><p>Hãy nhớ lá này nhé! Nó sẽ hiện ở bàn cho đến khi họ đổi bài.</p><div class="row2"><button type="button" class="cbtn" data-ok>Đã nhớ ✔</button></div>'), { hold: true });
      else if (t === 0) await showOv('<h3>' + NM[who] + tr(' đánh Mục sư</h3><p>') + NM[who] + tr(' lén xem lá bài trên tay bạn.</p>'), { ms: 1500 });
      else { toast(NM[who] + tr(' lén xem bài của ') + NM[t] + '.'); await wait(pace * 1000); }
    } else if (e.t === 'baron') {
      if (e.loser >= 0) { const lo = Math.min(e.mine, e.theirs), hi = Math.max(e.mine, e.theirs); decided = NM[e.loser] + tr(' thua khi so bài: ') + nm(lo) + ' (' + lo + ')' + tr(' nhỏ hơn ') + nm(hi) + ' (' + hi + ').'; }
      const l = e.loser, seen = who === 0 || t === 0;
      const val = function (p) { return p === who ? e.mine : e.theirs; };
      // hai máy so bài với nhau thì bạn không được xem lá của họ
      const quick = calm();
      const f = function (p) { return '<figure data-p="' + p + '" class="' + (quick && l === p ? 'lose' : '') + '">' + (seen ? A.card(val(p), { down: true, cls: 'flipin xl' }) + '<figcaption>' + NM[p] + ': ' + nm(val(p)) + '</figcaption>' : A.card(null, { down: true, cls: 'xl' }) + '<figcaption>' + NM[p] + '</figcaption>') + (quick && l === p ? '<span class="stamp">' + tr('THUA') + '</span>' : '') + '</figure>'; };
      const a = who === 0 || t !== 0 ? who : t, b = a === who ? t : who;
      const shown = showOv('<h3>' + NM[who] + tr(' đánh Nam tước: so lá còn lại trên tay!</h3><div class="ov-cards duel">') + f(a) + f(b) + '</div><p class="res' + (quick ? '' : ' late') + '">' + (l < 0 ? tr('Hai lá bằng nhau, không ai bị loại.') : NM[l] + tr(' có lá nhỏ hơn nên bị loại.')) + '</p>', { ms: seen ? 3400 : 2600 });
      if (!quick) duel(l, seen ? 1500 : 700);
      await shown;
    } else if (e.t === 'handmaid') {
      toast(NM[who] + tr(' được Cô hầu bảo vệ đến lượt kế tiếp.')); Common.sfx('heart'); await wait(pace * 900);
    } else if (e.t === 'prince') {
      await showOv('<h3>' + NM[who] + tr(' đánh Hoàng tử</h3><p>') + (t === who ? NM[who] + tr(' tự bỏ lá:') : NM[t] + tr(' phải bỏ lá:')) + '</p><div class="ov-cards">' + cardFig(e.discarded, nm(e.discarded)) + '</div>' + (e.discarded === 8 ? tr('<p class="res bad">Đó là Công chúa! Bị loại.</p>') : tr('<p>Rồi rút lá mới.</p>')), { ms: 2200 });
    } else if (e.t === 'redraw') {
      const k = 'h' + e.p + '-0';
      // hết bộ bài thì Hoàng tử cho rút lá bỏ úp: lá bay từ ô bỏ úp chứ không phải chồng bài rỗng
      await fly(e.p === 0 ? e.card : null, (e.fromRemoved ? rectOf('rem') : deckRect()) || deckRect(), rectOf(k), { downFrom: true, downTo: e.p !== 0, dur: 620 });
      unhold(k);
    } else if (e.t === 'king') {
      const a = rectOf('h' + who + '-0'), b = rectOf('h' + t + '-0'), mine = who === 0 || t === 0;
      await Promise.all([
        fly(mine ? G.hands[who][0] : null, b, a, { downFrom: t !== 0, downTo: who !== 0, dur: 760, lift: -60, rot: -8 }),
        fly(mine ? G.hands[t][0] : null, a, b, { downFrom: who !== 0, downTo: t !== 0, dur: 760, lift: 40, rot: 8 })]);
      unhold('h' + who + '-0'); unhold('h' + t + '-0');
      toast(NM[who] + tr(' đổi bài với ') + NM[t] + '.'); await wait(300);
    } else if (e.t === 'countess') {
      toast(NM[who] + tr(' đánh Nữ bá tước (không có hiệu ứng).')); await wait(pace * 800);
    } else if (e.t === 'noeffect') {
      toast(tr('Đối thủ đều đang được Cô hầu bảo vệ nên lá này không có tác dụng.')); await wait(pace * 900);
    } else if (e.t === 'out') {
      if (e.why === 'princess') decided = NM[e.p] + tr(' đã bỏ Công chúa nên bị loại.');
      Common.sfx('out'); Common.fx.shake($('#table'));
      const cs = e.why === 'princess' ? [8] : e.cards, why = { guard: tr('bị đoán trúng'), baron: tr('thua khi so bài'), princess: tr('đã bỏ Công chúa') }[e.why] || '';
      await showOv('<h3>' + NM[e.p] + tr(' bị loại!</h3><div class="ov-cards">') + cs.map(function (v) { return '<figure class="lose">' + A.card(v, { down: true, cls: 'flipin xl' }) + '<figcaption>' + nm(v) + tr('</figcaption><span class="stamp">Bị loại</span></figure>'); }).join('') + '</div><p>' + NM[e.p] + ' ' + why + tr(' nên không được chơi tiếp trong vòng này.</p>'), { ms: 2500 });
    }
  }

  async function doPlay(pl) {
    const E = epoch;
    if (G.cur === 0) recap = [];
    busy = true; sel = -1; tsel = -1;
    // máy đánh lá cũ hay lá vừa rút là bí mật: lá bay ra từ một trong hai chỗ, chọn ngẫu nhiên
    const who = G.cur, fromE = document.querySelector('[data-k="h' + who + '-' + (who ? Math.floor(Math.random() * G.hands[who].length) : pl.i) + '"]');
    const fromR = fromE ? (fromE.querySelector('.lc') || fromE).getBoundingClientRect() : null;
    const lens = G.discards.map(function (d) { return d.length; });
    G.ev = [];
    const r = LL.play(G, pl);
    if (!r.ok) { busy = false; toast(r.msg); render(); return false; }
    const evs = G.ev.slice();
    for (let q = 0; q < G.n; q++) for (let i = lens[q]; i < G.discards[q].length; i++) hold.add('d' + q + '-' + i);
    evs.forEach(function (e) { if (e.t === 'redraw') hold.add('h' + e.p + '-0'); if (e.t === 'king') { hold.add('h' + e.p + '-0'); hold.add('h' + e.target + '-0'); } });
    render();
    for (let i = 0; i < evs.length; i++) { await handle(evs[i], who, fromR, lens, E); if (E !== epoch) return false; }
    hold.clear(); render();
    return true;
  }

  /* ---------- luồng ván chơi ---------- */
  async function dealIntro() {
    const E = epoch;
    guarded = [];
    busy = true; sel = -1; tsel = -1;
    const keys = ['rem'];
    G.faceUp.forEach(function (v, i) { keys.push('fu' + i); });
    for (let p = 0; p < G.n; p++) keys.push('h' + p + '-0');
    keys.forEach(function (k) { hold.add(k); });
    render();
    if (calm()) Common.sfx('shuffle');
    await Common.fx.riffle(deckRect(), A.card(null, { down: true })); if (E !== epoch) return;
    await wait(80);
    const jobs = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = k === 'h0-0' ? G.hands[0][0] : k.indexOf('fu') === 0 ? G.faceUp[+k.slice(2)] : null;
      const faceUp = k.indexOf('fu') === 0 || k === 'h0-0';
      jobs.push(fly(v, deckRect(), rectOf(k), { downFrom: true, downTo: !faceUp, dur: 560, lift: -22, rot: (i % 2 ? 5 : -5) }).then((function (kk) { return function () { unhold(kk); }; })(k)));
      await wait(190);
    }
    await Promise.all(jobs);
    if (E !== epoch) return;
    hold.clear(); busy = false;
    step();
  }
  async function step() {
    if (!G) return;
    const E = epoch;
    render();
    if (G.phase !== 'play') { await showRoundEnd(); return; }
    if (G.cur !== 0) { await aiTurn(); if (E === epoch) step(); return; }
    busy = false; render();
  }
  function tell(t) { note = t; renderBar(); }
  // lượt của máy đi từng bước, có lời thuật, để người chơi kịp theo dõi
  async function aiTurn() {
    const E = epoch, q = G.cur, me = '<b>' + NM[q] + '</b>';
    busy = true; pace = 1.2; render();
    tell(me + tr(' đến lượt, đang rút 1 lá…'));
    await Common.pause(900); if (E !== epoch) return;
    LL.beginTurn(G);
    hold.add('h' + q + '-1'); render();
    await fly(null, deckRect(), rectOf('h' + q + '-1'), { downFrom: true, downTo: true, dur: 560 }); if (E !== epoch) return;
    unhold('h' + q + '-1');
    tell(me + tr(' đang chọn lá để đánh…'));
    await Common.pause(1200); if (E !== epoch) return;
    const pl = LL.aiChoose(G, q), card = G.hands[q][pl.i];
    const aim = pl.target != null && pl.target !== q ? tr(' vào <b>') + NM[pl.target] + '</b>' : '';
    tell(me + tr(' đánh <b>') + nm(card) + '</b>' + aim + (pl.guess ? tr(', đoán là <b>') + nm(pl.guess) + '</b>' : ''));
    const mark = G.log[G.log.length - 1];
    await doPlay(pl); if (E !== epoch) return;
    const done = G.log.slice(G.log.indexOf(mark) + 1).map(function (l) { return l.msg; }).join(' ');
    busy = true; tell(done);
    await Common.pause(2000); if (E !== epoch) return;
    recap.push(done); if (recap.length > 3) recap.shift();
    note = ''; pace = 1; busy = false;
  }
  async function drawClick() {
    if (busy || !G || G.phase !== 'play') return;
    if (G.cur !== 0) { toast(tr('Chưa đến lượt bạn.')); return; }
    if (G.drawn) { toast(tr('Bạn đã rút bài rồi, hãy chọn một lá để đánh.')); return; }
    const E = epoch;
    busy = true;
    LL.beginTurn(G);
    const k = 'h0-' + (G.hands[0].length - 1);
    hold.add(k); render();
    await fly(G.hands[0][G.hands[0].length - 1], deckRect(), rectOf(k), { downFrom: true, downTo: false, dur: 620, lift: -46 });
    if (E !== epoch) return;
    unhold(k); busy = false; sel = -1; render();
    const must = LL.mustCountess(G, 0);
    if (must) toast(tr('Bạn cầm Nữ bá tước cùng Nhà vua/Hoàng tử: phải đánh Nữ bá tước.'));
  }
  function handClick(i) {
    if (busy || !G || G.phase !== 'play' || G.cur !== 0) return;
    if (!G.drawn) { toast(tr('Hãy bấm vào bộ bài để rút một lá trước.')); return; }
    if (LL.mustCountess(G, 0) && G.hands[0][i] !== 7) {
      // lá bị cấm lắc đầu, lá Nữ bá tước nháy viền tím để chỉ đúng lá phải đánh
      toast(tr('Bạn phải đánh Nữ bá tước (đang cầm cùng Nhà vua hoặc Hoàng tử).')); Common.sfx('deny');
      Common.fx.nope(document.querySelector('.hc[data-i="' + i + '"]'));
      const c = document.querySelector('.hc[data-i="' + (1 - i) + '"]');
      if (c) { c.classList.remove('royal'); void c.offsetWidth; c.classList.add('royal'); }
      return;
    }
    sel = sel === i ? -1 : i; tsel = -1; Common.sfx('click'); render();
  }
  async function showRoundEnd() {
    const E = epoch;
    busy = true; render();
    await wait(600); if (E !== epoch) return;
    const R = G.result, over = G.phase === 'gameEnd';
    if (over) Common.setPlaying(false);
    const champs = over ? G.winners || [G.winner] : [];
    const last = function (p) { return R.hands[p][0] != null ? R.hands[p][0] : G.discards[p][G.discards[p].length - 1]; };
    const won = function (p) { return R.winners.indexOf(p) >= 0; };
    const reason = R.reason === 'out' ? decided || tr('Chỉ còn một người chưa bị loại.') : R.reason === 'showdown' ? tr('Hết bộ bài, mọi người còn lại lật bài: lá số lớn nhất thắng.') : tr('Lá cao nhất bằng nhau, so tổng số các lá đã bỏ: ai nhiều hơn thắng.');
    const title = R.winners.length > 1 ? tr('Vòng ') + G.round + tr(': hòa!') : NM[R.winners[0]] + tr(' thắng vòng ') + G.round + '!';
    let figs = '', score = '';
    for (let p = 0; p < G.n; p++) {
      figs += '<figure class="' + (won(p) ? '' : 'lose') + '">' + A.card(last(p), { down: true, cls: 'flipin' + (G.n > 2 ? '' : ' xl') }) + '<figcaption>' + NM[p] + (G.out[p] ? tr(' (bị loại)') : '') + '</figcaption></figure>';
      score += '<div><b>' + NM[p] + '</b>' + hearts(G.tokens[p], won(p), true) + '</div>';
    }
    let html = '<h3>' + (over ? tr('Kết thúc ván!') : tr('Kết thúc vòng')) + '</h3><p class="win-t">' + title + '</p><div class="ov-cards">' + figs + '</div><p>' + reason + '</p><div style="display:flex;justify-content:center;gap:20px;flex-wrap:wrap">' + score + '</div>';
    if (over) html += '<p class="win-t" style="margin-top:12px">' + (champs.length > 1 ? champs.map(function (p) { return NM[p]; }).join(tr(' và ')) + tr(' cùng đủ tim nên cùng thắng!') : G.winner === 0 ? tr('Bạn đã gửi thư tình thành công!') : NM[G.winner] + tr(' giành được trái tim Công chúa.')) + tr('</p><div class="row2"><button type="button" class="cbtn" data-ok data-act="new">Chơi ván mới</button><button type="button" class="cbtn line" data-ok data-act="lobby">Đổi cấp độ, số người</button><button type="button" class="cbtn line" data-ok data-act="close">Xem lại bàn</button></div>');
    else html += tr('<div class="row2"><button type="button" class="cbtn" data-ok data-act="next">Vòng tiếp theo</button></div>');
    if (calm() || (R.winners.length === 1 && R.winners[0] === 0)) Common.sfx(R.winners.length === 1 && R.winners[0] === 0 ? 'win' : 'heart');
    if (over && G.winner === 0) confetti();
    const closed = showOv(html, { hold: true, keep: true });
    waxSeal(E);
    await closed;
  }
  function confetti() {
    if (SPEED < 0.05) return;
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span');
      s.className = 'conf'; s.textContent = ['❤', '💌', '✨', '🌹'][i % 4];
      s.style.left = (Math.random() * 100) + 'vw'; s.style.animationDuration = (2.4 + Math.random() * 2.4) + 's'; s.style.animationDelay = (Math.random() * 0.8) + 's';
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 6000);
    }
  }
  /* ---------- màn bắt đầu, thoát ván ---------- */
  function showLevel() {
    $('#lvChip').textContent = Common.levelName(level);
    $('#lvNote').textContent = Common.levelNote(level) + tr(' Muốn đổi cấp độ hoặc số người, hãy thoát ván rồi bắt đầu ván mới.');
  }
  function toLobby() {
    epoch++; hold.clear(); guarded = []; sel = -1; tsel = -1; aim(-1); busy = false; G = null; note = ''; pace = 1; recap = [];
    const ov = $('#ov'); if (ov._fin) ov._fin();
    ov.hidden = true; ov.innerHTML = ''; $('#fx').innerHTML = ''; $('#bResult').hidden = true;
    Common.setPlaying(false);
    Common.lobby({ title: tr('Thư Tình Hoàng Cung'), level: level, onGuide: function () { openGuide(0); },
      groups: [{ id: 'n', label: tr('Số người chơi'), value: players, choices: [{ v: 2, name: '2' }, { v: 3, name: '3' }, { v: 4, name: '4' }] }],
      onStart: function (v) { level = v.level; players = +v.n; Common.store.set('ll-level', level); Common.store.set('ll-players', players); newGame(); } });
  }
  async function askQuit() {
    if (G && G.phase !== 'gameEnd' && !(await Common.confirmQuit())) return;
    Common.goHome();
  }
  function newGame() {
    epoch++; hold.clear(); guarded = []; aim(-1); busy = false; sel = -1; tsel = -1; note = ''; pace = 1; recap = [];
    const ov = $('#ov'); if (ov._fin) ov._fin();
    $('#fx').innerHTML = '';
    G = LL.newGame({ level: level, n: players });
    NM = G.names; prevTok = G.names.map(function () { return 0; });
    showLevel(); Common.setPlaying(true);
    dealIntro();
  }

  /* ---------- hướng dẫn ---------- */
  function charRow(v, extra) {
    const x = {
      1: [tr('Đoán bài'), tr('Chọn một tên nhân vật (trừ Cận vệ) mà bạn nghĩ đối thủ đang cầm. <b>Đoán đúng thì đối thủ bị loại ngay</b>. Đoán sai thì không có gì xảy ra.')],
      2: [tr('Xem bài'), tr('Lén xem lá bài đối thủ đang cầm (chỉ bạn thấy). Hãy nhớ nó để dùng cho các lượt sau.')],
      3: [tr('So bài'), tr('Bạn và đối thủ cùng so lá bài trên tay: <b>ai có số nhỏ hơn bị loại</b>. Bằng nhau thì không ai bị loại. (Lá bạn đang so là lá còn lại trên tay, không phải lá Nam tước vừa đánh.)')],
      4: [tr('Bảo vệ'), tr('Từ lúc đánh cho đến lượt kế tiếp của bạn, <b>không ai nhắm vào bạn được</b>: các lá nhắm vào bạn sẽ mất tác dụng.')],
      5: [tr('Bắt bỏ bài'), tr('Chọn một người chơi (<b>kể cả chính bạn</b>): người đó bỏ lá trên tay (không dùng hiệu ứng) rồi rút lá mới. Nếu lá bị bỏ là Công chúa thì người đó bị loại. Nếu bộ bài đã hết, rút lá bỏ úp.')],
      6: [tr('Đổi bài'), tr('Đổi lá bài trên tay bạn với lá bài trên tay đối thủ.')],
      7: [tr('Bắt buộc đánh'), tr('Không có hiệu ứng. Nhưng <b>nếu bạn cầm Nữ bá tước cùng Nhà vua hoặc Hoàng tử thì bắt buộc phải đánh Nữ bá tước</b>. Bạn cũng có thể chủ động đánh nó để đánh lừa đối thủ.')],
      8: [tr('Giữ kỹ!'), tr('Số lớn nhất, nhưng <b>nếu bạn bỏ lá này vì bất kỳ lý do gì thì bạn bị loại</b>. Hãy cầm nó đến cuối vòng.')]
    }[v];
    return '<div class="chr">' + A.card(v, { cls: 'sm' }) + '<div><h4>' + v + ' · ' + nm(v) + ' <span class="pill">' + x[0] + '</span> <small>(' + LL.COUNTS[v] + tr(' lá trong bộ)</small></h4><p>') + x[1] + '</p></div></div>';
  }
  function guidePages() {
    const back = function (t) { return '<figure>' + A.card(null, { down: true }) + '<figcaption>' + t + '</figcaption></figure>'; };
    return [
      { t: tr('Mục tiêu'), h: tr('<p>Bạn là một chàng trai muốn gửi <b>lá thư tình</b> đến Công chúa. Mỗi lá bài là một nhân vật trong cung có thể giúp (hoặc cản) lá thư của bạn đến nơi.</p><p>Trò chơi chia thành nhiều <b>vòng</b>. Thắng một vòng được <b>1 trái tim ❤</b>. Chơi 2 người cần <b>7 trái tim</b>, 3 người cần <b>5</b>, 4 người cần <b>4</b> để thắng cả ván.</p><p>Một vòng kết thúc khi:</p><ul><li>chỉ còn <b>một người chưa bị loại</b>, người đó thắng; hoặc</li><li><b>bộ bài rút hết</b>: những người còn lại lật bài, ai có <b>số lớn nhất</b> thì thắng.</li></ul><div class="fig">', 'g1') + [8, 6, 1].map(function (v) { return '<figure>' + A.card(v, { cls: 'sm' }) + '<figcaption>' + (v === 8 ? tr('Số càng lớn càng gần Công chúa') : v === 6 ? '' : tr('Số nhỏ nhất')) + '</figcaption></figure>'; }).join('') + tr('</div><div class="tip">Luật theo bản 16 lá quen thuộc ở Việt Nam. Khác một chỗ: trang hướng dẫn tiếng Việt ghi Hoàng tử chỉ định người khác, còn luật gốc (game đang dùng) cho phép chọn cả chính mình. Bản 2019 có thêm Gián điệp, Tể tướng (21 lá, tới 6 người) chưa có trong game này.</div><div class="tip">Bộ bài chỉ có 16 lá nên một vòng thường rất nhanh, khoảng 2 đến 3 phút. Cái hay là bạn phải <b>đoán lá bài đối thủ đang cầm</b> và lừa họ đoán sai.</div>', 'g2') },
      { t: tr('Chuẩn bị mỗi vòng'), h: tr('<p>Máy làm tất cả các bước này giúp bạn khi bắt đầu vòng. </p><ol><li><b>Xáo bộ 16 lá</b>.</li><li>Lấy <b>1 lá trên cùng bỏ úp</b> sang một bên. Không ai được xem. Nó là lá bí ẩn của vòng này.</li><li><b>Chỉ khi chơi 2 người:</b> lật thêm <b>3 lá ngửa</b> đặt giữa bàn. Cả hai thấy chúng, và chúng <b>không được dùng</b> trong vòng này. Chúng giúp bạn biết lá nào <i>chắc chắn không còn</i> trên tay đối thủ.</li><li>Mỗi người nhận <b>1 lá</b> và giữ kín.</li><li>Phần còn lại là <b>bộ bài rút</b>.</li></ol><div class="fig">', 'g3') + back(tr('Bộ bài rút')) + back(tr('1 lá bỏ úp')) + '<figure>' + A.card(4, { cls: 'sm' }) + tr('<figcaption>3 lá bỏ ngửa (ví dụ)</figcaption></figure>') + back(tr('Bài của mỗi người')) + tr('</div><div class="tip">Vòng đầu ai đi trước là ngẫu nhiên. Các vòng sau, người vừa thắng đi trước. Lượt đi lần lượt Bạn → Máy 1 → Máy 2 → Máy 3, bỏ qua người đã bị loại.</div><h4>Số lá và giới hạn trên tay</h4><table class="gtb lim"><tr><th>Trên tay</th><td><b>1 lá</b>. Đến lượt thì rút thành 2 và đánh ra 1</td></tr><tr><th>Cả bộ 16 lá</th><td>5 Cận vệ, 2 Mục sư, 2 Nam tước, 2 Cô hầu, 2 Hoàng tử, 1 Nhà vua, 1 Nữ bá tước, 1 Công chúa</td></tr><tr><th>Tim để thắng</th><td>2 người: 7. 3 người: 5. 4 người: 4</td></tr></table>', 'g4') },
      { t: tr('Một lượt chơi'), h: tr('<p>Đến lượt mình, bạn làm <b>hai việc</b> theo thứ tự:</p><ol><li><b>Rút</b> một lá từ bộ bài. Giờ bạn có <b>2 lá</b> trên tay.</li><li><b>Đánh ra</b> một trong hai lá (để ngửa trước mặt) và làm theo hiệu ứng của lá đó. Lá còn lại giữ kín.</li></ol><p>Ai bị loại thì lật ngửa lá cuối cùng trên tay (không dùng hiệu ứng) và chờ vòng sau.</p><p>Sau đó đến lượt đối thủ. Như vậy, lúc <b>kết thúc lượt, bạn luôn chỉ cầm 1 lá</b>.</p><div class="ex"><b>Ví dụ:</b> Bạn đang cầm <b>Nhà vua (6)</b>. Lượt mình bạn rút được <b>Cô hầu (4)</b>. Bạn đánh Cô hầu ra, nhận bảo vệ, và tiếp tục cầm Nhà vua.</div><div class="warn">Bạn <b>không được bỏ lượt</b>: phải đánh ra một lá. Nếu cầm Nữ bá tước cùng Nhà vua hoặc Hoàng tử thì phải đánh Nữ bá tước.</div><div class="tip">Các lá bạn đã đánh nằm <b>ngửa</b> thành một hàng để ai cũng nhìn được. Đây là thông tin quý để đếm bài.</div>', 'g5') },
      { t: tr('Tám nhân vật'), h: tr('<p>Tổng cộng có 8 loại nhân vật, mỗi loại có số từ 1 đến 8. Trong ván này, bấm vào một lá bài đã đánh để xem to.</p>') + [1, 2, 3, 4, 5, 6, 7, 8].map(charRow).join('') + tr('<div class="warn">Nếu đối thủ đang được <b>Cô hầu</b> bảo vệ, các lá Cận vệ, Mục sư, Nam tước, Nhà vua nhắm vào họ sẽ không có tác dụng (bạn vẫn đánh ra được). Hoàng tử thì bạn luôn có thể dùng lên chính mình.</div>', 'g6') },
      { t: tr('Hết vòng và tính tim'), h: tr('<p>Khi vòng kết thúc, người thắng nhận <b>1 trái tim ❤</b>:</p><ul><li><b>Chỉ còn một người chưa bị loại</b>: người đó thắng.</li><li><b>Bộ bài hết</b> sau lượt đánh: những người còn lại lật lá trên tay. <b>Số lớn nhất thắng</b>.</li><li>Nếu bằng nhau: cộng <b>tổng số các lá đã bỏ</b>, bên nhiều hơn thắng. Vẫn bằng thì những người đó đều nhận tim. Nếu nhờ vậy mà nhiều người cùng đủ tim thì họ cùng thắng.</li></ul><p>Ai đạt đủ tim trước (2 người: <b>7 ❤</b>, 3 người: <b>5 ❤</b>, 4 người: <b>4 ❤</b>) thì thắng cả ván. Nếu chưa ai đạt, bắt đầu vòng mới: xáo lại cả 16 lá.</p><div class="ex"><b>Ví dụ:</b> Hết bộ bài, bạn cầm Hoàng tử (5), Máy cầm Nhà vua (6) → Máy thắng vòng. Bạn cầm Nam tước (3), Máy cũng cầm Nam tước (3): bạn đã bỏ 1+4=5 điểm, Máy đã bỏ 2+1=3 điểm → bạn thắng.</div>', 'g7') },
      { t: tr('Ví dụ từng bước'), h: tr('<h4>Tình huống 1: giữ lá mạnh, đánh lá hiệu ứng</h4><p>Bạn cầm <b>Nhà vua (6)</b>, rút được <b>Nam tước (3)</b>. Nên đánh Nam tước để so bài với Máy, <b>giữ Nhà vua</b>: lá Nhà vua chỉ thua Nữ bá tước và Công chúa nên bạn rất dễ thắng cuộc so bài.</p><h4>Tình huống 2: dùng lá ngửa để đoán</h4><p>Ba lá ngửa giữa bàn là <b>Nhà vua, Hoàng tử, Mục sư</b>. Vì chỉ có <b>một</b> lá Nhà vua trong bộ, Máy chắc chắn <b>không</b> cầm Nhà vua. Khi đánh Cận vệ, hãy đoán một lá khác còn nhiều hơn, ví dụ Nam tước hoặc Cô hầu. Bấm nút Sổ ghi, nút hình tờ giấy ở góc trên, mục "Bài chưa lộ" tự đếm giúp bạn.</p><h4>Tình huống 3: bị ép đánh Nữ bá tước</h4><p>Bạn cầm <b>Nữ bá tước (7)</b> và rút được <b>Nhà vua (6)</b>. Bạn bắt buộc phải đánh Nữ bá tước. Đối thủ thấy bạn đánh Nữ bá tước có thể đoán bạn đang cầm Nhà vua hoặc Hoàng tử.</p>', 'g8') },
      { t: tr('Cách chơi trên màn hình'), h: tr('<ol><li><b>Rút bài</b>: bấm vào <b>bộ bài</b> đang nhấp nháy ở giữa bàn. Lá bài sẽ bay vào tay bạn.</li><li><b>Chọn lá</b>: bấm vào lá muốn đánh, nó sẽ nhô lên. Bấm lần nữa để bỏ chọn.</li><li><b>Chọn mục tiêu</b> (khi có từ 3 người): bấm vào tên đối thủ ở thanh dưới hoặc bấm thẳng vào chỗ ngồi của họ đang viền sáng.</li><li><b>Chọn đòn</b>: thanh bên dưới hiện nút phù hợp (đoán bài, xem bài, chọn mục tiêu...). Bấm để đánh ra.</li><li>Các máy lần lượt rút và đánh bài. Khi hai máy so bài hoặc xem bài nhau, bạn không được thấy lá của họ, đúng như ngoài đời.</li><li><b>Rê chuột</b> vào lá bất kỳ trên bàn để hiện lá to bên cạnh. Trên điện thoại thì bấm vào <b>lá đã bỏ</b> hoặc <b>3 lá ngửa</b>.</li></ol><h4>Trợ giúp trên màn hình</h4><ul><li><b>Bài chưa lộ</b> (trong Sổ ghi, nút hình tờ giấy ở góc trên): đếm các lá có thể còn nằm trong tay Máy, trong bộ bài hoặc là lá bỏ úp.</li><li><b>👁 Bạn đã biết</b>: sau khi dùng Mục sư, lá bài Máy đang cầm hiện mờ trên bàn.</li><li><b>Nhật ký</b>: ghi lại từng nước đi.</li></ul><h4>Ba mức độ</h4><ul><li><b>Dễ</b>: máy đánh khá ngẫu nhiên, nhưng không tự bỏ Công chúa.</li><li><b>Trung bình</b>: máy đếm bài, nhớ lá nó đã thấy và chọn nước đi có lợi.</li><li><b>Khó</b>: máy thử hàng chục tình huống giả định cho mỗi nước đi rồi chọn nước tốt nhất. Máy <b>không xem lén bài của bạn</b>.</li></ul>', 'g9') },
      { t: tr('Mẹo chiến thuật'), h: tr('<ul><li><b>Giữ lá cao, đánh lá hiệu ứng.</b> Lá cao thắng khi hết bộ bài, và lá thấp (Cận vệ, Mục sư) có hiệu ứng hữu ích để đánh sớm.</li><li><b>Đếm bài.</b> Chỉ có 5 Cận vệ, 1 Nhà vua, 1 Công chúa. Xem cột "Bài chưa lộ" trước khi đoán.</li><li><b>Dùng Cô hầu đúng lúc.</b> Đánh khi bạn đang cầm lá quý (như Công chúa) để đối thủ không tấn công được.</li><li><b>Cẩn thận Hoàng tử và Nhà vua.</b> Nếu bạn cầm Công chúa, đối thủ có thể bắt bạn bỏ hoặc đổi nó đi.</li><li><b>Đánh lừa.</b> Đánh Nữ bá tước khi đang cầm lá nhỏ, để đối thủ tưởng bạn bị ép vì có Nhà vua hoặc Hoàng tử.</li><li><b>Khi bộ bài sắp hết</b>, lá trên tay bạn quyết định ai thắng. Hãy cố giữ lá lớn nhất.</li></ul><div class="tip">Chơi thử mức Dễ để làm quen, rồi tăng dần. Mức Khó sẽ phạt rất nặng nếu bạn bỏ sót việc đếm bài!</div>', 'g10') }
    ];
  }
  function openGuide(start) { Common.openGuide({ title: tr('Hướng dẫn Thư Tình Hoàng Cung'), pages: guidePages(), start: start || 0 }); }
  Common.onGuide = function () { openGuide(0); };

  /* ---------- sự kiện ---------- */
  function bind() {
    $('#table').addEventListener('click', function (e) {
      if (e.target.closest('#deck')) return drawClick();
      const h = e.target.closest('.hc'); if (h) return Common.again(e) ? null : handClick(+h.dataset.i);
      const seatPick = e.target.closest('.pick[data-seat]');
      if (seatPick && !busy && sel >= 0) {
        const q = +seatPick.dataset.seat, v = G.hands[0][sel];
        if (v !== 5) { tsel = q; Common.sfx('click'); renderBar(); } else { const btn = [].filter.call(document.querySelectorAll('#bar [data-pl]'), function (x) { return JSON.parse(x.dataset.pl).target === q; })[0]; if (btn) btn.click(); }
        return;
      }
      const z = e.target.closest('.zoomable[data-v]');
      if (z && !$('#ov').innerHTML) { const v = +z.dataset.v; showOv('<h3>' + nm(v) + '</h3><div class="ov-cards">' + A.card(v, { cls: 'xl' }) + '</div><p>' + A.FX[v] + tr('</p><p class="lvl-note">Có ') + LL.COUNTS[v] + tr(' lá ') + nm(v) + tr(' trong bộ bài. Bấm để đóng.</p>')); }
    });
    // rê vào ghế hoặc nút chọn người: mũi tên chỉ tới người đó; rời ra thì quay về người đã chọn (nếu có)
    const who = function (e) {
      const s = e.target.closest('.pick[data-seat]'), t = e.target.closest('#bar [data-t]'), b = e.target.closest('#bar [data-pl]');
      return s ? +s.dataset.seat : t ? +t.dataset.t : b ? JSON.parse(b.dataset.pl).target || -1 : 0;
    };
    ['pointerover', 'focusin'].forEach(function (n) { $('#table').addEventListener(n, function (e) { const q = who(e); if (q > 0 && !busy && sel >= 0) aim(q); }); });
    ['pointerout', 'focusout'].forEach(function (n) { $('#table').addEventListener(n, function (e) { if (who(e)) aim(!busy && sel >= 0 ? tsel : -1); }); });
    window.addEventListener('resize', function () { aim(-1); });
    $('#ov').addEventListener('click', function (e) {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'next') { if (G && G.phase === 'roundEnd') { LL.nextRound(G); dealIntro(); } }
      else if (act === 'new') newGame();
      else if (act === 'lobby') toLobby();
      else { busy = false; renderBar(); }
    });
    $('#bar').addEventListener('click', async function (e) {
      const tb = e.target.closest('[data-t]'); if (tb && !busy) { tsel = +tb.dataset.t; Common.sfx('click'); renderBar(); return; }
      const b = e.target.closest('[data-pl]'); if (!b || busy) return;
      const pl = JSON.parse(b.dataset.pl);
      const E = epoch;
      await doPlay(pl);
      if (E !== epoch) return;
      busy = false; step();
    });
    document.addEventListener('pointermove', function (e) {
      const c = e.target.closest && e.target.closest('.hc .lc');
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(1) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
    });
    document.addEventListener('pointerout', function (e) { const c = e.target.closest && e.target.closest('.hc .lc'); if (c) { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); } });
    $('#bGuide').onclick = function () { openGuide(0); };
    // hết ván và đã bấm "Xem lại bàn": mở lại bảng kết quả
    $('#bResult').onclick = function () { if (G && G.phase === 'gameEnd' && $('#ov').hidden) showRoundEnd(); };
    $('#bQuit').onclick = askQuit;
    Common.fx.ambient('candles');
    Common.soundButton($('#bSnd')); Common.drawer($('#bNote'));
    Common.zoom($('#table'), '.zoomable[data-v],.hc,.lc.peek', function (e) { const v = e.dataset.v || (e.querySelector('.lc') || e).dataset.v; return v ? A.card(+v) : ''; });
  }

  function start(data) {
    bind();
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function () { return { G: G, level: level }; }); } catch (e) { /* bỏ qua */ }
    if (data && data.G && data.G.know && data.G.names) { G = data.G; NM = G.names; players = G.n; prevTok = G.tokens.slice(); level = data.level || level; render(); showLevel(); Common.setPlaying(G.phase !== 'gameEnd'); step(); }
    else toLobby();
    Common.autoGuide();
  }
  window.LLUI = { redraw: function () { busy = false; render(); }, state: function () { return G; }, busy: function () { return busy; }, newGame: newGame };
  Common.launch(['../../assets/art/ban.jpg'].concat([1, 2, 3, 4, 5, 6, 7, 8].map(function (v) { return '../../assets/art/ll' + v + '.jpg'; })), start);
})();
