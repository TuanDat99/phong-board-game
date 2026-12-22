/* Tranh vẽ gốc cho "Tàu Xuyên Âu": thẻ toa tàu kiểu áp phích cổ, lưng bài, đầu máy hơi nước, quân toa 3D và nhà ga. */
(function (g) {
  const A = g.TTRArt = {}, T = g.TTR;
  const mix = function (hex, k) {
    const n = parseInt(hex.slice(1), 16), t = k > 0 ? 255 : 0, a = Math.abs(k);
    const f = function (v) { return Math.round(v + (t - v) * a); };
    return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f((n >> 8) & 255) << 8) + f(n & 255)).toString(16).slice(1);
  };
  A.mix = mix;
  const rect = function (x, y, w, h, f, rx, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"' + (extra || '') + '/>'; };
  const path = function (d, f, s, sw) { return '<path d="' + d + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 1.2) + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>'; };
  const circ = function (x, y, r, f, s, sw) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 1.2) + '"' : '') + '/>'; };
  function wheel(x, y, r, rim, hub) {
    let s = circ(x, y, r, '#221c18', '#0d0a08', 1) + circ(x, y, r - 2.2, rim);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s += '<path d="M' + x + ' ' + y + 'l' + ((r - 2) * Math.cos(a)).toFixed(1) + ' ' + ((r - 2) * Math.sin(a)).toFixed(1) + '" stroke="#221c18" stroke-width="1.3"/>'; }
    return s + circ(x, y, 2.3, hub || '#d9b357', '#221c18', 0.8);
  }
  const chassis = rect(16, 66, 118, 5, '#2a211b', 1.5) + rect(8, 67, 10, 3, '#2a211b') + rect(132, 67, 10, 3, '#2a211b') + circ(8, 68.5, 3, '#5d5148') + circ(142, 68.5, 3, '#5d5148');
  const wheels = chassis + wheel(32, 74, 7.5, '#6b5f55') + wheel(49, 74, 7.5, '#6b5f55') + wheel(101, 74, 7.5, '#6b5f55') + wheel(118, 74, 7.5, '#6b5f55');

  // mỗi màu là một kiểu toa khác nhau, nhìn hình cũng phân biệt được
  const WAGON = {
    red: function (c, d, l) { // toa hàng có mái
      let s = path('M18 36Q75 22 132 36V39H18Z', d, '#1c120c') + rect(20, 38, 110, 28, c, 1, ' stroke="#1c120c" stroke-width="1.2"');
      for (let x = 26; x < 128; x += 9) s += path('M' + x + ' 39V65', 'none', d, 1);
      return s + rect(58, 40, 34, 26, l, 1, ' stroke="#1c120c" stroke-width="1.2"') + path('M59 41L91 65M91 41L59 65', 'none', d, 2.2) + rect(56, 37.5, 38, 2.6, '#2a211b') + circ(63, 54, 1.6, '#1c120c');
    },
    orange: function (c, d, l) { // toa bồn
      return rect(22, 36, 106, 29, c, 14.5, ' stroke="#1c120c" stroke-width="1.2"') + path('M30 42Q75 35 120 42', 'none', l, 4) + rect(66, 27, 18, 11, d, 3, ' stroke="#1c120c" stroke-width="1"') + rect(62, 25, 26, 4, d, 2) +
        [42, 64, 86, 108].map(function (x) { return path('M' + x + ' 36.5V64.5', 'none', d, 2.4); }).join('') + path('M36 66L40 56H48L52 66M98 66L102 56H110L114 66', d, '#1c120c', 1) + path('M22 62H12M128 62H138', 'none', '#2a211b', 2);
    },
    yellow: function (c, d, l) { // toa phễu chở hàng rời
      return path('M18 34H132L122 56L106 66L94 56H86L74 66L58 66L48 56L28 56Z', c, '#1c120c') + rect(16, 31, 118, 5, d, 1.5) + path('M30 37L38 55M52 37V60M75 37V64M98 37V60M120 37L112 55', 'none', d, 2.2) + path('M24 40H126', 'none', l, 2) +
        path('M46 31Q56 24 66 31Q76 22 90 31Q100 26 108 31Z', d, '#1c120c', 1);
    },
    green: function (c, d, l) { // toa khách cổ
      let s = path('M16 34Q20 27 36 27H114Q130 27 134 34Z', '#3a2b20', '#1c120c') + rect(42, 22, 66, 6, '#3a2b20', 2) + rect(19, 34, 112, 32, c, 1.5, ' stroke="#1c120c" stroke-width="1.2"') + rect(19, 36, 112, 2, l) + rect(19, 57, 112, 2, '#d9b357');
      for (let i = 0; i < 6; i++) s += rect(26 + i * 17, 40, 12, 15, '#ffe9ad', 4, ' stroke="' + d + '" stroke-width="1.6"') + path('M' + (32 + i * 17) + ' 41V54', 'none', d, 1);
      return s + rect(14, 40, 5, 26, d) + rect(131, 40, 5, 26, d);
    },
    blue: function (c, d, l) { // toa lạnh
      return rect(18, 30, 114, 36, c, 4, ' stroke="#1c120c" stroke-width="1.2"') + rect(16, 27, 118, 6, d, 2) + rect(22, 36, 106, 24, l, 2) + rect(56, 34, 38, 30, c, 1, ' stroke="' + d + '" stroke-width="1.6"') + path('M75 34V64M59 44H72M78 44H91M59 54H72M78 54H91', 'none', d, 1.4) +
        '<g stroke="' + d + '" stroke-width="1.6" stroke-linecap="round"><path d="M38 40V56M31 44L45 52M45 44L31 52"/><path d="M112 40V56M105 44L119 52M119 44L105 52"/></g>';
    },
    purple: function (c, d, l) { // toa nằm
      let s = path('M16 40Q18 26 40 24H110Q132 26 134 40Z', d, '#1c120c') + rect(18, 39, 114, 27, c, 1.5, ' stroke="#1c120c" stroke-width="1.2"') + path('M30 32H120', 'none', l, 2.5);
      for (let i = 0; i < 5; i++) s += path('M' + (25 + i * 21) + ' 56V48Q' + (32 + i * 21) + ' 40 ' + (39 + i * 21) + ' 48V56Z', '#ffe9ad', d, 1.6) + path('M' + (26 + i * 21) + ' 48Q' + (28 + i * 21) + ' 52 ' + (25.5 + i * 21) + ' 56', 'none', c, 2);
      return s + path('M19 60H131', 'none', '#d9b357', 1.6);
    },
    black: function (c, d, l) { // toa than
      return path('M28 40Q34 28 44 34Q50 24 62 32Q70 22 82 31Q92 23 100 33Q112 27 122 40Z', '#15110f', '#000', 1) + circ(52, 33, 3, '#4a423c') + circ(84, 31, 3, '#4a423c') + circ(104, 35, 2.5, '#4a423c') +
        path('M16 39H134L128 66H22Z', c, '#0d0a08') + rect(14, 37, 122, 4.5, l, 1.5) + [34, 54, 75, 96, 116].map(function (x) { return path('M' + x + ' 42V65', 'none', l, 2.6); }).join('') + [28, 44, 65, 86, 106, 122].map(function (x) { return circ(x, 61, 1.2, '#cfc6bb'); }).join('');
    },
    white: function (c, d, l) { // toa gia súc bằng gỗ
      let s = path('M18 34Q75 23 132 34V38H18Z', '#8c8478', '#1c120c') + rect(20, 37, 110, 29, '#5b5348', 1) ;
      for (let y = 38; y < 65; y += 7) s += rect(20, y, 110, 4.6, c, 0.5, ' stroke="#8c8478" stroke-width=".7"');
      return s + [20, 46, 62, 88, 104, 126].map(function (x) { return rect(x, 37, 4, 29, l, 0, ' stroke="#6d655a" stroke-width=".8"'); }).join('') + path('M66 38L88 65M88 38L66 65', 'none', '#8c8478', 2);
    }
  };
  function loco(wheelsToo) {
    let s = '';
    s += '<g fill="#fff" opacity=".85">' + circ(104, 14, 5, '#fff') + circ(95, 10, 7, '#fff') + circ(82, 8, 6, '#fff') + circ(72, 11, 4, '#fff') + '</g>';
    s += rect(14, 64, 116, 5, '#1a1512', 1);
    s += path('M16 28H50V65H18Z', '#2b2622', '#0d0a08') + rect(13, 24, 40, 6, '#8e2b20', 2, ' stroke="#0d0a08" stroke-width="1"') + rect(23, 34, 20, 15, '#ffe9ad', 3, ' stroke="#d9b357" stroke-width="2"') + rect(20, 54, 26, 3, '#d9b357', 1);
    s += rect(49, 37, 66, 24, '#37312c', 6, ' stroke="#0d0a08" stroke-width="1.2"') + path('M54 42H110', 'none', '#7a7069', 3) + [62, 82, 100].map(function (x) { return rect(x, 36.5, 3.4, 25, '#d9b357'); }).join('');
    s += path('M92 37L90 20H104L102 37Z', '#2b2622', '#0d0a08') + rect(87, 16, 20, 5, '#d9b357', 2, ' stroke="#0d0a08" stroke-width=".8"');
    s += path('M68 37Q68 27 75 27Q82 27 82 37Z', '#d9b357', '#0d0a08', 1) + rect(114, 39, 7, 21, '#171310', 2) + circ(118, 33, 5, '#ffdf6b', '#0d0a08') + circ(118, 33, 2.2, '#fff6cc');
    s += path('M120 62L140 76H116Z', '#8e2b20', '#0d0a08') + path('M122 66L127 75M127 65L135 76', 'none', '#d9b357', 1.2);
    if (wheelsToo !== false) s += wheel(34, 70, 12, '#a83427') + wheel(64, 72, 10, '#a83427') + wheel(88, 72, 10, '#a83427') + wheel(112, 74, 7.5, '#a83427') + '<path d="M34 72H88" stroke="#d9b357" stroke-width="2.6" stroke-linecap="round"/>';
    return s;
  }
  function badge(x, y, color, sym) {
    return circ(x, y, 11, '#fff8e6', color, 3) + '<text x="' + x + '" y="' + (y + 4.6) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + (color === '#f4f0e6' ? '#55504a' : color) + '">' + sym + '</text>';
  }
  let uid = 0;
  function landscape(c) {
    const id = 'tc' + (++uid);
    const base = c === 'loco' ? '#c9a14a' : T.HEX[c];
    const ink = c === 'white' ? '#8b8478' : c === 'black' ? '#2b2724' : mix(base, -0.25);
    let s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="' + (c === 'loco' ? 1 : 0) + '" y2="1">' +
      (c === 'loco' ? '<stop offset="0" stop-color="#e8786b"/><stop offset=".25" stop-color="#f3c04a"/><stop offset=".5" stop-color="#8fc476"/><stop offset=".75" stop-color="#6fb0e0"/><stop offset="1" stop-color="#b98ad0"/>'
        : '<stop offset="0" stop-color="' + (c === 'white' ? '#cfd9dd' : mix(base, 0.55)) + '"/><stop offset="1" stop-color="' + (c === 'white' ? '#f3efe2' : mix(base, 0.82)) + '"/>') + '</linearGradient></defs>';
    s += rect(0, 0, 150, 96, 'url(#' + id + ')', 9);
    // phong cảnh khắc hoạ: đồi, tháp nhà thờ, đường ray
    s += '<g opacity=".28" fill="' + ink + '"><path d="M0 70Q28 44 56 62Q80 40 112 60Q134 50 150 58V82H0Z"/><path d="M122 58V36L126 26L130 36V58ZM14 62V48H20L23 42L26 48H32V62Z"/></g>';
    s += rect(0, 81, 150, 15, mix(base, c === 'black' ? 0.35 : -0.15), 0, ' opacity=".55"') + path('M4 82H146M4 86H146', 'none', '#3a2b20', 1.4);
    for (let x = 8; x < 144; x += 9) s += path('M' + x + ' 80.5L' + (x - 2) + ' 87.5', 'none', '#3a2b20', 2);
    if (c === 'loco') s += loco(true);
    else s += WAGON[c](T.HEX[c], c === 'black' ? '#171412' : mix(base, -0.38), mix(base, c === 'black' ? 0.3 : 0.38)) + wheels;
    s += badge(15, 15, c === 'loco' ? '#8e2b20' : T.HEX[c], T.SYM[c]) + badge(135, 82, c === 'loco' ? '#8e2b20' : T.HEX[c], T.SYM[c]);
    s += '<rect x="2.5" y="2.5" width="145" height="91" rx="7" fill="none" stroke="' + (c === 'loco' ? '#8a641c' : ink) + '" stroke-width="4"/><rect x="6.5" y="6.5" width="137" height="83" rx="4" fill="none" stroke="#fff6dc" stroke-width="1"/>';
    return s;
  }
  // thẻ toa: nằm ngang (chợ bài) hoặc dựng đứng (bài cầm trên tay)
  A.card = function (c, portrait) {
    const label = 'Thẻ toa ' + T.COLOR_NAME[c];
    return portrait
      ? '<svg class="tc" viewBox="0 0 96 150" role="img" aria-label="' + label + '"><g transform="translate(96 0) rotate(90)">' + landscape(c) + '</g></svg>'
      : '<svg class="tc" viewBox="0 0 150 96" role="img" aria-label="' + label + '">' + landscape(c) + '</svg>';
  };
  function backArt() {
    const id = 'bk' + (++uid);
    let s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d5247"/><stop offset="1" stop-color="#122a23"/></linearGradient></defs>' + rect(0, 0, 150, 96, 'url(#' + id + ')', 9);
    for (let x = -80; x < 160; x += 13) s += '<path d="M' + x + ' 96L' + (x + 96) + ' 0" stroke="#d9b357" stroke-width=".5" opacity=".28"/>';
    s += '<rect x="4" y="4" width="142" height="88" rx="6" fill="none" stroke="#d9b357" stroke-width="2"/><rect x="8" y="8" width="134" height="80" rx="4" fill="none" stroke="#d9b357" stroke-width=".7"/>';
    // đầu máy nhìn chính diện
    s += circ(75, 48, 31, '#122a23', '#d9b357', 2) + rect(69, 20, 12, 12, '#d9b357', 1) + rect(66, 18, 18, 4, '#f1d488', 1) + circ(75, 46, 18, '#2b2622', '#d9b357', 3) + circ(75, 46, 11, '#171310', '#8a7330', 1) + circ(75, 37, 4.5, '#ffdf6b', '#3a2b10') +
      path('M55 62H95L103 76H47Z', '#8e2b20', '#d9b357', 1.4) + path('M63 62L57 76M75 62V76M87 62L93 76', 'none', '#d9b357', 1.3) + circ(58, 58, 3, '#d9b357') + circ(92, 58, 3, '#d9b357');
    return s;
  }
  A.back = function (portrait) {
    return portrait ? '<svg class="tc" viewBox="0 0 96 150" aria-hidden="true"><g transform="translate(96 0) rotate(90)">' + backArt() + '</g></svg>' : '<svg class="tc" viewBox="0 0 150 96" aria-hidden="true">' + backArt() + '</svg>';
  };
  A.ticketBack = function () {
    return '<svg class="tc" viewBox="0 0 150 96" aria-hidden="true">' + rect(0, 0, 150, 96, '#e9d6a8', 9) + '<rect x="4" y="4" width="142" height="88" rx="6" fill="none" stroke="#8e2b20" stroke-width="2.4" stroke-dasharray="7 3"/>' +
      circ(4, 48, 9, '#3a2b20') + circ(146, 48, 9, '#3a2b20') + '<g transform="translate(36 22) scale(.52)">' + loco(true) + '</g><text x="75" y="80" text-anchor="middle" font-size="17" font-weight="800" letter-spacing="2" fill="#8e2b20" font-family="Playfair Display,serif">VÉ ĐÍCH</text></svg>';
  };
  // vé đích có bản đồ thu nhỏ
  A.ticket = function (t) {
    const a = T.CITIES[t.a], b = T.CITIES[t.b];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.min(140, Math.hypot(b.x - a.x, b.y - a.y) * 0.18);
    return '<span class="tk' + (t.long ? ' long' : '') + '"><span class="tk-h">' + a.name + '<i>➝</i>' + b.name + '</span>' +
      '<svg viewBox="0 0 1600 1100" aria-hidden="true"><image href="../../assets/art/eu.jpg" width="1600" height="1100"/><path d="M' + a.x + ' ' + a.y + 'Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y + '" fill="none" stroke="#c11f18" stroke-width="20" stroke-dasharray="40 26" stroke-linecap="round"/>' +
      [a, b].map(function (c) { return '<circle cx="' + c.x + '" cy="' + c.y + '" r="42" fill="#c11f18" stroke="#fff6dc" stroke-width="16"/>'; }).join('') + '</svg>' +
      '<span class="tk-p">' + t.pts + '<small>điểm</small></span></span>';
  };

  /* ---------- quân trên bản đồ (toạ độ 1600x1100) ---------- */
  // toa tàu nhựa nhìn hơi chếch: bóng đổ, thân dày, mái
  A.carPiece = function (x, y, ang, len, c) {
    const w = len - 3, h = 19, r = 'rotate(' + ang.toFixed(1) + ')';
    const body = function (dx, dy, fill, extra) { return '<g transform="translate(' + dx + ' ' + dy + ') ' + r + '"><rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" rx="5" fill="' + fill + '"' + (extra || '') + '/></g>'; };
    let top = '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" rx="5" fill="' + c.c + '" stroke="' + c.d + '" stroke-width="1.6"/>' +
      '<rect x="' + (-w / 2 + 3) + '" y="' + (-h / 2 + 3) + '" width="' + (w - 6) + '" height="' + (h / 2 - 2) + '" rx="3" fill="' + c.l + '"/>' +
      '<path d="M' + (-w / 2 + 4) + ' 0H' + (w / 2 - 4) + '" stroke="' + c.d + '" stroke-width="1.4"/>';
    const n = Math.max(2, Math.floor(w / 12));
    for (let i = 1; i < n; i++) top += '<path d="M' + (-w / 2 + i * w / n).toFixed(1) + ' ' + (-h / 2 + 2) + 'V' + (h / 2 - 2) + '" stroke="' + c.d + '" stroke-width="1" opacity=".6"/>';
    return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + body(5, 10, '#000', ' opacity=".32"') + body(0, 5, c.d) + body(0, 3, c.d) + '<g transform="translate(0 -2) ' + r + '">' + top + '</g></g>';
  };
  // đầu máy 3D chạy dọc tuyến (mũi hướng về trục +x)
  A.locoPiece = function (c) {
    const part = function (dy, fill, stroke) { return '<g transform="translate(0 ' + dy + ')"><g class="rot"><path d="M-30 -13H-10V-9H18Q30 -9 32 0Q30 9 18 9H-10V13H-30Z" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.6"' : '') + '/></g></g>'; };
    return '<g class="rot-s" opacity=".35" transform="translate(6 12)">' + part(0, '#000') + '</g>' + part(6, c.d) + part(3, c.d) + '<g transform="translate(0 -2)"><g class="rot"><path d="M-30 -13H-10V-9H18Q30 -9 32 0Q30 9 18 9H-10V13H-30Z" fill="' + c.c + '" stroke="' + c.d + '" stroke-width="1.6"/><rect x="-27" y="-10" width="14" height="20" rx="3" fill="' + c.l + '"/><rect x="-10" y="-6" width="30" height="5" rx="2.5" fill="' + c.l + '"/><circle cx="17" cy="0" r="6" fill="#221c18" stroke="#d9b357" stroke-width="2"/><circle cx="2" cy="0" r="4.4" fill="#d9b357"/><circle cx="29" cy="0" r="3" fill="#ffe27a"/></g></g>';
  };
  // nhà ga nhỏ có tháp đồng hồ
  A.stationPiece = function (c) {
    return '<g class="stn"><ellipse cx="6" cy="9" rx="23" ry="9" fill="#000" opacity=".35"/>' +
      '<path d="M-17 6V-13L0 -27L17 -13V6Z" fill="' + c.c + '" stroke="' + c.d + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M17 6L22 2V-16L17 -13Z" fill="' + c.d + '"/><path d="M0 -27L5 -31L22 -16L17 -13Z" fill="' + c.d + '"/>' +
      '<path d="M-19 -12L0 -28L19 -12" fill="none" stroke="#fff6dc" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-13" r="5.2" fill="#fff8e6" stroke="' + c.d + '" stroke-width="1.4"/><path d="M0 -16V-13H2.4" stroke="#221c18" stroke-width="1.2" fill="none"/>' +
      '<path d="M-6 6V-1Q0 -7 6 -1V6Z" fill="#fff0c4" stroke="' + c.d + '" stroke-width="1.4"/></g>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
