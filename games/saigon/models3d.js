/* SaiGonMonopoly: mô hình 3D dựng bằng khối cơ bản, không có file mô hình nào.
   Kit gộp khối thành một mesh tô màu theo đỉnh; BLD là công trình, TOK là sáu quân cờ, room là mặt bàn gỗ và khung quanh bàn cờ; khu phố trong lòng bàn ở town3d.js. Dùng bởi board3d.js. */
(function (g) {
  'use strict';
  const H = g.THREE,
    A = g.SGArt,
    PI = Math.PI;
  if (!H) return;

  /* ---------- bộ dựng khối: gộp nhiều hình cơ bản thành một mesh tô màu theo đỉnh ---------- */
  // painted: khối có dán ảnh atlas của khu phố (town3d.js); khối trơn trỏ vào ô trắng của atlas
  function Kit(painted) {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = painted ? [] : null;
    this.k = []; // 1: kim loại, 0: sơn, gỗ, vải (chất liệu quân cờ trong board3d.js đọc số này)
    this.t = null; // nhãn từng đỉnh cho nhà của người chơi, xem tagged() trong town3d.js
    this.ao = false; // sẫm dần về phía chân tường, như bóng tiếp xúc
  }
  const METAL = '#a8803c #c69a4e #d8d8d4 #cfd0cc #c9c9c6 #8f8f8c #8f8f8a #d08a3c #c79a45 #8f6a28 #a2561f'.split(' ');
  const M4 = new H.Matrix4(),
    Q4 = new H.Quaternion(),
    E3 = new H.Euler(),
    V1 = new H.Vector3(),
    V2 = new H.Vector3(),
    COL = new H.Color();
  Kit.prototype.add = function (geo, color, x, y, z, rx, ry, rz) {
    M4.compose(
      V1.set(x || 0, y || 0, z || 0),
      Q4.setFromEuler(E3.set(rx || 0, ry || 0, rz || 0, 'YXZ')),
      V2.set(1, 1, 1)
    );
    if (this.m) M4.premultiply(this.m);
    const q = geo.index ? geo.toNonIndexed() : geo;
    q.applyMatrix4(M4);
    COL.set(color);
    const p = q.attributes.position.array,
      n = q.attributes.normal.array,
      hard = METAL.indexOf(color) < 0 ? 0 : 1;
    for (let t = 0; t < p.length; t += 9) {
      // mặt úp xuống: máy quay luôn ở trên cao nên không bao giờ thấy, trừ món sẽ bị lật nghiêng (full)
      if (!this.full && n[t + 1] < -0.92 && n[t + 4] < -0.92 && n[t + 7] < -0.92) continue;
      for (let j = t; j < t + 9; j++) {
        this.p.push(p[j]);
        this.n.push(n[j]);
      }
      for (let j = 0; j < 3; j++) {
        const f = this.ao ? 0.7 + 0.3 * Math.min(1, Math.max(0, p[t + j * 3 + 1] / 0.2)) : 1;
        this.c.push(COL.r * f, COL.g * f, COL.b * f);
        this.k.push(hard);
        if (this.t) this.t.push(this.tag[0], this.tag[1], this.tag[2]);
        if (this.u) this.u.push(0.985, 0.025);
      }
    }
    return this;
  };
  // đặt cả nhóm kế tiếp vào một chỗ: at(x, z, xoay, cỡ, cao)
  Kit.prototype.at = function (x, z, ry, s, y) {
    this.m = new H.Matrix4().compose(
      new H.Vector3(x, y || 0, z),
      new H.Quaternion().setFromEuler(new H.Euler(0, ry || 0, 0)),
      new H.Vector3(s || 1, s || 1, s || 1)
    );
    return this;
  };
  Kit.prototype.box = function (color, w, h, d, x, y, z, ry, rx, rz) {
    return this.add(new H.BoxGeometry(w, h, d), color, x, (y || 0) + h / 2, z, rx, ry, rz);
  };
  // tấm mỏng áp vào tường (cửa, cửa sổ): chỉ cần mặt trước
  Kit.prototype.pan = function (color, w, h, x, y, z) {
    return this.add(new H.PlaneGeometry(w, h), color, x, (y || 0) + h / 2, z);
  };
  Kit.prototype.cyl = function (color, a, b, h, x, y, z, seg, rx, rz) {
    return this.add(new H.CylinderGeometry(a, b, h, seg || 12), color, x, (y || 0) + h / 2, z, rx, 0, rz);
  };
  Kit.prototype.ball = function (color, r, x, y, z, k) {
    const q = new H.SphereGeometry(r, k || 10, Math.max(5, Math.round((k || 10) * 0.7)));
    return this.add(q, color, x, y, z);
  };
  Kit.prototype.tor = function (color, r, t, x, y, z, rx, ry, arc, seg) {
    return this.add(new H.TorusGeometry(r, t, 6, seg || 14, arc || PI * 2), color, x, y, z, rx, ry);
  };
  // mái dốc hai bên, sống mái chạy theo trục x
  Kit.prototype.gable = function (color, w, h, d, x, y, z, ry) {
    const s = new H.Shape();
    s.moveTo(-d / 2, 0);
    s.lineTo(d / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const q = new H.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    q.translate(0, 0, -w / 2);
    q.rotateY(PI / 2);
    return this.add(q, color, x, y, z, 0, ry);
  };
  Kit.prototype.geo = function () {
    const q = new H.BufferGeometry();
    q.setAttribute('position', new H.Float32BufferAttribute(this.p, 3));
    q.setAttribute('normal', new H.Float32BufferAttribute(this.n, 3));
    q.setAttribute('color', new H.Float32BufferAttribute(this.c, 3));
    if (this.u) q.setAttribute('uv', new H.Float32BufferAttribute(this.u, 2));
    if (this.t) q.setAttribute('st', new H.Float32BufferAttribute(this.t, 3));
    if (this.shiny) q.setAttribute('metal', new H.Float32BufferAttribute(this.k, 1));
    return q;
  };

  /* ---------- công trình thu nhỏ ---------- */
  const WOOD = '#7c4a2b',
    BRASS = '#c69a4e';
  const BLD = {
    // giàn giáo tre quây quanh nhà đang xây, bạt che sọc xanh cam ở mặt trước và một bên hông; big: cỡ biệt thự, hai tầng
    scaffold: function (k, big) {
      const w = big ? 0.74 : 0.27,
        d = big ? 0.42 : 0.32,
        h = big ? 0.56 : 0.36,
        r = big ? 0.013 : 0.01,
        BAMBOO = '#c9a052',
        n = big ? 3 : 1;
      for (let i = 0; i <= n; i++)
        [-1, 1].forEach(function (z) {
          k.cyl(i % 2 ? '#b98d42' : BAMBOO, r, r, h, -w / 2 + (i * w) / n, 0, (z * d) / 2, 5);
        });
      [0.34, 0.66, 0.96].forEach(function (f) {
        [-1, 1].forEach(function (s) {
          k.box(BAMBOO, w + 0.05, r * 1.5, r * 1.5, 0, h * f, (s * d) / 2);
          k.box('#b98d42', r * 1.5, r * 1.5, d + 0.05, (s * w) / 2, h * f + r, 0);
        });
      });
      const m = big ? 8 : 4;
      for (let i = 0; i < m; i++)
        k.box(
          i % 2 ? '#e39a4c' : '#3f7fae',
          w / m,
          h * 0.4,
          0.006,
          -w / 2 + ((i + 0.5) * w) / m,
          h * 0.5,
          d / 2 + 0.012
        );
      for (let i = 0; i < 4; i++)
        k.box(
          i % 2 ? '#e39a4c' : '#3f7fae',
          0.006,
          h * 0.4,
          d / 4,
          w / 2 + 0.012,
          h * 0.5,
          -d / 2 + ((i + 0.5) * d) / 4
        );
    },
    booth: function (k) {
      k.cyl('#d8cdb2', 0.24, 0.26, 0.05, 0, 0, 0, 16);
      for (let i = 0; i < 4; i++) k.cyl(i % 2 ? '#c43d2b' : '#fbf5e6', 0.16, 0.16, 0.05, 0, 0.05 + i * 0.05, 0, 14);
      for (let i = 0; i < 6; i++)
        k.cyl('#8a7a63', 0.01, 0.01, 0.15, Math.sin((i * PI) / 3) * 0.14, 0.25, Math.cos((i * PI) / 3) * 0.14, 5);
      k.cyl('#9ec4c6', 0.12, 0.12, 0.14, 0, 0.25, 0, 10)
        .cyl('#f3ead2', 0.03, 0.27, 0.11, 0, 0.4, 0, 14)
        .cyl('#c43d2b', 0.27, 0.27, 0.02, 0, 0.385, 0, 14)
        .ball('#c43d2b', 0.03, 0, 0.53, 0, 8)
        .cyl('#777', 0.01, 0.01, 0.3, 0.34, 0, 0.1, 5)
        .cyl('#c43d2b', 0.06, 0.06, 0.015, 0.34, 0.25, 0.11, 14, PI / 2)
        .box('#fff', 0.08, 0.016, 0.01, 0.34, 0.305, 0.12);
    },
    cup: function (k) {
      k.full = true;
      const q = new H.CylinderGeometry(0.33, 0.29, 0.68, 22, 1, true);
      k.add(q, '#8a4a28', 0, 0.34, 0)
        .add(new H.CylinderGeometry(0.29, 0.29, 0.03, 22), '#5a2d15', 0, 0.015, 0)
        .tor('#6b3519', 0.33, 0.025, 0, 0.68, 0, PI / 2, 0, 0, 22)
        .tor('#c98f52', 0.323, 0.009, 0, 0.58, 0, PI / 2, 0, 0, 22)
        .tor('#c98f52', 0.297, 0.009, 0, 0.09, 0, PI / 2, 0, 0, 22);
      const r = new H.CylinderGeometry(0.31, 0.275, 0.65, 22, 1, true);
      r.scale(-1, 1, 1);
      k.add(r, '#4a2412', 0, 0.345, 0);
    },
    boat: function (k, big) {
      if (big) {
        // thuyền buồm gỗ cổ Đông Dương 19xx (ghe bầu cánh buồm cánh dơi gọn gàng lướt trên sông trong bàn)
        k.box('#5e3218', 0.36, 0.052, 0.13, 0, 0.014, 0)
          .box('#a83424', 0.37, 0.016, 0.136, 0, 0.055, 0)
          .box('#d8bc8a', 0.32, 0.012, 0.105, 0, 0.066, 0)
          .cyl('#5e3218', 0.004, 0.06, 0.13, 0.22, 0.02, 0, 6, 0, -PI / 2)
          .cyl('#5e3218', 0.008, 0.052, 0.1, -0.21, 0.025, 0, 6, 0, PI / 2)
          .add(new H.CylinderGeometry(0.052, 0.052, 0.13, 8, 1, false, 0, PI), '#cfa968', -0.09, 0.066, 0, 0, 0, PI / 2)
          // cột buồm gỗ & cánh buồm cánh dơi màu nâu đất có nan tre ngang
          .cyl('#4a2612', 0.007, 0.011, 0.34, 0.05, 0.07, 0, 6)
          .box('#c4763e', 0.19, 0.22, 0.012, 0.04, 0.14, 0.015, 0, 0.18, -0.08);
        [0.18, 0.24, 0.3].forEach(function (by) {
          k.box('#5a3218', 0.2, 0.007, 0.016, 0.04, by, 0.016, 0, 0.18, -0.08);
        });
      } else
        k.box(WOOD, 0.24, 0.035, 0.07)
          .cyl(WOOD, 0.001, 0.035, 0.08, 0.15, -0.01, 0, 5, 0, -PI / 2)
          .cyl(WOOD, 0.001, 0.035, 0.08, -0.15, -0.01, 0, 5, 0, PI / 2)
          .add(new H.CylinderGeometry(0.045, 0.045, 0.1, 8, 1, false, 0, PI), '#d9b877', -0.01, 0.035, 0, 0, 0, PI / 2);
    }
  };
  /* sáu quân cờ trên đế đồng, mặt trước hướng về +x. Mỗi quân khoảng 1.000 tam giác */
  const TOK = [
    function (k) {
      // Vespa đỏ son
      const R = '#c43026',
        S = '#d8d8d4',
        K = '#2a2622';
      [
        [0.15, 0],
        [-0.13, 0]
      ].forEach(function (w) {
        k.tor(K, 0.048, 0.018, w[0], 0.066, 0, 0, 0, 0, 14).cyl(
          '#f3ead2',
          0.03,
          0.03,
          0.03,
          w[0],
          0.051,
          0,
          10,
          PI / 2
        );
      });
      k.box(R, 0.2, 0.022, 0.07, 0.02, 0.07, 0)
        .box(R, 0.022, 0.17, 0.13, 0.125, 0.08, 0, 0, 0, 0.22)
        .ball(R, 0.055, 0.155, 0.1, 0, 10);
      const b = new H.SphereGeometry(0.085, 12, 9);
      b.scale(1.15, 0.85, 0.62);
      k.add(b, R, -0.12, 0.135, 0.028).add(b.clone(), R, -0.12, 0.135, -0.028);
      const s = new H.SphereGeometry(0.05, 10, 7);
      s.scale(1.25, 0.42, 0.85);
      k.add(s, '#efe0be', -0.05, 0.212, 0).add(s.clone(), '#efe0be', -0.15, 0.212, 0);
      k.cyl(R, 0.017, 0.02, 0.12, 0.112, 0.2, 0, 8, 0, 0.18)
        .ball(R, 0.036, 0.115, 0.315, 0, 10)
        .cyl('#fff3c4', 0.024, 0.024, 0.02, 0.145, 0.307, 0, 12, 0, PI / 2)
        .cyl(S, 0.008, 0.008, 0.2, 0.1, 0.225, 0, 6, PI / 2)
        .cyl(K, 0.012, 0.012, 0.04, 0.1, 0.305, 0.09, 6, PI / 2)
        .cyl(K, 0.012, 0.012, 0.04, 0.1, 0.305, -0.09, 6, PI / 2)
        .ball(S, 0.018, 0.1, 0.375, 0.085, 8)
        .ball(S, 0.018, 0.1, 0.375, -0.085, 8)
        .tor(K, 0.042, 0.015, -0.225, 0.19, 0, 0, PI / 2, 0, 12);
    },
    function (k) {
      // ấm trà đồng và bàn tính
      const B = '#c79a45',
        D = '#8f6a28',
        b = new H.SphereGeometry(0.115, 16, 11);
      b.scale(1, 0.88, 1);
      k.add(b, B, -0.045, 0.125, -0.035)
        .cyl(D, 0.06, 0.075, 0.02, -0.045, 0.02, -0.035, 14)
        .cyl(D, 0.05, 0.062, 0.02, -0.045, 0.215, -0.035, 14)
        .ball(B, 0.046, -0.045, 0.235, -0.035, 10)
        .ball(D, 0.017, -0.045, 0.29, -0.035, 8)
        .tor(D, 0.07, 0.012, -0.165, 0.15, -0.035, 0, 0, 0, 14)
        .cyl(B, 0.011, 0.028, 0.13, 0.085, 0.115, -0.035, 8, 0, -0.75)
        .cyl(D, 0.014, 0.012, 0.03, 0.135, 0.205, -0.035, 8, 0, -0.75);
      const W = '#5b2f18';
      k.box(W, 0.22, 0.016, 0.02, 0.05, 0.03, 0.115)
        .box(W, 0.22, 0.016, 0.02, 0.05, 0.128, 0.09)
        .box(W, 0.016, 0.11, 0.02, -0.055, 0.03, 0.103, 0, -0.24)
        .box(W, 0.016, 0.11, 0.02, 0.155, 0.03, 0.103, 0, -0.24)
        .box(W, 0.21, 0.01, 0.016, 0.05, 0.095, 0.098);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++)
          k.ball(
            j ? '#a2561f' : '#d08a3c',
            0.013,
            -0.028 + i * 0.032,
            0.058 + (j === 0 ? 0.058 : (j - 1) * 0.02),
            0.11 - (j === 0 ? 0.014 : 0),
            6
          );
    },
    function (k) {
      // xe lam ba bánh
      const L = '#23898a',
        K = '#2a2622',
        F = '#efe2c2';
      [
        [0.165, 0],
        [-0.11, 0.082],
        [-0.11, -0.082]
      ].forEach(function (w) {
        k.tor(K, 0.036, 0.016, w[0], 0.056, w[1], 0, 0, 0, 12).cyl(
          '#d8d2c0',
          0.02,
          0.02,
          0.026,
          w[0],
          0.043,
          w[1],
          8,
          PI / 2
        );
      });
      const n = new H.SphereGeometry(0.075, 12, 9);
      n.scale(0.9, 1, 1.05);
      k.add(n, L, 0.125, 0.125, 0)
        .box(L, 0.1, 0.13, 0.155, 0.08, 0.065, 0)
        .box('#bfe0e0', 0.012, 0.075, 0.125, 0.135, 0.185, 0, 0, 0, 0.18)
        .box(L, 0.07, 0.015, 0.16, 0.09, 0.262, 0)
        .box(L, 0.012, 0.09, 0.014, 0.05, 0.18, 0.072)
        .box(L, 0.012, 0.09, 0.014, 0.05, 0.18, -0.072)
        .cyl('#fff3c4', 0.024, 0.024, 0.02, 0.19, 0.125, 0, 12, 0, PI / 2);
      k.box(L, 0.24, 0.02, 0.18, -0.09, 0.075, 0)
        .box(L, 0.24, 0.06, 0.014, -0.09, 0.09, 0.085)
        .box(L, 0.24, 0.06, 0.014, -0.09, 0.09, -0.085)
        .box('#8b5a34', 0.2, 0.014, 0.045, -0.09, 0.13, 0.055)
        .box('#8b5a34', 0.2, 0.014, 0.045, -0.09, 0.13, -0.055);
      [-0.2, -0.09, 0.02].forEach(function (x) {
        [0.083, -0.083].forEach(function (z) {
          k.cyl('#d8d8d4', 0.006, 0.006, 0.12, x, 0.15, z, 5);
        });
      });
      const q = new H.CylinderGeometry(0.105, 0.105, 0.26, 12, 1, false, 0, PI);
      q.scale(0.42, 1, 1);
      q.rotateZ(PI / 2);
      k.add(q, F, -0.09, 0.265, 0);
    },
    function (k) {
      // máy ảnh phim
      const K = '#26221f',
        S = '#c9c9c6';
      k.box(K, 0.12, 0.115, 0.28, 0, 0.03, 0)
        .box(S, 0.115, 0.04, 0.275, 0, 0.145, 0)
        .box(S, 0.1, 0.045, 0.1, 0.005, 0.18, 0)
        .gable(S, 0.1, 0.035, 0.1, 0.005, 0.225, 0)
        .cyl(S, 0.024, 0.024, 0.022, 0, 0.185, 0.095, 12)
        .cyl('#8f8f8c', 0.012, 0.012, 0.014, 0, 0.207, 0.095, 8)
        .cyl(S, 0.028, 0.028, 0.024, 0, 0.185, -0.095, 12)
        .box(S, 0.05, 0.008, 0.014, 0.03, 0.21, -0.095);
      [
        [0.078, 0.04, K],
        [0.07, 0.03, S],
        [0.074, 0.03, K]
      ].reduce(function (x, r) {
        k.cyl(r[2], r[0], r[0], r[1], x + r[1] / 2, 0.095 - r[1] / 2, 0, 18, 0, PI / 2);
        return x + r[1];
      }, 0.06);
      k.cyl('#5b7fb0', 0.05, 0.05, 0.006, 0.161, 0.092, 0, 16, 0, PI / 2).tor(
        '#8b5a34',
        0.1,
        0.009,
        -0.03,
        0.07,
        0.19,
        1.2,
        0.3,
        PI * 1.25,
        14
      );
    },
    function (k) {
      // ghế đẩu và ly cà phê sữa đá
      const R = '#d8412f';
      k.box(R, 0.2, 0.028, 0.2, 0, 0.165, 0).cyl('#8e2318', 0.022, 0.022, 0.004, 0.055, 0.192, 0.055, 10);
      [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1]
      ].forEach(function (s) {
        k.box(R, 0.034, 0.155, 0.034, s[0] * 0.092, 0.018, s[1] * 0.092, 0, s[1] * -0.09, s[0] * 0.09);
      });
      k.box(R, 0.17, 0.018, 0.014, 0, 0.08, 0.092)
        .box(R, 0.17, 0.018, 0.014, 0, 0.08, -0.092)
        .box(R, 0.014, 0.018, 0.17, 0.092, 0.08, 0)
        .box(R, 0.014, 0.018, 0.17, -0.092, 0.08, 0);
      k.cyl('#efdcc0', 0.047, 0.043, 0.035, -0.02, 0.193, -0.01, 14)
        .cyl('#5a2f17', 0.054, 0.047, 0.075, -0.02, 0.228, -0.01, 14)
        .cyl('#e9f0ee', 0.056, 0.054, 0.02, -0.02, 0.303, -0.01, 14)
        .box('#fff', 0.03, 0.026, 0.03, -0.035, 0.307, 0.004, 0.5)
        .box('#eef6f6', 0.026, 0.026, 0.026, 0.0, 0.31, -0.02, 0.9)
        .cyl('#2f8f8c', 0.006, 0.006, 0.12, 0.002, 0.29, -0.03, 6, 0, -0.22);
    },
    function (k) {
      // micro và đĩa than
      const S = '#cfd0cc',
        D = '#8f8f8a';
      k.cyl('#1c1a1a', 0.115, 0.115, 0.014, 0.055, 0.03, 0.055, 24)
        .tor('#3b3838', 0.09, 0.003, 0.055, 0.045, 0.055, PI / 2, 0, 0, 24)
        .tor('#3b3838', 0.065, 0.003, 0.055, 0.045, 0.055, PI / 2, 0, 0, 20)
        .cyl('#c43026', 0.038, 0.038, 0.004, 0.055, 0.044, 0.055, 16)
        .cyl(BRASS, 0.055, 0.065, 0.025, -0.07, 0.02, -0.05, 16)
        .cyl(S, 0.011, 0.011, 0.14, -0.07, 0.04, -0.05, 8);
      const m = new H.SphereGeometry(0.066, 14, 11);
      m.scale(0.8, 1.35, 0.9);
      k.add(m, S, -0.07, 0.265, -0.05);
      [-0.055, -0.02, 0.015, 0.05].forEach(function (y) {
        k.tor(D, 0.056 - Math.abs(y) * 0.28, 0.006, -0.07, 0.265 + y, -0.05, PI / 2, 0, 0, 16);
      });
      k.box(D, 0.012, 0.15, 0.125, -0.07, 0.19, -0.05).cyl(BRASS, 0.026, 0.026, 0.022, -0.07, 0.17, -0.05, 12);
    }
  ];

  /* ---------- biển chủ đất: huy hiệu tròn ngả về phía người xem trên trụ đồng. Gốc toạ độ ở tâm huy hiệu, trụ cắm sâu xuống khung.
     uv chỉ vào một ô của A.badges, board3d.js dời sang đúng nhân vật bằng thuộc tính cell ---------- */
  function sign() {
    const P = [],
      U = [],
      R = 0.2,
      D = 0.032,
      N = 26,
      lean = 0.72, // góc ngả ra sau
      co = Math.cos(lean),
      si = Math.sin(lean),
      flat = [0.05, 0.05];
    const put = function (x, y, z, uv, up) {
      if (up) P.push(x, y, z);
      else P.push(x, y * co + z * si, z * co - y * si);
      U.push(uv[0], uv[1]);
    };
    for (let i = 0; i < N; i++) {
      const p = [i, i + 1].map(function (j) {
        const t = (j / N) * PI * 2;
        return [Math.cos(t), Math.sin(t)];
      });
      const e = p.map(function (q) {
        return [0.5 + q[0] * 0.485, 0.5 + q[1] * 0.485];
      });
      put(0, 0, D, [0.5, 0.5]);
      put(p[0][0] * R, p[0][1] * R, D, e[0]);
      put(p[1][0] * R, p[1][1] * R, D, e[1]);
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0]
      ].forEach(function (s) {
        put(p[s[0]][0] * R, p[s[0]][1] * R, s[1] ? -D : D, flat);
      });
      put(0, 0, -D, flat);
      put(p[1][0] * R, p[1][1] * R, -D, flat);
      put(p[0][0] * R, p[0][1] * R, -D, flat);
    }
    // trụ sáu cạnh
    for (let i = 0; i < 6; i++) {
      const t = [i, i + 1].map(function (j) {
        return [Math.cos((j * PI) / 3) * 0.026, Math.sin((j * PI) / 3) * 0.026 - 0.03];
      });
      [
        [1, 0],
        [1, 1],
        [0, 1],
        [1, 0],
        [0, 1],
        [0, 0]
      ].forEach(function (s) {
        put(t[s[0]][0], s[1] ? -0.02 : -0.42, t[s[0]][1], flat, true);
      });
    }
    const q = new H.BufferGeometry();
    q.setAttribute('position', new H.Float32BufferAttribute(P, 3));
    q.setAttribute('uv', new H.Float32BufferAttribute(U, 2));
    q.computeVertexNormals();
    return q;
  }

  /* ---------- quanh bàn cờ: mặt bàn gỗ sồi có nắng xiên, khung gỗ sơn xanh ngọc, nẹp góc đồng chạm ---------- */
  function room(o) {
    const tex = o.tex,
      add = o.add,
      plane = o.plane,
      keep = o.keep;
    const FLOOR = -0.62, // khung bàn cờ đặt sát mặt bàn
      IN = 9.78, // mép mặt bàn gỗ gụ khi bật vòng phố cổ 19xx phía dưới
      W = IN * 2,
      SIZE = 84,
      hasDesk = o.desk && (o.desk.naturalWidth || o.desk.width) > 0,
      oakCv = A.oak(1024),
      oakIn = hasDesk ? tex(o.desk, o.aniso) : tex(oakCv, o.aniso),
      oakOut = tex(oakCv, o.aniso);
    if (!hasDesk) {
      oakIn.wrapS = oakIn.wrapT = H.RepeatWrapping;
      oakIn.repeat.set(W / 10.5, W / 10.5);
    }
    oakOut.wrapS = oakOut.wrapT = H.RepeatWrapping;
    oakOut.repeat.set(SIZE / 11, SIZE / 11);
    // mặt bàn gỗ gụ Đông Dương vẽ tay (Nano Banana) có vân gỗ, nẹp đồng 4 góc & ánh sáng sáng-tối hài hoà
    const woodMat = keep(
      new H.MeshStandardMaterial({
        map: oakIn,
        color: hasDesk ? '#fff6e8' : '#a9764a',
        roughness: 0.54,
        metalness: 0.07,
        envMap: o.env,
        envMapIntensity: 0.68
      })
    );
    const innerDesk = add(plane(W, W), woodMat, 0, FLOOR, 0);
    innerDesk.renderOrder = -4;
    // tấm nắng xiên + bóng mềm chân khung + quầng đèn bàn đồng + bóng tiếp xúc dưới các đạo cụ (polygonOffset chống nhấp nháy layer)
    const mkShade = function (span, withLamp) {
      const c = document.createElement('canvas'),
        k = c.getContext('2d'),
        N = 1024,
        u = N / span;
      c.width = c.height = N;
      k.fillStyle = withLamp ? 'rgba(42,20,8,.18)' : 'rgba(66,36,12,.28)';
      k.fillRect(0, 0, N, N);
      k.translate(N / 2, N / 2);
      k.scale(u, u);
      k.save();
      k.rotate(Math.atan2(-5.2, 8.5)); // theo đúng hướng đèn nắng trong board3d.js
      k.globalCompositeOperation = 'destination-out';
      k.filter = 'blur(7px)';
      k.fillStyle = 'rgba(0,0,0,.92)';
      [
        [-30, -8.2, 21, 6.2],
        [-30, -1.1, 17.5, 9.2],
        [-7.6, -8.2, 17.2, 6.2],
        [-11, -1.1, 21.4, 9.2],
        [12, -8.2, 20, 6.2]
      ].forEach(function (e) {
        k.fillRect(e[0], e[1], e[2], e[3]);
      });
      k.restore();
      const v = k.createRadialGradient(-span * 0.08, -span * 0.08, span * 0.25, 0, 0, span * 0.72);
      v.addColorStop(0, 'rgba(46,24,8,0)');
      v.addColorStop(0.55, 'rgba(44,22,8,.14)');
      v.addColorStop(1, withLamp ? 'rgba(38,18,6,.34)' : 'rgba(52,28,12,.92)');
      k.fillStyle = v;
      k.fillRect(-span / 2, -span / 2, span, span);
      k.filter = 'blur(10px)';
      k.fillStyle = 'rgba(38,18,6,.42)';
      k.fillRect(-6.95, -6.95, 13.9, 13.9);
      k.filter = 'none';
      if (withLamp) {
        // vùng sáng vàng ấm tỏa ra từ chao đèn đồng xanh ngọc phía trên phải
        const g = k.createRadialGradient(8.05, -3.35, 0.1, 8.05, -3.35, 2.55);
        g.addColorStop(0, 'rgba(255,228,140,.46)');
        g.addColorStop(0.42, 'rgba(255,212,115,.2)');
        g.addColorStop(1, 'rgba(255,212,115,0)');
        k.fillStyle = g;
        k.fillRect(5.2, -6.1, 5.6, 5.6);
        // bóng tiếp xúc nhạt giữ chân 5 cụm đạo cụ bám chặt mặt gỗ
        [
          [-8.38, -4.85, 0.95],
          [-8.1, -3.5, 0.42],
          [-8.15, 2.7, 1.05],
          [-8.48, 5.15, 1.15],
          [8.35, -3.55, 0.72],
          [8.32, 3.85, 1.15],
          [8.32, 2.38, 1.0]
        ].forEach(function (p) {
          const ao = k.createRadialGradient(p[0], p[1], 0.05, p[0], p[1], p[2]);
          ao.addColorStop(0, 'rgba(38,18,6,.32)');
          ao.addColorStop(1, 'rgba(38,18,6,0)');
          k.fillStyle = ao;
          k.beginPath();
          k.arc(p[0], p[1], p[2], 0, PI * 2);
          k.fill();
        });
      }
      return c;
    };
    add(
      plane(W, W),
      keep(
        new H.MeshBasicMaterial({
          map: tex(mkShade(W, true)),
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1
        })
      ),
      0,
      FLOOR + 0.01,
      0
    ).renderOrder = -3;
    // phần mặt gỗ trải rộng ngoài bàn: chỉ hiện khi người chơi tắt "Phố mở rộng"
    const wide = new H.Group();
    const s = new H.Shape();
    s.moveTo(-SIZE / 2, -SIZE / 2)
      .lineTo(SIZE / 2, -SIZE / 2)
      .lineTo(SIZE / 2, SIZE / 2)
      .lineTo(-SIZE / 2, SIZE / 2)
      .closePath();
    const hole = new H.Path();
    hole.moveTo(-IN, -IN).lineTo(-IN, IN).lineTo(IN, IN).lineTo(IN, -IN).closePath();
    s.holes.push(hole);
    const outerGeo = new H.ShapeGeometry(s),
      op = outerGeo.attributes.position,
      ou = outerGeo.attributes.uv;
    for (let i = 0; i < op.count; i++) ou.setXY(i, op.getX(i) / SIZE + 0.5, op.getY(i) / SIZE + 0.5);
    outerGeo.rotateX(-PI / 2);
    const outerMesh = add(
      outerGeo,
      keep(new H.MeshBasicMaterial({ map: oakOut, toneMapped: false })),
      0,
      FLOOR,
      0,
      wide
    );
    outerMesh.renderOrder = -4;
    const outerSh = outerGeo.clone();
    add(
      outerSh,
      keep(
        new H.MeshBasicMaterial({
          map: tex(mkShade(SIZE, false)),
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      ),
      0,
      FLOOR + 0.014,
      0,
      wide
    ).renderOrder = -3;
    o.addGroup && o.addGroup(wide);
    // thanh khung: mặt cắt [cách tâm, cao] kéo dọc bốn cạnh, ghép chéo ở góc
    const cut = [
        [6.0, 0],
        [6.0, 0.1],
        [6.05, 0.135],
        [6.12, 0.135],
        [6.15, 0.112],
        [6.48, 0.112],
        [6.51, 0.135],
        [6.6, 0.135],
        [6.66, 0.09],
        [6.66, -0.17],
        [6.72, -0.21],
        [6.72, -0.5],
        [6.67, -0.56],
        [6.67, -0.63]
      ],
      len = [0],
      P = [],
      U = [];
    for (let i = 1; i < cut.length; i++)
      len.push(len[i - 1] + Math.hypot(cut[i][0] - cut[i - 1][0], cut[i][1] - cut[i - 1][1]));
    const total = len[len.length - 1];
    for (let s = 0; s < 4; s++) {
      const co = Math.round(Math.cos((s * PI) / 2)),
        si = Math.round(Math.sin((s * PI) / 2));
      const put = function (x, i) {
        const q = cut[i];
        P.push(x * co + q[0] * si, q[1], -x * si + q[0] * co);
        U.push(x / 7 + s * 0.37, 1 - len[i] / total);
      };
      for (let i = 0; i < cut.length - 1; i++) {
        const a = cut[i][0],
          b = cut[i + 1][0];
        put(-a, i);
        put(-b, i + 1);
        put(b, i + 1);
        put(-a, i);
        put(b, i + 1);
        put(a, i);
      }
    }
    const geo = new H.BufferGeometry();
    geo.setAttribute('position', new H.Float32BufferAttribute(P, 3));
    geo.setAttribute('uv', new H.Float32BufferAttribute(U, 2));
    geo.computeVertexNormals();
    // chỗ gờ cạnh sơn mòn lộ gỗ sáng màu, đúng theo vị trí các cạnh của mặt cắt
    const paint = tex(
      A.teal(
        1024,
        256,
        [2, 3, 6, 7, 8, 9, 10, 11].map(function (i) {
          return len[i] / total;
        })
      ),
      8
    );
    paint.wrapS = H.RepeatWrapping;
    const frame = add(geo, keep(new H.MeshLambertMaterial({ map: paint, color: '#ece2df', flatShading: true })));
    frame.castShadow = true;
    // nẹp đồng: một tấm chữ L nằm trên mặt khung, hai tấm ốp hai bên
    const q = [],
      t = [];
    [0, 1, 2, 3].forEach(function (s) {
      const a = (s * PI) / 2,
        co = Math.round(Math.cos(a)),
        si = Math.round(Math.sin(a)),
        E = 6.735,
        L = 1.22,
        face = function (list) {
          [0, 1, 2, 0, 2, 3].forEach(function (i) {
            const p = list[i];
            q.push(p[0] * co + p[2] * si, p[1], -p[0] * si + p[2] * co);
            t.push(p[3], p[4]);
          });
        };
      // góc trên bên trái của ảnh là góc ngoài của bàn: ở đây là (−E, −E) xoay đủ bốn góc
      const y = 0.142;
      face([
        [-E, y, -E + L, 0, 0.25],
        [-E + L, y, -E + L, 1, 0.25],
        [-E + L, y, -E, 1, 1],
        [-E, y, -E, 0, 1]
      ]);
      face([
        [-E, -0.6, -E, 0, 0],
        [-E, -0.6, -E + L, 1, 0],
        [-E, y, -E + L, 1, 0.24],
        [-E, y, -E, 0, 0.24]
      ]);
      face([
        [-E + L, -0.6, -E, 1, 0],
        [-E, -0.6, -E, 0, 0],
        [-E, y, -E, 0, 0.24],
        [-E + L, y, -E, 1, 0.24]
      ]);
    });
    const bg = new H.BufferGeometry();
    bg.setAttribute('position', new H.Float32BufferAttribute(q, 3));
    bg.setAttribute('uv', new H.Float32BufferAttribute(t, 2));
    bg.computeVertexNormals();
    add(
      bg,
      keep(
        new H.MeshStandardMaterial({
          map: tex(A.brass(512), 8),
          alphaTest: 0.5,
          metalness: 0.65,
          roughness: 0.3,
          envMap: o.env,
          envMapIntensity: 1.25
        })
      )
    );
    return { wide: wide };
  }

  g.SGModels = { Kit: Kit, BLD: BLD, TOK: TOK, BRASS: BRASS, room: room, sign: sign }; // town3d.js thêm TOWN
})(window);
