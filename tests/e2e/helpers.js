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
module.exports = { prepare };
