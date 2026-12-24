/* SaiGonMonopoly: 40 ô Sài Gòn 197x, 8 cụm màu, 36 lá bài (16 Cơ Hội, 16 Xổ Số Kiến Thiết, 4 Lễ Hội), 6 nhân vật và lời thoại.
   Chỉ có dữ liệu, không có luật. Tiền đúng 10 lần Monopoly chuẩn. Bảng gốc: docs/SAIGONOPOLY-PLAN.md mục 2, 3, 4. */
(function (g) {
  const tr = g.tr || function (s) { return s; }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const SG = g.SG = {};

  // 8 cụm màu: a = màu, ink = màu chữ đọc rõ trên nền cụm
  SG.GROUPS = [
    { name: tr('Nâu trà'), a: '#7c5234', ink: '#fff' }, { name: tr('Xanh cổ vịt'), a: '#267a73', ink: '#fff' },
    { name: tr('Hồng mận'), a: '#9e4469', ink: '#fff' }, { name: tr('Cam đất'), a: '#d47431', ink: '#2b1d12' },
    { name: tr('Đỏ son'), a: '#b83226', ink: '#fff' }, { name: tr('Vàng cổ'), a: '#d6b23e', ink: '#2b1d12' },
    { name: tr('Xanh lá'), a: '#4a8c5b', ink: '#fff' }, { name: tr('Xanh coban'), a: '#2b5c8f', ink: '#fff' }
  ];

  const BUILD = [500, 500, 1000, 1000, 1500, 1500, 2000, 2000];
  // st: ô phố (cụm, tên, tên nay / ghi chú, một câu về nơi đó, giá, tiền thuê 0–4 nhà và biệt thự)
  function st(grp, name, now, hist, price, rent) { return { k: 'st', g: grp, name: name, now: now, hist: hist, price: price, build: BUILD[grp], rent: rent }; }
  function rr(name, now, hist) { return { k: 'rr', name: name, now: now, hist: hist, price: 2000 }; }
  function ut(name, now, hist) { return { k: 'ut', name: name, now: now, hist: hist, price: 1500 }; }
  const chance = { k: 'c', name: tr('Cơ Hội') }, lotto = { k: 'x', name: tr('Xổ Số Kiến Thiết') };

  SG.TILES = [
    { k: 'go', name: tr('Chợ Bến Thành') },
    st(0, tr('Xóm Chiếu'), tr('Quận 4'), tr('Xóm dệt chiếu bên cảng Khánh Hội, dân bốc vác và ghe thuyền ở đông.'), 600, [20, 100, 300, 900, 1600, 2500]),
    lotto,
    st(0, tr('Bến Bình Đông'), tr('Quận 8, trên bến dưới thuyền'), tr('Ghe chở gạo và hoa Tết cập bến theo kênh Tàu Hủ.'), 600, [40, 200, 600, 1800, 3200, 4500]),
    { k: 'tax', name: tr('Thuế Môn Bài'), amt: 2000 },
    rr(tr('Bến Bạch Đằng'), tr('Bến tàu buýt sông'), tr('Bến tàu ở cuối đường Tự Do, nơi hóng gió sông Sài Gòn.')),
    st(1, tr('Đồng Khánh'), tr('Trần Hưng Đạo B'), tr('Đại lộ sáng đèn nhất Chợ Lớn, san sát nhà hàng và rạp hát.'), 1000, [60, 300, 900, 2700, 4000, 5500]),
    chance,
    st(1, tr('Tổng Đốc Phương'), tr('Châu Văn Liêm'), tr('Phố cửa tiệm người Hoa, dẫn ra Bưu điện Chợ Lớn.'), 1000, [60, 300, 900, 2700, 4000, 5500]),
    st(1, tr('Chợ Bình Tây'), tr('Phố cổ Chợ Lớn'), tr('Ngôi chợ mái chồng diêm do thương gia Quách Đàm bỏ tiền xây.'), 1200, [80, 400, 1000, 3000, 4500, 6000]),
    { k: 'jail', name: tr('Khám Chí Hòa') },
    st(2, tr('Phan Thanh Giản'), tr('Điện Biên Phủ'), tr('Con đường dài nối nhiều quận, có trường học và nhà sách.'), 1400, [100, 500, 1500, 4500, 6250, 7500]),
    ut(tr('Điện Lực Chợ Quán'), tr('Nhà máy điện xưa'), tr('Nhà máy điện bên kênh Tàu Hủ, thắp sáng cả Sài Gòn lẫn Chợ Lớn.')),
    st(2, tr('Trương Minh Giảng'), tr('Lê Văn Sỹ'), tr('Khu chợ và cây cầu cùng tên, đông sinh viên thuê trọ.'), 1400, [100, 500, 1500, 4500, 6250, 7500]),
    st(2, tr('Hiền Vương'), tr('Võ Thị Sáu'), tr('Người sành ăn nhớ con đường này nhờ các tiệm phở gà.'), 1600, [120, 600, 1800, 5000, 7000, 9000]),
    rr(tr('Ga Xe Lửa Sài Gòn'), tr('Nay là công viên 23 tháng 9'), tr('Nhà ga cũ nằm ngay trước chợ Bến Thành.')),
    st(3, tr('Nguyễn Trãi'), tr('Phố vải và quán ăn'), tr('Trục phố buôn bán nối Sài Gòn với Chợ Lớn.'), 1800, [140, 700, 2000, 5500, 7500, 9500]),
    lotto,
    st(3, tr('Võ Tánh'), tr('Đoạn đầu đường Nguyễn Trãi'), tr('Con đường đổ ra Ngã Sáu Phù Đổng, xe cộ tấp nập cả ngày.'), 1800, [140, 700, 2000, 5500, 7500, 9500]),
    st(3, tr('Phan Đình Phùng'), tr('Nguyễn Đình Chiểu'), tr('Đường của các đài phát thanh, trường học và biệt thự.'), 2000, [160, 800, 2200, 6000, 8000, 10000]),
    { k: 'park', name: tr('Thảo Cầm Viên') },
    st(4, tr('Hồng Thập Tự'), tr('Nguyễn Thị Minh Khai'), tr('Con đường chạy sau lưng Dinh Độc Lập và vườn Tao Đàn.'), 2200, [180, 900, 2500, 7000, 8750, 10500]),
    chance,
    st(4, tr('Đường Pasteur'), tr('Phố biệt thự hàng me'), tr('Một trong ít con đường giữ nguyên tên từ xưa tới nay.'), 2200, [180, 900, 2500, 7000, 8750, 10500]),
    st(4, tr('Duy Tân'), tr('Phạm Ngọc Thạch'), tr('Con đường rợp bóng cây dẫn ra Hồ Con Rùa.'), 2400, [200, 1000, 3000, 7500, 9250, 11000]),
    rr(tr('Bến Xe Miền Tây'), tr('Xe đò lục tỉnh'), tr('Xe đò chở khách và trái cây miệt vườn về Sài Gòn.')),
    st(5, tr('Gia Long'), tr('Lý Tự Trọng'), tr('Đường có dinh Gia Long, nay là Bảo tàng Thành phố.'), 2600, [220, 1100, 3300, 8000, 9750, 11500]),
    st(5, tr('Hai Bà Trưng'), tr('Khu chợ Tân Định'), tr('Trục đường dài từ bến sông lên tới chợ Tân Định.'), 2600, [220, 1100, 3300, 8000, 9750, 11500]),
    ut(tr('Bưu Điện Sài Gòn'), tr('Bưu điện Trung tâm'), tr('Tòa nhà vòm sắt cạnh Nhà thờ Đức Bà, xong năm 1891.')),
    st(5, tr('Công Lý'), tr('Nam Kỳ Khởi Nghĩa'), tr('Con đường chạy từ cửa ngõ sân bay vào trung tâm.'), 2800, [240, 1200, 3600, 8500, 10250, 12000]),
    { k: 'gojail', name: tr('Vào Khám') },
    st(6, tr('Đại Lộ Lê Lợi'), tr('Phố sách và cửa hàng'), tr('Đại lộ nối chợ Bến Thành với Nhà hát Lớn.'), 3000, [260, 1300, 3900, 9000, 11000, 12750]),
    st(6, tr('Đại Lộ Thống Nhất'), tr('Lê Duẩn'), tr('Đại lộ thẳng tắp từ Thảo Cầm Viên tới Dinh Độc Lập.'), 3000, [260, 1300, 3900, 9000, 11000, 12750]),
    lotto,
    st(6, tr('Đại Lộ Nguyễn Huệ'), tr('Chợ hoa Tết'), tr('Xưa là con kênh, lấp đi thành đại lộ có chợ hoa mỗi dịp Tết.'), 3200, [280, 1500, 4500, 10000, 12000, 14000]),
    rr(tr('Bến Xe Miền Đông'), tr('Xe khách và xe lam'), tr('Cửa ngõ ra miền Đông và miền Trung.')),
    chance,
    st(7, tr('Thương Xá Tax'), tr('Góc Lê Lợi – Nguyễn Huệ'), tr('Trung tâm mua sắm sang trọng, mở cửa từ năm 1924.'), 3500, [350, 1750, 5000, 11000, 13000, 15000]),
    { k: 'tax', name: tr('Thuế Xa Xỉ Phẩm'), amt: 1000 },
    st(7, tr('Đường Tự Do'), tr('Đồng Khởi'), tr('Con đường sang nhất Sài Gòn, từ Nhà thờ Đức Bà ra bến sông.'), 4000, [500, 2000, 6000, 14000, 17000, 20000])
  ];
  SG.TILES.forEach(function (t, i) { SG.TILES[i] = Object.assign({ i: i }, t); });

  /* Lá bài. e = hiệu ứng: go (tới ô), rr (bến gần nhất, thuê ×2), ut (tiện ích gần nhất, 100 × xúc xắc), back (lùi), free (giấy bảo lãnh), jail,
     fix (trả theo nhà, biệt thự), get / pay (ngân hàng), each (trả từng người), from (thu từng người), fest (mở lễ hội), rrfest (bến gần nhất + thưởng).
     pic = tranh minh hoạ assets/art/sg-<pic>.jpg, fx = hiệu ứng riêng (ui.js) */
  function card(deck, title, text, e, pic, fx) { return { d: deck, title: title, text: text, e: e, pic: pic, fx: fx || '' }; }
  SG.CARDS = [
    card('c', tr('Xe lam về thẳng Chợ Bến Thành!'), tr('Nhận 2.000đ trợ cấp giao thương.'), ['go', 0], 'card0'),
    card('c', tr('Dạo phố Đường Tự Do'), tr('Ghé tiệm trà và thương xá. Tiến tới Đường Tự Do.'), ['go', 39], 'card1'),
    card('c', tr('Hẹn cà phê Hồ Con Rùa'), tr('Tiến tới Duy Tân. Qua Bến Thành thì nhận 2.000đ.'), ['go', 24], 'card6'),
    card('c', tr('Ghé xóm Phan Thanh Giản'), tr('Thăm nhà sách và trường xưa. Qua Bến Thành thì nhận 2.000đ.'), ['go', 11], 'card1'),
    card('c', tr('Du ngoạn tàu thủy Bến Bạch Đằng'), tr('Ngắm hoàng hôn trên sông. Qua Bến Thành thì nhận 2.000đ.'), ['go', 5], 'card2'),
    card('c', tr('Bắt xe lam gấp ra bến gần nhất!'), tr('Bến có chủ thì trả gấp đôi tiền thuê.'), ['rr'], 'card0', 'horn'),
    card('c', tr('Xe đò tốc hành ra bến gần nhất!'), tr('Bến có chủ thì trả gấp đôi tiền thuê.'), ['rr'], 'card0', 'horn'),
    card('c', tr('Gửi điện tín, xem công tơ điện'), tr('Tiến tới tiện ích gần nhất. Có chủ thì tung xúc xắc và trả 100đ mỗi điểm.'), ['ut'], 'card6'),
    card('c', tr('Kẹt xe lam giờ tan tầm'), tr('Lùi lại 3 ô.'), ['back', 3], 'card0', 'horn'),
    card('c', tr('Giấy Bảo Lãnh Khám Chí Hòa'), tr('Ra khám miễn phí một lần. Giữ lại dùng hoặc đem giao dịch.'), ['free'], 'corner1', 'seal'),
    card('c', tr('Phóng Vespa ngược chiều!'), tr('Vào thẳng Khám Chí Hòa, không nhận tiền qua Bến Thành.'), ['jail'], 'corner3', 'siren'),
    card('c', tr('Sơn lại bảng hiệu và mái tôn'), tr('Trả 250đ mỗi nhà phố, 1.000đ mỗi biệt thự.'), ['fix', 250, 1000], 'card7'),
    card('c', tr('Cổ tức hãng xà bông và tiệm vải'), tr('Ngân hàng trả bạn 500đ.'), ['get', 500], 'card1'),
    card('c', tr('Phạt đậu xích lô lấn vỉa hè'), tr('Nộp ngân hàng 150đ.'), ['pay', 150], 'card3', 'whistle'),
    card('c', tr('Đắc cử Chủ tịch Hội Thương gia'), tr('Mời cả bàn cà phê vợt: trả mỗi người chơi khác 500đ.'), ['each', 500], 'card3'),
    card('c', tr('Hợp đồng cho thuê nhà đáo hạn'), tr('Ngân hàng trả bạn 1.500đ.'), ['get', 1500], 'card1'),

    card('x', tr('Khai trương đầu năm'), tr('Tiến thẳng về Chợ Bến Thành, nhận 2.000đ.'), ['go', 0], 'card0'),
    card('x', tr('TRÚNG GIẢI ĐẶC BIỆT!'), tr('Kho bạc trả bạn 2.000đ.'), ['get', 2000], 'card4', 'firework'),
    card('x', tr('Đêm cải lương ở Nhà hát Lớn'), tr('Ngân hàng trả bạn 1.000đ.'), ['get', 1000], 'card5'),
    card('x', tr('Hốt hụi quỹ Tết'), tr('Ngân hàng trả bạn 1.000đ.'), ['get', 1000], 'card4', 'mai'),
    card('x', tr('Bán lô lụa ở Chợ Bình Tây'), tr('Ngân hàng trả bạn 500đ.'), ['get', 500], 'card7'),
    card('x', tr('Hoàn thuế môn bài cuối năm'), tr('Kho bạc trả bạn 200đ.'), ['get', 200], 'card6'),
    card('x', tr('Mừng tân gia'), tr('Hàng xóm mừng phong bì: thu mỗi người chơi khác 100đ.'), ['from', 100], 'card3', 'mai'),
    card('x', tr('Đáo hạn bảo hiểm hàng hải'), tr('Ngân hàng trả bạn 1.000đ.'), ['get', 1000], 'card2'),
    card('x', tr('Nhuận bút viết báo'), tr('Ngân hàng trả bạn 250đ.'), ['get', 250], 'card6'),
    card('x', tr('Giải nhì thi áo dài'), tr('Nhận 100đ tiền thưởng.'), ['get', 100], 'card5', 'mai'),
    card('x', tr('Giấy Bảo Lãnh Khám Chí Hòa'), tr('Ra khám miễn phí một lần. Giữ lại dùng hoặc đem giao dịch.'), ['free'], 'corner1', 'seal'),
    card('x', tr('Lệnh tạm giam'), tr('Vào thẳng Khám Chí Hòa, không nhận tiền qua Bến Thành.'), ['jail'], 'corner1', 'siren'),
    card('x', tr('Bốc thuốc Bắc ở Chợ Lớn'), tr('Nộp ngân hàng 500đ.'), ['pay', 500], 'card7'),
    card('x', tr('Viện phí Nhà thương Chợ Rẫy'), tr('Nộp ngân hàng 1.000đ.'), ['pay', 1000], 'card8'),
    card('x', tr('Đóng học phí cho con'), tr('Nộp ngân hàng 500đ.'), ['pay', 500], 'card7'),
    card('x', tr('Tu sửa vỉa hè và mái hiên'), tr('Trả 400đ mỗi nhà phố, 1.150đ mỗi biệt thự.'), ['fix', 400, 1150], 'card7'),

    card('c', tr('Hội hoa xuân Nguyễn Huệ'), tr('Chọn một ô đất của bạn mở Lễ Hội: tiền thuê gấp đôi.'), ['fest'], 'card4', 'firework'),
    card('x', tr('Trung thu phố lồng đèn'), tr('Bán bánh trung thu, nhận 500đ.'), ['get', 500], 'card4', 'firework'),
    card('c', tr('Lễ hội sông nước'), tr('Tiến tới bến gần nhất và nhận thưởng 300đ.'), ['rrfest', 300], 'card2', 'firework'),
    card('x', tr('Đêm nhạc phòng trà'), tr('Chọn một ô đất của bạn mở Lễ Hội: tiền thuê gấp đôi.'), ['fest'], 'card5', 'firework')
  ];
  SG.CARDS.forEach(function (c, i) { c.id = i; c.fest = i >= 32; });

  // like: cụm màu ưa thích ('rr' = bến), auc: hệ số đấu giá, build: hệ số thích xây, deal: số lượt nghỉ giữa hai lần gạ đổi đất
  SG.CHARS = [
    { name: tr('Cô Ba Tự Do'), short: tr('Cô Ba'), a: '#c43d2b', tok: tr('Xe Vespa cổ'), like: [6, 7], w: 0.14, auc: 1, build: 1, deal: 4,
      buy: tr('Đường này để tôi giữ nha!'), rent: tr('Gửi tiền thuê nhẹ nhàng thôi nghen!') },
    { name: tr('Chú Tư Chợ Lớn'), short: tr('Chú Tư'), a: '#d89a32', tok: tr('Ấm trà và bàn tính'), like: [1, 3, 4], w: 0.1, auc: 1.1, build: 0.95, deal: 4,
      buy: tr('Mảnh đất này có lộc lắm!'), rent: tr('Buôn may bán đắt, chú cảm ơn nghen!') },
    { name: tr('Anh Hai Xe Lam'), short: tr('Anh Hai'), a: '#1e6f73', tok: tr('Xe lam ba bánh'), like: ['rr'], w: 0.18, auc: 1, build: 1, deal: 4,
      buy: tr('Pành pành! Tới bến rồi bà con ơi!'), rent: tr('Đi xe là phải trả tiền xe nghen!') },
    { name: tr('Ký Giả Công Lý'), short: tr('Ký Giả'), a: '#2d384a', tok: tr('Máy ảnh phim'), like: [5], w: 0.1, auc: 1, build: 1, deal: 3,
      buy: tr('Tin nóng: vừa chốt xong lô đất vàng!'), rent: tr('Ghi sổ ngay vụ này!') },
    { name: tr('Cậu Út Cà Phê Vợt'), short: tr('Cậu Út'), a: '#7c4a2b', tok: tr('Ghế đẩu và ly cà phê'), like: [0, 1, 2], w: 0.15, auc: 1, build: 1.15, deal: 4,
      buy: tr('Mở thêm quán cà phê ở đây là hợp!'), rent: tr('Sáng giờ đắt khách quá trời!') },
    { name: tr('Danh Ca Phòng Trà'), short: tr('Danh Ca'), a: '#7c3f6b', tok: tr('Micro và đĩa than'), like: [4, 5, 7], w: 0.12, auc: 1, build: 1.1, deal: 4,
      buy: tr('Đêm nay hát xong là đủ tiền cất biệt thự!'), rent: tr('Mời ghé phòng trà ủng hộ nhé!') }
  ];
  // màu người chơi chọn được. Sáu màu đầu đúng thứ tự nhân vật: không chọn riêng thì màu đi theo nhân vật
  SG.COLORS = [
    { name: tr('Đỏ gạch'), a: '#c43d2b' }, { name: tr('Vàng nghệ'), a: '#d89a32' }, { name: tr('Xanh cổ vịt'), a: '#1e6f73' },
    { name: tr('Chàm đen'), a: '#2d384a' }, { name: tr('Nâu cà phê'), a: '#7c4a2b' }, { name: tr('Tím mận'), a: '#7c3f6b' },
    { name: tr('Xanh lá me'), a: '#4f8a3c' }, { name: tr('Xanh biển'), a: '#2f74b5' }, { name: tr('Hồng sen'), a: '#d4587e' }
  ];
  // lời thoại chung theo tình huống
  SG.TALK = {
    jail: [tr('Mới chạy lố tay chút xíu mà bị giữ rồi...'), tr('Ở trong này nghỉ mát, né tiền thuê cũng được!')],
    lucky: [tr('Trúng mánh rồi, lát đãi cả xóm cà phê vợt!'), tr('Hên quá trời hên!')],
    pass: [tr('Giá này chát quá, nhường bạn đó!'), tr('Thôi rút lui, giữ vốn cất nhà!')],
    jump: [tr('Thêm hẳn cho gọn luôn nè!'), tr('Lô này tui quyết lấy!')],
    hotel: [tr('Trời đất ơi, né chỗ đó gấp!'), tr('Lọt vô đó chắc bán xe trả nợ quá!')],
    pay: [tr('Đau ví quá!'), tr('Thôi coi như đóng góp...')],
    broke: [tr('Hết vốn rồi, mai làm lại!'), tr('Cho tui xin một ly trà đá...')],
    yes: [tr('Chốt đơn!'), tr('Hai bên cùng vui!')],
    no: [tr('Thiệt cho tui quá, thôi nghen.'), tr('Không đổi đâu nha!')],
    build: [tr('Cất nhà lên là khách tới liền!'), tr('Thợ đâu, làm tới luôn!')],
    dbl: [tr('Đôi nè, đi tiếp!'), tr('Tay này đỏ thiệt!')],
    win: [tr('Cả Sài Gòn này là của tui rồi!')]
  };
})(typeof window !== 'undefined' ? window : globalThis);
