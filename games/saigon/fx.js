/* SaiGonMonopoly: lớp hiệu ứng phủ trên bàn. Một canvas duy nhất, tối đa 100 hạt cấp sẵn, hình hạt vẽ một lần rồi dùng lại.
   Toạ độ là điểm ảnh trên màn hình (x, y). Tắt hết khi ?fast hoặc máy đặt "giảm chuyển động". */
(function (g) {
  'use strict';
  const X = (g.SGFx = {}),
    A = g.SGArt,
    MAX = 100,
    SP = {};
  const pool = [];
  for (let i = 0; i < MAX; i++) pool.push({ on: false });
  let cv = null,
    c = null,
    dpr = 1,
    raf = 0,
    last = 0,
    live = 0;
  const calm = function () {
      return g.Common.fx.calm();
    },
    R = function (a, b) {
      return a + Math.random() * (b - a);
    };

  function pic(w, h, draw) {
    const e = document.createElement('canvas');
    e.width = w;
    e.height = h;
    draw(e.getContext('2d'), w, h);
    return e;
  }
  function glow(color, n) {
    return pic(n, n, function (k) {
      const q = k.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.25, color);
      q.addColorStop(1, 'rgba(255,255,255,0)');
      k.fillStyle = q;
      k.fillRect(0, 0, n, n);
    });
  }
  function sprites() {
    SP.dust = pic(40, 40, function (k) {
      const q = k.createRadialGradient(20, 20, 0, 20, 20, 20);
      q.addColorStop(0, 'rgba(250,236,196,.95)');
      q.addColorStop(1, 'rgba(226,196,136,0)');
      k.fillStyle = q;
      k.fillRect(0, 0, 40, 40);
    });
    SP.smoke = pic(40, 40, function (k) {
      const q = k.createRadialGradient(20, 20, 0, 20, 20, 20);
      q.addColorStop(0, 'rgba(150,144,136,.85)');
      q.addColorStop(1, 'rgba(150,144,136,0)');
      k.fillStyle = q;
      k.fillRect(0, 0, 40, 40);
    });
    SP.star = pic(32, 32, function (k) {
      k.fillStyle = '#ffd95e';
      k.strokeStyle = '#b77b16';
      k.lineWidth = 1.5;
      k.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 6 : 14,
          a = (i * Math.PI) / 5 - Math.PI / 2;
        k.lineTo(16 + r * Math.cos(a), 16 + r * Math.sin(a));
      }
      k.closePath();
      k.fill();
      k.stroke();
    });
    SP.drop = pic(18, 24, function (k) {
      k.fillStyle = '#4f9fd6';
      k.beginPath();
      k.moveTo(9, 1);
      k.quadraticCurveTo(17, 13, 15, 17);
      k.arc(9, 16, 6.3, 0, Math.PI);
      k.quadraticCurveTo(1, 12, 9, 1);
      k.fill();
      k.fillStyle = 'rgba(255,255,255,.7)';
      k.beginPath();
      k.arc(7, 16, 1.8, 0, 7);
      k.fill();
    });
    SP.cloud = pic(76, 46, function (k) {
      k.fillStyle = '#8d939c';
      [
        [20, 28, 14],
        [38, 20, 17],
        [56, 28, 13],
        [38, 31, 13]
      ].forEach(function (p) {
        k.beginPath();
        k.arc(p[0], p[1], p[2], 0, 7);
        k.fill();
      });
      k.fillStyle = 'rgba(255,255,255,.35)';
      k.beginPath();
      k.arc(34, 14, 8, 0, 7);
      k.fill();
    });
    SP.mai = pic(28, 28, function (k) {
      k.fillStyle = '#ffc928';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        k.beginPath();
        k.arc(14 + 6.4 * Math.cos(a), 14 + 6.4 * Math.sin(a), 6, 0, 7);
        k.fill();
      }
      k.fillStyle = '#c4541d';
      k.beginPath();
      k.arc(14, 14, 3.4, 0, 7);
      k.fill();
    });
    SP.brick = pic(20, 12, function (k) {
      k.fillStyle = '#b4553c';
      k.fillRect(1, 1, 18, 10);
      k.strokeStyle = '#ead9b8';
      k.lineWidth = 1.5;
      k.strokeRect(1, 1, 18, 10);
    });
    // mẩu xác pháo đỏ ngả hồng, mảnh tôn xanh gợn sóng, mảnh ngói đất nung: vẽ to gấp đôi cho nét
    SP.redPaper = pic(20, 12, function (k) {
      const q = k.createLinearGradient(0, 0, 20, 0);
      q.addColorStop(0, '#d5281c');
      q.addColorStop(0.55, '#e8483a');
      q.addColorStop(1, '#ff9aa2');
      k.fillStyle = q;
      k.fillRect(0, 0, 20, 12);
    });
    SP.tin = pic(22, 14, function (k) {
      k.fillStyle = '#2f8f8c';
      k.fillRect(0, 0, 22, 14);
      k.fillStyle = '#7fd0c8';
      for (let x = 2; x < 22; x += 5) k.fillRect(x, 0, 1.6, 14);
      k.fillStyle = '#17504f';
      for (let x = 4; x < 22; x += 5) k.fillRect(x, 0, 1.2, 14);
    });
    SP.roof = pic(22, 14, function (k) {
      k.fillStyle = '#b8402b';
      k.beginPath();
      k.moveTo(1, 1);
      k.lineTo(21, 1);
      k.lineTo(21, 8);
      k.quadraticCurveTo(11, 17, 1, 8);
      k.closePath();
      k.fill();
      k.strokeStyle = '#f0a07c';
      k.lineWidth = 1.6;
      k.beginPath();
      k.moveTo(2, 2.4);
      k.lineTo(20, 2.4);
      k.stroke();
    });
    SP.hammer = pic(40, 40, function (k) {
      k.translate(20, 20);
      k.rotate(-0.7);
      k.fillStyle = '#a8733f';
      k.fillRect(-2.5, -8, 5, 26);
      k.fillStyle = '#5f666c';
      k.fillRect(-12, -16, 24, 10);
    });
    SP.red = glow('#ff5a3c', 24);
    SP.gold = glow('#ffc23d', 24);
    SP.teal = glow('#35c9bd', 24);
    SP.blue = glow('#4b84ff', 24);
    SP.foam = pic(24, 12, function (k) {
      k.strokeStyle = 'rgba(255,255,255,.8)';
      k.lineWidth = 2;
      k.beginPath();
      k.ellipse(12, 6, 10, 4, 0, 0, Math.PI);
      k.stroke();
    });
    A.NOTES.forEach(function (n) {
      SP['n' + n[0]] = A.noteCanvas(n[0]);
    });
  }
  X.init = function () {
    if (cv || calm()) return;
    cv = document.createElement('canvas');
    cv.id = 'fxCanvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    c = cv.getContext('2d');
    sprites();
    X.resize();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (live) kick();
    });
  };
  X.resize = function () {
    if (!cv) return;
    dpr = Math.min(1.5, g.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px';
    cv.style.height = innerHeight + 'px';
  };
  addEventListener('resize', X.resize);

  // o: { s: tên hình, x, y, vx, vy (điểm ảnh/giây), g: trọng lực, r, vr: xoay, k0, k1: cỡ đầu/cuối, a: độ đậm, life, delay (ms), to: {x, y, up} bay vòng cung tới đích, tail, end: hàm khi xong }
  function add(o) {
    if (!cv || document.hidden) {
      if (o.end) o.end();
      return;
    }
    let p = null;
    for (let i = 0; i < MAX; i++)
      if (!pool[i].on) {
        p = pool[i];
        break;
      }
    if (!p) {
      if (o.end) o.end();
      return;
    }
    p.on = true;
    p.s = SP[o.s];
    p.x = p.x0 = o.x;
    p.y = p.y0 = o.y;
    p.vx = o.vx || 0;
    p.vy = o.vy || 0;
    p.g = o.g || 0;
    p.r = o.r || 0;
    p.vr = o.vr || 0;
    p.k0 = o.k0 == null ? 1 : o.k0;
    p.k1 = o.k1 == null ? p.k0 : o.k1;
    p.a = o.a || 1;
    p.t = -(o.delay || 0);
    p.life = o.life || 800;
    p.to = o.to || null;
    p.tail = o.tail || 0;
    p.hold = o.hold || 0;
    p.end = o.end || null;
    live++;
    kick();
  }
  function kick() {
    if (!raf && cv) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  function frame(now) {
    const dt = Math.min(50, now - last);
    last = now;
    raf = 0;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (!p.on) continue;
      p.t += dt;
      if (p.t < 0) continue;
      const f = Math.min(1, p.t / p.life),
        s = dt / 1000;
      if (p.to) {
        const e = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
        p.x = p.x0 + (p.to.x - p.x0) * e;
        p.y = p.y0 + (p.to.y - p.y0) * e - p.to.up * 4 * f * (1 - f);
      } else {
        p.vy += p.g * s;
        p.x += p.vx * s;
        p.y += p.vy * s;
      }
      p.r += p.vr * s;
      const k = p.k0 + (p.k1 - p.k0) * f,
        w = p.s.width * k,
        h = p.s.height * k;
      c.globalAlpha = p.a * (f > p.hold ? 1 - (f - p.hold) / (1 - p.hold) : 1);
      if (p.tail) {
        c.strokeStyle = 'rgba(255,220,140,.35)';
        c.lineWidth = Math.max(1, w * 0.25);
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail);
        c.stroke();
      }
      c.setTransform(
        dpr * Math.cos(p.r),
        dpr * Math.sin(p.r),
        -dpr * Math.sin(p.r),
        dpr * Math.cos(p.r),
        p.x * dpr,
        p.y * dpr
      );
      c.drawImage(p.s, -w / 2, -h / 2, w, h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (f >= 1) {
        p.on = false;
        live--;
        if (p.end) p.end();
      }
    }
    c.globalAlpha = 1;
    if (live > 0) raf = requestAnimationFrame(frame);
    else c.clearRect(0, 0, innerWidth, innerHeight);
  }
  // hẹn giờ của hiệu ứng: X.clear huỷ hết, không để tiếng pháo hoa nổ sau khi đã sang ván khác
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(function () {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }
  X.clear = function () {
    timers.forEach(clearTimeout);
    timers.clear();
    document.querySelectorAll('.fl').forEach(function (e) {
      e.remove();
    });
    for (let i = 0; i < MAX; i++) pool[i].on = false;
    live = 0;
    if (c) c.clearRect(0, 0, innerWidth, innerHeight);
  };
  X.count = function () {
    return live;
  };

  /* ---------- các hiệu ứng. wait: chờ bao nhiêu mili giây mới bắt đầu ---------- */
  X.dust = function (at, n, gray, wait) {
    for (let i = 0; i < (n || 14); i++) {
      const a = R(0, 6.28),
        v = R(24, 90);
      add({
        s: gray ? 'smoke' : 'dust',
        x: at.x + R(-5, 5),
        y: at.y + R(-3, 3),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.5 - 16,
        k0: R(0.25, 0.5),
        k1: R(0.8, 1.3),
        life: R(380, 640),
        delay: wait,
        a: 0.85
      });
    }
  };
  X.joy = function (at, n, wait) {
    for (let i = 0; i < (n || 10); i++) {
      const a = -Math.PI / 2 + R(-1.5, 1.5),
        v = R(60, 150);
      add({
        s: 'star',
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 210,
        vr: R(-6, 6),
        k0: R(0.35, 0.65),
        k1: 0.2,
        life: R(700, 1100),
        delay: wait,
        hold: 0.5
      });
    }
  };
  X.sad = function (at) {
    add({ s: 'cloud', x: at.x, y: at.y - 30, vy: -7, k0: 0.55, k1: 0.75, life: 1150, a: 0.85, hold: 0.6 });
    for (let i = 0; i < 3; i++)
      add({
        s: 'drop',
        x: at.x - 11 + i * 11,
        y: at.y - 20,
        vy: 20,
        g: 130,
        k0: 0.55,
        life: 620,
        delay: 150 + i * 150,
        hold: 0.5
      });
  };
  // xấp tiền bay từ a tới b; trả về khi tờ cuối tới nơi
  X.cash = function (a, b, amt) {
    if (!cv || !a || !b) return Promise.resolve();
    const list = A.split(amt, 6),
      up = Math.min(130, 40 + Math.hypot(a.x - b.x, a.y - b.y) * 0.2);
    list.forEach(function (v, i) {
      add({
        s: 'n' + v,
        x: a.x + R(-9, 9),
        y: a.y + R(-7, 7),
        r: R(-0.4, 0.4),
        vr: R(-1.6, 1.6),
        k0: 0.42,
        k1: 0.36,
        life: 560,
        delay: i * 60,
        hold: 0.86,
        to: { x: b.x + R(-8, 8), y: b.y + R(-6, 6), up: up }
      });
    });
    return g.Common.pause(560 + (list.length - 1) * 60);
  };
  X.rain = function (what, n) {
    for (let i = 0; i < (n || 26); i++)
      add({
        s: what === 'mai' ? 'mai' : 'n' + A.NOTES[i % 7][0],
        x: R(0.08, 0.92) * innerWidth,
        y: R(-60, -14),
        vx: R(-22, 22),
        vy: R(130, 240),
        vr: R(-3, 3),
        k0: what === 'mai' ? R(0.6, 1) : R(0.35, 0.5),
        life: R(2200, 3300),
        delay: R(0, 900),
        hold: 0.75
      });
  };
  // cánh mai vàng bung lên quanh một ô rồi rơi
  X.blossom = function (at, n) {
    for (let i = 0; i < (n || 10); i++)
      add({
        s: 'mai',
        x: at.x + R(-10, 10),
        y: at.y - R(4, 16),
        vx: R(-95, 95),
        vy: R(-170, -80),
        g: 170,
        r: R(0, 6),
        vr: R(-4, 4),
        k0: R(0.5, 0.85),
        life: R(1100, 1700),
        hold: 0.7
      });
  };
  // vệt sao vàng bay vòng cung từ a sang b; trả về khi ngôi đi đầu tới nơi
  X.comet = function (a, b) {
    if (!cv || !a || !b) return Promise.resolve();
    const up = Math.min(150, 50 + Math.hypot(a.x - b.x, a.y - b.y) * 0.18);
    for (let i = 0; i < 9; i++)
      add({
        s: i ? 'gold' : 'star',
        x: a.x,
        y: a.y,
        k0: 1.2 - i * 0.1,
        k1: 0.9 - i * 0.08,
        life: 420,
        delay: i * 26,
        hold: 0.8,
        to: { x: b.x, y: b.y, up: up }
      });
    return g.Common.pause(420);
  };
  X.boom = function (at, n) {
    const col = ['red', 'gold', 'teal'],
      k = Math.floor(R(0, 3)),
      m = Math.min(n || 30, MAX - live); // gần cạn hạt thì thưa tia đi, bông pháo vẫn tròn đủ vòng
    for (let i = 0; i < m; i++) {
      const a = (i * 6.283) / m + R(-0.08, 0.08),
        v = R(110, 190);
      add({
        s: col[(k + (i % 5 === 0 ? 1 : 0)) % 3],
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 120,
        k0: R(0.45, 0.8),
        k1: 0.15,
        life: R(750, 1150),
        tail: 0.07,
        hold: 0.35
      });
    }
  };
  // pháo hoa: k tia vút lên từ bàn rồi bung, mỗi bông n đốm sáng
  X.firework = function (from, k, n) {
    if (!cv) return;
    for (let i = 0; i < (k || 2); i++) {
      const x = from.x + (i ? R(-150, 150) : 0),
        y = Math.max(70, from.y - R(120, 230)),
        d = i * 330;
      later(function () {
        g.Common.sfx('firework');
      }, d);
      add({
        s: 'gold',
        x: from.x + (x - from.x) * 0.3,
        y: from.y,
        k0: 0.7,
        k1: 0.4,
        life: 420,
        delay: d,
        hold: 0.9,
        to: { x: x, y: y, up: 0 },
        end: function () {
          X.boom({ x: x, y: y }, n);
        }
      });
    }
  };
  // công trường: bụi động thổ, gạch vữa văng theo ba tiếng búa, bụi vôi khi hạ giàn giáo. Nhịp khớp với view.raise (A.siteMs)
  X.site = function (at, h, quick) {
    if (!cv) return;
    const ms = A.siteMs(h, quick),
      big = h === 5;
    X.dust(at, big ? 10 : 6);
    [0.28, 0.4, 0.52].forEach(function (f, k) {
      later(function () {
        g.Common.sfx('knock', h * 0.6 + k);
        if (!k) add({ s: 'hammer', x: at.x + 20, y: at.y - 20, vr: 5, r: -0.5, k0: 0.7, life: ms * 0.36, hold: 0.8 });
        for (let i = 0; i < (big ? 5 : 3); i++)
          add({
            s: i % 3 === 2 ? 'dust' : 'brick',
            x: at.x + R(-6, 6),
            y: at.y - 6,
            vx: R(-70, 70),
            vy: R(-110, -50),
            g: 330,
            vr: R(-9, 9),
            k0: R(0.35, 0.6),
            life: R(380, 560),
            hold: 0.6
          });
      }, ms * f);
    });
    later(function () {
      X.dust(at, big ? 16 : 11);
    }, ms * 0.64);
  };
  // dây pháo tép khánh thành: đốm đỏ nổ lách tách quanh nóc nhà
  X.crackers = function (at) {
    for (let i = 0; i < 14; i++)
      add({
        s: i % 3 ? 'red' : 'gold',
        x: at.x + R(-24, 24),
        y: at.y - R(4, 34),
        vx: R(-40, 40),
        vy: R(-60, 10),
        g: 160,
        k0: R(0.5, 0.9),
        k1: 0.2,
        life: 300,
        delay: i * 38
      });
    for (let i = 0; i < 4; i++)
      later(function () {
        g.Common.sfx('knock', 9 + (i % 2) * 3);
      }, i * 120);
  };
  // xác pháo đỏ hồng tung lên rồi xoay rơi: mừng cất nóc, khai trương, trúng số
  X.confettiRed = function (at, n) {
    for (let i = 0; i < (n || 6); i++)
      add({
        s: 'redPaper',
        x: at.x + R(-14, 14),
        y: at.y - R(4, 18),
        vx: R(-75, 75),
        vy: R(-150, -60),
        g: 190,
        r: R(0, 6),
        vr: R(-8, 8),
        k0: R(0.4, 0.65),
        life: R(900, 1500),
        hold: 0.65
      });
  };
  // tháo dỡ: mảnh tôn xanh (nhà phố) hoặc ngói đỏ (biệt thự) văng ra giữa bụi vôi. few: nhiều nơi sập một lúc thì mỗi nơi ít mảnh thôi
  X.demolish = function (at, big, few) {
    for (let i = 0; i < (few ? 4 : big ? 10 : 6); i++)
      add({
        s: big ? 'roof' : 'tin',
        x: at.x + R(-9, 9),
        y: at.y - R(2, 12),
        vx: R(-90, 90),
        vy: R(-140, -50),
        g: 360,
        r: R(0, 6),
        vr: R(-10, 10),
        k0: R(0.4, 0.62),
        life: R(460, 740),
        hold: 0.6
      });
    X.dust(at, few ? 5 : big ? 16 : 10, true);
  };
  // emoji bay lên phía trên quân cờ
  X.emoji = function (at, ch) {
    if (!cv || !at) return;
    const id = 'e' + ch;
    if (!SP[id])
      SP[id] = pic(64, 64, function (k) {
        k.font = '46px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.fillText(ch, 32, 35);
      });
    add({ s: id, x: at.x, y: at.y - 22, vy: -26, k0: 0.4, k1: 0.62, life: 1250, hold: 0.7 });
  };
  X.siren = function (at) {
    for (let i = 0; i < 12; i++)
      add({
        s: i % 2 ? 'red' : 'blue',
        x: at.x + (i % 2 ? 24 : -24),
        y: at.y - 8,
        k0: 1.3,
        k1: 3.6,
        life: 210,
        delay: (i >> 1) * 90,
        a: 0.8
      });
  };
  // vòng sáng toả ra quanh một ô; ruby: xen đốm đỏ hồng ngọc
  X.halo = function (at, ruby) {
    for (let i = 0; i < 18; i++) {
      const a = i * 0.349;
      add({
        s: ruby && i % 2 ? 'red' : 'gold',
        x: at.x,
        y: at.y,
        vx: Math.cos(a) * 95,
        vy: Math.sin(a) * 48,
        k0: 0.8,
        k1: 0.3,
        life: 560
      });
    }
  };
  X.foam = function (at) {
    add({ s: 'foam', x: at.x, y: at.y, k0: 0.4, k1: 0.9, life: 1300, a: 0.5 });
  };
  // chữ nổi "+500đ" / "−500đ" trên bàn hoặc trên thẻ nhân vật (DOM để đọc được, chỉ động bằng transform và opacity)
  X.label = function (at, text, cls) {
    if (calm() || !at) return;
    const e = document.createElement('div');
    e.className = 'fl ' + (cls || '');
    e.textContent = text;
    e.style.left = at.x + 'px';
    e.style.top = at.y + 'px';
    document.body.appendChild(e);
    const down = cls === 'down';
    e.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
        { transform: 'translate(-50%,-90%) scale(1.12)', opacity: 1, offset: 0.18 },
        { transform: 'translate(-50%,-90%) scale(1)', opacity: 1, offset: 0.65 },
        { transform: 'translate(-50%,' + (down ? 10 : -190) + '%)', opacity: 0 }
      ],
      { duration: 1350, easing: 'ease-out' }
    );
    later(function () {
      e.remove();
    }, 1300);
  };
})(window);
