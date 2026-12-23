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
    const fg = color === '#f2ead6' || color === '#f4f0e6' ? '#584e43' : color;
    return circ(x, y, 12.2, '#2a1a0e', '#d9b15c', 1.2) + circ(x, y, 10.2, '#f8edd2', color, 2.6) +
      '<text x="' + x + '" y="' + (y + 4.4) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + fg + '">' + sym + '</text>';
  }
  // hoa văn góc kiểu Belle Époque (4 góc đối xứng trên khung thẻ toa tàu cổ)
  const cornerScroll = '<path d="M9 24C9 14 14 9 24 9M9 19C12 19 14 17 14 14C14 12 16 9 19 9M12.5 12.5m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0" fill="none" stroke="#f7e8c4" stroke-width="1.35" stroke-linecap="round"/>';
  const corners4 = '<g opacity=".82">' + cornerScroll +
    '<g transform="translate(150 0) scale(-1 1)">' + cornerScroll + '</g>' +
    '<g transform="translate(0 96) scale(1 -1)">' + cornerScroll + '</g>' +
    '<g transform="translate(150 96) scale(-1 -1)">' + cornerScroll + '</g></g>';
  let uid = 0;
  function landscape(c) {
    const id = 'tc' + (++uid), vid = 'tv' + (++uid);
    const base = c === 'loco' ? '#b8832d' : T.HEX[c];
    const ink = c === 'white' ? '#7b7060' : c === 'black' ? '#241e1a' : mix(base, -0.34);
    const frameCol = c === 'loco' ? '#8c5a18' : c === 'white' ? '#8f836e' : mix(base, -0.18);
    let s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="' + (c === 'loco' ? 1 : 0) + '" y2="1">' +
      (c === 'loco' ? '<stop offset="0" stop-color="#c95644"/><stop offset=".24" stop-color="#e3a83d"/><stop offset=".5" stop-color="#6ca368"/><stop offset=".76" stop-color="#4e86b2"/><stop offset="1" stop-color="#9b6699"/>'
        : '<stop offset="0" stop-color="' + (c === 'white' ? '#dfd5bf' : mix(base, 0.48)) + '"/><stop offset=".58" stop-color="' + (c === 'white' ? '#f5ebd4' : mix(base, 0.78)) + '"/><stop offset="1" stop-color="#f3e5c5"/>') + '</linearGradient>' +
      '<radialGradient id="' + vid + '" cx="50%" cy="46%" r="62%"><stop offset="52%" stop-color="#fff4d6" stop-opacity=".18"/><stop offset="100%" stop-color="#2e1a0c" stop-opacity=".34"/></radialGradient></defs>';
    // viền giấy kem dày kiểu bìa bài cổ + khung màu in thạch bản
    s += rect(0, 0, 150, 96, '#f6ead0', 9) + rect(3.2, 3.2, 143.6, 89.6, frameCol, 6.8) + rect(6.6, 6.6, 136.8, 82.8, 'url(#' + id + ')', 4.5);
    // tia nắng kiểu áp phích đường sắt cổ cho Đầu máy; dãy núi + cầu vòm đá châu Âu cho toa thường
    if (c === 'loco') {
      s += '<g opacity=".26" stroke="#fff5d4" stroke-width="5">' + [18, 36, 54, 72, 90, 108, 126, 144, 162].map(function (a) {
        const rad = a * Math.PI / 180;
        return '<path d="M75 56L' + (75 + Math.cos(rad) * 90).toFixed(1) + ' ' + (56 - Math.sin(rad) * 75).toFixed(1) + '"/>';
      }).join('') + '</g>';
    } else {
      // mây khắc mảnh & cầu vòm đá, đồi núi cổ
      s += '<g opacity=".24" fill="' + ink + '"><path d="M6.6 69Q30 43 58 60Q84 38 114 58Q134 48 143.4 56V82H6.6Z"/>' +
        '<path d="M120 57V36L124 27L128 36V57ZM16 61V49H22L25 43L28 49H34V61Z"/>' +
        '<path d="M36 74V62H92V74H85V67A4 4 0 0 0 77 67V74H68V67A4 4 0 0 0 60 67V74H51V67A4 4 0 0 0 43 67V74Z" opacity=".6"/></g>';
    }
    // nền đường sắt tà vẹt gỗ cổ + bóng giấy cũ
    s += rect(6.6, 77, 136.8, 12.4, mix(base, c === 'black' ? 0.22 : -0.28), 0, ' opacity=".52"') + path('M7 78.5H143M7 82.5H143', 'none', '#2b1b10', 1.4);
    for (let x = 10; x < 142; x += 8.5) s += path('M' + x + ' 77.2L' + (x - 2.2) + ' 84', 'none', '#2b1b10', 1.9);
    s += rect(6.6, 6.6, 136.8, 82.8, 'url(#' + vid + ')', 4.5);
    if (c === 'loco') s += loco(true);
    else s += WAGON[c](T.HEX[c], c === 'black' ? '#171412' : mix(base, -0.38), mix(base, c === 'black' ? 0.3 : 0.36)) + wheels;
    // khung chỉ kép vàng kem & hoa văn 4 góc kiểu Belle Époque
    s += '<rect x="6.8" y="6.8" width="136.4" height="82.4" rx="4.2" fill="none" stroke="#f7e8c4" stroke-width="1.15"/>' +
      '<rect x="9.2" y="9.2" width="131.6" height="77.6" rx="2.8" fill="none" stroke="#f7e8c4" stroke-width=".55" stroke-dasharray="3 2" opacity=".7"/>' +
      corners4;
    s += badge(16.5, 16.5, c === 'loco' ? '#8e2b20' : T.HEX[c], T.SYM[c]) + badge(133.5, 79.5, c === 'loco' ? '#8e2b20' : T.HEX[c], T.SYM[c]);
    s += '<rect x=".75" y=".75" width="148.5" height="94.5" rx="8.4" fill="none" stroke="#3b2615" stroke-width="1.3"/>';
    return s;
  }
  // thẻ toa: nằm ngang (chợ bài) hoặc dựng đứng (bài cầm trên tay)
  A.card = function (c, portrait) {
    const label = tr('Thẻ toa ') + T.COLOR_NAME[c];
    return portrait
      ? '<svg class="tc" viewBox="0 0 96 150" role="img" aria-label="' + label + '"><g transform="translate(96 0) rotate(90)">' + landscape(c) + '</g></svg>'
      : '<svg class="tc" viewBox="0 0 150 96" role="img" aria-label="' + label + '">' + landscape(c) + '</svg>';
  };
  function backArt() {
    const id = 'bk' + (++uid);
    let s = '<defs><radialGradient id="' + id + '" cx="50%" cy="48%" r="65%"><stop offset="0" stop-color="#274a3e"/><stop offset="1" stop-color="#0f231d"/></radialGradient></defs>' +
      rect(0, 0, 150, 96, '#f4e5c3', 9) + rect(3.2, 3.2, 143.6, 89.6, 'url(#' + id + ')', 6.5);
    // lưới chéo guilloché tinh xảo hai chiều kiểu lưng bài châu Âu 1900s
    s += '<g stroke="#d9b357" stroke-width=".45" opacity=".24">';
    for (let x = -80; x < 165; x += 12) s += '<path d="M' + x + ' 92L' + (x + 88) + ' 4M' + (x + 88) + ' 92L' + x + ' 4"/>';
    s += '</g>';
    s += '<rect x="5.5" y="5.5" width="139" height="85" rx="5" fill="none" stroke="#d9b357" stroke-width="1.6"/>' +
      '<rect x="8.5" y="8.5" width="133" height="79" rx="3.4" fill="none" stroke="#d9b357" stroke-width=".65" stroke-dasharray="2.5 2"/>' + corners4;
    // huy hiệu mạ vàng giữa lưng bài với đầu máy nhìn chính diện
    s += circ(75, 48, 33, '#10241d', '#d9b357', 2.2) + circ(75, 48, 29.2, 'none', '#f2d88f', 0.75) +
      rect(69, 20, 12, 12, '#d9b357', 1) + rect(66, 18, 18, 4, '#f1d488', 1) + circ(75, 46, 17.5, '#2b241e', '#d9b357', 2.8) + circ(75, 46, 10.8, '#17120e', '#8a7330', 1) + circ(75, 37.5, 4.3, '#ffdf6b', '#3a2b10') +
      path('M56 61H94L101 74H49Z', '#8e2b20', '#d9b357', 1.3) + path('M64 61L58 74M75 61V74M86 61L92 74', 'none', '#d9b357', 1.2) + circ(58, 57.5, 2.8, '#d9b357') + circ(92, 57.5, 2.8, '#d9b357') +
      '<rect x=".75" y=".75" width="148.5" height="94.5" rx="8.4" fill="none" stroke="#3b2615" stroke-width="1.3"/>';
    return s;
  }
  A.back = function (portrait) {
    return portrait ? '<svg class="tc" viewBox="0 0 96 150" aria-hidden="true"><g transform="translate(96 0) rotate(90)">' + backArt() + '</g></svg>' : '<svg class="tc" viewBox="0 0 150 96" aria-hidden="true">' + backArt() + '</svg>';
  };
  A.ticketBack = function () {
    const id = 'tb' + (++uid);
    return '<svg class="tc" viewBox="0 0 150 96" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfa03a"/><stop offset=".5" stop-color="#c67d22"/><stop offset="1" stop-color="#9e5814"/></linearGradient></defs>' +
      rect(0, 0, 150, 96, '#f6e8c8', 9) + rect(3.4, 3.4, 143.2, 89.2, 'url(#' + id + ')', 6.5) +
      '<rect x="6.5" y="6.5" width="137" height="83" rx="4.5" fill="none" stroke="#fceec9" stroke-width="1.6"/>' +
      '<rect x="9.5" y="9.5" width="131" height="77" rx="3" fill="none" stroke="#612c0b" stroke-width="1" stroke-dasharray="5 3"/>' +
      corners4 +
      circ(4, 48, 8.5, '#3b2413', '#f6e8c8', 1.2) + circ(146, 48, 8.5, '#3b2413', '#f6e8c8', 1.2) +
      '<ellipse cx="75" cy="40" rx="42" ry="22" fill="#f7e7c1" fill-opacity=".22" stroke="#fceec9" stroke-width="1"/>' +
      '<g transform="translate(39 14) scale(.48)">' + loco(true) + '</g>' +
      rect(28, 63, 94, 19, '#5e230d', 3, ' stroke="#f5dfa8" stroke-width="1"') +
      '<text x="75" y="77" text-anchor="middle" font-size="14.5" font-weight="800" letter-spacing="2.2" fill="#fdf1cf" font-family="Rokkitt,Playfair Display,serif">' + tr('VÉ ĐÍCH') + '</text>' +
      '<rect x=".75" y=".75" width="148.5" height="94.5" rx="8.4" fill="none" stroke="#3b2615" stroke-width="1.3"/></svg>';
  };
  // vé đích cổ điển: thanh tên thành phố tối viền vàng, bản đồ cổ ở giữa, con dấu tròn điểm góc phải dưới
  A.ticket = function (t) {
    const a = T.CITIES[t.a], b = T.CITIES[t.b];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.min(140, Math.hypot(b.x - a.x, b.y - a.y) * 0.18);
    return '<span class="tk' + (t.long ? ' long' : '') + '"><span class="tk-h">' + a.name + '<i>—</i>' + b.name + '</span>' +
      '<span class="tk-m"><svg viewBox="0 0 1600 1100" aria-hidden="true"><image href="../../assets/art/eu.jpg" width="1600" height="1100"/><path d="M' + a.x + ' ' + a.y + 'Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y + '" fill="none" stroke="#9e1e17" stroke-width="24" stroke-dasharray="44 26" stroke-linecap="round"/>' +
      [a, b].map(function (c) { return '<circle cx="' + c.x + '" cy="' + c.y + '" r="46" fill="#9e1e17" stroke="#f8ecd0" stroke-width="18"/><circle cx="' + c.x + '" cy="' + c.y + '" r="16" fill="#f8ecd0"/>'; }).join('') + '</svg>' +
      '<span class="tk-p" title="' + t.pts + ' ' + tr('điểm') + '">' + t.pts + '</span></span></span>';
  };
  // chi tiết bản đồ hàng hải/đường sắt cổ 1900s: đường kinh vĩ tuyến mờ, la bàn hoa gió 16 hướng, tàu hơi nước & bảng điểm cổ trên vùng biển trống
  A.mapDecor = function () {
    // lưới kinh vĩ tuyến & tia la bàn rất mảnh
    let grid = '<g stroke="#3d2814" stroke-opacity=".14" fill="none" stroke-width="1.1">';
    [220, 460, 700, 940].forEach(function (y) { grid += '<path d="M0 ' + y + 'Q800 ' + (y - 34) + ' 1600 ' + y + '"/>'; });
    [260, 560, 860, 1160, 1440].forEach(function (x) { grid += '<path d="M' + x + ' 0Q' + (x + (x - 800) * 0.08).toFixed(1) + ' 550 ' + (x + (x - 800) * 0.16).toFixed(1) + ' 1100"/>'; });
    // các đường định hướng phóng ra từ la bàn ở Đại Tây Dương (114, 628)
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      grid += '<path d="M114 628L' + (114 + Math.cos(a) * 420).toFixed(1) + ' ' + (628 + Math.sin(a) * 420).toFixed(1) + '" stroke-dasharray="6 8" stroke-opacity=".1"/>';
    }
    grid += '</g>';
    // la bàn hoa gió cổ đặt trên Đại Tây Dương trống (114, 628)
    let rose = '<g transform="translate(114 628)" opacity=".68">' +
      '<circle r="68" fill="#f2e4c2" fill-opacity=".22" stroke="#3c2614" stroke-width="2"/><circle r="61" fill="none" stroke="#3c2614" stroke-width="1" stroke-dasharray="4 3"/>' +
      '<circle r="48" fill="none" stroke="#5c3e1e" stroke-width=".9"/>';
    // 8 cánh phụ
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * Math.PI / 180;
      const x1 = Math.cos(a) * 44, y1 = Math.sin(a) * 44;
      rose += '<path d="M0 0L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" stroke="#5c3e1e" stroke-width="1.2"/>';
    }
    // 4 cánh chéo + 4 cánh chính hai màu sáng/tối
    [[45, 42], [135, 42], [225, 42], [315, 42], [0, 62], [90, 62], [180, 62], [270, 62]].forEach(function (p) {
      const rad = p[0] * Math.PI / 180, L = p[1], w = L > 50 ? 11 : 7;
      const tx = Math.cos(rad) * L, ty = Math.sin(rad) * L;
      const lx = Math.cos(rad - Math.PI / 2) * w, ly = Math.sin(rad - Math.PI / 2) * w;
      const rx = -lx, ry = -ly;
      rose += '<path d="M0 0L' + lx.toFixed(1) + ' ' + ly.toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1) + 'Z" fill="#432a15"/>' +
        '<path d="M0 0L' + rx.toFixed(1) + ' ' + ry.toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1) + 'Z" fill="#e8d29e" stroke="#432a15" stroke-width=".8"/>';
    });
    rose += '<circle r="9" fill="#c99b44" stroke="#3c2614" stroke-width="1.5"/><circle r="3.5" fill="#f7e9c4"/>' +
      '<g font-family="EB Garamond,Georgia,serif" font-weight="700" font-size="16" fill="#2f1c0d" text-anchor="middle">' +
      '<text y="-74">N</text><text y="86">S</text><text x="80" y="5">E</text><text x="-80" y="5">W</text></g></g>';
    // bảng quy đổi điểm ở góc trên trái: hai cột, chữ to để đọc được cả trên màn hình laptop. Toạ độ tính sẵn, không dùng transform/opacity
    let plaque = '<rect x="22" y="22" width="262" height="140" rx="7" fill="#f2e4c1" fill-opacity=".9" stroke="#4f3318" stroke-width="2.4"/>' +
      '<rect x="28" y="28" width="250" height="128" rx="4" fill="none" stroke="#8c6732" stroke-width="1.2"/><path d="M153 38V146" stroke="#8c6732" stroke-width="1.2"/>';
    [[1, 1], [2, 2], [3, 4], [4, 7], [6, 15], [8, 21]].forEach(function (r, i) {
      const x = i < 3 ? 40 : 163, y = 52 + (i % 3) * 38, w = 9;
      for (let k = 0; k < r[0]; k++) plaque += '<rect x="' + (x + (k % 4) * (w + 2)) + '" y="' + (y - (r[0] > 4 ? 9 : 4) + (k > 3 ? 11 : 0)) + '" width="' + w + '" height="8" rx="1.5" fill="#6d4722"/>';
      plaque += '<text x="' + (i < 3 ? 144 : 270) + '" y="' + (y + 9) + '" text-anchor="end" font-family="Rokkitt,Georgia,serif" font-weight="800" font-size="29" fill="#2f1c0d">' + r[1] + '</text>';
    });
    // vài bóng tàu hơi nước cổ nhỏ ngoài khơi
    const ship = function (x, y, s) {
      return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="#3c2817" opacity=".42">' +
        '<path d="M-18 4H18L13 10H-14Z"/><rect x="-8" y="-3" width="14" height="7" rx="1"/>' +
        '<rect x="-5" y="-10" width="3.5" height="7"/><rect x="1" y="-9" width="3.5" height="6"/>' +
        '<path d="M-3 -12Q2 -17 9 -15Q15 -14 20 -18" fill="none" stroke="#3c2817" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M-24 12Q-12 9 0 12Q12 15 24 12" fill="none" stroke="#3c2817" stroke-width="1.1"/></g>';
    };
    // phần trang trí gói thành một ảnh: Chrome chỉ phải giữ một mảnh thay vì từng nét (xem "Bẫy đã gặp" trong CLAUDE.md)
    const pic = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100" viewBox="0 0 1600 1100">' + grid + rose + ship(195, 425, 0.95) + ship(552, 956, 0.8) + ship(248, 1020, 0.78) + '</svg>';
    return '<g id="mapDecor" pointer-events="none"><image href="data:image/svg+xml,' + encodeURIComponent(pic) + '" width="1600" height="1100"/>' + plaque + '</g>';
  };

  /* ---------- quân trên bản đồ (toạ độ 1600x1100) ---------- */
  // Khối nổi: chân là hình chữ nhật xoay theo tuyến, dựng thẳng đứng lên trên màn hình (cùng kiểu với chốt thành phố).
  // Ánh sáng từ góc trên bên trái nên mặt quay sang trái sáng hơn mặt quay sang phải.
  const mixHex = function (a, b, t) {
    const f = function (h, i) { return parseInt(h.substr(1 + i * 2, 2), 16); };
    return '#' + [0, 1, 2].map(function (i) { return Math.round(f(a, i) + (f(b, i) - f(a, i)) * t).toString(16).padStart(2, '0'); }).join('');
  };
  const n1 = function (v) { return v.toFixed(1); };
  function frame(x, y, ang) {
    const t = ang * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t);
    // (dọc, ngang, cao) -> điểm trên bản đồ
    const at = function (a, b, z) { return n1(x + ux * a - uy * b) + ' ' + n1(y + uy * a + ux * b - z); };
    const quad = function (q) { return 'M' + q.join('L') + 'Z'; };
    return {
      at: at, ux: ux, uy: uy, quad: quad,
      // hộp từ a0 tới a1 theo chiều dọc, rộng w, cao từ z0 tới z1; win: vẽ thêm ô cửa sổ sáng đèn ở mặt hông
      box: function (a0, a1, w, z0, z1, top, dark, line, win) {
        const h = w / 2, faces = [[[a0, h], [a1, h], -uy, ux], [[a1, -h], [a0, -h], uy, -ux], [[a1, h], [a1, -h], ux, uy], [[a0, -h], [a0, h], -ux, -uy]];
        let o = '', lit = '';
        faces.forEach(function (f, k) {
          if (f[3] <= 0.03) return; // mặt khuất phía sau
          const p = f[0], q = f[1];
          o += '<path d="' + quad([at(p[0], p[1], z0), at(q[0], q[1], z0), at(q[0], q[1], z1), at(p[0], p[1], z1)]) + '" fill="' + mixHex(dark, top, 0.34 - f[2] * 0.3) + '" stroke="' + line + '" stroke-width="1.1" stroke-linejoin="round"/>';
          if (win && k < 2 && f[3] > 0.3) {
            const m = Math.max(2, Math.round((a1 - a0) / 9)), lo = z0 + (z1 - z0) * 0.42, hi = z0 + (z1 - z0) * 0.8;
            for (let i = 0; i < m; i++) { const u = (i + 0.24) / m, v = (i + 0.76) / m, A = p[0] + (q[0] - p[0]) * u, B = p[0] + (q[0] - p[0]) * v; lit += quad([at(A, p[1], lo), at(B, p[1], lo), at(B, p[1], hi), at(A, p[1], hi)]); }
          }
        });
        o += '<path d="' + quad([at(a0, -h, z1), at(a1, -h, z1), at(a1, h, z1), at(a0, h, z1)]) + '" fill="' + top + '" stroke="' + line + '" stroke-width="1.2" stroke-linejoin="round"/>';
        return o + (lit ? '<path d="' + lit + '" fill="#ffe9a8"/>' : '');
      },
      // vệt sáng chạy dọc trên nóc
      gleam: function (a0, a1, b, z, color, w) { return '<path d="M' + at(a0, b, z) + 'L' + at(a1, b, z) + '" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>'; },
      // ống đứng: r bán kính chân, R bán kính miệng
      pipe: function (a, z0, z1, r, R, body, rim) {
        const c = at(a, 0, 0).split(' '), X = +c[0], Y = +c[1];
        return '<path d="M' + n1(X - r) + ' ' + n1(Y - z0) + 'L' + n1(X - r * 0.9) + ' ' + n1(Y - z1 + 3) + 'L' + n1(X - R) + ' ' + n1(Y - z1) + 'H' + n1(X + R) + 'L' + n1(X + r * 0.9) + ' ' + n1(Y - z1 + 3) + 'L' + n1(X + r) + ' ' + n1(Y - z0) + 'A' + n1(r) + ' ' + n1(r * 0.55) + ' 0 0 1 ' + n1(X - r) + ' ' + n1(Y - z0) + 'Z" fill="' + body + '" stroke="#140d09" stroke-width=".9"/>' +
          '<ellipse cx="' + n1(X) + '" cy="' + n1(Y - z1) + '" rx="' + n1(R) + '" ry="' + n1(R * 0.55) + '" fill="#0d0806" stroke="' + rim + '" stroke-width="1.3"/>';
      }
    };
  }
  const shadowOf = function (x, y, ang, l, w) { const f = frame(x + 5, y + 7, ang), a = l + 1.5, h = w / 2 + 1.5; return '<path d="' + f.quad([f.at(-a, -h, 0), f.at(a, -h, 0), f.at(a, h, 0), f.at(-a, h, 0)]) + '" fill="#000" fill-opacity=".36"/>'; };
  // hình chữ nhật bo góc đã xoay sẵn: (cx, cy) là tâm xoay, còn lại như <rect>. Bản đồ có cả nghìn ô nên không dùng transform hay
  // opacity cho từng ô: mỗi cái là một mảnh trình duyệt phải sắp lại ở mọi khung hình có thứ gì đó chuyển động
  A.rrect = function (cx, cy, ang, x, y, w, h, r) {
    const f = frame(cx, cy, ang), p = function (a, b) { return f.at(a, b, 0); }, X = x + w, Y = y + h, c = 'A' + r + ' ' + r + ' 0 0 1 ';
    return 'M' + p(x + r, y) + 'L' + p(X - r, y) + c + p(X, y + r) + 'L' + p(X, Y - r) + c + p(X - r, Y) + 'L' + p(x + r, Y) + c + p(x, Y - r) + 'L' + p(x, y + r) + c + p(x + r, y) + 'Z';
  };
  const hook = function (f, l) { return '<path d="M' + f.at(-l - 3, 0, 1.5) + 'L' + f.at(l + 3, 0, 1.5) + '" stroke="#15100c" stroke-width="4"/>'; };
  // toa khách: thân có cửa sổ sáng đèn, mái sáng màu, ống khói lò sưởi nhỏ trên nóc
  A.carPiece = function (x, y, ang, len, c) {
    const f = frame(x, y, ang), l = (len - 1) / 2, w = 15, line = mixHex(c.d, '#000000', 0.45);
    return shadowOf(x, y, ang, l, w) + hook(f, l) + f.box(-l, l, w - 1, 0, 3, mixHex(c.d, '#000000', 0.5), '#0f0a07', '#0f0a07') + f.box(-l + 1, l - 1, w, 3, 13, c.c, c.d, line, true) +
      f.box(-l + 3, l - 3, w * 0.56, 13, 15.5, mixHex(c.c, c.l, 0.75), c.c, line) + f.gleam(-l + 5, l - 5, -w * 0.14, 15.5, '#fff', 1.6) + f.pipe(l * 0.42, 15, 23.5, 2.2, 3, '#3a312b', '#e2b04a');
  };
  // đầu máy hơi nước, mũi hướng theo ang: buồng lái phía sau, nồi hơi phía trước, ống khói lớn
  A.locoPiece = function (x, y, ang, len, c) {
    const f = frame(x, y, ang), l = Math.max(17, (len + 1) / 2), w = 15.5, line = mixHex(c.d, '#000000', 0.45), dk = mixHex(c.d, '#000000', 0.5), mid = -l * 0.24;
    const cab = f.box(-l, mid, w, 3, 19, c.c, c.d, line, true) + f.box(-l - 1, mid + 1.5, w + 2.4, 19, 21.5, mixHex(c.c, c.l, 0.75), c.c, line);
    const boiler = f.box(mid, l - 2, w * 0.7, 3, 13.5, c.c, c.d, line) + f.gleam(mid + 3, l - 5, -w * 0.13, 13.5, c.l, 4) + f.gleam(mid + 3, l - 5, -w * 0.18, 13.5, '#fff', 1.2) +
      f.pipe(mid + (l - mid) * 0.3, 13, 17, 2.6, 2.6, '#c79a3a', '#ffe9a8');
    const stack = f.pipe(l * 0.6, 13, 30, 3.4, 6.2, '#2a221d', '#f0c24a'), lamp = f.uy > -0.35 ? '<path d="M' + f.at(l - 1.4, 0, 9.5) + 'h.1" stroke="#ffe27a" stroke-width="5" stroke-linecap="round"/>' : '';
    // phần nào ở phía sau (cao hơn trên màn hình) thì vẽ trước
    return shadowOf(x, y, ang, l, w) + hook(f, l) + f.box(-l, l, w, 0, 3, dk, '#0f0a07', '#0f0a07') + (f.uy < 0 ? boiler + stack + cab : cab + boiler + lamp + stack);
  };
  // miệng ống khói của đầu máy trên bản đồ, nơi khói bay ra (khói vẽ ở lớp canvas #smoke trong ui.js)
  A.stackAt = function (x, y, ang, len) { const t = ang * Math.PI / 180, a = Math.max(17, (len + 1) / 2) * 0.6; return { x: x + Math.cos(t) * a, y: y + Math.sin(t) * a - 33 }; };
  // nhà ga nhỏ có tháp đồng hồ
  A.stationPiece = function (c) {
    return '<g class="stn"><ellipse cx="6" cy="9" rx="23" ry="9" fill="#000" fill-opacity=".35"/>' +
      '<path d="M-17 6V-13L0 -27L17 -13V6Z" fill="' + c.c + '" stroke="' + c.d + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M17 6L22 2V-16L17 -13Z" fill="' + c.d + '"/><path d="M0 -27L5 -31L22 -16L17 -13Z" fill="' + c.d + '"/>' +
      '<path d="M-19 -12L0 -28L19 -12" fill="none" stroke="#fff6dc" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-13" r="5.2" fill="#fff8e6" stroke="' + c.d + '" stroke-width="1.4"/><path d="M0 -16V-13H2.4" stroke="#221c18" stroke-width="1.2" fill="none"/>' +
      '<path d="M-6 6V-1Q0 -7 6 -1V6Z" fill="#fff0c4" stroke="' + c.d + '" stroke-width="1.4"/></g>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
