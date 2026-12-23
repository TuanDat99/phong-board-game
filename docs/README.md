# Phòng Board Game

Bốn board game chơi một mình với máy ngay trên trình duyệt, tiếng Việt hoặc tiếng Anh, máy 3 mức Dễ / Trung bình / Khó.

| Game | Kiểu | Người chơi |
|---|---|---|
| **Tàu Xuyên Âu** | xây đường sắt châu Âu (kiểu Ticket to Ride: Europe), bàn nghiêng 3D bật/tắt được | 2–5 |
| **Thư Tình Hoàng Cung** | đoán bài, đánh lừa (kiểu Love Letter) | 2–4 |
| **Phố Geisha** | lấy lòng 7 Geisha (kiểu Hanamikoji) | 2 |
| **SaiGonMonopoly** | mua phố, xây nhà ở Sài Gòn thập niên 1970 (kiểu Monopoly), bàn 3D hoặc bàn phẳng | 2–4 |

## Chơi ngay, không cần cài

Mở **https://phong-board-game.vercel.app** trên máy tính là chơi được.

## Tải về và chơi (Windows)

**Bước 1. Cài Node.js** (chỉ cần một lần): vào https://nodejs.org, tải bản **LTS**, bấm Next đến hết. Máy đã có Node.js hoặc Python thì bỏ qua bước này.

**Bước 2. Tải game về**, chọn một trong hai cách:

- **Cách dễ, không cần biết Git:** mở https://github.com/TuanDat99/phong-board-game, bấm nút xanh **Code** → **Download ZIP**. Tải xong, chuột phải vào file ZIP → **Extract All…** (Giải nén tất cả). Phải giải nén ra thư mục, đừng chạy ngay trong file ZIP.
- **Dùng Git** (dễ cập nhật về sau):
  ```
  git clone https://github.com/TuanDat99/phong-board-game.git
  ```

**Bước 3. Chơi:** mở thư mục vừa tải, bấm đúp **`start.cmd`**. Trình duyệt tự mở game. Đóng cửa sổ đen là tắt game.

Không cần `npm install`. Tải về rồi thì chơi được cả khi mất mạng.

**Đổi sang tiếng Anh:** bấm **VI | EN** ở góc trên bên phải trang chủ hoặc ở màn bắt đầu ván. Game nhớ lựa chọn cho lần sau.

### Mac / Linux
Cài Node.js, mở Terminal trong thư mục game rồi chạy `npm start`.

### Cập nhật bản mới
- Tải bằng ZIP: tải lại ZIP mới và giải nén.
- Tải bằng Git: chạy `git pull` trong thư mục game.

### Gặp lỗi?
| Hiện tượng | Cách xử lý |
|---|---|
| Link GitHub báo **404** | Kho đang để riêng tư: nhờ chủ kho mời tài khoản GitHub của bạn, rồi đăng nhập và mở lại link |
| Windows hiện bảng xanh "Windows protected your PC" | Bấm **More info** → **Run anyway** (file tải từ mạng hay bị hỏi như vậy) |
| Cửa sổ đen báo "Can cai Node.js" | Làm lại Bước 1, rồi mở lại `start.cmd` |
| Trình duyệt không tự mở | Mở địa chỉ `http://127.0.0.1:...` hiện trong cửa sổ đen |
| Mở thẳng `index.html` mà không chơi được | Hãy mở bằng `start.cmd`, game cần máy chủ nhỏ đi kèm |
| Không nghe thấy gì | Bấm nút hình loa (tiếng bài) và hình nốt nhạc (nhạc nền) ở góc trên bên phải khi vào game |

## Phát triển
```
npm install        # công cụ phát triển (Playwright, ESLint); game không cần thư viện nào
npm test           # test luật: hàng trăm ván máy-đấu-máy, tình huống theo sách luật, máy không nhìn trộm bài, bản dịch
npm run test:e2e   # bot bấm qua giao diện thật trên Chrome có sẵn
npm run lint
npm run check      # cả ba
```
Cấu trúc thư mục, quy ước và bẫy thường gặp: xem [CLAUDE.md](../CLAUDE.md). Luật từng game: [rules/](rules/). Kế hoạch: [ROADMAP.md](ROADMAP.md).

Tranh là tác phẩm phạm vi công cộng, ảnh CC0 hoặc tranh tạo bằng AI cho dự án; nguồn tranh, font, nhạc và âm thanh: [CREDITS.md](CREDITS.md); tên, bản đồ và vé do dự án tự thiết kế. Đây không phải sản phẩm của nhà phát hành các game gốc.
