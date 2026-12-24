# Bàn giao giữa Gemini và Claude Code

Cập nhật: 25/12/2026, 01:10. Đọc file này trước, rồi `CLAUDE.md` ở gốc (kiến trúc, bẫy đã gặp) và `docs/rules/<game>.md` khi đụng tới luật.

## 1. Cách làm việc

| Việc | Ai |
|---|---|
| Thiết kế, vẽ tranh, kiểm thử tổng lực, viết kế hoạch `docs/SAIGON-*-PLAN.md` | Gemini |
| Viết code theo kế hoạch, sửa lỗi tìm thấy, viết và chạy test, ghi kết quả vào mục 6 | Claude Code |
| Quyết định thiết kế còn phân vân, cho phép đẩy lên GitHub | Chủ dự án |

- Gemini làm xong một phần thì ghi một dòng vào **mục 5** rồi báo chủ dự án. Claude Code làm xong thì ghi vào **mục 6**. Phân vai này theo lời chủ dự án ngày 23 và 24/12; trước đó thì ngược lại.
- Chạy test giao diện thì báo nhau: hai bên cùng dùng cổng 8123 là test của nhau sẽ hỏng.
- **Đẩy lên nhánh `main` là trang web công khai tự cập nhật sau khoảng một phút.** Chỉ commit và push khi chủ dự án bảo.
- Hai bên dùng chung một thư mục: khi commit thì thêm từng file theo tên, đừng `git add -A`.

## 2. Đang ở đâu

Mọi thứ tới hết các mục 25/12 ở phần 6 đã đẩy lên GitHub và lên web. Xem `git log` để biết commit mới nhất.

## 3. Việc còn lại

### 3.1 Chờ chủ dự án quyết
- **Phố Geisha — Luật tùy chọn "Giới hạn 3 vòng"**: Sách luật *Hanamikoji* gốc có thêm luật tùy chọn chơi tối đa 3 vòng (hết vòng 3 ai nhiều Geisha hơn thắng → hòa thì nhiều điểm hơn thắng). Mặc định game đang theo luật chuẩn không giới hạn vòng; chờ chủ dự án chọn giữ nguyên hay thêm công tắc bật/tắt ở màn Lobby.

### 3.2 Chưa làm
- **Gemini soát giao diện mới của Phố Geisha**: lời nhắn B trong `docs/GEMINI-TEST-PROMPTS.md`.
- **Phố Geisha: tranh "được thích" cho Lan và Đào** (`hk1-fav.jpg`, `hk3-fav.jpg`, Gemini vẽ khi mở lại quota Nano Banana). Hiện hai cô này sáng lên bằng CSS. Có tranh thì chép vào `assets/art/` rồi đổi 0 thành 1 trong `A.FAV_ART` (`games/geisha/art.js`) và trong `ART` của `tests/e2e/geisha.spec.js`.
- **Phố Geisha: tranh bốn khung hình (không gấp)**. Các cô đã cử động được từ tranh tĩnh nên không bắt buộc. Có `hk<t>-sheet.jpg` (lưới 2x2, 1200x1800) thì đổi 0 thành 1 trong `A.SHEET_ART` (`games/geisha/art.js`), không phải sửa gì khác.
- **Máy chơi giống người hơn**: chủ dự án có hỏi, chưa chốt. Ba chỗ yếu: mỗi tình huống chỉ có khoảng hai câu thoại (`SG.TALK` trong `data.js`), máy không nhớ ai vừa thu tiền mình, chưa phản ứng theo nước đi của người chơi. Máy chỉ được dùng thông tin công khai.

## 4. Chỗ code khác kế hoạch SaiGonMonopoly

**Chủ dự án đã quyết, đừng đổi lại**
- Bàn không có chân. Mặc định không giới hạn vòng. Vốn 15.000đ, không phát thêm.
- **Hai xúc xắc** ở mọi nhịp chơi (chốt 24/12). Viên thứ ba (Luật Xe Lam) chỉ có khi người chơi tự bật. Chia sẵn 2 ô là của riêng nhịp Nhanh (`G.rule.deal`), không dính tới viên thứ ba nữa.
- **Đổi đất giữ nguyên luật gốc** (chốt 24/12): giá do hai bên tự thoả thuận, không chặn bán rẻ, kể cả lúc đang nợ.
- Các nút máy quay gom vào một nút Cài đặt (bánh răng) trên thanh đầu.
- Máy đi chậm lại (`easy()` và `thinkMs()` trong `ui.js`).
- Kết quả xúc xắc hiện trên biển số nhà tráng men, số chạy kiểu lồng cầu (`plate()` trong `ui.js`).
- Không có mảng bóng đen: test D8 khoá các con số độ đậm.

**Cần Gemini xem lại con số trong kế hoạch**

| Kế hoạch ghi | Thực tế | Lý do |
|---|---|---|
| Tối đa 42.000 tam giác | Khoảng 100.000 khi bật phố mở rộng, 64.000 khi tắt | Khu phố dày theo tranh bìa. Đo trên máy chủ dự án vẫn 60 khung hình/giây. Test chặn ở 105.000 tam giác và 52 lượt vẽ |
| Góc nhìn mặc định 25°/42° | Khoảng 14°/50° (`STD` trong `board3d.js`) | Theo góc chụp của tranh bìa |
| Vùng đổ bóng ±7,8 | Ngang ±10,4 | ±7,8 cắt mất bóng ở mép bàn |
| `shadow.radius` làm mềm bóng | Không có tác dụng | Kiểu bóng PCFSoft bỏ qua số này |
| Bộ bài tên "Vận Hội" hoặc "Xổ Số Kiến Thiết" | Dùng "Xổ Số Kiến Thiết" | Cần một tên duy nhất |
| Công tắc "Tài lẻ nhân vật" | Chưa làm | Kế hoạch còn để ngỏ |

## 5. Gemini ghi việc đã làm (mới nhất ở trên)

- **25/12, 00:58 — Hoàn thành Mục A (`docs/GEMINI-TEST-PROMPTS.md`): Thêm `tests/geisha-edge.test.js` (`G-S1`–`G-S4`) & kiểm chứng phá luật (mutation tests)**:
  - Đã thêm `tests/geisha-edge.test.js` vào `"test"` trong `package.json` (không chạm `games/geisha/`, `tests/e2e/`, `docs/rules/`). Trọng tài tự ghi sổ `shadowBoard` / `shadowFavor` và tự tính lại điểm từ đầu (không gọi `HK.tally` / `HK.winnerOf`); mọi assert đều in `seed`, `cấp độ`, `vòng`.
  - **Số trận & kết quả**: Mặc định chạy **386 trận** (`G-S1`: 300 trận đa độ khó + `G-S4`: 80 trận `easy vs medium` + 6 trận `medium vs hard`), hỗ trợ `SOAK=1` chạy **1.086 trận** (1.000 trận ở `G-S1` + 86 trận ở `G-S4`). **Số lỗi phát hiện ở `engine.js`: `0`** (không có seed lỗi).
  - **Thời gian chạy**: `node --test tests/geisha-edge.test.js` mất **`5,66 giây`** (`< 10s`); `npm test` đạt **`217/217`** (`37,6s`); `npx eslint . --max-warnings 0` sạch **`0` lỗi / `0` cảnh báo**.
  - **Bảng tự kiểm phá luật trên bản sao `engine.js`** (bản gốc không sửa):
    | Luật bị làm hỏng (bản sao) | Test bắt được |
    |---|---|
    | Đổi ngưỡng thắng 11 điểm thành 10 điểm | `G-S1`, `G-S2` (thế 10đ/3G), `G-S4` |
    | Bỏ quy tắc hòa giữ dấu (hòa đẩy về `-1`) | `G-S1`, `G-S2` (thế hòa `0–0` & `1–1`), `G-S4` |
    | Cho 4 Geisha thắng trước 11 điểm khi cả hai cùng đạt | `G-S1`, `G-S2` (thế 12đ>4G & 11đ>10đ cả 2 vai), `G-S4` |
    | Xóa dấu ủng hộ (reset về `-1`) khi sang vòng sau | `G-S1`, `G-S2` (kiểm `HK.nextRound`), `G-S4` |
- **25/12, 00:44 — Giả lập 1.000 trận AI đa vòng (3–5+ vòng), QA trình duyệt thật & Thiết kế lại Thẻ Geisha tối giản + Popup Điểm (`docs/GEISHA-QA-1000-AND-UI-REDESIGN-PLAN.md`, `docs/GEISHA-PROP-ANIMATION-PLAN.md`)**:
  - Chạy **1.000 trận AI-vs-AI** (`2.020` vòng, `16.160` lượt đi, trọng tài độc lập): `0` lỗi luật, `0` ván kẹt, phân bố `R1: 244 / R2: 545 / R3: 167 / R4: 35 / R5: 9` (TB `2.02` vòng, tối đa `5` vòng), bắt sống `102` lần thắng đồng thời `11+đ > 4G` (đúng `102/102`), `1.344` lần hòa giữ dấu (`176` lần hòa `0–0`), `1.762` lần cướp chủ; AI công bằng (`easy 51.7%`, `medium 49.7%`), chênh bậc rõ (`medium` thắng `easy` `91.3%`, `hard` thắng `medium` `72.0%`), `40/40` test chống nhìn lén bài ẩn đạt, đỉnh thời gian nghĩ `hard` = `283 ms`.
  - Chạy trình duyệt Chromium thật qua chuỗi **Vòng 1 → 4** (`1366×768` & `1280×720`) + đo dấu vết ngọc điểm liên tiếp: phát hiện **6 điểm UX/UI/Animation cần nâng cấp (`G1–G6`)**: (G1) `.g-mon` (`42×42` ở `y=62%`) + `.j-score` (`y=73%`) che mất đạo cụ/kimono cô gái; (G2) Popup điểm dạng bảng chữ chưa đẹp & chưa giải thích rõ trường hợp thắng đồng thời `11+đ > 4G` (`10.2%` số trận); (G3) `roundEnd` thiếu nút `Xem lại bàn` nên `#ov` khóa luôn Sổ ghi & Hướng dẫn; (G4) thiếu nút Ván mới/Đổi cấp độ trong ván; (G5) tách `hudFav` khỏi `shownFav` để ngọc điểm không bị race + thêm nhịp đếm giảm khi bị cướp Geisha; (G6) làm rõ tooltip giữa vòng tránh nhầm "chưa chấm" với "hòa".
  - Dựng 3 mockup chuẩn pixel từ tranh Nano Banana thật trong Lookbook `geisha_card_popup_redesign_lookbook.md` (thẻ **Tanzaku** chuẩn bản thật *Hanamikoji* mở thoáng 90% ảnh, Popup Kết thúc vòng 2 với hàng 7 chân dung Geisha + 3 ảnh Bí mật/Bỏ úp, và Popup Chiến thắng Vòng 4 kịch bản `12đ > 4G`) + lập kế hoạch hoạt ảnh cử chỉ & đạo cụ 2 tầng tại `docs/GEISHA-PROP-ANIMATION-PLAN.md`.
- **25/12, 00:18 — Kiểm toán luật Phố Geisha (*Hanamikoji*), nghiên cứu BGG/BGA, vẽ Nano Banana nền + chân dung Lan + 5 ảnh "Được Thích" & lập kế hoạch hoạt ảnh (`docs/GEISHA-UPGRADE-PLAN.md`)**:
  - Đối chiếu `games/geisha/engine.js` với sách luật *Hanamikoji* gốc (EmperorS4 2016) và chạy `98/98` unit tests (gồm 15 test Phố Geisha): luật chuẩn 100% (7 Geisha `2-2-2-3-3-4-5`, 4 lượt × 4 skill bắt buộc `1+2+3+4=10` lá, chấm điểm 4 Geisha / 11 điểm, ưu tiên 11 điểm khi cả 2 cùng đạt, hòa giữ nguyên dấu ủng hộ, sang vòng mới thu xáo lại 21 lá và chỉ giữ nguyên vị trí dấu ủng hộ).
  - Tạo bằng Nano Banana 8 ảnh mỹ thuật (xem Lookbook `geisha_art_animation_lookbook.md` trong thư mục artifact): nền mới `geisha_bg_hanamikoji_twilight_*.jpg`, tranh riêng cho cô Lan `geisha_hk1_lan_tea_*.jpg` (thay bản tạm copy từ Đào), Storyboard 4 pha hoạt ảnh `geisha_animation_storyboard_*.jpg`, và 5 ảnh chân dung trạng thái **"Được Thích"** khớp từng pixel (`hk0` Mai, `hk2` Cúc, `hk4` Trúc, `hk5` Tùng, `hk6` Anh) để crossfade living-card mượt.
  - Viết đặc tả đầy đủ tại `docs/GEISHA-UPGRADE-PLAN.md` (cài ảnh + `CREDITS.md`, living-card crossfade, hiệu ứng nhận quà, nghi thức chấm điểm 3 pha có tỷ số từng cột + ngọc điểm bay về HUD + nhắc rõ đầu vòng 2+ giữ nguyên dấu ♥ / xáo lại 21 lá, và hợp đồng an toàn `Common.fx.calm()` / `layout.spec.js` `broken === []`).
- **24/12, 01:02 — Thiết kế Nano Banana 2 Chồng Thẻ + Mockup Form Xây Nhà & Lập kế hoạch sửa lỗi chuột Chrome MacBook (`docs/SAIGON-MACBOOK-POINTER-FIX-PLAN.md`, `docs/SAIGON-FORMS-AND-DECKS-PLAN.md`)**:
  - Tạo bằng Nano Banana 3 hình chất lượng cao (lưu trong Lookbook artifact `saigon_forms_decks_lookbook.md`): mặt lưng/nắp chồng thẻ **Cơ Hội** 197x, mặt lưng/nắp chồng thẻ **Xổ Số Kiến Thiết** 197x (không chữ cứng để phủ VI/EN sắc nét) và concept **Form Hỏi Xây Dựng Nhà** minh họa quy tắc nhà liền kề / xây đều.
  - Chẩn đoán chính xác lỗi kẹt kéo chuột trái/phải trên Chrome MacBook trong `board3d.js` (thiếu kiểm `e.buttons === 0`, thiếu `lostpointercapture`/`window.blur`/`window.pointerup`, macOS bắn `contextmenu` lúc `pointerdown` và nuốt `pointerup`) và viết kế hoạch sửa + test hồi quy tại `docs/SAIGON-MACBOOK-POINTER-FIX-PLAN.md`.
  - Viết kế hoạch thiết kế lại `P.site`, `P.tile` (thêm nút gạ đổi trực tiếp khi thiếu lô) và đồng bộ khung "Phiếu Giao Dịch 197x" cho `P.buy`, `P.auction`, `P.mort`, `P.bus`, `P.fest` + cài 2 chồng thẻ Nano Banana tại `docs/SAIGON-FORMS-AND-DECKS-PLAN.md`.
- **23/12, 18:22 — Hoàn tất kiểm thử giả lập 10.000+ ván & đa PC (`docs/QA-10000-REPORT.md`) + Lên kế hoạch 4 Ô Góc 3D tương tác (`docs/SAIGON-CORNERS-3D-PLAN.md`)**:
  - Chạy tổng lực trên bản mới nhất (gồm cả bộ hoạt ảnh `SAIGON-ANIMATION-PLAN.md` Claude Code vừa làm xong): `10.000` ván `S32` + `6.250` ván `soak` (tổng `16.250+` ván / `6,25 triệu` nước đi / `0` lỗi luật), `35.486` tổ hợp `S28–S31`, `5/5` `saigon-popup.spec.js`, `34/34` `saigon.spec.js`, `8` cấu hình màn hình PC (`1024×768` → `1920×1080`), đo benchmark 3D trên PC có GPU vs PC không GPU rời (phát hiện & ghi chi tiết 4 lỗi/tối ưu vào `docs/QA-10000-REPORT.md`).
  - Khảo sát thực tế 4 ô góc (`art.js`, `board3d.js`, `town3d.js`, `models3d.js`, `sg-corner0..3.jpg`) & tham khảo *Monopoly Plus 3D / Monopoly GO!*, lập kế hoạch đầy đủ tại `docs/SAIGON-CORNERS-3D-PLAN.md` để thêm ảnh chìm đồng bộ cho Khám Chí Hòa, Thảo Cầm Viên, Vào Khám, Chợ Bến Thành và tách 4 khối 3D tương tác nổi khối (giữ `<= 52` draw calls).
- **23/12, 17:33 — Tranh full ô 100% cho toàn bộ 14 ô đặc biệt SaiGonMonopoly (4 Bến, 2 Tiện Ích, 2 Thuế, 3 Cơ Hội, 3 Xổ Số)**:
  - Thêm 6 ảnh mới `assets/art/sg-card24..29.jpg` (tổng 59 ảnh `sg-*.jpg`, đã chạy `npm run embed-art` cập nhật `assets/art/sg-local.js`, ghi nguồn `docs/CREDITS.md` và cập nhật `tests/e2e/saigon.spec.js` D4 = 59):
    - `sg-card24.jpg` (Bến Xe Miền Đông) & `sg-card25.jpg` (Thuế Môn Bài): tranh màu nước sepia 1970 tạo bằng Nano Banana.
    - `sg-card26.jpg` (Bưu Điện Sài Gòn): tách toàn chiều ngang mặt tiền Bưu điện Trung tâm từ bản vẽ Nano Banana `sg-card6.jpg`.
    - `sg-card27..29.jpg` (Thuế Xa Xỉ Phẩm nhung đỏ kim cương, Cơ Hội xanh ngọc viền đồng `?`, Xổ Số Kiến Thiết tia đỏ–xanh lồng cầu & hoa mai): áp phích cổ điển 1970 đồng bộ 2 chồng bài giữa bàn.
  - `games/saigon/art.js`, `ui.js`, `tools/embed-art.js`: đưa toàn bộ 4 Bến (`card2`, `card10`, `card0`, `card24`), 2 Tiện Ích (`card11`, `card26`), 2 Thuế (`card25`, `card27`), Cơ Hội (`card28`) và Xổ Số (`card29`) lên full ô `alpha = 1`, bỏ lớp icon nét đen che tranh, thêm viền chữ đậm cho 3 ô áp phích tối màu. `ESLint` sạch, `D4 + D8` đạt 10/10.
- **23/12, 17:16 — Khay Sổ Đỏ Cổ Điển (Option A) trên thẻ nhân vật SaiGonMonopoly**:
  - `games/saigon/ui.js`, `style.css`, `en.js`: nâng cấp khay `.pips` từ các ô vuông màu trơn sang **Sổ Đỏ thu nhỏ** (giấy kem, dải màu cụm đầu thẻ, dòng chữ mảnh / icon đầu tàu & bóng đèn cho bến & tiện ích, 1–4 mái nhà phố xanh ngọc, mái biệt thự đỏ son viền vàng, khung đồng vàng phát sáng + dấu `★` dưới đáy cho đủ bộ màu, dải sọc đỏ chéo + chấm đỏ cho đất thế chấp, viền vàng-đỏ cho ô Lễ Hội, nhãn `Sổ đỏ · rê xem` & 3 khe mờ khi chưa có đất). Giữ nguyên `<i data-i>` chỉ cho đất thật để khớp `window.__sgCheck()` và thêm cache HTML trên `.pips` tránh giật hover.
- **23/12, 17:08 — SaiGonMonopoly §3.1b & §3.1c (giữ nguyên luật theo yêu cầu chủ dự án, chỉ chuẩn hoá giá trị tiền)**:
  - Đã khôi phục nguyên trạng luật Luật Xe Lam / xúc xắc thứ ba (`engine.js`, `ui.js`, `guide.js`, `en.js`, `docs/rules/saigon.md`) vì chủ dự án nhắn rõ *"chỉ hỏi giá trị tiền có chuẩn không, đừng sửa luật"*.
  - Giữ lại 2 chỉnh sửa thuần giá trị tiền chuẩn Monopoly 2008+ × 10:
    - `games/saigon/data.js`, `en.js`, `docs/SAIGONOPOLY-PLAN.md`: 2 lá Xổ Số Kiến Thiết (`Đêm cải lương ở Nhà hát Lớn` → `['get', 1000]`; `Đóng học phí cho con` → `['pay', 500]`).
    - `games/saigon/art.js`: 7 mệnh giá tiền giấy `A.NOTES` (`5000, 1000, 500, 200, 100, 50, 10`).
- **23/12, 16:47 — SaiGonMonopoly 19xx · Gia Định (Nano Banana + 3D Landmarks/Layers/Perf/Static Sailing Junks)**:
  - Tạo bằng Nano Banana & cài trực tiếp vào `assets/art/` (+ `tools/embed-art.js`, `assets/art/sg-local.js`, `docs/CREDITS.md`, `tests/e2e/saigon.spec.js` D4 = 53 ảnh): 6 huy hiệu men sứ viền đồng (`sg-crest0..5.jpg`), mặt bàn gỗ gụ khảm đồng (`sg-desk-wood.jpg`), nền địa hình phố cổ lát đá & sân gạch Gia Định 19xx (`sg-city-19xx.jpg`).
  - `games/saigon/art.js`, `board3d.js`, `flat.js`, `ui.js`, `style.css`: gắn 6 huy hiệu `sg-crest0..5.jpg` đồng bộ trên cột biển hiệu 3D, ô bàn phẳng 2D và góc chân dung 4 thẻ nhân vật.
  - `games/saigon/models3d.js`, `town3d.js`, `city3d.js`, `board3d.js`:
    - Bỏ sạch yếu tố hiện đại (chung cư bê tông, tàu vỏ sắt, cần cẩu công nghiệp, tàu buýt sông); thay bằng **6 địa danh nổi tiếng Sài Gòn – Gia Định 19xx** đặt đúng vùng nhìn thấy quanh bàn gỗ (**Lăng Ông Bà Chiểu**, **Nhà Thờ Tân Định màu hồng 1876**, **Nhà Hát Lớn Sài Gòn 1898**, **Dinh Norodom 1873**, **Hội Quán Chợ Lớn mái chồng diêm**, **Bến Nhà Rồng 1863** + **Cầu Mống 1894**), dinh thự Pháp cổ trong bàn & **thuyền buồm cánh dơi gỗ cổ 19xx**.
    - Tắt hoàn toàn animation thuyền trên sông nền ngoài theo phản hồi chủ dự án (gộp 3 thuyền buồm cánh dơi + 2 ghe tam bản tĩnh giãn cách thoáng khỏi 2 cầu tàu vào thẳng `R.geo` — hết đè nhau/lún cầu tàu, giảm xuống còn **49 draw calls**), giữ animation tập trung gọn bên trong bàn chơi.
    - Sửa triệt để lỗi layer/z-fighting bằng thang `y` + `polygonOffset`, nâng bờ kè đá (`0.09`), lọc bóng tiếp xúc không lem ra sông, nhích Chợ Bến Thành né quân cờ ở ô ĐI, thêm khói cà phê phin chung 1 draw call, hạ `LAND = -1.92` tăng chiều sâu bệ bàn gỗ gụ, và giảm tải tính lại bóng khi bàn đứng yên từ 15Hz → ~5Hz (~60% nhẹ GPU hơn mà bóng chuyển động vẫn chạy từng khung).
- **23/12, 16:34 — Trang chủ (`index.html`, `hub/hub.css`, `hub/hub.js`, `shared/en.js`)**: đã xử lý toàn bộ 5 góp ý review của Claude Code ở mục 6 (sửa chữ "bàn cờ" → "game/board game", bỏ từ "offline" bản EN, tách khoá `hub-easy` = `Easy` để 3 nhãn EN 1280px nằm gọn 1 hàng, bỏ `min-height` thừa trên `.sub` và khoá EN không dùng).

## 6. Kết quả review của Claude Code (mới nhất ở trên)

### 25/12, 01:10: các cô cử động, thẻ gọn, bảng kết quả mới (`GEISHA-PROP-ANIMATION-PLAN.md`, `GEISHA-QA-1000-AND-UI-REDESIGN-PLAN.md`)

**Các cô cử động** (`games/geisha/live.js`, file mới)
- Tranh tĩnh được chia ô và uốn quanh bàn tay, đạo cụ, mái đầu, vẽ lại trên một canvas đè khít lên tranh: Mai phất quạt, Lan nâng chén trà, Cúc đưa bút, Đào đung đưa cành hoa, Trúc bấm sáo, Tùng gảy đàn, Anh nghiêng mặt nạ. Hơi trà, lá, cánh hoa, nốt nhạc bám theo tay.
- Diễn khi: nhận quà, về phe bạn lúc chấm điểm, bạn thắng ván, phóng to thẻ, mở hộp chi tiết. Lúc bàn yên thì cứ 9 tới 12 giây một cô đang ủng hộ bạn tự diễn.
- Mở thẳng file cũng chạy. Bảy cô cùng diễn: 60 khung/giây. Tắt khi `?fast` hoặc giảm chuyển động.

**Khác kế hoạch**
- Hiệu ứng đạo cụ vẽ chung trên canvas, không dùng `<svg class="g-prop">`: hai thứ phải bám nhau khi tay di chuyển.
- Thẻ đang được thích không chạy hiệu ứng liên tục, tránh rối mắt.
- Tranh bốn khung hình chiếu trong cùng canvas đó, không dùng hai lớp `<span>`.
- Bảng kết quả bỏ dòng "Phố Hanamikoji · Bảng chấm điểm" và "xáo lại 21 lá" (chủ dự án muốn ít chữ). Nhãn cướp chủ dùng chung chữ "Đổi chủ!" với lúc chấm điểm.

**Sáu điểm G1 tới G6**: làm đủ.
- G1: `.g-tag` góc trái trên; tỷ số neo ở mép dưới thẻ; lúc chấm điểm trái tim nhích lên để không bị đè.
- G2: `showEnd()` mới (`.hk-end`), nói rõ khi 11 điểm thắng 4 Geisha.
- G3: "Xem lại bàn" ở cuối vòng; nút đi tiếp nằm trên thanh dưới, nút Kết quả mở lại bảng.
- G4: nút `#bNew` trên thanh đầu, có hỏi lại.
- G5: `hud` tách khỏi `shownFav`; người bị cướp thấy số giảm và bảng tên rung.
- G6: lời chú thích của dấu tròn và trái tim nói rõ cuối vòng mới chấm.

**Lỗi tìm thêm khi test, đã sửa**: đang chấm điểm mà bấm Thoát thì mất kết quả, không hỏi lại.

**Review `tests/geisha-edge.test.js` của Gemini**: đạt. Đã tự làm hỏng luật ở năm chỗ (11 thành 10 điểm, 4 Geisha thắng trước, hòa mất dấu, không đổi người đi trước, quên lá Bí mật), chỗ nào cũng có test bắt được.

**Test**: ESLint sạch, `npm test` 217/217. Giao diện: `geisha.spec.js` 13 ca (8 ca mới), cùng mọi ca có Phố Geisha trong buttons, roles, chaos, fair, games, ui-rules, effects và toàn bộ layout, hub, audio. Không chạy bộ SaiGonMonopoly và Tàu Xuyên Âu trên trình duyệt vì không sửa hai game đó; `shared/common.js` chỉ thêm một biểu tượng.

### 25/12, 00:28: Phố Geisha theo `GEISHA-UPGRADE-PLAN.md`
- Cài 7 ảnh (đo lại: năm tranh "được thích" khớp tranh gốc, lệch 0 điểm ảnh). Nền giữ cỡ gốc 1344×756, phóng lên 1600×900 không nét hơn.
- Làm đủ mục 3.1 đến 3.4 và seed bằng `crypto`. Luật 3 vòng chưa làm, chờ chủ dự án.
- **Khác kế hoạch**: ô tỷ số nằm đè lên huy hiệu món đồ (đặt cạnh đầu hay giữa thẻ thì che mất nụ cười) và ở lại tới khi chấm xong cả bảy cô; nhãn dùng "Đổi chủ!" thay "Cướp chủ!"; thẻ mang lớp `charmed` (thích bạn) hoặc `rival` (nghiêng về máy), dùng chung cho hình phóng to.
- **Sửa thêm một lỗi cũ**: nút Kết quả hiện ngay khi bắt đầu lật Bí mật nên lộ trước là ván đã xong; bấm vào còn làm bảng kết quả mở hai lần.
- Test mới: `tests/e2e/geisha.spec.js` (5 bài: nét mặt, nhận quà, chấm điểm, bỏ ván giữa chừng, giảm chuyển động).

### 24/12, 10:48: mặc định hai xúc xắc
- `engine.js`: `rule.speed` mặc định tắt; thêm `rule.deal` cho nhịp Nhanh. `ui.js`: thiết lập cũ lưu sẵn "bật ba viên" thì bỏ, về hai viên; người chơi tự bật lại thì ván sau vẫn nhớ. Sửa theo chữ ở màn bắt đầu, hướng dẫn, bản tiếng Anh, `docs/rules/saigon.md`.
- Test S27 hết `TODO`; thêm test màn bắt đầu trong `saigon-ui.spec.js`.

### 24/12, 08:50: hai lỗi E2E và bốn hộp thoại Gemini gợi ý
**Hai lỗi E2E: đã sửa**
- `saigon-popup.spec.js` thiếu nhánh `jail` trong `situation()`: đã thêm, 9/9 đạt.
- D8 vượt trần tam giác: không đụng tới lan can hay cổng hội mà bỏ các tấm lá mọc lọt vào giữa tán cây (`tree()` trong `town3d.js`, cây được vẽ gần hai trăm lần). Còn 99.919 tam giác, ảnh chụp trước và sau giống nhau.

**Bốn hộp thoại**
- *Bán biệt thự lúc kho thiếu nhà*: hỏi lại, ghi rõ từng ô còn mấy nhà và thu về bao nhiêu. Kho đủ 4 nhà thì bán luôn, không hỏi.
- *Ván mới, Đổi thiết lập trong Cài đặt*: có hỏi lại; ván đã xong thì khỏi hỏi. Có một dòng ghi các luật đang bật.
- *Phiếu tiền thuê* và *bảng kết quả*: theo mẫu trong `SAIGON-POPUPS-POLISH-PLAN`. Bảng kết quả làm thêm ruy băng, huân chương hạng và nhãn Phá sản như hình mẫu. Thống kê nằm ở `G.tally` (kế hoạch ghi `G.stat`).
- *Bỏ qua ô mua là đủ bộ*: chỉ hỏi khi đang đủ tiền.

`Common.confirm({ id })` gắn `data-k` lên hộp hỏi để test phân biệt được hộp nào.

**Test mới**: S38 (ba tem danh hiệu, cộng lại từ từng lần trả thuê), sáu test trong `saigon-ui.spec.js`.

### 24/12, 02:20: kiểu xây Sài Gòn, năm cấp nhà, phiếu Khám Chí Hòa, cổng Lễ Hội
Đã làm bốn kế hoạch: `SAIGON-BUILDING-LEVELS-AND-RULES-PLAN` (**chủ dự án chọn phương án C**), `SAIGON-BEHAVIOR-AND-HOUSES-3D-PLAN`, `SAIGON-JAIL-AND-BUTTONS-UX-PLAN`, `SAIGON-FESTIVAL-TILE-PLAN`. Luật đầy đủ: `docs/rules/saigon.md` mục "Hai kiểu xây nhà".

**Chủ dự án dặn thêm**: xây một nhà cũng được, bấm nút xây là chốt luôn. Vì vậy bảng xây đóng ngay sau một lần bấm, ở cả hai kiểu.

**Khác kế hoạch**
- *Phương án C, "tối đa 1 nấc mỗi lần dừng"*: đổi thành lên bao nhiêu nấc cũng được. Một nấc thì gần một phần ba số ván chưa xong ở vòng 300.
- *Thêm một luật nhà*: Tới Cùng với kiểu Sài Gòn thì từ vòng 61 qua Bến Thành không nhận tiền. Không có luật này thì 2–3% số ván không bao giờ hết.
- *Nhà cấp 4 cao hơn*: thêm lầu thật thay vì kéo giãn theo chiều cao, để cửa sổ không bị méo. Một chất liệu lo cả số lầu và màu mái (`homeM` trong `board3d.js`), không tốn thêm lượt vẽ.
- *Dây điện, dây đèn*: tốn một lượt vẽ. Bù lại, thuyền gộp một lượt, xe và kim đồng hồ gộp một lượt (`medley`). Bàn trống còn 41 lượt, đầy nhà 44.
- *Phiếu khám*: bỏ dòng trạng thái dài, mỗi nút chỉ một dòng hậu quả. Bấm Thu gọn thì thanh dưới hiện nút Khám Chí Hòa; tới lượt sau phiếu tự mở lại.
- *Lễ Hội*: mề đay ×2 vẽ chung với dây đèn nên không tốn thêm lượt vẽ. Bỏ cánh mai rơi mỗi 2,8 giây: lớp hiệu ứng phủ cả màn hình sẽ phải vẽ lại suốt lúc bàn đứng yên. Tám đốm sáng quanh cổng (bàn 3D) làm thay việc đó.
- *Bàn phẳng*: dây đèn lồng nằm dọc mép trong, huy hiệu ×2 ở góc ngoài, để không che tên và giá.

**Lỗi tìm thêm và đã sửa**
- Lá Cơ Hội, Xổ Số: nút "Được rồi" hiện khi lá còn đang lật, bấm lúc đó không ăn. Giờ lật xong nút mới hiện.
- Ngồi một chỗ từ lượt trước mà đầu lượt sau vẫn xây được (B2): máy cũng đang dùng khe này để vượt giới hạn ba vòng đầu.
- Kiểu Sài Gòn: một ô có nhà thì bảng Giao dịch khoá luôn cả bộ màu, dù luật cho đổi các ô còn trống. Bảng giờ hỏi `SG.unit` như luật; test popup soát chỗ này ở mọi ván.
- Cổng Lễ Hội đẩy bàn 3D lên 106.090 tam giác, quá trần 105.000. Bỏ các tấm lá mọc lọt vào giữa tán cây (không góc nào thấy): còn 99.919.

**Test mới**: S36 (155.520 thế xây nhà), S37 (19.440 cảnh ra khám, đổi giấy, phá sản khi còn giấy), quét 192 tổ hợp công tắc. Trên trình duyệt (`saigon-ui.spec.js`): bấm là xây, kiểu xây ở màn bắt đầu, phiếu khám, phiếu bắt buộc không lướt qua được, giấy bảo lãnh bay về thẻ, ô Lễ Hội.

### 24/12, 01:50: làm xong sáu kế hoạch và báo cáo QA
Đã làm: `SAIGON-ANIMATION-PLAN`, `SAIGON-CORNERS-3D-PLAN`, `SAIGON-RESCUE-ADVISOR-PLAN`, `SAIGON-FORMS-AND-DECKS-PLAN`, `SAIGON-MACBOOK-POINTER-FIX-PLAN`, 5 mục của `QA-10000-REPORT`, công thức tiền thuê và hai lỗi hiển thị Lễ Hội, xáo bài bằng `crypto`.

**Lỗi tìm thêm và đã sửa**
- Đang được hỏi (mua, thế chấp…) mà mở hộp khác rồi đóng thì câu hỏi biến mất, ván đứng luôn. Test P3 mở chồng và đóng mọi kiểu ở hơn 200 tình huống.
- Thư Tình 4 người ở 1366 × 768: hết vòng, nút "Vòng tiếp theo" nằm dưới mép màn hình.
- Kéo bản đồ Tàu Xuyên Âu cũng dính chuột như SaiGonMonopoly.
- Lá Cơ Hội đưa quân về đúng ô cũ trong cùng một vòng thì không được mời xây lại.

**Khác kế hoạch**
- *Bốn góc 3D*: cọ thành khối thứ năm; bốn khối và cọ gộp vào một lưới có xương, hai nắp chồng thẻ cũng gộp một lưới. Tách rời thì vượt trần 45 lượt vẽ của test D7.
- *Cố vấn trả nợ*: chỉ dùng một thang "mất bao nhiêu tiền thuê" và quy hoạch động, bỏ điểm thưởng "chặn đối thủ". So với thử hết mọi cách ở 130.000 thế: không lần nào kém hơn.
- *Máy nghĩ chậm*: chép ván bằng JSON không phải chỗ tốn nhất. Phố Geisha lâu nhất từ 348 còn 107 ms, Thư Tình từ 81 còn 42 ms.
- *Bảng xây nhà*: bấm thẳng vào thẻ lô là xây; nút lớn xây ô ít nhà nhất, bằng nhau thì ưu tiên ô đang đứng. Tự mời chỉ khi quân dừng trên đất của mình; lúc khác thì có nút ở thanh dưới.
- *Bảng ô đất*: Sổ Đỏ bên trái, nút bên phải. Xếp dọc thì tràn màn hình laptop.
- *Chồng thẻ*: chữ vẽ bằng mã theo ngôn ngữ, tranh không có chữ.

**Test mới**: S28 đến S35 (`tests/saigon-table.test.js`, `saigon-popup.test.js`), P1 đến P3, D11, `chaos.spec.js`. S35 so số tiền ghi trên Sổ Đỏ, bảng Nhà đất và nhật ký với số tiền bị trừ thật.

### 23/12, 16:55: tiền trong SaiGonMonopoly
- **Đúng**: 40 ô, 16 lá Cơ Hội, 14 lá Xổ Số, vốn, lương, thuế, phạt, thế chấp, chuộc, bán nhà; số ghi trên Sổ Đỏ, thẻ và hướng dẫn ở cả hai thứ tiếng.
- Hai lá Xổ Số và bảy mệnh giá tiền giấy: Gemini đã sửa. Đã thêm `tests/saigon-money.test.js`, thử cài 10 lỗi tiền vào bản sao thì bắt được cả 10.
- Phần Gemini ghi lúc 16:34 và 16:47 (trang chủ, Gia Định 19xx): test giao diện trang chủ 2/2, SaiGonMonopoly 33/33. **Chưa đọc code và chưa soi hình hai phần này.**

### 23/12, 16:15: trang chủ mới
Bản được review: `hub/hub.css` lưu lúc 15:50; `hub/hub.js`, `index.html`, `shared/en.js` lưu lúc 15:47.

**Đạt**: `npm test` 179/179, toàn bộ test giao diện, lint sạch. Soi 9 cỡ màn hình × 2 thứ tiếng × nền sáng/tối: không tràn ngang, không chữ nào bị cắt, nút Chơi thẳng hàng, không lỗi trong Console. Ở laptop 1366 × 768 thấy trọn bốn thẻ, không phải cuộn.

**Nên sửa**
1. `shared/en.js` dòng 14: câu tiếng Anh ghi "Play **offline** in your browser", câu gốc là "Chơi ngay trên trình duyệt". Trên web thì "offline" là sai. Gợi ý: `Play in your browser against bots at 3 levels · Step-by-step guides`.
2. `hub/hub.css` dòng cỡ chữ của `.tags span`: bản tiếng Anh ở bề ngang 1280, nhãn "Easy to learn" của Love Letter và Hanamikoji rớt xuống dòng hai, còn hai thẻ kia thì không (hàng nhãn cao 58 và 28). Gợi ý: dịch ngắn lại thành `Easy`, nhưng phải dùng mã riêng cho `tr()` vì "Dễ" cũng đang dịch là `Easy`.
3. `index.html`: "Chọn một **bàn cờ**" và "Bộ sưu tập **bàn cờ**" chưa đúng với Thư Tình và Phố Geisha, vốn là game đánh bài. Gợi ý: "Chọn một game để chơi". Đổi chữ thì đổi cả khoá trong `shared/en.js`.

**Việc nhỏ**
4. `hub/hub.css`, `.gb .sub{min-height:2.84em}`: ở bề ngang 1181–1440 chừa sẵn hai dòng trong khi mô tả chỉ có một dòng, nên có khoảng trống phía trên hàng nhãn.
5. `shared/en.js` dòng 12: câu "Phòng Board Game: chọn một game để chơi với máy" không còn chỗ nào dùng, xoá được.

**Chờ chủ dự án quyết**
6. Trước đây chủ dự án yêu cầu bớt chữ ở trang chủ ("người dùng tự nhìn icon và hiểu"). Phần đầu trang mới thêm ba dòng chữ. Giữ cả ba, hay chỉ giữ tiêu đề?

## 7. Kiểm tra trước khi báo xong

- `npx eslint . --max-warnings 0` và `npm test` (khoảng 20 giây).
- `npx playwright test hub` khi sửa trang chủ, `npx playwright test saigon monkey` khi sửa SaiGonMonopoly. Chạy đủ: `npm run test:e2e` (khoảng 5 phút).
- Sửa luật SaiGonMonopoly: `npm run soak 5`. Gặp lỗi thì máy in lệnh dựng lại đúng ván đó. Thêm sự kiện mới vào `G.ev` thì thêm cả vào `tests/saigon-shadow.js`.

**Test dựa vào các tên sau ở trang chủ, đừng đổi**: `#grid article`, `#tabs`, `#v-<id>`, `.gc h2`, `.gc-<id> .btn`, `data-go`, `data-guide`.

**Hay quên**
- Chữ hiện ra màn hình phải bọc `tr('…')` và có bản tiếng Anh, nếu không `npm test` sẽ báo.
- Ảnh, font, nhạc phải nằm trong dự án (game chạy được khi không có mạng) và có nguồn trong `docs/CREDITS.md`.
- Hai bàn của SaiGonMonopoly có cùng bộ hàm: thêm hàm ở `board3d.js` thì thêm ở `flat.js`.
- Ưu tiên màn hình laptop, điện thoại xếp sau.
