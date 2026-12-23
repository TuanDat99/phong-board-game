# Phố Geisha — luật (kiểu Hanamikoji, 2 người)

Code: `games/geisha/engine.js`. Đã đối chiếu luật Hanamikoji (12/2026).

## Bộ chơi
- 7 Geisha, điểm Hấp dẫn `HK.VAL = [2,2,2,3,3,4,5]` (tổng 21). Mỗi Geisha có số lá vật phẩm bằng điểm của mình: tổng 21 lá.
- Mỗi người 4 thẻ hành động, mỗi thẻ dùng đúng 1 lần mỗi vòng (`G.used`).

## Vòng (`newRound`)
Xáo 21 lá, bỏ úp 1 lá (`G.removed`), chia mỗi người 6 lá, còn **8 lá** để rút (đủ 4 lượt × 2 người).
Lượt: rút 1 lá (`draw`) rồi dùng 1 hành động (`act`):
| a | Hành động | Lá | Cách làm |
|---|---|---|---|
| 0 | Bí mật | 1 | Úp riêng, cuối vòng mới lật và tính cho mình |
| 1 | Đổi chác | 2 | Úp bỏ, không tính cho ai |
| 2 | Tặng quà | 3 | Lật 3 lá, đối thủ chọn 1 (`respond`), mình nhận 2 |
| 3 | Thi đấu | 4 | Chia 2 cặp (`groups`), đối thủ chọn 1 cặp, mình nhận cặp kia |

## Tính vòng (`scoreRound`)
Sau 4 lượt mỗi người: lật Bí mật. Mỗi Geisha, bên có nhiều lá hơn giành dấu ủng hộ; **hoà hoặc không ai có thì dấu đứng yên** (giữ từ vòng trước).
Thắng (`winnerOf`): **11+ điểm Hấp dẫn** hoặc **4+ Geisha**. Nếu mỗi bên đạt một kiểu, bên 11 điểm thắng. Chưa ai đạt thì vòng mới: dấu giữ nguyên, người đi sau vòng trước đi trước.

## Ghi chú
Một số bản in thêm luật "sau vòng 3 ai nhiều điểm hơn thắng": game **không** dùng luật này (chơi đến khi có người đạt mục tiêu).

## Nguồn
- Sách luật EmperorS4 (2016): https://cdn.1j1ju.com/medias/e0/90/0c-hanamikoji-rulebook.pdf · https://world-of-board-games.com.sg/docs/Hanamikoji.pdf
- Hỏi đáp của người chơi: https://rulespal.com/hanamikoji/faq · https://www.ultraboardgames.com/hanamikoji/game-rules.php
