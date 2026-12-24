# SaiGonMonopoly — Thiết Kế Ô Lễ Hội ×2 Sài Gòn 197x (Cổng Chào, Đèn Lồng, Hoa Mai & Hoạt Ảnh 60 FPS)

Ngày lập: 24/12/2026 · Tác giả: Gemini (Design + Nano Banana Concept) · Triển khai: Claude Code.
Hình concept tham chiếu: `saigon_festival_tile_lookbook.md` (artifact `saigon_festival_tile_x2_1970s_1798051640076.jpg`).

---

## 1. Mục tiêu thiết kế & hiện trạng

- **Hiện trạng (`board3d.js:936–971`, `flat.js:242`, `style.css:49`)**:
  - Trên bàn 3D: nhóm `lan` mới chỉ là 2 cọc gỗ trơn + 4 hình cầu đơn giản đung đưa trên 1 đốm mờ màu cam (`3 draw calls`). Nhìn từ góc toàn cảnh khó nhận ra đây là **ô Lễ Hội ×2** đặc biệt của cả bàn.
  - Trên bàn phẳng 2D: chỉ có 1 viên thuốc đỏ nhỏ `.lt` ghi `×2`, đứng yên hoàn toàn.
  - Khi đối thủ dừng trúng ô Lễ Hội (`case 'rent'`): chưa có hiệu ứng bật sáng đặc trưng cho sự kiện **nhân đôi tiền thuê**.
- **Mục tiêu mới (đậm chất Hội Xuân / Lễ Hội Sài Gòn 197x, **+0 đến +1 draw call**, giữ chặt trần D7 ≤ 45 & D8 ≤ 52)**:
  1. Nâng cấp trực tiếp **3 mesh có sẵn của nhóm `lan`** thành **Cổng Chào Lễ Hội Sài Gòn 197x** có chậu hoa mai vàng, chuỗi đèn lồng tua rua, cờ đuôi nheo tam giác, mề-đay `×2` sơn đỏ viền đồng và hào quang khung ô phát sáng thở nhẹ.
  2. Tận dụng **canvas hạt `SGFx` + mảng `motes` 3D sẵn có** để tạo đủ **4 pha hoạt ảnh**: Khai Hội → Đang Lễ Hội (idle hoa mai rơi & đèn lồng đung đưa) → Đối Thủ Dừng Trúng Ô Lễ Hội (`festHit`) → Dời Lễ Hội sang ô mới.
  3. Đồng bộ bản phẳng 2D (`flat.js` + `style.css`) có khung sáng, dây đèn lồng mini, huy hiệu `×2` đung đưa và `festPop`/`festHit`.

---

## 2. Thiết kế 3D (`games/saigon/board3d.js`) — Nâng cấp tại chỗ trên nhóm `lan`

### 2.1 Kiến trúc Cổng Chào Lễ Hội (`lan` — giữ nguyên nhóm sẵn có)

| Thành phần trong `lan` | Hình khối 3D chi tiết (dùng `Kit`, nhẹ tam giác `< 900 tris` tổng) | Chất liệu & Draw Calls |
|---|---|---|
| **1. Khung Cổng Chào + Chậu Hoa Mai** *(thay 2 cọc trơn hiện tại)* | • **2 trụ gỗ gụ** ở `x = ±0.45` (cao `0.62`, bệ vuông đá/đồng ở chân, đầu cột nạm vàng `#d8a642`).<br>• **Vòm cổng cong Sài Gòn** (3–5 đốt uốn vòm tại `y = 0.56..0.66`, thân sơn đỏ son `#a92822`, viền kép vàng đồng `#f2c651`, chóp huy hiệu tròn đồng đỉnh vòm).<br>• **2 chậu hoa mai vàng** đặt sát chân 2 trụ (`x = ±0.50, z = 0.08`): chậu gốm nâu + 2 cành mảnh + 6 cụm hoa mai vàng rực (`IcosahedronGeometry(0.024, 0)`, màu `#ffd13b` & `#f5a623`).<br>• **2 cặp cờ phướn nhỏ** (đỏ son & vàng nghệ) cắm trên đỉnh 2 trụ cổng. | Dùng chung `flatM` (`vertexColors`) — **0 draw call phát sinh** *(thay thế mesh trụ cũ)*. |
| **2. Dây Đèn Lồng Tua Rua + Cờ Đuôi Nheo (`B._l`)** *(thay 4 hình cầu cũ)* | • **6 đèn lồng lụa đỏ–vàng** (bầu dẹt `scale(1, 0.85, 1)`, nắp trên dưới vàng đồng `#f2c651`, tua rua đỏ son `#d8341f`) xếp võng nhẹ theo hình cánh cung dưới vòm cổng (`x = -0.34 → +0.34`).<br>• **5 lá cờ tam giác đuôi nheo** xen kẽ màu 197x (đỏ son `#d8341f`, vàng nghệ `#f2c651`, xanh cổ vịt `#1e6f73`) giăng vòng trên cao.<br>• Treo tại khớp `y = 0.57` để cả dàn đèn + cờ đung đưa tự nhiên quanh trục X. | Dùng chung `MeshBasicMaterial({ vertexColors: true, toneMapped: false })` — **tự phát sáng ấm**, **0 draw call phát sinh** *(thay thế `B._l` cũ)*. |
| **3. Mề-đay Treo `×2` Sắc Nét (`B._med`)** *(vẽ canvas 128×128)* | • Đĩa tròn 2 mặt (`CircleGeometry(0.115, 20)` hoặc mặt vuông bo tròn `alphaTest: 0.5`) treo ngay giữa vòm cổng dưới khớp `B._l`, vẽ bằng canvas sắc nét: nền đỏ son `#a92822`, viền đồng kép `#f2c651`, chữ **`×2`** vàng kem đậm phông `Rokkitt`/`Be Vietnam Pro` 900.<br>• Khi `B._l` đung đưa, mề-đay cũng lắc nhẹ theo tạo điểm nhấn đọc được ngay từ xa! | **+1 draw call** *(chỉ hiển thị khi `lan.visible === true`; khi chưa mở Lễ Hội = 0 draw call!)*. *(Lưu ý: tổng D8 khi bật Lễ Hội + Dây điện vẫn `<= 51 <= 52`! Nếu muốn +0 draw call tuyệt đối: gộp mặt mề-đay `×2` vào cùng texture canvas của tấm Hào Quang dưới chân bằng cách tách UV nửa trái = hào quang ô, nửa phải = mề-đay `×2`!)* |
| **4. Tấm Hào Quang Khung Ô Lễ Hội (`B._aura`)** *(thay đốm tròn mờ cũ)* | • Vẽ trên canvas 256×256: **khung viền phát sáng vàng–đỏ ôm sát hình chữ nhật ô đất** (`1.04 × 1.54` đơn vị), có 4 góc họa tiết kỷ hà đồng nhẹ + ánh vàng ấm lan tỏa từ tâm (alpha mượt, không che chữ tên phố).<br>• Đặt `y = 0.028`, `renderOrder = 3`, `depthWrite: false`. | Thay trực tiếp plane glow cũ — **0 draw call phát sinh**. |

### 2.2 Hạt Sáng 3D Bay Quanh Ô Lễ Hội (**+0 draw call!**)
- Tận dụng ngay `motes` (`THREE.Points` có sẵn trong `board3d.js`, hiện gồm 14 bụi nắng + 6 khói cà phê phin = 20 điểm):
  - Mở rộng bộ đệm lên `28` điểm (`+8` đốm sáng vàng ấm / cánh hoa mai).
  - Khi `lan.visible && !weak`: 8 điểm cuối bay xoáy nhẹ hướng lên trên xung quanh `lan.position` (bán kính `0.45`, cao `0.08 → 0.95`, lặp mượt).
  - Khi `!lan.visible` hoặc `weak >= 1`: đẩy 8 điểm đó xuống `y = -10` (ẩn gọn, 0 chi phí vẽ thêm).

---

## 3. Hệ Thống 4 Pha Hoạt Ảnh Sống Động & Mượt (3D + 2D + `fx.js`)

| Pha | Kích hoạt lúc nào | Diễn hoạt 3D (`board3d.js`) | Diễn hoạt 2D (`flat.js`) & Hạt (`fx.js`) |
|---|---|---|---|
| **1. Khai Hội (`B.festPop`)** | `case 'fest'` trong `ui.js` (vừa chọn ô mở Lễ Hội) | Cổng Chào phóng nảy từ đất lên theo lò xo (`scaleY: 0.1 → 1.16 → 0.96 → 1.0`, 460ms); mề-đay `×2` lắc mạnh biên độ `0.42 rad` rồi tắt dần; hào quang chớp sáng đỉnh rồi dịu về nhịp thở. | Khung ô 2D bùng sáng, dải đèn lồng nảy ra. `SGFx`: **3 chùm pháo hoa vàng–đỏ + 10 cánh hoa mai vàng (`SP.mai`) + 8 xác pháo đỏ (`SP.redPaper`)** bung tỏa quanh ô! |
| **2. Dời Lễ Hội (`F.festMove`)** | `case 'fest'` khi trước đó bàn **đã có** `oldFest >= 0` ở ô khác | Nếu `oldFest >= 0 && oldFest !== e.i`: bắn **vệt sao vàng vòng cung** (`SGFx`) từ `view.spot(oldFest)` bay vút sang `view.spot(e.i)` (340ms) rồi mới bung `festPop()` ở ô mới — giúp người chơi thấy rõ Lễ Hội vừa di chuyển đi đâu! | Chạy chung 1 hàm hạt trên `SGFx`, dùng được cho cả bàn 3D lẫn 2D. |
| **3. Đang Lễ Hội (Idle)** | Suốt thời gian `V.fest >= 0` *(tự tắt khi `weak >= 1`, `calm()`, hoặc `prefers-reduced-motion`)* | • `B._l` (đèn lồng + cờ + mề-đay) đung đưa êm: `sin(t * 0.0022) * 0.16`.<br>• `B._aura` thở sáng nhẹ: `opacity = 0.72 + 0.20 * sin(t * 0.0032)`.<br>• 8 đốm sáng vàng 3D trong `motes` lơ lửng bay lên. | • Viền sáng `.ft-aura` thở nhẹ bằng CSS `@keyframes`.<br>• Dải đèn lồng + huy hiệu `×2` đung đưa nhẹ (`@keyframes fest-sway`).<br>• Cứ `~2.8s` thả nhẹ 1–2 cánh `SP.mai` rơi từ đỉnh ô (khi `!busy && !calm()`). |
| **4. Đối Thủ Dừng Trúng Ô Lễ Hội (`B.festHit`)** | `case 'rent'` trong `ui.js` **khi `V.fest === e.i`** | Cổng Chào nhún nảy ăn mừng (`scale: 1 → 1.14 → 1`, 380ms), mề-đay `×2` xoay lắc rộn ràng + hào quang lóe đỏ vàng (`B.glow(e.i, '#ff9a2e', 480)`). | `flat.js`: khung Lễ Hội & huy hiệu `×2` bật nảy sáng rực. `SGFx`: **chùm tia vàng + chữ nổi `LỄ HỘI ×2!` bay lên từ ô** trước khi tiền bay sang chủ đất! |

---

## 4. Thiết Kế Đồng Bộ Bàn Phẳng 2D (`games/saigon/flat.js`, `games/saigon/style.css`)

- Thay thẻ `<i class="lt">×2</i>` đơn điệu bằng khối `.fest2d` nằm trọn trên ô `V.fest`:
  - `.ft-aura`: viền sáng vàng–đỏ bo theo ô (`box-shadow: inset 0 0 10px rgba(255,190,60,.85), 0 0 12px rgba(216,52,31,.65)`), thở nhẹ bằng `@keyframes ft-pulse`.
  - `.ft-arch`: dải vòm mini đỏ–vàng vắt ngang mép ô gồm 4 chấm đèn lồng đỏ–vàng phát sáng + **huy hiệu tròn `×2` viền đồng** đung đưa nhẹ (`@keyframes ft-sway`).
  - Bảo vệ khả năng tiếp cận: đưa `.ft-aura`, `.ft-arch` vào khối `@media (prefers-reduced-motion: reduce)` để tắt animation lặp khi người dùng bật giảm chuyển động.
  - Bổ sung hàm `B.festHit()` trong cả `board3d.js` và `flat.js` (giữ đúng quy ước 2 bàn cùng bộ hàm).

---

## 5. Kiểm Chứng Hiệu Năng & Test Sau Khi Triển Khai

1. **Ngân sách 3D**:
   - Đảm bảo `SGUI.view().info().calls <= 45` (khi tắt phố ngoài, D7) và `<= 52` (khi bật phố ngoài + mở Lễ Hội + xây đầy nhà + dây điện, D8). *(Ưu tiên kỹ thuật gộp UV mề-đay `×2` chung tấm canvas với hào quang hoặc giữ `lan` tối đa 3–4 mesh để dư rộng biên an toàn).*
   - Tổng tam giác `< 105.000`, `weak` throttling tự dừng chuyển động idle của `lan` & `motes` trên máy yếu.
2. **Test tự động**:
   - `npx eslint . --max-warnings 0` và `npm test` xanh 100%.
   - `npx playwright test tests/e2e/saigon.spec.js tests/e2e/saigon-ui.spec.js` xanh 100%, 0 console errors.
   - Chụp ảnh thực tế ô Lễ Hội 3D (có nhà & đất trống) + ô Lễ Hội 2D trên `1366×768` để nghiệm thu trực quan.
