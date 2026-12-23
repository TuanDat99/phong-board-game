# Kế hoạch Nâng cấp Đồ họa 3D & Toa Tàu — Tàu Xuyên Âu (Ticket to Ride: Europe)

Tài liệu thiết kế kế hoạch nâng cấp **khối toa tàu có ống khói**, **highlight tuyến theo màu người chơi**, và **bản đồ 3D chuẩn & dễ nhìn hơn** cho **Tàu Xuyên Âu** (`games/ttr/`), tham khảo bản *Ticket to Ride Digital* (Marmalade Game Studio) và *Board Game Arena*.

> **Tình trạng**: Bước 1 (đoàn tàu khối có ống khói, dải màu theo người chơi, soi mạng lưới) đã xong. Từ Phương án B đã làm phần tên thành phố phẳng và nét. Chưa làm: Smart Tilt. Phương án A (Three.js) chưa làm.

---

## 1. Nâng cấp Khối Toa Tàu 3D & Ống Khói

### Vấn đề hiện tại
- `A.carPiece` (`games/ttr/art.js`) mới chỉ vẽ hình chữ nhật bo góc đùn bóng 5px — nhìn giống viên gạch/domino hơn là mô hình toa tàu.
- Đầu máy `A.locoPiece` chỉ chạy thoáng qua lúc xây rồi biến mất, để lại toàn hình chữ nhật phẳng.

### Thiết kế mới
- [x] **Cấu trúc đoàn tàu trên mỗi tuyến (Train Consist)**:
  - **Ô đầu tiên (`k === 0`) hoặc tuyến 1 ô**: đặt **Đầu máy mini 3D có ống khói đồng thau**, nồi hơi bo tròn, cabin lái, đèn pha vàng ấm và làn khói trắng mờ nhẹ (tắt khi `Common.fx.calm()`). Nhìn thoáng qua nhận ra ngay đoàn tàu hỏa.
  - **Các ô tiếp theo (`k > 0`)**: nâng cấp `A.carPiece` thành **khối toa tàu 3D nhiều tầng**:
    1. **Bóng đổ tiếp đất** mềm lệch góc dưới–phải (đồng nhất hướng ánh sáng trên bản đồ).
    2. **Khung gầm & móc nối (chassis + couplers)** kim loại sẫm ở hai đầu toa để các toa trông gắn thành một đoàn liền mạch.
    3. **Thân toa dựng khối sâu (~8–10px)** có thành bên rõ, **ô cửa sổ vàng ấm / sọc nổi** và mặt tối đúng hướng sáng.
    4. **Mái vòm 2 tầng (clerestory roof) + ống khói / nắp thông gió đồng thau nhỏ** nhô lên khỏi mái giúp dễ nhận diện khối 3D ở mọi góc nhìn.
- [x] **Chuẩn hóa hướng ánh sáng theo góc tuyến (`ang`)**: Khi góc tuyến nằm ở nửa `|ang| > 90°`, giữ mặt bên tối và bóng đổ luôn nằm về phía dưới–phải (không bị đảo sáng trên các tuyến chạy Đông–Tây).

---

## 2. Highlight Tuyến Theo Màu Người Chơi (Owner Route Highlight)

### Vấn đề hiện tại
- Khi một tuyến đã có chủ (`.rt.taken`), lớp ô gốc chỉ mờ đi (`opacity: .28`), không có quầng/vệt màu theo chủ sở hữu nên ở ván 4–5 người rất khó lần nhanh mạng lưới của từng người chơi trên bản đồ châu Âu.

### Thiết kế mới
- [x] **Dải màu chủ sở hữu dọc theo tuyến (`data-owner` + `--oc` / `--ol`)**:
  - Bên dưới đoàn tàu đã đặt, hiển thị một **nền ray phát sáng mềm (track bed aura)** chạy dọc `r.path` theo màu của chủ tuyến (`stroke: var(--oc)`, độ rộng ~24–28px, opacity ~0.38) kết hợp **viền sáng mảnh** hai mép ray (`var(--ol)`), vừa nổi rõ mạng lưới của từng người vừa làm khối toa tàu 3D tách hẳn khỏi nền bản đồ cổ.
- [x] **Tương phản riêng cho 5 màu đoàn tàu**:
  - **Đen (`black`)**: thêm viền ngoài ánh bạc/kem (`#e6dfd5`) và chi tiết đồng thau trên toa tàu để không bị chìm trên nền biển/núi sẫm.
  - **Vàng (`yellow`)**: thêm viền ngoài nâu hổ phách (`#5c3e05`) để không lẫn vào nền giấy bản đồ.
  - **Đỏ / Xanh dương / Xanh lá**: dùng hào quang cùng tông ấm/mát có độ bão hòa vừa phải để không lấn át tuyến chưa xây bên cạnh.
- [x] **Tương tác soi mạng lưới**:
  - Rê chuột (hoặc chạm giữ) vào **thẻ người chơi** (`.pl[data-p]`) → làm sáng toàn bộ các tuyến & nhà ga của người đó, dịu nhẹ tuyến người khác để dễ đọc chiến thuật đối thủ.
  - Rê chuột vào **vé đích** → ngoài cung nối đứt nét giữa 2 thành phố, làm sáng luôn các tuyến của bạn đang góp phần nối vé đó.

---

## 3. Nâng cấp Bản đồ 3D Chuẩn Hơn & Dễ Nhìn Hơn

### Tại sao bản 3D hiện tại chưa "chuẩn 3D" và khó nhìn?
1. `#boardWrap` hiện chỉ dùng `CSS perspective(1900px) rotateX(15deg)` nghiêng nguyên một tấm **SVG 2D phẳng**:
   - Phần Bắc Âu bị nén nhỏ và mờ nét do trình duyệt rasterize vector SVG khi nghiêng 3D.
   - Toa tàu, thành phố, nhà ga và **chữ tên thành phố** bị ngả bẹt ra sau như hình dán sticker thay vì **đứng thẳng lên khỏi mặt bàn**.
   - Địa hình bản đồ hoàn toàn phẳng, thiếu chiều sâu ánh sáng và không đổi được góc camera.

### Hai phương án nâng cấp (chọn 1 trong 2)

#### Phương án A — 3D Thật bằng WebGL / Three.js *(Chuẩn 3D nhất, giống bản Marmalade)*
- **Kỹ thuật**:
  - Tự lưu duy nhất 1 file `assets/vendor/three.module.min.js` (giấy phép MIT, ~150 KB, chạy **100% offline**, không cần bundler/build).
  - Giữ nguyên 100% `games/ttr/engine.js` và `map.js` (toạ độ `1600×1100` ánh xạ trực tiếp sang mặt phẳng XZ trong Three.js).
  - **Bản đồ địa hình 3D**: Plane phủ `eu.jpg` kèm bump/displacement map nhẹ (dãy Alps, Pyrenees, Carpathians nhô nhẹ, mặt biển có ánh phản chiếu dịu) + đèn mặt trời đổ bóng thật (`PCFSoftShadowMap`).
  - **Toa tàu & Đầu máy 3D thật (Low-poly procedural, 0 file model ngoài)**: Dựng từ hình khối Three.js (thân vát, mái vòm, ống khói hình trụ, bánh xe, đèn pha, khói bay) đứng dựng thực sự trên mặt bản đồ, xoay theo góc tuyến và thả bóng thật.
  - **Nhà ga & Chốt thành phố 3D**: Nhà ga mái nhọn có tháp đồng hồ đứng thẳng vuông góc mặt đất; chốt thành phố hình trụ nổi 3D.
  - **Tên thành phố & HUD siêu sắc nét (Billboard / Screen-space HTML Overlay)**: Chiếu toạ độ 3D của 49 thành phố qua `vector.project(camera)` ra lớp chữ HTML/SVG phẳng đứng thẳng — **không bao giờ bị mờ hay nghiêng khó đọc**.
  - **Camera mượt**: Pan, zoom, kéo chỉnh nhẹ góc nghiêng (pitch 28°–65°), nút `🧊 3D / 2D` xoay camera êm về góc nhìn thẳng từ trên xuống (`90°`). Tự động fallback về SVG 2D nếu trình duyệt không có WebGL.
- **Ưu điểm**: Đẹp vượt trội, chuẩn 3D thật, toa tàu & ống khói nhìn đã mắt ở mọi góc zoom.
- **Lưu ý**: Cần viết lại renderer bản đồ (~350–500 dòng trong `board-3d.js`) và chạy lại `tests/e2e/layout.spec.js` (kiểm tra bấm trúng cả 49 thành phố trên PC + mobile) với cơ chế raycasting / projection.

#### Phương án B — 2.5D Diorama nâng cao ngay trên SVG *(Nhẹ nhất, 0 thư viện, sửa nhanh)*
- **Kỹ thuật**:
  - ✅ **Tách riêng lớp chữ tên thành phố ra ngoài lớp CSS nghiêng**: Chiếu toạ độ bằng `toScreen(c.x, c.y)` để render nhãn thành phố phẳng, đứng thẳng, sắc nét tuyệt đối trên lớp overlay → hết hẳn lỗi chữ nghiêng/mờ.
  - **Đùn khối 2.5D đứng cao hơn**: Nâng chiều cao thân toa tàu (10–12px), thêm ống khói + mái vòm + khói nhẹ cho toa đầu, làm nhà ga & chốt thành phố cao nổi hẳn lên với bóng đổ mềm (`feDropShadow` / lớp `#shadows` riêng).
  - **Smart Tilt**: Giảm góc nghiêng mượt (`15° → 6°`) khi người chơi zoom sát vào vùng nhiều tuyến chật (Trung Âu: Paris–Bruxelles–Frankfurt–Zürich–München–Wien) để bấm không bao giờ nhầm, đồng thời giữ góc nghiêng đẹp khi xem toàn cảnh.
  - **Tăng tương phản nền bản đồ**: Thêm lớp vignette nhẹ + làm mờ dịu vùng đất phía sau để tuyến màu và đoàn tàu nổi bật rõ như bản BGA / Days of Wonder.
- **Ưu điểm**: 0 thư viện ngoài, dung lượng cực nhẹ, giữ nguyên 100% kiến trúc SVG và `toMap`/`toScreen` hiện tại, triển khai nhanh và ít rủi ro vỡ test.

---

## 4. Thứ tự triển khai khuyến nghị

1. **Bước 1 (Làm ngay, áp dụng được cho cả A và B)**:
   - Thiết kế lại **Highlight tuyến theo màu người chơi** (`data-owner`, aura ray + tương tác hover thẻ người chơi) và nâng cấp **khối toa tàu 3D + đầu máy có ống khói**.
2. **Bước 2 (Chọn Phương án A hoặc B cho Map 3D)**:
   - Nếu muốn nhanh, gọn, siêu nhẹ → làm **Phương án B** (tách nhãn thành phố sắc nét + Smart Tilt + 2.5D khối cao).
   - Nếu muốn 3D thật ấn tượng kiểu bản Marmalade trên Steam/iOS → làm **Phương án A** (Three.js offline + screen-space labels + procedural 3D trains & stations).
3. **Bước 3 (Kiểm thử)**:
   - Chạy `npm run check` (đặc biệt `tests/e2e/layout.spec.js` bấm thử đủ 49 thành phố ở cả 3D và 2D trên desktop & mobile `375×812`).
