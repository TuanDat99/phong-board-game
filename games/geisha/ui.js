/* Phố Geisha: giao diện, hoạt ảnh chia bài / lật bài và hướng dẫn */
(function () {
  'use strict';
  const $ = Common.$, A = HKArt, NM = [tr('Bạn'), tr('Máy')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FAST = /[?&]fast/.test(location.search);
  const SPEED = FAST ? 0.012 : reduce ? 0.2 : Common.slow;
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, Math.max(1, ms * SPEED)); }); };
  const GROUPS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  let note = '', pace = 1, recap = '';
  let G = null, busy = false, mode = null, epoch = 0, level = Common.store.get('hk-level', 'medium'), revealed = false, aiPick = null;
  let shownFav = [-1, -1, -1, -1, -1, -1, -1];
  const hold = new Set();
  // dấu son vừa đóng: khoá "người-hành động" và lúc đóng. Mỗi lần vẽ lại bàn, hoạt ảnh chạy tiếp từ chỗ dở nhờ độ trễ âm
  let stamp = { k: '', at: 0 }, showActs = false;
  const seal = function (p, i, txt) { const e = stamp.k === p + '-' + i ? Math.round(performance.now() - stamp.at) : 9999; return '<i class="hanko" aria-hidden="true" style="--e:-' + e + 'ms">' + txt + '</i>'; };
  // ánh đèn sân khấu lúc chấm điểm: 'spot' soi hai ô Bí mật, 'judge' soi từng Geisha
  const stage = function (v) { if (v && !Common.fx.calm()) $('#table').dataset.show = v; else delete $('#table').dataset.show; };
  const hc = function (k) { return hold.has(k) ? ' hold' : ''; };

  /* ---------- dựng giao diện ---------- */
  function shownBoard(p, t) {
    let n = G.board[p][t];
    if (G.phase !== 'play' && !revealed && G.result && G.result.secrets[p] === t) n--;
    return n;
  }
  function prog(p) {
    let g = 0, c = 0;
    for (let t = 0; t < 7; t++) if (shownFav[t] === p) { g++; c += A.VAL[t]; }
    return tr('<div class="prog"><span title="Geisha đang ủng hộ, cần 4">') + Common.icon('fan') + '<i>' + g + tr('</i>/4 Geisha</span><span title="Điểm Hấp dẫn, cần 11">') + Common.icon('star') + '<i>' + c + tr('</i>/11 điểm</span></div>');
  }
  function actor() { return G.phase !== 'play' ? -1 : G.step === 'respond' ? 1 - G.pend.by : G.cur; }
  function info(p) {
    const turn = actor() === p;
    return '<div class="info' + (turn ? ' act' : '') + '"><div class="av" aria-hidden="true">' + (p ? '🤖' : '🙂') + '</div><div><b>' + NM[p] + '</b>' + prog(p) + (turn ? tr('<span class="chip">Đang đi</span>') : '') + '</div></div>';
  }
  function atok(p) {
    return tr('<div class="atok" title="Thẻ hành động đã dùng trong vòng này">') + A.ACT.map(function (a, i) { return '<span class="' + (G.used[p][i] ? 'used' : '') + '" title="' + a.n + (G.used[p][i] ? tr(' (đã dùng)') : '') + '">' + A.actIcon(i) + (G.used[p][i] ? seal(p, i, '✓') : '') + '</span>'; }).join('') + '</div>';
  }
  function slotBox(title, inner) { return '<div class="slotbox"><div class="cs">' + inner + '</div><span>' + title + '</span></div>'; }
  const hole = function (a) { return '<div class="empty">' + A.actIcon(a) + '</div>'; };
  // Lá úp của Máy vẽ bằng A.card(null): trang không được chứa tên lá, nếu không rê chuột (phóng to) là lộ bài
  function slots(p) {
    const showSec = G.secret[p] >= 0 && !(G.phase !== 'play' && revealed);
    const sec = showSec ? '<span data-k="s' + p + '" class="' + hc('s' + p).trim() + '">' + (p === 0 ? A.card(G.secret[0], { cls: 'peek' }) : A.card(null, { down: true })) + '</span>' : hole(0);
    const off = G.trade[p].length ? G.trade[p].map(function (t, i) { return '<span data-k="t' + p + '-' + i + '" class="' + hc('t' + p + '-' + i).trim() + '">' + A.card(p === 1 ? null : t, { cls: 'dead', down: p === 1 }) + '</span>'; }).join('') : hole(1);
    return '<div class="slots">' + atok(p) + slotBox(tr('Bí mật'), sec) + slotBox(tr('Đổi chác'), off) + '</div>';
  }
  function oppHand() {
    return G.hands[1].map(function (_, i) { return '<span data-k="h1-' + i + '" class="' + hc('h1-' + i).trim() + '">' + A.card(null, { down: true }) + '</span>'; }).join('');
  }
  function pickLabel(i) {
    if (!mode) return '';
    const k = mode.picks.indexOf(i);
    if (k < 0) return '';
    if (mode.a === 3 && mode.picks.length === 4) { const gr = GROUPS[mode.pair], g = gr[0].indexOf(k) >= 0 ? 'A' : 'B'; return '<span class="pk ' + g + '">' + g + '</span>'; }
    return '<span class="pk">' + (k + 1) + '</span>';
  }
  function myHand() {
    const can = !busy && mode;
    return G.hands[0].map(function (t, i) {
      const on = mode && mode.picks.indexOf(i) >= 0;
      return '<button type="button" class="hc' + (on ? ' pick' : '') + hc('h0-' + i) + '" data-i="' + i + '" data-k="h0-' + i + '"' + (can ? '' : ' disabled') + ' aria-label="' + A.ITEMS[t] + tr(' của ') + A.NAMES[t] + ', ' + A.VAL[t] + tr(' điểm') + (on ? tr(', đã chọn') : '') + '">' + A.card(t) + pickLabel(i) + '</button>';
    }).join('');
  }
  function stack(p, t) {
    let s = '';
    for (let i = 0; i < shownBoard(p, t); i++) s += '<span class="it zoomable' + hc('b' + p + '-' + t + '-' + i) + '" data-k="b' + p + '-' + t + '-' + i + '" data-t="' + t + '">' + A.card(t, { cls: 'tiny' }) + '</span>';
    return s;
  }
  function favHTML(t) {
    const f = shownFav[t];
    return '<span class="fav ' + (f === 0 ? 'me' : f === 1 ? 'opp' : 'none') + '" data-t="' + t + '" style="--fy:' + (f === 0 ? 100 : f === 1 ? 0 : 50) + '" title="' + (f === 0 ? tr('Bạn đang được ') + A.NAMES[t] + tr(' ủng hộ') : f === 1 ? tr('Máy đang được ') + A.NAMES[t] + tr(' ủng hộ') : tr('Chưa ai được ') + A.NAMES[t] + tr(' ủng hộ')) + '">' + (f < 0 ? '' : '♥') + '</span>';
  }
  function boardHTML() {
    let s = '';
    for (let t = 0; t < 7; t++) s += '<div class="col" data-col="' + t + '"><div class="stack opp">' + stack(1, t) + '</div><div class="gw">' + A.geisha(t) + favHTML(t) + '</div><div class="stack me">' + stack(0, t) + '</div></div>';
    return s;
  }
  function deckHTML() {
    const n = G.deck.length, layers = Math.min(8, Math.ceil(n / 1.8)), sh = [];
    for (let i = 1; i <= layers; i++) sh.push(i + 'px ' + i + 'px 0 ' + (i % 2 ? '#0a1530' : '#2c4a85'));
    const can = !busy && G.phase === 'play' && G.cur === 0 && G.step === 'draw';
    return '<button type="button" id="deck" class="deck' + (can ? ' can' : '') + (n ? '' : ' empty') + '" data-k="deck" style="--stack:' + (sh.join(',') || '0 0 0 transparent') + tr('" aria-label="Bộ bài, còn ') + n + tr(' lá') + (can ? tr('. Bấm để rút bài') : '') + '">' + A.card(null, { down: true }) + '<span class="cnt">' + n + '</span></button>';
  }
  function offerHTML() {
    const P = G.pend;
    if (!P) return '<div class="offer"></div>';
    const mine = P.by === 1 && !busy;
    let s = '<div class="offer"><p class="o-t">' + (P.by === 1 ? tr('Máy ') + (P.kind === 'gift' ? tr('tặng quà') : tr('thi đấu')) + ': ' + (P.kind === 'gift' ? tr('chọn 1 lá cho bạn') : tr('chọn 1 cặp cho bạn')) : tr('Bạn ') + (P.kind === 'gift' ? tr('tặng quà') : tr('thi đấu')) + tr(': Máy đang chọn')) + '</p>';
    if (P.kind === 'gift') {
      P.cards.forEach(function (t, i) {
        const k = 'o' + i, cls = 'oc' + (aiPick === i ? ' chosen' : '') + hc(k);
        s += mine ? '<button type="button" class="' + cls + '" data-ch="' + i + '" data-o="' + i + '" data-k="' + k + '">' + A.card(t) + '</button>' : '<div class="' + cls + '" data-o="' + i + '" data-k="' + k + '">' + A.card(t) + '</div>';
      });
    } else {
      P.groups.forEach(function (g, gi) {
        const cls = 'grp' + (aiPick === gi ? ' chosen' : '');
        const inner = tr('<span class="gt">Cặp ') + (gi ? 'B' : 'A') + '</span>' + g.map(function (t, j) { const k = 'o' + gi + '-' + j; return '<span data-k="' + k + '" class="' + hc(k).trim() + '">' + A.card(t) + '</span>'; }).join('');
        s += mine ? '<button type="button" class="' + cls + '" data-ch="' + gi + '" data-o="' + gi + '">' + inner + '</button>' : '<div class="' + cls + '" data-o="' + gi + '">' + inner + '</div>';
      });
    }
    return s + '</div>';
  }
  // rê vào một lá (hoặc cặp) đang chia ở giữa bàn: báo trước mỗi bên sẽ được thêm mấy lá ở cột Geisha nào
  function hint(o) {
    document.querySelectorAll('.col.hint').forEach(function (c) { c.classList.remove('hint'); c.querySelectorAll('.stack').forEach(function (s) { delete s.dataset.plus; }); });
    if (o == null || !G || !G.pend) return;
    const P = G.pend, add = function (p, t) {
      const c = document.querySelector('.col[data-col="' + t + '"]'), s = c && c.querySelector(p ? '.stack.opp' : '.stack.me');
      if (s) { c.classList.add('hint'); s.dataset.plus = (+s.dataset.plus || 0) + 1; }
    };
    (P.kind === 'gift' ? P.cards.map(function (t) { return [t]; }) : P.groups).forEach(function (g, i) { g.forEach(function (t) { add(i === o ? 1 - P.by : P.by, t); }); });
  }
  function stripHTML() {
    return '<div class="slot">' + deckHTML() + tr('</div><div class="slot out" title="Lá bỏ úp đầu vòng, không ai được xem"><span data-k="rem" class="') + hc('rem').trim() + '">' + A.card(null, { down: true, cls: 'dead' }) + '</span></div>' + offerHTML();
  }
  function unseenCounts() {
    const c = A.VAL.slice(), use = function (t) { if (c[t] > 0) c[t]--; };
    // 2 lá Đổi chác của bạn vẫn là lá bạn đã biết, kể cả khi vòng đã kết thúc
    G.trade[0].forEach(use);
    if (G.phase === 'play') {
      G.hands[0].forEach(use); if (G.secret[0] >= 0) use(G.secret[0]);
      if (G.pend) (G.pend.kind === 'gift' ? G.pend.cards : G.pend.groups[0].concat(G.pend.groups[1])).forEach(use);
    }
    for (let p = 0; p < 2; p++) for (let t = 0; t < 7; t++) for (let k = 0; k < shownBoard(p, t); k++) use(t);
    return c;
  }
  function renderSide() {
    const c = unseenCounts();
    let s = '';
    for (let t = 0; t < 7; t++) {
      let p = '';
      for (let k = 0; k < A.VAL[t]; k++) p += '<u class="' + (k < c[t] ? '' : 'off') + '"></u>';
      s += '<li class="' + (c[t] ? '' : 'zero') + '">' + A.mon(t) + '<span>' + A.ITEMS[t] + tr('</span><span class="pips" aria-label="còn ') + c[t] + tr(' lá">') + p + '</span></li>';
    }
    $('#unseen').innerHTML = s;
    $('#log').innerHTML = G.log.slice(-14).map(function (e) { return '<li class="' + (e.p < 0 ? 'sys' : 'p' + e.p) + '">' + e.msg + '</li>'; }).join('');
    const lg = $('#log'); lg.scrollTop = lg.scrollHeight;
    $('#round').textContent = tr('Vòng ') + G.round;
  }
  function render() { Common.glide('.hc', 'data-k', draw); }
  function draw() {
    $('#bResult').hidden = !(G && G.phase === 'gameEnd');
    if (!G) return;
    $('#oppZone').innerHTML = info(1) + '<div class="hand opp">' + oppHand() + '</div>' + slots(1);
    $('#board').innerHTML = boardHTML();
    $('#strip').innerHTML = stripHTML();
    $('#meZone').innerHTML = info(0) + '<div class="hand">' + myHand() + '</div>' + slots(0);
    renderSide(); renderBar();
  }

  /* ---------- thanh thao tác ---------- */
  function actsHTML() {
    return '<div class="acts">' + A.ACT.map(function (a, i) {
      const ok = !busy && HK.canUse(G, 0, i);
      return '<button type="button" class="abtn' + (mode && mode.a === i ? ' on' : '') + (G.used[0][i] ? ' used' : '') + '" data-a="' + i + '"' + (ok ? '' : ' disabled') + ' title="' + a.d + '"><span class="ic">' + A.actIcon(i) + '</span><span>' + a.n + '<small>' + (G.used[0][i] ? tr('Đã dùng') : a.need + tr(' lá', a.need > 1 ? 'cards' : 'card')) + '</small></span>' + (G.used[0][i] ? seal(0, i, tr('XONG')) : '') + '</button>';
    }).join('') + '</div>';
  }
  function names(idx) { return idx.map(function (i) { const t = G.hands[0][mode.picks[i]]; return A.mon(t, 'inl') + A.ITEMS[t]; }).join(' + '); }
  function renderBar() {
    const b = $('#bar');
    if (!G) return;
    b.classList.toggle('ai', !!note);
    if (note) { b.innerHTML = '<p class="bar-msg ainote">' + note + '</p>'; return; }
    if (G.phase !== 'play') { b.innerHTML = tr('<p class="bar-msg">Vòng đã kết thúc.</p>'); return; }
    if (busy && showActs) { b.innerHTML = tr('<p class="t">Đã dùng ') + G.used[0].filter(Boolean).length + tr('/4 hành động</p>') + actsHTML(); return; }
    if (busy) { b.innerHTML = '<p class="bar-msg">' + (actor() === 1 ? tr('Máy đang chơi<span class="dots"></span>') : '…') + '</p>'; return; }
    if (G.step === 'respond' && G.pend.by === 1) { b.innerHTML = '<p class="bar-msg big">' + (G.pend.kind === 'gift' ? tr('Máy tặng quà: bấm vào <b>1 lá</b> ở giữa bàn để nhận. Máy giữ 2 lá còn lại.') : tr('Máy thi đấu: bấm vào <b>1 cặp</b> ở giữa bàn để nhận. Máy nhận cặp còn lại.')) + '</p>'; return; }
    if (G.cur === 0 && G.step === 'draw') { b.innerHTML = (recap ? '<p class="recap">' + recap + '</p>' : '') + tr('<p class="bar-msg big">Bấm <b>bộ bài</b> để rút</p>'); return; }
    if (G.cur !== 0) { b.innerHTML = ''; return; }
    let t;
    if (!mode) t = tr('<p class="t">Chọn <b>một hành động</b></p>');
    else {
      const a = A.ACT[mode.a], full = mode.picks.length === a.need;
      t = '<p class="t"><b>' + a.n + '</b>: ' + a.d + tr(' Bấm vào <b>') + a.need + tr('</b> lá trên tay để chọn (') + mode.picks.length + '/' + a.need + ').</p>';
      if (mode.a === 3 && full) { const gr = GROUPS[mode.pair]; t = tr('<p class="t">Cặp A: <b>') + names(gr[0]) + tr('</b> · Cặp B: <b>') + names(gr[1]) + '</b></p>'; }
      t += '<div class="choices"><button type="button" class="cbtn" data-do="ok"' + (full ? '' : ' disabled') + tr('>Xác nhận ') + a.n + '</button>' + (mode.a === 3 && full ? tr('<button type="button" class="cbtn line" data-do="pair">Đổi cách chia cặp</button>') : '') + tr('<button type="button" class="cbtn line" data-do="clear">Chọn lại</button><button type="button" class="cbtn line" data-do="cancel">Hủy</button></div>');
    }
    b.innerHTML = t + actsHTML();
  }

  /* ---------- hiệu ứng ---------- */
  function toast(m) { Common.toast(m, 2300); }
  function rectOf(k) { const e = document.querySelector('[data-k="' + k + '"]'); return e ? Common.box(e.querySelector('.lc') || e) : null; }
  function unhold(k) { hold.delete(k); const e = document.querySelector('[data-k="' + k + '"]'); if (e) { e.classList.remove('hold'); e.classList.add('fresh'); } }
  function deckRect() { return Common.box(document.querySelector('#deck .lc')); }
  function fly(t, from, to, o) {
    o = o || {};
    return new Promise(function (res) {
      if (!from || !to || SPEED < 0.05) { res(); return; }
      const w = document.createElement('div');
      w.className = 'fly'; w.style.left = to.left + 'px'; w.style.top = to.top + 'px';
      w.innerHTML = A.card(t, { down: false });
      const lc = w.firstChild; lc.style.setProperty('--cw', to.width + 'px');
      $('#fx').appendChild(w);
      const inn = lc.querySelector('.lc-in'), dur = (o.dur || 600) * SPEED;
      const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2, s = from.width / to.width, ra = from.rot || 0, rb = to.rot || 0, lift = o.lift != null ? o.lift : -36, r0 = o.rot || 0;
      const a = w.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(' + (ra + r0) + 'deg)' },
        { transform: 'translate(' + (dx * 0.5) + 'px,' + (dy * 0.5 + lift) + 'px) scale(' + ((s + 1) / 2 * 1.07) + ') rotate(' + ((ra + rb) / 2 + r0 * 0.3 - 4) + 'deg)', offset: 0.45 },
        { transform: 'translate(0,0) scale(1) rotate(' + rb + 'deg)' }
      ], { duration: dur, easing: 'cubic-bezier(.42,.05,.25,1)' });
      const f0 = o.downFrom ? 180 : 0, f1 = o.downTo ? 180 : 0;
      inn.animate([{ transform: 'rotateY(' + f0 + 'deg)' }, { transform: 'rotateY(' + f0 + 'deg)', offset: 0.18 }, { transform: 'rotateY(' + f1 + 'deg)', offset: 0.78 }, { transform: 'rotateY(' + f1 + 'deg)' }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      Common.sfx(o.sfx || 'deal');
      if (f0 !== f1) setTimeout(function () { Common.sfx('flip'); }, dur * 0.45);
      const fin = function () { w.remove(); res(); };
      a.onfinish = fin; setTimeout(fin, dur + 150);
    });
  }
  function showOv(html, o) {
    o = o || {};
    return new Promise(function (res) {
      const ov = $('#ov'); let done = false, t = null;
      ov.innerHTML = '<div class="ov-box" role="dialog" aria-live="polite">' + html + '</div>';
      ov.hidden = false;
      const fin = function () { if (done) return; done = true; clearTimeout(t); ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; res(); };
      ov._fin = fin;
      requestAnimationFrame(function () { requestAnimationFrame(function () { ov.querySelectorAll('.lc.flipin').forEach(function (c) { setTimeout(function () { c.classList.remove('down'); Common.sfx('flip'); }, 150 * SPEED); }); }); });
      if (o.ms) t = setTimeout(fin, Math.max(20, o.ms * SPEED * pace));
      else if (SPEED < 0.05 && !o.keep) t = setTimeout(fin, 40);
      ov.onclick = function (e) { if (o.hold ? e.target.closest('[data-ok]') : true) fin(); };
    });
  }
  async function runFlights(jobs, E) {
    jobs.forEach(function (j) { hold.add(j.key); });
    render();
    const ps = [];
    for (let i = 0; i < jobs.length; i++) {
      const j = jobs[i];
      ps.push(fly(j.t, j.from, rectOf(j.key), { downFrom: j.df, downTo: j.dt, rot: i % 2 ? 5 : -5, sfx: j.sfx }).then((function (k) { return function () { unhold(k); }; })(j.key)));
      await wait(150);
    }
    await Promise.all(ps);
    return E === epoch;
  }

  /* ---------- hành động ---------- */
  async function doAct(act) {
    const E = epoch;
    busy = true; mode = null;
    const who = G.cur;
    // bài trên tay Máy được xếp theo thứ tự nên chỗ lá bay ra cũng là manh mối: cho bay ra từ chỗ ngẫu nhiên
    const spots = G.hands[who].map(function (_, i) { return { i: i, r: who ? Math.random() : 0 }; }).sort(function (a, b) { return a.r - b.r; });
    const from = act.cards.map(function (i, n) { return { r: rectOf('h' + who + '-' + (who ? spots[n].i : i)) }; });
    G.ev = [];
    const r = HK.act(G, act);
    if (!r.ok) { busy = false; toast(r.msg); render(); return false; }
    const e = G.ev[0], jobs = [];
    if (who === 1 && AI_SAY[e.t]) tell(AI_SAY[e.t]);
    const ACT = { secret: [A.actIcon(0), tr('Bí mật'), '#4a3a86'], trade: [A.actIcon(1), tr('Đổi chác'), '#2b6c78'], gift: [A.actIcon(2), tr('Tặng quà'), '#b0325a'], comp: [A.actIcon(3), tr('Thi đấu'), '#9a5a16'] }[e.t];
    if (ACT) { Common.sfx('heart'); await Common.fx.banner(ACT[0], (who ? tr('Máy') : tr('Bạn')) + ': ' + ACT[1], ACT[2], who ? 2100 : 1600); if (E !== epoch) return false; }
    if (e.t === 'secret') jobs.push({ t: who ? null : e.card, from: from[0].r, key: 's' + who, df: who === 1, dt: who === 1, sfx: 'place' });
    else if (e.t === 'trade') e.cards.forEach(function (t, i) { jobs.push({ t: who ? null : t, from: from[i].r, key: 't' + who + '-' + i, df: who === 1, dt: who === 1, sfx: 'place' }); });
    else if (e.t === 'gift') e.cards.forEach(function (t, i) { jobs.push({ t: t, from: from[i].r, key: 'o' + i, df: who === 1, dt: false }); });
    else if (e.t === 'comp') { const gr = act.groups || [[0, 1], [2, 3]]; e.groups.forEach(function (g, gi) { g.forEach(function (t, j) { jobs.push({ t: t, from: from[gr[gi][j]].r, key: 'o' + gi + '-' + j, df: who === 1, dt: false }); }); }); }
    // đóng dấu son lên thẻ hành động vừa dùng, thấy được ngay trong lúc bài bay
    stamp = { k: who + '-' + act.a, at: performance.now() }; showActs = who === 0; Common.sfx('seal');
    const ok = await runFlights(jobs, E);
    showActs = false;
    if (!ok) return false;
    hold.clear(); render();
    return true;
  }
  async function doRespond(choice) {
    const E = epoch;
    busy = true;
    const P = JSON.parse(JSON.stringify(G.pend)), by = P.by, q = 1 - by;
    const prev = [G.board[0].slice(), G.board[1].slice()], rects = {};
    document.querySelectorAll('[data-k^="o"]').forEach(function (e) { rects[e.dataset.k] = (e.querySelector('.lc') || e).getBoundingClientRect(); });
    const r = HK.respond(G, choice);
    aiPick = null;
    if (!r.ok) { busy = false; toast(r.msg); render(); return false; }
    const cnt = prev, jobs = [];
    const place = function (p, t, fk) { const idx = cnt[p][t]++; jobs.push({ t: t, from: rects[fk], key: 'b' + p + '-' + t + '-' + idx, df: false, dt: false, sfx: 'place' }); };
    if (P.kind === 'gift') P.cards.forEach(function (t, i) { place(i === choice ? q : by, t, 'o' + i); });
    else P.groups.forEach(function (g, gi) { g.forEach(function (t, j) { place(gi === choice ? q : by, t, 'o' + gi + '-' + j); }); });
    const ok = await runFlights(jobs, E);
    if (!ok) return false;
    hold.clear(); render();
    // hoa anh đào bung ra ở Geisha vừa nhận quà
    const seen = {};
    jobs.forEach(function (j) { const t = +j.key.split('-')[1]; if (seen[t]) return; seen[t] = 1; const g = document.querySelector('.gcard[data-g="' + t + '"]'); if (g) Common.fx.burst(g.getBoundingClientRect(), 'petal', ['#ffc1d6', '#fff0f4', A.COL[t]], 16); });
    return true;
  }

  /* ---------- luồng ván chơi ---------- */
  async function dealIntro() {
    const E = epoch;
    busy = true; mode = null; revealed = false; stage('');
    const keys = ['rem'];
    for (let i = 0; i < 6; i++) { keys.push('h0-' + i); keys.push('h1-' + i); }
    keys.forEach(function (k) { hold.add(k); });
    render();
    if (Common.fx.calm()) Common.sfx('shuffle');
    await Common.fx.riffle(deckRect(), A.card(null, { down: true })); if (E !== epoch) return;
    await wait(80);
    const jobs = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i], me = k.charAt(1) === '0' && k !== 'rem';
      const t = me ? G.hands[0][+k.slice(3)] : null;
      jobs.push(fly(t, deckRect(), rectOf(k), { downFrom: true, downTo: !me, dur: 520, lift: -20, rot: i % 2 ? 4 : -4 }).then((function (kk) { return function () { unhold(kk); }; })(k)));
      await wait(125);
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
    if (G.step === 'respond') {
      if (G.pend.by === 0) { await aiRespondFlow(); if (E === epoch) step(); }
      else { busy = false; render(); }
      return;
    }
    if (G.cur === 1) { await aiTurn(); if (E === epoch) step(); return; }
    busy = false; render();
  }
  function tell(t) { note = t; renderBar(); }
  const list = function (ts) { return ts.map(function (t) { return A.mon(t, 'inl') + A.ITEMS[t]; }).join(', '); };
  const AI_SAY = { secret: tr('Máy dùng <b>Bí mật</b>: úp 1 lá, cuối vòng mới lật.'), trade: tr('Máy dùng <b>Đổi chác</b>: úp 2 lá, hai lá này không tính điểm vòng này.'), gift: tr('Máy dùng <b>Tặng quà</b>: đưa ra 3 lá để bạn chọn 1.'), comp: tr('Máy dùng <b>Thi đấu</b>: chia 4 lá thành 2 cặp để bạn chọn 1 cặp.') };
  // máy chọn quà của bạn: nghĩ, chỉ ra lá đã chọn, rồi mới chia
  async function aiRespondFlow() {
    const E = epoch, gift = G.pend.kind === 'gift';
    busy = true; pace = 1.2; render();
    tell(tr('Máy đang xem và chọn ') + (gift ? tr('1 lá') : tr('1 cặp')) + tr(' bạn đưa ra…'));
    await Common.pause(1400); if (E !== epoch) return;
    const ch = HK.aiRespond(G, 1);
    const theirs = gift ? [G.pend.cards[ch]] : G.pend.groups[ch];
    const yours = gift ? G.pend.cards.filter(function (t, i) { return i !== ch; }) : G.pend.groups[1 - ch];
    aiPick = ch; render();
    const msg = tr('Máy chọn <b>') + list(theirs) + tr('</b>. Bạn nhận <b>') + list(yours) + '</b>.';
    tell(msg);
    await Common.pause(2200); if (E !== epoch) return;
    await doRespond(ch); if (E !== epoch) return;
    busy = true; tell(msg);
    await Common.pause(1200); if (E !== epoch) return;
    recap = msg; note = ''; pace = 1;
  }
  async function aiTurn() {
    const E = epoch;
    busy = true; pace = 1.2; render();
    if (G.step === 'draw') {
      tell(tr('Máy đến lượt, đang rút 1 lá…'));
      await Common.pause(900); if (E !== epoch) return;
      G.ev = []; HK.draw(G);
      const k = 'h1-' + (G.hands[1].length - 1);
      hold.add(k); render();
      await fly(null, deckRect(), rectOf(k), { downFrom: true, downTo: true, dur: 540 }); if (E !== epoch) return;
      unhold(k);
    }
    tell(tr('Máy đang chọn 1 trong các thẻ hành động còn lại…'));
    await Common.pause(1300); if (E !== epoch) return;
    const c = HK.aiChoose(G, 1);
    await doAct(HK.toAct(c)); if (E !== epoch) return;
    // tặng quà / thi đấu: lời nhắc chọn bài hiện ngay, không cần chờ
    recap = note;
    if (G.step !== 'respond') {
      busy = true; tell(note);
      await Common.pause(2000); if (E !== epoch) return;
      busy = false;
    }
    note = ''; pace = 1;
  }
  async function drawClick() {
    if (busy || !G || G.phase !== 'play') return;
    if (G.cur !== 0) { toast(tr('Chưa đến lượt bạn.')); return; }
    if (G.step !== 'draw') { toast(tr('Bạn đã rút bài rồi, hãy chọn một thẻ hành động.')); return; }
    const E = epoch;
    busy = true; G.ev = [];
    HK.draw(G);
    const c = G.ev[0].card, idx = G.hands[0].lastIndexOf(c), k = 'h0-' + idx;
    hold.add(k); render();
    await fly(c, deckRect(), rectOf(k), { downFrom: true, downTo: false, dur: 620, lift: -46 });
    if (E !== epoch) return;
    unhold(k); busy = false; mode = null; render();
  }
  function actClick(i) {
    if (busy || !G || G.cur !== 0 || G.step !== 'act') return;
    if (mode && mode.a === i) mode = null; else { mode = { a: i, picks: [], pair: 0 }; }
    Common.sfx('click'); render();
  }
  function pickClick(i) {
    if (busy || !mode) return;
    const need = A.ACT[mode.a].need, k = mode.picks.indexOf(i);
    if (k >= 0) mode.picks.splice(k, 1);
    else if (mode.picks.length < need) mode.picks.push(i);
    else { toast(tr('Đã đủ ') + need + tr(' lá. Bấm lá đã chọn để bỏ chọn.')); return; }
    Common.sfx('click'); render();
  }
  async function confirmAct() {
    if (!mode || mode.picks.length !== A.ACT[mode.a].need) return;
    const act = { a: mode.a, cards: mode.picks.slice() };
    if (mode.a === 3) act.groups = GROUPS[mode.pair];
    const E = epoch;
    await doAct(act);
    if (E !== epoch) return;
    step();
  }
  async function respondClick(ch) {
    if (busy || !G || G.phase !== 'play' || G.step !== 'respond' || G.pend.by !== 1) return;
    const E = epoch;
    await doRespond(ch);
    if (E !== epoch) return;
    step();
  }

  /* ---------- cuối vòng ---------- */
  async function showRoundEnd() {
    const E = epoch;
    busy = true; mode = null; render();
    await wait(450); if (E !== epoch) return;
    stage('spot');
    await wait(500); if (E !== epoch) return;
    const R = G.result, sc = R.secrets;
    // lật Bí mật của Máy
    const s1 = document.querySelector('[data-k="s1"]');
    if (s1 && sc[1] >= 0) { s1.innerHTML = A.card(sc[1], { down: true }); void s1.offsetWidth; s1.firstChild.classList.remove('down'); Common.sfx('flip'); }
    await wait(1000); if (E !== epoch) return;
    stage('');
    const jobs = [];
    for (let p = 0; p < 2; p++) if (sc[p] >= 0) jobs.push({ t: sc[p], from: rectOf('s' + p), key: 'b' + p + '-' + sc[p] + '-' + (G.board[p][sc[p]] - 1), df: false, dt: false, sfx: 'place' });
    revealed = true;
    if (!(await runFlights(jobs, E))) return;
    hold.clear(); render();
    stage('judge');
    await wait(420); if (E !== epoch) return;
    // chấm lần lượt từ Geisha 2 điểm tới 5 điểm, nốt nhạc cao dần; cột đổi chủ thì dấu ủng hộ bật sang và khung loé vàng
    for (let t = 0; t < 7; t++) {
      const moved = shownFav[t] !== G.favor[t], col = document.querySelector('.col[data-col="' + t + '"]'), f = col && col.querySelector('.fav');
      if (col) col.classList.add('now');
      Common.sfx('note', t);
      if (moved && f) {
        const a = f.getBoundingClientRect();
        shownFav[t] = G.favor[t];
        f.style.transition = 'none';
        f.className = 'fav ' + (shownFav[t] === 0 ? 'me' : 'opp'); f.textContent = '♥';
        f.style.setProperty('--fy', shownFav[t] === 0 ? 100 : 0);
        const b = f.getBoundingClientRect();
        Common.fx.play(f, [{ translate: '0 ' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px' }, { translate: '0 0' }], { duration: 640, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        col.classList.add('flash');
        Common.fx.burst(col.querySelector('.gcard').getBoundingClientRect(), 'heart', ['#ffd257', '#ff8fb0'], 10);
        ['#meZone', '#oppZone'].forEach(function (z, p) { const g = $(z + ' .prog'); if (g) g.outerHTML = prog(p); });
      }
      await wait(moved ? 460 : 170); if (E !== epoch) return;
    }
    shownFav = G.favor.slice();
    await wait(800); if (E !== epoch) return;
    stage(''); render();
    if (G.phase === 'gameEnd') Common.setPlaying(false);
    await showEnd();
  }
  // bảng kết quả vòng/ván; nút 🏆 Kết quả mở lại bảng này sau khi đã bấm "Xem lại bàn"
  async function showEnd() {
    const R = G.result, sc = R.secrets;
    const over = G.phase === 'gameEnd', t = HK.tally(G);
    const row = function (r) {
      const txt = r.after !== r.before ? '<span class="w' + r.after + '">' + NM[r.after] + tr(' giành</span>') : r.after < 0 ? tr('Chưa ai') : tr('Giữ nguyên (') + NM[r.after] + ')';
      return '<tr><td>' + A.mon(r.g, 'inl') + A.NAMES[r.g] + ' · ' + A.ITEMS[r.g] + ' (' + A.VAL[r.g] + ')</td><td>' + r.a + '</td><td>' + r.b + '</td><td>' + txt + '</td></tr>';
    };
    let html = '<h3>' + (over ? tr('Kết thúc ván!') : tr('Kết thúc vòng ') + G.round) + '</h3>' +
      tr('<table class="rt"><thead><tr><th>Geisha</th><th>Bạn</th><th>Máy</th><th>Sự ủng hộ</th></tr></thead><tbody>') + R.rows.map(row).join('') + '</tbody></table>' +
      tr('<p class="lvl-note">Bí mật: bạn ') + (sc[0] >= 0 ? A.ITEMS[sc[0]] : '-') + tr(' · Máy ') + (sc[1] >= 0 ? A.ITEMS[sc[1]] : '-') + tr(' · Lá bỏ úp đầu vòng: ') + A.ITEMS[R.removed] + '</p>' +
      tr('<div class="sumb"><div><b>Bạn</b><br>') + t.geishas[0] + '/4 Geisha · ' + t.charm[0] + tr('/11 điểm</div><div><b>Máy</b><br>') + t.geishas[1] + '/4 Geisha · ' + t.charm[1] + tr('/11 điểm</div></div>');
    if (over) {
      const w = G.winner, why = t.geishas[w] >= 4 && t.charm[w] >= 11 ? tr('đủ 4 Geisha và 11 điểm Hấp dẫn') : t.geishas[w] >= 4 ? tr('đủ 4 Geisha ủng hộ') : tr('đạt 11 điểm Hấp dẫn');
      html += '<p class="win-t">' + (w === 0 ? tr('Bạn thắng!') : tr('Máy thắng!')) + '</p><p>' + NM[w] + ' ' + why + tr('.</p><div class="row2"><button type="button" class="cbtn" data-ok data-act="new">Chơi ván mới</button><button type="button" class="cbtn line" data-ok data-act="lobby">Đổi cấp độ</button><button type="button" class="cbtn line" data-ok data-act="close">Xem lại bàn</button></div>');
      Common.sfx(w === 0 ? 'win' : 'out'); if (w === 0) confetti();
    } else html += tr('<p>Chưa ai đủ 4 Geisha hoặc 11 điểm Hấp dẫn. Dấu ủng hộ được giữ nguyên cho vòng sau.</p><div class="row2"><button type="button" class="cbtn" data-ok data-act="next">Vòng tiếp theo</button></div>');
    await showOv(html, { hold: true, keep: true });
  }
  function confetti() {
    if (SPEED < 0.05) return;
    for (let i = 0; i < 26; i++) {
      const s = document.createElement('span');
      s.className = 'conf'; s.textContent = ['🌸', '🎎', '✨', '💮'][i % 4];
      s.style.left = (Math.random() * 100) + 'vw'; s.style.animationDuration = (2.4 + Math.random() * 2.4) + 's'; s.style.animationDelay = (Math.random() * 0.8) + 's';
      document.body.appendChild(s); setTimeout(function () { s.remove(); }, 6000);
    }
  }
  /* ---------- màn bắt đầu, thoát ván ---------- */
  function showLevel() { $('#lvChip').textContent = Common.levelName(level); $('#lvNote').textContent = Common.levelNote(level) + tr(' Muốn đổi cấp độ, hãy thoát ván rồi bắt đầu ván mới.'); }
  function toLobby() {
    epoch++; hold.clear(); stage(''); showActs = false; busy = false; G = null; note = ''; pace = 1; recap = '';
    const ov = $('#ov'); if (ov._fin) ov._fin();
    ov.hidden = true; ov.innerHTML = ''; $('#fx').innerHTML = ''; $('#bResult').hidden = true;
    Common.setPlaying(false);
    Common.lobby({ title: tr('Phố Geisha'), level: level, onGuide: function () { openGuide(0); },
      onStart: function (v) { level = v.level; Common.store.set('hk-level', level); newGame(); } });
  }
  async function askQuit() {
    if (G && G.phase !== 'gameEnd' && !(await Common.confirmQuit())) return;
    Common.goHome();
  }
  function newGame() {
    epoch++; hold.clear(); stage(''); showActs = false; busy = false; mode = null; aiPick = null; revealed = false; note = ''; pace = 1; recap = '';
    shownFav = [-1, -1, -1, -1, -1, -1, -1];
    const ov = $('#ov'); if (ov._fin) ov._fin();
    $('#fx').innerHTML = '';
    G = HK.newGame({ level: level });
    showLevel(); Common.setPlaying(true);
    dealIntro();
  }

  /* ---------- hướng dẫn ---------- */
  function guidePages() {
    const fig = function (arr) { return '<div class="fig">' + arr.join('') + '</div>'; };
    const cardsRow = function (ts, cap, down) { return '<figure>' + '<div style="display:flex;gap:4px;justify-content:center">' + ts.map(function (t) { return A.card(t, { cls: 'sm', down: !!down }); }).join('') + '</div><figcaption>' + cap + '</figcaption></figure>'; };
    const geishaList = [0, 1, 2, 3, 4, 5, 6].map(function (t) { return '<div class="chr">' + A.geisha(t) + '<div><h4>' + A.NAMES[t] + ' <span class="pill" style="background:' + A.DARK[t] + '">' + A.VAL[t] + tr(' điểm Hấp dẫn</span></h4><p>Ưa món <b>') + A.mon(t, 'inl') + A.ITEMS[t] + tr('</b>. Trong bộ bài có <b>') + A.VAL[t] + tr(' lá</b> ', 'ofItem') + A.ITEMS[t] + '.</p></div></div>'; }).join('');
    return [
      { t: tr('Mục tiêu'), h: tr('<p>Bạn và Máy là hai người bảo trợ muốn lấy lòng <b>7 Geisha</b> nổi tiếng của phố Hanamikoji. Cách lấy lòng là <b>tặng họ vật phẩm mà họ yêu thích</b>. Ai tặng được nhiều hơn cho Geisha nào thì <b>giành sự ủng hộ</b> của Geisha đó.</p><p>Mỗi Geisha có <b>Điểm Hấp dẫn</b> riêng (số trên thẻ): 2, 2, 2, 3, 3, 4, 5. Hết một vòng, bạn <b>thắng</b> nếu:</p><ul><li>có sự ủng hộ của <b>4 Geisha trở lên</b>, hoặc</li><li>tổng Điểm Hấp dẫn của các Geisha ủng hộ bạn đạt <b>11 trở lên</b>.</li></ul>', 'g1') + fig([A.geisha(6), A.geisha(5), A.geisha(0)]) + tr('<div class="tip">Ván chơi gồm nhiều vòng. Mỗi vòng chỉ có 8 lượt (mỗi người 4 lượt) nên rất nhanh. Sự ủng hộ giữ lại qua các vòng cho đến khi có người đủ điều kiện thắng.</div>', 'g2') },
      { t: tr('Geisha và vật phẩm'), h: tr('<p><b>Ghép bằng huy hiệu:</b> mỗi món đồ có một huy hiệu tròn riêng. Lá vật phẩm nào cùng huy hiệu với Geisha nào thì là món Geisha đó thích.</p><p>Có <b>7 Geisha</b> và <b>21 lá vật phẩm</b>. Mỗi Geisha yêu thích đúng một loại vật phẩm, và <b>số lá của loại đó bằng Điểm Hấp dẫn</b> của Geisha. Vì vậy Geisha càng quan trọng thì càng có nhiều lá để tranh.</p>', 'g3') + geishaList },
      { t: tr('Chuẩn bị mỗi vòng'), h: tr('<p>Máy chia bài giúp bạn. Mỗi vòng:</p><ol><li><b>Xáo 21 lá</b> vật phẩm.</li><li>Lấy <b>1 lá úp</b> sang một bên, không ai được xem (lá bỏ úp).</li><li>Mỗi người nhận <b>6 lá</b> giữ kín trên tay.</li><li>Còn lại <b>8 lá</b> là bộ bài rút (mỗi người rút 1 lá đầu mỗi lượt, đủ cho 4 lượt mỗi bên).</li><li>Mỗi người có <b>4 thẻ hành động</b>: Bí mật, Đổi chác, Tặng quà, Thi đấu. <b>Mỗi thẻ chỉ dùng đúng 1 lần mỗi vòng.</b></li><li>Mỗi Geisha có một <b>dấu ủng hộ</b> (♥). Đầu ván dấu nằm ở giữa, chưa thuộc về ai.</li></ol><div class="tip">Vòng đầu ai đi trước là ngẫu nhiên, các vòng sau hai người đổi phiên cho nhau.</div><h4>Số lá và giới hạn trên tay</h4><table class="gtb lim"><tr><th>Trên tay</th><td>Đầu vòng <b>6 lá</b>. Đến lượt thì rút thêm 1 (nhiều nhất là 7) rồi đặt xuống 1 đến 4 lá tùy hành động</td></tr><tr><th>Giới hạn</th><td>Luật không đặt giới hạn riêng. Sau 4 lượt tay bạn vừa hết bài</td></tr><tr><th>Cả bộ 21 lá</th><td>Theo 7 Geisha: 2, 2, 2, 3, 3, 4, 5 lá</td></tr><tr><th>Để thắng</th><td>4 Geisha hoặc 11 điểm Hấp dẫn (nếu mỗi bên đạt một kiểu, bên 11 điểm thắng)</td></tr></table>', 'g4') },
      { t: tr('Một lượt chơi'), h: tr('<p>Đến lượt mình, bạn làm <b>hai việc</b>:</p><ol><li><b>Rút</b> 1 lá từ bộ bài.</li><li><b>Dùng một thẻ hành động</b> còn lại để đặt bài xuống.</li></ol><p>Mỗi người đi đúng <b>4 lượt</b> nên dùng hết 4 thẻ, tức đặt xuống tổng cộng <b>1 + 2 + 3 + 4 = 10 lá</b> (6 lá ban đầu + 4 lá rút).</p><div class="warn">Bạn phải dùng đúng số lá mà thẻ yêu cầu. Thẻ nào đã dùng sẽ mờ đi và không dùng lại được trong vòng này.</div><div class="tip">Thứ tự dùng thẻ do bạn tự chọn. Đây là chỗ để tính toán: dùng thẻ nào trước, thẻ nào sau để đối thủ khó đoán.</div>', 'g5') },
      { t: tr('Bốn hành động'), h: '<h4>' + A.actIcon(0) + tr(' Bí mật (1 lá)</h4><p>Úp <b>1 lá</b> xuống trước mặt. Chỉ mình bạn biết. Cuối vòng lá này mới lật ra và <b>tính cho bên bạn</b>. Rất hay để "giấu" một lá quan trọng.</p>', 'g6') + fig([cardsRow([6], tr('1 lá úp, tính cuối vòng'), true)]) +
        '<h4>' + A.actIcon(1) + tr(' Đổi chác (2 lá)</h4><p>Úp <b>2 lá</b> xuống và <b>bỏ khỏi vòng chơi</b>. Hai lá này không tính cho ai. Dùng để bỏ những lá vô ích, hoặc làm đối thủ khó đoán bạn đang có gì.</p>', 'g7') + fig([cardsRow([0, 1], tr('2 lá úp, bỏ đi'), true)]) +
        '<h4>' + A.actIcon(2) + tr(' Tặng quà (3 lá)</h4><p>Lật <b>ngửa 3 lá</b>. Đối thủ <b>chọn 1 lá</b> đặt về bên họ. <b>2 lá còn lại về bên bạn</b>.</p>') + fig([cardsRow([6, 2, 2], tr('3 lá ngửa')), '<span class="arrow">➜</span>', cardsRow([6], tr('Đối thủ lấy Mặt nạ')), cardsRow([2, 2], tr('Bạn nhận 2 lá Thư pháp'))]) +
        '<h4>' + A.actIcon(3) + tr(' Thi đấu (4 lá)</h4><p>Chia <b>4 lá thành 2 cặp</b> rồi lật ngửa. Đối thủ <b>chọn 1 cặp</b> về bên họ, <b>cặp còn lại về bên bạn</b>.</p>') + fig([cardsRow([5, 5], tr('Cặp A')), cardsRow([3, 0], tr('Cặp B')), '<span class="arrow">➜</span>', tr('<figure><figcaption>Đối thủ chọn A: nhận 2 Đàn, bạn nhận Hoa + Quạt</figcaption></figure>')]) + tr('<div class="tip">Trong Tặng quà và Thi đấu, các lá nhận được <b>đặt dưới Geisha tương ứng</b> của người nhận, thành một chồng.</div>') },
      { t: tr('Tính điểm cuối vòng'), h: tr('<p>Sau khi cả hai dùng hết 4 thẻ (8 lượt), vòng kết thúc:</p><ol><li><b>Lật các lá Bí mật</b> và đặt vào hàng của chủ nhân.</li><li>Với <b>từng Geisha</b>, so sánh số lá vật phẩm hai bên:<ul><li>bên có <b>nhiều lá hơn</b> giành dấu ủng hộ (dấu chuyển về phía họ);</li><li>nếu <b>bằng nhau</b>, dấu <b>giữ nguyên chỗ</b> (ở giữa nếu chưa ai có, hoặc ở phía người đang có).</li></ul></li><li>Kiểm tra điều kiện thắng: <b>4 Geisha</b> hoặc <b>11 điểm Hấp dẫn</b>.</li></ol><div class="ex"><b>Ví dụ:</b> Geisha Đào (3 điểm) yêu Hoa. Bạn đặt được 2 Hoa, Máy đặt 1 Hoa → bạn giành dấu ủng hộ của Đào. Với Geisha Tùng (4 điểm), cả hai có 2 Đàn → hòa, dấu không đổi.</div><div class="warn">Lá Bí mật chỉ lộ ra cuối vòng, nên hãy đoán xem đối thủ giấu gì để tránh thua bất ngờ ở một Geisha.</div>', 'g8') },
      { t: tr('Thắng ván và vòng sau'), h: tr('<ul><li>Nếu có người đủ <b>4 Geisha</b> hoặc <b>11 điểm Hấp dẫn</b> thì người đó thắng cả ván.</li><li>Nếu cả hai cùng đạt, người đạt <b>11 điểm Hấp dẫn</b> thắng.</li><li>Nếu chưa ai đạt: vòng mới. <b>Các dấu ủng hộ giữ nguyên chỗ cũ</b>, xáo lại 21 lá, chia lại bài. Người đi sau ở vòng trước sẽ đi trước.</li></ul><div class="ex"><b>Ví dụ:</b> Sau vòng 1 bạn có Geisha 5 điểm và 2 điểm (tổng 7), Máy có Geisha 4 điểm. Sang vòng 2 bạn chỉ cần thêm Geisha 3 + 2 → 12 điểm là thắng, hoặc thêm hai Geisha nữa để đủ 4.</div><div class="tip">Hãy nghĩ cả hai đường thắng: <b>nhiều Geisha</b> (4) hoặc <b>Geisha điểm cao</b> (11 điểm). Ví dụ Geisha 5 + 4 + 2 = 11 điểm chỉ với 3 Geisha.</div>', 'g9') },
      { t: tr('Cách chơi trên màn hình'), h: tr('<ol><li><b>Rút bài</b>: bấm vào <b>bộ bài</b> đang nhấp nháy. Lá bài sẽ bay vào tay bạn.</li><li><b>Chọn hành động</b>: bấm vào một trong 4 thẻ ở thanh dưới (', 'g10') + [0, 1, 2, 3].map(A.actIcon).join(' ') + tr(').</li><li><b>Chọn lá bài</b> trên tay đúng số lượng. Với Thi đấu, hai lá chọn đầu là <b>cặp A</b>, hai lá sau là <b>cặp B</b> (có nút "Đổi cách chia cặp").</li><li>Bấm <b>Xác nhận</b>. Máy sẽ chọn cặp/lá cho Tặng quà hoặc Thi đấu của bạn.</li><li>Khi <b>Máy</b> Tặng quà hoặc Thi đấu, các lá hiện ở giữa bàn: <b>bấm vào lá hoặc cặp bạn muốn nhận</b>.</li></ol><h4>Trên bàn</h4><ul><li><b>Rê chuột</b> vào lá hoặc Geisha để hiện hình to. Trên điện thoại thì bấm vào.</li><li>Hàng trên mỗi Geisha: lá của <b>Máy</b>; hàng dưới: lá của <b>bạn</b>.</li><li>Viên ♥ vàng là dấu ủng hộ của bạn, ♥ xanh là của Máy, chấm tròn nhỏ là chưa ai có.</li><li><b>Vật phẩm chưa lộ</b> (bấm nút Sổ ghi, nút hình tờ giấy ở góc trên): đếm các lá bạn chưa thấy, rất hữu ích để đoán Bí mật của Máy.</li></ul><h4>Ba mức độ</h4><ul><li><b>Dễ</b>: máy chơi ngẫu nhiên.</li><li><b>Trung bình</b>: máy tính xác suất thắng từng Geisha và chọn nước có lợi.</li><li><b>Khó</b>: máy thử nhiều tình huống giả định cho mỗi nước đi. Máy không xem lén bài của bạn.</li></ul>', 'g11') },
      { t: tr('Mẹo chiến thuật'), h: tr('<ul><li><b>Đếm bài.</b> Nếu bạn có 2 Hoa và đối thủ đã nhận 1 Hoa, thì Hoa còn lại rất đáng tranh.</li><li><b>Tặng quà khôn khéo.</b> Đưa 3 lá sao cho dù đối thủ chọn lá nào bạn vẫn có lợi. Ví dụ 2 lá Quạt + 1 lá nhỏ: họ lấy Quạt thì bạn vẫn còn 1 Quạt.</li><li><b>Thi đấu cân bằng.</b> Chia 2 cặp có giá trị gần nhau để đối thủ khó chọn. Chia 1 cặp quá mạnh và 1 cặp yếu thì họ lấy cặp mạnh.</li><li><b>Dùng Bí mật cho lá lớn.</b> Một lá Mặt nạ (5 điểm) giấu đi có thể lật ngược thế trận ở Geisha 5 điểm.</li><li><b>Đổi chác để che mắt.</b> Bỏ 2 lá làm đối thủ không biết bạn đang cố tranh Geisha nào.</li><li><b>Đừng dàn trải.</b> Tập trung vào vài Geisha để chắc chắn thắng được, thay vì rải đều.</li></ul>', 'g12') }
    ];
  }
  function openGuide(start) { Common.openGuide({ title: tr('Hướng dẫn Phố Geisha'), pages: guidePages(), start: start || 0 }); }
  Common.onGuide = function () { openGuide(0); };

  /* ---------- sự kiện ---------- */
  function bind() {
    $('#table').addEventListener('click', function (e) {
      if (e.target.closest('#deck')) return drawClick();
      const h = e.target.closest('.hc'); if (h) return Common.again(e) ? null : pickClick(+h.dataset.i);
      const o = e.target.closest('[data-ch]'); if (o) return respondClick(+o.dataset.ch);
      const z = $('#ov').innerHTML ? null : e.target.closest('.gcard,.it');
      if (z) {
        if (z.classList.contains('gcard')) { const t = +z.dataset.g, cnt = [shownBoard(0, t), shownBoard(1, t)]; showOv('<h3>' + A.NAMES[t] + '</h3><div class="ov-cards"><figure>' + A.geisha(t) + tr('</figure></div><p>Điểm Hấp dẫn <b>') + A.VAL[t] + tr('</b>. Món yêu thích: <b>') + A.ITEMS[t] + '</b> (' + A.VAL[t] + tr(' lá trong bộ).</p><p class="lvl-note">Hiện bạn có ') + cnt[0] + tr(' lá, Máy có ') + cnt[1] + tr(' lá. Bấm để đóng.</p>')); }
        else { const t = +z.dataset.t; showOv('<h3>' + A.ITEMS[t] + '</h3><div class="ov-cards"><figure>' + A.card(t) + tr('</figure></div><p>Vật phẩm Geisha <b>') + A.NAMES[t] + tr('</b> yêu thích (') + A.VAL[t] + tr(' điểm Hấp dẫn). Bấm để đóng.</p>')); }
      }
    });
    const over = function (on) { return function (e) { const o = e.target.closest('#strip [data-o]'); if (o) hint(on ? +o.dataset.o : null); }; };
    ['pointerover', 'focusin'].forEach(function (n) { $('#table').addEventListener(n, over(true)); });
    ['pointerout', 'focusout'].forEach(function (n) { $('#table').addEventListener(n, over(false)); });
    $('#ov').addEventListener('click', function (e) {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'next') { if (G && G.phase === 'roundEnd') { HK.nextRound(G); dealIntro(); } }
      else if (act === 'new') newGame();
      else if (act === 'lobby') toLobby();
      else { busy = false; renderBar(); }
    });
    $('#bar').addEventListener('click', function (e) {
      const a = e.target.closest('[data-a]'); if (a) return Common.again(e) ? null : actClick(+a.dataset.a);
      const d = e.target.closest('[data-do]'); if (!d || !mode || busy) return; // vừa xác nhận xong thì thanh nút còn đó thêm một chút
      const k = d.dataset.do;
      if (k === 'ok') confirmAct();
      else if (k === 'clear') { mode.picks = []; render(); }
      else if (k === 'cancel') { mode = null; render(); }
      else if (k === 'pair') { mode.pair = (mode.pair + 1) % 3; render(); }
    });
    document.addEventListener('pointermove', function (e) {
      const c = e.target.closest && e.target.closest('.hc .lc');
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(1) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
    });
    document.addEventListener('pointerout', function (e) { const c = e.target.closest && e.target.closest('.hc .lc'); if (c) { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); } });
    $('#bGuide').onclick = function () { openGuide(0); };
    $('#bResult').onclick = function () { if (G && G.phase === 'gameEnd' && $('#ov').hidden) { busy = true; showEnd(); } };
    $('#bQuit').onclick = askQuit;
    Common.fx.ambient('petals');
    Common.soundButton($('#bSnd')); Common.drawer($('#bNote'));
    Common.zoom($('#table'), '.gcard,.it,.hc,.slots .lc[data-t],.offer .lc[data-t]', function (e) { if (e.dataset.g) return A.geisha(+e.dataset.g); const t = e.dataset.t || e.querySelector('.lc').dataset.t; return t ? A.card(+t) : ''; });
  }

  function start(data) {
    bind();
    try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(function () { return { G: G, level: level, fav: shownFav }; }); } catch (e) { /* bỏ qua */ }
    if (data && data.G && data.G.hands) { G = data.G; level = data.level || level; shownFav = data.fav || G.favor.slice(); revealed = G.phase !== 'play'; render(); showLevel(); Common.setPlaying(G.phase !== 'gameEnd'); step(); }
    else toLobby();
    Common.autoGuide();
  }
  window.HKUI = { redraw: function () { busy = false; render(); }, state: function () { return G; }, busy: function () { return busy; }, newGame: newGame };
  Common.launch(['../../assets/art/geisha-bg.jpg'].concat([0, 1, 2, 3, 4, 5, 6].map(function (t) { return '../../assets/art/hk' + t + '.jpg'; }), [0, 1, 2, 3, 4, 5, 6].map(function (t) { return '../../assets/art/it' + t + '.jpg'; })), start);
})();
