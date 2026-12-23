---
name: game-testing
description: Chạy, viết hoặc gỡ lỗi test cho các game (test luật bằng node:test, test giao diện bằng Playwright với bot chơi thay người). Dùng khi kiểm tra một thay đổi, khi game bị kẹt/đứng, hoặc khi thêm test cho luật hay game mới.
---

# Kiểm thử game

## Lệnh
| Lệnh | Kiểm tra gì | Thời gian |
|---|---|---|
| `npm test` | `tests/engines.test.js`: hàng trăm ván máy-đấu-máy cho mọi số người, bất biến luật, tình huống dựng tay | ~5 giây |
| `node --test tests/scenarios.test.js` | tình huống nhỏ theo từng trang sách luật, vét cạn cách trả bài (đã nằm trong `npm test`) | ~1 giây |
| `node --test tests/deep.test.js` | tính lại đường dài nhất, nhà ga, điểm, người thắng, điều được biết bằng cách khác hẳn engine rồi so (đã nằm trong `npm test`) | ~2 giây |
| `node --test tests/fair.test.js` | tráo hết bài ẩn, máy phải chọn y như cũ (đã nằm trong `npm test`) | ~7 giây |
| `node --test tests/players.test.js` | 10 kiểu người chơi (liều, ôm bài, bấm loạn…) đấu với nhau; trọng tài có bộ luật viết riêng, thử cả nước sai. `GAMES=20` để chạy nhiều và in thống kê (đã nằm trong `npm test`) | ~4 giây |
| `node --test tests/i18n.test.js` | chữ chưa bọc `tr()` hoặc chưa dịch (đã nằm trong `npm test`) | ~1 giây |
| `npm run test:e2e` | `tests/e2e/`: bot bấm qua giao diện thật, trang chủ mở từng game, bàn 3D bấm trúng, báo lỗi khi thiếu file | ~2 phút |
| `npx playwright test -g "Thư Tình"` | chỉ chạy test có tên khớp | |
| `npm run lint` | ESLint | vài giây |

Playwright dùng Chrome có sẵn trong máy (`channel: 'chrome'`), tự bật `tools/serve.js` ở cổng 8123.

## Bot giao diện (`tests/e2e/bots.js`)
- `__ttrBot(n, level)`, `__llBot(n, level, {rounds})`, `__hkBot(level)`: chọn số người ở màn bắt đầu thật rồi chơi hết ván.
- Nước đi lấy từ AI của chính game, chạy trên **bản sao** `G`, rồi bấm đúng nút như người dùng.
- Trả `{ok:true,...}` hoặc `{stuck:true, key, ...debug}` khi trạng thái đứng yên quá 15 giây. `key` là trạng thái lúc kẹt, `bar/ov/log` là chữ trên màn hình.
- `tests/e2e/fair.spec.js`: tráo hết bài ẩn rồi vẽ lại, HTML phải y hệt. Thêm chỗ hiện bài mới thì chạy file này.
- `tests/e2e/roles.spec.js` đóng vai người chơi: đủ 8 nhân vật, 4 hành động Geisha, bảng trả bài, cả hai thứ tiếng. Ép thế bài thì gọi `newGame()` và gán trạng thái trong cùng một `page.evaluate`.
- `page.waitForFunction(fn, null, { timeout })`: thời gian chờ là tham số thứ **ba**.
- Trang mở với `?fast` để tắt hoạt ảnh. Có 2 test chạy **có hoạt ảnh** để bắt lỗi chỉ xảy ra khi có độ trễ.

## Khi game bị kẹt
1. Đọc `key` + `log` trong kết quả `stuck`: ai đang đến lượt, đang ở bước nào (`phase`, `sub`, `step`, `drawn`), bảng nào đang mở.
2. Tái hiện bằng engine trên Node trước (nhanh hơn trình duyệt): dựng `G` theo tình huống và gọi các hàm hợp lệ (`legalPlays`, `payOptions`, `canUse`).
3. Nếu engine vẫn có nước đi mà UI không cho bấm, xem nút có bị `disabled` sai không (ví dụ nút đoán của Cận vệ).
4. Nếu bot báo kẹt mà màn hình vẫn đang diễn hoạt ảnh dài (2 bảng liền nhau), đưa nội dung bảng vào `key` thay vì tăng thời gian chờ.

## Thêm test cho game mới
- Thêm khối `test(...)` trong `tests/engines.test.js`: chơi nhiều seed, khẳng định ván kết thúc + bất biến (tổng số lá, không âm, người thắng đạt mục tiêu).
- Thêm `__<id>Bot` trong `bots.js` và một ca trong `games.spec.js`, `layout.spec.js`.
