/* Phần dùng chung của các game lá bài (Thư Tình, Phố Geisha): lá bay, bảng thông báo giữa bàn, nghiêng lá theo chuột.
   Nạp sau common.js. Trang cần có #ov, #fx, #deck; lá trên bàn mang data-k, lá trên tay nằm trong .hc */
(function (g) {
  'use strict';
  const C = g.Common, $ = C.$;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = /[?&]fast/.test(location.search) ? 0.012 : calm ? 0.2 : C.slow;
  const find = function (k) { return document.querySelector('[data-k="' + k + '"]'); };

  /* o.card(v, opts): hàm vẽ lá của game; o.hold: Set các lá đang bay tới nên chưa hiện; o.pace(): nhịp riêng của lúc này (không có thì 1) */
  C.cards = function (o) {
    const pace = o.pace || function () { return 1; };
    const T = {
      wait: function (ms) { return new Promise(function (r) { setTimeout(r, Math.max(1, ms * SPEED)); }); },
      toast: function (m) { C.toast(m, 2300); },
      rectOf: function (k) { const e = find(k); return e ? C.box(e.querySelector('.lc') || e) : null; },
      deckRect: function () { return C.box($('#deck .lc')); },
      unhold: function (k) { o.hold.delete(k); const e = find(k); if (e) { e.classList.remove('hold'); e.classList.add('fresh'); } }
    };

    /* một lá bay từ khung `from` tới khung `to` (khung lấy bằng rectOf). f: downFrom/downTo úp hay ngửa, dur, lift, rot, sfx, keep (giữ lá lại) */
    T.fly = function (v, from, to, f) {
      f = f || {};
      return new Promise(function (res) {
        if (!from || !to || SPEED < 0.05) { res(); return; }
        const w = document.createElement('div');
        w.className = 'fly'; w.style.left = to.left + 'px'; w.style.top = to.top + 'px';
        w.innerHTML = o.card(v, { down: false });
        const lc = w.firstChild; lc.style.setProperty('--cw', to.width + 'px');
        $('#fx').appendChild(w);
        const dur = (f.dur || 640) * SPEED * pace(), lift = f.lift != null ? f.lift : -40, r0 = f.rot || 0;
        const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
        const s = from.width / to.width, ra = from.rot || 0, rb = to.rot || 0;
        const a = w.animate([
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ') rotate(' + (ra + r0) + 'deg)' },
          { transform: 'translate(' + (dx * 0.5) + 'px,' + (dy * 0.5 + lift) + 'px) scale(' + ((s + 1) / 2 * 1.07) + ') rotate(' + ((ra + rb) / 2 + r0 * 0.3 - 4) + 'deg)', offset: 0.45 },
          { transform: 'translate(0,0) scale(1) rotate(' + rb + 'deg)' }
        ], { duration: dur, easing: 'cubic-bezier(.42,.05,.25,1)' });
        const y0 = 'rotateY(' + (f.downFrom ? 180 : 0) + 'deg)', y1 = 'rotateY(' + (f.downTo ? 180 : 0) + 'deg)';
        lc.querySelector('.lc-in').animate([{ transform: y0 }, { transform: y0, offset: 0.18 }, { transform: y1, offset: 0.78 }, { transform: y1 }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
        C.sfx(f.sfx || 'deal');
        if (y0 !== y1) setTimeout(function () { C.sfx('flip'); }, dur * 0.45);
        let done = false;
        const fin = function () { if (done) return; done = true; if (!f.keep) w.remove(); res(w); };
        a.onfinish = fin; setTimeout(fin, dur + 150);
      });
    };

    /* bảng giữa bàn, bấm để đóng. p: ms (tự đóng), hold (chỉ đóng bằng nút [data-ok]), keep (?fast cũng không tự đóng) */
    T.showOv = function (html, p) {
      p = p || {};
      return new Promise(function (res) {
        const ov = $('#ov'); let done = false, t = null;
        if (ov._fin) ov._fin(); // bảng cũ xong hẳn đã, nếu không đồng hồ hẹn đóng của nó đóng nhầm bảng mới
        ov.innerHTML = '<div class="ov-box" role="dialog" aria-live="polite">' + html + '</div>';
        ov.hidden = false;
        const fin = function () { if (done) return; done = true; clearTimeout(t); ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; res(); };
        ov._fin = fin;
        const flip = function (c) { setTimeout(function () { c.classList.remove('down'); C.sfx('flip'); }, 120 * SPEED); };
        requestAnimationFrame(function () { requestAnimationFrame(function () { ov.querySelectorAll('.lc.flipin').forEach(flip); }); });
        if (p.ms) t = setTimeout(fin, Math.max(20, p.ms * SPEED * pace()));
        else if (SPEED < 0.05 && !p.keep) t = setTimeout(fin, 40);
        ov.onclick = function (e) { if (!p.hold || e.target.closest('[data-ok]')) fin(); };
      });
    };

    /* đóng bảng đang mở và bỏ các lá đang bay: gọi khi đổi ván */
    T.clear = function () {
      const ov = $('#ov'); if (ov._fin) ov._fin();
      ov.hidden = true; ov.innerHTML = ''; $('#fx').innerHTML = '';
    };

    T.confetti = function (icons) {
      if (SPEED < 0.05) return;
      for (let i = 0; i < 26; i++) {
        const s = document.createElement('span');
        s.className = 'conf'; s.textContent = icons[i % icons.length];
        s.style.left = (Math.random() * 100) + 'vw'; s.style.animationDuration = (2.4 + Math.random() * 2.4) + 's'; s.style.animationDelay = (Math.random() * 0.8) + 's';
        document.body.appendChild(s); setTimeout(function () { s.remove(); }, 6000);
      }
    };

    /* lá trên tay nghiêng theo con trỏ */
    const inHand = function (e) { return e.target.closest && e.target.closest('.hc .lc'); };
    document.addEventListener('pointermove', function (e) {
      const c = inHand(e); if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(1) + 'deg'); c.style.setProperty('--mx', (x * 100).toFixed(0) + '%');
    });
    document.addEventListener('pointerout', function (e) { const c = inHand(e); if (c) { c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); } });
    return T;
  };
})(window);
