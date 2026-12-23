# Thư Tình Hoàng Cung — luật (kiểu Love Letter bản 16 lá)

Code: `games/loveletter/engine.js`. Đã đối chiếu luật bản 16 lá (12/2026).

## Bộ bài (`LL.COUNTS`, `LL.NAMES`)
| Số | Tên | Lá | Hiệu ứng (hàm `LL.play`) |
|---|---|---|---|
| 1 | Cận vệ | 5 | Đoán lá của 1 đối thủ, **trừ Cận vệ**; đúng thì người đó bị loại |
| 2 | Mục sư | 2 | Xem bài 1 đối thủ (`G.know[p][q]`) |
| 3 | Nam tước | 2 | So **lá còn lại trên tay** (không phải lá Nam tước vừa đánh) với 1 đối thủ, nhỏ hơn bị loại; bằng thì không ai |
| 4 | Cô hầu | 2 | Không ai nhắm vào bạn được đến đầu lượt sau |
| 5 | Hoàng tử | 2 | Chọn 1 người **kể cả mình**: bỏ bài (Công chúa thì bị loại) rồi rút lá mới; hết bộ thì rút **lá bỏ úp** |
| 6 | Nhà vua | 1 | Đổi bài với 1 đối thủ |
| 7 | Nữ bá tước | 1 | Bắt buộc đánh nếu cầm cùng Nhà vua hoặc Hoàng tử (`mustCountess`) |
| 8 | Công chúa | 1 | Bỏ lá này vì bất kỳ lý do gì thì bị loại |

## Vòng chơi
- Xáo 16 lá, bỏ úp 1 lá (`G.removed`). **2 người**: lật ngửa thêm 3 lá không dùng (`G.faceUp`). Mỗi người 1 lá.
- Lượt: rút 1 (`beginTurn`), đánh 1 (`play`). Lá nhắm vào người khác mà mọi đối thủ đều có Cô hầu thì đánh ra không tác dụng (Hoàng tử thì phải chọn chính mình).
- Người bị loại lật ngửa lá đang cầm vào chồng đã đánh của mình (không dùng hiệu ứng).
- Được đoán bất kỳ lá 2–8, **kể cả lá đã lộ hết** (UI chỉ làm mờ nút, không khoá).
- Vòng hết khi còn 1 người, hoặc bộ bài hết sau một lượt: lá cao nhất thắng; hoà thì tổng lá đã bỏ cao hơn thắng; vẫn hoà thì cùng nhận tim (theo bản 2019).
- Người thắng vòng đi trước vòng sau (vòng đầu ngẫu nhiên).

## Thắng ván
Đủ tim trước (`LL.GOAL`): 2 người 7, 3 người 5, 4 người 4. Nhiều người cùng đủ trong một vòng hoà thì cùng thắng.

## AI
`medium`: chấm điểm theo phân bố lá chưa lộ (`distOf` trừ cả lá đã biết trong tay người khác). `hard`: mô phỏng (`cloneSim` chia lại bài chưa biết, xoá điều người khác biết về nhau) rồi chơi thử đến hết vòng.

## Không có trong game
Gián điệp, Tể tướng, bản 21 lá cho 5–6 người.

## Nguồn
Trang ghi trong tên test (`[LL tr.21]`) là trang của sách luật AEG 2012.
- Sách luật: https://web.archive.org/web/2013id_/http://www.alderac.com/tempest/files/2012/09/Love_Letter_Rules_Final.pdf
- Hỏi đáp, bài đánh giá: https://rulespal.com/love-letter/faq · https://www.geekyhobbies.com/?p=52726 · https://en.wikipedia.org/wiki/Love_Letter_(card_game)
