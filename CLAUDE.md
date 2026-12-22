# Phòng Board Game — ghi chú cho Claude

Ba board game chơi với máy trên trình duyệt, **HTML/CSS/JS thuần, không build, không framework**. Giao diện, chú thích, chữ trong game đều bằng **tiếng Việt**.

| id | Tên trong game | Kiểu luật | Số người |
|---|---|---|---|
| `ttr` | Tàu Xuyên Âu | Ticket to Ride: Europe (hầm, phà, nhà ga) | 2–5 |
| `loveletter` | Thư Tình Hoàng Cung | Love Letter bản 16 lá | 2–4 |
| `geisha` | Phố Geisha | Hanamikoji | 2 |

Tên, tranh (phạm vi công cộng) và bản đồ/vé là **của riêng dự án**. Không chép tên, chữ, hình, bố cục của game gốc.

## Luật: đọc ở đây trước, đừng tra lại trên mạng
`docs/rules/<id>.md`: luật chuẩn đã đối chiếu với luật chính thức, kèm tên hàm trong code và các chỗ "luật nhà".
Chỉ tra web khi file đó không trả lời được. Tra xong thì **ghi kết quả vào file luật** để lần sau khỏi tra.

## Bản đồ thư mục
```
index.html            trang chủ: mở từng game trong <iframe> (hub/hub.js, hub/hub.css)
games/<id>/index.html trang game; engine.js (luật + AI, không đụng DOM), ui.js, art.js (SVG/ảnh), style.css
games/ttr/map.js      thành phố, tuyến, vé, T.layout() hình học tuyến;  map-pos.js: toạ độ SINH TỰ ĐỘNG, đừng đọc/sửa tay
shared/common.js      Common: âm thanh, lobby, launch (màn chờ), fly/glide, toast, guide, store, fx, focus trap
assets/art/           ảnh jpg (trang game dùng đường dẫn ../../assets/art/...)
tests/engines.test.js test luật (node:test);  tests/e2e/*.spec.js test giao diện (Playwright + bot)
tools/serve.js        máy chủ tĩnh không phụ thuộc;  start.cmd: bấm đúp để chơi
docs/                 MỌI tài liệu .md: README.md, ROADMAP.md, rules/ (luật từng game). File .md mới đặt ở đây
                      (ngoại lệ: CLAUDE.md ở gốc và .claude/skills/*/SKILL.md, Claude Code chỉ đọc đúng chỗ đó)
```

## Lệnh
- `npm start` (hoặc `start.cmd`): chạy ở http://127.0.0.1:8080. **Khung xem thử file cục bộ không nạp được JS**: luôn mở qua máy chủ.
- `npm test`: hàng trăm ván máy-đấu-máy + bất biến luật (khoảng 5 giây). Chạy sau mọi lần sửa `engine.js`.
- `npm run test:e2e`: bot bấm qua giao diện thật trên Chrome có sẵn (khoảng 2 phút). Chạy sau khi sửa `ui.js`/CSS/HTML.
- `npm run lint`: ESLint (biến thừa, biến chưa khai báo).
- Thêm `?fast` vào URL để tắt hoạt ảnh (bot và test dùng).

## Quy ước kiến trúc (giữ nguyên khi sửa)
- Trạng thái ván `G` là **JSON thuần** (lưu/khôi phục bằng `JSON.parse(JSON.stringify(G))`). Ngẫu nhiên chỉ qua `rnd(G)` (seed trong `G.seed`): cùng seed thì cùng ván.
- Engine ghi diễn biến vào `G.ev` (`{t:'draw'|'claim'|...}`); UI đọc `G.ev` để diễn hoạt ảnh trên bản sao `V`, xong mới `V = snap()`.
- Hàm hành động trả `{ok:true}` hoặc `{ok:false,msg}`; UI gọi qua `act(fn)` và báo `msg` bằng toast.
- AI 3 mức `easy|medium|hard` chỉ dùng thông tin người đó được biết (không xem bài người khác). Mức khó = mô phỏng Monte Carlo.
- Người chơi luôn là số 0. Chờ bất đồng bộ dùng `epoch`/`token`: đổi ván thì tăng để huỷ các hoạt ảnh cũ.
- Mỗi lá SVG có `<defs>` thì id phải riêng (đếm `uid`), không dùng id cố định.
- Engine chạy được cả trên Node (`typeof window !== 'undefined' ? window : globalThis`).

## Bẫy đã gặp
- Bàn Tàu Xuyên Âu nghiêng 3D bằng CSS: **không dùng `getScreenCTM`**, đổi toạ độ bằng `toMap()`/`toScreen()` trong `games/ttr/ui.js`.
- Nút đoán của Cận vệ không được `disabled` (luật cho đoán cả lá đã lộ hết; khoá lại sẽ làm kẹt ván 2 người).
- Hết ván phải gọi `Common.setPlaying(false)`, nếu không trang chủ vẫn tưởng đang chơi dở.
- CSS mỗi game có nhiều lớp thiết kế chồng nhau (lớp sau ghi đè lớp trước): sửa ở **cuối file** hoặc tìm quy tắc thắng cuối cùng.

## Skill của dự án (`.claude/skills/`)
`board-game-engine` (sửa luật/AI) · `game-ui` (giao diện, hoạt ảnh, 3D) · `game-testing` (test, bot, gỡ kẹt) · `new-board-game` (thêm game mới) · `game-rules-research` (tra và ghi luật).
