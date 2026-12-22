---
name: game-rules-research
description: Tra, đối chiếu và ghi lại luật board game vào docs/rules/<id>.md. Dùng khi người dùng hỏi luật có đúng không, muốn sửa luật theo bản gốc, hoặc trước khi làm game mới.
---

# Tra và ghi luật

## Thứ tự
1. **Đọc `docs/rules/<id>.md` trước.** Nếu đã trả lời được câu hỏi thì dừng, không tra web (tiết kiệm token).
2. Chỉ khi thiếu: tra web, ưu tiên sách luật của nhà phát hành (PDF chính thức), rồi FAQ/BoardGameGeek. Các trang tóm tắt hay mâu thuẫn nhau ở ca biên (hoà điểm, hết bài, luật bản in khác nhau): ghi rõ nguồn nào nói gì.
3. Đối chiếu với code: tìm hàm theo tên trong file luật, kiểm tra bằng một test tình huống trong `tests/engines.test.js`.
4. **Ghi lại** vào `docs/rules/<id>.md`: luật (ngắn, dạng bảng/gạch đầu dòng), tên hàm tương ứng, tháng đối chiếu, và mục "luật nhà"/"không có trong game" cho chỗ cố ý khác bản gốc.

## Cách viết file luật
- Viết bằng lời của mình, ngắn. Không chép nguyên văn sách luật hay chữ in trên lá bài.
- Mỗi luật đặc biệt kèm tên hàm/biến trong code (`isBlocked`, `mustCountess`, `G.tunnel.ways`...).
- Ca biên phải nêu rõ: hết bài, hoà, người bị loại, nhiều người cùng đạt mục tiêu, luật khác nhau theo số người.

## Mẫu
```
# <Tên game> — luật (kiểu <thể loại/game tham khảo>)
Code: games/<id>/engine.js. Đã đối chiếu <nguồn> (<tháng/năm>).
## Bộ chơi
## Chuẩn bị
## Lượt
## Kết thúc và tính điểm
## Luật nhà / Không có trong game
```
