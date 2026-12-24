# Kế hoạch Cố vấn Thoát Nợ & Gợi ý Thế chấp / Bán nhà / Chuộc đất Tối ưu — SaiGonMonopoly

Tác giả thiết kế: Gemini · Người triển khai: Claude Code · Ngày: 23/12/2026.  
Tài liệu liên quan: `CLAUDE.md`, `docs/HANDOFF.md`, `docs/rules/saigon.md`, `docs/SAIGON-ANIMATION-PLAN.md`.

---

## 1. Mục tiêu trải nghiệm

Khi người chơi dẫm trúng ô đắt tiền của đối thủ (hoặc ô Thuế / lá bài trừ tiền) và bị **thiếu tiền mặt (`G.phase === 'debt'`)**, người chơi mới thường bối rối:
- Không biết nên **thế chấp lô nào** hay **bán nhà ở đâu** để vừa đủ trả nợ mà **ít thiệt hại nhất** (rất nhiều người lỡ bán nhà mất trắng 50% tiền xây trong khi vẫn còn đất lẻ thế chấp chỉ tốn 10% tiền chuộc, hoặc thế chấp nhầm lô đắt làm dư tiền vô ích).
- Khi đã qua giai đoạn khó khăn và rủng rỉnh tiền mặt trở lại, người chơi cũng dễ quên **lô đang thế chấp nào đáng chuộc lại nhất** (ví dụ lô đang khoá quyền xây nhà của cả bộ màu).

Mục tiêu: Xây dựng **Cố vấn Tài sản Sài Gòn** hoàn toàn công khai (không đọc bài ẩn hay xúc xắc), gợi ý phương án tối ưu kèm lý do ngắn gọn dễ hiểu, hỗ trợ **tự bấm theo dẫn đường** lẫn **bấm 1 chạm chạy tuần tự từng bước có hoạt ảnh**, tuyệt đối không ép người chơi.

---

## 2. Thuật toán Tối ưu (`games/saigon/ai.js`)

Tái dùng toàn bộ toán học công khai đã có trong `ai.js` & `engine.js` (`SG.PROB`, `SG.rent`, `SG.mortVal`, `SG.redeemCost`, `SG.hasSet`, `SG.sellPlan`, `SG.whyNotMortgage`, `SG.whyNotBuild`, `SG.sib`).

### 2.1 `SG.rescuePlan(G, p, need)` — Kế hoạch xoay tiền trả nợ tối ưu
**Nguyên tắc vàng của Monopoly chuẩn quốc tế** (mô phỏng trên bản sao `S = JSON.parse(JSON.stringify(G))` qua đúng các hàm `SG.mortgage` / `SG.sell` để đảm bảo **100% hợp lệ về luật bán đều và kho 32 nhà**):

1. **Tầng 1 — Thế chấp Đất lẻ ít giá trị (ưu tiên số 1, không mất 50% tiền xây!)**:
   - Tập ứng viên: đất `k === 'ut'` lẻ, đất phố `k === 'st'` chưa đủ bộ, chưa có nhà và không vi phạm `whyNotMortgage`.
   - **Điểm tổn thất khi thế chấp lô `i`**:
     ```js
     // tiền thuê kỳ vọng mất đi + thưởng chặn bộ đối thủ (nếu đối thủ đang có n-1 mảnh của cụm đó) + thưởng giữ cặp
     loss(i) = SG.rent(S, i, 7) * SG.PROB[i] * 400
             + (blocksOpponent(S, p, i) ? 350 : 0)
             + (myCountInGroup > 1 ? 450 : 0)
             + (T[i].k === 'rr' ? 600 : 0);
     ```
   - **Chọn tổ hợp vừa khít (chống thế chấp dư oan)**:
     - Nếu chỉ cần dùng đất ở Tầng 1–2 là đủ `short = need - S.P[p].cash`, dùng tìm tổ hợp nhỏ (DP theo đơn vị `50đ` hoặc branch-and-bound trên tối đa 12 lô đất lẻ, chạy `< 0.3ms`) tối thiểu hoá:
       `score = tổng loss(i) + 0.15 * (tổng gain - short)`
     - *Ví dụ*: thiếu `700đ`, có *Điện Lực* (`+750đ`) và *Lê Lợi* (`+1.500đ`) → tự chọn **Điện Lực (+750đ)** thay vì thế chấp oan *Lê Lợi*.
2. **Tầng 2 — Thế chấp Bến xe / Bến tàu (1–4 bến) & Đất lẻ chặn bộ**:
   - Chỉ đụng tới khi Tầng 1 chưa đủ. Lưu ý luật chuẩn: bến đang thế chấp vẫn giữ số đếm bến cho các bến còn lại, nên ưu tiên thế chấp bến có `SG.PROB[i]` thấp nhất trước.
3. **Tầng 3 — Hạ nhà ở nấc có ROI thấp nhất (từ Biệt thự / nhà thứ 4 xuống 3 nhà)**:
   - Mốc **3 nhà phố** có hiệu suất sinh lời / tiền xây cao nhất trong Monopoly.
   - Chỉ bán các bước hợp lệ theo `SG.sellPlan(S, p, i)` (luật bán đều!).
   - Chấm điểm tổn thất mỗi đồng thu về:
     `dmg = ((rentSauKhiGiữ - rentSauKhiBán) * PROB[i]) / tiềnThuĐược`
   - **Cảnh báo kho nhà (`sellPlan.whole`)**: nếu hạ Biệt thự mà kho ngân hàng không đủ 4 nhà khiến `sellPlan` phải hạ toàn bộ cụm (`whole === true`), cộng thêm hệ số phạt cực nặng (`×4`) để tránh gợi ý cú bấm làm sụp cả bộ nhà trừ khi bất khả kháng.
4. **Tầng 4 — Thế chấp đất trống trong Đủ bộ màu (chưa xây nhà)**:
   - Thế chấp 1 ô trong bộ khoá quyền xây cả bộ nhưng các ô kia vẫn thu `×2`. Chọn ô có `rent × PROB` thấp nhất trong bộ (ưu tiên giữ bộ màu mạnh: Cam > Đỏ > Vàng > Hồng > Lục/Xanh Coban > Nâu).
5. **Tầng 5 — Bán tiếp nhà từ 3 → 0 (hy sinh bộ yếu trước, giữ lại ít nhất 1 bộ chủ lực)**:
   - Bán đều từng căn ở bộ có `POWER[g]` thấp nhất trước cho tới khi `S.P[p].cash >= need` hoặc cạn tài sản.

**Cấu trúc trả về (JSON thuần, không sửa `G`)**:
```js
{
  ok: true,                  // false nếu bán & thế chấp hết vẫn thiếu (chỉ còn Giao dịch hoặc Phá sản)
  need: 3200,
  short: 1450,               // need - G.P[p].cash (<= 0 thì steps = [])
  totalGain: 1500,
  leftCash: 50,              // tiền mặt còn lại sau khi trả nợ xong
  steps: [
    { act: 'mortgage', i: 12, gain: 750, tag: 'loose' },
    { act: 'sell',     i: 26, gain: 750, tag: 'trim4' }
  ],
  summary: 'loose_first' | 'keep_3h' | 'keep_core' | 'short_all' // mã ngắn để UI hiển thị lý do bọc tr()
}
```

### 2.2 `SG.bestRedeem(G, p)` — Gợi ý lô đáng chuộc lại nhất (khi KHÔNG nợ)
Khi `G.cur === p && /^(roll|end)$/.test(G.phase)` và người chơi đang có đất thế chấp + tiền mặt dư ít nhất `reserve` (giữ an toàn sau chuộc `>= 1.000đ` hoặc đủ chuộc ô khoá bộ):
- Xếp hạng các ô `V.mort[i]` mà `cash >= redeemCost(i)`:
  1. **Ưu tiên 1 (`unlock_set`)**: ô duy nhất (hoặc một trong các ô) đang khoá quyền xây nhà của **1 bộ màu đủ bộ** → chuộc xong xây được nhà ngay!
  2. **Ưu tiên 2 (`set_x2`)**: ô thuộc **đủ bộ màu** (chuộc xong thu ngay thuê `×2`).
  3. **Ưu tiên 3 (`high_roi`)**: ô có tỉ số `(SG.rent(G, i, 7) * SG.PROB[i]) / SG.redeemCost(i)` cao nhất (thường là Bến khi đã có 3–4 bến, hoặc phố Cam/Đỏ).
- Trả về `{ i, cost, reason: 'unlock_set' | 'set_x2' | 'high_roi' }` hoặc `null`.

---

## 3. Thiết kế Giao diện trong Bảng Nhà Đất (`games/saigon/panels.js`, `style.css`, `en.js`)

### 3.1 Thanh Tiến Độ Nợ (`.debt` trong `P.assets`)
Nâng cấp thanh `.debt` hiện có thêm **thanh lấp đầy tiến độ (`.debt-bar`)** ngay dưới dòng chữ:
- Chiều rộng thanh = `Math.min(1, X.cash / d.amt)`.
- Màu chuyển mượt theo trạng thái: đỏ son (`< 50%`) → vàng đồng (`50–99%`) → xanh lá ngọc (`100%`, kèm `.debt.ok`).
- Hiển thị rõ 2 đầu: `Đang có 1.750đ` · `Cần 3.200đ` (còn thiếu `1.450đ`).

### 3.2 Khối Cố Vấn Thoát Nợ (`.adv` — chỉ hiện khi `d && short > 0`)
Đặt gọn ngay dưới `.debt`, phong cách **giấy sổ tay Sài Gòn 1970 viền đồng mỏng** (`#fff9e8`, viền `1.5px solid var(--brass)`):
- **Trường hợp `plan.ok === true`**:
  - Dòng đầu: icon đèn dầu / dấu sao vàng + **`Gợi ý giữ thế mạnh`** + tổng tiền thu (`+1.500đ · dư 50đ sau khi trả`).
  - Dòng giải thích 1 câu ngắn theo `plan.summary`:
    - `loose_first`: *"Thế chấp đất lẻ trước để giữ nguyên nhà phố (chuộc lại chỉ tốn 10%, bán nhà mất 50%)."*
    - `keep_3h`: *"Hạ bớt nhà từ nấc cao, giữ mốc 3 nhà sinh lời tốt nhất."*
    - `keep_core`: *"Giữ lại bộ màu chủ lực để còn cửa lật ngược thế cờ."*
  - **Chuỗi chip bước tối ưu (`.adv-steps`)**: mỗi chip có thuộc tính `data-i` (rê chuột lên hiện luôn Sổ Đỏ `#tip` + sáng ô trên bàn 3D!) hiển thị số thứ tự, hành động và tiền thu:
    - Ví dụ: `[1] Thế chấp Điện Lực (+750đ)` → `[2] Bán 1 nhà Gia Long (+750đ)`.
  - **Nút 1 chạm bên phải**: **`Làm theo gợi ý`** (`data-do="apply-plan"`, kiểu `.cbtn.xs.go`).
- **Trường hợp `plan.ok === false`**:
  - Hiện gọn lời khuyên: *"Thế chấp và bán hết nhà vẫn thiếu thêm X đ — thử **Giao dịch** bán bớt đất cho người khác trước khi Phá sản."* và gắn vòng sáng `.hot` vào nút **`Giao dịch`**.

### 3.3 Dẫn đường trực tiếp trên từng dòng tài sản (`.ag li`)
- Nếu ô `i` là **bước tiếp theo (`steps[0]`)** trong `plan.steps`:
  - Gắn lớp `.rec-next` cho dòng `<li>` (nền vàng kem nổi nhẹ, viền trái đồng vàng `3px`) và nhãn nhỏ **`Gợi ý #1`**.
  - Nút hành động tương ứng (`Thế chấp` hoặc `− Nhà`) gắn lớp `.rec` (viền vàng thở nhẹ).
  - Trong danh sách `groups`, tự đẩy nhóm có chứa `steps[0]` lên đầu để người chơi nhìn thấy ngay không phải cuộn tìm!
- Các bước tiếp theo (`#2`, `#3`…) chỉ gắn nhãn nhỏ tinh tế `Gợi ý #2` để không rối mắt.
- **Khi KHÔNG nợ** (`!d && bestRedeem`): gắn 1 nhãn nhỏ xanh lá **`Nên chuộc`** lên đúng ô `bestRedeem.i` (kèm tooltip giải thích ngắn *Mở khóa xây nhà* / *Thuê ×2*).

---

## 4. Thiết kế Animation Hợp Lý & Tự Nhiên (`games/saigon/ui.js`, `style.css`)

1. **Nhịp mở bảng Nhà đất khi rơi vào nợ (`case 'debt'`)**:
   - Không bật bảng chát chúa ngay 0ms: sau `alarm()` + `face(p, false, true)` + tiếng `deny`, giữ nhịp `380ms` (`rest(380)`) để người chơi kịp nhìn thấy mình vừa mất bao nhiêu tiền ở ô nào rồi mới mở bảng `Nhà đất` (trượt êm `220ms`).
2. **Mỗi lần tự bấm Thế chấp / Bán nhà (trong lúc nợ)**:
   - Giữ `.md.stay` (không nháy/nhảy lại toàn bộ hộp thoại).
   - Thanh tiến độ `.debt-bar i` trượt mượt bằng CSS `transition: transform .32s cubic-bezier(.22,.8,.36,1)` kèm tiếng `gain` nhẹ.
   - Khi vừa cán mốc **đủ tiền trả (`short <= 0`)**:
     - Thanh `.debt` chuyển sang xanh lá `.ok`, phát `C.sfx('note', 5)`, và nút **`Trả nợ`** nảy nhẹ (`scale 1 → 1.12 → 1`, `320ms`) + chạy vòng hào quang vàng `.hot` mời bấm chốt!
3. **Animation nút 1 chạm `Làm theo gợi ý` (`applyPlan`)**:
   - **Chạy tuần tự từng bước có nhịp (`260ms`/bước, bỏ chờ khi `calm()`)** — KHÔNG xoá 1 phát gây khó hiểu:
     - Khoá tạm nút `Làm theo gợi ý` (tránh bấm đúp) và kiểm tra `tk === epoch` ở mỗi bước.
     - Bước `k`: tô xanh dấu `✓` trên chip `[k]` → gọi đúng `SG.mortgage(G, 0, step.i)` hoặc `SG.sell(G, 0, step.i)` → diễn gọn dấu thế chấp / hạ nhà + tiền bay + thanh tiến độ nợ đầy dần lên.
     - Kết thúc chuỗi bước: **DỪNG LẠI** (không tự bấm `Trả nợ` hộ!) và bật sáng nút **`Trả nợ`** để người chơi thấy rõ số tiền còn dư và tự tay bấm chốt.
4. **Rê chuột xem Sổ Đỏ ngay từ chip gợi ý**:
   - Mở rộng listener `pointerover` trên `#ov` trong `ui.js` (đang bắt `.trade .lotc[data-i]`): bắt thêm `.adv-steps [data-i]` → rê chuột lên chip gợi ý nào là hiện ngay Sổ Đỏ của ô đó bên cạnh và làm sáng đúng ô trên bàn!

---

## 5. Phạm vi file & Checklist kiểm thử cho Claude Code

| File | Việc cần làm |
|---|---|
| `games/saigon/ai.js` | Viết `SG.rescuePlan(G, p, need)` (5 tầng ưu tiên + chọn tổ hợp đất lẻ ít dư nhất, mô phỏng trên bản sao qua engine) và `SG.bestRedeem(G, p)`. |
| `games/saigon/panels.js` | Thêm thanh tiến độ `.debt-bar`, khối `.adv` + chip bước `.adv-steps`, nút `apply-plan`, nhãn `Gợi ý #1` / `Nên chuộc`, sắp nhóm chứa `steps[0]` lên đầu khi đang nợ. |
| `games/saigon/ui.js` | Xử lý action `apply-plan` (chạy tuần tự có `epoch`, không tự trả nợ), gắn `pointerover` cho `.adv-steps [data-i]` hiện Sổ Đỏ, giữ `.stay` khi cập nhật bảng nợ và kích hoạt nảy nút `Trả nợ` lúc vừa đủ tiền. |
| `games/saigon/style.css` | CSS cho `.debt-bar`, `.adv`, `.adv-steps`, `.rec-next`, `.rec` (tôn trọng `prefers-reduced-motion`). |
| `games/saigon/en.js` | Dịch toàn bộ chuỗi mới bọc `tr(...)` sang tiếng Anh. |
| `tests/saigon-rules.test.js` (hoặc `saigon-edge.test.js`) | Thêm unit test cho `SG.rescuePlan`: (1) thiếu 700đ ưu tiên thế chấp đất lẻ vừa khít thay vì bán nhà; (2) buộc bán nhà thì hạ nấc 4/5 giữ mốc 3 nhà & đúng luật bán đều; (3) bán hết vẫn thiếu thì `ok: false`; (4) chạy toàn bộ `steps` lên `G` thật luôn hợp lệ 100% và cho `G.P[p].cash >= need`. |
| `tests/e2e/saigon.spec.js` | Thêm 1 ca E2E: ép người chơi vào thế nợ `G.phase = 'debt'`, kiểm tra hiện khối `.adv`, rê chuột lên chip gợi ý hiện Sổ Đỏ, bấm `Làm theo gợi ý` → thanh nợ thành `.ok` và nút `Trả nợ` bật bấm được, bấm `Trả nợ` xong ván chạy tiếp bình thường. |
