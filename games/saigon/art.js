/* SaiGonMonopoly: hình vẽ. Mặt bàn cờ vẽ một lần lên canvas (dùng chung cho bàn 3D và bàn 2D), sổ đỏ, lá bài, tiền giấy, xúc xắc phẳng.
   Đơn vị bàn: cạnh ô thường = 1, ô góc = 1.5, cả bàn 12 × 12, thêm khung ngoài 0.5 mỗi bên. Gốc toạ độ ở góc trái trên của 40 ô. */
(function (g) {
  'use strict';
  const SG = g.SG,
    T = SG.TILES,
    A = (g.SGArt = {}),
    ART = '../../assets/art/sg-';
  const INK = '#2b1d12',
    CREAM = '#f6efd9',
    LINE = '#6d5539',
    RED = '#a92822';
  A.ART = ART;
  // soi mặt bàn đã vẽ (canvas): độ sáng trung bình và độ lệch ở lòng bản đồ, ở khung tranh của ba ô phố. Nền trơn thì độ lệch gần 0
  A.audit = function (cv) {
    const e = document.createElement('canvas'),
      N = 48;
    e.width = e.height = N;
    const k = e.getContext('2d', { willReadFrequently: true });
    const look = function (x, y, w, h) {
      k.drawImage(cv, x * cv.width, y * cv.height, w * cv.width, h * cv.height, 0, 0, N, N);
      const d = k.getImageData(0, 0, N, N).data;
      let sum = 0,
        sq = 0;
      const rgb = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
        sum += l;
        sq += l * l;
        for (let j = 0; j < 3; j++) rgb[j] += d[i + j] / (N * N);
      }
      const mean = sum / (N * N);
      return { mean: mean, dev: Math.sqrt(Math.max(0, sq / (N * N) - mean * mean)), rgb: rgb.map(Math.round) };
    };
    const center = look(0.35, 0.35, 0.3, 0.3),
      tiles = [1, 16, 39].map(function (i) {
        const c = A.cell(i);
        return Object.assign(
          { i: i },
          look((c.x + c.w * 0.25) / 13, (c.y + c.h * 0.25) / 13, (c.w * 0.5) / 13, (c.h * 0.5) / 13)
        );
      });
    return { center: center, tiles: tiles };
  };
  // cất một nhà mất bao lâu (mili giây), dùng chung cho hai kiểu bàn và phần bụi, tiếng búa. quick: xây nhiều nhà liền nhau
  A.siteMs = function (h, quick) {
    return h === 5 ? 830 : quick ? 420 : 720;
  };

  /* ---------- vị trí ô ---------- */
  A.cell = function (i) {
    if (i === 0) return { x: 10.5, y: 10.5, w: 1.5, h: 1.5, s: 'c' };
    if (i < 10) return { x: 10.5 - i, y: 10.5, w: 1, h: 1.5, s: 'b' };
    if (i === 10) return { x: 0, y: 10.5, w: 1.5, h: 1.5, s: 'c' };
    if (i < 20) return { x: 0, y: 20.5 - i, w: 1.5, h: 1, s: 'l' };
    if (i === 20) return { x: 0, y: 0, w: 1.5, h: 1.5, s: 'c' };
    if (i < 30) return { x: i - 19.5, y: 0, w: 1, h: 1.5, s: 't' };
    if (i === 30) return { x: 10.5, y: 0, w: 1.5, h: 1.5, s: 'c' };
    return { x: 10.5, y: i - 29.5, w: 1.5, h: 1, s: 'r' };
  };
  // màu riêng của bốn ô góc khi rê chuột, bấm hoặc có chuyện xảy ra ở đó: chợ, khám, vườn thú, bốt gác
  A.LIT = { 0: '#f2c651', 10: '#d97c38', 20: '#3fa86a', 30: '#e03c2b' };
  // điểm trong ô i: along = dọc theo cạnh bàn (−0.5…0.5), deep = từ mép trong (0) ra mép ngoài (1.5)
  A.at = function (i, along, deep) {
    const c = A.cell(i),
      mx = c.x + c.w / 2,
      my = c.y + c.h / 2;
    if (c.s === 'b') return { x: mx + along, y: c.y + deep };
    if (c.s === 't') return { x: mx + along, y: c.y + c.h - deep };
    if (c.s === 'l') return { x: c.x + c.w - deep, y: my + along };
    if (c.s === 'r') return { x: c.x + deep, y: my + along };
    const ix = c.x < 5 ? 1 : -1,
      iy = c.y < 5 ? 1 : -1; // ô góc: tính từ góc trong ra
    return { x: mx + ix * (0.5 - deep * 0.55) + along * 0.6, y: my + iy * (0.5 - deep * 0.55) - along * 0.6 * ix * iy };
  };
  // chỗ đứng của quân cờ: k = thứ tự trong ô, n = số quân cùng ô; inJail = trong song sắt
  A.stand = function (i, k, n, inJail) {
    if (i === 10) {
      if (inJail) return { x: 0.82 + (k % 2) * 0.34, y: 10.84 + (k >> 1) * 0.34 };
      return k < 2 ? { x: 0.22, y: 10.95 + k * 0.45 } : { x: 0.5 + (k - 2) * 0.45, y: 11.78 }; // hành lang thăm nuôi
    }
    const c = A.cell(i),
      side = c.s === 'l' || c.s === 'r';
    const slots =
      n < 2
        ? [[0, 1.02]]
        : n === 2
          ? [
              [-0.23, 1.02],
              [0.23, 1.02]
            ]
          : [
              [-0.24, 0.8],
              [0.24, 0.8],
              [-0.24, 1.24],
              [0.24, 1.24]
            ];
    const s = slots[k % 4];
    // ô góc: đứng phía trước công trình
    if (c.s === 'c') return { x: c.x + 0.75 + s[0] * 1.3, y: c.y + 0.56 + s[1] * 0.54 };
    return A.at(i, s[0], side ? 0.42 + s[1] * 0.55 : s[1]);
  };
  // chỗ cất nhà thứ k (0–3) hoặc biệt thự
  A.plot = function (i, k) {
    return k == null ? A.at(i, 0, 0.27) : A.at(i, -0.36 + k * 0.24, 0.24);
  };

  /* ---------- hình nét nhỏ 24 × 24, dùng được cho cả canvas (Path2D) lẫn SVG ---------- */
  const IC = (A.IC = {
    city: 'M3 20.5V10l5-3.5V20.5M8 20.5V4h7v16.5M15 20.5V9.5h6v11M2 20.5h20M10.3 7.5h2.4M10.3 11h2.4M10.3 14.5h2.4M17 13h2M17 16.5h2M5 12v.1M5 15.5v.1',
    boat: 'M2.5 14h19l-2.6 5.2H5.2zM5 13V9h10v4M8 9V5.5h5V9M13 7l6 5',
    train:
      'M4 15.5V8h9v7.5M13 11h6.5v4.5M3 15.5h18M15.5 11V7h2v4M7.5 18.8a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM16.5 18.8a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM6 10h5v3H6z',
    bus: 'M3 6.5h16.5l1.5 5v5H3zM3 11.5h18M8 6.5v5M13.5 6.5v5M7 19.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19.2a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 5h12',
    bulb: 'M12 3a6 6 0 0 0-3.6 10.8c.8.7 1.1 1.4 1.1 2.2h5c0-.8.3-1.5 1.1-2.2A6 6 0 0 0 12 3zM9.8 18.5h4.4M10.5 21h3M10 10l2 2 2-2M12 12v4',
    mail: 'M3 6.5h18v11.5H3zM3 7l9 6.5L21 7M3 18l6.5-6.5M21 18l-6.5-6.5',
    tax: 'M7 3.5h10v17l-2.5-1.6L12 20.5l-2.5-1.6L7 20.5zM9.5 8h5M9.5 11.5h5M9.5 15h3',
    gem: 'M7 5h10l4 5-9 10L3 10zM3 10h18M9.5 10 12 20l2.5-10M9.5 10 12 5l2.5 5',
    house: 'M4 11 12 4.5 20 11M6 9.5V19.5h12V9.5M10 19.5v-5h4v5',
    hotel: 'M4 8.5 12 4l8 4.5M5.5 8.5v11h13v-11M9 12h1.5M13.5 12H15M9 15.5h1.5M13.5 15.5H15M11 19.5v-2h2v2',
    dice: 'M5.5 4.5h13a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1zM8.7 8.7h.01M15.3 8.7h.01M12 12h.01M8.7 15.3h.01M15.3 15.3h.01',
    swap: 'M4 8.5h14M14.5 5 18 8.5 14.5 12M20 15.5H6M9.5 12 6 15.5 9.5 19',
    key: 'M8 14.5a4 4 0 1 1 3.8-5.2H21v3h-2.5v2.5h-3v-2.5h-3.7A4 4 0 0 1 8 14.5zM8 10.5h.01',
    lamp: 'M12 2.5v2M8 6.5c0-1.2 8-1.2 8 0M7 12c0-7.5 10-7.5 10 0s-10 7.5-10 0zM8 17.5h8M12 17.5v4M9.5 6.7c-1.5 3-1.5 8 0 10.7M14.5 6.7c1.5 3 1.5 8 0 10.7',
    home: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3',
    front: 'M6.5 5h11l4 14h-19zM12 5v14M4.6 12h14.8',
    pic: 'M4 6h16v12H4zM4 15l4.5-4 3.5 3 3-2.5 5 4M9 9.5h.01',
    crown: 'M4 18.5h16M4.5 15.5 3 7l5 3.8L12 4.5l4 6.3L21 7l-1.5 8.5z',
    shops:
      'M3.5 20V10h7v10M10.5 20V6.5h10V20M2.5 20h19M3.5 10 7 6.5l3.5 3.5M9.8 6.5 15.5 3l5.7 3.5M5.8 13h2.4M13.2 10h1.6M16.4 10H18M5.8 20v-3.5h2.4V20M13.8 20v-5h3.4v5M12.5 12.5h6',
    cell: 'M4.5 4h15v16h-15zM8 4v5.5M12 4v5M16 4v5.5M8 20v-5.5M12 20v-2.5M16 20v-5.5M9 12.5h6v5H9zM10.3 12.5V11a1.7 1.7 0 0 1 3.4 0v1.5',
    cam: 'M3.5 7.5h4L9 5.5h6l1.5 2h4v11h-17zM12 16.3a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8z'
  });
  A.icon = function (n) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[n] + '"/></svg>';
  };
  const RAIL = { 5: 'boat', 15: 'train', 25: 'bus', 35: 'bus' };
  A.tileIcon = function (i) {
    return T[i].k === 'rr' ? RAIL[i] : i === 12 ? 'bulb' : i === 28 ? 'mail' : i === 4 ? 'tax' : 'gem';
  };
  // tranh phủ kín từng ô: [số tranh, tâm cắt x, y, phóng to]
  const SPOT = {
    1: [16, 0.36, 0.6],
    3: [12, 0.34, 0.6],
    4: [25, 0.5, 0.54],
    5: [2, 0.56, 0.56],
    6: [13, 0.24, 0.55],
    8: [13, 0.78, 0.4, 1.3],
    9: [7, 0.4, 0.3],
    11: [17, 0.35, 0.75],
    12: [11, 0.45, 0.52],
    13: [18, 0.66, 0.62],
    14: [19, 0.6, 0.72],
    15: [10, 0.5, 0.52],
    16: [20, 0.4, 0.62],
    18: [21, 0.5, 0.75],
    19: [15, 0.3, 0.6],
    21: [8, 0.5, 0.45],
    23: [9, 0.2, 0.85, 1.5],
    24: [6, 0.27, 0.5],
    25: [0, 0.48, 0.58],
    26: [22, 0.42, 0.5],
    27: [23, 0.52, 0.5],
    28: [26, 0.5, 0.52],
    29: [9, 0.52, 0.4],
    31: [5, 0.42, 0.5],
    32: [15, 0.85, 0.4, 1.3],
    34: [4, 0.5, 0.55],
    35: [24, 0.5, 0.54],
    37: [14, 0.5, 0.45],
    38: [27, 0.5, 0.5],
    39: [1, 0.55, 0.65]
  };

  /* ---------- mặt bàn cờ trên canvas ---------- */
  function lines(c, text, max) {
    // ngắt tên thành tối đa 2 dòng cân nhau
    const w = text.split(' ');
    if (w.length < 2 || c.measureText(text).width <= max * 0.62) return [text];
    let best = [text],
      bw = 1e9;
    for (let k = 1; k < w.length; k++) {
      const a = w.slice(0, k).join(' '),
        b = w.slice(k).join(' '),
        m = Math.max(c.measureText(a).width, c.measureText(b).width);
      if (m < bw) {
        bw = m;
        best = [a, b];
      }
    }
    return best;
  }
  function fit(c, text, max, size, font, one) {
    // cỡ chữ lớn nhất còn vừa bề ngang
    for (; ; size--) {
      c.font = font.replace('$', size);
      const ls = one ? [text] : lines(c, text, max);
      if (
        size < 6 ||
        ls.every(function (l) {
          return c.measureText(l).width <= max;
        })
      )
        return { size: size, ls: ls };
    }
  }
  // ảnh chưa tải được thì bỏ qua, bàn vẫn vẽ đủ chữ
  const draw = function (c, im) {
    if (im && (im.naturalWidth || im.getContext)) c.drawImage.apply(c, [].slice.call(arguments, 1));
  };
  // vẽ tranh của ô i phủ kín khung x, y, w, h, không méo (như object-fit: cover)
  function cover(c, im, i, x, y, w, h) {
    const S = SPOT[i],
      pic = im.card[S[0]];
    if (!pic) return;
    const iw = pic.naturalWidth || pic.width,
      ih = pic.naturalHeight || pic.height,
      k = Math.min(iw / w, ih / h) / (S[3] || 1),
      from = function (mid, all, part) {
        return Math.max(0, Math.min(all - part, mid * all - part / 2));
      };
    draw(c, pic, from(S[1], iw, w * k), from(S[2], ih, h * k), w * k, h * k, x, y, w, h);
  }
  // dải giấy kem mờ dần từ y0 tới y1 trên nền tranh cho chữ dễ đọc
  function mist(c, x, w, y0, y1) {
    const q = c.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, 'rgba(247,239,218,.9)');
    q.addColorStop(0.45, 'rgba(247,239,218,.62)');
    q.addColorStop(1, 'rgba(247,239,218,0)');
    c.fillStyle = q;
    c.fillRect(x, Math.min(y0, y1), w, Math.abs(y1 - y0));
  }
  // chữ có viền sáng (trên nền tranh giấy kem) hoặc viền nâu đậm (trên nền áp phích tối)
  function halo(c, s, x, y, size, dark) {
    c.lineJoin = 'round';
    c.strokeStyle = dark ? 'rgba(34,14,6,.92)' : 'rgba(250,243,224,.92)';
    c.lineWidth = size * (dark ? 0.28 : 0.26);
    c.strokeText(s, x, y);
    c.fillText(s, x, y);
  }
  function icon(c, n, x, y, s, color, w) {
    c.save();
    c.translate(x - s / 2, y - s / 2);
    c.scale(s / 24, s / 24);
    c.strokeStyle = color;
    c.lineWidth = w || 1.6;
    c.lineCap = c.lineJoin = 'round';
    c.stroke(new Path2D(IC[n]));
    c.restore();
  }
  // dải kỷ hà chữ Vạn chạy ngang từ x0 tới x1, cao h
  function key(c, x0, x1, y, h, color) {
    const n = Math.max(1, Math.round((x1 - x0) / (h * 1.25))),
      p = (x1 - x0) / n;
    c.strokeStyle = color;
    c.lineWidth = Math.max(1.2, h * 0.11);
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const x = x0 + k * p,
        a = p / 5,
        b = h / 4;
      [
        [0, 4],
        [0, 0],
        [4, 0],
        [4, 3],
        [2, 3],
        [2, 2]
      ].forEach(function (q, j) {
        c[j ? 'lineTo' : 'moveTo'](x + q[0] * a, y + q[1] * b);
      });
      c.moveTo(x, y + h);
      c.lineTo(x + p, y + h);
    }
    c.stroke();
  }
  function rays(c, x, y, w, h, a, b, n) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = a;
    c.fillRect(x, y, w, h);
    c.fillStyle = b;
    const cx = x + w / 2,
      cy = y + h / 2,
      R = w + h;
    for (let k = 0; k < n; k++) {
      const t = (k * 2 * Math.PI) / n,
        u = t + Math.PI / n;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + R * Math.cos(t), cy + R * Math.sin(t));
      c.lineTo(cx + R * Math.cos(u), cy + R * Math.sin(u));
      c.fill();
    }
    c.restore();
  }
  A.rays = rays;

  /* im: { map, card: [8 ảnh], corner: [4 ảnh], deep: true nếu là mặt bàn 3D, có công trình đứng trên bốn góc }; u: số điểm ảnh cho một đơn vị */
  /* ---------- nền phòng: gỗ sồi, khung sơn xanh, đồng chạm, vẽ bằng canvas để dùng chung cho bàn 3D và bàn phẳng ---------- */
  const noise = function (seed) {
    let s = seed;
    return function () {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  };
  const sheet = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  // mặt bàn gỗ sồi: sáu tấm ván ghép, vân chạy ngang; ghép cạnh nhau thành mặt bàn liền
  A.oak = function (n) {
    const c = sheet(n, n),
      k = c.getContext('2d'),
      r = noise(41),
      h = n / 6;
    for (let i = 0; i < 6; i++) {
      const base = ['#c98f52', '#c18648', '#d09a5c', '#bd8245', '#cb9356', '#c48a4d'][i];
      k.save();
      k.beginPath();
      k.rect(0, i * h, n, h);
      k.clip();
      k.fillStyle = base;
      k.fillRect(0, i * h, n, h);
      for (let j = 0; j < 90; j++) {
        const y = i * h + r() * h,
          p = r() * 6.28,
          a = 1 + r() * 5;
        k.globalAlpha = 0.06 + r() * 0.17;
        k.strokeStyle = r() < 0.72 ? '#7d4a1f' : '#f3cd97';
        k.lineWidth = (0.6 + r() * 2.4) * (n / 1024);
        k.beginPath();
        for (let x = 0; x <= n; x += n / 32) k.lineTo(x, y + Math.sin((x / n) * 6.2832 + p) * a);
        k.stroke();
      }
      // vài mắt gỗ hình bầu dục
      for (let j = 0; j < 2; j++) {
        const x = (0.12 + r() * 0.76) * n,
          y = i * h + (0.3 + r() * 0.4) * h;
        for (let e = 1; e < 6; e++) {
          k.globalAlpha = 0.16;
          k.strokeStyle = '#6d3d17';
          k.beginPath();
          k.ellipse(x, y, e * n * 0.018, e * n * 0.0035, 0, 0, 7);
          k.stroke();
        }
      }
      k.globalAlpha = 0.5;
      k.fillStyle = '#5b3212';
      k.fillRect(0, (i + 1) * h - n / 512, n, n / 512);
      k.restore();
    }
    return c;
  };
  // gỗ sơn xanh ngọc đã cũ: thớ dọc, vết xước; edges: vị trí (0–1) những gờ cạnh bị mòn lộ gỗ
  A.teal = function (w, h, edges) {
    const c = sheet(w, h),
      k = c.getContext('2d'),
      r = noise(1970);
    k.fillStyle = '#2d686d';
    k.fillRect(0, 0, w, h);
    for (let i = 0; i < h * 1.1; i++) {
      const y = r() * h,
        p = r() * 6.28;
      k.globalAlpha = 0.05 + r() * 0.15;
      k.strokeStyle = r() < 0.6 ? '#17454b' : '#4f9094';
      k.lineWidth = 0.6 + r() * 1.9;
      k.beginPath();
      for (let x = 0; x <= w; x += w / 24) k.lineTo(x, y + Math.sin((x / w) * 6.2832 + p) * 1.6);
      k.stroke();
    }
    (edges || []).forEach(function (e) {
      k.globalAlpha = 0.5;
      k.fillStyle = '#8cc4ba';
      k.fillRect(0, e * h - 0.9, w, 1.8);
      for (let i = 0; i < 34; i++) {
        k.globalAlpha = 0.35 + r() * 0.5;
        k.fillStyle = r() < 0.6 ? '#c9a878' : '#a9d3c8';
        k.fillRect(r() * w, e * h - 1.2 - r(), 3 + r() * 26, 1.3 + r() * 1.6);
      }
    });
    k.globalAlpha = 1;
    return c;
  };
  // hoa văn chạm trên nẹp đồng: những vòng xoắn nối nhau, tối ở rãnh và sáng ở gờ
  function scroll(k, pts, s) {
    [
      ['rgba(46,28,8,.85)', 0.022, 0.012],
      ['#cdac6c', 0.012, 0]
    ].forEach(function (e) {
      k.strokeStyle = e[0];
      k.lineWidth = s * e[1];
      k.lineCap = 'round';
      pts.forEach(function (p) {
        k.beginPath();
        for (let i = 0; i <= 26; i++) {
          const a = p[3] + p[4] * i * 0.33,
            q = p[2] * s * (1 - i / 30);
          k.lineTo(p[0] * s + Math.cos(a) * q + e[2] * s, p[1] * s + Math.sin(a) * q + e[2] * s);
        }
        k.stroke();
      });
    });
  }
  /* nẹp đồng góc bàn, nền trong suốt. Ba phần tư trên: tấm chữ L nhìn từ trên (góc ngoài ở trên bên trái).
     Một phần tư dưới: tấm ốp mặt đứng (góc ở bên trái). */
  A.brass = function (n) {
    const c = sheet(n, n),
      k = c.getContext('2d'),
      H3 = n * 0.75;
    const metal = function (x, y, w, h) {
      const q = k.createLinearGradient(x, y, x + w, y + h);
      ['#7f6233', '#ab8a52', '#664b22', '#94733f', '#5a411d'].forEach(function (col, i) {
        q.addColorStop(i / 4, col);
      });
      return q;
    };
    const finish = function () {
      k.strokeStyle = '#4f3714';
      k.lineWidth = n * 0.012;
      k.stroke();
    };
    k.save();
    k.scale(1, H3 / n);
    // chữ L, đầu mút cong hoa văn, góc trong vuốt tròn
    k.beginPath();
    k.moveTo(0, 0);
    k.lineTo(n * 0.86, 0);
    k.quadraticCurveTo(n * 0.99, n * 0.05, n * 0.95, n * 0.16);
    k.quadraticCurveTo(n * 0.86, n * 0.14, n * 0.84, n * 0.24);
    k.quadraticCurveTo(n * 0.74, n * 0.23, n * 0.7, n * 0.36);
    k.quadraticCurveTo(n * 0.58, n * 0.31, n * 0.52, n * 0.4);
    k.quadraticCurveTo(n * 0.42, n * 0.42, n * 0.4, n * 0.52);
    k.quadraticCurveTo(n * 0.31, n * 0.58, n * 0.36, n * 0.7);
    k.quadraticCurveTo(n * 0.23, n * 0.74, n * 0.24, n * 0.84);
    k.quadraticCurveTo(n * 0.14, n * 0.86, n * 0.16, n * 0.95);
    k.quadraticCurveTo(n * 0.05, n * 0.99, 0, n * 0.86);
    k.closePath();
    k.fillStyle = metal(0, 0, n * 0.8, n * 0.8);
    k.fill();
    finish();
    scroll(
      k,
      [
        [0.17, 0.17, 0.1, 0.6, 1],
        [0.36, 0.13, 0.085, 3.4, -1],
        [0.13, 0.36, 0.085, 4.4, 1],
        [0.55, 0.13, 0.075, 0.2, 1],
        [0.13, 0.55, 0.075, 1.4, -1],
        [0.73, 0.1, 0.06, 3, -1],
        [0.1, 0.73, 0.06, 4.6, 1],
        [0.34, 0.33, 0.075, 0.8, 1],
        [0.51, 0.28, 0.05, 2, -1],
        [0.28, 0.51, 0.05, 5.8, 1]
      ],
      n
    );
    k.restore();
    // tấm ốp bên
    k.save();
    k.translate(0, H3 + n * 0.01);
    const h = n * 0.24;
    k.beginPath();
    k.moveTo(0, 0);
    k.lineTo(n * 0.94, 0);
    k.quadraticCurveTo(n * 0.8, h * 0.2, n * 0.84, h * 0.42);
    k.quadraticCurveTo(n * 0.6, h * 0.36, n * 0.62, h * 0.74);
    k.quadraticCurveTo(n * 0.42, h * 0.66, n * 0.36, h);
    k.lineTo(0, h);
    k.closePath();
    k.fillStyle = metal(0, 0, n * 0.9, h);
    k.fill();
    finish();
    scroll(
      k,
      [
        [0.11, 0.11, 0.085, 0.4, 1],
        [0.29, 0.09, 0.07, 3.3, -1],
        [0.46, 0.08, 0.06, 0.2, 1],
        [0.62, 0.06, 0.045, 3, -1],
        [0.27, 0.19, 0.04, 1, 1]
      ],
      n
    );
    k.restore();
    return c;
  };
  // khung gỗ sơn xanh ghép chéo góc, nẹp đồng cho bàn phẳng; e là bề rộng thanh khung
  A.frame = function (n, e) {
    const c = sheet(n, n),
      k = c.getContext('2d'),
      wood = A.teal(n, e, [0.12, 0.78]),
      gold = A.brass(256);
    for (let i = 0; i < 4; i++) {
      k.save();
      k.translate(n / 2, n / 2);
      k.rotate((i * Math.PI) / 2);
      k.translate(-n / 2, -n / 2);
      k.beginPath();
      k.moveTo(0, 0);
      k.lineTo(n, 0);
      k.lineTo(n - e, e);
      k.lineTo(e, e);
      k.closePath();
      k.clip();
      k.drawImage(wood, 0, 0);
      k.fillStyle = ['rgba(255,226,170,.16)', 'rgba(30,12,2,.12)', 'rgba(30,12,2,.26)', 'rgba(255,226,170,.06)'][i];
      k.fillRect(0, 0, n, e);
      k.fillStyle = 'rgba(255,228,176,.35)';
      k.fillRect(0, e * 0.1, n, e * 0.05);
      k.fillStyle = 'rgba(30,12,2,.45)';
      k.fillRect(0, e * 0.8, n, e * 0.2);
      k.restore();
    }
    for (let i = 0; i < 4; i++) {
      k.save();
      k.translate(n / 2, n / 2);
      k.rotate((i * Math.PI) / 2);
      k.beginPath();
      k.rect(-n / 2, -n / 2, n, e);
      k.rect(-n / 2, -n / 2, e, n);
      k.clip();
      k.drawImage(gold, 0, 0, 256, 192, -n / 2, -n / 2, e * 3.4, e * 3.4);
      k.restore();
    }
    return c;
  };

  A.board = function (im, u) {
    const cv = document.createElement('canvas'),
      N = 13 * u,
      c = cv.getContext('2d');
    cv.width = cv.height = N;
    // vành gỗ sơn xanh quanh các ô, thớ gỗ chạy dọc từng cạnh
    const edge = A.teal(N, Math.round(u / 2), [0.1, 0.94]);
    for (let k = 0; k < 4; k++) {
      c.save();
      c.translate(N / 2, N / 2);
      c.rotate((k * Math.PI) / 2);
      c.translate(-N / 2, -N / 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(N, 0);
      c.lineTo(N - u / 2, u / 2);
      c.lineTo(u / 2, u / 2);
      c.clip();
      c.drawImage(edge, 0, 0);
      c.restore();
    }
    c.translate(u / 2, u / 2);
    c.fillStyle = '#f2e7ce';
    c.fillRect(1.5 * u, 1.5 * u, 9 * u, 9 * u);
    draw(c, im.map, 1.5 * u, 1.5 * u, 9 * u, 9 * u);
    c.strokeStyle = 'rgba(43,29,18,.45)';
    c.lineWidth = u * 0.03;
    c.strokeRect(1.66 * u, 1.66 * u, 8.68 * u, 8.68 * u);
    c.strokeStyle = RED;
    c.lineWidth = u * 0.13;
    c.strokeRect(1.57 * u, 1.57 * u, 8.86 * u, 8.86 * u);
    for (let i = 0; i < 40; i++) tile(c, i, im, u);
    if (im.deep) sink(c, u);
    return cv;
  };
  // bàn 3D: tối dần ở chân khung gỗ và hai bên gờ đỏ, nhìn ra mặt ô nằm lõm xuống
  function sink(c, u) {
    const side = function (at, w, dark, from, to) {
      for (let k = 0; k < 4; k++) {
        c.save();
        c.translate(6 * u, 6 * u);
        c.rotate((k * Math.PI) / 2);
        const q = c.createLinearGradient(0, at * u, 0, (at + w) * u);
        q.addColorStop(0, 'rgba(56,28,10,' + dark + ')');
        q.addColorStop(0.4, 'rgba(56,28,10,' + dark * 0.4 + ')');
        q.addColorStop(1, 'rgba(56,28,10,0)');
        c.fillStyle = q;
        c.beginPath();
        c.moveTo(-from * u, at * u);
        c.lineTo(from * u, at * u);
        c.lineTo(to * u, (at + w) * u);
        c.lineTo(-to * u, (at + w) * u);
        c.fill();
        c.restore();
      }
    };
    side(-6, 0.4, 0.32, 6, 5.6);
    side(-4.37, 0.4, 0.3, 4.37, 3.97);
    side(-4.5, -0.16, 0.26, 4.5, 4.66);
  }
  function tile(c, i, im, u) {
    const t = T[i],
      b = A.cell(i),
      x = b.x * u,
      y = b.y * u,
      w = b.w * u,
      h = b.h * u,
      side = b.s === 'l' || b.s === 'r';
    c.save();
    c.fillStyle = CREAM;
    c.fillRect(x, y, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = INK;
    if (b.s === 'c') corner(c, i, im, u, x, y, w, h);
    else {
      const bd = 0.36 * u; // dải màu cụm ở mép trong
      let ax = x,
        ay = y,
        aw = w,
        ah = h;
      if (t.k === 'st') {
        const G = SG.GROUPS[t.g],
          bx = b.s === 'l' ? x + w - bd : x,
          by = b.s === 't' ? y + h - bd : y,
          bw = side ? bd : w,
          bh = side ? h : bd;
        c.fillStyle = G.a;
        c.fillRect(bx, by, bw, bh);
        c.strokeStyle = LINE;
        c.lineWidth = u * 0.012;
        c.strokeRect(bx, by, bw, bh);
        if (side) {
          aw -= bd;
          if (b.s === 'r') ax += bd;
        } else {
          ah -= bd;
          if (b.s === 'b') ay += bd;
        }
      }
      const cx = ax + aw / 2,
        font = '700 $px Rokkitt, serif';
      if (t.k === 'c' || t.k === 'x') cardTile(c, t, im, u, ax, ay, aw, ah, side);
      else {
        const f = fit(c, t.name, aw - u * 0.1, Math.round(u * 0.215), font),
          lh = f.size * 0.92,
          top = ay + u * 0.07 + lh / 2;
        const price = t.price || t.amt,
          pf = Math.round(u * 0.185),
          foot = ay + ah - u * 0.13,
          y1 = top + (f.ls.length - 0.45) * lh,
          rich = i === 38; // Thuế Xa Xỉ Phẩm nền nhung đỏ thẫm
        if (SPOT[i]) {
          cover(c, im, i, ax, ay, aw, ah);
          if (!rich) {
            mist(c, ax, aw, ay, Math.max(ay + ah * 0.3, y1 + u * 0.05));
            mist(c, ax, aw, ay + ah, ay + ah * 0.74);
          }
        } else age(c, x, y, w, h);
        c.fillStyle = rich ? '#fff3cf' : INK;
        c.font = font.replace('$', f.size);
        f.ls.forEach(function (l, k) {
          halo(c, l, cx, top + k * lh, f.size, rich);
        });
        c.font = '700 ' + pf + 'px Rokkitt, serif';
        c.fillStyle = rich ? '#ffe082' : t.k === 'tax' ? RED : '#6e2316';
        halo(c, SG.fmt(price), cx, foot, pf, rich);
      }
    }
    c.strokeStyle = LINE;
    c.lineWidth = u * 0.024;
    c.strokeRect(x, y, w, h);
    c.restore();
  }
  // giấy cũ: ngả vàng dần ra mép ô
  function age(c, x, y, w, h) {
    const q = c.createRadialGradient(x + w / 2, y + h / 2, w * 0.2, x + w / 2, y + h / 2, h * 0.75);
    q.addColorStop(0, 'rgba(170,118,56,0)');
    q.addColorStop(1, 'rgba(170,118,56,.3)');
    c.fillStyle = q;
    c.fillRect(x, y, w, h);
  }
  // ô rút thẻ: tranh áp phích phủ kín ô (Cơ Hội xanh ngọc viền đồng / Xổ Số tia đỏ xanh lồng cầu), chữ kem viền nâu đậm ở trên
  function cardTile(c, t, im, u, x, y, w, h, side) {
    const lotto = t.k === 'x',
      pic = im.card[lotto ? 29 : 28],
      cx = x + w / 2,
      f = fit(c, t.name, w - u * 0.1, Math.round(u * 0.215), '700 $px Rokkitt, serif'),
      top = y + u * 0.075 + f.size * 0.46;
    if (pic && (pic.naturalWidth || pic.getContext)) {
      const iw = pic.naturalWidth || pic.width,
        ih = pic.naturalHeight || pic.height,
        k = Math.min(iw / w, ih / h);
      draw(c, pic, (iw - w * k) / 2, (ih - h * k) / 2, w * k, h * k, x, y, w, h);
    } else {
      const y0 = top + f.ls.length * f.size * 0.92 - f.size * 0.4,
        cy = (y0 + y + h) / 2,
        s = Math.min(y + h - y0 - u * 0.1, u * (side ? 0.62 : 0.86));
      age(c, x, y, w, h);
      if (lotto) chest(c, cx, cy, s * 0.82);
      else ask(c, cx, cy, s);
    }
    const hasArt = !!(pic && (pic.naturalWidth || pic.getContext));
    c.fillStyle = hasArt ? '#fff4d4' : INK;
    c.font = '700 ' + f.size + 'px Rokkitt, serif';
    f.ls.forEach(function (l, k) {
      if (hasArt) halo(c, l, cx, top + k * f.size * 0.92, f.size, true);
      else c.fillText(l, cx, top + k * f.size * 0.92);
    });
  }
  // dấu ? cam vẽ bằng nét cọ to, có chấm tròn
  function ask(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    [
      ['#8d3f12', 0.19],
      ['#dd6f24', 0.145]
    ].forEach(function (e) {
      c.strokeStyle = c.fillStyle = e[0];
      c.lineWidth = e[1];
      c.beginPath();
      c.moveTo(-0.2, -0.2);
      c.bezierCurveTo(-0.2, -0.47, 0.23, -0.47, 0.22, -0.18);
      c.bezierCurveTo(0.21, 0.0, 0.0, 0.0, 0.0, 0.18);
      c.stroke();
      c.beginPath();
      c.arc(0, 0.38, e[1] * 0.56, 0, 7);
      c.fill();
    });
    c.restore();
  }
  // rương xổ số xanh dương mở nắp, bên trong có tiền
  function chest(c, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.lineJoin = 'round';
    c.lineWidth = 0.035;
    c.strokeStyle = '#1d3f5c';
    const poly = function (fill, p) {
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.stroke();
    };
    poly('#3f86b8', [-0.36, -0.06, -0.24, -0.4, 0.46, -0.4, 0.38, -0.06]);
    poly('#8fc0de', [-0.27, -0.12, -0.18, -0.33, 0.37, -0.33, 0.31, -0.12]);
    poly('#f0dfae', [-0.3, 0.02, -0.12, -0.16, 0.06, 0.0]);
    poly('#e3b34c', [-0.06, 0.02, 0.12, -0.19, 0.28, 0.0]);
    poly('#5a9fcc', [-0.48, 0.02, 0.32, 0.02, 0.32, 0.4, -0.48, 0.4]);
    poly('#34729f', [0.32, 0.02, 0.46, -0.08, 0.46, 0.28, 0.32, 0.4]);
    poly('#8fc0de', [-0.48, 0.02, 0.32, 0.02, 0.32, 0.1, -0.48, 0.1]);
    poly('#e3b34c', [-0.15, 0.06, -0.01, 0.06, -0.01, 0.23, -0.15, 0.23]);
    c.restore();
  }
  // mặt trên chồng bài: viền giấy trắng bo góc, tranh pic phủ kín bên trong, tên bộ bài ở khoảng trống phía trên.
  // Không có tranh thì tự vẽ: ruột xanh (Cơ Hội) hoặc tia đỏ xanh (Xổ Số), bầu dục đỏ ở giữa
  A.deckTop = function (kind, pic) {
    const c = sheet(600, 424),
      k = c.getContext('2d'),
      card = function (e, r) {
        k.beginPath();
        k.roundRect(e, e, 600 - e * 2, 424 - e * 2, r);
      };
    card(0, 52);
    k.fillStyle = '#fffdf6';
    k.fill();
    if (pic && pic.naturalWidth) {
      const lotto = kind === 'x',
        s = lotto ? tr('XỔ SỐ<br>KIẾN THIẾT').replace('<br>', ' ') : tr('CƠ HỘI'),
        y = lotto ? 82 : 86;
      k.save();
      card(13, 40);
      k.clip();
      draw(k, pic, 0, 0, pic.naturalWidth, pic.naturalHeight, 13, 13, 574, 398);
      k.restore();
      card(13, 40);
      k.strokeStyle = '#7d5a26';
      k.lineWidth = 2;
      k.stroke();
      k.font = '900 ' + (lotto ? 44 : 56) + 'px "Be Vietnam Pro", sans-serif';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      if (lotto) {
        // dải băng đỏ son viền vàng
        const w = k.measureText(s).width / 2 + 26;
        k.beginPath();
        k.roundRect(300 - w, y - 34, w * 2, 64, 12);
        k.fillStyle = '#a92822';
        k.fill();
        k.strokeStyle = '#f2d58a';
        k.lineWidth = 4;
        k.stroke();
      }
      k.fillStyle = '#fff3cf';
      halo(k, s, 300, y, lotto ? 30 : 56, true);
      return c;
    }
    k.save();
    card(34, 30);
    k.clip();
    if (kind === 'c') {
      k.fillStyle = '#2c6b58';
      k.fillRect(0, 0, 600, 424);
    } else rays(k, 0, 0, 600, 424, '#c8402c', '#2a6f78', 26);
    k.restore();
    card(34, 30);
    k.strokeStyle = kind === 'c' ? '#1c4a3c' : '#8a2418';
    k.lineWidth = 5;
    k.stroke();
    if (kind === 'c') {
      card(50, 20);
      k.strokeStyle = 'rgba(240,226,184,.6)';
      k.lineWidth = 3;
      k.stroke();
    }
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    const oval = function (y, a, b) {
      k.beginPath();
      k.ellipse(300, y, a, b, 0, 0, 7);
      k.fillStyle = '#b52f22';
      k.fill();
      k.strokeStyle = '#f3e2b4';
      k.lineWidth = 6;
      k.stroke();
    };
    const say = function (s, x, y, size) {
      k.font = '900 ' + size + 'px "Be Vietnam Pro", sans-serif';
      k.lineJoin = 'round';
      k.strokeStyle = 'rgba(40,10,4,.55)';
      k.lineWidth = size * 0.14;
      k.strokeText(s, x, y, 400);
      k.fillStyle = '#fbeec6';
      k.fillText(s, x, y, 400);
    };
    if (kind === 'c') {
      say(tr('CƠ HỘI'), 300, 116, 78);
      oval(262, 112, 78);
      say('?', 300, 268, 128);
    } else {
      oval(212, 218, 122);
      const two = tr('XỔ SỐ<br>KIẾN THIẾT').split('<br>');
      say(two[0], 300, 170, 78);
      say(two[1], 300, 256, 56);
    }
    return c;
  };
  // tranh vuông của ô góc phủ kín khung; zoom: phóng to để bỏ viền giấy trắng quanh tranh, my: lấy quanh độ cao nào của tranh
  function spread(c, pic, zoom, my, x, y, w, h) {
    if (!pic) return;
    const n = pic.naturalWidth || pic.width,
      p = n / zoom;
    draw(c, pic, (n - p) / 2, Math.max(0, Math.min(n - p, my * n - p / 2)), p, p, x, y, w, h);
  }
  // nền sân dưới chân công trình 3D: n cạnh (0 là hình tròn)
  function yard(c, x, y, r, n, fill, line, lw) {
    c.beginPath();
    if (!n) c.arc(x, y, r, 0, Math.PI * 2);
    for (let k = 0; k < n; k++)
      c.lineTo(x + r * Math.cos(((k + 0.5) * 2 * Math.PI) / n), y + r * Math.sin(((k + 0.5) * 2 * Math.PI) / n));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = line;
    c.lineWidth = lw;
    c.stroke();
  }
  // vỉa hè gạch bông Sài Gòn cũ
  function pave(c, x, y, w, h, u) {
    const s = u * 0.15,
      r = noise(77);
    c.fillStyle = '#ecdfbd';
    c.fillRect(x, y, w, h);
    for (let a = 0; a * s < h; a++)
      for (let b = 0; b * s < w; b++) {
        c.fillStyle =
          (a + b) % 2 ? 'rgba(122,142,104,' + (0.16 + r() * 0.12) + ')' : 'rgba(196,158,104,' + r() * 0.16 + ')';
        c.fillRect(x + b * s, y + a * s, s, s);
      }
    c.strokeStyle = 'rgba(104,80,44,.2)';
    c.lineWidth = Math.max(0.6, u * 0.008);
    c.beginPath();
    for (let k = 0; k * s <= Math.max(w, h); k++) {
      c.moveTo(x + k * s, y);
      c.lineTo(x + k * s, y + h);
      c.moveTo(x, y + k * s);
      c.lineTo(x + w, y + k * s);
    }
    c.stroke();
  }
  // khung vạch chéo đỏ kem như rào chắn cảnh sát, dày t
  function hazard(c, x, y, w, h, t) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.rect(x + t, y + t, w - 2 * t, h - 2 * t);
    c.clip('evenodd');
    c.fillStyle = '#fbf0d6';
    c.fillRect(x, y, w, h);
    c.strokeStyle = '#c23a2a';
    c.lineWidth = t * 1.05;
    c.beginPath();
    for (let k = -h; k < w; k += t * 3) {
      c.moveTo(x + k, y + h);
      c.lineTo(x + k + h, y);
    }
    c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(96,32,20,.55)';
    c.lineWidth = Math.max(0.8, t * 0.12);
    c.strokeRect(x + t, y + t, w - 2 * t, h - 2 * t);
  }
  /* Bốn ô góc: tranh phủ kín ô như các ô phố. Bàn 3D (im.deep) có công trình đứng trên tranh,
     nên tranh nhạt bớt và có sân lát dưới chân công trình; toạ độ công trình lấy theo CORNER trong board3d.js */
  function corner(c, i, im, u, x, y, w, h) {
    const font = '700 $px Rokkitt, serif',
      pic = im.corner[i / 10],
      deep = im.deep,
      cell = A.cell(i),
      bx = function (v) {
        return x + (v - cell.x) * u;
      },
      by = function (v) {
        return y + (v - cell.y) * u;
      },
      label = function (s, cx, cy, size, max, color) {
        const f = fit(c, s, max, size, font, true);
        c.fillStyle = color || INK;
        halo(c, s, cx, cy, f.size);
      },
      art = function (alpha, zoom, my, ax, ay, aw, ah) {
        c.globalAlpha = alpha;
        spread(c, pic, zoom, my, ax, ay, aw, ah);
        c.globalAlpha = 1;
      };
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    if (i === 10) {
      // trong song sắt (tạm giam) ở góc trong, vỉa hè thăm nuôi bọc ngoài
      const jx = x + w * 0.3,
        jw = w * 0.7,
        jh = h * 0.7,
        e = u * 0.045;
      pave(c, x, y, w, h, u);
      c.strokeStyle = '#1e6f73';
      c.lineWidth = u * 0.022;
      c.beginPath();
      c.moveTo(x + e, y);
      c.lineTo(x + e, y + h - e);
      c.lineTo(x + w, y + h - e);
      c.stroke();
      c.fillStyle = '#e2c795';
      c.fillRect(jx, y, jw, jh);
      art(deep ? 0.72 : 0.9, 1.24, 0.53, jx, y, jw, jh);
      if (deep) {
        yard(c, bx(0.975), by(11.025), u * 0.47, 8, 'rgba(226,204,166,.62)', 'rgba(110,78,44,.5)', u * 0.022);
        yard(c, bx(0.975), by(11.025), u * 0.39, 8, 'rgba(206,178,132,.3)', 'rgba(110,78,44,.3)', u * 0.012);
      }
      c.strokeStyle = 'rgba(43,29,18,' + (deep ? 0.34 : 0.5) + ')';
      c.lineWidth = u * 0.024;
      c.beginPath();
      for (let k = 1; k < 7; k++) {
        c.moveTo(jx + (jw * k) / 7, y);
        c.lineTo(jx + (jw * k) / 7, y + jh);
      }
      c.stroke();
      mist(c, jx, jw, y + jh, y + jh * 0.66);
      c.strokeStyle = RED;
      c.lineWidth = u * 0.045;
      c.strokeRect(jx, y, jw, jh);
      label(tr('Tạm giam'), jx + jw / 2, y + jh * 0.895, Math.round(u * 0.2), jw * 0.86, RED);
      label(tr('Khám Chí Hòa'), x + w * 0.54, y + h * 0.79, Math.round(u * 0.2), w * 0.86);
      label(tr('thăm nuôi'), x + w * 0.54, y + h * 0.905, Math.round(u * 0.175), w * 0.8, '#1a5c60');
      c.restore();
      return;
    }
    if (i === 20) {
      if (deep)
        art(0.95, 1.42, 0.68, x, y, w, h); // cổng 3D đứng ở nửa trên: lấy hồ sen phía trước cổng
      else art(1, 1.2, 0.54, x, y, w, h);
      if (deep) {
        const gx = bx(0.76),
          gy = by(0.52),
          q = c.createRadialGradient(gx, gy, 0, gx, gy, u * 0.72);
        q.addColorStop(0, 'rgba(255,238,184,.5)');
        q.addColorStop(1, 'rgba(255,238,184,0)');
        c.fillStyle = q;
        c.fillRect(x, y, w, h);
      }
    }
    if (i === 30) {
      art(deep ? 0.8 : 1, 1.3, 0.52, x, y, w, h);
      if (deep) {
        yard(c, bx(11.25), by(0.55), u * 0.47, 0, 'rgba(188,184,172,.6)', 'rgba(251,240,214,.95)', u * 0.03);
        yard(c, bx(11.25), by(0.55), u * 0.395, 0, 'rgba(150,146,136,.28)', 'rgba(110,100,84,.4)', u * 0.012);
      }
    }
    if (i === 0) {
      if (deep) art(0.6, 1.12, 0.6, x, y, w, h);
      else art(1, 1.06, 0.55, x, y + h * 0.13, w, h); // chừa phía trên cho mũi tên và số tiền
      if (deep)
        [0.86, 0.74].forEach(function (r, k) {
          yard(
            c,
            bx(11.34),
            by(10.88),
            u * r,
            0,
            k ? 'rgba(222,200,158,.34)' : 'rgba(236,220,184,.4)',
            'rgba(140,104,60,.32)',
            u * 0.016
          );
        });
      else mist(c, x, w, y, y + h * 0.4);
    }
    mist(c, x, w, y + h, y + h * (i ? 0.7 : 0.6));
    if (i === 30) hazard(c, x, y, w, h, u * 0.075);
    label(
      T[i].name,
      x + w / 2,
      y + h * (deep && !i ? 0.845 : 0.875),
      Math.round(u * (i === 30 ? 0.25 : 0.21)),
      w * (i === 30 ? 0.86 : 0.93),
      i === 30 ? '#a92822' : INK
    );
    if (i === 0) {
      const ay = y + h * (deep ? 0.955 : 0.1); // bàn 3D có mô hình chợ ở nửa trên ô
      if (deep) label(tr('ĐI'), x + w * 0.17, y + h * 0.68, Math.round(u * 0.36), w * 0.4);
      const line = function (color, lw) {
        c.strokeStyle = c.fillStyle = color;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + w * (deep ? 0.5 : 0.88), ay);
        c.lineTo(x + w * 0.2, ay);
        c.moveTo(x + w * 0.1, ay);
        c.lineTo(x + w * 0.22, ay - u * 0.07);
        c.lineTo(x + w * 0.22, ay + u * 0.07);
        c.closePath();
        c.stroke();
        c.fill();
      };
      c.lineJoin = 'round';
      line('rgba(250,243,224,.92)', u * 0.1);
      line(RED, u * 0.045);
      label(
        '+' + SG.fmt(SG.SALARY),
        x + w * (deep ? 0.75 : 0.72),
        deep ? ay : ay + u * 0.19,
        Math.round(u * (deep ? 0.18 : 0.21)),
        w * 0.44,
        RED
      );
    }
    c.restore();
  }

  /* ---------- xúc xắc: 6 mặt vẽ canvas cho 3D, SVG cho 2D ---------- */
  const PIPS = {
    1: [[0, 0]],
    2: [
      [-1, -1],
      [1, 1]
    ],
    3: [
      [-1, -1],
      [0, 0],
      [1, 1]
    ],
    4: [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1]
    ],
    5: [
      [-1, -1],
      [1, -1],
      [0, 0],
      [-1, 1],
      [1, 1]
    ],
    6: [
      [-1, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1]
    ]
  };
  A.pipFace = function (f) {
    // f: 1–6, hoặc 'lord', 'lam', '1'…'3' của xúc xắc Xe Lam
    const cv = document.createElement('canvas'),
      n = 96,
      c = cv.getContext('2d'),
      sp = typeof f === 'string';
    cv.width = cv.height = n;
    const gr = c.createLinearGradient(0, 0, n, n);
    gr.addColorStop(0, sp ? '#2f8f8c' : '#f4dfb6');
    gr.addColorStop(1, sp ? '#1b5f61' : '#d9b67e');
    c.fillStyle = gr;
    c.fillRect(0, 0, n, n);
    // vân gỗ chạy xiên nhẹ
    const r = noise(17 + (+f || 9) * 13);
    for (let i = 0; i < 26; i++) {
      const y = r() * n,
        b = (r() - 0.5) * 12;
      c.strokeStyle = sp ? 'rgba(8,50,52,' + (0.08 + r() * 0.16) + ')' : 'rgba(140,86,34,' + (0.1 + r() * 0.2) + ')';
      c.lineWidth = 0.7 + r() * 1.6;
      c.beginPath();
      c.moveTo(0, y);
      c.quadraticCurveTo(n / 2, y + b, n, y + b * 0.6);
      c.stroke();
    }
    c.strokeStyle = sp ? 'rgba(10,40,40,.55)' : 'rgba(120,80,36,.5)';
    c.lineWidth = 6;
    c.strokeRect(0, 0, n, n);
    if (f === 'lord') {
      c.fillStyle = '#f2c651';
      c.strokeStyle = '#f2c651';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.fillRect(33, 16, 30, 26);
      c.fillRect(22, 40, 52, 7);
      c.beginPath();
      c.arc(48, 58, 15, 0, Math.PI);
      c.fill();
      c.beginPath();
      c.moveTo(34, 78);
      c.quadraticCurveTo(41, 70, 48, 77);
      c.quadraticCurveTo(55, 70, 62, 78);
      c.stroke();
    } else if (f === 'lam') icon(c, 'bus', 48, 48, 74, '#f2c651', 2);
    else {
      PIPS[+f].forEach(function (p) {
        // chấm lõm: vành sáng phía dưới, bóng tối phía trên lòng chấm
        const x = 48 + p[0] * 25,
          y = 48 + p[1] * 25,
          s = +f === 1 && !sp ? 14 : 9.5,
          g2 = c.createRadialGradient(x, y + s * 0.45, s * 0.15, x, y, s);
        c.fillStyle = 'rgba(255,248,225,.6)';
        c.beginPath();
        c.arc(x + 1.2, y + 1.6, s + 0.8, 0, 7);
        c.fill();
        g2.addColorStop(0, sp ? '#fff3c8' : '#a5301f');
        g2.addColorStop(1, sp ? '#d9b765' : '#4f110a');
        c.fillStyle = g2;
        c.beginPath();
        c.arc(x, y, s, 0, 7);
        c.fill();
      });
    }
    return cv;
  };
  A.die = function (f) {
    const sp = typeof f === 'string',
      in1 =
        f === 'lord'
          ? '<path d="M9 5h6v5H9zM6.5 10h11M9 13a3 3 0 0 0 6 0M8 17.5q2-2 4 0 2-2 4 0" fill="none" stroke="#f2c651" stroke-width="1.7" stroke-linecap="round"/>'
          : f === 'lam'
            ? '<path d="' + IC.bus + '" fill="none" stroke="#f2c651" stroke-width="1.5"/>'
            : PIPS[+f]
                .map(function (p) {
                  return (
                    '<circle cx="' +
                    (12 + p[0] * 5.6) +
                    '" cy="' +
                    (12 + p[1] * 5.6) +
                    '" r="' +
                    (+f === 1 && !sp ? 3 : 2.1) +
                    '" fill="' +
                    (sp ? '#fbe7b4' : '#7c1f14') +
                    '"/>'
                  );
                })
                .join('');
    return (
      '<svg class="die" viewBox="0 0 24 24" aria-hidden="true"><rect x=".8" y=".8" width="22.4" height="22.4" rx="5" fill="' +
      (sp ? '#1e6f73' : '#f1dcb4') +
      '" stroke="' +
      (sp ? '#0f4043' : '#a87c45') +
      '" stroke-width="1.2"/>' +
      in1 +
      '</svg>'
    );
  };

  /* ---------- tiền giấy: 7 mệnh giá Monopoly gốc × 10 ---------- */
  A.NOTES = [
    [5000, '#c79a3a'],
    [1000, '#33527a'],
    [500, '#26737a'],
    [200, '#66793f'],
    [100, '#b4553f'],
    [50, '#75507f'],
    [10, '#8a7560']
  ];
  A.noteOf = function (v) {
    return A.NOTES.filter(function (n) {
      return n[0] === v;
    })[0];
  };
  // số tiền thành các tờ bay (tối đa max tờ)
  A.split = function (amt, max) {
    const out = [];
    A.NOTES.forEach(function (n) {
      while (amt >= n[0] && out.length < max) {
        out.push(n[0]);
        amt -= n[0];
      }
    });
    return out.length ? out : [10];
  };
  A.noteCanvas = function (v) {
    const cv = document.createElement('canvas'),
      c = cv.getContext('2d'),
      w = 126,
      h = 60,
      col = A.noteOf(v)[1];
    cv.width = w;
    cv.height = h;
    c.fillStyle = '#efe4c6';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.32;
    c.fillStyle = col;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    c.strokeStyle = col;
    c.lineWidth = 3;
    c.strokeRect(3, 3, w - 6, h - 6);
    c.lineWidth = 1;
    for (let k = 0; k < 9; k++) {
      c.beginPath();
      c.ellipse(w / 2, h / 2, 26, 6 + k * 1.6, (k * Math.PI) / 9, 0, 7);
      c.globalAlpha = 0.5;
      c.stroke();
    }
    c.globalAlpha = 1;
    key(c, 9, w - 9, 8, 6, col);
    c.fillStyle = col;
    c.font = '700 24px Rokkitt, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 5;
    c.strokeStyle = '#efe4c6';
    const s = SG.fmt(v).replace(/\D+$/, '');
    c.strokeText(s, w / 2, h / 2 + 3);
    c.fillText(s, w / 2, h / 2 + 3);
    return cv;
  };

  /* ---------- sổ đỏ và lá bài (HTML) ---------- */
  const fmt = SG.fmt;
  // mặt trước sổ đỏ. V: ván đang hiện (để tô mức thuê hiện tại); o.small: bản gọn
  // tiền thuê ô i đang thu lúc này, đã tính Lễ Hội; tiện ích thì theo xúc xắc. times: nhân thêm (xem trước Lễ Hội)
  A.fee = function (V, i, times) {
    const n = SG.rent(V, i, 1) * (times || 1);
    return fmt(n) + (T[i].k === 'ut' ? tr(' × xúc xắc') : '');
  };
  A.deed = function (i, V, o) {
    o = o || {};
    const t = T[i],
      G = t.k === 'st' ? SG.GROUPS[t.g] : { a: t.k === 'rr' ? '#4a3420' : '#1e6f73', ink: '#fff' },
      own = V ? V.owner[i] : -1,
      h = V ? V.h[i] : 0,
      mort = V && V.mort[i];
    const row = function (l, v, on, cls) {
      return '<tr class="' + (on ? 'on' : '') + (cls || '') + '"><td>' + l + '</td><td>' + v + '</td></tr>';
    };
    let rows;
    const set = V && own >= 0 && t.k === 'st' && SG.hasSet(V, own, t.g);
    if (t.k === 'st')
      rows =
        row(tr('Đất trống'), fmt(t.rent[0]), own >= 0 && !h && !set) +
        row(tr('Đủ bộ, chưa xây ×2'), fmt(t.rent[0] * 2), set && !h) +
        [1, 2, 3, 4]
          .map(function (k) {
            return row(k + tr(' nhà phố', k > 1 ? 'houses' : 'house'), fmt(t.rent[k]), h === k);
          })
          .join('') +
        row(tr('Biệt thự'), fmt(t.rent[5]), h === 5);
    else if (t.k === 'rr') {
      const n =
        V && own >= 0
          ? SG.sib(i).filter(function (x) {
              return V.owner[x] === own;
            }).length
          : 0;
      rows = [1, 2, 3, 4]
        .map(function (k) {
          return row(tr('Có ') + k + tr(' bến', k > 1 ? 'stations' : 'station'), fmt(125 * Math.pow(2, k)), n === k);
        })
        .join('');
    } else {
      const n =
        V && own >= 0
          ? SG.sib(i).filter(function (x) {
              return V.owner[x] === own;
            }).length
          : 0;
      rows =
        row(tr('Có 1 tiện ích'), fmt(40) + tr(' × xúc xắc'), n === 1) +
        row(tr('Có 2 tiện ích'), fmt(100) + tr(' × xúc xắc'), n === 2);
    }
    // Lễ Hội nhân đôi dòng đang tô: ghi luôn số thật sẽ thu, khỏi phải tự nhân
    if (V && V.fest === i && own >= 0 && !mort) rows += row(tr('Đang thu ×2'), A.fee(V, i), false, 'pays');
    const S = SPOT[i],
      pic = 'card' + S[0],
      pos = S[1] * 100 + '% ' + S[2] * 100 + '%';
    return (
      '<div class="deed' +
      (mort ? ' mort' : '') +
      (o.small ? ' small' : '') +
      '" style="--g:' +
      G.a +
      ';--gi:' +
      G.ink +
      '"><div class="dd-h"><b>' +
      t.name +
      '</b><small>' +
      t.now +
      '</small></div><i class="dd-pic" style="background-image:url(' +
      ART +
      pic +
      '.jpg);background-position:' +
      pos +
      '"></i>' +
      (o.small ? '' : '<p class="dd-hist">' + t.hist + '</p>') +
      '<table>' +
      rows +
      '</table><div class="dd-f"><span>' +
      tr('Giá') +
      ' <b>' +
      fmt(t.price) +
      '</b></span>' +
      (t.build ? '<span>' + tr('Xây') + ' <b>' + fmt(t.build) + '</b></span>' : '') +
      '<span>' +
      tr('Thế chấp') +
      ' <b>' +
      fmt(t.price / 2) +
      '</b></span></div>' +
      (mort ? '<em class="stamp">' + tr('Thế chấp') + '</em>' : '') +
      (V && V.fest === i ? '<em class="fst">' + tr('Lễ Hội ×2') + '</em>' : '') +
      '</div>'
    );
  };
  // lưng lá bài: tranh nằm trong style.css, chữ ở khoảng trống phía trên (lá ngang thì một dòng, lá dọc thì hai dòng)
  A.back = function (deck) {
    return deck === 'c'
      ? '<div class="cb cb-c"><b>' + tr('CƠ HỘI') + '</b></div>'
      : '<div class="cb cb-x"><b>' + tr('XỔ SỐ<br>KIẾN THIẾT').replace('<br>', ' <br>') + '</b></div>';
  };
  A.card = function (id) {
    const c = SG.CARDS[id],
      e = c.e,
      up = /^(get|from)$/.test(e[0]) || c.fest,
      down = /^(pay|each|fix|jail)$/.test(e[0]);
    const amt =
      e[0] === 'get' || e[0] === 'from'
        ? '+' + fmt(e[1])
        : e[0] === 'pay' || e[0] === 'each'
          ? '−' + fmt(e[1])
          : e[0] === 'free'
            ? tr('Giữ lại')
            : c.fest && e[0] === 'fest'
              ? '×2'
              : '';
    return (
      '<div class="cf-sg cf-' +
      c.d +
      (c.fest ? ' fest' : '') +
      '"><small class="cs">' +
      (c.fest ? tr('Lễ Hội') : c.d === 'c' ? tr('Cơ Hội') : tr('Xổ Số Kiến Thiết')) +
      '</small><i class="cpic" style="background-image:url(' +
      ART +
      c.pic +
      '.jpg)"></i><b>' +
      c.title +
      '</b><p>' +
      c.text +
      '</p>' +
      (amt ? '<strong class="' + (up ? 'up' : down ? 'down' : '') + '">' + amt + '</strong>' : '') +
      (c.d === 'x'
        ? '<small class="ser">SG-197' + (id % 10) + ' · ' + (10000 + ((id * 7919) % 90000)) + '</small>'
        : '') +
      '</div>'
    );
  };
  /* đồng xu nhân vật tráng men màu khác: điểm ảnh nào cùng tông với nền men (chỉ khác sáng tối) thì đổi sang màu mới, nét vàng và kem giữ nguyên.
     Trả về null khi trình duyệt không cho đọc điểm ảnh: khi đó dùng đồng xu màu gốc */
  const COIN = {},
    KEEP = { 4: [0.37, 0.42, 0.63, 0.88] }; // ly cà phê cùng màu nâu với nền men: để yên
  function enamel(ch, im, hex) {
    const N = 192,
      c = sheet(N, N),
      k = c.getContext('2d', { willReadFrequently: true }),
      to = [1, 3, 5].map(function (j) {
        return parseInt(hex.substr(j, 2), 16);
      }),
      box = KEEP[ch] || [0, 0, 0, 0];
    let d;
    if (!im) return null;
    draw(k, im, 0, 0, N, N);
    try {
      d = k.getImageData(0, 0, N, N);
    } catch (e) {
      return null;
    }
    const D = d.data,
      bins = {};
    // nền men: màu gặp nhiều nhất trong lòng đồng xu
    const each = function (r, fn) {
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) if (Math.hypot(x - N / 2, y - N / 2) < r * N) fn((y * N + x) * 4, x / N, y / N);
    };
    each(0.36, function (q) {
      const id = (D[q] >> 4) * 256 + (D[q + 1] >> 4) * 16 + (D[q + 2] >> 4),
        b = bins[id] || (bins[id] = [0, 0, 0, 0]);
      for (let j = 0; j < 3; j++) b[j] += D[q + j];
      b[3]++;
    });
    const top = Object.keys(bins)
        .map(function (id) {
          return bins[id];
        })
        .sort(function (a, b) {
          return b[3] - a[3];
        })[0],
      f = top.slice(0, 3).map(function (v) {
        return v / top[3];
      }),
      ff = f[0] * f[0] + f[1] * f[1] + f[2] * f[2];
    each(0.485, function (q, x, y) {
      if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) return;
      const s = (D[q] * f[0] + D[q + 1] * f[1] + D[q + 2] * f[2]) / ff,
        off = Math.hypot(D[q] - s * f[0], D[q + 1] - s * f[1], D[q + 2] - s * f[2]),
        t = Math.min(1, Math.max(0, (off - 14) / 30));
      for (let j = 0; j < 3; j++) D[q + j] = D[q + j] * t + Math.min(255, s * to[j]) * (1 - t);
    });
    k.putImageData(d, 0, 0);
    return c;
  }
  /* huy hiệu tròn men sứ viền đồng của chủ đất: 6 cột nhân vật × 3 hàng (đất lẻ viền đồng, đủ bộ viền vàng, thế chấp xám có ổ khoá).
     Góc dưới bên trái mỗi ô là một miếng màu trơn để tô trụ và cạnh biển */
  A.badges = function (crests) {
    const col = {};
    Object.keys(COIN).forEach(function (ch) {
      col[ch] = COIN[ch].hex;
    });
    const N = 192,
      c = sheet(N * 6, N * 3),
      k = c.getContext('2d'),
      disc = function (r, fill) {
        k.beginPath();
        k.arc(0, 0, r, 0, 7);
        k.fillStyle = fill;
        k.fill();
      };
    SG.CHARS.forEach(function (X, ch) {
      [
        ['#f3d48c', '#a9772f', '#6d4817'],
        ['#fff5bf', '#f6c333', '#b37a10'],
        ['#cfc8ba', '#8f887b', '#5f594f']
      ].forEach(function (m, row) {
        k.save();
        k.translate(ch * N, row * N);
        k.fillStyle = m[1];
        k.fillRect(0, N - 24, 24, 24);
        k.translate(N / 2, N / 2);
        const q = k.createLinearGradient(-60, -90, 60, 90);
        q.addColorStop(0, m[0]);
        q.addColorStop(0.5, m[1]);
        q.addColorStop(1, m[2]);
        disc(95, q);
        disc(83, m[2]);
        k.save();
        k.beginPath();
        k.arc(0, 0, 81, 0, 7);
        k.clip();
        k.fillStyle = row === 2 ? '#7d766a' : col[ch] || X.a;
        k.fillRect(-82, -82, 164, 164);
        const im = COIN[ch] ? COIN[ch].cv : crests[ch];
        if (im) {
          const s = im.naturalWidth || im.width;
          k.filter =
            row === 2
              ? 'grayscale(1) sepia(.3) brightness(.85)'
              : row === 1
                ? 'brightness(1.06) saturate(1.1)'
                : 'none';
          draw(k, im, s * 0.02, s * 0.02, s * 0.96, s * 0.96, -82, -82, 164, 164);
          k.filter = 'none';
        }
        k.restore();
        if (row === 2) {
          k.translate(34, 38);
          disc(33, '#f4ead0');
          k.strokeStyle = '#a92822';
          k.lineWidth = 8;
          k.beginPath();
          k.arc(0, -6, 11, Math.PI, 0);
          k.stroke();
          k.fillStyle = '#a92822';
          k.fillRect(-17, -6, 34, 25);
        }
        k.restore();
      });
    });
    return c;
  };
  A.face = function (ch) {
    return ART + 'char' + ch + '.jpg';
  };
  A.tok = function (ch) {
    return ART + 'tok' + ch + '.jpg';
  };
  A.crest = function (ch) {
    return COIN[ch] ? COIN[ch].url : ART + 'crest' + ch + '.jpg';
  };
  // list: { ch, hex } của từng người trong ván. Ai khác màu gốc của nhân vật thì tráng men lại đồng xu
  A.wear = function (list, crests) {
    list.forEach(function (e) {
      if (COIN[e.ch] && COIN[e.ch].hex === e.hex) return;
      delete COIN[e.ch];
      const cv = SG.CHARS[e.ch].a === e.hex ? null : enamel(e.ch, crests[e.ch], e.hex);
      if (cv) COIN[e.ch] = { hex: e.hex, cv: cv, url: cv.toDataURL('image/webp', 0.92) };
    });
  };
  // đổi khi đồng xu nào đó đổi men: bàn 3D dựa vào đây để vẽ lại biển chủ đất
  A.worn = function () {
    return Object.keys(COIN)
      .map(function (ch) {
        return ch + COIN[ch].hex;
      })
      .join();
  };
})(window);
