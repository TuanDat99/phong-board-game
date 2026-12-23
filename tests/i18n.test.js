/* Bản tiếng Anh phải đủ: mọi chuỗi tiếng Việt trong mã đều bọc bằng tr(…) và đều có bản dịch; chữ viết sẵn trong HTML cũng vậy.
   Chạy cùng npm test. Thêm chữ mới mà quên dịch thì test này chỉ ra đúng file và dòng. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const espree = require('espree');

const ROOT = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
const PLACES = /^(Cádiz|București|Athína)$/; // tên thành phố giữ nguyên
const game = (id) => fs.readdirSync(path.join(ROOT, 'games', id)).filter((f) => f.endsWith('.js') && f !== 'en.js').map((f) => 'games/' + id + '/' + f);
const SETS = [
  { name: 'trang chủ và phần dùng chung', dict: [], js: ['hub/hub.js', 'shared/common.js', 'shared/cards.js'], html: 'index.html' },
  ...['ttr', 'loveletter', 'geisha', 'saigon'].map((id) => ({ name: id, dict: ['games/' + id + '/en.js'], js: game(id), html: 'games/' + id + '/index.html' }))
];

// nạp lang.js như trình duyệt đang chọn tiếng Anh
function english(dict) {
  const box = { location: { search: '?lang=en' } };
  box.window = box;
  vm.createContext(box);
  ['shared/lang.js', 'shared/en.js'].concat(dict).forEach((f) => vm.runInContext(read(f), box, { filename: f }));
  return box.tr;
}
function strings(file) {
  const out = [], ast = espree.parse(read(file), { ecmaVersion: 2022, loc: true });
  (function walk(n, call) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.name === 'tr') {
      out.push({ line: n.loc.start.line, call: n });
      return n.arguments.forEach((a) => walk(a, true));
    }
    if (!call && ((n.type === 'Literal' && typeof n.value === 'string' && VI.test(n.value)) || (n.type === 'TemplateElement' && VI.test(n.value.raw)))) out.push({ line: n.loc.start.line, bare: n.value.raw || n.value });
    Object.keys(n).forEach((k) => { const c = n[k]; if (Array.isArray(c)) c.forEach((x) => walk(x, call)); else if (c && typeof c.type === 'string') walk(c, call); });
  })(ast, false);
  return out;
}

for (const s of SETS) {
  test('Tiếng Anh đủ chữ: ' + s.name, () => {
    const tr = english(s.dict), bad = [];
    const check = (where, text, key) => {
      Object.keys(tr.miss).forEach((k) => delete tr.miss[k]);
      const en = tr(text, key);
      if (Object.keys(tr.miss).length || VI.test(en)) bad.push(where + ' chưa dịch: ' + (Object.keys(tr.miss)[0] || en).slice(0, 90));
    };
    s.js.forEach((f) => strings(f).forEach((x) => {
      const at = f + ':' + x.line;
      if (x.bare) { if (!PLACES.test(x.bare)) bad.push(at + ' chưa bọc tr(): ' + x.bare.slice(0, 90)); return; }
      const [a, k] = x.call.arguments;
      if (!a || a.type !== 'Literal') return;
      if (!k) check(at, a.value);
      else (k.type === 'ConditionalExpression' ? [k.consequent, k.alternate] : [k]).forEach((q) => check(at, a.value, q.value));
    }));
    // chữ, title và aria-label trong HTML
    const html = read(s.html).replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<meta[^>]*>/g, '');
    html.replace(/\b(?:title|aria-label)="([^"]+)"/g, (_, v) => check(s.html, v));
    html.replace(/>([^<]+)</g, (_, t) => { if (t.trim()) check(s.html, t.replace(/\s+/g, ' ')); });
    assert.deepStrictEqual(bad, []);
  });
}
