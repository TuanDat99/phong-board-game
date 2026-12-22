# Nguồn font, nhạc và âm thanh

Mọi file dưới đây đều nằm sẵn trong dự án, game không tải gì từ mạng khi chơi.
Thêm file mới thì **chỉ dùng CC0 / phạm vi công cộng / OFL** và ghi vào đây. Lưu ý kiểm tra giấy phép của cả bản nhạc lẫn **bản thu**.

## Font (`assets/fonts/`, khai báo trong `fonts.css`)
Be Vietnam Pro, Barlow Condensed, Playfair Display, Noto Serif, Dancing Script. Tải từ Google Fonts, giấy phép SIL Open Font License 1.1.
Mỗi font có 3 phần: `latin`, `latin-ext`, `vietnamese`.

## Nhạc nền (`assets/audio/music-<id>.mp3`)
| Game | Bản nhạc | Người thu / sáng tác | Giấy phép | Nguồn |
|---|---|---|---|---|
| `ttr` | Erik Satie, Gymnopédie số 1 | Teknopazzo | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1..ogg) |
| `loveletter` | J. S. Bach, Aria (Biến tấu Goldberg), tiếng harpsichord | Membeth | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bach.Aria.Goldberg-Variationen.WerckmeisterIII.Harpsichord.Raumklang.ogg) |
| `geisha` | Tyhosi Garden 3 (koto, shakuhachi) | Tozan | CC0 | [OpenGameArt](https://opengameart.org/content/tyhosi-garden-3) |

Đã cắt khoảng lặng, cân âm lượng, thêm fade và nén lại thành MP3.

## Tiếng bài (`deal-*`, `flip-*`, `place-*`, `piece-*`, `shuffle`)
Casino Audio 1.1 của Kenney (kenney.nl), CC0, tải từ [OpenGameArt](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips).
Các tiếng còn lại (`heart`, `win`, `out`, `train`, `click`) tổng hợp bằng Web Audio trong `shared/common.js`.
