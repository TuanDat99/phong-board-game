# Phòng Board Game

Ba board game chơi một mình với máy ngay trên trình duyệt, hướng dẫn tiếng Việt, máy 3 mức Dễ / Trung bình / Khó.

| Game | Kiểu | Người chơi |
|---|---|---|
| **Tàu Xuyên Âu** | xây đường sắt châu Âu (kiểu Ticket to Ride: Europe), bàn nghiêng 3D bật/tắt được | 2–5 |
| **Thư Tình Hoàng Cung** | đoán bài, đánh lừa (kiểu Love Letter) | 2–4 |
| **Phố Geisha** | lấy lòng 7 Geisha (kiểu Hanamikoji) | 2 |

## Chơi
- **Windows:** bấm đúp `start.cmd`. Trình duyệt tự mở http://127.0.0.1:8080. Đóng cửa sổ đen là tắt game.
- **Có Node.js:** `npm start`.

Cần chạy qua máy chủ nhỏ này vì một số trình xem thử không nạp được file JS cục bộ. Nếu file không tải được, màn chờ sẽ báo cách chạy thay vì đứng im.

## Phát triển
```
npm install        # công cụ phát triển (Playwright, ESLint); game không cần thư viện nào
npm test           # test luật: hàng trăm ván máy-đấu-máy
npm run test:e2e   # bot bấm qua giao diện thật trên Chrome có sẵn
npm run lint
npm run check      # cả ba
```
Cấu trúc thư mục, quy ước và bẫy thường gặp: xem [CLAUDE.md](../CLAUDE.md). Luật từng game: [rules/](rules/). Kế hoạch: [ROADMAP.md](ROADMAP.md).

Tranh vẽ dùng tác phẩm phạm vi công cộng; tên, bản đồ và vé do dự án tự thiết kế. Đây không phải sản phẩm của nhà phát hành các game gốc.
