# Kế Hoạch Sửa Lỗi Kẹt Kéo Chuột Trái/Phải Trên Chrome macOS (MacBook)

Ngày lập: 24/12/2026 (Phân tích & thiết kế: Gemini · Triển khai: Claude Code).
File trọng tâm: `games/saigon/board3d.js` (dòng ~1678–1760) và bổ sung test E2E tại `tests/e2e/saigon.spec.js`.

---

## 1. Triệu chứng & Nguyên nhân gốc

**Triệu chứng người dùng gặp trên Chrome MacBook:**
Khi giữ chuột trái để xoay hoặc chuột phải (hoặc chạm 2 ngón / `Control + click`) để rê bàn cờ 3D rồi thả tay ra, bàn cờ vẫn **dính chặt theo con trỏ chuột** (tiếp tục xoay/rê bàn dù đã thả tay), bắt buộc phải **bấm thêm một lần nữa** mới thoát khỏi trạng thái kéo/rê.

**4 nguyên nhân kỹ thuật trong `games/saigon/board3d.js` (dòng 1678–1755):**

1. **Chrome trên macOS bắn `contextmenu` ở thời điểm `pointerdown` và thường nuốt mất `pointerup`:**
   - Trên Windows, `contextmenu` chỉ bắn lúc nhả chuột (`pointerup`) nên `up()` luôn chạy và xóa `ptr[e.pointerId]`.
   - Trên macOS (Chrome + Trackpad 2 ngón / Magic Mouse / `Ctrl + click`), hệ điều hành bắn `contextmenu` ngay khi nhấn xuống; khi thả tay ra (hoặc bấm chồng 2 nút chuột trái–phải, hoặc kéo ra ngoài cửa sổ), Chrome macOS hay **không bắn `pointerup` về canvas**.
   - Kết quả: `ptr[e.pointerId]` **kẹt vĩnh viễn trong `ptr`** cho tới khi người dùng bấm lại phát nữa!
2. **`pointermove` không hề kiểm tra `e.buttons === 0` đối với chuột (`pointerType === 'mouse'`):**
   - Hiện tại `pointermove` chỉ kiểm tra `const o = ptr[e.pointerId]; if (!o) ...`.
   - Khi macOS nuốt `pointerup`, các sự kiện `pointermove` kế tiếp có **`e.buttons === 0`** (không còn nút chuột nào đang giữ!), nhưng vì `o` vẫn tồn tại trong `ptr` nên code vẫn chạy `goal.az -= dx * 0.006` → bàn cờ cứ xoay theo chuột mãi!
3. **Thiếu các cửa thoát bắt buộc (`lostpointercapture`, `window.pointerup`, `window.blur`, `visibilitychange`):**
   - `board3d.js` gọi `W.setPointerCapture(e.pointerId)` ở `pointerdown`, nhưng **không nghe `lostpointercapture`** trên `W`, cũng **không nghe `pointerup` / `blur` trên `window`**, và `up()` không gọi `W.releasePointerCapture(e.pointerId)`.
   - Chỉ cần một thao tác hệ thống macOS (Mission Control, thông báo, chuyển cửa sổ, bật menu chuột phải) cắt capture là `ptr` kẹt cứng, con trỏ chuột cũng kẹt ở `'move'`.
4. **Không khóa chế độ kéo theo nút nhấn ban đầu (`orbit` vs `pan`) & chưa lọc nút phụ:**
   - Khi nhấn chuột trái (0) rồi lỡ chạm chuột phải (2) hoặc ngược lại (`e.buttons === 3`), `e.buttons & 2` nhảy đột ngột giữa xoay (`orbit`) và rê (`pan`) mà không reset mốc, hoặc khi nhả bớt 1 nút trong tổ hợp trái+phải thì không thoát sạch trạng thái.
   - `Control + chuột trái` trên macOS tương đương chuột phải (`e.ctrlKey && e.button === 0`), nhưng `e.buttons` lại là `1` (không phải `2`), làm `contextmenu` kích hoạt mà logic lại tưởng là kéo chuột trái.

---

## 2. Thiết kế bản sửa triệt để (`games/saigon/board3d.js`)

### 2.1 Quản lý trạng thái kéo rõ ràng & hàm `endDrag(id, cancel)`
Thay cho `ptr[id] = [x, y]` đơn giản, lưu cấu trúc rõ hơn:
```js
// mỗi con trỏ đang giữ: { x, y, btn, mode: 'orbit' | 'pan' }
const ptr = {};
```
- **Trong `pointerdown`:**
  - Nếu `e.pointerType === 'mouse'`:
    - Chỉ nhận nút trái (`0`), giữa (`1`), hoặc phải (`2`) — bỏ qua nút Back/Forward (`3`, `4`).
    - Nếu người dùng nhấn thêm nút khi `ptr[e.pointerId]` đã tồn tại (chord trái+phải): không ghi đè mất trạng thái cũ mà xử lý nhất quán (hoặc chuyển sang `pan` nếu giữ thêm nút phải).
    - Xác định `mode`:
      - **`pan`** nếu `e.button === 2` (chuột phải), `e.button === 1` (chuột giữa), hoặc `e.button === 0 && (e.shiftKey || e.ctrlKey)` (**tặng thêm cách rê bàn siêu tiện cho MacBook Trackpad: giữ `Shift` + kéo 1 ngón, hoặc `Ctrl` + kéo**!).
      - **`orbit`** nếu `e.button === 0` (chuột trái thường).
    - Nếu `e.button === 2` (hoặc `e.ctrlKey && e.button === 0`), gọi `e.preventDefault()` ngay từ `pointerdown` và cập nhật `right = performance.now()` để ngăn macOS mở menu chuột phải ngay từ lúc nhấn.
- **Tạo hàm dọn sạch dùng chung `dropPtr(id, save)`:**
  ```js
  function dropPtr(id, save) {
    if (!(id in ptr)) return false;
    delete ptr[id];
    try {
      if (W.hasPointerCapture && W.hasPointerCapture(id)) W.releasePointerCapture(id);
    } catch (x) { /* bỏ qua */ }
    if (!Object.keys(ptr).length) {
      W.style.cursor = over >= 0 ? 'pointer' : 'grab';
      pinch = 0;
      if (save && drag >= 6) remember();
    }
    return true;
  }
  function clearAllPtr() {
    Object.keys(ptr).forEach(function (id) { dropPtr(+id, false); });
    drag = 0;
    pinch = 0;
  }
  ```

### 2.2 Chốt chặn "Không bao giờ kẹt" trong `pointermove` (Fix cốt lõi cho Chrome macOS!)
Ngay đầu `pointermove`, **trước mọi tính toán xoay/rê**:
```js
if (o && e.pointerType === 'mouse' && e.buttons === 0) {
  // Chrome macOS đã thả chuột (hoặc nuốt pointerup sau contextmenu): thoát kéo ngay lập tức!
  dropPtr(e.pointerId, true);
  hover(tileAt(e));
  return;
}
```
Và khi đang kéo chuột (`ids.length === 1`):
- Dùng `const isPan = o.mode === 'pan' || (e.pointerType === 'mouse' && !!(e.buttons & 2));`
- **Bảo vệ đổi nút giữa chừng (chord trái + phải):** nếu đang giữ cả hai nút (`e.buttons === 3`) rồi nhả bớt 1 nút, không nhảy giật bàn; nếu nhả hết (`e.buttons === 0`) thì thoát ngay!

### 2.3 Nghe đủ mọi sự kiện mất chuột / mất cửa sổ & dọn sạch trong `B.destroy()`
Gắn thêm 4 listener an toàn (và nhớ gỡ hết trong `B.destroy()` để không rò rỉ bộ nhớ!):
1. `W.addEventListener('lostpointercapture', function (e) { dropPtr(e.pointerId, true); });`
2. `window.addEventListener('pointerup', upWin);` — nếu `e.target !== W` mà `e.pointerId in ptr` thì vẫn gọi `dropPtr(e.pointerId, true)`!
3. `window.addEventListener('blur', clearAllPtr);` — chuyển app / Mission Control / mở hộp thoại hệ thống thì thoát kéo sạch sẽ.
4. Trong `vis` (`visibilitychange`): khi `document.hidden` cũng gọi `clearAllPtr()`.
5. **`contextmenu` trên `document`:** giữ chặn menu khi `e.target === W || performance.now() - right < 500`, đồng thời **nếu `e.target === W` và không có nút nào đang giữ (`!Object.keys(ptr).length`)** thì đảm bảo `W.style.cursor` không bị kẹt.

### 2.4 Cải thiện trải nghiệm Trackpad MacBook (Bonus nhẹ, 0 ảnh hưởng Windows)
- Hỗ trợ **`Shift + kéo chuột trái`** (và **chuột giữa**) để **rê bàn (`pan`)** — cực tiện cho người dùng MacBook Trackpad không thích vừa nhấn 2 ngón vừa kéo.
- Cập nhật 1 dòng ghi chú ngắn trong `guide.js` & `en.js` (trang *Thao tác trên màn hình*): nhắc thêm *"hoặc giữ phím Shift + kéo chuột trái để rê bàn (tiện trên MacBook)"*.

---

## 3. Kiểm thử hồi quy (E2E trong `tests/e2e/saigon.spec.js`)

Thêm vào bài test `D8: chuột trái xoay góc nhìn, chuột phải rê bàn` các kịch bản mô phỏng chính xác lỗi Chrome macOS:
1. **Giả lập macOS nuốt `pointerup` sau chuột phải:** bắn `pointerdown` (`button: 2, buttons: 2`) → `contextmenu` → `pointermove` (`buttons: 2`, kéo rê bàn) → **KHÔNG bắn `pointerup`**, mà bắn thẳng `pointermove` tiếp theo với **`buttons: 0`** → kiểm tra góc quay (`az`, `pol`) và tâm bàn (`x`, `z`) **KHÔNG ĐỔI THÊM** (thoát kéo ngay lập tức, không cần bấm thêm lần nữa!) và `cursor !== 'move'`.
2. **Giả lập macOS nuốt `pointerup` sau chuột trái / mất cửa sổ (`blur` / `lostpointercapture`):** kéo chuột trái → bắn `window.dispatchEvent(new Event('blur'))` → di chuyển chuột với `buttons: 0` → bàn **đứng yên hoàn toàn**.
3. **Giả lập tổ hợp bấm chồng trái + phải (`buttons: 3`) rồi thả:** không gây lỗi Console, không kẹt chế độ kéo, và bấm chuột phải không mở hộp ô đất.
4. **Kiểm tra `Shift + kéo chuột trái`:** bàn dịch chuyển (`pan`) trơn tru và thả ra thoát ngay.
