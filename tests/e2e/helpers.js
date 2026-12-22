// Tiện ích chung cho test e2e: chèn bot vào trang và gom lỗi trang (lỗi JS, console.error, file không tải được).
const path = require('path');

async function prepare(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|favicon/.test(m.text() + (m.location().url || ''))) errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => { if (!/fonts\.g/.test(r.url())) errors.push('requestfailed: ' + r.url()); });
  await page.addInitScript({ path: path.join(__dirname, 'bots.js') });
  return errors;
}
module.exports = { prepare };
