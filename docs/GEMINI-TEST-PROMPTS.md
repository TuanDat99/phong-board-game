# Lời nhắn soạn sẵn để nhờ Gemini test

Chủ dự án chép nguyên khối chữ trong khung rồi gửi cho Gemini. Claude Code soạn, cập nhật 25/12/2026.

| Lời nhắn | Gửi khi nào | Trạng thái |
|---|---|---|
| A. Test luật Phố Geisha | | Xong 25/12, Claude đã soát: đạt |
| **B. Soát giao diện mới của Phố Geisha** | **Gửi được ngay** | Chờ gửi |
| C. Vẽ hai tranh còn thiếu | Khi Gemini có lại lượt tạo ảnh | Chờ gửi |

## A. Test luật Phố Geisha

```
Trong dự án Phong Board Game, hãy viết file tests/geisha-edge.test.js theo Phần 4 mục 1 (G-S1 tới G-S4) của docs/GEISHA-QA-1000-AND-UI-REDESIGN-PLAN.md. Dùng lại script giả lập 1.000 trận bạn vừa chạy (geisha-qa-1000.js).

Yêu cầu:
- Dùng node:test và node:assert, nạp engine như tests/engines.test.js. Tên test và thông báo lỗi bằng tiếng Việt.
- Lỗi nào cũng in kèm seed, cấp độ và số vòng để dựng lại được ván đó.
- Mặc định 300 trận, cả file chạy dưới 10 giây. Đặt SOAK=1 thì chạy 1.000 trận trở lên.
- Trọng tài tự tính điểm lại từ đầu, không gọi HK.tally hay hàm chấm điểm của engine.
- Thời gian nghĩ của cấp khó: chỉ báo lỗi khi vượt 2 giây, vì lúc test chạy song song máy chậm hơn nhiều.
- Thử làm hỏng luật ở một bản sao của engine (đổi 11 điểm thành 10, bỏ quy tắc hòa giữ dấu, cho 4 Geisha thắng trước 11 điểm) và ghi lại test nào bắt được từng lỗi. Lỗi nào không test nào bắt thì viết thêm.
- Thêm file vào lệnh "test" trong package.json. Chạy npm test và npx eslint . --max-warnings 0, cả hai phải sạch.

Không sửa games/geisha/, tests/e2e/, docs/rules/ vì Claude Code đang làm ở đó. Thấy engine sai luật thì ghi lại, đừng tự sửa. Không commit, không push.

Xong thì ghi vào mục 5 của docs/HANDOFF.md: số trận, số lỗi kèm seed, bảng "luật bị làm hỏng / test bắt được", thời gian chạy.
```

## B. Soát giao diện mới của Phố Geisha

```
Claude Code vừa làm xong thẻ Geisha mới, bảng kết quả mới và các cô cử động trên thẻ. Đọc mục 6 mới nhất trong docs/HANDOFF.md rồi soát trên Chrome thật. Mở bằng máy chủ riêng ở cổng 8150 (node tools/serve.js 8150 --no-open), không dùng 8080 và 8123.

Soát ở 1366x768, 1280x720, 1536x864 và 390x844, cả tiếng Việt lẫn ?lang=en:
1. Chơi trọn ít nhất 20 ván bằng cách bấm nút thật, có ván kéo dài từ 3 vòng trở lên. Ván nào đứng quá 15 giây không có nút để bấm là lỗi.
2. Bảng kết quả: so từng tỷ số, nhãn, số Geisha, số điểm và người đi trước vòng sau với kết quả bạn tự tính từ HKUI.state(). Ép đủ các thế: cướp chủ, hòa giữ dấu, hòa 0-0, chưa ai, 11 điểm thắng 4 Geisha (cả khi bạn thắng lẫn khi máy thắng).
3. Cuối vòng bấm "Xem lại bàn", mở Sổ ghi, Hướng dẫn, đổi âm thanh, mở lại bảng, rồi sang vòng sau. Thử theo nhiều thứ tự và bấm đúp.
4. Bấm nút Ván mới ở mọi thời điểm: đang chia bài, đang chọn quà, đang chấm điểm, đang xem lại bàn. Ván mới phải sạch dấu và không sót chữ bay.
5. Chụp từng cô lúc đang cử động, soi mặt, tay và đạo cụ có bị méo không. Ghi tên cô và mốc giây.
6. Đo số khung hình mỗi giây lúc bốn cô cùng nhận quà và lúc thắng ván. Dưới 50 là phải báo.
7. Mở thẳng games/geisha/index.html không qua máy chủ, và mở với chế độ giảm chuyển động: vẫn chơi được, không báo lỗi trong bảng điều khiển.

Không sửa code, không commit. Mỗi lỗi ghi vào mục 5 của docs/HANDOFF.md: cỡ màn hình, các bước dựng lại, thấy gì, đáng lẽ phải thế nào, kèm ảnh chụp. Xếp lỗi làm đứng ván lên đầu.
```

## C. Vẽ hai tranh còn thiếu

```
Vẽ trạng thái "được thích" cho hai cô còn thiếu của Phố Geisha: Lan (assets/art/hk1.jpg) và Đào (assets/art/hk3.jpg). Dùng ảnh gốc làm ảnh mẫu, giữ nguyên từng nét tóc, áo, đạo cụ, nền và khung; chỉ đổi nét mặt thành cười tươi, má hồng, như đã làm với hk0-fav.jpg.

Lưu hk1-fav.jpg và hk3-fav.jpg cỡ 600x900 vào assets/art/. Chồng lên ảnh gốc để kiểm tra: phần ngoài khuôn mặt không được lệch quá 1 điểm ảnh. Ghi nguồn vào docs/CREDITS.md và một dòng vào mục 5 của docs/HANDOFF.md. Claude Code sẽ bật hai tranh này trong code.
```
