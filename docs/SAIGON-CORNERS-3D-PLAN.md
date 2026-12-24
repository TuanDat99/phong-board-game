# Kế Hoạch Nâng Cấp 4 Ô Góc 3D SaiGonMonopoly: Ảnh Chìm Đồng Bộ & Khối 3D Tương Tác

Ngày lập: 23/12/2026 (Thiết kế: Gemini · Triển khai: Claude Code).
Mục tiêu: Khắc phục tình trạng 3 ô góc **Khám Chí Hòa (10)**, **Thảo Cầm Viên (20)**, **Vào Khám (30)** (và đồng bộ luôn **Chợ Bến Thành (0)**) hiện đang trơn nền kem/vàng ở bản 3D, đồng thời tách khối 3D của 4 công trình góc thành **mô hình tương tác sống động** khi rê chuột, bấm chọn và khi diễn ra sự kiện trong ván (lấy cảm hứng từ *Monopoly Plus 3D* & *Monopoly GO!*).

---

## 1. Phân tích hiện trạng & gốc rễ vấn đề

1. **Tại sao 3 ô góc đang chưa có ảnh chìm ở bản 3D?**
   - Dự án **đã có sẵn 4 tranh màu nước Sài Gòn 197x tuyệt đẹp** (`assets/art/sg-corner0.jpg` Chợ Bến Thành, `sg-corner1.jpg` Khám Chí Hòa, `sg-corner2.jpg` Thảo Cầm Viên, `sg-corner3.jpg` Bốt Cảnh Sát Vào Khám), hoàn toàn cùng nét cọ với 36 ô phố xung quanh.
   - Tuy nhiên, trong `games/saigon/art.js` hàm `corner()` (dòng 822 & 853), hai dòng `if (!im.deep) draw(c, pic, ...)` đã **tắt hẳn tranh nền** mỗi khi vẽ cho bàn 3D (`im.deep === true`). Kết quả:
     - **Khám Chí Hòa (10)**: chỉ còn ô màu nâu vàng phẳng `#d9b27c` kẻ sọc đen + hành lang kem trơn.
     - **Thảo Cầm Viên (20)**: ô kem trắng trơn bên dưới cổng & hàng cây.
     - **Vào Khám (30)**: ô kem trắng trơn bên dưới bốt cảnh sát nhỏ.
     - Toàn bộ 36 ô cạnh bên đều đã full-bleed tranh 100%, nên 3 góc này bị "lệch tông" và trống trải rõ rệt.
2. **Tại sao khối 3D ở 4 góc chưa có độ tương tác?**
   - Trong `games/saigon/board3d.js` (dòng 314–333), cả 4 công trình góc (`TOWN.BLD.benthanh`, `TOWN.BLD.jail`, `TOWN.BLD.zoo` + 3 cây dừa, `BLD.booth`) đang bị **gộp cứng vào lưới tĩnh `fixed` (`still`)**.
   - Vì dính chết vào `still`, khi rê chuột, bấm vào ô góc, hoặc khi người chơi bị bắt vào khám / ra khám / qua Bến Thành / dừng Thảo Cầm Viên, khối 3D hoàn toàn đứng im (chỉ có khung viền vàng phẳng ở dưới mặt bàn đổi vị trí).

---

## 2. Phần A — Cải thiện Ảnh Chìm Full-Bleed cho 4 Ô Góc (`games/saigon/art.js`)

**Nguyên tắc thị giác 3D Tabletop ("Tranh Chìm Đế Gốm + Sân Đá")**:
- Vẽ **tràn 100% khung ô (`cover`-crop, bỏ viền trắng 6%)** như 36 ô còn lại để nối mạch thị giác liền lạc quanh cả bàn.
- Để tránh cảm giác "tranh dựng đứng bị đè rối dưới mô hình 3D", áp dụng **lớp làm dịu có chủ đích** ở bàn 3D (`im.deep === true`): phủ nhẹ màu giấy cổ + **họa tiết mặt sân kiến trúc** ngay dưới chân khối 3D, đồng thời giữ rìa tranh màu nước đậm nét xung quanh và dùng `halo()` viền chữ thay cho hộp chữ nhật kem che mất tranh.

### Chi tiết thiết kế từng góc trong `corner()` (`games/saigon/art.js`)

| Ô | Tên | Ảnh nền & Xử lý khi `im.deep` (3D) và 2D | Bố cục chữ & chỉ dấu |
|---|---|---|---|
| **10** | **Khám Chí Hòa** | **1) Ô Tạm giam (`70% × 70%` góc trong)**: bỏ `!im.deep`, vẽ `sg-corner1.jpg` tràn kín (`cover`, `alpha 0.72` ở 3D / `0.85` ở 2D). Ở bản 3D, vẽ thêm **vòng sân lát đá bát giác chìm** ngay dưới chân Khám 3D (`rgba(226,204,166,.55)` viền đá nâu mảnh) để khối Khám bát giác 3D như "mọc" ra từ mặt sân cổ + giữ bóng song sắt đổ mảnh (`rgba(43,29,18,.48)`).<br>**2) Hành lang chữ L "Thăm nuôi" bên ngoài**: không để kem trơn! Vẽ nền **gạch vỉa hè Sài Gòn cổ** (tông kem–rêu–đá ấm dịu + vân mạch gạch mảnh + viền chỉ xanh ngọc `#1e6f73` chạy dọc chữ L). | Chữ **`Tạm giam`** dời gọn xuống mép dưới ô vuông trong (tránh bị tháp Khám 3D che mất) với nền giấy mờ + `halo()`. Chữ **`Khám Chí Hòa`** & **`thăm nuôi`** đặt sắc nét trên hành lang chữ L có `halo()`. |
| **20** | **Thảo Cầm Viên** | Bỏ `!im.deep`, vẽ **`sg-corner2.jpg` tràn 100% ô (`cover`)** (lấy trọn hồ sen ở cạnh trước, cổng sắt rèn và tán cây cổ thụ xanh mát!). Ở bản 3D, phủ nhẹ một **lớp ánh nắng công viên ấm** (`radialGradient` tâm góc cổng `alpha 0.32 → 0`) để nền dưới chân cổng & hàng dừa 3D không bị gắt, trong khi **mặt hồ sen phía trước** nổi bật rõ ràng! Thêm đường sỏi cong nhỏ nối cổng ra mép đường. | Bỏ khung chữ nhật kem đục che hồ sen; thay bằng dải `mist()` mờ đáy ô + chữ **`Thảo Cầm Viên`** màu nâu đậm có `halo()` viền kem. |
| **30** | **Vào Khám** | Bỏ `!im.deep`, vẽ **`sg-corner3.jpg` tràn 100% ô (`cover`)** (lấy rõ bốt gác sọc đỏ–trắng, còi đồng & biển cấm). Ở cả 2D và 3D, thêm **viền cảnh báo giao thông Sài Gòn 197x** (khung vạch sọc chéo đỏ son–kem mảnh `45°` dày `0.075u` quanh mép trong ô) + **đế vòng xoay đá xám mờ** ngay dưới chân bốt 3D ở góc trên-phải để bốt nổi bật sắc nét. | Dải `mist()` mờ đáy ô + chữ **`Vào Khám`** đỏ son `#a92822` cỡ lớn có `halo()` viền kem nổi bật. |
| **0** | **Chợ Bến Thành** *(đồng bộ 4 góc)* | Bỏ `!im.deep`, vẽ **`sg-corner0.jpg` tràn 100% ô (`cover`, `alpha 0.58` ở 3D / `0.95` ở 2D)** + vòng cung sân đá Quách Thị Trang mờ quanh chân chợ 3D. Đảm bảo vùng chữ `ĐI`, mũi tên đỏ và `+2.000đ` có `mist()` nhẹ phía sau nên cực dễ đọc. | Giữ bố cục `ĐI`, mũi tên đỏ, `+2.000đ` và tên `Chợ Bến Thành` dùng `halo()`. |

> **Ghi chú mở rộng sau này (không chặn bước làm hiện tại)**:
> - Dùng ngay 4 ảnh `sg-corner0..3.jpg` sẵn có giúp **đẹp và đồng bộ ngay lập tức, 0 KB tài nguyên thêm, `D4` giữ nguyên 59 ảnh**.
> - Khi Nano Banana mở lại quota, có thể tùy chọn vẽ thêm bộ nền góc nhìn cao 45° (mặt sân bát giác, hồ sen nhìn xéo, bùng binh ngã tư) nếu muốn nâng độ diorama lên thêm một bậc nữa.

---

## 3. Phần B — Tương tác Khối 3D Nổi cho 4 Công Trình Góc (`board3d.js`, `flat.js`, `ui.js`, `models3d.js`)

### 3.1 Kiến trúc 3D & Ngân sách Draw Calls (bảo đảm đạt chuẩn `D8`: `calls <= 52`, `triangles < 105.000`)

Hiện trạng đo trên `board3d.js`: `41–45 draw calls`, `~95.276 tam giác` (trần test `D8` là **52 draw calls** và **105.000 tam giác**).

1. **Tách 4 công trình góc ra khỏi `fixed` (`still`)**:
   - Tạo 4 `THREE.Group` độc lập lưu trong bảng `const corners = {};` (khóa `0, 10, 20, 30`), mỗi góc chứa một `Mesh` xây bằng `new Kit()` dùng lại **chung chất liệu `townM`** (riêng bốt cảnh sát ô 30 dùng `townM` hoặc `flatM` sẵn có):
     - `corners[0]`: `TOWN.BLD.benthanh` đặt tại `(wx(11.34), 0, wx(10.88))`, scale gốc `0.88`.
     - `corners[10]`: `TOWN.BLD.jail` đặt tại `(wx(0.975), 0, wx(11.025))`, scale gốc `1.02`.
     - `corners[20]`: `TOWN.BLD.zoo` + 3 cây dừa `TOWN.BLD.palm` (tọa độ tương đối theo tâm góc `(wx(0.76), 0, wx(0.52))`!) để khi Thảo Cầm Viên nhún/đung đưa thì cả cổng lẫn hàng dừa cử động hài hòa!
     - `corners[30]`: `BLD.booth` đặt tại `(wx(11.25), 0, wx(0.55))`, scale gốc `1.4` + **1 chóp đèn còi cảnh sát nhỏ trên đỉnh bốt** (`SphereGeometry` bán kính `0.036`, `MeshBasicMaterial` đổi màu đỏ `#ff3b2f` / xanh `#2d7dff`, mặc định `visible = false` khi không chớp → **0 draw call lúc đứng yên**, chỉ `+1` lúc đang hú còi/hover!).
   - **Tổng chi phí hiệu năng**: chỉ tăng đúng **+4 draw calls** (`41 → 45` lúc thường, `45 → 49` lúc nhiều hiệu ứng — **dưới ngưỡng 52**!) và chỉ tăng **~80 tam giác** cho đèn chớp cảnh sát!
   - **Tâm biến đổi (`pivot`)**: đặt `y = 0` tại chân nền từng công trình để khi phóng to (`scale`) hay nhún (`scale.y`) thì chân công trình **luôn dính mặt bàn**, không bao giờ bị hở chân hoặc chìm xuyên bàn!
   - **Lưu trữ thông số gốc**: mỗi mục trong `corners[i]` lưu `{ g, s0, y0, r0, act: 0, hov: 0 }` để mọi hoạt ảnh đều trả về chính xác vị trí/tỉ lệ ban đầu và khi `flush()`/`halt()` chạy thì không bao giờ bị lệch vĩnh viễn.
   - **Lưu ý Raycast (`tileAt`)**: `tileAt(e)` đã chiếu tia lên mặt phẳng `ground (y = 0)` nên việc tách 4 khối 3D **không làm trượt bất kỳ cú bấm nào trong 40/40 ô của test `D8`**!
   - **Lưu ý `D8` Shadow Audit**: các khối góc mới bật `castShadow = receiveShadow = true` y như `still` cũ; khi góc đứng yên hoàn toàn không gọi `shade()` thêm để giữ nguyên `shadowAudit().count` bất biến lúc bàn đứng yên!

### 3.2 Hệ thống 3 Tầng Tương Tác Nổi Khối

#### Tầng 1 — Rê chuột lên ô góc (`hover(i)` trong `board3d.js`)
Khi `i` đổi sang `0, 10, 20, 30` (hoặc rời khỏi ô góc cũ):
- **Nâng khối nổi mượt (Tactile Lift, `180ms` ease-out)**:
  - Khối góc được trỏ tới: nâng nhẹ `g.position.y = 0.03`, nở `scale = s0 * 1.065` (rời chuột thì hạ êm về `y = 0, scale = s0` trong `160ms`).
  - **Viền đất theo chủ đề góc**: `ring` (vòng chọn khi hover) đổi màu theo góc thay vì một màu vàng đơn điệu:
    - Ô 0 (Bến Thành): vàng đồng sáng `#f2c651`
    - Ô 10 (Khám Chí Hòa): hổ phách–cam sắt `#d97c38`
    - Ô 20 (Thảo Cầm Viên): xanh ngọc lá `#3fa86a`
    - Ô 30 (Vào Khám): đỏ cảnh báo `#e03c2b`
- **Phản ứng đặc trưng từng góc lúc rê chuột**:
  - **Ô 10 (Khám Chí Hòa)**: nếu đang có người trong khám (`bars.visible`), song sắt `bars` **rung nhẹ 1 nhịp** (`rotation.z = sin(f * 3π) * 0.03`).
  - **Ô 20 (Thảo Cầm Viên)**: cổng & hàng dừa **nghiêng theo làn gió nhẹ** (`rotation.z = sin(f * 2π) * 0.032`); nếu `pot.visible` đang bật thì **Hũ Thảo Cầm Viên nảy nhẹ 1 cái** (`scale * 1.12`).
  - **Ô 30 (Vào Khám)**: bốt cảnh sát hơi nghiêng bật + **chóp đèn cảnh sát trên đỉnh chớp đỏ–xanh 2 nhịp** (`400ms`).
- **Hiệu năng**: chỉ chạy một `tween` ngắn (tự dừng ngay khi xong), không chạy vòng lặp vô hạn lúc hover; khi `calm()` thì không tạo tween.

#### Tầng 2 — Bấm chuột vào ô góc (`onTile(i)` → `view.cornerAct(i, 'tap')`)
- Ngay khi người chơi bấm vào một ô góc để mở bảng thông tin (ở cả 3D và 2D):
  - Khối 3D thực hiện pha **nén – bật nảy (Squash & Stretch, `260ms`)**: `scaleY: 1 → 0.88 (t=0.25) → 1.10 (t=0.62) → 1.0`, `scaleXZ` bù thể tích nhẹ (`1.06 → 0.96 → 1.0`).
  - Vòng sáng `B.glow(i, themeColor, 360)` loé lên mặt đất khớp màu góc.

#### Tầng 3 — Phản ứng theo sự kiện ván chơi (`view.cornerAct(i, kind)` + `ui.js`)

| Sự kiện trong `ui.js` | Gọi hàm | Phản ứng khối 3D (`board3d.js`) | Phản ứng bàn 2D (`flat.js`) |
|---|---|---|---|
| Qua / dừng Chợ Bến Thành (`case 'cash'`, `why === 'go'`) | `view.cornerAct(0, 'go')` | Chợ Bến Thành **bật cao ăn mừng** (`scale 1.15`, `y + 0.08`, `380ms`) + quầng vàng `B.glow(0, '#f2c651', 520)`. | Ô 0 loé viền vàng + nảy nhẹ ảnh chợ (`scale 1.05`). |
| Bị bắt tại Ô 30 Vào Khám (`case 'jail'` khi `X.pos === 30`) | `view.cornerAct(30, 'bust')` | Bốt cảnh sát **nhảy dựng + rung lắc ngang (`rotation.z ±0.12`) + chóp đèn chớp đỏ/xanh liên hồi 4 nhịp** (`480ms`) khớp tiếng còi `siren`! | Ô 30 nháy viền đỏ–xanh luân phiên + rung nhẹ (`380ms`). |
| Rơi vào Khám Chí Hòa (`case 'jail'` ngay lúc đáp ô 10) | `view.cornerAct(10, 'lock')` | Khối Khám bát giác **dậm mạnh xuống bàn (`scaleY 0.85 → 1.05 → 1.0`, `320ms`)** khớp cú sập song sắt `view.bars(true)`! | Ô 10 giật nhẹ + song sắt `.jbars` sập xuống. |
| Ra khỏi Khám (`case 'free1'`) | `view.bars(false)` + `view.cornerAct(10, 'free')` | **Nâng cấp `B.bars(on)`**: khi `on === false` (và không còn ai khác trong khám!), song sắt **trượt ngược lên cao (`y: 0 → 2.2`, `260ms`) rồi mới ẩn**, thay vì biến mất cứng đơ! Khối Khám nhún nhẹ giải phóng. | `.jbars` trượt lên & mờ dần (`240ms`) rồi ẩn. |
| Dừng Thảo Cầm Viên / Hốt Hũ / Mở Lễ Hội (`why === 'pot'` hoặc dừng ô 20 trong `case 'land'`) | `view.cornerAct(20, 'zoo')` | Cổng & hàng dừa Thảo Cầm Viên **nhún vui & rung lá (`360ms`)**; nếu `why === 'pot'` thì hũ `pot` bật nảy mạnh kèm mưa tiền! | Ô 20 loé xanh–vàng ấm + nảy nhẹ. |

### 3.3 Hiệu ứng nền siêu nhẹ cho Thảo Cầm Viên (tự tắt khi `weak` hoặc `calm()`)
- Trong `tick()` (khi `!calm() && !weak` và `corners[20].act === 0 && corners[20].hov === 0`), cho khối `corners[20]` (hàng dừa Thảo Cầm Viên) **đung đưa gió nhẹ siêu chậm** (`Math.sin(t * 0.0014) * 0.012` radian — hầu như 0 tốn CPU, tạo sức sống cho góc công viên mà không làm dịch chân đế!).

---

## 4. Đồng bộ hai bàn & danh sách file cần sửa

| File | Thay đổi chính |
|---|---|
| `games/saigon/art.js` | Nâng cấp `corner()` vẽ full-bleed `sg-corner0..3.jpg` cho **cả 3D (`im.deep`) lẫn 2D**, thêm sân bát giác & vỉa hè hành lang thăm nuôi (ô 10), ánh nắng công viên giữ rõ hồ sen (ô 20), khung sọc giao thông cảnh báo & đế bùng binh (ô 30), vòng xoay Chợ Bến Thành (ô 0), chữ dùng `halo()` sắc nét. |
| `games/saigon/board3d.js` | Tách 4 công trình góc ra khỏi `fixed` vào `corners = { 0, 10, 20, 30 }` (thêm đèn chớp cảnh sát cho ô 30); nối `hover(i)` nâng nổi + đổi màu `ring` + micro-animation từng góc; thêm `B.cornerAct(i, kind)`; nâng cấp `B.bars(on)` cho phép mở song sắt mượt khi `on === false`; reset sạch `corners` trong `flush()`. |
| `games/saigon/flat.js` | Thêm `B.cornerAct(i, kind)` và nâng cấp `B.bars(on)` trượt mở song sắt đồng bộ với `board3d.js`. |
| `games/saigon/ui.js` | Gọi `view.cornerAct(i, 'tap')` khi bấm ô góc (`onTile`), `view.cornerAct(0, 'go')` khi qua/dừng Bến Thành, `view.cornerAct(30, 'bust')` & `view.cornerAct(10, 'lock')` trong `case 'jail'`, `view.bars(false)` + `view.cornerAct(10, 'free')` khi hết người trong khám ở `case 'free1'`, `view.cornerAct(20, 'zoo')` khi dừng Thảo Cầm Viên / hốt hũ. |

---

## 5. Tiêu chí nghiệm thu (Acceptance Criteria)

1. **Thị giác 4 góc ở 3D (`1366×768` & `1280×800`)**:
   - Không còn ô góc nào trơn nền kem/nâu trống; cả 4 góc (0, 10, 20, 30) đều có tranh chìm 197x hòa quyện với khối 3D và tên ô đọc rõ ở cả góc Chuẩn lẫn Nhìn thẳng.
2. **Tương tác nổi khối**:
   - Rê chuột qua từng góc 0 / 10 / 20 / 30 thấy khối 3D nâng nhẹ & có phản ứng riêng; rời chuột hạ về đúng gốc (`y === 0, scale === s0`).
   - Bấm ô góc có phản hồi nảy; đi qua Bến Thành, bị bắt ở Vào Khám (đèn chớp đỏ–xanh), sập/mở song sắt Khám Chí Hòa, dừng Thảo Cầm Viên đều kích hoạt hoạt ảnh đúng góc.
   - Bị cắt ngang bằng `halt()` / tạo ván mới không để lại góc nào lệch vị trí hay đèn còi sáng kẹt.
3. **Kiểm thử tự động đạt 100%**:
   - `npx eslint . --max-warnings 0` sạch.
   - `npm test` đạt hết.
   - `tests/e2e/saigon.spec.js`: toàn bộ `D4`, `D7`, `D8` đạt — đặc biệt **`calls <= 52`**, **`triangles < 105.000`**, **`black < 0.005`**, **`shadowAudit().count` bất biến khi bàn đứng yên**, và **40/40 ô bấm trúng ở cả 2 góc nhìn**.
   - Bổ sung 1 bài test E2E nhỏ trong `saigon.spec.js` kiểm tra: (a) 4 ô góc bản 3D có độ phong phú màu/chi tiết ảnh chìm (không còn nền phẳng), và (b) `cornerAct` + hover góc trên cả 3D & 2D chạy xong không rò rỉ tween hay lệch tỉ lệ.
