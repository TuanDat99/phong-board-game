// Đóng gói các ảnh vẽ lên bàn cờ SaiGonMonopoly thành assets/art/sg-local.js.
// Khi mở thẳng index.html từ ổ đĩa (file://), trình duyệt không cho bàn 3D dùng ảnh lấy từ file nên bản đồ thành đen;
// ảnh nằm sẵn trong file .js thì dùng được. Trang web chạy qua máy chủ không tải file này.
// Chạy lại sau khi đổi một trong các ảnh dưới đây: npm run embed-art
const fs = require('fs');
const path = require('path');

const ART = path.join(__dirname, '..', 'assets', 'art');
const OUT = path.join(ART, 'sg-local.js');
const NAMES = ['board-sepia', 'board-wood', 'desk-wood', 'city-19xx', 'deck-c', 'deck-x'];
for (let k = 0; k < 30; k++) NAMES.push('card' + k);
for (let k = 0; k < 4; k++) NAMES.push('corner' + k);
for (let k = 0; k < 6; k++) NAMES.push('char' + k, 'crest' + k);

function build() {
  const rows = NAMES.map(function (n) {
    return "  '" + n + "': 'data:image/jpeg;base64," + fs.readFileSync(path.join(ART, 'sg-' + n + '.jpg')).toString('base64') + "'";
  });
  return '// SINH TỰ ĐỘNG bằng "npm run embed-art", đừng đọc hay sửa tay.\nwindow.SGLocal = {\n' + rows.join(',\n') + '\n};\n';
}

if (require.main === module) {
  fs.writeFileSync(OUT, build());
  console.log('Đã ghi ' + path.relative(process.cwd(), OUT));
}
module.exports = { build, OUT, NAMES };
