# Báo Cáo Kiểm Thử Giả Lập 10.000+ Ván & Đa Cấu Hình PC (QA Stress Report)

Ngày kiểm thử: 23/12/2026 (bản live mới nhất gồm cả bộ hoạt ảnh `SAIGON-ANIMATION-PLAN.md` và `saigon-popup.spec.js` Claude Code vừa hoàn thiện).
Mục đích: tổng hợp toàn bộ số liệu chạy thực tế và ghi lại các lỗi/điểm yếu cần Claude Code xử lý.

---

## 1. Tổng hợp kết quả chạy thực tế

### 1.1 Luật chơi, bảng quyết định, popup & mô phỏng cực hạn

| Hạng mục kiểm thử | Quy mô chạy | Kết quả |
|---|---:|---|
| `npx eslint . --max-warnings 0` | Toàn bộ dự án | **0 lỗi, 0 cảnh báo** |
| `npm test` (cả 4 game) | 194 bài kiểm thử | **194 đạt, 0 lỗi** *(1 `# TODO` chủ đích ở S27 theo ý chủ dự án)* |
| `tests/saigon-table.test.js` (`S28–S31`) | **35.486 tổ hợp chính xác** *(21.144 thẻ, 902 thuê Lễ Hội, 13.440 đáp 40 ô)* | **6/6 đạt · 0 sai luật** |
| `GAMES=10000 tests/saigon-popup.test.js` (`S32`) | **10.000 ván SaiGonMonopoly** · **4.241.854 nước đi** · **1.497.172 popup** · **536.664 cú bấm nút** | **100% đạt · 0 lỗi · 0 kẹt** *(8.657 phá sản còn 1 người + 1.343 chạm giới hạn vòng; trung vị 43 vòng, dài nhất 207 vòng)* |
| `tests/saigon-soak.js` (bàn đối chiếu 6 luồng, trạng thái cực đoan) | **6.250 ván** *(3.150 thế khủng hoảng)* · **2.013.845 nước đi** | **100% đạt · 0 lệch tiền/nhà/sở hữu** |
| **Tổng cộng SaiGonMonopoly đã giả lập** | **16.250+ ván · 6.255.699 nước đi** | **0 lỗi luật, 0 kẹt ván, 0 rò rỉ tài sản** |

- **Cân bằng ghế ngồi (cùng cấp độ máy, 10.000 ván S32)**: 2 người `526 / 586`; 3 người `361 / 360 / 390`; 4 người `237 / 273 / 317 / 284` — không lệch ghế đi trước.

### 1.2 Giao diện (UI), hoạt ảnh thật & đa cấu hình màn hình PC

| Hạng mục kiểm thử | Phạm vi | Kết quả |
|---|---|---|
| `tests/e2e/saigon-popup.spec.js` (4 luồng màn hình `1366×768`, `1280×720`, `1536×864`, `1100×700`) | 5 bài E2E popup thật & bảng kết quả | **5/5 đạt** |
| `tests/e2e/saigon.spec.js` (`D1–D8`, hoạt ảnh thật, 3D xoay/rê bàn, Sổ Đỏ, bóng đổ, biển số xúc xắc) | 34 bài E2E trên Chrome thật | **34/34 đạt** |
| Hạm đội 8 cấu hình PC (`1920×1080`, `1440×900`, `1366×768`, `1280×800`, `1280×720`, `1024×768`; VI & EN; 3D & Flat; trạng thái nặng 8–10 lô đất + Khay Sổ Đỏ Option A + Tạm giam + Hộp Nợ) | Bố cục, tràn viền, đè thẻ `#pl0..3` / `#bank` / `#bar`, vị trí `#tip`, lỗi Console | **0 lỗi JS, 0 tràn ngang/dọc, 0 chồng đè thẻ** *(nhưng lộ Lỗi #1 trên PC không GPU)* |
| Kiểm tra từng hoạt ảnh mới (`SAIGON-ANIMATION-PLAN.md`) trên cả **2D & 3D** | Biên lai Thuế Môn Bài (ô 4) & Xa Xỉ Phẩm (ô 38), Trúng Độc Đắc Xổ Số (`.cv-ray.big`, `.cv-jack`, `draw5`), xây biệt thự + tách 5→4, phá sản sập nhiều nhà cùng lúc, `halt()` cắt ngang giữa thẻ | **Đạt 100%, 0 DOM rác (`.taxslip`, `.dmini`, `.fl`, `.scf` = 0 sau khi dọn)** |
| Trang chủ (`index.html`) + 3 game còn lại (`ttr`, `loveletter`, `geisha`) ở `1280×720` & `1366×768` | Tràn ngang/dọc, nhãn 1 hàng, Console | **0 tràn viền, 0 lỗi JS** |

### 1.3 Độ trễ mỗi nước đi của AI mức Khó (cả 4 game)

| Game | Số ván đo | Trung bình / nước | Đỉnh chậm nhất / nước | Ghi chú |
|---|---:|---:|---:|---|
| **SaiGonMonopoly** (4 người, Khó) | 100 ván (40.047 nước) | `0.0 ms` | `3.8 ms` | Rất mượt |
| **Tàu Xuyên Âu** (4 người, Khó) | 30 ván (7.645 nước) | `0.1 ms` | `7.4 ms` | Rất mượt |
| **Thư Tình Hoàng Cung** (4 người, Khó) | 10 ván (920 nước) | `20.9 ms` | `91.3 ms` | Cần tối ưu nhẹ (Lỗi #3) |
| **Phố Geisha** (2 người, Khó) | 10 ván (228 nước) | `36.0 ms` | **`400.8 ms`** | Khựng nhẹ trên PC yếu (Lỗi #3) |

---

## 2. Danh sách lỗi & điểm cần Claude Code sửa

### Lỗi #1 [CAO — Hiệu năng/UX trên PC yếu hoặc không có GPU rời]: Vòng lặp đứng yên 3D làm nghẽn luồng chính (`games/saigon/board3d.js`)

- **Bằng chứng đo thực tế (cùng máy, cùng cửa sổ `1366×768`)**:
  - Chrome có GPU rời (3D): `151 khung / 2.5s`, `avg = 16.6 ms` (`60 FPS`), `hoverMs = 82 ms` (`41 draw calls`, `95.276 tam giác`).
  - Chrome chế độ không GPU / phần mềm (`--use-angle=swiftshader`, giả lập laptop văn phòng / PC yếu, 3D): **`4 khung / 2.5s`, `avg = 635.1 ms` (`1.6 FPS`), `max = 1.307 ms`**, **`hoverMs = 2.892 ms` (chậm gấp 35 lần, dễ bị đơ click/hover trên 3 giây!)**.
  - Cùng máy không GPU đó chuyển sang bàn phẳng (`flat`): **`hoverMs = 248 ms`** (nhanh gấp 12 lần 3D).
- **Nguyên nhân gốc trong `games/saigon/board3d.js` (`tick()`, dòng 1094–1136)**:
  1. Bộ phát hiện máy yếu (`weak = true`, hạ DPR xuống `1` và bóng xuống `1024×1024`) **chỉ chạy khi có tween đang diễn (`if (tws.length && !weak)`)**! Khi bàn đang đứng yên chờ người chơi suy nghĩ/rê chuột (`!tws.length`), `slow` không bao giờ tăng nên `weak` **không bao giờ kích hoạt**.
  2. Trong lúc đứng yên (`!tws.length`), `tick()` vẫn gọi `ren.render(scene, cam)` ở ngưỡng tới 30 FPS (`t - last < 31`) và tính lại bản đồ bóng `2048×2048` mỗi 6 khung (`++beat % 6 === 0`), chiếm trọn 100% CPU trên máy không GPU và khóa cứng phản hồi bấm/rê chuột.
  3. Ngay cả sau khi `weak = true` đã bật, ngưỡng đứng yên ở dòng 1099 vẫn giữ cứng `t - last < 31` (30 FPS) chứ không giảm xuống nhịp thấp hơn.
- **Hướng sửa đề xuất cho Claude Code**:
  1. Đo thời gian vẽ thật của từng khung (`const t0 = performance.now(); ren.render(scene, cam); const cost = performance.now() - t0;`) hoặc theo dõi `dt` **trên cả khung đứng yên (`!calm()`)**, không chỉ giới hạn trong `tws.length`.
  2. Nếu khung vẽ liên tục chậm (`cost > 32 ms` hoặc `dt > 0.055 s`) trong ~`1.5s`: tự động bật `weak = true` → hạ `pixelRatio = 1`, giảm `shadow.mapSize` về `1024×1024`, tắt `shade()` lúc đứng yên, và **tăng khoảng nghỉ đứng yên từ `31 ms` lên `85–100 ms` (~10–12 FPS)**.
  3. Nếu dù đã bật `weak = true` mà mỗi khung `ren.render()` vẫn tốn `> 120 ms` (máy chạy software WebGL như SwiftShader): **dừng vẽ nền liên tục lúc đứng yên** (chỉ vẽ lại khi `dirty || tws.length || moving`, giống `calm()` nhưng vẫn giữ hoạt ảnh khi có nước đi), hoặc hiện một gợi ý nhỏ chuyển sang Bàn phẳng 2D mượt hơn.
  4. Xuất thêm cờ `weak: weak` trong `B.info()` để test tự động kiểm chứng được cơ chế hạ tải.

---

### Lỗi #2 [TRUNG BÌNH — Khả năng tiếp cận / Máy bật "Giảm chuyển động"]: Thiếu `@media (prefers-reduced-motion: reduce)` trong CSS (`games/saigon/style.css`, `shared/common.css`)

- **Hiện trạng**: Kiểm tra toàn bộ `shared/*.css` và `games/*/*.css` thấy **0 quy tắc `@media (prefers-reduced-motion: reduce)`**.
- **Tác động**: Dù JS đã kiểm tra `C.fx.calm()`, các hoạt ảnh thuần CSS vẫn chạy vô hạn trên các trình duyệt không tự tắt CSS animation khi bật giảm chuyển động:
  - `.cv-ray.big` (`animation: cvray 24s linear infinite` — tia nắng xoay 900×900px sau tờ vé trúng độc đắc).
  - `.plw.on::before` (`animation: breath 2.4s ease-in-out infinite`).
  - `.bar.mine .go::after` (`animation: call 1.8s ease-in-out infinite`).
  - `.tk.cur::after` (`animation: cur 1.4s ease-in-out infinite`).
  - Các hoạt ảnh mở/đóng `.pn`, `.md`, `.bub`, `.cam`, `.tip2`, `.joy .pf`, `.sad .pf`.
- **Hướng sửa đề xuất**: Thêm một khối `@media (prefers-reduced-motion: reduce)` ở cuối `games/saigon/style.css` (và `shared/common.css`) đặt `animation: none !important; transition-duration: 0.01ms !important` cho các phần tử hoạt ảnh liên tục/nảy.

---

### Lỗi #3 [THẤP — Khựng luồng chính khi chơi với máy Khó ở 2 game bài]: AI mức Khó chạy đồng bộ tới 90–400ms (`games/geisha/engine.js`, `games/loveletter/engine.js`)

- **Phố Geisha (`games/geisha/engine.js`)**: AI mức `hard` đo thực tế có nước đi đạt đỉnh **`400.8 ms`** (trung bình `36 ms`). Trên PC yếu có thể làm khựng khung hình gần nửa giây lúc tới lượt máy. Nên đặt giới hạn ngân sách thời gian (vd `~35 ms`) hoặc giới hạn số nhánh rollout trong `hard`.
- **Thư Tình Hoàng Cung (`games/loveletter/engine.js`, dòng 298–340)**: `chooseHard()` chạy tới `~900` lượt mô phỏng và mỗi lượt đều gọi `JSON.parse(JSON.stringify(Object.assign({}, G, ...)))` (`max 91.3 ms`, `avg 20.9 ms`, 1 ván 4 người Khó tốn ~`2.2 giây` CPU). Chỉ cần thay `JSON.parse(JSON.stringify(...))` bằng hàm sao chép nông các mảng nhỏ (`hands`, `discards`, `out`, `protect`, `know`, `tokens`) là tăng tốc gấp **~8–10 lần** mà giữ nguyên 100% trí tuệ AI.

---

### Lỗi #4 [NHỎ — Vệ sinh code]: `B.setMap` làm rơi các khóa ảnh phụ trong biến cục bộ `im` (`games/saigon/board3d.js`, dòng 2201)

- **Hiện trạng**:
  ```js
  B.setMap = function (img2) {
    im = { map: img2, card: im.card, corner: im.corner };
    paint();
    draw();
  };
  ```
- **Tác động**: Hiện chưa gây lỗi vì `face`, `crest`, `desk`, `cityArt` được đọc từ `opt.im` trước đó, nhưng nếu sau này `paint()` (hoặc nâng cấp 4 ô góc) đọc thêm trường từ `im` thì sẽ bị `undefined`.
- **Hướng sửa**: Đổi thành `im = Object.assign({}, im, { map: img2 });`.

---

### Lỗi #5 [NHỎ — Edge case luật SaiGonMonopoly]: 2 chi tiết nhỏ trong `games/saigon/engine.js`

1. **Lá bài *"Tiến tới tiện ích gần nhất"* (`ut10`, dòng 516–525)**: Khi tiện ích gần nhất có chủ nhưng **đang thế chấp (`G.mort[i] === true`)**, code vẫn tung 2 viên xúc xắc (`ev({ t: 'roll', ... })`, hiện hoạt ảnh lắc xúc xắc thừa trên màn hình) rồi mới tính tiền thuê = `0` và báo miễn thuê. Sửa: `if (how === 'ut10' && !G.mort[i])`.
2. **Thứ tự trả/thu nhiều người ở lá `each` & `from` (dòng 546, 581–588)**: `others` đang duyệt theo chỉ số ghế `0, 1, 2, 3` thay vì thứ tự vòng chơi theo chiều kim đồng hồ `(p + 1) % n, (p + 2) % n, ...`. Khi người chơi không đủ tiền trả hết các đối thủ ở lá `Đắc cử Chủ tịch Hội Thương gia` (`each`), thứ tự người được trả trước và người làm chủ nợ cuối cùng sẽ khác chiều chơi thật. Sửa: xây mảng `others` theo `(p + k) % G.n` (`k = 1..G.n-1`).
