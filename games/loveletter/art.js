/* Thẻ bài Thư Tình Hoàng Cung: tranh sơn dầu cổ điển (phạm vi công cộng) trong khung vàng vẽ bằng SVG. */
(function (g) {
  const A = g.LLArt = {};
  const FX = {
    1: tr('Đoán lá bài trên tay đối thủ (không được đoán Cận vệ). Đoán trúng thì đối thủ bị loại.'),
    2: tr('Xem lá bài trên tay đối thủ.'),
    3: tr('So lá CÒN LẠI trên tay bạn với lá của đối thủ: số nhỏ hơn bị loại, bằng nhau thì không ai bị loại.'),
    4: tr('Bạn không bị ai tác động cho đến lượt kế tiếp của bạn.'),
    5: tr('Chọn một người (kể cả bạn): bỏ lá trên tay rồi rút lá mới.'),
    6: tr('Đổi lá bài trên tay với đối thủ.'),
    7: tr('Nếu cầm cùng Nhà vua hoặc Hoàng tử, bạn phải đánh lá này.'),
    8: tr('Nếu bạn bỏ lá này vì bất kỳ lý do gì, bạn bị loại.')
  };
  const NAME = { 1: tr('Cận vệ'), 2: tr('Mục sư'), 3: tr('Nam tước'), 4: tr('Cô hầu'), 5: tr('Hoàng tử'), 6: tr('Nhà vua'), 7: tr('Nữ bá tước'), 8: tr('Công chúa') };
  const COUNT = { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1 };
  const HUE = { 1: '#b3402f', 2: '#2f7f7a', 3: '#7a2e4d', 4: '#4a6db0', 5: '#2a6f95', 6: '#a8531e', 7: '#6b3f8f', 8: '#c2476e' };
  A.FX = FX; A.NAME = NAME; A.HUE = HUE; A.COUNT = COUNT;

  A.art = function (v) { return '<img src="../../assets/art/ll' + v + '.jpg" alt="" draggable="false">'; };

  // Mặt sau thẻ: hoa văn hoàng gia
  let uid = 0;
  // Mỗi lá bài chèn một bản SVG riêng vào trang: id của gradient/pattern phải khác nhau,
  // nếu trùng thì khi lá đầu tiên bị gỡ (hết hoạt ảnh bay) các lá khác mất tham chiếu url(#...).
  const uniq = function (svg, ids) {
    const u = ++uid;
    ids.forEach(function (id) { svg = svg.split('id="' + id + '"').join('id="' + id + u + '"').split('url(#' + id + ')').join('url(#' + id + u + ')'); });
    return svg;
  };
  A.backSvg = function () {
    return uniq('<svg viewBox="0 0 200 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a1f34"/><stop offset="1" stop-color="#3b0f1c"/></linearGradient>' +
      '<pattern id="lp" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M12 0 L24 12 L12 24 L0 12Z" fill="none" stroke="#f0c24a" stroke-width="1" opacity=".5"/><circle cx="12" cy="12" r="2" fill="#f0c24a" opacity=".5"/></pattern></defs>' +
      '<rect width="200" height="350" fill="url(#lb)"/><rect width="200" height="350" fill="url(#lp)"/><rect x="14" y="14" width="172" height="322" rx="10" fill="none" stroke="#f0c24a" stroke-width="3"/><rect x="22" y="22" width="156" height="306" rx="6" fill="none" stroke="#f0c24a" stroke-width="1" opacity=".7"/>' +
      '<g transform="translate(100 175)"><circle r="46" fill="#3b0f1c" stroke="#f0c24a" stroke-width="3"/><path d="M0 28 C-30 6 -34 -22 -16 -26 C-8 -28 -2 -22 0 -16 C2 -22 8 -28 16 -26 C34 -22 30 6 0 28Z" fill="#e0405e" stroke="#ffe28a" stroke-width="2.5"/><path d="M-12 -14 C-14 -8 -10 -2 -4 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/></g></svg>', ['lb', 'lp']);
  };
  // Chữ luật in trên thẻ, viết theo lối bản Việt hoá
  const SHORT = {
    1: tr('Đoán lá của 1 người chơi (trừ Cận vệ). Đúng thì họ <b>bị loại</b>.'),
    2: tr('<b>Coi bài</b> trên tay của 1 người chơi khác.'),
    3: tr('So <b>lá còn lại</b> trên tay với 1 người chơi khác. Số nhỏ hơn <b>bị loại</b>.'),
    4: tr('Bạn được <b>bảo vệ</b> khỏi mọi lá bài cho đến đầu lượt sau.'),
    5: tr('Chọn 1 người (kể cả bạn) <b>bỏ bài</b> và rút lá mới.'),
    6: tr('<b>Đổi bài</b> trên tay với 1 người chơi khác.'),
    7: tr('<b>Buộc phải bỏ</b> lá này nếu cầm cùng Nhà vua hoặc Hoàng tử.'),
    8: tr('Bạn <b>bị loại</b> ngay khi bỏ lá bài này.')
  };
  // Khung vàng chạm trổ, vẽ đúng tỉ lệ 4:7
  const corner = '<path d="M71 4.6H92Q95.4 4.6 95.4 8V29Q93.6 20 91.4 16Q93 11.6 89.6 9.6Q87 8.4 86 10.8Q85.6 12.8 87.8 12.8Q85 15.4 83.4 11.8Q82.6 7.8 87 6.6Q80 6.8 71 4.6Z" fill="url(#llg)" stroke="#5c3d0a" stroke-width=".5"/>';
  const FRAME = '<svg class="lc-frame" viewBox="0 0 100 175" aria-hidden="true"><defs><linearGradient id="llg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdf0b8"/><stop offset=".5" stop-color="#c99a32"/><stop offset="1" stop-color="#f7dc85"/></linearGradient></defs>' +
    '<rect x="4.6" y="4.6" width="90.8" height="165.8" rx="3.4" fill="none" stroke="#5c3d0a" stroke-width=".9"/><rect x="6.2" y="6.2" width="87.6" height="162.6" rx="2.4" fill="none" stroke="#f9e29a" stroke-width=".5" opacity=".85"/>' +
    corner + '<g transform="matrix(1 0 0 -1 0 175)">' + corner + '</g><g transform="matrix(-1 0 0 -1 100 175)">' + corner + '</g>' +
    '<g fill="url(#llg)" stroke="#5c3d0a" stroke-width=".4"><path d="M50 1.2L54 4.8L50 8.4L46 4.8Z"/><path d="M50 166.6L54 170.2L50 173.8L46 170.2Z"/><path d="M1.4 87.5L4.6 82.5L7.8 87.5L4.6 92.5Z"/><path d="M98.6 87.5L95.4 82.5L92.2 87.5L95.4 92.5Z"/></g></svg>';
  // Thẻ đầy đủ. opts: down (úp), cls
  A.card = function (v, opts) {
    opts = opts || {};
    // chấm vàng dưới chân dung cho biết trong bộ có mấy lá
    const face = v ? '<div class="lc-face" style="--hue:' + HUE[v] + '"><div class="lc-top"><div class="lc-name">' + NAME[v] + '</div><div class="lc-badge">' + v + '</div></div>' +
      '<div class="lc-art">' + A.art(v) + tr('<div class="lc-cnt" title="Trong bộ bài có ') + COUNT[v] + tr(' lá này">') + '<i></i>'.repeat(COUNT[v]) + '</div></div>' +
      '<div class="lc-fx"><span>' + SHORT[v] + '</span></div>' + uniq(FRAME, ['llg']) + '</div>' : '<div class="lc-face lc-blank"></div>';
    return '<div class="lc' + (opts.down ? ' down' : '') + (opts.cls ? ' ' + opts.cls : '') + '"' + (v ? ' data-v="' + v + '"' : '') + '><div class="lc-in">' + face + '<div class="lc-back">' + A.backSvg() + '</div></div></div>';
  };
  // Thẻ thu nhỏ cho bảng tra cứu và hướng dẫn
  A.mini = function (v) { return A.card(v, { cls: 'sm' }); };
})(window);
