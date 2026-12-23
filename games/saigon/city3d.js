/* SaiGonMonopoly: những thứ quanh bàn cờ 3D (docs/SAIGONOPOLY-PLAN.md, mục 7.6 phần 6).
   desk: nẹp đồng cẩn trên mặt gỗ và đồ vật ở bốn góc (cà phê phin, tờ báo và tách trà, đèn bàn, bàn tính và xấp tiền).
   ring: vòng phố Sài Gòn mở rộng, bật tắt được: mặt đất, một khối nhà, một lớp cây, một dòng sông. Nhà xa không đổ bóng thật, bóng vẽ sẵn trên mặt đất. */
(function (g) {
  'use strict';
  const H = g.THREE,
    MD = g.SGModels;
  if (!H || !MD) return;
  const PI = Math.PI,
    Kit = MD.Kit,
    TOWN = MD.TOWN,
    TOP = -0.6, // mặt gỗ
    BRASS = '#c69a4e',
    PALE = '#c9c9c6',
    CHINA = '#f6f1e4',
    PLACE = { cafe: [-8.35, -4.9], paper: [-8.4, 6.05], lamp: [8.4, -3.7], money: [8.55, 2.9] };

  /* ---------- trên mặt gỗ ---------- */
  // nẹp đồng: hai đường viền vuông, bốn góc bẻ hình kỷ hà
  function inlay(k) {
    const Y = TOP + 0.006,
      line = function (x0, z0, x1, z1, w) {
        const lx = Math.abs(x1 - x0) + w,
          lz = Math.abs(z1 - z0) + w;
        k.box('#cfa050', lx, 0.012, lz, (x0 + x1) / 2, Y, (z0 + z1) / 2);
      };
    [
      [7.28, 0.03],
      [9.42, 0.05]
    ].forEach(function (e) {
      const r = e[0];
      [-1, 1].forEach(function (s) {
        line(-r, s * r, r, s * r, e[1]);
        line(s * r, -r, s * r, r, e[1]);
      });
    });
    const key = [
      [9.22, 7.5, 9.22, 9.22],
      [9.22, 7.5, 8.98, 7.5],
      [8.98, 7.5, 8.98, 8.98],
      [8.98, 8.7, 8.42, 8.7],
      [8.42, 8.7, 8.42, 8.42],
      [8.42, 8.42, 8.7, 8.42],
      [8.7, 8.42, 8.7, 8.56]
    ];
    [-1, 1].forEach(function (a) {
      [-1, 1].forEach(function (b) {
        key.forEach(function (q) {
          line(a * q[0], b * q[1], a * q[2], b * q[3], 0.04);
          line(a * q[1], b * q[0], a * q[3], b * q[2], 0.04);
        });
      });
    });
  }
  // k: khối dán ảnh, chung với khu phố; m: khối sơn bóng, kim loại, chung chất liệu với quân cờ
  function desk(k, m) {
    k.m = null;
    inlay(k);
    const at = function (kit, name, ry, dx, dz) {
      const p = PLACE[name];
      return kit.at(p[0] + (dx || 0), p[1] + (dz || 0), ry || 0, 1, TOP);
    };
    // cà phê sữa đá: đĩa sứ, ly nhiều lớp, phin nhôm ngồi trên miệng ly
    at(m, 'cafe', 0.4);
    m.cyl(CHINA, 0.66, 0.44, 0.05, 0, 0, 0, 28)
      .cyl('#1f5f66', 0.67, 0.66, 0.012, 0, 0.046, 0, 28)
      .cyl(CHINA, 0.6, 0.6, 0.012, 0, 0.05, 0, 28);
    m.cyl('#f3e2bd', 0.29, 0.27, 0.13, 0, 0.06, 0, 20)
      .cyl('#a9743f', 0.3, 0.29, 0.07, 0, 0.19, 0, 20)
      .cyl('#4a2a17', 0.33, 0.3, 0.24, 0, 0.26, 0, 20)
      .cyl('#dfe9e6', 0.345, 0.33, 0.04, 0, 0.5, 0, 20);
    m.cyl(PALE, 0.46, 0.46, 0.03, 0, 0.54, 0, 26)
      .cyl(PALE, 0.27, 0.25, 0.24, 0, 0.56, 0, 22)
      .cyl('#d8d8d4', 0.3, 0.3, 0.025, 0, 0.8, 0, 22)
      .cyl('#cfd0cc', 0.05, 0.07, 0.05, 0, 0.82, 0, 10);
    m.box(PALE, 0.3, 0.025, 0.09, 0.4, 0.68, 0);
    // muỗng dài đặt trên đĩa và hũ đường thốt nốt
    m.box(PALE, 0.86, 0.014, 0.045, 0.1, 0.07, 0.5, 0.25).ball(PALE, 0.075, 0.5, 0.085, 0.4, 8);
    at(m, 'cafe', 0, 0.25, 1.35);
    m.cyl('#6d3018', 0.24, 0.2, 0.24, 0, 0, 0, 16)
      .cyl('#9a5c28', 0.25, 0.25, 0.03, 0, 0.23, 0, 16)
      .cyl('#e9d9b0', 0.2, 0.2, 0.01, 0, 0.255, 0, 16);
    // tờ nhật báo gấp tư, trên có tách trà
    at(k, 'paper', 0.32);
    [
      [1.62, 1.2, 0, 0, 0],
      [1.58, 1.17, 0.03, 0.024, 0.045]
    ].forEach(function (s, i) {
      k.sub(s[2], 0, s[2], s[4], function () {
        const w = s[0] / 2,
          d = s[1] / 2,
          y = s[3] + 0.024;
        k.box('#d9cba6', s[0], 0.022, s[1], 0, s[3], 0);
        if (i) k.quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], TOWN.print('news'), '#ffffff', [1, 1]);
      });
    });
    at(m, 'paper', -0.5, 0.95, -0.85);
    m.cyl(CHINA, 0.4, 0.26, 0.035, 0, 0.02, 0, 24)
      .cyl('#2a5a78', 0.405, 0.4, 0.008, 0, 0.054, 0, 24)
      .cyl(CHINA, 0.25, 0.15, 0.2, 0, 0.05, 0, 22)
      .cyl('#2a5a78', 0.253, 0.25, 0.012, 0, 0.246, 0, 22)
      .cyl('#8a4316', 0.225, 0.225, 0.006, 0, 0.255, 0, 22);
    m.tor(CHINA, 0.08, 0.018, 0.27, 0.16, 0, 0, 0, PI * 2, 12);
    // đèn bàn đồng, chao thuỷ tinh xanh ngọc
    at(m, 'lamp', -0.55);
    m.cyl(BRASS, 0.34, 0.4, 0.05, 0, 0, 0, 26)
      .cyl('#a8803c', 0.2, 0.32, 0.05, 0, 0.05, 0, 22)
      .cyl(BRASS, 0.035, 0.05, 0.72, 0, 0.09, 0, 10)
      .ball(BRASS, 0.07, 0, 0.45, 0, 10)
      .cyl(BRASS, 0.02, 0.02, 0.9, 0, 0.32, 0.04, 8, 0, PI / 2);
    const shade = new H.CylinderGeometry(0.27, 0.34, 1.05, 18, 1, true, -PI / 2, PI);
    shade.rotateZ(PI / 2);
    shade.rotateX(-PI / 2);
    m.sub(0, 0, 0, 0, function () {
      m.add(shade, '#0c5c49', 0, 0.74, 0.02);
    });
    [-0.53, 0.53].forEach(function (x) {
      m.ball(BRASS, 0.05, x, 0.78, 0.02, 8);
    });
    m.cyl('#fff3c4', 0.07, 0.07, 0.8, 0, 0.36, 0.05, 10, 0, PI / 2);
    // bàn tính gỗ và ba xấp giấy bạc
    at(m, 'money', 0.28, -0.1, 0.55);
    const W = 1.7,
      D = 0.92;
    [-1, 1].forEach(function (s) {
      m.box('#4d2513', W, 0.12, 0.07, 0, 0, (s * D) / 2);
      m.box('#4d2513', 0.07, 0.12, D, (s * W) / 2, 0, 0);
    });
    m.box('#4d2513', W, 0.1, 0.05, 0, 0.005, -0.16);
    for (let i = 0; i < 9; i++) {
      const x = -0.72 + i * 0.18;
      m.box('#c9a052', 0.016, 0.016, D, x, 0.055, 0);
      for (let j = 0; j < 6; j++) {
        // hai hạt trên, bốn hạt dưới; vài hàng gạt lệch cho giống đang tính dở
        const up = j < 2,
          z = up ? -0.38 + j * 0.075 + (i % 3 === 0 ? 0.03 : 0) : -0.06 + (j - 2) * 0.085 + (i * 5 + j > 24 ? 0.12 : 0);
        m.cyl(i % 3 === 1 ? '#8a2618' : '#2a170d', 0.07, 0.07, 0.06, x, 0.033, z, 8, PI / 2);
      }
    }
    [
      [-0.45, -0.75, 0.3, 0.2, 'noteA'],
      [0.52, -0.82, -0.18, 0.14, 'noteB'],
      [0.02, -1.36, 0.06, 0.09, 'noteA']
    ].forEach(function (s) {
      at(k, 'money', 0.28 + s[2], s[0], s[1]);
      const w = 0.44,
        d = 0.2,
        y = s[3] + 0.004;
      k.box('#e6dcbf', 0.88, s[3], 0.4)
        .quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], TOWN.print(s[4]), '#ffffff', [1, 1])
        .box('#b8362a', 0.1, s[3] + 0.006, 0.41);
    });
    k.m = m.m = null;
  }

  /* ---------- vòng phố ---------- */
  const IN = 9.78, // mép trong: bó vỉa đá ngăn mặt gỗ với phố
    OUT = 34,
    LAND = TOP + 0.02,
    HAZE = '#dcc094',
    N = 8, // số hàng ô phố mỗi phía
    PORT = 13.9; // bến cảng bên kia sông
  // tâm hàng ô phố thứ i: năm hàng giữa rộng bằng bàn cờ, từ hàng thứ ba trở ra là các dãy phố bên ngoài
  const lane = function (i) {
    const a = Math.abs(i);
    return Math.sign(i) * (a < 3 ? a * 3.85 : 12.45 + (a - 3) * 3.4);
  };
  // [x, z, nửa bề rộng]: sông Sài Gòn chảy dọc bên phải bàn
  const RIVER = [
    [15.6, -35, 2.4],
    [13.2, -24, 2],
    [12.3, -14, 1.65],
    [12.05, -5, 1.5],
    [12.05, 4, 1.5],
    [12.5, 13, 1.65],
    [14.4, 23, 2.1],
    [17.5, 35, 2.6]
  ];
  const stream = new H.CatmullRomCurve3(
      RIVER.map(function (p) {
        return new H.Vector3(p[0], p[2], p[1]);
      })
    ),
    WET = stream.getPoints(90);
  // còn cách mép nước bao nhiêu; âm là ở dưới nước
  const shore = function (x, z) {
    return WET.reduce(function (m, p) {
      return Math.min(m, Math.hypot(p.x - x, p.z - z) - p.y);
    }, 99);
  };
  function water() {
    const p = [],
      t = [],
      ix = [],
      n = 70;
    for (let i = 0; i <= n; i++) {
      const a = stream.getPointAt(i / n),
        d = stream.getTangentAt(i / n),
        l = Math.hypot(d.x, d.z) || 1;
      [-1, 1].forEach(function (q) {
        p.push(a.x - (d.z / l) * a.y * q, 0, a.z + (d.x / l) * a.y * q);
        t.push((i / n) * 24, q < 0 ? 0 : 1);
      });
      if (i < n)
        [0, 1, 2, 1, 3, 2].forEach(function (j) {
          ix.push(i * 2 + j);
        });
    }
    const q = new H.BufferGeometry();
    q.setAttribute('position', new H.Float32BufferAttribute(p, 3));
    q.setAttribute(
      'normal',
      new H.Float32BufferAttribute(
        p.map(function (_, i) {
          return i % 3 === 1 ? 1 : 0;
        }),
        3
      )
    );
    q.setAttribute('uv', new H.Float32BufferAttribute(t, 2));
    q.setIndex(ix);
    return q;
  }

  const TILE = '#bd6c48',
    RUST = '#a95a40',
    TIN = '#6fa39a',
    SHOPS = ['shopA', 'shopB', 'shopC', 'house'];
  /* Các kiểu ô phố rộng chừng 2,7 × 2,6. put(x, z, xoay, khối) đặt một khối nhà quanh tâm ô và ghi lại để vẽ bóng;
     r: bộ số ngẫu nhiên, far: ở xa thì dựng đơn giản */
  const PLOT = {
    // hai dãy nhà ống đâu lưng
    tubes: function (put, r, far) {
      [0.72, -0.72].forEach(function (z, i) {
        const tin = r() < 0.45,
          n = far ? 3 : 5,
          front = Array.from({ length: n }, function () {
            return SHOPS[Math.floor(r() * 4)];
          });
        put(0, z, i ? PI : 0, {
          w: 2.5,
          d: 0.72,
          h: 0.5 + r() * 0.24,
          f: front,
          b: 'yellow',
          n: n,
          s: 'plain',
          m: 1,
          roof: r() < 0.3 ? 'hip' : 'gable',
          rh: 0.24,
          rc: tin ? TIN : r() < 0.5 ? TILE : RUST,
          rt: tin ? 'tin' : 'tile'
        });
      });
    },
    // cư xá bốn năm tầng, bồn nước trên mái, sau lưng là dãy nhà thấp
    flats: function (put, r, far, k) {
      const h = 1.05 + r() * 0.5;
      put(0, -0.45, 0, {
        w: 2.4,
        d: 0.62,
        h: h,
        f: 'apt',
        n: far ? 4 : 8,
        m: 2,
        roof: 'flat',
        rc: '#c4beae',
        trim: '#dedacb'
      });
      if (!far)
        k.cyl('#8f9a98', 0.1, 0.1, 0.18, 0.7, h, -0.45, 9)
          .cyl('#8f9a98', 0.1, 0.1, 0.18, 0.95, h, -0.45, 9)
          .box('#b1ab9c', 0.34, 0.16, 0.3, -0.6, h, -0.45);
      put(0, 0.72, 0, {
        w: 2.3,
        d: 0.55,
        h: 0.42,
        f: ['shopB', 'old', 'shopC'],
        n: far ? 3 : 5,
        s: 'plain',
        m: 1,
        roof: 'gable',
        rh: 0.2,
        rc: RUST
      });
    },
    // biệt thự Pháp trong vườn cây
    villa: function (put, r) {
      put(0, 0, 0, {
        w: 1.5,
        d: 0.85,
        h: 0.62,
        f: 'villa',
        n: 4,
        s: 'villaSide',
        m: 2,
        roof: 'hip',
        rh: 0.32,
        rc: TILE
      });
      put(r() < 0.5 ? -0.95 : 0.95, -0.55, 0, {
        w: 0.6,
        d: 0.5,
        h: 0.36,
        f: 'yellow',
        n: 2,
        roof: 'hip',
        rh: 0.18,
        rc: RUST
      });
    },
    // tháp nước hình nấm đứng giữa xóm nhà mái tôn
    mushroom: function (put, r, far, k) {
      k.cyl('#d9d0bb', 0.13, 0.19, 1.25, 0.6, 0, -0.5, 10)
        .cyl('#e6ddc8', 0.52, 0.16, 0.3, 0.6, 1.2, -0.5, 14)
        .cyl('#e6ddc8', 0.52, 0.52, 0.24, 0.6, 1.5, -0.5, 14)
        .cyl('#b9b09a', 0.05, 0.54, 0.16, 0.6, 1.74, -0.5, 14);
      put(-0.6, -0.55, 0, {
        w: 1.1,
        d: 0.9,
        h: 0.4,
        f: 'old',
        n: 3,
        s: 'plain',
        roof: 'gable',
        rh: 0.2,
        rc: TIN,
        rt: 'tin'
      });
      put(0, 0.75, 0, { w: 2.4, d: 0.6, h: 0.45, f: SHOPS, n: 5, s: 'plain', m: 1, roof: 'gable', rh: 0.2, rc: TILE });
    },
    // nhà kho bến cảng, mái tôn dài
    ware: function (put) {
      [-0.6, 0.6].forEach(function (z) {
        put(0, z, 0, { w: 2.6, d: 1, h: 0.55, f: 'ware', n: 5, m: 2, roof: 'gable', rh: 0.3, rc: TIN, rt: 'tin' });
      });
    }
  };
  // cần cẩu cảng: bốn chân, buồng lái, tay cần chìa ra sông
  function crane(k, x, z, ry) {
    const C = '#c8843a',
      D = '#7d5a34';
    k.at(x, z, ry, 1, LAND);
    [-0.2, 0.2].forEach(function (a) {
      [-0.2, 0.2].forEach(function (b) {
        k.box(D, 0.05, 0.75, 0.05, a, 0, b);
      });
    });
    k.box(C, 0.5, 0.08, 0.5, 0, 0.72, 0).box(C, 0.3, 0.26, 0.26, 0.04, 0.8, 0).box(D, 0.06, 0.8, 0.06, 0.12, 0.95, 0);
    k.box(C, 1.75, 0.06, 0.07, -0.72, 1.16, 0, 0, 0, -0.42).box(D, 0.012, 0.8, 0.012, -1.46, 0.72, 0);
  }
  // tàu buôn cổ hai tầng, ống khói đỏ viền đen; dài chừng 3
  function ship(k, x, z, ry, s, hull) {
    k.at(x, z, ry, s, LAND + 0.03);
    k.box(hull, 0.62, 0.24, 2.3, 0, 0, 0)
      .box('#a8432f', 0.63, 0.05, 2.31, 0, 0, 0)
      .box('#e6d8b4', 0.56, 0.03, 2.24, 0, 0.24, 0);
    [-1, 1].forEach(function (e) {
      k.cyl(hull, 0.31, 0.31, 0.24, 0, 0, e * 1.15, 12).cyl('#e6d8b4', 0.28, 0.28, 0.03, 0, 0.24, e * 1.15, 12);
    });
    k.box('#fbf5e4', 0.44, 0.17, 0.8, 0, 0.27, 0.45)
      .box('#4c6064', 0.45, 0.05, 0.74, 0, 0.33, 0.45)
      .box('#fbf5e4', 0.36, 0.14, 0.5, 0, 0.44, 0.42)
      .cyl('#b8362a', 0.08, 0.09, 0.26, 0, 0.56, 0.55, 10)
      .cyl('#2b2622', 0.085, 0.085, 0.06, 0, 0.8, 0.55, 10);
    [-0.75, -0.15].forEach(function (q, i) {
      k.box(i ? '#9c6b3c' : '#7d9a6a', 0.38, 0.09, 0.36, 0, 0.27, q);
    });
    k.cyl('#8a6a3c', 0.015, 0.02, 0.75, 0, 0.27, -0.46, 6).box('#8a6a3c', 0.02, 0.02, 0.7, 0, 0.72, -0.7, 0, 0.6);
  }
  // cầu sắt giàn tam giác bắc ngang sông ở z, từ x0 tới x1
  function iron(k, z, x0, x1) {
    const C = '#5f7f7c',
      L = x1 - x0,
      n = 7,
      s = L / n;
    k.at((x0 + x1) / 2, z, 0, 1, LAND);
    k.box('#b9ab8c', L + 0.5, 0.06, 0.62, 0, 0.2, 0);
    [-0.33, 0.33].forEach(function (b) {
      k.box(C, L, 0.045, 0.045, 0, 0.26, b).box(C, L - s, 0.045, 0.045, 0, 0.72, b);
      for (let i = 0; i <= n; i++) if (i && i < n) k.box(C, 0.035, 0.5, 0.035, -L / 2 + i * s, 0.24, b);
      for (let i = 0; i < n; i++)
        k.box(
          C,
          0.035,
          Math.hypot(s, 0.46),
          0.035,
          -L / 2 + (i + 0.5) * s,
          0.49 - Math.hypot(s, 0.46) / 2,
          b,
          0,
          0,
          (i % 2 ? 1 : -1) * Math.atan2(s, 0.46)
        );
    });
    [0.3, 0.7].forEach(function (f) {
      k.box('#a2957a', 0.2, 0.24, 0.72, -L / 2 + L * f, 0, 0);
    });
  }

  // dựng cả vòng phố: { geo: khối nhà, rows: hàng me sát bàn, trees: cây ở xa, mỗi cây [x, z, cỡ], ground: canvas mặt đất, land: hình mặt đất, water: hình dòng sông }
  function ring() {
    const k = new Kit(true),
      r = TOWN.noise(1970),
      trees = [],
      rows = [],
      shade = [], // [x, z, xoay, rộng, sâu, cao]
      lots = [];
    k.m = null;
    // bó vỉa đá quanh mặt gỗ
    [-1, 1].forEach(function (s) {
      k.box('#e2d5b4', 2 * IN + 0.36, 0.1, 0.18, 0, LAND - 0.02, s * (IN + 0.09));
      k.box('#e2d5b4', 0.18, 0.1, 2 * IN, s * (IN + 0.09), LAND - 0.02, 0);
    });
    for (let i = -N; i <= N; i++)
      for (let j = -N; j <= N; j++) {
        const side = Math.max(Math.abs(i), Math.abs(j)),
          x = lane(i),
          z = lane(j),
          R = Math.hypot(x, z);
        if (side < 3) continue; // chỗ của bàn cờ
        const dry = shore(x, z);
        if (dry < 1.55 || R > 29 || (R > 21 && r() < (R - 21) / 10)) continue;
        lots.push([x, z]);
        const far = side > 3,
          port = x > PORT && dry < 3.6,
          q = r(),
          kind = port ? 'ware' : q < 0.5 ? 'tubes' : q < 0.72 ? 'flats' : q < 0.9 || far ? 'villa' : 'mushroom',
          put = function (dx, dz, ry, o) {
            const y0 = k.m;
            k.sub(dx, 0, dz, ry, function () {
              if (far) o.trim = null;
              k.block(o);
            });
            k.m = y0;
            shade.push([x + dx, z + dz, ry, o.w, o.d, o.h + (o.rh || 0) * 0.5]);
          };
        k.at(x, z, 0, 1, LAND);
        PLOT[kind](put, r, far, k);
        if (kind === 'mushroom') shade.push([x + 0.6, z - 0.5, 0, 0.8, 0.8, 1.5]);
        // cây trong vườn và dọc vỉa hè
        const n = far ? (R < 24 ? 2 : 1) : kind === 'villa' ? 6 : 3;
        for (let t = 0; t < n; t++) {
          const edge = kind !== 'villa' || t > 3,
            along = (r() - 0.5) * 2.7,
            rim = (r() < 0.5 ? -1 : 1) * 1.36,
            tx = x + (edge ? (t % 2 ? along : rim) : (r() - 0.5) * 2.4),
            tz = z + (edge ? (t % 2 ? rim : along) : (r() < 0.5 ? -1 : 1) * (0.85 + r() * 0.35));
          if (shore(tx, tz) > 0.25) trees.push([tx, tz, 0.75 + r() * 0.5]);
        }
      }
    // hàng me dọc đại lộ sát bàn cờ, chừa phía sông
    for (let a = -9.6; a <= 9.7; a += 1.6)
      [
        [a, -IN - 0.42],
        [a, IN + 0.42],
        [-IN - 0.42, a]
      ].forEach(function (p) {
        if (shore(p[0], p[1]) > 0.2) rows.push([p[0], p[1], 1.5 + r() * 0.4]);
      });
    iron(k, -5.1, 10.15, 13.95);
    crane(k, 14.05, 0.6, 0);
    crane(k, 14.05, 3.1, 0.25);
    crane(k, 14.15, 6.4, -0.2);
    ship(k, 12.45, 2.3, 0.04, 1, '#3c4a52');
    ship(k, 11.5, -10.4, -0.08, 0.85, '#7c4a2b');
    ship(k, 12.9, 14.6, 0.2, 0.9, '#2f5c58');
    shade.push([14.05, 0.6, 0, 0.5, 0.5, 0.9], [14.05, 3.1, 0, 0.5, 0.5, 0.9]);
    k.m = null;
    const geo = k.geo();
    geo.computeVertexNormals();
    return {
      geo: geo,
      rows: rows,
      trees: trees,
      ground: ground(lots, shade, trees.concat(rows), r),
      land: land(),
      water: water()
    };
  }
  // mặt đất hình vành khuyên vuông, khoét lỗ chỗ mặt bàn gỗ
  function land() {
    const s = new H.Shape();
    s.moveTo(-OUT, -OUT).lineTo(OUT, -OUT).lineTo(OUT, OUT).lineTo(-OUT, OUT).closePath();
    const h = new H.Path();
    h.moveTo(-IN, -IN).lineTo(-IN, IN).lineTo(IN, IN).lineTo(IN, -IN).closePath();
    s.holes.push(h);
    const q = new H.ShapeGeometry(s),
      p = q.attributes.position,
      t = q.attributes.uv;
    for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / (2 * OUT) + 0.5, p.getY(i) / (2 * OUT) + 0.5);
    q.rotateX(-PI / 2);
    return q;
  }
  function ground(lots, shade, trees, r) {
    const PX = 2048,
      c = document.createElement('canvas'),
      k = c.getContext('2d');
    c.width = c.height = PX;
    k.setTransform(PX / (2 * OUT), 0, 0, PX / (2 * OUT), PX / 2, PX / 2);
    // đường nhựa bạc màu, vạch kẻ giữa đường
    k.fillStyle = '#bfae8b';
    k.fillRect(-OUT, -OUT, 2 * OUT, 2 * OUT);
    for (let i = 0; i < 260; i++) {
      k.fillStyle = r() < 0.5 ? 'rgba(120,90,50,.05)' : 'rgba(255,246,215,.07)';
      k.fillRect((r() - 0.5) * 2 * OUT, (r() - 0.5) * 2 * OUT, 1 + r() * 4, 0.5 + r() * 2);
    }
    k.strokeStyle = 'rgba(255,248,224,.75)';
    k.lineWidth = 0.05;
    k.setLineDash([0.45, 0.4]);
    k.beginPath();
    for (let i = -N; i < N; i++) {
      const v = (lane(i) + lane(i + 1)) / 2;
      k.moveTo(v, -OUT);
      k.lineTo(v, OUT);
      k.moveTo(-OUT, v);
      k.lineTo(OUT, v);
    }
    k.stroke();
    k.setLineDash([]);
    // vỉa hè và nền từng ô phố
    lots.forEach(function (p) {
      k.fillStyle = '#e6dabb';
      k.fillRect(p[0] - 1.48, p[1] - 1.48, 2.96, 2.96);
      k.fillStyle = r() < 0.3 ? '#a9b27a' : '#d3c39c';
      k.fillRect(p[0] - 1.28, p[1] - 1.28, 2.56, 2.56);
    });
    // vỉa hè quanh mặt bàn gỗ
    k.fillStyle = '#e6dabb';
    k.fillRect(-IN - 0.72, -IN - 0.72, 2 * IN + 1.44, 2 * IN + 1.44);
    // sông: bờ kè đá, mép nước nông
    [
      [0.42, '#e2d5b4'],
      [0.22, '#a08c66'],
      [0.12, '#6fb3ac']
    ].forEach(function (e) {
      k.fillStyle = e[1];
      WET.forEach(function (p) {
        k.beginPath();
        k.arc(p.x, p.z, p.y + e[0], 0, 7);
        k.fill();
      });
    });
    // bóng nhà đổ theo hướng nắng của board3d.js: vẽ thành vệt nhạt, chỉ một lớp cho cả vòng nên chồng nhau cũng không đậm lên
    const b = document.createElement('canvas'),
      q = b.getContext('2d');
    b.width = b.height = PX / 2;
    q.setTransform(PX / (4 * OUT), 0, 0, PX / (4 * OUT), PX / 4, PX / 4);
    q.fillStyle = '#4a2a10';
    shade.forEach(function (s) {
      for (let i = 0; i <= 6; i++) {
        const f = (i / 6) * s[5];
        q.save();
        q.translate(s[0] + f * 1.04, s[1] - f * 0.63);
        q.rotate(-s[2]);
        q.fillRect(-s[3] / 2, -s[4] / 2, s[3], s[4]);
        q.restore();
      }
    });
    trees.forEach(function (p) {
      q.beginPath();
      q.ellipse(p[0] + 0.16 * p[2], p[1] - 0.1 * p[2], 0.24 * p[2], 0.15 * p[2], -0.55, 0, 7);
      q.fill();
    });
    k.globalAlpha = 0.26;
    k.drawImage(b, -OUT, -OUT, 2 * OUT, 2 * OUT);
    k.globalAlpha = 1;
    // càng xa càng tan vào nắng chiều
    const v = k.createRadialGradient(0, 0, 15, 0, 0, OUT - 1);
    v.addColorStop(0, 'rgba(220,192,148,0)');
    v.addColorStop(1, 'rgba(220,192,148,1)');
    k.fillStyle = v;
    k.fillRect(-OUT, -OUT, 2 * OUT, 2 * OUT);
    return c;
  }
  // cây nhìn từ xa: hai cục lá, không thân
  function tree() {
    const k = new Kit();
    [
      ['#7f9a4c', 0.21, 0.02, 0.25, 0],
      ['#93ad5a', 0.15, 0.1, 0.36, 0.05]
    ].forEach(function (b) {
      k.add(new H.IcosahedronGeometry(b[1], 0), b[0], b[2], b[3], b[4]);
    });
    return k.geo();
  }

  MD.CITY = { desk: desk, ring: ring, tree: tree, PLACE: PLACE, HAZE: HAZE, LAND: LAND };
})(window);
