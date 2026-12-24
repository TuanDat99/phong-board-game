# Kế hoạch Nâng cấp Phố Geisha (*Hanamikoji*): Kiểm toán Luật, Tranh Nano Banana & Hệ thống Hoạt ảnh

Ngày lập: 25/12/2026 · Người lập: Gemini (kiểm toán luật, nghiên cứu đánh giá cộng đồng, thiết kế mỹ thuật Nano Banana & đặc tả kỹ thuật) · Người thực thi code: Claude Code.

---

## Phần 1 — Kiểm toán Luật & Nghiên cứu Đánh giá Người chơi (BGG / Board Game Arena)

### 1.1 Đối chiếu `games/geisha/engine.js` với sách luật *Hanamikoji* gốc (EmperorS4 2016, Kota Nakayama)

Đã đối chiếu trực tiếp `games/geisha/engine.js` (334 dòng), `games/geisha/ui.js`, `docs/rules/geisha.md` và chạy bộ kiểm thử (`node --test tests/engines.test.js tests/deep.test.js tests/scenarios.test.js tests/players.test.js` — **98/98 đạt**, gồm 15 bài test chuyên sâu cho Phố Geisha).

| Hạng mục luật | Luật gốc *Hanamikoji* | Code hiện tại (`games/geisha/engine.js`) | Kết luận |
|---|---|---|---|
| **Số lượng Geisha & bộ bài** | **7 Geisha** (không phải 5), điểm Hấp dẫn `[2, 2, 2, 3, 3, 4, 5]` (tổng 21 điểm), đúng 21 lá vật phẩm tương ứng | `VAL = [2, 2, 2, 3, 3, 4, 5]`; 7 nữ Geisha (`Mai, Lan, Cúc, Đào, Trúc, Tùng, Anh`) | **Chuẩn 100%** |
| **Chia bài mỗi vòng** | Xáo 21 lá, bỏ úp 1 lá kín (`removed`), chia mỗi người 6 lá, còn 8 lá làm chồng rút | `HK.newRound`: `removed = d.pop()`, `hands = [6, 6]`, `deck = 8` | **Chuẩn 100%** |
| **4 lượt & 4 skill bắt buộc** | Xen kẽ mỗi người đúng 4 lượt (8 lượt/vòng). Đầu mỗi lượt **bắt buộc rút 1 lá**, sau đó **bắt buộc dùng 1 trong 4 hành động chưa dùng** (`1 + 2 + 3 + 4 = 10` lá = 6 lá đầu + 4 lá rút, hết sạch bài) | `G.step: 'draw' → 'act'`, `HK.canUse` kiểm `!G.used[p][a]`, `finishTurn` chấm điểm sau `turns[0] >= 4 && turns[1] >= 4` | **Chuẩn 100%** |
| **Chi tiết 4 hành động** | `0` Bí mật (1 lá úp, cuối vòng lật tính cho mình); `1` Đổi chác (2 lá úp bỏ hẳn); `2` Tặng quà (3 lá ngửa → đối thủ chọn 1, mình nhận 2); `3` Thi đấu (4 lá chia **2 cặp 2+2** → đối thủ chọn 1 cặp, mình nhận cặp kia) | `HK.act` + `HK.respond` + `GROUPS` đủ cả 3 cách chia cặp `2+2`; từ chối chia sai & hoàn tác an toàn | **Chuẩn 100%** |
| **Chấm từng Geisha cuối vòng** | Lật 2 lá Bí mật cộng vào bàn; bên nhiều lá hơn giành dấu ủng hộ; **hòa (kể cả 0–0) thì dấu ĐỨNG YÊN** (ai đang giữ tiếp tục giữ, ở giữa vẫn ở giữa) | `scoreRound`: `if (a > b) G.favor[i] = 0; else if (b > a) G.favor[i] = 1;` | **Chuẩn 100%** |
| **Điều kiện thắng & xử lý trùng** | Đạt **≥ 4 Geisha** HOẶC **≥ 11 điểm Hấp dẫn**. Nếu 1 bên đạt ≥ 4 Geisha và bên kia đạt ≥ 11 điểm trong cùng vòng → **bên ≥ 11 điểm thắng** (về toán học không bao giờ cả 2 cùng ≥ 11 điểm vì tổng = 21, cũng không thể cả 2 cùng ≥ 4 Geisha vì tổng = 7) | `winnerOf(t)`: `if (w[0] && w[1]) return t.charm[0] >= 11 ? 0 : 1;` | **Chuẩn 100%** |
| **Sang vòng sau** | Không cộng dồn điểm; **giữ nguyên vị trí toàn bộ dấu ủng hộ**; đổi người đi trước; thu & xáo lại 21 lá | `HK.nextRound`: giữ nguyên `G.favor`, đảo `G.starter = 1 - G.starter`, reset bàn/tay/used | **Chuẩn 100%** |
| **Số vòng tối đa** | Luật chuẩn chơi **không giới hạn vòng** tới khi có người thắng. Sách luật gốc có thêm *Optional Rule*: giới hạn tối đa 3 vòng (hết vòng 3 chưa ai đạt thì nhiều Geisha hơn thắng → hòa thì nhiều điểm hơn thắng → hòa nữa thì chia thắng) | Hiện dùng luật chuẩn không giới hạn vòng (`docs/rules/geisha.md` + test #95) | **Chuẩn gốc** *(có thể mở công tắc tùy chọn nếu chủ dự án thích)* |

### 1.2 Tổng hợp đánh giá từ cộng đồng người chơi (*BoardGameGeek ~7.5/10*, Top 30–50 game 2 người, *Board Game Arena*)

- **Điều người chơi yêu thích nhất**:
  1. Cơ chế *"I cut, you choose"* + **bắt buộc dùng hết 4 skill trong 4 lượt** tạo chiều sâu tâm lý cực cao trong 15 phút (`Weight ~1.5/5`, dễ học nhưng khó thành thạo).
  2. Tranh vẽ 7 Geisha thanh lịch là "linh hồn" thu hút ánh nhìn ngay khi mở bàn.
- **Những điểm người chơi bản số (BGA / App) hay phàn nàn hoặc bị rối — mục tiêu nâng cấp của bản này**:
  1. **Cảm giác "hơi khô / trừu tượng"** khi thẻ Geisha đứng yên suốt ván dù chủ đề rất thơ mộng → **Giải pháp**: Nâng cấp thẻ Geisha thành **thẻ sống động (Living Card)** có biểu cảm nụ cười bừng sáng khi "được thích", ánh kim lụa quét nhẹ, hoa anh đào/hào quang theo từng cô.
  2. **Người mới dễ nhầm luật "Hòa giữ nguyên dấu" & "Dấu không reset giữa các vòng"** → **Giải pháp**: Khi chấm điểm tuần tự, hiển thị rõ tỷ số trực tiếp `Bạn X – Y Máy` trên từng cột và phân tách rạch ròi 3 trạng thái hình ảnh: **Giành / Cướp chủ** (nổi khối + đổi mặt rạng rỡ + bay điểm), **Hòa · Giữ chủ** (nhãn khóa nhẹ), **Hòa trống** (gợn bạc lướt nhanh).
  3. **Khoảnh khắc lật Bí mật & cộng điểm cuối vòng chưa đủ kịch tính** → **Giải pháp**: Làm lại nghi thức 3 pha (*Lật Bí Mật Spotlight → Chấm từng cô 2→5đ bắn ngọc điểm `+2/+3/+4/+5` vào HUD chạy số `countUp` → Pháo hoa / Hoa anh đào khi chạm mốc 4 Geisha hoặc 11 điểm*).
- **2 điểm kỹ thuật nhỏ phát hiện trong dự án**:
  1. `assets/art/hk1.jpg` (**Lan — 2đ · Trà**) hiện vẫn đang là **bản tạm sửa màu từ `hk3.jpg` (Đào)** (ghi nhận ở `docs/CREDITS.md` và `docs/POLISH-PLAN.md` Phần 0) → Đã tạo xong tranh riêng bằng Nano Banana!
  2. `HK.newGame` ở `games/geisha/engine.js:21` vẫn dùng `Math.random()` tạo `seed` (trong khi SaiGonMonopoly đã nâng cấp sang `crypto.getRandomValues`) → Khuyến nghị đồng bộ dùng `crypto.getRandomValues` khi không truyền `opts.seed` để đảm bảo ngẫu nhiên mật mã học.

---

## Phần 2 — Bộ Tài nguyên Mỹ thuật Nano Banana Mới

Toàn bộ ảnh gốc đã được Gemini tạo bằng **Nano Banana** và kiểm tra mắt trực tiếp trong Lookbook (`geisha_art_animation_lookbook.md`). Khi cài vào dự án, nén JPEG chất lượng cao (`quality ~84–86`, đúng kích thước chuẩn để giữ tải nhẹ offline):

| File đích trong `assets/art/` | Nguồn Nano Banana (thư mục artifact) | Kích thước đích | Mục đích |
|---|---|---|---|
| `geisha-bg.jpg` *(thay nền cũ)* | `geisha_bg_hanamikoji_twilight_1798132483891.jpg` | `1600×900` (hoặc `1600×1000`) | Nền Phố Hanamikoji Kyoto lúc hoàng hôn chàm-tím: nhà trà gỗ đèn lồng ấm hai bên, chùa 5 tầng mái ngọc trong sương, cành anh đào màu nước, vùng giữa chàm tối êm để nổi bật khăn chàm & 7 thẻ bài |
| `hk1.jpg` *(thay bản tạm copy từ Đào)* | `geisha_hk1_lan_tea_1798132494137.jpg` | `600×900` (tỉ lệ 2:3) | Chân dung gốc riêng cho **Lan (2đ · Trà · `#9575cd`)**: kimono tím tử đằng, nâng chén trà matcha bốc khói, hiên trà thất *shoji* |
| `hk0-fav.jpg` | `geisha_hk0_mai_fav_1798132542846.jpg` | `600×900` (2:3) | Trạng thái **"Được thích"** khớp pixel với `hk0.jpg` (**Mai · 2đ**): cười rạng rỡ, má ửng, hào quang ấm & lá phong phát sáng |
| `hk2-fav.jpg` | `geisha_hk2_cuc_fav_1798132557488.jpg` | `600×900` (2:3) | Trạng thái **"Được thích"** khớp pixel với `hk2.jpg` (**Cúc · 2đ**): cười dịu, bụi vàng bừng trên cuộn thư pháp & cánh cúc vàng |
| `hk4-fav.jpg` | `geisha_hk4_truc_fav_1798132567037.jpg` | `600×900` (2:3) | Trạng thái **"Được thích"** khớp pixel với `hk4.jpg` (**Trúc · 3đ**): mắt cười hình trăng khuyết, dải nốt sáng vàng bay từ sáo trúc |
| `hk5-fav.jpg` | `geisha_hk5_tung_fav_1798132568888.jpg` | `600×900` (2:3) | Trạng thái **"Được thích"** khớp pixel với `hk5.jpg` (**Tùng · 4đ**): cười tỏa sáng, đom đóm & tia hòa âm từ dây đàn tam huyền |
| `hk6-fav.jpg` | `geisha_hk6_anh_fav_1798132567708.jpg` | `600×900` (2:3) | Trạng thái **"Được thích"** khớp pixel với `hk6.jpg` (**Anh · 5đ**): cười quyến rũ, đèn lồng Hanamikoji rực ấm, cánh anh đào & tàn sáng vàng |
| *(Tương lai khi reset quota ảnh)* `hk1-fav.jpg`, `hk3-fav.jpg` | Sẽ bổ sung sau; cơ chế tự nhận theo danh sách `HKArt.FAV_ART` | `600×900` (2:3) | Hiện dùng lớp tỏa sáng CSS đồng bộ cho Lan (`1`) và Đào (`3`), khi thêm 2 file này chỉ cần bật cờ `1` trong `HKArt.FAV_ART` |

**Lưu ý cập nhật tài liệu đi kèm**:
- Cập nhật bảng nguồn `docs/CREDITS.md` (ghi `hk1`, `geisha-bg`, `hk{0,2,4,5,6}-fav` tạo bằng AI Gemini Nano Banana cho dự án; bỏ ghi chú "bản tạm" của `hk1`).
- Đánh dấu `[x]` cho `hk1.jpg` trong `docs/POLISH-PLAN.md` Phần 0.
- Cập nhật danh sách preload trong `Common.launch(...)` ở `games/geisha/ui.js:526` để nạp sẵn đúng 5 ảnh `hk{0,2,4,5,6}-fav.jpg` (những cô chưa có ảnh `-fav` **tuyệt đối không** render thẻ `<img>` trỏ tới file không tồn tại để đảm bảo test `layout.spec.js` `broken === []`).

---

## Phần 3 — Đặc tả Kỹ thuật Hệ thống Hoạt ảnh Mới (`games/geisha/`)

Tham chiếu trực quan: xem ảnh Storyboard 4 khung `geisha_animation_storyboard_1798132491051.jpg` trong `geisha_art_animation_lookbook.md`.

### 3.1 Tinh chỉnh nền mới (`games/geisha/style.css`)
- Nền `geisha-bg.jpg` mới đã được vẽ tối chàm sẵn ở vùng trung tâm, nên giảm lớp phủ đen nặng cũ (`rgba(14,16,40,.42) → .72`) xuống lớp vignette dịu nhẹ hơn:
  ```css
  body {
    background:
      radial-gradient(ellipse at 50% 48%, rgba(12,14,34,.18), rgba(8,10,26,.54) 100%),
      url(../../assets/art/geisha-bg.jpg) center 35%/cover fixed #121128;
  }
  ```
- Giữ độ tương phản WCAG ≥ 4.5:1 cho toàn bộ chữ trắng trên `.slot`, `.slotbox`, `.info`, `.bar` và khăn chàm `#table::before`.

### 3.2 Ảnh thẻ Geisha sống động — Trạng thái "Được Thích" (`art.js`, `style.css`, `ui.js`)

1. **Cấu trúc HTML thẻ `.gcard` trong `games/geisha/art.js`**:
   - Khai báo `A.FAV_ART = [true, false, true, false, true, true, true];` (sẵn sàng bật `true` cho `1` và `3` ngay khi có thêm 2 ảnh).
   - Hàm `A.geishaSvg(t)` trả về:
     ```html
     <img class="g-base" src="../../assets/art/hk{t}.jpg" alt="" draggable="false">
     <!-- chỉ thêm img.g-fav nếu A.FAV_ART[t] === true -->
     <img class="g-fav" src="../../assets/art/hk{t}-fav.jpg" alt="" draggable="false">
     ```
   - Thêm `<span class="g-sheen" aria-hidden="true"></span>` bên trong `.gcard` cho hiệu ứng quét ánh kim lụa (chỉ chạy bằng `transform` + `opacity` trên GPU, `overflow: hidden` nằm trong `.gcard` nên không gây tràn ngang).

2. **Ba trạng thái trực quan trên `.col` / `.gcard`** (gắn từ `shownFav[t]` trong `boardHTML()` và cập nhật live trong `showRoundEnd()`):
   - **Trung lập (`favor === -1`)**: Hiện `g-base`, viền vàng đồng mảnh tiêu chuẩn.
   - **Được Bạn chinh phục (`col.fav-me` / `gcard.charmed`)**:
     - `img.g-fav` chuyển mượt `opacity: 0 → 1` (`transition: opacity .68s ease-out`) — gương mặt Geisha nở nụ cười rạng rỡ + má ửng + hạt sáng ngay trên thẻ!
     - Với cô chưa có `img.g-fav` (`hk1`, `hk3`): áp nhẹ `filter: brightness(1.07) saturate(1.12)` + lớp phủ `::before` radial warm gold-pink glow mờ `opacity: .24` để vẫn tỏa sáng đồng bộ với 5 cô kia.
     - Viền `.gcard` sáng ánh vàng hồng ấm (`border-color: #ffe28a`, `box-shadow: 0 0 0 1px #8c6210, 0 0 18px rgba(244,201,93,.48), 0 8px 18px rgba(0,0,0,.5)`).
     - Nhịp thở chân dung siêu dịu trên `.g-art`: `@keyframes g-breathe` (`transform: scale(1)` → `scale(1.032)` trong `7.5s ease-in-out infinite`, chỉ chạy khi `!calm()` và tự tắt với `prefers-reduced-motion`).
     - Quét ánh kim chéo `.g-sheen` chạy 1 nhịp mỗi khi mới giành được hoặc khi rê chuột vào (tránh chạy lặp liên tục gây rối mắt ở 4+ thẻ cùng lúc).
     - **Huy hiệu `.fav.me`**: Nâng cấp từ chấm tròn trơn thành huy hiệu **Quạt Vàng Trái Tim** (vầng hào quang quạt nhỏ phía sau trái tim `♥` bằng CSS pseudo-element/SVG gọn, nảy nhẹ khi nhận mới).
   - **Thuộc Máy (`col.fav-opp`)**:
     - Giữ biểu cảm `g-base` trang nhã (không cười với mình!), viền chuyển ánh **lam nguyệt quang** (`border-color: #79d8ec`, `box-shadow: 0 0 14px rgba(88,196,221,.38), 0 8px 18px rgba(0,0,0,.5)`), huy hiệu `.fav.opp` xanh lam sáng rõ — nhìn thoáng qua biết ngay cô nào đang nghiêng về ai!

3. **Lưu ý mobile (`@media (max-width: 720px)`)**:
   - Giữ nguyên quy tắc phóng mặt `.board .g-art img { transform: translateX(var(--fx,4%)) scale(1.3); }` áp đều cho cả `.g-base` và `.g-fav` để 2 lớp ảnh vẫn trùng khít 100% trên điện thoại!

### 3.3 Hiệu ứng Nhận Quà giữa vòng (`doRespond` trong `games/geisha/ui.js`)

Khi các lá bài từ `Tặng quà` hoặc `Thi đấu` bay đáp xuống cột Geisha `t`:
1. **Nhịp gật/nảy nhẹ của thẻ Geisha (`.gcard.gift-pop`)**: `@keyframes giftPop` (`scale(1) → scale(1.055) translateY(-3px) → scale(1)`, `420ms cubic-bezier(.34,1.56,.64,1)`), kèm 1 lần quét ánh sáng `.g-sheen`.
2. **Vòng gợn sáng + Cánh hoa theo màu cô ấy**: Gọi `Common.fx.ring(rect, A.COL[t])` + `Common.fx.burst(rect, 'petal', ['#ffd0e0', '#fff2f6', A.COL[t]], 16)`.
3. **Nhãn nổi `+1` / `+2` tạm thời**: Hiện nhanh một chip tròn `+1` (vàng cho Bạn, lam cho Máy) bay lên `22px` rồi tan trong `750ms` ở đúng `.stack.me` / `.stack.opp` vừa nhận quà (dọn sạch bằng `onfinish` + `setTimeout`, gắn trong `#fx` để không gây tràn trang).

### 3.4 Nghi thức Lật Bí Mật & Chấm Điểm Cuối Vòng (`showRoundEnd` trong `games/geisha/ui.js`)

Nâng cấp quy trình chấm điểm thành **3 pha có nhịp điệu rõ ràng** (tổng thời lượng đẹp ~4.2–5.5 giây khi bình thường; vẫn tức thì khi `?fast` hoặc `prefers-reduced-motion`):

#### Pha 1 — Lật Bí Mật Spotlight (`stage('spot')`)
- Bàn cờ hạ tối dịu (`opacity: .26`), chỉ hai ô `Bí mật` sáng rực dưới vầng sáng vàng ấm (`filter: drop-shadow(0 0 18px #ffe28a)`).
- Lá `Bí mật` của Máy lật 3D (`flip`), kèm 1 vòng sóng tím-vàng `Common.fx.ring(...)`.
- Cả 2 lá `Bí mật` bay vút vào đúng cột Geisha của mình với vệt hạ cánh `Common.fx.burst(..., 'spark', ['#ffe28a', '#c9a0ff'], 12)` và âm `place`.

#### Pha 2 — Quét Chấm Điểm Tuần Tự từ 2đ → 5đ (`stage('judge')`)
Vòng lặp `for (let t = 0; t < 7; t++)`:
1. **Đèn sân khấu & Pill tỷ số trực tiếp**:
   - Gắn `.col.now` cho cột `t`.
   - Hiện tạm một pill tỷ số gọn ngay cạnh/trên đầu `.gw` (ví dụ `<span class="j-score">2 – 1</span>`, số bên trái màu vàng của Bạn, bên phải màu lam của Máy — rõ ràng trực quan trong nháy mắt).
   - Phát nốt đàn Koto leo thang `Common.sfx('note', t)`.
2. **Phân nhánh 3 kết quả trực quan**:
   - **Trường hợp A — Đổi chủ / Giành mới (`after !== before`)**:
     - Thẻ Geisha nảy nổi (`col.classList.add('won-me' | 'won-opp')`), nếu `after === 0` thì `img.g-fav` nở cười bừng sáng + `.g-sheen` quét ngang mặt thẻ!
     - Nếu là **cướp từ tay đối thủ** (`before >= 0`), hiện thêm nhãn ngắn `tr('Cướp chủ!')` (hoặc `tr('Đổi chủ!')`) và âm `Common.sfx('heart', t)` rõ lực hơn.
     - Dấu `♥` (`.fav`) trượt vòng cung spring overshoot (`cubic-bezier(.34,1.56,.64,1)`) sang bên người thắng; bung hạt `heart` + `petal` màu vàng-hồng (Bạn) hoặc lam-trắng (Máy).
     - **Viên ngọc điểm `+2`/`+3`/`+4`/`+5` bay về HUD**: Tạo 1 phần tử tạm `.fx-orb` (`+{VAL[t]}`) bay đường cong từ tâm `.gcard` thẳng tới `.prog` trong `#meZone` (nếu Bạn giành) hoặc `#oppZone` (nếu Máy giành) trong `520ms` → khi chạm HUD, gọi `Common.fx.countUp` nhảy số điểm Hấp dẫn & số Geisha + chớp sáng nhẹ trên `.info`!
     - Thời gian dừng nhịp: `~540ms`.
   - **Trường hợp B — Hòa và giữ nguyên chủ cũ (`a === b && after >= 0`)**:
     - Hiện nhãn nhỏ `tr('Hòa · Giữ')` màu dịu (`~280ms`), thẻ sáng nhẹ xác nhận để người mới hiểu ngay luật *"hòa thì dấu ủng hộ không đổi"*.
   - **Trường hợp C — Hòa chưa ai sở hữu (`a === b && after < 0`)**:
     - Gợn sáng bạc mảnh + nhãn `tr('Hòa')`, lướt nhanh (`~200ms`).

#### Pha 3 — Chạm Ngưỡng Chiến Thắng (`G.phase === 'gameEnd'`) & Nhắc Luật Sang Vòng Sau
- Trước khi mở bảng kết quả `showEnd()`, nếu có người đạt `>= 4 Geisha` hoặc `>= 11 điểm`:
  - Thanh `.info` của người thắng bật hào quang vàng chiến thắng (`win-pulse`).
  - Nếu Bạn thắng: phát `Common.sfx('win')`, bung hoa anh đào & ánh sao từ các Geisha ủng hộ bạn (`~650ms`) rồi mở bảng tổng kết `showEnd()`.
- **Nhắc trực quan khi vào Vòng 2+ (`dealIntro`)**: Khi `G.round > 1`, hiện banner/toast ngắn `tr('Vòng ') + G.round + tr(': Thu & xáo lại 21 lá · Giữ nguyên dấu ủng hộ ♥')` (tắt ở `?fast`) để người chơi mới hiểu ngay vì sao bàn vật phẩm về 0 nhưng các dấu `♥` và trạng thái "Được thích" của Geisha vẫn giữ nguyên!
- Khi đóng bảng hoặc bắt đầu vòng mới, dọn toàn bộ lớp `.now`, `.won-me`, `.won-opp`, `.j-score`, `.fx-orb`.

### 3.5 Đề xuất bổ sung nhỏ (để chủ dự án chốt)
1. **Đồng bộ CSPRNG seed cho `games/geisha/engine.js:21`**:
   - Dùng `crypto.getRandomValues(new Uint32Array(1))[0]` làm `seed` mặc định trong `HK.newGame` khi không truyền `opts.seed` (giữ nguyên xác định khi test truyền `opts.seed`).
2. **Tùy chọn "Giới hạn 3 vòng" ở màn Lobby (*Optional Rule* trong sách luật gốc)**:
   - Mặc định **Tắt** (giữ nguyên luật chuẩn không giới hạn vòng và không ảnh hưởng test #95 hiện có). Chỉ thêm nếu chủ dự án muốn có nút bật chơi nhanh tối đa 3 vòng.

---

## Phần 4 — Hợp đồng Hiệu năng, Khả năng Tiếp cận & Kiểm thử

1. **An toàn hiệu năng (60 FPS)**:
   - Mọi hoạt ảnh mới chỉ animate `transform`, `opacity` (GPU-composited); không animate `width`, `height`, `top`, `left`, `box-shadow` theo từng khung hình.
   - Không chạy đồng thời nhiều particle toàn màn hình lúc bàn đứng yên (chỉ giữ lớp `Common.fx.ambient('petals')` 7 cánh hoa sẵn có).
2. **Hợp đồng `Common.fx.calm()` & `epoch`**:
   - Mọi particle tạm (`.fx-orb`, `+1`, `ring`, `burst`) phải bỏ qua ngay khi `Common.fx.calm()` trả về `true` (`?fast` hoặc `prefers-reduced-motion: reduce`), luôn có cả `onfinish` lẫn `setTimeout` dọn DOM, và bỏ qua các bước chờ sau `if (E !== epoch) return;`.
   - Khi `prefers-reduced-motion: reduce`, vẫn đổi lớp `.fav-me` / `.fav-opp` (hiển thị tĩnh đẹp mắt) nhưng tắt hoàn toàn `@keyframes g-breathe`, `.g-sheen` và mọi chuyển động bay.
3. **Bản địa hóa VI / EN**:
   - Mọi nhãn mới (`Cướp chủ!`, `Hòa · Giữ`, `Hòa`…) bắt buộc bọc `tr('…')` và bổ sung khóa tiếng Anh tương ứng trong `games/geisha/en.js`.
4. **Checklist kiểm chứng sau khi Claude Code thực thi**:
   - `npx eslint . --max-warnings 0` → 0 lỗi, 0 cảnh báo.
   - `npm test` → toàn bộ unit test (gồm 15 test Phố Geisha + test chuỗi `tr()`).
   - `npx playwright test layout effects buttons roles games` → kiểm tra:
     - `layout.spec.js`: `overflow <= 2`, `broken === []` (không có ảnh `<img>` hỏng).
     - `effects.spec.js`: không tải mạng ngoài, `.amb` `pointer-events: none`, tắt sạch khi `prefers-reduced-motion: reduce`, dấu son `.hanko` hoạt động đúng.
   - Chụp ảnh đối chiếu giao diện desktop `1366×768` & `1280×720` (trạng thái đang chơi, trạng thái có Geisha được thích, và khoảnh khắc chấm điểm cuối vòng).
