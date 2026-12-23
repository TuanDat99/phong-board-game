// Tiện ích chung cho test e2e: chèn bot vào trang và gom lỗi trang (lỗi JS, console.error, file không tải được).
const path = require('path');

async function prepare(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|favicon/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text()); });
  // nhạc nền là luồng dài: rời trang hoặc tua bài thì trình duyệt tự ngắt (ERR_ABORTED), không phải lỗi
  // ERR_ABORTED: trình duyệt tự huỷ lượt tải dở vì rời game sớm; file thiếu thật thì báo 404 ở console
  page.on('requestfailed', (r) => { if (/assets\/(audio|fonts|art)\//.test(r.url()) && /ERR_ABORTED/.test((r.failure() || {}).errorText || '')) return; if (!/fonts\.g/.test(r.url())) errors.push('requestfailed: ' + r.url()); });
  await page.addInitScript({ path: path.join(__dirname, 'bots.js') });
  return errors;
}
// Thư Tình: bạn đi trước. Máy đi trước thì đôi khi loại bạn ngay lượt đầu, bài test sẽ chờ mãi không tới lượt.
const youFirst = (page) => page.evaluate(() => {
  const real = LL.newGame;
  LL.newGame = (o) => { let G; do G = real(o); while (G.starter !== 0); return G; };
});
module.exports = { prepare, youFirst };
