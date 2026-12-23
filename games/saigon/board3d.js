/* SaiGonMonopoly: sa bàn 3D bằng Three.js (shared/vendor/three.min.js). Cùng bộ hàm với bàn phẳng (flat.js).
   Toạ độ: x sang phải, z về phía bạn, y lên cao; tâm bàn là gốc, một ô thường rộng 1. Đổi từ đơn vị bàn (0–12, xem art.js) thì trừ 6.
   Dưới 40 lượt vẽ: mọi mô hình đứng yên (khu phố ở town3d.js) gộp thành một khối, nhà, cây và ghe dùng InstancedMesh.
   Bóng đổ của nhà cửa chỉ tính lại khi nhà cửa thay đổi; quân cờ, xúc xắc dùng bóng vẽ sẵn. */
(function (g) {
  'use strict';
  const SB = (g.SGBoard = {}),
    SG = g.SG,
    A = g.SGArt,
    C = g.Common,
    T = SG.TILES,
    H = g.THREE;
  if (!H) {
    SB.ok = function () {
      return false;
    };
    return;
  }
  const calm = function () {
      return C.fx.calm();
    },
    PI = Math.PI,
    clamp = function (v, a, b) {
      return Math.max(a, Math.min(b, v));
    };
  const STD = { az: 0.24, pol: 0.88, zoom: 1 },
    TALL = { az: 0.12, pol: 0.5, zoom: 1 }, // màn hình dọc: nhìn từ trên cao hơn để bàn chiếm được nhiều chỗ
    FRONT = { az: 0, pol: 0.62, zoom: 1 }; // góc chuẩn: gần góc chụp của tranh bìa; nhìn thẳng: dễ đọc chữ nhất

  // máy có WebGL chạy bằng card đồ hoạ thật mới dùng 3D; ?view=3d thì ép dùng (bài kiểm tra)
  let can = null;
  SB.ok = function () {
    if (can == null) {
      try {
        const c = document.createElement('canvas'),
          k = c.getContext('webgl2', { failIfMajorPerformanceCaveat: !/[?&]view=3d/.test(location.search) });
        can = !!k;
        if (k) {
          const x = k.getExtension('WEBGL_lose_context');
          if (x) x.loseContext();
        }
      } catch (e) {
        can = false;
      }
    }
    return can;
  };

  const MD = g.SGModels,
    Kit = MD.Kit,
    BLD = MD.BLD,
    TOK = MD.TOK,
    BRASS = MD.BRASS,
    TOWN = MD.TOWN;
  const M4 = new H.Matrix4(),
    Q4 = new H.Quaternion(),
    V1 = new H.Vector3(),
    V2 = new H.Vector3(),
    COL = new H.Color(),
    C2 = new H.Color(),
    UP = new H.Vector3(0, 1, 0),
    FWD = new H.Vector3(0, 0, 1),
    qC = new H.Quaternion();

  /* ---------- dựng bàn ---------- */
  // WebGL không nhận canvas có ảnh lấy từ nguồn lạ (vd: file trên ổ đĩa). Thử trước, hỏng thì báo lỗi để ui.js dùng bàn phẳng
  function probe(map) {
    if (!map) return;
    const k = document.createElement('canvas').getContext('2d');
    k.drawImage(map, 0, 0, 1, 1);
    k.getImageData(0, 0, 1, 1);
  }
  SB.make = function (host, opt) {
    probe(opt.im.map);
    const B = { kind: '3d' },
      W = document.createElement('canvas');
    W.tabIndex = -1;
    W.setAttribute('role', 'img');
    W.setAttribute('aria-label', tr('Bàn cờ 3D'));
    host.appendChild(W);
    const ren = new H.WebGLRenderer({ canvas: W, antialias: true, alpha: true, powerPreference: 'high-performance' });
    ren.setPixelRatio(Math.min(g.devicePixelRatio || 1, 1.5));
    ren.setClearColor(0, 0);
    const scene = new H.Scene(),
      cam = new H.PerspectiveCamera(28, 1, 1, 200),
      used = [ren];
    const keep = function (x) {
      used.push(x);
      if (x.isMaterial) x.fog = false; // sương chiều chỉ phủ vòng phố bên ngoài (city), bàn cờ luôn rõ nét
      return x;
    };
    scene.add(new H.HemisphereLight('#fff5e4', '#c9a678', 1.35));
    // nắng chiều xiên khoảng 40° từ cửa sổ bên trái
    const sun = new H.DirectionalLight('#ffe6be', 2.45);
    sun.position.set(-8.5, 8.2, 5.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.022;
    sun.shadow.radius = 2.8; // kiểu PCFSoft tự lọc mềm; số này chỉ có tác dụng nếu đổi sang PCF thường
    // bàn nằm chéo so với hướng nắng nên khung chiếu phải rộng hơn cạnh bàn, đủ cả bóng khung đổ xuống mặt gỗ
    Object.assign(sun.shadow.camera, { left: -10.4, right: 10.4, top: 7.9, bottom: -7.4, near: 2, far: 26 });
    scene.add(sun);
    // đèn hắt ngược dịu để mặt khuất nắng vẫn rõ khối
    const rim = new H.DirectionalLight('#9ad4ce', 0.65);
    rim.position.set(7.5, 5.5, -6.5);
    scene.add(rim);
    ren.toneMapping = H.ACESFilmicToneMapping;
    ren.toneMappingExposure = 1.04;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = H.PCFSoftShadowMap;
    ren.shadowMap.autoUpdate = false;
    let shades = 0; // số lần tính lại bóng, cho bài test
    const shade = function () {
      ren.shadowMap.needsUpdate = true;
      shades++;
    };
    const flatM = keep(new H.MeshLambertMaterial({ vertexColors: true, flatShading: true })),
      tokM = keep(new H.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#4d4538' }));
    // căn phòng ấm có cửa sổ sáng, chỉ để đồng và sơn bóng phản chiếu
    const env = (function () {
      const s = new H.Scene(),
        pm = new H.PMREMGenerator(ren),
        box = new H.BoxGeometry(1, 1, 1),
        put = function (color, power, w, h, d, x, y, z, side) {
          const m = new H.Mesh(
            box,
            new H.MeshBasicMaterial({ color: new H.Color(color).multiplyScalar(power), side: side || H.FrontSide })
          );
          m.scale.set(w, h, d);
          m.position.set(x, y, z);
          s.add(m);
        };
      put('#b89162', 1, 20, 12, 20, 0, 3, 0, H.BackSide);
      put('#d8c5a0', 1, 0.2, 11.6, 19.6, 9.8, 3, 0);
      put('#d8c5a0', 1, 19.6, 11.6, 0.2, 0, 3, -9.8);
      put('#fff0cf', 9, 0.2, 5, 7, -9, 5, 2);
      put('#ffe2ad', 5, 6, 4, 0.2, 2, 6, 9);
      put('#9fd6d0', 2.5, 0.2, 3, 5, 9, 4, -4);
      put('#fff6e4', 3, 7, 0.2, 7, 0, 8.8, 0);
      const t = keep(pm.fromScene(s, 0.04));
      s.children.forEach(function (o) {
        o.material.dispose();
      });
      box.dispose();
      pm.dispose();
      return t.texture;
    })();
    // quân cờ: một chất liệu, chỗ nào là kim loại thì đỉnh mang số metal = 1 (Kit.shiny)
    const LACQUER = [0.12, 0.34], // [độ kim loại, độ nhám] của sơn mài
      METAL = [0.65, 0.3]; // của đồng và chrome
    const shineM = keep(
      new H.MeshStandardMaterial({
        vertexColors: true,
        envMap: env,
        envMapIntensity: 1.25,
        roughness: LACQUER[1],
        metalness: LACQUER[0]
      })
    );
    shineM.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float metal;\nvarying float vMetal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal = metal;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vMetal;')
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = mix(roughness, ' + METAL[1] + ', vMetal);'
        )
        .replace(
          '#include <metalnessmap_fragment>',
          'float metalnessFactor = mix(metalness, ' + METAL[0] + ', vMetal);'
        );
    };
    const tex = function (cv, aniso) {
      const t = keep(new H.CanvasTexture(cv));
      t.colorSpace = H.SRGBColorSpace;
      t.anisotropy = aniso || 4;
      return t;
    };
    const add = function (geo, mat, x, y, z, parent) {
      const m = new H.Mesh(keep(geo), mat);
      m.position.set(x || 0, y || 0, z || 0);
      (parent || scene).add(m);
      return m;
    };
    const plane = function (w, h) {
      const q = new H.PlaneGeometry(w, h);
      q.rotateX(-PI / 2);
      return q;
    };
    const soft = function (inner, outer, n) {
      const c = document.createElement('canvas'),
        k = c.getContext('2d');
      c.width = c.height = n || 64;
      const q = k.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, inner);
      q.addColorStop(1, outer);
      k.fillStyle = q;
      k.fillRect(0, 0, 64, 64);
      return c;
    };
    const wx = function (u) {
      return u - 6;
    };

    const room = MD.room({
      tex: tex,
      add: add,
      plane: plane,
      keep: keep,
      env: env,
      desk: opt.im.desk,
      aniso: ren.capabilities.getMaxAnisotropy(),
      addGroup: function (grp) {
        scene.add(grp);
      }
    });
    const fixed = new Kit(true), // mọi thứ đứng yên: gộp lại vẽ một lần ở cuối phần dựng cảnh
      town = TOWN.build(fixed);
    [
      [0, 4.44, 0],
      [0, -4.44, 0],
      [4.44, 0, 1],
      [-4.44, 0, 1]
    ].forEach(function (p) {
      fixed.box('#7b3329', p[2] ? 0.13 : 9.01, 0.1, p[2] ? 9.01 : 0.13, p[0], 0, p[1]);
    });
    // mặt bàn: đúng tấm canvas của bàn phẳng (y = 0, mọi lớp phủ phía trên dùng bậc y + polygonOffset tránh z-fighting)
    const top = add(plane(13, 13), keep(new H.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), 0, 0, 0);
    let im = opt.im;
    const wood = function () {
      return !!im.map && im.map.dataset.river === 'wood';
    };
    function paint() {
      const t = tex(
        A.board(
          { map: TOWN.ground(im.map, wood()), card: im.card, corner: im.corner, deep: true },
          Math.min(170, Math.floor(ren.capabilities.maxTextureSize / 13))
        ),
        ren.capabilities.getMaxAnisotropy()
      );
      if (top.material.map) top.material.map.dispose();
      top.material.map = t;
      top.material.needsUpdate = true;
    }

    // sông Sài Gòn và con kênh: ảnh sóng trôi dọc theo dòng (sail)
    const flow = tex(TOWN.waves(), 8);
    flow.wrapS = H.RepeatWrapping;
    const glint = tex(TOWN.glint(), 8);
    glint.wrapS = H.RepeatWrapping;
    glint.repeat.x = 1.7;
    const river = keep(
      new H.MeshLambertMaterial({
        map: flow,
        color: '#a9bfc0',
        emissive: '#ffe6b0',
        emissiveMap: glint,
        side: H.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      })
    );
    add(TOWN.water(), river, 0, 0.014, 0);
    // tấm hứng bóng nắng có polygonOffset và bậc y rõ ràng (không chồng nhấp nháy z-fighting hay cắt nẹp bàn)
    const veil = [
      ['#3b1e0a', 0.34, plane(12.1, 12.1), 0.006, -1],
      ['#3b1e0a', 0.28, plane(19.5, 19.5), -0.602, -2],
      ['#13383e', 0.2, TOWN.water(), 0.019, -3]
    ].map(function (e) {
      const m = add(
        e[2],
        keep(
          new H.ShadowMaterial({
            color: e[0],
            opacity: e[1],
            depthWrite: false,
            side: H.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: e[4],
            polygonOffsetUnits: e[4]
          })
        ),
        0,
        e[3],
        0
      );
      m.receiveShadow = true;
      m.renderOrder = 1;
      return m.material;
    });

    // bốn góc bàn: chợ Bến Thành (nhích nhẹ vào trong để quân cờ ở ô ĐI không cấn mái hiên), khám Chí Hoà, Thảo Cầm Viên, bốt cảnh sát
    (function () {
      const k = fixed;
      k.ao = true;
      k.at(wx(11.34), wx(10.88), 0, 0.88);
      TOWN.BLD.benthanh(k);
      k.at(wx(0.975), wx(11.025), 0, 1.02);
      TOWN.BLD.jail(k);
      k.at(wx(0.76), wx(0.52), 0.2, 1.12);
      TOWN.BLD.zoo(k);
      k.at(wx(11.25), wx(0.55), 0, 1.4);
      BLD.booth(k);
      [
        [1.24, 0.2, 0.72],
        [1.36, 0.52, 0.6],
        [0.98, 0.16, 0.86]
      ].forEach(function (p) {
        k.at(wx(p[0]), wx(p[1]), p[0] * 5, 1.15);
        TOWN.BLD.palm(k, p[2]);
      });
      k.ao = false;
      k.m = null;
    })();
    const inst = function (geo, mat, n) {
      const m = new H.InstancedMesh(keep(geo), mat, n);
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
      return m;
    };
    const leafy = TOWN.tree(),
      leafM = keep(new H.MeshLambertMaterial({ map: tex(TOWN.leaf()), vertexColors: true, alphaTest: 0.45 }));
    // cây me, đèn đường, mái hiên sọc
    (function () {
      // góc Thảo Cầm Viên um tùm cây lớn
      const pts = town.trees.concat(
        [
          [0.26, 0.28, 2.1],
          [0.58, 0.2, 1.8],
          [0.2, 0.66, 1.8],
          [0.22, 1.02, 1.5],
          [0.42, 0.44, 1.7],
          [0.46, 1.3, 1.05]
        ].map(function (p) {
          return [wx(p[0]), wx(p[1]), p[2]];
        })
      );
      const t = inst(leafy, leafM, pts.length);
      t.count = pts.length;
      t.castShadow = true;
      pts.forEach(function (p, i) {
        t.setMatrixAt(
          i,
          M4.compose(
            V1.set(p[0], 0, p[1]),
            Q4.setFromAxisAngle(V2.set(0, 1, 0), i * 1.7),
            new H.Vector3(p[2], p[2] * (1 + (i % 3) * 0.08), p[2])
          )
        );
        t.setColorAt(i, COL.setHSL(0.16, 0.3, 0.92 - ((i * 7) % 5) * 0.05));
      });
      const l = new Kit();
      l.cyl('#2f3b36', 0.007, 0.013, 0.2, 0, 0, 0, 5)
        .ball('#fff2c0', 0.022, 0, 0.215, 0, 6)
        .cyl('#2f3b36', 0.004, 0.022, 0.014, 0, 0.232, 0, 6);
      const q = inst(l.geo(), flatM, town.lamps.length);
      q.count = town.lamps.length;
      q.castShadow = true;
      town.lamps.forEach(function (p, i) {
        q.setMatrixAt(i, M4.makeTranslation(p[0], 0, p[1]));
      });
      // mái hiên bạt sọc theo màu cụm, nằm trên viền đỏ ở mép trong mỗi ô phố
      const a = fixed;
      T.forEach(function (t2, i) {
        if (t2.k !== 'st') return;
        const p = A.at(i, 0, 0.02),
          s = A.cell(i).s;
        a.at(wx(p.x), wx(p.y), { b: 0, t: PI, l: -PI / 2, r: PI / 2 }[s], 1);
        for (let j = 0; j < 8; j++)
          a.add(
            new H.PlaneGeometry(0.105, 0.18),
            j % 2 ? '#f8efd8' : SG.GROUPS[t2.g].a,
            (j - 3.5) * 0.105,
            0.115,
            0.03,
            0.5 - PI / 2
          );
        a.box('#8a7350', 0.84, 0.13, 0.02, 0, 0, -0.05);
      });
      a.m = null;
    })();
    // hai chồng bài trắng dày bo góc, mặt trên in tên; ống lắc bằng da
    const decks = {};
    const slab = function (w, h, r, d) {
      const s = new H.Shape(),
        a = w / 2,
        b = h / 2;
      s.moveTo(-a + r, -b);
      s.lineTo(a - r, -b);
      s.absarc(a - r, -b + r, r, -PI / 2, 0);
      s.lineTo(a, b - r);
      s.absarc(a - r, b - r, r, 0, PI / 2);
      s.lineTo(-a + r, b);
      s.absarc(-a + r, b - r, r, PI / 2, PI);
      s.lineTo(-a, -b + r);
      s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
      const q = new H.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 });
      q.rotateX(-PI / 2);
      return q;
    };
    Object.keys(TOWN.DECK).forEach(function (d) {
      const at = TOWN.DECK[d],
        n = fixed.at(at[0], at[1], at[2]);
      for (let i = 0; i < 9; i++)
        n.add(
          slab(1.5, 1.06, 0.13, 0.038),
          i % 2 ? '#fdfaf2' : '#e6dfcf',
          (((i * 5) % 7) - 3) * 0.0028,
          i * 0.038,
          (((i * 3) % 5) - 2) * 0.003
        );
      const G2 = new H.Group(),
        lid = keep(new H.MeshLambertMaterial({ map: tex(A.deckTop(d), 8), alphaTest: 0.5 }));
      add(plane(1.5, 1.06), lid, 0, 0.345, 0, G2).receiveShadow = true;
      G2.position.set(at[0], 0, at[1]);
      G2.rotation.y = at[2];
      scene.add(G2);
      decks[d] = G2;
    });
    const ck = new Kit();
    BLD.cup(ck);
    const cup = add(ck.geo(), tokM),
      CUP0 = TOWN.CUP,
      CUPS = 1.42;
    cup.position.set(CUP0[0], 0, CUP0[1]);
    cup.scale.setScalar(CUPS);
    cup.castShadow = true;
    fixed.m = null;
    // đồ vật quanh bàn: phần giấy, gỗ gộp chung với khu phố, phần đồng, sứ dùng chất liệu bóng của quân cờ
    (function () {
      const k = new Kit();
      k.shiny = true;
      MD.CITY.desk(fixed, k);
      const m = add(k.geo(), shineM);
      m.castShadow = m.receiveShadow = true;
    })();
    const townM = keep(
        new H.MeshLambertMaterial({
          map: tex(TOWN.atlas(), 8),
          vertexColors: true,
          flatShading: true,
          shadowSide: H.FrontSide
        })
      ),
      still = add(fixed.geo(), townM);
    still.castShadow = still.receiveShadow = true;
    // bóng tiếp xúc mềm dưới chân nhà, gốc cây, ống lắc: rất nhạt, chỉ để chân dính đất
    const UNDER = 0.18,
      FOOT = 0.22; // dưới quân cờ và xúc xắc, tan nhanh khi bay lên
    const footAt = function (y) {
      return FOOT * Math.exp(-Math.max(0, y) * 2.5);
    };
    (function () {
      const dark = town.dark.concat([[CUP0[0], CUP0[1], 1.25]]);
      Object.keys(TOWN.DECK).forEach(function (d) {
        dark.push([TOWN.DECK[d][0], TOWN.DECK[d][1], 2.1]);
      });
      const m = inst(
        plane(1, 1),
        keep(
          new H.MeshBasicMaterial({
            map: tex(soft('rgba(56,28,10,.75)', 'rgba(56,28,10,0)')),
            transparent: true,
            opacity: UNDER,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3
          })
        ),
        dark.length
      );
      m.count = dark.length;
      m.renderOrder = 2;
      dark.forEach(function (p, i) {
        m.setMatrixAt(i, M4.compose(V1.set(p[0], 0.024, p[1]), Q4.identity(), V2.set(p[2], 1, p[2])));
      });
    })();
    /* thuyền trên sông: một tàu buýt sông và năm ghe tam bản. Mỗi chiếc chạy qua lại trong khúc nước giữa hai cây cầu:
       [dòng, từ, tới, tốc độ, lệch khỏi giữa dòng] */
    const SAIL = [
        [0, 0.6, 0.85, 0.011, -0.06],
        [0, 0.37, 0.56, 0.007, -0.16],
        [0, 0.42, 0.62, -0.006, 0.14],
        [0, 0.12, 0.21, 0.005, 0],
        [1, 0.27, 0.55, 0.008, 0],
        [1, 0.7, 0.86, -0.007, 0]
      ].map(function (s, i) {
        return {
          c: TOWN.STREAM[s[0]],
          a: s[1],
          b: s[2],
          v: s[3],
          off: s[4],
          t: s[1] + (s[2] - s[1]) * ((i * 0.37 + 0.4) % 1)
        };
      }),
      ferry = (function () {
        const k = new Kit();
        BLD.boat(k, true);
        return add(k.geo(), flatM);
      })(),
      punts = (function () {
        const k = new Kit();
        BLD.boat(k, false);
        return inst(k.geo(), flatM, SAIL.length - 1);
      })();
    punts.count = SAIL.length - 1;
    const wake = inst(
      plane(1, 1),
      keep(new H.MeshBasicMaterial({ map: tex(TOWN.wake()), transparent: true, depthWrite: false })),
      SAIL.length
    );
    wake.count = SAIL.length;
    wake.renderOrder = 2;
    function sail(dt) {
      flow.offset.x -= dt * 0.022;
      glint.offset.x += dt * 0.009;
      river.emissiveIntensity = 0.75 + Math.sin(now * 0.0011) * 0.3;
      SAIL.forEach(function (b, i) {
        b.t += b.v * dt;
        if (b.t > b.b || b.t < b.a) {
          b.v = -b.v;
          b.t = clamp(b.t, b.a, b.b);
        }
        const p = b.c.getPoint(b.t),
          d = b.c.getTangent(b.t),
          l = Math.hypot(d.x, d.z),
          s = b.v < 0 ? -1 : 1,
          x = p.x - (d.z / l) * b.off,
          z = p.z + (d.x / l) * b.off,
          y = 0.024 + Math.sin(now * 0.0016 + i * 2) * 0.007,
          ry = Math.atan2(-d.z * s, d.x * s),
          k = i ? 1.2 : 1.38;
        Q4.setFromAxisAngle(UP, ry);
        wake.setMatrixAt(i, M4.compose(V1.set(x, 0.022, z), Q4, V2.set(i ? 0.52 : 1.05, 1, i ? 0.26 : 0.46)));
        if (i) punts.setMatrixAt(i - 1, M4.compose(V1.set(x, y, z), Q4, V2.set(k, k, k)));
        else {
          ferry.position.set(x, y, z);
          ferry.quaternion.copy(Q4);
          ferry.rotation.x += Math.sin(now * 0.0022) * 0.055; // thuyền buồm trong bàn nghiêng nhẹ theo sóng nước
          ferry.scale.setScalar(k);
        }
      });
      punts.instanceMatrix.needsUpdate = wake.instanceMatrix.needsUpdate = true;
    }

    // chi tiết biết động: kim đồng hồ chợ Bến Thành, hai chiếc xe nhỏ, bụi nắng
    const hands = inst(
        (function () {
          const k = new Kit();
          k.box('#2b1d12', 0.012, 0.1, 0.006);
          return k.geo();
        })(),
        flatM,
        6
      ),
      cars = inst(
        (function () {
          const k = new Kit();
          TOWN.BLD.car(k, '#ffffff', false);
          return k.geo();
        })(),
        flatM,
        2
      ),
      motes = (function () {
        // 14 hạt bụi nắng chiều Sài Gòn + 6 làn khói ấm mảnh bốc nhẹ từ ly cà phê phin (chung 1 draw call!)
        const q = new H.BufferGeometry(),
          p = [];
        for (let i = 0; i < 14; i++) p.push(((i * 5.3) % 11) - 5.5, 0.6 + ((i * 1.7) % 3), ((i * 3.1) % 10) - 5);
        for (let i = 0; i < 6; i++) p.push(MD.CITY.PLACE.cafe[0], 0.35 + i * 0.16, MD.CITY.PLACE.cafe[1]);
        q.setAttribute('position', new H.Float32BufferAttribute(p, 3));
        const m = new H.Points(
          keep(q),
          keep(
            new H.PointsMaterial({
              map: tex(soft('rgba(255,236,190,.9)', 'rgba(255,214,130,0)')),
              size: 0.11,
              transparent: true,
              opacity: 0.52,
              depthWrite: false,
              blending: H.AdditiveBlending
            })
          )
        );
        m.frustumCulled = false;
        m.renderOrder = 5;
        scene.add(m);
        return m;
      })();
    hands.count = 6;
    cars.count = 2;
    ['#d8432f', '#3f8f8a'].forEach(function (c, i) {
      cars.setColorAt(i, COL.set(c));
    });
    function street() {
      // mặt đồng hồ ở mặt trước và hai bên tháp chợ (tháp cao 0,66, rộng 0,32 × 0,3, chợ thu 0,9 lần)
      const at = TOWN.CLOCK;
      [0, PI / 2, -PI / 2].forEach(function (ry, f) {
        [
          [1, -now * 0.0001],
          [0.66, -now * 0.0001 * (1 / 12) - 1.9]
        ].forEach(function (h, j) {
          Q4.setFromAxisAngle(UP, ry).multiply(qC.setFromAxisAngle(FWD, h[1]));
          const out = (ry ? at.w : at.d) + 0.004 + j * 0.004;
          V1.set(at.x + Math.sin(ry) * out, at.y, at.z + Math.cos(ry) * out);
          hands.setMatrixAt(f * 2 + j, M4.compose(V1, Q4, V2.set(1.5 - j * 0.1, h[0], 1)));
        });
      });
      hands.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 2; i++) {
        const u = (now * 0.000021 + i * 0.47) % 1,
          p = TOWN.LOOP.getPointAt(u),
          d = TOWN.LOOP.getTangentAt(u);
        cars.setMatrixAt(
          i,
          M4.compose(V1.set(p.x, 0.004, p.z), Q4.setFromAxisAngle(UP, Math.atan2(-d.z, d.x)), V2.set(1.1, 1.1, 1.1))
        );
      }
      cars.instanceMatrix.needsUpdate = true;
      const p = motes.geometry.attributes.position,
        cf = MD.CITY.PLACE.cafe;
      for (let i = 0; i < 14; i++) {
        const t = now * 0.00006 + i * 1.7;
        p.setXYZ(
          i,
          ((((i * 5.3 + t * 1.6) % 12) + 12) % 12) - 6,
          0.7 + ((i * 1.7) % 3) + Math.sin(t * 2.3) * 0.4,
          ((i * 3.1) % 10) - 5 + Math.sin(t * 1.4 + i) * 0.7
        );
      }
      for (let i = 0; i < 6; i++) {
        const phase = (now * 0.00022 + i / 6) % 1;
        p.setXYZ(
          14 + i,
          cf[0] + Math.sin(phase * 6.28 + i) * (0.04 + phase * 0.14),
          0.34 + phase * 0.92,
          cf[1] + Math.cos(phase * 5.2 + i) * (0.04 + phase * 0.1)
        );
      }
      p.needsUpdate = true;
    }

    // nhà phố, biệt thự, biển chủ đất, dấu thế chấp, ô được chọn, song sắt, đèn lồng
    const hk = new Kit(true);
    TOWN.BLD.house(hk);
    const tk = new Kit(true);
    TOWN.BLD.villa(tk);
    const houses = inst(hk.geo(), townM, 88),
      hotels = inst(tk.geo(), townM, 22),
      TINT = ['#ffffff', '#ffe9b4', '#ffd9cc', '#dcefe4']; // bốn căn cùng ô mỗi căn một màu tường
    houses.castShadow = hotels.castShadow = houses.receiveShadow = hotels.receiveShadow = true;
    // hai khung giàn giáo tre dùng lại cho mọi công trình, chỉ hiện trong lúc xây
    const scaf = [false, true].map(function (big) {
      const k = new Kit();
      BLD.scaffold(k, big);
      const m = add(k.geo(), flatM);
      m.visible = false;
      m.castShadow = true;
      return m;
    });
    const own = inst(
      (function () {
        const k = new Kit();
        k.box('#ffffff', 0.88, 0.07, 0.24).box('#ffffff', 0.78, 0.025, 0.15, 0, 0.07, 0);
        return k.geo();
      })(),
      keep(new H.MeshLambertMaterial({ vertexColors: true, flatShading: true })),
      28
    );
    // huy hiệu chủ đất: mỗi ô đất một biển, cả 28 biển vẽ một lần. cell chỉ ô ảnh của nhân vật trong A.badges
    const LOTN = SG.LOTS.length,
      signG = MD.sign(),
      cell = new H.InstancedBufferAttribute(new Float32Array(LOTN * 2), 2),
      signM = keep(
        new H.MeshBasicMaterial({
          map: tex(A.badges(opt.im.crest && opt.im.crest.length ? opt.im.crest : opt.im.face || []), 8),
          toneMapped: false,
          side: H.DoubleSide
        })
      );
    signG.setAttribute('cell', cell);
    signM.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 cell;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (uv + cell) * vec2(1.0 / 6.0, 1.0 / 3.0);');
    };
    const signs = inst(signG, signM, LOTN);
    signs.count = LOTN;
    // pose: tư thế từng biển; to = chủ thật, w = chủ đang hiện (khác nhau lúc đang lật), y = độ cao, up và spin = phần cộng thêm lúc có hoạt ảnh
    const pose = SG.LOTS.map(function (i) {
      const q = A.at(i, 0, 1.815);
      return { w: -1, row: 0, x: wx(q.x), z: wx(q.y), low: A.cell(i).s === 'b', y: 0, up: 0, spin: 0, act: 0, to: -1 };
    });
    let faced = 9; // hướng máy quay lúc xoay biển lần cuối
    const plant = function (k) {
      const p = pose[k];
      M4.compose(
        V1.set(p.x, 0.112 + p.y + p.up, p.z),
        Q4.setFromAxisAngle(UP, faced + p.spin),
        V2.setScalar(p.w < 0 ? 0 : 1)
      );
      signs.setMatrixAt(k, M4);
      signs.instanceMatrix.needsUpdate = true;
      if (p.w < 0) return;
      cell.setXY(k, V.P[p.w].ch, 2 - p.row);
      cell.needsUpdate = true;
    };
    // cờ phướn ở đầu dải màu của đất đủ bộ
    const flagK = new Kit();
    flagK.cyl('#f4e3b4', 0.011, 0.014, 0.42, 0, 0, 0, 6).ball('#f4e3b4', 0.02, 0, 0.43, 0, 6);
    (function () {
      const q = new H.BufferGeometry();
      q.setAttribute(
        'position',
        new H.Float32BufferAttribute(
          [0.01, 0.4, 0, 0.01, 0.25, 0, 0.24, 0.325, 0, 0.01, 0.4, 0, 0.24, 0.325, 0, 0.01, 0.25, 0],
          3
        )
      );
      q.computeVertexNormals();
      flagK.add(q, '#ffffff', 0, 0, 0);
    })();
    const flags = inst(flagK.geo(), flatM, LOTN),
      poles = [];
    const wave = function (t) {
      poles.forEach(function (p, k) {
        const turn = faced - 0.15 + Math.sin(t * 0.0026 + k * 1.9) * 0.28;
        flags.setMatrixAt(k, M4.compose(V1.set(p[0], 0.112, p[1]), Q4.setFromAxisAngle(UP, turn), V2.setScalar(1)));
      });
      flags.instanceMatrix.needsUpdate = true;
    };
    // người chủ mới: biển cắm phập xuống rồi nảy nhẹ; đổi chủ: biển xoay lật nửa vòng sang mặt người mới
    const stake = function (k, w, still) {
      const p = pose[k],
        old = p.w,
        id = ++p.act;
      p.up = p.spin = 0;
      p.to = w;
      still = still || w < 0 || calm();
      if (old < 0 || still) p.w = w;
      if (still) return;
      if (old < 0)
        tween(450, function (f) {
          if (p.act !== id) return;
          p.up = f < 0.55 ? 0.7 * (1 - Math.pow(f / 0.55, 2)) : 0.09 * Math.sin(((f - 0.55) / 0.45) * PI) * (1.3 - f);
          if (f === 1) p.up = 0;
          plant(k);
        });
      else
        tween(320, function (f) {
          if (p.act !== id) return;
          if (f >= 0.5) p.w = w;
          p.spin = f === 1 ? 0 : f < 0.5 ? f * PI : (f - 1) * PI;
          plant(k);
        });
    };
    const sets = inst(
      plane(1, 0.2),
      keep(
        new H.MeshBasicMaterial({
          map: (function () {
            const c = document.createElement('canvas'),
              k = c.getContext('2d'),
              q = k.createLinearGradient(0, 0, 0, 64);
            c.width = 4;
            c.height = 64;
            q.addColorStop(0, 'rgba(255,196,64,0)');
            q.addColorStop(0.36, 'rgba(255,200,72,.5)');
            q.addColorStop(0.46, 'rgba(255,226,140,1)');
            q.addColorStop(0.84, 'rgba(255,206,86,1)');
            q.addColorStop(1, 'rgba(255,196,64,0)');
            k.fillStyle = q;
            k.fillRect(0, 0, 4, 64);
            return tex(c);
          })(),
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      ),
      28
    );
    sets.renderOrder = 3;
    const mc = document.createElement('canvas');
    (function (k) {
      mc.width = 256;
      mc.height = 110;
      k.fillStyle = 'rgba(247,240,220,.93)';
      k.fillRect(0, 0, 256, 110);
      k.strokeStyle = k.fillStyle = '#a92822';
      k.lineWidth = 9;
      k.strokeRect(9, 9, 238, 92);
      k.font = '700 52px Rokkitt, serif';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.fillText(tr('Thế chấp'), 128, 60, 214);
    })(mc.getContext('2d'));
    const mort = inst(plane(0.88, 0.38), keep(new H.MeshBasicMaterial({ map: tex(mc, 8), transparent: true })), 28);
    const ring = (function () {
      const c = document.createElement('canvas'),
        k = c.getContext('2d');
      c.width = c.height = 128;
      k.fillStyle = 'rgba(255,255,255,.3)';
      k.fillRect(0, 0, 128, 128);
      k.strokeStyle = '#fff';
      k.lineWidth = 16;
      k.strokeRect(6, 6, 116, 116);
      return tex(c);
    })();
    const quad = function (color, op) {
      const m = add(
        plane(1, 1),
        keep(new H.MeshBasicMaterial({ map: ring, color: color, transparent: true, opacity: op, depthWrite: false })),
        0,
        0.03,
        0
      );
      m.visible = false;
      m.renderOrder = 3;
      return m;
    };
    const cover = function (m, i) {
      const c = A.cell(i);
      m.position.set(wx(c.x + c.w / 2), 0.03, wx(c.y + c.h / 2));
      m.scale.set(c.w, 1, c.h);
    };
    const hov = quad('#f2c651', 0.9),
      marks = inst(
        plane(1, 1),
        keep(
          new H.MeshBasicMaterial({ map: ring, color: '#ffc92e', transparent: true, opacity: 0.95, depthWrite: false })
        ),
        40
      ),
      glows = [0, 1, 2, 3, 4, 5].map(function () {
        return quad('#fff', 0);
      });
    let gi = 0;
    // viền màu quanh mọi ô đất của một người (rê chuột lên thẻ nhân vật)
    const zone = inst(
      plane(1, 1),
      keep(new H.MeshBasicMaterial({ map: ring, transparent: true, depthWrite: false, toneMapped: false })),
      LOTN
    );
    marks.renderOrder = zone.renderOrder = 3;
    const barsK = new Kit();
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      barsK.cyl('#3a3a40', 0.013, 0.013, 0.46, Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32, 6);
    }
    [0.02, 0.24, 0.45].forEach(function (y) {
      barsK.tor('#4a4a52', 0.32, 0.014, 0, y, 0, PI / 2, 0, 0, 20);
    });
    const bars = add(barsK.geo(), tokM, wx(0.975), 0, wx(11.025));
    bars.visible = false;
    const lan = new H.Group();
    (function () {
      const k = new Kit();
      [-0.44, 0.44].forEach(function (x) {
        k.cyl('#8a5a2c', 0.012, 0.014, 0.6, x, 0, 0, 6);
      });
      k.cyl('#5b3a1c', 0.004, 0.004, 0.88, 0, 0.12, 0, 4, 0, PI / 2);
      add(k.geo(), flatM, 0, 0, 0, lan);
      const l = new Kit();
      [-0.3, -0.1, 0.1, 0.3].forEach(function (x, i) {
        const b = new H.SphereGeometry(0.062, 10, 7);
        b.scale(1, 0.85, 1);
        l.add(b, i % 2 ? '#f2b632' : '#d8341f', x, -0.075, 0)
          .cyl('#f2c651', 0.02, 0.02, 0.012, x, -0.028, 0, 8)
          .cyl('#f2c651', 0.02, 0.02, 0.012, x, -0.135, 0, 8)
          .cyl('#d8341f', 0.004, 0.012, 0.04, x, -0.175, 0, 5);
      });
      B._l = add(l.geo(), keep(new H.MeshBasicMaterial({ vertexColors: true })), 0, 0.56, 0, lan);
    })();
    add(
      plane(1.5, 1.9),
      keep(
        new H.MeshBasicMaterial({
          map: tex(soft('rgba(255,184,58,.62)', 'rgba(255,170,50,0)')),
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      ),
      0,
      0.026,
      0,
      lan
    ).renderOrder = 3;
    lan.visible = false;
    scene.add(lan);
    // hũ tiền Thảo Cầm Viên
    const pot = new H.Group();
    (function () {
      const k = new Kit(),
        b = new H.SphereGeometry(0.3, 16, 12);
      b.scale(1, 0.85, 1);
      k.add(b, '#b5562f', 0, 0.25, 0)
        .cyl('#8f3f20', 0.17, 0.2, 0.08, 0, 0.45, 0, 16)
        .cyl('#f2c651', 0.14, 0.14, 0.02, 0, 0.52, 0, 14)
        .box('#c79a3a', 0.2, 0.015, 0.1, 0.03, 0.54, 0.02, 0.5, 0, 0.3)
        .box('#26737a', 0.2, 0.015, 0.1, -0.04, 0.55, -0.02, -0.4, 0.2);
      add(k.geo(), tokM, 0, 0, 0, pot);
      pot.position.set(wx(0.34), 0, wx(1.18));
      pot.visible = false;
      scene.add(pot);
    })();

    // quân cờ
    let V = null,
      toks = [];
    // bóng tiếp xúc tròn dưới 4 quân cờ (0–3) và 3 xúc xắc (4–6): cả bảy cái vẽ một lần, độ đậm riêng từng cái (fade)
    const feet = (function () {
      const q = plane(1, 1),
        fade = new H.InstancedBufferAttribute(new Float32Array(7), 1),
        m = new H.MeshBasicMaterial({
          map: tex(soft('rgba(56,28,10,.75)', 'rgba(56,28,10,0)')),
          transparent: true,
          depthWrite: false
        });
      q.setAttribute('fade', fade);
      m.onBeforeCompile = function (s) {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float vFade;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vFade;')
          .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
      };
      const all = inst(q, keep(m), 7);
      all.count = 7;
      all.renderOrder = 2;
      return [0, 1, 2, 3, 4, 5, 6].map(function (k) {
        const f = { x: 0, z: 0, on: false };
        const put = function () {
          const w = f.on ? (k < 4 ? 0.78 : 0.95) : 0;
          all.setMatrixAt(k, M4.compose(V1.set(f.x, 0.017, f.z), Q4.identity(), V2.set(w, 1, w)));
          all.instanceMatrix.needsUpdate = true;
        };
        // y = độ cao của vật so với mặt bàn
        f.put = function (x, z, y) {
          f.x = x;
          f.z = z;
          fade.setX(k, footAt(y));
          fade.needsUpdate = true;
          put();
        };
        f.show = function (on) {
          f.on = on;
          put();
        };
        f.show(false);
        return f;
      });
    })();
    const halo = add(new H.TorusGeometry(0.33, 0.02, 6, 32), keep(new H.MeshBasicMaterial({ color: '#ffcf3a' })));
    halo.rotation.x = PI / 2;
    halo.visible = false;
    // quân cờ dựng lại mỗi ván: bỏ hẳn khối và chất liệu cũ khỏi bộ nhớ card đồ hoạ
    function dropToks() {
      toks.forEach(function (t) {
        scene.remove(t.g);
        t.s.show(false);
        t.g.geometry.dispose();
      });
      toks = [];
    }
    function buildToks() {
      dropToks();
      toks = V.P.map(function (P, p) {
        const c = SG.CHARS[P.ch].a,
          k = new Kit();
        k
          .cyl('#a8803c', 0.235, 0.25, 0.03, 0, 0, 0, 22)
          .cyl(c, 0.232, 0.24, 0.045, 0, 0.028, 0, 22)
          .cyl(BRASS, 0.205, 0.225, 0.02, 0, 0.07, 0, 22)
          .at(0, 0, 0, 1.18, 0.085).shiny = true;
        TOK[P.ch](k);
        const body = new H.Mesh(k.geo(), shineM);
        body.castShadow = body.receiveShadow = true;
        scene.add(body);
        return { g: body, s: feet[p], act: 0 }; // act tăng mỗi khi quân bắt đầu một động tác mới
      });
    }
    const face = function (i, s) {
      const c = A.cell(i);
      return (
        { b: PI, l: PI / 2, t: 0, r: -PI / 2, c: { 0: PI, 10: PI / 2, 20: 0, 30: -PI / 2 }[i] }[c.s] + (s < 0 ? PI : 0)
      );
    };
    const place = function (t, x, z, y) {
      t.g.position.set(x, y || 0, z);
      // bóng tiếp xúc nằm đúng dưới chân, bay lên thì tan nhanh; bóng xiên theo nắng do đèn vẽ
      t.s.put(x, z, y || 0);
    };

    // xúc xắc gỗ bo góc, 6 mặt vẽ bằng canvas
    const DSZ = 0.54,
      dice = [],
      NORM = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
      ];
    function die(sp) {
      const q = new H.BoxGeometry(1, 1, 1, 4, 4, 4),
        p = q.attributes.position,
        n = q.attributes.normal,
        v = new H.Vector3(),
        c = new H.Vector3(),
        r = 0.13;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        c.set(clamp(v.x, r - 0.5, 0.5 - r), clamp(v.y, r - 0.5, 0.5 - r), clamp(v.z, r - 0.5, 0.5 - r));
        v.sub(c).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
        v.multiplyScalar(r).add(c);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      // sáu mặt chung một tấm 3 × 2: mỗi viên chỉ tốn một lượt vẽ
      const F = sp ? ['1', '2', '3', 'lord', 'lord', 'lam'] : [2, 5, 1, 6, 3, 4],
        all = document.createElement('canvas'),
        k = all.getContext('2d'),
        uv = q.attributes.uv,
        per = uv.count / 6;
      all.width = 384;
      all.height = 256;
      F.forEach(function (f, j) {
        k.drawImage(A.pipFace(f), (j % 3) * 128, j < 3 ? 0 : 128, 128, 128);
        for (let i = j * per; i < (j + 1) * per; i++)
          uv.setXY(i, ((j % 3) + 0.01 + uv.getX(i) * 0.98) / 3, ((j < 3 ? 1 : 0) + 0.01 + uv.getY(i) * 0.98) / 2);
      });
      const m = add(q, keep(new H.MeshPhongMaterial({ map: tex(all, 4), shininess: 45, specular: '#3a3024' })));
      m.scale.setScalar(DSZ);
      m.visible = false;
      m.castShadow = true;
      return { m: m, s: feet[4 + dice.length], F: F, act: 0 }; // act tăng mỗi khi viên này bắt đầu một động tác mới
    }
    for (let k = 0; k < 3; k++) dice.push(die(k === 2));

    [ferry, punts, cars, own, signs, flags, bars, lan, pot].forEach(function (o) {
      o.traverse(function (m) {
        if (m.isMesh && !m.material.transparent) m.castShadow = true;
      });
    });
    /* ---------- vòng vẽ: chỉ vẽ khi có gì đổi; đứng yên thì 30 khung hình/giây cho tàu và đèn lồng, ẩn tab thì dừng hẳn ---------- */
    let now = 0,
      last = 0,
      raf = 0,
      dirty = true,
      dead = false,
      weak = false,
      beat = 0,
      slow = 0;
    // gen tăng khi bỏ dở mọi hoạt ảnh (ván mới, đổi bàn): việc đang chờ thấy gen khác thì dừng
    let gen = 0;
    const tws = [];
    // việc hẹn giờ của bàn (tiếng xúc xắc chạm bàn): chạy xong thì tự rời danh sách, bỏ ván thì huỷ hết
    const timers = new Set(),
      later = function (fn, ms) {
        const id = setTimeout(function () {
          timers.delete(id);
          fn();
        }, ms);
        timers.add(id);
      };
    function tick(t) {
      raf = 0;
      if (dead) return;
      now = t;
      const dt = Math.min(0.1, (t - last) / 1000),
        act = tws.length > 0 || dirty || moving;
      if (!act && t - last < 31) return ask();
      last = t;
      dirty = false;
      for (let i = tws.length - 1; i >= 0; i--) {
        const w = tws[i],
          f = clamp((t - w.t0) / w.d, 0, 1);
        if (t < w.t0) continue;
        w.fn(f);
        if (f >= 1) {
          tws.splice(i, 1);
          w.res();
        }
      }
      if (!calm()) {
        sail(dt);
        street();
        if (poles.length) wave(t);
        if (lan.visible) B._l.rotation.x = Math.sin(t * 0.0021) * 0.16;
        if (halo.visible) halo.scale.setScalar(1 + Math.sin(t * 0.005) * 0.05);
        if (marks.count) marks.material.opacity = 0.7 + Math.sin(t * 0.006) * 0.28;
      }
      glide(dt);
      if (V && Math.abs(view.az - faced) > 0.01) {
        faced = view.az;
        for (let k = 0; k < LOTN; k++) plant(k);
        wave(t);
      }
      // khi bàn đứng yên chỉ có thuyền và xe chạy: 6 khung tính lại bóng một lần (~5Hz) để tiết kiệm ~60% GPU mà bóng vẫn mượt!
      if (!weak && !calm() && !tws.length && ++beat % 6 === 0) shade();
      if (tws.length && !weak) {
        shade(); // quân cờ, xúc xắc đang chuyển động: bóng đổ chạy theo
        slow = dt > 0.026 ? slow + dt : Math.max(0, slow - dt * 2);
        // dưới 40 khung hình/giây suốt 2 giây: card đồ hoạ yếu, thôi tính lại bóng từng khung và giảm độ nét
        if (slow > 2) {
          weak = true;
          ren.setPixelRatio(1);
          sun.shadow.mapSize.set(1024, 1024);
          if (sun.shadow.map) sun.shadow.map.dispose();
          sun.shadow.map = null;
          shade();
          B.resize();
        }
      }
      if (ren.getContext().isContextLost()) return; // onLost sẽ chuyển sang bàn phẳng
      ren.render(scene, cam);
      if (!calm() || tws.length || dirty || moving) ask();
    }
    function ask() {
      if (!raf && !dead && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function draw() {
      dirty = true;
      ask();
    }
    const vis = function () {
      if (!document.hidden) {
        last = performance.now();
        draw();
      }
    };
    document.addEventListener('visibilitychange', vis);
    // chạy fn(0…1) trong d mili giây; tắt hoạt ảnh hoặc tab ẩn thì nhảy thẳng tới cuối
    function tween(d, fn, delay) {
      if (dead) return Promise.resolve();
      if (calm() || document.hidden) {
        fn(1);
        draw();
        return Promise.resolve();
      }
      return new Promise(function (res) {
        tws.push({ t0: performance.now() + (delay || 0), d: d, fn: fn, res: res });
        ask();
      });
    }
    function flush() {
      gen++;
      timers.forEach(clearTimeout);
      timers.clear();
      tws.splice(0).forEach(function (w) {
        w.fn(1);
        w.res();
      });
    }
    const eo = function (f) {
        return 1 - Math.pow(1 - f, 3);
      },
      eio = function (f) {
        return f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
      };

    /* ---------- vòng phố mở rộng: dựng lúc bật lần đầu, tắt thì chỉ giấu đi ---------- */
    let suburb = null;
    B.city = function (on) {
      if (on && !suburb) {
        const R = MD.CITY.ring(opt.im.cityArt);
        suburb = new H.Group();
        scene.add(suburb);
        const hazy = function (m) {
          keep(m).fog = true;
          return m;
        };
        const y = MD.CITY.LAND;
        add(R.land, hazy(new H.MeshLambertMaterial({ map: tex(R.ground, 8) })), 0, y, 0, suburb);
        const w = hazy(river.clone());
        w.polygonOffset = true;
        w.polygonOffsetFactor = -2;
        w.polygonOffsetUnits = -2;
        add(R.water, w, 0, y + 0.038, 0, suburb);
        const houses = townM.clone();
        houses.shadowSide = null;
        add(R.geo, hazy(houses), 0, 0, 0, suburb);
        [
          [R.rows, leafy, leafM],
          [R.trees, MD.CITY.tree(), hazy(new H.MeshLambertMaterial({ vertexColors: true, flatShading: true }))]
        ].forEach(function (e) {
          const t = inst(e[1], e[2], e[0].length);
          t.count = e[0].length;
          e[0].forEach(function (p, i) {
            const turn = Q4.setFromAxisAngle(V2.set(0, 1, 0), i * 1.7);
            t.setMatrixAt(i, M4.compose(V1.set(p[0], y, p[1]), turn, V2.set(p[2], p[2], p[2])));
          });
          suburb.add(t);
        });
      }
      if (suburb) suburb.visible = !!on;
      if (room && room.wide) room.wide.visible = !on;
      scene.fog = on ? new H.FogExp2(MD.CITY.HAZE, 0.0155) : null;
      ren.setClearColor(on ? MD.CITY.HAZE : 0, on ? 1 : 0);
      push();
    };

    /* ---------- máy quay ---------- */
    const std = function () {
        return host.clientHeight > host.clientWidth ? TALL : STD;
      },
      saved = C.store.get('sg-angle3', null),
      view = Object.assign({ x: 0, z: 0 }, std(), saved || {}),
      goal = Object.assign({}, view);
    let moving = false,
      base = 22,
      hero = 0, // tăng khi người chơi tự xoay bàn: thôi lướt mở màn
      lean = null,
      fol = opt.follow !== false;
    const FR = [
      [-6.74, -6.74],
      [6.74, -6.74],
      [6.74, 6.74],
      [-6.74, 6.74]
    ];
    // vùng trống giữa thanh trên và thanh nút; bàn được canh vừa vào đó
    function safe() {
      const w = host.clientWidth,
        h = host.clientHeight,
        tall = h > w;
      return tall ? { l: 4, r: w - 4, t: 100, b: h - 128 } : { l: 20, r: w - 20, t: 14, b: h - 70, side: 236 };
    }
    function aim(v, dist, dx, dz) {
      const s = Math.sin(v.pol),
        tx = v.x + (dx || 0),
        tz = v.z + (dz || 0);
      cam.position.set(tx + dist * s * Math.sin(v.az), dist * Math.cos(v.pol), tz + dist * s * Math.cos(v.az));
      cam.lookAt(tx, 0, tz);
      cam.updateMatrixWorld();
    }
    function fit() {
      // khoảng cách để cả bàn lọt vùng trống ở góc nhìn hiện tại
      const w = host.clientWidth,
        h = host.clientHeight,
        S = safe(),
        P = new H.Vector3();
      if (!w || !h) return;
      cam.aspect = w / h;
      cam.clearViewOffset();
      cam.updateProjectionMatrix();
      const v = { az: view.az, pol: view.pol, x: 0, z: 0 };
      let lo = 12,
        hi = 80,
        box = null;
      for (let k = 0; k < 16; k++) {
        const d = (lo + hi) / 2;
        aim(v, d);
        let x0 = 1e9,
          x1 = -1e9,
          y0 = 1e9,
          y1 = -1e9;
        const pts = [];
        FR.forEach(function (f) {
          [0.14, -0.6].forEach(function (y) {
            P.set(f[0], y, f[1]).project(cam);
            const sx = ((P.x + 1) / 2) * w,
              sy = ((1 - P.y) / 2) * h;
            pts.push([sx, sy]);
            x0 = Math.min(x0, sx);
            x1 = Math.max(x1, sx);
            y0 = Math.min(y0, sy);
            y1 = Math.max(y1, sy);
          });
        });
        const cy = (y0 + y1) / 2,
          H2 = S.b - S.t;
        let ok = y1 - y0 <= H2 && x1 - x0 <= S.r - S.l;
        // thẻ nhân vật nằm ở bốn góc: đỉnh bàn không được chui xuống dưới thẻ
        if (ok && S.side)
          pts.forEach(function (p) {
            const dx = Math.abs(p[0] - (x0 + x1) / 2),
              dy = Math.abs(p[1] - cy);
            if (dy > H2 / 2 - 128 && dx > w / 2 - S.side) ok = false;
          });
        if (ok) {
          hi = d;
          box = [x0, x1, y0, y1];
        } else lo = d;
      }
      base = hi;
      if (box)
        cam.setViewOffset(
          w,
          h,
          Math.round((box[0] + box[1]) / 2 - (S.l + S.r) / 2),
          Math.round((box[2] + box[3]) / 2 - (S.t + S.b) / 2),
          w,
          h
        );
    }
    function glide(dt) {
      const k = calm() ? 1 : 1 - Math.pow(0.002, dt);
      let far = 0;
      ['az', 'pol', 'zoom', 'x', 'z'].forEach(function (n) {
        const d = goal[n] - view[n];
        if (Math.abs(d) < 0.0006) view[n] = goal[n];
        else {
          view[n] += d * k;
          far = 1;
        }
      });
      const L = lean || { x: 0, z: 0, z0: 1 },
        l = glide.l;
      ['x', 'z', 'z0'].forEach(function (n) {
        const d = L[n] - l[n];
        if (Math.abs(d) < 0.002) l[n] = L[n];
        else {
          l[n] += d * k * 0.55;
          far = 1;
        }
      });
      if (far || moving || glide.first) {
        if (glide.pol !== view.pol || glide.az !== view.az) {
          fit();
          glide.pol = view.pol;
          glide.az = view.az;
        }
        aim(view, base * view.zoom * l.z0, l.x, l.z);
        glide.first = false;
      }
      moving = !!far;
    }
    glide.l = { x: 0, z: 0, z0: 1 };
    glide.first = true;
    const push = function () {
      moving = true;
      glide.first = true;
      draw();
    };
    const remember = function () {
      C.store.set('sg-angle3', { az: goal.az, pol: goal.pol, zoom: goal.zoom, x: goal.x, z: goal.z });
    };
    B.home = function (front) {
      while (goal.az > PI) {
        goal.az -= 2 * PI;
        view.az -= 2 * PI;
      }
      while (goal.az < -PI) {
        goal.az += 2 * PI;
        view.az += 2 * PI;
      }
      Object.assign(goal, front ? FRONT : std(), { x: 0, z: 0 });
      if (front) remember();
      else C.store.set('sg-angle3', null);
      push();
    };
    // lia nhẹ 12% về phía việc đang xảy ra; tắt được bằng nút máy quay
    B.follow = function (what, v) {
      if (!fol || !what || calm() || goal.zoom < 0.8) {
        if (lean) {
          lean = null;
          push();
        }
        return;
      }
      const p =
        what === 'dice'
          ? { x: DZ[0], z: DZ[1] }
          : what === 'jail'
            ? { x: -5, z: 5 }
            : what === 'token'
              ? toks[v].g.position
              : { x: wx(A.at(v, 0, 0.7).x), z: wx(A.at(v, 0, 0.7).y) };
      lean = { x: p.x * 0.12, z: p.z * 0.12, z0: what === 'token' ? 0.97 : 0.93 };
      push();
    };
    // mở ván: máy quay lướt từ góc thấp, sát khu phố về góc đang dùng
    B.intro = function () {
      if (calm() || document.hidden) return;
      const from = { az: goal.az - 0.5, pol: 1.08, zoom: goal.zoom * 0.62, x: 1.2, z: 0.6 },
        to = Object.assign({}, goal),
        id = ++hero;
      return tween(1100, function (f) {
        if (id !== hero) return;
        const u = eio(f);
        ['az', 'pol', 'zoom', 'x', 'z'].forEach(function (n) {
          view[n] = from[n] + (to[n] - from[n]) * u;
        });
        glide.first = true;
      });
    };
    B.setFollow = function (v) {
      fol = v;
      if (!v) {
        lean = null;
        push();
      }
    };

    /* ---------- chuột và ngón tay: kéo để xoay, cuộn hoặc chụm để phóng, bấm vào ô ---------- */
    const ray = new H.Raycaster(),
      ground = new H.Plane(new H.Vector3(0, 1, 0), 0),
      hit = new H.Vector3(),
      ptr = {};
    let drag = 0,
      pinch = 0;
    function ground3(e) {
      const r = W.getBoundingClientRect();
      ray.setFromCamera(
        new H.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
        cam
      );
      return ray.ray.intersectPlane(ground, hit);
    }
    function tileAt(e) {
      const p = ground3(e);
      if (!p) return -1;
      const x = p.x + 6,
        y = p.z + 6;
      if (x < 0 || y < 0 || x > 12 || y > 12) return -1;
      for (let i = 0; i < 40; i++) {
        const c = A.cell(i);
        if (x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h) return i;
      }
      return -1;
    }
    let over = -1;
    const hover = function (i) {
      if (i === over) return;
      over = i;
      hov.visible = i >= 0;
      if (i >= 0) cover(hov, i);
      W.style.cursor = i >= 0 ? 'pointer' : 'grab';
      draw();
      if (B.onHover) B.onHover(i);
    };
    const zoomBy = function (f, e) {
      const p = e && ground3(e),
        z = clamp(goal.zoom * f, 0.32, 1.15),
        k = 1 - z / goal.zoom;
      if (p && z < 1) {
        goal.x = clamp(goal.x + (p.x - goal.x) * k, -5, 5);
        goal.z = clamp(goal.z + (p.z - goal.z) * k, -5, 5);
      }
      if (z >= 1) goal.x = goal.z = 0;
      goal.zoom = z;
      push();
      remember();
    };
    W.addEventListener('pointerdown', function (e) {
      ptr[e.pointerId] = [e.clientX, e.clientY];
      hero++;
      drag = 0;
      pinch = 0;
      try {
        W.setPointerCapture(e.pointerId);
      } catch (x) {
        /* bỏ qua */
      }
    });
    W.addEventListener('pointermove', function (e) {
      const o = ptr[e.pointerId],
        ids = Object.keys(ptr);
      if (!o) {
        if (e.pointerType === 'mouse') hover(tileAt(e));
        return;
      }
      const dx = e.clientX - o[0],
        dy = e.clientY - o[1];
      ptr[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length > 1) {
        const a = ptr[ids[0]],
          b = ptr[ids[1]],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoomBy(pinch / d);
        pinch = d;
        drag = 99;
        return;
      }
      drag += Math.abs(dx) + Math.abs(dy);
      if (drag < 6) return;
      hover(-1);
      goal.az -= dx * 0.006;
      goal.pol = clamp(goal.pol - dy * 0.005, 0.05, 1.12);
      view.az = goal.az;
      view.pol = goal.pol;
      push();
    });
    let tap = { t: 0, x: 0, y: 0 },
      wait = 0;
    // lại gần chỗ vừa bấm đúp để ngắm; đang ở gần thì lùi về toàn cảnh
    function near(e) {
      if (goal.zoom < 0.8) return B.home();
      const p = ground3(e);
      if (!p) return;
      Object.assign(goal, { zoom: 0.38, x: clamp(p.x, -5, 5), z: clamp(p.z, -5, 5) });
      push();
      remember();
    }
    const up = function (e) {
      const had = ptr[e.pointerId];
      delete ptr[e.pointerId];
      if (!had || e.type === 'pointercancel') return;
      if (drag >= 6) return remember();
      const i = tileAt(e),
        t = performance.now(),
        twice = t - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14; // hai cú vào cùng một chỗ
      tap = { t: twice ? 0 : t, x: e.clientX, y: e.clientY };
      clearTimeout(wait);
      if (twice) return near(e);
      if (i < 0 || !B.onPick) return;
      // đang chọn ô hoặc tắt hoạt ảnh thì mở ngay; còn lại chờ một nhịp xem có phải bấm đúp không
      if (marks.count || calm()) B.onPick(i);
      else
        wait = setTimeout(function () {
          if (!dead) B.onPick(i);
        }, 210);
    };
    W.addEventListener('pointerup', up);
    W.addEventListener('pointercancel', up);
    W.addEventListener('pointerleave', function () {
      hover(-1);
    });
    W.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0014), e);
      },
      { passive: false }
    );

    /* ---------- trạng thái bàn ---------- */
    const rotOf = function (i) {
      return { b: 0, t: PI, l: -PI / 2, r: PI / 2 }[A.cell(i).s];
    }; // mặt tiền quay về phía tên phố
    const where = function (i, h) {
      const p = A.plot(i, h === 5 ? null : h - 1);
      return [wx(p.x), wx(p.y), rotOf(i)];
    };
    let slot = {};
    function setH(m, k, w, s, sy, y) {
      m.setMatrixAt(
        k,
        M4.compose(V1.set(w[0], y || 0, w[1]), Q4.setFromAxisAngle(UP, w[2]), V2.set(s, sy == null ? s : sy, s))
      );
      m.instanceMatrix.needsUpdate = true;
    }
    B.sync = function (v) {
      const first =
        !V ||
        V.P.length !== v.P.length ||
        V.P.some(function (P, p) {
          return P.ch !== v.P[p].ch;
        });
      V = v;
      if (first) buildToks();
      let a = 0,
        b = 0,
        o = 0,
        m = 0;
      slot = {};
      SG.LOTS.forEach(function (i, k) {
        const h = v.h[i],
          w = v.owner[i],
          sg = pose[k];
        if (w !== sg.to) stake(k, w, first);
        sg.row = v.mort[i] ? 2 : w >= 0 && T[i].k === 'st' && SG.hasSet(v, w, T[i].g) ? 1 : 0;
        sg.y = (sg.low ? 0.15 : 0.3) - (v.mort[i] ? (sg.low ? 0.02 : 0.15) : 0);
        plant(k);
        if (h === 5) {
          slot[i + '-5'] = [hotels, b];
          setH(hotels, b++, where(i, 5), 1.15);
        } else
          for (let k = 1; k <= h; k++) {
            slot[i + '-' + k] = [houses, a];
            houses.setColorAt(a, COL.set(TINT[(k + i) % 4]));
            setH(houses, a++, where(i, k), 1.12);
          }
        if (w >= 0) {
          const q = A.at(i, 0, 1.815), // trên mặt khung gỗ, ngay ngoài ô đất
            s = A.cell(i).s;
          own.setMatrixAt(
            o,
            M4.compose(
              V1.set(wx(q.x), 0.112, wx(q.y)),
              Q4.setFromAxisAngle(UP, s === 'l' || s === 'r' ? PI / 2 : 0),
              V2.set(1, 1, 1)
            )
          );
          COL.set(SG.CHARS[v.P[w].ch].a);
          if (v.mort[i]) COL.lerp(C2.set('#8d867a'), 0.7);
          own.setColorAt(o++, COL);
        }
        if (v.mort[i]) {
          const q = A.at(i, 0, 1.08);
          mort.setMatrixAt(
            m++,
            M4.compose(V1.set(wx(q.x), 0.039, wx(q.y)), Q4.setFromAxisAngle(UP, 0.16), V2.set(1, 1, 1))
          );
        }
      });
      houses.count = a;
      hotels.count = b;
      own.count = o;
      mort.count = m;
      own.instanceMatrix.needsUpdate = mort.instanceMatrix.needsUpdate = true;
      if (own.instanceColor) own.instanceColor.needsUpdate = true;
      if (houses.instanceColor) houses.instanceColor.needsUpdate = true;
      // đủ bộ độc quyền: mép khung cạnh các ô của bộ đó ánh vàng
      let e = 0;
      poles.length = 0;
      SG.LOTS.forEach(function (i) {
        if (T[i].k !== 'st' || v.owner[i] < 0 || !SG.hasSet(v, v.owner[i], T[i].g)) return;
        const f = A.at(i, -0.38, 1.815);
        flags.setColorAt(poles.length, COL.set(SG.CHARS[v.P[v.owner[i]].ch].a));
        poles.push([wx(f.x), wx(f.y)]);
        const q = A.at(i, 0, 1.56); // đúng gờ khung, không che dòng giá
        sets.setMatrixAt(
          e++,
          M4.compose(V1.set(wx(q.x), 0.14, wx(q.y)), Q4.setFromAxisAngle(UP, rotOf(i)), V2.set(1, 1, 1))
        );
      });
      sets.count = flags.count = e;
      if (flags.instanceColor) flags.instanceColor.needsUpdate = true;
      wave(now);
      sets.instanceMatrix.needsUpdate = true;
      v.P.forEach(function (P, p) {
        const t = toks[p];
        t.g.visible = !P.out;
        t.s.show(!P.out);
        if (P.out) return;
        const same = v.P.map(function (y, q) {
            return !y.out && y.pos === P.pos && !y.jail === !P.jail ? q : -1;
          }).filter(function (q) {
            return q >= 0;
          }),
          q = A.stand(P.pos, same.indexOf(p), same.length, !!P.jail);
        place(t, wx(q.x), wx(q.y));
        t.g.rotation.set(0, face(P.pos), 0);
        if (v.cur === p && v.phase !== 'over') {
          halo.visible = true;
          halo.position.set(wx(q.x), 0.044, wx(q.y));
        }
      });
      if (v.phase === 'over') halo.visible = false;
      bars.visible = v.P.some(function (P) {
        return P.jail && !P.out;
      });
      bars.position.y = 0;
      lan.visible = v.fest >= 0;
      if (v.fest >= 0) {
        const q = A.at(v.fest, 0, 0.5),
          s = A.cell(v.fest).s;
        lan.position.set(wx(q.x), 0, wx(q.y));
        lan.rotation.y = s === 'l' || s === 'r' ? PI / 2 : 0;
      }
      pot.visible = !!v.rule.pot;
      pot.scale.setScalar(0.7 + Math.min(0.4, v.pot / 14000));
      shade();
      draw();
    };
    function hop(p, q, d, upH, dir) {
      const t = toks[p],
        a = t.g.position.clone(),
        x = wx(q.x),
        z = wx(q.y),
        r0 = t.g.rotation.y;
      let dr = dir - r0;
      while (dr > PI) dr -= 2 * PI;
      while (dr < -PI) dr += 2 * PI;
      halo.visible = false;
      t.act++;
      t.g.rotation.x = 0;
      return tween(d, function (f) {
        const y = 4 * f * (1 - f) * upH,
          sq = f > 0.85 ? 1 - (f - 0.85) * 0.9 : 1;
        place(t, a.x + (x - a.x) * f, a.z + (z - a.z) * f, y);
        t.g.rotation.y = r0 + dr * Math.min(1, f * 1.6);
        t.g.scale.set(1 / Math.sqrt(sq), f === 1 ? 1 : sq, 1 / Math.sqrt(sq));
        if (f === 1) t.g.scale.set(1, 1, 1);
      });
    }
    B.move = async function (p, path, o) {
      const d = (o.d || clamp(1900 / path.length, 120, 235)) * (o.slow || 1);
      let from = V.P[p].pos;
      for (let k = 0; k < path.length; k++) {
        if (dead || (o.live && !o.live())) return;
        const back = (path[k] - from + 40) % 40 > 20 ? -1 : 1;
        from = path[k];
        await hop(p, A.stand(path[k], 0, 1, false), d, o.d ? 0.16 : 0.42, face(path[k], back));
        if (o.step) o.step(k, path[k]);
      }
    };
    B.fly = function (p, i, jail) {
      return hop(p, A.stand(i, 0, 1, jail), 460, 2.6, face(i));
    };
    B.glow = function (i, col) {
      if (calm()) return;
      const m = glows[(gi = (gi + 1) % glows.length)];
      cover(m, i);
      m.material.color.set(col);
      m.visible = true;
      tween(300, function (f) {
        m.material.opacity = 1 - f;
        if (f === 1) m.visible = false;
      });
    };
    B.mood = function (p, up2) {
      const t = toks[p];
      if (!t || calm()) return;
      const y0 = t.g.rotation.y,
        id = ++t.act;
      // quân đã nhảy sang ô khác thì thôi vui buồn, không kéo nó về góc xoay và độ cao cũ
      tween(
        up2 ? 760 : 950,
        up2
          ? function (f) {
              if (t.act !== id) return;
              const s = Math.abs(Math.sin(f * PI * 2));
              t.g.position.y = s * 0.26;
              t.g.scale.set(1 - s * 0.05, 1 + s * 0.12 - (s < 0.18 && f < 1 ? 0.12 : 0), 1 - s * 0.05);
              t.g.rotation.y = y0 + Math.sin(f * PI * 4) * 0.21;
              if (f === 1) {
                t.g.scale.set(1, 1, 1);
                t.g.rotation.y = y0;
                t.g.position.y = 0;
              }
            }
          : function (f) {
              if (t.act !== id) return;
              const s = Math.sin((Math.min(1, f * 1.6) * PI) / 2) * (f > 0.75 ? (1 - f) * 4 : 1);
              t.g.rotation.x = 0.26 * s;
              t.g.scale.y = 1 - 0.12 * s;
              if (f === 1) {
                t.g.rotation.x = 0;
                t.g.scale.y = 1;
              }
            }
      );
    };
    // vùng đáp xúc xắc: quảng trường có tên game, không có công trình
    const DZ = TOWN.PLAZA,
      SEAT = [
        [0, 7],
        [-7, 0],
        [0, -7],
        [7, 0]
      ],
      LIFT = 1.15, // cao hơn viền bàn để miệng ống không cắm vào gỗ
      TILT = 1.75,
      qA = new H.Quaternion(),
      qB = new H.Quaternion(),
      ax = new H.Vector3();
    B.roll = async function (p, list, o) {
      const S = SEAT[p % 4],
        n = list.length,
        a0 = Math.random() * 6.28,
        rad = n > 2 ? 0.6 : 0.5,
        dir = [DZ[0] - S[0], DZ[1] - S[1]],
        L = Math.hypot(dir[0], dir[1]);
      dir[0] /= L;
      dir[1] /= L;
      dice.forEach(function (d) {
        d.m.visible = false;
        d.s.show(false);
        d.act++;
      });
      const all = list.map(function (f, k) {
        const d = typeof f === 'string' ? dice[2] : dice[k],
          a = a0 + (k * 2 * PI) / n,
          end = [DZ[0] + Math.cos(a) * rad, DZ[1] + Math.sin(a) * rad],
          faces = d.F.map(function (x, j) {
            return x === f ? j : -1;
          }).filter(function (j) {
            return j >= 0;
          }),
          N = NORM[faces[Math.floor(Math.random() * faces.length)]];
        // quay mặt f lên trên rồi xoay ngang một góc bất kỳ; trên đường bay thì cộng thêm vòng lộn, tới nơi còn đúng 0
        const fin = new H.Quaternion()
            .setFromAxisAngle(UP, Math.random() * 6.28)
            .multiply(new H.Quaternion().setFromUnitVectors(new H.Vector3(N[0], N[1], N[2]), UP)),
          spin = new H.Vector3(
            dir[1] + Math.random() * 0.6 - 0.3,
            Math.random() * 0.8 - 0.4,
            -dir[0] + Math.random() * 0.6 - 0.3
          ).normalize(),
          turns = (3 + Math.random() * 2.4) * 2 * PI;
        const p1 = [end[0] - dir[0] * 0.8, end[1] - dir[1] * 0.8],
          p2 = [end[0] - dir[0] * 0.27, end[1] - dir[1] * 0.27],
          s0 = [S[0] + dir[0] * 0.7, S[1] + dir[1] * 0.7],
          low = DSZ / 2;
        const seg = [
          [0, 0.44, s0, p1, LIFT, 2.5],
          [0.44, 0.73, p1, p2, low, 0.55],
          [0.73, 0.9, p2, end, low, 0.2],
          [0.9, 1, end, end, low, 0]
        ];
        const put = function (f2) {
          const s =
              seg.filter(function (x) {
                return f2 <= x[1];
              })[0] || seg[3],
            u = clamp((f2 - s[0]) / (s[1] - s[0]), 0, 1),
            x = s[2][0] + (s[3][0] - s[2][0]) * u,
            z = s[2][1] + (s[3][1] - s[2][1]) * u,
            y = s[4] + (low - s[4]) * u + 4 * u * (1 - u) * s[5] * (s[0] ? 1 : 0.5);
          d.m.position.set(x, y, z);
          d.s.put(x, z, y - low);
          qA.setFromAxisAngle(ax.copy(spin), turns * Math.pow(1 - Math.min(1, f2 / 0.94), 1.7));
          d.m.quaternion.copy(qB.copy(qA).multiply(fin));
        };
        return { d: d, put: put };
      });
      if (calm()) {
        all.forEach(function (x) {
          x.d.m.visible = true;
          x.d.s.show(true);
          x.put(1);
        });
        draw();
        return;
      }
      // ống lắc hiện ở phía ghế người đi, rung rồi nghiêng miệng về giữa bàn
      const id = gen,
        ry = Math.atan2(dir[0], dir[1]),
        rest = function (f) {
          cup.position.set(
            S[0] + (CUP0[0] - S[0]) * f,
            LIFT * (1 - f) + Math.sin(f * PI) * 0.8,
            S[1] + (CUP0[1] - S[1]) * f
          );
          cup.rotation.set(TILT * (1 - f), ry * (1 - f), 0, 'YXZ');
          cup.scale.setScalar(1.5 + (CUPS - 1.5) * f); // nhấc lên gần mắt thì to ra, đủ chỗ cho ba viên
        };
      await tween(170, function (f) {
        rest(1 - eio(f));
        cup.rotation.x = 0;
      });
      if (id !== gen) return rest(1);
      await tween(190, function (f) {
        cup.position.y = LIFT + Math.sin(f * 25) * 0.09;
        cup.rotation.x = Math.sin(f * 31) * 0.13;
      });
      if (id !== gen) return rest(1);
      tween(130, function (f) {
        cup.rotation.x = TILT * eo(f);
      });
      if (o && o.hit)
        [0.44, 0.73, 0.9].forEach(function (f, k) {
          later(
            function () {
              o.hit(k);
            },
            60 + f * 790
          );
        });
      const jobs = all.map(function (x, k) {
        return tween(
          790,
          function (f) {
            x.d.m.visible = true;
            x.d.s.show(true);
            x.put(f);
          },
          60 + k * 35
        );
      });
      tween(
        420,
        function (f) {
          rest(eio(f));
        },
        420
      );
      await Promise.all(jobs);
    };
    // bỏ dở mọi thứ đang chạy, dọn xúc xắc
    B.stop = function () {
      flush();
      cup.position.set(CUP0[0], 0, CUP0[1]);
      cup.rotation.set(0, 0, 0);
      cup.scale.setScalar(CUPS);
      scaf.forEach(function (m) {
        m.visible = false;
      });
      B.clearDice();
    };
    // đổ xong thì hai viên thường lăn về nằm cạnh ống lắc, viên thứ ba cất đi
    B.clearDice = function () {
      dice[2].m.visible = false;
      dice[2].s.show(false);
      dice.slice(0, 2).forEach(function (d, i) {
        const home = TOWN.DICE[i],
          was = d.m.visible,
          a = d.m.position.clone(),
          q0 = d.m.quaternion.clone(),
          id = ++d.act;
        d.m.visible = true;
        d.s.show(true);
        qB.setFromAxisAngle(UP, home[2]);
        const q1 = new H.Quaternion()
          .setFromUnitVectors(new H.Vector3().fromArray(NORM[i ? 4 : 0]), UP)
          .premultiply(qB);
        const put = function (f) {
          if (d.act !== id) return;
          const y = DSZ / 2 + 4 * f * (1 - f) * 0.9;
          d.m.position.set(a.x + (home[0] - a.x) * f, y, a.z + (home[1] - a.z) * f);
          d.m.quaternion.slerpQuaternions(q0, q1, f);
          d.s.put(d.m.position.x, d.m.position.z, y - DSZ / 2);
        };
        if (!was || Math.hypot(a.x - home[0], a.z - home[1]) < 0.01) put(1);
        else
          tween(
            420,
            function (f) {
              put(eio(f));
            },
            i * 60
          );
      });
      draw();
    };
    // sau khi sync: nhà thứ h của ô i rơi xuống, nảy đàn hồi; biệt thự mọc lên
    // giàn giáo tre dựng lên, nhà mọc từ móng, hạ giàn giáo, cất nóc. A.siteMs cho biết cả công trình kéo dài bao lâu
    B.raise = function (i, h, quick) {
      const s = slot[i + '-' + h];
      if (!s || calm()) return Promise.resolve();
      const w = where(i, h),
        k0 = h === 5 ? 1.15 : 1.12,
        frame = scaf[h === 5 ? 1 : 0];
      frame.position.set(w[0], 0, w[1]);
      frame.rotation.y = w[2];
      frame.visible = true;
      return tween(A.siteMs(h, quick), function (f) {
        const up = clamp(f / 0.25, 0, 1),
          grow = clamp((f - 0.25) / 0.36, 0, 1),
          down = clamp((f - 0.61) / 0.22, 0, 1),
          roof = 1 + Math.sin(clamp((f - 0.83) / 0.17, 0, 1) * PI) * 0.08,
          shake = Math.sin(grow * PI * 6) * 0.025 * (1 - grow);
        frame.scale.y = Math.max(0.01, eo(up) * (1 - eio(down)));
        setH(s[0], s[1], w, k0 * roof, k0 * roof * (0.02 + up * 0.1 + eio(grow) * 0.88 + shake));
        shade();
        if (f >= 1) frame.visible = false;
      });
    };
    // trước khi sync: nhà cũ lún xuống (bán) hoặc cả 4 nhà gom vào giữa ô (lên biệt thự)
    B.lower = function (i, h, merge) {
      if (calm()) return Promise.resolve();
      const c = where(i, 5),
        four = !!merge,
        list = four ? [1, 2, 3, 4] : [h];
      return tween(four ? 220 : 200, function (f) {
        list.forEach(function (n) {
          const s = slot[i + '-' + n];
          if (!s) return;
          const w = where(i, n);
          setH(s[0], s[1], four ? [w[0] + (c[0] - w[0]) * f, w[1] + (c[1] - w[1]) * f, w[2]] : w, 1.12 * (1 - f * 0.9));
        });
        shade();
      });
    };
    B.bars = function () {
      bars.visible = true;
      tween(300, function (f) {
        bars.position.y = f < 0.6 ? (1 - Math.pow(f / 0.6, 2)) * 2.4 : Math.sin(((f - 0.6) / 0.4) * PI) * 0.09;
      });
    };
    B.mark = function (list) {
      marks.count = list ? list.length : 0;
      (list || []).forEach(function (i, k) {
        const c = A.cell(i);
        marks.setMatrixAt(
          k,
          M4.compose(V1.set(wx(c.x + c.w / 2), 0.032, wx(c.y + c.h / 2)), Q4.identity(), V2.set(c.w, 1, c.h))
        );
      });
      marks.instanceMatrix.needsUpdate = true;
      draw();
    };

    // soi toàn bộ đất của người p (hoặc chỉ ô only): viền sáng quanh ô và biển nhún nhẹ; p = −1 thì tắt
    B.lands = function (p, only) {
      const L = SG.LOTS.map(function (i, k) {
        return [i, k];
      }).filter(function (e) {
        return p >= 0 && V && V.owner[e[0]] === p && !(only >= 0 && only !== e[0]);
      });
      zone.count = L.length;
      L.forEach(function (e, n) {
        const c = A.cell(e[0]);
        zone.setMatrixAt(
          n,
          M4.compose(V1.set(wx(c.x + c.w / 2), 0.035, wx(c.y + c.h / 2)), Q4.identity(), V2.set(c.w, 1, c.h))
        );
        zone.setColorAt(n, COL.set(SG.CHARS[V.P[p].ch].a).lerp(C2.set('#ffd75e'), 0.35));
      });
      zone.instanceMatrix.needsUpdate = true;
      if (zone.instanceColor) zone.instanceColor.needsUpdate = true;
      draw();
      if (L.length && !calm())
        tween(420, function (f) {
          L.forEach(function (e) {
            const s = pose[e[1]];
            if (s.spin) return;
            s.up = f === 1 ? 0 : Math.sin(f * PI) * 0.12;
            plant(e[1]);
          });
        });
    };

    /* ---------- vị trí trên màn hình cho hiệu ứng ---------- */
    const pj = new H.Vector3(),
      scr = function (x, y, z) {
        const r = W.getBoundingClientRect();
        pj.set(x, y, z).project(cam);
        return { x: r.left + ((pj.x + 1) / 2) * r.width, y: r.top + ((1 - pj.y) / 2) * r.height };
      };
    B.spot = function (i) {
      const c = A.cell(i);
      return scr(wx(c.x + c.w / 2), 0, wx(c.y + c.h / 2));
    };
    B.lotSpot = function (i, k) {
      const p = A.plot(i, k);
      return scr(wx(p.x), 0.15, wx(p.y));
    };
    B.tokenSpot = function (p) {
      const q = toks[p] && toks[p].g.position;
      return q ? scr(q.x, 0.55, q.z) : B.center();
    };
    B.center = function () {
      return scr(DZ[0], 0.2, DZ[1]);
    };
    B.deck = function (k) {
      const q = decks[k].position,
        a = scr(q.x - 0.7, 0.2, q.z),
        b = scr(q.x + 0.7, 0.2, q.z),
        m = scr(q.x, 0.2, q.z),
        w = Math.hypot(a.x - b.x, a.y - b.y);
      return { left: m.x - w / 2, top: m.y - w / 3, width: w, height: w * 0.66 };
    };
    B.setMap = function (img2) {
      im = { map: img2, card: im.card, corner: im.corner };
      paint();
      draw();
    };
    B.resize = function () {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      ren.setSize(w, h, false);
      fit();
      push();
    };
    B.info = function () {
      const own = {
        on: raf !== 0,
        tweens: tws.length,
        geometries: ren.info.memory.geometries,
        scaffold: scaf[0].visible || scaf[1].visible
      };
      return Object.assign(own, ren.info.render);
    };
    // biển chủ đất trên bàn: ô, chủ, hàng ảnh (0 thường, 1 đủ bộ, 2 thế chấp), độ cao; lit: số ô đang được soi sáng
    B.signs = function () {
      const list = [];
      pose.forEach(function (s, k) {
        if (s.w >= 0) list.push({ i: SG.LOTS[k], w: s.w, row: s.row, y: s.y });
      });
      return { list: list, lit: zone.count, flags: flags.count };
    };
    // số liệu đèn và bóng để SGUI.shadowAudit soi
    B.shadows = function () {
      const off = toks.concat(dice).map(function (t) {
        const o = t.g || t.m;
        return t.s.on ? Math.hypot(o.position.x - t.s.x, o.position.z - t.s.z) : 0;
      });
      return {
        sun: sun.position.toArray(),
        radius: sun.shadow.radius,
        normalBias: sun.shadow.normalBias,
        ground: veil[0].opacity,
        desk: veil[1].opacity,
        water: veil[2].opacity,
        under: UNDER,
        foot: FOOT,
        offset: Math.max.apply(null, off),
        metalness: METAL[0],
        roughness: METAL[1],
        count: shades
      };
    };
    // tấm canvas đang làm mặt bàn, để SGUI.textureAudit soi
    B.skin = function () {
      return top.material.map.image;
    };
    B.angle = function (az, pol, zoom) {
      goal.az = view.az = az;
      goal.pol = view.pol = pol;
      goal.zoom = view.zoom = zoom || 1;
      push();
    };
    B.destroy = function () {
      dead = true;
      clearTimeout(wait);
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', vis);
      flush();
      dropToks();
      used.reverse().forEach(function (x) {
        if (x.dispose) x.dispose();
      });
      ren.forceContextLoss();
      W.remove();
    };
    W.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      if (!dead && B.onLost) B.onLost();
    });
    B.setMap(im.map);
    B.clearDice();
    sail(0);
    street();
    shade();
    B.resize();
    fit();
    aim(view, base * view.zoom);
    return B;
  };
})(window);
