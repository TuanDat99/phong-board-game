---
name: board-game-engine
description: Sửa hoặc thêm luật, tính điểm, AI máy chơi trong engine.js của một game (Tàu Xuyên Âu, Thư Tình Hoàng Cung, Phố Geisha hoặc game mới). Dùng khi đổi luật, sửa lỗi luật, chỉnh độ khó máy, hay viết engine cho game mới.
---

# Sửa engine (luật + AI)

## Trước khi sửa
1. Đọc `docs/rules/<id>.md` (luật chuẩn + tên hàm). Chỉ mở phần `engine.js` liên quan: tìm theo tên hàm, đừng đọc cả file.
2. Chạy `npm test` để biết trạng thái gốc.

## Khuôn mẫu engine của dự án
```js
(function (g) {
  const X = g.X = {};                       // một biến toàn cục cho mỗi game
  function rnd(G) { /* mulberry32 trên G.seed */ }   // MỌI ngẫu nhiên đi qua đây
  X.newGame = function (opts) { const G = { seed, level, log: [], ev: [], phase: 'play', ... }; return G; };
  X.someAction = function (G, ...) {
    if (/* sai luật */) return { ok: false, msg: 'Lý do bằng tiếng Việt' };
    // đổi G, ghi diễn biến cho UI:
    G.ev.push({ t: 'draw', p, card });
    say(G, p, 'Nhật ký dễ hiểu');
    return { ok: true };
  };
  X.aiChoose = function (G, p) { /* easy | medium | hard */ };
})(typeof window !== 'undefined' ? window : globalThis);   // chạy được cả trên Node để test
```
Quy tắc:
- `G` là JSON thuần: không hàm, không Map/Set, không tham chiếu vòng.
- Không đụng DOM, không `Math.random()` (trừ seed ban đầu), không `Date`.
- Mỗi thay đổi người chơi nhìn thấy được phải có một sự kiện trong `G.ev`, UI dựa vào đó để diễn hoạt ảnh.
- Hành động sai luật trả `{ok:false,msg}` thay vì ném lỗi.
- AI không được đọc thông tin ẩn (bài người khác, chồng bài); `tests/fair.test.js` tráo bài ẩn để kiểm tra điều này. Mức `hard` thì chia lại ngẫu nhiên phần ẩn rồi mô phỏng (xem `cloneSim` của Thư Tình, `simState` của Geisha), nhớ xoá các "hiểu biết" không còn đúng trong thế giới giả định.

## Sau khi sửa
1. Thêm hoặc chỉnh test trong `tests/engines.test.js`: một test tình huống nhỏ dựng tay trạng thái `G` cho luật vừa sửa, cộng bất biến (tổng số lá không đổi, không có số âm).
2. `npm test` phải xanh. Nếu đổi sự kiện `G.ev` hoặc giao diện hành động thì chạy thêm `npm run test:e2e`.
3. Cập nhật `docs/rules/<id>.md` nếu luật đổi.

## Bẫy hay gặp
- Bỏ hay thêm một lần gọi `rnd(G)` làm đổi toàn bộ chuỗi ngẫu nhiên phía sau: test theo seed sẽ ra ván khác (bình thường, không phải lỗi).
- Tàu Xuyên Âu: `G.sub` = đang rút lá thứ hai; `G.phase === 'tunnel'` = đường hầm chờ trả thêm; `G.pend[p]` = người p đang chọn vé.
- Thư Tình: `G.know[p][q]` là lá p biết q đang cầm. Phải xoá khi q đổi bài hoặc bỏ bài.
