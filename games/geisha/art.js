/* Phố Geisha: tranh 7 Geisha (mực + màu nước), 7 vật phẩm, mặt sau thẻ, thẻ hành động. Nguồn tranh: docs/CREDITS.md. */
(function (g) {
  const A = g.HKArt = {};
  A.NAMES = [tr('Mai'), tr('Lan'), tr('Cúc'), tr('Đào'), tr('Trúc'), tr('Tùng'), tr('Anh')];
  A.ITEMS = [tr('Quạt xếp'), tr('Trà'), tr('Thư pháp'), tr('Hoa'), tr('Sáo trúc'), tr('Đàn tam huyền'), tr('Mặt nạ')];
  A.VAL = [2, 2, 2, 3, 3, 4, 5];
  A.COL = ['#ff8a65', '#9575cd', '#ffb300', '#f06292', '#66bb6a', '#42a5f5', '#d32f4f'];
  A.DARK = ['#a8452a', '#4d3a85', '#a06a00', '#a8325c', '#2e7d32', '#1565c0', '#8a1530'];

  // Huy hiệu (kiểu gia huy Nhật): một hình cho mỗi món, in trên cả lá Geisha lẫn lá vật phẩm để ghép bằng mắt.
  // k là màu nền, dùng để khoét chi tiết trong hình trắng.
  const MON = [
    function (k) { return '<path d="M32 50L6 28A34 34 0 0 1 58 28Z" fill="#fff"/><path d="M32 50L17 18M32 50L32 13M32 50L47 18" stroke="' + k + '" stroke-width="3"/><circle cx="32" cy="50" r="5" fill="#fff"/>'; },
    function (k) { return '<path d="M11 29H53C53 45 44 53 32 53S11 45 11 29Z" fill="#fff"/><path d="M19 58H45" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M23 9c-5 5 5 8 0 14M34 7c-5 5 5 8 0 14M45 9c-5 5 5 8 0 14" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>'; },
    function (k) { return '<rect x="17" y="13" width="30" height="38" fill="#fff"/><rect x="10" y="7" width="44" height="9" rx="4.5" fill="#fff"/><rect x="10" y="48" width="44" height="9" rx="4.5" fill="#fff"/><path d="M32 20v22M23 27h18M23 43q7-4 9-15M41 43q-7-4-9-15" stroke="' + k + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>'; },
    function (k) { let s = ''; for (let i = 0; i < 5; i++) s += '<path d="M32 31C21 27 19 11 27 5L32 12L37 5C45 11 43 27 32 31Z" transform="rotate(' + i * 72 + ' 32 32)" fill="#fff" stroke="' + k + '" stroke-width="1.6"/>'; return s + '<circle cx="32" cy="32" r="5" fill="' + k + '"/>'; },
    function (k) { return '<g transform="rotate(-35 32 32)"><rect x="1" y="24" width="62" height="16" rx="6" fill="#fff"/><path d="M13 24v16M50 24v16" stroke="' + k + '" stroke-width="3"/><g fill="' + k + '"><circle cx="23" cy="32" r="3.3"/><circle cx="32" cy="32" r="3.3"/><circle cx="41" cy="32" r="3.3"/></g></g>'; },
    function (k) { return '<g transform="rotate(38 32 32)"><rect x="18" y="36" width="28" height="26" rx="8" fill="#fff"/><rect x="29" y="6" width="6" height="32" fill="#fff"/><rect x="25" y="1" width="14" height="9" rx="3" fill="#fff"/><path d="M19 7h9M36 7h9" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M32 12V56M24 54h16" stroke="' + k + '" stroke-width="2.4"/></g>'; },
    function (k) { return '<path d="M11 3L25 17Q32 14.5 39 17L53 3Q58 21 53 35Q47 50 32 62Q17 50 11 35Q6 21 11 3Z" fill="#fff"/><path d="M14.5 11L22 19Q16.5 22 14.5 28Q12.5 19 14.5 11ZM49.5 11L42 19Q47.5 22 49.5 28Q51.5 19 49.5 11Z" fill="' + k + '"/><path d="M15 33Q22 31 28 38.5Q20 41 15 33ZM49 33Q42 31 36 38.5Q44 41 49 33ZM28.5 49.5h7L32 53.5Z" fill="' + k + '"/><path d="M32 21v9M25.5 25q1 4 3 6M38.5 25q-1 4-3 6" stroke="' + k + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'; }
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

  // cô nào đã có tranh "được thích" hk<t>-fav.jpg (vẽ khớp từng nét với tranh gốc). Chưa có thì sáng lên bằng CSS; thêm tranh thì chỉ cần đổi 0 thành 1
  A.FAV_ART = [1, 0, 1, 0, 1, 1, 1];
  // cô nào có tấm bốn khung hình cử động hk<t>-sheet.jpg (lưới 2x2, 1200x1800): live.js chiếu bốn khung đó thay cho tranh uốn
  A.SHEET_ART = [0, 0, 0, 0, 0, 0, 0];
  A.geishaSvg = function (t, fav) {
    const img = function (f, c) { return '<img class="' + c + '" src="../../assets/art/' + f + '.jpg" alt="" draggable="false">'; };
    return img('hk' + t, 'g-base') + (fav && A.FAV_ART[t] ? img('hk' + t + '-fav', 'g-fav') : '');
  };

  // Thẻ vật phẩm (có thể lật). opts: down, cls
  A.card = function (t, o) {
    o = o || {};
    const face = t == null ? '<div class="lc-face hk-blank"></div>' :
      '<div class="lc-face hk-face" style="--ac:' + A.COL[t] + ';--dk:' + A.DARK[t] + tr('"><span class="hk-val" title="Điểm Hấp dẫn của ') + A.NAMES[t] + '">' + A.VAL[t] + '</span><img class="hk-art" src="../../assets/art/it' + t + '.jpg" alt="" draggable="false"><span class="hk-top">' + A.ITEMS[t] + '</span>' + A.mon(t, 'hk-mon') + '<span class="hk-dots">' + '<i></i>'.repeat(A.VAL[t]) + '</span></div>';
    return '<div class="lc hk-c' + (o.down ? ' down' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (t != null ? ' data-t="' + t + '"' : '') + '><div class="lc-in">' + face + '<div class="lc-back">' + A.backSvg() + '</div></div></div>';
  };
  let uid = 0;
  // mỗi lá vẽ ra một bản SVG riêng nên id của gradient/pattern phải khác nhau, tránh mất tham chiếu url(#...) khi lá đầu tiên bị gỡ
  A.backSvg = function () {
    const u = ++uid;
    return ('<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f3a68"/><stop offset="1" stop-color="#0d1c38"/></linearGradient><pattern id="hw" width="40" height="20" patternUnits="userSpaceOnUse"><path d="M0 20A20 20 0 0 1 40 20M10 20A10 10 0 0 1 30 20M-20 20A20 20 0 0 1 20 20M20 20A20 20 0 0 1 60 20" fill="none" stroke="#e7c35b" stroke-width="1.2" opacity=".55"/></pattern></defs>' +
      '<rect width="200" height="300" fill="url(#hb)"/><rect width="200" height="300" fill="url(#hw)"/><rect x="12" y="12" width="176" height="276" rx="10" fill="none" stroke="#e7c35b" stroke-width="3"/><rect x="21" y="21" width="158" height="258" rx="6" fill="none" stroke="#e7c35b" stroke-width="1" opacity=".7"/>' +
      '<g transform="translate(100 150)"><circle r="44" fill="#0d1c38" stroke="#e7c35b" stroke-width="3"/>' + [0, 72, 144, 216, 288].map(function (r) { return '<path d="M0 -4C-14 -14 -14 -32 0 -38C14 -32 14 -14 0 -4Z" transform="rotate(' + r + ')" fill="#f48fb1" stroke="#ffe0ea" stroke-width="1.6"/>'; }).join('') + '<circle r="6" fill="#ffe082"/></g></svg>').replace(/id="(hb|hw)"/g, 'id="$1' + u + '"').replace(/url\(#(hb|hw)\)/g, 'url(#$1' + u + ')');
  };
  // Thẻ Geisha (không lật). who: ai đang được cô ấy ủng hộ (0 bạn, 1 máy, -1 chưa ai); bỏ trống thì vẽ tranh thường (hướng dẫn)
  A.MOOD = ['charmed', 'rival'];
  A.geisha = function (t, who) {
    return '<div class="gcard' + (who >= 0 ? ' ' + A.MOOD[who] : '') + (A.FAV_ART[t] ? '' : ' plain') + '" data-g="' + t + '" style="--ac:' + A.COL[t] + ';--dk:' + A.DARK[t] + '"><div class="g-art">' + A.geishaSvg(t, who != null) + tr('</div><i class="g-sheen" aria-hidden="true"></i><div class="g-tag"><span class="g-val" title="Điểm Hấp dẫn">') + A.VAL[t] + '</span>' + A.mon(t, 'g-mon') + '</div><div class="g-nm"><b>' + A.NAMES[t] + '</b></div></div>';
  };
  A.ACT = [
    { n: tr('Bí mật'), ic: '🤫', need: 1, d: tr('Úp 1 lá xuống. Chỉ bạn biết lá này, cuối vòng mới lật và tính điểm cho bạn.') },
    { n: tr('Đổi chác'), ic: '🔄', need: 2, d: tr('Úp 2 lá xuống và bỏ khỏi vòng chơi. Hai lá này không tính cho ai.') },
    { n: tr('Tặng quà'), ic: '🎁', need: 3, d: tr('Lật ngửa 3 lá. Đối thủ chọn 1 lá cho họ, bạn nhận 2 lá còn lại.') },
    { n: tr('Thi đấu'), ic: '⚖️', need: 4, d: tr('Chia 4 lá thành 2 cặp ngửa. Đối thủ chọn 1 cặp cho họ, bạn nhận cặp còn lại.') }
  ];
})(window);
