/* Bot chơi thay người qua giao diện thật (bấm nút như người dùng), dùng cho test e2e.
   Được chèn vào trang bằng page.addInitScript; mỗi bot trả về { ok } khi xong ván hoặc { stuck/err } kèm thông tin để gỡ lỗi.
   Nên mở trang với ?fast để tắt hoạt ảnh. Nước đi lấy từ AI của chính game, chạy trên bản sao trạng thái. */
(function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (q) => document.querySelector(q);
  // màn chờ chung (Common.lobby): chọn số người, cấp độ rồi bấm Bắt đầu
  async function lobby(n, level) {
    for (let i = 0; i < 200 && !$('.lby-go'); i++) await sleep(25);
    if (!$('.lby-go')) throw new Error('Không thấy màn bắt đầu');
    const pick = (g, v) => { const b = document.querySelector('.lby [data-g="' + g + '"] [data-v="' + v + '"]'); if (b) b.click(); };
    if (n) pick('n', n);
    pick('level', level || 'medium');
    $('.lby-go').click();
  }
  // vòng lặp chung: phát hiện kẹt khi trạng thái đứng yên quá lâu
  async function drive(o) {
    const t0 = Date.now(), limit = o.ms || 240000;
    let last = '', since = Date.now(), acts = 0;
    while (Date.now() - t0 < limit) {
      await sleep(12);
      const key = o.key();
      if (key !== last) { last = key; since = Date.now(); } else if (Date.now() - since > (o.idle || 15000)) return Object.assign({ stuck: true, key: key }, o.debug());
      const r = await o.step();
      if (r && r.done) return Object.assign({ ok: true, acts: acts }, r.info || {});
      if (r && r.err) return r;
      if (r && r.acted) acts++;
    }
    return Object.assign({ stuck: true, why: 'hết giờ' }, o.debug());
  }

  /* ---------- Tàu Xuyên Âu ---------- */
  window.__ttrBot = async function (n, level, opts) {
    await lobby(String(n), level);
    const U = TTRUI, E = TTR.G;
    return drive({
      ms: opts && opts.ms,
      key: () => { const G = U.state(); return G ? JSON.stringify([G.cur, G.sub, G.turnNo, G.phase, !!G.pend[0], $('#sheet').hidden, U.busy()]) : 'none'; },
      debug: () => { const G = U.state(); return { status: $('#status').textContent, sheet: $('#sheet').hidden ? '' : $('#sheet').innerText.slice(0, 200), log: G ? G.log.slice(-4).map((l) => l.msg) : [] }; },
      step: async () => {
        const G = U.state(), sh = $('#sheet');
        if (!G) return;
        if (G.n !== n) return { err: 'sai số người: ' + G.n };
        if (G.phase === 'over') return { done: true, info: { n: n, turns: G.turnNo, totals: G.result.players.map((x) => x.total) } };
        if (U.busy()) return;
        if (!sh.hidden && sh.querySelector('[data-k]')) {
          [...sh.querySelectorAll('[data-k]')].slice(0, G.pend[0] ? G.pend[0].min : 1).forEach((b) => b.click());
          $('#keep').click(); return { acted: true };
        }
        if (!sh.hidden && sh.querySelector('[data-pay]')) { ($('#payGo') || sh.querySelector('[data-pay="0"]')).click(); return { acted: true }; }
        if (G.phase !== 'play' || G.cur !== 0 || G.pend[0]) return;
        const S = JSON.parse(JSON.stringify(G)); S.ev = [];
        E.aiStep(S, 0);
        const ev = S.ev, f = (t) => ev.find((e) => e.t === t);
        const c = f('claim') || f('tunnel') || f('tunnelFail'), st = f('station'), d = f('draw');
        if (c) {
          U.route(c.route); await sleep(5);
          const opts2 = E.payOptions(G, 0, c.route), want = S.tunnel ? S.tunnel.pay : null;
          const btn = [...$('#sheet').querySelectorAll('.pay')].find((b) => { const o = opts2[+b.dataset.o]; return !want || (o.color === want.color && o.loco === want.loco); });
          if (!btn) return { err: 'không có nút trả bài', route: c.route };
          btn.hidden = false; btn.click(); $('#payGo').click();
        } else if (st) {
          U.city(st.city); await sleep(5);
          const b = $('#sheet .pay'); if (!b) return { err: 'không có nút đặt ga' }; b.click(); $('#payGo').click();
        } else if (f('tickets')) $('#tdeck').click();
        else if (d) (d.slot < 0 ? $('#deck') : $('.fu[data-i="' + d.slot + '"]')).click();
        return { acted: true };
      }
    });
  };

  /* ---------- Thư Tình Hoàng Cung ---------- */
  window.__llBot = async function (n, level, opts) {
    await lobby(n, level);
    const U = LLUI;
    return drive({
      ms: opts && opts.ms,
      key: () => { const G = U.state(); return G ? JSON.stringify([G.round, G.cur, G.drawn, G.phase, G.deck.length, $('#ov').hidden, U.busy(), $('#bar').innerText.slice(0, 40), $('#ov').innerText.slice(0, 40)]) : 'none'; },
      debug: () => { const G = U.state(); return { bar: $('#bar').innerText.slice(0, 200), ov: $('#ov').hidden ? '' : $('#ov').innerText.slice(0, 200), log: G ? G.log.slice(-4).map((l) => l.msg) : [] }; },
      step: async () => {
        const G = U.state(), ov = $('#ov');
        if (!G) return;
        if (G.n !== n) return { err: 'sai số người: ' + G.n };
        if (G.phase === 'gameEnd' && !ov.hidden) return { done: true, info: { n: n, rounds: G.round, tokens: G.tokens } };
        if (opts && opts.rounds && G.round > opts.rounds) return { done: true, info: { n: n, rounds: G.round, tokens: G.tokens } };
        if (!ov.hidden) { const b = ov.querySelector('[data-act="next"]') || ov.querySelector('[data-ok]'); if (b) { b.click(); return { acted: true }; } return; }
        if (U.busy() || G.phase !== 'play' || G.cur !== 0) return;
        if (!G.drawn) { $('#deck').click(); return { acted: true }; }
        const pl = LL.aiChoose(JSON.parse(JSON.stringify(G)), 0);
        // 2 lá giống nhau: AI luôn chọn lá trái, người chơi thì hay bấm lá phải nên bot thử lá phải
        if (G.hands[0][0] === G.hands[0][1]) pl.i = 1;
        const hc = $('.hc[data-i="' + pl.i + '"]');
        if (!hc) return { err: 'không thấy lá trên tay', pl: pl };
        if (!document.querySelector('#bar [data-pl]') && !document.querySelector('#bar [data-t]')) { hc.click(); await sleep(5); }
        const match = () => [...document.querySelectorAll('#bar [data-pl]')].find((b) => { const x = JSON.parse(b.dataset.pl); return x.i === pl.i && (x.target == null ? null : x.target) === (pl.target == null ? null : pl.target) && (x.guess || 0) === (pl.guess || 0) && !b.disabled; });
        let b = match();
        if (!b && pl.target != null) { const tb = $('#bar [data-t="' + pl.target + '"]'); if (tb) { tb.click(); await sleep(5); b = match(); } }
        if (!b) return { err: 'không có nút đánh bài', pl: pl, bar: $('#bar').innerText.slice(0, 200) };
        b.click(); return { acted: true };
      }
    });
  };

  /* ---------- Phố Geisha ---------- */
  const SPLITS = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  window.__hkBot = async function (level, opts) {
    await lobby(null, level);
    const U = HKUI;
    return drive({
      ms: opts && opts.ms,
      key: () => { const G = U.state(); return G ? JSON.stringify([G.round, G.cur, G.step, G.phase, G.turns, $('#ov').hidden, U.busy(), $('#bar').innerText.slice(0, 40), $('#ov').innerText.slice(0, 40)]) : 'none'; },
      debug: () => { const G = U.state(); return { bar: $('#bar').innerText.slice(0, 200), ov: $('#ov').hidden ? '' : $('#ov').innerText.slice(0, 200), log: G ? G.log.slice(-4).map((l) => l.msg) : [] }; },
      step: async () => {
        const G = U.state(), ov = $('#ov');
        if (!G) return;
        if (G.phase === 'gameEnd' && !ov.hidden) return { done: true, info: { rounds: G.round, winner: G.winner } };
        if (!ov.hidden) { const b = ov.querySelector('[data-act="next"]') || ov.querySelector('[data-ok]'); if (b) { b.click(); return { acted: true }; } return; }
        if (U.busy() || G.phase !== 'play') return;
        if (G.step === 'respond' && G.pend && G.pend.by === 1) {
          const ch = HK.aiRespond(JSON.parse(JSON.stringify(G)), 0), b = $('[data-ch="' + ch + '"]');
          if (!b) return { err: 'không có nút chọn quà' };
          b.click(); return { acted: true };
        }
        if (G.cur !== 0) return;
        if (G.step === 'draw') { $('#deck').click(); return { acted: true }; }
        if (G.step !== 'act') return;
        const c = HK.aiChoose(JSON.parse(JSON.stringify(G)), 0);
        const ab = $('#bar [data-a="' + c.a + '"]');
        if (!ab || ab.disabled) return { err: 'nút hành động bị khoá', a: c.a };
        ab.click(); await sleep(5);
        for (const i of c.cards) { $('.hc[data-i="' + i + '"]').click(); await sleep(2); }
        if (c.a === 3) {
          const want = SPLITS.findIndex((s) => JSON.stringify(s) === JSON.stringify(c.groups));
          for (let k = 0; k < want; k++) { $('#bar [data-do="pair"]').click(); await sleep(2); }
        }
        const ok = $('#bar [data-do="ok"]');
        if (!ok || ok.disabled) return { err: 'chưa xác nhận được', a: c.a, cards: c.cards };
        ok.click(); return { acted: true };
      }
    });
  };

  /* ---------- SaiGonMonopoly ---------- */
  const SG_MOVES = ['roll', 'payJail', 'useFree', 'buy', 'decline', 'bid', 'pass', 'build', 'sell', 'mortgage', 'redeem', 'bus', 'goAny', 'setFest', 'keepMort', 'payDebt', 'bankrupt', 'endTurn', 'answer', 'propose'];
  // hỏi máy của chính game nên đi nước nào (trên bản sao): ghi lại hàm engine đầu tiên nó gọi được
  function sgWant(G, mayTrade) {
    const S = JSON.parse(JSON.stringify(G)), old = {};
    let first = null;
    S.ev = [];
    if (!mayTrade) S.P[0].wait = 99;
    SG_MOVES.forEach((k) => { old[k] = SG[k]; SG[k] = function (g, ...a) { const r = old[k](g, ...a); if (r.ok && !first) first = [k].concat(a); return r; }; });
    try { SG.aiStep(S, 0); } finally { SG_MOVES.forEach((k) => { SG[k] = old[k]; }); }
    return first;
  }
  // ván đang chờ bạn mà không còn nút trả lời nào nhìn thấy được trên màn hình = treo. Trả '' nếu ổn
  const ANSWER = { roll: ['roll', 'jail'], end: ['end'], buy: ['buy', 'decline'], auction: ['bid', 'pass'], bus: ['bus'], fest: ['fest'], mort: ['redeemnow', 'keepmort'], debt: ['paydebt', 'bankrupt', 'sell', 'mortgage'], offer: ['accept', 'refuse'] };
  window.__sgAsk = function () {
    const G = SGUI.state();
    if (!G || G.phase === 'over' || SGUI.busy() || SG.actor(G) !== 0) return '';
    const kind = G.offer ? 'offer' : G.phase;
    if (kind === 'any') return $('#sheet').dataset.k === 'any' ? '' : 'mất bảng chọn ô bất kỳ';
    const seen = (e) => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); };
    return ANSWER[kind].some((k) => [...document.querySelectorAll('[data-do="' + k + '"]')].some(seen)) ? '' : 'ván chờ bạn trả lời ' + kind + ' mà không thấy nút ' + ANSWER[kind].join(', ');
  };
  // đóng hết hộp đang mở chồng, how đổi cách đóng: nút ✕, phím Esc, bấm ra ngoài; xong thì trả __sgAsk()
  window.__sgClear = function (how) {
    const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    for (let k = 0; k < 6; k++) {
      const ov = $('#ov'), x = $('#ov [data-do="close"]');
      if ($('.gd-wrap') || !$('#cam').hidden) { esc(); continue; }
      if (ov.hidden || !x) break;
      const w = (how + k) % 3;
      if (w === 0) x.click(); else if (w === 1) esc(); else ov.click();
    }
    return window.__sgAsk();
  };
  // so mọi con số trên màn hình với trạng thái ván; trả danh sách chỗ lệch
  window.__sgCheck = function () {
    const G = SGUI.state(), T = SG.TILES, bad = [], same = (what, a, b) => { if (String(a) !== String(b)) bad.push(what + ': màn hình ' + a + ', ván ' + b); };
    const rgb = (c) => { const e = document.createElement('i'); e.style.color = c; return e.style.color; };
    G.P.forEach((P, p) => {
      const e = $('#pl' + p), lots = SG.lotsOf(G, p);
      same('tiền ghế ' + p, e.querySelector('.cash').textContent, SG.fmt(P.out ? 0 : P.cash));
      same('số đất ghế ' + p, e.querySelectorAll('.pips i').length, lots.length);
      same('màu đất ghế ' + p, [...e.querySelectorAll('.pips i')].map((i) => rgb(i.style.getPropertyValue('--g'))).sort(), lots.map((i) => rgb(SGPanel.gcolor(i))).sort());
      same('đất thế chấp ghế ' + p, e.querySelectorAll('.pips i.mt').length, lots.filter((i) => G.mort[i]).length);
      same('phá sản ghế ' + p, e.classList.contains('out'), P.out);
      if (P.out) same('còn đất ghế ' + p, lots.length, 0);
    });
    const bank = $('#bank').textContent.replace(/\s/g, '');
    same('kho nhà', bank, G.bank.house + '/32' + G.bank.hotel + '/12');
    same('vòng', $('#round').textContent.replace(/\D/g, ''), G.cap ? Math.min(G.round, G.cap) : G.round);
    if (SGUI.view().kind === 'flat') {
      same('nhà trên bàn', document.querySelectorAll('#board .hs').length, G.h.reduce((s, h) => s + (h < 5 ? h : 0), 0));
      same('biệt thự trên bàn', document.querySelectorAll('#board .htl').length, G.h.filter((h) => h === 5).length);
      same('dấu chủ đất', document.querySelectorAll('#board .own').length, G.owner.filter((o, i) => o >= 0 && T[i].price).length);
    }
    return bad;
  };
  // o: { n, mode, level, ms, rounds, pick: {ch, ...} }
  window.__sgBot = async function (o) {
    o = o || {};
    for (let i = 0; i < 200 && !$('.lby-go'); i++) await sleep(25);
    const choose = (g, v) => { const b = $('.lby [data-g="' + g + '"] [data-v="' + v + '"]'); if (b) b.click(); };
    if (o.ch != null) choose('ch', o.ch);
    if (o.mode) choose('mode', o.mode);
    await lobby(o.n || 4, o.level);
    const U = SGUI, used = {}, diff = [];
    let traded = -9, checks = 0, acts = 0;
    const press = (sel) => {
      const b = $(sel);
      if (!b) return 'không thấy nút ' + sel;
      if (b.getAttribute('aria-disabled') === 'true') return 'nút bị khoá ' + sel;
      b.click();
      return '';
    };
    const closeBox = () => { const x = $('#ov:not([hidden]) .px'); if (x) x.click(); };
    async function manage(k, i) { // xây, bán, thế chấp, chuộc: qua bảng Nhà đất
      if (!$('#ov .assets')) { const e = press($('#bar [data-do="assets"]') ? '#bar [data-do="assets"]' : '#sheet [data-do="assets"]'); if (e) return e; await sleep(3); }
      const e = press('#ov .assets [data-do="' + k + '"][data-i="' + i + '"]');
      await sleep(3);
      return e;
    }
    async function trade(t) { // xếp đề nghị trong bảng Giao dịch rồi gửi
      closeBox();
      let e = press('[data-do="trade"]') || press('#ov [data-do="to"][data-v="' + t.to + '"]');
      for (const i of t.give.lots) e = e || press('#ov [data-do="pick-give"][data-i="' + i + '"]');
      for (const i of t.get.lots) e = e || press('#ov [data-do="pick-get"][data-i="' + i + '"]');
      if (e) return e;
      const r = $('#tRange');
      r.value = t.give.cash - t.get.cash;
      r.dispatchEvent(new Event('input', { bubbles: true }));
      e = press('#ov [data-do="send"]');
      await sleep(30);
      if ($('#ov [data-do="nocounter"]')) { used.counter = (used.counter || 0) + 1; press('#ov [data-do="nocounter"]'); }
      if ($('#ov .trade:not(.offer)')) closeBox();
      return e;
    }
    const BTN = { roll: '#bar [data-do="roll"],#sheet [data-do="roll"]', payJail: '#sheet [data-do="payjail"]', useFree: '#sheet [data-do="usefree"]', buy: '#sheet [data-do="buy"]', decline: '#sheet [data-do="decline"]', pass: '#sheet [data-do="pass"]', endTurn: '#bar [data-do="end"]', payDebt: '[data-do="paydebt"]', bankrupt: '[data-do="bankrupt"]' };
    return drive({
      ms: o.ms, idle: o.idle,
      key: () => { const G = U.state(); return G ? JSON.stringify([G.round, G.cur, G.phase, G.log.length, G.P.map((P) => [P.cash, P.pos]), G.auc && [G.auc.bid, G.auc.turn], U.busy(), $('#ov').hidden, acts]) : 'none'; },
      debug: () => { const G = U.state(); return { bar: $('#bar').innerText.slice(0, 200), sheet: $('#sheet').innerText.slice(0, 200), ov: $('#ov').innerText.slice(0, 200), phase: G && G.phase, round: G && G.round, log: G ? G.log.slice(-4).map((l) => l.msg) : [], diff: diff }; },
      step: async () => {
        const G = U.state(), box = $('.cf-wrap');
        if (!G) return;
        if (box) { // hỏi phá sản: đồng ý; hỏi xem tiếp hay kết thúc, hỏi chấm điểm sớm: xem tiếp
          const sure = /^(skip|sell)$/.test(box.dataset.k) || (used.bankrupt && !G.P[0].out);
          box.querySelector(sure ? '[data-yes]' : '[data-no]').click();
          return { acted: true };
        }
        if ($('#cardv [data-do="cardok"]') && !$('#cardv').hidden) { press('#cardv [data-do="cardok"]'); return { acted: true }; }
        if (G.phase === 'over') {
          if (!$('#ov .end')) return;
          diff.push(...window.__sgCheck());
          return { done: true, info: { rounds: G.round, reason: G.result.reason, winners: G.result.winners, used: used, checks: checks, diff: diff } };
        }
        if (o.rounds && G.round > o.rounds && !U.busy()) return { done: true, info: { rounds: G.round, used: used, checks: checks, diff: diff } };
        if (U.busy() || SG.actor(G) !== 0) return;
        if (acts % 5 === 0) { checks++; diff.push(...window.__sgCheck().map((x) => 'vòng ' + G.round + ' ' + x)); if (diff.length > 5) return { err: 'màn hình lệch', diff: diff }; }
        const want = sgWant(G, G.round - traded >= 4), k = want && want[0];
        if (!k) return { err: 'máy không biết đi gì', phase: G.phase };
        used[k] = (used[k] || 0) + 1; acts++;
        let e = '';
        if (/^(build|sell|mortgage|redeem)$/.test(k)) e = await manage(k, want[2]);
        else if (k === 'propose') { traded = G.round; e = await trade(want[1]); } else if (k === 'answer') e = press('#ov [data-do="' + (want[1] ? 'accept' : 'refuse') + '"]');
        else if (k === 'payDebt' || k === 'bankrupt') e = press(BTN[k]);
        else {
          closeBox();
          if (k === 'bid') { const up = want[2] - G.auc.bid; e = press('#sheet [data-do="bid"][data-v="' + (up >= 1000 ? 1000 : up >= 500 ? 500 : 100) + '"]'); } else if (k === 'bus') e = press('#sheet [data-do="bus"][data-v="' + want[1] + '"]');
          else if (k === 'setFest') e = press('#sheet [data-do="fest"][data-i="' + want[1] + '"]');
          else if (k === 'keepMort') e = press('#sheet [data-do="' + (want[1] ? 'redeemnow' : 'keepmort') + '"]');
          else if (k === 'goAny') { if (U.view().kind === 'flat') e = press('#board .tl[data-i="' + want[1] + '"]'); else U.view().onPick(want[1]); } else e = press(BTN[k]);
        }
        if (e) return { err: e, move: want, phase: G.phase, bar: $('#bar').innerText.slice(0, 200), sheet: $('#sheet').innerText.slice(0, 200) };
        return { acted: true };
      }
    });
  };
})();
