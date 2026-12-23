/* Trang chủ: bốn game, mỗi lúc chỉ mở một game trong khung riêng; chuyển sang game khác thì khung cũ được gỡ hẳn (có hỏi trước nếu đang chơi dở) */
(function () {
  'use strict';
  const $ = function (s, r) { return (r || document).querySelector(s); };
  // art: cảnh nền của thẻ; box: tranh in trên mặt hộp; bt: tên in trên hộp (chỗ xuống dòng); era: nhãn chủ đề góc tranh
  const GAMES = [
    { id: 'ttr', file: 'games/ttr/index.html', name: tr('Tàu Xuyên Âu'), sub: tr('Xây đường sắt, kiểu Ticket to Ride Europe'), art: 'assets/art/eu.jpg', box: 'assets/art/box-ttr.jpg', bt: tr('Tàu<br>Xuyên Âu'), era: tr('Châu Âu · 3D'), n: '2–5', min: '20–45', lv: tr('Vừa sức') },
    { id: 'loveletter', file: 'games/loveletter/index.html', name: tr('Thư Tình Hoàng Cung'), sub: tr('Đoán bài và đánh lừa, kiểu Love Letter'), art: 'assets/art/ll-bg.jpg', box: 'assets/art/box-ll.jpg', bt: tr('Thư Tình<br>Hoàng Cung'), era: tr('Hoàng cung'), n: '2–4', min: '5–15', lv: tr('Dễ học', 'hub-easy') },
    { id: 'geisha', file: 'games/geisha/index.html', name: tr('Phố Geisha'), sub: tr('Lấy lòng Geisha, kiểu Hanamikoji'), art: 'assets/art/pho.jpg', box: 'assets/art/hk3.jpg', bt: tr('Phố<br>Geisha'), era: tr('Kyoto xưa'), n: '2', min: '10–15', lv: tr('Dễ học', 'hub-easy') },
    { id: 'saigon', file: 'games/saigon/index.html', name: 'SaiGonMonopoly', sub: tr('Mua phố, xây nhà, kiểu cờ tỷ phú'), art: 'assets/art/sg-poster.jpg', box: 'assets/art/sg-card0.jpg', bt: 'SaiGon<br>Monopoly', era: tr('Sài Gòn 1970 · 3D'), feat: true, n: '2–4', min: '25–60', lv: tr('Vừa sức') }
  ];
  const ic = function (d) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  const IC = { people: ic('<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19.5c.4-3.6 2.9-5.7 6.2-5.7s5.8 2.1 6.2 5.7M16 4.9a3.4 3.4 0 0 1 0 6.3M18 14.3c1.9.8 3 2.6 3.2 5.2"/>'), clock: ic('<circle cx="12" cy="12" r="8.2"/><path d="M12 7.3V12l3.2 2.2"/>'),
    play: ic('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'), book: ic('<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13"/>') };
  let cur = 'home', frame = null, playing = false, asking = false;

  function buildGrid() {
    $('#grid').innerHTML = GAMES.map(function (g) {
      // hộp game 3D: mặt trước, gáy hộp bên trái, nắp trên
      const box = '<div class="bx"><div class="bf"><img src="' + g.box + '" alt=""><b>' + g.bt + '</b></div><div class="bl"><b>' + g.name + '</b></div><div class="bt"></div></div>';
      const badge = '<span class="era' + (g.feat ? ' new' : '') + '">' + (g.feat ? '✦ ' : '') + g.era + '</span>';
      return '<article class="gc gc-' + g.id + '" data-go="' + g.id + '"><div class="pic" aria-hidden="true"><img class="art" src="' + g.art + '" alt="">' + badge + box + '</div><div class="gb"><h2>' + g.name + '</h2><p class="sub">' + g.sub + '</p>' +
        '<p class="tags"><span title="' + g.n + tr(' người chơi">') + IC.people + g.n + tr(' người</span><span title="Khoảng ') + g.min + tr(' phút">') + IC.clock + g.min + tr(' phút</span><span class="lv">') + g.lv + '</span></p>' +
        '<div class="acts"><button type="button" class="btn play" data-go="' + g.id + tr('" aria-label="Chơi ') + g.name + '">' + IC.play + tr('Chơi</button><button type="button" class="btn line rd" data-go="') + g.id + tr('" data-guide="1" aria-label="Hướng dẫn ') + g.name + tr('" title="Hướng dẫn">') + IC.book + '</button></div></div></article>';
    }).join('');
  }
  const gameOf = function (id) { return GAMES.filter(function (x) { return x.id === id; })[0]; };
  function tellGuide() { try { frame.contentWindow.postMessage({ hub: 'guide' }, '*'); } catch (e) { /* bỏ qua */ } }

  /* mỗi lúc chỉ giữ một khung game: rời đi là khung cũ bị gỡ hẳn, không còn chạy ngầm phía sau */
  function dropFrame() { if (frame) { frame.remove(); frame = null; } document.querySelectorAll('.game .boot').forEach(function (b) { b.remove(); }); playing = false; document.body.classList.remove('ingame'); }
  function show(id, guide) {
    const g = gameOf(id);
    if (id !== cur) dropFrame();
    cur = id;
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('on', v.id === 'v-' + id); });
    document.querySelectorAll('#tabs button').forEach(function (b) {
      const on = b.dataset.go === id;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (g && !frame) {
      frame = document.createElement('iframe');
      frame.title = g.name; frame.setAttribute('allow', 'autoplay');
      frame.src = g.file + (guide ? '#guide' : '');
      const v = $('#v-' + id), wait = document.createElement('div');
      wait.className = 'boot'; wait.setAttribute('role', 'status');
      wait.innerHTML = '<div class="bt-in"><div class="bt-cards"><i></i><i></i><i></i></div><b>' + g.name + tr('</b><p>Đang mở game…</p><div class="bt-bar"><i></i></div><span class="bt-pct">0%</span></div>');
      // khung game có màn chờ riêng (cùng kiểu, có phần trăm); lớp này che khoảng trống trước khi khung kịp hiện
      const clear = function () { wait.remove(); };
      frame.addEventListener('load', clear); setTimeout(clear, 20000);
      v.appendChild(frame); v.appendChild(wait);
    } else if (g && guide) tellGuide();
    document.title = (g ? g.name + ' · ' : '') + tr('Phòng Board Game');
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* bỏ qua */ }
    if (id === 'home') $('#v-home').scrollTop = 0;
  }
  function confirmLeave() {
    return new Promise(function (res) {
      const w = document.createElement('div'); w.className = 'cf-wrap';
      w.innerHTML = tr('<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cf-t"><h2 id="cf-t">Thoát và hủy ván này?</h2><p>Ván ') + gameOf(cur).name + tr(' đang chơi sẽ bị hủy và không được lưu.</p><div class="cf-row"><button type="button" class="btn line" data-no>Chơi tiếp</button><button type="button" class="btn" data-yes>Hủy ván</button></div></div>');
      const done = function (v) { w.remove(); document.removeEventListener('keydown', key); res(v); };
      const key = function (e) { if (e.key === 'Escape') done(false); };
      w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
      document.addEventListener('keydown', key);
      document.body.appendChild(w); w.querySelector('[data-no]').focus();
    });
  }
  async function go(id, guide) {
    if (id !== 'home' && !gameOf(id)) id = 'home';
    if (asking) return;
    if (id !== cur && playing) {
      asking = true;
      const ok = await confirmLeave();
      asking = false;
      if (!ok) { try { history.replaceState(null, '', '#' + cur); } catch (e) { /* bỏ qua */ } return; }
    }
    show(id, guide);
  }
  window.addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.hub === 'state') { playing = !!e.data.playing; document.body.classList.toggle('ingame', playing); }
    // nút Thoát hoặc Hủy ván trong game: về thẳng trang chủ, người chơi đã xác nhận bên trong khung rồi
    if (e.data.hub === 'home') { playing = false; show('home'); }
    // đổi tiếng ở màn bắt đầu của game: nạp lại cả trang, địa chỉ còn #<game> nên mở lại đúng game đó
    if (e.data.hub === 'lang') location.reload();
    if (e.data.hub === 'shown') document.querySelectorAll('.game .boot').forEach(function (b) { b.remove(); });
  });
  document.addEventListener('click', function (e) {
    const b = e.target.closest('[data-go]');
    if (b) { e.preventDefault(); go(b.dataset.go, !!b.dataset.guide); }
  });
  window.addEventListener('hashchange', function () { go(location.hash.replace('#', '') || 'home'); });

  let started = false;
  function start(data) {
    if (started) return;
    started = true;
    const h = location.hash.replace('#', '');
    go(h && h !== 'guide' ? h : (data && data.cur) || 'home');
  }
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(function () { return { cur: cur }; }); } catch (e) { /* bỏ qua */ }
  tr.page(); $('#lang').innerHTML = tr.switcher();
  buildGrid();
  // không để cả trang phải chờ dữ liệu khôi phục
  if (hot && hot.ready) { hot.ready(start); setTimeout(function () { start(hot.data); }, 1500); } else start(hot && hot.data ? hot.data : {});
})();
