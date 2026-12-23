/* SaiGonMonopoly: không gian 3D Sài Gòn Đông Dương 19xx (docs/SAIGONOPOLY-PLAN.md, mục 7.8 phần 6).
   desk: 5 cụm đạo cụ thư phòng 19xx trên mặt bàn gỗ gụ vẽ tay Nano Banana (cà phê phin, bộ ấm tách sứ, nhật báo & bút máy, đèn bàn đồng chao xanh, bàn tính & khay tiền cổ).
   ring: bệ bàn gỗ gụ nổi khối sâu 1.32 đơn vị phía trên khu phố cổ Sài Gòn 19xx (nhà phố mái ngói, biệt thự Pháp cổ, đình chùa mái cong 2 tầng, tháp đồng hồ gạch đỏ, thương cảng mái ngói, cầu gỗ & cầu sắt vòm Cầu Mống, đội thuyền buồm cánh dơi gỗ cổ). */
(function (g) {
  'use strict';
  const H = g.THREE,
    MD = g.SGModels;
  if (!H || !MD) return;
  const PI = Math.PI,
    Kit = MD.Kit,
    TOWN = MD.TOWN,
    TOP = -0.6, // mặt bàn gỗ gụ
    BRASS = '#c69a4e',
    MAHOG = '#4a2513',
    MAHOG2 = '#35180a',
    PALE = '#cfd0cc',
    CHINA = '#f6f1e4',
    PLACE = {
      cafe: [-8.38, -4.85],
      teaset: [-8.15, 2.7],
      paper: [-8.48, 5.15],
      lamp: [8.35, -3.55],
      money: [8.32, 3.35]
    };

  /* ---------- 5 cụm đạo cụ thư phòng 19xx trên mặt bàn gỗ gụ ---------- */
  // k: khối dán ảnh chung với khu phố; m: khối sơn bóng, đồng & sứ chung chất liệu quân cờ
  function desk(k, m) {
    k.m = null;
    const at = function (kit, name, ry, dx, dz) {
      const p = PLACE[name];
      return kit.at(p[0] + (dx || 0), p[1] + (dz || 0), ry || 0, 1, TOP);
    };

    // 1. Cà phê sữa đá phin nhôm trên đế gỗ gụ viền đồng + hũ đường thốt nốt
    at(m, 'cafe', 0.35);
    m.cyl(MAHOG, 0.74, 0.78, 0.036, 0, 0, 0, 8)
      .cyl(BRASS, 0.75, 0.75, 0.01, 0, 0.034, 0, 8)
      .cyl(CHINA, 0.63, 0.43, 0.05, 0, 0.036, 0, 26)
      .cyl('#2f7f86', 0.64, 0.63, 0.012, 0, 0.082, 0, 26)
      .cyl(CHINA, 0.58, 0.58, 0.012, 0, 0.086, 0, 26);
    m.cyl('#f3e2bd', 0.28, 0.26, 0.13, 0, 0.092, 0, 20)
      .cyl('#a9743f', 0.295, 0.28, 0.075, 0, 0.22, 0, 20)
      .cyl('#4a2a17', 0.325, 0.295, 0.24, 0, 0.295, 0, 20)
      .cyl('#dfe9e6', 0.34, 0.325, 0.04, 0, 0.535, 0, 20);
    m.cyl(PALE, 0.45, 0.45, 0.028, 0, 0.575, 0, 24)
      .cyl(PALE, 0.265, 0.245, 0.24, 0, 0.6, 0, 22)
      .cyl('#d8d8d4', 0.295, 0.295, 0.024, 0, 0.84, 0, 22)
      .cyl('#cfd0cc', 0.048, 0.068, 0.05, 0, 0.86, 0, 10);
    m.box(PALE, 0.28, 0.024, 0.08, 0.38, 0.72, 0);
    m.box(PALE, 0.82, 0.014, 0.042, 0.08, 0.105, 0.47, 0.24).ball(PALE, 0.07, 0.46, 0.118, 0.38, 8);
    at(m, 'cafe', 0, 0.28, 1.35);
    m.cyl('#8a4a2c', 0.24, 0.2, 0.24, 0, 0, 0, 16)
      .cyl('#c98a4a', 0.25, 0.25, 0.032, 0, 0.23, 0, 16)
      .cyl('#e9d9b0', 0.19, 0.19, 0.012, 0, 0.258, 0, 16);

    // 2. Bộ ấm trà & tách sứ men xanh trên khay gỗ riêng
    at(m, 'teaset', 0.28);
    m.box(MAHOG, 1.46, 0.045, 0.98, 0, 0, 0)
      .box('#6a3a20', 1.34, 0.016, 0.86, 0, 0.04, 0)
      .box(BRASS, 1.48, 0.014, 0.03, 0, 0.042, 0.48)
      .box(BRASS, 1.48, 0.014, 0.03, 0, 0.042, -0.48);
    m.cyl(CHINA, 0.23, 0.28, 0.16, -0.26, 0.055, -0.02, 20)
      .cyl(CHINA, 0.15, 0.23, 0.12, -0.26, 0.215, -0.02, 20)
      .cyl('#38748f', 0.24, 0.24, 0.024, -0.26, 0.19, -0.02, 20)
      .cyl(CHINA, 0.14, 0.16, 0.03, -0.26, 0.335, -0.02, 16)
      .ball('#38748f', 0.042, -0.26, 0.38, -0.02, 10)
      .cyl(CHINA, 0.03, 0.055, 0.24, -0.02, 0.17, -0.02, 10, 0, -0.82)
      .tor(CHINA, 0.12, 0.024, -0.5, 0.2, -0.02, 0, 0, PI * 2, 12);
    m.cyl(CHINA, 0.26, 0.18, 0.028, 0.36, 0.055, 0.08, 20)
      .cyl('#38748f', 0.264, 0.26, 0.008, 0.36, 0.08, 0.08, 20)
      .cyl(CHINA, 0.18, 0.12, 0.16, 0.36, 0.075, 0.08, 18)
      .cyl('#38748f', 0.184, 0.18, 0.012, 0.36, 0.228, 0.08, 18)
      .cyl('#c47c32', 0.155, 0.155, 0.006, 0.36, 0.232, 0.08, 18)
      .tor(CHINA, 0.058, 0.016, 0.54, 0.16, 0.08, 0, 0, PI * 2, 10);

    // 3. Tờ Sài Gòn Nhật Báo gấp gọn + cây bút máy cổ
    at(k, 'paper', 0.22);
    [
      [1.6, 1.18, 0, 0, 0],
      [1.56, 1.14, 0.03, 0.024, 0.04]
    ].forEach(function (s, i) {
      k.sub(s[2], 0, s[2], s[4], function () {
        const w = s[0] / 2,
          d = s[1] / 2,
          y = s[3] + 0.026;
        k.box('#d9cba6', s[0], 0.024, s[1], 0, s[3], 0);
        if (i) k.quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], TOWN.print('news'), '#ffffff', [1, 1]);
      });
    });
    at(m, 'paper', -0.45, 0.62, -0.78);
    m.cyl('#2a1d17', 0.032, 0.028, 0.72, 0, 0.03, 0, 10, PI / 2)
      .cyl(BRASS, 0.035, 0.035, 0.05, 0, 0.03, 0.06, 10, PI / 2)
      .cyl(BRASS, 0.008, 0.026, 0.14, 0, 0.03, 0.42, 8, PI / 2);

    // 4. Đèn bàn đồng cổ 19xx chao thuỷ tinh xanh ngọc (vòm úp kín + mặt sáng ấm)
    at(m, 'lamp', -0.62);
    m.cyl('#9a7332', 0.44, 0.48, 0.045, 0, 0, 0, 24)
      .cyl(BRASS, 0.36, 0.42, 0.045, 0, 0.045, 0, 24)
      .cyl('#a8803c', 0.19, 0.3, 0.055, 0, 0.09, 0, 20)
      .cyl(BRASS, 0.042, 0.06, 0.56, 0, 0.14, 0, 12)
      .ball(BRASS, 0.08, 0, 0.46, 0, 10)
      .cyl(BRASS, 0.034, 0.04, 0.34, 0, 0.7, -0.05, 10, -0.35)
      .ball(BRASS, 0.06, 0, 0.96, -0.1, 10)
      .box(BRASS, 0.94, 0.026, 0.026, 0, 0.96, -0.1)
      .cyl(BRASS, 0.02, 0.02, 0.24, -0.47, 0.78, -0.18, 8, 0.55)
      .cyl(BRASS, 0.02, 0.02, 0.24, 0.47, 0.78, -0.18, 8, 0.55);
    const outerHood = new H.CylinderGeometry(0.26, 0.26, 0.92, 18, 1, false, 0, PI);
    outerHood.rotateZ(PI / 2);
    m.sub(0, 0.78, -0.22, 0, function () {
      m.add(outerHood, '#116b52', 0, 0, 0, 0.28);
      m.box('#fff4c4', 0.86, 0.025, 0.44, 0, -0.02, 0.01, 0.28);
    });
    [-0.48, 0.48].forEach(function (x) {
      m.ball(BRASS, 0.055, x, 0.79, -0.22, 8);
    });
    m.cyl(BRASS, 0.008, 0.008, 0.26, 0.16, 0.44, -0.14, 6).ball(BRASS, 0.032, 0.16, 0.43, -0.14, 8);

    // 5. Bàn tính gỗ gụ & khay gỗ đựng 3 xấp giấy bạc cổ
    at(m, 'money', 0.24, -0.06, 0.48);
    const W = 1.66,
      D = 0.9;
    [-1, 1].forEach(function (s) {
      m.box(MAHOG, W, 0.12, 0.07, 0, 0, (s * D) / 2);
      m.box(MAHOG, 0.07, 0.12, D, (s * W) / 2, 0, 0);
    });
    m.box(MAHOG, W, 0.1, 0.05, 0, 0.005, -0.16);
    for (let i = 0; i < 9; i++) {
      const x = -0.7 + i * 0.175;
      m.box('#c9a052', 0.016, 0.016, D, x, 0.055, 0);
      for (let j = 0; j < 6; j++) {
        const up = j < 2,
          z = up ? -0.37 + j * 0.072 + (i % 3 === 0 ? 0.03 : 0) : -0.06 + (j - 2) * 0.082 + (i * 5 + j > 24 ? 0.12 : 0);
        m.cyl(i % 3 === 1 ? '#8a2618' : '#2a170d', 0.068, 0.068, 0.058, x, 0.033, z, 8, PI / 2);
      }
    }
    at(m, 'money', 0.18, 0.02, -0.98);
    m.box(MAHOG, 1.98, 0.04, 1.24, 0, 0, 0).box('#6a3a20', 1.86, 0.012, 1.12, 0, 0.038, 0);
    [
      [-0.44, -0.84, 0.26, 0.2, 'noteA'],
      [0.48, -0.92, -0.16, 0.15, 'noteB'],
      [0.02, -1.32, 0.06, 0.1, 'noteA']
    ].forEach(function (s) {
      at(k, 'money', 0.18 + s[2], s[0], s[1]);
      const w = 0.43,
        d = 0.195,
        y = 0.048 + s[3] + 0.004;
      k.box('#e6dcbf', 0.86, s[3], 0.39, 0, 0.048, 0)
        .quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], TOWN.print(s[4]), '#ffffff', [1, 1])
        .box('#b8362a', 0.1, s[3] + 0.006, 0.4, 0, 0.048, 0);
    });
    k.m = m.m = null;
  }

  /* ---------- vòng phố cổ Sài Gòn Đông Dương 19xx phía dưới bệ bàn gỗ gụ ---------- */
  const IN = 9.78,
    OUT = 35,
    LAND = -1.92, // phố cổ nằm sâu 1.32 đơn vị dưới mặt bàn gỗ -> thị sai và chiều sâu điện ảnh rõ rệt!
    HAZE = '#e6c999',
    N = 8,
    PORT = 13.9;
  const lane = function (i) {
    const a = Math.abs(i);
    return Math.sign(i) * (a < 3 ? a * 3.85 : 12.65 + (a - 3) * 3.45);
  };
  const RIVER = [
    [15.0, -36, 2.3],
    [12.7, -24, 1.95],
    [11.8, -14, 1.7],
    [11.35, -5, 1.65],
    [11.35, 4, 1.65],
    [11.85, 13, 1.75],
    [14.0, 23, 2.15],
    [17.2, 36, 2.6]
  ];
  const stream = new H.CatmullRomCurve3(
      RIVER.map(function (p) {
        return new H.Vector3(p[0], p[2], p[1]);
      })
    ),
    WET = stream.getPoints(90);
  const shore = function (x, z) {
    return WET.reduce(function (m, p) {
      return Math.min(m, Math.hypot(p.x - x, p.z - z) - p.y);
    }, 99);
  };
  function water() {
    const p = [],
      t = [],
      ix = [],
      n = 72;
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

  // Bệ bàn gỗ gụ chạm nổi khối & viền đồng (không có chân bàn theo yêu cầu, thả chiều sâu xuống mặt phố cổ 19xx)
  function plinth(k) {
    const drop = TOP - LAND,
      span = IN * 2;
    k.m = null;
    [0, 1, 2, 3].forEach(function (s) {
      k.at(0, 0, (s * PI) / 2, 1, LAND);
      // 1. Chỉ đồng cổ ôm mép trên mặt bàn gỗ
      k.box(BRASS, span + 0.34, 0.06, 0.14, 0, drop - 0.03, IN + 0.07);
      // 2. Viền bàn gỗ gụ vát tầng nhô ra
      k.box(MAHOG, span + 0.5, 0.26, 0.3, 0, drop - 0.29, IN + 0.11);
      k.box('#6b381d', span + 0.54, 0.055, 0.32, 0, drop - 0.09, IN + 0.12);
      // 3. Yếm gỗ trầm giật lùi vào + phào đồng chạm
      k.box(MAHOG2, span + 0.16, drop - 0.38, 0.22, 0, 0.12, IN - 0.02);
      k.box(BRASS, span + 0.24, 0.045, 0.06, 0, drop - 0.38, IN + 0.07);
      // 4. Bậc đá Đông Dương chạm đại lộ lát đá
      k.box('#d5c4a3', span + 0.68, 0.14, 0.38, 0, 0, IN + 0.12);
      k.box('#b29e7a', span + 0.42, 0.08, 0.28, 0, 0.14, IN + 0.08);
      // 5. Trụ góc gỗ gụ nạm đồng
      k.box(MAHOG, 0.58, drop + 0.04, 0.58, IN + 0.06, 0, IN + 0.06);
      k.box(BRASS, 0.62, 0.075, 0.62, IN + 0.06, drop - 0.03, IN + 0.06);
    });
    k.m = null;
  }

  const TILE = '#be623c',
    RUST = '#9f4b32',
    AGED = '#88533b',
    SHOPS = ['shopA', 'shopB', 'shopC', 'house'];
  // 5 kiểu kiến trúc Sài Gòn 19xx hoài cổ (KHÔNG chung cư hiện đại, KHÔNG nhà kho tôn công nghiệp!)
  const PLOT = {
    // 1. Dãy phố cổ Đông Dương 2–3 tầng mái ngói đỏ/ngói nâu đất nung + mái hiên vải sọc & ban công
    shophouse: function (put, r, far, k) {
      [0.74, -0.74].forEach(function (z, i) {
        const n = far ? 3 : 5,
          h = 0.92 + r() * 0.52,
          front = Array.from({ length: n }, function () {
            return SHOPS[Math.floor(r() * 4)];
          });
        put(0, z, i ? PI : 0, {
          w: 2.55,
          d: 0.78,
          h: h,
          f: front,
          b: 'yellow',
          n: n,
          s: 'plain',
          m: 1,
          roof: r() < 0.38 ? 'hip' : 'gable',
          rh: 0.32 + r() * 0.1,
          rc: r() < 0.45 ? TILE : r() < 0.8 ? RUST : AGED,
          rt: 'tile'
        });
        if (!far) {
          const awCol = r() < 0.5 ? '#b33829' : '#2a6f6b';
          k.box(awCol, 2.38, 0.05, 0.24, 0, 0.38, z + (i ? -0.44 : 0.44));
          k.box('#efe0bc', 2.42, 0.06, 0.14, 0, 0.74, z + (i ? -0.41 : 0.41));
        }
      });
    },
    // 2. Biệt thự Pháp cổ 19xx tường vàng kem mái ngói dốc + tường rào gạch cổ & dừa kiểng
    villa: function (put, r, far, k) {
      put(0, -0.05, 0, {
        w: 1.66,
        d: 0.96,
        h: 1.05 + r() * 0.24,
        f: 'villa',
        n: 4,
        s: 'villaSide',
        m: 2,
        roof: 'hip',
        rh: 0.44,
        rc: TILE
      });
      put(r() < 0.5 ? -0.92 : 0.92, -0.58, 0, {
        w: 0.68,
        d: 0.56,
        h: 0.62,
        f: 'yellow',
        n: 2,
        roof: 'hip',
        rh: 0.25,
        rc: RUST
      });
      if (!far) {
        k.box('#e2d2ae', 2.6, 0.15, 0.07, 0, 0, 1.24)
          .box('#e2d2ae', 2.6, 0.15, 0.07, 0, 0, -1.24)
          .box('#e2d2ae', 0.07, 0.15, 2.5, -1.27, 0, 0)
          .box('#e2d2ae', 0.07, 0.15, 2.5, 1.27, 0, 0);
        k.sub(0.95, 0, 0.82, r() * 6, function () {
          TOWN.BLD.palm(k, 0.72);
        });
      }
    },
    // 3. Đình / Chùa cổ & Hội quán Chợ Lớn mái chồng diêm 2 tầng đỏ son & ngói cổ kính
    pagoda: function (put, r, far, k) {
      // nền bậc tam cấp đá
      k.box('#d8c8a6', 2.3, 0.14, 1.7, 0, 0, -0.05);
      // tầng 1 sơn son tường vàng cổ
      put(0, -0.05, 0, {
        w: 1.95,
        d: 1.28,
        y: 0.14,
        h: 0.78,
        f: 'bt',
        n: 5,
        s: 'yellow',
        m: 2,
        roof: 'hip',
        rh: 0.36,
        over: 0.18,
        rc: '#b83c2a',
        trim: '#f0d596'
      });
      // tầng 2 mái chồng diêm thu nhỏ có chóp đồng
      put(0, -0.05, 0, {
        w: 1.18,
        d: 0.76,
        y: 1.18,
        h: 0.42,
        f: 'bt',
        n: 3,
        s: 'yellow',
        m: 1,
        roof: 'hip',
        rh: 0.38,
        over: 0.16,
        rc: '#c4462f',
        trim: '#f2c651'
      });
      k.cyl('#d9a441', 0.012, 0.032, 0.24, 0, 1.96, -0.05, 6);
      if (!far) {
        // cổng tam quan cổ phía trước
        [-0.48, 0.48].forEach(function (px) {
          k.box('#9e3124', 0.12, 0.65, 0.12, px, 0, 1.05);
        });
        k.box('#b83c2a', 1.28, 0.14, 0.24, 0, 0.62, 1.05);
      }
    },
    // 4. Lầu gạch đỏ / Tháp đồng hồ kiểu Đông Dương 19xx vươn cao tạo đường chân trời cổ điển
    clocktower: function (put, r, far, k) {
      put(0, 0.35, 0, {
        w: 2.35,
        d: 1.05,
        h: 1.05,
        f: 'post',
        n: 5,
        s: 'yellow',
        m: 2,
        roof: 'hip',
        rh: 0.36,
        rc: TILE,
        trim: '#f2e4c2'
      });
      // tháp gạch đỏ 19xx vươn lên 2.55 đơn vị
      put(-0.55, -0.5, 0, {
        w: 0.78,
        d: 0.78,
        h: 2.05,
        f: 'brick',
        n: 2,
        s: 'brick',
        m: 2,
        roof: 'hip',
        rh: 0.52,
        over: 0.12,
        rc: RUST,
        trim: '#f2e4c2'
      });
      k.cyl('#d9a441', 0.012, 0.028, 0.3, -0.55, 2.55, -0.5, 6);
      // mặt đồng hồ cổ tròn kem trên tháp
      k.cyl('#fbf2da', 0.17, 0.17, 0.03, -0.55, 1.72, -0.1, 14, PI / 2);
      if (!far) {
        put(0.72, -0.62, 0, { w: 1.05, d: 0.72, h: 0.72, f: 'old', n: 3, roof: 'gable', rh: 0.28, rc: AGED });
      }
    },
    // 5. Thương cảng & nhà kho gạch mái ngói cổ dọc bờ sông
    godown: function (put, r, far) {
      [-0.64, 0.64].forEach(function (z) {
        put(0, z, 0, {
          w: 2.55,
          d: 0.96,
          h: 0.92,
          f: 'bt',
          n: far ? 3 : 5,
          s: 'brick',
          m: 2,
          roof: 'hip',
          rh: 0.42,
          rc: r() < 0.5 ? RUST : AGED,
          trim: '#eadcb8'
        });
      });
    },
    /* ----- 5 ĐỊA DANH NỔI TIẾNG SÀI GÒN – GIA ĐỊNH 19xx (đặt đúng vùng nhìn thấy quanh bàn gỗ!) ----- */
    // A. Lăng Ông Bà Chiểu (Lăng Tả Quân Lê Văn Duyệt — Gia Định): Tam Quan 3 cửa + chánh điện mái chồng diêm đỏ son
    langong: function (put, r, far, k) {
      // sân gạch đất nung & tường bao cổ màu vàng đất
      k.box('#c89f72', 2.8, 0.08, 2.75, 0, 0, 0)
        .box('#dec79a', 2.8, 0.18, 0.08, 0, 0.08, -1.34)
        .box('#dec79a', 0.08, 0.18, 2.7, -1.36, 0.08, 0)
        .box('#dec79a', 2.8, 0.18, 0.08, 0, 0.08, 1.34);
      // cổng Tam Quan 3 vòm nổi tiếng mặt hướng về phía đại lộ (+x)
      k.box('#e6c98e', 0.24, 0.86, 1.56, 1.18, 0.08, 0)
        .box('#9e2c22', 0.28, 0.16, 1.72, 1.18, 0.92, 0)
        .box('#b83c2a', 0.36, 0.18, 1.12, 1.18, 1.08, 0)
        .box('#d9a441', 0.14, 0.12, 0.56, 1.18, 1.26, 0);
      [-0.48, 0, 0.48].forEach(function (pz) {
        k.box('#5a2618', 0.28, 0.52, 0.28, 1.18, 0.08, pz);
      });
      // điện thờ chính 2 tầng mái chồng diêm cổ kính + long phụng vàng trên đỉnh mái
      put(-0.28, 0, PI / 2, {
        w: 1.98,
        d: 1.25,
        y: 0.08,
        h: 0.78,
        f: 'bt',
        n: 5,
        s: 'yellow',
        m: 2,
        roof: 'hip',
        rh: 0.4,
        over: 0.2,
        rc: '#b33827',
        trim: '#f0d494'
      });
      put(-0.28, 0, PI / 2, {
        w: 1.22,
        d: 0.76,
        y: 1.2,
        h: 0.44,
        f: 'bt',
        n: 3,
        s: 'yellow',
        m: 1,
        roof: 'hip',
        rh: 0.42,
        over: 0.18,
        rc: '#c4462f',
        trim: '#f2c651'
      });
      // đôi rồng chầu nguyệt vàng trên sống mái
      k.box('#e5b94c', 0.1, 0.12, 0.72, -0.28, 2.04, 0).ball('#f2c651', 0.085, -0.28, 2.16, 0, 8);
      // 2 đèn lồng đỏ & cây dừa kiểng sân Lăng
      [-0.86, 0.86].forEach(function (lz) {
        k.ball('#d83b28', 0.08, 1.18, 0.76, lz, 8);
      });
      k.sub(0.55, 0.08, -0.95, 0.8, function () {
        TOWN.BLD.palm(k, 0.78);
      });
    },
    // B. Nhà Thờ Tân Định (1876 — Nhà Thờ Màu Hồng biểu tượng Sài Gòn – Gia Định!)
    tandinh: function (put, r, far, k) {
      const PINK = '#d68989',
        PINK2 = '#c27173',
        CREAM = '#f7ebd4';
      k.box('#d8c8a8', 2.75, 0.08, 2.45, 0, 0, 0);
      // thân giáo đường dài màu hồng phấn cổ điển & mái ngói đỏ trầm
      k.box(PINK, 1.85, 0.92, 1.02, -0.32, 0.08, 0)
        .box(CREAM, 1.9, 0.08, 1.08, -0.32, 0.96, 0)
        .gable('#9e4c3c', 1.88, 0.42, 1.08, -0.32, 1.04, 0, PI / 2);
      // cánh ngang & mái phụ
      k.box(PINK2, 0.66, 0.74, 1.56, -0.45, 0.08, 0).gable('#9e4c3c', 0.68, 0.3, 1.6, -0.45, 0.82, 0);
      // mặt tiền Gothic hồng + viền trắng kem hướng ra đại lộ (+x)
      k.box(PINK, 0.44, 1.25, 1.18, 0.68, 0.08, 0)
        .box(CREAM, 0.48, 0.08, 1.24, 0.68, 0.68, 0)
        .box(CREAM, 0.48, 0.08, 1.24, 0.68, 1.3, 0)
        // cửa vòm chính & cửa hoa hồng tròn
        .box('#5a3228', 0.14, 0.44, 0.28, 0.88, 0.08, 0)
        .cyl(CREAM, 0.14, 0.14, 0.08, 0.89, 0.96, 0, 12, 0, PI / 2);
      // hai tháp chuông phụ hai bên
      [-0.46, 0.46].forEach(function (tz) {
        k.box(PINK2, 0.32, 1.52, 0.32, 0.7, 0.08, tz)
          .box(CREAM, 0.36, 0.06, 0.36, 0.7, 1.58, tz)
          .cyl(PINK, 0.015, 0.17, 0.56, 0.7, 1.62, tz, 6);
      });
      // tháp chuông chính màu hồng vươn cao 2.78 đơn vị + chóp nhọn & thánh giá đồng!
      k.box(PINK, 0.46, 1.88, 0.46, 0.68, 0.08, 0)
        .box(CREAM, 0.52, 0.08, 0.52, 0.68, 1.94, 0)
        .cyl(PINK2, 0.02, 0.26, 0.78, 0.68, 2.0, 0, 8)
        .cyl('#e5b94c', 0.012, 0.016, 0.22, 0.68, 2.74, 0, 6)
        .box('#e5b94c', 0.018, 0.024, 0.14, 0.68, 2.86, 0);
    },
    // C. Nhà Hát Lớn Sài Gòn (1898 — Kiến trúc Pháp cổ vòm đá & mái xanh rêu cổ điển)
    opera: function (put, r, far, k) {
      const STONE = '#efe0be',
        TRIM = '#faf2dc',
        DOME = '#577d78';
      k.box('#d5c4a2', 2.8, 0.1, 2.6, 0, 0, 0);
      // khối thân chữ nhật lớn + mái vòm cong Pháp cổ màu xanh đá phiến
      put(-0.22, 0, PI / 2, {
        w: 1.95,
        d: 1.5,
        y: 0.1,
        h: 0.95,
        f: 'post',
        n: 6,
        s: 'villaSide',
        m: 3,
        roof: 'hip',
        rh: 0.44,
        over: 0.12,
        rc: DOME,
        trim: TRIM
      });
      // sảnh vòm mặt tiền nổi bật hướng về phía bàn cờ (+x) + bậc thang đá rộng
      k.box(STONE, 0.48, 0.14, 1.48, 0.85, 0.06, 0)
        .box(STONE, 0.42, 0.88, 1.36, 0.68, 0.18, 0)
        .box(TRIM, 0.48, 0.1, 1.46, 0.68, 1.04, 0);
      // 3 cửa vòm lớn & vòm mái bán nguyệt biểu tượng Nhà Hát Lớn
      [-0.42, 0, 0.42].forEach(function (az) {
        k.box('#4e3828', 0.12, 0.56, 0.26, 0.86, 0.18, az);
      });
      const arch = new H.CylinderGeometry(0.46, 0.46, 0.48, 14, 1, false, 0, PI);
      arch.rotateZ(PI / 2);
      arch.rotateY(PI / 2);
      k.add(arch, DOME, 0.66, 1.12, 0);
      k.cyl('#d9a441', 0.015, 0.025, 0.2, 0.66, 1.56, 0, 6);
    },
    // D. Dinh Norodom cổ (1873 — Dinh Thống Đốc Gia Định, đối xứng vòm trung tâm & vườn cau)
    norodom: function (put, r, far, k) {
      k.box('#d8c7a4', 2.9, 0.08, 2.5, 0, 0, 0);
      put(0, -0.25, 0, {
        w: 2.65,
        d: 1.05,
        y: 0.08,
        h: 0.92,
        f: 'villa',
        n: 7,
        s: 'villaSide',
        m: 2,
        roof: 'hip',
        rh: 0.36,
        over: 0.12,
        rc: TILE,
        trim: '#fbf3de'
      });
      // sảnh trung tâm vòm cao & mái vòm đồng
      put(0, 0.15, 0, {
        w: 0.92,
        d: 0.56,
        y: 0.08,
        h: 1.18,
        f: 'post',
        n: 3,
        s: 'yellow',
        m: 1,
        roof: 'hip',
        rh: 0.34,
        over: 0.08,
        rc: '#5a807a',
        trim: '#fbf3de'
      });
      k.cyl('#d9a441', 0.014, 0.02, 0.35, 0, 1.58, 0.15, 6);
    },
    // E. Bến Nhà Rồng (1863 — Thương Cảng Sài Gòn bên sông với mái ngói cong Lưỡng Long Chầu Nguyệt!)
    nharong: function (put, r, far, k) {
      k.box('#d8c7a4', 2.4, 0.1, 2.2, 0, 0, 0);
      // khối nhà thuộc địa tường vàng đất vòm cửa kiểu Pháp
      put(0, 0, -PI / 2, {
        w: 1.95,
        d: 1.15,
        y: 0.1,
        h: 0.96,
        f: 'villa',
        n: 5,
        s: 'villaSide',
        m: 2,
        roof: 'hip',
        rh: 0.44,
        over: 0.18,
        rc: '#b8462f',
        trim: '#f5e4be'
      });
      // mái phụ chồng tầng + đôi rồng chầu mặt trăng trên nóc nhà Bến Nhà Rồng!
      put(0, 0, -PI / 2, {
        w: 1.15,
        d: 0.62,
        y: 1.38,
        h: 0.24,
        f: 'bt',
        n: 3,
        s: 'yellow',
        m: 1,
        roof: 'hip',
        rh: 0.28,
        over: 0.14,
        rc: '#c44d33',
        trim: '#f2c651'
      });
      k.box('#e5b94c', 0.1, 0.14, 0.85, 0, 1.9, 0).ball('#f2c651', 0.095, 0, 2.02, 0, 8);
    }
  };

  // Cầu tàu gỗ cổ 19xx (thay thế hoàn toàn cần cẩu sắt công nghiệp hiện đại!)
  function pier(k, x, z, ry) {
    const W = '#6e4526',
      P = '#4a2b14';
    k.at(x, z, ry, 1, LAND);
    // sàn ván gỗ vươn ra mặt sông
    k.box(W, 2.1, 0.07, 0.86, -0.65, 0.26, 0).box('#8a5a34', 2.05, 0.02, 0.78, -0.65, 0.33, 0);
    // 8 cọc gỗ lim cắm xuống nước + cọc buộc dây thừng
    [-1.55, -0.95, -0.35, 0.25].forEach(function (px) {
      [-0.36, 0.36].forEach(function (pz) {
        k.cyl(P, 0.055, 0.065, 0.46, px, 0, pz, 6);
      });
    });
    // đèn lồng gỗ đầu cầu tàu
    k.cyl(P, 0.025, 0.032, 0.62, -1.62, 0.32, 0.34, 6).ball('#ffe49e', 0.075, -1.62, 0.96, 0.34, 8);
  }

  // Thuyền buồm gỗ cổ Đông Dương 19xx tĩnh đặt gọn trên mặt sông (không chạy lồng nhau, gộp chung R.geo = 0 draw call!)
  function addJunk(k, x, z, ry, s, sailColor) {
    const HULL = '#5a2f16',
      TRIM = '#a93424',
      DECK = '#d7ba86',
      MAST = '#472310',
      SAIL = sailColor || '#bf6f3a';
    k.at(x, z, ry, s || 1, LAND + 0.05);
    // thân thuyền gỗ thon hai đầu liền mạch (không có cục nón thò ra lệch tâm!)
    k.box(HULL, 0.66, 0.22, 1.85, 0, 0, 0)
      .box(HULL, 0.44, 0.22, 0.42, 0, 0.02, 1.12)
      .box(HULL, 0.22, 0.24, 0.34, 0, 0.05, 1.44)
      .box(HULL, 0.48, 0.26, 0.44, 0, 0.04, -1.08)
      .box(TRIM, 0.69, 0.055, 1.88, 0, 0.21, 0)
      .box(DECK, 0.58, 0.03, 1.76, 0, 0.23, 0)
      .box(HULL, 0.5, 0.16, 0.38, 0, 0.26, -0.92)
      .box(TRIM, 0.53, 0.045, 0.4, 0, 0.41, -0.92);
    // mui vòm tre lợp lá giữa thuyền
    const cab = new H.CylinderGeometry(0.24, 0.24, 0.68, 10, 1, false, 0, PI);
    cab.rotateZ(PI / 2);
    cab.rotateY(PI / 2);
    k.add(cab, '#cfa968', 0, 0.28, -0.22);
    // cột buồm chính + cánh buồm cánh dơi 5 nan tre căng gió
    k.cyl(MAST, 0.024, 0.04, 1.98, 0, 0.24, 0.18, 6);
    const addSail = function (z0, y0, w, h, ang, col) {
      k.sub(0, y0, z0, ang, function () {
        k.box(col, 0.022, h, w, 0, h / 2, 0, 0.06, 0, 0.05);
        for (let b = 0; b < 5; b++) {
          const by = 0.08 + (b / 4) * (h - 0.14);
          k.box(MAST, 0.032, 0.02, w + 0.05, 0, by, 0, 0.06, 0, 0.05);
        }
      });
    };
    addSail(0.2, 0.5, 1.08, 1.44, 0.22, SAIL);
    k.cyl(MAST, 0.018, 0.03, 1.32, 0, 0.26, 0.88, 6, 0.08);
    addSail(0.88, 0.46, 0.66, 0.88, 0.18, '#ebd9b2');
  }

  // ghe tam bản gỗ nhỏ neo cạnh cầu tàu (không chạm sàn gỗ cầu tàu)
  function sampan(k, x, z, ry) {
    k.at(x, z, ry, 1.35, LAND + 0.045);
    k.box('#6a3c1d', 0.24, 0.075, 0.72, 0, 0, 0)
      .box('#6a3c1d', 0.14, 0.08, 0.24, 0, 0.01, 0.44)
      .box('#6a3c1d', 0.14, 0.08, 0.24, 0, 0.01, -0.44);
    const hood = new H.CylinderGeometry(0.1, 0.1, 0.3, 8, 1, false, 0, PI);
    hood.rotateZ(PI / 2);
    hood.rotateY(PI / 2);
    k.add(hood, '#d2b070', 0, 0.075, -0.04);
  }

  // cầu sắt vòm xanh cổ kiểu Cầu Mống 1894 (có mố đá nối bờ)
  function iron(k, z, x0, x1) {
    const C = '#2a6861',
      L = x1 - x0,
      n = 8,
      s = L / n;
    k.at((x0 + x1) / 2, z, 0, 1, LAND);
    [-L / 2 - 0.35, L / 2 + 0.35].forEach(function (mx) {
      k.box('#c7b99a', 0.78, 0.44, 1.04, mx, 0, 0).box('#e4d8ba', 0.84, 0.08, 1.1, mx, 0.44, 0);
    });
    k.box('#b7a88a', L + 0.6, 0.08, 0.76, 0, 0.36, 0);
    [-0.4, 0.4].forEach(function (b) {
      k.box(C, L + 0.1, 0.055, 0.055, 0, 0.42, b);
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          x = -L / 2 + i * s,
          arch = Math.sin(u * PI) * 0.76;
        if (i > 0 && i < n) k.box(C, 0.042, arch + 0.12, 0.042, x, 0.42, b);
        if (i < n) {
          const u2 = (i + 1) / n,
            a2 = Math.sin(u2 * PI) * 0.76,
            dy = a2 - arch,
            seg = Math.hypot(s, dy);
          k.box(C, seg + 0.03, 0.055, 0.055, x + s / 2, 0.48 + (arch + a2) / 2, b, 0, 0, Math.atan2(dy, s));
        }
      }
    });
    [-0.24, 0.24].forEach(function (f) {
      k.box('#9d9075', 0.26, 0.38, 0.86, f * L, 0, 0);
    });
  }

  // dựng toàn bộ vòng phố cổ 19xx: { geo, rows, trees, ground, land, water, stream }
  function ring(cityArt) {
    const k = new Kit(true),
      r = TOWN.noise(1930),
      rows = [],
      trees = [],
      shade = [],
      lots = [];
    plinth(k);
    // Các địa danh nổi tiếng Sài Gòn – Gia Định 19xx ghim đúng vào những ô dễ thấy nhất quanh bàn gỗ!
    const LANDMARKS = {
      '-3,-1': 'langong', // Lăng Ông Bà Chiểu (Gia Định) — góc trên trái mở rộng
      '-3,0': 'tandinh', // Nhà Thờ Tân Định màu hồng 1876 — ngay giữa bên trái
      '-3,1': 'opera', // Nhà Hát Lớn Sài Gòn 1898 — phía dưới bên trái cạnh nhật báo
      '0,-3': 'norodom', // Dinh Norodom cổ 1873 — trung tâm phía trên bàn
      '1,-3': 'pagoda' // Hội quán Chợ Lớn mái chồng diêm — góc trên phải
    };
    for (let i = -N; i <= N; i++)
      for (let j = -N; j <= N; j++) {
        const side = Math.max(Math.abs(i), Math.abs(j)),
          x = lane(i),
          z = lane(j),
          R = Math.hypot(x, z),
          mark = LANDMARKS[i + ',' + j];
        if (side < 3) continue;
        const dry = shore(x, z);
        if (!mark && (dry < 1.55 || R > 29.5 || (R > 21.5 && r() < (R - 21.5) / 10))) continue;
        lots.push([x, z]);
        const far = side > 3 && !mark,
          port = x > PORT && dry < 3.8,
          q = r(),
          kind =
            mark ||
            (port
              ? 'godown'
              : q < 0.44
                ? 'shophouse'
                : q < 0.72
                  ? 'villa'
                  : q < 0.87 && !far
                    ? 'pagoda'
                    : 'clocktower'),
          put = function (dx, dz, ry, o) {
            const y0 = k.m;
            k.sub(dx, 0, dz, ry, function () {
              if (far) o.trim = null;
              k.block(o);
            });
            k.m = y0;
            shade.push([x + dx, z + dz, ry, o.w, o.d, (o.y || 0) + o.h + (o.rh || 0) * 0.5]);
          };
        k.at(x, z, 0, 1, LAND);
        PLOT[kind](put, r, far, k);
        // cây nhiệt đới có thân
        const n = mark ? 2 : far ? 1 : kind === 'villa' ? 5 : 3;
        for (let t = 0; t < n; t++) {
          const edge = kind !== 'villa' || t > 3,
            along = (r() - 0.5) * 2.7,
            rim = (r() < 0.5 ? -1 : 1) * 1.38,
            tx = x + (edge ? (t % 2 ? along : rim) : (r() - 0.5) * 2.4),
            tz = z + (edge ? (t % 2 ? rim : along) : (r() < 0.5 ? -1 : 1) * (0.85 + r() * 0.35));
          if (shore(tx, tz) > 0.25) trees.push([tx, tz, 0.9 + r() * 0.45]);
        }
      }
    // hàng me cổ thụ dọc đại lộ quanh bệ bàn gỗ
    for (let a = -9.6; a <= 9.7; a += 1.55)
      [
        [a, -IN - 0.68],
        [a, IN + 0.68],
        [-IN - 0.68, a]
      ].forEach(function (p) {
        if (shore(p[0], p[1]) > 0.25) rows.push([p[0], p[1], 1.85 + r() * 0.45]);
      });
    // Bến Nhà Rồng (1863) nổi bật ngay bờ sông bên phải đối diện chao đèn đồng!
    k.at(13.85, -1.35, 0, 1, LAND);
    PLOT.nharong(
      function (dx, dz, ry, o) {
        const y0 = k.m;
        k.sub(dx, 0, dz, ry, function () {
          k.block(o);
        });
        k.m = y0;
        shade.push([13.85 + dx, -1.35 + dz, ry, o.w, o.d, (o.y || 0) + o.h + (o.rh || 0) * 0.5]);
      },
      r,
      false,
      k
    );
    // Cầu Mống 1894 + cầu tàu gỗ cổ + 3 thuyền buồm cánh dơi tĩnh & 2 ghe tam bản cách đều mặt nước thoáng (không chồng, không chạy nền!)
    iron(k, -6.2, 9.75, 13.55);
    pier(k, 13.55, 0.2, 0);
    pier(k, 13.65, 4.4, 0.06);
    addJunk(k, 10.95, -2.15, 0.08, 0.98, '#bf6f3a');
    addJunk(k, 11.1, 3.1, -0.1, 0.94, '#b35c32');
    addJunk(k, 11.6, -11.4, 0.14, 0.88, '#c68448');
    sampan(k, 12.2, 1.85, 0.14);
    sampan(k, 12.35, 6.2, -0.18);
    k.m = null;
    const geo = k.geo();
    geo.computeVertexNormals();
    return {
      geo: geo,
      rows: rows,
      trees: trees,
      ground: ground(lots, shade, trees.concat(rows), r, cityArt),
      land: land(),
      water: water()
    };
  }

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

  function ground(lots, shade, trees, r, cityArt) {
    const PX = 2048,
      c = document.createElement('canvas'),
      k = c.getContext('2d');
    c.width = c.height = PX;
    // Lớp nền địa hình vẽ tay 19xx từ Nano Banana + phủ dịu tông giấy sepia Gia Định đồng bộ tranh phố sg-card*
    if (cityArt && (cityArt.naturalWidth || cityArt.width) > 0) {
      const tile = 512;
      for (let ty = 0; ty < PX; ty += tile)
        for (let tx = 0; tx < PX; tx += tile) k.drawImage(cityArt, tx, ty, tile, tile);
      k.fillStyle = 'rgba(232,206,160,.22)';
      k.fillRect(0, 0, PX, PX);
    } else {
      k.fillStyle = '#7b7362';
      k.fillRect(0, 0, PX, PX);
    }
    k.setTransform(PX / (2 * OUT), 0, 0, PX / (2 * OUT), PX / 2, PX / 2);
    // giữ nguyên kết cấu đá lát vẽ tay, chỉ phủ nhẹ định vị nền ô phố & đại lộ ôm chân bàn
    lots.forEach(function (p) {
      k.fillStyle = 'rgba(220,204,170,.42)';
      k.fillRect(p[0] - 1.48, p[1] - 1.48, 2.96, 2.96);
      k.strokeStyle = 'rgba(98,74,44,.38)';
      k.lineWidth = 0.045;
      k.strokeRect(p[0] - 1.48, p[1] - 1.48, 2.96, 2.96);
    });
    k.fillStyle = 'rgba(218,200,164,.55)';
    k.fillRect(-IN - 0.95, -IN - 0.95, 2 * IN + 1.9, 2 * IN + 1.9);
    // bờ kè đá cổ & mép nước nông dọc sông Sài Gòn
    [
      [0.58, '#d4c39e'],
      [0.28, '#8d7956'],
      [0.14, '#569c95']
    ].forEach(function (e) {
      k.fillStyle = e[1];
      WET.forEach(function (p) {
        k.beginPath();
        k.arc(p.x, p.z, p.y + e[0], 0, 7);
        k.fill();
      });
    });
    // vùng sáng–tối hợp lí: bóng gầm bệ bàn gỗ gụ + bóng nhà cổ & hàng me gom 1 lớp không đen bệt
    const b = document.createElement('canvas'),
      q = b.getContext('2d');
    b.width = b.height = PX / 2;
    q.setTransform(PX / (4 * OUT), 0, 0, PX / (4 * OUT), PX / 4, PX / 4);
    q.fillStyle = '#381e0a';
    q.save();
    q.filter = 'blur(9px)';
    q.fillRect(-IN - 0.7, -IN - 1.65, 2 * IN + 2.8, 2 * IN + 2.45);
    q.restore();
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
      q.ellipse(p[0] + 0.2 * p[2], p[1] - 0.12 * p[2], 0.28 * p[2], 0.18 * p[2], -0.55, 0, 7);
      q.fill();
    });
    k.globalAlpha = 0.3;
    k.drawImage(b, -OUT, -OUT, 2 * OUT, 2 * OUT);
    k.globalAlpha = 1;
    // vùng sáng nắng chiều ở khu vực trung tâm – góc xa dịu nhẹ vào hoàng hôn vàng mật
    const v = k.createRadialGradient(-2, -1, 14.5, 0, 0, OUT - 1);
    v.addColorStop(0, 'rgba(230,201,153,0)');
    v.addColorStop(0.65, 'rgba(196,158,108,.18)');
    v.addColorStop(1, 'rgba(230,201,153,1)');
    k.fillStyle = v;
    k.fillRect(-OUT, -OUT, 2 * OUT, 2 * OUT);
    return c;
  }

  // cây nhiệt đới 3D ngoài phố: thân gỗ 5 cạnh nhẹ + 2 tầng tán lá lệch tự nhiên
  function tree() {
    const k = new Kit();
    k.cyl('#5e3f26', 0.036, 0.062, 0.36, 0, 0, 0, 5);
    [
      ['#527a32', 0.24, 0, 0.45, 0],
      ['#759b45', 0.18, 0.12, 0.55, 0.06]
    ].forEach(function (b) {
      k.add(new H.IcosahedronGeometry(b[1], 0), b[0], b[2], b[3], b[4]);
    });
    return k.geo();
  }

  MD.CITY = { desk: desk, ring: ring, tree: tree, PLACE: PLACE, HAZE: HAZE, LAND: LAND };
})(window);
