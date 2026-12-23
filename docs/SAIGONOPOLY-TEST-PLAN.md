# Kế Hoạch Kiểm Thử Luật, Tính Toán, 4 Máy Tự Đấu & Giao Diện Máy Tính — SaiGonMonopoly

> Tài liệu đặc tả hệ thống kiểm thử tự động cho **SaiGonMonopoly (`games/saigon/`)** nhằm đảm bảo:
> 1. **Đúng luật & đúng từng phép tính** (không dính 20 lỗi kinh điển của các bản Monopoly điện tử trên mạng).
> 2. **4 con máy tự đấu hàng trăm ván** luôn kết thúc sạch (không vòng lặp vô tận, không treo pha, không phá sản oan), nhịp ván hay & kết thúc game chuẩn xác.
> 3. **Giao diện máy tính (Desktop `1280×800` & `1366×768`)** hiển thị khớp 100% số liệu engine, nút bấm chống bấm nhầm/bấm đúp, hoạt động ổn ở cả 3D và 2D. *(Phạm vi: **CHỈ kiểm thử giao diện máy tính**, không cần chạy suite Mobile cho game này.)*

---

## 1. Kiến Trúc 4 Tầng Kiểm Thử (Chạy Bằng `npm run check`)

| Tầng | File đề xuất | Mục tiêu chính | Thời gian mục tiêu |
| :---: | :--- | :--- | :---: |
| **T1 — Luật & 20 Ca Biên Kinh Điển** | `tests/saigon-rules.test.js` *(Node.js thuần)* | Ép từng tình huống biên nguy hiểm nhất của Monopoly (hết 32 nhà, lùi 3 ô, phá sản dây chuyền, phí thế chấp 10%, đấu giá, Speed Die, 3 luật nhà VN) và đối chiếu từng con số. | `< 1s` |
| **T2 — Đấu Trường 4 Máy (`S1–S20`)** | `tests/saigon-sim.test.js` *(Node.js thuần)* | Cho **máy tự đấu ~1.350 ván** xuyên suốt 20 kịch bản (6 kịch bản Chơi Tới Cùng `maxRounds = ∞`, 6 kịch bản Tàn Cuộc/Bế Tắc, phân hạng 800 ván, tiebreaker hòa, Fuzz hỗn loạn & hành vi xấu) + trọng tài độc lập kiểm tra bất biến sau mọi nước đi. | `< 10s` |
| **T2b — Ma Trận Full Option Luật & Giao Dịch + Random (`S21–S23` — ~1.500 Trận)** | `tests/saigon-matrix.test.js` *(Node.js thuần)* | Quét **100% tổ hợp 5 công tắc luật ($2^5 = 32$) × 3 nhịp chơi = 96 cấu hình × 11 ván = 1.056 trận (`S21`)**, **ma trận giao dịch chuyên sâu đánh tới hết game (`S22`)**, và **400 trận Máy Random + Luật Random (`S23`)** — **khóa cứng 100% trận phải kết thúc được game (`phase === 'over'`)!** | `< 14s` |
| **T3 — Công Bằng Xúc Xắc & Chống Nhìn Trộm** | `tests/fair.test.js` *(mở rộng)* | Kiểm thử thống kê **12.000 lượt tung xúc xắc** (mỗi mặt `1..6` đạt `1/6 ± 1.5%`, không tương quan cấp độ AI/tài sản) + xác minh AI không nhìn bài úp. | `< 2s` |
| **T4 — Giao Diện Máy Tính (Desktop E2E)** | `tests/e2e/saigon.spec.js` *(Playwright project `desktop` only)* | Chạy Chrome thật `1280×800` & `1366×768`: bot chơi trọn ván cả **Chơi Nhanh** lẫn **Chơi Tới Cùng (phá sản sạch 3 người)** qua UI thật, đối chiếu số tiền/nhà/bảng điểm trên màn hình với engine, test nút bấm nhầm/bấm đúp, 3D/2D & tải đủ 29 ảnh. | `< 45s` |

---

## 2. Danh Mục 20 Lỗi Luật Monopoly Hay Gặp Nhất Trên Mạng (Tầng T1 — Bắt Buộc Pass 100%)

Tổng hợp từ **Hasbro Official Rules FAQ**, **BoardGameGeek Monopoly FAQ** và các lỗi phần mềm thường gặp nhất khi lập trình Monopoly:

### Nhóm A — Di chuyển, Ô Xuất Phát, Tung Đôi & Khám Chí Hòa
| # | Ca kiểm thử (Edge Case) | Lỗi hay gặp ở game khác | Kết quả bắt buộc phải đạt |
| :-: | :--- | :--- | :--- |
| **1** | **Lùi 3 ô từ Cơ Hội `36` → rơi vào Vận Hội `33`** | Chỉ đổi vị trí mà quên xử lý ô mới rơi vào. | Phải **rút & thực thi tiếp 1 lá Vận Hội** (kể cả khi lá đó lại bắt vào Khám Chí Hòa hoặc trả tiền sửa nhà!). |
| **2** | **Lùi 3 ô từ Cơ Hội `7` → rơi vào Thuế Môn Bài `4`** | Quên thu thuế hoặc cộng nhầm tiền qua Xuất phát. | Phải trừ đúng `2.000đ` Thuế Môn Bài, tuyệt đối không cộng `+2.000đ`. |
| **3** | **Đi lùi vượt ngược ô `0`** *(phép chia lấy dư âm)* | `(pos - 3) % 40` ra số âm `-1` hoặc kích hoạt nhầm thưởng qua Bến Thành. | Luôn dùng `(pos - 3 + 40) % 40` và cờ `forward = false` → **KHÔNG bao giờ cộng `+2.000đ`**. |
| **4** | **Thẻ "Bến gần nhất ×2" & "Tiện ích gần nhất 100×xúc xắc" tại Cơ Hội `36`** | Quên thưởng qua Bến Thành khi vòng từ `36 → 5` hoặc `36 → 12`; hoặc tính nhầm `40×` cho Tiện ích / dùng số xúc xắc cũ. | Vòng qua ô `0` **bắt buộc cộng `+2.000đ`**. Bến có chủ trả **×2 thuê** (`500/1.000/2.000/4.000đ`). Tiện ích có chủ tung **xúc xắc mới × `100đ`** (kể cả chủ chỉ có 1 Tiện ích). Đất trống được quyền mua hoặc đấu giá. |
| **5** | **Ma trận đầy đủ luật Tung Thêm Xúc Xắc (Đôi, 3 Đôi, Ra Khám & Triple)** | Quên hủy tung thêm khi dẫm ô `Vào Khám` sau khi ra đôi; nhầm giữa "tung đôi thoát Khám" (không tung thêm) vs "nộp 500đ rồi tung đôi" (được tung thêm); nhốt tù oan khi đã có 2 đôi rồi ra Triple `[2,2,'2']`. | • Đôi 1–2 lần (kể cả kèm `1/2/3`, `Xe Lam`, `Ông Phú Hộ`): **được tung thêm**.<br>• Đôi lần 3 liên tiếp: vào thẳng Khám **TRƯỚC khi di chuyển**, không `+2.000đ`, hết lượt.<br>• Ra đôi rồi vào ô `Vào Khám` (30) hoặc thẻ `Vào Khám`: **hủy tung thêm**, hết lượt.<br>• Đang trong Khám nộp `500đ` / dùng thẻ Bảo Lãnh rồi tung đôi: **ĐƯỢC tung thêm**.<br>• Đã có 2 đôi rồi ra Triple (`[2,2,'2']`): **KHÔNG vào Khám**, đi tới ô bất kỳ rồi hết lượt! |
| **6** | **Tung đôi để thoát Khám Chí Hòa** | Lại thưởng thêm 1 lượt tung nữa sau khi ra tù. | Di chuyển đúng số vừa tung rồi **hết lượt** (không tung tiếp dù vừa ra đôi). |
| **7** | **Lượt thứ 3 trong Khám vẫn không ra đôi** | Cho đi miễn phí hoặc kẹt khi tiền mặt `< 500đ`. | Buộc nộp `500đ` trước (nếu thiếu tiền phải vào pha `debt` thanh lý; nếu phá sản về Ngân hàng thì **KHÔNG di chuyển**), nộp đủ mới đi theo kết quả vừa tung. |
| **8** | **Quyền lợi trong Khám vs "Thăm nuôi"** | Cấm người trong tù thu tiền thuê/đấu giá, hoặc đi thường tới ô `10` bị nhốt nhầm. | Đang bị giam **vẫn thu tiền thuê, vẫn đấu giá, xây/bán nhà & giao dịch** bình thường. Đi thường tới ô `10` là *"Thăm nuôi"*, lượt sau đi bình thường không mất tiền. |

### Nhóm B — Tiền Thuê, Thế Chấp, Xây Nhà & Khủng Hoảng Kho 32 Nhà
| # | Ca kiểm thử (Edge Case) | Lỗi hay gặp ở game khác | Kết quả bắt buộc phải đạt |
| :-: | :--- | :--- | :--- |
| **9** | **Thuê Độc quyền `×2` & Thế chấp một phần** *(chuẩn Hasbro)* | Viết sai `if (groupHasMortgage) rent = base` hoặc vẫn cho thu tiền trên ô đang thế chấp. | Ô đang thế chấp thu **`0đ`**. Các ô **chưa thế chấp** trong bộ độc quyền vẫn thu **`×2`** (và Bến xe/Tiện ích vẫn tính tổng số bến sở hữu), nhưng **cấm xây nhà mới** trên cả bộ cho tới khi chuộc hết. |
| **10** | **Xây đều & Bán đều (Even Build / Even Sell)** | Cho xây dồn 3 nhà lên 1 ô hoặc cho thế chấp ô trống khi ô cùng màu vẫn còn nhà. | Sau mọi lệnh xây/bán, mọi cụm màu luôn thỏa `max(level) - min(level) <= 1`. Từ chối thế chấp nếu bất kỳ ô nào cùng màu còn `level > 0`. |
| **11** | **Khủng hoảng hết 32 Nhà Phố & Hạ cấp Biệt Thự** *(Lỗi khét tiếng nhất!)* | Tự đẻ nhà vượt `32` khi bán 1 Biệt thự về 4 Nhà lúc Ngân hàng chỉ còn `1–2` nhà, hoặc khóa cứng nút bán gây phá sản oan! | Tổng nhà luôn `<= 32`, tổng biệt thự `<= 12`. Lên Biệt thự trả đúng `4` nhà về Ngân hàng. Khi bán Biệt thự mà Ngân hàng chỉ còn `k < 4` nhà trên cụm cần hạ: engine buộc hạ đều cả cụm xuống mức `<= k` nhà Ngân hàng thực có (hoặc về `0`), hoàn đúng **50%** tiền mọi bậc đã bán! |
| **12** | **Làm tròn lãi Thế chấp `10%` & Phí chuyển nhượng** | Lỗi dấu phẩy động JS (`330.00000000000006`) hoặc quên thu `10%` khi nhận đất đang thế chấp từ giao dịch/phá sản. | Mọi số tiền luôn là **số nguyên** (`Math.round` / chia hết cho `10đ`). Nhận đất thế chấp buộc chọn: **Chuộc luôn (`110%`)** hoặc **Giữ thế chấp (trả ngay `10%`, sau này chuộc vẫn tốn `110%`)**. |
| **13** | **Ô Lễ Hội Sài Gòn `×2`** *(khi bật chế độ Lễ Hội)* | Quên gỡ Lễ Hội ở ô cũ (làm cả bàn đều `×2`), hoặc nhân đôi cả đất thế chấp (`0 × 2 = 0`). | Toàn bàn tối đa `1` ô Lễ Hội. Chuyển Lễ Hội sang ô mới thì ô cũ lập tức về `×1`. Đất thế chấp vẫn thu `0đ`. |

### Nhóm C — Đấu Giá, Giao Dịch, Bộ Thẻ & Xúc Xắc Tốc Độ
| # | Ca kiểm thử (Edge Case) | Lỗi hay gặp ở game khác | Kết quả bắt buộc phải đạt |
| :-: | :--- | :--- | :--- |
| **14** | **Đấu giá đủ 5 ca biên** | Bỏ qua đấu giá khi từ chối mua; cấm người từ chối tham gia; cho trả quá tiền mặt; treo khi cả 4 bỏ cuộc. | Cả 4 bỏ cuộc → đất giữ trống `owner = -1`. 1 người trả `100đ` + 3 bỏ → thắng `100đ`. Người vừa từ chối mua vẫn được đấu giá. Cấm `bid > cash`. Người đã phá sản không tham gia. |
| **15** | **Giao dịch (Trade) bất hợp lệ** | Cho đổi đất còn nhà trên cụm màu, đổi đất trùng ID, đổi vượt tiền mặt, đổi thẻ Bảo Lãnh không sở hữu. | Engine trả `{ ok: false }` và **state không đổi 1 bit** với mọi đề nghị bất hợp lệ; chỉ chấp nhận khi cả cụm màu đều `0` nhà & số tiền/thẻ hợp lệ. |
| **16** | **Kế toán bộ thẻ `Cơ Hội` (16) & `Vận Hội` (16)** | Nhân bản thẻ Bảo Lãnh Khám Chí Hòa hoặc làm mất thẻ sau khi dùng. | Khi có người giữ thẻ Bảo Lãnh, chồng bài tương ứng chỉ còn `15` lá; khi dùng xong trả đúng về đáy chồng gốc (`deck.length + held === 16`). |
| **17** | **Xúc xắc Xe Lam (Speed Die — Chơi Nhanh)** | Tính Speed Die vào tung đôi; vẫn nhảy Ông Phú Hộ sau khi bị bắt vào Khám; Ông Phú Hộ nhảy vào đất của chính mình. | Kích hoạt từ sau lần qua Bến Thành đầu tiên. Không tính vào tung đôi. Vào Khám thì hủy bước Speed Die. Khi hết đất trống, Ông Phú Hộ nhảy tới **ô phải trả tiền thuê kế tiếp** (bỏ qua đất của mình & đất thế chấp). |

### Nhóm D — Phá Sản, Phá Sản Dây Chuyền & 3 Luật Nhà VN
| # | Ca kiểm thử (Edge Case) | Lỗi hay gặp ở game khác | Kết quả bắt buộc phải đạt |
| :-: | :--- | :--- | :--- |
| **18** | **Thanh lý trả nợ (`debt`) & Phá sản nợ Người chơi vs Ngân hàng** | Cho phá sản dù còn nhà/đất chưa thế chấp; hoặc phá sản nợ Ngân hàng không đem đất ra đấu giá. | Chỉ cho phá sản khi `maxLiquidatableValue < debt`. Nợ Người chơi: nhà bán 50% lấy tiền đưa chủ nợ, chuyển hết đất + thẻ Bảo Lãnh cho chủ nợ. Nợ Ngân hàng: **gỡ thế chấp toàn bộ đất** rồi **đấu giá từng lô ngay** cho những người còn sống! |
| **19** | **Phá sản dây chuyền (Chain Bankruptcy)** | Người A phá sản chuyển 4 lô đất thế chấp cho Người B → Người B không đủ tiền đóng phí `10%` → crash hoặc tiền âm! | Người B lập tức vào pha `debt` với Ngân hàng; nếu vẫn không đủ sau thanh lý, Người B phá sản tiếp về Ngân hàng và đất được đấu giá sạch, không âm tiền, không treo! |
| **20** | **3 Công tắc Luật Nhà VN** | Tiền Hũ Thảo Cầm Viên không reset về `0` sau khi ăn; hoặc Bến Thành `×2` cộng nhầm `+4.000đ` cả khi đi ngang qua. | Bật *Hũ Thảo Cầm Viên*: thuế & phạt cộng vào `pot`, đáp ô `20` nhận trọn và `pot = 0`. Bật *Bến Thành ×2*: chỉ `+4.000đ` khi dừng đúng ô `0`, đi qua vẫn `+2.000đ`. Tắt *Đấu giá*: từ chối mua đất trống chuyển lượt sạch. |

---

## 3. Đấu Trường 4 Con Máy Tự Chơi — 15 Kịch Bản Chơi Tới Cùng & Tàn Cuộc (Tầng T2)

File `tests/saigon-sim.test.js` chạy **4 con máy đấu tự động hoàn toàn không cần trình duyệt** (có seed tường minh để tái lập 100% mọi lỗi tìm được). Trọng tâm lớn nhất là **chơi đến khi hết hẳn game (`maxRounds = Infinity` — chỉ kết thúc khi 3/4 người phá sản, còn đúng 1 người sống sót `last_survivor`)**, vốn là bài kiểm tra khó nhất với mọi bản Monopoly điện tử vì rất dễ rơi vào **vòng lặp hòa vô hạn (stalemate)**!

### 3.1 Ma Trận 15 Kịch Bản Chơi (~398 ván mỗi lần chạy test)

#### Nhóm 1 — Chơi Tới Cùng Từ Đầu (`maxRounds = ∞`, Bắt Buộc 3/4 Phá Sản → `last_survivor`)
| Kịch bản | Đội hình & Thiết lập | Số ván | Điều kiện bắt buộc & Lỗi kịch bản này săn tìm |
| :--- | :--- | :-: | :--- |
| **S1 — Tới Cùng: 4 Máy Trung Bình** | `M, M, M, M` · Cổ Điển (0 đất ban đầu, `maxRounds = ∞`) | 30 | **100% kết thúc bằng `last_survivor`** trong `<= 220` vòng. Kiểm chứng 4 người chơi tiêu chuẩn đấu từ đầu tới hết ván mà không bị đứng hình. |
| **S2 — Tới Cùng: 4 Máy Khó *(Thử Lửa Chiến Tranh Lạnh)*** | `H, H, H, H` · Cổ Điển (`maxRounds = ∞`) | 30 | **Bài test khắc nghiệt nhất!** 4 cao thủ cùng biết khóa 32 nhà, ở Khám cuối ván và tính EV chặt khi thương lượng. Bắt buộc vẫn phá được thế bế tắc và kết thúc `last_survivor` (không kẹt hòa lạnh vô tận!). |
| **S3 — Tới Cùng: 4 Máy Dễ *(Chống Vòng Lặp Thụ Động)*** | `E, E, E, E` · Cổ Điển (`maxRounds = ∞`) | 20 | Kiểm chứng 4 máy Dễ (ít mặc cả, mua cảm tính) không bị rơi vào cảnh mỗi người giữ 1–2 mảnh lẻ rồi đi vòng tròn qua Bến Thành ăn `+2.000đ` mãi mãi! |
| **S4 — Tới Cùng: Chơi Nhanh Không Giới Hạn Vòng** | `M, M, H, H` · Chia sẵn 2 đất + Speed Die Xe Lam (`maxRounds = ∞`) | 40 | Xác nhận nhịp độ siêu cuốn: **100% `last_survivor`**, trung vị thời lượng ván rơi gọn vào **`18–42` vòng** (chứng minh chế độ Nhanh kết liễu rất dứt khoát ngay cả khi bỏ giới hạn vòng!). |
| **S5 — Tới Cùng: "Siêu Lạm Phát" Luật Nhà VN** | `M, M, H, H` · Bật đủ **Hũ Thảo Cầm Viên + Bến Thành `×2` + 4 lá Lễ Hội** (`maxRounds = ∞`) | 20 | **Kịch bản hay làm hỏng game ngoài đời nhất!** Tiền phạt đổ ngược vào bàn khiến ai cũng giàu sụ → kiểm tra AI có biết dồn tiền dựng Biệt Thự & kích hoạt Lễ Hội `×2` để **vẫn kết thúc được game** trong `<= 250` vòng hay phình tiền vô tận! |
| **S6 — Tới Cùng: Tắt Đấu Giá** | `M, M, H, H` · Bật Luật Nhà **Tắt Đấu giá** (`maxRounds = ∞`) | 20 | Không có đấu giá khiến đất bán hết chậm hơn nhiều — xác minh vẫn mua sạch đất, lập bộ và đi đến `last_survivor` gọn gàng. |

#### Nhóm 2 — Kịch Bản Ép Sẵn Thế Cờ Giữa Ván & Tàn Cuộc Căng Thẳng (Seed Snapshot → Đánh Tới Chết!)
Khởi tạo trực tiếp những thế cờ hiểm hóc nhất của Monopoly rồi thả máy tự đánh **tới khi chỉ còn 1 người sống sót**:

| Kịch bản | Thế cờ khởi tạo (Snapshot) | Số ván | Điều kiện bắt buộc & Lỗi kịch bản này săn tìm |
| :--- | :--- | :-: | :--- |
| **S7 — Song Đấu 1v1 Tàn Cuộc Siêu Giàu** | 2 người đã phá sản; 2 máy Khó còn lại mỗi bên cầm **2 bộ màu mạnh** (A: Cam + Vàng, B: Đỏ + Xanh lục), mỗi bên `20.000đ` + 6 nhà rải rác. Đánh tới chết! | 20 | Kiểm tra giai đoạn 1v1 cuối ván không bị kẹt cảnh cả hai chui vào Khám né tiền thuê mãi mãi hay trao qua đổi lại tiền thuê vô tận; xác minh bên thua thanh lý sạch từng bậc nhà trước khi phá sản. |
| **S8 — Khủng Hoảng Kho 32 Nhà Phố (Housing Shortage)** | Ngân hàng chỉ còn đúng **`2` Nhà phố** (30 nhà đã nằm trên 3 cụm của 3 người chơi), kèm Biệt thự & nhiều thẻ *Sửa chữa nhà cửa* ở đầu chồng bài. Đánh tới chết! | 20 | Thử lửa trực tiếp lỗi khét tiếng nhất của Monopoly: tranh nhau 2 nhà cuối, hạ cấp Biệt thự khi Ngân hàng thiếu 4 nhà, và thanh lý khi kho cạn → `0 <= bank.houses <= 32` xuyên suốt tới `last_survivor`. |
| **S9 — Domino Phá Sản Dây Chuyền & Đấu Giá Hàng Loạt** | Người A giữ **10 lô đất (7 lô đang thế chấp)** + `300đ` tiền mặt, sắp dẫm Biệt thự `20.000đ` ở Đường Tự Do (`39`); 3 người kia tiền mặt mỏng (`600–1.500đ`). Chạy 2 nhánh: **(a)** A phá sản về Người B → kiểm tra B dính phí `10%` dẫn tới phá sản dây chuyền; **(b)** A phá sản về Ngân hàng → kích hoạt chuỗi **10 phiên đấu giá liên tiếp**, rồi đánh tới hết ván! | 20 | Đảm bảo không crash, không tiền âm, không mất đất, không kẹt hàng đợi đấu giá nối tiếp khi nhiều tài sản đổi chủ trong cùng 1 lượt! |
| **S10 — Thế Cờ "Đóng Băng Mảnh Lẻ" *(No-Monopoly Deadlock)*** | Chia sẵn toàn bộ **28 lô đất cho 4 người sao cho KHÔNG AI CÓ BỘ MÀU NÀO** (mỗi cụm màu bị chia cắt cho 2–3 người!), mỗi người `8.000đ`. Thả `M, M, H, H` đánh tới chết (`maxRounds = ∞`)! | 20 | **Thước đo vàng cho hệ thống Thương lượng (Trade & Counter-Offer)!** Nếu AI bảo thủ không chịu đổi đất tạo bộ cho nhau, ván sẽ chạy mãi không bao giờ kết thúc! Phải đạt **100% phá được thế đóng băng bằng giao dịch** và đi tới `last_survivor`! |
| **S11 — Đế Chế 4 Bến Xe + 2 Tiện Ích vs Cụm Đất Màu** | *Anh Hai Xe Lam* sở hữu trọn **4 Bến giao thông + 2 Tiện ích** (thu `2.000đ`/lần); 3 máy kia chia nhau các cụm màu chưa xây nhà. Đánh tới chết! | 20 | Kiểm tra cân bằng chiến thuật săn Bến/Tiện ích đầu–giữa ván vs sức công phá của Nhà Phố/Biệt Thự cuối ván, đồng thời test dày công thức thuê Bến `×2` và Tiện ích `40× / 100×`. |
| **S12 — Đại Tiệc 36 Lá Bài (Lễ Hội + Khám Chí Hòa Liên Hoàn)** | Bật đủ **32 lá chuẩn + 4 lá Lễ Hội**, xuất phát gần các ô `Cơ Hội`/`Vận Hội`/`Vào Khám`, đánh tới chết (`maxRounds = ∞`)! | 20 | Đảm bảo **cả 36/36 lá bài** đều được rút và thực thi thực tế qua hàng trăm lượt mà không 1 lá nào lỗi tính toán, mất thẻ Bảo Lãnh, sai số lượng `deck + held`, hay để lại `> 1` ô Lễ Hội. |

#### Nhóm 3 — Phân Hạng AI, Chuẩn Xác Giới Hạn Vòng & Fuzz Đập Phá
| Kịch bản | Đội hình & Thiết lập | Số ván | Mục đích kiểm chứng |
| :--- | :--- | :-: | :--- |
| **S13 — Đấu Phân Hạng Xoay Vòng Ghế** | `E, M, H, H` × **4 hoán vị ghế (`0..3`)** — chạy cả Chơi Nhanh (45 vòng) & Tới Cùng (`∞`) | 48 | Triệt tiêu lợi thế đi trước và chứng minh thứ bậc sức mạnh thật sự **`Khó > Trung bình > Dễ`** mà không gian lận xúc xắc. |
| **S14 — Kiểm Thử Chạm Giới Hạn Vòng & Phân Định Hòa (Tiebreaker)** | `M, M, H, H` ở **Chơi Nhanh (45 vòng)** & **Cổ Điển (80 vòng)** + **5 thế cờ ép hòa tuyệt đối** (`NetWorth` bằng nhau → xét `Cash` → xét `Số bộ Độc quyền` → đồng hạng `winners.length > 1`) | 40 + 5 | Xác minh 100% ván kết thúc đúng cuối vòng tròn công bằng và công thức **Tổng Tài Sản Ròng chuẩn giải đấu** + bậc phân định hòa chính xác từng đồng! |
| **S15 — Fuzz Ngẫu Nhiên 4 Bot Hỗn Loạn (Chaos Legal Actions)** | 4 bot chọn **hành động hợp lệ ngẫu nhiên** (kể cả tự thế chấp bừa, bán nhà, trả giá đấu kỳ quặc, gạ trade ngẫu nhiên) trên mọi tổ hợp bật/tắt 3 Luật Nhà VN (`maxRounds = 60`) | 30 | Đập phá mọi nhánh code ít gặp để đảm bảo **0 crash, 0 tiền âm, 0 treo pha, 0 vi phạm bất biến**. |

#### Nhóm 4 — Kịch Bản Bấm Lỗi, Hành Vi Xấu & Phá Game (`S16–S20` — Misclicks, Abuse & Bad Behavior)
Mô phỏng những hành vi "gây khó" phổ biến nhất của người chơi thật (bấm bừa, spam giao dịch vô lý, cố tình gian lận/câu giờ, ngắt ngang giữa hoạt ảnh) để chắc chắn game **không bao giờ crash, không lọt luật, không kẹt lượt**:

| Kịch bản | Hành vi lỗi / không tốt được mô phỏng | Khẳng định bắt buộc |
| :--- | :--- | :--- |
| **S16 — Spam & Troll Giao Dịch Bất Công / Dữ Liệu Lỗi** | Gửi liên tiếp 20 đề nghị bẩn: đòi Đường Tự Do đổi `100đ`, 1 bên đưa rỗng `0`, đưa đất đang có nhà, gửi trùng ID `[1, 1]`, tiền âm `-500đ` / `NaN` / `Infinity` / số lẻ `123đ` / vượt `cash`, đổi với người đã phá sản, đổi đất thế chấp khi đối phương không đủ `10%` phí. | Mọi đề nghị sai trả `{ ok: false, msg }` và **state không đổi 1 bit**; `SG.judge` không crash với biên `0`/âm; AI không kẹt cooldown. |
| **S17 — Bấm Lệch Pha, Bấm Hộ Đối Thủ & Phá Sản Gian** | Gọi `SG.bid` khi đang lượt máy khác; gọi `SG.roll` / `SG.endTurn` lúc đang treo `G.offer`, `debt`, `mort`, `bus`, `any`, `fest`; gọi `SG.bankrupt` khi vẫn còn nhà/đất thanh lý đủ nợ (định "bỏ cuộc gian" bơm đất cho đối thủ!); gọi `SG.busSteps(G)` khi `G.dice === null`; gọi `SG.goAny(G, -1 / 40 / curPos)`. | 100% bị từ chối sạch kèm lý do tiếng Việt, **0 `TypeError`**, state giữ nguyên 100%. |
| **S18 — Phá Phách Trong Đấu Giá (Auction Griefing)** | Trả giá bằng `bid` hiện tại, trả lẻ `150đ`, trả `0đ` / `-100đ` / `> cash`, cố trả giá sau khi đã `Bỏ cuộc`, người đang phá sản hoặc 2 người cuối cùng bỏ cuộc liên tiếp, chuỗi 5 phiên đấu giá nối tiếp nhau sau khi phá sản về Ngân hàng. | Không ai trả được ngoài lượt hay sau khi đã rút; `auc.turn` cập nhật đúng từng bước; chuỗi `aucq` không bao giờ mất lô hoặc treo bảng đấu giá. |
| **S19 — Câu Giờ & Giam Nhà Của Người Chơi (Stalling / Hoarding)** | Người chơi 0 cố tình giữ 4 nhà không lên Biệt Thự suốt 30 vòng, từ chối 100% mọi đề nghị giao dịch từ AI, và luôn chọn ở lại Khám Chí Hòa đủ 3 lượt. | AI nhớ lời từ chối (không spam hỏi lại cùng cặp đất trong 5 vòng), tự chuyển hướng giao dịch với các AI khác, và ván vẫn kết thúc bình thường. |
| **S20 — Bấm Điên Cuồng Giữa Hoạt Ảnh & Đóng/Đổi Bàn Đột Ngột** *(chạy ở Tầng T4 Desktop E2E)* | Spam 5 cú click liên tiếp vào `Tung xúc xắc` / `Mua` / `+100đ` / `+Nhà` / `-Nhà` lúc xúc xắc đang bay hoặc quân đang nhảy; chuyển **`3D ↔ 2D`**, đổi **nền bàn**, bấm **`Ván mới`**, **`Đổi thiết lập`**, **`Thoát → Chơi tiếp`** ngay giữa lúc xúc xắc lăn / pháo hoa nổ / lá bài lật / xác nhận phá sản; ấn `Space`/`Enter`/`Escape` khi thẻ bài AI hoặc hộp `offer` đang mở; giả lập ẩn tab (`visibilitychange`) và mất WebGL (`webglcontextlost`). | **0 lỗi JS/console**, không tung 2 lần, không kêu tiếng xúc xắc/pháo hoa mồ côi sau `Ván mới`, không đóng nhầm hộp bắt buộc (`offer` / `auction` / `debt`), mất WebGL tự rơi mượt về 2D không trắng bàn! |

#### Nhóm 5 — Ma Trận Đầy Đủ 1.056 Trận Phủ 100% Tổ Hợp Option Luật (`S21` — `tests/saigon-matrix.test.js`)
Quét vét cạn toàn bộ không gian tùy chọn ở Lobby thay vì chỉ chọn vài tổ hợp tiêu biểu, nhằm bắt mọi lỗi tương tác chéo giữa các luật (đặc biệt tổ hợp "tử thần" **bật đồng thời Hũ Thảo Cầm Viên + Bến Thành `×2` + Lễ Hội + Tắt Đấu Giá + Chơi Tới Cùng**!):

- **Không gian tổ hợp đầy đủ**:
  - **5 công tắc luật (bitmask `0..31` = $2^5 = 32$ tổ hợp)**:
    `speed` *(Luật Xe Lam)* × `fest` *(Lễ Hội ×2)* × `pot` *(Hũ Thảo Cầm Viên)* × `go2` *(Bến Thành ×2)* × `noAuc` *(Tắt Đấu Giá)*
  - **3 nhịp chơi (`mode`)**: `'fast'` (45 vòng), `'classic'` (80 vòng), `'last'` (Tới cùng, `maxRounds = ∞`)
  - **Tổng cấu hình**: $32 \times 3 = \mathbf{96}$ cấu hình luật khác nhau.
  - **Số ván mỗi cấu hình**: **11 ván** xoay đủ **số người chơi `n ∈ {2, 3, 4}`** và **đội hình cấp độ AI (`EEEE`, `MMMM`, `HHHH`, `EMHH`)** → **$96 \times 11 = \mathbf{1.056}$ trận** *(trong đó có **352 trận Chơi Tới Cùng** phủ đủ cả 32 tổ hợp luật!)*.
- **Khẳng định bắt buộc trên cả 1.056 trận (qua trọng tài `saigon-referee.js`)**:
  1. **100% ván kết thúc sạch & qua `sound(G)` sau từng nước đi**: 0 crash, 0 deadlock, 0 âm tiền, kho nhà `32/12` bảo toàn 100%.
  2. **Mọi cấu hình `mode: 'last'` (352/352 ván — kể cả combo `pot + go2 + noAuc + fest + EEEE`)**: đạt **100% `last_survivor`** trong `<= 250` vòng & `<= 4.000` nước *(nếu tổ hợp nào vượt ngưỡng → FAIL ngay kèm bitmask + seed để chỉnh AI phá bế tắc!)*.
  3. **Kiểm chứng đúng từng công tắc trên toàn ma trận**:
     - `noAuc: true` → `st.auc === 0` tuyệt đối trên mọi ván; `noAuc: false` → trung bình có đấu giá xảy ra.
     - `pot: false` → `G.pot === 0` mọi bước; `pot: true` → xác nhận có tiền vào hũ và có sự kiện hốt hũ trong tập ván.
     - `fest: false` → `G.fest === -1` và tổng bài `16 + 16 = 32`; `fest: true` → tổng bài `18 + 18 = 36` và có sự kiện mở Lễ Hội *(kể cả khi `pot: true` bật chung — xác nhận vẫn kích hoạt Lễ Hội qua 4 lá bài mà không xung đột ô Thảo Cầm Viên!)*.
     - `speed: true` → khởi đầu chia đúng `2 × n` lô đất (đã trừ đúng giá mua) và từ vòng 2 xuất hiện xúc xắc thứ 3; `speed: false` → khởi đầu `0` lô đất và `G.dice[2] === null` suốt ván.
     - `go2: true` → đáp đúng ô `0` cộng `+4.000đ`, đi ngang qua ô `0` cộng đúng `+2.000đ`.
  4. **Báo cáo chẩn đoán cuối lượt chạy**: in Top 5 tổ hợp luật dài vòng nhất / ngắn vòng nhất + tổng số trận (`1.056`), tổng số nước đi (~350.000+ bước) và thời gian chạy (`< 10s`, chạy được bằng `node --test tests/saigon-matrix.test.js` và tích hợp thẳng vào `npm test`).

#### Nhóm 6 — Giao Dịch Chuyên Sâu & Máy Random Chơi Full Bộ Luật (`S22–S23` — Bắt Buộc 100% Kết Thúc Được Game!)

| Kịch bản | Các ca kiểm thử bắt buộc | Số ván | Điều kiện khóa cứng ("Must Terminate") |
| :--- | :--- | :-: | :--- |
| **S22 — 7 Ca Giao Dịch Hiểm Hóc + Đánh Tiếp Tới Hết Ván** | Dựng sẵn từng tình huống giao dịch rồi thả máy đánh tiếp **đến khi kết thúc hẳn game (`last_survivor`)**:<br>1. **Đổi bộ lấy bộ (Set-for-Set)**: A đổi mảnh ghép Cam cho B lấy mảnh ghép Đỏ → cả hai cùng đủ bộ màu trong 1 giao dịch!<br>2. **Đổi hỗn hợp (Multi-Lot + Cash + Giấy Bảo Lãnh)**: 3 lô lẻ + `1.500đ` + 1 thẻ Bảo Lãnh đổi lấy Đường Tự Do.<br>3. **Đổi đất Thế Chấp 2 chiều**: Cả A lẫn B đều nhận đất đang thế chấp trong cùng 1 giao dịch → hàng đợi `G.mq` lần lượt hỏi **cả 2 người** chọn Chuộc `110%` hay Giữ `10%`, không nhảy mất lượt ai!<br>4. **Giao dịch cứu phá sản ngay trong pha `debt`**: A đang thiếu tiền trả nợ → bán 1 lô đất cho C lấy tiền mặt thoát phá sản sạch sẽ.<br>5. **Mặc cả ngược (Counter-Offer) & Cooldown 5 vòng**: Gửi đúng đề nghị `counter` mà máy trả về → `SG.judge` **bắt buộc gật đầu (`yes: true`)**; nếu người chơi từ chối đề nghị của máy → máy không hỏi lặp trong 5 vòng.<br>6. **Giao dịch khi đang trong Khám Chí Hòa**: Đổi đủ bộ màu ngay khi đang bị giam → xây nhà được ngay!<br>7. **Đổi đất đang mở Lễ Hội (`G.fest`)**: Lô đất đổi chủ giữ nguyên hiệu lực `×2` cho chủ mới (không mất, không nhân `×4`). | 7 × 10 = **70 ván** | **70/70 (100%)** kết thúc sạch bằng `last_survivor`, qua đủ `sound(G)` & `verdict(G)`, bảo toàn kho nhà `32/12` và số thẻ Bảo Lãnh. |
| **S23a — 300 Trận Random Toàn Tập (Random Luật + Random Số Người + Random AI)** | Mỗi trận rút ngẫu nhiên hoàn toàn: `n ∈ {2,3,4}`, `mode ∈ {fast, classic, last}`, **5 công tắc luật ngẫu nhiên độc lập**, cấp độ từng ghế `E/M/H`, nhân vật `0..5`. | **300 ván** | **300/300 (100%) kết thúc sạch (`G.phase === 'over'`)**; 100% các ván rơi vào `mode: 'last'` đạt `last_survivor` trong `<= 250` vòng & `<= 4.000` nước! |
| **S23b — 100 Trận "Bot Bấm Ngẫu Nhiên" Trên Đủ Các Bộ Luật** | • **60 ván Hybrid Chaos (`mode: 'last'` không giới hạn vòng, đủ tổ hợp 5 luật)**: 1–2 ghế là **Bot chọn hành động hợp lệ hoàn toàn ngẫu nhiên** (thế chấp bừa, bán nhà bừa, trả giá đấu kỳ quặc, gạ trade & nhận/từ chối trade ngẫu nhiên!) đấu với 2–3 AI thường.<br>• **40 ván Full 4-Random Bot (`fast` 45 vòng & `classic` 80 vòng, bật ngẫu nhiên 5 công tắc luật)**: cả 4 ghế đều bấm hành động hợp lệ ngẫu nhiên! | **100 ván** | **100/100 (100%) BẮT BUỘC KẾT THÚC ĐƯỢC GAME (`G.phase === 'over'`)**! 60/60 ván Hybrid `last` phải đạt `last_survivor` (không bị bot bấm bừa kéo kẹt pha `offer`/`debt`/`mort`/`auction` hay lặp giao dịch vô tận!); 0 crash, 0 tiền âm, 0 vi phạm bất biến! |

> **Quy tắc sắt về kết thúc game cho toàn bộ `S1–S23`**: Mọi kịch bản trong `saigon-sim.test.js` và `saigon-matrix.test.js` (**~2.880 trận tự động**) đều **BẮT BUỘC đưa `G.phase === 'over'`** và vượt qua `verdict(G)` trong giới hạn vòng/bước. Bất kỳ **1 trận duy nhất** nào treo, lặp vô hạn hoặc không kết thúc được → **FAIL NGAY lập tức kèm `seed`, bitmask 5 luật, pha kẹt và snapshot bàn cờ**!

### 3.2 Cơ Chế Phá Bế Tắc Tự Nhiên Cho AI (Bắt Buộc Để S1–S12 Chơi Tới Cùng Không Treo!)
Qua kinh nghiệm các bản Monopoly máy tính, nếu không có 2 cơ chế "tâm lý người chơi thật" dưới đây thì kịch bản **S2 (4 Máy Khó)** và **S10 (Đóng Băng Mảnh Lẻ)** gần như chắc chắn sẽ lặp vô hạn khi bỏ giới hạn vòng:
1. **Áp lực thương lượng tăng dần (Stalemate Trade Thaw)**: Khi 28 lô đất đã có chủ mà trải qua `>= 8` vòng liên tiếp chưa có ai sở hữu bộ màu (hoặc không có giao dịch nào thành công), các AI dần nới biên độ chấp nhận giao dịch (từ đòi lời mạnh xuống chấp nhận đổi ngang giá / chênh lệch `±15%–20%`) để tự tạo thế giao tranh — đúng như người thật khi thấy bàn cờ đứng im!
2. **Tự phá thế khóa 32 Nhà (Anti-Lockout Unfreeze)**: AI Khó chỉ giữ chiến thuật khóa 4 nhà khi đang dẫn trước về thu nhập kỳ vọng; nếu 2 đối thủ cùng khóa nhà suốt `>= 15` vòng mà không ai suy giảm tài sản, AI Khó chủ động nâng Biệt Thự trên cụm đắt nhất để tung đòn kết liễu thay vì câu giờ vô tận.

### 3.3 Bộ Bất Biến Trọng Tài Độc Lập (Kiểm Tra Sau MỌI Nước Đi)
Trong suốt ~400 ván (~200.000+ bước đi), hàm `verifyInvariants(G)` độc lập với engine chạy sau **từng hành động** và phải đạt 100%:
1. **Bảo toàn kho công trình**:
   - `G.bank.houses + sum(houses trên 22 ô đất) === 32` và `0 <= G.bank.houses <= 32`.
   - `G.bank.hotels + sum(hotels trên 22 ô đất) === 12` và `0 <= G.bank.hotels <= 12`.
2. **Bảo toàn tiền tệ & không lỗi số học**:
   - Mọi `p.cash` là số nguyên (`Number.isInteger(p.cash) && !Number.isNaN(p.cash)`).
   - Khi `G.phase === 'roll' || G.phase === 'endTurn' || G.phase === 'over'`: mọi người chơi chưa phá sản đều có `p.cash >= 0`.
3. **Bảo toàn quyền sở hữu & đất đai**:
   - Không có ô đất nào có `owner` trỏ tới người chơi đã `bankrupt === true`.
   - Mọi ô `mortgaged === true` đều có `houses === 0 && !hotel`.
   - Mọi cụm màu đều thỏa `max(level) - min(level) <= 1`.
4. **Bảo toàn 32/36 lá bài**:
   - Tổng lá `Cơ Hội` (`deck + held`) và `Vận Hội` (`deck + held`) không đổi suốt cả ván.
5. **Cầu chì chống vòng lặp vô tận (Anti-Infinite-Loop Guard)**:
   - Kịch bản giới hạn vòng (`45` / `80` vòng): buộc kết thúc trong `<= 1.500` hành động.
   - Kịch bản **Chơi Tới Cùng (`S1–S12`, `maxRounds = ∞`)**: buộc đạt `last_survivor` trong **`<= 250` vòng** và **`<= 4.000` hành động**. Nếu 1 ván nào vượt ngưỡng → **FAIL NGAY kèm `seed` + snapshot bàn cờ + thống kê số bộ màu / số giao dịch** để biết ngay ván kẹt do AI không chịu trade hay do lạm phát tiền!

### 3.4 Xác Minh Điều Kiện Kết Thúc Game & Tính Điểm Chuẩn Xác
Khi mỗi ván kết thúc (`G.phase === 'over'`), **Trọng tài độc lập** tự kiểm tra lại toàn bộ kết quả:
1. **Kết thúc kiểu Sống Sót Cuối Cùng (Last Survivor — Bắt buộc 100% ở `S1–S12`)**:
   - Đếm số người `bankrupt === false`: phải bằng **đúng `1`**.
   - `G.result.reason === 'last_survivor'`, `G.result.winners` phải là `[survivorId]`.
   - Toàn bộ tài sản của 3 người phá sản đã được chuyển/đấu giá xong (không còn nợ `debt` hay phiên `auction` dang dở; mọi ô đất của người thua đều thuộc người sống sót hoặc về Ngân hàng sạch thế chấp).
   - Thứ tự hạng `2, 3, 4` xếp đúng **ngược thứ tự thời điểm phá sản** (ai trụ lâu nhất đứng hạng 2, ai phá sản đầu tiên đứng hạng 4!).
2. **Kết thúc kiểu Chạm Giới Hạn Vòng (Round Cap — 45 vòng Nhanh / 80 vòng Cổ Điển ở `S13–S14`)**:
   - Phải kết thúc **đúng cuối vòng tròn công bằng** (mọi người chơi còn sống đã đi đủ số vòng bằng nhau, không cắt ngang khi đang giữa pha `auction`, `debt` hay đang tung đôi chưa xong!).
   - Trọng tài tự tính lại **Tổng Tài Sản Ròng (Official Tournament Net Worth)** cho từng người còn sống:
     $$\text{NetWorth}(p) = \text{cash}_p + \sum_{\text{đất sạch}} \text{price}_i + \sum_{\text{đất thế chấp}} \frac{\text{price}_i}{2} + \sum_{\text{ô}} \text{buildings}_i \times \text{houseCost}_i$$
     *(trong đó 1 Biệt thự = `5 × houseCost`, đúng chuẩn giải đấu quốc tế!)*.
   - Kiểm tra thứ tự xếp hạng `G.result.rank` và `G.result.winners` khớp **100%** theo bậc phân định hòa:
     `NetWorth` giảm dần → `cash` giảm dần → `số bộ Độc quyền màu` giảm dần → đồng hạng nhất (`winners.length > 1`).

### 3.5 Ngưỡng "Game Tốt" (Game Health KPIs — In Báo Cáo Chi Tiết Sau Khi Chạy ~400 Ván)
Không chỉ kiểm tra "không crash", bộ sim in bảng thống kê cho từng kịch bản (`S1..S15`: số vòng min/trung vị/max, % phá sản tự nhiên, số đấu giá TB, số giao dịch TB, tỉ lệ thắng từng cấp độ) và **assert các ngưỡng chất lượng bắt buộc**:
- **Tỉ lệ kết thúc sạch toàn bộ 15 kịch bản**: **100%** (0 ván timeout / 0 deadlock / 0 lỗi bất biến).
- **Kịch bản Chơi Tới Cùng (`S1–S12`)**:
  - **100%** kết thúc bằng `last_survivor` (không có ván nào sống dai quá `250` vòng!).
  - **S4 (Chơi Nhanh không giới hạn vòng)**: trung vị số vòng kết thúc trong khoảng **`18–45` vòng** (đủ kịch tính, không quá chớp nhoáng cũng không lê thê).
  - **S10 (Đóng Băng Mảnh Lẻ)**: trung bình **≥ 2 giao dịch thành công/ván** để phá thế đóng băng.
  - **S1–S3 (Cổ Điển tới cùng)**: trung bình mỗi ván có **≥ 2 vụ đấu giá** và **≥ 1 giao dịch thành công** ở mức Trung bình/Khó.
- **Chế độ Chơi Nhanh 45 vòng (`S13–S14`)**: có tối thiểu **≥ 40%** số ván kết thúc sớm bằng `last_survivor` trước khi chạm vòng 45.
- **Phân cấp 3 mức độ AI (`S13` — 48 ván xoay vòng ghế)**:
  - Tổng tài sản trung bình & tỉ lệ thắng: **`Khó > Trung bình > Dễ`** (xác nhận cấp độ khó thật sự thông minh hơn, không phải giả vờ!).
- **Độ công bằng xúc xắc (Tầng T3 — `tests/fair.test.js`)**:
  - Trên **12.000 lượt tung**: tần suất từng mặt `1..6` nằm trong **`16.67% ± 1.5%`**, tỉ lệ tung đôi nằm trong **`16.67% ± 1.5%`**, và chênh lệch tổng xúc xắc trung bình giữa 4 ghế / 3 cấp độ AI `< 0.15` (chứng minh 100% độc lập!).

---

## 4. Kiểm Thử Giao Diện Máy Tính — Desktop Only (Tầng T4)

> **Phạm vi cố định theo yêu cầu**: Chỉ chạy trên project **`desktop` (`1280×800` & `1366×768`)** trong `playwright.config.js` — **KHÔNG** chạy trong `mobile` (`testMatch` của `mobile` giữ nguyên không bao gồm `saigon.spec.js`).

File `tests/e2e/saigon.spec.js` gồm **8 ca kiểm thử Desktop trọng tâm** *(lưu ý: `D1–D6` chạy `?fast` để nhanh, riêng **`D7` và `D8` chạy KHÔNG có `?fast`** để kiểm tra hoạt ảnh thật và chất lượng đồ họa 3D!)*:

| # | Ca kiểm thử Desktop (Playwright Chrome thật) | Các khẳng định (Assertions) bắt buộc |
| :-: | :--- | :--- |
| **D1** | **Bot Chơi Trọn 1 Ván Chơi Nhanh Qua Giao Diện Desktop (`1280×800`, `?fast`)** | Mở `games/saigon/index.html?fast` → chọn nhân vật, Chơi Nhanh, 4 người → bấm chơi trọn ván bằng bot giao diện (`bots.js`) qua đủ các pha (tung xúc xắc, mua/đấu giá, xây nhà, xử lý thẻ, thanh lý nợ) cho tới khi `phase === 'over'` và bảng tổng kết hiện ra! Xác nhận: **0 lỗi JS/console**, `Common.isPlaying() === false`, bảng tổng kết hiển thị đúng `result.winners` & `result.rank` (kể cả khi hòa!), bấm **"Xem lại bàn"** thì nút **`🏆 Kết quả`** hiện lên và mở lại bảng tổng kết chuẩn xác! |
| **D2** | **Chơi Tới Cùng Qua Giao Diện Desktop (`1280×800`, `?fast` → 3/4 Phá Sản)** | Chọn chế độ **🔥 Tới Cùng (Không giới hạn vòng)** ở Lobby (nhãn vòng hiện **`Vòng N`**, KHÔNG hiện `Vòng 0/0`!) → cho bot đánh liên tục qua UI thật cho tới khi **3 người chơi phá sản sạch (`result.reason === 'last_survivor'`)**! Xác nhận: 3 thẻ nhân vật thua hiện rõ nhãn **`Phá sản`** (mờ xám, không còn ô đất nào mang màu chủ của họ), chỉ còn **1 người thắng duy nhất**, bảng xếp hạng hạng `1..4` đúng ngược thứ tự phá sản, và **0 rò rỉ bộ nhớ / 0 lỗi WebGL** suốt hàng trăm lượt! |
| **D3** | **Đồng Bộ 100% Số Liệu UI vs Engine** | Giữa ván và cuối ván, đối chiếu từng con số hiển thị trên DOM (`4 thẻ nhân vật`: tiền mặt, danh sách đất màu; bộ đếm kho Ngân hàng `🏠 X/32 · 🏛 Y/12`; tên đường & bảng giá trên Sổ Đỏ; bảng xếp hạng & Tổng tài sản cuối ván) phải **khớp tuyệt đối** với `SGUI.state()`! |
| **D4** | **Kiểm Tra Map 3D Đã Lên Ảnh Thật, Bố Cục Desktop (`1280×800` & `1366×768`) & 3D/2D** | • **Bắt chết lỗi "Map 3D chưa lên ảnh" (Texture Audit Gate)**:<br>&nbsp;&nbsp;1. Đủ **45/45 ảnh `sg-*.jpg`** (gồm cả `board-sepia`, `board-wood`, **`card0..23`**, `corner0..3`, `house`, `hotel`, `poster`, `char0..5`, `tok0..5`, cộng đồng bộ lại `sg-local.js`) nạp đủ `complete && naturalWidth > 0`, **0 lỗi HTTP 404 / `SecurityError` / `Tainted canvas` / WebGL**.<br>&nbsp;&nbsp;2. **Đọc pixel thật trên canvas texture của bàn 3D (`SGUI.textureAudit()`)**: vùng lòng bản đồ trung tâm (`35%..65%`) và 3 ô phố mẫu phải có **phương sai độ sáng/màu sắc thực tế** (`variance > ngưỡng`, chứng minh ảnh bản đồ Sài Gòn & tranh sepia đã vẽ lên thật, KHÔNG phải nền kem `#f2e7ce` trơn!), đồng thời **22 ô đường phải phủ ảnh tràn viền (full-bleed)** không còn lề trắng/kem trống quanh ảnh (kiểm tra sát mép trái/phải của thân ô phố đều có pixel tranh thật!).<br>&nbsp;&nbsp;3. Bấm nút đổi nền **`Sepia ↔ Gỗ khắc`**: chữ ký pixel vùng trung tâm **bắt buộc đổi khác rõ rệt** (chứng minh ảnh `sg-board-wood.jpg` đã lên texture 3D thật!).<br>&nbsp;&nbsp;4. Kiểm tra ảnh chụp `<canvas>` 3D thật: không trắng toát, không đen sì WebGL, không bị 1 màu đơn sắc chiếm `> 85%` diện tích bàn.<br>• Không tràn ngang (`scrollWidth <= innerWidth + 2`), thanh nút đáy lọt gọn trong viewport, **0 trùng SVG `id`**.<br>• Chuyển qua lại **`🧊 3D / 🗺 2D`**: ở cả 2 chế độ, bấm vào ô đất đều mở đúng Sổ Đỏ của ô đó. |
| **D5** | **Chống Bấm Nhầm, Spam Nút & Ngắt Ngang (Desktop Misclicks — S20)** | • Spam 5 cú click liên tiếp vào **`🎲 Tung xúc xắc`** → chỉ tung đúng 1 lần.<br>• Bấm nút bị khóa (xây nhà khi chưa đủ bộ màu, bấm `Xong lượt` khi chưa tung hoặc đang `debt`) → hiện toast giải thích, không lỗi, không nhảy lượt.<br>• Trong bảng Đấu Giá / Giao Dịch / `offer` / Trả Nợ: bấm ra nền tối, bấm `Escape`, bấm `Space`/`Enter` lúc thẻ bài AI (`#cardv`) đang mở → **tuyệt đối không đóng nhầm hộp bắt buộc và không kích hoạt nhầm nút phía sau `#cardv`**!<br>• Khi người chơi phá sản và hộp thoại *"Xem tiếp / Kết thúc ván"* đang mở: **tạm dừng vòng lặp AI** (không để máy tự đánh đè bảng kết quả lên hộp xác nhận!).<br>• Mở Hướng dẫn (`#bGuide`) đọc đủ các trang thật (không phải trang rỗng!), bấm `#bQuit` → `Chơi tiếp` giữ nguyên lượt; `Hủy ván` về đúng trang chủ! |
| **D6** | **Trang Chủ (Hub) Tích Hợp 4 Game Trên Desktop** | Từ `index.html` (`1280×800`), kiểm tra lưới 4 thẻ game hiển thị cân đối (không rớt dòng xấu/không tràn ngang), bấm **"Hướng dẫn"** trên thẻ SaiGonMonopoly mở thẳng hộp Hướng dẫn trong khung game, bấm **"Chơi"** vào game ẩn thanh đầu trang chủ (`body.ingame`), bấm `Thoát` hỏi xác nhận rồi về trang chủ gọn gàng! |
| **D7** | **Kiểm Thử Hoạt Ảnh Thật (KHÔNG `?fast`): Xây Nhà Kiểu VN, Emoji, Zero-Leak & Mất WebGL** | Chạy chế độ hoạt ảnh đầy đủ (`1280×800`, **không `?fast`**) ở cả **3D (`?view=3d`)** và **2D (`flat`)**:<br>1. **Xây nhà kiểu Việt Nam**: khi xây nhà 1→4 và lên Biệt Thự, xác nhận khung **giàn giáo tre + bạt công trình (`BLD.scaffold`)** xuất hiện trong lúc xây, nhà mọc từ móng lên kèm bụi vôi/gạch + pháo khánh thành Biệt Thự, và **giàn giáo ẩn sạch sau khi xong** (không để sót trên bàn!). Bán 1 nhà từ `4→3` chỉ hạ 1 nhà, **KHÔNG gom nhầm 4 nhà**.<br>2. **Emoji Animation**: nhận tiền nhỏ/lớn (`😄`/`🤩`), mất tiền/nợ (`😅`/`😭`), vào Khám (`😱`), tung đôi (`😎`/`🔥`), đủ bộ/Biệt Thự (`🥳`/`😰`), phá sản (`💸`), thắng ván (`👑`) → bật đúng class `.joy`/`.sad` và nội dung `.em` + emoji nổi trên quân cờ 3D, không tràn thẻ, **tự xóa sạch sau `1.3–1.5s`**, và gọi `newGame()` giữa chừng phải **hủy sạch timer `w._t`** không dính emoji sang ván mới!<br>3. **Đủ các chuỗi hoạt ảnh còn lại**: tung xúc xắc 4 hướng + ống lắc quay về chỗ nghỉ; nhảy quân cờ không bị `mood()` kéo tụt `y` hoặc bẻ ngược góc xoay; lật thẻ 3D xong ẩn sạch `#cardv`; sập song sắt Khám Chí Hòa; đấu giá có viền vàng `turn` nhảy đúng từng người; thắng ván bắn pháo hoa + hoa mai + mở `P.end` không crash!<br>4. **Zero-Leak & Phục hồi `webglcontextlost`**: gọi `newGame()` và đổi `3D ↔ 2D` giữa lúc xúc xắc/pháo hoa/xây nhà đang chạy → `SGFx.count() === 0`, không sót DOM rác `.fl`/`.dmini`, không kêu SFX mồ côi, không rò rỉ WebGL geometry qua 5 ván liên tiếp (`drawCalls <= 45`); bắn `webglcontextlost` lên `<canvas>` → tự rơi êm về bàn 2D (`data-view="flat"`), bàn vẫn bấm bình thường! |
| **D8** | **Kiểm Định Mỹ Thuật & Độ Sắc Nét Bản 3D (`1280×800` & `1366×768`, `?view=3d`)** | Kiểm tra trực tiếp chất lượng bản 3D ưu tiên:<br>• **Kiểm Định Độ Bóng & Chống Mảng Đen Bắt Buộc (`SGUI.shadowAudit()` + Pixel Check)**:<br>&nbsp;&nbsp;1. Xác nhận `sun.position = (-8.5, 8.2, 5.2)`, `shadow.radius >= 2.5`, `normalBias >= 0.02`, `veil.opacity <= 0.36` (nâu ấm `#3b1e0a`), `waterShadow.opacity <= 0.22`, `contactAoOpacity <= 0.22` đặt đúng tâm (không lệch ngược nắng), độ bóng PBR `metalness <= 0.72` & `roughness >= 0.28`, bỏ lớp bóng đè 2 lần dưới chân bàn trên gỗ sồi, và `shade()` cập nhật động khi có hoạt ảnh (`tws.length > 0`).<br>&nbsp;&nbsp;2. **Quét pixel ảnh chụp `<canvas>` 3D (Anti-Black-Patch Gate)**: tỉ lệ điểm ảnh đen chết (`R < 22 && G < 18 && B < 15`) trong vùng mặt bàn cờ 40 ô & sa bàn trung tâm **bắt buộc `< 0.5%`** (triệt tiêu hoàn toàn mảng đen, shadow acne & phản chiếu kim loại bị đen!).<br>• **Kiểm Định Biểu Tượng Chủ Quyền Đất (`BLD.signpost`), Thẻ Nhân Vật Đông Dương, Hover Sổ Đỏ & Phố Mở Rộng (`Saigon City Ring`)**: Khi mua đất, cột biển hiệu đồng cổ + huy hiệu nhân vật cắm nảy xuống mép ô có đổ bóng; đủ bộ Độc quyền nâng viền vàng + cờ phướn nối dải sáng; thế chấp hạ thấp + xám mờ + khóa; giao dịch đổi chủ xoay lật `180°`; rê chuột lên thẻ nhân vật bật sáng toàn bộ ô đất thuộc người đó; **rê chuột vào từng mảnh đất màu (`.pips [data-i]`) trên Thẻ Nhân Vật bật nổi đúng Sổ Đỏ (`A.deed`) đầy đủ bảng giá thuê tô sáng bậc hiện tại + không tràn viewport + đồng thời sáng đúng ô đất đó trên bản đồ 3D/2D!** Thẻ nhân vật hiển thị đủ Tiền mặt + Tổng tài sản (`TS`) + số lô trong khung viền đồng 4 góc (không còn mảng kem trống lớn), và khi bật **`🏙 Phố mở rộng`** vòng thành phố Sài Gòn + sương nắng chiều `FogExp2` hiển thị sạch không che ô cờ.<br>• Xác nhận **`town3d` atlas + ánh sáng ACES + nước sông + Bệnh Viện chữ thập đỏ (`BLD.hospital` & xe cứu thương)** khởi tạo sạch (0 cảnh báo shader/WebGL), `drawCalls <= 52`, `triangles <= 42.000`.<br>• Nạp thế cờ có đủ **4 Nhà phố (biến thể màu) + 1 Biệt thự sáng đèn + 1 ô Lễ Hội đèn lồng + 1 bộ Độc quyền phát sáng + 4 quân cờ** rồi kiểm tra 3 góc camera: **(1) Góc chuẩn `STD`**, **(2) Góc nhìn thẳng `FRONT`**, **(3) Zoom cận cảnh 1 khu nhà** — không che khuất 4 thẻ nhân vật ở góc, 40 ô đều bấm trúng bằng `raycaster` ở cả 2 góc, và ảnh chụp không bị trắng/đen/clipping! |

---

## 5. Thứ Tự Tích Hợp Khi Claude Code Thực Hiện

1. **Ngay ở Mốc M2 (xong `engine.js`)**: Chạy xong toàn bộ **T1 (`saigon-rules.test.js` — 20 ca biên)**, **T2 (`saigon-sim.test.js` — 19 kịch bản `S1–S19` gồm Chơi Tới Cùng, Tàn Cuộc & Hành Vi Xấu + báo cáo KPI)** và **T3 (`fair.test.js` — 12.000 lượt tung xúc xắc)** trước khi hoàn thiện UI!
2. **Ở Mốc M4–M5 (xong `board3d.js`, `ui.js`, `guide.js`, `en.js`, nối Hub)**: Chạy **T4 (`tests/e2e/saigon.spec.js` — Desktop only, đủ 7 ca `D1–D7` gồm hoạt ảnh thật)** cùng `npm run check` (`lint + test + test:e2e`) đạt **100% xanh, 0 lỗi lint, 0 cảnh báo**.

---

## 6. Tiêu Chuẩn Clean Code, Dễ Bảo Trì & Debug Cho `games/saigon/`

Để dự án dễ nâng cấp, cân bằng AI và gỡ lỗi về sau, mọi file trong `games/saigon/` cần đạt 6 tiêu chuẩn sau trước khi đóng M5:
1. **Không nén 1 dòng dài 300–450 ký tự**: Mỗi câu lệnh trên 1 dòng riêng (`<= 120` ký tự/dòng), đặt tên biến địa phương có nghĩa (`tile`, `player`, `group`, `offer`, `debt`) để đặt breakpoint trong Chrome DevTools và đọc `git diff` dễ dàng.
2. **Tách rõ domain cho các file lớn (> 35 KB)**:
   - Tách phần **AI (`ai.js`)** ra khỏi luật lõi (`engine.js`) để chỉnh độ khó / hành vi máy mà không chạm vào code luật.
   - Tách bộ công thức dựng hình **3D (`models3d.js`: `Kit`, `BLD`, `TOK`)** ra khỏi quản lý cảnh/camera/hoạt ảnh (`board3d.js`).
3. **Một nguồn sự thật cho sự kiện `G.ev` & kết quả `G.result`**: Sự kiện từ `engine.js` gửi kèm đủ dữ liệu cần diễn (vd: `auc` kèm `turn`, `sell` kèm `fromH/toH`, `result` dùng thống nhất `G.result.winners / rank / reason`) để `ui.js` và `panels.js` không bao giờ tính lại công thức luật hay lệch tên trường!
4. **Hủy sạch mọi timer & tài nguyên khi đổi ván / đổi màn**: Mọi `setTimeout` âm thanh/DOM (`fx.js`, `board3d.js`, `flat.js`, `ui.js`) phải gắn theo `epoch` hoặc danh sách hủy chung khi `clear()` / `destroy()` / `newGame()`; giải phóng geometry cũ của quân cờ trong `buildToks()`; nối `view.onLost` để tự rơi về 2D khi mất WebGL.
5. **Hook gỡ lỗi chuẩn trên `window.SGUI`**:
   ```js
   window.SGUI = { state, busy, newGame, redraw, view, use, inspect, loadSnapshot, animStats, textureAudit };
   ```
   *(trong đó `inspect()` in tóm tắt pha/người đi/nợ/kho nhà, `loadSnapshot(G)` nạp lại trực tiếp thế cờ lỗi từ `saigon-sim.test.js` vào trình duyệt để soi tận mắt, `animStats()` trả `{ fxCount, tweens, drawCalls, scaffoldVisible }` cho `D7`, và `textureAudit()` đo phương sai pixel trên canvas texture của mặt bàn 3D + trạng thái nạp 29 ảnh để bắt lỗi map 3D chưa lên ảnh ở `D4`)*.
6. **ESLint sạch 100%**: Bổ sung `shared/vendor/**` vào `ignores` và khai báo đủ global `SG*` trong `eslint.config.js` để `npm run lint` đạt **0 lỗi, 0 cảnh báo**.
