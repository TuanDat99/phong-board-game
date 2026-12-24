# Nguồn tranh, font, nhạc và âm thanh

Mọi file dưới đây đều nằm sẵn trong dự án, game không tải gì từ mạng khi chơi.
Thêm file mới thì **chỉ dùng CC0 / phạm vi công cộng / OFL** và ghi vào đây. Lưu ý kiểm tra giấy phép của cả bản nhạc lẫn **bản thu**.

## Tranh (`assets/art/`)
| File | Là gì | Nguồn |
|---|---|---|
| `hk0`, `hk2`–`hk6`, `it6` | 6 Geisha và mặt nạ cáo | Tạo bằng AI (Gemini) cho dự án này |
| `hk1` (Lan) | Geisha nâng chén trà | **Bản tạm**: sửa từ `hk3` (đổi màu áo, vẽ thêm chén trà và hoa tử đằng bằng code). Thay bằng tranh riêng khi có, mô tả ở Phần 0 của [POLISH-PLAN.md](POLISH-PLAN.md) |
| `it3` | Cành hoa anh đào | Vẽ bằng code cho dự án này |
| `geisha-bg` | Nền lâu đài và rừng anh đào | Xử lý thành tranh màu nước từ ảnh [Osaka Castle - 2024-07-21](https://commons.wikimedia.org/wiki/File:Osaka_Castle_-_2024-07-21.png) của AndrewTheWiki, CC0; cành đào vẽ thêm bằng code |
| `it0`, `it1`, `it2`, `it4`, `it5` | Cổ vật Nhật Bản | Bộ sưu tập mở của The Met |
| `ll1`–`ll8` | Chân dung Thư Tình | Tranh sơn dầu phạm vi công cộng (tên hoạ sĩ ở chân trang chủ) |
| `box-ttr` | Mặt hộp Tàu Xuyên Âu ở trang chủ | Klemens Brosch, *Der Schnellzug*, 1924, Österreichische Galerie Belvedere, phạm vi công cộng ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klemens_Brosch_-_Der_Schnellzug_-_5294_-_Österreichische_Galerie_Belvedere.jpg)) |
| `box-ll` | Mặt hộp Thư Tình ở trang chủ | Gấm đỏ, khung vàng, dấu sáp vẽ bằng SVG cho dự án này; chân dung là `ll8` |
| `ttr-poster` | Bìa Tàu Xuyên Âu ở màn chọn ván | Chụp từ chính bàn chơi 3D của dự án |
| `eu`, `ban`, `pho`, `ll-bg` | Cảnh nền | Vẽ cho dự án này |
| `sg-*` | SaiGonMonopoly: bản đồ, tranh ô phố & ô đặc biệt (`sg-card0..29`, trong đó `sg-card27` vẽ áp phích đồ hoạ cho dự án), lưng hai bộ thẻ (`sg-deck-c`, `sg-deck-x`; `sg-card28`, `sg-card29` cắt vuông từ hai tranh này), nhân vật, quân cờ, 6 huy hiệu đồng (`sg-crest*`), mặt bàn gỗ gụ (`sg-desk-wood`), nền phố cổ 19xx (`sg-city-19xx`), năm cấp nhà (`sg-house1`–`sg-house4`, `sg-hotel`), bìa | Tạo bằng AI (Gemini Nano Banana) và đồ hoạ cho dự án này |

## Font (`assets/fonts/`, khai báo trong `fonts.css`)
- Giao diện chung: Be Vietnam Pro; tiêu đề trang chủ: Playfair Display.
- Thư Tình: Cormorant Garamond, EB Garamond, Charm. Phố Geisha: Noto Serif, Philosopher. Tàu Xuyên Âu: Rokkitt.

Tải từ Google Fonts, giấy phép SIL Open Font License 1.1.
Mỗi font có 3 phần: `latin`, `latin-ext`, `vietnamese`.

## Nhạc nền (`assets/audio/music-<id>.mp3`)
| Game | Bản nhạc | Người thu / sáng tác | Giấy phép | Nguồn |
|---|---|---|---|---|
| `ttr` | Erik Satie, Gymnopédie số 1 | Teknopazzo | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1..ogg) |
| `loveletter` | J. S. Bach, Aria (Biến tấu Goldberg), tiếng harpsichord | Membeth | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bach.Aria.Goldberg-Variationen.WerckmeisterIII.Harpsichord.Raumklang.ogg) |
| `geisha` | Tyhosi Garden 3 (koto, shakuhachi) | Tozan | CC0 | [OpenGameArt](https://opengameart.org/content/tyhosi-garden-3) |
| `saigon` | Serenade Guitar | Flixberry Entertainment | CC0 | [OpenGameArt](https://opengameart.org/content/serenade-guitar) |

Đã cắt khoảng lặng, cân âm lượng, thêm fade và nén lại thành MP3.

## Tiếng bài (`deal-*`, `flip-*`, `place-*`, `piece-*`, `shuffle`)
Casino Audio 1.1 của Kenney (kenney.nl), CC0, tải từ [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips).
Các tiếng còn lại (`heart`, `win`, `out`, `train`, `click`, `note`, `bell`, `whistle`, `seal`, `clash`, `deny`, `shatter`, `knock`…) tổng hợp bằng Web Audio trong `shared/common.js`.

## Thư viện (`shared/vendor/`)
Three.js, giấy phép MIT, vẽ bàn 3D của SaiGonMonopoly. Khối nhà, quân cờ, giàn giáo dựng bằng code cho dự án này.

## Tên gọi
SaiGonMonopoly là bản chơi không chính thức, viết lại từ đầu. "Monopoly" là nhãn hiệu của Hasbro; dự án không liên quan tới Hasbro.
