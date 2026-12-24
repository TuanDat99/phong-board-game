# SaiGonMonopoly — Kế Hoạch 5 Cấp Độ Xây Nhà, Kiểm Toán Logic Form Xây Nhà & Xác Minh Xúc Xắc Random

Ngày lập: 24/12/2026 · Tác giả: Gemini (Design & QA) · Trạng thái: **Chờ Chủ dự án chốt phương án luật xây nhà trước khi Claude Code triển khai**.

---

## Phần 1. Xác minh 100% Xúc Xắc Random (CSPRNG + 3D Orientation)

### 1.1 Đã kiểm tra mã nguồn (`games/saigon/engine.js`, `ai.js`, `board3d.js`, `flat.js`)
- **Chơi thật trên trình duyệt (`o.seed == null`)**: `G.real = true` → mỗi viên xúc xắc trong `SG.die(G)` gọi trực tiếp `window.crypto.getRandomValues(new Uint32Array(1))[0]` (CSPRNG phần cứng/hệ điều hành) với bộ lọc bỏ phần dư `v < 4294967292` (`Math.floor(2^32 / 6) * 6`). Mỗi mặt `1..6` có đúng `715.827.882` giá trị đồng xác suất → **0% modulo bias**.
- **Độc lập hoàn toàn**: `ai.js` không bao giờ đọc `G.dseed`, `G.seed`, `G.decks` (đã có test khóa trong `tests/saigon-rules.test.js`).
- **Khớp mặt 3D (`board3d.js`)**: đã kiểm chứng toán học với `shared/vendor/three.min.js` — cả 12 mặt (6 mặt chuẩn `[2, 5, 1, 6, 3, 4]` + 6 mặt Xe Lam `['1','2','3','lord','lord','lam']`) sau phép quay `Quaternion.setFromUnitVectors(N, UP)` đều hướng chính xác lên `+Y` (`sai số < 1e-6`, không `NaN` ở mặt `-Y` số `6` và `lord`).

### 1.2 Kết quả chạy kiểm định thống kê thực tế (24/12/2026)
- **120.000 lượt tung CSPRNG (`G.real = true`)**:
  - Viên 1: `[19844, 20112, 20167, 19948, 20019, 19910]` — $\chi^2 = 3{,}797$ (ngưỡng bác bỏ $p < 0{,}01$ là $15{,}09$) → **Đạt**.
  - Viên 2: `[19866, 20267, 19703, 20124, 19889, 20151]` — $\chi^2 = 11{,}398$ → **Đạt**.
  - Viên thứ 3 (Xe Lam): `{1: 19922, 2: 20083, 3: 19795, lord(2 mặt): 40054, lam: 20146}` — $\chi^2 = 3{,}889$ (ngưỡng $13{,}28$) → **Đạt**.
  - Đủ 36 cặp `(a, b)`: $\chi^2 = 45{,}192$ ($df = 35$, ngưỡng $57{,}34$) → **Đạt**.
  - Tỉ lệ đôi: `16,589%` (lý thuyết `16,667%`); tỉ lệ 3 viên giống nhau: `1,400%` (lý thuyết `1,389%`); tự tương quan bậc 1 (lag-1): `-0,00058` (~`0`) → **Hoàn toàn độc lập giữa các lượt**.
- **300 ván đầy đủ Người chơi vs 3 Máy (Dễ / Trung bình / Khó, `G.real = true`)**:
  - Tổng trung bình 2 viên (lý thuyết `7,000`): Người chơi `7,003` · Máy Dễ `7,027` · Máy Trung bình `7,024` · Máy Khó `7,025`. Không thiên vị bất kỳ ai.

### 1.3 Một điểm hoàn thiện nhỏ cho Claude Code
- Ở `games/saigon/engine.js:103`, `seed` khởi tạo cho lượt đi đầu (`G.cur`) và xáo 2 chồng bài đang dùng `(real ? Math.random() * 4294967296 : o.seed) | 0`. Nên nâng cấp dùng luôn `g.crypto.getRandomValues(new Uint32Array(1))[0]` khi có `crypto`, để **cả xúc xắc lẫn xáo bài & người đi đầu đều dùng chung chuẩn CSPRNG**.

---

## Phần 2. Kiểm Toán Logic Xây Nhà Hiện Tại & Đối Chiếu Các Game Cờ Tỷ Phú

### 2.1 Tại sao hiện tại đứng ô A vẫn xây được nhà cho ô C?
Kiểm tra trực tiếp mã nguồn (`engine.js:920–970`, `panels.js:140–255, 585, 790`, `ui.js:1375–1435`):
1. **Engine (`SG.whyNotBuild`)** đang cài theo **luật Monopoly Hasbro gốc (C1009)**: chỉ kiểm tra *đủ bộ màu* + *xây đều* + *đang trong lượt mình*, **không kiểm tra `G.P[p].pos === i`**.
2. **Form tự mời xây (`P.site`, `panels.js:235`)**: khi dừng ở ô A của mình, popup mở ra **cả cụm 2–3 ô (A, B, C)** và nếu có thêm bộ màu khác thì hiện **luôn tab chuyển sang bộ màu khác** (`can.length > 1`). Ngoài ra, nếu ô A đang nhiều nhà hơn ô C, `P.next(V, k)` còn tự đổi nút mặc định sang **ô C**!
3. **3 cửa xây từ xa khác**: nút `Xây nhà` thường trực ở thanh dưới (`ui.js:1430`), nút `+ Nhà` trong bảng `Nhà đất` (`P.assets`), và nút `+ Nhà` trong bảng bấm xem bất kỳ ô nào (`P.tile`).
4. **Lỗi nhỏ ở `invite()` (`ui.js:1381`)**: dùng khóa `at = G.round + ':' + i` → nếu trong cùng 1 vòng bị lá Cơ Hội đưa quay lại đúng ô cũ thì game không tự hỏi lại.

### 2.2 Đối chiếu luật xây nhà giữa 2 trường phái game Cờ Tỷ Phú nổi tiếng

| Tiêu chí | Trường phái 1: Monopoly Quốc Tế *(Hasbro C1009, Ubisoft Monopoly Plus, Marmalade, Richup.io)* | Trường phái 2: Cờ Tỷ Phú Online VN / châu Á *(Cờ Tỷ Phú ZingPlay, LINE Let's Get Rich)* |
|---|---|---|
| **Phải đứng đúng ô của mình mới xây/nâng cấp được cho ô đó?** | **KHÔNG** — Đứng ở đâu (kể cả trong Khám) vẫn xây trên mọi bộ màu đã đủ bộ trong lượt mình. | **CÓ (BẮT BUỘC)** — Chỉ xây/nâng cấp cho **đúng ô vừa dừng chân**. Đứng ô A tuyệt đối không xây được cho ô C! |
| **Phải gom đủ bộ màu mới được xây?** | **CÓ (BẮT BUỘC)** — Không đủ bộ thì cấm xây. | **KHÔNG** — Mua 1 ô là xây được ngay trên ô đó (đủ bộ màu dùng để thưởng ×2 tiền thuê hoặc mở khóa cấp cao). |
| **Bắt buộc xây đều (chênh ≤ 1 nhà trong cụm)?** | **CÓ (BẮT BUỘC)** — Muốn nâng A lên 2 nhà phải xây B, C lên 1 nhà trước. | **KHÔNG** — Mỗi ô nâng độc lập mỗi lần bạn dừng trúng ô đó. |
| **Giới hạn nhịp đầu ván** | Tự nhiên chậm vì phải gom đủ bộ trước. | Thường giới hạn theo số vòng (vòng 1 chỉ xây tối đa 1–2 nhà, từ vòng 2+ mới nâng lên 3–4 nhà / Biệt thự). |

### 2.3 Cảnh báo toán học quan trọng (TRÁNH BẾ TẮC GAME!)
> **Tuyệt đối KHÔNG trộn đồng thời cả 3 điều kiện:** *(1) Phải đủ bộ màu* + *(2) Phải xây đều lệch ≤ 1* + *(3) Phải đứng đúng ô đó mới được xây*.
>
> **Lý do:** Nếu bạn đủ bộ 3 ô `(A, B, C)` và xây A lên 1 nhà, lần sau đi vòng lại dừng trúng A bạn sẽ **bị khóa không xây được** vì luật xây đều bắt phải dừng trúng B và C trước! Xác suất dừng trúng 1 ô cụ thể chỉ là `~2,5%/lượt` (~40 lượt/lần) → để xây hết 1 bộ sẽ mất hàng trăm vòng và **ván chơi bị kẹt cứng, không kết thúc được**.

---

## Phần 3. Đề Xuất Phương Án Sửa Logic Form & Luật Xây Nhà (Chờ Chủ Dự Án Chốt)

### Phương án A — Luật *"Đứng Đúng Ô Mới Xây / Nâng Cấp"* (Chuẩn Cờ Tỷ Phú ZingPlay / VN — Khớp sát nhất yêu cầu hiện tại)
- **Khi dừng trên ô đất CỦA MÌNH (`G.owner[pos] === p`, chưa thế chấp):**
  - Mở **Form Nâng Cấp 1 Ô Duy Nhất** (`P.upgrade` — chỉ hiện đúng ô `pos`, KHÔNG hiện ô C hay tab bộ khác!).
  - Hiển thị trực quan bằng bộ **5 hình Nano Banana**: `[Ảnh cấp hiện tại]` → `[Ảnh cấp kế tiếp]`, thanh 5 nấc tiến độ, tiền thuê trước → sau (có tính Lễ Hội ×2 nếu đang mở hội), chi phí, số dư còn lại.
  - Chỉ cho nâng cấp **trên đúng ô `pos`** (`SG.whyNotBuild` kiểm tra `G.P[p].pos === i`). Mỗi lần dừng ở ô của mình được nâng tối đa **1 nấc** (hoặc chọn mua luôn nhiều nấc theo giới hạn vòng — vd: vòng 1 tối đa cấp 2, vòng 2+ tối đa cấp 4, có đủ bộ hoặc đã cấp 4 thì lên cấp 5 Biệt thự).
- **Khóa tuyệt đối xây chéo từ xa:**
  - Khi đứng ở ô A → gọi `SG.build(G, 0, C)` bị `engine.js` từ chối ngay (`"Phải dừng đúng ô này mới xây/nâng cấp được."`).
  - Ẩn nút `Xây nhà` toàn bàn ở thanh dưới; ẩn nút `+ Nhà` trên các ô `!== pos` trong `P.assets` và `P.tile` (vẫn giữ nút `- Nhà` / `Thế chấp` / `Chuộc` khi cần xử lý tài chính).
- **Để không bị bế tắc (như mục 2.3):**
  - **Bỏ luật xây đều** trong chế độ này.
  - **Cho phép xây từ khi sở hữu ô đó** (không bắt gom đủ bộ mới được xây cấp 1–4); giữ giá trị cực lớn của **đủ bộ màu**: **×2 tiền thuê** khi chưa xây nhà + **điều kiện mở khóa lên cấp 5 Biệt Thự** *(hoặc thưởng +20–50% tiền thuê bộ)*.
- **AI (`games/saigon/ai.js`)**: cập nhật `wantBuild` tuân thủ đúng luật đứng tại ô `P.pos` (máy cũng chỉ nâng cấp đúng ô máy vừa dừng, công bằng 100%).

### Phương án B — Giữ nguyên Luật Hasbro Gốc, chỉ Sửa Lại Form Cho Đỡ Gây Hiểu Nhầm
- Giữ engine Hasbro (đủ bộ + xây đều + xây trong lượt), nhưng:
  - Khi quân vừa dừng trên ô A → popup tự mời chỉ hiển thị **riêng cụm màu của ô A** (bỏ tab nhảy sang cụm màu khác), giải thích rõ *"Đủ bộ màu — luật gốc cho phép xây đều các ô trong cụm"*.
  - Nút `Xây nhà` ở thanh dưới mới mở danh sách đầy đủ các bộ màu.
  - Thay ảnh lặp icon nhà trong `P.site` bằng bộ **5 hình cấp nhà Nano Banana** (`sg-house1..4.jpg`, `sg-hotel.jpg`).

### Phương án C *(Khuyên dùng)* — Thêm Công Tắc Chọn Kiểu Xây Nhà Ở Màn Bắt Đầu (Lobby)
Thêm công tắc `G.rule.landBuild` (hoặc chọn 2 kiểu rõ ràng):
1. **Kiểu Sài Gòn / Cờ Tỷ Phú VN (`landBuild: true` — mặc định cho Nhanh & Tới Cùng):** Dừng đúng ô đất mình mới xây/nâng cấp cho đúng ô đó (Phương án A — trực quan, chống xây chéo A → C, không cần đợi đủ bộ mới có nhà).
2. **Kiểu Monopoly Cổ Điển (`landBuild: false` — mặc định cho Cổ Điển):** Giữ nguyên 100% luật Hasbro C1009 (Phương án B + sửa UX form), đảm bảo toàn bộ bộ test Hasbro hiện có (`saigon-rules`, `saigon-table`, `saigon-money`) vẫn 100% xanh!

---

## Phần 4. Kế Hoạch Tích Hợp Bộ 5 Hình Cấp Nhà Nano Banana

### 4.1 Cài tệp ảnh (5 cấp)
Nguồn ảnh đã tạo trong thư mục artifact `4dbf33de-d518-4301-b7f5-b0faf3d1da86`:
- `sg-house1.jpg` ← `saigon_1970s_level1_nha_tret_1798050318317.jpg` (Cấp 1 — 1 Nhà trệt mái tôn)
- `sg-house2.jpg` ← `saigon_1970s_level2_2_nha_1798050328674.jpg` (Cấp 2 — Cụm 2 căn nhà phố)
- `sg-house3.jpg` ← `saigon_1970s_3_nha_level3_1798050319323.jpg` (Cấp 3 ★ — Dãy 3 căn sầm uất)
- `sg-house4.jpg` ← `lv4_saigon_4_nha_corner_block_1798050354672.jpg` (Cấp 4 — Khu phố 4 gian; *cần retouch 2 cục nóng nhỏ bên hông tường hồng trước khi đóng gói*)
- `sg-hotel.jpg` ← `saigon_grand_villa_level5_1798050356843.jpg` (Cấp 5 — Đại Biệt Thự Pháp Cổ; nâng cấp trực tiếp thay `sg-hotel.jpg` cũ)

### 4.2 Điểm hiển thị trên giao diện
- **Form Xây Nhà / Nâng Cấp (`panels.js`)**: Hiện 1 ảnh lớn đúng cấp (`sg-house1..4` / `sg-hotel`) kèm mũi tên nâng cấp `Cấp h → Cấp h+1` thay vì xếp 1–4 icon `sg-house.jpg` giống nhau.
- **Bảng Xem Ô (`P.tile`) & Sổ Đỏ (`A.deed`)**: Hiển thị ảnh công trình hiện tại của ô (khi `h > 0`) và nhãn tên cấp nhà (`1 Nhà trệt`, `2 Nhà phố`, `3 Nhà lầu ★`, `4 Khu thương xá`, `Biệt thự Pháp cổ`).
- **Tài nguyên offline**: Cập nhật `tools/embed-art.js`, chạy `npm run embed-art`, ghi nguồn vào `docs/CREDITS.md`, và cập nhật tổng số ảnh trong `tests/e2e/saigon.spec.js` (D4).
- **Đồng bộ 3D (`board3d.js`)**: Trên mặt bàn 3D vẫn giữ cơ chế 1–4 nhà phố mọc lên kèm giàn giáo tre + nâng lên Biệt thự Pháp cổ mái ngói đỏ (nhẹ GPU, đúng giới hạn draw calls ≤ 52), hoặc nâng cấp nhẹ chiều cao/mái theo cấp nếu cần.

---

## Phần 5. Bộ Test Bắt Buộc Sau Khi Triển Khai
1. **Unit & Abuse tests (`tests/saigon-rules.test.js`, `tests/saigon-abuse.test.js`)**:
   - Đứng ô A của mình, gọi `SG.build(G, 0, C)` (ô C cũng của mình) → **PHẢI trả `{ ok: false }`** khi bật luật đứng đúng ô!
   - Đứng ô A của mình, nâng cấp ô A từ 0 → 1 → 2 → 3 → 4 → 5 (qua các lần dừng) → **PHẢI hợp lệ**, tiền thuê và kho ngân hàng (32 nhà / 12 biệt thự) chuẩn xác từng đồng.
   - Đứng ô của đối thủ / Khám / Chợ Bến Thành → không mở form xây, không gọi được `SG.build`.
2. **Soak test kết thúc ván (`tests/saigon-soak.js`)**:
   - Chạy ít nhất **2.000 ván** ở chế độ đứng đúng ô (2–4 người, 3 mức AI) → xác minh **100% kết thúc được ván**, 0 deadlock, thống kê số vòng trung bình, số nhà xây và tỉ lệ thắng theo cấp độ AI.
3. **E2E (`tests/e2e/saigon-popup.spec.js`, `saigon.spec.js`)**:
   - Kiểm tra hiển thị đủ 5 ảnh cấp nhà (`naturalWidth > 0`), không bể khung trên màn hình laptop `1280×720` / `1366×768` / `1920×1080`, và kiểm tra nút xây không xuất hiện cho ô C khi đang đứng ô A.
