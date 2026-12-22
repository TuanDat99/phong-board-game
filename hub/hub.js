/* Trang chủ: ba game, mỗi lúc chỉ mở một game trong khung riêng; chuyển sang game khác thì khung cũ được gỡ hẳn (có hỏi trước nếu đang chơi dở) */
(function () {
  'use strict';
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const GAMES = [
    { id: 'ttr', file: 'games/ttr/index.html', name: 'Tàu Xuyên Âu', short: 'Tàu Âu', sub: 'Xây đường sắt, kiểu Ticket to Ride Europe', art: 'assets/art/eu.jpg', alt: 'Bản đồ châu Âu vẽ kiểu cổ', tags: ['2 đến 5 người', '20 đến 45 phút', 'Vừa sức'],
      text: 'Bốc thẻ toa tàu, xây tuyến nối các thành phố châu Âu và hoàn thành vé đích. Bạn chọn số người chơi và màu đoàn tàu.' },
    { id: 'loveletter', file: 'games/loveletter/index.html', name: 'Thư Tình Hoàng Cung', short: 'Thư Tình', sub: 'Đoán bài và đánh lừa, kiểu Love Letter', art: 'assets/art/ll-bg.jpg', alt: 'Phố cổ châu Âu lúc hoàng hôn, có lâu đài và cầu đá', tags: ['2 đến 4 người', '5 đến 15 phút', 'Dễ học'],
      text: 'Mỗi lượt rút một lá, đánh một lá. Đưa thư tình đến Công chúa mà không bị loại, gom đủ tim trước thì thắng.' },
    { id: 'geisha', file: 'games/geisha/index.html', name: 'Phố Geisha', short: 'Geisha', sub: 'Lấy lòng Geisha, kiểu Hanamikoji', art: 'assets/art/pho.jpg', alt: 'Phố cổ Nhật Bản với núi Phú Sĩ và cầu đỏ', tags: ['2 người', '10 đến 15 phút', 'Dễ học'],
      text: 'Tặng vật phẩm để lấy lòng 7 Geisha bằng 4 hành động: Bí mật, Đổi chác, Tặng quà, Thi đấu. Đủ 4 Geisha hoặc 11 điểm Hấp dẫn là thắng.' }
  ];
  let cur = 'home', frame = null, playing = false, asking = false;

  function buildGrid() {
    $('#grid').innerHTML = GAMES.map(function (g) {
      return '<article class="gc gc-' + g.id + '"><img class="art" src="' + g.art + '" alt="' + g.alt + '"><div class="gb"><h2>' + g.name + '</h2><p class="sub">' + g.sub + '</p><div class="tags">' + g.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
        '<p>' + g.text + '</p><div class="lv"><span>Máy:</span><b class="e">Dễ</b><b class="m">Trung bình</b><b class="h">Khó</b></div>' +
        '<div class="acts"><button type="button" class="btn" data-go="' + g.id + '">Chơi ngay</button><button type="button" class="btn line" data-go="' + g.id + '" data-guide="1">Hướng dẫn</button></div></div></article>';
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
      wait.innerHTML = '<div class="bt-in"><div class="bt-cards"><i></i><i></i><i></i></div><b>' + g.name + '</b><p>Đang mở game…</p><div class="bt-bar"><i></i></div><span class="bt-pct">0%</span></div>';
      // khung game có màn chờ riêng (cùng kiểu, có phần trăm); lớp này che khoảng trống trước khi khung kịp hiện
      const clear = function () { wait.remove(); };
      frame.addEventListener('load', clear); setTimeout(clear, 20000);
      v.appendChild(frame); v.appendChild(wait);
    } else if (g && guide) tellGuide();
    document.title = (g ? g.name + ' · ' : '') + 'Phòng Board Game';
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* bỏ qua */ }
    if (id === 'home') $('#v-home').scrollTop = 0;
  }
  function confirmLeave() {
    return new Promise(function (res) {
      const w = document.createElement('div'); w.className = 'cf-wrap';
      w.innerHTML = '<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cf-t"><h2 id="cf-t">Thoát và hủy ván này?</h2><p>Ván ' + gameOf(cur).name + ' đang chơi sẽ bị hủy và không được lưu.</p><div class="cf-row"><button type="button" class="btn line" data-no>Chơi tiếp</button><button type="button" class="btn" data-yes>Hủy ván</button></div></div>';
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
  buildGrid();
  // không để cả trang phải chờ dữ liệu khôi phục
  if (hot && hot.ready) { hot.ready(start); setTimeout(function () { start(hot.data); }, 1500); } else start(hot && hot.data ? hot.data : {});
})();
