# Kế hoạch Nâng cấp Hoạt ảnh & Độ mượt — SaiGonMonopoly

Tác giả thiết kế: Gemini · Người triển khai: Claude Code · Ngày: 23/12/2026.  
Tài liệu liên quan: `CLAUDE.md`, `docs/HANDOFF.md`, `docs/SAIGONOPOLY-PLAN.md`.

---

## 1. Mục tiêu & Ràng buộc cứng (không được phá vỡ)

1. **Giữ 60fps, không tăng tải GPU**:
   - `drawCalls <= 52` (hiện đang **49**), `triangles < 105.000`. **Không tạo thêm mesh/material cố định mới** — tái dùng `SGFx` particle pool (100 hạt), WAAPI DOM `element.animate()` và tween trong `board3d.js` / `flat.js`.
   - Khóa toàn bộ chỉ số `SGUI.shadowAudit()` và cổng chống mảng bóng đen (`< 0.5%`) trong test `D8`.
2. **Đồng bộ hai bàn (`board3d.js` ↔ `flat.js`)**:
   - Bất kỳ hàm mới nào thêm vào `board3d.js` (`setWave`, `stamp`, `vanish`, `festPop`) **bắt buộc có hàm cùng tên và chữ ký trong `flat.js`**.
3. **An toàn huỷ & chế độ nhanh**:
   - Mọi hoạt ảnh phải tôn trọng `C.fx.calm()` (`?fast` và `prefers-reduced-motion`): khi `calm()` bật thì nhảy thẳng tới trạng thái cuối, không chờ `pause()`.
   - Mọi bước `await` trong `ui.js` kiểm tra `live()` (`tk === epoch`); mọi `setTimeout` / tween trong `board3d.js`, `flat.js`, `fx.js` phải đăng ký vào `timers` / `tws` để `B.stop()` và `F.clear()` dọn sạch tuyệt đối (giữ xanh test `D7` S20 ngắt ngang 5 ván liền).
   - Không làm chậm nhịp chơi quá mức: đa số hiệu ứng chạy **song song** hoặc chỉ thêm `0–160ms`.

---

## 2. Phần A — 4 Sửa lỗi độ mượt & chống giật (làm trước)

Đây là 4 điểm nghẽn / khựng hình thực tế phát hiện khi soi code `board3d.js`, `ui.js`, `style.css`:

### A1. Bỏ gọi `shade()` thừa bên trong `B.raise` và `B.lower` (`games/saigon/board3d.js`)
- **Hiện trạng**: `tick()` đã tự gọi `if (tws.length && !weak) shade();` mỗi khung hình khi đang có tween. Nhưng `B.raise()` (dòng ~1995) và `B.lower()` (dòng ~2009) lại gọi thêm `shade()` ngay trong callback tween → mỗi khung hình lúc xây/bán nhà bị vẽ lại shadow map `2048×2048` **2 lần liền**.
- **Cách sửa**: Xoá `shade()` bên trong callback của `B.raise` và `B.lower` (chỉ giữ 1 lần gọi ở `tick()`, và gọi `shade()` một lần cuối khi `calm()` hoặc ở `sync()`).
- **Tác dụng**: Giảm gần **50% tải GPU đổ bóng** suốt quá trình dựng nhà / lên biệt thự mà bóng vẫn bám từng khung hình (`D8` xanh).

### A2. Chống nháy hộp thoại Đấu giá / Nhà đất / Giao dịch khi cập nhật dữ liệu (`games/saigon/ui.js`, `games/saigon/style.css`)
- **Hiện trạng**:
  - `.pn` và `.md` có `animation: pnin .2s ease-out`.
  - Mỗi lần máy trả giá hoặc bỏ cuộc trong Đấu giá (`case 'bid'`, `case 'pass'`), `sheet()` ghi đè toàn bộ `#sheet.innerHTML` → cả bảng Đấu giá **nháy và trượt lại từ đầu mỗi 350ms**.
  - Tương tự trong `dialog()`: khi đang mở bảng `Nhà đất` hoặc `Giao dịch` mà bấm `+ Nhà`, thế chấp, chọn đất… thì toàn bộ `.md` lại chạy lại hiệu ứng `pnin`.
- **Cách sửa**:
  - Trong `sheet()`: nếu `e.dataset.k` trước và sau đều là `'auction'` (cùng 1 loại bảng đang mở), thêm lớp `.stay` cho `#sheet .pn` để bỏ `pnin`; riêng khi `bid` đổi giá trị, chạy một nhịp nảy nhẹ WAAPI trên `.abid b` (`scale(1.24) → scale(1)`, `220ms`, `cubic-bezier(.22,.8,.36,1)`).
  - Trong `dialog()`: lưu `prevModal`; nếu `!e.hidden && prevModal === modal`, thêm lớp `.stay` cho `#ov .md`.
  - CSS (`style.css`): `.pn.stay, .md.stay { animation: none; }`.

### A3. Chống giật dịch chuyển quân cờ khi đáp trúng ô có sẵn người (`games/saigon/ui.js`, `games/saigon/board3d.js`, `games/saigon/flat.js`)
- **Hiện trạng**: `B.move()` luôn cho bước nhảy cuối đáp vào vị trí đơn `A.stand(path[k], 0, 1, false)` (giữa ô). Ngay sau đó `ui.js` gọi `view.sync(V)` làm quân cờ **giật ngang 1 khung hình** sang vị trí xếp so le nếu ô đích đã có quân khác đứng.
- **Cách sửa**: Cho `B.move(p, path, o)` nhận thêm `o.end` (tọa độ `A.stand(...)` đích đã tính sẵn theo danh sách quân đang đứng ở `e.to` từ `V.P`) — bước nhảy cuối cùng (`k === path.length - 1`) bay thẳng tới `o.end` luôn! Đồng thời dùng `ease-out` mượt cho các ô đứng chung dịch nhường chỗ khi `sync()`.

### A4. Cache DOM trong `hud()` & giảm số vòng lặp `fit()` khi đang lướt camera (`games/saigon/ui.js`, `games/saigon/board3d.js`)
- **Hiện trạng**:
  - `hud()` hiện ghi lại `.net`, `.tags` và toàn bộ 40 dòng `#log` trên mọi lần gọi (kể cả lúc số tiền đang nhảy hoặc đổi lượt), trong khi `.pips` đã được cache (`_h`).
  - `glide(dt)` trong `board3d.js` gọi `fit()` (tìm nhị phân 16 vòng × 8 đỉnh = 128 phép chiếu ma trận) ở mọi khung hình khi `B.intro()` đang lướt hoặc người chơi kéo xoay bàn.
- **Cách sửa**:
  - `ui.js`: cache `_h` cho `.net`, `.tags` và `#log` (chỉ gán `innerHTML` và cuộn `scrollTop` khi nội dung thật sự đổi).
  - `board3d.js`: trong `fit(fast)`, khi đang kéo/lướt mượt (`moving`) chỉ cần 10 vòng nhị phân (sai số `< 0.05` đơn vị, không thể nhìn thấy bằng mắt) và chạy đủ 16 vòng khi góc dừng hẳn (`!far`) hoặc `resize()`.

---

## 3. Phần B — 6 Gói nâng cấp hoạt ảnh tạo cảm giác sống động (Game Juice)

### B1. Chốt Sổ Đỏ bay thẳng vào Khay Sổ Đỏ + Nảy sáng tấm sổ mới (`games/saigon/ui.js`, `games/saigon/style.css`)
- **Vấn đề**: `flyDeed()` hiện bay về `cardAt(p)` (mặt ảnh đại diện `.pf`) thay vì bay vào **Khay Sổ Đỏ Option A (`.pips`)** vừa nâng cấp, khiến người chơi không nhận ra ngay mối liên kết.
- **Thiết kế**:
  - Thêm helper `trayAt(p, i)`: ưu tiên tâm của `#pl<p> .pips [data-i="<i>"]` nếu đã có trong DOM, không thì tâm của `#pl<p> .pips`.
  - Trong `case 'buy'`, `case 'deal'`, `case 'trade'`: cho `flyDeed` bay tới `trayAt(to, i)`.
  - Ngay sau khi `sync()` xong ở `buy` / `trade`: gọi `popDeed(to, i)` chạy WAAPI trên `#pl<to> .pips [data-i="<i>"]`: `scale(.35) translateY(-10px) → scale(1.3) translateY(-3px) → scale(1)` (`380ms`) kèm viền vàng sáng (`var(--gold)`), giúp mắt người chơi tự động nhìn thấy sổ mới nằm trong khay và biết có thể rê chuột xem.

### B2. Qua Chợ Bến Thành (+2.000đ) & Đủ dòng tiền bay cho mọi giao dịch (`games/saigon/ui.js`)
- **Vấn đề**: Qua Bến Thành tiền bay từ giữa sân thay vì từ tháp Chợ Bến Thành (ô `0`); các hành động `buy`, `build`, `mort`, `redeem`, `sell` không có tờ tiền bay (dù đã chuẩn hoá đúng 7 mệnh giá `5.000…10đ`).
- **Thiết kế**:
  - `case 'cash'` khi `e.why === 'go'`: truyền nguồn `view.spot(0)` vào `gain(p, e.amt, view.spot(0))`, đồng thời gọi `view.glow(0, '#f2c651')` và `F.halo(view.spot(0))` ngay tại Chợ Bến Thành.
  - Bổ sung dòng tiền bay gọn nhẹ (không tăng thời gian chờ — chạy song song với hoạt ảnh sẵn có):
    - `case 'buy'`: `F.cash(cardAt(p), view.spot(e.i), e.amt)`.
    - `case 'build'`: `F.cash(cardAt(p), at, e.amt)`.
    - `case 'mort'` / `case 'cash'` (`why === 'mort'` hoặc `'sell'`): `F.cash(bankAt(), cardAt(p), e.amt)`.
    - `case 'redeem'`: `F.cash(cardAt(p), view.spot(e.i), e.amt)`.

### B3. Sóng Vàng Đủ Bộ Độc Quyền (`case 'set'`) (`games/saigon/ui.js`, `board3d.js`, `flat.js`)
- **Vấn đề**: Hiện chỉ chớp `view.glow` 300ms (tắt trước khi đọc xong banner) và bắn pháo hoa ở 1 ô duy nhất.
- **Thiết kế**:
  - Thêm `B.setWave(lots, col)` ở cả `board3d.js` và `flat.js`:
    - Quét nối tiếp từng ô trong `lots` cách nhau `110ms` (`0ms`, `110ms`, `220ms`):
      - **3D**: `B.glow(i, '#f2c651')` kéo dài `520ms` + cho cột biển hiệu `pose[k]` của ô đó nhảy lên (`up = 0.22`) và xoay 1 vòng `spin` sang viền vàng sáng.
      - **2D (`flat.js`)**: `B.glow(i, '#f2c651')` + cho `.own[data-i="i"] b` nảy scale `1 → 1.38 → 1` kèm hào quang vàng.
  - Trong `ui.js` `case 'set'`: gọi `view.setWave(SG.SETS[e.g], SG.GROUPS[e.g].a)`, rải `F.joy(view.spot(i), 6)` theo từng nhịp `110ms` trên mọi ô của bộ, và chạy 1 nhịp sáng viền vàng trên `.pips .set` tương ứng ở thẻ nhân vật.

### B4. Đáp Ô có trọng lượng & Nhịp báo hiệu Tiền Thuê / Thuế (`case 'land'`, `case 'rent'`) (`games/saigon/ui.js`, `games/saigon/fx.js`)
- **Vấn đề**: `case 'land': break;` trong `ui.js` đang bỏ trống hoàn toàn.
- **Thiết kế**:
  - Trong `case 'land'`:
    - Thả 4 hạt bụi đất nhỏ dưới chân quân cờ (`F.dust(view.tokenSpot(p), 4)`) để cảm giác quân cờ chạm mặt bàn có trọng lượng.
    - Kiểm tra nhanh nếu ô đáp là **đất đối thủ không thế chấp** (`V.owner[e.i] >= 0 && V.owner[e.i] !== p && !V.mort[e.i]`) hoặc **ô Thuế** (`T[e.i].k === 'tax'`): nháy cảnh báo đỏ son `view.glow(e.i, '#b83226')` + dừng nhịp `120ms` (khi không `calm()`) trước khi vào `case 'rent'` / `case 'pay'` — tạo cảm giác "ối, dẫm trúng nhà người ta rồi!" rất hồi hộp.
  - Riêng khi tiền thuê lớn (`e.amt >= 2500` ở `case 'rent'`): thêm 1 nhịp rung nhẹ trên thẻ người trả (`.plw` lắc ngang) để phân biệt rõ giữa tiền thuê lẻ (`40đ–200đ`) và cú phạt nặng (`5.000đ–20.000đ`).

### B5. Đóng dấu Thế Chấp, Chuộc Đất & Phá Sản kịch tính (`mort`, `redeem`, `out`) (`games/saigon/ui.js`, `board3d.js`, `flat.js`, `style.css`)
- **Vấn đề**: Chữ `Thế chấp` xuất hiện tức thì trong 1 khung hình; khi phá sản, quân cờ 3D biến mất đột ngột (`visible = false`) và dấu đỏ `PHÁ SẢN` trên thẻ không có lực đóng dấu.
- **Thiết kế**:
  - **Thế chấp (`case 'mort'`)**: thêm `B.stamp(i, 'mort')`:
    - **3D**: tấm bảng `mort` của ô `i` (hoặc 1 mesh transient riêng không tăng draw call bằng cách animate ngay instance của ô `i` trong `mort` InstancedMesh!) rơi từ `y = 0.75, scale = 1.9` xuống `y = 0.039, scale = 1.0` trong `260ms` (ease-in mạnh rồi nảy nhẹ) + `F.dust(view.spot(i), 8, true)`.
    - **2D**: `.mtg` của ô `i` chạy WAAPI `scale(2.1) rotate(-18deg) → scale(1) rotate(0)` (`260ms`).
  - **Chuộc đất (`case 'redeem'`)**: gọi `F.halo(view.spot(e.i))` + `view.glow(e.i, '#1b6b3f')` để cảm giác tháo khoá sảng khoái.
  - **Phá sản (`case 'out'`)**:
    - Thêm `B.vanish(p)` trước khi ẩn quân cờ:
      - **3D**: quân cờ `toks[p].g` nghiêng đổ `rotation.z → 0.55`, xoay nhẹ và thu nhỏ `scale 1 → 0.01` trong `380ms` kèm `F.dust(view.tokenSpot(p), 12, true)`.
      - **2D**: `tok[p]` xoay nghiêng `rotate(28deg) scale(.1)` mờ dần trong `380ms`.
    - Trên thẻ nhân vật (`#pl<p> .tags .bad`): chạy WAAPI đóng dấu đỏ từ `scale(2.4) rotate(-24deg)` dập mạnh xuống `scale(1) rotate(-11deg)` (`280ms`, `cubic-bezier(.2,1.15,.4,1)`).

### B6. Đấu giá Gõ Búa, Cổng Lồng Đèn Lễ Hội, Đổi Lượt & Ăn Mừng Thắng (`ui.js`, `board3d.js`, `flat.js`, `style.css`)
- **Đấu giá (`won`)**: khi hiện `.sold`, chạy hiệu ứng đóng dấu `scale(1.6) → 1` trên `.sold` + `F.joy(mid(sheetEl), 12)`.
- **Lễ Hội (`fest`)**:
  - Thêm `B.festPop(i)`: trên **3D**, cổng đèn lồng `lan` bật từ `scale 0.15 → 1.12 → 1` (`360ms`) ngay sau khi đặt vào ô `i` (vẫn giữ nhịp đung đưa `B._l.rotation.x` sẵn có trong `tick()`); trên **2D**, huy hiệu `.lt` (`×2`) nảy bật `scale(0.2) → 1.25 → 1`.
- **Tới lượt bạn (`case 'turn'` khi `p === 0`)**:
  - Thêm 1 vệt sáng đồng vàng quét chéo 1 lần (`650ms`) qua thẻ `#pl0 .pl` (CSS class `.yourturn` + `::before`/overlay hoặc WAAPI `boxShadow` pulse) để người chơi nhận biết ngay khi tới lượt mình mà không gây mỏi mắt.
- **Chiến thắng (`finish()`)**:
  - Cho quân cờ của người thắng (`W`) thực hiện 2 nhịp nhảy ăn mừng (`view.mood(w, true)` lặp lại sau `800ms`) song song với pháo hoa + mưa hoa mai hiện có.

---

## 4. Phần C — Hiệu ứng đặc trưng Sài Gòn – Gia Định (Xây nhà, Mất nhà, Xổ Số, Ô Thuế)

Kiểm tra thực tế code hiện tại và kế hoạch hoàn thiện 4 nhóm cảm xúc mang bản sắc Sài Gòn – Gia Định 19xx:

### C1. Xây nhà & Lễ Cất Nóc Gia Định (`case 'build'`) — *Đã có 85%, bổ sung chất lễ cất nóc*
- **Đã có sẵn (giữ nguyên)**: Giàn giáo tre bọc bạt sọc xanh–cam (`B.raise`), 3 nhịp búa + gạch vữa + bụi vôi (`F.site`), lên Biệt thự gom 4 nhà + pháo tép (`F.crackers`) + pháo hoa + halo.
- **Bổ sung thêm hồn Gia Định**:
  - Thêm sprite `redPaper` (mẩu xác pháo đỏ–hồng `10×6px`) trong `games/saigon/fx.js` (dùng chung pool 100 hạt) và hàm `F.confettiRed(at, n)`:
    - **Cất Nhà phố (1–4)**: lúc hạ giàn giáo xong, thả 5–6 mẩu xác pháo hồng + sao vàng nhẹ (mừng cất nóc bình dị).
    - **Khánh thành Biệt thự (5)**: tung **14 mẩu xác pháo đỏ–hồng xoay rơi** cùng dây pháo tép + pháo hoa (không khí khai trương cửa hiệu / biệt thự Sài Gòn xưa).
  - Song song với `F.site`, bắn xấp tiền xây nhà từ thẻ chủ tới công trường (`F.cash(cardAt(p), at, e.amt)`).

### C2. Mất nhà / Bán nhà (`case 'sell'`) & Sập cơ nghiệp do Phá sản (`case 'out'`) — *Hiện mới có 35%, nâng cấp toàn diện*
- **Thiếu sót hiện tại**:
  1. `case 'sell'` chỉ thu nhỏ 1 nhà trong 200ms + ít bụi xám, không có cảm giác tháo dỡ.
  2. Hạ **Biệt thự (5) → 4 nhà phố** làm 4 căn nhà hiện cứng đơ ngay ở `sync()`.
  3. Mất toàn bộ nhà khi **Phá sản (`case 'out'`)** xoá thẳng `V.h[i] = 0` trong 1 khung hình không có hoạt ảnh.
- **Thiết kế nâng cấp**:
  - Thêm sprite mảnh tôn xanh (`tin`, `11×7px`) & ngói đỏ (`roof`, `11×7px`) + hàm `F.demolish(at, big)` trong `games/saigon/fx.js`: tung mảnh tôn xanh (khi tháo nhà phố) hoặc mảnh ngói đất nung đỏ (khi tháo biệt thự) kèm vữa bụi vôi xám bay lên (`F.dust(at, big ? 16 : 10, true)`), nhịp khớp `B.lower`.
  - Khi hạ **Biệt thự → 4 nhà phố** (`e.from === 5 && e.h > 0`): sau `B.lower(e.i, 5)` và `sync()`, gọi thêm `B.split(e.i, e.h)` (cả `board3d.js` & `flat.js`) cho các căn nhà phố bật nở nhẹ (`scale 0.25 → 1`, `200ms`) thay vì hiện cứng đơ.
  - Ở `case 'cash'` (`why === 'sell'`): cho xấp tiền bán nhà nửa giá bay từ công trình về thẻ nhân vật (`F.cash(view.spot(e.i) || bankAt(), cardAt(p), e.amt)`) kèm biểu cảm tiếc nuối nhẹ (`😅`).
  - Ở `case 'out'` (Phá sản): trước khi đặt `V.h[i] = 0`, gom mọi ô đang có nhà của người phá sản và chạy **chuỗi tháo dỡ nối tiếp cách nhau `70ms`** (`B.lower` + `F.demolish`) song song với `B.vanish(p)` để tạo khoảnh khắc "sụp đổ cơ nghiệp" rõ rệt.

### C3. Trúng Xổ Số Kiến Thiết Sài Gòn (`showCard` khi `c.d === 'x'`) — *Hồn lồng cầu & pháo Tết Sài Gòn 1970*
- **Thiếu sót hiện tại**: Mới chỉ có 2 pháo hoa ở Giải Đặc Biệt và 16 cánh hoa mai ở vài lá; chưa có cảm giác hồi hộp quay số mở thưởng kiểu Xổ Số Kiến Thiết Sài Gòn xưa.
- **Thiết kế nâng cấp**:
  - **Quay số seri kiểu lồng cầu trên chính tờ Vé Số** (`showCard` trong `ui.js`): tận dụng thẻ `<small class="ser">` có sẵn (`SG-197x · 54321`) — ngay sau khi lá Xổ Số lật xong (khi không `calm()`), cho 5 chữ số seri chạy đảo nhanh rồi **chốt từng chữ số từ trái sang phải trong `320ms`** kèm tiếng lách cách nhỏ (`C.sfx('click')` hoặc `note` nhẹ).
  - **Phân 3 bậc hiệu ứng theo lá Xổ Số**:
    - **Giải Đặc Biệt (`TRÚNG GIẢI ĐẶC BIỆT! +2.000đ`)**: xoay vệt tia nắng vàng–đỏ (tái dùng kiểu `.sm-ray`) phía sau tờ vé số + **đóng dấu vàng nghiêng `"TRÚNG ĐỘC ĐẮC!"`** góc lá bài (nhớ bọc `tr(...)` + thêm bản dịch EN `'JACKPOT!'`) + **3 pháo hoa + mưa hoa mai vàng + xác pháo đỏ + mưa tiền giấy (`F.rain('cash', 18)` + `F.rain('mai', 16)`)** + `C.sfx('bell')`.
    - **Lộc vừa (`Hốt hụi`, `Lô lụa`, `Bảo hiểm`, `Hoàn thuế`, `Nhuận bút`, `Áo dài`, `Mừng tân gia`, `Trung thu`)**: lóe ánh sáng vàng ấm sau tờ vé số + rải hoa mai nhẹ (`F.rain('mai', 12)`) + tiền bay từ chính giữa tờ vé số về thẻ người rút.
    - **Lá chi tiền / rủi ro (`Bốc thuốc`, `Viện phí`, `Học phí`, `Tu sửa`, `Tạm giam`)**: không chớp vàng; thẻ người rút bật `F.sad` nhẹ khi tới bước trừ tiền.

### C4. Rơi vào Ô Thuế Sài Gòn – Gia Định (`Thuế Môn Bài` ô 4 & `Thuế Xa Xỉ Phẩm` ô 38) — *Hiện chưa có hiệu ứng riêng*
- **Thiếu sót hiện tại**: Rơi ô Thuế chỉ trừ tiền giống hệt các khoản trả khác, thiếu bản sắc Kho Bạc & Thương Xá Sài Gòn xưa.
- **Thiết kế 2 sắc thái riêng biệt** (kích hoạt ở `case 'pay'` khi `e.why === 'tax'`, đọc vị trí `V.P[p].pos` là `4` hay `38`):
  - **Ô 4 — Thuế Môn Bài (`2.000đ` · Phong cách Kho Bạc & Bàn Tính Chợ Lớn)**:
    - Chớp viền đỏ son trên ô `4` (`view.glow(4, '#a92822')`) + hiện **tờ biên lai giấy dó mini `.taxslip`** ngay phía trên ô `4` với **dấu mộc đỏ `"MÔN BÀI · ĐÃ THU"`** (`tr('MÔN BÀI')`, EN `'TAX PAID'`) dập mạnh xuống (`scale 2.2 → 1`, `240ms`, tự biến mất sau `950ms`) kèm `C.sfx('seal')`.
    - Nếu bật **Hũ Thảo Cầm Viên (`V.rule.pot`)**, xấp tiền `2.000đ` bay thẳng tới **`view.spot(20)` (Thảo Cầm Viên)** thay vì `bankAt()`, rồi làm Hũ nhún to lên; nếu tắt Hũ thì bay về `bankAt()`.
    - Quân cờ cúi buồn (`view.mood(p, false)`) + `F.sad(view.tokenSpot(p))`.
  - **Ô 38 — Thuế Xa Xỉ Phẩm (`1.000đ` · Phong cách Đường Tự Do & Thương Xá Tax)**:
    - Chớp viền hồng ngọc–vàng kim (`view.glow(38, '#d6b23e')`) + bung 8 tia lấp lánh kiểu kim cương ngay trên ô `38` (`F.halo(view.spot(38))` pha đỏ–vàng) + **phiếu thu đỏ nhung viền vàng `"XA XỈ PHẨM"`** (`tr('XA XỈ PHẨM')`, EN `'LUXURY TAX'`) dập nhẹ (`240ms`, tự tan sau `950ms`) + `C.sfx('seal')`.
    - Xấp tiền `1.000đ` bay về `V.rule.pot ? view.spot(20) : bankAt()` kèm biểu cảm xót ví (`😅`).

---

## 5. Bảng tóm tắt hàm cần thêm / sửa (cho Claude Code kiểm tra nhanh)

| File | Thay đổi chính |
|---|---|
| `games/saigon/board3d.js` | Bỏ `shade()` trùng trong `raise`/`lower`; nhận `o.end` ở `move()`; giảm bước `fit()` lúc đang lướt; thêm 5 hàm công khai `setWave(lots, col)`, `stamp(i, kind)`, `vanish(p)`, `festPop(i)`, `split(i, h)`. |
| `games/saigon/flat.js` | Nhận `o.end` ở `move()`; thêm đủ 5 hàm tương ứng `setWave`, `stamp`, `vanish`, `festPop`, `split` để giữ đồng bộ 100% với `board3d.js`. |
| `games/saigon/fx.js` | Thêm 3 sprite nhẹ (`redPaper` xác pháo đỏ–hồng, `tin` mảnh tôn xanh, `roof` mảnh ngói đỏ) trong `sprites()` và 2 hàm `F.confettiRed(at, n)`, `F.demolish(at, big)` dùng chung pool 100 hạt. |
| `games/saigon/ui.js` | Cache `.net`, `.tags`, `#log` trong `hud()`; giữ `.stay` ở `sheet()` & `dialog()` chống nháy; thêm `trayAt()`, `popDeed()`, quay seri lồng cầu trên lá Xổ Số & phiếu biên lai `.taxslip` cho 2 ô Thuế; nâng cấp `go`, `buy`, `build`, `sell`, `mort`, `redeem`, `set`, `land`, `rent`, `tax`, `bid`, `won`, `fest`, `out`, `turn` và `finish()`. |
| `games/saigon/style.css` | Thêm `.pn.stay,.md.stay{animation:none}`, kiểu `.taxslip` (biên lai giấy dó + dấu mộc đỏ / phiếu nhung đỏ viền vàng), nhãn `TRÚNG ĐỘC ĐẮC!` và vệt sáng khi đổi lượt (tôn trọng `prefers-reduced-motion`). |
| `games/saigon/en.js` | Thêm bản dịch tiếng Anh cho các nhãn mới nếu hiển thị chữ (`TRÚNG ĐỘC ĐẮC!`, `MÔN BÀI`, `XA XỈ PHẨM`) để `tests/i18n.test.js` xanh 100%. |

---

## 6. Checklist kiểm thử bắt buộc sau khi Claude Code làm xong

1. `npx eslint . --max-warnings 0` — **0 lỗi, 0 cảnh báo**.
2. `npm test` — toàn bộ xanh (đặc biệt kiểm tra `i18n` nếu có thêm chuỗi mới).
3. `npx playwright test tests/e2e/saigon.spec.js tests/e2e/monkey.spec.js` — đặc biệt xác nhận:
   - **`D7`** (hoạt ảnh thật 3D & flat, ngắt ngang 5 ván liền không sót rác `.fl` / `.dmini`, `tweens === 0`, `drawCalls <= 45` lúc tắt phố mở rộng).
   - **`D8`** (`calls <= 52`, `triangles < 105.000`, `shadowAudit()` & cổng chống mảng đen `< 0.5%`, bóng bám từng khung hình khi lăn xúc xắc và nhảy quân).
   - **Thử nghiệm thêm 1 ca mới trong `saigon.spec.js`** (gợi ý): xác nhận `B.setWave`, `B.stamp`, `B.vanish`, `B.festPop` tồn tại trên cả hai bàn `3d` & `flat`, chạy xong sạch `tweens === 0` và không làm văng lỗi khi bị `B.stop()` ngắt giữa chừng.
