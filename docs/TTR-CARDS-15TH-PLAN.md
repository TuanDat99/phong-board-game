# Kế Hoạch Thiết Kế Bộ Thẻ Toa Tàu Hoài Cổ (Tàu Xuyên Âu — Phong Cách 15th Anniversary 1900s)

> Tài liệu thiết kế mỹ thuật, bộ prompt Nano Banana và phương án tích hợp bộ thẻ bài cổ điển phong cách **châu Âu đầu thế kỷ 20 (khắc đồng + màu nước hoài cổ trên nền giấy vải linen)** cho game **Tàu Xuyên Âu (`games/ttr/`)** — đồng bộ hoàn toàn với bản đồ giấy da sepia 1900s đã nâng cấp.
>
> *Nguyên tắc bản quyền: Lấy cảm hứng thẩm mỹ từ tranh khắc đường sắt châu Âu 1900s (linen cardstock, khung uốn lượn Art Nouveau, nét khắc bút sắt); mọi hình vẽ được tạo mới riêng cho dự án (không scan hay dùng ảnh thương mại).*

---

## 1. Phân Tích Mỹ Thuật Từ Ảnh Mẫu (Style Direction)

### 1.1 Mặt trước 9 loại thẻ toa tàu (8 màu + Đầu máy cầu vồng)
Khác với kiểu vector phẳng hiện tại, bộ thẻ mới dùng **tranh khắc nét bút sắt + màu nước hoài cổ (vintage copperplate etching & watercolor wash)** trên nền **giấy vải linen (`linen cardstock`)**:
- **Viền ngoài**: Bo góc giấy kem vải linen (`#f4efe2`) sạch sẽ, tinh tế.
- **Khung Art Nouveau vàng đồng**: Các dải uốn lượn mềm mại màu vàng đất/đồng cũ (`#c99c4e`) viền mực nâu sepia (`#3b2514`) ôm lấy 4 góc thẻ, tỏa nhẹ vào lòng thẻ.
- **Biểu tượng mù màu nhỏ gọn tại 4 góc**: Đặt tinh tế ngay bên trong 4 hoa văn góc vàng đồng (không dùng vòng tròn to thô đè lên tranh), vẫn giữ đúng ký hiệu hiện có của game (`T.SYM`) để người khó phân biệt màu nhận diện tức thì.
- **Nền màu nước tỏa sáng từ tâm (Radial Vintage Wash)**: Ở giữa sáng ấm để làm nổi chi tiết khắc đen của toa tàu, đậm dần về 4 góc, phủ vân vải linen rất mảnh.
- **Tàu khắc nét bút sắt 1900s đứng trên đường ray mảnh**: Mỗi màu là một **kiểu toa tàu châu Âu 1900s** riêng biệt, chi tiết bánh nan hoa, khớp nối giảm chấn kiểu châu Âu (buffers), ván gỗ/đinh tán sắt rõ ràng:

| File mục tiêu | Màu game (`T.COLORS`) | Kiểu toa châu Âu 1900s | Bảng màu nền hoài cổ (Tâm → Viền) | Ký hiệu góc |
| :--- | :--- | :--- | :--- | :---: |
| `ttr-red.jpg` | `red` (Đỏ) | **Toa chở than mở (Open Coal Gondola)** chất 2 đống than đen | Đỏ gạch son `#d86548` → `#96281c` | `●` |
| `ttr-orange.jpg` | `orange` (Cam) | **Toa chở thùng rượu/bồn gỗ đôi (Twin-Vat Wine Car)** | Cam đất mật `#e29746` → `#b2521b` | `◎` |
| `ttr-yellow.jpg` | `yellow` (Vàng) | **Toa hàng thùng gỗ kín (Slatted Wooden Boxcar)** | Vàng mù tạt kem `#e7d478` → `#c29e2e` | `▲` |
| `ttr-green.jpg` | `green` (Xanh lá) | **Toa hành khách gỗ hạng hai (2nd-Class Coach)** 4 cửa sổ | Xanh ô-liu cổ `#bcd062` → `#76932e` | `✚` |
| `ttr-blue.jpg` | `blue` (Xanh dương) | **Toa giường nằm Orient Express (Sleeper Coach)** nhiều cửa sổ nhỏ | Xanh da trời cổ `#74a5cc` → `#2a5d91` | `☾` |
| `ttr-purple.jpg` | `purple` (Tím) | **Toa bưu kiện / hành lý cổ (Mail & Baggage Van)** | Tím oải hương bụi `#c498be` → `#8a5485` | `♣` |
| `ttr-black.jpg` | `black` (Đen) | **Toa phễu sắt chở quặng (Iron Hopper Wagon)** | Xám chì sepia `#6d655b` → `#2a2622` | `◆` |
| `ttr-white.jpg` | `white` (Trắng) | **Toa lạnh chở sữa gỗ trắng (Timber Reefer Van)** | Trắng ngà cổ `#ede7d8` → `#bab29e` | `❄` |
| `ttr-loco.jpg` | `loco` (Đầu máy) | **Đầu máy hơi nước châu Âu 1900s** nồi hơi đồng & khói trắng | Cầu vồng màu nước pastel cổ (hồng đất–vàng mật–xanh rêu–xanh lam–tím oải hương) | `★` |

### 1.2 Mặt lưng thẻ toa tàu (`ttr-back.jpg`) & Lưng vé đích (`ttr-tback.jpg`)
- **`ttr-back.jpg` (Lưng thẻ toa tàu — theo đúng ảnh 2)**:
  - Khung giấy kem vải linen bo góc, **4 góc hoa văn Art Nouveau vàng đồng đính 4 viên ngọc tròn xanh chàm (Prussian blue cabochon)**.
  - Toàn bộ lòng lá là **tranh khắc nét chéo bút sắt màu xanh chàm / thép cổ (`#2b4663` → `#5f7d99`)** vẽ **đầu máy hơi nước châu Âu 1900s lao thẳng từ chính diện** ra khỏi đám mây hơi nước, phía sau là các tia sáng đèn pha khắc cổ điển!
- **`ttr-tback.jpg` (Lưng thẻ Vé Đích)**:
  - Đồng bộ chất liệu vải linen & khung Art Nouveau 4 góc, nhưng tông **vàng hổ phách – nâu đồng (`#d99532` → `#8c4c14`)** với tranh khắc đồng đầu máy cổ + ô bảng tên cổ điển (dễ phân biệt ngay chồng Vé Đích với chồng Thẻ Toa Tàu ở chợ thẻ!).

---

## 2. Quy Trình Tạo Ảnh Bằng Nano Banana (Chỉ Tốn Đúng 2 Lượt Tạo Ảnh)

> *Lưu ý: Do Nano Banana vừa chạm quota phiên sáng (tự mở lại sau ~4 tiếng), bộ prompt dưới đây đã viết chuẩn sẵn để khi quota mở lại (hoặc sau khi hoàn tất game SaiGonMonopoly) chỉ cần chạy đúng **2 lượt** là có đủ toàn bộ **11 file ảnh**!*

### Lượt 1 — Tạo bảng 9 mặt thẻ toa tàu (`ttr_cards_sheet.jpg`, lưới `3×3`, khổ `16:9` hoặc `3:2`)
- **Prompt chuẩn**:
  > Generate a crisp, high-resolution 3x3 grid (9 equal horizontal landscape train cards, aspect ratio ~1.56:1 each, separated by clean straight neutral dark-gray gutters, pure flat 90-degree top-down scan with zero tilt) of vintage 1900s European board game train cards in classic antique linen-cardstock engraving & muted watercolor wash style (NO text, NO words, NO numbers):
  > Every card features a clean rounded warm-ivory linen cardstock margin, flowing hand-painted antique-gold Art Nouveau corner scrollwork frames, a soft radial vintage watercolor wash with subtle linen weave texture, a crisp thin horizontal engraved railway track near the bottom, and a finely crosshatched 1900s European pen-and-ink etched railway car centered in profile:
  > - Row 1 Col 1 (Red): Venetian vermilion-red wash, open coal gondola wagon heaped with coal, tiny crimson accents in the 4 gold corner scrolls.
  > - Row 1 Col 2 (Orange): Burnt ochre-orange wash, vintage European twin-barrel wooden wine tanker flatcar, tiny orange accents in the 4 gold corner scrolls.
  > - Row 1 Col 3 (Yellow): Vintage mustard-gold wash, slatted wooden European boxcar, tiny yellow accents in the 4 gold corner scrolls.
  > - Row 2 Col 1 (Green): Antique olive-chartreuse green wash, 1900s wooden 4-window passenger compartment coach, tiny olive-green leaf accents in the 4 gold corner scrolls.
  > - Row 2 Col 2 (Blue): Dusty cerulean-steel blue wash, classic deep-blue Orient Express sleeping passenger carriage with many small windows, tiny blue accents in the 4 gold corner scrolls.
  > - Row 2 Col 3 (Purple): Dusty mauve-lavender wash, vintage European mail & luggage van, tiny plum accents in the 4 gold corner scrolls.
  > - Row 3 Col 1 (Black): Charcoal-sepia dark gray wash, iron coal hopper wagon, tiny dark diamond accents in the 4 gold corner scrolls.
  > - Row 3 Col 2 (White): Warm antique ivory-parchment wash, vintage white-timber reefer/milk wagon, tiny silver-white accents in the 4 gold corner scrolls.
  > - Row 3 Col 3 (Wildcard Locomotive): Soft vintage muted rainbow watercolor wash (dusty rose, antique gold, sage green, Prussian blue, muted violet), intricately etched 1900s European brass-and-iron steam locomotive facing left with gentle puff of steam, tiny gold star accents in the 4 corner scrolls.
  > Strictly flat top-down 3x3 grid, museum-grade 1900s European copperplate illustration quality, ZERO text, ZERO watermarks.

### Lượt 2 — Tạo bảng 2 mặt lưng bài (`ttr_backs_sheet.jpg`, lưới `1×2`, khổ `16:9`)
- **Prompt chuẩn**:
  > Generate a crisp, high-resolution 1x2 side-by-side layout (2 equal vertical portrait playing-card backs, pure flat 90-degree top-down view, separated by a clean dark neutral gutter, ZERO text, ZERO watermarks) in antique 1900s European copperplate engraving & linen-cardstock style:
  > - Left Card (Train Card Back): Rounded warm-ivory linen cardstock margin, flowing hand-painted antique-gold Art Nouveau corner scrollwork frames studded with 4 round Prussian-blue enamel cabochon gems in the corners, enclosing a dramatic pen-and-ink crosshatched indigo-blue (#264360) engraving of a 1900s European steam locomotive charging straight head-on out of billowing steam clouds with subtle engraved starburst light beams behind the smokestack.
  > - Right Card (Destination Ticket Back): Matching rounded warm-ivory linen cardstock margin and antique-gold Art Nouveau scrollwork corners studded with 4 ruby-amber gems, enclosing a warm antique amber-ochre & burnt-sienna (#c47820) copperplate engraving of a vintage European arched stone railway viaduct & tiny crossing steam train inside an ornate oval cartouche.

### Cắt & tối ưu lưu vào `assets/art/`
- Từ `ttr_cards_sheet.jpg` → cắt 9 file `assets/art/ttr-{red,orange,yellow,green,blue,purple,black,white,loco}.jpg` kích thước **`420×270`** (tỉ lệ `150:96`), chất lượng JPEG 86 (~18–24KB/ảnh).
- Từ `ttr_backs_sheet.jpg` → cắt & xoay ngang `assets/art/ttr-back.jpg` (`420×270`) và `assets/art/ttr-tback.jpg` (`420×270`).
- **Tổng dung lượng cả 11 ảnh chỉ `~220KB`** — tải tức thì qua `Common.launch` mà không làm chậm màn hình chờ!

---

## 3. Kế Hoạch Tích Hợp Vào Code (Giao Claude Code Sau Khi Tạo Xong 11 Ảnh)

1. **`games/ttr/art.js`**:
   - Trong `A.card(c, portrait)`:
     - Vẫn giữ thẻ `<svg class="tc" viewBox="0 0 150 96">` (và `96 150` xoay `90°` cho `portrait` — **dùng chung đúng 1 file ảnh ngang `../../assets/art/ttr-<c>.jpg`**, không cần nhân đôi file!).
     - Bên trong `<svg>`: chèn `<image href="../../assets/art/ttr-' + c + '.jpg" width="150" height="96" preserveAspectRatio="xMidYMid slice"/>` có bo góc `<clipPath>` id duy nhất (`++uid` — đảm bảo không trùng id SVG `<defs>`!) + **giữ 2 huy hiệu ký hiệu mù màu nhỏ gọn** ở 2 góc (nhỏ tinh tế hòa cùng hoa văn góc vàng đồng, giúp người chơi nhìn phát nhận màu ngay cả trên màn hình điện thoại nhỏ!).
   - Trong `A.back(portrait)`: dùng `<image href="../../assets/art/ttr-back.jpg" .../>` (xoay 90° tự động khi `portrait`).
   - Trong `A.ticketBack()`: dùng `<image href="../../assets/art/ttr-tback.jpg" .../>` + dải chữ `tr('VÉ ĐÍCH')` nhỏ sắc nét phía dưới (để hỗ trợ song ngữ Việt/Anh `VÉ ĐÍCH` / `TICKETS` mà không cần vẽ chữ chết lên ảnh!).
2. **`games/ttr/ui.js`**:
   - Bổ sung 11 đường dẫn `../../assets/art/ttr-*.jpg` vào mảng preload của `Common.launch([...], start)` để mọi lá bài giải mã sẵn 100% trước khi vào bàn (không nhấp nháy lúc lật/bay bài!).
3. **`docs/CREDITS.md` & Kiểm thử**:
   - Ghi nguồn bộ tranh thẻ Tàu Xuyên Âu (tạo riêng cho dự án) vào `docs/CREDITS.md`.
   - Chạy lại toàn bộ `npm run lint`, `npm test`, và `npm run test:e2e` (đặc biệt `ui-rules.spec.js` kiểm tra 0 ảnh lỗi & 0 trùng SVG `<defs>` id, `layout.spec.js` Desktop + Mobile, và `buttons.spec.js`)!

---

## 4. Trạng Thái Thực Hiện
- [x] Phân tích ảnh mẫu 15th Anniversary & hoàn thiện spec màu sắc, 9 kiểu toa, 2 lưng bài và bộ prompt Nano Banana.
- [ ] Chạy 2 lượt Nano Banana tạo `ttr_cards_sheet.jpg` & `ttr_backs_sheet.jpg` (khi quota Nano Banana mở lại sau ~4 tiếng, hoặc khi bạn quay lại sau game SaiGonMonopoly).
- [ ] Cắt & kiểm tra 11 file ảnh `assets/art/ttr-*.jpg` → chuyển Claude Code lắp vào `games/ttr/art.js` & `ui.js`.
