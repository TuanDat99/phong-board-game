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
    under = null, // hộp nằm dưới bảng xem ô đất: { modal, seen }
    tm = null,
    seen = -1,
    lastEv = '',
    aucDone = '',
    wantEnd = false,
    cardOk = null,
    askAt = 0,
    site = -1, // bộ màu đang mời xây (-1: không mời)
    told = {}, // bộ nào đã nói là còn thiếu ô
    stood = '', // chỗ dừng đã mời rồi
    cell = true, // phiếu Khám Chí Hòa đang mở; bấm Thu gọn thì false, tới lượt sau lại mở
    builtAt = -1e9,
    lastLot = -1, // ô vừa bán nhà hay vừa thế chấp: tiền thu về bay ra từ đó
    prizeAt = null, // chỗ tờ vé số trúng thưởng vừa hiện: tiền thưởng bay ra từ đó
    way = null, // { plan, done, on }: đang làm (on) hoặc vừa làm xong theo gợi ý trả nợ
    hold = false; // đang chờ người chơi trả lời hộp hỏi: máy không được đánh tiếp
  let opt = Object.assign({ n: '4', mode: 'last', ch: '0', level: 'medium' }, store.get('sg-opt', {}));
  const pref = {
    view: store.get('sg-view', '3d'),
    map: store.get('sg-map', 'sepia'),
    cam: store.get('sg-cam', true),
    city: store.get('sg-city', true)
  };
  const IM = { card: [], corner: [], face: [], crest: [], deck: {} },
    LOCAL = {};
  const snap = function () {
    return JSON.parse(JSON.stringify(G));
  };
  const nm = function (p) {
      return SG.nm(V, p);
    },
    colr = function (p) {
      return SG.color(V, p);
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
    // ai không mang màu gốc của nhân vật thì đồng xu tráng men lại theo màu mới
    A.wear(
      G.P.map(function (P, p) {
        return { ch: P.ch, hex: SG.color(G, p) };
      }),
      IM.crest
    );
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
            SG.color(G, p) +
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
  // chỉ ghi lại phần tử khi nội dung của nó thật sự đổi
  const put = function (e, html) {
    if (e._h === html) return false;
    e._h = html;
    e.innerHTML = html;
    return true;
  };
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
      put(
        w.querySelector('.net'),
        '<b title="' +
          tr('Tổng tài sản: tiền mặt, giá đất và nhà đã xây') +
          '">' +
          tr('TS') +
          ' ' +
          fmt(X.out ? 0 : SG.worth(V, p)) +
          '</b><span>' +
          lots.length +
          tr(' lô', lots.length === 1 ? 'lot' : 'lots') +
          '</span>' +
          (built ? '<span>' + A.icon('house') + built + '</span>' : '')
      );
      const grp = SG.SETS.concat([
        [5, 15, 25, 35],
        [12, 28]
      ])
        .map(function (S) {
          const own = S.filter(function (i) {
            return lots.indexOf(i) >= 0;
          });
          return own.length
            ? '<span class="grp' +
                (own.length === S.length ? ' set' : '') +
                '">' +
                own
                  .map(function (i) {
                    const t = T[i],
                      h = V.h[i],
                      mt = V.mort[i],
                      fs = V.fest === i;
                    const top =
                      h === 5
                        ? '<b class="hm" aria-hidden="true"></b>'
                        : h
                          ? '<b class="hp" aria-hidden="true">' + '<u></u>'.repeat(h) + '</b>'
                          : '';
                    const ic =
                      t.k === 'rr'
                        ? '<b class="di" aria-hidden="true">' + A.icon('train') + '</b>'
                        : t.k === 'ut'
                          ? '<b class="di" aria-hidden="true">' + A.icon(i === 12 ? 'bulb' : 'mail') + '</b>'
                          : '';
                    return (
                      '<i data-i="' +
                      i +
                      '" style="--g:' +
                      P.gcolor(i) +
                      '" class="ddm k-' +
                      t.k +
                      (mt ? ' mt' : '') +
                      (h === 5 ? ' htl-m' : h ? ' hs-m' : '') +
                      (fs ? ' fs-m' : '') +
                      '">' +
                      top +
                      ic +
                      (mt ? '<b class="dlk" aria-hidden="true"></b>' : '') +
                      '</i>'
                    );
                  })
                  .join('') +
                '</span>'
            : '';
        })
        .join('');
      put(
        w.querySelector('.pips'),
        '<em class="pips-h"><b class="seal" aria-hidden="true"></b><span>' +
          tr('Sổ đỏ') +
          '</span>' +
          (lots.length ? '<small>' + tr('rê xem') + '</small>' : '<small class="empty">' + tr('Chưa có') + '</small>') +
          '</em><span class="pips-row">' +
          (grp || '<em class="pips-none" aria-hidden="true"><b></b><b></b><b></b></em>') +
          '</span>'
      );
      put(
        w.querySelector('.tags'),
        (X.out ? '<b class="bad">' + tr('Phá sản') + '</b>' : '') +
          (X.jail ? '<b class="jl">' + C.icon('lock') + tr('Tạm giam') + ' ' + X.jail + '/3</b>' : '') +
          (X.free.length
            ? '<b class="fr" title="' + tr('Giấy bảo lãnh') + '">' + C.icon('shield') + X.free.length + '</b>'
            : '')
      );
    });
    $('#round').textContent = tr('Vòng ') + (V.cap ? Math.min(V.round, V.cap) : V.round);
    put($('#bank'), P.bank(V));
    const lg = $('#log'),
      lines = V.log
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
    if (put(lg, lines)) lg.scrollTop = lg.scrollHeight;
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
  // chỗ của sổ đỏ ô i trong khay trên thẻ nhân vật; khay chưa có sổ đó thì lấy giữa khay
  const trayAt = function (p, i) {
    const t = pl(p).querySelector('.pips');
    return mid(t.querySelector('[data-i="' + i + '"]') || t);
  };
  // chỗ đứng thật của người p khi tới ô i, đã xếp so le với những người đang đứng ở đó
  const standAt = function (p, i) {
    const same = V.P.map(function (x, q) {
      return q === p || (!x.out && !x.jail && x.pos === i) ? q : -1;
    }).filter(function (q) {
      return q >= 0;
    });
    return A.stand(i, same.indexOf(p), same.length, false);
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
          transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.2) rotate(8deg)',
          opacity: 0.75
        }
      ],
      { duration: 560, easing: 'cubic-bezier(.4,0,.3,1)' }
    );
    setTimeout(function () {
      e.remove();
    }, 540);
    return pause(380);
  }
  // giấy bảo lãnh vừa rút: bay về dấu khiên trên thẻ người giữ, dấu khiên nảy sáng lên
  function flyPass(from, p) {
    const e = pl(p).querySelector('.fr');
    if (!e || !from || C.fx.calm()) return Promise.resolve();
    const b = mid(e),
      m = document.createElement('i'),
      go = 'translate(calc(-50% + ' + (b.x - from.x) + 'px),calc(-50% + ' + (b.y - from.y) + 'px)) scale(.22)';
    m.className = 'dmini pass';
    m.style.left = from.x + 'px';
    m.style.top = from.y + 'px';
    m.innerHTML = C.icon('shield') + '<b>' + tr('Giấy bảo lãnh') + '</b>';
    document.body.appendChild(m);
    C.sfx('deal');
    m.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 0 },
        { transform: 'translate(-50%,-60%) scale(1.5)', opacity: 1, offset: 0.25 },
        { transform: go, opacity: 0.8 }
      ],
      { duration: 620, easing: 'cubic-bezier(.4,0,.3,1)' }
    );
    e.animate(
      [
        { transform: 'none', boxShadow: '0 0 0 0 rgba(255,206,92,0)' },
        { transform: 'scale(1.5)', boxShadow: '0 0 0 3px #f2c651,0 0 14px 6px rgba(255,206,92,.9)', offset: 0.35 },
        { transform: 'none', boxShadow: '0 0 0 0 rgba(255,206,92,0)' }
      ],
      { duration: 700, delay: 540, easing: 'ease-out' }
    );
    setTimeout(function () {
      m.remove();
    }, 600);
    return pause(620);
  }
  // mảnh sổ đỏ mới nảy sáng lên trong khay, sau khi chờ tấm sổ lớn bay tới nơi
  function popDeed(p, i, wait) {
    const e = pl(p).querySelector('.pips [data-i="' + i + '"]');
    if (!e || C.fx.calm()) return;
    e.animate(
      [
        { transform: 'translateY(-10px) scale(.35)', opacity: 0 },
        {
          transform: 'translateY(-3px) scale(1.3)',
          opacity: 1,
          boxShadow: '0 0 0 2px #f2c651,0 0 12px 4px rgba(255,206,92,.9)',
          offset: 0.55
        },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 380, delay: wait, easing: 'cubic-bezier(.22,.8,.36,1)', fill: 'backwards' }
    );
  }
  // biên lai hiện ngay trên ô thuế rồi đóng dấu: giấy dó mộc đỏ (Môn Bài), phiếu nhung đỏ viền vàng (Xa Xỉ Phẩm)
  // tiền thuê nặng, hoặc trúng ô đang mở hội: phiếu ở giữa cạnh trên nói rõ ai trả ai, ô nào, vì sao nhiều vậy.
  // Tự tắt, không chặn bấm (mẫu: docs/SAIGON-POPUPS-POLISH-PLAN.md)
  const HEAVY = 2000;
  function bill(e) {
    document.querySelectorAll('.bill').forEach(function (b) {
      b.remove();
    });
    if (fast || (e.amt < HEAVY && V.fest !== e.i)) return;
    const b = document.createElement('div');
    b.className = 'bill' + (!e.p ? ' out' : !e.to ? ' in' : ''); // bạn trả: đỏ son; bạn thu: xanh ngọc; máy trả máy: màu mực
    b.setAttribute('aria-hidden', 'true'); // dòng chữ dưới thanh nút đã đọc cùng nội dung
    b.style.setProperty('--g', P.gcolor(e.i));
    b.innerHTML =
      '<span class="who">' +
      P.face(V, e.p) +
      C.icon('next') +
      P.face(V, e.to) +
      '</span><span class="what"><b>' +
      T[e.i].name +
      '</b>' +
      (e.note ? '<small' + (V.fest === e.i ? ' class="hot"' : '') + '>' + e.note + '</small>' : '') +
      '</span><strong>' +
      (!e.p ? '−' : !e.to ? '+' : '') +
      fmt(e.amt) +
      '</strong>';
    $('#table').appendChild(b);
    if (!C.fx.calm())
      b.animate(
        [
          { translate: '0 -24px', opacity: 0 },
          { translate: '0 0', opacity: 1, offset: 0.09 },
          { translate: '0 0', opacity: 1, offset: 0.9 },
          { translate: '0 -12px', opacity: 0 }
        ],
        { duration: 2000, easing: 'ease-out' }
      );
    setTimeout(function () {
      b.remove();
    }, 1990);
  }
  function receipt(i, amt) {
    const lux = i === 38,
      at = view.spot(i),
      e = document.createElement('div');
    view.glow(i, lux ? '#d6b23e' : '#a92822', 520);
    if (lux) F.halo(at, true);
    C.sfx('seal');
    if (C.fx.calm()) return;
    e.className = 'taxslip' + (lux ? ' lux' : '');
    e.innerHTML = '<b>' + fmt(amt) + '</b><i>' + (lux ? tr('XA XỈ PHẨM') : tr('MÔN BÀI · ĐÃ THU')) + '</i>';
    e.style.left = Math.max(90, Math.min(innerWidth - 90, at.x)) + 'px';
    e.style.top = Math.max(150, at.y - 62) + 'px';
    document.body.appendChild(e);
    e.animate(
      [
        { transform: 'translate(-50%,-80%) scale(.7)', opacity: 0 },
        { transform: 'translate(-50%,-100%)', opacity: 1, offset: 0.14 },
        { transform: 'translate(-50%,-100%)', opacity: 1, offset: 0.82 },
        { transform: 'translate(-50%,-118%)', opacity: 0 }
      ],
      { duration: 950, easing: 'ease-out' }
    );
    e.lastChild.animate(
      [
        { scale: 2.2, opacity: 0 },
        { scale: 1, opacity: 1 }
      ],
      { duration: 240, delay: 150, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'backwards' }
    );
    setTimeout(function () {
      e.remove();
    }, 930);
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
  // năm chữ số cuối của dãy seri trên tờ vé số: xáo trộn sẵn lúc lá còn úp, lật xong thì gọi hàm trả về để quay
  // như lồng cầu rồi chốt từng số từ trái sang phải
  function draw5(e) {
    if (!e || C.fx.calm())
      return function () {
        /* không quay: số đứng yên */
      };
    const full = e.textContent,
      put5 = function (n) {
        let s = full.slice(0, full.length - 5 + n);
        while (s.length < full.length) s += Math.floor(Math.random() * 10);
        e.textContent = s;
      };
    put5(0);
    return function () {
      const t0 = performance.now();
      let done = 0;
      const step = function (now) {
        if (!e.isConnected) return;
        const n = Math.max(done, Math.min(5, Math.floor((now - t0) / 64)));
        if (n > done) C.sfx('click');
        done = n;
        put5(n);
        if (n < 5) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
  }
  // vé trúng thưởng: quầng nắng sau tờ vé; giải đặc biệt thì tia nắng xoay và đóng thêm dấu vàng
  function glory(w, top) {
    const ray = document.createElement('i'),
      seal = document.createElement('b');
    ray.className = 'cv-ray' + (top ? ' big' : '');
    w.firstChild.prepend(ray);
    if (top) {
      seal.className = 'cv-jack';
      seal.textContent = tr('TRÚNG ĐỘC ĐẮC!');
      w.querySelector('.cv-f').appendChild(seal);
    }
    if (C.fx.calm()) return;
    ray.animate(
      [
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1 }
      ],
      { duration: 460, easing: 'ease-out' }
    );
    if (top)
      seal.animate(
        [
          { scale: 2.6, opacity: 0 },
          { scale: 0.92, opacity: 1, offset: 0.7 },
          { scale: 1, opacity: 1 }
        ],
        { duration: 300, delay: 340, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'backwards' }
      );
  }
  async function showCard(e, tk) {
    const c = SG.CARDS[e.id],
      w = $('#cardv'),
      mine = e.p === 0 && !V.P[0].out,
      r = view.deck(c.d),
      // vé số: 0 không trúng, 1 lộc nhỏ, 2 giải đặc biệt
      luck = c.d !== 'x' || !/^(get|from)$/.test(c.e[0]) ? 0 : c.e[0] === 'get' && c.e[1] >= 2000 ? 2 : 1;
    prizeAt = null;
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
    w.className = mine ? 'mine' : ''; // lá của bạn: nền tối nhẹ, bấm đâu cũng đóng
    const okay = w.querySelector('[data-do="cardok"]');
    if (okay) okay.style.visibility = 'hidden'; // lá còn đang lật thì chưa mời bấm: bấm sớm sẽ rơi mất
    w.hidden = false;
    C.sfx('deal');
    const spin = draw5(w.querySelector('.ser'));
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
    spin();
    if (luck) glory(w, luck === 2);
    if ((luck && c.e[0] === 'get') || c.e[0] === 'free') prizeAt = at;
    if (luck === 2) {
      C.sfx('bell');
      F.firework(at, 3, 16); // ít tia hơn thường ngày để còn chỗ cho giấy đỏ, hoa mai và tiền
      F.confettiRed(at, 14);
      F.rain('cash', 18);
      F.rain('mai', 16);
    } else if (c.fx === 'horn') C.sfx('horn');
    else if (c.fx === 'seal') C.sfx('seal');
    else if (c.fx === 'whistle') C.sfx('whistle');
    else if (c.fx === 'firework') F.firework(at, 2);
    if (luck === 1) F.rain('mai', 12);
    await new Promise(function (res) {
      cardOk = res;
      if (okay) {
        okay.style.visibility = '';
        okay.focus({ preventScroll: true });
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
        await flyDeed(bankAt(), trayAt(p, e.i), e.i);
        if (!live()) return;
        sync();
        popDeed(p, e.i, 140);
        break;
      case 'turn':
        V.cur = p;
        V.phase = 'roll';
        V.dice = null;
        plate();
        view.clearDice();
        note = '';
        cell = true;
        sync();
        if (p === 0) {
          C.sfx('note', 4);
          // tới lượt bạn: một vệt nắng đồng quét ngang thẻ đúng một lần
          if (!C.fx.calm())
            pl(0).animate(
              [
                { backgroundPosition: '140% 0', opacity: 1 },
                { backgroundPosition: '-40% 0', opacity: 1 }
              ],
              { duration: 650, easing: 'ease-in-out', pseudoElement: '::after' }
            );
        }
        await rest(p ? 160 : 260);
        break;
      case 'round':
        V.round = e.n;
        hud();
        if (e.n === V.cap) await C.fx.banner(A.icon('dice'), tr('Vòng cuối cùng!'), '#a92822', 1500);
        else if (V.cap && e.n === V.cap - 4) C.toast(tr('Còn 5 vòng nữa là chấm điểm.'), 3000);
        else if (e.n === SG.DRY + 1 && SG.dry(V))
          C.toast(tr('Từ vòng này, qua Chợ Bến Thành không còn nhận tiền.'), 4200);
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
        if (!p) stood = ''; // đi rồi mới về lại ô cũ (lá Cơ Hội) thì vẫn được mời xây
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
          end: standAt(p, e.to),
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
      case 'land': {
        F.dust(view.tokenSpot(p, true), 4);
        // giẫm trúng đất người khác hoặc ô thuế: ô loé đỏ, khựng một nhịp rồi mới tính tiền
        const o = V.owner[e.i];
        if (T[e.i].k === 'tax' || (o >= 0 && o !== p && !V.mort[e.i])) {
          view.glow(e.i, '#b83226', 420);
          if (!C.fx.calm()) await pause(120);
        }
        if (e.i === 20) view.cornerAct(20, 'zoo');
        break;
      }
      case 'cash': {
        const why = e.why,
          // tiền bay ra từ đúng chỗ sinh ra nó: Chợ Bến Thành, cái hũ, tờ vé số; còn lại từ ngân hàng giữa bàn
          from = why === 'go' ? view.spot(0) : why === 'pot' ? view.spot(20) : why === 'card' ? prizeAt : null;
        prizeAt = null;
        if (why === 'go') {
          say(nm(p) + tr(' nhận tiền qua Chợ Bến Thành.'));
          view.glow(0, '#f2c651', 520);
          view.cornerAct(0, 'go');
          F.halo(from);
        }
        if (why === 'sell' || why === 'mort') {
          X.cash += e.amt;
          F.cash(lastLot < 0 ? bankAt() : view.spot(lastLot), cardAt(p), e.amt);
          F.label(cardAt(p), '+' + fmt(e.amt), 'up');
          if (why === 'sell') emote(p, '😅', false);
          C.sfx('gain');
          hud();
          await rest(160);
          break;
        }
        if (why === 'pot') {
          view.cornerAct(20, 'pot');
          V.pot = 0;
          F.rain('cash', 20);
        }
        gain(p, e.amt, from);
        if (p && e.amt >= 1000 && why !== 'go') talk(p, pick(SG.TALK.lucky));
        if (why === 'pot') view.sync(V);
        await rest(p ? 520 : 650);
        break;
      }
      case 'rent':
        say(nm(p) + tr(' trả thuê ') + T[e.i].name + ': ' + fmt(e.amt) + (e.note ? ' (' + e.note + ')' : ''));
        view.glow(e.i, colr(e.to));
        bill(e);
        if (V.fest === e.i) {
          // trúng ô đang mở hội: báo rõ vì sao tiền thuê gấp đôi, trước khi tiền bay đi
          view.festHit();
          F.halo(view.spot(e.i), true);
          F.label(view.spot(e.i), tr('Lễ Hội ×2!'), 'fest');
          await rest(420);
          if (!live()) return;
        }
        talk(e.to, SG.CHARS[V.P[e.to].ch].rent);
        if (e.amt >= 2500) C.fx.nope(pl(p)); // tiền thuê nặng: thẻ người trả giật mình
        await rest(350);
        break;
      case 'pay': {
        const pot = e.to < 0 && V.rule.pot && /^(tax|card|jail)$/.test(e.why);
        if (e.why !== 'rent') say(nm(p) + tr(' trả ') + fmt(e.amt) + tr(' cho ') + nm(e.to));
        if (e.why === 'tax') receipt(X.pos, e.amt);
        lose(p, e.amt, e.to >= 0 ? cardAt(e.to) : pot ? view.spot(20) : bankAt());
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
        } else if (pot) {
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
        await rest(p ? 500 : 380); // bạn: kịp thấy mình vừa mất gì rồi bảng Nhà đất mới mở
        break;
      case 'card':
        await showCard(e, tk);
        if (!live()) return;
        if (SG.CARDS[e.id].e[0] === 'free') {
          X.free.push(SG.CARDS[e.id].d);
          hud();
          if (!p) C.toast(tr('Đã cất Giấy bảo lãnh, dùng khi vào Khám Chí Hòa.'), 3200);
          await flyPass(prizeAt, p);
          prizeAt = null;
          if (!live()) return;
        }
        break;
      case 'jail': {
        say(nm(p) + tr(' vào Khám Chí Hòa!'));
        view.follow('jail');
        if (e.from === 30) view.cornerAct(30, 'bust');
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
        view.cornerAct(10, 'lock');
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
        sync(); // người cuối cùng ra thì bàn tự kéo song sắt lên
        view.cornerAct(10, 'free');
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
        F.cash(cardAt(p), view.spot(e.i), e.amt);
        if (Math.random() < 0.7) talk(p, SG.CHARS[X.ch].buy);
        popDeed(p, e.i, 400);
        await flyDeed(view.spot(e.i), trayAt(p, e.i), e.i);
        await rest(200);
        break;
      }
      case 'set': {
        const S = SG.SETS[e.g],
          mini = pl(p).querySelector('.pips [data-i="' + S[0] + '"]');
        say(nm(p) + tr(' có đủ bộ ') + SG.GROUPS[e.g].name + '!');
        F.firework(view.spot(S[0]), 2);
        party(p);
        // sóng vàng chạy qua từng ô của bộ, cả bộ trong khay sổ đỏ cũng sáng lên
        view.setWave(S, '#f2c651');
        S.forEach(function (i, n) {
          F.joy(view.spot(i), 6, n * 110);
        });
        if (mini && !C.fx.calm())
          mini.parentNode.animate(
            [
              { scale: 1 },
              { scale: 1.14, boxShadow: '0 0 0 2.5px #ffd75e,0 0 16px 6px rgba(255,206,92,.95)', offset: 0.4 },
              { scale: 1 }
            ],
            { duration: 720, easing: 'ease-in-out' }
          );
        await C.fx.banner(C.icon('star'), nm(p) + tr(': đủ bộ ') + SG.GROUPS[e.g].name + '!', SG.GROUPS[e.g].a, 1500);
        break;
      }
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
      case 'won': {
        aucDone = nm(p) + tr(' thắng với giá ') + fmt(e.amt);
        sheet();
        C.sfx('seal');
        const sold = $('#sheet .sold');
        if (sold && !C.fx.calm()) {
          sold.animate(
            [
              { scale: 1.6, opacity: 0.2 },
              { scale: 1, opacity: 1 }
            ],
            { duration: 260, easing: 'cubic-bezier(.2,1.15,.4,1)' }
          );
          F.joy(mid(sold), 12);
        }
        await rest(950);
        if (!live()) return;
        V.auc = null;
        V.phase = 'end';
        aucDone = '';
        sheet();
        break;
      }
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
        F.cash(cardAt(p), at, e.amt);
        F.site(at, e.h, quick);
        await view.raise(e.i, e.h, quick);
        if (!live()) return;
        F.label({ x: at.x, y: at.y - 18 }, '−' + fmt(e.amt), 'down');
        F.confettiRed(at, big ? 14 : 6); // xác pháo mừng cất nóc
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
        const big = e.from === 5;
        lastLot = e.i;
        await wreck(e.i, e.from, e.h);
        if (!live()) return;
        V.h[e.i] = e.h;
        V.bank.house -= e.h;
        sync();
        if (big && e.h) view.split(e.i, e.h); // biệt thự đổi ngược thành nhà phố: các căn bật ra
        await rest(120);
        break;
      }
      case 'mort':
        V.mort[e.i] = true;
        lastLot = e.i;
        if (V.fest === e.i) V.fest = -1;
        say(nm(p) + tr(' thế chấp ') + T[e.i].name);
        C.sfx('seal');
        sync();
        view.stamp(e.i);
        F.dust(view.spot(e.i), 8, true, 180);
        await rest(200);
        break;
      case 'redeem':
        V.mort[e.i] = false;
        X.cash -= e.amt;
        say(nm(p) + tr(' chuộc ') + T[e.i].name);
        C.sfx('unlock');
        F.label(view.spot(e.i), '−' + fmt(e.amt), 'down');
        F.cash(cardAt(p), view.spot(e.i), e.amt);
        sync();
        view.glow(e.i, '#1b6b3f', 520);
        F.halo(view.spot(e.i));
        await rest(280);
        break;
      case 'fest': {
        const old = V.fest;
        say(tr('Lễ Hội ở ') + T[e.i].name + tr(': tiền thuê ×2'));
        if (old >= 0 && old !== e.i) {
          // hội dời chỗ: tắt ở ô cũ, vệt sao bay sang ô mới rồi cổng mới bật lên
          V.fest = -1;
          sync();
          await F.comet(view.spot(old), view.spot(e.i));
          if (!live()) return;
        }
        V.fest = e.i;
        sync();
        view.festPop();
        F.firework(view.spot(e.i), 3, 18);
        F.blossom(view.spot(e.i), 10);
        F.confettiRed(view.spot(e.i), 8);
        party(p);
        await C.fx.banner(A.icon('lamp'), tr('Lễ Hội ') + T[e.i].name + ' ×2', '#b83226', 1700);
        break;
      }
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
            await flyDeed(trayAt(m[1], i), trayAt(m[2], i), i);
            if (!live()) return;
          }
        for (let k = 0; k < o.give.free; k++) b.free.push(a.free.pop());
        for (let k = 0; k < o.get.free; k++) a.free.push(b.free.pop());
        sync();
        o.give.lots.concat(o.get.lots).forEach(function (i) {
          popDeed(V.owner[i], i, 140);
        });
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
        const homes = e.lots.filter(function (i) {
          return V.h[i];
        });
        say(nm(p) + tr(' phá sản!'));
        C.sfx('out');
        alarm();
        emote(p, '💸', false);
        talk(p, pick(SG.TALK.broke));
        X.out = true;
        hud();
        const seal = pl(p).querySelector('.tags .bad'),
          sign = C.fx.banner(C.icon('close'), nm(p) + tr(' phá sản'), '#4a3420', 1700);
        if (seal && !C.fx.calm())
          seal.animate(
            [
              { scale: 2.4, rotate: '-24deg', opacity: 0 },
              { scale: 1, rotate: '-11deg', opacity: 1 }
            ],
            { duration: 280, easing: 'cubic-bezier(.2,1.15,.4,1)' }
          );
        // cơ nghiệp sụp đổ: quân cờ ngã xuống, nhà cửa sập nối nhau. Nhà trả về ngân hàng nửa giá như engine
        await Promise.all(
          homes
            .map(async function (i, n) {
              await pause(n * 70);
              if (!live()) return;
              X.cash += (V.h[i] * T[i].build) / 2;
              await wreck(i, V.h[i], 0, homes.length > 2);
            })
            .concat(view.vanish(p))
        );
        if (!live()) return;
        homes.forEach(function (i) {
          V.h[i] = 0;
        });
        sync();
        await sign;
        if (!live()) return;
        e.lots.forEach(function (i) {
          V.owner[i] = e.to;
          if (e.to < 0) V.mort[i] = false;
          if (e.to < 0 && V.fest === i) V.fest = -1;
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
  // dỡ nhà ở ô i từ `was` căn (5 là biệt thự) xuống còn `left`: tôn hoặc ngói văng ra, nhà lún xuống. few: đang sập nhiều nơi một lúc
  function wreck(i, was, left, few) {
    const big = was === 5,
      jobs = [];
    F.demolish(view.lotSpot(i, null), big, few);
    C.sfx('place');
    if (big) V.bank.hotel++;
    else V.bank.house += was;
    for (let k = was; k > (big ? 4 : left); k--) jobs.push(view.lower(i, k));
    return Promise.all(jobs);
  }
  async function run() {
    const tk = epoch;
    busy = true;
    if (way && !way.on) way = null; // ván vừa đổi vì việc khác: gợi ý cũ hết đúng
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
    invite();
  }
  // bảng kiểu Sài Gòn: rê lên nấc nào thì sổ sách tính tới nấc đó, rời ra (0) thì về nấc kế tiếp
  const upLedger = function (n) {
    const e = $('#sheet .up .ledger'),
      i = V && V.P[0].pos;
    if (e && !busy && G.rule.spot) e.innerHTML = P.upLedger(V, i, n || +e.dataset.v);
  };
  // bảng xây nhà: rê lên lô nào thì sổ sách nói về lô đó, rời ra (-1) thì về lại lô của nút Xây nhà
  const ledger = function (i) {
    const e = $('#sheet .ledger');
    if (!e || site < 0 || G.rule.spot) return;
    e.innerHTML = P.ledger(V, i < 0 ? +e.dataset.i : i);
  };
  const noSite = function () {
    if (site >= 0) view.mark(null);
    site = -1;
  };
  // mời xây nhà: chỉ khi quân bạn vừa dừng trên đất của mình (cả lúc vừa mua xong), mỗi lần dừng hỏi một lần.
  // Luật gốc: không đứng đó thì vẫn xây được bằng nút Xây nhà, game không tự hỏi
  function invite() {
    const can = SG.sites(G, 0),
      i = G.P[0].pos,
      at = G.round + ':' + i,
      here = T[i].k === 'st' && G.owner[i] === 0 ? T[i].g : -1;
    if (can.indexOf(site) < 0) site = -1;
    if (site < 0 && !modal && here >= 0 && at !== stood && (G.phase === 'end' || G.dbl)) {
      if (can.indexOf(here) >= 0) site = here;
      else if (!SG.hasSet(G, 0, here) && !told[here] && (!G.rule.spot || G.h[i] === 4)) {
        // chưa đủ bộ để xây (hay để lên biệt thự): nói một lần cho mỗi bộ là còn thiếu ô nào
        told[here] = true;
        C.toast(SG.whyNotBuild(G, 0, i), 4200);
      }
      stood = at;
    }
    if (site >= 0) {
      view.mark(
        SG.SETS[site].filter(function (i) {
          return !SG.whyNotBuild(G, 0, i);
        })
      );
    }
    sheet();
    bar();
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
  // tới lượt bạn mà bạn đang bị giam: phải chọn cách ra khám trước khi tung
  const inCell = function () {
    return mineNow() && !G.offer && G.phase === 'roll' && V.P[0].jail > 0;
  };
  function sheet() {
    const e = $('#sheet');
    let h = '';
    if (V && V.auc) h = P.auction(V, { busy: busy || G.phase !== 'auction' || SG.actor(G) !== 0, done: aucDone });
    else if (mineNow() && !G.offer)
      h = { buy: P.buy, bus: P.bus, any: P.any, fest: P.fest, mort: P.mort }[G.phase]
        ? { buy: P.buy, bus: P.bus, any: P.any, fest: P.fest, mort: P.mort }[G.phase](V)
        : '';
    // đang xây dở thì bảng đứng yên chờ, không biến mất rồi hiện lại
    if (!h && site >= 0 && G.cur === 0 && !G.offer && /^(roll|end)$/.test(G.phase))
      h = G.rule.spot ? P.up(V, V.P[0].pos) : P.site(V, site, SG.sites(V, 0));
    const locked = !h && cell && inCell();
    if (locked) h = P.jail(V);
    if (e._h === h) return;
    const kind = V && V.auc ? 'auction' : !h ? '' : locked ? 'jail' : site >= 0 ? 'site' : G.phase,
      same = !!kind && e.dataset.k === kind,
      old = same ? e.querySelector('.abid b') : null,
      was = old && old.textContent;
    e._h = h;
    e.innerHTML = h;
    e.dataset.k = kind;
    if (!same) return;
    // vẫn bảng đó, chỉ đổi số: đứng yên, không trượt vào lại từ đầu; giá vừa lên thì con số nảy một cái
    e.firstChild.classList.add('stay');
    const now = e.querySelector('.abid b');
    if (was && now && now.textContent !== was && !C.fx.calm())
      now.animate([{ scale: 1.24 }, { scale: 1 }], { duration: 220, easing: 'cubic-bezier(.22,.8,.36,1)' });
  }
  function bar() {
    const e = $('#bar');
    let h;
    const B = P.btn,
      tools = function () {
        return (
          (site < 0 && SG.sites(V, 0).length ? B('site', tr('Xây nhà'), { cls: 'line hot', img: 'house1' }) : '') +
          B('assets', tr('Nhà đất'), {
            cls: 'line' + (SG.bestRedeem(V, 0) ? ' tip' : ''),
            ic: 'house',
            title: SG.bestRedeem(V, 0) ? tr('Có đất nên chuộc') : ''
          }) +
          B('trade', tr('Giao dịch'), { cls: 'line', ic: 'swap' })
        );
      };
    if (!G || G.phase === 'over') h = G && !busy ? B('new', tr('Ván mới'), { cls: 'go' }) : '';
    else if (mineNow() && !G.offer) {
      const X = V.P[0];
      // ba cách ra khám nằm trên phiếu giữa bàn; thu gọn phiếu hoặc đang mở bảng xây thì có nút mở lại
      if (inCell()) h = (cell && site < 0 ? '' : B('jail', T[10].name, { cls: 'gold', ic: 'lock' })) + tools();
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
    e.classList.toggle('hush', site >= 0); // bảng xây đang mở: nút Xong lượt thôi nhấp nháy tranh mắt
  }
  // thanh tiền trả nợ chạy tiếp từ mức cũ; vừa đủ tiền thì nút Trả nợ nảy lên mời bấm
  function fillDebt(e, from) {
    const to = +e.dataset.r,
      full = to === 1 && from < 1;
    if (full) C.sfx('note', 5);
    if (to === from || C.fx.calm()) return;
    e.querySelector('i').animate(
      [
        { transform: 'scaleX(' + from + ')', backgroundColor: P.tone(from) },
        { transform: 'scaleX(' + to + ')', backgroundColor: P.tone(to) }
      ],
      { duration: 320, easing: 'cubic-bezier(.22,.8,.36,1)' }
    );
    if (full)
      $('#ov [data-do="paydebt"]').animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], {
        duration: 320,
        delay: 180,
        easing: 'ease-in-out'
      });
  }
  // làm theo gợi ý trả nợ: từng bước một cho kịp nhìn. Đủ tiền thì dừng, bạn tự bấm Trả nợ
  async function follow() {
    if (way || !mineNow() || G.phase !== 'debt') return;
    const tk = epoch,
      plan = SG.rescuePlan(G, 0, G.debts[0].amt);
    if (!plan.steps.length) return;
    way = { plan: plan, done: 0, on: true };
    dialog();
    for (const s of plan.steps) {
      const c = document.querySelectorAll('#ov .adv-s')[way.done++];
      c.className = 'adv-s did';
      c.firstChild.textContent = '✓';
      c.scrollIntoView({ block: 'nearest' });
      const r = await act(function (x) {
        return SG[s.act](x, 0, s.i);
      });
      if (tk !== epoch) return;
      if (!r || !r.ok) break;
      if (!C.fx.calm() && way.done < plan.steps.length) await pause(plan.steps.length > 5 ? 100 : 260);
      if (tk !== epoch) return;
    }
    way.on = false;
    dialog();
  }
  function dialog() {
    const e = $('#ov'),
      was = e.querySelector('.scr'),
      top = was ? was.scrollTop : 0,
      open = e.hidden ? '' : e.dataset.k;
    let h = '';
    if (modal === 'offer') {
      if (G.offer) h = P.offer(V);
      else modal = '';
    }
    if (modal === 'assets')
      h = P.assets(V, seen, { debt: seen === 0 && mineNow() && G.phase === 'debt' ? V.debts[0] : null, way: way });
    else if (modal === 'tile') h = P.tile(V, seen);
    else if (modal === 'trade') h = P.trade(V, tm, offerOf(tm), moodOf(tm));
    else if (modal === 'end') h = P.end(V);
    const key = h && modal + (/^(assets|tile)$/.test(modal) ? seen : ''),
      same = !!h && open === key,
      debt = same ? e.querySelector('.debt-bar') : null;
    if (same && modal === 'assets' && e._h === h) return; // y như cũ: để yên cho hoạt ảnh trong bảng chạy hết
    tip(-1);
    shine(-1, -1);
    e._h = h;
    e.innerHTML = h;
    e.hidden = !h;
    e.dataset.k = key;
    if (!same) return;
    e.firstChild.classList.add('stay'); // vẫn hộp đó: không trượt vào lại từ đầu
    const now = e.querySelector('.scr'),
      bar2 = e.querySelector('.debt-bar');
    if (now) now.scrollTop = top;
    if (debt && bar2) fillDebt(bar2, +debt.dataset.r);
  }
  // đóng hộp. Bảng xem ô đất mở chồng lên hộp khác thì đóng lại là về đúng hộp cũ;
  // còn đề nghị chưa trả lời thì hộp hỏi phải hiện lại, nếu không ván đứng chờ mãi
  const closeModal = function (done) {
    const back = modal === 'tile' ? under : null;
    under = null;
    if (back && !done) {
      modal = back.modal;
      seen = back.seen;
    } else {
      modal = !done && G && G.offer && mineNow() ? 'offer' : '';
      tm = null;
    }
    dialog();
  };
  // mở bảng xem ô i, nhớ hộp đang mở bên dưới
  const peek = function (i) {
    if (modal && modal !== 'tile') under = { modal: modal, seen: seen };
    modal = 'tile';
    seen = i;
    dialog();
    C.sfx('flip');
  };
  // hộp phải trả lời: bấm ra ngoài hay bấm Escape không đóng được
  const must = function () {
    return (
      modal === 'offer' ||
      (way && way.on) ||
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
      closeModal(true);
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
      view.mood(p, true);
      pause(800).then(function () {
        if (tk === epoch) view.mood(p, true);
      });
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
    tm = prizeAt = way = null;
    lastLot = -1;
    if (cardOk) cardOk();
    F.clear();
    document.querySelectorAll('.plw').forEach(function (w) {
      calmFace(w);
      clearTimeout(w.querySelector('.bub')._t);
      w.querySelector('.bub').hidden = true;
    });
    site = -1;
    told = {};
    stood = '';
    cell = true;
    if (view) view.stop();
    document.querySelectorAll('.dmini,.taxslip,.bill').forEach(function (e) {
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
          spot: opt.spot,
          ch: +opt.ch,
          col: opt.color,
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
        deck: IM.deck,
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
    view.onSlow = function () {
      C.toast(tr('Máy vẽ bàn 3D hơi chậm. Bàn phẳng trong Cài đặt sẽ mượt hơn.'), 4500);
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
      row('map', 'pic', tr('Lòng bàn gỗ khắc'), pref.map === 'wood') +
      (G
        ? '<hr>' +
          '<p>' +
          [
            G.rule.spot ? tr('Xây kiểu Sài Gòn') : tr('Xây kiểu gốc'),
            G.rule.speed && tr('Luật Xe Lam'),
            G.rule.fest && tr('Lễ Hội'),
            !G.rule.noAuc && tr('Đấu giá'),
            G.rule.pot && tr('Hũ Thảo Cầm Viên'),
            G.rule.go2 && tr('Dừng đúng Bến Thành ×2')
          ]
            .filter(Boolean)
            .join(' · ') +
          '</p>' +
          row('again', 'dice', tr('Ván mới')) +
          row('setup', 'swap', tr('Đổi thiết lập'))
        : '');
  }
  function settings(open) {
    if (open) camButtons();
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
    tip(-1);
    view.cornerAct(i, 'tap');
    peek(i);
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
        e.innerHTML = P.tip(V, i, !!el && !el.closest('.pl'));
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
    if (way && way.on) return; // đang chạy theo gợi ý: chờ xong đã
    const back = e.target.id === 'ov';
    const b = back ? null : e.target.closest('[data-do],[data-act]');
    if (back) {
      if (!must()) closeModal();
      return;
    }
    if (!b) {
      // lá Cơ Hội, Xổ Số của bạn: bấm bất cứ đâu quanh lá cũng là "Được rồi"
      if (cardOk && !C.again(e) && e.target.closest('#cardv.mine')) cardOk();
      return;
    }
    const k = b.dataset.do || b.dataset.act,
      i = +b.dataset.i,
      v = +b.dataset.v;
    if (k === 'cardok') {
      if (cardOk) cardOk();
      return;
    }
    if (/^(roll|end|buy|decline|bid|pass|payjail|usefree)$/.test(k) && C.again(e)) return; // cú thứ hai của bấm đúp rơi vào nút vừa hiện ra
    switch (k) {
      case 'roll':
        noSite();
        act(SG.roll);
        break;
      case 'end':
        noSite();
        act(SG.endTurn);
        break;
      case 'buy':
        act(SG.buy);
        break;
      case 'decline':
        if (await sureSkip()) act(SG.decline);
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
      case 'jail':
        // mở lại phiếu ra khám
        noSite();
        cell = true;
        sheet();
        bar();
        C.sfx('flip');
        break;
      case 'nojail':
        cell = false;
        sheet();
        bar();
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
      case 'site': {
        // mở bảng mời xây: bộ vừa chọn, không thì bộ dưới chân, không thì bộ đầu tiên
        if (!mineNow()) break;
        if (modal === 'tile') closeModal(true); // bấm từ bảng xem ô đất
        const can = SG.sites(G, 0),
          here = T[V.P[0].pos].g;
        site = can.indexOf(v) >= 0 ? v : can.indexOf(here) >= 0 ? here : can.length ? can[0] : -1;
        prompt();
        C.sfx('flip');
        break;
      }
      case 'nosite':
        noSite();
        sheet();
        bar();
        break;
      case 'build':
        // bấm là chốt: xây xong thì bảng xây đóng lại, muốn xây nữa thì bấm nút Xây nhà. v: xây một lượt tới nấc đó, không có v thì một nấc
        if (b.classList.contains('off') && v) {
          C.toast(b.title || SG.whyNotBuild(G, 0, i));
          break;
        }
        if (mineNow() && b.closest('#sheet') && !b.classList.contains('off')) noSite();
        act(function (x) {
          let r = SG.build(x, 0, i);
          while (r.ok && x.h[i] < v && SG.build(x, 0, i).ok);
          return r;
        });
        break;
      case 'sell':
        if (b.classList.contains('off') || (await sureSell(i)))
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
        if (d) closeModal(true);
        act(SG.payDebt);
        break;
      }
      case 'apply-plan':
        follow();
        break;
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
        peek(i);
        break;
      case 'trade':
        // nút Gạ đổi trên bảng ô đất mang sẵn người đang giữ (data-v) và ô mình cần (data-i)
        openTrade(b.dataset.v == null ? 0 : v, b.dataset.i == null ? null : i);
        break;
      case 'locked':
        C.toast(
          G.rule.spot ? tr('Ô này đang có nhà nên chưa đổi được.') : tr('Bộ màu này đang có nhà nên chưa đổi được.')
        );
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
          closeModal(true);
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
      case 'again':
      case 'setup':
        settings(false);
        if (await sureLeave(k)) (k === 'again' ? newGame : toLobby)();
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
  /* ---------- hỏi lại trước mấy việc dễ bấm nhầm mà mất nhiều ---------- */
  // ván đổi trong lúc đang hỏi (đã sang ván khác) thì coi như không
  async function ask(o) {
    const tk = epoch;
    tip(-1); // Sổ Đỏ đang rê chuột nằm trên cùng, để lại là sáng đè lên hộp hỏi
    return (await C.confirm(o)) && tk === epoch;
  }
  // bỏ qua ô mua là đủ bộ trong khi đang đủ tiền
  function sureSkip() {
    const i = V.P[0].pos;
    if (busy || G.phase !== 'buy' || V.cur || !P.fills(V, i) || V.P[0].cash < T[i].price) return true;
    return ask({
      id: 'skip',
      title: tr('Không mua ') + T[i].name + '?',
      text: tr('Mua ô này là bạn đủ bộ màu, và bạn đang đủ tiền.'),
      ok: V.rule.noAuc ? tr('Bỏ qua') : tr('Đưa ra đấu giá'),
      cancel: tr('Khoan đã')
    });
  }
  // bán biệt thự lúc ngân hàng không đủ 4 nhà để đổi: tụt mấy nấc một lúc, có khi cả bộ
  function sureSell(i) {
    const plan = busy ? {} : SG.sellPlan(G, 0, i);
    if (!plan.ok || !plan.whole) return true;
    return ask({
      id: 'sell',
      title: tr('Bán biệt thự ở ') + T[i].name + '?',
      text:
        tr('Ngân hàng còn ') +
        P.lvName(G.bank.house) +
        tr(', không đủ 4 nhà để đổi lại. Bán xong bạn còn: ') +
        SG.unit(G, i)
          .map(function (x, j) {
            return T[x].name + ' ' + P.lvName(plan.to[j]);
          })
          .join(', ') +
        '.',
      ok: tr('Bán, thu ') + fmt(plan.refund),
      cancel: tr('Khoan đã')
    });
  }
  function sureLeave(k) {
    return (
      G.phase === 'over' ||
      ask({
        id: k,
        title: tr('Bỏ ván đang chơi?'),
        text: tr('Ván này sẽ không được lưu.'),
        ok: k === 'again' ? tr('Ván mới') : tr('Đổi thiết lập'),
        cancel: tr('Chơi tiếp')
      })
    );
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
    closeModal(true);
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
    let own = opt.color != null; // đã tự chọn màu: đổi nhân vật thì giữ màu đó; chưa thì màu đi theo nhân vật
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
          id: 'color',
          label: tr('Màu của bạn'),
          value: own ? opt.color : opt.ch,
          choices: SG.COLORS.map(function (c, k) {
            return { v: k, name: c.name, color: c.a };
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
        },
        {
          id: 'n', // đứng cuối: nằm chung một hàng với Cấp độ
          label: tr('Số người chơi'),
          value: opt.n,
          choices: [2, 3, 4].map(function (n) {
            return { v: n, name: n };
          })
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
          id: 'spot',
          name: tr('Xây kiểu Sài Gòn'),
          note: tr('Đứng ô nào xây ô đó, khỏi đủ bộ'),
          help: {
            on: tr(
              'Dừng trên đất của mình (kể cả vừa mua) thì được xây ngay ô đó, không cần đủ bộ màu. Ba vòng đầu, vòng mấy thì mỗi ô xây tới mấy nhà. Đủ bộ màu mới lên được biệt thự.'
            ),
            off: tr(
              'Luật Monopoly gốc: phải đủ bộ màu và xây đều các ô trong bộ. Trong lượt mình, đứng ở đâu cũng xây được.'
            )
          },
          value: opt.spot == null ? opt.mode !== 'classic' : opt.spot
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
          set('spot', v.mode !== 'classic');
          set('fest', v.mode !== 'classic');
        }
        if (id === 'color') own = true;
        if (id === 'ch' && !own) set('color', v.ch);
      },
      onStart: function (v) {
        opt = {
          n: v.n,
          mode: v.mode,
          speed: v.speed,
          spot: v.spot,
          ch: v.ch,
          color: own ? +v.color : null,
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
    // rê chuột lên một miếng đất trong hộp thoại (giao dịch, nhà đất, gợi ý trả nợ): hiện Sổ Đỏ kèm bản đồ nhỏ chỉ chỗ, ô trên bàn sáng lên
    $('#ov').addEventListener('pointerover', function (e) {
      const row = e.pointerType === 'mouse' && e.target.closest('.lotc[data-i],.adv-steps [data-i],.ag li'),
        x = row && (row.dataset.i ? row : row.querySelector('[data-i]')),
        i = x ? +x.dataset.i : -1;
      tip(i, row);
      shine(x ? V.owner[i] : -1, i);
    });
    // bảng dưới bàn đã có sẵn Sổ Đỏ to: rê chuột lên thì ô trên bàn sáng
    $('#sheet').addEventListener('pointerover', function (e) {
      const x = e.pointerType === 'mouse' && e.target.closest('.pn');
      if (x && G.phase === 'mort' && mineNow()) shine(0, V.mq[0].i);
      if (x && site >= 0) {
        const li = e.target.closest('.sp[data-i]');
        const lv = e.target.closest('[data-lv]');
        ledger(li ? +li.dataset.i : -1);
        upLedger(lv ? +lv.dataset.lv : 0);
        shine(li ? 0 : -1, li ? +li.dataset.i : -1);
      }
    });
    $('#sheet').addEventListener('pointerleave', function () {
      ledger(-1);
      upLedger(0);
      shine(-1, -1);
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
      if (e.key === 'Escape' && cardOk && $('#cardv').className === 'mine') {
        cardOk();
        return;
      }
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
    for (let k = 0; k < 30; k++) IM.card.push(has('card' + k));
    for (let k = 0; k < 4; k++) IM.corner.push(has('corner' + k));
    IM.deck = { c: has('deck-c'), x: has('deck-x') };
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
  const imgs = [
    'board-sepia',
    'board-wood',
    'desk-wood',
    'city-19xx',
    'house1',
    'house2',
    'house3',
    'house4',
    'hotel',
    'poster',
    'deck-c',
    'deck-x'
  ];
  for (let k = 0; k < 30; k++) imgs.push('card' + k);
  for (let k = 0; k < 6; k++) imgs.push('char' + k, 'tok' + k, 'crest' + k);
  for (let k = 0; k < 4; k++) imgs.push('corner' + k);
  // chữ trên bàn vẽ bằng canvas nên phông phải có sẵn trước khi vẽ
  const fonts = document.fonts
    ? Promise.all(
        ['700 20px Rokkitt', '900 20px "Playfair Display"', '900 20px "Be Vietnam Pro"'].map(function (f) {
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
