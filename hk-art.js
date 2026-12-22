/* Phố Geisha: tranh khắc gỗ và cổ vật Nhật (phạm vi công cộng) cho 7 Geisha, 7 vật phẩm, mặt sau thẻ, thẻ hành động. */
(function (g) {
  const A = g.HKArt = {};
  A.NAMES = ['Mai', 'Lan', 'Cúc', 'Đào', 'Trúc', 'Tùng', 'Anh'];
  A.ITEMS = ['Quạt xếp', 'Trà', 'Thư pháp', 'Hoa', 'Sáo trúc', 'Đàn tam huyền', 'Mặt nạ'];
  A.VAL = [2, 2, 2, 3, 3, 4, 5];
  A.COL = ['#ff8a65', '#9575cd', '#ffb300', '#f06292', '#66bb6a', '#42a5f5', '#d32f4f'];
  A.DARK = ['#a8452a', '#4d3a85', '#a06a00', '#a8325c', '#2e7d32', '#1565c0', '#8a1530'];
  const INK = '#2b1d19', SKIN = '#fbf1e6';

  const ICON = [
    function (c) { // quạt xếp
      return '<path d="M32 56 L2 38 A34 34 0 0 1 62 38Z" fill="#fff7e8" stroke="#5b3a29" stroke-width="2"/><path d="M32 56 L2 38 A34 34 0 0 1 14 20Z M32 56 L28 18 A34 34 0 0 1 50 21Z" fill="' + c + '" opacity=".85"/><path d="M32 56 L14 20M32 56 L28 18M32 56 L50 21M32 56 L62 38" stroke="#5b3a29" stroke-width="1.5"/><path d="M32 56v6" stroke="#5b3a29" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="34" r="5" fill="#fff" stroke="' + c + '" stroke-width="2"/><circle cx="32" cy="34" r="2" fill="' + c + '"/>';
    },
    function (c) { // trà
      return '<path d="M22 14c-4 5 4 7 0 12M32 10c-4 5 4 7 0 12M42 14c-4 5 4 7 0 12" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".9"/><path d="M10 32H54C54 48 45 56 32 56S10 48 10 32Z" fill="' + c + '" stroke="#5b3a29" stroke-width="2"/><ellipse cx="32" cy="32" rx="22" ry="5" fill="#8fbf5a" stroke="#5b3a29" stroke-width="2"/><path d="M18 42Q32 50 46 42" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><ellipse cx="32" cy="58" rx="17" ry="3" fill="#5b3a29" opacity=".5"/>';
    },
    function (c) { // thư pháp
      return '<rect x="10" y="8" width="38" height="46" rx="3" fill="#fff7e8" stroke="#5b3a29" stroke-width="2"/><rect x="7" y="5" width="44" height="6" rx="3" fill="' + c + '" stroke="#5b3a29" stroke-width="1.5"/><rect x="7" y="51" width="44" height="6" rx="3" fill="' + c + '" stroke="#5b3a29" stroke-width="1.5"/><path d="M18 20q10-5 22 0M29 18v22q0 6-6 6M20 30q8-2 18 0M22 38q8 2 16 8" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M60 22L40 52" stroke="#7a4a24" stroke-width="3.2" stroke-linecap="round"/><path d="M40 52l-3 6 7-3Z" fill="' + INK + '"/>';
    },
    function (c) { // hoa anh đào
      let s = '';
      for (let i = 0; i < 5; i++) s += '<path d="M32 32C24 26 24 12 32 8C40 12 40 26 32 32Z" transform="rotate(' + (i * 72) + ' 32 32)" fill="' + c + '" stroke="#fff" stroke-width="1.4"/>';
      return s + '<circle cx="32" cy="32" r="5" fill="#ffe082"/><g stroke="#a8325c" stroke-width="1.4" stroke-linecap="round"><path d="M32 32l0-9M32 32l8.5-2.7M32 32l5.3 7.3M32 32l-5.3 7.3M32 32l-8.5-2.7"/></g>';
    },
    function (c) { // sáo trúc
      return '<g transform="rotate(-38 32 32)"><rect x="2" y="25" width="60" height="14" rx="7" fill="' + c + '" stroke="#245c28" stroke-width="2"/><path d="M16 25v14M30 25v14M46 25v14" stroke="#245c28" stroke-width="2"/><g fill="#1b3a1e"><circle cx="22" cy="32" r="2.2"/><circle cx="37" cy="32" r="2.2"/><circle cx="53" cy="32" r="2.2"/><ellipse cx="9" cy="32" rx="2.8" ry="2"/></g><path d="M62 32q4 8-2 14" stroke="#d32f4f" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>';
    },
    function (c) { // đàn tam huyền
      return '<g transform="rotate(35 32 32)"><rect x="29" y="2" width="6" height="34" rx="3" fill="#7a4a24" stroke="#3a2412" stroke-width="1.5"/><rect x="26" y="0" width="12" height="7" rx="2" fill="#3a2412"/><rect x="18" y="34" width="28" height="26" rx="6" fill="' + c + '" stroke="#3a2412" stroke-width="2"/><rect x="22" y="38" width="20" height="18" rx="3" fill="#fff7e8" opacity=".85"/><path d="M30 8V54M32 8V54M34 8V54" stroke="#fff" stroke-width=".9"/><rect x="26" y="49" width="12" height="3" fill="#3a2412"/></g><path d="M50 52l10-6 0 12Z" fill="#ffe082" stroke="#3a2412" stroke-width="1.5"/>';
    },
    function (c) { // mặt nạ Noh
      return '<path d="M32 4C16 4 10 16 12 30C14 46 22 60 32 60S50 46 52 30C54 16 48 4 32 4Z" fill="#f7efe3" stroke="#5b3a29" stroke-width="2"/><path d="M13 24C14 10 24 4 32 4S50 10 51 24C46 14 38 12 32 12S18 14 13 24Z" fill="' + INK + '"/><path d="M20 26q5-3 10 1M34 27q5-4 10-1" stroke="' + INK + '" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M21 32q4 3 8 0M35 32q4 3 8 0" stroke="' + INK + '" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M27 48q5 4 10 0q-5 2-10 0Z" fill="#d32f4f" stroke="#d32f4f" stroke-width="2"/><circle cx="19" cy="42" r="4" fill="' + c + '" opacity=".5"/><circle cx="45" cy="42" r="4" fill="' + c + '" opacity=".5"/><circle cx="32" cy="17" r="2" fill="' + c + '"/>';
    }
  ];
  A.icon = function (t, size) { return '<svg viewBox="0 0 64 64" width="' + (size || 64) + '" height="' + (size || 64) + '" aria-hidden="true">' + ICON[t](A.COL[t]) + '</svg>'; };

  // Huy hiệu (kiểu gia huy Nhật): một hình cho mỗi món, in trên cả lá Geisha lẫn lá vật phẩm để ghép bằng mắt.
  // k là màu nền, dùng để khoét chi tiết trong hình trắng.
  const MON = [
    function (k) { return '<path d="M32 50L6 28A34 34 0 0 1 58 28Z" fill="#fff"/><path d="M32 50L17 18M32 50L32 13M32 50L47 18" stroke="' + k + '" stroke-width="3"/><circle cx="32" cy="50" r="5" fill="#fff"/>'; },
    function (k) { return '<path d="M11 29H53C53 45 44 53 32 53S11 45 11 29Z" fill="#fff"/><path d="M19 58H45" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M23 9c-5 5 5 8 0 14M34 7c-5 5 5 8 0 14M45 9c-5 5 5 8 0 14" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>'; },
    function (k) { return '<rect x="17" y="13" width="30" height="38" fill="#fff"/><rect x="10" y="7" width="44" height="9" rx="4.5" fill="#fff"/><rect x="10" y="48" width="44" height="9" rx="4.5" fill="#fff"/><path d="M32 20v22M23 27h18M23 43q7-4 9-15M41 43q-7-4-9-15" stroke="' + k + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>'; },
    function (k) { let s = ''; for (let i = 0; i < 5; i++) s += '<path d="M32 31C21 27 19 11 27 5L32 12L37 5C45 11 43 27 32 31Z" transform="rotate(' + i * 72 + ' 32 32)" fill="#fff" stroke="' + k + '" stroke-width="1.6"/>'; return s + '<circle cx="32" cy="32" r="5" fill="' + k + '"/>'; },
    function (k) { return '<g transform="rotate(-35 32 32)"><rect x="1" y="24" width="62" height="16" rx="6" fill="#fff"/><path d="M13 24v16M50 24v16" stroke="' + k + '" stroke-width="3"/><g fill="' + k + '"><circle cx="23" cy="32" r="3.3"/><circle cx="32" cy="32" r="3.3"/><circle cx="41" cy="32" r="3.3"/></g></g>'; },
    function (k) { return '<g transform="rotate(38 32 32)"><rect x="18" y="36" width="28" height="26" rx="8" fill="#fff"/><rect x="29" y="6" width="6" height="32" fill="#fff"/><rect x="25" y="1" width="14" height="9" rx="3" fill="#fff"/><path d="M19 7h9M36 7h9" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M32 12V56M24 54h16" stroke="' + k + '" stroke-width="2.4"/></g>'; },
    function (k) { return '<path d="M32 5C17 5 11 17 12 31C13 47 23 60 32 60S51 47 52 31C53 17 47 5 32 5Z" fill="#fff"/><path d="M14 23Q22 10 32 14Q42 10 50 23Q42 19 32 20Q22 19 14 23Z" fill="' + k + '"/><path d="M18 30q6-5 11 0M35 30q6-5 11 0" stroke="' + k + '" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M24 45q8 3 16 0q-8 10-16 0Z" fill="' + k + '"/>'; }
  ];
  A.mon = function (t, cls) {
    return '<svg class="mon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 80 80" role="img" aria-label="' + A.ITEMS[t] + '"><title>' + A.ITEMS[t] + ' · ' + A.NAMES[t] + '</title><circle cx="40" cy="40" r="39" fill="' + A.COL[t] + '" stroke="#fff" stroke-width="2"/><circle cx="40" cy="40" r="33" fill="' + A.DARK[t] + '"/><g transform="translate(13.6 13.6) scale(.825)">' + MON[t](A.DARK[t]) + '</g></svg>';
  };
  // Biểu tượng 4 hành động: vẽ đúng số lá và cách chia (lá vàng là phần đối thủ lấy)
  A.actIcon = function (i) {
    const c = function (x, y, fill) { return '<rect x="' + x + '" y="' + y + '" width="10" height="17" rx="2" fill="' + fill + '" stroke="#101c3c" stroke-width="1.5"/>'; };
    const W = '#fff', Y = '#f4c95d';
    const b = [
      '<rect x="13" y="6" width="22" height="34" rx="4" fill="#2b4a80" stroke="#fff" stroke-width="2.5"/><path d="M17 21q7 8 14 0M19 26l-2 4M24 28v4M29 26l2 4" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
      c(12, 7, W) + c(26, 7, W) + '<path d="M16 29L32 43M32 29L16 43" stroke="#ff8a80" stroke-width="5" stroke-linecap="round"/>',
      c(2, 15, Y) + '<path d="M16 8V40" stroke="#aebbd9" stroke-width="2" stroke-dasharray="3 3"/>' + c(21, 15, W) + c(33, 15, W),
      c(1, 15, Y) + c(12, 15, Y) + '<path d="M24 8V40" stroke="#aebbd9" stroke-width="2" stroke-dasharray="3 3"/>' + c(26, 15, W) + c(37, 15, W)
    ][i];
    return '<svg class="acti" viewBox="0 0 48 48" aria-hidden="true">' + b + '</svg>';
  };

  A.geishaSvg = function (t) { return '<img src="art/hk' + t + '.jpg" alt="" draggable="false">'; };

  // Thẻ vật phẩm (có thể lật). opts: down, cls
  A.card = function (t, o) {
    o = o || {};
    const face = t == null ? '<div class="lc-face hk-blank"></div>' :
      '<div class="lc-face hk-face" style="--ac:' + A.COL[t] + ';--dk:' + A.DARK[t] + '"><span class="hk-val" title="Điểm Hấp dẫn của ' + A.NAMES[t] + '">' + A.VAL[t] + '</span><img class="hk-art" src="art/it' + t + '.jpg" alt="" draggable="false"><span class="hk-top">' + A.ITEMS[t] + '</span>' + A.mon(t, 'hk-mon') + '<span class="hk-dots">' + '<i></i>'.repeat(A.VAL[t]) + '</span></div>';
    return '<div class="lc hk-c' + (o.down ? ' down' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (t != null ? ' data-t="' + t + '"' : '') + '><div class="lc-in">' + face + '<div class="lc-back">' + A.backSvg() + '</div></div></div>';
  };
  A.backSvg = function () {
    return '<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f3a68"/><stop offset="1" stop-color="#0d1c38"/></linearGradient><pattern id="hw" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 20A20 20 0 0 1 40 20M10 20A10 10 0 0 1 30 20M-20 20A20 20 0 0 1 20 20M20 20A20 20 0 0 1 60 20" fill="none" stroke="#e7c35b" stroke-width="1.2" opacity=".55"/></pattern></defs>' +
      '<rect width="200" height="300" fill="url(#hb)"/><rect width="200" height="300" fill="url(#hw)"/><rect x="12" y="12" width="176" height="276" rx="10" fill="none" stroke="#e7c35b" stroke-width="3"/><rect x="21" y="21" width="158" height="258" rx="6" fill="none" stroke="#e7c35b" stroke-width="1" opacity=".7"/>' +
      '<g transform="translate(100 150)"><circle r="44" fill="#0d1c38" stroke="#e7c35b" stroke-width="3"/>' + [0, 72, 144, 216, 288].map(function (r) { return '<path d="M0 -4C-14 -14 -14 -32 0 -38C14 -32 14 -14 0 -4Z" transform="rotate(' + r + ')" fill="#f48fb1" stroke="#ffe0ea" stroke-width="1.6"/>'; }).join('') + '<circle r="6" fill="#ffe082"/></g></svg>';
  };
  // Thẻ Geisha (không lật)
  A.geisha = function (t) {
    return '<div class="gcard" data-g="' + t + '" style="--ac:' + A.COL[t] + ';--dk:' + A.DARK[t] + '"><div class="g-art">' + A.geishaSvg(t) + '</div><span class="g-val" title="Điểm Hấp dẫn">' + A.VAL[t] + '</span><div class="g-nm">' + A.mon(t, 'g-mon') + '<b>' + A.NAMES[t] + '</b></div></div>';
  };
  A.ACT = [
    { n: 'Bí mật', ic: '🤫', need: 1, d: 'Úp 1 lá xuống. Chỉ bạn biết lá này, cuối vòng mới lật và tính điểm cho bạn.' },
    { n: 'Đổi chác', ic: '🔄', need: 2, d: 'Úp 2 lá xuống và bỏ khỏi vòng chơi. Hai lá này không tính cho ai.' },
    { n: 'Tặng quà', ic: '🎁', need: 3, d: 'Lật ngửa 3 lá. Đối thủ chọn 1 lá cho họ, bạn nhận 2 lá còn lại.' },
    { n: 'Thi đấu', ic: '⚖️', need: 4, d: 'Chia 4 lá thành 2 cặp ngửa. Đối thủ chọn 1 cặp cho họ, bạn nhận cặp còn lại.' }
  ];
})(window);
