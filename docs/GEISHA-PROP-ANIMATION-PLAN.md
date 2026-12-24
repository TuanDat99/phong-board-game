# Kế hoạch Hoạt ảnh Cử chỉ & Đạo cụ trên Thẻ 7 Geisha (*Living Card Props & Sprite Sheets*)

Ngày lập: 25/12/2026 · Bổ sung nối tiếp `docs/GEISHA-UPGRADE-PLAN.md` theo yêu cầu chủ dự án: *"animation mấy cô gái trên thẻ, kiểu cười khúc khích đưa tay gảy đàn… dựa trên công cụ cô gái cầm trong ảnh"*.

> **Tình trạng hiện tại**: Claude Code đã cài xong nền mới, chân dung cô Lan (`hk1.jpg`) và 5 ảnh trạng thái "Được thích" (`hk0/2/4/5/6-fav.jpg`, chuyển biểu cảm tĩnh ↔ cười rạng rỡ). Tuy nhiên **chưa có chuyển động cử chỉ/đạo cụ riêng cho từng cô**; đồng thời máy chủ Nano Banana vừa chạm giới hạn quota/tải (`HTTP 429 RESOURCE_EXHAUSTED` / `HTTP 503`) sau 8 ảnh vừa tạo, chưa vẽ ngay được bộ Sprite Sheet 4 khung.
>
> Kế hoạch dưới đây chia làm **2 tầng tương thích ngược 100%**: **Tầng 1** làm sống động ngay cả 7 cô theo đúng đạo cụ đang cầm (thuần CSS/SVG/WAAPI 60 FPS), và **Tầng 2** mở sẵn khung cắm **Sprite Sheet 2×2 (`hk{t}-sheet.jpg`)** để khi Nano Banana có lại quota thì thả ảnh vào là cử động tay/quạt/đàn/mặt nạ thật chạy ngay không phải sửa UI!

---

## Tầng 1 — Hiệu ứng Cười Khúc Khích & Đạo cụ Riêng cho 7 Geisha (Làm được ngay, 60 FPS)

Cắm trực tiếp vào cấu trúc `.gcard` + `.g-art` + `A.MOOD` (`charmed` / `rival`) trong `games/geisha/art.js`, `style.css`, `ui.js`:

### 1.1 Nhịp cười khúc khích (`giggle-bob`)
- Kích hoạt khi Geisha **nhận quà (`doRespond`)**, **giành dấu ủng hộ (`showRoundEnd`)**, hoặc khi người chơi **rê chuột phóng to thẻ (`.zoomcard`)**:
  - `.g-art` chạy 2 nhịp nhún nghiêng siêu dịu kiểu cười khúc khích:
    ```css
    @keyframes hkGiggle {
      0%, 100% { transform: scale(1) translateY(0) rotate(0deg); }
      22% { transform: scale(1.035) translateY(-2.5px) rotate(1.1deg); }
      45% { transform: scale(1.02) translateY(0.5px) rotate(-0.8deg); }
      68% { transform: scale(1.04) translateY(-2px) rotate(0.7deg); }
    }
    ```
  - Kết hợp crossfade lớp `.g-fav` (nở nụ cười + má ửng hồng) tạo cảm giác nhân vật thực sự đang bật cười đáp lại người chơi.

### 1.2 Lớp hiệu ứng Đạo cụ riêng (`.g-prop`, 1 thẻ `<svg class="g-prop" viewBox="0 0 200 300" aria-hidden="true">` trên mỗi `.gcard`)
Tọa độ SVG khớp chính xác vị trí đạo cụ trên tranh `600×900` (`200×300`), `pointer-events: none`, `overflow: hidden` bên trong `.gcard` (0 nguy cơ tràn ngang), **chỉ chạy hoạt ảnh khi `.gcard.charmed`, `.gcard.gift-pop`, `.col.now` hoặc trong `.zoomcard`**, và **tắt hoàn toàn khi `prefers-reduced-motion: reduce` hoặc `?fast`**:

| Geisha | Đạo cụ trong tranh | Vùng tọa độ (`viewBox 200×300`) | Hoạt ảnh đạo cụ (SVG + CSS GPU `transform`/`opacity`/`stroke-dashoffset`) |
|---|---|---|---|
| `hk0` **Mai** (2đ) | Quạt xếp cam-vàng | `(65, 175)` vùng cánh quạt | 2 vệt gió cong vàng-cam lướt nhẹ từ mép quạt + 3 chiếc lá phong nhỏ xoay bay lên góc trái-phải |
| `hk1` **Lan** (2đ) | Chén trà matcha | `(62, 165)` miệng chén trà | 2 làn khói trà mềm bán trong suốt uốn lượn bay lên êm dịu (`stroke-dashoffset` + `translateY`) + chấm sáng tử đằng |
| `hk2` **Cúc** (2đ) | Bút lông & cuộn thư | `(44, 158)` đầu bút & dòng mực | Tia bụi vàng mảnh chạy lướt theo đường mực chữ thư pháp + 3 đốm sáng vàng bùng nhẹ quanh đầu bút |
| `hk3` **Đào** (3đ) | Cành hoa anh đào | `(74, 138)` chùm hoa trên tay | 4 cánh hoa anh đào hồng phấn tách ra trực tiếp từ cành hoa trôi chéo lên + ánh sáng dịu quanh cánh hoa |
| `hk4` **Trúc** (3đ) | Sáo trúc ngang | `(58, 128)` đầu sáo & lỗ bấm | Dải sóng âm mảnh vàng-ngọc + 2 ký hiệu nốt sáng nhỏ bay uốn lượn ra từ ống sáo (đồng bộ âm `note` Koto) |
| `hk5` **Tùng** (4đ) | Đàn tam huyền *Shamisen* | `(98, 198)` mặt đàn & dây đàn | Đường sáng dọc 3 dây đàn rung lóe (`opacity` + `scaleY`) + 3 vòng sóng hòa âm nhỏ bung ra đúng lúc gảy dây! |
| `hk6` **Anh** (5đ) | Mặt nạ cáo *Kitsune* & đèn lồng | `(52, 122)` mặt nạ & `(158, 132)` đèn lồng | Hoa văn đỏ trên mặt nạ cáo lóe sáng vàng-son bí ẩn + 2 đốm hào quang ấm nhấp nháy dịu trên 2 chiếc đèn lồng phố Hanamikoji |

> **An toàn hiệu năng**: Toàn bộ `.g-prop` nằm ẩn (`display: none`) khi thẻ ở trạng thái trung lập; chỉ hiện và chạy nhẹ trên thẻ đang được bạn chinh phục (`charmed`) hoặc lúc tương tác (nhận quà / chấm điểm / zoom). Không tạo DOM mới liên tục, 0 ảnh hưởng draw call hay FPS.

---

## Tầng 2 — Khung Cắm Sẵn Sprite Sheet 2×2 (`hk{t}-sheet.jpg`) cho Chuyển động Tay & Đạo cụ Thật

Khi Nano Banana mở lại quota (hoặc khi tạo bộ ảnh bằng API riêng), ta tạo 7 tấm lưới **2×2 = 4 khung hình hành động** (`1200×1800`, mỗi ô `600×900` khóa chặt vị trí đầu, tóc, nền để chỉ cử động tay, đạo cụ và biểu cảm):

### 2.1 Kịch bản 4 khung hình chuẩn cho 7 cô
1. **Mai (`hk0-sheet.jpg` — Quạt xếp)**: (1) Tư thế gốc → (2) Đưa quạt khẽ che nửa miệng, mắt cười cong tinh nghịch → (3) Nghiêng nhẹ phe phẩy quạt bung lá phong sáng → (4) Hạ nhẹ quạt, cười rạng rỡ.
2. **Lan (`hk1-sheet.jpg` — Chén trà)**: (1) Tư thế gốc → (2) Nâng nhẹ chén trà lên gần môi → (3) Khẽ mỉm cười thưởng hương trà, khói xanh-vàng uốn lượn → (4) Hạ nhẹ tay, mỉm cười ấm áp.
3. **Cúc (`hk2-sheet.jpg` — Thư pháp)**: (1) Tư thế gốc → (2) Nhấc nhẹ cổ tay cầm bút lông → (3) Đưa bút lướt nét thư pháp phát ánh bụi vàng trên cuộn giấy → (4) Dừng bút, ngước mắt cười dịu.
4. **Đào (`hk3-sheet.jpg` — Hoa anh đào)**: (1) Tư thế gốc → (2) Nghiêng đầu đưa cành hoa anh đào sát má → (3) Bật cười khúc khích giữa cơn mưa cánh hoa phát sáng → (4) Mỉm cười lấp lánh.
5. **Trúc (`hk4-sheet.jpg` — Sáo trúc)**: (1) Tư thế gốc → (2) Các ngón tay nhấc bấm nhịp trên lỗ sáo → (3) Mắt cười cong hình trăng khuyết, luồng sáng giai điệu bay ra từ ống sáo → (4) Hạ nhịp cười dịu.
6. **Tùng (`hk5-sheet.jpg` — Đàn tam huyền)**: (1) Tư thế gốc → (2) Tay phải cầm miếng gảy *bachi* nhấc lên lấy đà, miệng chớm cười → (3) Tay phải vung gảy qua dây đàn bung tia sáng hòa âm, mắt cười khúc khích → (4) Tay hoàn tất cú gảy, đom đóm bay lên.
7. **Anh (`hk6-sheet.jpg` — Mặt nạ cáo)**: (1) Tư thế gốc → (2) Khẽ hạ mặt nạ cáo xuống nửa má → (3) Nháy mắt cười quyến rũ, đèn lồng Hanamikoji rực ấm → (4) Khẽ nâng mặt nạ lại với nụ cười bí ẩn.

### 2.2 Bộ phát Crossfade-Sprite 2 lớp trong `games/geisha/art.js` & `ui.js`
- Khai báo `A.SHEET_ART = [0, 0, 0, 0, 0, 0, 0];` — chỉ preload `hk{t}-sheet.jpg` trong `Common.launch(...)` cho những cô có giá trị `1` (đảm bảo `layout.spec.js` `broken === []`).
- **Vì sao dùng Crossfade-Sprite 2 lớp thay vì CSS `steps(4)`?**
  - `steps(4)` trên 4 khung sẽ bị khựng giống GIF 4fps.
  - Dùng 2 lớp `<span class="g-sp a"></span><span class="g-sp b"></span>` (`background-size: 200% 200%`) luân phiên gán `background-position` giữa 4 góc (`0% 0%`, `100% 0%`, `0% 100%`, `100% 100%`) và crossfade `opacity` chồng nhau `220ms` theo chu kỳ ping-pong `0 → 1 → 2 → 3 → 2 → 1 → 0` sẽ tạo chuyển động tay gảy đàn / phe phẩy quạt cực êm, không giật hình!
- **Nhịp kích hoạt thông minh (tránh rối bàn chơi)**:
  - Chạy ngay 1 chu kỳ trọn vẹn (~1.8s) khi: (a) nhận quà, (b) giành dấu ủng hộ / chấm điểm cuối vòng, (c) mở phóng to `.zoomcard`.
  - Lúc bàn đang chơi bình thường: cứ mỗi `9–12s`, chọn **ngẫu nhiên 1 cô** đang ủng hộ Bạn (`favor === 0`) để diễn nhẹ 1 nhịp cười & chơi đạo cụ (không diễn cả 4–5 cô cùng lúc).
  - Bỏ qua toàn bộ khi `Common.fx.calm()` (`?fast` hoặc `prefers-reduced-motion: reduce`).

### 2.3 Phương án thay thế cao cấp (tùy chọn nếu chủ dự án muốn mượt 24 FPS như Gwent)
- Có thể dùng chính 7 ảnh tĩnh `hk0..hk6.jpg` làm **frame đầu** tạo 7 clip vòng lặp siêu ngắn (`1.5s–2s`, không âm thanh, định dạng `.webm` VP9 cỡ ~100–150KB/thẻ, lưu offline trong `assets/art/hk{t}-anim.webm`) bằng mô hình tạo video từ ảnh (`gemini-omni-1.2-flash` nếu có Gemini API key). Khi đó chỉ cần thay `<video autoplay loop muted playsinline>` vào đúng lớp `.g-sp` khi thẻ đang `charmed` / `zoomcard` — cử động tay gảy đàn, chớp mắt, cười khúc khích sẽ mượt như phim hoạt hình 24 FPS!
