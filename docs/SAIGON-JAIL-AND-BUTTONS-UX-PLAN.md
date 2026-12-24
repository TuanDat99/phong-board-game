# SaiGonMonopoly — Kế Hoạch Sửa UX Khám Chí Hòa, Nút Hành Động Bị Giấu & Bộ Test Cases (J1–J8)

Ngày lập: 24/12/2026 · Tác giả: Gemini (UX Audit & QA) · Triển khai: Claude Code.
Tham chiếu thực nghiệm: chụp live `1280×720` & `1366×768` + đối chiếu UX của *Ubisoft Monopoly Plus*, *Marmalade Monopoly*, *Richup.io*, *Cờ Tỷ Phú ZingPlay* và *LINE Let's Get Rich*.

---

## 1. Chẩn đoán thực tế: Vì sao người chơi không thấy lựa chọn thoát khám / cảm giác nút bị giấu?

Kiểm tra live trên `1280×720` và `1366×768` khi người chơi đang bị tạm giam (`G.phase === 'roll' && X.jail > 0`, cầm 1 Giấy Bảo Lãnh + có tiền nộp phạt + có đất xây được):

1. **Không có Phiếu Hỏi giữa bàn (`#sheet` hoàn toàn trống `""`):**
   - Mọi quyết định quan trọng khác (`P.buy`, `P.auction`, `P.up`/`P.site`, `P.bus`, `P.fest`, `P.mort`) đều mở Phiếu Giao Dịch 197x nổi bật giữa màn hình.
   - Riêng lúc bị tạm giam trong **Khám Chí Hòa**, `#sheet` để trống, đẩy toàn bộ 3 lựa chọn thoát khám (`Tung tìm đôi`, `Nộp 500đ`, `Dùng giấy bảo lãnh`) xuống dải `#bar` sát đáy màn hình chung với `Xây nhà`, `Nhà đất`, `Giao dịch` → **6 nút chen chúc trong dải `800px`**, bị **bẻ dòng 2 hàng chật chội** ở `1280×720`.
2. **Bẫy thói quen (*Habit Trap*) — "có hỏi nhưng vẫn cho đi ngay":**
   - Nút `Tung tìm đôi (lần 1/3)` có đúng màu vàng rực + viền nhấp nháy + vị trí giống hệt nút `Tung xúc xắc` bình thường **và ăn phím `Space` ngay lập tức**.
   - Hai nút `Nộp 500đ` và `Dùng giấy bảo lãnh` lại là nút phụ màu xanh tối nằm lẫn vào nền gỗ nâu/xanh, không ghi rõ tác dụng cũng không hiện số giấy đang có → người chơi theo phản xạ bấm ngay nút vàng / `Space` là tung luôn mà **không hề nhận ra mình có Giấy Bảo Lãnh hay được nộp 500đ ra khám**.
3. **Không có phản hồi nổi bật khi rút trúng Giấy Bảo Lãnh:**
   - Khi rút trúng lá `Giấy bảo lãnh`, thẻ chỉ đóng lại rồi hiện 1 ô khiên nhỏ xíu `🛡 1` ở góc đáy thẻ nhân vật (không có hoạt ảnh bay lá bài về thẻ nhân vật như `flyDeed` lúc mua Sổ Đỏ) nên người chơi rất dễ quên mình đang có giấy.
4. **Cạnh tranh tiêu điểm khi mở bảng xây nhà (`P.site` / `P.up`):**
   - Lúc bảng xây nhà đang mở ở `#sheet` (có nút vàng `Xây nhà`), dưới `#bar` vẫn có nút vàng nhấp nháy `Xong lượt` cùng màu → hai nút vàng tranh mắt nhau.

---

## 2. Thiết kế lại UX theo chuẩn game Cờ Tỷ Phú (*Monopoly Plus*, *Marmalade*, *ZingPlay*, *Let's Get Rich*)

### 2.1 Thêm Phiếu Hỏi Khám Chí Hòa (`P.jail`) ngay giữa bàn (`#sheet`)
Khi `mineNow() && !G.offer && G.phase === 'roll' && V.P[0].jail > 0`, `sheet()` mở **Phiếu Khám Chí Hòa (`P.jail`)** chuẩn khung Phiếu Giao Dịch 197x (`width: min(460px, 94vw)`):
- **Tiêu đề dải đỏ/nâu đậm:** `🔒 Khám Chí Hòa · Lượt X/3` (nếu `X === 3` gắn huy hiệu đỏ `Lượt cuối`).
- **Dòng trạng thái ngắn:**
  - Lượt 1–2: *"Chọn cách rời Khám Chí Hòa. Ở trong khám bạn vẫn thu tiền thuê, xây nhà và giao dịch bình thường."*
  - Lượt 3: *"Lượt cuối trong khám: nếu tung không ra đôi, bạn sẽ phải nộp 500đ rồi đi."*
- **3 thẻ lựa chọn xếp dọc rõ ràng (mỗi thẻ có icon, tiêu đề đậm, 1 dòng giải thích hậu quả, trạng thái rõ ràng):**
  1. **`Dùng giấy bảo lãnh`** *(hiện số lượng `(còn N)` nếu có; chưa có thì vẫn hiện mờ kèm chữ `"Chưa có"` để người chơi luôn biết cơ chế này tồn tại!)*
     - Phụ đề: *"Miễn phí · Ra khám ngay và tung xúc xắc đi bình thường."*
     - Khi `X.free.length > 0`: làm nổi bật bằng viền đồng vàng + nền kem sáng (ưu tiên thị giác rõ nhất!).
  2. **`Nộp phạt 500đ`** *(hiện số dư bên phải: `Đang có 8.000đ`)*
     - Phụ đề: *"Ra khám ngay và tung xúc xắc đi bình thường."*
     - Nếu `cash < 500`: khóa mờ kèm link ngắn `Thế chấp / bán nhà` mở nhanh `P.assets`.
  3. **`Tung tìm đôi (lần X/3)`**
     - Phụ đề lượt 1–2: *"Miễn phí nếu ra đôi (đi xong hết lượt); trượt thì ở lại khám."*
     - Phụ đề lượt 3: *"Ra đôi thì miễn phí; trượt thì nộp 500đ rồi đi."*
- **Chống bấm nhầm:**
  - Không gắn class `.go` tự động ăn phím `Space` trên `P.jail` (người chơi phải chủ động chọn 1 trong 3 thẻ, hoặc nhấn phím tắt rõ ràng nếu muốn — tuyệt đối không lỡ tay nhấn `Space` làm tung bừa!).
  - Trên `#bar` đáy màn hình khi `P.jail` đang mở: **bỏ sạch 3 nút thoát khám trùng lặp**, chỉ giữ gọn các nút công cụ (`Xây nhà` nếu hợp lệ + `Nhà đất` + `Giao dịch`) → **tối đa 3 nút thoáng đãng, không bao giờ bẻ dòng hay chen chúc!**
  - Thêm nút nhỏ `Thu gọn` (hoặc bấm xem bàn rồi bấm nút `Khám Chí Hòa` ở `#bar` mở lại) để người chơi tiện soi bàn cờ trước khi quyết định ra khám hay ở lại né tiền thuê!

### 2.2 Hoàn thiện phản hồi trực quan cho các nút khác
1. **Rút trúng Giấy Bảo Lãnh (`case 'card'` trong `ui.js`):**
   - Thêm hoạt ảnh lá giấy bảo lãnh thu nhỏ bay về biểu tượng chiếc khiên trên thẻ nhân vật (tương tự `flyDeed`) + nhấp nháy sáng badge `🛡 N` 700ms + dòng `toast` ngắn *"Đã cất Giấy bảo lãnh — dùng khi vào Khám Chí Hòa."*
2. **Sau khi ra khám bằng Giấy Bảo Lãnh hoặc Nộp 500đ (`case 'free1'`):**
   - Đóng `P.jail`, hiện chữ nổi `Ra khám!` + `say('Bạn đã ra khám! Bấm Tung xúc xắc để đi.')`, lúc này nút `Tung xúc xắc` vàng rực trên `#bar` hiện ra rõ ràng cho bước tung tiếp theo.
3. **Giảm cạnh tranh tiêu điểm khi `#sheet` đang mở (`P.site` / `P.up`):**
   - Khi `#sheet` đang hiển thị phiếu xây nhà, tắt viền vàng nhấp nháy (`::after`) trên nút `Xong lượt` ở `#bar` để mắt người chơi tập trung đúng vào Phiếu Xây Nhà (nhưng vẫn bấm `Xong lượt` được nếu không muốn xây).
4. **Chấm nhắc thông minh trên nút `Nhà đất`:**
   - Khi trong lượt mình (`roll`/`end`) không nợ mà `SG.bestRedeem(V, 0)` có gợi ý chuộc đất sinh lời, gắn 1 chấm tròn vàng nhỏ (`.dot-tip`) ở góc nút `Nhà đất` để người chơi không bỏ quên đất thế chấp.

---

## 3. Bộ Test Cases Bắt Buộc (Unit + E2E — J1 đến J8)

### Nhóm A — Unit Tests (`tests/saigon-rules.test.js`, `tests/saigon-abuse.test.js`)

| Mã | Kịch bản kiểm thử | Kết quả kỳ vọng |
|---|---|---|
| **J3a** | `useFree` khi không có giấy (`free = []`) hoặc không ở khám (`jail = 0`) hoặc sai pha (`phase = 'end'`) | Luôn trả `{ ok: false }`, state giữ nguyên |
| **J3b** | Cầm **2 lá giấy bảo lãnh** (`['c', 'x']`) vào khám lần 1 → gọi `SG.useFree` | Trả `{ ok: true }`, `jail = 0`, `free` còn đúng `['c']` (1 lá), `decks.x` tăng +1 lá `free` ở đáy, gọi `useFree` lần 2 ngay lập tức → `{ ok: false }` |
| **J3c** | Vào khám lần 2 với 1 lá `['c']` còn lại → gọi `SG.useFree` | `jail = 0`, `free = []`, `decks.c` tăng +1 lá `free` ở đáy; `sound()` xác nhận tổng số lá 2 chồng bài không đổi |
| **J4a** | Ra khám bằng `useFree` hoặc `payJail` ở `phase = 'roll'`, sau đó tung ra **đôi** (`3 + 3`) | Được đi `6` ô **và được tung tiếp** (`again = true`, `phase = 'roll'`, `dbl = 1`) — khác với tung đôi để thoát khám! |
| **J4b** | Ra khám bằng `useFree` ở **lượt 3 trong khám (`jail = 3`)**, sau đó tung **trượt đôi** (`2 + 5`) | `cash` **không bị trừ 500đ**, đi đúng `7` ô, `phase = 'end'` |
| **J5a** | Tung đôi để thoát khám (`jail = 1/2/3`, ra `4 + 4`) | `jail = 0`, đi `8` ô, **không được tung thêm** (`again = false`, `phase = 'end'`) |
| **J5b** | Ở lượt 3 (`jail = 3`), không dùng giấy, tung trượt đôi (`1 + 4`) khi `cash = 200` (`< 500`) | Chuyển `phase = 'debt'`, chưa di chuyển; thế chấp/bán đủ `500đ` → `payDebt` tự trừ `500đ` và đi đúng `5` ô |
| **J7a** | Giao dịch đổi giấy bảo lãnh (1 lá, 2 lá, và gian lận đổi nhiều hơn số có) | Hợp lệ thì chuyển đúng lá sang đối thủ; đổi quá số có bị `badTrade` từ chối |
| **J7b** | Phá sản khi đang cầm 2 lá giấy bảo lãnh: (1) nợ người chơi → chuyển 2 lá cho chủ nợ; (2) nợ ngân hàng → trả đúng 1 lá về đáy `decks.c`, 1 lá về đáy `decks.x` | `sound()` xanh tuyệt đối, 0 lá thất lạc |

### Nhóm B — E2E Giao diện & Behavior trên Chrome (`tests/e2e/saigon-ui.spec.js`, `saigon-popup.spec.js`)

| Mã | Kịch bản E2E (test trên `1280×720` và `1366×768`, cả VI & EN) | Kiểm chứng tự động |
|---|---|---|
| **J1** | Vào lượt mình khi đang ở Khám Chí Hòa (`jail = 1`, có 1 giấy bảo lãnh + đủ 500đ + đủ bộ xây nhà) | `#sheet .jail` **visible**, hiển thị đủ 3 nút (`usefree`, `payjail`, `roll`), nút `usefree` hiện `(còn 1)` / `(1 left)`, `#bar` **không có** nút `roll`/`payjail`/`usefree` trùng lặp, không có nút nào bẻ dòng (`h <= 52px`) hay đè thẻ nhân vật |
| **J2** | Khi `#sheet .jail` đang mở, nhấn phím `Space` và `Enter` nhiều lần | Game **KHÔNG** tự tung xúc xắc, **KHÔNG** tự dùng giấy bảo lãnh, `G.P[0].jail` & `G.P[0].free` không đổi |
| **J4c** | Bấm `Dùng giấy bảo lãnh` trong `#sheet .jail` | `#sheet .jail` đóng lại, `G.P[0].jail === 0`, `G.P[0].free.length === 0`, `cash` không đổi, nút vàng `Tung xúc xắc` xuất hiện trên `#bar`; bấm tung → quân đi bình thường |
| **J4d** | Đang ở khám với `cash = 200` (`< 500`), có 1 ô đất trống | Trong `#sheet .jail`, nút `Nộp 500đ` bị khóa (`.off`), có nút mở nhanh `Nhà đất`; mở `Nhà đất` thế chấp lấy tiền → đóng lại thấy nút `Nộp 500đ` tự bật sáng, bấm được ngay |
| **J6** | Kiểm tra chống đi lướt qua trên toàn bộ 6 phiếu bắt buộc (`buy`, `auction`, `bus`, `fest`, `mort`, `jail`) | Khi bất kỳ phiếu nào đang mở ở `#sheet`, `#bar` không được hiện nút `roll` hay `end`, nhấn `Space` khi đang mở `jail` / `bus` / `fest` không làm nhảy lượt |
| **J8** | Audit hiển thị nút toàn bộ các pha (`roll`, `roll+jail`, `buy`, `auction`, `bus`, `any`, `fest`, `mort`, `debt`, `end`, `end+site`) trên `1280×720` & `1366×768` | 100% nút hành động nằm trọn trong viewport, không nút nào bị cắt/ẩn ngoài màn hình, không đè 4 thẻ nhân vật, khi `site`/`up` đang mở thì nút `Xong lượt` ở `#bar` không nhấp nháy tranh tiêu điểm |
