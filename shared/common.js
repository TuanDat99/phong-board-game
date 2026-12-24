/* Dùng chung cho mọi game: hộp hướng dẫn từng bước, âm thanh và nhạc nền, lưu lựa chọn, nút chọn độ khó. */
(function (g) {
  const C = g.Common = {};
  const $ = function (s, r) { return (r || document).querySelector(s); };
  C.$ = $;
  C.store = {
    get: function (k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  };
  C.LEVELS = [
    { id: 'easy', name: tr('Dễ'), note: tr('Máy chơi khá ngẫu nhiên, hợp để làm quen luật.') },
    { id: 'medium', name: tr('Trung bình'), note: tr('Máy biết đếm bài và tính toán cơ bản.') },
    { id: 'hard', name: tr('Khó'), note: tr('Máy tính trước nhiều nước và rất ít sai sót.') }
  ];

  /* ---------- biểu tượng nét mảnh dùng chung (thay emoji trên nút để mọi máy nhìn giống nhau) ---------- */
  const ICONS = {
    book: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13"/>',
    sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
    music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
    notes: '<path d="M6 3.5h12v17H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>',
    exit: '<path d="M14 4.5H5.5v15H14M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.2 4.5 3.7 4.7M16 6h3.5c0 3-1.2 4.5-3.7 4.7M12 13.5v3.5M8.5 19.5h7M10 17h4v2.5h-4z"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    cube: '<path d="M12 3.5 19.5 7.7v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7 12 12l7.5-4.3M12 12v8.5"/>',
    flat: '<path d="M4 6h16v12H4zM4 14l5-4 4 3.5 3-2 4 3"/>',
    full: '<path d="M9 4.5H4.5V9M15 4.5h4.5V9M9 19.5H4.5V15M15 19.5h4.5V15"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
    next: '<path d="M9 5.5 15.5 12 9 18.5"/>',
    prev: '<path d="M15 5.5 8.5 12l6.5 6.5"/>',
    again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3.8v4.4h-4.4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M10.4 3.5h3.2l.5 2.4 1.9 1.1 2.3-.8 1.6 2.8-1.8 1.6v2.8l1.8 1.6-1.6 2.8-2.3-.8-1.9 1.1-.5 2.4h-3.2l-.5-2.4L8 17l-2.3.8-1.6-2.8 1.8-1.6v-2.8L4.1 9l1.6-2.8L8 7l1.9-1.1z"/>',
    check: '<path d="M5 12.5 10 17.5 19.5 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    heart: '<path d="M12 19.5C7 15.5 4 12.7 4 9.3 4 6.9 5.8 5 8.1 5c1.6 0 3 .9 3.9 2.3C12.9 5.9 14.3 5 15.9 5 18.2 5 20 6.9 20 9.3c0 3.4-3 6.2-8 10.2z"/>',
    fan: '<path d="M12 19 3.5 10a12 12 0 0 1 17 0zM12 19 8.7 7.2M12 19l3.3-11.8M12 19V6.5"/>',
    star: '<path d="m12 4 2.3 5.2 5.7.5-4.3 3.8 1.3 5.5-5-2.9L7 19l1.3-5.5L4 9.7l5.7-.5z"/>',
    tap: '<path d="M9.5 12V5.7a1.6 1.6 0 0 1 3.2 0V11l4.7 1.1c1.3.3 2.1 1.4 1.9 2.7l-.6 3.2c-.3 1.5-1.5 2.5-3 2.5h-2.8c-1 0-2-.5-2.6-1.3L6.5 14.7c-.5-.7-.4-1.6.3-2.1s1.5-.4 2.1.2z"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.3-2.8 7.3-7 9-4.2-1.7-7-4.7-7-9V6z"/>',
    eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>'
  };
  C.icon = function (name) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; };
  tr.page();
  document.querySelectorAll('[data-ic]').forEach(function (e) { e.insertAdjacentHTML('afterbegin', C.icon(e.dataset.ic)); });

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
  // dây gảy (koto, đàn hạc): vòng lặp trễ Karplus-Strong tính sẵn vào bộ đệm. bright: 0 tối và cụt, 1 sáng và ngân
  function pluck(a, freq, t0, dur, vol, bright) {
    const sr = a.sampleRate, n = Math.floor(sr * dur), N = Math.max(2, Math.round(sr / freq)), buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0), k = 0.5 + bright * 0.45, loss = Math.pow(0.001, 1 / (freq * dur));
    let peak = 0.001, lp = 0;
    for (let i = 0; i < n; i++) {
      if (i < N) { lp += ((Math.random() * 2 - 1) - lp) * (0.25 + bright * 0.6); d[i] = lp; }
      else d[i] = (k * d[i - N] + (1 - k) * (i > N ? d[i - N - 1] : 0)) * loss;
      peak = Math.max(peak, Math.abs(d[i]));
    }
    const s = a.createBufferSource(), gn = a.createGain();
    s.buffer = buf; gn.gain.value = vol / peak; s.connect(gn); gn.connect(a.destination); s.start(a.currentTime + t0);
  }
  // chuông: các âm bồi không hoà với nhau, âm cao tắt trước
  function bell(a, freq, t0, dur, vol) { [[1, 1], [2.01, 0.55], [2.76, 0.4], [5.4, 0.18]].forEach(function (p) { tone(a, freq * p[0], t0, dur / Math.sqrt(p[0]), vol * p[1]); }); }
  function thump(a, f0, vol) {
    const o = a.createOscillator(), gn = a.createGain(), t = a.currentTime;
    o.frequency.setValueAtTime(f0 * 2.2, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.07);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + 0.25);
  }
  // màu âm riêng của từng game: chuỗi nốt thắng, nốt "heart" và cách gảy
  const GAME = (/games\/([\w-]+)\//.exec(location.pathname) || [])[1];
  const VOICE = {
    geisha: { heart: [587, 880], win: [440, 523, 587, 784, 880], note: function (a, f, t) { pluck(a, f, t, 1.3, 0.3, 0.75); } },       // koto, thang âm ngũ cung
    loveletter: { heart: [659, 988], win: [523, 659, 784, 1047, 1319], note: function (a, f, t) { pluck(a, f, t, 1.6, 0.26, 0.35); } }, // đàn hạc
    saigon: { heart: [587, 784], win: [392, 494, 587, 784, 988], note: function (a, f, t) { pluck(a, f, t, 1.1, 0.28, 0.5); } }         // guitar thùng
  }[GAME];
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
  // bậc thứ n của thang âm ngũ cung (0, 2, 4, 7, 9 nửa cung): chuỗi hành động càng dài nghe càng lên cao
  const climb = function (n) { n = Math.max(0, Math.min(12, n || 0)); return Math.pow(2, ([0, 2, 4, 7, 9][n % 5] + 12 * Math.floor(n / 5)) / 12); };
  function sample(a, name, step) {
    const list = bufs[name];
    if (!list || !list.length) return false;
    let i = Math.floor(Math.random() * list.length);
    if (i === lastPick[name]) i = (i + 1) % list.length;
    lastPick[name] = i;
    const s = a.createBufferSource(), gn = a.createGain();
    s.buffer = list[i]; s.playbackRate.value = step == null ? 0.95 + Math.random() * 0.1 : climb(step); gn.gain.value = SAMPLES[name][1];
    s.connect(gn); gn.connect(a.destination); s.start();
    return true;
  }
  /* step (không bắt buộc): 0, 1, 2… nâng cao độ dần khi một chuỗi hành động nối nhau */
  C.sfx = function (name, step) {
    if (muted || silent) return;
    try {
      const a = ctx(); if (!a) return;
      if (a.state === 'suspended') a.resume();
      decode(a);
      if (sample(a, name, step)) return;
      const k = climb(step);
      if (name === 'deal') noise(a, 0.09, 3200, 1400, 0.5);
      else if (name === 'flip') noise(a, 0.12, 2400, 900, 0.55);
      else if (name === 'shuffle') [0, 90, 180, 270].forEach(function (t) { setTimeout(function () { noise(a, 0.08, 2800, 1200, 0.4); }, t); });
      else if (name === 'place' || name === 'piece') { noise(a, 0.07, 900 * k, 300 * k, 0.7); tone(a, 140 * k, 0, 0.1, 0.12, 'triangle'); }
      else if (name === 'click') tone(a, 620, 0, 0.06, 0.07, 'triangle');
      else if (VOICE && (name === 'heart' || name === 'win')) VOICE[name].forEach(function (f, i) { VOICE.note(a, f * k, i * 0.1); });
      else if (name === 'heart') { tone(a, 660, 0, 0.18, 0.12); tone(a, 880, 0.08, 0.22, 0.12); }
      else if (name === 'out') { tone(a, 220, 0, 0.25, 0.14, 'sawtooth'); tone(a, 165, 0.12, 0.3, 0.12, 'sawtooth'); }
      else if (name === 'win') [523, 659, 784, 1047].forEach(function (f, i) { tone(a, f, i * 0.11, 0.35, 0.13); });
      else if (name === 'train') { noise(a, 0.18, 500, 200, 0.5); tone(a, 98, 0, 0.16, 0.08, 'square'); }
      else if (name === 'note') { if (VOICE) VOICE.note(a, 392 * k, 0); else bell(a, 784 * k, 0, 0.8, 0.07); }
      else if (name === 'bell') { bell(a, 1175, 0, 1.4, 0.1); bell(a, 1175, 0.22, 1.6, 0.1); }                                            // chuông nhà ga
      else if (name === 'whistle') { [622, 740, 932].forEach(function (f) { tone(a, f, 0, 0.55, 0.05, 'triangle'); tone(a, f, 0.62, 0.95, 0.05, 'triangle'); }); noise(a, 1.2, 2600, 1800, 0.12); }  // còi hơi nước
      else if (name === 'seal') { thump(a, 70, 0.36); noise(a, 0.09, 700, 180, 0.45); }                                                      // con dấu đóng xuống
      else if (name === 'clash') { noise(a, 0.16, 5200, 1500, 0.5); bell(a, 1480, 0, 0.5, 0.06); bell(a, 1975, 0.02, 0.45, 0.05); }         // hai lá va nhau
      else if (name === 'deny') { tone(a, 150, 0, 0.13, 0.13, 'triangle'); tone(a, 112, 0.1, 0.2, 0.14, 'triangle'); }                      // không được phép
      // SaiGonMonopoly
      else if (name === 'shake') [0, 70, 130, 200, 260].forEach(function (t) { setTimeout(function () { noise(a, 0.045, 1500 + Math.random() * 700, 700, 0.42); }, t); });   // xúc xắc lạch cạch trong ống da
      else if (name === 'dice') { const v = Math.pow(0.6, step || 0); noise(a, 0.05, 1900, 500, 0.75 * v); tone(a, 310, 0, 0.07, 0.12 * v, 'triangle'); }                     // gỗ chạm bàn, nảy nhỏ dần
      else if (name === 'gain') [0, 1, 2].forEach(function (i) { bell(a, 1568 * Math.pow(1.122, i * 2), i * 0.06, 0.5, 0.05); });                                               // đồng xu
      else if (name === 'lose') { tone(a, 262, 0, 0.2, 0.11, 'triangle'); tone(a, 196, 0.14, 0.32, 0.11, 'triangle'); }
      else if (name === 'knock') { tone(a, 420 * k, 0, 0.07, 0.16, 'triangle'); noise(a, 0.05, 1500 * k, 500, 0.6); }
      else if (name === 'hammer') [0, 0.13].forEach(function (t) { tone(a, 420 * k, t, 0.07, 0.16, 'triangle'); setTimeout(function () { noise(a, 0.05, 1500 * k, 500, 0.6); }, t * 1000); });
      else if (name === 'firework') { noise(a, 0.42, 900, 3400, 0.16); setTimeout(function () { noise(a, 0.5, 700, 120, 0.7); [0, 60, 110, 190].forEach(function (t) { setTimeout(function () { noise(a, 0.04, 4200, 2500, 0.25); }, t); }); }, 420); }
      else if (name === 'siren') [0, 1, 2].forEach(function (i) { tone(a, 700, i * 0.24, 0.13, 0.06, 'square'); tone(a, 520, i * 0.24 + 0.12, 0.13, 0.06, 'square'); });
      else if (name === 'slam') { thump(a, 52, 0.5); noise(a, 0.18, 900, 160, 0.7); bell(a, 330, 0.02, 0.7, 0.07); }                                                              // song sắt sập
      else if (name === 'unlock') { noise(a, 0.04, 3200, 1800, 0.5); bell(a, 1244, 0.05, 0.4, 0.05); }
      else if (name === 'horn') [0, 0.2].forEach(function (t) { tone(a, 392, t, 0.14, 0.08, 'sawtooth'); tone(a, 494, t, 0.14, 0.06, 'sawtooth'); });                           // còi xe lam
      else if (name === 'shatter') [0, 1, 2, 3, 4].forEach(function (i) { tone(a, 2400 - i * 260 + Math.random() * 200, i * 0.035, 0.22, 0.05); });
    } catch (e) { /* âm thanh không bắt buộc */ }
  };
  C.setMuted = function (m) { muted = !!m; C.store.set('hub-muted', muted); };
  C.soundButton = function (btn) {
    const upd = function () { btn.innerHTML = C.icon(muted ? 'mute' : 'sound'); btn.classList.add('sq'); btn.setAttribute('aria-pressed', String(!muted)); btn.title = tr('Âm thanh: ') + (muted ? tr('tắt') : tr('bật')); btn.setAttribute('aria-label', btn.title); };
    btn.addEventListener('click', function () { C.setMuted(!muted); upd(); if (!muted) C.sfx('click'); });
    upd();
    loadSamples();
    musicButton(btn);
  };

  /* ---------- nhạc nền: mỗi game một bài, chỉ chạy trong lúc đang chơi ---------- */
  // lần đầu: ai đã tắt âm thanh từ trước thì nhạc cũng tắt
  let musicOn = C.store.get('hub-music', !muted), song = null, fadeT = 0;
  function fadeTo(vol, done) {
    clearInterval(fadeT);
    fadeT = setInterval(function () {
      const d = vol - song.volume;
      if (Math.abs(d) <= 0.02) { song.volume = vol; clearInterval(fadeT); if (done) done(); } else song.volume += d > 0 ? 0.015 : -0.02;
    }, 60);
  }
  function syncMusic() {
    if (silent || !GAME) return;
    const want = musicOn && playing && !document.hidden;
    if (!want) { if (song && !song.paused) fadeTo(0, function () { song.pause(); }); return; }
    if (!song) { song = new Audio(AUDIO + 'music-' + GAME + '.mp3'); song.loop = true; song.volume = 0; }
    const p = song.play();
    // trình duyệt chặn tự phát khi chưa có thao tác nào: chờ lần bấm đầu tiên
    if (p) p.catch(function (e) { if (e && e.name === 'NotAllowedError') document.addEventListener('pointerdown', syncMusic, { once: true }); });
    fadeTo(0.3);
  }
  document.addEventListener('visibilitychange', syncMusic);
  C.music = function () { return { on: musicOn, playing: !!song && !song.paused, src: song ? song.src : '', time: song ? song.currentTime : 0, volume: song ? song.volume : 0 }; };
  function musicButton(after) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'bMus'; b.className = 'cbtn ghost sq';
    const upd = function () { b.innerHTML = C.icon('music'); b.classList.toggle('mus-off', !musicOn); b.setAttribute('aria-pressed', String(musicOn)); b.title = tr('Nhạc nền: ') + (musicOn ? tr('bật') : tr('tắt')); b.setAttribute('aria-label', b.title); };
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

  // cú bấm thứ hai của một lần bấm đúp. Chỗ bấm để chọn, bấm lại để bỏ chọn phải bỏ qua cú này, nếu không bấm đúp thành ra không chọn gì
  C.again = function (e) { return e.detail > 1; };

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
  // nhịp chung của mọi hoạt ảnh trong các game: số lớn hơn thì chậm hơn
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
    },
    /* chạy một hoạt ảnh rồi báo xong; tắt hoạt ảnh thì xong ngay, và luôn có hẹn giờ dự phòng khi onfinish không tới (thẻ bị gỡ, tab ẩn) */
    play: function (el, frames, opt) {
      if (calm() || !el) return Promise.resolve();
      const a = el.animate(frames, opt);
      return new Promise(function (r) { a.onfinish = r; setTimeout(r, (opt.duration || 400) + (opt.delay || 0) + 200); });
    },
    /* lắc đầu: "không được" */
    nope: function (el) { return C.fx.play(el, [0, -9, 8, -6, 4, 0].map(function (x) { return { translate: x + 'px 0' }; }), { duration: 380 }); },
    /* số chạy từ from tới to rồi nảy nhẹ. Phần tử phải đang hiện sẵn số cuối, để lỡ bị ngắt giữa chừng vẫn đúng */
    countUp: function (el, from, to, ms) {
      if (calm() || !el || from === to) return Promise.resolve();
      const d = ms || 400, t0 = performance.now(), last = el.textContent;
      const pop = el.animate([{ scale: 1 }, { scale: 1.22, offset: 0.35 }, { scale: 1 }], { duration: d + 160, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      return new Promise(function (res) {
        let done = false;
        const end = function () { if (done) return; done = true; el.textContent = last; pop.cancel(); res(); };
        const step = function (now) {
          if (done) return;
          const f = Math.min(1, Math.max(0, now - t0) / d);
          el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - f, 3)));
          if (f < 1) requestAnimationFrame(step);
        };
        el.textContent = from; requestAnimationFrame(step); setTimeout(end, d + 170);
      });
    },
    /* xáo bài kiểu đan hai nửa: rect là chỗ chồng bài, html là một lá úp */
    riffle: function (rect, html, ms) {
      if (calm() || !rect || !rect.width) return Promise.resolve();
      const d = (ms || 450) * C.slow, w = piece('fx-riffle', rect.left, rect.top), n = 10;
      w.style.width = rect.width + 'px'; w.style.height = rect.height + 'px';
      C.sfx('shuffle');
      for (let i = 0; i < n; i++) {
        const c = document.createElement('div'), s = i % 2 ? 1 : -1, up = -i * 0.8;
        c.innerHTML = html; w.appendChild(c);
        c.querySelectorAll('.lc').forEach(function (e) { e.style.setProperty('--cw', rect.width + 'px'); });
        const open = 'translate(' + s * rect.width * 0.56 + 'px,' + (up - 4) + 'px) rotate(' + s * 7 + 'deg)', in0 = 0.36 + i * 0.045;
        c.animate([{ transform: 'translate(0,' + up + 'px)' }, { transform: open, offset: 0.26, easing: 'ease-in' }, { transform: open, offset: in0, easing: 'cubic-bezier(.3,1.3,.5,1)' }, { transform: 'translate(0,' + up + 'px)', offset: Math.min(0.98, in0 + 0.16) }, { transform: 'translate(0,' + up + 'px)' }], { duration: d, easing: 'ease-out', fill: 'both' });
      }
      return new Promise(function (r) { setTimeout(function () { w.remove(); r(); }, d); });
    },
    /* lớp không khí rất nhẹ phủ trên bàn: 'petals' cánh hoa trôi, 'candles' đốm nến, 'sun' vệt nắng quét chậm. where: phần tử chứa, mặc định cả trang */
    ambient: function (kind, where) {
      if (calm()) return;
      const w = document.createElement('div'), n = { petals: 7, candles: 9, sun: 1 }[kind], R = function (a, b) { return (a + Math.random() * (b - a)).toFixed(2); };
      w.className = 'amb amb-' + kind; w.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < n; i++) {
        const e = document.createElement('i'), side = i % 4;
        // nến nằm quanh mép khăn trải bàn, cánh hoa rải đều theo chiều ngang
        const x = kind === 'candles' ? (side === 0 ? R(5, 13) : side === 1 ? R(87, 95) : R(18, 82)) : (i + 0.5) / n * 100, y = kind === 'candles' ? (side === 2 ? R(9, 15) : side === 3 ? R(70, 78) : R(20, 70)) : 0;
        const dur = kind === 'candles' ? R(5, 9) : R(20, 34);
        e.style.cssText = '--x:' + x + '%;--y:' + y + '%;--d:' + dur + 's;--w:-' + R(0, dur) + 's;--s:' + R(0.7, 1.25) + ';--dx:' + R(-14, 14) + 'vw';
        w.appendChild(e);
      }
      (where || document.body).appendChild(w);
    }
  };

  /* ---------- hỏi lại trước khi làm việc không lấy lại được (không dùng hộp thoại của trình duyệt) ---------- */
  C.confirm = function (o) {
    return new Promise(function (res) {
      const w = document.createElement('div'); w.className = 'cf-wrap'; if (o.id) w.dataset.k = o.id;
      w.innerHTML = '<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cf-t" aria-describedby="cf-d"><h2 id="cf-t"></h2><p id="cf-d"></p><div class="cf-row"><button type="button" class="cbtn line" data-no></button><button type="button" class="cbtn" data-yes></button></div></div>';
      $('h2', w).textContent = o.title; $('p', w).textContent = o.text;
      $('[data-no]', w).textContent = o.cancel || tr('Ở lại chơi'); $('[data-yes]', w).textContent = o.ok || tr('Thoát');
      const done = function (v) { w.remove(); document.removeEventListener('keydown', key); res(v); };
      const key = function (e) { if (e.key === 'Escape') done(false); };
      w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
      document.addEventListener('keydown', key);
      document.body.appendChild(w); $('[data-no]', w).focus();
    });
  };
  C.confirmQuit = function () { return C.confirm({ title: tr('Thoát và hủy ván này?'), text: tr('Ván đang chơi sẽ không được lưu. Bạn sẽ về trang chủ.'), ok: tr('Hủy ván'), cancel: tr('Chơi tiếp') }); };
  /* rời game, về thẳng trang chủ. Trong khung của trang chủ thì nhờ trang chủ gỡ khung; mở game riêng (hoặc không ai trả lời) thì tự chuyển trang */
  C.goHome = function () {
    const alone = !g.parent || g.parent === g, leave = function () { location.href = '../../index.html#home'; };
    C.setPlaying(false);
    if (alone) return leave();
    g.parent.postMessage({ hub: 'home' }, '*');
    setTimeout(leave, 900);
  };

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
  C.isPlaying = function () { return playing; };
  C.setPlaying = function (v) {
    playing = !!v;
    syncMusic();
    try { if (g.parent && g.parent !== g) g.parent.postMessage({ hub: 'state', game: location.pathname.split('/').pop(), playing: playing }, '*'); } catch (e) { /* bỏ qua */ }
  };
  g.addEventListener('beforeunload', function (e) { if (playing && !/[?&]fast/.test(location.search)) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- màn bắt đầu: chọn cấp độ rồi mới chơi ---------- */
  let lb = null;
  C.closeLobby = function () { if (lb) { lb.remove(); lb = null; } };
  /* o.groups: nhóm chọn một (lựa chọn có thể có màu `color` hoặc ảnh `img`); o.toggles: các công tắc bật/tắt, help {on, off} là lời giải thích hiện khi rê chuột hoặc chọn bằng phím; o.onChange(val, id, set): set(id, bật) đổi một công tắc */
  C.lobby = function (o) {
    C.closeLobby();
    const val = { level: o.level || 'medium' };
    (o.groups || []).concat(o.toggles || []).forEach(function (gr) { val[gr.id] = gr.value; });
    lb = document.createElement('div'); lb.className = 'lby';
    const group = function (id, label, choices) {
      return '<fieldset class="lby-g" data-g="' + id + '"><legend>' + label + '</legend><div class="lby-ch" role="radiogroup" aria-label="' + label + '">' + choices.map(function (c) {
        const on = String(val[id]) === String(c.v);
        return '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" data-v="' + c.v + '"' + (c.color ? ' style="--sw:' + c.color + '" title="' + c.name + '" aria-label="' + c.name + '"><i class="sw"></i>' : (c.title ? ' title="' + c.title + '"' : '') + '>' + (c.img ? '<img src="' + c.img + '" alt="">' : '') + '<b>' + c.name + '</b>') + (c.note ? '<small>' + c.note + '</small>' : '') + '</button>';
      }).join('') + '</div></fieldset>';
    };
    lb.innerHTML = '<div class="lby-box" role="dialog" aria-modal="true" aria-labelledby="lby-t"><div class="lby-hero"><h2 id="lby-t">' + o.title + '</h2>' + tr.switcher() + '</div>' +
      (o.groups || []).map(function (gr) { return group(gr.id, gr.label, gr.choices); }).join('') +
      group('level', tr('Cấp độ'), C.LEVELS.map(function (l) { return { v: l.id, name: l.name }; })) +
      (o.toggles ? '<fieldset class="lby-g lby-t"><legend>' + tr('Luật thêm') + '</legend><div class="lby-sws">' + o.toggles.map(function (t) { return '<button type="button" role="switch" aria-checked="' + !!t.value + '" data-sw="' + t.id + '" aria-label="' + t.name + '"' + (t.help ? ' aria-describedby="sw-' + t.id + '"' : '') + '><i></i><span><b>' + t.name + '</b><small>' + t.note + '</small></span>' +
        (t.help ? '<span class="lby-help" id="sw-' + t.id + '"><span><b>' + tr('Bật', 'on') + '</b>' + t.help.on + '</span><span><b>' + tr('Tắt', 'off') + '</b>' + t.help.off + '</span></span>' : '') + '</button>'; }).join('') + '</div></fieldset>' : '') +
      '<div class="lby-row"><button type="button" class="cbtn line" data-guide>' + C.icon('book') + tr('Hướng dẫn</button><button type="button" class="cbtn lby-go">Bắt đầu chơi</button></div></div>');
    const mark = function (fs, v) {
      val[fs.dataset.g] = v;
      fs.querySelectorAll('[data-v]').forEach(function (x) { const on = x.dataset.v === v; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); });
    };
    // game đổi hộ một lựa chọn (onChange): công tắc thì on là bật tắt, hàng nút thì on là giá trị
    const flip = function (id, on) {
      const fs = lb.querySelector('[data-g="' + id + '"]'), s = lb.querySelector('[data-sw="' + id + '"]');
      if (fs) return mark(fs, String(on));
      val[id] = on;
      if (s) s.setAttribute('aria-checked', String(on));
    };
    lb.addEventListener('click', function (e) {
      const s = e.target.closest('[data-sw]');
      if (s) { if (C.again(e)) return; flip(s.dataset.sw, !val[s.dataset.sw]); C.sfx('click'); if (o.onChange) o.onChange(val, s.dataset.sw, flip); return; }
      const b = e.target.closest('[data-v]');
      if (b) {
        const fs = b.closest('[data-g]'), id = fs.dataset.g;
        mark(fs, b.dataset.v);
        C.sfx('click'); if (o.onChange) o.onChange(val, id, flip);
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
      '<div class="gd-head"><h2 id="gd-title">' + opts.title + tr('</h2><button type="button" class="gd-x" aria-label="Đóng hướng dẫn">') + C.icon('close') + '</button></div>' +
      tr('<div class="gd-body"><nav class="gd-nav" aria-label="Các bước">') + pages.map(function (p, k) { return '<button type="button" data-k="' + k + '"><b>' + (k + 1) + '</b><span>' + p.t + '</span></button>'; }).join('') + '</nav>' +
      '<article class="gd-page" tabindex="-1"></article></div>' +
      '<div class="gd-foot"><button type="button" class="cbtn line" data-prev>' + C.icon('prev') + tr('Trước</button><span class="gd-count"></span><button type="button" class="cbtn" data-next>Tiếp</button></div></div>');
    document.body.appendChild(gd);
    const art = $('.gd-page', gd), cnt = $('.gd-count', gd), prev = $('[data-prev]', gd), next = $('[data-next]', gd);
    const show = function (k) {
      i = Math.max(0, Math.min(pages.length - 1, k));
      art.innerHTML = '<h3>' + (i + 1) + '. ' + pages[i].t + '</h3>' + pages[i].h;
      art.scrollTop = 0;
      cnt.textContent = tr('Bước ') + (i + 1) + ' / ' + pages.length;
      prev.disabled = i === 0;
      next.innerHTML = i === pages.length - 1 ? tr('Xong, chơi thôi') : tr('Tiếp') + C.icon('next');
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
