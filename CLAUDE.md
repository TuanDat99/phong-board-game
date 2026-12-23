# Phòng Board Game — ghi chú cho Claude

Ba board game chơi với máy trên trình duyệt, **HTML/CSS/JS thuần, không build, không framework**. Chú thích, tài liệu và chữ gốc trong game bằng **tiếng Việt**; có bản tiếng Anh (xem mục Hai thứ tiếng).

| id | Tên trong game | Kiểu luật | Số người |
|---|---|---|---|
| `ttr` | Tàu Xuyên Âu | Ticket to Ride: Europe (hầm, phà, nhà ga) | 2–5 |
| `loveletter` | Thư Tình Hoàng Cung | Love Letter bản 16 lá | 2–4 |
| `geisha` | Phố Geisha | Hanamikoji | 2 |

Tên, tranh (phạm vi công cộng, CC0 hoặc tạo bằng AI; nguồn ở `docs/CREDITS.md`) và bản đồ/vé là **của riêng dự án**. Không chép chữ, hình, bố cục của game gốc. Tên tiếng Việt là tên riêng; bản tiếng Anh dùng đúng tên game thật (Ticket to Ride, Love Letter, Hanamikoji) theo quyết định của chủ dự án, kèm ghi chú "không chính thức" ở phần nguồn tranh.

## Hai thứ tiếng (`shared/lang.js`)
- Chữ hiện ra màn hình luôn bọc `tr('…')` bằng tiếng Việt, kể cả chữ không dấu (`tr('Cam')`), rồi thêm bản Anh vào `shared/en.js` hoặc `games/<id>/en.js`. Đoạn dài hoặc chữ trùng nghĩa khác: `tr('…', 'mã')`.
- `npm test` báo chữ chưa bọc hoặc chưa dịch (chỉ nhận ra chữ có dấu). Đừng đặt tên biến cục bộ là `tr`.
- Thử nhanh: thêm `?lang=en` vào URL. Thuật ngữ tiếng Anh theo sách luật gốc.

## Luật: đọc ở đây trước, đừng tra lại trên mạng
`docs/rules/<id>.md`: luật chuẩn đã đối chiếu với luật chính thức, kèm tên hàm trong code và các chỗ "luật nhà".
Chỉ tra web khi file đó không trả lời được. Tra xong thì **ghi kết quả vào file luật** để lần sau khỏi tra.

## Thư mục: điều cần biết
- `games/ttr/map-pos.js`: toạ độ **SINH TỰ ĐỘNG**, đừng đọc hay sửa tay.
- `docs/`: MỌI tài liệu .md (README, ROADMAP, CREDITS, `rules/`). File .md mới đặt ở đây, trừ CLAUDE.md ở gốc và `.claude/skills/*/SKILL.md` (Claude Code chỉ đọc đúng chỗ đó).
- Thêm font, nhạc, âm thanh, ảnh: tải về dự án (game phải chạy được khi không có mạng), chỉ CC0/phạm vi công cộng/OFL, ghi nguồn vào `docs/CREDITS.md`.

## Lệnh
- `npm start` (hoặc `start.cmd`): chạy ở http://127.0.0.1:8080. **Khung xem thử file cục bộ không nạp được JS**: luôn mở qua máy chủ.
- `npm test`: hàng trăm ván máy-đấu-máy + bất biến luật (`engines`), tình huống theo từng trang sách luật (`scenarios`), tính lại bằng cách khác rồi so (`deep`), máy không nhìn trộm (`fair`), 10 kiểu người chơi có trọng tài riêng soát từng nước (`players`), bản dịch (`i18n`); khoảng 10 giây. Chạy sau mọi lần sửa `engine.js`.
- `npm run test:e2e`: bot bấm qua giao diện thật trên Chrome có sẵn (khoảng 2 phút). Chạy sau khi sửa `ui.js`/CSS/HTML.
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
- Bản đồ Tàu Xuyên Âu (`#board`) là một SVG cả nghìn nét: phần tử nào có `transform`/`opacity`/`filter` riêng là thêm một mảnh Chrome phải sắp lại ở **mọi** khung hình có chuyển động. Trong `#board` thì tính sẵn toạ độ (`A.rrect`) và dùng `fill-opacity`/`stroke-opacity`; thứ chuyển động đặt ở `#anim`, chạy bằng `element.animate()`.
- Bàn Tàu Xuyên Âu nghiêng 3D bằng CSS: **không dùng `getScreenCTM`**, đổi toạ độ bằng `toMap()`/`toScreen()` trong `games/ttr/ui.js`.
- Nút đoán của Cận vệ không được `disabled` (luật cho đoán cả lá đã lộ hết; khoá lại sẽ làm kẹt ván 2 người).
- Lá đã dùng hoặc đã bỏ mang lớp `.dead` (xám, `shared/common.css`) và nằm riêng ở góc; lá được dùng lại thì bỏ lớp này cho lên màu.
- Test ép thế bài: gọi `newGame()` và gán trạng thái trong **cùng một** `page.evaluate`, nếu không máy có thể đi xen vào giữa.
- Hết ván phải gọi `Common.setPlaying(false)`, nếu không trang chủ vẫn tưởng đang chơi dở.
- CSS mỗi game có nhiều lớp thiết kế chồng nhau (lớp sau ghi đè lớp trước): sửa ở **cuối file** hoặc tìm quy tắc thắng cuối cùng.
