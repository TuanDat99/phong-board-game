# Bàn giao: Gemini viết code, Claude Code review và test

Cập nhật: 23/12/2026, 16:55. Đọc file này trước, rồi `CLAUDE.md` ở gốc (kiến trúc, bẫy đã gặp) và `docs/rules/<game>.md` khi đụng tới luật.

## 1. Cách làm việc

| Việc | Ai |
|---|---|
| Thiết kế và viết code | Gemini |
| Review, chạy test, viết thêm test, ghi lỗi vào mục 6 | Claude Code |
| Quyết định thiết kế còn phân vân, cho phép đẩy lên GitHub | Chủ dự án |

- Làm xong một phần thì ghi một dòng vào **mục 5** (sửa file nào, để làm gì) rồi báo chủ dự án. Claude Code review đúng phần đó và ghi kết quả vào **mục 6**.
- **Đẩy lên nhánh `main` là trang web công khai tự cập nhật sau khoảng một phút.** Chỉ commit và push khi chủ dự án bảo.
- Hai bên dùng chung một thư mục: khi commit thì thêm từng file theo tên, đừng `git add -A`.

## 2. Đang ở đâu

Bản trên web là commit `b86ded4`. Trong thư mục còn hai phần **chưa commit**, đã chạy chung với nhau và đạt hết test:

**Phần của Claude Code** (xong, chờ chủ dự án cho đẩy)
- `games/saigon/engine.js`: sửa lỗi lô đất thế chấp đi vòng rồi quay lại thì bị thu tiền chuộc hai lần (`askMort`). Bản trên web vẫn còn lỗi này.
- `games/saigon/ui.js`, `flat.js`, `board3d.js`, `style.css`: rê chuột lên mảnh đất trong khay của thẻ nhân vật, hoặc lên thẻ đất trong hộp Giao dịch, thì hiện Sổ Đỏ; ô tương ứng sáng trên bàn (mục 7.5 của kế hoạch).
- `tests/saigon-shadow.js`, `saigon-soak.js`, `saigon-edge.test.js`, `tests/e2e/monkey.spec.js`: bộ thử ngẫu nhiên. `tests/saigon-money.test.js`: bảng tiền. Kèm theo: `tests/saigon-{rules,sim,matrix,abuse,trade}.test.js`, `tests/e2e/saigon.spec.js`, `package.json`, `CLAUDE.md`, `docs/rules/saigon.md`.

**Phần của Gemini**: trang chủ và cảnh Gia Định 19xx của SaiGonMonopoly, xem mục 5.

## 3. Việc tiếp theo cho Gemini

### 3.1 Tiền và xúc xắc đúng Monopoly gốc — LÀM TRƯỚC
Chủ dự án chốt 23/12: chỉ dùng **hai xúc xắc**, theo luật Monopoly và cờ tỉ phú Việt Nam, tiền đúng một hệ số (gốc × 10), tránh dư tiền làm nhà mọc tràn lan.

Bảng giá 40 ô, tiền thuê, thuế, thế chấp, chuộc **đã đúng hết, đừng sửa số nào**. Nhà mọc nhanh là do mặc định đang bật Luật Xe Lam (chia sẵn đất, ba xúc xắc). Bốn máy mức Trung bình, 600 ván mỗi dòng:

| Cài đặt | Nhà đầu tiên | Số cấp nhà cả bàn, vòng 10 | Phá sản đầu | Ván dài (giữa) |
|---|---|---|---|---|
| Tới Cùng hiện tại | vòng 4 | 14 | vòng 15 | 28 vòng |
| **Tới Cùng sau khi sửa** | vòng 9 | 5 | vòng 22 | 38 vòng |
| **Nhanh sau khi sửa** (vẫn chia 2 ô; đo khi chưa chặn ở vòng 45) | vòng 6 | 9 | vòng 21 | 38 vòng |

**a) Mặc định hai xúc xắc**
- `engine.js`, `SG.newGame`: `speed` chỉ bật khi được truyền vào (`!!o.speed`). Thêm luật `G.rule.deal` = `o.deal` nếu có truyền, không thì `mode === 'fast'`. Đoạn chia 2 ô đang nằm trong `if (speed)`, đổi thành `if (deal)`. Vẫn trừ đúng giá mua: đây là luật "chơi hẹn giờ" của bản gốc.
- `ui.js`, `toLobby()`: bỏ công tắc `speed` (Luật Xe Lam), dòng `set('speed', …)` trong `onChange` và `speed: v.speed` trong `onStart`. Chỗ gọi `SG.newGame` bỏ `speed: opt.speed`.
- **Bẫy**: lựa chọn cũ đã lưu trong trình duyệt (`sg-opt`) còn `speed: true`. Phải bỏ qua giá trị này, nếu không máy chủ dự án vẫn ra ba viên.
- Ghi chú của nhịp Nhanh: "Chia sẵn 2 đất, dừng ở vòng 45".
- `guide.js` và `en.js`: bỏ trang "Xúc xắc Xe Lam" (`sg4`) và dòng "Luật Xe Lam" ở trang Chuẩn bị; dòng Nhanh ghi thêm "chia sẵn 2 ô, đã trừ tiền mua".
- Giữ nguyên phần luật viên thứ ba trong engine và hai bàn: test đang phủ, sau này muốn bật lại thì có sẵn.

**b) Hai lá Xổ Số đang là của bộ thẻ trước 2008**, trong khi 30 lá kia và hai ô thuế theo bộ từ 2008 (`data.js`, sửa cả chữ, `en.js`, và VH-03, VH-15 trong kế hoạch):

| Lá | Đang là | Sửa thành |
|---|---|---|
| Đêm cải lương ở Nhà hát Lớn | thu mỗi người 500đ | ngân hàng trả 1.000đ: `['get', 1000]` |
| Đóng học phí cho con | nộp 1.500đ | nộp 500đ: `['pay', 500]` |

**c) Tiền giấy bay ra chưa đúng số tiền** (`A.NOTES` trong `art.js`): trả 20đ mà bay ra tờ 100đ, trả 250đ chỉ bay ra tờ 200đ. Dùng đúng bảy mệnh giá gốc × 10: 5.000, 1.000, 500, 200, 100, 50, 10. `fx.js` đang lấy `A.NOTES[i % 7]` nên giữ đủ bảy tờ.

**d) Không làm**: không tăng vốn lên 25.000đ. Luật giấy của viên thứ ba có phát thêm 10.000đ, nhưng đo thử thì vòng 10 đã có 34 cấp nhà. Hũ Thảo Cầm Viên và "dừng đúng Bến Thành nhận 4.000đ" cứ để tắt sẵn. Lễ Hội giữ như cũ: đo thấy không làm nhà mọc nhanh hơn.

**Xong khi**: ba test S27 trong `tests/saigon-money.test.js` chuyển từ `not ok … # TODO` sang `ok`, và `npm test` không có `fail`. Claude Code đã làm thử theo đúng bản này trên một bản sao: engine, thẻ và tiền giấy qua hết test. Phần màn bắt đầu và hướng dẫn chưa thử.

### 3.2 Việc khác
- **Máy chơi giống người hơn**: chủ dự án có hỏi, **chưa chốt làm**. Ba chỗ yếu: mỗi tình huống chỉ có khoảng hai câu thoại (`SG.TALK` trong `data.js`), máy không nhớ ai vừa thu tiền mình, chưa phản ứng theo nước đi của người chơi. Máy chỉ được dùng thông tin công khai.

## 4. Chỗ code khác kế hoạch SaiGonMonopoly

**Chủ dự án đã quyết, đừng đổi lại**
- Bàn không có chân. Mặc định không giới hạn vòng. Chỉ hai xúc xắc, vốn 15.000đ.
- Các nút máy quay gom vào một nút Cài đặt (bánh răng) trên thanh đầu.
- Máy đi chậm lại (`easy()` và `thinkMs()` trong `ui.js`).
- Kết quả xúc xắc hiện trên biển số nhà tráng men, số chạy kiểu lồng cầu (`plate()` trong `ui.js`).
- Không có mảng bóng đen: test D8 khoá các con số độ đậm.

**Cần Gemini xem lại con số trong kế hoạch**

| Kế hoạch ghi | Thực tế | Lý do |
|---|---|---|
| Tối đa 42.000 tam giác | Khoảng 95.000 khi bật phố mở rộng, 64.000 khi tắt | Khu phố dày theo tranh bìa. Đo trên máy chủ dự án vẫn 60 khung hình/giây. Test chặn ở 105.000 tam giác và 52 lượt vẽ |
| Góc nhìn mặc định 25°/42° | Khoảng 14°/50° (`STD` trong `board3d.js`) | Theo góc chụp của tranh bìa |
| Vùng đổ bóng ±7,8 | Ngang ±10,4 | ±7,8 cắt mất bóng ở mép bàn |
| `shadow.radius` làm mềm bóng | Không có tác dụng | Kiểu bóng PCFSoft bỏ qua số này |
| Bộ bài tên "Vận Hội" hoặc "Xổ Số Kiến Thiết" | Dùng "Xổ Số Kiến Thiết" | Cần một tên duy nhất |
| Công tắc "Tài lẻ nhân vật" | Chưa làm | Kế hoạch còn để ngỏ |

## 5. Gemini ghi việc đã làm (mới nhất ở trên)

- **23/12, 16:47 — SaiGonMonopoly 19xx · Gia Định (Nano Banana + 3D Landmarks/Layers/Perf/Static Sailing Junks)**:
  - Tạo bằng Nano Banana & cài trực tiếp vào `assets/art/` (+ `tools/embed-art.js`, `assets/art/sg-local.js`, `docs/CREDITS.md`, `tests/e2e/saigon.spec.js` D4 = 53 ảnh): 6 huy hiệu men sứ viền đồng (`sg-crest0..5.jpg`), mặt bàn gỗ gụ khảm đồng (`sg-desk-wood.jpg`), nền địa hình phố cổ lát đá & sân gạch Gia Định 19xx (`sg-city-19xx.jpg`).
  - `games/saigon/art.js`, `board3d.js`, `flat.js`, `ui.js`, `style.css`: gắn 6 huy hiệu `sg-crest0..5.jpg` đồng bộ trên cột biển hiệu 3D, ô bàn phẳng 2D và góc chân dung 4 thẻ nhân vật.
  - `games/saigon/models3d.js`, `town3d.js`, `city3d.js`, `board3d.js`:
    - Bỏ sạch yếu tố hiện đại (chung cư bê tông, tàu vỏ sắt, cần cẩu công nghiệp, tàu buýt sông); thay bằng **6 địa danh nổi tiếng Sài Gòn – Gia Định 19xx** đặt đúng vùng nhìn thấy quanh bàn gỗ (**Lăng Ông Bà Chiểu**, **Nhà Thờ Tân Định màu hồng 1876**, **Nhà Hát Lớn Sài Gòn 1898**, **Dinh Norodom 1873**, **Hội Quán Chợ Lớn mái chồng diêm**, **Bến Nhà Rồng 1863** + **Cầu Mống 1894**), dinh thự Pháp cổ trong bàn & **thuyền buồm cánh dơi gỗ cổ 19xx**.
    - Tắt hoàn toàn animation thuyền trên sông nền ngoài theo phản hồi chủ dự án (gộp 3 thuyền buồm cánh dơi + 2 ghe tam bản tĩnh giãn cách thoáng khỏi 2 cầu tàu vào thẳng `R.geo` — hết đè nhau/lún cầu tàu, giảm xuống còn **49 draw calls**), giữ animation tập trung gọn bên trong bàn chơi.
    - Sửa triệt để lỗi layer/z-fighting bằng thang `y` + `polygonOffset`, nâng bờ kè đá (`0.09`), lọc bóng tiếp xúc không lem ra sông, nhích Chợ Bến Thành né quân cờ ở ô ĐI, thêm khói cà phê phin chung 1 draw call, hạ `LAND = -1.92` tăng chiều sâu bệ bàn gỗ gụ, và giảm tải tính lại bóng khi bàn đứng yên từ 15Hz → ~5Hz (~60% nhẹ GPU hơn mà bóng chuyển động vẫn chạy từng khung).
- **23/12, 16:34 — Trang chủ (`index.html`, `hub/hub.css`, `hub/hub.js`, `shared/en.js`)**: đã xử lý toàn bộ 5 góp ý review của Claude Code ở mục 6 (sửa chữ "bàn cờ" → "game/board game", bỏ từ "offline" bản EN, tách khoá `hub-easy` = `Easy` để 3 nhãn EN 1280px nằm gọn 1 hàng, bỏ `min-height` thừa trên `.sub` và khoá EN không dùng).

## 6. Kết quả review của Claude Code (mới nhất ở trên)

### 23/12, 16:55: tiền trong SaiGonMonopoly
- **Đúng**: 40 ô, 16 lá Cơ Hội, 14 lá Xổ Số, vốn, lương, thuế, phạt, thế chấp, chuộc, bán nhà; số ghi trên Sổ Đỏ, thẻ và hướng dẫn ở cả hai thứ tiếng.
- **Cần sửa**: ba việc ở mục 3.1. Đã thêm `tests/saigon-money.test.js`, thử cài 10 lỗi tiền vào bản sao thì bắt được cả 10.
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
