# SaiGonMonopoly — Kế Hoạch Sửa Behavior (Kiểm Tra Phụ Claude) & Nâng Cấp Nhà 3D (Cấp 4 Cao Hơn, Mái Theo Màu Chủ, Dây Điện Đèn Lồng 197x)

Ngày lập: 24/12/2026 · Tác giả: Gemini (Design & QA) · Triển khai: Claude Code.

---

## Phần 1. Các lỗi Behavior & UI vừa bắt được khi kiểm tra bản SaiGonMonopoly mới nhất

Đã kiểm tra sống trên Chrome 1366×768 (cả 3D và 2D phẳng), rà mã nguồn `engine.js`, `ai.js`, `panels.js`, `ui.js`, `board3d.js`, `flat.js`, `style.css` và chạy bộ unit test SaiGonMonopoly.

### 1.1 Các hạng mục Claude vừa làm ĐẠT tốt
- **Sửa kẹt chuột Chrome MacBook (`board3d.js`)**: kiểm thử live bắn `pointerdown` phải + `contextmenu` + nuốt `pointerup` + `pointermove(buttons: 0)` → con trỏ trả về `grab` ngay lập tức, không còn dính bàn cờ; `destroy()` đã gỡ đủ listener (`pointerup`, `blur`, `contextmenu`, `visibilitychange`).
- **2 chồng thẻ Nano Banana (`sg-deck-c.jpg`, `sg-deck-x.jpg`) & 4 góc 3D**: hiển thị sắc nét trên cả 3D và 2D phẳng, `64/64` ảnh nạp đủ, `49` draw calls (`<= 52`), `98.708` tam giác (`< 105.000`).
- **Minh bạch công thức trừ tiền thuê & Lễ Hội ×2**: test live rơi vào Điện Lực Chợ Quán (2 tiện ích + xúc xắc 8 + Lễ Hội ×2) trừ đúng `1.600đ`, nhật ký ghi rõ `(Điện Lực Chợ Quán: 2 tiện ích · xúc xắc 8 · Lễ Hội ×2)`, Sổ Đỏ thêm dòng đỏ `Đang thu ×2: 200đ × xúc xắc`, bảng Nhà Đất `P.assets` hiện đúng `200đ × xúc xắc`.
- **Giao diện bảng xây nhà Hasbro (`P.site`) & bảng 5 nấc Sài Gòn (`P.up`)**: khung gọn gàng, hết hoàn toàn lỗi đè chữ trên 1366×768; 5 hình cấp nhà `sg-house1..4.jpg` + `sg-hotel.jpg` tải đủ 5/5.

### 1.2 5 lỗi Behavior / UI thật cần Claude sửa ngay

| # | Mức độ | Vị trí | Mô tả lỗi vừa bắt được | Cách sửa cụ thể |
|---|---|---|---|---|
| **B1** | **CAO** *(Console error)* | `games/saigon/panels.js:263` | Trong `P.up`, dùng `A.icon('lock')` nhưng `SGArt.icon` **không có** khóa `'lock'` (`lock` nằm ở `Common.icon`). Hậu quả: bắn **4 lỗi console** `<path> attribute d: "undefined"` mỗi lần mở `P.up` và hiện **vòng tròn xám trống** trên nấc 4 & Biệt thự bị khóa. | Đổi `A.icon('lock')` → `C.icon('lock')`. |
| **B2** | **CAO** *(Behavior `spot`)* | `games/saigon/engine.js:960–966` | Trong chế độ `G.rule.spot` ("vào đúng ô nào xây ô đó"), khi sang **đầu lượt sau (`G.phase === 'roll'`, `G.dbl === 0`, chưa tung xúc xắc)**, quân vẫn đang đậu trên ô A từ lượt trước nhưng `SG.whyNotBuild(G, p, A)` vẫn trả `""`. Hậu quả: **máy (`ai.js:885`) tự nâng cấp thêm nhà ngay trước khi đi** (lách luôn trần vòng 1–3!), còn người chơi thấy nút `Xây nhà` sáng cho ô cũ trước khi tung. | Trong `if (G.rule.spot)` của `SG.whyNotBuild`, thêm dòng chặn: `if (G.phase === 'roll' && !G.dbl) return tr('Tung xúc xắc tới ô của bạn rồi mới xây.');`. Đảm bảo: đầu lượt chưa đi (`roll && !dbl`) bị khóa; vừa đi xong (`end`) hoặc vừa tung đôi trúng ô mình (`roll && dbl > 0`) vẫn xây bình thường. |
| **B3** | **TRUNG BÌNH** *(Text sai ngữ cảnh `spot`)* | `panels.js:564`, `panels.js:900`, `ui.js:2050` | 3 câu chữ vẫn viết cứng theo luật Hasbro khi đang bật `G.rule.spot`: (1) `doing(s)` trong Cố vấn Thoát Nợ ghi `"Hạ nhà cả bộ [Tên bộ]"` khi bán biệt thự thiếu kho ở `spot` (thực tế chỉ hạ 1 ô); (2) `need()` trong `P.tile` ghi `"Đủ bộ mới được xây nhà."` dù ở `spot` đã xây được 1–4 nhà; (3) `case 'locked'` trong `ui.js` ghi `"Bộ màu này đang có nhà nên chưa đổi được."`. | Rẽ nhánh theo `V.rule.spot` / `G.rule.spot`: (1) `tr('Hạ biệt thự ') + T[s.i].name`; (2) `tr('Đủ bộ để lên biệt thự và thuê đất trống ×2.')`; (3) `tr('Ô này đang có nhà nên chưa đổi được.')`. Bổ sung đầy đủ khóa dịch trong `games/saigon/en.js` (và kiểm tra số ít/nhiều `Round 1: at most 1 house` trong `en.js`). |
| **B4** | **NHỎ** *(Behavior mời xây)* | `games/saigon/ui.js:1381` | `invite()` dùng khóa `at = G.round + ':' + i`. Nếu trong cùng 1 vòng, lá Cơ Hội đưa quân quay lại đúng ô cũ của mình thì game bỏ qua không tự mời xây lại. | Tăng một biến đếm `stepId` mỗi lần chạy `case 'move'` (reset trong `halt()`), dùng `at = stepId + ':' + i` thay cho `G.round + ':' + i`. |
| **B5** | **CAO** *(Đồng bộ bộ test `spot`)* | `tests/saigon-referee.js`, `tests/saigon-shadow.js`, `tests/saigon-rules.test.js`, `tests/saigon-abuse.test.js` | Hiện chạy `node --test tests/saigon-*.test.js` đang fail 42 test do `referee` & `shadow` mới chỉ kiểm tra bất biến Hasbro (chưa phân nhánh `G.rule.spot`). | Cập nhật `saigon-referee.js` & `saigon-shadow.js` hỗ trợ cả `G.rule.spot = true` và `false` (khi `spot = true`: chỉ kiểm tra `G.h[i] === 5` phải đủ bộ, xây tại `P.pos`, tôn trọng trần `G.round`, thế chấp/bán/đổi theo từng ô). Thêm bộ test riêng xác nhận: đứng A cấm xây C, đầu lượt chưa tung cấm xây trên ô cũ, vòng 1–3 chặn đúng trần, 2.000 ván soak `spot = true` kết thúc 100%. |
| **B6** | **NHỎ** *(Hiển thị Lễ Hội lúc phá sản nợ Ngân hàng)* | `games/saigon/ui.js:1209` (`case 'out'`) | `engine.js:1188` đã xóa `G.fest = -1` khi người phá sản nợ Ngân hàng, nhưng `ui.js` (`case 'out'`) chưa xóa `V.fest = -1` trên bản sao `V`, khiến giàn đèn Lễ Hội vẫn dính trên ô vô chủ suốt chuỗi phiên đấu giá kế tiếp. | Thêm `if (e.to < 0 && V.fest === i) V.fest = -1;` trong vòng lặp `e.lots.forEach` của `case 'out'`. Đồng thời bảo đảm `wires` (dây điện đèn lồng) & mái màu dọn sạch cùng lúc khi `V.h[i] = 0`. |

---

## Phần 2. Nâng Chiều Cao Dãy Nhà Cấp 4 (3D + 2D + Tranh Minh Họa)

Người chơi cảm nhận đúng: hiện tại **dãy nhà cấp 4 chưa cao** vì trên bàn 3D cả 4 căn đều dùng đúng 1 khối nhà 2 tầng thấp cùng hệ số `1.12` (cấp 1, 2, 3, 4 cao bằng nhau tăm tắp!), còn tranh `sg-house4.jpg` vẫn còn 2 cục nóng điều hòa nhỏ bên hông tường hồng và chiều cao chưa vượt trội hẳn so với cấp 3.

### 2.1 Bàn 3D (`games/saigon/board3d.js`, `games/saigon/town3d.js`) — **+0 draw call**
Thay đổi hàm đặt nhà `setH(houses, a, w, sx, sy, sz)` (hiện chỉ nhận 1 số scale đồng đều `k`) để hỗ trợ scale độc lập theo chiều cao `sy` và tạo **độ vươn tầng tăng rõ rệt từ Cấp 1 → Cấp 4**:

| Cấp nhà trên ô (`h`) | Số khối nhà | Hệ số ngang (`sx, sz`) | Hệ số chiều cao từng căn (`sy`) | Cảm quan thị giác trên bàn 3D |
| :---: | :---: | :---: | :--- | :--- |
| **Cấp 1** (`1 nhà`) | 1 căn | `1.04` | `[0.86]` | Nhà phố nhỏ gọn, khiêm tốn (nhà trệt / 1 lầu thấp) |
| **Cấp 2** (`2 nhà`) | 2 căn | `1.08` | `[1.00, 1.12]` | 2 căn liền kề nhấp nhô mái tự nhiên |
| **Cấp 3 ★** (`3 nhà`) | 3 căn | `1.10` | `[1.08, 1.24, 1.14]` | Dãy 3 căn mặt phố sầm uất, căn giữa nhô cao |
| **Cấp 4** (`4 nhà`) | 4 căn | `1.13` | `[1.36, 1.62, 1.50, 1.38]` | **Khu nhà phố cao tầng (3–4 lầu) vươn cao vượt trội** (~1,9× cấp 1, ~1,3× cấp 3), tạo bậc leo rõ ràng ngay trước Biệt thự! |
| **Cấp 5** (`Biệt thự`) | 1 Biệt thự | `1.18` | `1.22` *(đỉnh mái vẫn cao & bề thế nhất ô)* | Dinh thự Pháp cổ hoành tráng, chiếm trọn chiều ngang lô |

- **Lưu ý độ đẹp hình khối (`town3d.js`)**: Khi `sy` lên `1.62` ở Cấp 4, nên chia lại nhẹ chiều cao tầng trệt/tầng lầu trong texture `'house'` của `town3d.js` (thêm hàng cửa sổ lầu thứ 2 thoáng hơn, hoặc nâng nhẹ thân `BLD.house` từ `h: 0.215` → `0.24` và giảm tương ứng `sy` Cấp 1 xuống `0.78`) để ở Cấp 4 cửa sổ không bị kéo dài bất tự nhiên.
- **Giàn giáo khi xây (`B.raise`)**: Truyền đúng `sy` của căn sắp mọc vào `B.raise` và scale `scaf[0].scale.set(1, sy / 1.12, 1)` để giàn giáo tre luôn cao vừa khít căn nhà Cấp 4!

### 2.2 Bàn phẳng 2D (`games/saigon/flat.js`, `games/saigon/style.css`)
- Gắn thêm thuộc tính `data-lv` (`1..4`) trên nhóm nhà của ô (hoặc từng `.hs`): tăng chiều cao & độ nổi đổ bóng ở Cấp 3–4 để nhìn lướt bàn phẳng cũng phân biệt ngay dãy Cấp 4 cao tầng.

### 2.3 Tranh `assets/art/sg-house4.jpg` (Gemini làm khi Nano Banana mở lại quota)
- Vẽ lại 1 phiên bản **Cấp 4 — Dãy Nhà Lầu Thương Xá 4 Tầng Sài Gòn 197x** cao vút hẳn hơn Cấp 3 (tỉ lệ đứng rõ 3–4 lầu, ban công sắt chồng tầng, sân thượng phơi đồ/bồn nước cổ, **tuyệt đối không có cục nóng máy lạnh**), rồi thay trực tiếp vào `assets/art/sg-house4.jpg`.

---

## Phần 3. Mái Nhà & Mái Biệt Thự Cùng Màu Với Người Chơi (**+0 draw call!**)

Mục tiêu: nhìn lướt qua bàn 3D/2D là nhận ngay **dãy phố nào thuộc về ai** qua **màu mái nhà**, trong khi **tường vôi kem, cửa chớp xanh, ban công, bậc tam cấp vẫn giữ nguyên chất Sài Gòn 197x** (không bị nhuộm lem màu lên tường!).

### 3.1 Kỹ thuật 3D không tăng draw call (`town3d.js` + `board3d.js`)
1. **Đánh dấu đỉnh mái (`aRoof` attribute) trong `Kit` (`town3d.js`)**:
   - Thêm mảng `k.rf = []` (mặc định `0` cho mọi hình thêm vào `Kit`; khi `k.roofMode = true` — bật trong hàm dựng mái `roof()` của `block()` — đẩy `1` cho toàn bộ đỉnh mái).
   - Trong `BLD.house` và `BLD.villa`: đặt màu mái gốc `rc: '#ebe4d8'` (trắng ngà giữ nguyên vân ngói/sóng tôn từ atlas!) để khi nhân màu người chơi không bị xỉn hay sai tông.
   - `k.geo()` xuất thêm `BufferAttribute(new Float32Array(k.rf), 1)` tên `'aRoof'` cho 2 geometry `hk.geo()` (nhà phố) và `tk.geo()` (biệt thự).
2. **Shader pha màu riêng cho mái (`board3d.js`)**:
   - Tạo 1 bản `const roofM = townM.clone();` dùng chung cho `houses` và `hotels` (**+0 draw call!**).
   - Dùng `roofM.onBeforeCompile`:
     - Vertex shader nhận `attribute float aRoof; varying float vRoof;`.
     - Trong `#include <color_vertex>` (trước khi Three.js nhân mặc định `instanceColor` cho toàn bộ đỉnh):
       - Nếu `aRoof < 0.5`: **không nhân `instanceColor`**, chỉ dùng `color.rgb` (tường kem, cửa sổ, ban công giữ 100% nguyên bản!).
       - Nếu `aRoof > 0.5`: nhân `vColor.rgb *= mix(vec3(0.95, 0.92, 0.86), instanceColor, 0.82);` (nhuộm mái theo đúng màu người chơi, pha nhẹ 18% sắc ngà ấm để dù là màu Đỏ gạch, Vàng nghệ, Xanh cổ vịt, Tím mận hay Xanh biển vẫn hòa tông hoài cổ 197x, nhìn rõ sóng tôn & viên ngói!).
3. **Gán màu chủ trong `B.sync(v)` (`board3d.js`)**:
   - Với mỗi nhà phố và biệt thự của ô `i` thuộc chủ `w = v.owner[i]`:
     - Lấy `SG.color(v, w)` (bỏ mảng `TINT` cũ); có thể biến thiên độ sáng rất nhẹ `±6%` giữa 4 căn cùng ô để dãy nhà vẫn tự nhiên mà vẫn đồng nhất màu chủ!
     - Gọi `houses.setColorAt(a, COL)` và **`hotels.setColorAt(b, COL)`** + bật `houses.instanceColor.needsUpdate = hotels.instanceColor.needsUpdate = true`.
   - Khi ô đổi chủ (giao dịch hoặc phá sản kế thừa): `sync()` chạy lại tự động đổi màu mái theo chủ mới!

### 3.2 Đồng bộ bàn phẳng 2D (`flat.js` + `style.css`)
- Truyền `style="--c:` + `color(o)` + `"` lên thẻ `.hs` và `.htl`, chỉnh CSS phần mái nhà/biệt thự dùng `var(--c)` (phần thân dưới giữ màu kem `#f7f0dc` viền nâu ấm).

---

## Phần 4. Dây Điện & Dây Đèn Lồng / Đèn Dây Thập Niên 197x Khi Chung Dãy (**+1 draw call!**)

Mục tiêu: khi người chơi xây **chung dãy** (nhiều căn trên 1 ô hoặc các ô liền kề cùng chủ đã có nhà), trên bàn cờ tự động giăng **dây điện đen mảnh + dây bóng đèn tròn vàng ấm / đèn lồng nhỏ** treo võng nối từ mái nhà này sang mái nhà kia — đậm chất phố Sài Gòn – Chợ Lớn thập niên 1970!

### 4.1 Quy tắc kích hoạt "chung dãy"
Tự động sinh nhịp dây điện & đèn treo ở 2 cấp độ:
1. **Chung dãy trong cùng một ô (`h >= 2`)**:
   - Khi 1 ô có từ **2 đến 4 căn nhà** (`2 <= h <= 4`), giăng dây điện + chuỗi 3 bóng đèn vàng ấm mảnh nối giữa mái các căn kề nhau trên ô đó (khi nâng lên Biệt thự `h === 5` thì thay bằng đèn viền hiên / giữ kết nối với ô kề nếu ô kề cũng cùng chủ).
2. **Chung dãy liên ô cùng chủ (NỔI BẬT NHẤT!)**:
   - Xét mọi cặp ô phố `(i, j)` nằm trên **cùng 1 cạnh bàn cờ** (`A.cell(i).s === A.cell(j).s`), **cùng 1 chủ** (`owner[i] >= 0 && owner[i] === owner[j]`), **cả hai đều đã có nhà** (`h[i] > 0 && h[j] > 0`), và là **2 ô phố cùng cụm kề nhau** (khoảng cách `|j - i| <= 2`, tức có thể băng qua 1 ô Cơ Hội / Xổ Số chen giữa như `Xóm Chiếu ↔ Bến Bình Đông`, hoặc nối thẳng 2 ô sát vách như `Gia Long ↔ Hai Bà Trưng`, `Đại Lộ Lê Lợi ↔ Thống Nhất`).
   - Giăng **1 nhịp dây điện võng + chuỗi 5–7 bóng đèn vàng ấm xen đèn lồng mini màu chủ đất** bắc từ mái ô `i` sang mái ô `j` (kèm 2 chốt sứ / cột gỗ nhỏ ở 2 đầu mái)!

### 4.2 Kỹ thuật 3D tối ưu hiệu năng (`board3d.js` — chỉ **+1 draw call**!)
- Dựng **1 geometry mẫu `festoonGeo`** (chiều dài chuẩn `1.0` đơn vị theo trục `X`, tâm tại `(0, 0, 0)`):
  - **2 sợi dây điện mảnh song song** (một sợi dây điện đen `#231c17` căng trên, một sợi dây đèn võng hình parabol `y(u) = -sag * 4 * u * (1 - u)` bên dưới — ghép từ 6 đoạn thanh mảnh tiết diện vuông `0.0045 × 0.0045`, `~48` tam giác/nhịp).
  - **5 bóng đèn / đèn lồng nhỏ** treo dọc đường cong parabol (mỗi bóng là 1 `OctahedronGeometry(0.022, 0)` cực nhẹ `8` tam giác, xen kẽ vàng ấm `#ffe07a` và cam đỏ lồng đèn `#ff9a3c`, có cuống dây ngắn `0.015`).
  - Dùng `MeshBasicMaterial({ vertexColors: true, toneMapped: false })` → **tự phát sáng lung linh kiểu đèn dây tóc 197x mà không tốn bất kỳ nguồn sáng `PointLight` nào!**
- Tạo **1 `InstancedMesh` duy nhất**: `const wires = inst(festoonGeo, wireM, 48); wires.castShadow = false; wires.receiveShadow = false;`
- Trong `B.sync(v)`:
  - Tính tọa độ đầu mái `P1` (ô `i`) và `P2` (ô `j`), trung điểm `M = (P1 + P2) / 2`, chiều dài `L = hypot(P2.x - P1.x, P2.z - P1.z)`, góc xoay `yaw = atan2(-(P2.z - P1.z), P2.x - P1.x)`.
  - Đặt `M4.compose(M, Q4(UP, yaw), V2(L, 1, 1))` (scale dài theo `L`, giữ nguyên độ dày & kích cỡ bóng đèn? Để bóng không bị kéo dẹt theo `L`, chia làm 2 cỡ nhịp chuẩn `unitSpan` hoặc dùng `L` trong đoạn ngắn `0.22` cho nội ô và `1.0` cho liên ô — hoặc đơn giản hơn: **chỉ vẽ nhịp dây võng liên ô** bằng `wires` có `L ≈ 1.0–2.0`, scale `L` nhẹ `0.9–1.35` nên bóng tròn hoàn toàn tự nhiên, còn nội ô `h >= 3` dùng `L = 0.65` nối từ căn đầu tới căn cuối ô!).
  - Đặt `wires.count = wCount`. Khi chưa có dãy nhà → `wires.count = 0` (**+0 draw call!**). Khi có dãy nhà → **+1 draw call** (tổng `50 <= 52` ở D8, `<= 44 <= 45` ở D7, thêm `< 2.000` tam giác, tổng vẫn `< 101.000 < 105.000`!).
- **Hoạt ảnh nhẹ (tự tắt khi `weak >= 1` hoặc `calm()`)**:
  - Đung đưa vi mô quanh trục `X` cục bộ (giống gió sông Sài Gòn thổi nhẹ dây đèn) hoặc giữ tĩnh sạch đẹp nếu dùng chung `InstancedMesh` (nên giữ tĩnh nhẹ hoặc đung đưa đồng bộ toàn nhóm `wires.rotation` cực nhỏ / không tốn vòng lặp mỗi khung!).

### 4.3 Đồng bộ bàn phẳng 2D (`flat.js` + `style.css`)
- Khi 2 ô cùng cụm liền kề có nhà cùng chủ (hoặc 1 ô có `h >= 2`), gắn 1 phần tử `.wire` (SVG đường cong mảnh tối màu + các chấm sáng vàng `#ffd966` có `drop-shadow` ấm) chạy dọc theo dãy mái nhà ở mép trong của ô.

---

## Phần 5. Checklist Kiểm Chứng Bắt Buộc Sau Khi Claude Triển Khai

1. **Lint & Unit tests:** `npx eslint . --max-warnings 0` (0 cảnh báo) và `npm test` (0 fail; `i18n.test.js` xanh 100%).
2. **Test behavior `spot`, kho hết nhà & giấy bảo lãnh (`tests/saigon-rules.test.js`, `tests/saigon-table.test.js`, `tests/saigon-abuse.test.js`):**
   - Đứng ô A của mình → `SG.build(G, 0, C)` bị chặn (`ok: false`).
   - Sang đầu lượt mới (`phase === 'roll'`, `dbl === 0`) khi vẫn đậu trên ô A → `SG.build(G, 0, A)` bị chặn (`ok: false`), `SG.sites(G, 0)` trả `[]`, máy không xây lách trần vòng 1–3.
   - Đứng ô A vừa tung đôi (`phase === 'roll'`, `dbl === 1`) hoặc vừa đi xong (`phase === 'end'`) → xây ô A hợp lệ.
   - **Kho hết nhà ở `spot` (edge cases bổ sung):** (a) `h = 2, bank.house = 2, bank.hotel = 1` đủ bộ → `SG.upTo` lên thẳng cấp 5 Biệt thự và trả 4 nhà về kho (`bank.house = 4, bank.hotel = 0`); (b) bán biệt thự ở chế độ `spot` khi `bank.house = 2` → chỉ hạ đúng 1 ô đó từ `5 → 2` (không đụng ô cùng màu khác!), hoàn `3 × build / 2`.
   - **Giấy bảo lãnh (edge cases bổ sung):** (a) cầm đủ 2 lá (`['c', 'x']`), dùng 1 lá → còn đúng 1 lá và lá vừa dùng trả về đáy đúng chồng bài tương ứng (`decks.x` / `decks.c`), không được bấm dùng khi không ở khám; (b) ở lượt 3 trong khám (`jail === 3`), bấm dùng giấy bảo lãnh rồi tung không đôi → không bị thu 500đ.
   - Chạy `soak` tối thiểu 1.000 ván cho `spot: true` → 100% ván kết thúc, 0 lỗi `referee`/`shadow`.
3. **E2E & Ngân sách 3D (`npx playwright test tests/e2e/saigon.spec.js tests/e2e/saigon-popup.spec.js tests/e2e/saigon-ui.spec.js`):**
   - **0 console errors** khi mở `P.up` (xác nhận icon ổ khóa hiển thị đúng SVG `<path>` hợp lệ!).
   - D7 (`calls <= 45` không phố ngoài) và D8 (`calls <= 52` có phố ngoài, `triangles < 105.000`, `black < 0.005`) vẫn **XANH 100%** ngay cả khi cả bàn đã xây đầy nhà Cấp 4 + Biệt thự + giăng đầy dây điện đèn lồng!
   - Chụp ảnh nghiệm thu 3D + 2D: (a) so sánh trực quan độ cao Cấp 1 → 2 → 3 → 4 → Biệt thự trên cùng bàn cờ; (b) xác nhận **mái nhà đổi đúng màu 4 người chơi** trong khi tường vẫn kem sáng; (c) xác nhận **dây điện & đèn lồng 197x** nối đẹp mắt khi chung dãy!
