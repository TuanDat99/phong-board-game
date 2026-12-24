# Kế Hoạch Thiết Kế & Phát Triển: SaiGonMonopoly (Sài Gòn 197x)

> Tài liệu quy hoạch tổng thể cho game thứ 4 trong **Phòng Board Game**: **SaiGonMonopoly** — Cờ Tỷ Phú 4 người chơi (1 người + 3 máy, 3 cấp độ Dễ / Trung bình / Khó) mang phong cách **Sài Gòn hoài cổ thập niên 1970 (Hòn Ngọc Viễn Đông)**, lấy cảm hứng thẩm mỹ thủ công từ **Saigonopoly** kết hợp luật chuẩn **Monopoly quốc tế** và tùy chọn **Luật Nhà Việt Nam**.
>
> *Nguyên tắc bản quyền (theo `.claude/skills/new-board-game/SKILL.md`): Tên hiển thị trong bản thiết kế theo đề xuất người dùng là `SaiGonMonopoly` (có thể giữ phụ đề `Sài Gòn 197x`); toàn bộ tranh vẽ, SVG quân cờ, bản đồ sông Sài Gòn, lời thẻ bài, dàn nhân vật và bố cục đều được sáng tạo mới cho dự án — không sao chép nguyên văn hay đồ họa của sản phẩm thương mại.*

---

## 1. Định Danh Game & Phong Cách Nghệ Thuật (Sài Gòn 197x)

### 1.1 Định danh dự án
- **Tên game**: **`SaiGonMonopoly`** *(phụ đề: Sài Gòn Hoài Cổ 197x)*
- **Thư mục dự án đề xuất**: `games/saigon/` (biến toàn cục `window.SG`, `window.SGArt`, `window.SGUI`).
- **Số người chơi**: **2 đến 4 người** (mặc định **4 người**: Bạn + 3 máy Sài Gòn; hỗ trợ 2–4 người ở Lobby).
- **3 cấp độ máy**: `Dễ` · `Trung bình` · `Khó`.

### 1.2 Ngôn ngữ thị giác — Bảng Màu Tổng Thể Đông Dương Sáng Thanh Lịch (Overview Palette)
Theo đúng tông màu overview **Vintage Saigon-Opoly** kết hợp nét thủ công **Saigonopoly 197x**: **sáng, thoáng, sang trọng, nổi bật quân cờ & công trình 3D** (tránh nền đen quá nặng):

| Thành phần | Thiết kế chi tiết | Mã màu chuẩn (CSS tokens) |
| :--- | :--- | :--- |
| **Nền bàn ngoài (Tabletop)** | Mặt bàn **gỗ sồi sáng mật ong** ấm áp, 4 góc chìm hoa văn **kỷ hà chữ Vạn Đông Dương** màu kem nhạt. | Gỗ sồi sáng `#b89776` → `#9b795a`, hoa văn góc `#f3e7ce` (opacity `0.35`) |
| **Khung bàn cờ 2 lớp đặc trưng** | • **Viền ngoài**: **Xanh cổ vịt / Xanh ngọc Đông Dương** có đường chỉ kỷ hà chữ Vạn màu vàng kem.<br>• **Viền trong** (ngăn 40 ô đất với lòng bản đồ): **Đỏ son sơn mài** sắc nét — tạo độ tương phản kinh điển của mỹ thuật Đông Dương! | Viền ngoài xanh ngọc `#1f5c59`, chỉ kỷ hà `#e5d2a3`, viền trong đỏ son `#a92822` |
| **Lòng bàn trung tâm (2 tùy chọn ảnh đã vẽ sẵn)** | • **Mặc định (Đông Dương sáng)**: Bản đồ phố cổ & cảng sông Sài Gòn khắc mực sepia trên **giấy cotton kem sáng** (`assets/art/sg-board-sepia.jpg`) — dịu mắt, làm nổi rực rỡ nhà 3D, xúc xắc & quân cờ.<br>• **Tùy chọn gỗ khắc**: Bản đồ **gỗ sồi khắc laser sông xanh ngọc** (`assets/art/sg-board-wood.jpg`). | Giấy kem sepia `#f2e7ce`, mực sepia `#4a3420` *(hoặc gỗ sồi `#cfa972` + sông `#276a74`)* |
| **40 Ô đất viền ngoài (lưới 11×11)** | 4 ô góc tỉ lệ `1.5×` ô thường. Nền **giấy cotton kem sáng** `#f6efd9`, đầu ô có khung kỷ hà Đông Dương / **mái hiên sọc 3D** theo màu cụm, giữa ô có ảnh/nét khắc sepia phố cổ. **Ô 10 (Khám Chí Hòa)** tách rõ 2 vùng: hành lang ngoài *"Thăm nuôi"* và ô song sắt *"Tạm giam"*. | Nền ô `#f6efd9`, chữ `#2b1d12`, đường kẻ ô `#6d5539` |
| **8 Màu cụm phố (tông Đông Dương sáng – trầm hài hòa)** | Dễ phân biệt nhanh trên nền kem sáng: Nâu trà `#7c5234`, Xanh cổ vịt `#267a73`, Hồng mận `#9e4469`, Cam đất `#d47431`, Đỏ son `#b83226`, Vàng chanh cổ `#d6b23e`, Xanh lá dịu `#4a8c5b`, Xanh coban cổ `#2b5c8f`. | Kèm ký hiệu/số cụm nhỏ để dễ nhận diện |
| **Sổ Đỏ (Title Deed) & Thẻ Rút** | • **Sổ Đỏ / Bằng Khoán**: giấy cotton kem `#f7f0dc`, đầu thẻ có **khung kỷ hà chữ Vạn Đông Dương + dải băng cong** màu cụm, tên đường 197x + *(chú thích tên nay)* + tranh sepia phố cổ + bảng tiền thuê.<br>• **Thẻ `Cơ Hội (?)`**: lưng xanh rêu `#1d4a44` viền đỏ son + tam giác đỏ son dấu `?` vàng đính sao đỏ; mặt trước giấy kem + tranh khắc sepia Sài Gòn 197x.<br>• **Thẻ `Xổ Số Kiến Thiết`**: lưng **tia nắng đỏ son – xanh ngọc cổ** + chữ vàng `XỔ SỐ KIẾN THIẾT`; mặt trước kiểu tờ vé số/cuộn giấy cổ có khuyết góc & tranh sepia. | Đỏ son `#b83226`, xanh rêu `#1d4a44`, xanh ngọc `#1e6f73`, vàng nghệ `#e2a83b`, kem báo `#f6efd9` |
| **Quân xây dựng (SVG/3D nổi)** | • **Nhà (32 căn)**: *Tiệm phố / Nhà mái tôn Sài Gòn* (xanh lam / xanh ngọc cổ, mái dốc nhỏ).<br>• **Khách sạn (12 căn)**: *Biệt thự Pháp cổ / Thương xá 2 tầng* (mái ngói đỏ son).<br>• Ghim **bộ đếm tồn kho Ngân hàng** (`🏠 32 · 🏛 12`) trên mép bàn. | Tương phản cực tốt trên nền ô kem sáng |
| **Tiền giấy Sài Gòn xưa** | Giấy bạc khổ ngang tỉ lệ `2.1 : 1` in chìm bản đồ & Chợ Bến Thành sepia, khung guilloché Đông Dương, 7 mệnh giá (`100đ`, `200đ`, `500đ`, `1.000đ`, `2.000đ`, `5.000đ`, `10.000đ`). **Vốn đầu ván `15.000đ`, qua Bến Thành `+2.000đ`** (đúng 10× Monopoly quốc tế). | 7 tông cổ thanh lịch: nâu đá, xanh rêu, tím huế, đỏ đất, xanh cổ vịt, xanh chàm, vàng kem |
| **Typography** | Tiêu đề & biển hiệu: `Playfair Display` + `Rokkitt` (đã có sẵn offline trong `assets/fonts/`). Nội dung Sổ Đỏ/thẻ: `EB Garamond` & `Be Vietnam Pro`. | — |

---

## 2. Dàn Nhân Vật Sài Gòn 197x & Quân Cờ Đặc Trưng

Người chơi chọn **1 trong 6 nhân vật** ở màn hình Lobby (3 máy còn lại tự động chọn 3 nhân vật khác nhau, không trùng màu hay quân cờ). Mỗi nhân vật gồm: **chân dung vẽ phong cách áp phích retro Sài Gòn 197x**, **quân cờ SVG 3D đặc trưng đi trên bản đồ**, và **bộ câu thoại đời thường Sài Gòn xưa** khi tung đôi, mua đất, thu tiền thuê hoặc vào Khám Chí Hòa.

| # | Nhân vật | Bối cảnh Sài Gòn 197x | Quân cờ (Token 3D) | Màu đại diện | Câu thoại đặc trưng (ví dụ) |
| :-: | :--- | :--- | :--- | :---: | :--- |
| 1 | **Cô Ba Tự Do** | Tiểu thư áo dài chít eo, kính râm mắt mèo, hay dạo Thương xá Tax và phòng trà. | **Xe Vespa cổ** *(màu đỏ son)* | Đỏ son `#c43d2b` | *"Đường Tự Do này để tôi giữ nha!"*, *"Gửi tiền thuê nhẹ nhàng thôi nghen!"* |
| 2 | **Chú Tư Chợ Lớn** | Thương gia vải vóc & trà tàu hào sảng ở Chợ Bình Tây, giỏi tính sổ bàn tính. | **Bàn tính gỗ / Ấm trà tàu** | Vàng nghệ `#d89a32` | *"Buôn may bán đắt! Mảnh đất này có lộc lắm!"*, *"Đấu giá thì chú không ngán đâu!"* |
| 3 | **Anh Hai Xe Lam** | Tài xế xe lam Lambretta chạy tuyến Bến Thành – Chợ Lớn, rành từng con hẻm. | **Xe Lam 3 bánh cổ** | Xanh ngọc `#1e6f73` | *"Lên xe lam anh chở một vòng Sài Gòn!"*, *"Pành pành! Tới bến rồi bà con ơi!"* |
| 4 | **Ký Giả Công Lý** | Phóng viên báo giấy mặc sơ mi cổ bẻ, đeo máy ảnh phim đi săn tin phố thị. | **Máy ảnh phim cổ** | Xanh chàm `#2d384a` | *"Tin nóng trang nhất: vừa chốt xong lô đất vàng!"*, *"Ghi sổ ngay vụ này!"* |
| 5 | **Cậu Út Cà Phê Vợt** | Chủ quán cà phê kho hẻm nhỏ, ngồi ghế đẩu nghe radio cải lương buổi sáng. | **Ghế đẩu nhựa & Ly cà phê vợt** *(tri ân tinh thần Saigonopoly)* | Nâu cà phê `#7c4a2b` | *"Ngồi ghế đẩu làm ly cà phê kho rồi tính tiếp!"*, *"Sáng giờ đắt khách quá trời!"* |
| 6 | **Danh Ca Phòng Trà** | Giọng ca vàng tân nhạc nổi tiếng tại các phòng trà Quận 1 thập niên 70. | **Đĩa than & Micro cổ** | Tím mận `#7c3f6b` | *"Đêm nay hát xong là đủ tiền cất biệt thự!"*, *"Mời ghé phòng trà ủng hộ nhé!"* |

> **Thiết kế công bằng**: Ở chế độ chuẩn, 6 nhân vật khác nhau về hình ảnh, quân cờ và lời thoại (không cộng chỉ số để giữ cân bằng chuẩn Monopoly). Có thể thêm tùy chọn mở rộng ở giai đoạn sau: **"Tài lẻ Sài Gòn"** (mỗi nhân vật có 1 hiệu ứng rất nhẹ chỉ dùng 1 lần/ván, mặc định tắt).

---

## 3. Bản Đồ 40 Ô Sài Gòn 197x (Chuẩn Toán Học Monopoly Quốc Tế)

Sắp xếp theo chiều kim đồng hồ bắt đầu từ góc phải dưới (**Ô 0: Chợ Bến Thành**), đi qua các khu dân cư bình dân → Chợ Lớn → Phố học trò & ẩm thực → Khu phòng trà & kiến trúc Pháp → Đại lộ trung tâm Quận 1.

*Ghi chú UX*: Trên mặt bàn hiển thị **tên 197x ngắn gọn**; khi mở **Sổ Đỏ (Title Deed)** có dòng chú thích nhỏ *(nay là đường...)* và 1 câu lịch sử Sài Gòn 1970 để người chơi trẻ vẫn thấy gần gũi và thú vị.

### Bảng thông số đầy đủ 40 ô (đơn vị: đồng — tỉ lệ đúng 10× Monopoly chuẩn)

| Ô | Loại / Cụm | Tên 197x (Chú thích tên nay) | Giá mua | Nhà/BT | Thuê đất | 1 nhà | 2 nhà | 3 nhà | 4 nhà | Biệt thự | Thế chấp |
| :-: | :--- | :--- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **0** | **Góc — Xuất phát** | **Chợ Bến Thành** *(Đi qua/dừng nhận +2.000đ)* | — | — | — | — | — | — | — | — | — |
| 1 | 🟤 Nâu (1/2) | **Đường Xóm Chiếu** *(Quận 4)* | 600 | 500 | 20 | 100 | 300 | 900 | 1.600 | 2.500 | 300 |
| 2 | 🎟 Xổ Số | **Xổ Số Kiến Thiết** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 3 | 🟤 Nâu (2/2) | **Bến Bình Đông** *(Trên bến dưới thuyền)* | 600 | 500 | 40 | 200 | 600 | 1.800 | 3.200 | 4.500 | 300 |
| 4 | 🏛 Thuế | **Thuế Môn Bài** *(Nộp 2.000đ)* | — | — | — | — | — | — | — | — | — |
| 5 | 🚢 Bến (1/4) | **Bến Bạch Đằng** *(Buýt sông & Đò ngang)* | 2.000 | — | 250 / 500 / 1.000 / 2.000 *(theo 1–4 bến)* | — | — | — | — | — | 1.000 |
| 6 | 🩵 Xanh lơ (1/3) | **Đường Đồng Khánh** *(Trần Hưng Đạo B)* | 1.000 | 500 | 60 | 300 | 900 | 2.700 | 4.000 | 5.500 | 500 |
| 7 | ❓ Cơ Hội | **Cơ Hội** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 8 | 🩵 Xanh lơ (2/3) | **Tổng Đốc Phương** *(Châu Văn Liêm)* | 1.000 | 500 | 60 | 300 | 900 | 2.700 | 4.000 | 5.500 | 500 |
| 9 | 🩵 Xanh lơ (3/3) | **Chợ Bình Tây** *(Phố cổ Chợ Lớn)* | 1.200 | 500 | 80 | 400 | 1.000 | 3.000 | 4.500 | 6.000 | 600 |
| **10** | **Góc — Tù** | **Khám Chí Hòa** *(Thăm nuôi / Tạm giam)* | — | — | — | — | — | — | — | — | — |
| 11 | 🩷 Hồng (1/3) | **Phan Thanh Giản** *(Điện Biên Phủ)* | 1.400 | 1.000 | 100 | 500 | 1.500 | 4.500 | 6.250 | 7.500 | 700 |
| 12 | ⚡ Tiện ích (1/2) | **Điện Lực Chợ Quán** *(40đ / 100đ × xúc xắc)* | 1.500 | — | 40× / 100× | — | — | — | — | — | 750 |
| 13 | 🩷 Hồng (2/3) | **Trương Minh Giảng** *(Lê Văn Sỹ)* | 1.400 | 1.000 | 100 | 500 | 1.500 | 4.500 | 6.250 | 7.500 | 700 |
| 14 | 🩷 Hồng (3/3) | **Đường Hiền Vương** *(Võ Thị Sáu)* | 1.600 | 1.000 | 120 | 600 | 1.800 | 5.000 | 7.000 | 9.000 | 800 |
| 15 | 🚂 Bến (2/4) | **Ga Xe Lửa Sài Gòn** *(Ga trung tâm xưa)* | 2.000 | — | 250 / 500 / 1.000 / 2.000 | — | — | — | — | — | 1.000 |
| 16 | 🟠 Cam (1/3) | **Đường Nguyễn Trãi** *(Phố tiệm vải & quán ăn)* | 1.800 | 1.000 | 140 | 700 | 2.000 | 5.500 | 7.500 | 9.500 | 900 |
| 17 | 🎟 Xổ Số | **Xổ Số Kiến Thiết** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 18 | 🟠 Cam (2/3) | **Đường Võ Tánh** *(Khu Bùi Thị Xuân / Ngã Sáu)* | 1.800 | 1.000 | 140 | 700 | 2.000 | 5.500 | 7.500 | 9.500 | 900 |
| 19 | 🟠 Cam (3/3) | **Phan Đình Phùng** *(Nguyễn Đình Chiểu)* | 2.000 | 1.000 | 160 | 800 | 2.200 | 6.000 | 8.000 | 10.000 | 1.000 |
| **20** | **Góc — Nghỉ** | **Thảo Cầm Viên** *(Dạo mát miễn phí)* | — | — | — | — | — | — | — | — | — |
| 21 | 🔴 Đỏ (1/3) | **Hồng Thập Tự** *(Nguyễn Thị Minh Khai)* | 2.200 | 1.500 | 180 | 900 | 2.500 | 7.000 | 8.750 | 10.500 | 1.100 |
| 22 | ❓ Cơ Hội | **Cơ Hội** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 23 | 🔴 Đỏ (2/3) | **Đường Pasteur** *(Phố biệt thự & hàng me)* | 2.200 | 1.500 | 180 | 900 | 2.500 | 7.000 | 8.750 | 10.500 | 1.100 |
| 24 | 🔴 Đỏ (3/3) | **Đường Duy Tân** *(Phạm Ngọc Thạch – Hồ Con Rùa)* | 2.400 | 1.500 | 200 | 1.000 | 3.000 | 7.500 | 9.250 | 11.000 | 1.200 |
| 25 | 🚌 Bến (3/4) | **Bến Xe Miền Tây** *(Xe đò lục tỉnh)* | 2.000 | — | 250 / 500 / 1.000 / 2.000 | — | — | — | — | — | 1.000 |
| 26 | 🟡 Vàng (1/3) | **Đường Gia Long** *(Lý Tự Trọng)* | 2.600 | 1.500 | 220 | 1.100 | 3.300 | 8.000 | 9.750 | 11.500 | 1.300 |
| 27 | 🟡 Vàng (2/3) | **Đường Hai Bà Trưng** *(Phố chợ Tân Định – Q.1)* | 2.600 | 1.500 | 220 | 1.100 | 3.300 | 8.000 | 9.750 | 11.500 | 1.300 |
| 28 | 📮 Tiện ích (2/2) | **Bưu Điện Sài Gòn** *(40đ / 100đ × xúc xắc)* | 1.500 | — | 40× / 100× | — | — | — | — | — | 750 |
| 29 | 🟡 Vàng (3/3) | **Đường Công Lý** *(Nam Kỳ Khởi Nghĩa)* | 2.800 | 1.500 | 240 | 1.200 | 3.600 | 8.500 | 10.250 | 12.000 | 1.400 |
| **30** | **Góc — Vào Tù** | **Vào Khám Chí Hòa** *(Đi thẳng ô 10, không +2.000đ)* | — | — | — | — | — | — | — | — | — |
| 31 | 🟢 Lục (1/3) | **Đại Lộ Lê Lợi** *(Phố sách & thương mại)* | 3.000 | 2.000 | 260 | 1.300 | 3.900 | 9.000 | 11.000 | 12.750 | 1.500 |
| 32 | 🟢 Lục (2/3) | **Đại Lộ Thống Nhất** *(Lê Duẩn – Dinh Độc Lập)* | 3.000 | 2.000 | 260 | 1.300 | 3.900 | 9.000 | 11.000 | 12.750 | 1.500 |
| 33 | 🎟 Xổ Số | **Xổ Số Kiến Thiết** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 34 | 🟢 Lục (3/3) | **Đại Lộ Nguyễn Huệ** *(Chợ Hoa & Tòa Đô Chánh)* | 3.200 | 2.000 | 280 | 1.500 | 4.500 | 10.000 | 12.000 | 14.000 | 1.600 |
| 35 | 🚌 Bến (4/4) | **Bến Xe Miền Đông** *(Trạm xe khách & xe lam)* | 2.000 | — | 250 / 500 / 1.000 / 2.000 | — | — | — | — | — | 1.000 |
| 36 | ❓ Cơ Hội | **Cơ Hội** *(Rút 1 lá)* | — | — | — | — | — | — | — | — | — |
| 37 | 🔵 Hoàng gia (1/2) | **Thương Xá Tax** *(Góc Lê Lợi – Nguyễn Huệ)* | 3.500 | 2.000 | 350 | 1.750 | 5.000 | 11.000 | 13.000 | 15.000 | 1.750 |
| 38 | 💎 Thuế | **Thuế Xa Xỉ Phẩm** *(Nộp 1.000đ)* | — | — | — | — | — | — | — | — | — |
| 39 | 🔵 Hoàng gia (2/2) | **Đường Tự Do** *(Đồng Khởi – Hòn Ngọc Viễn Đông)* | 4.000 | 2.000 | 500 | 2.000 | 6.000 | 14.000 | 17.000 | 20.000 | 2.000 |

---

## 4. Bộ Thẻ Đầy Đủ Đậm Chất Sài Gòn 1970 (16 `Cơ Hội` + 16 `Vận Hội / Xổ Số Kiến Thiết` + Gói Mở Rộng `Lễ Hội`)

Đối chiếu chuẩn **100% phân bổ 16 lá Chance + 16 lá Community Chest của Monopoly Cổ Điển quốc tế** (giữ nguyên xác suất & cân bằng kinh tế `×10đ`), viết lại trọn bộ bằng **câu chuyện, địa danh và nhịp sống Sài Gòn 1970**, kèm **hình minh họa sepia gợi ý** và **hiệu ứng hình ảnh/âm thanh riêng** cho từng nhóm thẻ!

### 4.1 Đầy đủ 16 lá `Cơ Hội (?)` (Chance — Tông xanh rêu, đỏ son & dấu `?` vàng)

| Mã | Tên thẻ & Câu chuyện Sài Gòn 1970 | Hiệu ứng luật chuẩn | Minh họa sepia & Hiệu ứng (FX) |
| :-: | :--- | :--- | :--- |
| `CH-01` | **Xe lam đưa bạn về thẳng Chợ Bến Thành!** *(Nhận trợ cấp giao thương)* | Tiến tới ô `0` (Chợ Bến Thành), nhận `+2.000đ`. | Xe lam trước cửa Nam Bến Thành · Chuông chợ + tiền bay |
| `CH-02` | **Dạo phố Đường Tự Do** *(Ghé tiệm trà Continental & Thương xá)* | Tiến tới ô `39` (Đường Tự Do). | Đường Tự Do hàng me & áo dài · Quân cờ chạy nhanh |
| `CH-03` | **Hẹn cà phê Hồ Con Rùa** *(Tạt ngang Đường Duy Tân)* | Tiến tới ô `24` (Đường Duy Tân); nếu qua ô `0` nhận `+2.000đ`. | Tháp Hồ Con Rùa 1970 · Nhạc nhẹ + di chuyển |
| `CH-04` | **Ghé xóm Phan Thanh Giản** *(Thăm nhà sách & trường xưa)* | Tiến tới ô `11` (Phan Thanh Giản); nếu qua ô `0` nhận `+2.000đ`. | Phố cổ hàng me & xe đạp · Di chuyển |
| `CH-05` | **Du ngoạn tàu thủy Bến Bạch Đằng** *(Ngắm hoàng hôn sông Sài Gòn)* | Tiến tới ô `5` (Bến Bạch Đằng); nếu qua ô `0` nhận `+2.000đ`. | Tàu buýt sông Bến Bạch Đằng · Còi tàu thủy nhẹ |
| `CH-06` | **Bắt xe lam gấp ra Bến gần nhất! (Lá 1/2)** | Tiến tới **Bến giao thông gần nhất** (`5/15/25/35`); nếu có chủ phải trả **×2 tiền thuê** (qua ô `0` nhận `+2.000đ`). | Xe lam phóng nhanh · Tiếng còi xe lam "pành pành" |
| `CH-07` | **Chuyến xe đò tốc hành ra Bến gần nhất! (Lá 2/2)** | Tiến tới **Bến giao thông gần nhất** (`5/15/25/35`); nếu có chủ trả **×2 tiền thuê** (qua ô `0` nhận `+2.000đ`). | Xe đò lục tỉnh · Tiếng động cơ xe đò |
| `CH-08` | **Gửi điện tín / Kiểm tra công tơ điện** | Tiến tới **Tiện ích gần nhất** (`12` hoặc `28`); nếu có chủ, tung xúc xắc và trả **`100đ × tổng xúc xắc`** (qua ô `0` nhận `+2.000đ`). | Bưu điện Trung tâm Sài Gòn · Tiếng chuông điện tín |
| `CH-09` | **Kẹt xe lam giờ tan tầm — Lùi lại 3 bước!** | **Lùi 3 ô** (không nhận tiền nếu lùi qua ô `0`), xử lý ô dừng mới. | Ngã tư đông xe lam & xích lô · Hiệu ứng lùi bước |
| `CH-10` | **Giấy Bảo Lãnh Khám Chí Hòa** *(Giữ lại dùng hoặc đem giao dịch)* | Miễn án Khám Chí Hòa 1 lần *(không đưa lại đáy chồng cho tới khi dùng)*. | Con dấu sáp vàng · Dấu triện bay về thẻ nhân vật |
| `CH-11` | **Phóng xe Vespa ngược chiều — Vào Khám Chí Hòa!** | **Đi thẳng vào Khám (Ô 10)**, không qua Bến Thành, kết thúc lượt! | Bốt cảnh sát giao thông 1970 · **Còi hụ + Đèn xanh đỏ + Song sắt sập!** |
| `CH-12` | **Sơn sửa bảng hiệu vẽ tay & mái tôn nhà phố** | Trả Ngân hàng **`250đ` mỗi Nhà phố** và **`1.000đ` mỗi Biệt thự**. | Thợ vẽ biển hiệu Sài Gòn xưa · Bụi sửa chữa + tiền bay |
| `CH-13` | **Cổ tức hãng Xà Bông Cô Ba & Tiệm vải Chợ Lớn** | Nhận `+500đ` từ Ngân hàng. | Áp phích Xà bông Cô Ba · Tiền giấy bay về |
| `CH-14` | **Phạt đậu xe xích lô lấn vỉa hè Đường Tự Do** | Nộp Ngân hàng `150đ`. | Chiếc xích lô bên hàng me · Tiếng tuýt còi ngắn |
| `CH-15` | **Đắc cử Chủ tịch Hội Thương gia — Mời cả bàn chầu cà phê vợt & trà chiều!** | Trả **mỗi người chơi khác `500đ`**. | Quán cà phê vợt & ly cà phê sữa đá · Tiền chia về 3 phía |
| `CH-16` | **Hợp đồng cho thuê nhà kiểu Chú Hỏa đáo hạn!** | Nhận `+1.500đ` từ Ngân hàng. | Biệt thự Chú Hỏa cổ · Tiếng đếm tiền + tia sáng vàng |

### 4.2 Đầy đủ 16 lá `Vận Hội / Xổ Số Kiến Thiết` (Community Chest — Tông tia nắng đỏ son – xanh ngọc)

| Mã | Tên thẻ & Câu chuyện Sài Gòn 1970 | Hiệu ứng luật chuẩn | Minh họa sepia & Hiệu ứng (FX) |
| :-: | :--- | :--- | :--- |
| `VH-01` | **Tiến thẳng về Chợ Bến Thành!** *(Khai trương đầu năm)* | Tiến tới ô `0` (Chợ Bến Thành), nhận `+2.000đ`. | Cửa Nam Chợ Bến Thành · Chuông chợ + tiền bay |
| `VH-02` | **TRÚNG GIẢI ĐẶC BIỆT XỔ SỐ KIẾN THIẾT SÀI GÒN!** | Nhận ngay **`+2.000đ`** từ Kho bạc! | Tờ vé số Kiến Thiết 1970 · **Bắn pháo hoa rực trời + mưa tiền giấy!** |
| `VH-03` | **Đêm Gala Cải Lương & Tân Nhạc tại Nhà Hát Lớn** | Nhận `+1.000đ` từ Ngân hàng *(chuẩn bộ Community Chest từ 2008)*. | Mặt tiền Nhà Hát Lớn sáng đèn · Ánh đèn sân khấu + tiền bay về |
| `VH-04` | **Hốt hụi Quỹ Tết Nguyên Đán — Hội Hoa Xuân!** | Nhận `+1.000đ` từ Ngân hàng. | Chợ Hoa Xuân Đại lộ Nguyễn Huệ · **Pháo hoa nhỏ + cánh hoa mai vàng!** |
| `VH-05` | **Bán trọn lô lụa tơ tằm tại Chợ Bình Tây** | Nhận `+500đ` từ Ngân hàng. | Sạp vải Chợ Bình Tây · Tiền giấy bay về |
| `VH-06` | **Hoàn thuế Môn bài cuối năm** | Nhận `+200đ` từ Kho bạc. | Biên lai đóng dấu đỏ · Tiền bay |
| `VH-07` | **Mừng Tân Gia Căn Phố Mới — Hàng xóm mừng phong bì!** | **Thu mỗi người chơi khác `100đ`**! | Dãy nhà phố Sài Gòn xưa · Pháo giấy & phong bì bay về |
| `VH-08` | **Đáo hạn Bảo hiểm Hàng hải Cảng Sài Gòn** | Nhận `+1.000đ` từ Ngân hàng. | Tàu buôn cập Bến Nhà Rồng · Còi tàu + tiền bay |
| `VH-09` | **Nhuận bút viết bài cho Nhật báo Sài Gòn** | Nhận `+250đ` từ Ngân hàng. | Máy đánh chữ & sạp báo vỉa hè · Tiền bay |
| `VH-10` | **Đoạt Giải Nhì Cuộc Thi Áo Dài Thanh Lịch 1972!** | Nhận `+100đ` tiền thưởng. | Thiếu nữ áo dài bên Nhà thờ Đức Bà · Bung hoa giấy nhẹ |
| `VH-11` | **Giấy Bảo Lãnh Khám Chí Hòa** *(Giữ lại dùng hoặc đem giao dịch)* | Miễn án Khám Chí Hòa 1 lần. | Tem bảo lãnh cổ · Dấu sáp vàng bay về thẻ nhân vật |
| `VH-12` | **Lệnh Tạm Giam — Vào Khám Chí Hòa!** | **Đi thẳng vào Khám (Ô 10)**, không qua Bến Thành, kết thúc lượt! | Khám Chí Hòa bát giác · **Còi hụ + Đèn xanh đỏ + Song sắt sập!** |
| `VH-13` | **Khám bệnh & bốc thang thuốc Bắc phố Hải Thượng Lãn Ông** | Trả Ngân hàng `500đ`. | Tiệm thuốc Bắc Chợ Lớn · Tiền bay về Ngân hàng |
| `VH-14` | **Viện phí tại Nhà thương Chợ Rẫy** | Trả Ngân hàng `1.000đ`. | Khuôn viên Nhà thương cổ · Tiền bay về Ngân hàng |
| `VH-15` | **Đóng học phí trường Petrus Ký & Nữ sinh Gia Long** | Trả Ngân hàng `500đ` *(chuẩn bộ Community Chest từ 2008)*. | Cổng trường cổ Sài Gòn · Tiền bay về Ngân hàng |
| `VH-16` | **Lệ phí tu sửa vỉa hè, hàng me & mái hiên phố cổ** | Trả Ngân hàng **`400đ` mỗi Nhà phố** và **`1.150đ` mỗi Biệt thự**. | Góc phố Sài Gòn sau mưa · Bụi sửa chữa + tiền bay |

### 4.3 Gói Mở Rộng `Lễ Hội Sài Gòn 1970` (Tùy chọn ở Lobby — Mặc định Bật ở Chế Độ Nhanh!)
Để mang lại không khí lễ hội rộn ràng kiểu Cờ Tỷ Phú Việt Nam (nhưng giữ cân bằng chặt chẽ — **cả bàn chỉ có tối đa 1 ô Lễ Hội cùng lúc**!):
- **Kích hoạt**: Khi dừng tại ô **Thảo Cầm Viên (Ô 20)** (nếu đang bật chế độ Lễ Hội thay cho Hũ tiền) **HOẶC** trộn thêm **4 lá `Lễ Hội`** sau vào 2 chồng bài:
  1. `LH-01` **Hội Hoa Xuân Đại Lộ Nguyễn Huệ**: Chọn **1 ô đất của bạn** tổ chức Lễ Hội (`×2` tiền thuê cho tới khi Lễ Hội dời sang ô khác) → **treo dây đèn lồng 3D + bắn pháo hoa rợp trời!**
  2. `LH-02` **Đêm Trung Thu Phố Lồng Đèn Chợ Lớn**: Nhận `+500đ` tiền bán bánh trung thu + **bắn pháo hoa & thả đèn lồng vàng!**
  3. `LH-03` **Lễ Hội Sông Nước Bến Bạch Đằng**: Tiến tới Bến giao thông gần nhất, nhận thưởng `+300đ` + **pháo hoa phản chiếu trên sông Sài Gòn!**
  4. `LH-04` **Đêm Nhạc Phòng Trà Maxim's / Đêm Màu Hồng**: Chọn **1 ô đất của bạn** mở Đêm Hội Phòng Trà (`×2` tiền thuê) + **bắn pháo hoa & ánh đèn sân khấu!**

---

## 5. Hệ Thống Luật Chuẩn Quốc Tế & 3 Chế Độ Nhịp Độ

### 5.1 Các luật chuẩn Hasbro Monopoly (đảm bảo chặt chẽ, không lỗi biên)
1. **Đấu giá bắt buộc (Auction)**: Khi dừng ở ô đất/bến/tiện ích chưa có chủ mà bấm **"Bỏ qua / Đấu giá"**, Ngân hàng lập tức mở đấu giá cho **tất cả người chơi còn sống** (kể cả người vừa bỏ qua), giá khởi điểm `100đ`, bước giá tối thiểu `+100đ`. Ai trả cao nhất mua ngay (nếu cả 4 đều bỏ cuộc, đất giữ nguyên trống).
2. **Tung đôi & Khi nào được tung thêm xúc xắc (Doubles & Extra Roll Matrix)**:
   | Tình huống tung xúc xắc | Được tung thêm? | Ghi chú chuẩn Hasbro |
   | :--- | :---: | :--- |
   | **Ra đôi 2 viên trắng (lần 1 hoặc lần 2)** *(kể cả khi đi kèm mặt `1/2/3`, `Xe Lam`, `Ông Phú Hộ`)* | **CÓ** | Hiện huy hiệu `ĐÔI X! (1/3)` / `(2/3 — Cẩn thận!)`, đi & xử lý xong ô mới tung tiếp. |
   | **Ra đôi lần thứ 3 liên tiếp** | **KHÔNG** | **Vào thẳng Khám Chí Hòa** trước khi di chuyển, không nhận `+2.000đ`, hết lượt! |
   | **Ra đôi nhưng dẫm ô `Vào Khám` (30) hoặc rút thẻ `Vào Khám`** | **KHÔNG** | Bị bắt giam lập tức hủy quyền tung thêm, hết lượt! |
   | **Đang trong Khám → tung ra đôi để thoát Khám** | **KHÔNG** | Thoát Khám, đi đúng số vừa tung rồi hết lượt. |
   | **Đang trong Khám → nộp `500đ` hoặc dùng Giấy Bảo Lãnh TRƯỚC, rồi tung ra đôi** | **CÓ** | Vì đã ra khỏi Khám trước khi tung nên tính như lượt tung thường! |
   | **Ra Ba viên giống nhau (`1-1-1`, `2-2-2`, `3-3-3` ở Luật Xe Lam)** | **KHÔNG** | Chọn tới bất kỳ ô nào trên bàn rồi hết lượt *(không tính vào chuỗi đôi: dù trước đó đã ra 2 đôi vẫn KHÔNG vào Khám!)*. |
3. **Khám Chí Hòa (Jail)**:
   - Tối đa ở lại **3 lượt**. Mỗi lượt chọn 1 trong 3 cách: (a) Nộp `500đ` bảo lãnh rồi tung đi bình thường; (b) Dùng thẻ **Bảo Lãnh**; (c) Tung thử tìm đôi — ra đôi thì thoát tù và đi đúng số vừa tung (không được tung thêm lượt thưởng); hết lượt 3 vẫn không ra đôi thì **bắt buộc nộp `500đ`** (có thể phải bán nhà/thế chấp) rồi đi theo số vừa tung.
   - Khi đang trong Khám: **vẫn thu tiền thuê bình thường**, vẫn tham gia đấu giá, xây/bán nhà và thương lượng!
4. **Độc quyền màu & Xây nhà đều (Even Build / Even Sell)**:
   - Sở hữu đủ bộ màu → đất trống chưa thế chấp thu thuê **×2**; khi **không có ô nào trong bộ đang thế chấp** thì mở khóa xây nhà.
   - Chênh lệch số nhà giữa các ô cùng màu luôn **≤ 1** (cả khi xây lên và khi bán xuống).
   - **Nguồn cung hữu hạn**: Ngân hàng có đúng **32 Nhà phố** và **12 Biệt thự**. Nâng cấp từ 4 Nhà phố lên 1 Biệt thự trả lại 4 Nhà phố cho Ngân hàng. Bán 1 Biệt thự về 4 Nhà phố chỉ thực hiện được nếu Ngân hàng còn đủ 4 Nhà phố; nếu không đủ, người chơi phải hạ thẳng xuống số nhà Ngân hàng còn (đúng luật chính thức Hasbro!).
5. **Thế chấp (Mortgage 50%) & Chuộc (+10%)**:
   - Chỉ được thế chấp khi **cả cụm màu không còn nhà/biệt thự**.
   - Đất đang thế chấp thu **`0đ`** và **khóa xây nhà** trên cả bộ màu, nhưng theo chuẩn Hasbro, các ô **chưa thế chấp** còn lại trong bộ độc quyền vẫn thu **`×2`** (và Bến xe/Tiện ích vẫn tính tổng số bến sở hữu).
   - Khi nhận đất đang thế chấp từ giao dịch hoặc từ người phá sản: chủ mới chọn **Chuộc ngay (giá thế chấp + 10%)** hoặc **Giữ thế chấp (trả ngay phí chuyển nhượng 10% giá thế chấp)** — đúng luật chuẩn quốc tế!
6. **Phá sản (Bankruptcy) & Thanh lý**:
   - Khi thiếu tiền mặt để trả nợ (tiền thuê, thuế, thẻ bài): game chuyển vào pha `debt` (không kết thúc sớm!) cho phép người chơi **bán nhà nửa giá / thế chấp đất / đề xuất bán đất** cho đến khi đủ tiền trả. Nút *"Tuyên bố phá sản"* chỉ bật khi tổng tài sản thanh lý tối đa < số nợ (hoặc người chơi tự đầu hàng).
   - Phá sản vì nợ **người chơi khác**: chuyển toàn bộ tiền mặt, giấy tờ đất, thẻ ra tù cho chủ nợ.
   - Phá sản vì nợ **Ngân hàng**: tất cả đất được gỡ thế chấp và **Ngân hàng đấu giá lần lượt** cho những người còn sống.
7. **Thảo Cầm Viên (Ô 20)**: Không thưởng tiền thuế (tránh luật nhà làm lạm phát tiền khiến ván không bao giờ kết thúc!).

### 5.2 Ba chế độ nhịp độ (tham khảo Marmalade Monopoly & Hasbro Speed Die)
Để người chơi vừa có thể đánh nhanh 15–25 phút, vừa có thể **chơi tới cùng không giới hạn vòng** cho đến khi chỉ còn đúng 1 đại gia duy nhất:

| Chế độ | Thiết lập | Thời lượng mục tiêu | Điều kiện thắng |
| :--- | :--- | :---: | :--- |
| **⚡ Chơi Nhanh — Xe Lam Tốc Độ *(Mặc định)*** | • Vốn đầu `15.000đ`, tự động **chia ngẫu nhiên 2 lô đất** cho mỗi người từ đầu (khấu trừ đúng giá mua → đẩy ngay tới giai đoạn trao đổi & xây nhà!).<br>• Bật **Xúc Xắc Thứ 3 (Xúc xắc Xe Lam / Speed Die)** từ vòng 2: 3 mặt số `1, 2, 3`, 2 mặt **Ông Phú Hộ** *(nhảy tới ô đất trống kế tiếp; nếu hết đất trống, nhảy tới ô phải trả tiền thuê kế tiếp)*, 1 mặt **Xe Lam** *(chọn đi theo viên 1, viên 2, hoặc tổng cả 2)*.<br>• Giới hạn tối đa **45 vòng**. | **15–25 phút** | Người sống sót cuối cùng **HOẶC** người có **Tổng Tài Sản Ròng** cao nhất sau 45 vòng. |
| **🏛 Cổ Điển 1970 (Classic)** | • 2 xúc xắc chuẩn, 0 đất ban đầu, vốn `15.000đ`.<br>• Đấu giá bắt buộc + giới hạn dự phòng **80 vòng** để chống hòa kéo dài. | **30–45 phút** | Người sống sót cuối cùng (hoặc Tổng Tài Sản cao nhất nếu chạm mốc 80 vòng). |
| **🔥 Tới Cùng (Không Giới Hạn Vòng)** | • **Không giới hạn vòng (`maxRounds = ∞`)** — tùy chọn kết hợp luật Cổ Điển (0 đất) hoặc Xe Lam Tốc Độ (2 đất + Speed Die).<br>• Chơi trọn vẹn cho tới khi **3/4 người chơi phá sản sạch** *(cầu chì UI: nếu quá 250 vòng mới hỏi người chơi có muốn chấm điểm sớm hay tiếp tục)*. | **25–60 phút** | **Duy nhất 1 Người Sống Sót Cuối Cùng (`last_survivor`)!** |

### 5.3 12 Quy Tắc & Câu Hỏi Người Việt Hay Thắc Mắc / Hay Tranh Cãi Nhất (FAQ & Tùy Chọn Luật Nhà)

Khi chơi Cờ Tỷ Phú ở Việt Nam, phần lớn tranh cãi đến từ sự khác nhau giữa **luật truyền miệng / game mobile Việt Nam (như ZingPlay)** và **luật Monopoly chuẩn quốc tế**. SaiGonMonopoly giải quyết triệt để cả 12 điểm này bằng **luật mặc định chuẩn xác**, **nhắc trực tiếp trên giao diện đúng thời điểm**, **mục "Hỏi – Đáp Luật Hay Nhầm" trong Hướng dẫn**, và **3 công tắc Luật Nhà tùy chọn ở Lobby**:

| # | Câu hỏi / Điểm người Việt hay tranh cãi | Hiểu lầm / Luật nhà VN phổ biến | Luật chuẩn quốc tế (Mặc định) | Cách SaiGonMonopoly xử lý trong game |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Ô Đỗ xe miễn phí (Thảo Cầm Viên) có được hốt tiền phạt giữa bàn không?** | Gom hết tiền Thuế & Phạt vào giữa bàn, ai dừng ô 20 thì ăn trọn. | **Không** — ô 20 chỉ là nơi nghỉ chân an toàn, tiền thuế/phạt trả thẳng cho Ngân hàng để tránh lạm phát kéo dài ván. | Có **công tắc Luật Nhà ở Lobby**: *"Hũ Thảo Cầm Viên"* (Mặc định **Tắt**; nếu bật, hiện biểu tượng hũ tiền ngay giữa bàn). |
| **2** | **Dừng đúng ô Xuất phát (Chợ Bến Thành) có được ×2 tiền không?** | Đáp trúng ô 0 được `+4.000đ` thay vì `+2.000đ`. | **Không** — đi qua hay dừng đúng đều nhận đúng `+2.000đ`. | Có **công tắc Luật Nhà ở Lobby**: *"Dừng đúng Bến Thành ×2"* (Mặc định **Tắt**; bật lên nhận `+4.000đ`). |
| **3** | **Ô 10: Đi vào Khám Chí Hòa có bị nhốt ngay không?** | Nhiều người tưởng đi bình thường tới ô 10 là bị bắt giam mất lượt. | **Không!** Đi bình thường tới ô 10 chỉ là **Thăm nuôi (An toàn)**; chỉ vào tù khi vào ô 30, rút thẻ Vào Tù hoặc tung đôi 3 lần. | Chia rõ ô 10 thành 2 phần hình ảnh: **hành lang "Thăm nuôi"** bên ngoài & **ô song sắt "Tạm giam"** bên trong. |
| **4** | **Đang ở tù có được thu tiền thuê đất, xây nhà và đấu giá không?** | Nhiều nhóm cấm người ở tù thu tiền thuê nhà. | **CÓ!** Người trong Khám Chí Hòa vẫn thu tiền thuê, vẫn tham gia đấu giá, xây/bán nhà và giao dịch bình thường. | Ghi rõ dòng nhắc trong hộp thoại Khám Chí Hòa & vẫn tự động cộng tiền thuê cho người đang bị giam. |
| **5** | **Không mua đất trống thì bỏ qua luôn hay bắt buộc Đấu giá?** | Hầu hết nhóm ở VN bỏ qua luôn (không chơi đấu giá). | **Bắt buộc đấu giá ngay** cho cả 4 người (kể cả người vừa từ chối), khởi điểm `100đ`. | Mặc định **Bật Đấu giá** (bảng đấu giá nhanh 5–10 giây); có **công tắc Luật Nhà** tắt đấu giá cho người muốn chơi nhẹ nhàng kiểu gia đình. |
| **6** | **Xây nhà có cần đi trúng ô đất đó hay qua 1 vòng đầu không?** | Quen bản ZingPlay nên tưởng phải đứng đúng ô mới xây được hoặc phải qua vòng 1. | **Không cần đứng đúng ô**, không cần đợi qua vòng 1 — chỉ cần sở hữu **đủ bộ màu** (không ô nào thế chấp) và **xây đều tay** (lệch ≤ 1 nhà). | Nút `🏠 Nhà đất` sáng lên ngay khi có đủ bộ màu, bấm bất kỳ lúc nào trong lượt mình (trước hoặc sau khi tung). |
| **7** | **Có được mua lại (cưỡng bức) đất đối thủ như Cờ Tỷ Phú ZingPlay không?** | Quen luật ZingPlay: dẫm lên đất đối thủ được mua lại với giá ×2. | **Không** — chỉ được mua lại khi hai bên **thỏa thuận tự nguyện** qua giao dịch (và cụm màu đó phải không còn nhà). | Tích hợp bảng **🤝 Giao dịch** trực quan với chỉ báo phản hồi của AI để thương lượng mua lại đất cực mượt. |
| **8** | **Đủ bộ màu chưa xây nhà có ×2 tiền thuê không? 1 ô thế chấp thì sao?** | Quên nhân đôi tiền thuê đất trống đủ bộ, hoặc tưởng 1 ô thế chấp làm mất quyền ×2 ở các ô còn lại. | Đủ bộ chưa xây → **×2 tiền thuê**. Theo chuẩn Hasbro: nếu có 1 ô thế chấp → ô thế chấp thu `0đ` và **cấm xây nhà** trên cả bộ, nhưng các ô chưa thế chấp còn lại trong bộ **vẫn thu ×2** (và Bến xe/Tiện ích vẫn tính tổng số bến sở hữu!). | Hiển thị chữ **`×2 Độc quyền`** ngay trên Sổ Đỏ, báo rõ lý do khóa xây khi còn ô thế chấp & tự tính tiền chuẩn xác. |
| **9** | **Tung đôi 3 lần liên tiếp & tung đôi thoát tù tính sao?** | Hay quên luật 3 lần đôi vào tù, hoặc tưởng tung đôi thoát tù lại được đi tiếp 1 lượt nữa. | Đôi lần 3 → **vào thẳng Khám Chí Hòa, không đi bước 3**. Tung đôi để thoát tù → đi đúng số vừa tung, **không được tung thêm lượt thưởng**. | Hiện chấm đếm chuỗi đôi (`Đôi 1/3`, `Đôi 2/3 — Cẩn thận!`) ngay cạnh xúc xắc cho kịch tính! |
| **10** | **Đi lùi 3 ô hoặc bị bắt Vào Khám ngang qua Bến Thành có được `+2.000đ` không?** | Hay đòi tiền khi lùi từ ô 2 về ô 39 hoặc bị bắt đi ngang ô 0. | **KHÔNG!** Chỉ nhận `+2.000đ` khi di chuyển xuôi chiều qua/đến Chợ Bến Thành (trừ khi lệnh đi thẳng vào Khám). | Engine phân biệt rõ cờ `forward` vs `jail` khi dịch chuyển; có câu giải thích ngắn trên toast nếu bị bắt vào Khám. |
| **11** | **Ngân hàng hết 32 Nhà phố / 12 Biệt thự thì sao?** | Tự viết giấy thêm nhà hoặc nâng thẳng từ 0 lên Khách sạn. | **Không được vượt giới hạn 32 Nhà / 12 Biệt thự**. Hạ 1 Biệt thự xuống 4 Nhà phố chỉ được nếu Ngân hàng còn đủ 4 Nhà (không đủ thì phải hạ thẳng xuống số nhà còn). | Ghim bộ đếm `🏠 X/32 · 🏛 Y/12` trực tiếp trên bàn; nút xây/hạ tự báo rõ lý do khi thiếu nhà trong Ngân hàng. |
| **12** | **Nhận đất đang thế chấp (từ giao dịch hoặc phá sản) tính lãi thế nào?** | Tưởng nhận về là miễn phí hoặc tự gỡ thế chấp. | Chủ mới phải chọn ngay: **Chuộc luôn (`110%` giá thế chấp)** hoặc **Giữ thế chấp (nộp ngay `10%` phí chuyển, sau này chuộc vẫn tốn `110%`)**. | Khi hoàn tất giao dịch/thừa kế đất thế chấp, tự bật hộp thoại 2 nút rõ ràng với số tiền cụ thể từng phương án. |

---

## 6. Thiết Kế AI 3 Cấp Độ — Chơi Như Người Thật, Không Máy Móc (Công Bằng 100%)

Mọi quyết định của AI đều dựa hoàn toàn vào **thông tin công khai trên bàn** (tiền mặt, đất sở hữu, số nhà, thẻ ra tù, vị trí quân cờ — tuyệt đối không gian lận xúc xắc hay xem trước thẻ úp, vượt qua `tests/fair.test.js`). Đồng thời, AI được thiết kế theo kiến trúc **2 lớp (Sức mạnh 3 cấp độ + Tính cách con người)** để người chơi cảm thấy như đang ngồi đánh cờ cùng 3 người bạn Sài Gòn thực thụ thay vì đấu với máy tính cứng nhắc!

### 6.1 Sức mạnh chiến thuật theo 3 cấp độ

| Hạng mục quyết định | 🟢 Dễ *(Tân Binh Bến Thành)* | 🟡 Trung Bình *(Thương Gia Chợ Lớn)* | 🔴 Khó *(Ông Trùm Đường Tự Do)* |
| :--- | :--- | :--- | :--- |
| **Mua đất trống** | Mua theo cảm tính & khẩu vị nhân vật nếu còn dư `> 1.500đ`, thỉnh thoảng bỏ qua lô đắt để giữ tiền tiêu. | Mua hầu hết đất nếu đủ quỹ dự phòng `1.500đ`; biết nhắm cụm Cam/Đỏ/Bến xe. | Mua gần như 100% đất đầu ván (sẵn sàng thế chấp đất lẻ ít giá trị để gom mảnh ghép cụm mạnh). |
| **Đấu giá (Auction)** | Đấu dè dặt (`80%–100%` giá gốc), dễ nhường nếu giá leo nhanh. | Định giá `100%–125%`; chịu trả tới `140%` nếu hoàn thành bộ màu hoặc chặn bộ màu đối thủ. | Định giá theo **Marginal Expected Value** (xác suất Markov 40 ô); biết **nâng giá hù** để rút cạn tiền đối thủ sắp xây nhà! |
| **Xây nhà & Khóa nhà** | Xây rải rác khi rủng rỉnh (`> 3.800đ`), hay nâng lên 1–2 nhà đều mọi cụm. | Giữ quỹ dự phòng `2.000–3.000đ` (tỉ lệ theo tiền thuê lớn nhất của đối thủ), dồn cụm Cam/Đỏ/Vàng lên 3 nhà trước. | Tối ưu điểm rơi **3 Nhà phố** (ROI cao nhất Monopoly); dùng **chiến thuật khóa 32 Nhà phố** (giữ 4 nhà, không lên Biệt thự khi kho Ngân hàng sắp cạn và đối thủ cũng có bộ màu); điều chỉnh quỹ dự phòng động theo xác suất đối thủ đứng trong tầm 2–12 ô! |
| **Thương lượng (Trade)** | Không ép giá; chấp nhận nếu giá trị danh nghĩa ngang tầm và vẫn bảo vệ bộ màu đã có (không bao giờ bán ngớ ngẩn!). | Chủ động đề xuất đổi 1–1 khi hai bên cùng thiếu 1 mảnh; **biết mặc cả ngược (Counter-Offer)** khi đề nghị gần hợp lý. | Chủ động tìm giao dịch tạo bộ sớm nhưng đòi tiền bù chênh lệch theo Net EV; từ chối giúp người đang dẫn đầu hoàn thành bộ mạnh, nhưng luôn đưa ra **Counter-Offer sắc sảo** thay vì từ chối cộc lốc! |
| **Chiến thuật Khám Chí Hòa** | Hay nóng ruột nộp `500đ` ra sớm (hoặc tung 1 lượt rồi nộp). | Đầu ván (còn nhiều đất trống) → ra sớm; cuối ván (đối thủ nhiều nhà/biệt thự) → cố ở đủ 3 lượt để né tiền thuê! | So sánh `ExpectedRent(6..10 ô trước mặt)` với `ExpectedGain(mua đất/qua Bến Thành)` để chọn ra hay ở lại tối ưu từng lượt. |
| **Thế chấp & Bán nhà** | Thế chấp đất lẻ trước nhưng chưa tối ưu thứ tự. | Thế chấp đất lẻ ít tiềm năng nhất trước (Nâu, Tiện ích, đất bị kẹt bộ), giữ chặt bộ màu độc quyền. | Thứ tự thanh lý tối ưu tổn thất kỳ vọng thấp nhất, ưu tiên giữ mốc 3 nhà trên cụm Cam/Đỏ bằng mọi giá. |

### 6.2 Năm Cơ Chế Làm AI "Có Hồn Người Chơi" (Chống Cảm Giác Máy Móc)
1. **Nhịp suy nghĩ tự nhiên (Variable Deliberation Timing — bỏ qua khi `?fast`)**:
   - Quyết định dễ (mua đất trống giá rẻ, qua lượt bình thường): `450–750ms`.
   - Quyết định cân não (đấu giá vượt giá gốc, nhận lời đề nghị giao dịch, chọn ô tổ chức Lễ Hội, cân nhắc nộp tiền ra Khám): `950–1.500ms` kèm trạng thái ngắn *"Chú Tư đang bấm bàn tính..."*.
2. **Khẩu vị riêng của 6 Nhân Vật Sài Gòn 197x (Character Playstyle Biases)**:
   - Mỗi nhân vật có hệ số ưa thích nhẹ (`+10%..+18%` định giá mua/đấu giá — **không phá vỡ cân bằng 3 cấp độ** nhưng tạo nét chơi rất dễ nhận ra!):
     - **Cô Ba Tự Do**: mê đại lộ trung tâm (Xanh lục / Xanh hoàng gia) và thích mặc cả thanh lịch.
     - **Chú Tư Chợ Lớn**: máu đấu giá, chuộng khu Chợ Lớn (Xanh lơ) & cụm Cam/Đỏ dòng tiền đều, giữ tiền mặt cực chắc.
     - **Anh Hai Xe Lam**: cực thích săn trọn bộ **4 Bến giao thông** — sẵn sàng nâng giá đấu giá cho Bến Bạch Đằng / Ga Sài Gòn / Miền Tây / Miền Đông!
     - **Ký Giả Công Lý**: thực dụng, hay chủ động gạ giao dịch đôi bên cùng có lợi.
     - **Cậu Út Cà Phê Vợt**: kiên nhẫn, thích xây nhà sớm ở cụm rẻ (Nâu / Xanh lơ / Hồng) ăn tiền lẻ tích tiểu thành đại.
     - **Danh Ca Phòng Trà**: phóng khoáng kiểu nghệ sĩ — thích dồn lực cất Biệt thự & mở Lễ Hội ở cụm Đỏ / Vàng / Tự Do!
3. **Tâm lý Đấu giá không cứng nhắc (Human Auction Psychology)**:
   - Thêm nhiễu định giá nhỏ có kiểm soát theo từng phiên (`±5%..8%` tùy cấp độ) để người chơi không thể đoán chính xác máy sẽ dừng ở đúng `1.200đ` mọi lần.
   - Không phải lúc nào máy cũng nâng từng nấc nhỏ `+100đ`: khi còn cách xa giá trần hoặc muốn hù đối thủ, máy đôi khi **nhảy thẳng `+300đ` hoặc `+500đ`** rồi phát thoại (*"Thêm hẳn 500đ cho gọn luôn nè!"*).
4. **Thương lượng biết Mặc cả (Counter-Offer) & Chống Spam**:
   - Khi bạn gửi giao dịch hơi thiệt cho máy (`75%–98%` ngưỡng chấp nhận), thay vì từ chối khô khốc, máy (mức Trung bình & Khó) trả lời kèm **1 đề nghị sửa lại cụ thể** (*"Bù thêm 400đ nữa là anh Hai gật đầu liền!"*) để người chơi bấm `Đồng ý` / `Thôi bỏ`.
   - **Cooldown, Trí nhớ & Phá Thế Đóng Băng (Stalemate Trade Thaw)**: Mỗi AI chỉ chủ động đề xuất giao dịch tối đa **1 lần mỗi 3–4 lượt**, và **nhớ các đề nghị bạn vừa từ chối** (không hỏi lại đúng cặp đất đó trong 5 lượt kế tiếp trừ khi thế trận đổi lớn). Đặc biệt khi chơi chế độ **🔥 Tới Cùng**: nếu 28 lô đất đã có chủ mà `>= 8` vòng liên tiếp chưa ai lập được bộ màu, AI tự nới biên độ thương lượng để tạo thế giao tranh; còn AI Khó sẽ tự nâng Biệt Thự phá thế khóa 32 nhà nếu 2 bên cùng đóng băng `>= 15` vòng!
5. **Bong bóng thoại Sài Gòn 1970 theo ngữ cảnh (Table Talk — 2 giây, không chặn thao tác)**:
   - Máy tự phản ứng tự nhiên khi có biến cố trên bàn:
     - *Bạn vừa dựng Biệt thự đắt tiền*: `"Trời đất ơi, né Đường Tự Do gấp!"` / `"Lọt vô đây chắc bán xe lam trả nợ quá!"`
     - *Máy vào Khám Chí Hòa*: `"Mới chạy lố tay chút xíu mà bị giữ rồi..."` / `"Ở trong này nghỉ mát tránh tiền thuê cũng được!"`
     - *Trúng Xổ Số Kiến Thiết / Lễ Hội*: `"Trúng mánh rồi, lát nữa đãi cả xóm cà phê vợt!"`
     - *Bỏ cuộc đấu giá*: `"Giá này chát quá, nhường bạn đó!"` / `"Chú rút lui, giữ vốn cất nhà!"`

---

## 7. Thiết Kế Bản Đồ 3D Kiểu Game Online (Three.js WebGL + 2D Fallback)

Lấy cảm hứng từ **Monopoly Plus** & **Marmalade Monopoly 3D** nhưng tối ưu gọn nhẹ 60fps trên trình duyệt (zero-build, chơi offline 100%):

### 7.1 Kiến trúc kỹ thuật 3D khuyên dùng
- **Phương án chính (Khuyên dùng)**: **WebGL 3D thật bằng `Three.js`** lưu cục bộ 1 file offline (`shared/vendor/three.min.js`, không cần Vite/Webpack/mạng), kết hợp **chế độ `🗺 2D Phẳng` (SVG/HTML)** làm dự phòng cho máy yếu / trình duyệt không có WebGL / bài test Playwright headless!
- **Ngân sách hiệu năng 60fps**:
  - Mô hình 3D phong cách **stylized low-poly / tabletop miniature** (tổng cảnh `< 15.000` tam giác — chạy mượt 60fps ngay trên laptop văn phòng không có card rời).
  - Dùng `THREE.InstancedMesh` cho 32 Nhà phố, 12 Biệt thự và hàng cây me ven đường để giữ tổng số draw call thấp (`< 40`).
  - Giới hạn `renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))`; tự hạ nhịp vẽ khi bàn đang tĩnh; tắt hoàn toàn hiệu ứng nặng khi có `?fast` hoặc `prefers-reduced-motion`.

### 7.2 Sa bàn 3D Sài Gòn 197x Sống Động & Giàu Chi Tiết (Miniature Scale)
Thay vì để công trình quá lớn che ô cờ, toàn bộ mô hình 3D tuân theo **tỉ lệ thu nhỏ tinh xảo (micro-diorama scale)** — công trình chỉ chiếm gọn góc hoặc khối nhỏ trong lòng bản đồ, để lộ rõ toàn bộ 40 ô đất và tạo cảm giác như một mô hình kiến trúc Sài Gòn 1970 thật đặt trên bàn gỗ sáng:
1. **Khung viền Đông Dương 2 lớp + Mặt bản đồ giàu chi tiết**:
   - Bàn cờ đặt trên **mặt bàn gỗ sồi sáng / gạch bông Sài Gòn xưa** ánh nắng chiều vàng dịu.
   - Viền ngoài **xanh ngọc Đông Dương `#1f5c59`** nẹp góc đồng cổ, viền trong **đỏ son `#a92822`** ngăn cách 40 ô đất kem sáng với lòng sa bàn.
   - Lòng bản đồ dùng nền giấy kem sepia sáng (`sg-board-sepia.jpg`, có nút đổi sang gỗ khắc `sg-board-wood.jpg`), sông Sài Gòn & kênh Tàu Hủ uốn lượn với **cầu Mống / cầu Khánh Hội mini 3D**, vài chiếc **ghe tam bản & tàu buýt Bến Bạch Đằng** nhỏ trôi chầm chậm.
2. **Hệ thống công trình 3D thu nhỏ gọn gàng (Micro-Landmarks)**:
   - **4 Góc bàn (nhỏ gọn, không tràn ra ô kề cạnh)**:
     - **Ô 0 (Chợ Bến Thành)**: Tháp đồng hồ cửa Nam mini mái ngói đỏ.
     - **Ô 10 (Khám Chí Hòa)**: Khối tường **bát giác** mini có tháp canh nhỏ & cổng song sắt (chừa rõ lối đi *Thăm nuôi* phía ngoài).
     - **Ô 20 (Thảo Cầm Viên)**: Cổng vòm cổ mini + cụm cây cổ thụ xanh trầm.
     - **Ô 30 (Góc Vào Khám / Trạm Gác)**: Bốt gác giao thông 1970 kiểu tròn màu trắng–đỏ nhỏ xinh.
   - **Lòng sa bàn trung tâm (mật độ kiến trúc Sài Gòn 197x phong phú)**:
     - Cụm công trình thu nhỏ sắp theo địa lý thực: **Nhà thờ Đức Bà** (2 tháp chuông gạch đỏ), **Bưu điện Trung tâm** (mái vòm xanh ngọc–tường vàng), **Thương xá Tax** (mặt tiền góc ngã tư), **Nhà hát Lớn**, **Hồ Con Rùa** (tháp bê tông & hồ nước tròn nhỏ ở giữa), **Chợ Bình Tây** (mái chồng diêm góc Chợ Lớn).
     - **Chi tiết đời sống vi mô**: hàng cây me dọc đại lộ, cột đèn đường Pháp cổ, sạp hoa nhỏ góc Nguyễn Huệ, 2 chồng bài 3D (`Cơ Hội (?)` và `Xổ Số Kiến Thiết`) đặt gọn hai góc chéo + **ống lắc da & xúc xắc gỗ 3D lăn thật** ở khoảng trống trung tâm.
3. **40 Ô đất 3D vát cạnh & Mái hiên phố cổ**:
   - Đủ đúng **40 ô chuẩn (9 ô mỗi cạnh + 4 ô góc)**; nền giấy cotton kem `#f6efd9`, họa tiết kỷ hà Đông Dương ở 4 góc ô, mép trong dựng **mái hiên tôn/bạt sọc 3D thu nhỏ** theo 8 màu cụm.
   - Chữ & giá tiền vẽ trên Canvas 2D nét căng (`anisotropy` cao); rê chuột vào ô nào ô đó nhô nhẹ phát sáng viền vàng.
4. **Công trình xây dựng 3D chi tiết (32 Nhà Phố + 12 Biệt Thự + Giàn Giáo Tre Thi Công)**:
   - **Ảnh minh họa 3D đã có sẵn**: [sg-house.jpg](../../assets/art/sg-house.jpg) & [sg-hotel.jpg](../../assets/art/sg-hotel.jpg) — nạp sẵn trong danh sách preload (`imgs`) và hiển thị đồng bộ ở Hướng dẫn, bảng Quản Lý Nhà Đất (`panels.js`) & biểu tượng nâng cấp!
   - **Nhà Phố Sài Gòn 3D (`BLD.house`)**: Bám sát `sg-house.jpg` — bậc thềm đá thấp, khối nhà ống 2 tầng tường vàng kem cũ, **mái tôn sóng dốc xanh cổ vịt**, **cửa sắt xếp tầng trệt**, **mái hiên bạt sọc 2 màu**, **lan can sắt uốn ban công tầng lầu**, 2 cửa chớp gỗ xanh & **tấm bảng hiệu Sài Gòn xưa bên hông**.
   - **Biệt Thự / Thương Xá Pháp Cổ 3D (`BLD.hotel`)**: Bám sát `sg-hotel.jpg` — nền đá + bậc tam cấp, 2 tầng tường vàng nghệ, hành lang vòm tầng trệt + **lan can con tiện kem**, hàng cửa chớp gỗ xanh lá, mái ngói 4 dốc đất nung đỏ son, ô cửa áp mái & 2 chóp đồng cổ điển.
   - **Khung Giàn Giáo Tre Công Trình (`BLD.scaffold`)**: Mô hình mini tái sử dụng (1 cho Nhà phố, 1 cỡ lớn 2 tầng cho Biệt thự) gồm **cọc tre vàng nâu + thanh giằng ngang + tấm bạt che công trình sọc xanh–cam kiểu Việt Nam**, chỉ bật lên trong lúc diễn hoạt ảnh xây dựng rồi thu gọn ngay!
5. **6 Quân Cờ 3D Chi Tiết Cao (Sculpted Miniature Tokens — có đế đồng tròn đồng bộ)**:
   Mỗi quân cờ dựng trên **đế đồng tròn nhỏ** sơn viền màu nhân vật (để nhìn từ xa vẫn phân biệt màu chủ ngay lập tức, phóng to lên thì thấy rõ từng chi tiết!):
   - **Cô Ba Tự Do — Xe Vespa cổ 1970 (đỏ son)**: yếm trước bo cong, đèn pha tròn mạ crôm, tay lái cong, yên đôi da kem, bánh dự phòng phía sau & lốp viền trắng.
   - **Chú Tư Chợ Lớn — Ấm trà đồng & Bàn tính gỗ**: ấm trà đồng thau bóng có vòi cong, quai & nắp núm tròn đặt cạnh khung bàn tính gỗ hạt nâu mini.
   - **Anh Hai Xe Lam — Xe Lam Lambretta 3 bánh (xanh ngọc)**: mũi tròn 1 đèn pha, kính chắn gió nhỏ, thùng sau mui bạt kem có thanh sắt & 2 băng ghế đối diện, 3 bánh cao su rõ nét.
   - **Ký Giả Công Lý — Máy ảnh phim cơ 35mm cổ**: thân bọc da đen sần, nắp đỉnh kim loại bạc có nút chụp & cần lên phim, ống kính trụ nhiều vòng lấy nét, dây đeo da nhỏ.
   - **Cậu Út Cà Phê Vợt — Ghế đẩu nhựa & Ly cà phê sữa đá**: chiếc ghế đẩu 4 chân khoét lỗ giữa đặc trưng vỉa hè Sài Gòn, bên trên đặt ly thủy tinh khía thấy lớp sữa đặc + cà phê nâu + đá viên và ống hút nhỏ.
   - **Danh Ca Phòng Trà — Micro cổ lưới bạc & Đĩa than**: chân đứng đồng thau, đầu micro lưới kim loại cổ điển thập niên 70 tựa bên đĩa vinyl đen bóng rãnh mịn nhãn đỏ son.
   - *(Tùy chọn phụ)*: Trong cài đặt cho phép đổi sang bộ **Quân cờ gỗ Nón Lá sơn mài** cổ điển nếu người chơi thích dáng gọn kiểu board game gỗ.
   - Quân cờ **nhảy parabol từng ô**, tự xoay hướng khi cua qua 4 góc, và tự xếp so le gọn gàng khi 2–4 người đứng chung ô!

### 7.3 Hệ thống Camera 3D Thông Minh (Không Gây Chóng Mặt)
Học bài học UX từ *Monopoly Plus* & *Marmalade Monopoly*:
- **Góc Toàn Cảnh Isometric 3D (Mặc định)**: Nghiêng `~42°`, xoay nhẹ `25°–30°`, thấy rõ trọn vẹn 40 ô đất, 4 góc công trình và cả 4 người chơi.
- **Lia nhẹ theo sự kiện (Smart Follow Cam — có nút tắt/bật)**: Khi tung xúc xắc, vào Khám Chí Hòa hoặc xây Biệt thự, camera lia mượt nhẹ 10–15% về phía hành động (thời lượng ngắn `350–500ms`, không cắt cảnh dài lê thê gây mệt mắt).
- **Điều khiển tự do trực quan**: Kéo chuột để xoay góc nhìn quanh 4 cạnh bàn, cuộn/chụm 2 ngón để phóng to xem phố xá & công trình, kèm 2 nút nhanh ở góc bản đồ:
  - `🎯 Góc chuẩn`: đưa camera về toàn cảnh ngay lập tức.
  - `🧊 3D / 🗺 2D`: chuyển mượt sang bản đồ phẳng 2D (nhìn từ trên xuống chuẩn xác) bất kỳ lúc nào.

### 7.4 Bộ Thẻ Bài & Tiền Giấy Cổ Điển Sài Gòn 197x (Spec Mỹ Thuật Chi Tiết)
Thiết kế kết hợp tinh hoa **Đông Dương cổ điển** (*Vintage Saigon/Hanoi-Opoly*) và **hội họa biển hiệu 197x** (*Saigonopoly*):

| Loại thẻ / vật phẩm | Thiết kế Mặt Lưng (Back) | Thiết kế Mặt Trước (Front) |
| :--- | :--- | :--- |
| **1. Sổ Đỏ / Bằng Khoán (28 thẻ)** | Nền giấy cotton kem cũ `#f6eed8`, viền khung **kỷ hà chữ Vạn Đông Dương**, đóng dấu đỏ nghiêng **`THẾ CHẤP — GIÁ TRỊ: X đ`** (khi lật úp lúc cầm cố). | • Đầu thẻ: hoa văn kỷ hà Đông Dương + **dải băng cong / mái hiên sọc** theo màu cụm.<br>• Tên đường 197x bằng chữ chân cổ (`Playfair Display` / `EB Garamond`), bên dưới in nghiêng nhỏ *(nay là...)* + ảnh minh họa sepia phố cổ.<br>• Bảng tiền thuê rõ ràng (`Đất trống`, `Đủ bộ ×2`, `1–4 Nhà phố`, `Biệt thự`) dùng số `Rokkitt` thẳng hàng. |
| **2. Thẻ `Cơ Hội (?)` (16 thẻ)** | Phong cách áp phích cổ 197x (như ảnh mẫu): nền xanh rêu đậm `#1d4a44`, viền kép đỏ son `#b83226`, **tam giác đỏ son lật ngược** chứa dấu **`?` vàng nghệ đính ngôi sao đỏ**, tiêu đề **`CƠ HỘI`** chữ khối retro. | Giấy da kem cổ viền nét kép xanh rêu–đỏ son; nửa trên là **khung tranh khắc / ảnh sepia Sài Gòn 197x** (xe lam, Bến Bạch Đằng, cà phê vợt, Chợ Bến Thành...); nửa dưới là câu chuyện ngắn bằng `EB Garamond` và dòng số tiền/lệnh in đậm nổi bật. |
| **3. Thẻ `Xổ Số Kiến Thiết` (16 thẻ)** | Họa tiết **tia nắng đỏ son `#c43d2b` xen xanh ngọc cổ `#1e6f73`** tỏa ra từ tâm (lấy cảm hứng trực tiếp từ vé số Sài Gòn xưa & ảnh Saigonopoly), chữ vẽ tay **`XỔ SỐ KIẾN THIẾT`** màu vàng nghệ `#f2c651` có bóng đổ đậm. | Khung kiểu **tờ vé số / cuộn giấy cổ Đông Dương** (có số sê-ri giả lập `SG-1972`, hai vết khuyết soát vé ở mép, tranh minh họa sepia + hiệu ứng tiền thưởng/phạt in đậm dễ liếc). |
| **4. Tiền Giấy Cổ Điển (7 mệnh giá)** | Tiền giấy khổ ngang tỉ lệ `2.1 : 1` phong cách **giấy bạc Sài Gòn xưa 197x**: nền giấy cũ có vân nước + **hình khắc sepia bản đồ & danh thắng Sài Gòn** nằm chìm phía sau; khung guilloché Đông Dương 4 góc; số mệnh giá lớn in đậm chéo/góc (`100`, `200`, `500`, `1.000`, `2.000`, `5.000`, `10.000`) kèm chữ tiếng Việt (`MỘT NGHÌN ĐỒNG`, `NĂM NGHÌN ĐỒNG`...). | Mỗi mệnh giá 1 màu trầm cổ dễ phân biệt khi bay tiền trên màn hình:<br>• `100đ`: Nâu đá nhạt · `200đ`: Xanh rêu nhạt · `500đ`: Tím huế cổ · `1.000đ`: Đỏ đất / Hồng cam · `2.000đ`: Xanh cổ vịt · `5.000đ`: Xanh chàm cổ · `10.000đ`: Vàng đồng hoàng kim. |

### 7.5 Bố cục HUD, Thiết Kế Thẻ Nhân Vật Đông Dương 197x & Hộp Thoại
- **Desktop (`1280×800+`)**: Thanh đầu 46px (tên game, cấp độ, chế độ, 5 nút biểu tượng chuẩn); 4 thẻ nhân vật 197x neo gọn 2 bên; khay thao tác dưới cùng chỉ bật các nút hợp lệ ở pha hiện tại (`🎲 Tung xúc xắc`, `🏠 Nhà đất`, `🤝 Giao dịch`, `⏭ Xong lượt`).
- **Thiết kế nâng cấp Thẻ Nhân Vật ("Bảng Hiệu / Sổ Cái Thương Gia Sài Gòn 197x" — thay hộp kem bo tròn trơn)**:
  - **Khung Đông Dương 2 lớp + Nẹp đồng 4 góc**: Nền giấy dó/cotton kem ấm (`#fbf3df → #efe2c0`, có vân giấy mịn nhẹ), viền trong màu chủ nhân vật (`--c`), viền ngoài vàng đồng `#b98a45` kèm **4 họa tiết góc kỷ hà chữ Vạn & đinh tán đồng nhỏ** kiểu biển hiệu Sài Gòn 1970.
  - **Chân dung nổi có Huy hiệu quân cờ & Ruy-băng vai trò**: Ảnh `sg-char*.jpg` (`60×60`) đặt trong khung viền đồng cổ có **huy hiệu nhỏ hình quân cờ** (Vespa / Xe Lam / Ấm trà...) ở góc dưới phải và **dải tên nhỏ** (*`BẠN`* hoặc *`CHÚ TƯ · KHÓ`*) giúp nhìn 1 giây nhận diện khớp 2 chiều giữa thẻ ↔ quân cờ trên bàn 3D.
  - **Khối Tài Chính Đầy Đặn (xóa khoảng trắng trống dưới tiền mặt)**:
    - Dòng chính: **Tiền mặt** chữ số `Rokkitt` lớn thẳng hàng (`15.000đ`) đi kèm **biểu tượng đồng tiền / xấp giấy bạc cổ**.
    - Dòng phụ ngay dưới: **Tổng tài sản `TS 18.500đ` · `3 lô` · `2 nhà`** (nằm gọn trên 1 đường kẻ chỉ đồng mảnh).
  - **Khay Sổ Đỏ mini (Property Tray) + Hover Soi Sổ Đỏ Kiểu Monopoly (Interactive Deed Popover)**:
    - Khay chìm màu giấy nâu nhạt viền đồng mảnh chứa từng mảnh đất (`data-i="<tile>"`) gom theo cụm màu; cụm đủ Độc quyền bật **khung vàng + sao nhỏ `★`**; ô thế chấp có sọc chéo mờ.
    - **Rê chuột (hover) vào bất kỳ mảnh đất màu nào trên Thẻ Nhân Vật (hoặc trực tiếp lên 40 ô bàn cờ 3D/2D, hoặc thẻ đất trong hộp Giao dịch)**:
      - Bật nổi ngay **Tấm Sổ Đỏ Sài Gòn 197x chuẩn Monopoly (`A.deed`)** có đầu mái hiên sọc theo màu cụm + hoa văn kỷ hà Đông Dương, tên đường 197x + *(tên hiện đại)*, tranh sepia full-bleed (`sg-card0..23.jpg`), bảng tiền thuê **tô đậm đúng bậc đang áp dụng (`◀ Hiện tại`)**, dòng giá mua / giá xây / thế chấp, và huy hiệu chân dung chủ sở hữu (hoặc mộc đỏ nghiêng **`THẾ CHẤP · 0đ`** / huy hiệu **`LỄ HỘI ×2`**)!
      - **Đồng bộ 2 chiều với Map 3D/2D**: Khi rê vào mảnh màu trên Thẻ Nhân Vật → **ô đất đó trên bàn cờ 3D/2D lập tức sáng viền vàng & nhún nhẹ cột biển hiệu** để người chơi định vị ngay vị trí trên bản đồ!
      - Tự động định vị thông minh bên trái/phải thẻ (không bao giờ tràn màn hình Desktop `1280×800`, biến mất êm khi rời chuột, độ trễ nhẹ `110ms` tránh chớp khi lướt nhanh).
  - **Trạng thái trực quan đậm chất 1970**:
    - *Đang đi (`on`)*: Quầng sáng vàng đồng thở nhẹ + **thẻ ruy-băng nhỏ góc trên `"ĐANG ĐI"`** nền đỏ son `#a92822` chữ vàng.
    - *Tạm giam*: Huy hiệu song sắt đỏ son `TẠM GIAM 1/3`.
    - *Phá sản (`out`)*: Thẻ ngả sepia xám + đóng **dấu mộc đỏ nghiêng `"PHÁ SẢN"`** kiểu con dấu văn phòng Sài Gòn xưa!
- **Mobile (`390×844`)**: Khung bản đồ 3D/2D chiếm trọn vùng giữa, 4 thẻ nhân vật thu gọn thành 4 chip trên đầu, khay nút bấm tối giản dưới đáy — đảm bảo `scrollWidth <= innerWidth`.
- **3 Hộp thoại trọng yếu chống kẹt**:
  1. **Đấu Giá Nhanh (Quick Auction)**: Sổ Đỏ + giá dẫn đầu + 4 nút `+100đ`, `+500đ`, `+1.000đ`, `Bỏ cuộc` (AI đấu nhịp `350–500ms`, kết thúc trong 5–10 giây).
  2. **Giao Dịch Trực Quan (Trade Modal)**: Chọn đối thủ → 2 cột tick đất / thẻ Bảo Lãnh / kéo thanh tiền → thanh cảm xúc nhân vật trước khi gửi.
  3. **Quản Lý Tài Sản & Thanh Lý Nợ (Portfolio / Debt Drawer)**: Gom theo 8 cụm màu, nút `+Nhà` / `-Nhà` / `Thế chấp` / `Chuộc`; khi thiếu tiền trả nợ, ghim rõ *"Còn thiếu X đ để trả cho [Tên]"*.
- **Hoạt ảnh & Âm thanh**: Lắc & thả xúc xắc gỗ 3D từ đúng vị trí 4 người chơi quanh bàn (xem mục 7.6), quân cờ nhảy parabol (`Common.sfx('piece', step)`), **tiền giấy cổ bay thành xấp** giữa hai người kèm `Common.fx.countUp`, thẻ `Cơ Hội` / `Xổ Số Kiến Thiết` lật 3D phóng to giữa màn hình, cất Nhà phố/Biệt thự nảy lò xo, đóng song sắt Khám Chí Hòa. Nhạc nền đề xuất: `assets/audio/music-saigon.mp3` (guitar thùng / jazz phòng trà nhẹ CC0).

### 7.6 Animation 4 Người Chơi Xung Quanh Thả Xúc Xắc 3D & Ngẫu Nhiên Độc Lập Tuyệt Đối

#### A. Cảm giác 4 người ngồi quanh bàn cùng tung xúc xắc
Bốn người chơi tương ứng với **4 phía quanh bàn cờ 3D** — mỗi lượt đến ai, **ống lắc da / chén xúc xắc nghiêng ngay từ đúng phía ghế của người đó** rồi hất 2(–3) viên xúc xắc bay vòng cung rơi vào vùng trung tâm lòng bàn:

| Người chơi | Vị trí ghế quanh bàn | Hướng thả & quỹ đạo bay 3D |
| :---: | :---: | :--- |
| **Người chơi 0 (Bạn)** | **Cạnh Dưới (Nam)** | Chén da nghiêng từ mép dưới (có thể bấm nhanh hoặc giữ `200–400ms` để lắc chén có tiếng lạch cạch rồi thả!) → hất xúc xắc bay lên theo cung parabol vào giữa bàn. |
| **Máy 1** | **Cạnh Trái (Tây)** | Chén da nghiêng từ mép trái bàn → thả xúc xắc bay xiên sang phải vào vùng trung tâm. |
| **Máy 2** | **Cạnh Trên (Bắc)** | Chén da nghiêng từ mép trên → thả xúc xắc hướng xuống dưới về phía người chơi. |
| **Máy 3** | **Cạnh Phải (Đông)** | Chén da nghiêng từ mép phải → thả xúc xắc bay xiên sang trái vào vùng trung tâm. |

- **Diễn hoạt vật lý trực quan (thời lượng gọn `~850–1.050ms` để không mỏi mắt)**:
  1. **Lắc chén (`0–180ms`)**: Ống lắc da màu nâu cổ xuất hiện nhẹ ở đúng mép ghế người đang đi, rung 2 nhịp kèm tiếng xúc xắc gỗ va trong ống da (`dice-shake`), sau đó nghiêng miệng chén hất ra.
  2. **Bay parabol & Xoay tự do (`180–520ms`)**: 2 viên xúc xắc gỗ (và viên thứ 3 *Xúc xắc Xe Lam* xanh ngọc nếu bật Chơi Nhanh, lệch nhịp `35ms`) bay vòng cung trên không với **bóng đổ tách rời trên mặt bàn** tạo cảm giác độ cao thật, lộn `3–6` vòng ngẫu nhiên.
  3. **Nảy 2–3 nhịp & Trượt ma sát (`520–950ms`)**: Chạm mặt sa bàn trong **Vùng Đáp An Toàn** (khoảng trống trung tâm quanh chữ `SAIGON 1970`, đảm bảo không va vào công trình 3D và 2–3 viên tự tách khoảng cách tối thiểu `>= 1.6×` cạnh viên để không đè nhau!). Mỗi lần nảy giảm biên độ cao dần kèm tiếng gỗ chạm mặt bàn (`dice-hit`, âm lượng giảm dần theo từng nhịp nảy).
  4. **Dừng & Báo kết quả (`950–1.050ms`)**: Viên xúc xắc xoay nhẹ góc ngang (`yaw` ngẫu nhiên `0–360°`) rồi đứng yên, bật vòng sáng màu nhân vật kèm huy hiệu tổng điểm (`8`, hoặc **`ĐÔI 4!`** nổ tia sáng vàng nếu tung đôi!).
  5. **Tôn trọng `?fast` & `prefers-reduced-motion`**: Bỏ qua hoạt ảnh dài, hiện thẳng kết quả trong `< 40ms` để E2E test và người cần giảm chuyển động chơi mượt ngay.

#### B. Cam Kết Ngẫu Nhiên 100% Độc Lập (Không Phụ Thuộc Bất Kỳ Yếu Tố Nào!)
Tuyệt đối **KHÔNG** có cơ chế "chỉnh tỉ lệ", "hỗ trợ người thua" (rubber-banding), hay "buff máy Khó":
1. **Nguồn sinh số ngẫu nhiên thật (`CSPRNG`)**:
   - Khi chơi thật (`seed == null`): gọi trực tiếp **`crypto.getRandomValues(new Uint32Array(1))`** kết hợp **rejection sampling** (loại bỏ sai lệch modulo: chỉ lấy giá trị `< floor(2^32 / 6) * 6`, rồi `% 6 + 1`) để mỗi mặt `1..6` của từng viên `d1`, `d2` (và `d3` Speed Die) có xác suất **chính xác tuyệt đối `1/6`**, độc lập hoàn toàn với nhau và với mọi lượt trước đó!
   - Khi chạy test tự động truyền `seed` cố định: dùng PRNG 32-bit tách riêng dòng entropy cho xúc xắc để kiểm thử tái lập được (reproducible).
2. **Độc lập tuyệt đối với mọi biến trạng thái**:
   - Hàm `rollDice(G)` **KHÔNG nhận đầu vào** là: vị trí ô hiện tại, cấp độ máy (`easy`/`medium`/`hard`), số tiền, số lần thua/thắng, thời điểm bấm nút, thời gian giữ chén lắc hay góc ném!
   - Hai viên xúc xắc sinh độc lập → xác suất tung đôi luôn đúng `6/36 = 1/6`, xác suất ra 3 lần đôi liên tiếp luôn đúng `1/216`, tổng `2..12` tuân theo đúng phân phối tam giác kinh điển của 2 xúc xắc thật.
3. **Kiến trúc "Kết Quả Trước – Quỹ Đạo Sau" (Result-First Visual Physics)**:
   - Bước 1: `engine.js` rút kết quả thật `(d1, d2[, d3])` **trước** bằng bộ sinh công bằng 1/6.
   - Bước 2: `board3d.js` lấy kết quả đó, chọn ngẫu nhiên vị trí đáp không trùng nhau trong Vùng Đáp An Toàn + góc xoay ngang `yaw ∈ [0, 360°)` + số vòng lộn `(kx, ky, kz)` rồi **tính ngược góc quay xuất phát** sao cho sau khi bay parabol từ đúng ghế người chơi `seat ∈ {0,1,2,3}` và nảy 2–3 nhịp tự nhiên, viên xúc xắc **dừng lại khớp 100% đúng mặt `(d1, d2)` mà engine đã tung**.
   - Nhờ vậy: animation vừa chân thực sống động từ 4 phía bàn, **vừa không bao giờ bị sai lệch xác suất do mô phỏng va chạm vật lý** và **100% đồng bộ giữa chế độ 3D, 2D và engine!**

### 7.7 Hiệu Ứng Trên Map 3D, Biểu Cảm Vui/Buồn (Nhận–Mất Tiền), Xây/Nâng Cấp Nhà & Tối Ưu 60fps

#### A. Hiệu ứng sống động liên tục trên Map 3D (Living Ambient — Siêu Nhẹ)
- **Tàu Bến Bạch Đằng & ghe tam bản trên Sông Sài Gòn**: 1 tàu buýt sông + 2 ghe nhỏ trôi êm dọc đường cong sông Sài Gòn (`Math.sin` nhấp nhô nhẹ theo sóng, để lại vệt bọt nước mảnh trên `fxCanvas`, tốn `< 0.2ms/frame`).
- **Dây đèn lồng Lễ Hội & cờ sở hữu**: Đèn lồng ở ô Lễ Hội (`×2`) đung đưa nhẹ theo gió kèm quầng sáng vàng dịu; biển/cờ màu chủ đất khẽ phất nhẹ.
- **Vệt sáng bước đi (Step Trail Glow)**: Mỗi khi quân cờ nhảy chạm một ô, viền ô sáng nhẹ theo màu nhân vật rồi tắt êm (`280ms`), giúp người chơi dễ theo dõi bước nhảy của cả 3 máy.

#### B. Biểu cảm & Emoji Animation Đồng Bộ (Cả Trên Quân Cờ Map 3D Lẫn Thẻ Nhân Vật HUD)
Tạo phản hồi cảm xúc sống động cho mọi tình huống lớn — **đồng bộ trên góc chân dung HUD (`.em`) lẫn bong bóng emoji mini bay lên ngay phía trên quân cờ trên bàn 3D (`F.emoji(tokenSpot, ...)`)** để mắt người chơi không bao giờ bỏ lỡ:

| Tình huống | Emoji (HUD + Trên Quân Cờ 3D) | Diễn hoạt trên Map 3D & HUD |
| :--- | :---: | :--- |
| **Nhận tiền nhỏ (`< 3.000đ`) / Qua Bến Thành** | `😄` | Quân cờ nhún nhảy vui (`t.b` bounce, không xung đột với di chuyển `t.g`) + sao vàng `F.joy` + xấp tiền bay + chân dung `pop` + tiền `countUp` xanh. |
| **Nhận tiền lớn (`>= 3.000đ`) / Hốt Hũ** | `🤩` | Như trên + **mưa tiền giấy cổ** + vòng sáng vàng + thoại ăn mừng. |
| **Mất tiền nhỏ (`< 3.000đ`) / Đóng thuế** | `😅` | Quân cờ rũ nghiêng nhẹ (`t.b` tilt) + mây xám & giọt mồ hôi xanh `F.sad` + tiền `-X đ` đỏ rơi chậm + chân dung lắc nhẹ `nope`. |
| **Mất tiền lớn (`>= 3.000đ`) / Thiếu nợ (`debt`)** | `😭` | Như trên + rung bàn cờ + chớp viền đỏ cảnh báo + thoại đau ví. |
| **Tung Đôi / Ba Viên Giống Nhau** | `😎` / `🔥` | Nảy nhanh trên chân dung & huy hiệu tổng điểm giữa bàn. |
| **Vào Khám Chí Hòa (`jail`)** | `😱` | Hiện ngay lúc còi hụ đèn xanh–đỏ và song sắt sập! |
| **Đủ Bộ Màu / Cất Biệt Thự / Mở Lễ Hội** | `🥳` *(chủ)* · `😰` *(đối thủ)* | Chủ đất ăn mừng pháo hoa; 1 đối thủ gần đó bật emoji hoảng hốt + thoại né đường! |
| **Phá Sản (`out`)** | `💸` | Bật `1s` trước khi thẻ chuyển sang xám đen `PHÁ SẢN`. |
| **Thắng Chung Cuộc (`over`)** | `👑` | Đeo vương miện lấp lánh trên thẻ vô địch + pháo hoa + mưa hoa mai vàng. |

- **Kỷ luật dọn sạch**: Mọi timer emoji trên thẻ nhân vật (`w._t`) và hạt trên `fxCanvas` **bắt buộc hủy ngay trong `halt()` / `newGame()`**, tự xóa sạch class `.joy`/`.sad` sau `1.25s`, không bao giờ kẹt chữ hay dính sang ván mới.

#### C. Bảng Hiệu Ứng Xây Nhà Kiểu Việt Nam (Giàn Giáo Tre + Bạt Công Trình + Cất Nóc), Lễ Hội & Bỏ Tù

| Sự kiện | Timing | Diễn hoạt 3D / Canvas & Âm thanh (Đậm chất Sài Gòn — Việt Nam) |
| :--- | :---: | :--- |
| **🏠 Xây Nhà Phố Kiểu Việt Nam (Nhà 1 → 4)** | `~720ms` *(xây nhiều nhà liên tiếp rút gọn còn `420ms`/nhà, gối nhịp mượt)* | 1. **Động thổ & Dựng giàn giáo tre (`0–180ms`)**: Khung **cọc tre + bạt che công trình sọc xanh–cam (`BLD.scaffold`)** trồi nhanh quanh móng ô đất (`scaleY: 0 → 1`) + bụi vôi bắn nhẹ dưới chân.<br>2. **Xây tường gạch & Lên tầng (`180–440ms`)**: Bên trong khung giàn giáo, thân **Nhà Phố Sài Gòn** **mọc dựng từ móng lên từng tầng** (`scaleY: 0.12 → 1.0`, rung nhẹ theo nhịp thi công) kèm **tia gạch đỏ–vữa vôi + icon búa/bay thợ hồ** (`fxCanvas`) + **3 tiếng búa gỗ/gạch `"cốc–cốc–cốc!"`** tăng dần cao độ theo bậc nhà `1→4`!<br>3. **Lợp mái tôn & Tháo giàn giáo (`440–600ms`)**: Giàn giáo tre & bạt công trình hạ thu gọn bung ra trong **đám bụi vôi trắng–vàng** đặc trưng công trường VN, để lộ ngôi nhà mái tôn xanh hoàn chỉnh!<br>4. **Cất nóc (`600–720ms`)**: Nhà nảy đàn hồi gọn (`1.0 → 1.08 → 1.0`), bung sao vàng + nhãn `-X đ` + emoji `😄`! |
| **🏛 Nâng Cấp Biệt Thự Pháp Cổ (4 Nhà → 1 Biệt Thự)** | `~1.050ms` | 1. **Giải tỏa 4 Nhà cũ (`0–220ms`)**: Cả 4 Nhà phố **trượt gom vào tâm ô** trong cuộn bụi công trường dày.<br>2. **Giàn giáo tre 2 tầng & Xây Biệt Thự (`220–620ms`)**: Dựng khung giàn giáo tre cỡ lớn + bạt che bao quanh mặt tiền; khối **Biệt Thự Pháp Cổ 2 tầng mái ngói đỏ** mọc uy nghi từ móng lên (`tầng trệt vòm → tầng lầu cửa chớp xanh → mái ngói đỏ`), kèm 3 nhịp tiếng búa + bụi gạch đỏ.<br>3. **Lễ Cất Nóc & Đốt Pháo Khánh Thành (`620–1.050ms`)**: Giàn giáo hạ xuống bung rèm đỏ khai trương, vòng hào quang hoàng kim tỏa tròn, **bắn pháo tép đỏ lách tách + 2 chùm pháo hoa khánh thành** + tiếng chuông + emoji `🥳` (chủ) & `😰` (đối thủ) kèm thoại trầm trồ! |
| **🧱 Bán / Tháo Dỡ Nhà** | `~350ms` | Chỉ thu nhỏ lún xuống **đúng bậc nhà đang bán** *(tuyệt đối không chạy nhầm hiệu ứng gom 4 nhà khi bán 4→3!)* kèm cụm bụi gạch xám nhẹ, tiền mặt bay ngược về tay chủ đất + `countUp`. (Ở bản 2D cũng diễn hiệu ứng thu nhỏ + bụi tương ứng). |
| **🎆 Lễ Hội Sài Gòn & Bắn Pháo Hoa** | `~1.200–1.800ms` | Kích hoạt khi: mở ô **Lễ Hội Sài Gòn ×2** (treo dây đèn lồng đỏ–vàng 3D), hoàn thành **Độc quyền trọn bộ màu**, trúng **Giải Đặc Biệt Xổ Số Kiến Thiết**, hoặc **Thắng chung cuộc** (đại tiệc pháo hoa quanh Chợ Bến Thành + mưa hoa mai vàng!). Tia pháo vút lên từ sa bàn → bung `28–40` tia có trọng lực & đuôi mờ màu đỏ son / vàng đồng / xanh ngọc + tiếng rít & nổ pháo giòn (`firework`). |
| **⛓ Bỏ Tù (Vào Khám Chí Hòa)** | `~920ms` | 1. Đèn **xanh–đỏ nhấp nháy** quanh ô bị bắt (`Vào Khám`, thẻ bài hoặc `Đôi 3/3!`) + còi cảnh sát retro ngắn (`250ms`).<br>2. Quân cờ bay vòng cung **thẳng vào sân trong Khám Chí Hòa bát giác (Ô 10)** (`380ms`, không qua Bến Thành).<br>3. **Khung song sắt 3D sập "RẦM!"** + rung bàn nhẹ (`Common.fx.shake`) + tiếng chốt sắt + thoại dở khóc dở cười! |
| **🔓 Thoát Khám Chí Hòa** | `~420ms` | Khung song sắt kéo lên kèm tiếng mở khóa `"cách!"`, quân cờ nhảy ra hành lang *"Thăm nuôi"* bên ngoài rồi đi tiếp. |
| **🃏 Lật Thẻ `Cơ Hội` / `Xổ Số Kiến Thiết`** | `~650ms` | Lá bài bay vút từ chồng bài giữa sa bàn lên giữa màn hình, lật 3D lộ tranh sepia (`sg-card0..7.jpg`) + hiệu ứng đặc trưng của lá. |

#### D. Kỷ Luật Hiệu Năng 60fps (Mượt Trên Cả Máy Yếu & Điện Thoại)
1. **1 Lớp `<canvas id="fxCanvas">` Duy Nhất + Object Pool**: Cấp phát sẵn mảng cố định tối đa **`100` hạt** tái sử dụng (`0` tạo object mới mỗi khung hình → không giật vì Garbage Collection).
2. **Offscreen Sprite Cache**: Lúc khởi tạo vẽ sẵn 1 lần các hình mini (hạt bụi vôi, tờ tiền cổ, sao vàng, mây buồn, giọt mồ hôi, hoa mai, tia pháo hoa) lên offscreen canvas nhỏ (giống kỹ thuật `PUFF` khói tàu trong `games/ttr/ui.js`), trong vòng lặp chỉ gọi `ctx.drawImage(...)` siêu nhanh.
3. **Adaptive Frame Rate & Tab Pause**: Khi bàn đang đứng yên (chỉ có tàu sông & đèn lồng đung đưa), tự giới hạn vòng vẽ ambient ở **30fps**; ngay khi có hành động (tung xúc xắc, nhảy quân, xây nhà, nhận/mất tiền, pháo hoa) tự tăng lên **60fps** mượt mà; tạm dừng 100% khi ẩn tab (`document.hidden`).
4. **Tối ưu WebGL 3D**: Dùng `THREE.InstancedMesh` cho Nhà phố, Biệt thự, cây me, lồng đèn; giới hạn `pixelRatio <= 1.5`; dùng bóng tiếp xúc vẽ sẵn (baked contact shadow) kết hợp Soft Directional Shadow Map gọn (`1024×1024`, tự tắt nếu GPU yếu `< 40fps`); tuyệt đối không animate `box-shadow` hay `filter: blur()` trên DOM; tắt hết hiệu ứng nặng khi `?fast` hoặc `prefers-reduced-motion`.

### 7.8 Gói Nâng Cấp Mỹ Thuật 3D Đỉnh Cao *(Ưu Tiên Số 1 — 3D Visual Excellence Spec)*

Mục tiêu: đưa bản **3D Three.js** lên tầm mỹ thuật tương đương game bàn cờ 3D thương mại (*Monopoly Plus* × sa bàn kiến trúc Sài Gòn 1970) mà vẫn chạy zero-build offline, mượt `60fps` (`<= 45` draw calls, `<= 35.000` tam giác):

1. **Ánh sáng Điện Ảnh, Độ Bóng Chuẩn & Hệ Thống Đổ Bóng Chân Thật — CẤM MẢNG ĐEN *(Bắt Buộc Làm Đúng Thông Số!)***:
   - **Hệ đèn 3 điểm nắng chiều 3h30 (cấm vùng tối đen chết)**:
     - `HemisphereLight('#fff5e4', '#c9a678', 1.35)` *(màu đất hắt lên sáng ấm `#c9a678`, không dùng màu tối)*.
     - `DirectionalLight` nắng chính `('#ffe6be', 2.45)` đặt **đúng tọa độ `(-8.5, 8.2, 5.2)`** (`~40°` nghiêng xiên đẹp như `sg-poster.jpg`).
     - `DirectionalLight` đèn fill ngược `('#9ad4ce', 0.65)` đặt tại `(7.5, 5.5, -6.5)` để mặt khuất nắng của nhà cửa, Bệnh viện & quân cờ luôn sáng rõ khối, **0 mảng đen chết**.
     - `renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;`.
   - **Khử 100% Shadow Acne & Sọc Đen trên tường/mái**:
     - `PCFSoftShadowMap` `2048×2048` (tự hạ `1024×1024` trên máy yếu), frustum siết khít mặt bàn `[-7.8, 7.8]`, **`sun.shadow.radius = 2.8`**, **`sun.shadow.bias = -0.00035`**, **`sun.shadow.normalBias = 0.022`**.
     - Các tấm mỏng áp tường (`Kit.pan`, cửa sổ, mái hiên phẳng) đặt offset `>= 0.012` và dùng `shadowSide: THREE.FrontSide` để tuyệt đối không tự đổ sọc đen lên mặt tường.
   - **CẤM chồng bóng tạo "mảng đen bệt" (Khóa cứng ngưỡng Opacity 2 lớp)**:
     - **Bóng nắng thật trên mặt bàn/phố (`veil` `ShadowMaterial`)**: màu **nâu ấm `#3b1e0a`**, **`opacity: 0.34`** *(cấm dùng màu đen `#000`, cấm vượt `0.36`)*, `depthWrite: false`.
     - **Bóng nắng thật trên mặt sông Sài Gòn**: tách riêng `ShadowMaterial` màu **xanh rêu `#13383e`**, **`opacity: 0.20`**, `depthWrite: false`.
     - **Bóng tiếp xúc Contact AO (`dark`, `t.s`, `d.s`)**: đặt **đúng chính tâm `(x, 0.017, z)`** *(tuyệt đối không dịch ngược chiều nắng!)*, màu nâu ấm `rgba(56,28,10,.75) → 0`, **`opacity <= 0.18`** dưới công trình/cây và **`opacity <= 0.22 * Math.exp(-y * 2.5)`** dưới quân cờ/xúc xắc — giúp chân vật dính đất tự nhiên mà **KHÔNG BAO GIỜ cộng dồn thành mảng đen xì** khi chồng với `veil`!
     - **Bóng bàn cờ xuống mặt bàn gỗ sồi (`models3d.js`)**: chỉ vẽ **1 lớp bóng mềm duy nhất (`rgba(48,24,8,.42)`, `blur(10px)`)** + 1 tấm `ShadowMaterial` nhẹ (`opacity: 0.28`) nhận bóng khung bàn & ống lắc da — **bỏ ngay lớp `fillRect` đè lần 2 (`rgba(38,18,4,.7)`×2)** gây viền mảng đen quanh chân bàn!
   - **Độ bóng chất liệu PBR chuẩn (không bị vệt phản chiếu đen)**:
     - Hộp `PMREMGenerator` 6 mặt **kín 100% không khe tối**, 4 vách kem–gỗ sáng ấm (`#d8c5a0` / `#b89162`), cửa sổ nắng ấm.
     - Quân cờ & nẹp đồng (`shineM`): kim loại đồng/chrome **`metalness: 0.65, roughness: 0.30, envMapIntensity: 1.25`**; sơn mài Vespa/Xe Lam/ghế đẩu **`metalness: 0.12, roughness: 0.34`** *(cấm `metalness > 0.78` hay `roughness < 0.20` dễ sinh phản chiếu đen gắt!)*.
   - **Đổ bóng động đầy đủ & mượt 60fps**:
     - Bật `castShadow = true` cho `still`, `houses`, `hotels`, `trees`, `cars`, `ferry`, `punts`, `scaf`, `own`, `bars`, `lan`, `pot`, `toks`, `dice`, `cup`; bật `receiveShadow = true` cho `still`, `houses`, `hotels`, `toks`.
     - Gọi **`shade()` từng khung hình khi có hoạt ảnh động (`tws.length > 0`: quân cờ nhảy, xúc xắc lăn, ống lắc nghiêng, giàn giáo/nhà mọc)** và mỗi 2 khung hình khi tàu/xe chạy; bàn đứng yên thì `0` tốn GPU.

2. **Chất Liệu Vật Lý (PBR-Lite) Cho Đồng Thau, Sơn Mài & Mặt Nước Sông Sài Gòn**:
   - **Sông Sài Gòn & Kênh Tàu Hủ sống động**: Nâng từ `MeshBasicMaterial` phẳng sang `MeshPhongMaterial` / `MeshStandardMaterial` có **vân gợn sóng trôi nhẹ (scrolling normal/bump canvas texture)**, **ánh nắng lấp lánh trên mặt nước** và **viền nước nông sáng màu dọc bờ kè đá** (`town3d.js`).
   - **Quân cờ, Nẹp góc đồng & Chóp mái Biệt thự**: Dùng **`MeshStandardMaterial` + Environment Map tạo bằng code (`PMREMGenerator` + studio box 6 mặt ấm áp)** — đồng thau & chrome ống kính/micro (`metalness: 0.72, roughness: 0.28`), thân xe Vespa đỏ/Xe Lam xanh bóng nhẹ như sơn mài (`metalness: 0.15, roughness: 0.35`).
   - **Mặt bàn 3D nổi khối & 40 Ô Đường Tràn Viền Ảnh (Full-Bleed Street Tiles — Không Còn Khoảng Trắng Trống!)**:
     - Gờ viền đỏ son & khung xanh ngọc Đông Dương có bóng chân `AO` mềm; nâng độ nét texture mặt bàn lên **`2048×2048` với `maxAnisotropy` + `LinearMipmapLinearFilter`** để tên 40 đường phố sắc như in khắc ngay cả khi nghiêng 42°.
     - **22 ô đường phố (`t.k === 'st'` trong `art.js`)**: **Vẽ ảnh sepia phủ kín 100% toàn bộ phần thân ô (`ax, ay, aw, ah`, kiểu `object-fit: cover` không méo ảnh, không chừa viền kem/trắng trống quanh ảnh!)** từ sát dải màu cụm tới sát đáy ô. Để chữ tên đường và giá tiền vẫn sắc nét tuyệt đối, phủ **2 dải gradient giấy kem mờ cực êm** ở mép trên (`0..30%`, `rgba(247,239,218,.88) → 0`) và mép đáy (`74..100%`, `0 → rgba(247,239,218,.90)`) kèm viền chữ sáng nhẹ!
     - **4 ô Bến xe & 2 ô Tiện ích**: cũng phủ nền tranh sepia tương ứng tràn viền (`globalAlpha 0.42–0.52`) phía sau biểu tượng đậm nét để cả 40 ô đồng bộ ấm áp, không bị mảng trắng trơn lạc tông.
     - **Sổ Đỏ (`.dd-pic`)**: đổi sang `background-size: cover; background-position: center;` rộng sát khung trong (chiều cao `88px`) thay vì crop 190% để lộ viền trống.

3. **Kiến Trúc 3D Nâng Cấp Nhà Phố (1→4) & Biệt Thự Siêu Đẹp**:
   - **Dùng chung Texture Atlas (`town3d.js`) cho Nhà Phố & Biệt Thự**: mái tôn có sóng & vết thời gian, cửa sắt xếp, cửa chớp xanh, mái ngói vảy cá đất nung rõ chi tiết ngay cả khi zoom cận cảnh!
   - **Biến thể nhẹ cho 4 căn Nhà Phố trên 1 ô (`slot 1..4`)**: 4 căn nhà xoay nhẹ bảng màu tường kem/vàng nhạt/hồng phấn & mái hiên sọc đỏ–kem xen xanh–kem (dùng `InstancedMesh.setColorAt` — **0 draw call tăng thêm!**) để khi xây 4 căn trông đúng như **dãy phố Sài Gòn 1970 thật** thay vì 4 bản copy y hệt nhau.
   - **Biệt Thự Pháp Cổ 3D (`BLD.hotel`)**: thêm **hành lang vòm có chiều sâu**, **lan can con tiện trắng**, **bậc tam cấp đá**, **2 chậu kiểng trước cổng** và **cửa sổ phát sáng đèn vàng ấm (`emissive`)** khi hoàn thành hoặc mở Lễ Hội `×2`!
   - **Hệ Thống Hiển Thị Chủ Quyền Đất Đẳng Cấp Sài Gòn 197x (3 Tầng — Học Theo *Monopoly Plus*, *Marmalade Monopoly* & Biển Hiệu Đông Dương)**:
     Thay vì thanh chữ nhật phẳng trơn đơn điệu, mỗi ô đất đã mua được nhận diện rõ ràng, đẹp mắt và thân thiện người mù màu (màu + huy hiệu riêng):
     1. **Cột Biển Hiệu Đứng & Huy Hiệu Đồng Cổ 3D (`BLD.signpost`, dùng `InstancedMesh` 1 draw call + Atlas 6 nhân vật)**:
        - Đặt gọn sát mép ngoài ô đất (không che tên đường, không che 4 Nhà phố hay quân cờ): gồm **dải đế vát cạnh màu chủ đất** + **trụ đồng mini gắn biển tròn viền đồng in huy hiệu/chân dung thu nhỏ của chủ sở hữu (`sg-char0..5.jpg` hoặc sau ~16:15 nâng lên bộ huy hiệu men sơn mài `sg-crest0..5.jpg`)** + `castShadow = true` đổ bóng thật!
        - **Phân cấp tự động theo trạng thái ô đất**:
          - *Đất lẻ đã mua*: Biển tròn viền đồng cổ màu chủ đất.
          - *Đủ bộ Độc quyền (Monopoly)*: Viền biển nâng lên **vàng hoàng kim phát sáng** + **nối dải viền ánh sáng vàng đồng** chạy liền mạch cả 2–3 ô cùng cụm + thêm **cờ phướn nhỏ phất nhẹ** trên đỉnh cột!
          - *Đang Thế Chấp (Mortgaged)*: Cột biển hạ thấp nửa độ cao, chuyển tông **xám sepia mờ** + hiện **ổ khóa nhỏ** & dấu mộc đỏ nghiêng **`THẾ CHẤP`** trên mặt ô (nhìn phát biết ngay ô miễn thuê `0đ`).
          - *Ô Lễ Hội (`×2`)*: Dây đèn lồng đỏ–vàng đung đưa kèm **quầng sáng vàng dịu (glow halo)** phản xuống mái hiên.
     2. **Hoạt Ảnh "Đóng Dấu Chủ Quyền" Khi Mua / Đấu Giá / Giao Dịch (`~450ms`)**:
        - Vừa mua/thắng đấu giá: **Cột biển hiệu 3D cắm phập từ trên xuống (`y: 0.7 → 0`, nảy đàn hồi)** kèm tiếng đóng dấu mộc (`seal`), vòng sóng màu nhân vật lan quanh ô đất và 4–6 hạt sao/bụi vàng.
        - Đổi chủ (giao dịch/phá sản): Biển chủ cũ **xoay lật 180° (`320ms`)** biến thành màu & huy hiệu của chủ mới!
     3. **Tương Tác "Soi Toàn Bộ Đất Của 1 Người" (Hover Seat Highlight)**:
        - Rê chuột vào bất kỳ **Thẻ Nhân Vật** nào trong 4 thẻ 2 bên → toàn bộ các ô đất thuộc người đó trên bàn 3D/2D **bật sáng viền & nhún nhẹ huy hiệu** để liếc 1 giây thấy trọn lãnh thổ đối thủ!
     4. **Bản Vẽ Nano Banana Mở Rộng (sẵn prompt để tạo ngay khi quota mở lại ~`16:15`)**:
        - 1 tấm lưới 3×2 gồm **6 Huy Hiệu Men Sơn Mài Viền Đồng Cổ Sài Gòn 197x (`sg-crest0..5.jpg`)**: Vespa Đỏ son (Cô Ba), Ấm Trà–Bàn Tính Vàng đồng (Chú Tư), Xe Lam Xanh ngọc (Anh Hai), Máy Ảnh Xanh đen (Ký Giả), Ly Cà Phê Sữa Đá Nâu gỗ (Cậu Út), Micro–Đĩa Than Tím mận (Danh Ca). *(Trước mắt Claude dùng ngay `sg-char0..5.jpg` hoặc `sg-tok0..5.jpg` bo tròn trong viền đồng cổ — không cần chờ!)*

4. **Sa Bàn Sài Gòn 197x Sống Động Như Diorama Thật & Thiết Kế Lại Bệnh Viện Sài Gòn (`BLD.hospital`)**:
   - **Thiết kế lại khối Bệnh Viện / Nhà Thương Sài Gòn 197x (`BLD.hospital` thay khối trắng mái xanh `rex` ở `[-0.66, -2.5]` trong `town3d.js`)**:
     - **Kiến trúc Nhà thương Pháp cổ (Grall / Chợ Rẫy xưa) chữ U có sân trong**: tường trắng ngà `#f7f3e8`, chỉ gờ xanh ngọc y tế `#5d9b94`, mái ngói xanh rêu trầm `#3d7d76`, hành lang vòm thông gió + cửa chớp xanh nhạt.
     - **Sảnh Cấp Cứu nhô phía trước** với 4 cột tròn trắng, bậc thềm rộng và **trán mái tam giác (pediment) gắn biển Chữ Thập Đỏ 3D nổi (`#cc241d` trên nền tròn trắng viền đồng)** nhìn rõ ngay từ góc toàn cảnh.
     - **Dấu Chữ Thập Đỏ lớn trên mặt mái phẳng cánh Đông (vòng tròn trắng + `✚` đỏ son nổi)** để từ góc camera 3D trên cao 42° nhìn 0.5 giây là nhận ra ngay **Bệnh Viện**!
     - **1 chiếc Xe Cứu Thương Sài Gòn 1970 mini (`BLD.ambulance`)** đậu ngay trước sảnh cấp cứu: thân trắng ngà, sọc đỏ bên hông, chữ thập đỏ trên nóc và đèn chớp đỏ trên mui + 2 bồn hoa xanh trong sân trong!
   - **Ghe tam bản & tàu buýt Bến Bạch Đằng** chạy dọc sông để lại **vệt sóng chữ V mềm** phía sau mũi tàu.
   - **Đồng hồ Chợ Bến Thành 3D** có kim giờ/phút chuyển động chầm chậm; **2 chiếc xe lam/Vespa siêu nhỏ** chạy vòng êm trên 2 trục đường chính trong lòng sa bàn (tránh vùng thả xúc xắc).
   - **Hạt bụi nắng chiều Sài Gòn (Golden Sunbeam Motes)**: 12–16 hạt nắng vàng li ti trôi cực chậm qua các vệt nắng xiên trên mặt bàn gỗ sồi (`fxCanvas`, gần như `0ms` CPU) tạo không khí "chiều Sài Gòn 1970" ấm áp.

5. **Xúc Xắc Gỗ, Ống Lắc Da & Camera Điện Ảnh**:
   - **Xúc xắc gỗ 3D**: thêm vân gỗ ấm + chấm tròn lõm nhẹ có viền bóng bên trong trên `A.pipFace()`.
   - **Hero Intro Glide (`900ms`, bỏ qua khi `?fast`)**: Mở đầu ván, camera trượt mượt từ góc thấp hơi nghiêng khoe trọn Nhà thờ Đức Bà – Chợ Bến Thành – 4 quân cờ rồi dừng êm về góc chuẩn `STD (25°, 42°)`.
   - **3 Chế độ Camera tiện tay**: `🎯 Góc 3D chuẩn` · `📖 Nhìn thẳng dễ đọc chữ` · **Double-click vào ô đất / Biệt Thự** để phóng mượt lại gần ngắm kiến trúc rồi bấm lại để lùi về toàn cảnh.

6. **Không Gian & Background Xung Quanh Bàn Cờ Chuẩn 3D Thực Thụ *(Khắc Phục Triệt Để Cảm Giác Phẳng 2D!)***:
   Môi trường xung quanh bàn cờ **KHÔNG được trông như tấm ảnh/lưới 2D trải phẳng dưới đáy** (`MeshBasicMaterial` phẳng lì hay ô phố kẻ caro thấp đều nhau). Nâng cấp thành **khung cảnh 3D đa tầng có chiều sâu ống kính (Tilt-Shift Diorama Sài Gòn 1970)**:
   - **Tầng 1 — Bàn Gỗ Chạm Việt Nam 3D Thật & Đạo Cụ Thư Phòng 1970 (`models3d.js` + `city3d.js`)**:
     - Nâng mặt bàn gỗ từ `MeshBasicMaterial` phẳng lên **`MeshStandardMaterial` (có vân gỗ + bump/roughness phản sáng dịu dưới đèn nắng chiều)**, có **bệ khung gỗ gụ/sồi dày, phào chỉ vát cạnh & nẹp đồng kỷ hà nổi khối 3D thật** (tạo độ chênh cao rõ ràng giữa mặt bàn gỗ nâng cao và không gian phố Sài Gòn phía ngoài — hết cảm giác bàn gỗ bị dán phẳng chung mặt với đường nhựa!).
     - **4 góc đạo cụ 3D tỉ lệ chuẩn, có bóng đổ thật** (đặt thấp tránh che 40 ô & 4 thẻ):
       1. *Phin cà phê nhôm & ly cà phê sữa đá* trên đĩa sứ vẽ chỉ xanh (kèm vệt khói ấm rất nhẹ).
       2. *Đèn bàn đồng chao xanh ngọc 1970* hắt quầng sáng vàng ấm dịu xuống góc gỗ & khung bàn.
       3. *Nhật báo Sài Gòn xưa & ấm tách trà gốm* đặt nghiêng tự nhiên.
       4. *Hộp gỗ đựng tiền giấy cổ 197x & bàn tính gỗ*.
   - **Tầng 2 — Background Thành Phố Sài Gòn 1970 3D Đa Tầng Chiều Cao (Thay Lưới Phẳng 2D!)**:
     - **Phá bố cục lưới vuông phẳng kiểu 2D**: bố trí cụm phố theo **nhịp chiều cao lên–xuống tự nhiên (skyline 3D)** gồm: dãy nhà ống 2–3 tầng mái ngói đỏ–tôn xanh có ban công/mái hiên/biển hiệu 1970, cư xá 5–6 tầng có bồn nước, tháp nước hình nấm, cầu sắt bắc qua sông Sài Gòn nối dài, cần cẩu cảng Khánh Hội & tàu buôn cổ.
     - **Cây me & cây dầu 3D có thân + tầng tán thật** (tránh cục cầu thấp dính đất), xen đèn đường cổ tỏa đốm sáng vàng ấm và vài cửa sổ nhà phố hắt sáng nhẹ lúc nắng chiều muộn.
     - **Vòm Trời Hoàng Hôn Sài Gòn 1970 (`Sky Dome` gradient ấm) + Chiều Sâu Khí Quyển (`FogExp2`)**: nối liền mặt đất xa với bầu trời chiều tà vàng mật–xanh lam dịu, giúp toàn cảnh xoay camera góc nào cũng **có độ sâu 3D thật như game bàn cờ PC/Console (*Monopoly Plus*)** mà vẫn giữ 40 ô cờ chính nổi bật sắc nét 100%!
     - **Kỷ luật 60fps**: Dùng chung **Texture Atlas `town3d.js`**, gộp thành phố mở rộng thành **1 mesh tĩnh + 1 `InstancedMesh` cây** (`<= 52` draw calls, `<= 42.000` tam giác), giữ nút **`🏙 Phố mở rộng`** bật/tắt tùy thích.
   - **Đợt Vẽ Nano Banana Sài Gòn 1970 (chạy sau `~16:15` — chốt hình trước rồi mới giao Claude Code!)**:
     1. *Concept A (Background 3D & Toàn Cảnh)*: Góc nhìn 3D điện ảnh có chiều sâu (tilt-shift diorama) của bàn cờ SaiGonMonopoly đặt trên bàn gỗ gụ Việt Nam nổi khối (phin cà phê, đèn đồng chao xanh hắt nắng ấm, nhật báo, hộp tiền cổ), bao quanh là **background thành phố Sài Gòn 1970 3D đa tầng chiều cao** (nhà phố mái ngói đỏ, cư xá, biển hiệu cổ, hàng me, sông Sài Gòn lấp lánh cầu sắt & cảng tàu) tan dần vào bầu trời nắng chiều vàng mật + 4 thẻ nhân vật Đông Dương 2 bên.
     2. *Concept B (Bệnh Viện 3D)*: Mô hình Nhà thương Sài Gòn 1970 chữ U tường kem mái xanh, **2 chữ thập đỏ lớn** & xe cứu thương cổ đậu trước sảnh.
     3. *Concept C (6 Huy Hiệu Chủ Quyền)*: Bộ 6 huy hiệu men sơn mài viền đồng cổ (`sg-crest0..5.jpg`) cắm trên cột biển hiệu đất 3D.

---

## 8. Kiến Trúc File & Tích Hợp Dự Án

Tuân thủ 100% kiến trúc zero-build hiện tại của **Phòng Board Game**:

```text
games/saigon/
├── index.html      # Khung màn chờ #boot, header .top, canvas 3D + fallback 2D, 4 thẻ nhân vật, khay nút, #sheet, #ov, #fx
├── en.js           # Bản dịch tiếng Anh đầy đủ qua tr.add({...})
├── data.js         # 40 ô đất Sài Gòn 197x, 36 lá bài (16 Cơ Hội, 16 Xổ Số, 4 Lễ Hội), 6 nhân vật & lời thoại
├── engine.js       # Luật thuần JSON (window.SG), CSPRNG độc lập xúc xắc, event log G.ev (không đụng DOM)
├── ai.js           # AI 3 cấp độ (Markov xác suất, định giá, đấu giá, thương lượng Counter-Offer, phá bế tắc)
├── art.js          # Canvas mặt bàn, gỗ sồi/khung xanh ngọc/đồng cổ, Sổ Đỏ, thẻ bài, tiền giấy cổ & xúc xắc
├── models3d.js     # Mô hình 3D low-poly (Kit, Nhà phố, Biệt thự, Giàn giáo tre, 6 quân cờ chi tiết, mặt bàn phòng gỗ)
├── town3d.js       # Khu phố Sài Gòn 197x nổi trong lòng bàn 3D + Texture Atlas 2048×1024 bám theo sg-poster.jpg
├── board3d.js      # Cảnh Three.js: ánh sáng ACES, bóng đổ mềm, nước sông gợn sóng, hoạt ảnh xây nhà VN & camera 3D
├── flat.js         # Bàn cờ 2D phẳng dự phòng cùng giao diện hàm với board3d.js
├── fx.js           # Lớp canvas hiệu ứng 60fps (pool 100 hạt: tiền bay, bụi vôi, pháo hoa, sao, mây buồn, bụi nắng)
├── panels.js       # Mẫu HTML thuần cho các hộp thoại (mua đất, đấu giá, nhà đất, giao dịch, Sổ Đỏ, kết quả)
├── guide.js        # Hướng dẫn từng bước 12 trang tiếng Việt (có mục "Luật hay nhầm" 12 câu hỏi VN)
├── ui.js           # Điều khiển ván, diễn sự kiện G.ev trên bản sao V, nút bấm, window.SGUI
└── style.css       # Phong cách biển hiệu Sài Gòn 197x & Đông Dương cổ điển

shared/vendor/
└── three.min.js    # Thư viện Three.js lưu cục bộ offline (MIT license, ghi nguồn docs/CREDITS.md)

assets/art/                         # ĐÃ TẠO SẴN 45 ẢNH + BẢN ĐÓNG GÓI LOCAL — Claude dùng trực tiếp!
├── sg-local.js                     # Bản đóng gói base64 cho mở trực tiếp file:// (cần cập nhật gồm cả sg-card8..23!)
├── sg-poster.jpg                   # Ảnh bìa thẻ game trên Trang chủ & nền Lobby (Map 3D v2 Đông Dương)
├── sg-board-sepia.jpg              # Nền lòng bàn cờ Đông Dương giấy kem sepia sáng (mặc định đúng tông overview)
├── sg-board-wood.jpg               # Nền lòng bàn cờ gỗ sồi khắc laser sông xanh ngọc (tùy chọn bàn gỗ)
├── sg-char0.jpg .. sg-char5.jpg    # 6 chân dung nhân vật 360×360 (Cô Ba, Chú Tư, Anh Hai, Ký Giả, Cậu Út, Danh Ca)
├── sg-tok0.jpg .. sg-tok5.jpg      # 6 ảnh quân cờ 3D chi tiết 320×320 (Vespa, Ấm trà, Xe lam, Máy ảnh, Ghế đẩu, Micro)
├── sg-house.jpg, sg-hotel.jpg      # 2 ảnh Nhà phố Sài Gòn & Biệt thự Pháp cổ 3D 320×320 (Hướng dẫn / Nhà đất / 2D)
├── sg-corner0.jpg .. sg-corner3.jpg # 4 tranh sepia 380×380 cho 4 ô góc: 0=Bến Thành, 10=Khám Chí Hòa, 20=Thảo Cầm Viên, 30=Bốt Giao Thông
└── sg-card0.jpg .. sg-card23.jpg   # 24 tranh khắc sepia FULL-BLEED 380×380 (phủ riêng gần như 1-1 cho đủ 22 ô phố, 4 bến, 2 tiện ích & 36 thẻ!):
                                    #   --- 8 tranh gốc (sg-card0..7) ---
                                    #   sg-card0: Xe lam & Bến Thành (Bến Xe Miền Đông 35, CH-01/06/07/09, VH-01)
                                    #   sg-card1: Đường Tự Do (Ô 39, CH-02/04/13/16)
                                    #   sg-card2: Sông Sài Gòn & Bến Bạch Đằng (Bến Bạch Đằng 5, CH-05, VH-08, LH-03)
                                    #   sg-card3: Quán cà phê vợt & Xích lô (Bến Xe Miền Tây 25, CH-14/15, VH-07)
                                    #   sg-card4: Hội Hoa Xuân Nguyễn Huệ & Pháo hoa (Đại Lộ Nguyễn Huệ 34, VH-02/04, LH-01/02)
                                    #   sg-card5: Nhà Hát Lớn & Đại Lộ Lê Lợi (Đại Lộ Lê Lợi 31, VH-03/10, LH-04)
                                    #   sg-card6: Hồ Con Rùa & Bưu điện Sài Gòn (Duy Tân 24, Bưu Điện 28, CH-03/08, VH-06/09)
                                    #   sg-card7: Chợ Bình Tây & Thợ vẽ biển hiệu (Chợ Bình Tây 9, CH-12, VH-05/13/15/16)
                                    #   --- 16 tranh MỚI vừa vẽ bằng Nano Banana (sg-card8..23 — mỗi phố 1 tranh riêng!) ---
                                    #   sg-card8:  Bệnh Viện Sài Gòn 197x chữ thập đỏ + xe cứu thương (Hồng Thập Tự 21, thẻ VH-14 Chợ Rẫy & mẫu 3D BLD.hospital!)
                                    #   sg-card9:  Nhà Thờ Đức Bà Sài Gòn (Công Lý 29 / Pasteur 23)
                                    #   sg-card10: Ga Xe Lửa Sài Gòn 1970 (Ga Xe Lửa 15)
                                    #   sg-card11: Điện Lực Chợ Quán bên kênh Tàu Hủ (Điện Lực 12)
                                    #   sg-card12: Bến Bình Đông ghe hoa & nhà kho (Bến Bình Đông 3)
                                    #   sg-card13: Phố Lồng Đèn & Tiệm Thuốc Bắc Chợ Lớn (Đồng Khánh 6, Tổng Đốc Phương 8)
                                    #   sg-card14: Thương Xá Tax góc Lê Lợi – Nguyễn Huệ (Thương Xá Tax 37)
                                    #   sg-card15: Đại Lộ Hàng Me & Biệt Thự Pháp (Phan Đình Phùng 19, Đại Lộ Thống Nhất 32)
                                    #   sg-card16: Xóm Chiếu & Cảng Khánh Hội phơi chiếu (Xóm Chiếu 1)
                                    #   sg-card17: Phan Thanh Giản cổng trường & nhà sách (Phan Thanh Giản 11)
                                    #   sg-card18: Cầu & Chợ Trương Minh Giảng (Trương Minh Giảng 13)
                                    #   sg-card19: Góc Phở Gà Hiền Vương (Hiền Vương 14)
                                    #   sg-card20: Phố Vải & Lụa Nguyễn Trãi (Nguyễn Trãi 16)
                                    #   sg-card21: Võ Tánh — Ngã Sáu Phù Đổng Vespa & Xe Lam (Võ Tánh 18)
                                    #   sg-card22: Dinh Gia Long mặt tiền cổ điển (Gia Long 26)
                                    #   sg-card23: Chợ Tân Định 3 tháp chuông (Hai Bà Trưng 27)
                                    #   (riêng 4 lá Khám Chí Hòa CH-10, CH-11, VH-11, VH-12 dùng sg-corner1.jpg / sg-corner3.jpg!)

docs/rules/
└── saigon.md       # Quy chuẩn luật chi tiết + nguồn tham khảo (viết trước khi code engine)
```

### Tích hợp Trang chủ & Kiểm thử
- **Trang chủ (`index.html`, `hub/hub.js`, `hub/hub.css`)**:
  - Thêm mục `saigon` vào `GAMES` và `<section class="view game" id="v-saigon">`.
  - Cập nhật `.grid` trong `hub/hub.css` từ `repeat(3, ...)` sang **lưới 4 game cân đối** (`repeat(4, minmax(0, 1fr))` trên màn rộng ≥ 1180px, `repeat(2, minmax(0, 1fr))` trên màn trung bình, `1fr` trên điện thoại).
- **Bộ kiểm thử tự động bắt buộc (chi tiết xem [docs/SAIGONOPOLY-TEST-PLAN.md](SAIGONOPOLY-TEST-PLAN.md))**:
  - `tests/saigon-rules.test.js`: 20 ca biên Monopoly khét tiếng nhất (lùi 3 ô vào Vận Hội/Thuế, thiếu 32 nhà khi bán Biệt thự, phá sản dây chuyền, phí chuyển thế chấp 10%, đấu giá, Speed Die, 3 luật nhà VN).
  - `tests/saigon-sim.test.js`: **Đấu trường 4 máy tự đấu ~400 ván qua 15 kịch bản** (gồm **6 kịch bản Chơi Tới Cùng `maxRounds = ∞`** bắt buộc 3 người phá sản, **6 kịch bản ép thế Tàn Cuộc/Khóa 32 nhà/Đóng Băng Mảnh Lẻ/Domino Phá Sản**, phân hạng AI, tiebreaker hòa & Fuzz hỗn loạn) + trọng tài độc lập kiểm tra bất biến & KPI độ hay nhịp ván.
  - `tests/fair.test.js`: Xác minh AI không xem trước chồng thẻ `Cơ Hội`/`Vận Hội` úp, không đọc hạt giống xúc xắc, và **kiểm thử thống kê độ công bằng xúc xắc trên 12.000 lượt tung** (phân phối đều `1/6 ± 1.5%`, tỉ lệ tung đôi `≈ 1/6`, không tương quan cấp độ AI/tài sản).
  - `tests/e2e/saigon.spec.js` *(**CHỈ Desktop `1280×800` & `1366×768`**)*: Bot chơi trọn ván 4 người qua Chrome, đối chiếu số liệu DOM vs Engine, kiểm tra 29 ảnh, chế độ 3D/2D, chống bấm nhầm/bấm đúp nút và tích hợp Hub 4 game.

---

## 9. Lộ Trình Triển Khai Đề Xuất (5 Bước)

| Bước | Hạng mục | Đầu ra kiểm chứng được |
| :---: | :--- | :--- |
| **M1** | **Chốt luật & Tài liệu** (`docs/rules/saigon.md`, `games/saigon/data.js`) | Chốt tên game, danh sách 40 ô, 32 thẻ bài, 6 nhân vật, thông số chế độ Nhanh & Cổ điển. |
| **M2** | **Engine & AI 3 cấp độ** (`games/saigon/engine.js` + unit tests) | Chạy 20 ca biên (`saigon-rules.test.js`), **15 kịch bản / ~400 ván 4 máy gồm Chơi Tới Cùng (`saigon-sim.test.js`)** và 12.000 lượt xúc xắc (`fair.test.js`) đạt 100% bất biến, 100% `last_survivor` ở S1–S12, tỉ lệ thắng `Khó > Trung bình > Dễ`. |
| **M3** | **Mỹ thuật 197x & Bàn cờ** (`art.js`, `style.css`, ảnh chân dung/poster) | Bàn sepia/gỗ sông Sài Gòn 11×11 (3D & 2D), 40 ô mái hiên phố cổ, 6 quân cờ 3D, Nhà phố/Biệt thự, Sổ Đỏ & 2 bộ thẻ retro. |
| **M4** | **Giao diện tương tác & Hoạt ảnh** (`ui.js`, `guide.js`, `index.html`, `en.js`, nối Hub) | Chơi trọn vẹn 4 người (Nhanh / Cổ Điển / Tới Cùng) với xúc xắc 4 hướng, nhảy quân, đấu giá nhanh, giao dịch trực quan, quản lý/thanh lý tài sản, hướng dẫn từng bước và song ngữ Việt/Anh. |
| **M5** | **Kiểm thử toàn diện & Tinh chỉnh** | `npm run lint`, `npm test`, `npm run test:e2e` (gồm `saigon.spec.js` **Desktop Only `1280×800` & `1366×768`**, 6 ca D1–D6) đạt 100% xanh. |

---

## 10. Trạng Thái Bàn Giao Cho Claude Code
- **Đã hoàn tất phần Design & Plan**:
  - **45 ảnh tài nguyên** đã cắt & kiểm tra sạch trong `assets/art/` (`sg-poster.jpg`, `sg-board-sepia.jpg`, `sg-board-wood.jpg`, `sg-char0..5.jpg`, `sg-tok0..5.jpg`, `sg-house.jpg`, `sg-hotel.jpg`, `sg-corner0..3.jpg`, **`sg-card0..23.jpg`** gồm 16 tranh phố cổ & Bệnh Viện Sài Gòn chữ thập đỏ vừa tạo mới).
  - Đầy đủ đặc tả luật (40 ô, 36 lá bài gồm 32 chuẩn + 4 Lễ Hội, 12 quy tắc người Việt hay tranh cãi + 3 công tắc Luật Nhà, **3 chế độ nhịp độ gồm `🔥 Tới Cùng` không giới hạn vòng**), AI 3 cấp độ có cơ chế phá bế tắc tự nhiên, Map 3D micro-diorama + 6 quân cờ 3D chi tiết, **Animation thả xúc xắc từ 4 hướng ghế ngẫu nhiên tuyệt đối (`crypto.getRandomValues`)**, và bộ kế hoạch kiểm thử 4 tầng + 15 kịch bản tại [SAIGONOPOLY-TEST-PLAN.md](SAIGONOPOLY-TEST-PLAN.md).
- **2 điểm nhỏ người dùng chốt trước khi Claude bắt đầu M1**:
  1. Cho phép nút chuyển qua lại giữa lòng bàn **Giấy kem sepia sáng** (mặc định) và **Gỗ khắc sông xanh ngọc** trong cài đặt hay chỉ dùng 1 bản?
  2. Giữ 6 nhân vật thuần hình ảnh + quân cờ 3D + câu thoại (công bằng chuẩn Monopoly), hay thêm công tắc tùy chọn *"Tài lẻ nhẹ"* (1 lần/ván)?
