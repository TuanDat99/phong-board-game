---
name: game-juice-animation
description: Thêm hoặc chỉnh hoạt ảnh, hiệu ứng và âm thanh phản hồi (chia bài, tính điểm, thắng vòng, khoảnh khắc đặc biệt) cho các game trong dự án. Dùng khi muốn game "đã tay" hơn, hoặc khi hiệu ứng bị giật, bị sót lại trên màn hình, làm kẹt ván.
---

# Hoạt ảnh và cảm giác chơi

## Hợp đồng an toàn (bắt buộc)
1. `Common.fx.calm()` đúng (`?fast` hoặc "giảm chuyển động") thì **không diễn gì**, trả Promise xong ngay. Test chạy ở chế độ này.
2. Không chỉ trông vào `onfinish`: tab ẩn hoặc phần tử bị gỡ thì nó không tới. Dùng `Common.fx.play` (đã có hẹn giờ dự phòng) thay vì tự viết `el.animate`.
3. Sau **mỗi** `await` phải so lại `token` (ttr) hoặc `epoch` (loveletter, geisha): người chơi có thể đã thoát ván.
4. Phần tử tạm phải tự gỡ. Lớp phủ phải có `pointer-events:none` và `aria-hidden="true"`.
5. Phần tử luôn mang sẵn **trạng thái cuối**, hoạt ảnh chỉ đi *từ* trạng thái cũ tới đó. Bị ngắt giữa chừng thì màn hình vẫn đúng.
6. Chỉ chạy `transform`/`translate`/`scale`/`opacity`/`stroke-dashoffset`. Đừng chạy `width`, `top`, `box-shadow`, `filter: blur`.

## Đồ có sẵn trong `shared/common.js`
| Hàm | Làm gì |
|---|---|
| `fx.play(el, frames, opt)` | chạy một hoạt ảnh, Promise có dự phòng |
| `fx.nope(el)` | lắc đầu "không được", đi kèm `sfx('deny')` |
| `fx.countUp(el, from, to, ms)` | số chạy rồi nảy; `el` phải đang ghi sẵn số cuối |
| `fx.riffle(rect, html, ms)` | xáo bài đan hai nửa tại chỗ chồng bài |
| `fx.ambient('petals'\|'candles'\|'sun', where)` | lớp không khí nền, rất nhẹ, mỗi game một lớp |
| `fx.banner / burst / ring / slash / shake` | biển chữ, hạt bay, vòng loang, vết chém, rung |
| `glide(sel, key, draw)` | lá bài trượt từ chỗ cũ sang chỗ mới khi vẽ lại |
| `sfx(tên, step)` | `step` 0, 1, 2… nâng cao độ theo thang ngũ cung cho chuỗi hành động nối nhau |

Tiếng tổng hợp: `note bell whistle seal clash deny shatter heart win out train click`. Tiếng mới nên có đỉnh từ −5 đến −16 dB, ngang tiếng bài thật.

## Nhịp
- Phản hồi khi bấm: dưới 150 ms. Một lá bay: 300–450 ms. Khoảnh khắc lớn (đấu Nam tước, hết vòng): tối đa 2,5 giây.
- Lượt máy: không thêm hiệu ứng làm người chơi phải chờ lâu hơn. Nhân thời lượng với hệ số tốc độ sẵn có của game.
- Nảy: `cubic-bezier(.34,1.56,.64,1)`. Đi rồi dừng êm: `cubic-bezier(.3,.1,.2,1)`. Nhiều phần tử thì so le 40–90 ms.
- Mỗi lúc chỉ **một** điểm nhấn: đang chấm một cột thì các cột khác mờ đi.

## Điểm nhấn đang có (đừng làm trùng)
- **ttr**: ánh vàng chạy dọc tuyến khi xong vé (`celebrate`, `lightTrail`), cung đứt nét khi rê vào vé (`showArc`), lượt cuối viền thở + còi tàu, đường dài nhất và tuyến mượn nhà ga cuối ván (`showLongest`, `renderEnds`). Vẽ trong SVG `#anim`/`#ends`, không dùng `getScreenCTM`.
- **geisha**: dấu mộc son (`stamp`/`seal`), chấm điểm từng cột dưới đèn (`stage`), báo trước số lá khi rê vào phần chia (`hint`).
- **loveletter**: mũi tên nhắm (`aim`), đấu Nam tước (`duel`), con dấu sáp (`waxSeal`), khiên Cô hầu (`.aura`).

## Kiểm tra
`tests/e2e/effects.spec.js` kiểm tra: không sót phần tử, không chặn chuột, tôn trọng "giảm chuyển động". Sau đó xem tận mắt ở 1280×800 và 390×844, **không** có `?fast`.
