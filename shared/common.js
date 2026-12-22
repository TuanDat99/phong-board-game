/* Dùng chung cho cả ba game: hộp hướng dẫn từng bước, âm thanh và nhạc nền, lưu lựa chọn, nút chọn độ khó. */
(function (g) {
  const C = g.Common = {};
  const $ = function (s, r) { return (r || document).querySelector(s); };
  C.$ = $;
  C.store = {
    get: function (k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };
  C.LEVELS = [
    { id: 'easy', name: 'Dễ', note: 'Máy chơi khá ngẫu nhiên, hợp để làm quen luật.' },
    { id: 'medium', name: 'Trung bình', note: 'Máy biết đếm bài và tính toán cơ bản.' },
    { id: 'hard', name: 'Khó', note: 'Máy tính trước nhiều nước và rất ít sai sót.' }
  ];

  /* ---------- âm thanh ---------- */
  let ac = null, muted = C.store.get('hub-muted', false);
  function ctx() {
    if (ac) return ac;
    try { ac = new (g.AudioContext || g.webkitAudioContext)(); } catch (e) { ac = null; }
    return ac;
  }
  function noise(a, dur, f0, f1, vol) {
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(f0, a.currentTime); f.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur); f.Q.value = 0.9;
    const gn = a.createGain(); gn.gain.value = vol;
    s.connect(f); f.connect(gn); gn.connect(a.destination); s.start();
  }
  function tone(a, freq, t0, dur, vol, type) {
    const o = a.createOscillator(), gn = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    gn.gain.setValueAtTime(0.0001, a.currentTime + t0);
    gn.gain.exponentialRampToValueAtTime(vol, a.currentTime + t0 + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(gn); gn.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  // Tiếng bài thật (assets/audio, mỗi tiếng vài bản để nghe không lặp). Chưa tải xong hoặc mở bằng file:// thì dùng tiếng tổng hợp bên dưới.
  const SAMPLES = { deal: [4, 0.55], flip: [3, 0.5], place: [4, 0.6], piece: [3, 0.45], shuffle: [0, 0.6] };
  const AUDIO = '../../assets/audio/', raw = {}, bufs = {}, lastPick = {};
  const silent = /[?&]fast/.test(location.search);
  function loadSamples() {
    if (silent || !g.fetch || location.protocol === 'file:') return;
    Object.keys(SAMPLES).forEach(function (k) {
      const n = SAMPLES[k][0], files = [];
      if (!n) files.push(k); else for (let i = 1; i <= n; i++) files.push(k + '-' + i);
      raw[k] = []; bufs[k] = [];
      files.forEach(function (f) {
        fetch(AUDIO + f + '.mp3').then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (b) { if (b) { raw[k].push(b); if (ac) decode(ac); } }).catch(function () { /* còn tiếng tổng hợp */ });
      });
    });
  }
  function decode(a) {
    Object.keys(raw).forEach(function (k) {
      raw[k].splice(0).forEach(function (b) { a.decodeAudioData(b, function (d) { bufs[k].push(d); }, function () { /* còn tiếng tổng hợp */ }); });
    });
  }
  function sample(a, name) {
    const list = bufs[name];
    if (!list || !list.length) return false;
    let i = Math.floor(Math.random() * list.length);
    if (i === lastPick[name]) i = (i + 1) % list.length;
    lastPick[name] = i;
    const s = a.createBufferSource(), gn = a.createGain();
    s.buffer = list[i]; s.playbackRate.value = 0.95 + Math.random() * 0.1; gn.gain.value = SAMPLES[name][1];
    s.connect(gn); gn.connect(a.destination); s.start();
    return true;
  }
  C.sfx = function (name) {
    if (muted) return;
    try {
      const a = ctx(); if (!a) return;
      if (a.state === 'suspended') a.resume();
      decode(a);
      if (sample(a, name)) return;
      if (name === 'deal') noise(a, 0.09, 3200, 1400, 0.5);
      else if (name === 'flip') noise(a, 0.12, 2400, 900, 0.55);
      else if (name === 'shuffle') [0, 90, 180, 270].forEach(function (t) { setTimeout(function () { noise(a, 0.08, 2800, 1200, 0.4); }, t); });
      else if (name === 'place' || name === 'piece') { noise(a, 0.07, 900, 300, 0.7); tone(a, 140, 0, 0.1, 0.12, 'triangle'); }
      else if (name === 'click') tone(a, 620, 0, 0.06, 0.07, 'triangle');
      else if (name === 'heart') { tone(a, 660, 0, 0.18, 0.12); tone(a, 880, 0.08, 0.22, 0.12); }
      else if (name === 'out') { tone(a, 220, 0, 0.25, 0.14, 'sawtooth'); tone(a, 165, 0.12, 0.3, 0.12, 'sawtooth'); }
      else if (name === 'win') [523, 659, 784, 1047].forEach(function (f, i) { tone(a, f, i * 0.11, 0.35, 0.13); });
      else if (name === 'train') { noise(a, 0.18, 500, 200, 0.5); tone(a, 98, 0, 0.16, 0.08, 'square'); }
    } catch (e) { /* âm thanh không bắt buộc */ }
  };
  C.isMuted = function () { return muted; };
  C.setMuted = function (m) { muted = !!m; C.store.set('hub-muted', muted); };
  C.soundButton = function (btn) {
    const upd = function () { btn.innerHTML = (muted ? '🔇' : '🔊') + '<span class="lbl"> Âm thanh: ' + (muted ? 'tắt' : 'bật') + '</span>'; btn.setAttribute('aria-pressed', String(!muted)); btn.setAttribute('aria-label', muted ? 'Âm thanh: tắt' : 'Âm thanh: bật'); };
    btn.addEventListener('click', function () { C.setMuted(!muted); upd(); if (!muted) C.sfx('click'); });
    upd();
    loadSamples();
    musicButton(btn);
  };

  /* ---------- nhạc nền: mỗi game một bài, chỉ chạy trong lúc đang chơi ---------- */
  // lần đầu: ai đã tắt âm thanh từ trước thì nhạc cũng tắt
  let musicOn = C.store.get('hub-music', !muted), song = null, fadeT = 0;
  const songId = (/games\/([\w-]+)\//.exec(location.pathname) || [])[1];
  function fadeTo(vol, done) {
    clearInterval(fadeT);
    fadeT = setInterval(function () {
      const d = vol - song.volume;
      if (Math.abs(d) <= 0.02) { song.volume = vol; clearInterval(fadeT); if (done) done(); } else song.volume += d > 0 ? 0.015 : -0.02;
    }, 60);
  }
  function syncMusic() {
    if (silent || !songId) return;
    const want = musicOn && playing && !document.hidden;
    if (!want) { if (song && !song.paused) fadeTo(0, function () { song.pause(); }); return; }
    if (!song) { song = new Audio(AUDIO + 'music-' + songId + '.mp3'); song.loop = true; song.volume = 0; }
    const p = song.play();
    // trình duyệt chặn tự phát khi chưa có thao tác nào: chờ lần bấm đầu tiên
    if (p) p.catch(function (e) { if (e && e.name === 'NotAllowedError') document.addEventListener('pointerdown', syncMusic, { once: true }); });
    fadeTo(0.3);
  }
  document.addEventListener('visibilitychange', syncMusic);
  C.music = function () { return { on: musicOn, playing: !!song && !song.paused, src: song ? song.src : '', time: song ? song.currentTime : 0, volume: song ? song.volume : 0 }; };
  function musicButton(after) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'bMus'; b.className = after.className;
    const upd = function () { b.innerHTML = '🎵<span class="lbl"> Nhạc: ' + (musicOn ? 'bật' : 'tắt') + '</span>'; b.classList.toggle('mus-off', !musicOn); b.setAttribute('aria-pressed', String(musicOn)); b.setAttribute('aria-label', 'Nhạc nền: ' + (musicOn ? 'bật' : 'tắt')); };
    b.addEventListener('click', function () { musicOn = !musicOn; C.store.set('hub-music', musicOn); upd(); syncMusic(); });
    after.insertAdjacentElement('afterend', b);
    upd();
  }

  C.toast = function (msg, ms) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(C._tt); C._tt = setTimeout(function () { t.classList.remove('on'); }, ms || 2400);
  };

  /* ---------- hiệu ứng khi đánh ---------- */
  const calm = function () { return /[?&]fast/.test(location.search) || (g.matchMedia && g.matchMedia('(prefers-reduced-motion:reduce)').matches); };
  const piece = function (cls, x, y, html) { const e = document.createElement('div'); e.className = 'fx-p ' + cls; e.style.left = x + 'px'; e.style.top = y + 'px'; if (html) e.textContent = html; document.body.appendChild(e); return e; };
  const run = function (e, frames, opt) { const a = e.animate(frames, opt); const rm = function () { e.remove(); }; a.onfinish = rm; setTimeout(rm, (opt.duration || 800) + (opt.delay || 0) + 200); };
  const mid = function (r) { return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : { x: innerWidth / 2, y: innerHeight / 2, w: 200, h: 200 }; };
  // nghỉ để người chơi kịp xem nước đi của máy; không rút ngắn theo "giảm chuyển động", chỉ ?fast (bài test)
  const quick = /[?&]fast/.test(location.search);
  C.pause = function (ms) { return new Promise(function (r) { setTimeout(r, quick ? 5 : ms); }); };
  // vị trí thật của một lá trên bàn: tâm, cỡ khi chưa xoay và góc xoay (người ngồi hai bên đặt bài ngang)
  C.box = function (el) {
    if (!el) return null;
    const r = el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, t = el.closest('[data-rot]');
    return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h, rot: t ? +t.dataset.rot : 0 };
  };
  // sổ ghi (bài chưa lộ, nhật ký) là ngăn kéo bên phải, mặt bàn không bị chật
  C.drawer = function (btn) {
    const set = function (v) { document.body.classList.toggle('notes', v); btn.setAttribute('aria-pressed', String(v)); };
    btn.addEventListener('click', function () { set(!document.body.classList.contains('notes')); C.sfx('flip'); });
    set(false);
  };
  // nhịp chung của mọi hoạt ảnh trong 3 game: số lớn hơn thì chậm hơn
  C.slow = 1.45;
  // dựng lại một vùng nhưng cho các lá trượt êm từ chỗ cũ sang chỗ mới thay vì nhảy cóc
  C.glide = function (sel, attr, draw) {
    if (quick || calm()) return draw();
    const old = {};
    document.querySelectorAll(sel).forEach(function (e) { old[e.getAttribute(attr)] = e.getBoundingClientRect(); });
    draw();
    document.querySelectorAll(sel).forEach(function (e) {
      const a = old[e.getAttribute(attr)];
      if (!a || !a.width || e.classList.contains('hold') || e.classList.contains('ghost')) return;
      const b = e.getBoundingClientRect(), dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
      if (Math.abs(dx) + Math.abs(dy) < 2) return;
      e.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0px 0px' }], { duration: 420, easing: 'cubic-bezier(.3,.1,.2,1)' });
    });
  };
  C.fx = {
    calm: calm,
    banner: function (icon, title, color, ms) {
      const d = ms || 1600;
      if (calm()) return Promise.resolve();
      const e = piece('fx-banner', 0, innerHeight * 0.42);
      e.style.setProperty('--c', color || '#c2335a');
      e.innerHTML = '<span></span><b></b>'; if (icon.charAt(0) === '<') e.firstChild.innerHTML = icon; else e.firstChild.textContent = icon; e.lastChild.textContent = title;
      run(e, [{ transform: 'translateX(-105%) skewX(-12deg)', opacity: 0 }, { transform: 'translateX(0) skewX(0)', opacity: 1, offset: 0.2 }, { transform: 'translateX(2%)', opacity: 1, offset: 0.8 }, { transform: 'translateX(105%) skewX(12deg)', opacity: 0 }], { duration: d, easing: 'ease-in-out' });
      return new Promise(function (r) { setTimeout(r, d - 250); });
    },
    /* hạt bay ra từ giữa một vùng: kiểu 'petal' | 'spark' | 'heart' | 'star' */
    burst: function (rect, kind, colors, n) {
      if (calm()) return;
      const m = mid(rect), ch = { heart: '♥', star: '★' }[kind];
      for (let i = 0; i < (n || 22); i++) {
        const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 110, c = colors[i % colors.length];
        const e = piece('fx-' + kind, m.x, m.y, ch);
        if (ch) e.style.color = c; else e.style.background = c;
        const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.75, spin = (Math.random() - 0.5) * 720;
        run(e, [{ transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + (dy - 26) + 'px)) scale(1.15) rotate(' + spin / 2 + 'deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(calc(-50% + ' + dx * 1.15 + 'px),calc(-50% + ' + (dy + 40) + 'px)) scale(.7) rotate(' + spin + 'deg)', opacity: 0 }], { duration: 1200 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' });
      }
    },
    ring: function (rect, color) {
      if (calm()) return;
      const m = mid(rect);
      [0, 130, 260].forEach(function (delay) { const e = piece('fx-ring', m.x, m.y); e.style.borderColor = color; run(e, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0 }], { duration: 1000, delay: delay, fill: 'backwards', easing: 'ease-out' }); });
    },
    slash: function (rect) {
      if (calm()) return;
      const m = mid(rect);
      [-28, 28].forEach(function (deg, i) { const e = piece('fx-slash', m.x, m.y); run(e, [{ transform: 'translate(-50%,-50%) rotate(' + deg + 'deg) scaleX(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) rotate(' + deg + 'deg) scaleX(1)', opacity: 1, offset: 0.4 }, { transform: 'translate(-50%,-50%) rotate(' + deg + 'deg) scaleX(1.1)', opacity: 0 }], { duration: 720, delay: i * 230, fill: 'backwards', easing: 'ease-out' }); });
    },
    shake: function (el) {
      if (calm() || !el) return;
      el.animate([{ transform: 'none' }, { transform: 'translateX(-9px) rotate(-.4deg)' }, { transform: 'translateX(8px) rotate(.4deg)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 430 });
    }
  };

  /* ---------- hỏi lại trước khi làm việc không lấy lại được (không dùng hộp thoại của trình duyệt) ---------- */
  C.confirm = function (o) {
    return new Promise(function (res) {
      const w = document.createElement('div'); w.className = 'cf-wrap';
      w.innerHTML = '<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cf-t" aria-describedby="cf-d"><h2 id="cf-t"></h2><p id="cf-d"></p><div class="cf-row"><button type="button" class="cbtn line" data-no></button><button type="button" class="cbtn" data-yes></button></div></div>';
      $('h2', w).textContent = o.title; $('p', w).textContent = o.text;
      $('[data-no]', w).textContent = o.cancel || 'Ở lại chơi'; $('[data-yes]', w).textContent = o.ok || 'Thoát';
      const done = function (v) { w.remove(); document.removeEventListener('keydown', key); res(v); };
      const key = function (e) { if (e.key === 'Escape') done(false); };
      w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
      document.addEventListener('keydown', key);
      document.body.appendChild(w); $('[data-no]', w).focus();
    });
  };
  C.confirmQuit = function () { return C.confirm({ title: 'Thoát và hủy ván này?', text: 'Ván đang chơi sẽ bị hủy và không được lưu. Muốn đổi số người hay cấp độ thì phải bắt đầu ván mới từ đầu.', ok: 'Hủy ván', cancel: 'Chơi tiếp' }); };

  /* ---------- hộp thoại: giữ phím Tab ở trong hộp đang mở trên cùng ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    const all = document.querySelectorAll('[aria-modal="true"]');
    const box = all[all.length - 1];
    if (!box || !box.isConnected || box.closest('[hidden]')) return;
    const f = [].filter.call(box.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && !x.hidden && x.offsetParent !== null; });
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1], inside = box.contains(document.activeElement);
    if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
  });

  /* ---------- báo cho trang chủ biết có ván đang chơi dở ---------- */
  let playing = false;
  C.setPlaying = function (v) {
    playing = !!v;
    syncMusic();
    try { if (g.parent && g.parent !== g) g.parent.postMessage({ hub: 'state', game: location.pathname.split('/').pop(), playing: playing }, '*'); } catch (e) { /* bỏ qua */ }
  };
  C.isPlaying = function () { return playing; };
  g.addEventListener('beforeunload', function (e) { if (playing && !/[?&]fast/.test(location.search)) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- màn bắt đầu: chọn cấp độ rồi mới chơi ---------- */
  let lb = null;
  C.closeLobby = function () { if (lb) { lb.remove(); lb = null; } };
  C.lobby = function (o) {
    C.closeLobby();
    const val = { level: o.level || 'medium' };
    (o.groups || []).forEach(function (gr) { val[gr.id] = gr.value; });
    lb = document.createElement('div'); lb.className = 'lby';
    const group = function (id, label, choices) {
      return '<fieldset class="lby-g" data-g="' + id + '"><legend>' + label + '</legend><div class="lby-ch" role="radiogroup" aria-label="' + label + '">' + choices.map(function (c) {
        const on = String(val[id]) === String(c.v);
        return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" data-v="' + c.v + '"' + (c.color ? ' style="--sw:' + c.color + '"' : '') + '>' + (c.color ? '<i class="sw"></i>' : '') + '<b>' + c.name + '</b>' + (c.note ? '<small>' + c.note + '</small>' : '') + '</button>';
      }).join('') + '</div></fieldset>';
    };
    lb.innerHTML = '<div class="lby-box" role="dialog" aria-modal="true" aria-labelledby="lby-t"><h2 id="lby-t">' + o.title + '</h2><p class="lby-sub">' + o.sub + '</p>' + (o.art || '') +
      (o.groups || []).map(function (gr) { return group(gr.id, gr.label, gr.choices); }).join('') +
      group('level', 'Cấp độ của máy', C.LEVELS.map(function (l) { return { v: l.id, name: l.name, note: l.note }; })) +
      '<p class="lby-warn">Vào ván rồi thì <b>không đổi được số người và cấp độ</b>. Thoát là <b>hủy ván</b>, không lưu.</p>' +
      '<div class="lby-row"><button type="button" class="cbtn line" data-guide>📖 Hướng dẫn</button><button type="button" class="cbtn lby-go">▶ Bắt đầu chơi</button></div></div>';
    lb.addEventListener('click', function (e) {
      const b = e.target.closest('[data-v]');
      if (b) {
        const fs = b.closest('[data-g]'), id = fs.dataset.g;
        val[id] = b.dataset.v;
        fs.querySelectorAll('[data-v]').forEach(function (x) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
        C.sfx('click'); if (o.onChange) o.onChange(val);
        return;
      }
      if (e.target.closest('[data-guide]')) { o.onGuide(); return; }
      if (e.target.closest('.lby-go')) { C.closeLobby(); C.sfx('click'); o.onStart(val); }
    });
    document.body.appendChild(lb);
    $('.lby-go', lb).focus({ preventScroll: true });
    if (o.onChange) o.onChange(val);
  };
  C.levelName = function (id) { return C.LEVELS.filter(function (l) { return l.id === id; })[0].name; };

  C.levelNote = function (id) { return C.LEVELS.filter(function (l) { return l.id === id; })[0].note; };

  /* ---------- hộp hướng dẫn từng bước ---------- */
  let gd = null;
  C.closeGuide = function () { if (gd) { gd.remove(); gd = null; document.removeEventListener('keydown', onKey); } };
  function onKey(e) {
    if (!gd) return;
    if (e.key === 'Escape') C.closeGuide();
    else if (e.key === 'ArrowRight') gd._go(1);
    else if (e.key === 'ArrowLeft') gd._go(-1);
  }
  C.openGuide = function (opts) {
    C.closeGuide();
    const pages = opts.pages;
    let i = Math.max(0, Math.min(pages.length - 1, opts.start || 0));
    gd = document.createElement('div');
    gd.className = 'gd-wrap';
    gd.innerHTML = '<div class="gd" role="dialog" aria-modal="true" aria-labelledby="gd-title">' +
      '<div class="gd-head"><h2 id="gd-title">' + opts.title + '</h2><button type="button" class="gd-x" aria-label="Đóng hướng dẫn">✕</button></div>' +
      '<div class="gd-body"><nav class="gd-nav" aria-label="Các bước">' + pages.map(function (p, k) { return '<button type="button" data-k="' + k + '"><b>' + (k + 1) + '</b><span>' + p.t + '</span></button>'; }).join('') + '</nav>' +
      '<article class="gd-page" tabindex="-1"></article></div>' +
      '<div class="gd-foot"><button type="button" class="cbtn line" data-prev>◀ Trước</button><span class="gd-count"></span><button type="button" class="cbtn" data-next>Tiếp ▶</button></div></div>';
    document.body.appendChild(gd);
    const art = $('.gd-page', gd), cnt = $('.gd-count', gd), prev = $('[data-prev]', gd), next = $('[data-next]', gd);
    const show = function (k) {
      i = Math.max(0, Math.min(pages.length - 1, k));
      art.innerHTML = '<h3>' + (i + 1) + '. ' + pages[i].t + '</h3>' + pages[i].h;
      art.scrollTop = 0;
      cnt.textContent = 'Bước ' + (i + 1) + ' / ' + pages.length;
      prev.disabled = i === 0;
      next.textContent = i === pages.length - 1 ? 'Xong, chơi thôi ✔' : 'Tiếp ▶';
      gd.querySelectorAll('.gd-nav button').forEach(function (b, k) { b.classList.toggle('on', k === i); if (k === i) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
      if (pages[i].after) pages[i].after(art);
    };
    gd._go = function (d) { if (d > 0 && i === pages.length - 1) return C.closeGuide(); show(i + d); };
    gd.addEventListener('click', function (e) {
      if (e.target === gd || e.target.closest('.gd-x')) return C.closeGuide();
      const nb = e.target.closest('[data-k]'); if (nb) return show(+nb.dataset.k);
      if (e.target.closest('[data-prev]')) gd._go(-1);
      if (e.target.closest('[data-next]')) gd._go(1);
    });
    document.addEventListener('keydown', onKey);
    show(i);
    next.focus();
  };
  // Cho phép trang chủ mở hướng dẫn trong khung game
  g.addEventListener('message', function (e) {
    if (e.source !== g.parent || e.source === g) return;
    if (e.data && e.data.hub === 'guide' && typeof C.onGuide === 'function') C.onGuide();
  });
  C.autoGuide = function () { if (location.hash === '#guide' && typeof C.onGuide === 'function') setTimeout(C.onGuide, 200); };

  /* ---------- màn hình chờ: tải xong tranh và phông chữ rồi mới cho vào game ---------- */
  C.boot = function (urls) {
    const el = $('#boot');
    if (!el) return Promise.resolve();
    const bar = $('.bt-bar i', el), pct = $('.bt-pct', el), t0 = Date.now(), jobs = [];
    let done = 0;
    try { if (g.parent && g.parent !== g) g.parent.postMessage({ hub: 'shown' }, '*'); } catch (e) { /* bỏ qua */ }
    C._keep = []; // giữ ảnh đã giải mã để lá bài hiện ngay, không nháy
    const step = function () {
      const p = Math.round(100 * ++done / jobs.length);
      bar.style.width = p + '%'; pct.textContent = p + '%'; el.setAttribute('aria-valuenow', p);
    };
    urls.forEach(function (u) {
      jobs.push(new Promise(function (r) {
        const im = new Image();
        im.onload = function () { if (im.decode) im.decode().then(r, r); else r(); };
        im.onerror = r; im.src = u; C._keep.push(im);
      }));
    });
    if (document.fonts && document.fonts.ready) jobs.push(document.fonts.ready.catch(function () { /* thiếu phông vẫn chơi được */ }));
    jobs.forEach(function (j) { j.then(step); });
    // mạng quá chậm thì vẫn cho vào, tranh còn thiếu sẽ hiện sau
    const slow = new Promise(function (r) { setTimeout(r, 20000); });
    return Promise.race([Promise.all(jobs), slow]).then(function () {
      const left = quick ? 0 : Math.max(0, 600 - (Date.now() - t0));
      return new Promise(function (r) { setTimeout(r, left); });
    });
  };
  // Màn chờ chỉ tắt sau khi bàn chơi đã dựng và vẽ xong. Dữ liệu khôi phục có thể tới chậm hoặc không tới:
  // xin ngay từ đầu, chờ có hạn rồi vẫn mở game.
  C.launch = function (urls, start) {
    const hot = g.claude && g.claude.hot;
    const data = new Promise(function (r) {
      if (!hot || !hot.ready) return r(hot && hot.data);
      setTimeout(function () { r(hot.data); }, 2000);
      try { hot.ready(r); } catch (e) { r(hot.data); }
    });
    return Promise.all([data, C.boot(urls)]).then(function (v) {
      const el = $('#boot');
      const close = function () { if (el) { el.classList.add('off'); setTimeout(function () { el.remove(); }, 400); } };
      try { start(v[0] || {}); } finally {
        // hai khung hình: trình duyệt đã thật sự vẽ xong bàn; hẹn giờ phòng khi thẻ trang đang ẩn
        requestAnimationFrame(function () { requestAnimationFrame(close); });
        setTimeout(close, 1200);
      }
    });
  };

  /* ---------- rê chuột vào lá trên bàn thì hiện lá to bên cạnh ---------- */
  C.zoom = function (root, sel, html) {
    let cur = null, timer = null, box = null;
    const hide = function () { clearTimeout(timer); cur = null; if (box) { box.remove(); box = null; } };
    const show = function () {
      if (!cur || !cur.isConnected) return hide();
      const h = html(cur); if (!h) return;
      if (box) box.remove();
      box = document.createElement('div'); box.className = 'zoomcard'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = h;
      document.body.appendChild(box);
      const r = cur.getBoundingClientRect(), w = box.offsetWidth, hh = box.offsetHeight, gap = 14;
      const right = r.right + gap + w <= innerWidth - 6;
      box.style.left = Math.max(6, right ? r.right + gap : r.left - gap - w) + 'px';
      box.style.top = Math.max(6, Math.min(innerHeight - hh - 6, r.top + r.height / 2 - hh / 2)) + 'px';
      box.classList.add('on');
    };
    root.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse' || e.buttons || !matchMedia('(hover:hover)').matches) return;
      const el = e.target.closest(sel);
      if (el === cur) return;
      hide();
      if (el && root.contains(el)) { cur = el; timer = setTimeout(show, el.matches('.hc') ? 550 : 130); }
    });
    root.addEventListener('pointerleave', hide);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('pointermove', function () { if (cur && !cur.isConnected) hide(); });
    return hide;
  };
})(window);
