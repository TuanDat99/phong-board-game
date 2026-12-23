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
})();
