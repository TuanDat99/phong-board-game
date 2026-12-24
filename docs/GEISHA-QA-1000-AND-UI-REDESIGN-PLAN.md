# Báo cáo Kiểm thử 1.000 Trận (Đa vòng 3–5+) & Kế hoạch Thiết kế lại Thẻ Geisha + Popup Điểm

Ngày lập: 25/12/2026 · Người lập: Gemini (giả lập 1.000 trận AI + trình duyệt thật 4 vòng liên tiếp + nghiên cứu thẻ *Hanamikoji* bản thật + dựng mockup UI) · Người thực thi code: Claude Code.

---

## Phần 1 — Kết quả Kiểm thử Tổng lực 1.000 Trận Đa Vòng & Edge Cases (`games/geisha/engine.js`)

Đã chạy trực tiếp **1.000 trận AI đấu AI đầy đủ** (`2.020` vòng, `16.160` lượt đi) qua trọng tài độc lập (*shadow referee*) kiểm từng bước bảo toàn 21 lá, 4 hành động duy nhất/vòng, luân phiên người đi trước, tính điểm, dấu ủng hộ qua vòng và chống gian lận thông tin ẩn.

### 1.1 Phân bố số vòng & Tỷ lệ kết thúc (100% trận kết thúc sạch — 0 lỗi luật)

| Độ khó ghép cặp | Số trận | Ván 0 thắng / Ván 1 thắng | Vòng TB | Trận ≥ 3 vòng | Trận ≥ 4 vòng | Trận 5 vòng | AI nghĩ TB / Đỉnh |
|---|---|---|---|---|---|---|---|
| `easy` vs `easy` | 300 | 145 / 155 (`51.7%`) | 1.91 | 53 | 6 | 1 | 0.02 ms / 0.7 ms |
| `medium` vs `medium` | 350 | 176 / 174 (`49.7%`) | 2.16 | 92 | 21 | 6 | 0.06 ms / 1.1 ms |
| `easy` vs `medium` | 150 | 13 / 137 (**`91.3%`**) | 1.85 | 23 | 4 | 1 | 0.04 ms / 0.4 ms |
| `medium` vs `hard` | 100 | 28 / 72 (**`72.0%`**) | 2.04 | 21 | 6 | 1 | 21.3 ms / 219.3 ms |
| `hard` vs `hard` | 100 | 57 / 43 (`43.0%`) | 2.09 | 22 | 7 | 0 | 47.7 ms / **283.0 ms** |
| **Tổng cộng** | **1.000** | **0 ván treo / 0 lỗi** | **2.02** | **211 (`21.1%`)** | **44 (`4.4%`)** | **9 (`0.9%`)** | **Đỉnh < 300 ms** |

- **Biểu đồ số vòng thực tế**: Vòng 1: `244` (`24.4%`) · Vòng 2: `545` (`54.5%`) · Vòng 3: `167` (`16.7%`) · Vòng 4: `35` (`3.5%`) · Vòng 5: `9` (`0.9%`) · **Tối đa ghi nhận: 5 vòng** (ví dụ `seed = 1465925490` có tới 7 lần cướp chủ và 4 lần hòa giữ dấu qua 5 vòng trước khi phân thắng bại `4 Geisha · 13 điểm` vs `2 Geisha · 4 điểm`).
- **Tần suất Edge Cases xảy ra thực tế trong 2.020 vòng**:
  - **Cả 2 cùng chạm ngưỡng thắng cùng lúc (`≥ 4 Geisha` vs `≥ 11 điểm`)**: xảy ra **`102` lần (`10.2%` số trận!)** — **102/102 lần** bên ≥ 11 điểm thắng chính xác!
  - **Hòa giữ nguyên dấu ủng hộ từ vòng trước**: **`1.344` lần** (gồm **`176` lần hòa `0 – 0`** vẫn giữ nguyên chủ cũ).
  - **Cướp chủ qua vòng (Steals)**: **`1.762` lần** — không một lần nào cộng nhầm điểm cũ hay reset sai.
- **5 kịch bản ép góc chết Vòng 4–5 (`5/5 PASS`)**:
  1. Vòng 4 cả hai cùng đạt ngưỡng `4 Geisha (9đ)` vs `3 Geisha (12đ)` → bên `12đ` thắng.
  2. Vòng 5 cướp cô Anh 5đ + 4 ô hòa `0 – 0` giữ nguyên chủ cũ → bên `12đ` thắng trước `4 Geisha (9đ)`.
  3. Thắng bằng đúng `4 Geisha` dù chỉ có `9đ (< 11đ)`.
  4. Đúng ngưỡng sát `11đ (3 Geisha: 2+4+5)` vượt `10đ (4 Geisha: 2+2+3+3)`.
  5. Kiểm tra không cộng dồn điểm: đang có `9đ` (`4+5`), vòng sau mất cô `4đ` và lấy thêm cô `2đ` → còn `7đ` (không thành `11đ`, tiếp tục vòng mới).
- **Chống gian lận AI (Anti-Cheat)**: `40/40` trạng thái xáo trộn toàn bộ thông tin ẩn (tay đối thủ, Bí mật, Đổi chác, chồng rút, lá bỏ úp) → `HK.aiChoose` và `HK.aiRespond` (`medium` & `hard`) trả về **nước đi giống hệt 100%**.

---

## Phần 2 — Các Lỗi / Điểm Thiếu UX, Popup & Animation Phát hiện trên Trình duyệt Thật

Đã chạy kiểm thử trình duyệt Chromium trực tiếp trên `games/geisha/index.html` qua chuỗi **Vòng 1 → Vòng 2 → Vòng 3 → Vòng 4 (thắng đồng thời 12đ > 4 Geisha)** ở cả `1366×768` và `1280×720` + ghi dấu vết từng miligiây của hoạt ảnh ngọc điểm:

| # | Mức độ | Phát hiện cụ thể | Ảnh hưởng tới người chơi | Hướng sửa đề xuất |
|---|---|---|---|---|
| **G1** | **Cao (UI/Art)** | Trên thẻ `120×180`, huy hiệu `.g-mon` (`42×42`, tọa độ `y = 62%`) và ô tỷ số `.j-score` (`top: 73%`) **đè thẳng lên ngực, chén trà, quạt, sáo & đàn tam huyền** của các cô Geisha | Che mất phần đẹp nhất của tranh Nano Banana & đạo cụ từng cô | Chuyển sang bố cục **chuẩn thẻ *Hanamikoji* bản thật (Maisherly Chan)**: thanh dọc **Tanzaku** ở góc trái trên chứa `[điểm]` + huy hiệu nhỏ `20–22px`, dải tên đáy siêu mảnh, đẩy `.j-score` ra sát mép viền dưới thẻ (`bottom: -11px`) |
| **G2** | **Cao (Popup)** | Popup `showEnd()` (cuối vòng & cuối ván) đang là bảng chữ `<table>` đơn giản, thiếu thẩm mỹ và **khi thắng đồng thời (`10.2%` số trận!) không giải thích rõ tại sao 11+ điểm thắng 4 Geisha** | Người chơi thấy Máy có `4/4 Geisha` nhưng Bạn thắng sẽ dễ tưởng game tính sai luật | Thiết kế lại Popup theo kiểu **Sổ Tổng Kết Phố Hanamikoji** (khung sơn mài viền vàng đôi, thanh đối đầu Bạn vs Máy có vạch tiến độ, **hàng 7 ảnh chân dung Geisha thu nhỏ** thay bảng chữ, ảnh thu nhỏ 3 lá Bí mật/Bỏ úp, ghi rõ lý do thắng đồng thời & ai đi trước vòng sau) |
| **G3** | **Cao (Popup/UX)** | Ở `roundEnd` (Vòng 1–4), popup **chỉ có đúng 1 nút `Vòng tiếp theo`**, không có nút **`Xem lại bàn`**, trong khi `#ov` (`z-index: 45`) phủ kín toàn màn hình chặn luôn `#bNote` (Sổ ghi), `#bGuide` (Hướng dẫn) và `#bSnd` | Người chơi bị khóa không xem lại được bàn cờ / sổ ghi / hướng dẫn trước khi sang Vòng 2, 3, 4 | Thêm nút **`Xem lại bàn`** ở `roundEnd`; khi đóng tạm để xem bàn thì hiện nút nổi trên `#bar` (`Vòng tiếp theo`) và mở nút `#bResult` trên thanh đầu để xem lại bảng điểm bất cứ lúc nào |
| **G4** | **Trung bình (UX)** | Thiếu nút **"Ván mới / Đổi cấp độ"** trong ván (`#lvNote` khuyên thoát ra bắt đầu lại, nhưng `#bQuit` đẩy thẳng về Trang chủ `index.html`) | Muốn đánh lại hoặc đổi cấp độ phải thoát hẳn ra Trang chủ rồi mở lại game | Thêm nút/lựa chọn **Ván mới** (hoặc về Lobby đổi cấp độ, kèm hộp xác nhận `Common.confirm` nếu ván đang dở) trên thanh đầu giống SaiGonMonopoly |
| **G5** | **Trung bình (Animation)** | Trong `award()` (`games/geisha/ui.js:433–450`), `shownFav[t] = p` cập nhật **ngay lúc phóng ngọc** còn `tally(p, true)` chạy khi ngọc đáp sau `700ms` (hiện chỉ vừa kịp nhờ `540 × 1.45 = 783ms > 700ms`, dư đúng `83ms`); đồng thời khi **cướp chủ (`r.before >= 0`)**, điểm của người bị cướp tụt im lặng không có nhịp đếm/nháy cảnh báo | Dễ lệch/nhảy gộp số nếu tụt FPS hoặc đổi `C.slow`; mất cảm giác kịch tính khi cướp Geisha ở Vòng 2–5 | Tách mảng `hudFav` (chỉ cập nhật đúng lúc ngọc điểm chạm HUD) + thêm nhịp đếm giảm & nháy nhẹ cho người bị cướp Geisha ở vòng 2+ |
| **G6** | **Nhỏ (UX giữa vòng)** | Giữa vòng khi Máy đang dẫn `1 – 0` trên cô Trúc (chưa ai sở hữu) nhưng chấm vẫn nằm giữa, người mới dễ nhầm tưởng *"tại sao lại hòa"* | Gây hiểu lầm giữa "chưa chấm vòng này" và "hòa điểm" | Rõ nghĩa tooltip của `.fav.none` & hộp xem chi tiết `.gcard`: ghi rõ *"Chưa thuộc về ai (chấm vào cuối vòng)"* / *"Đang nghiêng về Bạn từ vòng trước (chấm lại cuối vòng)"* |

---

## Phần 3 — Đặc tả Thiết kế lại Thẻ Geisha & Popup Điểm (Tham chiếu Lookbook)

Xem 3 bản vẽ trực quan dựng từ chính tranh Nano Banana của dự án tại artifact **`geisha_card_popup_redesign_lookbook.md`** (`geisha_card_minimalist_compare.png`, `geisha_popup_round_end_mockup.png`, `geisha_popup_victory_mockup.png`).

### 3.1 Thẻ Geisha Tối giản Chuẩn *Hanamikoji* Bản Thật (`art.js`, `style.css`)
- **Thanh dọc `Tanzaku` góc trái trên (`.g-tag`)**:
  - Gộp `.g-val` (`24px` desktop / `18px` mobile) và `.g-mon` thu nhỏ (`22px` desktop / `16px` mobile) vào 1 viên nang dọc mảnh (`padding: 3px 3px 5px`, nền chàm bán trong suốt `rgba(16,18,38,.78)`, viền chỉ vàng mảnh) ở `left: 6px; top: 6px`.
  - Bỏ hoàn toàn `.g-mon` to `42–46px` nằm giữa ngực/đạo cụ!
- **Dải tên đáy siêu mảnh (`.g-nm`)**:
  - Chỉ còn 1 dòng chữ `— TÊN —` (`Noto Serif 700`, `padding: 12px 6px 4px`, gradient mỏng dưới cùng), **giải phóng 90%+ diện tích chân dung, kimono và đạo cụ** (quạt, chén trà, cuộn thư, cành đào, sáo trúc, đàn tam huyền, mặt nạ cáo).
- **Huy hiệu `.fav` & Pill tỷ số chấm điểm `.j-score`**:
  - `.fav` thu gọn nhẹ (`30px` desktop, `left: 89%`) gọn mép phải thẻ để không cắn vào tóc/mặt.
  - `.j-score` chuyển từ `top: 73%` (đè lên ảnh) sang **neo sát mép viền dưới của `.gw`** (`top: auto; bottom: -12px; min-height: 26px; padding: 3px 10px; border-radius: 999px; display: inline-flex; gap: 6px`), hiển thị gọn một dòng `2–1 Đổi chủ!` hoàn toàn **không che ảnh Geisha**.

### 3.2 Popup Tổng Kết Vòng & Thắng Ván (`showEnd` trong `ui.js`, `style.css`, `en.js`)
- **Kích thước & Tương thích màn hình laptop**: `max-width: min(880px, 96vw)`, giữ tổng chiều cao `≤ 560px` để vừa khít `1366×768` và `1280×720` (`scrollOverflow === 0`, mọi nút nằm gọn trên màn hình!). Trên điện thoại `≤ 720px`, dải 7 Geisha chuyển lưới gọn `4 + 3` hoặc cuộn ngang mượt.
- **4 khối trực quan trong `.ov-box.hk-end`**:
  1. **Phần đầu**: Nhãn `PHỐ HANAMIKOJI` + tiêu đề (`Kết thúc vòng X` / `Bạn thắng!` / `Máy thắng!`) + **dòng phụ ngữ cảnh**:
     - Ở `roundEnd`: *"Chưa ai đủ 4 Geisha hoặc 11 điểm · Vòng `X+1`: **[Bạn/Máy] đi trước** (xáo lại 21 lá, giữ nguyên dấu ♥)"*.
     - Ở `gameEnd`: Nếu cả hai cùng chạm ngưỡng (`t.geishas[loser] >= 4` và `t.charm[winner] >= 11`), ghi rõ *"Đạt `Y` điểm Hấp dẫn — ưu tiên thắng khi cả hai cùng chạm ngưỡng (`[Bên thua]` đạt 4 Geisha · `Z` điểm)"*!
  2. **Khối Đối đầu (`Bạn VS Máy`)**: 2 hộp ngang có avatar, số `X/4 Geisha`, `Y/11 điểm` và thanh tiến độ ánh vàng / ánh lam (hộp người thắng bật viền sáng + tem `CHIẾN THẮNG`).
  3. **Hàng 7 Thẻ Geisha thu nhỏ (`.gstrip`)**:
     - 7 cột ứng đúng thứ tự trái → phải trên bàn (`Mai → Anh`).
     - Mỗi cột gồm: ảnh thu nhỏ `hk{t}` (dùng `hk{t}-fav` nếu đang thuộc Bạn!), điểm góc trái, tim `♥` góc phải nếu có chủ, tên nhỏ đáy ảnh, tỷ số `Bạn X – Y Máy` phía dưới, và nhãn màu phân loại: `Bạn giành` / `Cướp chủ!` (nhấn nổi màu cam-vàng) / `Máy giành` / `Hòa · Giữ` / `Hòa` / `Chưa ai`.
  4. **Dải 3 lá Bí mật & Bỏ úp (`.secrets-row`)**: 3 ảnh thu nhỏ `it{t}.jpg` (lá bỏ úp áp nhẹ `.dead`) kèm tên món cho `Bí mật của Bạn`, `Bí mật của Máy`, và `Bỏ úp đầu vòng`.
  5. **Hàng nút**:
     - `roundEnd`: **`Vòng tiếp theo (Vòng X+1)`** (`data-act="next"`, nút vàng chính) + **`Xem lại bàn`** (`data-act="close"`, nút viền). Khi bấm `Xem lại bàn`: đóng `#ov`, hiện `#bResult` trên thanh đầu và hiện nút **`Vòng tiếp theo`** ngay trên `#bar` để không bao giờ kẹt!
     - `gameEnd`: **`Chơi ván mới`** + **`Đổi cấp độ`** + **`Xem lại bàn`**.

---

## Phần 4 — Kế hoạch Test Tự động Đưa vào Repo (`tests/`)

Bổ sung các bộ test hồi quy thường trực cho Phố Geisha:

1. **Unit & Soak Test (`tests/geisha-edge.test.js` — chạy trong `npm test`)**:
   - **G-S1 (Multi-round 300+ trận AI-vs-AI trong CI, mở rộng 1.000+ trận với `SOAK=1`)**: Shadow referee kiểm 21 lá mọi bước, 4 lượt × 4 skill, luân phiên người đi trước, hòa giữ dấu, cướp chủ, 100% trận kết thúc không vượt quá 15 vòng.
   - **G-S2 (5 kịch bản ép góc chết Vòng 4–5)**: đồng thời `4G/9đ` vs `3G/12đ`, `11đ/3G` vs `10đ/4G`, cướp 5đ + 4 ô hòa `0–0`, thắng `4G/9đ`, và kiểm không cộng dồn điểm khi mất cô 4đ + lấy cô 2đ.
   - **G-S3 (Chống gian lận AI)**: Xáo trộn mọi bài ẩn của đối thủ & bộ bài ở 40 thế trận → khẳng định `aiChoose` & `aiRespond` bất biến 100%.
   - **G-S4 (Tương quan sức mạnh & hiệu năng AI)**: `medium` thắng `easy` > 70%; không có nước nào của `hard` vượt ngưỡng an toàn (ví dụ `< 600ms` trên CI).
2. **Playwright E2E (`tests/e2e/geisha-ui.spec.js` hoặc mở rộng `layout.spec.js` + `buttons.spec.js`)**:
   - **G-E1 (Đa vòng 1 → 4 trên trình duyệt thật)**: Đi qua 3 lần `roundEnd` + 1 lần `gameEnd` thắng đồng thời; kiểm ở cả `1366×768` và `1280×720` (`scrollOverflow <= 2`, toàn bộ nút nằm trong khung nhìn, không che ảnh bởi `.j-score` / `.g-mon` ở tâm ảnh).
   - **G-E2 (`Xem lại bàn` ở `roundEnd`)**: Bấm `Xem lại bàn` ở cuối Vòng 1 → mở được Sổ ghi `#bNote` & Hướng dẫn `#bGuide` → bấm `#bResult` mở lại bảng tổng kết hoặc bấm nút `Vòng tiếp theo` trên `#bar` sang Vòng 2 mượt mà!
   - **G-E3 (Hàng 7 Geisha + 3 ảnh Bí mật/Bỏ úp trong Popup)**: Khẳng định `broken === []` cho toàn bộ ảnh trong popup `roundEnd` & `gameEnd`, chuỗi tiếng Anh (`?lang=en`) không sót chữ tiếng Việt hay `undefined`.
   - **G-E4 (Hoạt ảnh ngọc điểm liên tiếp `hudFav`)**: Khi 3 Geisha liên tiếp về tay Bạn, số trên HUD nhảy đúng từng nấc `2 → 4 → 6` theo từng ngọc đáp xuống (không nhảy gộp).
