# Kế Hoạch Thiết Kế Lại Các Form Hỏi & Nâng Cấp 2 Chồng Thẻ (Nano Banana 197x)

Ngày lập: 24/12/2026 (Thiết kế & tạo tranh Nano Banana: Gemini · Triển khai: Claude Code).
Lookbook minh họa trực quan: `saigon_forms_decks_lookbook.md` (3 ảnh Nano Banana hoàn chỉnh).

---

## Phần 1 — Nâng Cấp 2 Chồng Thẻ `Cơ Hội` & `Xổ Số Kiến Thiết` Bằng Tranh Nano Banana

### 1.1 Hai file ảnh nguồn Nano Banana đã vẽ xong (chất lượng sơn mài/màu nước 197x, tỉ lệ ngang `3:2`, KHÔNG chữ cứng)
- **Cơ Hội (xanh ngọc Đông Dương, viền kỷ hà đồng vàng, huy hiệu đỏ son & dấu `?` chạm nổi):**
  `C:\Users\Dendi\.gemini\antigravity\brain\4dbf33de-d518-4301-b7f5-b0faf3d1da86\chance_card_back_1798048754400.jpg`
- **Xổ Số Kiến Thiết (tia nắng đỏ son–xanh ngọc cổ, lồng cầu quay số bằng đồng vàng, cành hoa mai & xấp vé cổ điển):**
  `C:\Users\Dendi\.gemini\antigravity\brain\4dbf33de-d518-4301-b7f5-b0faf3d1da86\saigon_state_lottery_card_back_1798048757060.jpg`

### 1.2 Cách tích hợp đồng bộ 3 nơi (không vỡ test `D4`, giữ song ngữ VI/EN sắc nét)
1. **Cài đặt ảnh (nén gọn JPEG `~600×400` / `~512×512`, < 90KB mỗi ảnh):**
   - **Cách sạch nhất (0 tăng số lượng ảnh, thay thế luôn bản vector cũ):** Thay thẳng 2 file `assets/art/sg-card28.jpg` (Cơ Hội) và `assets/art/sg-card29.jpg` (Xổ Số Kiến Thiết) bằng 2 bản tranh Nano Banana chất lượng cao ở trên (cắt vuông cho ô mặt bàn nếu cần, hoặc giữ tỉ lệ `3:2` dùng chung vì `cover()` trên mặt bàn tự cắt giữa rất đẹp — lưu ý riêng `sg-card28`/`sg-card29` dùng cho cả ô trên bàn lẫn 2 chồng bài, hoặc tách riêng thêm `sg-deck-c.jpg` + `sg-deck-x.jpg` và cập nhật `D4 = 61` + `embed-art.js` + `CREDITS.md`!).
   - *Khuyến nghị:* **Thay luôn `sg-card28.jpg` (cắt vuông giữa giữ trọn huy hiệu `?` và khung đồng) & `sg-card29.jpg` (cắt vuông giữ trọn lồng cầu đồng & hoa mai) + thêm `sg-deck-c.jpg` & `sg-deck-x.jpg` (bản ngang `3:2` gốc nguyên khung viền để lên nắp chồng bài 3D và lưng lá bài lật đẹp trọn vẹn 4 góc hoa văn!)**. Chạy `npm run embed-art`, cập nhật `D4` (`59 → 61`) và ghi nguồn vào `docs/CREDITS.md`.
2. **Nắp chồng bài 3D (`A.deckTop(kind, im)` trong `games/saigon/art.js`, dòng 750–805):**
   - Nhận thêm ảnh nền `im.deck[kind]` (hoặc `IM.card[28/29]` / `IM.deck`).
   - Vẽ tranh Nano Banana phủ kín bên trong khung bo góc trắng (`card(24, 28)`), giữ viền giấy trắng cổ điển quanh mép xấp bài.
   - Phủ **dải băng tiêu đề thanh mảnh + chữ `halo` sắc nét** ở mép trên (không che dấu `?` giữa của Cơ Hội và không che lồng cầu đồng của Xổ Số!):
     - **Cơ Hội:** dải chữ **`CƠ HỘI`** / **`CHANCE`** uốn gọn ở khoảng trống phía trên huy hiệu đỏ (y ≈ `86`, chữ kem `#fff3cf` viền nâu đậm, phông `Playfair Display` hoặc `Be Vietnam Pro` 900).
     - **Xổ Số Kiến Thiết:** dải băng ruy-băng đỏ son viền vàng mảnh ở khoảng trống bầu trời phía trên lồng cầu (y ≈ `78`), chữ **`XỔ SỐ KIẾN THIẾT`** / **`STATE LOTTERY`** gọn 1 dòng hoặc 2 dòng cong nhẹ để **lồng cầu đồng và hoa mai bên dưới hiện trọn vẹn 100%**!
   - Nếu ảnh chưa tải kịp (fallback): giữ nguyên hàm vẽ canvas cũ để không bao giờ trắng xóa.
3. **Mặt lưng lá bài khi lật (`A.back(kind)` trong `art.js`, dùng ở `#cardv`, bàn phẳng `flat.js`, bảng xem ô `P.tile` & hướng dẫn `guide.js`):**
   - Dùng trực tiếp `background-image: url(../../assets/art/sg-deck-c.jpg)` / `sg-deck-x.jpg` (`background-size: cover; background-position: center`) kèm lớp chữ tiêu đề mảnh có viền tối ở mép trên (bỏ bầu dục đỏ thô che giữa hình!).
   - Kết quả: Chồng bài trên bàn 3D, chồng bài trên bàn phẳng 2D, mặt lưng lá bài lúc bay lật giữa màn hình, và hình minh họa trong Hướng dẫn **đẹp đồng bộ 100% như bộ board game sưu tầm thật**!

---

## Phần 2 — Thiết Kế Lại Toàn Bộ Các Form Hỏi (`P.site`, `P.tile`, `P.buy`, `P.auction`, `P.mort`, `P.bus`, `P.fest`)

**Mục tiêu thẩm mỹ chung — Ngôn ngữ "Phiếu Giao Dịch Sài Gòn 197x":**
Hiện tại các bảng `.pn` trong `games/saigon/style.css` mới là hộp bo tròn giấy kem đơn giản, các dòng liệt kê dạng `<ul>` text còn hơi "web form" và chưa tạo cảm giác hứng khởi như thẻ nhân vật (giấy dó, nẹp góc đồng, huy hiệu).
Ta nâng cấp **hệ khung chung `.pn`** và thiết kế riêng cho **3 form quan trọng nhất** mà Claude vừa bổ sung:

### 2.1 Khung chung cho mọi Form Hỏi (`.pn`)
- **Nền & viền 197x đồng bộ thẻ nhân vật:** giấy dó kem ánh ấm (`radial-gradient` + vân giấy siêu mảnh), viền đôi đồng cổ (`2px solid #b98a45` + đường chỉ mảnh bên trong), **4 nẹp góc đồng Đông Dương** (tái dùng đúng `border-image` SVG nhẹ hoặc `::before` mảnh, không cản bấm chuột).
- **Dải tiêu đề màu chủ đề (`.pn-head`):** thay cho `<h3>` trơn lơ lửng, đưa tiêu đề vào một **dải băng màu cụm/màu chủ đề** sát đỉnh hộp (với chữ kem sáng sắc nét + icon hoặc pill trạng thái bên phải như kho nhà `28/32 · 12/12`, hay số tiền đang có).
- **Khu vực đối chiếu ví tiền (`.pn-ledger`):** 1 thanh kẻ cột gọn (kiểu sổ kế toán Sài Gòn xưa) cho thấy ngay: **Hiện có** · **Chi phí / Tiền thuê mới** · **Số dư sau thao tác** — giúp người chơi quyết định trong 1 giây mà không phải tự nhẩm!

---

### 2.2 Thiết kế lại Form Mời Xây Nhà (`P.site` — theo Concept Nano Banana `saigon_monopoly_construction_modal_v2`)

Claude đã cài sẵn logic tuyệt vời (`SG.sites`, `invite()`, `view.mark()` soi ô xây được trên bàn, giữ bảng đứng yên khi bấm xây nhiều căn liên tiếp, không gán `.go` để `Space` vẫn là tung xúc xắc). Ta nâng cấp **bố cục & trải nghiệm thị giác** của `P.site` theo đúng mockup:

1. **Header cụm màu (`.site-h`):**
   - Nền màu cụm `--g` (vd Cam đất, Đỏ son…), chữ sáng tương phản tốt (`--gi`), tiêu đề **`Cụm [Tên cụm] · Đủ bộ`**.
   - Góc phải gắn **pill kho ngân hàng thu gọn** (`Nhà 28/32 · Biệt thự 12/12`) để người chơi biết ngay kho sắp cạn hay chưa!
   - Nếu có **từ 2 cụm màu trở lên xây được**: hiển thị dãy **tab chấm màu cụm nhỏ** ngay dưới header để chuyển qua lại giữa các cụm cực trực quan thay vì nhét nút chữ xuống hàng đáy cạnh nút *Để sau*.
2. **Trưng bày 2–3 ô phố liền kề nằm ngang (`.site-plots` — Minh họa trực quan Quy tắc Xây Đều!):**
   - Thay danh sách `<ul>` dọc hiện tại bằng **2 hoặc 3 thẻ lô đất nằm ngang cạnh nhau** (`grid-template-columns: repeat(auto-fit, minmax(128px, 1fr))`):
     - Đỉnh mỗi thẻ là dải màu cụm + tên phố (`Nguyễn Trãi`, `Võ Tánh`, `Phan Đình Phùng`).
     - Giữa thẻ hiện **hình thu nhỏ nhà thật (`sg-house.jpg` × số nhà 1–4 hoặc `sg-hotel.jpg` nếu đã lên biệt thự)** — hoặc **khung nét đứt có mũi tên hướng lên + nhãn `Lượt xây tiếp theo`** nếu ô đó là ô hợp lệ tiếp theo theo luật xây đều!
     - **Trạng thái rõ rệt cho từng thẻ:**
       - **Ô được phép xây lúc này (`!whyNotBuild`):** khung sáng viền vàng đồng (`--gold`), bấm trực tiếp lên thẻ hoặc nút `+ Nhà 1.000đ` / `+ Biệt thự` đều xây được ngay!
       - **Ô tạm khóa vì luật xây đều** (vd đang có 1 nhà trong khi ô kế bên mới 0 nhà): hơi dịu màu lại + nhãn nhỏ **`Xây ô ít nhà hơn trước`** → người mới chơi nhìn 1 giây hiểu liền quy tắc nhà liền kề mà không cần đọc hướng dẫn!
       - **Ô đã lên Biệt thự (`h === 5`):** gắn huy hiệu dấu tích xanh vàng **`★ Đã có Biệt thự`**.
     - **Thanh 5 nấc nhỏ** dưới mỗi thẻ (`1 · 2 · 3★ · 4 · ♛`), đánh dấu nhỏ **`★`** tại nấc 3 nhà (*mốc sinh lời tốt nhất*).
   - Rê chuột vào từng thẻ lô đất trên form → tự soi sáng ô đó trên bàn 3D/2D (tận dụng `shine` / `tip` có sẵn!).
3. **Dải sổ sách đối chiếu dưới các ô (`.site-ledger`):**
   - Khi chọn/rê vào ô (hoặc mặc định ô đầu tiên xây được): hiện 3 cột gọn:
     - **Tiền thuê ô đó:** `320đ → 800đ ↑` (xanh lá đậm, có ghi thêm `(Lễ Hội ×2)` nếu đang Lễ Hội).
     - **Chi phí mỗi căn:** `1.000đ`.
     - **Số dư sau xây:** `6.500đ` (đổi màu cam cảnh báo nếu còn dưới `1.000đ`!).
4. **Hàng nút đáy gọn gàng:**
   - Nút chính bên phải (nền vàng đồng cổ, **vẫn KHÔNG dùng class `.go`** để giữ đúng chốt chặn phím `Space` là Tung xúc xắc!): **`Xây nhà · 1.000đ`** (hoặc bấm trực tiếp nút trên từng thẻ lô đất nếu muốn xây nhanh liên tiếp nhiều căn!).
   - Nút phụ bên trái: **`Để sau`** (đóng form).
   - *(Responsive)*: ở màn nhỏ `< 640px` tự xếp gọn lại 1 cột để không tràn màn hình.

---

### 2.3 Thiết kế lại Khối Xây Nhà Trong Bảng Xem Ô Đất (`P.tile` → `own()`)
Khi người chơi bấm vào một ô phố của chính mình trên bàn:
- **Nếu đã đủ bộ và xây được:** đặt nút **`+ Nhà [giá]` / `+ Biệt thự [giá]`** kèm dòng nhỏ **`Thuê: 320đ → 800đ`** (cho thấy lợi ích ngay lập tức) + nếu đủ bộ có nhiều ô thì thêm link nhỏ **`Mở bảng xây cả cụm →`** (mở ngay `P.site` của cụm đó!).
- **Nếu CHƯA đủ bộ màu** (Claude vừa thêm câu *"Đủ bộ màu mới được xây. Còn thiếu: ..."*):
  - Hiển thị trong một **hộp trạng thái giấy kẻ gọn (`.tile-need`)** thay vì đoạn `<p>` rời:
    - Tiêu đề nhỏ: **`Tiến độ bộ [Tên cụm]: 2/3 ô`** (có thanh pip màu cụm).
    - Liệt kê từng ô còn thiếu kèm **chấm màu nhân vật đang giữ** (hoặc nhãn *"Còn trống"* nếu chưa ai mua).
    - **Điểm ăn tiền (UX cực tiện):** Nếu ô còn thiếu đang do **máy giữ** và đang đúng lượt bạn (`roll`/`end`), gắn ngay một nút nhỏ **`Gạ đổi với [Tên máy]`** (`data-do="trade"` + truyền sẵn `to` và `want = ô thiếu` — hàm `openTrade(to, want)` trong `ui.js` dòng 1473 **ĐÃ HỖ TRỢ SẴN `to` và `want` rồi!!**). Người chơi bấm 1 cái là mở thẳng bảng Giao dịch với đúng đối thủ và chọn sẵn ô mình cần!

---

### 2.4 Đồng bộ nhẹ các Form Hỏi còn lại (`P.buy`, `P.auction`, `P.mort`, `P.bus`, `P.fest`)
Giữ nguyên toàn bộ `data-do`, `data-i`, `data-v`, class trạng thái `off` và chữ nút chuẩn (để **không phá `tests/saigon-popup.js` và `tests/e2e/saigon-popup.spec.js`** — cực kỳ quan trọng!), chỉ nâng cấp lớp áo thị giác:
- **`P.buy` (Mua đất):** Thêm dải thanh tính nhanh *"Hiện có `12.000đ` → Sau mua còn `10.000đ`"* (nếu mua xong **đủ bộ màu** thì hiện huy hiệu vàng nhỏ **`★ Mua ô này là ĐỦ BỘ!`** để người chơi thấy độ quan trọng ngay!).
- **`P.auction` (Đấu giá):** Thêm dải màu đỏ son/đồng trên đỉnh + nổi bật ô giá cao nhất kiểu bảng đấu giá cổ + giữ nguyên các nút `+100đ`, `+500đ`, `+1.000đ`, `Bỏ cuộc`.
- **`P.mort` (Nhận đất thế chấp):** Đưa 2 lựa chọn *"Chuộc luôn 110%"* và *"Giữ thế chấp nộp 10%"* thành 2 nút lớn có ghi chú lợi ích rõ ràng (*"Thu thuê lại ngay"* vs *"Tiết kiệm tiền mặt trước mắt"*).
- **`P.bus` (Xe Lam) & `P.fest` (Mở Lễ Hội):** Áp dụng khung `.pn-head` màu xanh ngọc / đỏ son + nẹp đồng 4 góc cho đồng bộ; riêng `P.bus` hiện chấm màu nhỏ của ô đích cạnh mỗi lựa chọn bước đi (xanh lá = đất trống mua được, đỏ = đất đối thủ phải trả thuê, vàng = Chợ Bến Thành / Cơ Hội!) để chọn cực sướng mắt!

---

## 3. Lưu ý an toàn test khi Claude Code triển khai

1. **Test Popup (`tests/saigon-popup.js`, `tests/saigon-popup.test.js`, `tests/e2e/saigon-popup.spec.js`):**
   - Khi nâng cấp `P.buy`, `P.auction`, `P.bus`, `P.fest`, `P.mort`, **giữ nguyên 100% danh sách `<button data-do="...">`, `data-i`, `data-v`, lớp `.off` và nội dung chữ nút** (chỉ thêm trang trí không phải `<button>`, hoặc nếu thêm nút mới như *"Gạ đổi"* thì chỉ thêm trong `P.tile` / `P.site` vốn không bị `saigon-popup.js` khóa cứng).
2. **Test Ảnh (`D4` trong `tests/e2e/saigon.spec.js`):**
   - Nếu thêm `sg-deck-c.jpg` & `sg-deck-x.jpg`, cập nhật `tools/embed-art.js`, chạy `npm run embed-art`, cập nhật con số trong `D4` (`59 → 61`), cập nhật `docs/CREDITS.md` và danh sách `imgs` preload trong `ui.js`.
3. **Kiểm tra trước khi xong:**
   - `npx eslint . --max-warnings 0`
   - `npm test`
   - `npx playwright test saigon saigon-popup --project=desktop` (và kiểm tra màn `1280×720`, `1366×768` không tràn dọc khi mở `P.site` với cụm 3 ô!).
