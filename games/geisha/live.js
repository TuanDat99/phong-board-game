/* Phố Geisha: các cô cử động trên thẻ (gảy đàn, phe phẩy quạt, nâng chén trà…) mà không cần thêm ảnh.
   Cách làm: chia tranh thành ô nhỏ, mỗi khung hình dời các ô quanh "tay nắm" (bàn tay, đạo cụ, mái đầu) rồi vẽ lại lên một canvas đè đúng lên tranh.
   Chỉ vẽ ảnh lên canvas chứ không đọc lại điểm ảnh, nên mở thẳng file cũng chạy. Mọi toạ độ theo khung tranh 200 x 300. */
(function (g) {
  'use strict';
  const A = g.HKArt, TAU = Math.PI * 2, CELL = 5, LONG = 2.6, REST = 0.7;
  const clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  const ease = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
  const env = function (s) { return ease(s / 0.4) * ease((LONG - s) / 0.55); };

  /* ---------- nhịp: s là số giây từ lúc bắt đầu, trả về khoảng -1…1 ---------- */
  const hold = env;
  const sway = function (f, ph) { return function (s) { return env(s) * Math.sin(TAU * f * s + (ph || 0)); }; };
  // cười khúc khích: ba nhịp rung vai liền nhau ở giữa màn diễn
  const giggle = function (s) { return ease((s - 0.5) / 0.2) * ease((1.9 - s) / 0.3) * Math.abs(Math.sin(TAU * 1.15 * (s - 0.5))); };
  // gảy đàn: bốn cú, xuống nhanh, về chậm
  const BEAT = [0.35, 0.85, 1.2, 1.7];
  const pluck = function (s) { let v = 0; BEAT.forEach(function (b) { const k = s - b; if (k > -0.12 && k < 0.3) v = Math.max(v, k < 0 ? ease((k + 0.12) / 0.12) : 1 - ease(k / 0.3)); }); return v; };
  const finger = function (ph) { return function (s) { return env(s) * Math.pow(Math.max(0, Math.sin(TAU * 1.5 * s + ph)), 2); }; };

  /* ---------- tay nắm của từng cô: [tâm x, y, bán kính x, y, trục quay x, y, độ quay, dời x, y, nhịp] ---------- */
  const SHRUG = [112, 178, 92, 96, 0, 0, 0, 0, -2.2, giggle];
  const GRIP = [
    /* Mai: quạt   */ [[66, 172, 66, 52, 60, 204, 8, 0, 0, sway(1.55)], [106, 86, 62, 76, 114, 142, 3.6, 0, 0, hold], SHRUG],
    /* Lan: trà    */ [[64, 172, 46, 56, 0, 0, 0, 2, -9, hold], [108, 84, 58, 70, 122, 134, -4, 0, 0, hold], [112, 178, 92, 96, 0, 0, 0, 0, -1, sway(0.4)]],
    /* Cúc: bút    */ [[54, 138, 36, 44, 0, 0, 0, 5, 0, sway(1.15)], [54, 138, 36, 44, 0, 0, 0, 0, 3, sway(2.3, 0.8)], [118, 70, 60, 62, 130, 112, -3, 0, 0, hold], SHRUG],
    /* Đào: cành   */ [[64, 140, 34, 54, 50, 178, 7, 0, 0, sway(0.8)], [114, 78, 56, 70, 120, 132, -4.5, 0, 0, hold], SHRUG],
    /* Trúc: sáo   */ [[62, 144, 70, 44, 122, 114, 4, 0, 0, sway(0.75)], [118, 80, 60, 68, 132, 134, 3, 0, 0, sway(0.75)],
      [31, 142, 9, 10, 0, 0, 0, 0, -3, finger(0)], [47, 139, 9, 10, 0, 0, 0, 0, -3, finger(2)], [70, 131, 10, 11, 0, 0, 0, 0, -3, finger(4)]],
    /* Tùng: đàn   */ [[78, 206, 30, 26, 46, 196, 11, 2, 2, pluck], [150, 122, 22, 26, 0, 0, 0, -3, 4, sway(0.9)], [94, 64, 56, 64, 92, 116, 4.4, 0, 0, sway(0.95, 0.6)], SHRUG],
    /* Anh: mặt nạ */ [[50, 126, 45, 68, 48, 180, -7, -2, 3, hold], [50, 126, 45, 68, 48, 180, 2, 0, 0, sway(1.3)], [108, 84, 56, 74, 118, 140, 4, 0, 0, hold], SHRUG]
  ];
  // Mỗi ô: [tâm x, y, cạnh, rồi từng cụm 7 số cho mỗi tay nắm chạm tới ô: số thứ tự, độ dời x y, bốn độ nghiêng] khi nhịp = 1.
  // Quanh tay và đạo cụ dùng ô nhỏ; vùng chỉ có tay nắm rộng (mái đầu, vai) thì uốn rất thoải, ô to gấp đôi là đủ và nhẹ hơn hẳn
  const nets = [], WIDE = 54;
  function push(h, x, y) {
    const q = Math.hypot((x - h[0]) / h[2], (y - h[1]) / h[3]);
    if (q >= 1) return [0, 0];
    const k = q < 0.35 ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (q - 0.35) / 0.65), a = h[6] * Math.PI / 180;
    return [k * (h[7] - a * (y - h[5])), k * (h[8] + a * (x - h[4]))];
  }
  function cell(t, x, y, z) {
    const e = z / 2, out = [x, y, z];
    GRIP[t].forEach(function (h, i) {
      const l = push(h, x - e, y), r = push(h, x + e, y), u = push(h, x, y - e), d = push(h, x, y + e), c = push(h, x, y);
      if (l[0] || l[1] || r[0] || r[1] || u[0] || u[1] || d[0] || d[1]) out.push(i, c[0], c[1], (r[0] - l[0]) / z, (r[1] - l[1]) / z, (d[0] - u[0]) / z, (d[1] - u[1]) / z);
    });
    return out;
  }
  function net(t) {
    if (nets[t]) return nets[t];
    const out = [], Z = CELL * 2, add = function (c) { if (c.length > 3) out.push(c); };
    const fine = function (c) { for (let i = 3; i < c.length; i += 7) if (GRIP[t][c[i]][2] < WIDE || c[i] === 0) return true; return false; };
    for (let y = CELL; y < 300; y += Z) for (let x = CELL; x < 200; x += Z) {
      const c = cell(t, x, y, Z), e = CELL / 2;
      if (!fine(c)) add(c);
      else [[-e, -e], [e, -e], [-e, e], [e, e]].forEach(function (d) { add(cell(t, x + d[0], y + d[1], CELL)); });
    }
    return (nets[t] = out);
  }
  // một điểm trên tranh đang bị dời tới đâu: để hơi trà, bụi vàng bám theo chén, theo ngòi bút
  function at(t, x, y, s) {
    let X = x, Y = y;
    GRIP[t].forEach(function (h) { const d = push(h, x, y), w = h[9](s); X += d[0] * w; Y += d[1] * w; });
    return [X, Y];
  }

  /* ---------- đạo cụ: khói, lá, nốt nhạc ---------- */
  const P = {
    leaf: new Path2D('M0-5 1.2-2.4 3.4-3.6 2.7-1 5-.4 3 1.2 3.4 3 .5 2.4 0 5.4-.5 2.4-3.4 3-3 1.2-5-.4-2.7-1-3.4-3.6-1.2-2.4Z'),
    petal: new Path2D('M0 4C-4 1-3-4-.8-4L0-3 .8-4C3-4 4 1 0 4Z'),
    note: new Path2D('M.8-6V2.4A2.5 2 0 1 1-.5.7V-6ZM.8-6C1.2-3.6 4.4-3.4 3.6 0 3.2-1.9 1.9-2.6.8-2.8Z'),
    star: new Path2D('M0-5 .8-.8 5 0 .8.8 0 5-.8.8-5 0-.8-.8Z')
  };
  // bay từ a tới b: [bắt đầu, lâu, x, y, tới x, y, cỡ, số vòng quay]
  function fly(c, s, path, fill, line, list) {
    list.forEach(function (p, i) {
      const k = (s - p[0]) / p[1]; if (k <= 0 || k >= 1) return;
      const q = 1 - (1 - k) * (1 - k);
      c.save();
      c.translate(p[2] + (p[4] - p[2]) * q + Math.sin(k * 5 + i) * 4, p[3] + (p[5] - p[3]) * q);
      c.rotate(p[7] ? p[7] * TAU * k + i : Math.sin(k * 6 + i) * 0.22); c.scale(p[6], p[6]);
      c.globalAlpha = Math.min(1, k * 6, (1 - k) * 3);
      if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(path); }
      c.fillStyle = typeof fill === 'string' ? fill : fill[i % fill.length]; c.fill(path);
      c.restore();
    });
  }
  function glow(c, x, y, r, rgb, a) {
    const f = c.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = f; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  function curve(c, pts, col, w, a) {
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.stroke(); c.restore();
  }
  const notes = function (c, s, list) { fly(c, s, P.note, '#fff6cf', '#5b3d0c', list); };
  const SHOW = [
    function (c, s) { // hai vệt gió theo mép quạt, lá phong bay lên
      const w = GRIP[0][0][9](s);
      [0, 1].forEach(function (i) { const r = 74 + i * 9, m = -2.25 + w * 0.2 + i * 0.12, pts = []; for (let k = 0; k <= 12; k++) { const z = m - 0.36 + k * 0.06; pts.push([60 + Math.cos(z) * r, 204 + Math.sin(z) * r]); } curve(c, pts, '#ffe9b0', 2.2 - i * 0.7, env(s) * Math.abs(w) * 0.85); });
      fly(c, s, P.leaf, ['#e2532b', '#f0902f', '#c93a24'], 'rgba(255,240,200,.8)', [[0.3, 1.7, 40, 146, 62, 58, 1.35, 0.8], [0.65, 1.7, 64, 138, 68, 30, 1.1, -0.9], [1, 1.5, 24, 150, 22, 112, 1.2, 1]]);
    },
    function (c, s) { // hơi trà bám theo chén
      const o = at(1, 63, 152, s);
      for (let i = 0; i < 9; i++) { const k = (s * 0.55 + i / 9) % 1, x = o[0] + Math.sin(k * 6 + i * 2.1) * (3 + k * 8) + (i % 3 - 1) * 6, r = 6 + k * 13; const f = c.createRadialGradient(x, o[1] - 4 - k * 52, 0, x, o[1] - 4 - k * 52, r); f.addColorStop(0, 'rgba(255,255,255,' + 0.5 * env(s) * Math.sin(Math.PI * k) + ')'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(x - r, o[1] - 4 - k * 52 - r, 2 * r, 2 * r); }
      fly(c, s, P.petal, ['#a98be0', '#c7b1f0'], 'rgba(255,255,255,.7)', [[0.3, 2, 158, 52, 146, 132, 0.95, 0.6], [0.8, 1.7, 176, 60, 160, 124, 0.8, -0.7]]);
    },
    function (c, s) { // bụi vàng rơi theo ngòi bút
      const o = at(2, 42, 161, s), dust = [];
      glow(c, o[0], o[1], 13, '255,206,90', 0.3 * env(s));
      for (let i = 0; i < 9; i++) { const b = 0.25 + i * 0.17, q = at(2, 42, 161, b); dust.push([b, 0.95, q[0], q[1], q[0] - 16 + (i * 13) % 30, q[1] - 22 - (i * 7) % 20, 0.5 + (i % 3) * 0.22, 0.3]); }
      fly(c, s, P.star, ['#fff3c0', '#ffd257'], 'rgba(176,112,16,.75)', dust);
    },
    function (c, s) { // cánh hoa tách ra từ cành
      const o = at(3, 74, 126, s);
      glow(c, o[0], o[1], 34, '255,190,210', 0.3 * env(s));
      fly(c, s, P.petal, ['#ffc3d4', '#ff9fbb', '#ffe3ea'], 'rgba(178,72,104,.7)', [[0.25, 1.6, 68, 114, 60, 46, 1.25, 0.8], [0.55, 1.7, 80, 124, 68, 24, 1.05, -0.7], [0.85, 1.6, 66, 130, 18, 112, 1.15, 0.9], [1.1, 1.4, 88, 120, 64, 74, 1, -1], [0.4, 1.8, 72, 138, 30, 124, 0.95, 0.7]]);
    },
    function (c, s) { // tiếng sáo uốn ra từ đầu ống
      [0, 1, 2].forEach(function (i) { const pts = []; for (let k = 0; k <= 26; k++) { const u = k / 26; pts.push([16 + u * 62, 146 - u * 74 + Math.sin(u * 9 - s * 7 + i * 0.5) * (3 + u * 5) + i * 5]); } curve(c, pts, i % 2 ? '#b9e6a8' : '#ffe9a6', 1.7, env(s) * 0.75); });
      notes(c, s, [[0.3, 1.5, 24, 136, 62, 56, 1.5], [0.85, 1.4, 28, 138, 70, 30, 1.25], [1.3, 1.2, 22, 134, 58, 92, 1.35]]);
    },
    function (c, s) { // dây rung, mỗi cú gảy một vòng sóng và một nốt
      const v = pluck(s), hit = BEAT.filter(function (b) { return s >= b; }).pop(), k = hit == null ? 1 : s - hit;
      [0, 1, 2].forEach(function (i) { const pts = []; for (let n = 0; n <= 20; n++) { const u = n / 20, off = (i - 1) * 2 + Math.sin(u * Math.PI) * Math.sin(k * 70 + i) * 2.4 * Math.exp(-k * 5); pts.push([70 + u * 95 + off, 224 - u * 134 + off]); } curve(c, pts, '#fff4c4', 0.9, env(s) * (0.18 + 0.82 * Math.exp(-k * 4))); });
      if (v > 0.05) glow(c, 88, 212, 20, '255,226,140', 0.4 * v);
      BEAT.forEach(function (b, i) { const r = (s - b) / 0.8; if (r > 0 && r < 1) { c.save(); c.globalAlpha = (1 - r) * 0.85; c.strokeStyle = '#ffe9a6'; c.lineWidth = 2.2 * (1 - r) + 0.5; c.beginPath(); c.ellipse(88, 210, 12 + r * 44, 9 + r * 34, -0.9, 0, TAU); c.stroke(); c.restore(); } notes(c, s, [[b, Math.min(1.1, LONG - b), [60, 104, 54, 108][i], [178, 172, 180, 170][i], [24, 146, 30, 134][i], [118, 58, 112, 34][i], 1.3 + i % 2 * 0.25]]); });
    },
    function (c, s) { // hoa văn mặt nạ loé son, đèn lồng ấm lên
      const f = env(s), o = at(6, 56, 118, s);
      glow(c, o[0], o[1], 34, '255,120,60', 0.3 * f * (0.65 + 0.35 * Math.sin(s * 5)));
      [[174, 115, 34], [151, 126, 22], [26, 140, 18]].forEach(function (l, i) { glow(c, l[0], l[1], l[2], '255,176,84', f * (0.42 + 0.16 * Math.sin(s * 6 + i * 2))); });
      fly(c, s, P.star, ['#fff1b8', '#ffc65c'], 'rgba(170,70,20,.7)', [[0.4, 1, 32, 122, 18, 112, 0.85, 0.2], [0.8, 1, 72, 96, 66, 62, 0.7, -0.2], [1.2, 1, 60, 88, 62, 40, 0.95, 0.2]]);
    }
  ];

  /* ---------- diễn ---------- */
  // tranh nguồn: nét mặt đang có, hoặc bốn khung hình thật nếu cô ấy có hk<t>-sheet.jpg (A.SHEET_ART)
  const FRAMES = [0, 1, 2, 3, 2, 1, 0];
  function compose(a, s) {
    const c = a.sctx, W = a.cv.width, H = a.cv.height;
    c.globalAlpha = 1;
    if (a.sheet) {
      const p = clamp(s / LONG) * (FRAMES.length - 1), i = Math.min(FRAMES.length - 2, Math.floor(p)), w = a.sheet.naturalWidth / 2, h = a.sheet.naturalHeight / 2;
      [[FRAMES[i], 1], [FRAMES[i + 1], ease((p - i - 0.25) / 0.5)]].forEach(function (f) { c.globalAlpha = f[1]; c.drawImage(a.sheet, f[0] % 2 * w, (f[0] >> 1) * h, w, h, 0, 0, W, H); });
      return;
    }
    if (a.still) return;
    const smile = a.fav && a.cv.parentNode ? +getComputedStyle(a.cv.parentNode.querySelector('.g-fav')).opacity : 0;
    c.drawImage(a.base, 0, 0, W, H);
    if (smile) { c.globalAlpha = smile; c.drawImage(a.fav, 0, 0, W, H); }
    a.still = !a.fav || smile === 1;
  }
  function frame(a, s) {
    const c = a.ctx, k = a.cv.width / 200;
    compose(a, s);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(a.src, 0, 0);
    if (!a.sheet) {
      const w = GRIP[a.t].map(function (h) { return h[9] === giggle && !a.happy ? 0 : h[9](s); });
      const cells = net(a.t);
      for (let j = 0; j < cells.length; j++) {
        const n = cells[j], m = n[2] / 2 + 0.7;
        let x = 0, y = 0, xx = 1, xy = 0, yx = 0, yy = 1;
        for (let i = 3; i < n.length; i += 7) { const v = w[n[i]]; if (!v) continue; x += n[i + 1] * v; y += n[i + 2] * v; xx += n[i + 3] * v; xy += n[i + 4] * v; yx += n[i + 5] * v; yy += n[i + 6] * v; }
        if (Math.abs(x) + Math.abs(y) < 0.03) continue;
        const X = Math.max(0, n[0] - m), Y = Math.max(0, n[1] - m), R = Math.min(200, n[0] + m), B = Math.min(300, n[1] + m);
        c.setTransform(k * xx, k * xy, k * yx, k * yy, k * (n[0] + x), k * (n[1] + y));
        c.drawImage(a.src, X * k, Y * k, (R - X) * k, (B - Y) * k, X - n[0], Y - n[1], R - X, B - Y);
      }
    }
    c.setTransform(k, 0, 0, k, 0, 0); SHOW[a.t](c, s);
  }
  // cho một thẻ .gcard diễn; loop: diễn lặp lại tới khi thẻ bị gỡ. Trả về màn diễn (để dời sang thẻ mới khi bàn vẽ lại), hoặc null nếu không diễn được
  g.HKLive = {
    // tải sẵn vào kho, gọi một lần lúc mở game
    warm: function () { A.VAL.forEach(function (_, t) { pic('hk' + t); if (A.FAV_ART[t]) pic('hk' + t + '-fav'); if (A.SHEET_ART[t]) pic('hk' + t + '-sheet'); }); },
    play: function (card, loop) {
      const art = card && card.querySelector('.g-art');
      if (!art || Common.fx.calm() || art.querySelector('.g-live')) return null;
      const t = +card.dataset.g, happy = card.classList.contains('charmed'), base = pic('hk' + t), fav = happy && A.FAV_ART[t] ? pic('hk' + t + '-fav') : null;
      if (!base || fav === undefined) return null;
      const cv = document.createElement('canvas'), src = document.createElement('canvas');
      cv.className = 'g-live'; cv.width = src.width = Math.min(600, Math.round(art.clientWidth * Math.min(3, (g.devicePixelRatio || 1) * 1.5))); cv.height = src.height = Math.round(cv.width * 1.5);
      const a = { t: t, cv: cv, src: src, ctx: cv.getContext('2d'), sctx: src.getContext('2d'), base: base, fav: fav, sheet: A.SHEET_ART[t] ? pic('hk' + t + '-sheet') : null, happy: happy, still: false, t0: performance.now(), over: false };
      a.sctx.imageSmoothingQuality = 'high';
      const tick = function () {
        if (a.over || !cv.isConnected) { a.over = true; return; }
        let s = (performance.now() - a.t0) / 1000;
        if (loop) s %= LONG + REST;
        else if (s >= LONG) { a.over = true; cv.remove(); return; }
        frame(a, Math.min(s, LONG)); requestAnimationFrame(tick);
      };
      art.appendChild(cv); frame(a, 0); requestAnimationFrame(tick);
      return a;
    },
    frame: frame
  };
  // ảnh trong kho; chưa tải xong thì undefined
  const store = {};
  function pic(f) { const i = store[f] || (store[f] = Object.assign(new Image(), { src: '../../assets/art/' + f + '.jpg' })); return i.complete && i.naturalWidth ? i : undefined; }
})(window);
