/* SaiGonMonopoly: khu phố nổi trong lòng bàn 3D, dựng theo tranh bìa assets/art/sg-poster.jpg.
   Vị trí công trình, sông, cầu đo từ tranh rồi đổi ra toạ độ bàn (tâm bàn là gốc, x sang phải, z về phía bạn).
   Mặt tiền, mái ngói vẽ sẵn trên một tấm ảnh chung (atlas), nên cả khu phố chỉ là một khối, một lượt vẽ. */
(function (g) {
  'use strict';
  const H = g.THREE,
    MD = g.SGModels,
    PI = Math.PI;
  if (!H) return;
  const Kit = MD.Kit;

  /* ---------- atlas: 32 ô mặt tiền 128 × 256, dưới là mái ngói, mái tôn, mái kính, đá ---------- */
  const AW = 2048,
    AH = 1024,
    CELL = {
      shopA: 0,
      shopB: 1,
      shopC: 2,
      post: 3,
      apt: 5,
      brick: 6,
      tower: 7,
      portal: 8,
      prison: 9,
      arcade: 10,
      bt: 11,
      clock: 12,
      hotel: 13,
      plain: 14,
      gate: 15,
      yellow: 16,
      old: 17,
      ware: 18,
      house: 19,
      houseSide: 20,
      villa: 21,
      villaSide: 22,
      ward: 23
    },
    WIDE = { tile: [0, 512], tin: [512, 512], glass: [1024, 512], red: [1536, 256], teal: [1792, 256] };
  function noise(seed) {
    let s = seed;
    return function () {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  }
  function atlas() {
    const c = document.createElement('canvas'),
      k = c.getContext('2d'),
      r = noise(77);
    c.width = AW;
    c.height = AH;
    k.fillStyle = '#fff';
    k.fillRect(0, 0, AW, AH);
    const R = function (col, x, y, w, h) {
      k.fillStyle = col;
      k.fillRect(x, y, w, h);
    };
    // khung cửa: vòm tròn (1), vòm nhọn (2) hoặc vuông (0)
    const path = function (x, y, w, h, arch) {
      k.beginPath();
      if (!arch) k.rect(x, y, w, h);
      else {
        const top = y + (arch === 2 ? w * 0.85 : w / 2);
        k.moveTo(x, y + h);
        k.lineTo(x, top);
        if (arch === 2) {
          k.quadraticCurveTo(x + w * 0.05, y + w * 0.3, x + w / 2, y);
          k.quadraticCurveTo(x + w * 0.95, y + w * 0.3, x + w, top);
        } else k.arc(x + w / 2, top, w / 2, PI, 0);
        k.lineTo(x + w, y + h);
        k.closePath();
      }
    };
    const hole = function (x, y, w, h, arch, trim, fill) {
      path(x - 5, y - 5, w + 10, h + 5, arch);
      k.fillStyle = trim;
      k.fill();
      path(x, y, w, h, arch);
      const q = k.createLinearGradient(0, y, 0, y + h);
      q.addColorStop(0, fill || '#1d1612');
      q.addColorStop(1, '#3d2c20');
      k.fillStyle = q;
      k.fill();
    };
    const louver = function (x, y, w, h, arch, trim, col) {
      hole(x, y, w, h, arch, trim);
      k.save();
      path(x, y, w, h, arch);
      k.clip();
      R(col, x, y, w / 2 - 2, h);
      R(col, x + w / 2 + 2, y, w / 2 - 2, h);
      k.fillStyle = 'rgba(0,0,0,.28)';
      for (let i = y + 6; i < y + h; i += 7) {
        k.fillRect(x + 4, i, w / 2 - 10, 3);
        k.fillRect(x + w / 2 + 6, i, w / 2 - 10, 3);
      }
      k.restore();
    };
    const wall = function (col) {
      R(col, 0, 0, 128, 256);
      for (let i = 0; i < 46; i++) {
        k.fillStyle = r() < 0.5 ? 'rgba(120,70,20,.06)' : 'rgba(255,250,225,.09)';
        k.fillRect(r() * 128, r() * 256, 10 + r() * 34, 8 + r() * 40);
      }
      const q = k.createLinearGradient(0, 190, 0, 256);
      q.addColorStop(0, 'rgba(70,45,20,0)');
      q.addColorStop(1, 'rgba(70,45,20,.3)');
      k.fillStyle = q;
      k.fillRect(0, 190, 128, 66);
    };
    const band = function (y, h, col) {
      R(col || '#f6ead0', 0, y, 128, h);
      R('rgba(70,45,20,.4)', 0, y + h, 128, 4);
    };
    const pier = function (w, col) {
      R(col || '#f6ead0', 0, 0, w, 256);
      R(col || '#f6ead0', 128 - w, 0, w, 256);
      R('rgba(70,45,20,.25)', w, 0, 2, 256);
    };
    // cửa hàng tầng trệt: bên trong tối, có hàng bày và cửa gỗ xếp hai bên
    const shop = function (door, arch) {
      hole(14, 152, 100, 104, arch, '#f3e2bb');
      R(door, 14, 166, 16, 90);
      R(door, 98, 166, 16, 90);
      ['#c9762f', '#d7b25a', '#7d9a6a', '#b0452f', '#e3d3a8'].forEach(function (col, i) {
        R(col, 34 + i * 12, 214 + (i % 2) * 9, 10, 32);
      });
      R('rgba(255,214,130,.35)', 32, 176, 64, 10);
    };
    const balcony = function (y, col) {
      R('#efe0bc', 6, y, 116, 7);
      k.fillStyle = col;
      for (let x = 10; x < 120; x += 8) k.fillRect(x, y - 24, 3, 24);
      k.fillRect(8, y - 27, 112, 4);
    };
    const paint = function (name, fn) {
      const n = CELL[name];
      k.save();
      k.translate((n % 16) * 128, (n >> 4) * 256);
      k.beginPath();
      k.rect(0, 0, 128, 256);
      k.clip();
      fn();
      k.restore();
    };
    paint('shopA', function () {
      wall('#e9bd62');
      louver(36, 40, 56, 78, 1, '#fbf0d6', '#3f7a5e');
      balcony(130, '#5a4632');
      band(136, 8);
      shop('#7a4527', 0);
      band(0, 14);
    });
    paint('shopB', function () {
      wall('#dda650');
      louver(16, 40, 40, 76, 0, '#fbf0d6', '#8a4f2c');
      louver(72, 40, 40, 76, 0, '#fbf0d6', '#8a4f2c');
      band(132, 9);
      shop('#2f6b5c', 1);
      band(0, 12);
    });
    paint('shopC', function () {
      wall('#eddcb0');
      louver(34, 38, 60, 72, 0, '#fffaf0', '#2f8f8c');
      balcony(126, '#35564c');
      R('#b8362a', 10, 132, 108, 17);
      k.fillStyle = '#f6d36b';
      for (let i = 0; i < 6; i++) k.fillRect(20 + i * 15, 137, 9, 7);
      shop('#a9672f', 0);
      band(0, 12, '#d9c391');
    });
    paint('post', function () {
      wall('#eabf66');
      pier(12);
      louver(32, 26, 64, 88, 1, '#fff6e0', '#4c8b74');
      R('#fff6e0', 26, 116, 76, 6);
      band(128, 10);
      louver(32, 152, 64, 104, 1, '#fff6e0', '#4c8b74');
      band(0, 12);
    });
    paint('apt', function () {
      wall('#c9c4b6');
      for (let f = 0; f < 5; f++) {
        hole(16, 12 + f * 50, 40, 26, 0, '#e4e0d2', '#4c5a5c');
        hole(72, 12 + f * 50, 40, 26, 0, '#e4e0d2', '#4c5a5c');
        R('#dedacb', 4, 42 + f * 50, 120, 9);
        R('rgba(50,45,38,.4)', 4, 51 + f * 50, 120, 3);
      }
    });
    const bricks = function () {
      R('#b5583e', 0, 0, 128, 256);
      for (let y = 0; y < 256; y += 8)
        for (let x = (y / 8) % 2 ? -8 : 0; x < 128; x += 16) {
          k.fillStyle = ['#bd6146', '#a94c34', '#b3543a', '#c26a4e'][Math.floor(r() * 4)];
          k.fillRect(x, y, 15, 7);
        }
    };
    paint('brick', function () {
      bricks();
      band(0, 9, '#e8d3ab');
      hole(42, 44, 44, 128, 2, '#ecd9b4', '#31404a');
      R('#ecd9b4', 62, 60, 4, 112);
      band(190, 7, '#e8d3ab');
      hole(48, 212, 32, 44, 1, '#ecd9b4', '#31404a');
    });
    paint('tower', function () {
      bricks();
      [0, 84, 168].forEach(function (y) {
        band(y, 7, '#ecd9b4');
      });
      hole(20, 22, 36, 58, 2, '#ecd9b4', '#1e1a18');
      hole(72, 22, 36, 58, 2, '#ecd9b4', '#1e1a18');
      hole(44, 104, 40, 58, 2, '#ecd9b4', '#31404a');
      hole(38, 192, 52, 64, 2, '#ecd9b4', '#2a1710');
    });
    paint('portal', function () {
      bricks();
      band(0, 7, '#ecd9b4');
      k.fillStyle = '#ecd9b4';
      k.beginPath();
      k.arc(64, 66, 40, 0, 7);
      k.fill();
      k.fillStyle = '#34505c';
      k.beginPath();
      k.arc(64, 66, 32, 0, 7);
      k.fill();
      k.strokeStyle = '#ecd9b4';
      k.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        k.beginPath();
        k.moveTo(64, 66);
        k.lineTo(64 + 32 * Math.cos((i * PI) / 4), 66 + 32 * Math.sin((i * PI) / 4));
        k.stroke();
      }
      band(122, 6, '#ecd9b4');
      hole(28, 146, 72, 110, 2, '#ecd9b4', '#2a1710');
    });
    paint('prison', function () {
      wall('#c98f66');
      for (let i = 0; i < 2; i++) {
        hole(22 + i * 50, 74, 34, 50, 0, '#e3b48a', '#251a15');
        R('#7f7468', 30 + i * 50, 74, 4, 50);
        R('#7f7468', 42 + i * 50, 74, 4, 50);
      }
      band(150, 8, '#e0ae84');
      R('rgba(90,45,20,.3)', 0, 200, 128, 56);
      band(0, 16, '#e0ae84');
    });
    paint('arcade', function () {
      wall('#eac271');
      band(0, 14);
      for (let i = 0; i < 3; i++) louver(12 + i * 38, 30, 26, 40, 1, '#fff6e0', '#a4552f');
      k.fillStyle = '#2f8a86';
      k.fillRect(0, 92, 128, 34);
      k.fillStyle = 'rgba(255,255,255,.28)';
      for (let x = 0; x < 128; x += 16) k.fillRect(x, 92, 7, 34);
      hole(12, 142, 104, 114, 1, '#f6e4bb', '#1d1612');
      ['#d7a23c', '#b0452f', '#7d9a6a', '#d9c08a', '#c9762f'].forEach(function (col, i) {
        R(col, 22 + i * 17, 216 - (i % 3) * 8, 15, 40);
      });
    });
    paint('bt', function () {
      wall('#f0e3c4');
      band(0, 14, '#fffaf0');
      k.fillStyle = '#5b4a3a';
      for (let i = 0; i < 4; i++) k.fillRect(10, 34 + i * 16, 108, 8);
      band(112, 9, '#fffaf0');
      hole(14, 140, 100, 116, 0, '#fffaf0', '#1d1612');
      ['#d7a23c', '#b0452f', '#7d9a6a', '#d9c08a'].forEach(function (col, i) {
        R(col, 24 + i * 21, 212 + (i % 2) * 10, 17, 44);
      });
    });
    paint('clock', function () {
      wall('#f3e7ca');
      pier(12, '#fffaf0');
      band(0, 12, '#fffaf0');
      k.fillStyle = '#b98a45';
      k.beginPath();
      k.arc(64, 66, 42, 0, 7);
      k.fill();
      k.fillStyle = '#fffdf5';
      k.beginPath();
      k.arc(64, 66, 35, 0, 7);
      k.fill();
      for (let i = 0; i < 12; i++)
        R('#2b1d12', 62 + 30 * Math.cos((i * PI) / 6), 64 + 30 * Math.sin((i * PI) / 6), 4, 4);
      band(118, 9, '#fffaf0');
      hole(28, 146, 72, 110, 1, '#fffaf0', '#1d1612');
    });
    paint('hotel', function () {
      wall('#e6bd6c');
      pier(9);
      louver(36, 16, 56, 54, 0, '#fff6e0', '#a4552f');
      band(80, 6);
      louver(36, 96, 56, 54, 0, '#fff6e0', '#a4552f');
      balcony(160, '#6b4a30');
      band(162, 8);
      hole(24, 186, 80, 70, 1, '#fff6e0', '#1d1612');
      band(0, 8);
    });
    paint('plain', function () {
      wall('#e6d9b8');
      hole(46, 52, 36, 46, 0, '#f8eed6', '#4c5a5c');
    });
    paint('gate', function () {
      wall('#eabf66');
      band(0, 10);
      k.fillStyle = '#fff8e6';
      k.beginPath();
      k.arc(64, 44, 26, 0, 7);
      k.fill();
      R('#2b1d12', 62, 28, 4, 18);
      R('#2b1d12', 62, 42, 15, 4);
      band(78, 9);
      hole(18, 104, 92, 152, 1, '#fff6e0', '#1d1612');
      R('#4c8b74', 18, 160, 12, 96);
      R('#4c8b74', 98, 160, 12, 96);
    });
    paint('yellow', function () {
      wall('#e3b45c');
      band(0, 8);
    });
    paint('old', function () {
      wall('#a9b8a8');
      for (let f = 0; f < 2; f++) {
        hole(18, 26 + f * 112, 92, 58, 0, '#d8ddc9', '#38484a');
        R('#7d9a96', 60, 26 + f * 112, 7, 58);
        balcony(108 + f * 112, '#5c6b62');
      }
    });
    paint('ware', function () {
      wall('#d8b277');
      for (let x = 0; x < 128; x += 11) R('rgba(80,45,20,.18)', x, 0, 2, 256);
      hole(24, 96, 80, 160, 0, '#7a4a2a', '#2b1d15');
    });
    // nhà phố của người chơi: cửa sắt xếp, bảng hiệu, ban công, cửa chớp xanh
    paint('house', function () {
      wall('#f3e3bb');
      louver(22, 34, 42, 78, 0, '#fffaf0', '#2f7f6c');
      louver(76, 44, 34, 50, 0, '#fffaf0', '#2f7f6c');
      balcony(130, '#31574c');
      R('#b8362a', 8, 134, 112, 20);
      k.fillStyle = '#f8d873';
      for (let i = 0; i < 7; i++) k.fillRect(17 + i * 14, 140, 9, 8);
      R('#2a1d16', 12, 164, 104, 92);
      ['#c9762f', '#d7b25a', '#7d9a6a', '#b0452f'].forEach(function (col, i) {
        R(col, 46 + i * 11, 218 - (i % 2) * 10, 9, 38);
      });
      R('rgba(255,206,120,.4)', 44, 170, 46, 12);
      // hai cánh cửa sắt xếp kéo dở
      [
        [12, 34],
        [90, 26]
      ].forEach(function (e) {
        R('#7f9c9b', e[0], 164, e[1], 92);
        for (let x = 0; x < e[1]; x += 6) {
          R('#56706f', e[0] + x, 164, 2, 92);
          R('#a9c0bd', e[0] + x + 3, 164, 1.5, 92);
        }
      });
      band(0, 12, '#fffaf0');
    });
    paint('houseSide', function () {
      wall('#eedbb0');
      for (let i = 0; i < 12; i++) R('rgba(90,60,30,.08)', r() * 118, r() * 60, 4 + r() * 8, 60 + r() * 150);
      hole(44, 50, 38, 46, 0, '#fffaf0', '#4c5a5c');
      band(0, 12, '#fffaf0');
    });
    // biệt thự: cửa sổ vòm sáng đèn vàng, hành lang dưới có cửa gỗ
    const lit = function (x, y, w, h) {
      hole(x, y, w, h, 1, '#fffdf4');
      k.save();
      path(x, y, w, h, 1);
      k.clip();
      const q = k.createRadialGradient(x + w / 2, y + h * 0.55, 2, x + w / 2, y + h * 0.55, h * 0.75);
      q.addColorStop(0, '#fff6c2');
      q.addColorStop(0.55, '#ffd873');
      q.addColorStop(1, '#e79a3a');
      k.fillStyle = q;
      k.fillRect(x, y, w, h);
      R('#8a5a2a', x + w / 2 - 2, y, 4, h);
      R('#8a5a2a', x, y + h * 0.42, w, 4);
      k.restore();
    };
    paint('villa', function () {
      wall('#efc873');
      R('#2f7f6c', 14, 36, 16, 78);
      R('#2f7f6c', 98, 36, 16, 78);
      k.fillStyle = 'rgba(0,0,0,.25)';
      for (let y = 40; y < 112; y += 6) {
        k.fillRect(16, y, 12, 2);
        k.fillRect(100, y, 12, 2);
      }
      lit(38, 24, 52, 92);
      band(126, 8, '#fffdf4');
      lit(34, 158, 60, 98);
      band(0, 12, '#fffdf4');
    });
    paint('villaSide', function () {
      wall('#e8bf6a');
      louver(38, 32, 52, 76, 1, '#fffdf4', '#2f7f6c');
      band(126, 8, '#fffdf4');
      louver(38, 160, 52, 80, 1, '#fffdf4', '#2f7f6c');
      band(0, 12, '#fffdf4');
    });
    // nhà thương: tường trắng ngà, hai tầng hành lang vòm, cửa chớp và chỉ gờ xanh ngọc
    paint('ward', function () {
      wall('#f7f3e8');
      for (let f = 0; f < 2; f++) {
        hole(16, 20 + f * 124, 96, 100, 1, '#fffdf6', '#6f8582');
        louver(44, 48 + f * 124, 40, 72, 0, '#fffdf6', '#7db5ae');
        R('#fffdf6', 10, 102 + f * 124, 108, 5);
        k.fillStyle = '#fffdf6';
        for (let x = 16; x < 114; x += 9) k.fillRect(x, 102 + f * 124, 3, 20);
        band(120 + f * 124, 9, '#5d9b94');
      }
      pier(8, '#fffdf6');
      band(0, 9, '#5d9b94');
    });
    // mái: vẽ gần trắng để nhân với màu của từng mái
    const roof = function (x0, w, step, rows) {
      R('#f2f2f2', x0, 512, w, 256);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < w; x += step) {
          const v = 205 + Math.floor(r() * 50);
          R('rgb(' + v + ',' + v + ',' + v + ')', x0 + x, 512 + (y * 256) / rows, step - 3, 256 / rows - 3);
        }
      k.fillStyle = 'rgba(40,10,0,.34)';
      for (let x = 0; x < w; x += step) k.fillRect(x0 + x + step - 3, 512, 3, 256);
      k.fillStyle = 'rgba(40,10,0,.2)';
      for (let y = 0; y < rows; y++) k.fillRect(x0, 512 + ((y + 1) * 256) / rows - 3, w, 3);
    };
    roof(0, 512, 16, 9);
    roof(512, 512, 12, 2);
    R('#bfe0dc', 1024, 512, 512, 256);
    for (let i = 0; i < 90; i++)
      R(r() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(60,130,130,.25)', 1024 + r() * 500, 512 + r() * 240, 30, 24);
    k.fillStyle = '#6f8f88';
    for (let x = 0; x < 512; x += 32) k.fillRect(1024 + x, 512, 5, 256);
    for (let y = 0; y < 256; y += 42) k.fillRect(1024, 512 + y, 512, 5);
    [1536, 1792].forEach(function (x0, i) {
      for (let j = 0; j < 8; j++) R(j % 2 ? '#fff6e2' : i ? '#2c8a86' : '#c23c2c', x0 + j * 32, 512, 32, 256);
    });
    prints(k, R, r);
    return c;
  }
  // giấy in cho đồ vật trên mặt gỗ (city3d.js): trang nhất tờ báo và hai loại giấy bạc của trò chơi. [x, y, rộng, cao] trên atlas
  const PRINT = { news: [0, 770, 340, 250], noteA: [350, 770, 280, 126], noteB: [350, 898, 280, 126] };
  function prints(k, R, r) {
    const text = function (s, x, y, font, col) {
      k.font = font;
      k.fillStyle = col;
      k.textAlign = 'center';
      k.fillText(s, x, y);
    };
    let p = PRINT.news;
    R('#efe5cb', p[0], p[1], p[2], p[3]);
    text(tr('SÀI GÒN NHẬT BÁO'), p[0] + 170, p[1] + 38, '700 30px "Playfair Display",Georgia,serif', '#2b1d12');
    R('#2b1d12', p[0] + 14, p[1] + 48, 312, 3);
    R('#2b1d12', p[0] + 14, p[1] + 54, 312, 1);
    // ô ảnh ở giữa, các cột chữ là vạch xám
    R('#b9a985', p[0] + 118, p[1] + 66, 104, 78);
    R('#7d6c4e', p[0] + 118, p[1] + 112, 104, 32);
    R('#8f7d5c', p[0] + 150, p[1] + 84, 40, 40);
    [14, 118, 232].forEach(function (x, c) {
      R('#4a3a28', p[0] + x, p[1] + (c === 1 ? 154 : 66), c === 1 ? 104 : 94, 9);
      for (let y = c === 1 ? 172 : 84; y < 238; y += 8)
        R('rgba(60,45,28,.55)', p[0] + x, p[1] + y, (c === 1 ? 104 : 94) * (0.75 + r() * 0.25), 3);
    });
    [
      ['noteA', '#dfe3c4', '#4f7a5a', '500'],
      ['noteB', '#ecd9bf', '#a4532f', '100']
    ].forEach(function (e) {
      p = PRINT[e[0]];
      R(e[1], p[0], p[1], p[2], p[3]);
      k.strokeStyle = e[2];
      k.lineWidth = 5;
      k.strokeRect(p[0] + 9, p[1] + 9, p[2] - 18, p[3] - 18);
      k.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        k.beginPath();
        k.ellipse(p[0] + 140, p[1] + 63, 46 + i * 2, 40, (i * PI) / 14, 0, 7);
        k.stroke();
      }
      text(e[3], p[0] + 140, p[1] + 78, '700 44px "Rokkitt",Georgia,serif', e[2]);
      [38, 242].forEach(function (x) {
        text(e[3], p[0] + x, p[1] + 38, '700 22px "Rokkitt",Georgia,serif', e[2]);
      });
    });
  }
  // toạ độ ảnh: ô mặt tiền thứ n, hoặc dải mái
  const uvCell = function (name) {
      const n = CELL[name],
        x = (n % 16) * 128,
        y = (n >> 4) * 256;
      return [(x + 2) / AW, 1 - (y + 254) / AH, (x + 126) / AW, 1 - (y + 2) / AH];
    },
    // một khúc của ô mặt tiền, tính từ trên xuống theo điểm ảnh 0–256
    uvPart = function (name, top, low) {
      const q = uvCell(name),
        y = (CELL[name] >> 4) * 256;
      return [q[0], 1 - (y + low - 2) / AH, q[2], 1 - (y + top + 2) / AH];
    },
    uvWide = function (name) {
      const w = WIDE[name];
      return [(w[0] + 2) / AW, 1 - 766 / AH, (w[0] + w[1] - 2) / AW, 1 - 514 / AH];
    };

  const print = function (name) {
    const p = PRINT[name];
    return [(p[0] + 1) / AW, 1 - (p[1] + p[3] - 1) / AH, (p[0] + p[2] - 1) / AW, 1 - (p[1] + 1) / AH];
  };

  /* ---------- thêm cho Kit: tường dán mặt tiền, mái dán ngói ---------- */
  const P1 = new H.Vector3(),
    COL = new H.Color();
  // tứ giác a b c d (ngược chiều kim đồng hồ nhìn từ ngoài), t = [u0, v0, u1, v1] trên atlas; sh: độ sáng ở chân và ở đỉnh
  Kit.prototype.quad = function (a, b, c, d, t, col, sh) {
    const kit = this,
      T4 = [
        [a, t[0], t[1], sh[0]],
        [b, t[2], t[1], sh[0]],
        [c, t[2], t[3], sh[1]],
        [d, t[0], t[3], sh[1]]
      ];
    COL.set(col);
    [0, 1, 2, 0, 2, 3].forEach(function (i) {
      const q = T4[i];
      P1.set(q[0][0], q[0][1], q[0][2]);
      if (kit.m) P1.applyMatrix4(kit.m);
      kit.p.push(P1.x, P1.y, P1.z);
      kit.n.push(0, 1, 0);
      kit.u.push(q[1], q[2]);
      kit.c.push(COL.r * q[3], COL.g * q[3], COL.b * q[3]);
      if (kit.t) kit.t.push(kit.tag[0], kit.tag[1], kit.tag[2]);
    });
    return this;
  };
  const mix = function (a, b, f) {
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  // đặt thêm một phép xoay, dời bên trong nhóm đang dựng rồi trả lại như cũ
  Kit.prototype.sub = function (x, y, z, ry, fn) {
    const m0 = this.m,
      q = new H.Matrix4().compose(
        new H.Vector3(x, y, z),
        new H.Quaternion().setFromEuler(new H.Euler(0, ry || 0, 0)),
        new H.Vector3(1, 1, 1)
      );
    this.m = m0 ? m0.clone().multiply(q) : q;
    fn(this);
    this.m = m0;
    return this;
  };
  // khối nhà: f, s = tranh mặt trước, mặt hông; n, m = số gian; roof: hip, gable (sống mái dọc x), cross (sống mái dọc z), flat
  Kit.prototype.block = function (o) {
    const w = o.w / 2,
      d = o.d / 2,
      y0 = o.y || 0,
      y1 = y0 + o.h,
      col = o.c || '#ffffff',
      lo = y0 ? 0.86 : 0.7,
      over = o.over == null ? 0.09 : o.over; // mái đua ra khỏi tường
    return this.sub(o.x || 0, 0, o.z || 0, o.r || 0, function (k) {
      const side = [
        [[-w, d], [w, d], o.f, o.n],
        [[w, d], [w, -d], o.s || o.f, o.m || Math.max(1, Math.round((o.n * o.d) / o.w))],
        [[w, -d], [-w, -d], o.b || o.f, o.n],
        [[-w, -d], [-w, d], o.s || o.f, o.m || Math.max(1, Math.round((o.n * o.d) / o.w))]
      ];
      side.forEach(function (e) {
        const a = [e[0][0], 0, e[0][1]],
          b = [e[1][0], 0, e[1][1]],
          list = Array.isArray(e[2]) ? e[2] : [e[2]];
        for (let i = 0; i < e[3]; i++) {
          const p = mix(a, b, i / e[3]),
            q = mix(a, b, (i + 1) / e[3]);
          k.quad(
            [p[0], y0, p[2]],
            [q[0], y0, q[2]],
            [q[0], y1, q[2]],
            [p[0], y1, p[2]],
            uvCell(list[i % list.length]),
            col,
            [lo, 1]
          );
        }
      });
      if (o.trim !== null) k.box(o.trim || '#f3e6c6', o.w + 0.04, 0.028, o.d + 0.04, 0, y1 - 0.012, 0);
      k.roof(
        o.roof || 'flat',
        o.w + over,
        o.rh == null ? 0.16 : o.rh,
        o.d + over,
        y1 + 0.012,
        o.rc || '#b9502f',
        o.rt || 'tile'
      );
    });
  };
  Kit.prototype.roof = function (kind, w0, h, d0, y, col, tx) {
    const tag = this.tag;
    if (this.t) this.tag = [tag[0], tag[1], 1]; // mái: nhuộm theo màu chủ đất
    this.roof0(kind, w0, h, d0, y, col, tx);
    this.tag = tag;
    return this;
  };
  Kit.prototype.roof0 = function (kind, w0, h, d0, y, col, tx) {
    const w = w0 / 2,
      d = d0 / 2,
      t = uvWide(tx),
      face = function (k, a, b, c, e, len) {
        // len: chiều dài mép mái, để viên ngói ở mái dài mái ngắn đều bằng nhau
        const u1 = t[0] + (t[2] - t[0]) * Math.min(1, len / 2);
        k.quad(a, b, c, e, [t[0], t[1], u1, t[3]], col, [0.86, 1.06]);
      };
    if (kind === 'flat') {
      this.quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], [0.98, 0.02, 0.99, 0.03], col, [1, 1]);
      return this;
    }
    const long = kind === 'gable' || (kind === 'hip' && w >= d),
      in_ = kind === 'hip' ? Math.min(w, d) * 0.92 : 0;
    if (long) {
      const r = w - in_,
        a = [-w, y, d],
        b = [w, y, d],
        c = [w, y, -d],
        e = [-w, y, -d],
        p = [-r, y + h, 0],
        q = [r, y + h, 0];
      face(this, a, b, q, p, w0);
      face(this, c, e, p, q, w0);
      face(this, b, c, q, q, d0);
      face(this, e, a, p, p, d0);
    } else {
      const r = d - in_,
        a = [-w, y, d],
        b = [w, y, d],
        c = [w, y, -d],
        e = [-w, y, -d],
        p = [0, y + h, r],
        q = [0, y + h, -r];
      face(this, b, c, q, p, d0);
      face(this, e, a, p, q, d0);
      face(this, a, b, p, p, w0);
      face(this, c, e, q, q, w0);
    }
    return this;
  };
  // mái hiên bạt sọc nghiêng ra trước mặt tiền rộng w
  Kit.prototype.awning = function (tx, w, x, y, z, out) {
    const t = uvWide(tx),
      a = [x - w / 2, y - 0.05, z + out],
      b = [x + w / 2, y - 0.05, z + out],
      c = [x + w / 2, y, z],
      d = [x - w / 2, y, z];
    return this.quad(a, b, c, d, t, '#ffffff', [1, 0.92]);
  };

  /* ---------- công trình ---------- */
  const TILE = '#bd6c48',
    RUST = '#a95a40',
    CLAY = '#c9804f',
    ROOF = '#ebe4d8', // mái nhà của người chơi: trắng ngà, màu chủ nhân vào sau
    // nhà phố của người chơi: cao tầng trệt, cao một lầu, nhiều nhất mấy lầu, từ trần lầu trên cùng tới nóc
    TIER = { ground: 0.12, floor: 0.108, most: 3, cap: 0.112 },
    BLD = {
      // bưu điện: hai cánh mái ngói, giữa là vòm kính
      post: function (k) {
        k.block({ w: 1.5, d: 1.0, h: 0.5, f: 'post', n: 9, roof: 'flat', rc: '#cfae74' });
        [-0.53, 0.53].forEach(function (x) {
          k.roofAt(x, 0, 'cross', 0.44, 0.17, 1.04, 0.52, TILE);
        });
        const n = 8,
          t = uvWide('glass');
        for (let i = 0; i < n; i++) {
          const a = (i * PI) / n,
            b = ((i + 1) * PI) / n,
            p = function (q, z) {
              return [Math.cos(q) * 0.31, 0.52 + Math.sin(q) * 0.27, z];
            };
          k.quad(p(a, 0.5), p(a, -0.5), p(b, -0.5), p(b, 0.5), t, i < 4 ? '#cfe5dd' : '#ffffff', [1, 1]);
        }
        k.add(new H.CylinderGeometry(0.31, 0.31, 0.02, 16, 1, false, 0, PI), '#f3e6c6', 0, 0.52, 0.5, 0, 0, PI / 2);
        k.block({
          x: 0,
          z: 0.53,
          w: 0.42,
          d: 0.1,
          h: 0.62,
          f: 'gate',
          n: 1,
          s: 'yellow',
          m: 1,
          roof: 'gable',
          rh: 0.08,
          rc: '#f3e6c6'
        });
        [-0.62, 0.62].forEach(function (x) {
          k.block({
            x: x,
            z: 0.5,
            w: 0.2,
            d: 0.1,
            h: 0.56,
            f: 'post',
            n: 1,
            s: 'yellow',
            m: 1,
            roof: 'hip',
            rh: 0.09,
            rc: TILE
          });
        });
      },
      // Nhà thương Sài Gòn: chữ U ôm sân trong, sảnh cấp cứu có bốn cột và chữ thập đỏ, mái phẳng cánh đông sơn chữ thập lớn
      hospital: function (k) {
        const W = '#fffdf6',
          M = '#4f8f88';
        k.block({ z: -0.34, w: 1.24, d: 0.32, h: 0.52, f: 'ward', n: 8, m: 2, roof: 'hip', rh: 0.15, rc: M, trim: W })
          .block({
            x: -0.46,
            z: 0.13,
            w: 0.32,
            d: 0.7,
            h: 0.5,
            f: 'ward',
            n: 2,
            m: 5,
            roof: 'cross',
            rh: 0.14,
            rc: M,
            trim: W
          })
          .block({
            x: 0.46,
            z: 0.13,
            w: 0.34,
            d: 0.7,
            h: 0.5,
            f: 'ward',
            n: 2,
            m: 5,
            roof: 'flat',
            rc: '#e4ded0',
            trim: W
          })
          .block({
            z: -0.3,
            y: 0.5,
            w: 0.34,
            d: 0.26,
            h: 0.12,
            f: 'plain',
            n: 2,
            m: 1,
            roof: 'cross',
            rh: 0.13,
            rc: M,
            trim: W
          });
        // sảnh cấp cứu
        k.box('#d9d2c0', 0.46, 0.018, 0.3, 0, 0, -0.06).box('#e6e0d0', 0.4, 0.034, 0.24, 0, 0, -0.08);
        [-0.15, -0.05, 0.05, 0.15].forEach(function (x) {
          k.cyl(W, 0.014, 0.017, 0.24, x, 0.034, 0.012, 8);
        });
        k.box(W, 0.38, 0.03, 0.22, 0, 0.272, -0.08);
        k.sub(0, 0, -0.08, 0, function () {
          k.roof('cross', 0.4, 0.11, 0.25, 0.302, M, 'tile');
        });
        const gable = function (z, w, y, h) {
          k.quad([-w, y, z], [w, y, z], [0, y + h, z], [0, y + h, z], [0.98, 0.02, 0.99, 0.03], W, [1, 1]);
        };
        gable(0.048, 0.19, 0.304, 0.1);
        gable(-0.12, 0.17, 0.634, 0.12);
        // chữ thập đỏ trên nền tròn trắng viền đồng: hai cái đứng, một cái nằm trên mái
        const cross = function (r, x, y, z, up) {
          const e = up ? 0 : PI / 2;
          k.cyl('#c69a4e', r * 1.14, r * 1.14, 0.008, x, y - 0.004, z, 18, e).cyl(
            '#ffffff',
            r,
            r,
            0.012,
            x,
            y - 0.006,
            z,
            18,
            e
          );
          [
            [1.3, 0.42],
            [0.42, 1.3]
          ].forEach(function (s) {
            if (up) k.box('#cc241d', r * s[0], 0.012, r * s[1], x, y + 0.004, z);
            else k.box('#cc241d', r * s[0], r * s[1], 0.012, x, y - (r * s[1]) / 2, z + 0.008);
          });
        };
        cross(0.034, 0, 0.342, 0.052, false);
        cross(0.04, 0, 0.676, -0.114, false);
        cross(0.125, 0.46, 0.53, 0.16, true);
        // sân trong: hai bồn hoa, xe cứu thương chờ trước sảnh
        [-0.19, 0.19].forEach(function (x) {
          k.box('#d9d2c0', 0.13, 0.03, 0.13, x, 0, 0.2).box('#6d9a4c', 0.11, 0.022, 0.11, x, 0.03, 0.2);
          for (let i = 0; i < 4; i++)
            k.box(
              i % 2 ? '#e0574a' : '#f2c651',
              0.022,
              0.02,
              0.022,
              x + (i % 2 ? 0.026 : -0.026),
              0.05,
              0.2 + (i > 1 ? 0.026 : -0.026)
            );
        });
        k.sub(0.03, 0, 0.42, 0.12, function () {
          BLD.ambulance(k);
        });
      },
      // xe cứu thương trắng, sọc đỏ, chữ thập trên nóc, đèn đỏ
      ambulance: function (k) {
        const R = '#cc241d';
        k.box('#2b2622', 0.23, 0.022, 0.092)
          .box('#f8f4ea', 0.25, 0.04, 0.094, 0, 0.014, 0)
          .box('#f8f4ea', 0.19, 0.056, 0.09, -0.03, 0.054, 0)
          .box('#4c6064', 0.03, 0.036, 0.08, 0.066, 0.058, 0, 0, 0, 0.5)
          .box('#4c6064', 0.05, 0.024, 0.0915, 0.03, 0.07, 0)
          .box(R, 0.252, 0.011, 0.096, 0, 0.042, 0)
          .box(R, 0.05, 0.006, 0.018, -0.05, 0.109, 0)
          .box(R, 0.018, 0.006, 0.05, -0.05, 0.109, 0)
          .box(R, 0.016, 0.016, 0.05, 0.03, 0.109, 0);
      },
      // dinh thự Pháp cổ 19xx tường vàng kem mái ngói đỏ (thay cho chung cư xám hiện đại!)
      apt: function (k, h) {
        const bh = Math.min(0.58, h * 0.72);
        k.box('#d8cbb0', 0.92, 0.03, 0.44, 0, 0, 0).block({
          y: 0.028,
          w: 0.86,
          d: 0.38,
          h: bh,
          f: 'villa',
          n: 5,
          s: 'villaSide',
          m: 2,
          roof: 'hip',
          rh: 0.22,
          over: 0.06,
          rc: TILE,
          trim: '#fff6de'
        });
        k.block({
          y: bh + 0.02,
          w: 0.24,
          d: 0.16,
          h: 0.14,
          z: 0.12,
          f: 'villa',
          n: 1,
          s: 'yellow',
          m: 1,
          roof: 'cross',
          rh: 0.1,
          over: 0.04,
          rc: TILE,
          trim: '#fff6de'
        });
        k.cyl('#c69a4e', 0.006, 0.01, 0.12, 0, bh + 0.24, 0.04, 5);
      },
      // nhà thờ Đức Bà: hai tháp chuông mái nhọn, thân dài, cánh ngang, hậu cung tròn
      cathedral: function (k) {
        k.block({
          z: -0.18,
          w: 0.4,
          d: 1.02,
          h: 0.42,
          f: 'brick',
          n: 2,
          m: 6,
          roof: 'cross',
          rh: 0.26,
          rc: RUST,
          trim: '#ecd9b4'
        })
          .block({
            x: -0.29,
            z: -0.2,
            w: 0.18,
            d: 0.86,
            h: 0.24,
            f: 'brick',
            n: 1,
            m: 5,
            roof: 'flat',
            rc: RUST,
            trim: '#ecd9b4'
          })
          .block({
            x: 0.29,
            z: -0.2,
            w: 0.18,
            d: 0.86,
            h: 0.24,
            f: 'brick',
            n: 1,
            m: 5,
            roof: 'flat',
            rc: RUST,
            trim: '#ecd9b4'
          })
          .block({
            z: -0.4,
            w: 0.86,
            d: 0.26,
            h: 0.4,
            f: 'brick',
            n: 4,
            m: 1,
            roof: 'gable',
            rh: 0.2,
            rc: RUST,
            trim: '#ecd9b4'
          });
        k.cyl('#b5583e', 0.2, 0.2, 0.34, 0, 0, -0.72, 12).cyl(RUST, 0.01, 0.23, 0.16, 0, 0.34, -0.72, 12);
        [-0.22, 0.22].forEach(function (x) {
          k.block({
            x: x,
            z: 0.4,
            w: 0.23,
            d: 0.23,
            h: 0.86,
            f: 'tower',
            n: 1,
            s: 'tower',
            m: 1,
            roof: 'flat',
            rc: '#ecd9b4',
            trim: '#ecd9b4'
          });
          k.cyl('#8c4a38', 0.004, 0.15, 0.52, x, 0.875, 0.4, 8).cyl('#f0dca8', 0.006, 0.006, 0.12, x, 1.38, 0.4, 5);
          [-1, 1].forEach(function (a) {
            [-1, 1].forEach(function (b) {
              k.cyl('#c8765c', 0.002, 0.022, 0.13, x + a * 0.1, 0.875, 0.4 + b * 0.1, 5);
            });
          });
        });
        k.block({
          z: 0.42,
          w: 0.24,
          d: 0.16,
          h: 0.56,
          f: 'portal',
          n: 1,
          s: 'brick',
          m: 1,
          roof: 'cross',
          rh: 0.13,
          rc: RUST,
          trim: '#ecd9b4'
        });
        k.box('#d9caa6', 0.6, 0.02, 0.16, 0, 0, 0.58)
          .cyl('#e9dfc8', 0.05, 0.07, 0.05, 0, 0, 0.86, 10)
          .cyl('#f7f2e4', 0.022, 0.03, 0.16, 0, 0.05, 0.86, 8);
      },
      // khách sạn vàng ba tầng chữ U
      hotel: function (k) {
        k.block({ z: 0.32, w: 1.2, d: 0.42, h: 0.62, f: 'hotel', n: 7, roof: 'hip', rh: 0.18, rc: TILE })
          .block({ x: -0.4, z: -0.2, w: 0.4, d: 0.74, h: 0.62, f: 'hotel', n: 2, roof: 'cross', rh: 0.17, rc: TILE })
          .block({ x: 0.4, z: -0.2, w: 0.4, d: 0.74, h: 0.62, f: 'hotel', n: 2, roof: 'cross', rh: 0.17, rc: TILE })
          .block({ x: 0, z: 0.42, w: 0.3, d: 0.3, h: 0.7, f: 'hotel', n: 2, roof: 'hip', rh: 0.16, rc: RUST });
        k.awning('red', 0.5, 0, 0.17, 0.57, 0.1);
      },
      // chợ mái cam hai tầng, quanh chân là hiên bạt xanh
      market: function (k) {
        k.block({ w: 1.44, d: 0.96, h: 0.34, f: 'arcade', n: 7, roof: 'hip', rh: 0.17, rc: CLAY })
          .block({ y: 0.42, w: 0.86, d: 0.52, h: 0.17, f: 'yellow', n: 4, roof: 'hip', rh: 0.17, rc: CLAY })
          .block({ y: 0.62, w: 0.3, d: 0.26, h: 0.13, f: 'plain', n: 1, roof: 'hip', rh: 0.13, rc: CLAY });
        [-0.62, 0.62].forEach(function (x) {
          [-0.38, 0.38].forEach(function (z) {
            k.block({ x: x, z: z, w: 0.3, d: 0.3, h: 0.42, f: 'arcade', n: 1, roof: 'hip', rh: 0.15, rc: CLAY });
          });
        });
        k.awning('teal', 1.0, 0, 0.17, 0.48, 0.13)
          .sub(0.72, 0, 0, PI / 2, function () {
            k.awning('teal', 0.5, 0, 0.17, 0, 0.12);
          })
          .sub(-0.72, 0, 0, -PI / 2, function () {
            k.awning('teal', 0.5, 0, 0.17, 0, 0.12);
          });
      },
      ware: function (k) {
        k.block({ z: -0.16, w: 1.06, d: 0.32, h: 0.3, f: 'ware', n: 5, roof: 'gable', rh: 0.17, rc: RUST }).block({
          z: 0.18,
          w: 0.92,
          d: 0.32,
          h: 0.25,
          f: 'ware',
          n: 4,
          roof: 'gable',
          rh: 0.15,
          rc: TILE
        });
      },
      // dãy phố cổ n căn, mái ngói liền, hiên bạt so le
      row: function (k, w, d, h, n, seed) {
        const S = ['shopA', 'shopB', 'shopC'],
          front = [];
        for (let i = 0; i < n; i++) front.push(S[(i * 2 + seed) % 3]);
        k.block({
          w: w,
          d: d,
          h: h,
          f: front,
          n: n,
          s: 'yellow',
          m: 1,
          roof: seed % 2 ? 'hip' : 'gable',
          rh: 0.17,
          rc: seed % 2 ? TILE : RUST
        });
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + ((i + 0.5) * w) / n;
          k.awning((i + seed) % 2 ? 'red' : 'teal', (w / n) * 0.8, x, h * 0.44, d / 2, 0.09);
          if ((i + seed) % 3 === 0)
            k.box('#e2b45c', 0.07, 0.07, 0.07, x, h + 0.1, 0.02).box('#8c4a38', 0.09, 0.015, 0.09, x, h + 0.17, 0.02);
        }
      },
      shack: function (k, seed) {
        k.block({
          w: 0.34,
          d: 0.32,
          h: 0.34,
          f: seed % 2 ? 'old' : 'shopC',
          n: 1,
          s: 'plain',
          m: 1,
          roof: 'gable',
          rh: 0.1,
          rc: seed % 2 ? '#8fa7a0' : TILE,
          rt: 'tin'
        }).block({
          x: 0.34,
          z: 0.03,
          w: 0.32,
          d: 0.3,
          h: 0.25,
          f: seed % 2 ? 'shopB' : 'old',
          n: 1,
          s: 'plain',
          m: 1,
          roof: 'flat',
          rc: '#c9bfa6'
        });
      },
      fountain: function (k) {
        k.cyl('#dccfae', 0.56, 0.58, 0.02, 0, 0, 0, 28)
          .cyl('#7f9c57', 0.5, 0.51, 0.03, 0, 0, 0, 28)
          .cyl('#dccfae', 0.33, 0.33, 0.035, 0, 0, 0, 24);
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8;
          if (i % 4) k.box('#4f7a3c', 0.13, 0.05, 0.05, Math.sin(a) * 0.45, 0.03, Math.cos(a) * 0.45, a);
        }
        k.cyl('#c9bc9c', 0.25, 0.27, 0.075, 0, 0.03, 0, 20).cyl('#58b0ae', 0.22, 0.22, 0.012, 0, 0.1, 0, 20);
        k.cyl('#d8ccb0', 0.035, 0.05, 0.13, 0, 0.1, 0, 8)
          .cyl('#c9bc9c', 0.12, 0.05, 0.035, 0, 0.21, 0, 14)
          .cyl('#6fc0bd', 0.1, 0.1, 0.01, 0, 0.243, 0, 14);
        k.cyl('#d8ccb0', 0.018, 0.026, 0.09, 0, 0.24, 0, 8).cyl('#c9bc9c', 0.055, 0.02, 0.022, 0, 0.32, 0, 10);
      },
      // cầu đá vòm, dài L theo trục x
      bridge: function (k, L) {
        const n = 8;
        for (let i = 0; i < n; i++) {
          const a = -L / 2 + (i * L) / n,
            b = a + L / n,
            ya = 0.035 + 0.13 * Math.sin((i * PI) / n),
            yb = 0.035 + 0.13 * Math.sin(((i + 1) * PI) / n),
            rot = Math.atan2(yb - ya, b - a),
            x = (a + b) / 2,
            y = (ya + yb) / 2,
            len = Math.hypot(b - a, yb - ya) + 0.012;
          k.box('#cdbf9f', len, 0.03, 0.27, x, y - 0.015, 0, 0, 0, rot);
          [-0.145, 0.145].forEach(function (z) {
            k.box('#efe5cb', len, 0.055, 0.025, x, y - 0.005, z, 0, 0, rot);
          });
        }
        [-0.5, 0.5].forEach(function (s) {
          [-0.145, 0.145].forEach(function (z) {
            k.box('#e3d6b6', 0.055, 0.11, 0.055, s * L, 0, z);
          });
        });
      },
      car: function (k, col, bus) {
        const L = bus ? 0.23 : 0.17;
        k.box('#2b2622', L * 0.9, 0.02, 0.078)
          .box(col, L, 0.034, 0.075, 0, 0.012, 0)
          .box(bus ? col : '#f3ead2', L * (bus ? 0.94 : 0.52), 0.034, 0.066, -0.008, 0.046, 0);
        k.box('#4c6064', L * (bus ? 0.8 : 0.46), 0.018, 0.069, -0.008, 0.053, 0);
      },
      // cây dừa: thân cong nhẹ, mỗi tàu lá là một dải ba khúc rủ xuống
      palm: function (k, h) {
        k.cyl('#94744a', 0.018, 0.028, h * 0.52, 0, 0, 0, 6).cyl(
          '#a5854f',
          0.014,
          0.019,
          h * 0.5,
          0.008,
          h * 0.5,
          0,
          6
        );
        k.ball('#6a5a2e', 0.03, 0.008, h, 0, 6);
        const W = [0.98, 0.02, 0.99, 0.03],
          cut = [
            [0, 0, 0.012],
            [0.1, 0.035, 0.042],
            [0.2, 0.01, 0.036],
            [0.29, -0.075, 0.004]
          ];
        for (let i = 0; i < 10; i++)
          k.sub(0.008, h, 0, i * 0.63, function () {
            for (let j = 0; j < 3; j++) {
              const a = cut[j],
                b = cut[j + 1],
                lift = (i % 2) * 0.35 * b[0],
                l0 = (i % 2) * 0.35 * a[0];
              k.quad(
                [-a[2], a[1] + l0, a[0]],
                [-b[2], b[1] + lift, b[0]],
                [b[2], b[1] + lift, b[0]],
                [a[2], a[1] + l0, a[0]],
                W,
                i % 2 ? '#7da04c' : '#5f8a3f',
                [0.85, 1.05]
              );
            }
          });
      },
      /* nhà phố của người chơi: rộng 0,2 để bốn căn đứng sát nhau thành một dãy. Dựng sẵn tầng trệt và ba lầu; mỗi căn trên bàn tự nói mình có
         mấy lầu (thuộc tính tall), shader hạ mái xuống và giấu các lầu thừa. Nhờ vậy nhà cao thấp khác nhau mà cửa sổ không méo, vẫn một lượt vẽ.
         Nhãn từng đỉnh: [1 tường lầu · 2 đồ gắn trên đỉnh, đi theo mái; chỉ hiện khi có từ mấy lầu; 1 là mái] */
      house: function (k) {
        const G = TIER.ground,
          F = TIER.floor,
          top = G + F * TIER.most,
          w = 0.094,
          d = 0.095,
          IRON = '#31574c';
        k.t = [];
        k.tag = [0, 0, 0];
        k.box('#cfc3a8', 0.21, 0.016, 0.27, 0, 0, 0.012);
        const ring = function (y0, y1, from, low, sh) {
          [
            [-w, d, w, d, 'house'],
            [w, d, w, -d, 'houseSide'],
            [w, -d, -w, -d, 'house'],
            [-w, -d, -w, d, 'houseSide']
          ].forEach(function (e) {
            const at = uvPart(e[4], from, low);
            k.quad([e[0], y0, e[1]], [e[2], y0, e[3]], [e[2], y1, e[3]], [e[0], y1, e[1]], at, '#ffffff', sh);
          });
        };
        ring(0.014, G, 130, 256, [0.7, 0.93]);
        k.tag = [1, 0, 0];
        for (let n = 0; n < TIER.most; n++) ring(G + n * F, G + (n + 1) * F, 0, 130, [0.93, 1]);
        k.tag = [2, 0, 0];
        k.box('#fffaf0', 0.228, 0.026, 0.23, 0, top - 0.012, 0);
        k.roof('gable', 0.223, 0.1, 0.225, top + 0.012, ROOF, 'tin');
        k.tag = [0, 0, 0];
        k.awning('red', 0.186, 0, 0.118, 0.096, 0.062);
        // ban công nhô ra, lan can sắt; mỗi lầu một cái
        for (let n = 0; n < TIER.most; n++) {
          const y = G + 0.008 + n * F;
          k.tag = [0, n + 1, 0];
          k.box('#e9dcb8', 0.17, 0.01, 0.045, 0, y, 0.115).box(IRON, 0.17, 0.006, 0.006, 0, y + 0.037, 0.136);
          for (let i = 0; i < 6; i++) k.pan(IRON, 0.006, 0.03, -0.08 + i * 0.032, y + 0.01, 0.138);
        }
      },
      // biệt thự Pháp cổ: hành lang cột có chiều sâu, lan can con tiện, bậc tam cấp, hai chậu kiểng, cửa sổ sáng đèn
      villa: function (k) {
        const W = '#fffaf0',
          at = 0.135;
        k.t = [];
        k.tag = [0, 0, 0];
        k.box('#cfc3a8', 0.68, 0.028, 0.36, 0, 0, 0.01);
        for (let i = 0; i < 3; i++) k.box('#e6dcc4', 0.2 - i * 0.02, 0.01 + i * 0.009, 0.035, 0, 0, 0.225 - i * 0.022);
        k.block({
          y: 0.028,
          z: -0.03,
          w: 0.58,
          d: 0.22,
          h: 0.29,
          f: 'villa',
          n: 5,
          s: 'villaSide',
          m: 2,
          roof: 'hip',
          rh: 0.15,
          over: 0.07,
          rc: ROOF,
          trim: W
        });
        k.box(W, 0.6, 0.014, 0.1, 0, 0.158, 0.115);
        for (let i = 0; i < 6; i++) {
          const x = -0.28 + i * 0.112;
          k.box(W, 0.02, 0.128, 0.02, x, 0.03, at + 0.012);
          if (i < 5) k.box(W, 0.1, 0.012, 0.018, x + 0.056, 0.146, at + 0.012);
        }
        for (let i = 0; i < 15; i++) k.box(W, 0.009, 0.034, 0.009, -0.28 + i * 0.04, 0.171, at + 0.022);
        k.box(W, 0.59, 0.008, 0.014, 0, 0.204, at + 0.022);
        k.block({
          y: 0.31,
          z: 0.06,
          w: 0.13,
          d: 0.1,
          h: 0.085,
          f: 'villa',
          n: 1,
          s: 'yellow',
          m: 1,
          roof: 'cross',
          rh: 0.06,
          over: 0.035,
          rc: ROOF,
          trim: W
        });
        [-0.19, 0.19].forEach(function (x) {
          k.cyl('#c69a4e', 0.004, 0.009, 0.07, x, 0.46, -0.03, 5);
          k.cyl('#b5562f', 0.022, 0.016, 0.034, x * 0.78, 0.028, 0.2, 7).add(
            new H.IcosahedronGeometry(0.03, 0),
            '#4f7f3a',
            x * 0.78,
            0.085,
            0.2
          );
        });
      },
      // bốn góc bàn
      benthanh: function (k) {
        k.block({ z: -0.12, w: 1.22, d: 0.86, h: 0.27, f: 'bt', n: 8, roof: 'hip', rh: 0.2, rc: TILE })
          .block({ z: -0.12, y: 0.36, w: 0.74, d: 0.4, h: 0.1, f: 'plain', n: 4, roof: 'hip', rh: 0.13, rc: TILE })
          .block({ x: -0.44, z: 0.26, w: 0.32, d: 0.26, h: 0.3, f: 'bt', n: 2, roof: 'hip', rh: 0.13, rc: TILE })
          .block({ x: 0.44, z: 0.26, w: 0.32, d: 0.26, h: 0.3, f: 'bt', n: 2, roof: 'hip', rh: 0.13, rc: TILE })
          .block({ z: 0.32, w: 0.32, d: 0.3, h: 0.66, f: 'clock', n: 1, roof: 'hip', rh: 0.17, rc: TILE });
        k.cyl('#c69a4e', 0.006, 0.006, 0.1, 0, 0.83, 0.32, 5);
      },
      jail: function (k) {
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4 + PI / 8;
          k.sub(Math.sin(a) * 0.47, 0, Math.cos(a) * 0.47, a, function () {
            k.block({
              w: 0.42,
              d: 0.15,
              h: 0.24,
              f: 'prison',
              n: 2,
              s: 'prison',
              m: 1,
              roof: 'gable',
              rh: 0.09,
              rc: '#b46a4a',
              trim: '#e0ae84'
            });
          });
        }
        k.cyl('#d9b893', 0.4, 0.4, 0.012, 0, 0, 0, 8)
          .cyl('#c79a72', 0.09, 0.1, 0.1, 0, 0, 0, 8)
          .cyl('#b0593a', 0.01, 0.13, 0.07, 0, 0.1, 0, 8);
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4,
            x = Math.sin(a) * 0.52,
            z = Math.cos(a) * 0.52,
            h = i % 2 ? 0.29 : 0.36;
          k.cyl('#cf9a74', 0.062, 0.07, h, x, 0, z, 8)
            .cyl('#e8bd98', 0.07, 0.07, 0.02, x, h - 0.03, z, 8)
            .cyl('#a34f33', 0.006, 0.085, 0.09, x, h, z, 8);
        }
      },
      zoo: function (k) {
        [-0.27, 0.27].forEach(function (x) {
          k.box('#eadcb4', 0.15, 0.46, 0.15, x, 0, 0)
            .box('#fff6de', 0.2, 0.035, 0.2, x, 0.44, 0)
            .box('#fff6de', 0.18, 0.03, 0.18, x, 0.1, 0);
          k.cyl('#d9caa0', 0.05, 0.075, 0.07, x, 0.475, 0, 8).ball('#fff6de', 0.045, x, 0.57, 0, 8);
          k.box('#eadcb4', 0.3, 0.2, 0.07, x * 1.8, 0, 0).box('#fff6de', 0.32, 0.025, 0.1, x * 1.8, 0.2, 0);
        });
        k.add(new H.TorusGeometry(0.21, 0.04, 6, 14, PI), '#f3e8c8', 0, 0.42, 0).add(
          new H.TorusGeometry(0.21, 0.018, 5, 14, PI),
          '#8a7a4c',
          0,
          0.36,
          0.02
        );
        for (let i = -3; i < 4; i++) k.box('#5a6b52', 0.013, 0.3 + (3 - Math.abs(i)) * 0.045, 0.013, i * 0.055, 0, 0);
      }
    };
  Kit.prototype.roofAt = function (x, z, kind, w, h, d, y, col) {
    return this.sub(x, 0, z, 0, function (k) {
      k.roof(kind, w, h, d, y, col, 'tile');
    });
  };

  /* ---------- cây me: lõi tán sẫm màu, bên ngoài phủ nhiều cụm lá nhỏ cắt từ ảnh ---------- */
  function leaf() {
    const c = document.createElement('canvas'),
      k = c.getContext('2d'),
      r = noise(23);
    c.width = c.height = 128;
    for (let i = 0; i < 58; i++) {
      const a = r() * 6.28,
        q = Math.sqrt(r()) * 47,
        v = 150 + Math.floor(r() * 105);
      k.save();
      k.translate(62 + Math.cos(a) * q, 62 + Math.sin(a) * q);
      k.rotate(r() * 6.28);
      k.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.floor(v * 0.92) + ')';
      k.beginPath();
      k.ellipse(0, 0, 11, 6, 0, 0, 7);
      k.fill();
      k.restore();
    }
    k.fillStyle = '#fff';
    k.fillRect(120, 118, 8, 10); // ô trắng cho thân cây và lõi tán (toạ độ ảnh mặc định của Kit)
    return c;
  }
  function tree() {
    const k = new Kit(true),
      r = noise(9),
      TOP = 0.2,
      green = new H.Color(),
      n = new H.Vector3(),
      s = new H.Vector3(),
      t = new H.Vector3();
    // thân hở nắp, vì đầu trên nằm trong tán
    k.add(new H.CylinderGeometry(0.012, 0.024, 0.13, 5, 1, true), '#7a5a38', 0, 0.065, 0);
    const tufts = [
      [0, 0.205, 0, 0.078],
      [0.055, 0.165, 0.03, 0.058],
      [-0.05, 0.17, -0.03, 0.06],
      [0.005, 0.16, -0.062, 0.05],
      [-0.025, 0.155, 0.062, 0.052]
    ];
    // lá mọc lọt vào lõi cụm bên cạnh thì không ai thấy: gần hai trăm cây nên mỗi tấm thừa đều tốn
    const buried = function (c, own) {
      return tufts.some(function (o) {
        return o !== own && Math.hypot(c[0] - o[0], c[1] - o[1], c[2] - o[2]) < o[3] * 0.72;
      });
    };
    tufts.forEach(function (b, m) {
      k.add(new H.IcosahedronGeometry(b[3] * 0.93, 0), '#3d5c26', b[0], b[1], b[2]);
      for (let i = 0; i < (m ? 12 : 21); i++) {
        // hướng đều trên nửa cầu trên, hơi chúi xuống mép
        const y = 1 - r() * 1.35,
          a = r() * 6.28,
          w = Math.sqrt(Math.max(0, 1 - y * y));
        n.set(Math.cos(a) * w, y, Math.sin(a) * w);
        const c = [b[0] + n.x * b[3], b[1] + n.y * b[3], b[2] + n.z * b[3]],
          z = 0.034 + r() * 0.016;
        n.y += 0.35;
        n.normalize();
        s.set(r() - 0.5, r() - 0.5, r() - 0.5)
          .cross(n)
          .normalize();
        t.crossVectors(n, s);
        const h = Math.max(0, Math.min(1, (c[1] - 0.1) / 0.18));
        green.setHSL(0.262 - h * 0.045 + r() * 0.02, 0.42 + r() * 0.08, 0.2 + h * 0.15 + r() * 0.05);
        // pháp tuyến hướng ra khỏi giữa tán: cả tán sáng tối như một khối tròn mềm
        const N = new H.Vector3(c[0], c[1] - TOP + 0.09, c[2]).normalize();
        if (buried(c, b)) continue;
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, -1],
          [1, 1],
          [-1, 1]
        ].forEach(function (q) {
          k.p.push(
            c[0] + (s.x * q[0] + t.x * q[1]) * z,
            c[1] + (s.y * q[0] + t.y * q[1]) * z,
            c[2] + (s.z * q[0] + t.z * q[1]) * z
          );
          k.n.push(N.x, N.y, N.z);
          k.c.push(green.r, green.g, green.b);
          k.u.push(0.485 + q[0] * 0.44, 0.515 + q[1] * 0.44);
        });
      }
    });
    return k.geo();
  }

  /* ---------- bản vẽ khu phố: [x, z, xoay, ...] đo từ tranh bìa ---------- */
  const RIVER = [
      [5.4, -4.9, 0.4],
      [4.35, -3.72, 0.4],
      [3.55, -2.72, 0.42],
      [2.94, -1.95, 0.43],
      [2.58, -1.05, 0.44],
      [2.52, 0.0, 0.45],
      [2.78, 0.92, 0.44],
      [3.38, 1.44, 0.42],
      [4.15, 1.56, 0.42],
      [5.3, 1.3, 0.42]
    ],
    CANAL = [
      [2.75, 0.2, 0.25],
      [2.15, 0.86, 0.25],
      [1.62, 1.42, 0.25],
      [1.1, 2.03, 0.25],
      [0.58, 2.62, 0.25],
      [0.06, 3.2, 0.25],
      [-0.44, 3.82, 0.25],
      [-1.1, 4.95, 0.25]
    ],
    PLAZA = [0.08, 0.1, 0.36], // quảng trường có tên game, cũng là chỗ xúc xắc đáp
    SITE = [
      ['post', -2.0, -1.2, 0.46, 1, 1.5, 1.05],
      ['hospital', -0.66, -2.5, 0.72, 1, 1.3, 1.15],
      ['apt', 0.1, -3.68, 0.5, 0.95, 0.9, 0.42, 0.86],
      ['apt', -1.45, -3.72, 0.3, 0.8, 0.9, 0.42, 0.6],
      ['cathedral', 1.12, -1.92, -0.36, 1.02, 0.95, 1.5],
      ['hotel', 1.92, -3.45, 0.56, 0.98, 1.25, 1.1],
      ['market', -3.1, 1.02, 0.66, 1, 1.55, 1.1],
      ['ware', -3.45, -0.42, 0.6, 0.98, 1.1, 0.72],
      ['row', 0.33, 1.68, 0.86, 1, 1.24, 0.46, 0.46, 6, 0],
      ['row', 1.84, 2.4, 0.86, 1, 1.95, 0.48, 0.48, 9, 1],
      ['row', 0.92, 3.72, 0.86, 1, 1.05, 0.44, 0.44, 5, 3],
      ['row', 3.86, -1.36, 1.02, 1, 1.1, 0.4, 0.44, 5, 1],
      ['row', 3.72, -0.28, 1.72, 1, 0.92, 0.42, 0.46, 4, 2],
      ['row', 3.98, -2.32, 1.1, 1, 0.55, 0.36, 0.4, 3, 0],
      ['row', -4.02, -1.42, 1.28, 1, 0.8, 0.36, 0.38, 4, 2],
      ['shack', 3.78, 0.55, 0.3, 1.05, 0.8, 0.4, 1],
      ['shack', -4.06, 2.36, 0.7, 0.95, 0.8, 0.4, 0],
      ['fountain', -1.28, 2.36, 0, 1.02, 1.1, 1.1]
    ],
    BRIDGE = [
      [3.36, -2.45, -0.72, 1.18],
      [0.32, 2.92, -0.72, 0.84],
      [2.02, 1.02, -0.8, 0.86]
    ],
    CAR = [
      [-0.95, -0.66, 0.46, '#2f8f8c'],
      [1.62, -0.92, 1.2, '#4c7a4a'],
      [2.02, 0.12, 1.5, '#e9dcb8'],
      [-0.42, 2.05, 0.9, '#f3ead2'],
      [1.72, 3.7, 0.86, '#3b78b0'],
      [-2.1, 1.75, 0.7, '#c43d2b'],
      [0.35, -1.0, 0.4, '#d9a53c'],
      [-2.55, 0.12, 0.6, '#2f8f8c'],
      [-0.2, 1.0, 0.36, '#c43d2b'],
      [0.7, -2.95, 0.6, '#3b78b0'],
      [-3.0, -1.75, 0.5, '#e9dcb8'],
      [2.45, 3.95, 0.7, '#c43d2b'],
      [-0.75, 3.05, 0.9, '#d9a53c'],
      [3.2, -3.75, 0.9, '#4c7a4a']
    ],
    CUP = [-3.3, -2.95],
    DICE = [
      [-3.55, -2.12, 0.5],
      [-2.5, -3.2, 0.95]
    ],
    DECK = { c: [-2.92, 3.28, 0.5], x: [3.08, 3.12, 0.62] };
  const curve = function (L) {
    return new H.CatmullRomCurve3(
      L.map(function (p) {
        return new H.Vector3(p[0], p[2], p[1]); // y tạm giữ nửa bề rộng dòng nước
      })
    );
  };
  const STREAM = [curve(RIVER), curve(CANAL)],
    WET = STREAM.map(function (c) {
      return c.getPoints(70);
    });
  // đường xe chạy: vòng quanh quảng trường, ngoài vùng xúc xắc đáp
  const LOOP = new H.CatmullRomCurve3(
      Array.from({ length: 24 }, function (_, i) {
        const a = (i * PI) / 12,
          x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.7) * 1.74,
          z = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.7) * 0.94,
          c = Math.cos(PLAZA[2]),
          n = Math.sin(PLAZA[2]);
        return new H.Vector3(PLAZA[0] + x * c + z * n, 0, PLAZA[1] - x * n + z * c);
      }),
      true
    ),
    LANE = LOOP.getPoints(90),
    onLane = function (x, z, pad) {
      return LANE.some(function (p) {
        return Math.hypot(p.x - x, p.z - z) < pad;
      });
    };
  // điểm (x, z) có ở dưới nước không; pad: chừa thêm mép bờ
  const wet = function (x, z, pad, only) {
    return WET.some(function (L, i) {
      return (
        (only == null || only === i) &&
        L.some(function (p) {
          return Math.hypot(p.x - x, p.z - z) < p.y + pad;
        })
      );
    });
  };
  const inSite = function (x, z, pad) {
    return SITE.some(function (s) {
      const dx = x - s[1],
        dz = z - s[2],
        c = Math.cos(s[3]),
        n = Math.sin(s[3]);
      return Math.abs(dx * c - dz * n) < (s[5] * s[4]) / 2 + pad && Math.abs(dx * n + dz * c) < (s[6] * s[4]) / 2 + pad;
    });
  };
  const nearSite = function (x, z) {
    return SITE.some(function (s) {
      return Math.hypot(x - s[1], z - s[2]) < 1.05;
    });
  };
  const LIM = 4.37;
  const lim = function (v) {
    return Math.max(-LIM, Math.min(LIM, v));
  };

  /* mặt đất: bản đồ giấy ở mép, phố xá và vỉa hè ở giữa, tên game trên quảng trường. Trả về canvas vuông cho phần lòng bàn 9 × 9 */
  function ground(map, wood) {
    const N = 1530,
      u = N / 9,
      c = document.createElement('canvas'),
      k = c.getContext('2d');
    c.width = c.height = N;
    k.fillStyle = wood ? '#c99a5c' : '#ecdcb6';
    k.fillRect(0, 0, N, N);
    if (map) {
      const s = (map.naturalWidth || map.width) / 1024;
      // phần bản đồ không có tên và không có sông lớn
      if (wood) k.drawImage(map, 170 * s, 215 * s, 610 * s, 610 * s, 0, 0, N, N);
      else k.drawImage(map, 60 * s, 330 * s, 640 * s, 640 * s, 0, 0, N, N);
      k.globalCompositeOperation = 'color';
      k.fillStyle = wood ? '#c08a4a' : '#d9b988';
      k.globalAlpha = wood ? 0.9 : 0.55;
      k.fillRect(0, 0, N, N);
      k.globalCompositeOperation = 'source-over';
      k.globalAlpha = 0.3;
      k.fillStyle = wood ? '#d8ab6c' : '#ead7ac';
      k.fillRect(0, 0, N, N);
      k.globalAlpha = 1;
    }
    k.save();
    k.scale(u, u);
    k.translate(4.5, 4.5);
    const ROAD = wood ? '#c79c62' : '#c2b08c',
      WALK = wood ? '#e6c793' : '#ecdfbf',
      EDGE = wood ? 'rgba(92,56,22,.6)' : 'rgba(120,96,60,.55)';
    const plate = function (s, pad, fill, line) {
      k.save();
      k.translate(s[1], s[2]);
      k.rotate(-s[3]);
      const w = s[5] * s[4] + pad * 2,
        d = s[6] * s[4] + pad * 2;
      k.beginPath();
      k.roundRect(-w / 2, -d / 2, w, d, 0.1);
      k.fillStyle = fill;
      k.fill();
      if (line) {
        k.strokeStyle = line;
        k.lineWidth = 0.014;
        k.stroke();
      }
      k.restore();
    };
    // đường phố ôm quanh các khu nhà, mép loang dần vào bản đồ giấy
    k.filter = 'blur(9px)';
    SITE.forEach(function (s) {
      plate(s, 0.42, ROAD);
    });
    plate(['', PLAZA[0], PLAZA[1], PLAZA[2], 1, 2.9, 1.5], 0.45, ROAD);
    k.filter = 'none';
    const stream = function (L, extra, col) {
      k.strokeStyle = col;
      k.lineCap = 'butt';
      k.lineJoin = 'round';
      for (let i = 0; i < L.length - 1; i++) {
        k.lineWidth = (L[i].y + extra) * 2;
        k.beginPath();
        k.moveTo(L[i].x, L[i].z);
        k.lineTo(L[i + 1].x + (L[i + 1].x - L[i].x) * 0.4, L[i + 1].z + (L[i + 1].z - L[i].z) * 0.4);
        k.stroke();
      }
    };
    [
      [0.44, ROAD],
      [0.21, EDGE],
      [0.195, WALK]
    ].forEach(function (e) {
      WET.forEach(function (L) {
        stream(L, e[0], e[1]);
      });
    });
    SITE.forEach(function (s) {
      plate(s, 0.12, WALK, EDGE);
    });
    // chân nhà tối và mềm, nhà đứng hẳn trên mặt đất
    k.filter = 'blur(12px)';
    SITE.forEach(function (s) {
      plate(s, 0, 'rgba(56,28,10,.36)');
    });
    k.filter = 'none';
    // vạch sơn giữa đường
    k.strokeStyle = 'rgba(255,250,232,.75)';
    k.lineWidth = 0.018;
    k.setLineDash([0.09, 0.08]);
    [
      [-4.4, 1.95, -3.3, 1.98, -2.0, 1.55, -1.3, 1.12, 1.3, 0.82, 1.9, 0.4],
      [-4.4, 0.32, -2.6, 0.1, -1.35, -0.55, 0.3, -0.98, 1.55, -0.78],
      [-3.0, -2.05, -1.55, -2.9, -0.8, -3.6, 0.4, -4.4],
      [1.95, -0.6, 2.05, -1.9, 2.7, -2.9, 3.4, -4.3],
      [-0.35, 1.05, -0.55, 2.0, -0.4, 2.95, -1.2, 4.3]
    ].forEach(function (p) {
      k.beginPath();
      k.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) k.lineTo(p[i], p[i + 1]);
      k.stroke();
    });
    k.setLineDash([]);
    // quảng trường tám cạnh mang tên game
    k.translate(PLAZA[0], PLAZA[1]);
    k.rotate(-PLAZA[2]);
    const oct = function (w, h, b) {
      k.beginPath();
      [
        [-w + b, -h],
        [w - b, -h],
        [w, -h + b],
        [w, h - b],
        [w - b, h],
        [-w + b, h],
        [-w, h - b],
        [-w, -h + b]
      ].forEach(function (p) {
        k.lineTo(p[0], p[1]);
      });
      k.closePath();
    };
    oct(1.5, 0.72, 0.34);
    k.fillStyle = wood ? '#edd2a0' : '#f3e7c8';
    k.fill();
    k.strokeStyle = EDGE;
    k.lineWidth = 0.022;
    k.stroke();
    oct(1.42, 0.64, 0.31);
    k.strokeStyle = 'rgba(184,138,69,.8)';
    k.lineWidth = 0.014;
    k.stroke();
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    // chữ vàng nổi: bóng đổ, viền nâu, thân vàng, vệt sáng
    const word = function (t, y, size) {
      k.font = '800 ' + size + 'px "Be Vietnam Pro", sans-serif';
      k.lineJoin = 'round';
      k.fillStyle = 'rgba(60,34,8,.38)';
      k.fillText(t, 0.035, y + 0.05);
      k.strokeStyle = '#6f4614';
      k.lineWidth = 0.062;
      k.strokeText(t, 0, y + 0.014);
      k.strokeStyle = '#fff3cf';
      k.lineWidth = 0.03;
      k.strokeText(t, 0, y);
      const q = k.createLinearGradient(0, y - size / 2, 0, y + size / 2);
      q.addColorStop(0, '#f5d98b');
      q.addColorStop(0.5, '#d9a941');
      q.addColorStop(1, '#a9741f');
      k.fillStyle = q;
      k.fillText(t, 0, y);
    };
    word('SAIGON', -0.22, 0.43);
    word('MONOPOLY', 0.23, 0.43);
    k.restore();
    return c;
  }

  // mặt nước: hai dải tam giác, ảnh sóng chạy dọc theo dòng
  function water() {
    const p = [],
      t = [],
      ix = [];
    STREAM.forEach(function (c, s) {
      const n = 60,
        o = p.length / 3,
        L = c.getLength();
      for (let i = 0; i <= n; i++) {
        const a = c.getPointAt(i / n),
          d = c.getTangentAt(i / n),
          l = Math.hypot(d.x, d.z) || 1,
          w = a.y + 0.02;
        [-1, 1].forEach(function (q) {
          p.push(lim(a.x - (d.z / l) * w * q), 0, lim(a.z + (d.x / l) * w * q));
          t.push(((i / n) * L) / 2.2, q < 0 ? (s ? 0.28 : 0) : s ? 0.72 : 1);
        });
        if (i < n)
          [0, 1, 2, 1, 3, 2].forEach(function (j) {
            ix.push(o + i * 2 + j);
          });
      }
    });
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
  function waves() {
    const c = document.createElement('canvas'),
      k = c.getContext('2d'),
      r = noise(5);
    c.width = 512;
    c.height = 256;
    const q = k.createLinearGradient(0, 0, 0, 256);
    // nước nông sáng màu dọc bờ kè, giữa dòng xanh sâu
    [
      [0, '#a5d6c6'],
      [0.07, '#66b3a8'],
      [0.2, '#35918d'],
      [0.5, '#2a7f80'],
      [0.8, '#35918d'],
      [0.93, '#66b3a8'],
      [1, '#a5d6c6']
    ].forEach(function (e) {
      q.addColorStop(e[0], e[1]);
    });
    k.fillStyle = q;
    k.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 260; i++) {
      const x = r() * 512,
        y = r() * 256,
        w = 14 + r() * 40;
      k.strokeStyle = r() < 0.6 ? 'rgba(196,236,228,' + (0.12 + r() * 0.26) + ')' : 'rgba(12,64,68,.24)';
      k.lineWidth = 1 + r() * 1.8;
      [0, -512].forEach(function (s) {
        k.beginPath();
        k.moveTo(x + s, y);
        k.quadraticCurveTo(x + s + w / 2, y - 4 - r() * 3, x + s + w, y);
        k.stroke();
      });
    }
    return c;
  }
  // ánh nắng lấp lánh trên mặt nước: đốm sáng thưa trên nền đen (cộng vào màu nước)
  function glint() {
    const c = document.createElement('canvas'),
      k = c.getContext('2d'),
      r = noise(61);
    c.width = 512;
    c.height = 256;
    k.fillStyle = '#000';
    k.fillRect(0, 0, 512, 256);
    k.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const x = 8 + r() * 490,
        y = 22 + r() * 212,
        w = 2 + r() * 8;
      k.strokeStyle = 'rgba(255,238,196,' + (0.35 + r() * 0.65) + ')';
      k.lineWidth = 1 + r() * 1.7;
      k.beginPath();
      k.moveTo(x, y);
      k.lineTo(x + w, y);
      k.stroke();
    }
    return c;
  }
  // vệt nước rẽ sau đuôi thuyền, mũi thuyền hướng sang phải
  function wake() {
    const c = document.createElement('canvas'),
      k = c.getContext('2d');
    c.width = 128;
    c.height = 64;
    k.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      k.strokeStyle = 'rgba(228,248,242,' + (0.62 - i * 0.11) + ')';
      k.lineWidth = 2.6 - i * 0.3;
      [-1, 1].forEach(function (s) {
        k.beginPath();
        k.moveTo(104 - i * 15, 32 + s * (3 + i));
        k.quadraticCurveTo(66 - i * 12, 32 + s * (12 + i * 2), 30 - i * 6, 32 + s * (20 + i * 2));
        k.stroke();
      });
    }
    return c;
  }
  // bờ kè đá hai bên; chỗ kênh đổ vào sông thì chừa ra
  function banks(k) {
    STREAM.forEach(function (c, s) {
      const n = s ? 34 : 44;
      [-1, 1].forEach(function (q) {
        let was = null;
        for (let i = 0; i <= n; i++) {
          const a = c.getPointAt(i / n),
            d = c.getTangentAt(i / n),
            l = Math.hypot(d.x, d.z) || 1,
            w0 = a.y,
            w1 = a.y + 0.055,
            nx = (-d.z / l) * q,
            nz = (d.x / l) * q,
            now = [a.x + nx * w0, a.z + nz * w0, a.x + nx * w1, a.z + nz * w1],
            out = Math.abs(now[0]) > LIM || Math.abs(now[1]) > LIM || Math.abs(now[2]) > LIM || Math.abs(now[3]) > LIM;
          if (was && !out && !wet((was[0] + now[0]) / 2, (was[1] + now[1]) / 2, -0.03, 1 - s)) {
            const y = 0.09,
              A0 = q > 0 ? was : now,
              B0 = q > 0 ? now : was,
              W0 = [0.98, 0.02, 0.99, 0.03];
            // mặt đứng phía nước, mặt trên, mặt đứng phía phố
            k.quad(
              [A0[0], 0, A0[1]],
              [B0[0], 0, B0[1]],
              [B0[0], y, B0[1]],
              [A0[0], y, A0[1]],
              W0,
              '#b3a27e',
              [0.6, 0.95]
            );
            k.quad([B0[0], y, B0[1]], [A0[0], y, A0[1]], [A0[2], y, A0[3]], [B0[2], y, B0[3]], W0, '#f1e6cb', [1, 1]);
            k.quad([B0[2], 0, B0[3]], [A0[2], 0, A0[3]], [A0[2], y, A0[3]], [B0[2], y, B0[3]], W0, '#cbbb97', [0.8, 1]);
            k.quad([A0[2], 0, A0[3]], [B0[2], 0, B0[3]], [B0[2], y, B0[3]], [A0[2], y, A0[3]], W0, '#cbbb97', [0.8, 1]);
          }
          was = out ? null : now;
        }
      });
    });
  }
  /* dựng mọi thứ đứng yên vào khối k; trả về chỗ trồng cây, cột đèn và bóng tiếp xúc */
  function build(k) {
    k.ao = true;
    SITE.forEach(function (s) {
      k.at(s[1], s[2], s[3], s[4]);
      if (s[0] === 'row') BLD.row(k, s[5], s[6], s[7], s[8], s[9]);
      else BLD[s[0]](k, s[7]);
    });
    BRIDGE.forEach(function (b) {
      k.at(b[0], b[1], b[2], 1);
      BLD.bridge(k, b[3]);
    });
    CAR.forEach(function (c, i) {
      if (onLane(c[0], c[1], 0.2)) return;
      k.at(c[0], c[1], c[2], 1.12);
      BLD.car(k, c[3], i % 5 === 2);
    });
    // ghe neo sát bờ
    [
      [2.76, -1.6, 1.95],
      [3.3, 1.66, -0.35],
      [1.32, 1.98, 0.86]
    ].forEach(function (b) {
      k.at(b[0], b[1], b[2], 1.15, 0.02);
      MD.BLD.boat(k, false);
    });
    k.m = null;
    banks(k);
    const trees = [],
      far = function (x, z, d) {
        return trees.every(function (t) {
          return Math.hypot(t[0] - x, t[1] - z) > d;
        });
      },
      clear = function (x, z) {
        return (
          Math.abs(x) < 4.2 &&
          Math.abs(z) < 4.2 &&
          !onLane(x, z, 0.19) &&
          !wet(x, z, 0.09) &&
          !inSite(x, z, 0.05) &&
          Math.hypot(x - PLAZA[0], (z - PLAZA[1]) * 1.5) > 1.62 &&
          Math.hypot(x - CUP[0], z - CUP[1]) > 0.62 &&
          DICE.every(function (d) {
            return Math.hypot(x - d[0], z - d[1]) > 0.5;
          }) &&
          Object.keys(DECK).every(function (d) {
            return Math.hypot(x - DECK[d][0], z - DECK[d][1]) > 1.02;
          }) &&
          BRIDGE.every(function (b) {
            return Math.hypot(x - b[0], z - b[1]) > b[3] / 2 + 0.05;
          }) &&
          CAR.every(function (c) {
            return Math.hypot(x - c[0], z - c[1]) > 0.17;
          })
        );
      };
    const plant = function (x, z, s) {
      if (clear(x, z) && far(x, z, 0.24)) trees.push([x, z, s]);
    };
    // hai hàng cây dọc bờ sông, bờ kênh
    STREAM.forEach(function (c, s) {
      const n = s ? 22 : 30;
      for (let i = 0; i <= n; i++) {
        const a = c.getPointAt(i / n),
          d = c.getTangentAt(i / n),
          l = Math.hypot(d.x, d.z) || 1;
        [-1, 1].forEach(function (q) {
          plant(a.x - (d.z / l) * (a.y + 0.15) * q, a.z + (d.x / l) * (a.y + 0.15) * q, 0.98 + ((i * 5) % 4) * 0.1);
        });
      }
    });
    // quanh từng khu nhà, quanh đài phun nước, rồi rải ở khoảng trống
    SITE.forEach(function (s, i) {
      const w = (s[5] * s[4]) / 2 + 0.11,
        d = (s[6] * s[4]) / 2 + 0.11,
        c = Math.cos(s[3]),
        n = Math.sin(s[3]);
      [
        [-w, d],
        [w, d],
        [w, -d],
        [-w, -d],
        [w, 0],
        [-w, 0],
        [0, -d]
      ].forEach(function (p, j) {
        plant(s[1] + p[0] * c + p[1] * n, s[2] - p[0] * n + p[1] * c, 0.95 + ((i + j) % 4) * 0.12);
      });
    });
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9 + 0.2;
      plant(-1.28 + Math.sin(a) * 0.76, 2.36 + Math.cos(a) * 0.76, 1.05);
    }
    [
      [-4.1, -2.3],
      [-4.05, -4.05],
      [-2.0, -4.05],
      [-3.4, -3.95],
      [-0.7, -4.0],
      [3.1, -4.1],
      [2.75, -4.0],
      [4.05, -2.95],
      [3.98, 0.98],
      [4.05, 2.25],
      [3.7, 2.1],
      [4.05, 4.05],
      [2.0, 4.05],
      [2.3, 3.75],
      [-0.2, 4.1],
      [-1.6, 4.05],
      [-1.35, 3.6],
      [-0.9, 3.35],
      [-4.1, 0.2],
      [-4.1, 4.1],
      [-1.75, 0.35],
      [-1.85, 0.75],
      [1.75, 0.55],
      [1.55, -0.55],
      [-2.3, -2.6],
      [-2.05, -2.3]
    ].forEach(function (p, i) {
      plant(p[0], p[1], 1 + (i % 3) * 0.13);
    });
    // hai cây dừa trước chợ và bờ sông
    [
      [4.12, 0.02, 0.5],
      [3.35, 2.0, 0.44],
      [-1.95, 0.02, 0.46]
    ].forEach(function (p) {
      k.at(p[0], p[1], p[0], 1);
      BLD.palm(k, p[2]);
    });
    // người đi bộ trên vỉa hè, trước chợ, quanh quảng trường: bé xíu, phóng to mới thấy rõ
    const r = noise(31);
    let folk = 0;
    for (let i = 0; i < 400 && folk < 44; i++) {
      const x = (r() - 0.5) * 7.6,
        z = (r() - 0.5) * 7.6;
      if (!clear(x, z) || !far(x, z, 0.13) || !nearSite(x, z)) continue;
      folk++;
      k.at(x, z, r() * 6.28, 1)
        .cyl(['#f3ead2', '#c43d2b', '#2f7f7c', '#3b5b8a', '#d9a53c', '#6b4a30'][i % 6], 0.011, 0.02, 0.055, 0, 0, 0, 5)
        .cyl(i % 3 ? '#3a2418' : '#e2c98c', i % 3 ? 0.008 : 0.002, i % 3 ? 0.012 : 0.026, 0.018, 0, 0.058, 0, 6);
    }
    k.m = null;
    k.ao = false;
    const lamps = [];
    [
      [-1.45, -0.5],
      [1.35, 0.95],
      [-1.15, 0.95],
      [1.2, -0.75],
      [-0.35, -0.85],
      [0.55, 0.98],
      [-2.35, 2.1],
      [-0.35, 2.75],
      [1.35, 3.2],
      [2.0, -0.95],
      [2.05, -0.3],
      [-2.75, -0.05]
    ].forEach(function (p) {
      if (!wet(p[0], p[1], 0.05) && !inSite(p[0], p[1], 0.02) && !onLane(p[0], p[1], 0.1)) lamps.push(p);
    });
    const dark = SITE.filter(function (s) {
      return !wet(s[1], s[2], -0.02);
    }).map(function (s) {
      return [s[1], s[2], Math.max(s[5], s[6]) * s[4] * 1.28];
    });
    trees.forEach(function (t) {
      if (!wet(t[0], t[1], -0.02)) dark.push([t[0], t[1], 0.34 * t[2]]);
    });
    return { trees: trees, lamps: lamps, dark: dark };
  }

  /* ---------- ô Lễ Hội: cổng chào, dây đèn lồng, mề đay ×2, hào quang (docs/SAIGON-FESTIVAL-TILE-PLAN.md) ---------- */
  const WHITE = [0.985, 0.025, 0.985, 0.025]; // chỗ trắng trong tranh: khối chỉ tô màu trơn
  // lá cờ đuôi nheo, nhìn được cả hai mặt
  const pennant = function (k, a, b, c, col) {
    k.quad(a, b, c, c, WHITE, col, [1, 1]).quad(b, a, c, c, WHITE, col, [0.86, 0.86]);
  };
  function gate(k) {
    const RED = '#a92822',
      GOLD = '#f2c651',
      BRASS = '#d8a642',
      arch = function (x) {
        return 0.6 - 0.1 * (x / 0.42) * (x / 0.42);
      };
    [-1, 1].forEach(function (s) {
      const x = s * 0.45;
      k.box('#8b6a3a', 0.11, 0.05, 0.11, x)
        .box('#7a2f1c', 0.07, 0.5, 0.07, x, 0.05, 0)
        .box(GOLD, 0.078, 0.014, 0.078, x, 0.16, 0)
        .box(BRASS, 0.1, 0.03, 0.1, x, 0.55, 0)
        .cyl(BRASS, 0.004, 0.006, 0.25, x, 0.58, 0, 4);
      pennant(k, [x, 0.75, 0], [x, 0.82, 0], [x + 0.15, 0.775, 0.02], '#d8341f');
      pennant(k, [x, 0.67, 0], [x, 0.74, 0], [x + 0.13, 0.695, -0.02], s < 0 ? '#f2b632' : '#1e6f73');
      // chậu mai vàng dưới chân trụ
      const px = s * 0.34,
        pz = 0.075;
      k.cyl('#7b4a2c', 0.034, 0.024, 0.07, px, 0, pz, 7);
      [
        [-0.35, 0.2],
        [0.3, -0.15]
      ].forEach(function (r) {
        k.cyl('#5b3a1c', 0.004, 0.007, 0.17, px - r[1] * 0.09, 0.06, pz + r[0] * 0.09, 4, r[0], r[1]);
      });
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          d = 0.02 + (i % 4) * 0.014;
        k.add(
          new H.OctahedronGeometry(0.02 + (i % 3) * 0.004),
          i % 3 ? '#ffd13b' : '#f5a623',
          px + Math.cos(a) * d * 1.3,
          0.13 + i * 0.016,
          pz + Math.sin(a) * d * 1.3
        );
      }
    });
    // vòm cong năm đốt: thân đỏ, hai viền vàng
    for (let i = 0; i < 5; i++) {
      const x0 = -0.42 + i * 0.168,
        x1 = x0 + 0.168,
        dx = x1 - x0,
        dy = arch(x1) - arch(x0),
        l = Math.hypot(dx, dy) + 0.012,
        r = Math.atan2(dy, dx),
        x = (x0 + x1) / 2,
        y = (arch(x0) + arch(x1)) / 2;
      k.box(RED, l, 0.09, 0.05, x, y - 0.045, 0, 0, 0, r);
      [-0.047, 0.047].forEach(function (o) {
        k.box(GOLD, l, 0.016, 0.062, x - Math.sin(r) * o, y + Math.cos(r) * o - 0.008, 0, 0, 0, r);
      });
    }
    k.cyl(BRASS, 0.056, 0.056, 0.075, 0, 0.6225, 0, 12, PI / 2).cyl(RED, 0.036, 0.036, 0.085, 0, 0.6175, 0, 10, PI / 2);
  }
  // treo dưới vòm, gốc toạ độ ở điểm treo để cả dây đung đưa: sáu đèn lồng, năm cờ tam giác, mề đay ×2 hai mặt
  function garland(k) {
    [-0.37, -0.27, -0.17, 0.17, 0.27, 0.37].forEach(function (x, i) {
      const y = -0.13 + x * x * 0.35,
        b = new H.SphereGeometry(0.044, 8, 5);
      b.scale(1, 0.86, 1);
      k.add(b, i % 2 ? '#ffb52e' : '#ea3a22', x, y, 0)
        .box('#f2c651', 0.03, 0.01, 0.03, x, y + 0.034, 0)
        .cyl('#d8341f', 0.012, 0.005, 0.045, x, y - 0.082, 0, 4);
    });
    for (let i = 0; i < 5; i++) {
      const x = -0.32 + i * 0.16,
        y = -0.045;
      pennant(
        k,
        [x + 0.034, y, 0.03],
        [x - 0.034, y, 0.03],
        [x, y - 0.06, 0.034],
        ['#d8341f', '#f2c651', '#1e6f73'][i % 3]
      );
    }
    const R = 0.15,
      Y = -0.215,
      art = [0, 0.102, 0.898, 1];
    [1, -1].forEach(function (s) {
      k.quad(
        [-R * s, Y - R, 0.006 * s],
        [R * s, Y - R, 0.006 * s],
        [R * s, Y + R, 0.006 * s],
        [-R * s, Y + R, 0.006 * s],
        art,
        '#ffffff',
        [1, 1]
      );
    });
  }
  const medal = function () {
    const c = document.createElement('canvas'),
      k = c.getContext('2d');
    c.width = c.height = 256;
    const disc = function (r, col) {
      k.fillStyle = col;
      k.beginPath();
      k.arc(115, 115, r, 0, 7);
      k.fill();
    };
    disc(113, '#f2c651');
    disc(101, '#8f1d18');
    disc(95, '#f2c651');
    disc(90, '#a92822');
    k.fillStyle = '#fff0c4';
    k.font = '900 108px "Be Vietnam Pro", Rokkitt, sans-serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText('×2', 113, 122);
    k.fillStyle = '#fff';
    k.fillRect(236, 236, 20, 20);
    return c;
  };
  // khung sáng ôm khít ô đất 1 × 1,5, loang nhẹ ra ngoài; giữa ô để trống cho dễ đọc tên phố
  const aura = function () {
    const c = document.createElement('canvas'),
      k = c.getContext('2d'),
      u = 200; // điểm ảnh cho một ô bề ngang
    c.width = 1.24 * u;
    c.height = 1.74 * u;
    const box = function (o) {
      k.strokeRect(0.12 * u + o, 0.12 * u + o, u - 2 * o, 1.5 * u - 2 * o);
    };
    [
      [34, 'rgba(226,66,24,.13)', 0],
      [24, 'rgba(240,96,30,.2)', 0],
      [15, 'rgba(255,150,40,.36)', 1],
      [8, 'rgba(255,196,66,.85)', 2],
      [3, '#fff3c0', 2]
    ].forEach(function (s) {
      k.lineWidth = s[0];
      k.strokeStyle = s[1];
      k.lineJoin = 'round';
      box(s[2]);
    });
    // bốn góc nẹp đồng
    k.strokeStyle = '#ffdf7e';
    k.lineWidth = 5;
    [0, 1].forEach(function (i) {
      [0, 1].forEach(function (j) {
        const x = (0.12 + i) * u,
          y = (0.12 + j * 1.5) * u,
          a = i ? -1 : 1,
          b = j ? -1 : 1;
        k.beginPath();
        k.moveTo(x + a * 14, y + b * 44);
        k.lineTo(x + a * 14, y + b * 14);
        k.lineTo(x + a * 44, y + b * 14);
        k.stroke();
      });
    });
    return c;
  };

  MD.TOWN = {
    gate: gate,
    garland: garland,
    medal: medal,
    aura: aura,
    atlas: atlas,
    print: print,
    noise: noise,
    ground: ground,
    water: water,
    waves: waves,
    leaf: leaf,
    tree: tree,
    wake: wake,
    glint: glint,
    LOOP: LOOP,
    build: build,
    BLD: BLD,
    TIER: TIER,
    STREAM: STREAM,
    PLAZA: PLAZA,
    CLOCK: { x: 5.28, y: 0.66 * (1 - 66 / 256) * 0.9, z: 4.98 + 0.32 * 0.9, w: 0.144, d: 0.135 },
    CUP: CUP,
    DICE: DICE,
    DECK: DECK
  };
})(window);
