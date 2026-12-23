---
name: card-typography-theme
description: Chọn, tải và áp dụng font chữ cho lá bài, vé, bản đồ, tiêu đề của các game trong dự án, bảo đảm đủ dấu tiếng Việt và chạy không cần mạng. Dùng khi đổi font, chữ bị lỗi dấu, bị cắt, khó đọc, hoặc khi làm lá bài cho game mới.
---

# Chữ trên lá bài

## Nguyên tắc
Mỗi game chỉ có **một font giao diện** (Be Vietnam Pro) và **một font trang trí** khai báo ở biến `--disp` trong `index.html` của game. Lá bài được thêm tối đa một font cho phần chữ dài. Không thêm font thứ ba vào khung giao diện: nhiều kiểu chữ cạnh nhau gây rối mắt.
Không viết HOA cả cụm từ, không giãn chữ ở câu dài. Chữ phụ dùng độ đậm 500–600, chỉ tiêu đề và con số mới 700–800.

## Font đang dùng
| Game | Tên lá / tiêu đề | Chữ nội dung | Số | Dịp đặc biệt |
|---|---|---|---|---|
| `loveletter` (hoàng gia châu Âu) | Cormorant Garamond 700 | EB Garamond 600–700 | Cormorant Garamond 700, `lining-nums` | Charm 700 (thắng vòng) |
| `geisha` (Nhật, kiểu Mincho) | Noto Serif 700, giãn chữ `.14em` | Philosopher 700 (tên vật phẩm) | Noto Serif 800 trong dấu tròn viền đôi | |
| `ttr` (đường sắt 1900) | Rokkitt 700–800 (tiêu đề, VÉ ĐÍCH) | Be Vietnam Pro 600 (tên thành phố trên bản đồ và trên vé) | Rokkitt 800 | |

Giao diện chung (nút, thanh trên, hướng dẫn): Be Vietnam Pro. Trang chủ: Playfair Display cho tên game.

## Thêm font mới
1. **Kiểm tra bộ dấu trước**: CSS của Google Fonts phải có khối `/* vietnamese */`. Không có: Arvo, Cinzel, Shippori Mincho. Đừng tin danh sách đề xuất, phải tự mở ra xem.
2. Tải 3 phần `latin`, `latin-ext`, `vietnamese` (.woff2) vào `assets/fonts/`. Chỉ lấy độ đậm sẽ dùng.
3. Khai báo trong `assets/fonts/fonts.css`, giữ nguyên `unicode-range` của từng phần, `font-display: swap`. Không để lại địa chỉ mạng nào.
4. Ghi vào `docs/CREDITS.md` và thêm tên font vào danh sách trong `tests/e2e/audio.spec.js`.

## Áp dụng
- Cỡ chữ trên lá tính theo bề rộng lá: `calc(var(--cw) * .09)`, để lá trên bàn, trên tay và lá phóng to cùng một bố cục.
- Dòng chữ dài nhất là phép thử: "Đàn tam huyền", "Nữ bá tước", "Constantinople ➝ …". Không để chữ bị cắt hoặc rơi sang font hệ thống.
- Chữ trên tranh phải có bóng hoặc dải nền. Chữ luật nhỏ nhất khoảng 9 px, phóng to thì `line-height` khoảng 1.3 và in đậm từ khoá bằng `<b>`.
- Quy tắc CSS đặt ở **cuối** `style.css` của game (các lớp cũ bị ghi đè).

## Kiểm tra
Xem ở 1280×800, 390×844 và lá phóng to, soi riêng các chữ `ệ ứ ỗ Đ ẳ`. Chạy `npm run test:e2e`.
