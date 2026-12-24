# Phòng Board Game — ghi chú cho Claude

Bốn board game chơi với máy trên trình duyệt, **HTML/CSS/JS thuần, không build, không framework**. Chú thích, tài liệu và chữ gốc trong game bằng **tiếng Việt**; có bản tiếng Anh (xem mục Hai thứ tiếng).

| id | Tên trong game | Kiểu luật | Số người |
|---|---|---|---|
| `ttr` | Tàu Xuyên Âu | Ticket to Ride: Europe (hầm, phà, nhà ga) | 2–5 |
| `loveletter` | Thư Tình Hoàng Cung | Love Letter bản 16 lá | 2–4 |
| `geisha` | Phố Geisha | Hanamikoji | 2 |
| `saigon` | SaiGonMonopoly | Monopoly (hai xúc xắc, viên thứ ba tự bật; bàn 3D) | 2–4 |

Tên, tranh (phạm vi công cộng, CC0 hoặc tạo bằng AI; nguồn ở `docs/CREDITS.md`) và bản đồ/vé là **của riêng dự án**. Không chép chữ, hình, bố cục của game gốc. Tên tiếng Việt là tên riêng; bản tiếng Anh dùng đúng tên game thật (Ticket to Ride, Love Letter, Hanamikoji) theo quyết định của chủ dự án, kèm ghi chú "không chính thức" ở phần nguồn tranh.

## Đang chia việc với Gemini
Gemini viết code, Claude Code review và test: xem `docs/HANDOFF.md` trước khi sửa gì, ghi kết quả review vào mục 6 của file đó.

## Hai thứ tiếng (`shared/lang.js`)
- Chữ hiện ra màn hình luôn bọc `tr('…')` bằng tiếng Việt, kể cả chữ không dấu (`tr('Cam')`), rồi thêm bản Anh vào `shared/en.js` hoặc `games/<id>/en.js`. Đoạn dài hoặc chữ trùng nghĩa khác: `tr('…', 'mã')`.
- `npm test` báo chữ chưa bọc hoặc chưa dịch (chỉ nhận ra chữ có dấu). Đừng đặt tên biến cục bộ là `tr`.
- Thử nhanh: thêm `?lang=en` vào URL. Thuật ngữ tiếng Anh theo sách luật gốc.

## Luật: đọc ở đây trước, đừng tra lại trên mạng
`docs/rules/<id>.md`: luật chuẩn đã đối chiếu với luật chính thức, kèm tên hàm trong code và các chỗ "luật nhà".
Chỉ tra web khi file đó không trả lời được. Tra xong thì **ghi kết quả vào file luật** để lần sau khỏi tra.

## Thư mục: điều cần biết
- `games/ttr/map-pos.js`: toạ độ **SINH TỰ ĐỘNG**, đừng đọc hay sửa tay.
- `games/saigon/`: luật `engine.js`, máy `ai.js`, bàn 3D `board3d.js` + `models3d.js` (quân cờ, khung, mặt bàn) + `town3d.js` (khu phố, sông, thuyền giữa bàn, dựng theo tranh `assets/art/sg-poster.jpg`; Three.js ở `shared/vendor/`) + `city3d.js` (phố mở rộng quanh bàn, chỉ dựng khi bật; đồ vật trên bàn gỗ), bàn phẳng `flat.js`. Hai bàn cùng một bộ hàm: thêm hàm ở bàn này thì thêm ở bàn kia. Phần nhìn do Gemini thiết kế, xem `docs/SAIGONOPOLY-PLAN.md`.
- `assets/art/sg-local.js`: ảnh bàn cờ đóng gói cho lúc mở thẳng file, **SINH TỰ ĐỘNG** bằng `npm run embed-art`. Đổi `sg-board-*`, `sg-card*`, `sg-corner*` thì chạy lại.
- `docs/`: MỌI tài liệu .md (README, ROADMAP, CREDITS, `rules/`). File .md mới đặt ở đây, trừ CLAUDE.md ở gốc và `.claude/skills/*/SKILL.md` (Claude Code chỉ đọc đúng chỗ đó).
- Thêm font, nhạc, âm thanh, ảnh: tải về dự án (game phải chạy được khi không có mạng), chỉ CC0/phạm vi công cộng/OFL, ghi nguồn vào `docs/CREDITS.md`.

## Lệnh
- `npm start` (hoặc `start.cmd`): chạy ở http://127.0.0.1:8080. **Khung xem thử file cục bộ không nạp được JS**: luôn mở qua máy chủ.
- `npm test`: hàng trăm ván máy-đấu-máy + bất biến luật (`engines`), tình huống theo từng trang sách luật (`scenarios`), tính lại bằng cách khác rồi so (`deep`), máy không nhìn trộm (`fair`), 10 kiểu người chơi có trọng tài riêng soát từng nước (`players`), Phố Geisha nhiều vòng (`geisha-edge`, thêm `SOAK=1` để chạy hơn 1.000 ván), SaiGonMonopoly (`saigon-rules`, `saigon-money` mọi khoản tiền = Monopoly gốc × 10, `saigon-sim`, `saigon-matrix` quét 192 tổ hợp luật, `saigon-table` bảng quyết định: thẻ, tiền thuê, xây nhà, ra khám, `saigon-popup` 1.000 ván, popup nào cũng đúng nút và ván nào cũng có người thắng, `saigon-trade` đổi đất, `saigon-edge` ván ngẫu nhiên từ thế dị, `saigon-abuse`), bản dịch (`i18n`); khoảng nửa phút. Chạy sau mọi lần sửa `engine.js`.
- `npm run soak 10`: SaiGonMonopoly chạy ván ngẫu nhiên mới trong 10 phút, có bàn cờ bóng soát từng đồng; lỗi nào cũng kèm lệnh dựng lại. Thêm sự kiện hay luật mới thì sửa cả `tests/saigon-shadow.js`. Trên giao diện thật: `SOAK=10 npx playwright test monkey`.
- `npm run test:e2e`: bot bấm qua giao diện thật trên Chrome có sẵn (khoảng 5 phút; chia ra chạy song song: `npx playwright test saigon.spec`, `… saigon-ui saigon-popup`, `… buttons roles`). Chạy sau khi sửa `ui.js`/CSS/HTML.
- Thêm `?fast` vào URL để tắt hoạt ảnh (bot và test dùng).

## Quy ước kiến trúc (giữ nguyên khi sửa)
- Trạng thái ván `G` là **JSON thuần** (lưu/khôi phục bằng `JSON.parse(JSON.stringify(G))`). Ngẫu nhiên chỉ qua `rnd(G)` (seed trong `G.seed`): cùng seed thì cùng ván.
- Engine ghi diễn biến vào `G.ev` (`{t:'draw'|'claim'|...}`); UI đọc `G.ev` để diễn hoạt ảnh trên bản sao `V`, xong mới `V = snap()`.
- Hàm hành động trả `{ok:true}` hoặc `{ok:false,msg}`; UI gọi qua `act(fn)` và báo `msg` bằng toast.
- AI 3 mức `easy|medium|hard` chỉ dùng thông tin người đó được biết (không xem bài người khác). Mức khó = mô phỏng Monte Carlo.
- **Trang không được chứa bài ẩn**: lá úp của máy vẽ bằng `A.card(null, …)`, kể cả lúc bay; vị trí lá bay ra cũng không được là manh mối (bài máy đã xếp thứ tự). `tests/e2e/fair.spec.js` tráo bài ẩn rồi so HTML.
- Màu báo kết quả: **đúng/được chọn = xanh lá ✓, sai/bị loại = đỏ ✕** (chủ dự án yêu cầu), đừng dùng đỏ chỉ vì "gay cấn".
- Người chơi luôn là số 0. Chờ bất đồng bộ dùng `epoch`/`token`: đổi ván thì tăng để huỷ các hoạt ảnh cũ.
- Mỗi lá SVG có `<defs>` thì id phải riêng (đếm `uid`), không dùng id cố định.
- Engine chạy được cả trên Node (`typeof window !== 'undefined' ? window : globalThis`).

## Bẫy đã gặp
- Mở thẳng `index.html` (không qua máy chủ): ảnh vẽ lên canvas bị trình duyệt khoá, không đưa lên bàn 3D được, bản đồ thành màu đen. SaiGonMonopoly lấy ảnh từ `sg-local.js` trong trường hợp này; `SGUI.textureAudit()` cho biết ảnh đã lên bàn thật chưa.
- Bàn 3D SaiGonMonopoly: bóng đổ chỉ tính lại khi gọi `shade()` (nhà cửa đổi, đang có hoạt ảnh). Mặt bàn có chữ dùng `toneMapped: false`, nếu không màu bị ngả. Khối nào dùng chất liệu có nhận sáng thì phải có `normal`, thiếu là đen thui. Các lớp bóng cố ý rất nhạt (`veil`, `UNDER`, `FOOT` trong `board3d.js`, một lớp trong `room()`): chồng nhau đậm lên là thành mảng đen, chủ dự án không chịu; test D8 khoá các số này.
- SaiGonMonopoly có **hai kiểu xây nhà** (`G.rule.spot`): kiểu Sài Gòn xây lẻ từng ô, kiểu gốc xây đều cả bộ. Hỏi "những ô nào dính nhau khi xây, bán, đổi" bằng `SG.unit(G, i)`, đừng dùng `SG.sib(i)`: đã có lần bảng Giao dịch khoá nhầm cả bộ.
- Nút mang lớp `.go` trong `#sheet`, `#bar` là nút phím Space/Enter bấm hộ: nút tốn tiền hay không lùi được (xây nhà, ba cách ra khám) thì **không** mang lớp này.
- Đang có câu hỏi chờ mà mở hộp khác rồi đóng thì câu hỏi phải hiện lại, không thì ván đứng. Thêm hộp mới thì chạy `npx playwright test saigon-popup` (test P3), và khai báo loại phiếu mới trong `tests/saigon-popup.js`.
- Trần của bàn 3D: 45 lượt vẽ (D7), 52 lượt khi bật phố ngoài và 105.000 tam giác (D8). Món nhỏ gộp chung một lượt bằng `medley()`; cây vẽ gần hai trăm lần nên bớt một mặt ở `tree()` lợi hơn bớt ở chỗ khác. Nhà của người chơi cao thấp và đổi màu mái bằng shader (`homeM`, `TIER`), không kéo giãn khối.
- Thanh nút vẽ lại liên tục lúc máy đi thì cú bấm rơi mất: chỉ thay dòng chữ, giữ nguyên nút (`bar()` trong `games/saigon/ui.js`).
- Bản đồ Tàu Xuyên Âu (`#board`) là một SVG cả nghìn nét: phần tử nào có `transform`/`opacity`/`filter` riêng là thêm một mảnh Chrome phải sắp lại ở **mọi** khung hình có chuyển động. Trong `#board` thì tính sẵn toạ độ (`A.rrect`) và dùng `fill-opacity`/`stroke-opacity`; thứ chuyển động đặt ở `#anim`, chạy bằng `element.animate()`.
- Bàn Tàu Xuyên Âu nghiêng 3D bằng CSS: **không dùng `getScreenCTM`**, đổi toạ độ bằng `toMap()`/`toScreen()` trong `games/ttr/ui.js`.
- Phố Geisha vẽ lại cả bàn sau mỗi việc, hoạt ảnh gắn thẳng lên thẻ sẽ bị cắt ngang: dùng `move()` trong `games/geisha/ui.js` (tự chạy tiếp sau khi vẽ lại). Tranh "được thích" `hk<t>-fav.jpg` phải khớp từng nét với `hk<t>.jpg`; cô nào có tranh thì khai trong `A.FAV_ART`.
- Các cô cử động là do `games/geisha/live.js` uốn tranh trên canvas. Chỉ được vẽ ảnh lên canvas, đừng đọc điểm ảnh (`getImageData`), nếu không mở thẳng file sẽ lỗi. Đổi tranh `hk<t>.jpg` thì chỉnh lại toạ độ tay nắm trong `GRIP`.
- Nút đoán của Cận vệ không được `disabled` (luật cho đoán cả lá đã lộ hết; khoá lại sẽ làm kẹt ván 2 người).
- Lá đã dùng hoặc đã bỏ mang lớp `.dead` (xám, `shared/common.css`) và nằm riêng ở góc; lá được dùng lại thì bỏ lớp này cho lên màu.
- Test Thư Tình chờ tới lượt bạn: gọi `youFirst(page)` trước khi bấm bắt đầu, nếu không máy đi trước có thể loại bạn ngay lượt đầu và test chờ mãi.
- Test ép thế bài: gọi `newGame()` và gán trạng thái trong **cùng một** `page.evaluate`, nếu không máy có thể đi xen vào giữa.
- Hết ván phải gọi `Common.setPlaying(false)`, nếu không trang chủ vẫn tưởng đang chơi dở.
- CSS mỗi game có nhiều lớp thiết kế chồng nhau (lớp sau ghi đè lớp trước): sửa ở **cuối file** hoặc tìm quy tắc thắng cuối cùng.
