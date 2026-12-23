/* Ngôn ngữ giao diện: Việt (gốc) hoặc Anh.
   Chữ tiếng Việt viết thẳng trong mã và bọc bằng tr('…'). Bản tiếng Anh nằm trong shared/en.js và games/<id>/en.js:
   tr.add({ 'chữ Việt': 'English', … }). Đoạn dài có mã riêng: tr('<p>…</p>', 'g1') tra theo mã 'g1'.
   Phải nạp trước mọi file khác. tests/i18n.test.js báo lỗi khi có chữ chưa bọc hoặc chưa dịch. */
(function (g) {
  'use strict';
  const D = {}, VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
  let lang = 'vi';
  try { lang = (/[?&]lang=(vi|en)\b/.exec(g.location.search) || [])[1] || (g.localStorage.getItem('lang') === 'en' ? 'en' : 'vi'); } catch (e) { /* bỏ qua */ }

  // một đoạn chữ không có thẻ; khoảng trắng hai đầu giữ nguyên
  function one(s) {
    if (D[s] !== undefined) return D[s];
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    if (m[2] && D[m[2]] !== undefined) return m[1] + D[m[2]] + m[3];
    if (VI.test(s)) tr.miss[s] = 1;
    return s;
  }
  // chữ lẫn thẻ HTML (có khi là một mẩu bị cắt giữa thẻ): chỉ dịch phần chữ và title/aria-label
  function mixed(s) {
    s = s.replace(/\b(title|aria-label)="([^"<>]*)/g, function (_, k, v) { return k + '="' + one(v); });
    return s.replace(/<[^>]*>?|[^<]+/g, function (part, at) {
      if (part[0] === '<') return part;
      if (at) return one(part);
      const cut = part.search(/["=>]/), end = part.indexOf('>');
      if (cut < 0) return one(part);
      const head = part[cut] === '=' ? part.slice(0, cut) : one(part.slice(0, cut));
      return end < 0 ? head + part.slice(cut) : head + part.slice(cut, end + 1) + one(part.slice(end + 1));
    });
  }
  function tr(s, key) {
    if (lang === 'vi') return s;
    if (key) { if (D[key] === undefined) tr.miss[key] = 1; return D[key] === undefined ? s : D[key]; }
    if (D[s] !== undefined) return D[s];
    return /["<>]/.test(s) ? mixed(s) : one(s);
  }
  tr.miss = {};
  tr.lang = lang;
  tr.add = function (o) { for (const k in o) D[k] = o[k]; };
  // câu nhật ký ghép từ tên người: "You" giữa câu viết thường
  tr.log = function (s) { return lang === 'en' ? s.replace(/([^.!?:]\s)You\b/g, '$1you') : s; };
  // dịch phần chữ viết sẵn trong HTML
  tr.page = function (root) {
    if (lang === 'vi') return;
    document.documentElement.lang = 'en';
    document.title = one(document.title);
    const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) { if (n.data.trim() && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.data = one(n.data.replace(/\s+/g, ' ')); } else ['title', 'aria-label'].forEach(function (a) { if (n.hasAttribute(a)) n.setAttribute(a, one(n.getAttribute(a))); });
    }
  };
  // nút đổi tiếng: trang chủ và màn bắt đầu ván. Đổi xong thì nạp lại trang (chỉ đổi được khi chưa vào ván nên không mất gì)
  tr.switcher = function () { return '<span class="lang" role="group" aria-label="Ngôn ngữ / Language"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5s1.2-6.1 3.8-8.5z"/></svg>' + ['vi', 'en'].map(function (l) { return '<button type="button" lang="' + l + '" data-lang="' + l + '" aria-pressed="' + (l === lang) + '" aria-label="' + (l === 'vi' ? 'Tiếng Việt' : 'English') + '">' + l.toUpperCase() + '</button>'; }).join('') + '</span>'; };
  tr.set = function (l) {
    if (l === lang) return;
    try { g.localStorage.setItem('lang', l); } catch (e) { /* bỏ qua */ }
    if (g.parent && g.parent !== g) g.parent.postMessage({ hub: 'lang' }, '*'); else g.location.reload();
  };
  if (g.document) document.addEventListener('click', function (e) { const b = e.target.closest && e.target.closest('[data-lang]'); if (b) tr.set(b.dataset.lang); });
  g.tr = tr;
})(typeof window !== 'undefined' ? window : globalThis);
