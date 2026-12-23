# Kế hoạch Nâng cấp Trải nghiệm: Animation, Typography Thẻ Bài & Skills

Tài liệu tổng hợp kế hoạch nâng cấp độ "cuốn" (game feel / visual polish) cho **Phòng Board Game** dựa trên các bản board game số nổi tiếng (*Ticket to Ride Digital / Marmalade*, *Board Game Arena*, *Balatro*, *Hearthstone*, *Slay the Spire*), giữ nguyên kiến trúc **HTML/CSS/JS/SVG/WAAPI thuần, chạy 100% offline**.

> **Lưu ý đồng bộ với hiện trạng dự án**: Dự án đã có sẵn font tự host (`assets/fonts/fonts.css`), âm thanh thật (`assets/audio/`) và bộ hiệu ứng cơ bản (`Common.fx`, `fly`, `glide`, 3D tilt, đầu máy chạy + khói). Các hạng mục bên dưới đều là **phần bổ sung nâng tầm**, không trùng cái đã có.

---

## Phần 0 (Ưu tiên cao nhất) — Làm lại tranh 7 Geisha & thẻ Mặt nạ cho Phố Geisha

- **Vấn đề hiện tại**:
  - 7 thẻ Geisha (`assets/art/hk0.jpg`–`hk6.jpg`, cỡ `600×900`, tỉ lệ 2:3) hiện cắt từ tranh khắc gỗ cổ mờ/lệch bố cục (Trúc `hk4` còn là nhân vật nam thổi sáo).
  - Thẻ Mặt nạ (`assets/art/it6.jpg`) dùng ảnh chụp mặt nạ Noh gỗ thật trông khá rợn/thô; thẻ Hoa (`assets/art/it3.jpg`) có vết cắt góc trên chưa sạch.
- **Phong cách mục tiêu (Neo-Ukiyo-e hiện đại)**:
  - Nét mực đen *sumi-e* mảnh sắc nét + màu nước trên giấy *washi* ấm + khuôn mặt mỹ nhân Nhật thanh tú, cuốn hút + kimono lụa thêu họa tiết tinh xảo + nền phong cảnh Kyoto/thiên nhiên đồng điệu với màu từng thẻ.
  - **Bố cục chuẩn cho thẻ 2:3 (`600×900`)**: khuôn mặt, kiểu tóc và vật phẩm nằm gọn ở **65% trên–giữa khung** (chừa 25–28% đáy mềm cho huy hiệu + tên Geisha và khoảng thoáng nhẹ góc trái trên cho huy hiệu điểm); **không chữ, không số, không viền khung** trong tranh.
- **Danh sách tranh cần thay**:
  - [x] `hk0.jpg` — **Mai (2đ · Quạt xếp · Cam san hô `#ff8a65`)**: Geisha kimono cam-ngọc thêu lá phong, cầm quạt xếp mở mạ vàng, nền lá phong thu.
  - [ ] `hk1.jpg` *(đang dùng **bản tạm** sửa từ tranh Đào, cùng nét vẽ; vẫn nên thay bằng tranh riêng)* — **Lan (2đ · Trà · Tím tử đằng `#9575cd`)**: Geisha kimono tím-bạc nâng chén trà matcha bốc khói nhẹ, nền giàn hoa tử đằng & hiên trà thất *(chờ tạo nốt khi reset quota tạo ảnh)*.
  - [x] `hk2.jpg` — **Cúc (2đ · Thư pháp · Vàng hổ phách `#ffb300`)**: Geisha kimono vàng-đồng cầm bút lông & cuộn giấy vẽ nét mực trừu tượng, nền hoa cúc thu & đèn lồng ấm.
  - [x] `hk3.jpg` — **Đào (3đ · Hoa · Hồng anh đào `#f06292`)**: Geisha kimono hồng-kem ôm cành hoa anh đào nở rộ, cánh hoa bay nhẹ, nền mái chùa Kyoto mùa xuân.
  - [x] `hk4.jpg` — **Trúc (3đ · Sáo trúc · Xanh ngọc `#66bb6a`)**: **Nữ** Geisha kimono xanh ngọc thêu lá trúc vàng, thổi sáo trúc ngang gắn tua đỏ, nền rừng trúc sương sớm.
  - [x] `hk5.jpg` — **Tùng (4đ · Đàn tam huyền · Xanh chàm `#42a5f5`)**: Geisha kimono chàm-xanh họa tiết sóng *seigaiha* & lá thông vàng, gảy đàn *shamisen*, nền cầu gỗ Kyoto ánh trăng.
  - [x] `hk6.jpg` — **Anh (5đ · Mặt nạ · Đỏ thẫm `#d32f4f`)**: Geisha hạng cao kimono đỏ thẫm–đen–nhũ vàng, cầm hờ mặt nạ cáo *kitsune* sứ trắng vẽ hoa văn đỏ-vàng cạnh má, nền phố đèn lồng Hanamikoji.
  - [x] `it6.jpg` — **Thẻ Mặt nạ (5đ · `#d32f4f`)**: Thay mặt nạ Noh thô bằng **mặt nạ cáo *kitsune* sơn mài sứ trắng + hoa văn đỏ-vàng + dây lụa tua vàng** vẽ nét mực màu nước trên nền giấy *seigaiha* đỏ thẫm.
  - [x] `it3.jpg` — **Thẻ Hoa (3đ · `#f06292`)** *(vẽ bằng code)*: Cành hoa anh đào vẽ màu nước nét mực tinh tế thay cho ảnh cắt bị lẹm góc hiện tại.
  - [x] **Nền bàn chơi Phố Geisha (`assets/art/geisha-bg.jpg`, `1600×1000`; `pho.jpg` giữ nguyên cho trang chủ)**: Cảnh **lâu đài Nhật mái xanh ngọc (kiểu thành Osaka) + rừng hoa anh đào nở rộ hai bên + cánh hoa anh đào bay** theo tông màu nước neo-ukiyo-e đồng bộ với 7 Geisha; khi áp vào `body` trong `games/geisha/style.css` phủ thêm lớp vignette tối dịu (`rgba(14, 16, 40, .42)` → `.72`) để giữ nổi bật khăn chàm giữa bàn, thẻ bài và chữ trắng trên desktop/mobile.

---

## Phần 1 — Typography trên thẻ bài chuẩn phong cách từng game ✅ đã làm

> Khác với đề xuất: **`Arvo` không có bộ dấu tiếng Việt** nên từng dùng `Bitter`, sau đó bỏ để bớt số kiểu chữ. Bảng font đang dùng: skill `card-typography-theme`.

Nguyên tắc bắt buộc:
- **100% hỗ trợ đầy đủ dấu tiếng Việt** (không dùng các font thiếu dấu như `Cinzel`, `Shippori Mincho`).
- **Tự lưu `.woff2` vào `assets/fonts/`** (giấy phép SIL OFL 1.1, ghi nguồn vào `docs/CREDITS.md`) để chơi offline hoàn toàn.
- Kiểm tra hiển thị ở cả **thẻ nhỏ trên bàn**, **thẻ trên tay**, **thẻ zoom** và **màn hình điện thoại 375×812** (đặc biệt dấu mũ/dấu nặng như `ệ`, `ứ`, `ỗ`, `Đ`).

### 1. Thư Tình Hoàng Cung (*Love Letter* — Phục hưng / Hoàng gia châu Âu)
- **Phong cách gốc**: Sắc lệnh hoàng gia, thư cổ châu Âu, viền vàng chạm trổ; tiêu đề kiểu Gothic/Blackletter hoặc Serif sắc cạnh, nội dung luật in kiểu sách cổ.
- **Vấn đề hiện tại**: `.lc-name` dùng chung `Playfair Display` với Tàu Xuyên Âu; `.lc-fx` (chữ hiệu ứng) dùng `Be Vietnam Pro` nên hơi giống giao diện văn phòng.
- **Bộ font đề xuất (đã kiểm chứng full tiếng Việt)**:
  - **Tên nhân vật (`.lc-name`)**: **`Cormorant Garamond`** (700–800, `letter-spacing: .04em`, hơi đậm sắc hoàng gia) — hoặc **`Grenze Gotisch`** (700) nếu muốn đậm chất Gothic cổ điển (cần test kỹ cỡ nhỏ trên thẻ).
  - **Số huy hiệu (`.lc-badge`)**: **`Cormorant Garamond`** (800, `font-variant-numeric: lining-nums`) khắc nổi ánh vàng.
  - **Chữ hiệu ứng trên thẻ (`.lc-fx`)**: **`EB Garamond`** (600) hoặc **`Spectral`** (600) — serif cổ đọc rõ ngay cả ở cỡ chữ nhỏ trên thẻ 4:7.
  - **Tiêu đề thắng vòng / kết thúc (`.win-t`)**: **`Charm`** (700) — chữ viết tay quý tộc cổ điển, hợp chất "thư tình" hơn `Dancing Script`.
- **Chi tiết format thẻ**:
  - Thêm đường kẻ vàng mảnh + hoa văn thoi nhỏ ngăn giữa khung tên và chân dung.
  - Khi phóng to (`.zoomcard` / `.ov-cards .xl`), chữ luật giữ dòng rộng thoáng (`line-height: 1.32`) và in đậm từ khóa quan trọng (ví dụ **bị loại**, **đổi bài**, **bảo vệ**).

### 2. Phố Geisha (*Hanamikoji* — Nhật Bản tối giản, Kyoto, tranh Ukiyo-e)
- **Phong cách gốc**: Tối giản kiểu Nhật (*Wabi-sabi*), khoảng thở rộng, nét chữ thanh mảnh kiểu Mincho kết hợp hơi hướng bút lông (*shodō*) và dấu mộc đỏ (*hanko*).
- **Vấn đề hiện tại**: Tên Geisha (`.g-nm b`) và số điểm (`.g-val`, `.hk-val`) đang dùng **`Barlow Condensed` in hoa** — mang cảm giác công nghiệp/thể thao phương Tây, lệch tông nhất so với chất Nhật thanh tao.
- **Bộ font đề xuất (đã kiểm chứng full tiếng Việt)**:
  - **Tên Geisha (`.g-nm b`) & Tiêu đề game**: **`Noto Serif Display`** (700–800) hoặc **`Noto Serif`** (700–800, *đã có sẵn trong `assets/fonts/`*) với `letter-spacing: 0.14em` — bỏ hẳn `Barlow Condensed` khỏi thẻ Geisha.
  - **Tên vật phẩm trên thẻ (`.hk-top`)**: **`Philosopher`** (700) hoặc **`Lora`** (600–700) — nét chữ mềm mại có chút dáng Á Đông, dễ đọc trên dải nhãn nhỏ.
  - **Số điểm Hấp dẫn (`.g-val`, `.hk-val`)**: **`Noto Serif`** (800) đặt trong khung tròn kiểu dấu mộc Nhật (viền đôi vàng/son).
- **Chi tiết format thẻ**:
  - Dải tên Geisha thêm chỉ vàng mảnh hai bên (`— MAI —`) hoặc nhãn dọc kiểu thẻ *tanzaku* trên bản phóng to (`.zoomcard`).
  - Dải tên vật phẩm (`.hk-top`) dùng nền giấy *washi* kem ấm có viền chỉ đôi mảnh thay vì khung cứng.

### 3. Tàu Xuyên Âu (*Ticket to Ride: Europe* — Đường sắt cổ châu Âu 1900 / Belle Époque)
- **Phong cách gốc**: Áp phích du lịch đầu thế kỷ 20, cuống vé tàu in dập (*letterpress*), biển tên ga bằng kim loại đúc — dùng **Slab Serif** cứng cáp, rõ nét, khoảng cách chữ rộng.
- **Vấn đề hiện tại**: Tên thành phố trên bản đồ và điểm vé dùng `Playfair Display` (hơi mảnh kiểu tạp chí), còn tên tuyến trên vé đích (`.tk-h`, `#tickets li`) dùng `Be Vietnam Pro` (hơi hiện đại).
- **Bộ font đề xuất (đã kiểm chứng full tiếng Việt)**:
  - **Biển tên thành phố trên bản đồ (`.cl`) & chữ `VÉ ĐÍCH` trên mặt sau vé**: **`Rokkitt`** (700–800) hoặc **`Vollkorn`** (700–800) — Slab Serif / bản đồ cổ cực chắc nét khi có viền `paint-order: stroke`.
  - **Tên hai thành phố trên Vé Đích (`.tk-h`, `#tickets li`)**: **`Arvo`** (700) hoặc **`Bitter`** (700) — chữ in hoa nhẹ (`letter-spacing: .04em`), ra đúng chất vé tàu hỏa cổ `PARIS ➝ WIEN`.
  - **Số điểm trên Vé Đích (`.tk-p`)**: **`Yeseva One`** hoặc **`Rokkitt`** (800, `tabular-nums`) — số in dập nổi to rõ; giữ `Barlow Condensed` cho các badge đếm số lượng lá nhỏ (`.cnt`, `.n`).
- **Chi tiết format thẻ**:
  - Vé đích (`.tk`) bổ sung 2 khuyết tròn đục lỗ soát vé ở cạnh trái/phải (giống mặt sau `ticketBack`) và đường răng cưa nhẹ phân tách khu vực điểm.
  - Thẻ toa tàu (`games/ttr/art.js`) giữ biểu tượng màu sắc thân thiện người mù màu, có thể thêm nhãn góc tinh tế ở chế độ phóng to.

---

## Phần 2 — Kế hoạch Animation & "Game Juice" ✅ đã làm

### Giai đoạn 1 — Hiệu ứng lõi dùng chung (`shared/common.js`, `shared/common.css`)
- [x] **Nhảy số kiểu *Balatro* (`Common.fx.countUp`)**: Số điểm, tổng bảng kết quả chạy tăng dần mượt trong ~400ms kèm nhịp nảy `scale(1.22) → 1`.
- [x] **Âm thanh leo cao độ theo chuỗi (Pitch-Climbing Combo)**: Thêm tham số `pitch` (hoặc `playbackRate`) khi đặt từng toa tàu liên tiếp, lật 3 lá đường hầm, hoặc chấm điểm từng cột Geisha để tạo cảm giác cao trào tăng dần.
- [x] **Hoạt ảnh xáo bài thật (`riffle`)**: Khi xáo lại chồng bỏ (TTR `reshuffle`, đầu vòng mới Geisha / Love Letter), tách xấp bài làm 2 nửa rồi đan vào nhau (~450ms).
- [x] **Không gian bàn chơi "có thở" (Ambient Layer rất nhẹ)**:
  - Phố Geisha: 6–8 cánh hoa anh đào mờ trôi chậm.
  - Thư Tình: vài đốm sáng vàng ấm nhẹ quanh viền khăn nhung.
  - Tàu Xuyên Âu: vệt sáng cổ nhẹ trên bản đồ.
  - *(Opacity ≤ 0.25, `pointer-events: none`, chỉ dùng `transform`/`opacity`, tự tắt khi `?fast` hoặc `prefers-reduced-motion`.)*

### Giai đoạn 2 — Điểm nhấn riêng (Signature Moments) cho từng game

#### A. Tàu Xuyên Âu (*Ticket to Ride: Europe*)
- [x] **Ăn mừng hoàn thành vé đích trên bản đồ**: Ngay lượt nào có vé mới chuyển từ chưa xong → xong, vẽ **tia sáng vàng chạy dọc chuỗi tuyến nối 2 thành phố** (`stroke-dashoffset` trên SVG) + dòng vé góc phải nảy lên bung sao vàng + chuông nhà ga.
- [x] **Cung đứt nét chuyển động khi rê chuột vào vé**: Vẽ đường cong đứt nét chạy (`stroke-dashoffset`) nối 2 thành phố trên lớp `#anim` khi hover/focus vé.
- [x] **Trình diễn Đường dài nhất & Tuyến mượn Nhà ga cuối ván**: `longestPath` trả thêm mảng `routeIds` để vẽ ánh sáng chạy dọc tuyến dài nhất khi trao +10đ; đánh dấu nhẹ các tuyến mượn qua nhà ga (`via`) khi bấm "Xem bản đồ".
- [x] **Kịch tính Lượt cuối & Đường hầm**: Viền ánh vàng/đỏ thở nhẹ quanh khung bàn đồ suốt vòng cuối; lá trùng màu khi lật đường hầm rung ngang + lóe đỏ; trả Đầu máy có vệt lấp lánh vàng chéo qua thẻ.

#### B. Phố Geisha (*Hanamikoji*)
- [x] **Chấm điểm cuối vòng theo nhịp sân khấu (Spotlight Sequential Scoring)**: Tối nhẹ bàn tập trung vào 2 ô Bí mật → lật Bí mật → **chấm lần lượt từ Geisha 2đ đến 5đ** (~220ms/cột). Cột đổi chủ thì marker ♥ trượt bằng hiệu ứng **spring overshoot** (`cubic-bezier(.34, 1.56, .64, 1)`) + khung Geisha lóe vàng + tiếng chuông leo nốt.
- [x] **Preview cột Geisha khi chọn Tặng quà / Thi đấu**: Rê chuột vào 1 lá hoặc Cặp A / Cặp B ở giữa bàn sẽ làm sáng nhẹ các cột Geisha tương ứng để người chơi nhìn ra ngay tác động.
- [x] **Đóng dấu mộc son trên thẻ hành động đã dùng**: Khi dùng xong 1 hành động, đóng dấu tròn đỏ kiểu *hanko* (hoặc lật thẻ) thay vì chỉ đổi xám `grayscale`.

#### C. Thư Tình Hoàng Cung (*Love Letter*)
- [x] **Dây cung nhắm mục tiêu (Targeting Tether — kiểu *Slay the Spire*)**: Trong ván 3–4 người, khi chọn lá cần mục tiêu và rê chuột qua ghế đối thủ, vẽ mũi tên cong SVG đứt nét chuyển động từ lá trên tay tới ghế đối thủ.
- [x] **Đấu tay đôi Nam tước (Baron Duel Clash)**: Trong bảng so bài, 2 lá lao nhẹ vào giữa đụng nhau → lóe sáng + rung bàn → lá thắng nhô lên viền vàng, lá thua nghiêng xuống đóng dấu `THUA`.
- [x] **Đóng dấu sáp Hoàng gia lên trái tim ❤**: Khi thắng vòng nhận tim, hiệu ứng con dấu sáp đỏ đóng "cộp" lên trái tim mới kèm tia sáng vàng.
- [x] **Vòng khiên Cô hầu sống động & Phản hồi lá bị cấm**: Ghế người được bảo vệ có viền hào quang xanh ngọc chạy nhẹ (hết lượt vỡ tan thành hạt sáng); bấm nhầm lá bị cấm khi cầm Nữ bá tước thì lá đó rung ngang (`head-shake`) + âm trầm, lá Nữ bá tước nhấp nháy viền tím.

---

## Phần 3 — Skill mới đề xuất trong `.claude/skills/` ✅ đã làm

Hiện dự án có 5 skill (`board-game-engine`, `game-ui`, `game-testing`, `new-board-game`, `game-rules-research`). Nên bổ sung **2 skill chuyên biệt** (giữ gọn, không gây loãng):

1. **`.claude/skills/game-juice-animation/SKILL.md`**
   - Quy chuẩn motion & game feel: đường cong easing (spring overshoot, anticipation, staggered cadence), pacing nhanh gọn không làm lê thê lượt máy, nguyên tắc 60fps GPU-only (`transform`, `opacity`, `stroke-dashoffset`).
   - Hợp đồng an toàn E2E: bắt buộc tôn trọng `Common.fx.calm()` / `?fast` / `prefers-reduced-motion`, luôn có `setTimeout` fallback cùng `onfinish`, luôn kiểm tra `epoch`/`token` sau mỗi `await`.
2. **`.claude/skills/card-typography-theme/SKILL.md`** *(hoặc gộp vào mục Typography của `game-ui`)*
   - Quy tắc chọn và tự host font `.woff2` (SIL OFL, bắt buộc kiểm tra bộ dấu tiếng Việt đầy đủ trước khi thêm vào `assets/fonts/fonts.css` và `docs/CREDITS.md`).
   - Bảng chuẩn typography & tỷ lệ chữ cho từng game (Tàu Xuyên Âu: Slab Serif/Railway; Phố Geisha: Mincho/Japanese; Thư Tình: Renaissance Serif/Calligraphy) để giữ thống nhất khi sửa giao diện hoặc thêm game mới.

---

## Phần 4 — Thứ tự thực hiện & Tiêu chí kiểm tra

1. **Đợt 1 (Typography thẻ bài)**: Tải 4–5 font `.woff2` tiếng Việt chọn lọc vào `assets/fonts/` (ví dụ `Cormorant Garamond`, `EB Garamond`, `Charm`, `Philosopher`, `Rokkitt`, `Arvo`), cập nhật `docs/CREDITS.md` và áp dụng cho thẻ bài 3 game → kiểm tra trên desktop + mobile 375×812 không bị cắt chữ hay lệch dấu.
2. **Đợt 2 (Skill + Lõi animation dùng chung)**: Tạo skill `game-juice-animation`, thêm `countUp`, `riffle`, pitch-climbing.
3. **Đợt 3 (Signature animations từng game)**: Làm lần lượt từng game (TTR → Phố Geisha → Thư Tình), mỗi game xong chạy `npm run check` (`lint` + `test` + `test:e2e`, kể cả test chạy hoạt ảnh thật) trước khi sang game tiếp theo.
4. **Đợt 4 (Hoàn thiện nhẹ)**: Ambient layer + dấu sáp / dấu mộc / hiệu ứng lượt cuối.

---

## Phần 5 — Nguyên tắc giữ game chạy mượt 60fps dù có nhiều animation

1. **Chỉ animate thuộc tính chạy trên GPU Compositor (`transform`, `opacity`, `clip-path`, `stroke-dashoffset`)**:
   - Tuyệt đối tránh animate `top`, `left`, `width`, `height`, `margin`, `box-shadow`, `filter: blur(...)` liên tục trên nhiều phần tử (gây layout/paint thrashing trên CPU, đặc biệt lag trên điện thoại).
   - Thay vì animate `box-shadow` phát sáng liên tục, dùng pseudo-element `::after` vẽ sẵn `box-shadow` rồi chỉ animate `opacity` của `::after`.
2. **Dọn sạch DOM & giới hạn số hạt (Particle Budget)**:
   - Giới hạn tối đa ~20–30 hạt cho mỗi `burst`, ≤ 8–10 hạt cho lớp `ambient`, và **bắt buộc xóa node** ngay khi `onfinish` + `setTimeout` dự phòng để tránh rò rỉ DOM/RAM khi chơi nhiều vòng liên tiếp.
   - Chỉ đặt `will-change: transform, opacity` lên phần tử **đang thực sự bay** (`.fly`, `.fx-p`), không gắn đại trà lên mọi lá bài đứng yên (tốn VRAM trên mobile).
3. **Gom DOM reads trước, writes sau (tránh Forced Synchronous Layout)**:
   - Đo toàn bộ `getBoundingClientRect()` (`rectOf`) một lượt **trước** khi chèn/sửa DOM, rồi mới chạy `element.animate(...)` (đúng nguyên lý FLIP trong `Common.glide`).
4. **Dùng `contain: layout paint` cho các vùng độc lập & tránh `backdrop-filter: blur()` trên vùng đang animate**:
   - `backdrop-filter: blur()` cực nặng trên GPU di động nếu nằm đè lên các cánh hoa/hạt đang chuyển động phía sau — chỉ dùng cho modal tĩnh (`#ov`), tránh đặt lên `#table` khi có lớp ambient chạy phía sau.
5. **Tạm dừng & giảm tải thông minh (`document.hidden` + `prefers-reduced-motion` + thiết bị yếu)**:
   - Tạm dừng hoặc bỏ qua hiệu ứng không thiết yếu khi tab ẩn (`document.hidden`) hoặc người dùng bật `prefers-reduced-motion` / `?fast`.
   - Không chạy đồng thời nhiều `requestAnimationFrame` vòng lặp thừa (như `pointermove` toàn trang ở `Common.zoom` chỉ cần lắng nghe khi đang hover, và tắt hiệu ứng tilt 3D trên thiết bị cảm ứng `hover: none`).
6. **Chồng nhịp (Overlap / Stagger) thay vì nối đuôi chờ nhau**:
   - Cảm giác "mượt & cuốn" đến từ nhịp nhanh có chồng lấn (ví dụ chia bài mỗi lá trễ `80–120ms` bay song song bằng `Promise.all`) thay vì chờ từng lá bay xong mới thả lá kế tiếp.

