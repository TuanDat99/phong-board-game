---
name: game-ui
description: Sửa giao diện, hoạt ảnh, bố cục điện thoại/máy tính, hiệu ứng 3D hoặc thêm nút cho các game trong dự án (ui.js, style.css, art.js, shared/common.js). Dùng khi việc chạm tới thứ người chơi nhìn thấy hoặc bấm vào.
---

# Sửa giao diện game

## Luồng chuẩn của ui.js
- `act(fn)`: gọi hàm engine → nếu `ok` thì `busy = true`, diễn `G.ev` bằng `animate()` trên bản sao `V`, xong thì `V = snap()`, `renderAll()`, `loop()`.
- `loop()` quyết định bước tiếp: mở bảng chọn (vé, đường hầm), đến lượt máy (`aiMove`) hay chờ người.
- Mọi `await` dài phải kiểm tra lại `if (my !== token) return;` (hoặc `epoch`) vì người chơi có thể thoát giữa chừng.
- Người chơi luôn là số 0. Hết ván: `Common.setPlaying(false)` và hiện nút 🏆 Kết quả để mở lại bảng điểm.

## Common (shared/common.js) — dùng lại, đừng viết mới
`Common.lobby({title, groups, onStart})` màn chọn số người/cấp độ · `Common.launch(urls, start)` màn chờ tải ảnh ·
`Common.toast(msg)` · `Common.sfx('deal'|'flip'|'place'|'piece'|'shuffle'|'train'|'win'|...)` tiếng thật từ `assets/audio`, thiếu thì tự tổng hợp · nhạc nền tự chạy theo `Common.setPlaying(true/false)`, file `music-<id>.mp3` · `Common.fx.banner/burst/ring/shake` ·
`Common.glide(sel, key, draw)` hoạt ảnh FLIP khi vẽ lại · `Common.openGuide({title,pages})` hướng dẫn nhiều trang ·
`Common.store.get/set` lưu lựa chọn · `Common.pause(ms)` · `Common.fx.calm()` true khi tắt hoạt ảnh (`?fast` hoặc giảm chuyển động).

## Bàn 3D của Tàu Xuyên Âu
- `#boardWrap` có `transform: perspective(p) rotateX(th) scale(k)` (hàm `apply3D`, nút `#b3d`, lưu `ttr-3d`).
- Chuột ↔ bản đồ: luôn dùng `toMap(x, y)` / `toScreen(mx, my)` (phép chiếu ngược tự tính). `getScreenCTM` sai khi bàn nghiêng.
- Khối nổi trong SVG: bóng đổ ở nhóm `#shadows` (vẽ dưới mọi tuyến), mặt bên `.side`, vệt sáng `.lit`. Ánh sáng từ góc trên trái.
- Test `tests/e2e/layout.spec.js` kiểm tra mọi thành phố bấm trúng ở cả 3D và phẳng, máy tính và điện thoại.

## CSS
- Mỗi game có nhiều lớp thiết kế chồng nhau trong cùng file: quy tắc ở **cuối file** thường thắng. Tìm hết các chỗ khai báo selector trước khi sửa.
- Bố cục rộng: `@media (min-width:700px) and (min-aspect-ratio:1/1)`. Bố cục điện thoại: `(max-width:699px),(max-aspect-ratio:1/1)`.
- Ảnh trong CSS/JS của trang game: `../../assets/art/<tên>.jpg`.

## SVG
- `<defs>` trong mỗi lá bài phải có id riêng (đếm `uid`), không dùng id cố định.
- Chữ trên bản đồ có viền (`paint-order:stroke`) để đọc được trên nền ảnh.

## Kiểm tra
`npm run test:e2e`, rồi mở `npm start` xem tận mắt ở cả khung rộng và khung điện thoại (375×812).
