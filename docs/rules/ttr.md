# Tàu Xuyên Âu — luật (kiểu Ticket to Ride: Europe)

Code: `games/ttr/engine.js` (luật + AI), dữ liệu `games/ttr/map.js`. Đã đối chiếu luật Europe chính thức (12/2026).

## Bộ chơi
- 110 thẻ toa: 12 lá × 8 màu (`T.COLORS`) + 14 Đầu máy (`loco`, thay mọi màu).
- Mỗi người 45 toa (`T.TRAINS`), 3 nhà ga (`T.STATIONS`).
- Bản đồ tự thiết kế: 49 thành phố, tuyến có màu hoặc xám (`gray` = màu bất kỳ, cùng một màu), tuyến đôi (`twin`), đường hầm (`tunnel`), phà (`ferry` = số ô phải trả bằng Đầu máy).
- Vé: 6 vé dài (`long`) + 40 vé thường. Điểm vé = độ dài đường ngắn nhất (`T.dist`).
- Điểm tuyến (`T.SCORE`): 1→1, 2→2, 3→4, 4→7, 6→15, 8→21.

## Chuẩn bị (`newGame`)
Mỗi người 4 thẻ toa, 1 vé dài + 3 vé thường, **giữ ít nhất 2**. Vé không giữ lúc này bị bỏ hẳn khỏi ván. Lật 5 thẻ ngửa (`fixFaceUp`). Mọi người chọn vé xong thì **người đi trước được chọn ngẫu nhiên** (`keepTickets`).

## Lượt: làm đúng 1 trong 4 việc
1. **Rút 2 thẻ toa** (`drawFaceUp`/`drawDeck`, `G.sub` = đang rút lá thứ hai):
   - Lấy Đầu máy đang ngửa = hết lượt ngay (chỉ được 1 lá).
   - Lá thứ hai không được là Đầu máy đang ngửa. Đầu máy rút úp từ chồng thì vẫn rút tiếp được.
   - Có 3 Đầu máy ngửa thì bỏ cả 5 lá, lật lại (nếu còn đủ lá thường).
   - Mọi lá đã trả, **kể cả Đầu máy**, vào chồng bỏ (`G.discard`). Hết chồng rút thì xáo chồng bỏ thành chồng rút mới (sự kiện `reshuffle`), nên Đầu máy đã dùng có thể rút lại được. Cả hai chồng đều hết thì chỉ còn xây tuyến, đặt ga, rút vé.
2. **Xây tuyến** (`claim`, `payOptions`): trả số lá = số ô, cùng màu tuyến (xám: một màu bất kỳ), Đầu máy thay được.
   - **Chỉ tuyến xám** mới trả được bằng màu bất kỳ, và các lá phải cùng một màu. Tuyến có màu thì đúng màu đó. Không trộn hai màu; Đầu máy chen vào chỗ nào cũng được, kể cả trả toàn Đầu máy.
   - Phà: ít nhất `ferry` lá phải là Đầu máy. Phà **luôn là tuyến xám**.
   - Đường hầm: lật 3 lá từ chồng; mỗi lá trùng màu đã trả (Đầu máy luôn tính là trùng) thì trả thêm 1 lá cùng màu hoặc Đầu máy. Người chơi **tự chọn** trả thêm bằng gì (`G.tunnel.ways`, `tunnelPay(G, accept, way)`). Không trả nổi hoặc không muốn: lấy lại bài, mất lượt. Trả bằng toàn Đầu máy thì chỉ Đầu máy lật ra mới tính. **Đã lật 3 lá thì không đổi cách trả ban đầu được nữa**, chỉ còn trả thêm hoặc bỏ hầm; vì vậy giao diện cho chọn, đổi ý và quay lại thoải mái *trước* khi bấm "Đào hầm".
     Trước khi đào, bảng báo sẵn còn dư mấy lá để trả thêm (`showSpare`): dư từ 3 lá là chắc chắn qua, dư 0 thì trúng 1 lá là mất lượt.
   - Tuyến đôi: 2–3 người chỉ dùng được một làn; 4–5 người dùng cả hai nhưng một người không xây cả hai làn (`isBlocked`).
3. **Rút 3 vé** (`drawTickets`, `keepTickets`): giữ ít nhất 1, vé trả lại xuống đáy chồng.
4. **Đặt nhà ga** (`station`): thành phố chưa có ga nào; ga thứ 1/2/3 tốn 1/2/3 lá cùng màu (`stationCost`).

## Kết thúc và tính điểm (`endTurn`, `finish`)
- Ai kết thúc lượt còn **≤ 2 toa** thì mọi người (kể cả người đó) đi thêm đúng 1 lượt nữa.
- **Hết chồng rút không làm hết ván**: chỉ xáo chồng bỏ rồi rút tiếp. 560 ván giả lập (`GAMES=20`, `tests/players.test.js`) đều có xáo lại, trung bình 2–3 lần mỗi ván, và ván nào cũng kết thúc vì có người còn ≤ 2 toa.
- Luật nhà: nếu cả bàn liên tiếp không còn nước đi (`pass`) thì ván dừng.
- Đường điểm quanh bàn có 100 ô như bàn thật (`#track` trong `ui.js`): quân của ai đứng ở ô bằng điểm tuyến của người đó, cuối ván thì nhảy tới tổng điểm; quá 100 thì đi tiếp vòng hai, quân có vành vàng. Ô 100 cũng là vạch xuất phát.
- Điểm = điểm tuyến ± điểm vé (nối được cộng, không nối trừ) + 4/ga chưa dùng + 10 cho **đường liên tục dài nhất** (Europe Express; hoà thì cùng được; ga không tính).
- Mỗi ga cho mượn **1 tuyến** của người khác nối vào thành phố đó khi tính vé; chọn cách mượn có lợi nhất, bằng điểm thì chọn cách xong nhiều vé hơn (`bestStations`). UI hiện ✓ (viền nét đứt) cho vé hoàn thành nhờ ga.
- Hoà điểm: nhiều vé hoàn thành hơn → ít ga đã dùng hơn → có thưởng đường dài nhất.

## Không có trong game (khác bản gốc)
Không có thẻ "Europe Express" vật lý (chỉ cộng điểm). Bản đồ, vé, tên thành phố hiển thị theo dự án.

## Nguồn
Trang ghi trong tên test (`[TTR tr.5]`) là trang của sách luật Days of Wonder.
- Sách luật: https://www.szellemlovas.hu/szabalyok/TicketToRideEuropeEN.pdf · bản 2015: https://desktopgames.com.ua/games/5119/t2re15_rules_EN.pdf
- Hỏi đáp của người chơi: https://rulespal.com/ticket-to-ride-europe/faq · https://officialgamerules.org/game-rules/ticket-to-ride-europe/
- officialgamerules.org và boardgamegeek.com chặn truy cập tự động, đừng thử lại.
