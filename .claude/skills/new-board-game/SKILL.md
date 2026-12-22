---
name: new-board-game
description: Thêm một board game mới vào Phòng Board Game (thư mục games/<id>, engine, giao diện, ảnh, trang chủ, luật, test). Dùng khi người dùng muốn làm thêm game.
---

# Thêm game mới

## 0. Ranh giới
Được làm game cùng thể loại, cùng cơ chế, hoặc theo thiết kế của người dùng. **Không** tái tạo một game có thật: tên, nhân vật, tranh, chữ trên lá, bố cục bàn, bản đồ phải là của dự án (tranh phạm vi công cộng hoặc tự vẽ SVG). Đặt tên tiếng Việt riêng; trang chủ ghi "kiểu <thể loại>".

## 1. Luật
Dùng skill `game-rules-research`: viết `docs/rules/<id>.md` trước khi code (bộ chơi, chuẩn bị, lượt, kết thúc, các ca biên).

## 2. Tạo thư mục `games/<id>/`
Sao chép khung từ game gần giống nhất (`loveletter` cho game bài ít lá, `geisha` cho 2 người hành động, `ttr` cho bản đồ):
```
games/<id>/index.html   khung trang: #boot (màn chờ), header .top (#bResult, #bGuide, #bSnd, #bQuit), vùng chơi, #ov, #fx
                        + đoạn script báo lỗi tải file ở đầu <head> (chép từ game khác)
                        + <script src="../../shared/common.js"> rồi art.js, engine.js, ui.js
games/<id>/engine.js    theo skill board-game-engine; xuất một biến toàn cục (vd. g.XY)
games/<id>/ui.js        theo skill game-ui; cuối file: window.<ID>UI = { state, busy, newGame } và Common.launch([...ảnh], start)
games/<id>/art.js       SVG/ảnh lá bài; id trong <defs> phải riêng
games/<id>/style.css    biến màu ở :root trong index.html, ảnh ../../assets/art/...
```
Nhạc nền: `assets/audio/music-<id>.mp3` (tự phát theo tên thư mục game; chỉ CC0/phạm vi công cộng, ghi nguồn vào `docs/CREDITS.md`).
Ảnh đặt ở `assets/art/` (jpg, nén nhỏ, phạm vi công cộng; ghi nguồn trong phần chân trang chủ).

## 3. Nối vào trang chủ
- `hub/hub.js`: thêm một mục trong `GAMES` (`id`, `file: 'games/<id>/index.html'`, `name`, `short`, `sub`, `art`, `tags`, `text`).
- `index.html`: thêm nút trong `#tabs` và một `<section class="view" id="v-<id>">` (chép từ game khác).

## 4. Test
- `tests/engines.test.js`: chơi nhiều seed cho mọi số người + bất biến.
- `tests/e2e/bots.js`: bot bấm qua giao diện; thêm ca trong `games.spec.js`, `layout.spec.js`, và mục trong `hub.spec.js`.
- `npm test && npm run test:e2e` phải xanh.

## 5. Ghi lại
Cập nhật bảng game trong `CLAUDE.md`.
