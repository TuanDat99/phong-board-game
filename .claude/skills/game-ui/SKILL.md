---
name: game-ui
description: Sửa giao diện, hoạt ảnh, bố cục điện thoại/máy tính, hiệu ứng 3D hoặc thêm nút cho các game trong dự án (ui.js, style.css, art.js, shared/common.js). Dùng khi việc chạm tới thứ người chơi nhìn thấy hoặc bấm vào.
---

# Sửa giao diện game

## Phong cách chung (giữ nguyên khi thêm thứ mới)
- **Ít chữ, nhiều biểu tượng**: người chơi tự nhìn là hiểu. Nút ở thanh trên chỉ có biểu tượng, kèm `aria-label` và `title`; lời giải thích dài để trong hướng dẫn hoặc `title`, không đặt thường trực trên bàn.
- Biểu tượng lấy từ `Common.icon(tên)` hoặc thuộc tính HTML `data-ic="tên"` (danh sách: `ICONS` trong `shared/common.js`). Không dùng emoji làm biểu tượng nút.
- Khung nền kính tối, viền mảnh: biến `--glass`, `--hair`, `--hair2`, `--soft`. Màu vàng `--gold` **chỉ** dành cho chỗ người chơi cần bấm hoặc tới lượt. Màu riêng của game: `--acc`.
- Không dùng `backdrop-filter` trên bàn chơi (tụt khung hình); chỉ hoạt ảnh `transform` và `opacity`.
- Chỗ bấm để chọn, bấm lại để bỏ chọn phải bỏ qua cú thứ hai của bấm đúp: `if (Common.again(e)) return;`. Thanh nút còn trên màn hình trong lúc diễn hoạt ảnh nên hàm xử lý nút luôn phải kiểm tra `busy`.
- **Chọn rồi mới xác nhận**: việc tốn bài hoặc mất lượt thì bấm lần đầu chỉ là chọn, đổi ý được, có nút Quay lại; nút vàng mới làm thật (mẫu: `paySheet` trong `games/ttr/ui.js`).
- Lá đã dùng, đã bỏ: lớp `.dead` (xám) và gom ra góc; `.fresh` cho phai màu từ từ, `.regain` cho lên màu khi được dùng lại.
- Mọi chữ bọc `tr('…')`, thêm bản Anh vào `en.js`; xem thử cả `?lang=en` vì chữ Anh dài ngắn khác. Kiểu nút đổi tiếng ở `shared/lang.css`.
- Thoát ván luôn đi qua `Common.confirmQuit` rồi `Common.goHome()`: về thẳng trang chủ, kể cả khi mở game riêng.

## Luồng chuẩn của ui.js
- `act(fn)`: gọi hàm engine → nếu `ok` thì `busy = true`, diễn `G.ev` bằng `animate()` trên bản sao `V`, xong thì `V = snap()`, `renderAll()`, `loop()`.
- `loop()` quyết định bước tiếp: mở bảng chọn (vé, đường hầm), đến lượt máy (`aiMove`) hay chờ người.
- Mọi `await` dài phải kiểm tra lại `if (my !== token) return;` (hoặc `epoch`) vì người chơi có thể thoát giữa chừng.
- Người chơi luôn là số 0. Hết ván: `Common.setPlaying(false)` và hiện nút Kết quả (biểu tượng cúp) để mở lại bảng điểm.

## Common (shared/common.js) — dùng lại, đừng viết mới
`Common.lobby({title, groups, onStart})` màn chọn số người/cấp độ · `Common.launch(urls, start)` màn chờ tải ảnh ·
`Common.toast(msg)` · `Common.sfx('deal'|'flip'|'place'|'piece'|'shuffle'|'train'|'win'|...)` tiếng thật từ `assets/audio`, thiếu thì tự tổng hợp · nhạc nền tự chạy theo `Common.setPlaying(true/false)`, file `music-<id>.mp3` · `Common.fx.*` hiệu ứng (danh sách và quy tắc: skill `game-juice-animation`) ·
`Common.glide(sel, key, draw)` hoạt ảnh FLIP khi vẽ lại · `Common.openGuide({title,pages})` hướng dẫn nhiều trang ·
`Common.store.get/set` lưu lựa chọn · `Common.pause(ms)` · `Common.fx.calm()` true khi tắt hoạt ảnh (`?fast` hoặc giảm chuyển động).

## Common.cards (shared/cards.js) — riêng cho game lá bài
`const T = Common.cards({ card: A.card, hold, pace })` cho Thư Tình, Phố Geisha: `T.fly(lá, từ, tới, {downFrom, downTo, dur, lift, rot, sfx, keep})` · `T.showOv(html, {ms, hold, keep})` · `T.rectOf(khoá)`, `T.deckRect()`, `T.unhold(khoá)` · `T.wait(ms)`, `T.toast(chữ)` · `T.confetti([biểu tượng])` · `T.clear()` khi đổi ván. Lá trên tay tự nghiêng theo chuột. Sửa ở đây là đổi cả hai game.

## Bàn 3D của Tàu Xuyên Âu
- `#boardWrap` có `transform: perspective(p) rotateX(th) scale(k)` (hàm `apply3D`, nút `#b3d`, lưu `ttr-3d`).
- Chuột ↔ bản đồ: luôn dùng `toMap(x, y)` / `toScreen(mx, my)` (phép chiếu ngược tự tính). `getScreenCTM` sai khi bàn nghiêng.
- Tên thành phố nằm ở lớp phẳng `#over > #names`, **ngoài** `#boardWrap`, nên luôn nét và thẳng. `placeNames()` đặt vị trí bằng `toScreen()` và tự né nhau; gọi lại sau mỗi lần bàn đổi góc, phóng to, kéo.
- Tuyến đã có chủ: dải màu ở `#owned`, đoàn tàu khối ở `#trains` (`A.carPiece`, `A.locoPiece`), quầng màu chủ ở `#halo`, khói ở `#smoke` (có cho mọi đoàn tàu, kể cả tàu đặt từ trước). `spot(lọc)` làm sáng mạng lưới của một người, `showArc(vé)` nối hai đầu vé.
- **Lớp nào để gì**: `#board` chỉ vẽ thứ đứng yên. Đầu máy chạy, toa rơi, vòng sáng thành phố, cung vé, chữ +điểm nằm ở `#anim` (SVG riêng chồng lên trên). Trong `#board` không dùng `transform`/`opacity`/`filter` cho từng phần tử (tính sẵn toạ độ, dùng `fill-opacity`): thêm vài trăm cái là máy yếu tụt từ 60 xuống 20 khung/giây. `ui-rules.spec.js` có test đếm.
- Đường điểm 1–100 quanh bàn: `#track` (hàm `layTrack`, `cellAt`, `renderTrack`), bề rộng là `--tk`, cũng chính là viền của `#boardWrap`.
- Khối nổi trong SVG: bóng đổ ở nhóm `#shadows` (vẽ dưới mọi tuyến), mặt bên `.side`, vệt sáng `.lit`. Ánh sáng từ góc trên trái.
- Test `tests/e2e/layout.spec.js` kiểm tra mọi thành phố bấm trúng ở cả 3D và phẳng, máy tính và điện thoại.

## CSS
- Mỗi game có nhiều lớp thiết kế chồng nhau trong cùng file: quy tắc ở **cuối file** thường thắng. Tìm hết các chỗ khai báo selector trước khi sửa.
- Bố cục rộng: `@media (min-width:700px) and (min-aspect-ratio:1/1)`. Bố cục điện thoại: `(max-width:699px),(max-aspect-ratio:1/1)`.
- Ảnh trong CSS/JS của trang game: `../../assets/art/<tên>.jpg`.

## SVG
- `<defs>` trong mỗi lá bài phải có id riêng (đếm `uid`), không dùng id cố định.
- Font và cỡ chữ trên lá bài: skill `card-typography-theme`.
- Chữ trên bản đồ có viền (`paint-order:stroke`) để đọc được trên nền ảnh.

## Kiểm tra
`npm run test:e2e`, rồi mở `npm start` xem tận mắt ở cả khung rộng và khung điện thoại (375×812).
