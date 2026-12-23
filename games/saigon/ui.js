/* SaiGonMonopoly: điều khiển ván. Người chơi bấm → act(fn) gọi engine → diễn từng sự kiện G.ev trên bản sao V → V = snap() → vẽ lại → loop() cho máy đi tiếp.
   Bàn cờ (3D hoặc phẳng) nằm ở board3d.js và flat.js, các bảng ở panels.js, hạt và pháo hoa ở fx.js. */
(function () {
  'use strict';
  const C = Common,
    $ = C.$,
    A = SGArt,
    T = SG.TILES,
    F = SGFx,
    P = SGPanel,
    fmt = SG.fmt;
  const fast = /[?&]fast/.test(location.search),
    pause = C.pause,
    store = C.store;
  const THINK = [
    tr('đang chỉnh lại kính râm…'),
    tr('đang bấm bàn tính…'),
    tr('đang lau xe tính đường…'),
    tr('đang ghi vô sổ tay…'),
    tr('đang vợt ly cà phê…'),
    tr('đang ngân nga suy nghĩ…')
  ];
  let G = null,
    V = null,
    view = null,
    busy = false,
    epoch = 0,
    note = '',
    modal = '',
    tm = null,
    seen = -1,
    lastEv = '',
    aucDone = '',
    wantEnd = false,
    cardOk = null,
    askAt = 0,
    builtAt = -1e9,
    hold = false; // đang chờ người chơi trả lời hộp hỏi: máy không được đánh tiếp
  let opt = Object.assign({ n: '4', mode: 'last', ch: '0', level: 'medium' }, store.get('sg-opt', {}));
  const pref = {
    view: store.get('sg-view', '3d'),
    map: store.get('sg-map', 'sepia'),
    cam: store.get('sg-cam', true),
    city: store.get('sg-city', true)
  };
  const IM = { card: [], corner: [], face: [], crest: [] },
    LOCAL = {};
  const snap = function () {
    return JSON.parse(JSON.stringify(G));
  };
  const nm = function (p) {
      return SG.nm(V, p);
    },
    colr = function (p) {
      return SG.CHARS[V.P[p].ch].a;
    };
  const pick = function (a) {
    return a[Math.floor(Math.random() * a.length)];
  };
  // ghế quanh bàn: 0 dưới (bạn), 1 trái, 2 trên, 3 phải
  const seat = function (p) {
    return { 2: [0, 2], 3: [0, 1, 3], 4: [0, 1, 2, 3] }[G.n][p];
  };

  /* ---------- thẻ nhân vật ---------- */
  const pl = function (p) {
    return document.getElementById('pl' + p);
  };
  const LEVEL = { easy: tr('Dễ'), medium: tr('Trung bình'), hard: tr('Khó') };
  function buildSeats() {
    $('#left').innerHTML = $('#right').innerHTML = '';
    const order = {
      2: [[0], [1]],
      3: [[1, 0], [2]],
      4: [
        [1, 0],
        [2, 3]
      ]
    }[G.n];
    ['#left', '#right'].forEach(function (s, k) {
      $(s).innerHTML = order[k]
        .map(function (p) {
          const X = SG.CHARS[G.P[p].ch];
          return (
            '<div class="plw s' +
            seat(p) +
            '" id="pl' +
            p +
            '"><button type="button" class="pl" data-do="assets" data-v="' +
            p +
            '" style="--c:' +
            X.a +
            '" title="' +
            tr('Xem nhà đất') +
            '"><span class="pf"><img src="' +
            A.face(G.P[p].ch) +
            '" alt=""><img class="tk" src="' +
            A.crest(G.P[p].ch) +
            '" alt=""><i class="em" aria-hidden="true"></i></span><span class="pi"><b>' +
            (p ? X.short + '<small>' + LEVEL[G.P[p].lv] + '</small>' : tr('Bạn')) +
            '</b><span class="mon"><i></i><span class="cash" data-n="0"></span></span></span>' +
            '<span class="net"></span><span class="pips"></span><span class="tags"></span></button><i class="now">' +
            tr('Đang đi') +
            '</i><p class="bub" role="status" hidden></p></div>'
          );
        })
        .join('');
    });
  }
  function money(p, to) {
    // số tiền chạy mượt tới giá trị mới
    const e = pl(p).querySelector('.cash'),
      from = +e.dataset.n;
    e.dataset.n = to;
    if (from === to && e.textContent) return;
    if (C.fx.calm() || !e.textContent) {
      e.textContent = fmt(to);
      return;
    }
    const t0 = performance.now(),
      id = (e._id = (e._id || 0) + 1);
    const step = function (now) {
      if (e._id !== id) return;
      const f = Math.min(1, Math.max(0, now - t0) / 480);
      e.textContent = fmt(f < 1 ? Math.round((from + (to - from) * (1 - Math.pow(1 - f, 3))) / 10) * 10 : to);
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(function () {
      if (e._id === id) {
        e._id++;
        e.textContent = fmt(+e.dataset.n);
      }
    }, 620);
  }
  function hud() {
    V.P.forEach(function (X, p) {
      const w = pl(p),
        lots = SG.lotsOf(V, p),
        on = V.phase !== 'over' && (V.auc ? V.auc.turn === p : (V.debts.length ? V.debts[0].p : V.cur) === p);
      money(p, X.out ? 0 : X.cash);
      w.classList.toggle('on', on);
      w.classList.toggle('out', X.out);
      w.classList.toggle('cell', X.jail > 0);
      const built = lots.reduce(function (s, i) {
        return s + V.h[i];
      }, 0);
      w.querySelector('.net').innerHTML =
        '<b title="' +
        tr('Tổng tài sản: tiền mặt, giá đất và nhà đã xây') +
        '">' +
        tr('TS') +
        ' ' +
        fmt(X.out ? 0 : SG.worth(V, p)) +
        '</b><span>' +
        lots.length +
        tr(' lô') +
        '</span>' +
        (built ? '<span>' + A.icon('house') + built + '</span>' : '');
      const grp = SG.SETS.concat([
        [5, 15, 25, 35],
        [12, 28]
      ])
        .map(function (S) {
          const own = S.filter(function (i) {
            return lots.indexOf(i) >= 0;
          });
          return own.length
            ? '<span class="' +
                (own.length === S.length ? 'set' : '') +
                '">' +
                own
                  .map(function (i) {
                    return (
                      '<i data-i="' +
                      i +
                      '" style="--g:' +
                      P.gcolor(i) +
                      '" class="' +
                      (V.mort[i] ? 'mt' : '') +
                      '"></i>'
                    );
                  })
                  .join('') +
                '</span>'
            : '';
        })
        .join('');
      w.querySelector('.pips').innerHTML = grp;
      w.querySelector('.tags').innerHTML =
        (X.out ? '<b class="bad">' + tr('Phá sản') + '</b>' : '') +
        (X.jail ? '<b class="jl">' + C.icon('lock') + tr('Tạm giam') + ' ' + X.jail + '/3</b>' : '') +
        (X.free.length
          ? '<b class="fr" title="' + tr('Giấy bảo lãnh') + '">' + C.icon('shield') + X.free.length + '</b>'
          : '');
    });
    $('#round').textContent = tr('Vòng ') + (V.cap ? Math.min(V.round, V.cap) : V.round);
    $('#bank').innerHTML = P.bank(V);
    $('#log').innerHTML = V.log
      .slice(-40)
      .map(function (l) {
        return (
          '<li class="' +
          (l.p < 0 ? 'sys' : 'p' + l.p) +
          '"' +
          (l.p < 0 ? '' : ' style="--c:' + colr(l.p) + '"') +
          '>' +
          l.msg +
          '</li>'
        );
      })
      .join('');
    const lg = $('#log');
    lg.scrollTop = lg.scrollHeight;
  }
  const mid = function (e) {
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const cardAt = function (p) {
    return p < 0 ? bankAt() : mid(pl(p).querySelector('.pf'));
  };
  const bankAt = function () {
    return view.center();
  };
  function talk(p, text) {
    if (!p || !text || V.P[p].out) return;
    const b = pl(p).querySelector('.bub');
    b.textContent = text;
    b.hidden = false;
    clearTimeout(b._t);
    b._t = setTimeout(function () {
      b.hidden = true;
    }, 2300);
  }
  // emoji ở góc thẻ nhân vật, và một cái bay lên từ quân cờ. up: chuyện vui hay chuyện buồn
  function emote(p, icon, up) {
    const w = pl(p);
    calmFace(w);
    void w.offsetWidth;
    w.querySelector('.em').textContent = icon;
    w.classList.add(up ? 'joy' : 'sad');
    w._t = setTimeout(function () {
      calmFace(w);
    }, 1250);
    // hai quân đứng chung một ô thì emoji lệch sang hai bên, không đè nhau
    const at = view.tokenSpot(p);
    if (!V.P[p].out) F.emoji({ x: at.x + [20, -20, 46, -46][p], y: at.y }, icon);
  }
  function calmFace(w) {
    clearTimeout(w._t);
    w.classList.remove('joy', 'sad');
    w.querySelector('.em').textContent = '';
  }
  // vui buồn vì tiền; big: từ 3.000đ trở lên, hoặc thiếu nợ
  function face(p, up, big) {
    emote(p, up ? (big ? '🤩' : '😄') : big ? '😭' : '😅', up);
  }
  // chủ đất ăn mừng, một đối thủ lo lắng và buông một câu
  function party(p, words) {
    emote(p, '🥳', true);
    const o = SG.alive(V).filter(function (q) {
      return q !== p;
    });
    if (!o.length) return;
    const q = pick(o);
    emote(q, '😰', false);
    if (words) talk(q, pick(words));
  }
  // nhận tiền, mất tiền: số nổi, quân cờ và thẻ nhân vật cùng vui hoặc buồn
  function gain(p, amt, from) {
    const at = view.tokenSpot(p),
      big = amt >= 3000;
    V.P[p].cash += amt;
    face(p, true, big);
    view.mood(p, true);
    F.label(at, '+' + fmt(amt), 'up');
    F.joy(at, big ? 12 : 8);
    F.cash(from || bankAt(), cardAt(p), amt);
    C.sfx('gain');
    if (big) F.rain('cash', 16);
    hud();
  }
  function lose(p, amt, to) {
    const at = view.tokenSpot(p),
      big = amt >= 3000;
    V.P[p].cash -= amt;
    face(p, false, big);
    view.mood(p, false);
    F.label(at, '−' + fmt(amt), 'down');
    F.sad(at);
    if (to) F.cash(cardAt(p), to, amt);
    C.sfx('lose');
    if (big) alarm();
    hud();
  }
  function alarm() {
    C.fx.shake($('#board'));
    const e = $('#edge');
    if (!C.fx.calm()) e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 800 });
  }
  function flyDeed(a, b, i) {
    if (C.fx.calm() || !a || !b) return Promise.resolve();
    const e = document.createElement('i');
    e.className = 'dmini';
    e.style.setProperty('--g', P.gcolor(i));
    e.style.left = a.x + 'px';
    e.style.top = a.y + 'px';
    e.innerHTML = '<b>' + T[i].name + '</b>';
    document.body.appendChild(e);
    C.sfx('deal');
    const dx = b.x - a.x,
      dy = b.y - a.y;
    e.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
        { transform: 'translate(-50%,-70%) scale(1.15)', opacity: 1, offset: 0.25 },
        {
          transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.45) rotate(8deg)',
          opacity: 0.6
        }
      ],
      { duration: 560, easing: 'cubic-bezier(.4,0,.3,1)' }
    );
    setTimeout(function () {
      e.remove();
    }, 540);
    return pause(380);
  }
  /* ---------- kết quả xúc xắc: biển số nhà tráng men, số chạy như lồng cầu xổ số ---------- */
  // o: d mặt các viên, n tổng, by người tung, top dải tên phía trên, tag nhãn treo dưới, lit số lần tung đôi liền nhau
  function plate(o) {
    const e = $('#sum');
    e.getAnimations({ subtree: true }).forEach(function (a) {
      a.cancel();
    });
    e.hidden = !o;
    if (!o) {
      e.innerHTML = '';
      return;
    }
    const calm = C.fx.calm(),
      ROLL = 7;
    // mỗi chữ số một cột, cột sau dừng trễ hơn cột trước
    const reel = function (v) {
      let h = '';
      for (let k = 0; k < (calm ? 0 : ROLL); k++) h += '<u>' + Math.floor(Math.random() * 10) + '</u>';
      return '<i>' + h + '<u>' + v + '</u></i>';
    };
    let lamps = '';
    if (o.lit) for (let k = 1; k <= 3; k++) lamps += '<i class="' + (k <= o.lit ? 'on' : '') + '"></i>';
    e.className = 'sum' + (o.top ? ' dbl' : '');
    e.style.setProperty('--c', colr(o.by));
    e.innerHTML =
      '<span class="srt">' +
      [o.top, o.n, o.tag].filter(Boolean).join(', ') +
      '</span><div class="sm" aria-hidden="true">' +
      (o.top ? '<div class="sm-ray"></div>' : '') +
      '<div class="sm-pl"><span class="sm-d">' +
      o.d.map(A.die).join('') +
      '</span><b class="sm-n">' +
      String(o.n).split('').map(reel).join('') +
      '</b></div>' +
      (o.top ? '<div class="sm-top">' + o.top + '</div>' : '') +
      (o.tag || lamps ? '<div class="sm-tag">' + lamps + (o.tag ? '<span>' + o.tag + '</span>' : '') + '</div>' : '') +
      '</div>';
    const at = view.center(),
      r = e.offsetParent.getBoundingClientRect();
    e.style.left = at.x - r.left + 'px';
    e.style.top = at.y - r.top - (view.kind === '3d' ? 84 : 88) + 'px';
    if (calm) return;
    const q = function (s) {
      return e.querySelector(s);
    };
    // tấm biển rơi xuống, đung đưa như treo trên hai cái đinh
    q('.sm-pl').animate(
      [
        { transform: 'translateY(-34px) rotate(-9deg) scale(.7)', opacity: 0 },
        { transform: 'rotate(5deg) scale(1.08)', opacity: 1, offset: 0.4 },
        { transform: 'rotate(-3deg)', offset: 0.65 },
        { transform: 'rotate(1.5deg)', offset: 0.85 },
        { transform: 'none' }
      ],
      { duration: 620, easing: 'ease-out' }
    );
    [].forEach.call(e.querySelectorAll('.sm-n i'), function (c, k) {
      c.animate([{ transform: 'translateY(' + ROLL + 'em)' }, { transform: 'translateY(0)' }], {
        duration: 460 + k * 170,
        easing: 'cubic-bezier(.15,.75,.25,1)',
        fill: 'backwards'
      });
    });
    // dải đỏ bung ra, nhãn treo rơi xuống sau khi số dừng
    [
      ['.sm-top', 'scaleX(.1)'],
      ['.sm-tag', 'translateY(-14px)']
    ].forEach(function (s, k) {
      const x = q(s[0]);
      if (x)
        x.animate([{ transform: s[1], opacity: 0 }, { transform: 'none' }], {
          duration: 260,
          delay: 260 + k * 160,
          easing: 'cubic-bezier(.3,1.5,.5,1)',
          fill: 'backwards'
        });
    });
    if (o.top)
      q('.sm-ray').animate(
        [
          { transform: 'scale(.3)', opacity: 0 },
          { transform: 'scale(1) rotate(20deg)', opacity: 1, offset: 0.25 },
          { transform: 'scale(1.05) rotate(70deg)', opacity: 0 }
        ],
        { duration: 1900, easing: 'ease-out' }
      );
  }

  /* ---------- lá Cơ Hội, Xổ Số lật giữa màn hình ---------- */
  async function showCard(e, tk) {
    const c = SG.CARDS[e.id],
      w = $('#cardv'),
      mine = e.p === 0 && !V.P[0].out,
      r = view.deck(c.d);
    w.innerHTML =
      '<div class="cv ' +
      (mine ? 'mine' : '') +
      '"><div class="cv-in">' +
      '<div class="cv-b">' +
      A.back(c.d) +
      '</div><div class="cv-f">' +
      A.card(e.id) +
      '</div></div><p class="cv-w">' +
      P.face(V, e.p) +
      nm(e.p) +
      tr(' rút thẻ') +
      '</p>' +
      (mine ? '<button type="button" class="cbtn go" data-do="cardok">' + tr('Được rồi') + '</button>' : '') +
      '</div>';
    w.hidden = false;
    C.sfx('deal');
    if (!C.fx.calm()) {
      const q = w.querySelector('.cv-in'),
        b = q.getBoundingClientRect(),
        k = Math.max(0.2, r.width / b.width),
        dx = r.left + r.width / 2 - b.left - b.width / 2,
        dy = r.top + r.height / 2 - b.top - b.height / 2;
      q.animate(
        [
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ') rotateY(0)' },
          { transform: 'translate(0,-20px) scale(.92) rotateY(0)', offset: 0.5 },
          { transform: 'translate(0,0) rotateY(180deg)' }
        ],
        { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }
      );
      setTimeout(function () {
        if (tk === epoch) C.sfx('flip');
      }, 340);
      await pause(620);
      if (tk !== epoch) return;
    }
    const at = mid(w.querySelector('.cv-in'));
    if (c.fx === 'horn') C.sfx('horn');
    else if (c.fx === 'seal') C.sfx('seal');
    else if (c.fx === 'whistle') C.sfx('whistle');
    else if (c.fx === 'mai') F.rain('mai', 16);
    else if (c.fx === 'firework') F.firework(at, 2);
    await new Promise(function (res) {
      cardOk = res;
      if (mine) {
        const b = w.querySelector('[data-do]');
        b.focus({ preventScroll: true });
      } else pause(2000 * easy(e.p)).then(res);
    });
    cardOk = null;
    if (tk !== epoch) return;
    if (!C.fx.calm()) {
      const q = w.firstChild;
      q.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.9)' }], { duration: 160 });
      await pause(140);
    }
    w.hidden = true;
    w.innerHTML = '';
  }

  /* ---------- diễn từng sự kiện: V đổi dần theo từng việc ---------- */
  const sync = function () {
    hud();
    view.sync(V);
  };
  const say = function (t) {
    note = t;
    bar();
  };
  // máy đi thong thả hơn bạn để kịp nhìn; bạn đã phá sản, chỉ còn ngồi xem thì đi nhanh lại
  const easy = function (p) {
    return p > 0 && !V.P[0].out ? 1.35 : 1;
  };
  async function show(e, tk) {
    const p = e.p,
      live = function () {
        return tk === epoch;
      },
      X = p >= 0 ? V.P[p] : null,
      slow = easy(p),
      rest = function (ms) {
        return pause(ms * slow);
      };
    lastEv = e.t;
    switch (e.t) {
      case 'deal':
        V.owner[e.i] = p;
        X.cash -= e.amt;
        await flyDeed(bankAt(), cardAt(p), e.i);
        if (!live()) return;
        sync();
        break;
      case 'turn':
        V.cur = p;
        V.phase = 'roll';
        V.dice = null;
        plate();
        view.clearDice();
        note = '';
        sync();
        if (p === 0) C.sfx('note', 4);
        await rest(p ? 160 : 260);
        break;
      case 'round':
        V.round = e.n;
        hud();
        if (e.n === V.cap) await C.fx.banner(A.icon('dice'), tr('Vòng cuối cùng!'), '#a92822', 1500);
        else if (V.cap && e.n === V.cap - 4) C.toast(tr('Còn 5 vòng nữa là chấm điểm.'), 3000);
        else if (e.n === 2 && V.rule.speed) C.toast(tr('Từ vòng này có thêm viên xúc xắc Xe Lam.'), 3000);
        break;
      case 'roll': {
        const d = e.d.filter(Boolean),
          n = d[0] + d[1] + (/^\d$/.test(d[2]) ? +d[2] : 0);
        say(nm(p) + tr(' tung xúc xắc…'));
        plate();
        C.sfx('shake');
        view.follow('dice');
        await view.roll(seat(p), d, {
          hit: function (k) {
            if (live()) C.sfx('dice', k);
          },
          color: colr(p)
        });
        if (!live()) return;
        V.dice = e.d;
        const same = e.triple || e.dbl;
        plate({
          d: d,
          n: n,
          by: p,
          top: same && (e.triple ? tr('BA VIÊN ') : tr('ĐÔI ')) + d[0] + '!',
          lit: e.dbl && !e.jail && !e.triple ? e.n : 0,
          tag:
            e.dbl && !e.jail && e.n === 2
              ? tr('đôi nữa là vào khám')
              : e.jail && !e.dbl
                ? tr('không ra đôi')
                : d[2] && !/^\d$/.test(d[2])
                  ? SG.faceName(d[2])
                  : ''
        });
        if (same) {
          F.joy(bankAt(), e.triple ? 12 : 10);
          C.sfx('note', 5);
          emote(p, e.triple ? '🔥' : '😎', true);
        }
        if (e.dbl && e.n < 3 && Math.random() < 0.5) talk(p, pick(SG.TALK.dbl));
        await rest(e.jail && !e.dbl ? 900 : same ? 900 : 640);
        break;
      }
      case 'lord':
        say(tr('Ông Phú Hộ: đi tiếp tới ') + T[e.i].name);
        view.mark([e.i], 'aim');
        C.sfx('note', 3);
        await rest(700);
        if (live()) view.mark(null);
        break;
      case 'move': {
        const n = Math.abs(e.steps),
          s = e.steps < 0 ? -1 : 1,
          path = [];
        for (let k = 1; k <= n; k++) path.push((e.from + s * k + 40) % 40);
        say(nm(p) + (e.steps < 0 ? tr(' lùi về ') : tr(' đi tới ')) + T[e.to].name);
        view.follow('token', p);
        await view.move(p, path, {
          live: live,
          slow: slow,
          d: n > 12 ? Math.max(38, 1500 / n) : 0,
          step: function (k, i) {
            if (n <= 12 || k % 3 === 0 || k === n - 1) C.sfx('piece', n > 12 ? k / 3 : k);
            view.glow(i, colr(p));
          }
        });
        if (!live()) return;
        X.pos = e.to;
        view.sync(V);
        // đi xong thì biển số thu nhỏ lại cho đỡ che khu phố
        $('#sum').classList.add('lo');
        break;
      }
      case 'land':
        break;
      case 'cash': {
        const why = e.why;
        if (why === 'go') say(nm(p) + tr(' nhận tiền qua Chợ Bến Thành.'));
        if (why === 'sell' || why === 'mort') {
          X.cash += e.amt;
          F.label(cardAt(p), '+' + fmt(e.amt), 'up');
          C.sfx('gain');
          hud();
          await rest(160);
          break;
        }
        if (why === 'pot') {
          V.pot = 0;
          F.rain('cash', 20);
        }
        gain(p, e.amt);
        if (p && e.amt >= 1000 && why !== 'go') talk(p, pick(SG.TALK.lucky));
        if (why === 'pot') view.sync(V);
        await rest(p ? 520 : 650);
        break;
      }
      case 'rent':
        say(nm(p) + tr(' trả thuê ') + T[e.i].name + ': ' + fmt(e.amt));
        view.glow(e.i, colr(e.to));
        talk(e.to, SG.CHARS[V.P[e.to].ch].rent);
        await rest(350);
        break;
      case 'pay': {
        if (e.why !== 'rent') say(nm(p) + tr(' trả ') + fmt(e.amt) + tr(' cho ') + nm(e.to));
        lose(p, e.amt, e.to >= 0 ? cardAt(e.to) : bankAt());
        if (p && e.amt >= 1000 && Math.random() < 0.6) talk(p, pick(SG.TALK.pay));
        await rest(420);
        if (!live()) return;
        if (e.to >= 0) {
          V.P[e.to].cash += e.amt;
          face(e.to, true, e.amt >= 3000);
          view.mood(e.to, true);
          F.label(cardAt(e.to), '+' + fmt(e.amt), 'up');
          F.joy(cardAt(e.to), 8);
          C.sfx('gain');
          if (e.amt >= 3000) F.rain('cash', 14);
          hud();
        } else if (V.rule.pot && /^(tax|card|jail)$/.test(e.why)) {
          V.pot += e.amt;
          view.sync(V);
        }
        await rest(420);
        break;
      }
      case 'free':
        say(T[e.i].name + tr(' đang thế chấp nên không phải trả tiền thuê.'));
        await rest(700);
        break;
      case 'debt':
        say(nm(p) + tr(' thiếu tiền trả ') + fmt(e.amt) + '.');
        face(p, false, true);
        alarm();
        C.sfx('deny');
        await rest(500);
        break;
      case 'card':
        await showCard(e, tk);
        if (!live()) return;
        if (SG.CARDS[e.id].e[0] === 'free') {
          X.free.push(SG.CARDS[e.id].d);
          hud();
        }
        break;
      case 'jail': {
        say(nm(p) + tr(' vào Khám Chí Hòa!'));
        view.follow('jail');
        F.siren(view.tokenSpot(p));
        C.sfx('siren');
        emote(p, '😱', false);
        await rest(420);
        if (!live()) return;
        await view.fly(p, 10, true);
        if (!live()) return;
        X.pos = 10;
        X.jail = 1;
        sync();
        view.bars(true);
        C.sfx('slam');
        C.fx.shake($('#board'));
        F.dust(view.tokenSpot(p), 10, true);
        talk(p, pick(SG.TALK.jail));
        if (p === 0) C.toast(tr('Bị bắt vào khám thì không nhận tiền qua Bến Thành.'), 2600);
        await rest(650);
        break;
      }
      case 'free1':
        X.jail = 0;
        if (e.how === 'card') X.free.pop();
        C.sfx('unlock');
        sync();
        F.label(view.tokenSpot(p), tr('Ra khám!'), 'up');
        await rest(420);
        break;
      case 'buy': {
        V.owner[e.i] = p;
        X.cash -= e.amt;
        say(nm(p) + tr(' mua ') + T[e.i].name + tr(' giá ') + fmt(e.amt));
        C.sfx('seal');
        sync();
        view.glow(e.i, colr(p));
        F.label(view.spot(e.i), '−' + fmt(e.amt), 'down');
        F.joy(view.spot(e.i), 6);
        if (Math.random() < 0.7) talk(p, SG.CHARS[X.ch].buy);
        await flyDeed(view.spot(e.i), cardAt(p), e.i);
        await rest(200);
        break;
      }
      case 'set':
        say(nm(p) + tr(' có đủ bộ ') + SG.GROUPS[e.g].name + '!');
        F.firework(view.spot(SG.SETS[e.g][0]), 2);
        party(p);
        SG.SETS[e.g].forEach(function (i) {
          view.glow(i, '#f2c651');
        });
        await C.fx.banner(C.icon('star'), nm(p) + tr(': đủ bộ ') + SG.GROUPS[e.g].name + '!', SG.GROUPS[e.g].a, 1500);
        break;
      case 'skip':
        say(nm(p) + tr(' không mua ') + T[e.i].name + '.');
        await rest(400);
        break;
      case 'auc':
        V.phase = 'auction';
        V.auc = {
          i: e.i,
          bid: 0,
          by: -1,
          turn: e.turn,
          in: V.P.map(function (x) {
            return !x.out;
          })
        };
        aucDone = '';
        say(tr('Đấu giá ') + T[e.i].name);
        C.sfx('bell');
        sheet();
        hud();
        await rest(500);
        break;
      case 'bid':
        V.auc.bid = e.amt;
        V.auc.by = p;
        V.auc.turn = e.turn;
        sheet();
        hud();
        C.sfx('note', Math.min(12, Math.floor((e.amt / T[V.auc.i].price) * 6)));
        talk(p, fmt(e.amt) + '!' + (e.up >= 300 && Math.random() < 0.6 ? ' ' + pick(SG.TALK.jump) : ''));
        await rest(140);
        break;
      case 'pass':
        V.auc.in[p] = false;
        V.auc.turn = e.turn;
        sheet();
        hud();
        talk(p, Math.random() < 0.5 ? pick(SG.TALK.pass) : tr('Bỏ!'));
        await rest(140);
        break;
      case 'won':
        aucDone = nm(p) + tr(' thắng với giá ') + fmt(e.amt);
        sheet();
        C.sfx('seal');
        await rest(950);
        if (!live()) return;
        V.auc = null;
        V.phase = 'end';
        aucDone = '';
        sheet();
        break;
      case 'nosale':
        aucDone = tr('Không ai mua, đất trả về ngân hàng.');
        sheet();
        await rest(800);
        if (!live()) return;
        V.auc = null;
        V.phase = 'end';
        aucDone = '';
        sheet();
        break;
      case 'build': {
        // xây liền tay nhiều nhà thì diễn nhanh hơn
        const big = e.h === 5,
          quick = performance.now() - builtAt < 1600,
          at = view.lotSpot(e.i, big ? null : e.h - 1);
        say(nm(p) + (big ? tr(' cất biệt thự ở ') : tr(' xây nhà ở ')) + T[e.i].name);
        if (big) view.follow('tile', e.i);
        if (big) {
          F.dust(at, 12);
          await view.lower(e.i, 4, true);
          if (!live()) return;
          V.bank.hotel--;
          V.bank.house += 4;
        } else V.bank.house--;
        V.h[e.i] = e.h;
        X.cash -= e.amt;
        sync();
        F.site(at, e.h, quick);
        await view.raise(e.i, e.h, quick);
        if (!live()) return;
        F.label({ x: at.x, y: at.y - 18 }, '−' + fmt(e.amt), 'down');
        if (big) {
          F.halo(at);
          F.crackers(at);
          C.sfx('bell');
          F.firework(at, 2);
          party(p, SG.TALK.hotel);
          await rest(320);
        } else {
          F.joy(at, 5);
          if (!quick) emote(p, '😄', true);
          if (Math.random() < 0.3) talk(p, pick(SG.TALK.build));
        }
        builtAt = performance.now();
        break;
      }
      case 'sell': {
        const at = view.lotSpot(e.i, null);
        if (e.from === 5) V.bank.hotel++;
        else V.bank.house += e.from;
        V.bank.house -= e.h;
        await view.lower(e.i, e.from);
        if (!live()) return;
        V.h[e.i] = e.h;
        F.dust(at, 10, true);
        C.sfx('place');
        sync();
        await rest(120);
        break;
      }
      case 'mort':
        V.mort[e.i] = true;
        if (V.fest === e.i) V.fest = -1;
        say(nm(p) + tr(' thế chấp ') + T[e.i].name);
        C.sfx('seal');
        sync();
        await rest(200);
        break;
      case 'redeem':
        V.mort[e.i] = false;
        X.cash -= e.amt;
        say(nm(p) + tr(' chuộc ') + T[e.i].name);
        C.sfx('unlock');
        F.label(view.spot(e.i), '−' + fmt(e.amt), 'down');
        sync();
        await rest(280);
        break;
      case 'fest':
        V.fest = e.i;
        say(tr('Lễ Hội ở ') + T[e.i].name + tr(': tiền thuê ×2'));
        sync();
        F.firework(view.spot(e.i), 3);
        party(p);
        await C.fx.banner(A.icon('lamp'), tr('Lễ Hội ') + T[e.i].name + ' ×2', '#b83226', 1700);
        break;
      case 'nofest':
        say(nm(p) + tr(' chưa có đất để mở Lễ Hội.'));
        await rest(500);
        break;
      case 'trade': {
        const o = e.o,
          a = V.P[o.from],
          b = V.P[o.to];
        say(nm(o.from) + tr(' và ') + nm(o.to) + tr(' giao dịch xong.'));
        C.sfx('seal');
        a.cash += o.get.cash - o.give.cash;
        b.cash += o.give.cash - o.get.cash;
        const net = o.give.cash - o.get.cash;
        if (net) F.cash(cardAt(net > 0 ? o.from : o.to), cardAt(net > 0 ? o.to : o.from), Math.abs(net));
        for (const m of [
          [o.give.lots, o.from, o.to],
          [o.get.lots, o.to, o.from]
        ])
          for (const i of m[0]) {
            V.owner[i] = m[2];
            await flyDeed(cardAt(m[1]), cardAt(m[2]), i);
            if (!live()) return;
          }
        for (let k = 0; k < o.give.free; k++) b.free.push(a.free.pop());
        for (let k = 0; k < o.get.free; k++) a.free.push(b.free.pop());
        sync();
        [o.from, o.to].forEach(function (q) {
          face(q, true);
        });
        talk(o.to || o.from, pick(SG.TALK.yes));
        await rest(500);
        break;
      }
      case 'offer':
        C.sfx('note', 2);
        break;
      case 'refuse':
        talk(p, pick(SG.TALK.no));
        await rest(p ? 300 : 60);
        break;
      case 'out': {
        X.out = true;
        say(nm(p) + tr(' phá sản!'));
        C.sfx('out');
        alarm();
        emote(p, '💸', false);
        talk(p, pick(SG.TALK.broke));
        await C.fx.banner(C.icon('close'), nm(p) + tr(' phá sản'), '#4a3420', 1700);
        if (!live()) return;
        e.lots.forEach(function (i) {
          V.h[i] = 0;
          V.owner[i] = e.to;
          if (e.to < 0) V.mort[i] = false;
        });
        if (e.to >= 0) V.P[e.to].cash += X.cash;
        X.cash = 0;
        X.free = [];
        sync();
        await rest(300);
        break;
      }
    }
  }
  async function run() {
    const tk = epoch;
    busy = true;
    tip(-1);
    sheet();
    bar();
    while (G.ev.length) {
      const e = G.ev.shift();
      await show(e, tk);
      if (tk !== epoch) return;
    }
    V = snap();
    busy = false;
    note = '';
    view.follow(null);
    render();
    loop();
  }
  // mọi nút của người chơi đi qua đây
  async function act(fn) {
    if (busy || !G) return null;
    const r = fn(G);
    if (!r || !r.ok) {
      if (r && r.msg) {
        C.toast(r.msg);
        C.sfx('deny');
      }
      return r;
    }
    await run();
    return r;
  }
  function thinkMs(p) {
    const R = function (a, b) {
      return a + Math.random() * (b - a);
    };
    if (G.offer) return R(950, 1500);
    if (G.phase === 'auction') return G.auc.bid >= T[G.auc.i].price ? R(500, 850) : R(330, 500);
    if (/^(build|redeem|mort|sell)$/.test(lastEv)) return 200;
    if (G.phase === 'end') return 400;
    if (/fest|mort|debt|any|bus/.test(G.phase) || (G.phase === 'roll' && G.P[p].jail)) return R(950, 1500);
    return G.phase === 'buy' && T[G.P[p].pos].price >= 2400 ? R(800, 1200) : R(450, 750);
  }
  function loop() {
    if (busy || hold || !G) return;
    if (G.phase === 'over') {
      finish();
      return;
    }
    if (wantEnd) {
      wantEnd = false;
      SG.finish(G);
      run();
      return;
    }
    if (!G.cap && G.round > askAt) {
      tooLong();
      return;
    }
    const p = SG.actor(G);
    if (p === 0) {
      prompt();
      return;
    }
    const tk = epoch,
      ms = thinkMs(p) * easy(p);
    busy = true;
    if (ms > 500) say(nm(p) + ' ' + THINK[V.P[p].ch]);
    if (V.auc) sheet();
    pause(ms).then(function () {
      if (tk !== epoch) return;
      SG.aiStep(G, p);
      busy = false;
      run();
    });
  }
  // Tới Cùng mà quá 250 vòng (rồi mỗi 100 vòng): hỏi có muốn chấm điểm luôn không
  async function tooLong() {
    const tk = epoch;
    askAt = G.round + 99;
    busy = true;
    const stop = await C.confirm({
      title: tr('Ván đã qua ') + (G.round - 1) + tr(' vòng'),
      text: tr('Chấm điểm luôn theo tổng tài sản, hay chơi tiếp tới khi còn một người?'),
      ok: tr('Chấm điểm'),
      cancel: tr('Chơi tiếp')
    });
    if (tk !== epoch) return;
    busy = false;
    if (stop) wantEnd = true;
    loop();
  }
  // tới lượt bạn quyết định: mở đúng bảng cần thiết
  function prompt() {
    if (G.phase === 'any')
      view.mark(
        T.map(function (t) {
          return t.i;
        }).filter(function (i) {
          return i !== V.P[0].pos;
        })
      );
    else if (G.phase === 'bus')
      view.mark(
        SG.busSteps(V).map(function (s) {
          return (V.P[0].pos + s) % 40;
        })
      );
    else if (G.phase === 'fest') view.mark(SG.festLots(V, 0));
    else view.mark(null);
    if (G.offer) {
      modal = 'offer';
      dialog();
    } else if (G.phase === 'debt' && modal !== 'trade') {
      modal = 'assets';
      seen = 0;
      dialog();
    }
  }

  /* ---------- vẽ ---------- */
  function render() {
    if (!G) return;
    sync();
    if (modal) dialog();
    sheet();
    bar();
  }
  const mineNow = function () {
    return !busy && G && G.phase !== 'over' && SG.actor(G) === 0;
  };
  function sheet() {
    const e = $('#sheet');
    let h = '';
    if (V && V.auc) h = P.auction(V, { busy: busy || G.phase !== 'auction' || SG.actor(G) !== 0, done: aucDone });
    else if (mineNow() && !G.offer)
      h = { buy: P.buy, bus: P.bus, any: P.any, fest: P.fest, mort: P.mort }[G.phase]
        ? { buy: P.buy, bus: P.bus, any: P.any, fest: P.fest, mort: P.mort }[G.phase](V)
        : '';
    if (e._h !== h) {
      e._h = h;
      e.innerHTML = h;
      e.dataset.k = V && V.auc ? 'auction' : h ? G.phase : '';
    }
  }
  function bar() {
    const e = $('#bar');
    let h;
    const B = P.btn,
      tools = function () {
        const can = SG.LOTS.some(function (i) {
          return T[i].k === 'st' && !SG.whyNotBuild(V, 0, i);
        });
        return (
          B('assets', tr('Nhà đất'), { cls: 'line' + (can ? ' hot' : ''), ic: 'house' }) +
          B('trade', tr('Giao dịch'), { cls: 'line', ic: 'swap' })
        );
      };
    if (!G || G.phase === 'over') h = G && !busy ? B('new', tr('Ván mới'), { cls: 'go' }) : '';
    else if (mineNow() && !G.offer) {
      const X = V.P[0];
      if (G.phase === 'roll' && X.jail)
        h =
          B('roll', tr('Tung tìm đôi (lần ') + X.jail + '/3)', { cls: 'go', ic: 'dice' }) +
          B('payjail', tr('Nộp ') + fmt(SG.FINE), { off: X.cash < SG.FINE }) +
          (X.free.length ? B('usefree', tr('Dùng giấy bảo lãnh'), { ic: 'shield' }) : '') +
          tools();
      else if (G.phase === 'roll')
        h =
          B('roll', V.dbl ? tr('Tung tiếp (đôi ') + V.dbl + '/3)' : tr('Tung xúc xắc'), { cls: 'go', ic: 'dice' }) +
          tools();
      else if (G.phase === 'end') h = B('end', tr('Xong lượt'), { cls: 'go', ic: 'check' }) + tools();
      else if (G.phase === 'debt') {
        const d = V.debts[0];
        h =
          B('paydebt', tr('Trả nợ ') + fmt(d.amt), { cls: 'go', off: X.cash < d.amt }) +
          tools() +
          B('bankrupt', tr('Phá sản'), { cls: 'line', off: SG.liquid(V, 0) >= d.amt });
      } else h = '';
    } else
      h =
        '<p class="ainote">' +
        note +
        '</p>' +
        (V && V.P[0].out && !wantEnd ? B('stop', tr('Kết thúc ván'), { cls: 'line' }) : '');
    if (e._h !== h) {
      // máy đang đi: chỉ thay dòng chữ, giữ nguyên nút bên cạnh để cú bấm không bị rơi mất
      const old = e.querySelector('.ainote'),
        now = document.createElement('div');
      e._h = h;
      now.innerHTML = h;
      const line = now.querySelector('.ainote');
      if (old && line && !!e.querySelector('button') === !!now.querySelector('button')) old.innerHTML = line.innerHTML;
      else e.replaceChildren(...now.childNodes);
    }
    e.classList.toggle('mine', mineNow() && !!h);
  }
  function dialog() {
    tip(-1);
    const e = $('#ov'),
      was = e.querySelector('.scr'),
      top = was ? was.scrollTop : 0;
    let h = '';
    if (modal === 'offer') {
      if (G.offer) h = P.offer(V);
      else modal = '';
    }
    if (modal === 'assets')
      h = P.assets(V, seen, { debt: seen === 0 && mineNow() && G.phase === 'debt' ? V.debts[0] : null });
    else if (modal === 'tile') h = P.tile(V, seen);
    else if (modal === 'trade') h = P.trade(V, tm, offerOf(tm), moodOf(tm));
    else if (modal === 'end') h = P.end(V);
    e.innerHTML = h;
    e.hidden = !h;
    const now = e.querySelector('.scr');
    if (now) now.scrollTop = top;
  }
  const closeModal = function () {
    modal = '';
    tm = null;
    dialog();
  };
  // hộp phải trả lời: bấm ra ngoài hay bấm Escape không đóng được
  const must = function () {
    return (
      modal === 'offer' ||
      (modal === 'trade' && tm && tm.counter) ||
      (modal === 'assets' && mineNow() && G.phase === 'debt')
    );
  };

  /* ---------- giao dịch ---------- */
  function offerOf(t) {
    return {
      from: 0,
      to: t.to,
      give: { cash: Math.max(0, t.cash), lots: t.give, free: t.gf },
      get: { cash: Math.max(0, -t.cash), lots: t.get, free: t.wf }
    };
  }
  function moodOf(t) {
    const o = offerOf(t);
    return SG.badTrade(V, o) ? null : SG.judge(V, o).mood;
  }
  function openTrade(to, want) {
    if (!mineNow() || !/^(roll|end|debt)$/.test(G.phase)) {
      C.toast(tr('Chỉ giao dịch được trong lượt của bạn.'));
      C.sfx('deny');
      return;
    }
    const o = SG.alive(V).filter(function (p) {
      return p;
    });
    if (!o.length) return;
    tm = { to: to || o[0], give: [], get: want != null ? [want] : [], gf: 0, wf: 0, cash: 0, counter: null };
    modal = 'trade';
    dialog();
  }
  async function send(o) {
    if (busy || hold) return;
    const r = SG.propose(G, o);
    if (!r.ok) {
      C.toast(r.msg);
      C.sfx('deny');
      return;
    }
    if (r.yes) {
      closeModal();
      await run();
      return;
    }
    G.ev.length = 0;
    V = snap();
    hud();
    talk(o.to, pick(SG.TALK.no));
    C.sfx('deny');
    if (!tm) return;
    if (r.counter) tm.counter = r.counter;
    else C.toast(SG.CHARS[V.P[o.to].ch].short + tr(' không chịu. Thử đưa thêm thứ gì đó.'));
    dialog();
  }

  /* ---------- hết ván ---------- */
  function finish() {
    C.setPlaying(false);
    render();
    $('#bResult').hidden = false;
    plate();
    const tk = epoch,
      W = V.result.winners,
      win = W.indexOf(0) >= 0;
    C.sfx(win ? 'win' : 'out');
    W.forEach(function (p) {
      pl(p).classList.add('champ');
      if (W.length === 1) F.emoji(view.tokenSpot(p), '👑');
    });
    if (win) {
      F.rain('mai', 34);
      F.firework(view.center(), 4);
    } else {
      F.firework(view.center(), 2);
      talk(W[0], SG.TALK.win[0]);
    }
    pause(win ? 1100 : 700).then(function () {
      if (tk === epoch) {
        modal = 'end';
        dialog();
      }
    });
  }
  // bỏ dở mọi việc của ván đang chạy: hoạt ảnh, tiếng hẹn giờ, hộp thoại, lá bài đang lật
  function halt() {
    epoch++;
    busy = hold = wantEnd = false;
    modal = note = aucDone = lastEv = '';
    tm = null;
    if (cardOk) cardOk();
    F.clear();
    document.querySelectorAll('.plw').forEach(function (w) {
      calmFace(w);
      clearTimeout(w.querySelector('.bub')._t);
      w.querySelector('.bub').hidden = true;
    });
    if (view) view.stop();
    document.querySelectorAll('.dmini').forEach(function (e) {
      e.remove();
    });
    ['#cardv', '#ov'].forEach(function (q) {
      $(q).hidden = true;
      $(q).innerHTML = '';
    });
    plate();
  }
  function newGame(o) {
    halt();
    askAt = 250;
    G = SG.newGame(
      Object.assign(
        {
          n: +opt.n,
          level: opt.level,
          mode: opt.mode,
          speed: opt.speed,
          ch: +opt.ch,
          fest: opt.fest,
          pot: opt.pot,
          go2: opt.go2,
          noAuc: opt.noAuc
        },
        o || {}
      )
    );
    V = snap();
    G.ev.forEach(function (e) {
      if (e.t === 'deal') {
        V.owner[e.i] = -1;
        V.P[e.p].cash += e.amt;
      }
    });
    $('#bResult').hidden = true;
    buildSeats();
    ensureView();
    view.mark(null);
    C.setPlaying(true);
    sync();
    chips();
    if (view.intro) view.intro();
    run();
    return G;
  }
  function chips() {
    $('#lvChip').textContent =
      C.levelName(G.level) + ' · ' + { fast: tr('Nhanh'), classic: tr('Cổ Điển'), last: tr('Tới Cùng') }[G.mode];
  }

  /* ---------- bàn cờ: 3D hoặc phẳng ---------- */
  function kindOf() {
    if (/[?&]view=flat/.test(location.search)) return 'flat';
    return window.SGBoard && SGBoard.ok() && (/[?&]view=3d/.test(location.search) || (!fast && pref.view === '3d'))
      ? '3d'
      : 'flat';
  }
  function ensureView(force) {
    const kind = force || kindOf();
    if (view && view.kind === kind) return;
    if (view) view.destroy();
    const o = {
      im: {
        map: IM[pref.map],
        card: IM.card,
        corner: IM.corner,
        face: IM.face,
        crest: IM.crest,
        desk: IM.desk,
        cityArt: IM.cityArt
      },
      follow: pref.cam
    };
    view = null;
    document.body.dataset.view = kind;
    if (kind === '3d') {
      try {
        view = SGBoard.make($('#board'), o);
      } catch (e) {
        console.warn('3D: ' + e.message);
        $('#board').innerHTML = '';
      }
    }
    if (!view) {
      document.body.dataset.view = 'flat';
      view = SGFlat($('#board'), o);
    }
    view.onPick = onTile;
    view.onHover = tip;
    // card đồ hoạ bị ngắt giữa chừng: chuyển sang bàn phẳng, ván vẫn tiếp tục
    view.onLost = function () {
      swapView('flat');
      C.toast(tr('Máy tạm mất đồ hoạ 3D nên chuyển sang bàn phẳng.'), 3500);
    };
    if (kind === '3d') view.city(pref.city);
    camButtons();
  }
  // bảng cài đặt bàn cờ, mở bằng nút bánh răng trên thanh đầu: hai góc nhìn và các công tắc
  function camButtons() {
    const d3 = view.kind === '3d',
      can = window.SGBoard && SGBoard.ok(),
      row = function (act, ic, label, on) {
        return (
          '<button type="button" data-do="' +
          act +
          '"' +
          (on == null ? '' : ' role="switch" aria-checked="' + on + '"') +
          '>' +
          (A.IC[ic] ? A.icon(ic) : C.icon(ic)) +
          '<span>' +
          label +
          '</span>' +
          (on == null ? '' : '<i></i>') +
          '</button>'
        );
      };
    $('#cam').innerHTML =
      (d3 ? row('home', 'home', tr('Góc chuẩn')) + row('front', 'front', tr('Nhìn thẳng, dễ đọc chữ')) + '<hr>' : '') +
      (can ? row('view', 'cube', tr('Bàn cờ 3D'), d3) : '') +
      (d3
        ? row('city', 'city', tr('Phố mở rộng quanh bàn'), pref.city) +
          row('camfollow', 'cam', tr('Máy quay lia theo nước đi'), pref.cam)
        : '') +
      row('map', 'pic', tr('Lòng bàn gỗ khắc'), pref.map === 'wood');
  }
  function settings(open) {
    $('#cam').hidden = !open;
    $('#bSet').setAttribute('aria-expanded', !!open);
  }
  function onTile(i) {
    if (!G) return;
    if (mineNow() && !G.offer) {
      if (G.phase === 'any' && i !== V.P[0].pos) {
        view.mark(null);
        act(function (x) {
          return SG.goAny(x, i);
        });
        return;
      }
      if (G.phase === 'bus') {
        const s = SG.busSteps(V).filter(function (k) {
          return (V.P[0].pos + k) % 40 === i;
        })[0];
        if (s) {
          view.mark(null);
          act(function (x) {
            return SG.bus(x, s);
          });
          return;
        }
      }
      if (G.phase === 'fest' && SG.festLots(V, 0).indexOf(i) >= 0) {
        view.mark(null);
        act(function (x) {
          return SG.setFest(x, i);
        });
        return;
      }
    }
    modal = 'tile';
    seen = i;
    tip(-1);
    dialog();
    C.sfx('flip');
  }
  let tipT = 0;
  // Sổ Đỏ nhỏ khi rê chuột: cạnh ô trên bàn, hoặc cạnh thẻ nhân vật hay hộp Giao dịch nếu có el
  function tip(i, el) {
    clearTimeout(tipT);
    const e = $('#tip');
    if (i < 0 || (modal && !el) || !V || !$('#cardv').hidden) {
      e.hidden = true;
      return;
    }
    tipT = setTimeout(
      function () {
        if ((modal && !el) || !view || (el && !el.isConnected)) return;
        e.innerHTML = P.tip(V, i);
        e.hidden = false;
        const w = e.offsetWidth,
          h = e.offsetHeight;
        let x, y;
        if (el) {
          const box = el.closest('.pl,.md').getBoundingClientRect(),
            r = el.getBoundingClientRect(),
            left = r.left + r.width / 2 < innerWidth / 2;
          // thẻ ở mép trái thì mở sang phải; trong hộp thoại thì mở ra phía ngoài hộp
          x = left === !!el.closest('.md') ? box.left - w - 10 : box.right + 10;
          y = r.top + r.height / 2;
        } else {
          const s = view.spot(i);
          x = s.x < view.center().x ? s.x + 46 : s.x - 46 - w;
          y = s.y;
        }
        e.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px';
        e.style.top = Math.max(50, Math.min(innerHeight - h - 6, y - h / 2)) + 'px';
      },
      el ? 110 : 160
    );
  }
  // đất đang được soi sáng trên bàn: cả đất của người p, hoặc chỉ ô i
  let lit = '';
  function shine(p, i) {
    const k = p + ':' + i;
    if (!view || k === lit) return;
    lit = k;
    view.lands(p, i);
  }

  /* ---------- bấm nút ---------- */
  async function click(e) {
    const back = e.target.id === 'ov';
    const b = back ? null : e.target.closest('[data-do],[data-act]');
    if (back) {
      if (!must()) closeModal();
      return;
    }
    if (!b) return;
    const k = b.dataset.do || b.dataset.act,
      i = +b.dataset.i,
      v = +b.dataset.v;
    if (k === 'cardok') {
      if (cardOk) cardOk();
      return;
    }
    if (/^(roll|end|buy|decline|bid|pass)$/.test(k) && C.again(e)) return; // cú thứ hai của bấm đúp rơi vào nút vừa hiện ra
    switch (k) {
      case 'roll':
        act(SG.roll);
        break;
      case 'end':
        act(SG.endTurn);
        break;
      case 'buy':
        act(SG.buy);
        break;
      case 'decline':
        act(SG.decline);
        break;
      case 'bid':
        act(function (x) {
          return SG.bid(x, 0, (x.auc ? x.auc.bid : 0) + v);
        });
        break;
      case 'pass':
        act(function (x) {
          return SG.pass(x, 0);
        });
        break;
      case 'payjail':
        act(SG.payJail);
        break;
      case 'usefree':
        act(SG.useFree);
        break;
      case 'bus':
        view.mark(null);
        act(function (x) {
          return SG.bus(x, v);
        });
        break;
      case 'fest':
        view.mark(null);
        act(function (x) {
          return SG.setFest(x, i);
        });
        break;
      case 'redeemnow':
        act(function (x) {
          return SG.keepMort(x, true);
        });
        break;
      case 'keepmort':
        act(function (x) {
          return SG.keepMort(x, false);
        });
        break;
      case 'build':
        act(function (x) {
          return SG.build(x, 0, i);
        });
        break;
      case 'sell':
        act(function (x) {
          return SG.sell(x, 0, i);
        });
        break;
      case 'mortgage':
        act(function (x) {
          return SG.mortgage(x, 0, i);
        });
        break;
      case 'redeem':
        act(function (x) {
          return SG.redeem(x, 0, i);
        });
        break;
      case 'paydebt': {
        const d = !busy && G.phase === 'debt' && V.P[0].cash >= V.debts[0].amt;
        if (d) closeModal();
        act(SG.payDebt);
        break;
      }
      case 'bankrupt':
        bankrupt();
        break;
      case 'assets':
        modal = 'assets';
        seen = b.dataset.v == null ? 0 : v;
        dialog();
        C.sfx('flip');
        break;
      case 'tile':
        modal = 'tile';
        seen = i;
        dialog();
        C.sfx('flip');
        break;
      case 'trade':
        openTrade();
        break;
      case 'locked':
        C.toast(tr('Bộ màu này đang có nhà nên chưa đổi được.'));
        C.sfx('deny');
        break;
      case 'to':
        tm = { to: v, give: tm.give, get: [], gf: tm.gf, wf: 0, cash: Math.max(0, tm.cash), counter: null };
        dialog();
        break;
      case 'pick-give':
      case 'pick-get': {
        const L = k === 'pick-give' ? tm.give : tm.get,
          at = L.indexOf(i);
        if (at < 0) L.push(i);
        else if (!C.again(e)) L.splice(at, 1);
        tm.counter = null;
        C.sfx('click');
        dialog();
        break;
      }
      case 'free-give':
        tm.gf = (tm.gf + 1) % (V.P[0].free.length + 1);
        tm.counter = null;
        dialog();
        break;
      case 'free-get':
        tm.wf = (tm.wf + 1) % (V.P[tm.to].free.length + 1);
        tm.counter = null;
        dialog();
        break;
      case 'clear':
        tm.give = [];
        tm.get = [];
        tm.gf = tm.wf = tm.cash = 0;
        tm.counter = null;
        dialog();
        break;
      case 'send':
        send(offerOf(tm));
        break;
      case 'counter':
        send(tm.counter);
        break;
      case 'nocounter':
        tm.counter = null;
        dialog();
        break;
      case 'accept':
      case 'refuse':
        if (!busy && G.offer) {
          closeModal();
          act(function (x) {
            return SG.answer(x, k === 'accept');
          });
        }
        break;
      case 'close':
        closeModal();
        break;
      case 'stop':
        wantEnd = true;
        b.remove();
        break;
      case 'new':
        newGame();
        break;
      case 'lobby':
        toLobby();
        break;
      case 'home':
      case 'front':
        view.home(k === 'front');
        settings(false);
        break;
      case 'city':
        pref.city = !pref.city;
        store.set('sg-city', pref.city);
        view.city(pref.city);
        camButtons();
        break;
      case 'camfollow':
        pref.cam = !pref.cam;
        store.set('sg-cam', pref.cam);
        view.setFollow(pref.cam);
        camButtons();
        break;
      case 'map':
        pref.map = pref.map === 'sepia' ? 'wood' : 'sepia';
        store.set('sg-map', pref.map);
        view.setMap(IM[pref.map]);
        camButtons();
        C.sfx('flip');
        break;
      case 'view':
        pref.view = view.kind === '3d' ? 'flat' : '3d';
        store.set('sg-view', pref.view);
        swapView(pref.view);
        C.sfx('flip');
        break;
    }
  }
  function swapView(kind) {
    ensureView(kind);
    if (V) {
      view.sync(V);
      if (mineNow()) prompt();
    }
  }
  async function bankrupt() {
    if (busy || G.phase !== 'debt') return;
    if (SG.liquid(G, 0) >= G.debts[0].amt) {
      act(SG.bankrupt);
      return;
    } // chưa được phá sản: engine nói lý do
    const tk = epoch,
      ok = await C.confirm({
        title: tr('Tuyên bố phá sản?'),
        text: tr('Bạn sẽ mất hết đất, nhà và tiền, rồi rời ván.'),
        ok: tr('Phá sản'),
        cancel: tr('Khoan đã')
      });
    if (!ok || tk !== epoch) return;
    closeModal();
    hold = true;
    await act(SG.bankrupt);
    if (epoch !== tk) return;
    if (G.phase === 'over') {
      hold = false;
      loop();
      return;
    }
    const stop = await C.confirm({
      title: tr('Bạn đã phá sản'),
      text: tr('Xem các máy đánh tiếp, hay kết thúc ván ngay?'),
      ok: tr('Kết thúc ván'),
      cancel: tr('Xem tiếp')
    });
    if (tk !== epoch) return;
    hold = false;
    wantEnd = stop;
    loop();
  }

  /* ---------- màn bắt đầu ---------- */
  function toLobby() {
    halt();
    C.setPlaying(false);
    C.lobby({
      title: 'SaiGonMonopoly',
      level: opt.level,
      onGuide: function () {
        openGuide(0);
      },
      groups: [
        {
          id: 'ch',
          label: tr('Nhân vật của bạn'),
          value: opt.ch,
          choices: SG.CHARS.map(function (c, k) {
            return { v: k, name: c.short, img: A.face(k), color2: c.a, title: c.name + ' · ' + c.tok };
          })
        },
        {
          id: 'n',
          label: tr('Số người chơi'),
          value: opt.n,
          choices: [2, 3, 4].map(function (n) {
            return { v: n, name: n + tr(' người') };
          })
        },
        {
          id: 'mode',
          label: tr('Nhịp chơi'),
          value: opt.mode,
          choices: [
            { v: 'last', name: tr('Tới Cùng'), note: tr('Tới khi còn đúng một người') },
            { v: 'fast', name: tr('Nhanh'), note: tr('Dừng ở vòng 45, ai giàu nhất thắng') },
            { v: 'classic', name: tr('Cổ Điển'), note: tr('Luật gốc, dừng ở vòng 80') }
          ]
        }
      ],
      toggles: [
        {
          id: 'speed',
          name: tr('Luật Xe Lam'),
          note: tr('Chia sẵn 2 đất, 3 viên xúc xắc'),
          help: {
            on: tr(
              'Mỗi người có sẵn 2 miếng đất khi vào ván (đã trừ tiền mua). Từ vòng 2, tung thêm một viên xúc xắc xanh: đi thêm 1–3 ô, chọn quãng đường, hoặc đi tiếp tới miếng đất trống gần nhất. Ván nhanh hơn hẳn.'
            ),
            off: tr('Không ai có đất sẵn, mỗi lượt chỉ tung 2 viên xúc xắc.')
          },
          value: opt.speed == null ? opt.mode !== 'classic' : opt.speed
        },
        {
          id: 'fest',
          name: tr('Lễ Hội'),
          note: tr('Mở hội trên đất mình, thuê ×2'),
          help: {
            on: tr(
              'Dừng ở Thảo Cầm Viên hoặc rút trúng lá Lễ Hội thì bạn chọn một miếng đất của mình để mở hội. Ai dừng ở đó phải trả tiền thuê gấp đôi, tới khi có người mở hội ở chỗ khác.'
            ),
            off: tr('Thảo Cầm Viên chỉ là ô nghỉ chân.')
          },
          value: opt.fest == null ? opt.mode !== 'classic' : opt.fest
        },
        {
          id: 'auc',
          name: tr('Đấu giá'),
          note: tr('Đất không mua thì cả bàn trả giá'),
          help: {
            on: tr(
              'Ai dừng ở đất trống mà không mua thì đem đấu giá ngay. Bắt đầu từ 100đ, người trả cao nhất được đất, nhiều khi rẻ hơn giá gốc.'
            ),
            off: tr('Không mua thì đất để đó, chờ người khác đi tới.')
          },
          value: !opt.noAuc
        },
        {
          id: 'pot',
          name: tr('Hũ Thảo Cầm Viên'),
          note: tr('Dồn tiền phạt, ai dừng thì hốt'),
          help: {
            on: tr(
              'Tiền thuế và tiền phạt của mọi người dồn vào một cái hũ. Ai dừng đúng ô Thảo Cầm Viên thì lấy hết. Ví dụ hai người vừa đóng thuế 2.000đ, bạn dừng trúng là được 4.000đ.'
            ),
            off: tr('Tiền thuế, tiền phạt nộp về ngân hàng.')
          },
          value: !!opt.pot
        },
        {
          id: 'go2',
          name: tr('Dừng đúng Bến Thành ×2'),
          note: tr('Nhận 4.000đ thay vì 2.000đ'),
          help: {
            on: tr('Dừng đúng ô Chợ Bến Thành thì nhận 4.000đ. Chỉ đi ngang qua vẫn nhận 2.000đ.'),
            off: tr('Dừng đúng hay đi ngang qua đều nhận 2.000đ.')
          },
          value: !!opt.go2
        }
      ],
      onChange: function (v, id, set) {
        if (id === 'mode') {
          set('speed', v.mode !== 'classic');
          set('fest', v.mode !== 'classic');
        }
      },
      onStart: function (v) {
        opt = {
          n: v.n,
          mode: v.mode,
          speed: v.speed,
          ch: v.ch,
          level: v.level,
          fest: v.fest,
          pot: v.pot,
          go2: v.go2,
          noAuc: !v.auc
        };
        store.set('sg-opt', opt);
        newGame();
      }
    });
  }
  function openGuide(k) {
    C.openGuide({ title: tr('Hướng dẫn SaiGonMonopoly'), pages: SGGuide(), start: k || 0 });
  }
  C.onGuide = function () {
    openGuide(0);
  };

  function bind() {
    document.addEventListener('click', click);
    // rê chuột lên thẻ nhân vật: mọi ô đất của người đó sáng lên trên bàn; lên một mảnh đất trong khay: chỉ ô đó sáng, kèm Sổ Đỏ
    ['#left', '#right'].forEach(function (s) {
      $(s).addEventListener('pointerover', function (e) {
        if (e.pointerType !== 'mouse') return;
        const b = e.target.closest('.pl'),
          x = e.target.closest('.pips [data-i]');
        shine(b ? +b.dataset.v : -1, x ? +x.dataset.i : -1);
        tip(x ? +x.dataset.i : -1, x);
      });
      $(s).addEventListener('pointerleave', function () {
        shine(-1, -1);
        tip(-1);
      });
    });
    // hộp Giao dịch: rê chuột lên thẻ đất nào thì xem Sổ Đỏ của ô đó
    $('#ov').addEventListener('pointerover', function (e) {
      const x = e.pointerType === 'mouse' ? e.target.closest('.trade .lotc[data-i]') : null;
      tip(x ? +x.dataset.i : -1, x);
    });
    document.addEventListener('input', function (e) {
      if (e.target.id !== 'tRange' || !tm) return;
      const v = +e.target.value;
      tm.cash = Math.abs(v) < 100 ? 0 : v;
      const had = tm.counter;
      tm.counter = null;
      if (had) {
        dialog();
        return;
      }
      $('#tCash').innerHTML = P.cashLine(V, tm);
      $('#tMood').innerHTML = P.mood(V, moodOf(tm), offerOf(tm));
    });
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('.lby,.gd-wrap,.cf-wrap')) return;
      if (e.key === 'Escape') settings(false);
      if (e.key === 'Escape' && modal && !must()) {
        closeModal();
        return;
      }
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        !modal &&
        !/^(BUTTON|INPUT|A)$/.test(document.activeElement.tagName)
      ) {
        // thẻ đang lật che cả bàn: chỉ được bấm nút của thẻ, không bấm xuyên xuống nút phía sau
        const b = document.querySelector($('#cardv').hidden ? '#sheet .go,#bar .go' : '#cardv .go');
        if (b) {
          e.preventDefault();
          b.click();
        }
      }
    });
    $('#bGuide').onclick = function () {
      openGuide(0);
    };
    $('#bSet').onclick = function () {
      settings($('#cam').hidden);
    };
    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('#cam,#bSet')) settings(false);
    });
    $('#bResult').onclick = function () {
      if (G && G.phase === 'over' && !busy) {
        modal = 'end';
        dialog();
      }
    };
    $('#bQuit').onclick = async function () {
      if (!G || G.phase === 'over' || (await C.confirmQuit())) C.goHome();
    };
    C.soundButton($('#bSnd'));
    C.drawer($('#bNote'));
    let rt = 0;
    addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (view) {
          view.resize();
          if (V) view.sync(V);
        }
      }, 80);
    });
  }
  // Mở thẳng index.html từ ổ đĩa: trình duyệt không cho bàn 3D dùng ảnh lấy từ file, nên lấy bản đóng gói sẵn trong .js
  function localArt() {
    if (location.protocol !== 'file:') return Promise.resolve();
    return new Promise(function (r) {
      const s = document.createElement('script');
      s.onload = r;
      s.onerror = r;
      s.src = A.ART + 'local.js';
      document.head.appendChild(s);
    }).then(function () {
      const L = window.SGLocal || {};
      return Promise.all(
        Object.keys(L).map(function (n) {
          const im = new Image();
          im.src = L[n];
          LOCAL[n] = im;
          return im.decode().catch(function () {
            delete LOCAL[n];
          });
        })
      );
    });
  }
  function start(data) {
    const has = function (n) {
      return (
        LOCAL[n] ||
        (C._keep || []).filter(function (im) {
          return im.src.indexOf('sg-' + n + '.jpg') >= 0;
        })[0]
      );
    };
    IM.sepia = has('board-sepia');
    IM.wood = has('board-wood');
    IM.desk = has('desk-wood');
    IM.cityArt = has('city-19xx');
    if (IM.wood) IM.wood.dataset.river = 'wood';
    for (let k = 0; k < 24; k++) IM.card.push(has('card' + k));
    for (let k = 0; k < 4; k++) IM.corner.push(has('corner' + k));
    for (let k = 0; k < 6; k++) {
      IM.face.push(has('char' + k));
      IM.crest.push(has('crest' + k));
    }
    bind();
    F.init();
    ensureView();
    try {
      window.claude &&
        window.claude.hot &&
        window.claude.hot.snapshot &&
        window.claude.hot.snapshot(function () {
          return { G: G };
        });
    } catch (e) {
      /* bỏ qua */
    }
    if (data && data.G && data.G.P) load(data.G);
    else toLobby();
    C.autoGuide();
  }
  function load(state) {
    G = state;
    G.ev = [];
    askAt = Math.max(250, G.round);
    V = snap();
    buildSeats();
    chips();
    C.setPlaying(G.phase !== 'over');
    render();
    loop();
  }
  window.SGUI = {
    state: function () {
      return G;
    },
    busy: function () {
      return busy;
    },
    newGame: newGame,
    view: function () {
      return view;
    },
    redraw: function () {
      V = snap();
      busy = false;
      render();
      loop();
    },
    // đổi bàn: '3d' hoặc 'flat'
    use: function (kind) {
      swapView(kind);
      return view.kind;
    },
    // tóm tắt ván để gỡ lỗi nhanh trong Console
    inspect: function () {
      return {
        phase: G.phase,
        round: G.round,
        actor: SG.actor(G),
        cur: G.cur,
        cash: G.P.map(function (X) {
          return X.out ? null : X.cash;
        }),
        debts: G.debts,
        bank: G.bank,
        still: G.still,
        offer: G.offer
      };
    },
    // nạp thẳng một thế cờ (vd: G lấy từ tests/saigon-sim.test.js) để xem tận mắt
    loadSnapshot: function (state) {
      halt();
      $('#bResult').hidden = true;
      load(JSON.parse(JSON.stringify(state)));
    },
    // số hiệu ứng, hoạt ảnh và lượt vẽ đang có
    animStats: function () {
      const i = view.info();
      return { fxCount: F.count(), tweens: i.tweens, drawCalls: i.calls, scaffoldVisible: i.scaffold };
    },
    // ảnh đã lên mặt bàn thật chưa: đo độ lệch sáng tối ở giữa bản đồ và ở tranh trên vài ô phố
    shadowAudit: function () {
      return view.shadows ? view.shadows() : null; // bàn phẳng không có đèn
    },
    textureAudit: function () {
      const all = C._keep || [],
        r = A.audit(view.skin());
      r.kind = view.kind;
      r.images = {
        total: all.length,
        loaded: all.filter(function (im) {
          return im.complete && im.naturalWidth > 0;
        }).length
      };
      return r;
    }
  };
  const imgs = ['board-sepia', 'board-wood', 'desk-wood', 'city-19xx', 'house', 'hotel', 'poster'];
  for (let k = 0; k < 24; k++) imgs.push('card' + k);
  for (let k = 0; k < 6; k++) imgs.push('char' + k, 'tok' + k, 'crest' + k);
  for (let k = 0; k < 4; k++) imgs.push('corner' + k);
  // chữ trên bàn vẽ bằng canvas nên phông phải có sẵn trước khi vẽ
  const fonts = document.fonts
    ? Promise.all(
        ['700 20px Rokkitt', '900 20px "Playfair Display"'].map(function (f) {
          return document.fonts.load(
            f,
            SG.TILES.map(function (t) {
              return t.name;
            }).join('') + SG.fmt(0)
          );
        })
      ).catch(function () {
        /* dùng phông thay thế */
      })
    : Promise.resolve();
  Promise.race([
    Promise.all([fonts, localArt()]),
    new Promise(function (r) {
      setTimeout(r, 4000);
    })
  ]).then(function () {
    C.launch(
      imgs.map(function (n) {
        return A.ART + n + '.jpg';
      }),
      start
    );
  });
})();
