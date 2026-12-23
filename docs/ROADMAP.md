# Kế hoạch & Lộ trình phát triển — Phòng Board Game

Tài liệu ghi chú các hạng mục cần xử lý và hướng nâng cấp cho project **Phòng Board Game** (Tàu Xuyên Âu, Phố Geisha, Thư Tình Hoàng Cung, SaiGonMonopoly) để dùng làm cơ sở lập plan chi tiết sau này.

> **Hiện trạng dự án**: Đã tổ chức gọn theo cấu trúc `hub/`, `shared/`, `games/{ttr,geisha,loveletter,saigon}/`, `assets/art/`, `tools/`, `tests/`, `docs/`. `npm run lint` sạch, bộ test engine (`npm test`) và test giao diện (`npm run test:e2e`) đều đạt. Không cần cài thêm framework hay ứng dụng ngoài để chạy game.

---

## 1. Lỗi nhỏ & Nợ kỹ thuật

### Đã xử lý xong
- [x] **Script `npm run check`**: đã cấu hình lại chạy đầy đủ lint + test luật + test giao diện.
- [x] **Thư Tình Hoàng Cung — cầm 2 lá giống nhau đánh lá thứ 2 (`i = 1`)**: đã sửa trong `games/loveletter/engine.js` và thêm test.
- [x] **Thư Tình Hoàng Cung — nút Cận vệ, lá bay từ `removed`, tri thức AI, trùng SVG `id` (`lb`, `lp`, `llg`)**: đã sửa xong.
- [x] **Tàu Xuyên Âu — đường hầm lật 2 lần, chọn trả phụ phí đường hầm, `bestStations` ưu tiên số vé hoàn thành, `renderTickets` tính nhà ga, `reshuffle`, `keepTickets` chống trùng, random người đi trước, `longestPath` giới hạn bước, typo `.players .heap`**: đã sửa xong.
- [x] **Phố Geisha — `setPlaying(false)`, hướng dẫn `8 lá`, bảng chưa lộ, kiểm tra biên `groups` trong Thi đấu, trùng SVG `id`**: đã sửa xong.
- [x] **Dùng chung — nút `🏆 Kết quả`, focus-trap phím `Tab` trong modal, kiểm tra `postMessage` từ trang chủ, dọn code thừa**: đã sửa xong.

### Còn tồn đọng (ưu tiên thấp)
- [ ] **Dọn CSS chồng đè nhiều thế hệ thiết kế** (`games/ttr/style.css`, `games/geisha/style.css`, `games/loveletter/style.css`): gom gọn các block rule cũ bị ghi đè ở cuối file và xóa các class cũ không còn dùng (cần chạy `npm run test:e2e` kỹ sau khi dọn để tránh vỡ layout).

---

## 2. Hoàn thiện bản chơi Offline / 1 mình (Không cần cài thêm app/lib)

- [x] **Tiếng Anh**: nút VI | EN ở trang chủ và màn bắt đầu ván; chữ dịch ở `shared/en.js`, `games/<id>/en.js`.
- [x] **Tự host font chữ (100% offline)**: Tải các font `.woff2` về `assets/fonts/` và khai báo `@font-face` thay vì link Google Fonts online trong 4 file HTML.
- [ ] **Chuyển thành PWA**: Thêm `manifest.json`, icon ứng dụng và Service Worker (`sw.js`) để người chơi có thể cài trực tiếp lên màn hình điện thoại/máy tính, chơi full-screen và cache toàn bộ ảnh/font khi mất mạng.
- [ ] **Thống kê ván đấu cục bộ (`localStorage`)**: Ghi lại số trận đã chơi, tỷ lệ thắng theo từng game và từng mức độ (Dễ / Trung bình / Khó) ngay trên trình duyệt — không cần backend.
- [x] **Âm thanh & nhạc nền (tùy chọn)**: Thêm vài file `.ogg`/`.mp3` nhẹ (nhạc nền có nút bật/tắt riêng, tiếng xào/đặt bài thật) song song với Web Audio SFX hiện có.

---

## 3. Phát hành lên Web (Chia sẻ link chơi ngay, không cần chạy `start.cmd`)

- [x] **Đưa game lên web**: https://phong-board-game.vercel.app (Vercel gói miễn phí, dự án `phong-board-game`, nối với nhánh `main` trên GitHub). Cấu hình ở `vercel.json`; những thứ không đưa lên ghi ở `.vercelignore`.
- [ ] **Siết kiểm tra `postMessage` origin** (`hub/hub.js`, `shared/common.js`): dùng `location.origin` khi chạy trên `http://`/`https://` (chỉ fallback `'*'` khi chạy qua `file://`).

---

## 4. Mở rộng tương lai (Chỉ làm khi có nhu cầu)

*Mục này mới cần liên kết dịch vụ/backend bên ngoài:*

- [ ] **Chơi online nhiều người thật (PvP theo mã phòng)**:
  - Tận dụng việc cả 4 engine đã tách hoàn toàn khỏi DOM và dùng state JSON thuần.
  - Công nghệ gợi ý: **WebSocket (`ws` / Socket.IO)**, **PartyKit**, hoặc **Supabase Realtime / Firebase**.
- [ ] **Đăng nhập & đồng bộ thành tích đa thiết bị**:
  - Công nghệ gợi ý: **Supabase** hoặc **Firebase**.
- [ ] **Mở rộng nội dung game**:
  - Thư Tình Hoàng Cung: thêm chế độ bản 2019 (21 lá, Gián điệp & Tể tướng, tối đa 6 người).
  - [x] Board game thứ 4: SaiGonMonopoly (`games/saigon/`), bàn 3D, 2–4 người.
