# SaiGonMonopoly — Kế Hoạch Bổ Sung 4 Popup / Xác Nhận Chuẩn Game Cờ Tỷ Phú

Ngày lập: 24/12/2026 · Tác giả: Gemini (UI/UX Design + Nano Banana) · Triển khai: Claude Code.
Concept giao diện Nano Banana: `saigon_popups_polish_lookbook.md`.

---

## Tóm tắt phân loại: Cái nào cần thiết kế giao diện riêng, cái nào dùng lại khung sẵn?

| Hạng mục | Cần thiết kế mới? | Cách triển khai |
|---|---|---|
| **1. Xác nhận bán Biệt thự lúc kho thiếu nhà** (`whole === true`) | **Không** — dùng thẳng `C.confirm()` | Cảnh báo rõ số nhà còn trong kho, số nhà sẽ hạ và tổng tiền hoàn trước khi chạy `SG.sell`. |
| **2. Thêm `Ván mới`, `Đổi thiết lập` & tóm tắt luật trong Cài đặt (`#cam`)** | **Không** — dùng thẳng dropdown `#cam` + `C.confirm()` | Thêm đường ngăn `<hr>`, 2 nút hành động (hỏi xác nhận khi ván chưa xong), và 1 dòng chip tóm tắt luật đang bật. |
| **3. Thẻ nổi báo thu tiền thuê nặng (`amt >= 2.000đ`)** | **CÓ** *(Nano Banana đã thiết kế)* | Thanh "Phiếu Thu Tiền Nhà 197x" gọn ngang nổi phía trên bàn cờ (`pointer-events: none`), tự mờ sau ~1,8s, 2 tông: đỏ son (mình trả) & xanh ngọc (mình thu). |
| **4a. Cảnh báo nhẹ khi bỏ qua/đấu giá ô sắp đủ bộ màu** | **Không** — dùng thẳng `C.confirm()` | Chỉ hiện đúng trường hợp `whole && cash >= price` trong `case 'decline'`; mua đất thường không hỏi. |
| **4b. 3 Thẻ Danh Hiệu / Thống Kê Vui trong Bảng Kết Quả (`P.end`)** | **CÓ** *(Nano Banana đã thiết kế)* | Hàng 3 thẻ tem cổ điển dưới bảng xếp hạng trong `P.end`: **Vua Thu Thuê** · **Phố Hốt Bạc** · **Khách Quen Chí Hòa**. |

---

## Chi tiết kỹ thuật từng hạng mục

### 1. Xác nhận bán Biệt thự lúc kho thiếu nhà (`games/saigon/ui.js`)
- Trong `case 'sell'` (`ui.js:2102`), trước khi gọi `act(...)`:
  - Gọi `const plan = SG.sellPlan(G, 0, i);`.
  - Nếu `plan.ok && plan.whole`:
    - Mở `await C.confirm({ title: ..., text: ..., ok: tr('Vẫn bán'), cancel: tr('Khoan đã') })` (giữ `hold = true` và kiểm `tk === epoch` như `bankrupt()` để máy không đi chen trong lúc chờ!).
    - Nội dung rõ theo chế độ:
      - **Cổ Điển (`!G.rule.spot`)**: *"Ngân hàng chỉ còn # nhà phố. Bán biệt thự ở [Tên ô] sẽ phải hạ nhà cả cụm [Tên cụm] xuống mức ngân hàng còn đủ, thu về [refund]."*
      - **Sài Gòn (`G.rule.spot`)**: *"Ngân hàng chỉ còn # nhà phố. Hạ biệt thự ở [Tên ô] sẽ tụt thẳng xuống còn [to] nhà, thu về [refund]."*
  - Lưu ý: Khi bấm nút **`Làm theo gợi ý`** trong Cố vấn Thoát Nợ (`follow()`), người chơi đã xem trước bước `Hạ biệt thự` rồi nên **không** hỏi xác nhận lặp lại trong `follow()`.

### 2. Menu Cài đặt (`#cam`): `Ván mới`, `Đổi thiết lập` & Tóm tắt luật (`games/saigon/ui.js`, `style.css`)
- Trong `camButtons()` (`ui.js:1895`):
  - Giữ nguyên nhóm nút Camera / 3D / Phố mở rộng / Bản đồ.
  - Thêm `<hr>`, một dòng nhỏ `.cam-rules` tóm tắt các luật đang bật của ván (vd: `Xây Sài Gòn · Xe Lam · Lễ Hội · Đấu giá`), rồi 2 nút:
    - `Ván mới` (`data-do="restart"`)
    - `Đổi thiết lập` (`data-do="tolobby"`)
  - Khi bấm `restart` hoặc `tolobby` lúc ván đang chạy (`G && G.phase !== 'over'`): đóng dropdown `#cam`, mở `C.confirm` (*"Bỏ ván đang chơi và bắt đầu ván mới?"* / *"Quay về màn chọn luật? Ván hiện tại sẽ bị hủy."*). Khi ván đã kết thúc (`G.phase === 'over'`): chạy thẳng không cần hỏi.

### 3. Thẻ nổi "Phiếu Thu Tiền Thuê 197x" (`games/saigon/ui.js`, `style.css`)
- **Điều kiện hiện:** Trong `case 'rent'` khi `e.amt >= 2000` (hoặc `V.fest === e.i`, bất kể lớn nhỏ để làm rõ hiệu ứng Lễ Hội ×2!), và khi `!C.fx.calm()`.
- **Vị trí & tương tác:**
  - Đặt 1 phần tử `#rentSlip` (`position: absolute; top: 12px; left: 50%; transform: translateX(-50%); z-index: 9; pointer-events: none;`) trong `.stage`.
  - **Không chặn bấm chuột, không cản tầm nhìn xúc xắc/phiếu giữa bàn**; tự trượt vào trong `200ms`, đứng rõ `1.700ms`, rồi mờ dần `260ms`. Bị cắt ngang khi đổi ván (`halt()`).
- **Bố cục (theo mockup Nano Banana):**
  - Khung giấy kem `#fcf5e3`, viền đôi đồng cổ `#b98a45`, 4 góc đồng mảnh.
  - **Trái:** Chân dung nhỏ người trả → mũi tên nhỏ → chân dung nhỏ chủ đất.
  - **Giữa:** Dải màu cụm phố + tên đường đậm (`Nguyễn Trãi`) + dải tag công thức ngắn (`e.note`, vd `Biệt thự · Lễ Hội ×2` — nếu có Lễ Hội gắn nền đỏ son chữ vàng kem).
  - **Phải:** Số tiền đậm phông `Rokkitt`:
    - Nếu **bạn phải trả** (`p === 0`): đỏ son `−11.000đ` (viền đỏ nhẹ).
    - Nếu **bạn được thu** (`e.to === 0`): xanh ngọc `+3.300đ` (viền xanh ngọc nhẹ).
    - Nếu máy trả cho máy: màu nâu mực trung tính `3.300đ` (gọn, không giật mạnh).

### 4a. Cảnh báo nhẹ khi bỏ lỡ ô đủ bộ màu (`games/saigon/ui.js`)
- Trong `case 'decline'`:
  - Kiểm tra `i = G.P[0].pos`, `t = T[i]`, `whole = t.k === 'st' && SG.SETS[t.g].every((x) => x === i || G.owner[x] === 0)`.
  - Chỉ khi `G.phase === 'buy' && G.cur === 0 && whole && G.P[0].cash >= t.price` **và không đang trong test tự động `?fast`** (hoặc giữ 1 confirm gọn — cần cập nhật các test E2E bấm `decline` nếu có rơi vào đúng case đủ bộ; thực tế kiểm tra trước để không làm gãy test!):
    - Hiện `C.confirm`: *"Bỏ qua [Tên ô]?"* — *"Bạn đang đủ tiền và mua ô này là đủ trọn bộ [Tên cụm]. Vẫn muốn đưa ra đấu giá / bỏ qua?"*.

### 4b. 3 Thẻ Danh Hiệu Vui trong Bảng Tổng Kết (`P.end`) (`engine.js`, `panels.js`, `style.css`)
- **Theo dõi số liệu gọn trong `engine.js` (`G.stat`)**:
  - Khởi tạo trong `SG.newGame`: `stat: { rent: Array(n).fill(0), lot: T.map(() => 0), jail: Array(n).fill(0) }`.
  - Trong `transfer(G, d)`: nếu `d.why === 'rent' && d.to >= 0` → `G.stat.rent[d.to] += d.amt; if (d.i >= 0) G.stat.lot[d.i] += d.amt;`.
  - Trong `toJail(G, p)`: `G.stat.jail[p]++`.
  - Tương thích ván cũ / snapshot test: trong `P.end`, nếu `!V.stat` thì ẩn hàng thẻ danh hiệu (không bao giờ lỗi).
- **Hiển thị trong `P.end` (`panels.js:1312` + `style.css`)**:
  - Dưới bảng xếp hạng `.rk`, hiện hàng 3 thẻ ngang `.awards` (giấy kem viền nét đứt đồng cổ, gọn cao ~74px để toàn bộ `P.end` vẫn nằm trọn trong màn hình laptop `1280×720` không cần cuộn!):
    1. **Vua Thu Thuê** *(icon sao/xu)*: tên người có `max(stat.rent)` + `fmt(max)` (chỉ hiện nếu `> 0`).
    2. **Phố Hốt Bạc** *(icon nhà + chấm màu cụm)*: tên ô có `max(stat.lot)` + `fmt(max)` (chỉ hiện nếu `> 0`).
    3. **Khách Quen Chí Hòa** *(icon khóa)*: tên người có `max(stat.jail)` + `X lần` (chỉ hiện nếu `> 0`).

---

## Kiểm chứng sau khi triển khai
1. `npx eslint . --max-warnings 0` và `npm test` (cả `i18n.test.js` đủ bản dịch EN cho mọi chuỗi mới).
2. Thêm test E2E:
   - Bán biệt thự lúc `bank.house = 1` → mở `C.confirm`, bấm `Khoan đã` giữ nguyên nhà, bấm `Vẫn bán` hạ đúng & hoàn đủ tiền.
   - Menu `#cam` có `Ván mới` & `Đổi thiết lập`, hỏi xác nhận giữa ván, hủy không làm mất ván.
   - Dính tiền thuê `>= 2.000đ` → `#rentSlip` hiện đúng tên ô, công thức & số tiền, không chặn bấm, tự biến mất.
   - `P.end` hiển thị đủ 3 thẻ danh hiệu, toàn bộ modal nằm gọn trong `1280×720` & `1366×768` (`scrollHeight <= clientHeight`).
