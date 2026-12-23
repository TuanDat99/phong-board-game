# SaiGonMonopoly — luật (kiểu Monopoly, 2–4 người)

Code: luật ở `games/saigon/engine.js`, máy chơi ở `games/saigon/ai.js`, dữ liệu ở `games/saigon/data.js`. Đã đối chiếu luật Monopoly của Hasbro (12/2026). Phần nhìn: `docs/SAIGONOPOLY-PLAN.md` (Gemini thiết kế).

## Bộ chơi
- 40 ô (`SG.TILES`): 22 ô phố thành 8 cụm, 4 bến (5, 15, 25, 35), 2 tiện ích (12, 28), 2 ô thuế, 3 ô Cơ Hội, 3 ô Xổ Số, 4 góc.
- Tiền đúng **10 lần Monopoly**: vốn 15.000đ, qua Chợ Bến Thành +2.000đ, phạt ra khám 500đ.
- Ngân hàng có **32 nhà phố, 12 biệt thự** (`G.bank`). Hết là hết, không làm thêm.
- 16 lá Cơ Hội, 16 lá Xổ Số, thêm 4 lá Lễ Hội khi bật gói mở rộng. Lá dùng xong xuống đáy chồng; giấy bảo lãnh thì người rút giữ (`P.free`).

## Tiền: một hệ số duy nhất, gốc × 10
Chủ dự án chốt 23/12/2026: theo Monopoly và cờ tỉ phú Việt Nam, **chỉ hai xúc xắc**, không phát thêm tiền.

| Khoản | Gốc ($) | Game (đ) |
|---|---|---|
| Vốn mỗi người | 1.500 | 15.000 |
| Qua hoặc dừng ở ô xuất phát | 200 | 2.000 |
| Thuế Môn Bài / Thuế Xa Xỉ | 200 / 100 | 2.000 / 1.000 |
| Nộp phạt ra khám | 50 | 500 |
| Bến: có 1 / 2 / 3 / 4 | 25 / 50 / 100 / 200 | 250 / 500 / 1.000 / 2.000 |
| Tiện ích: có 1 / 2 | 4 / 10 × điểm xúc xắc | 40 / 100 × điểm xúc xắc |
| Đủ bộ, chưa xây | thuê đất × 2 | như gốc |
| Thế chấp / chuộc / bán nhà | nửa giá / +10% / nửa giá xây | như gốc |

- Giá và tiền thuê 22 ô phố: bảng `STD` trong `tests/saigon-money.test.js` (đã so với hai bảng giá ngoài, khớp hết). Đừng sửa lẻ một số nào trong `data.js`; đổi mệnh giá thì đổi hệ số `K` trong test trước.
- Thẻ theo bộ của Mỹ từ 2008, cùng đời với hai ô thuế: học phí 50, thừa kế 100. Bộ trước 2008 là học phí 150 và thu mỗi người 50 (đêm nhạc kịch).
- Luật giấy của xúc xắc thứ ba phát thêm 1.000$ mỗi người. Game không phát, nên khi dùng viên thứ ba thì tiền không còn đúng tỉ lệ gốc.
- "Chơi hẹn giờ" của bản gốc chia sẵn 2 ô mỗi người và **trừ đúng giá mua**. "Chơi ngắn" của bản gốc cũng chia 2 ô nhưng miễn phí, và lên khách sạn sau 3 nhà; game không dùng kiểu này.

## Lượt (`G.phase`)
| phase | Người phải quyết định làm gì | Hàm |
|---|---|---|
| `roll` | Tung xúc xắc. Đang ở khám thì chọn nộp 500đ, dùng giấy bảo lãnh, hoặc tung tìm đôi | `roll`, `payJail`, `useFree` |
| `bus` / `any` | Xe Lam: chọn viên 1, viên 2 hoặc tổng / Ba viên giống nhau: chọn ô bất kỳ | `bus`, `goAny` |
| `buy` | Mua theo giá niêm yết, hoặc đưa ra đấu giá | `buy`, `decline` |
| `auction` | Tới lượt ai người đó trả thêm ít nhất 100đ, hoặc bỏ cuộc hẳn | `bid`, `pass` |
| `fest` | Chọn một ô của mình mở Lễ Hội | `setFest` |
| `debt` | Thiếu tiền: bán nhà, thế chấp, giao dịch, rồi trả; hoặc phá sản | `payDebt`, `bankrupt` |
| `mort` | Vừa nhận đất đang thế chấp: chuộc ngay 110% hoặc giữ và nộp 10% | `keepMort` |
| `end` | Xây, bán, thế chấp, giao dịch, rồi xong lượt | `endTurn` |

`SG.actor(G)` cho biết ai phải quyết định. Mọi khoản phải trả nằm trong `G.debts`, bước kế tiếp nằm trong `G.then`, `pump` chạy tới khi cần người bấm.

## Các luật hay sai
- **Tung đôi** (chỉ xét hai viên thường), có được tung thêm không:

  | Tình huống | Tung thêm? |
  |---|---|
  | Đôi lần 1, 2, kể cả kèm mặt số, Xe Lam hay Ông Phú Hộ | Có |
  | Đôi lần 3 liền | Không. Vào khám trước khi đi nước đó, không nhận tiền Bến Thành |
  | Ra đôi rồi vào khám vì ô Vào Khám hoặc lá bài | Không, bỏ luôn viên thứ ba |
  | Nộp 500đ hay dùng giấy bảo lãnh trước, rồi tung ra đôi | Có, như người đang ở ngoài |
  | Tung ra đôi để thoát khám | Không. Đi đúng số vừa tung rồi hết lượt |
  | Đã hai đôi, lần ba ra ba mặt giống nhau | Không vào khám: tới ô tuỳ chọn rồi hết lượt |
- **Khám**: ở tối đa 3 lượt. Ra đôi thì đi đúng số vừa tung và **không** được tung thêm. Lượt 3 vẫn không đôi thì phải nộp 500đ rồi đi. Ở trong khám vẫn thu tiền thuê, đấu giá, xây, đổi đất.
- **Đấu giá** là bắt buộc khi không mua, người vừa từ chối vẫn được trả giá.
- **Đủ bộ chưa xây: thuê ×2**, kể cả khi một ô khác trong bộ đang thế chấp (ô thế chấp thì không thu).
- **Xây đều** và **bán đều**: chênh nhau tối đa 1 nấc. Có ô thế chấp trong bộ thì không được xây. Muốn thế chấp phải bán hết nhà của cả bộ.
- **Bán biệt thự** cần 4 nhà trong ngân hàng. Không đủ thì cả bộ phải hạ xuống mức ngân hàng còn đủ (`sellPlan`, `whole: true`), bán nửa giá.
- **Thế chấp** nhận nửa giá; chuộc trả 110% giá thế chấp. Bến và tiện ích đang thế chấp vẫn được tính vào số lượng để tăng tiền thuê ô khác.
- **Tiện ích**: 40 lần (có 1) hoặc 100 lần (có 2) tổng xúc xắc. Lá "tiện ích gần nhất" thì tung lại và luôn nhân 100.
- **Phá sản** chỉ khi bán hết nhà và thế chấp hết đất vẫn không đủ trả (`SG.liquid`).
- **Phá sản vì nợ người khác**: nhà bán nửa giá, tiền, đất và giấy bảo lãnh về chủ nợ. **Vì nợ ngân hàng**: gỡ thế chấp rồi đấu giá từng ô.
- **Lùi 3 ô** hay **bị bắt vào khám** không được tiền qua Bến Thành.
- **Giao dịch**: tiền, đất, giấy bảo lãnh. Cụm còn nhà thì phải bán hết nhà mới được đổi.
- **Nhận đất đang thế chấp**: chuộc ngay 110% hoặc nộp 10% rồi giữ. Lô đi vòng rồi quay lại trong lúc chờ hỏi thì chỉ hỏi một lần (`askMort`).

## Ba nhịp chơi (`G.mode`)
- **Tới Cùng** (`last`, mặc định): như Nhanh nhưng **không giới hạn vòng** (`G.cap = 0`), chơi tới khi còn một người.
- **Nhanh** (`fast`): mỗi người được chia 2 ô và trả đúng giá; có xúc xắc Xe Lam từ vòng 2; dừng sau 45 vòng.
  - Mặt 1, 2, 3: cộng vào nước đi. Ông Phú Hộ (2 mặt): đi xong thì tới ô đất trống kế tiếp để mua hoặc đấu giá; hết đất trống thì tới ô kế tiếp phải trả tiền thuê. Xe Lam (1 mặt): chọn viên 1, viên 2 hoặc tổng.
  - Đôi chỉ xét hai viên thường. Ba viên giống nhau: tới ô nào cũng được rồi hết lượt, không tính là đôi. Không dùng viên này khi tung tìm đôi trong khám.
- **Cổ Điển** (`classic`): hai xúc xắc, không chia đất, dừng sau 80 vòng.
- Hết số vòng (luôn dừng ở cuối một vòng để ai cũng đi đủ lượt): tài sản ròng cao nhất thắng (`SG.worth`: tiền + giá đất, đất thế chấp tính nửa, nhà theo giá xây).
- Kết quả nằm trong `G.result` = `{ reason, winners, rank }`. Bằng tài sản thì so tiền mặt, rồi số bộ màu; bằng cả ba thì đồng hạng. Người phá sản xếp dưới, ai trụ lâu hơn đứng trên.
- Chống bế tắc: hết đất trống mà nhiều vòng liền không ai lập được bộ (`G.still`) thì máy dễ tính dần khi đổi đất (`SG.thaw`). Kho hết nhà phố mà 10 vòng không ai xây được gì: máy bán nhà ở các bộ rẻ, dồn cho một bộ lên hẳn biệt thự (`regroup` trong `ai.js`).

## Luật nhà (công tắc ở màn bắt đầu, `G.rule`)
- `speed` Xúc xắc Xe Lam (mặc định bật, trừ Cổ Điển).
- `fest` Lễ Hội (mặc định bật, trừ Cổ Điển): dừng ở Thảo Cầm Viên hoặc rút lá Lễ Hội thì chọn một ô của mình, tiền thuê ×2 tới khi Lễ Hội dời đi. Cả bàn chỉ một ô (`G.fest`). Đang chọn ô (`G.phase === 'fest'`) thì chưa bán, chưa thế chấp được: đem cầm ô cuối cùng là hết chỗ chọn, ván đứng luôn (`gate` trong `engine.js`).
- `pot` Hũ Thảo Cầm Viên: thuế, phạt và tiền thẻ vào hũ, ai dừng ô 20 thì lấy. Bật hũ thì ô 20 không mở Lễ Hội nữa.
- `go2` dừng đúng Bến Thành nhận 4.000đ. `noAuc` không mua thì bỏ qua, không đấu giá.

## Khác sách luật, làm cho gọn
- Người đi đầu chọn ngẫu nhiên thay vì tung xúc xắc. Đấu giá xoay vòng từng người, bước 100đ.
- Xúc xắc Xe Lam dùng từ vòng 2 cho mọi người (sách: sau khi mỗi người qua ô xuất phát lần đầu).
- Xây và chuộc chỉ trong lượt mình, nên không có cảnh hai người tranh căn nhà cuối cùng.
- Quên đòi tiền thuê không tồn tại: máy luôn tự thu.

## Máy
Chỉ dùng thông tin công khai, không đọc `G.decks`, `G.dseed`. Xúc xắc: chơi thật dùng `crypto.getRandomValues` bỏ phần dư (đúng 1/6 mỗi mặt), chạy với `seed` thì dùng dãy riêng `G.dseed`, không dính tới quyết định của ai.
- Định giá theo xác suất đứng ở mỗi ô (`SG.PROB`), tiền thuê trong tầm 2–12 ô (`SG.danger`), giá trị cả bộ màu (`estate`).
- `SG.judge` chấm giao dịch: nhận, từ chối, hoặc mặc cả (`counter`). Mỗi máy chỉ gạ đổi 3–4 lượt một lần và nhớ 5 vòng điều bạn vừa từ chối (`G.no`).

- Đo sức máy ở nhịp Tới Cùng, bốn người (400 ván mỗi dòng, ngang sức là 25%): người chơi thường (mua hết ô đủ tiền, đủ bộ thì xây) gặp ba máy Dễ thắng 65%, ba máy Trung bình 15%, ba máy Khó 9%.

## Test
- `tests/saigon-rules.test.js`: từng tình huống theo sách luật, cả bảng tung thêm ở trên, xúc xắc công bằng, máy không nhìn trộm.
- `tests/saigon-money.test.js` (S26, S27): mọi khoản tiền, kể cả số ghi trên Sổ Đỏ, thẻ và hướng dẫn ở hai thứ tiếng, bằng bảng gốc nhân hệ số.
- `tests/saigon-sim.test.js`: ván máy đấu máy, có trọng tài riêng (`tests/saigon-referee.js`) soát từng nước.
- `tests/saigon-matrix.test.js` (S21): 1.056 ván quét 96 tổ hợp luật. `tests/saigon-trade.test.js` (S22, S23): bảy thế đổi đất chơi tới cùng, 400 ván ngẫu nhiên có người bấm bừa.
- `tests/saigon-edge.test.js` (S25): 600 ván ngẫu nhiên, nửa số ván từ thế dị (hết tiền, thế chấp gần hết, kho cạn nhà, cả bàn trong khám). Sau mỗi nước, `tests/saigon-shadow.js` tính lại từng đồng chỉ từ các sự kiện `G.ev`.
- `npm run soak 10`: như trên nhưng 10 phút với ván mới mỗi lần; gặp lỗi thì in lệnh dựng lại đúng ván đó. `SOAK=10 npx playwright test monkey`: bấm bừa trên giao diện thật.
- `tests/saigon-abuse.test.js`: số âm, số lẻ, bấm sai lượt, giao dịch gian lận.
- `tests/e2e/saigon.spec.js`: giao diện thật, ảnh bản đồ, giàn giáo, emoji, mất đồ hoạ 3D.

## Nguồn
- Hasbro, sách luật Monopoly C1009: https://consumercare.hasbro.com/api/download/C1009_en-us
- Xúc xắc thứ ba: https://en.wikibooks.org/wiki/Monopoly/The_Speed_Die · Luật chung: https://en.wikibooks.org/wiki/Monopoly/Official_Rules
- Giá và tiền thuê từng ô: https://en.wikibooks.org/wiki/Monopoly/Properties_reference · https://falstad.com/monopoly.html
- Thẻ, bản 2008–2021: https://www.monopolyland.com/list-monopoly-chance-community-chest-cards/
- Luật giấy của xúc xắc thứ ba (chép lại): https://www.buffalolib.org/sites/default/files/gaming-unplugged/desc/42%20Monopoly%20with%20Speed%20Dice%20Description.pdf
- Cờ tỉ phú Việt Nam (vốn 1.500, lương 200, phạt 50, chuộc +10%, bán nhà nửa giá): https://cotyphuvietnam.wordpress.com/ · https://luatchoi.edu.vn/co-ty-phu
