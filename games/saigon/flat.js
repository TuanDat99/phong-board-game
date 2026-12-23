/* SaiGonMonopoly: bàn cờ phẳng 2D. Mặt bàn là canvas của SGArt.board, bên trên là 40 nút ô, nhà, quân cờ và xúc xắc bằng HTML.
   Cùng bộ hàm với bàn 3D (board3d.js) nên ui.js không cần biết đang dùng bàn nào:
   sync, move, fly, roll, clearDice, raise, lower, merge, mood, bars, glow, mark, spot, tokenSpot, center, deck, home, resize, setMap, destroy. */
(function (g) {
  'use strict';
  const SG = g.SG,
    A = g.SGArt,
    T = SG.TILES,
    C = g.Common;
  const calm = function () {
    return C.fx.calm();
  };
  const pct = function (v) {
    return (((v + 0.5) / 13) * 100).toFixed(3) + '%';
  };

  let skin = null; // ảnh mặt gỗ và khung bàn: vẽ một lần, dùng lại cho mọi ván
  g.SGFlat = function (host, opt) {
    const B = { kind: 'flat' },
      el = document.createElement('div');
    // việc hẹn giờ của bàn (tiếng xúc xắc chạm bàn): chạy xong thì tự rời danh sách, bỏ ván thì huỷ hết
    const timers = new Set(),
      later = function (fn, ms) {
        const id = setTimeout(function () {
          timers.delete(id);
          fn();
        }, ms);
        timers.add(id);
      };
    let V = null,
      tok = [],
      im = opt.im,
      was = [], // chủ từng ô ở lần vẽ trước, để biết ô nào vừa đổi chủ
      shown = -1;
    el.className = 'flat';
    host.appendChild(el);
    if (!skin)
      skin = {
        floor: 'url(' + A.oak(768).toDataURL('image/jpeg', 0.86) + ')',
        frame: 'url(' + A.frame(1200, 36).toDataURL('image/jpeg', 0.9) + ')'
      };
    el.style.setProperty('--frame', skin.frame);
    host.style.setProperty('--floor', skin.floor);
    el.innerHTML =
      '<canvas class="fb"></canvas><div class="fl-lay"></div><div class="fl-tiles"></div><div class="fl-top"></div>';
    const cv = el.children[0],
      lay = el.children[1],
      tiles = el.children[2],
      top = el.children[3];

    // 40 ô là nút thật: bấm, rê chuột, đi bằng bàn phím đều được
    tiles.innerHTML = T.map(function (t, i) {
      const c = A.cell(i);
      return (
        '<button type="button" class="tl" data-i="' +
        i +
        '" tabindex="' +
        (t.price ? 0 : -1) +
        '" aria-label="' +
        t.name +
        (t.price ? ', ' + SG.fmt(t.price) : '') +
        '" style="left:' +
        pct(c.x) +
        ';top:' +
        pct(c.y) +
        ';width:' +
        (c.w / 13) * 100 +
        '%;height:' +
        (c.h / 13) * 100 +
        '%"></button>'
      );
    }).join('');
    top.innerHTML =
      '<div class="deckf dk-c" style="left:' +
      pct(3.3) +
      ';top:' +
      pct(5) +
      '">' +
      A.back('c') +
      '</div><div class="deckf dk-x" style="left:' +
      pct(8.7) +
      ';top:' +
      pct(8.1) +
      '">' +
      A.back('x') +
      '</div><div class="potf" hidden></div><div class="jbars"><i></i><i></i><i></i><i></i><i></i></div><div class="diceb"></div><div class="toks"></div>';
    const toks = top.querySelector('.toks'),
      diceb = top.querySelector('.diceb'),
      jb = top.querySelector('.jbars'),
      potf = top.querySelector('.potf');
    jb.style.left = pct(0.45);
    jb.style.top = pct(10.5); // song sắt đúng ô tạm giam vẽ trên bàn

    tiles.addEventListener('click', function (e) {
      const b = e.target.closest('.tl');
      if (b && B.onPick) B.onPick(+b.dataset.i);
    });
    tiles.addEventListener('pointerover', function (e) {
      const b = e.target.closest('.tl');
      if (b && e.pointerType === 'mouse' && B.onHover) B.onHover(+b.dataset.i);
    });
    tiles.addEventListener('pointerleave', function () {
      if (B.onHover) B.onHover(-1);
    });

    B.setMap = function (img) {
      im = { map: img, card: im.card, corner: im.corner };
      paint(true);
    };
    function paint(force) {
      const s = Math.min(host.clientWidth, host.clientHeight);
      if (!s) return;
      el.style.width = el.style.height = s + 'px';
      el.style.setProperty('--u', s / 13 + 'px');
      document.body.style.setProperty('--fu', s / 13 + 'px');
      const u = Math.max(40, Math.min(150, Math.round((s / 13) * Math.min(2, g.devicePixelRatio || 1)))); // điểm ảnh cho một ô, đủ nét trên màn hình đang dùng
      if (u === shown && !force) return;
      shown = u;
      const src = A.board(im, u);
      cv.width = src.width;
      cv.height = src.height;
      cv.getContext('2d').drawImage(src, 0, 0);
    }
    B.resize = function () {
      paint(false);
    };
    paint(true);

    const color = function (p) {
      return SG.CHARS[V.P[p].ch].a;
    };
    function xy(u) {
      const r = el.getBoundingClientRect();
      return { x: r.left + ((u.x + 0.5) / 13) * r.width, y: r.top + ((u.y + 0.5) / 13) * r.height };
    }
    function layout(P) {
      // chỗ đứng từng quân, quân cùng ô thì xếp so le
      return P.map(function (x, p) {
        if (x.out) return null;
        const k = x.pos + (x.jail ? 'j' : ''),
          same = P.map(function (y, q) {
            return !y.out && y.pos + (y.jail ? 'j' : '') === k ? q : -1;
          }).filter(function (q) {
            return q >= 0;
          });
        return A.stand(x.pos, same.indexOf(p), same.length, !!x.jail);
      });
    }
    function house(i) {
      // nhà và biệt thự ở mép trong của ô
      const h = V.h[i],
        c = A.cell(i);
      if (!h) return '';
      const one = function (k, big) {
        const q = A.plot(i, k);
        return (
          '<i class="' +
          (big ? 'htl' : 'hs') +
          ' s-' +
          c.s +
          '" data-h="' +
          i +
          '-' +
          (big ? 5 : k + 1) +
          '" style="left:' +
          pct(q.x) +
          ';top:' +
          pct(q.y) +
          '"></i>'
        );
      };
      return h === 5
        ? one(null, true)
        : [0, 1, 2, 3]
            .slice(0, h)
            .map(function (k) {
              return one(k);
            })
            .join('');
    }
    B.sync = function (v) {
      const first = !V;
      V = v;
      if (tok.length !== V.P.length) {
        toks.innerHTML = V.P.map(function (P, p) {
          return (
            '<div class="tk" data-p="' +
            p +
            '" style="--c:' +
            color(p) +
            '"><b><img src="' +
            A.tok(P.ch) +
            '" alt=""></b></div>'
          );
        }).join('');
        tok = [].slice.call(toks.children);
      }
      lay.innerHTML = SG.LOTS.map(function (i) {
        const o = V.owner[i];
        if (o < 0) return '';
        const q = A.at(i, 0, 1.63),
          c = A.cell(i),
          side = c.s === 'l' || c.s === 'r',
          m = V.mort[i],
          z = A.at(i, 0, 0.75);
        return (
          '<i data-i="' +
          i +
          '" class="own' +
          (side ? ' v' : '') +
          (m ? ' mo' : '') +
          (T[i].k === 'st' && SG.hasSet(V, o, T[i].g) ? ' set' : '') +
          '" style="--c:' +
          color(o) +
          ';left:' +
          pct(q.x) +
          ';top:' +
          pct(q.y) +
          '"><b style="background-image:url(' +
          A.crest(V.P[o].ch) +
          ')"></b></i>' +
          (m
            ? '<i class="mtg" style="left:' +
              pct(z.x) +
              ';top:' +
              pct(z.y) +
              ';width:' +
              (c.w / 13) * 100 +
              '%;height:' +
              (c.h / 13) * 100 +
              '%">' +
              tr('Thế chấp') +
              '</i>'
            : '') +
          (V.fest === i ? '<i class="lt" style="left:' + pct(q.x) + ';top:' + pct(q.y) + '">×2</i>' : '') +
          house(i)
        );
      }).join('');
      // đất vừa có chủ: huy hiệu đóng xuống; đổi chủ: lật nửa vòng
      SG.LOTS.forEach(function (i) {
        const o = V.owner[i],
          old = was[i];
        was[i] = o;
        if (first || o < 0 || o === old || calm()) return;
        const e = lay.querySelector('.own[data-i="' + i + '"] b');
        if (old == null || old < 0)
          go(
            e,
            [
              { transform: 'translate(-50%,-50%) translateY(-60px) scale(1.9)', opacity: 0 },
              { transform: 'translate(-50%,-50%) scale(.86)', opacity: 1, offset: 0.6 },
              { transform: 'translate(-50%,-50%) scale(1.1)', offset: 0.8 },
              { transform: 'translate(-50%,-50%)' }
            ],
            450
          );
        else go(e, [{ transform: 'translate(-50%,-50%) rotateY(180deg)' }, { transform: 'translate(-50%,-50%)' }], 320);
      });
      potf.hidden = !V.rule.pot;
      potf.innerHTML = '<small>' + tr('Hũ') + '</small>' + SG.fmt(V.pot);
      layout(V.P).forEach(function (q, p) {
        const e = tok[p];
        e.hidden = !q;
        if (!q) return;
        e.style.left = pct(q.x);
        e.style.top = pct(q.y);
        e.classList.toggle('cur', V.cur === p && V.phase !== 'over');
        e.style.setProperty('--c', color(p));
      });
      jb.classList.toggle(
        'on',
        V.P.some(function (P) {
          return P.jail && !P.out;
        })
      );
    };
    const go = function (e, frames, d, ease) {
      return e.animate(frames, { duration: d, easing: ease || 'linear', fill: 'none' });
    };
    function hop(p, q, d, up) {
      const e = tok[p],
        a = { x: parseFloat(e.style.left), y: parseFloat(e.style.top) },
        b = { x: parseFloat(pct(q.x)), y: parseFloat(pct(q.y)) },
        s = el.clientWidth / 100;
      e.style.left = b.x + '%';
      e.style.top = b.y + '%';
      if (calm()) return Promise.resolve();
      const dx = (a.x - b.x) * s,
        dy = (a.y - b.y) * s;
      go(
        e,
        [
          { transform: 'translate(' + dx + 'px,' + dy + 'px)' },
          { transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 - up) + 'px) scale(1.12)', offset: 0.5 },
          { transform: 'none' }
        ],
        d
      );
      return C.pause(d);
    }
    // đi từng ô theo danh sách; opt.step(k, i) gọi mỗi lần chạm ô, opt.live() = false thì dừng
    B.move = async function (p, path, o) {
      const d = (o.d || Math.max(110, Math.min(230, 1900 / path.length))) * (o.slow || 1);
      for (let k = 0; k < path.length; k++) {
        if (o.live && !o.live()) return;
        await hop(p, A.stand(path[k], 0, 1, false), d, 15);
        if (o.step) o.step(k, path[k]);
      }
    };
    B.fly = function (p, i, jail) {
      return hop(p, A.stand(i, 0, 1, jail), 420, 120);
    };
    B.glow = function (i, col) {
      if (calm()) return;
      const e = tiles.children[i];
      e.style.setProperty('--gl', col);
      e.animate(
        [
          { boxShadow: 'inset 0 0 0 3px ' + col, opacity: 1 },
          { boxShadow: 'inset 0 0 0 3px transparent', opacity: 1 }
        ],
        { duration: 280 }
      );
    };
    B.mood = function (p, up) {
      const e = tok[p];
      if (!e || calm()) return;
      e.firstChild.animate(
        up
          ? [
              { transform: 'none' },
              { transform: 'translateY(-34%) scale(.94,1.1) rotate(-12deg)' },
              { transform: 'scale(1.12,.86)' },
              { transform: 'translateY(-26%) scale(.95,1.08) rotate(12deg)' },
              { transform: 'scale(1.06,.93)' },
              { transform: 'none' }
            ]
          : [
              { transform: 'none' },
              { transform: 'rotate(13deg) scale(1.05,.86)', offset: 0.35 },
              { transform: 'rotate(13deg) scale(1.05,.86)', offset: 0.75 },
              { transform: 'none' }
            ],
        { duration: up ? 760 : 950, easing: 'ease-in-out' }
      );
    };
    // xúc xắc ném từ phía ghế của người đang đi: bạn ở dưới, máy ở trái, trên, phải
    B.roll = async function (p, dice, o) {
      const from = [
          [0, 1],
          [-1, 0],
          [0, -1],
          [1, 0]
        ][p % 4],
        s = el.clientWidth * 0.42;
      diceb.innerHTML = dice
        .map(function (f) {
          return '<span>' + A.die(f) + '</span>';
        })
        .join('');
      diceb.className = 'diceb on';
      if (calm()) return;
      [].forEach.call(diceb.children, function (e, k) {
        const x = from[0] * s,
          y = from[1] * s,
          r = (Math.random() < 0.5 ? -1 : 1) * (540 + Math.random() * 360),
          a = (Math.random() - 0.5) * 24;
        e.style.rotate = a + 'deg';
        e.animate(
          [
            { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + r + 'deg) scale(.7)', opacity: 0 },
            { opacity: 1, offset: 0.12 },
            {
              transform: 'translate(' + x * 0.3 + 'px,' + (y * 0.3 - 46) + 'px) rotate(' + r * 0.4 + 'deg) scale(1.35)',
              offset: 0.45
            },
            { transform: 'translate(0,0) rotate(' + r * 0.1 + 'deg) scale(1)', offset: 0.68 },
            { transform: 'translate(0,-13px) rotate(' + r * 0.04 + 'deg)', offset: 0.8 },
            { transform: 'none', opacity: 1 }
          ],
          { duration: 900, delay: k * 35, easing: 'ease-out', fill: 'backwards' }
        );
      });
      if (o && o.hit) {
        [600, 760, 900].forEach(function (ms, k) {
          later(function () {
            o.hit(k);
          }, ms);
        });
      }
      await C.pause(980);
    };
    B.clearDice = function () {
      diceb.className = 'diceb';
    };
    // bỏ dở mọi thứ đang chạy, dọn xúc xắc
    B.stop = function () {
      timers.forEach(clearTimeout);
      timers.clear();
      lay.querySelectorAll('.scf').forEach(function (e) {
        e.remove();
      });
      el.getAnimations({ subtree: true }).forEach(function (a) {
        a.cancel();
      });
      B.clearDice();
    };
    const hs = function (i, h) {
      return lay.querySelector('[data-h="' + i + '-' + h + '"]');
    };
    // sau khi sync: nhà thứ h của ô i vừa mọc
    // cùng nhịp với bàn 3D: giàn giáo tre dựng lên, nhà mọc từ dưới, hạ giàn giáo, nảy một cái
    B.raise = function (i, h, quick) {
      const e = hs(i, h);
      if (!e || calm()) return Promise.resolve();
      const ms = A.siteMs(h, quick),
        frame = document.createElement('i'),
        at = function (sy) {
          return 'translate(-50%,-50%) scaleY(' + sy + ')';
        };
      frame.className = 'scf' + (h === 5 ? ' big' : '') + ' s-' + A.cell(i).s;
      frame.style.left = e.style.left;
      frame.style.top = e.style.top;
      lay.appendChild(frame);
      frame.animate(
        [
          { transform: at(0) },
          { transform: at(1), offset: 0.25 },
          { transform: at(1), offset: 0.61 },
          { transform: at(0), offset: 0.83 },
          { transform: at(0) }
        ],
        { duration: ms, fill: 'forwards' }
      );
      e.animate(
        [
          { clipPath: 'inset(100% -20% -20%)', transform: at(1) },
          { clipPath: 'inset(88% -20% -20%)', transform: at(1), offset: 0.25 },
          { clipPath: 'inset(-20%)', transform: at(1), offset: 0.61 },
          { clipPath: 'inset(-20%)', transform: at(1), offset: 0.83 },
          { clipPath: 'inset(-20%)', transform: 'translate(-50%,-50%) scale(1.12)', offset: 0.92 },
          { clipPath: 'inset(-20%)', transform: at(1) }
        ],
        { duration: ms }
      );
      return C.pause(ms).then(function () {
        frame.remove();
      });
    };
    // trước khi sync: đúng một nhà nhỏ dần (bán), hoặc cả bốn nhà gom vào giữa ô (lên biệt thự)
    B.lower = function (i, h, merge) {
      if (calm()) return Promise.resolve();
      const c = xy(A.plot(i, null));
      (merge ? [1, 2, 3, 4] : [h]).forEach(function (n) {
        const e = hs(i, n);
        if (!e) return;
        const r = e.getBoundingClientRect(),
          dx = merge ? c.x - r.left - r.width / 2 : 0,
          dy = merge ? c.y - r.top - r.height / 2 : 0;
        e.animate(
          [
            { transform: 'translate(-50%,-50%)' },
            { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.15)', opacity: 0.4 }
          ],
          { duration: 220, fill: 'forwards', easing: 'ease-in' }
        );
      });
      return C.pause(210);
    };
    B.bars = function () {
      if (calm()) return;
      jb.classList.add('on');
      jb.animate(
        [
          { transform: 'translateY(-130%)' },
          { transform: 'none', offset: 0.6 },
          { transform: 'translateY(-7%)', offset: 0.78 },
          { transform: 'none' }
        ],
        { duration: 330, easing: 'ease-in' }
      );
    };
    B.mark = function (list, cls) {
      [].forEach.call(tiles.children, function (e, i) {
        e.classList.toggle('can', !!list && list.indexOf(i) >= 0);
        e.classList.toggle('no', !!list && cls !== 'aim' && list.indexOf(i) < 0);
      });
    };
    // soi toàn bộ đất của người p, hoặc chỉ ô only; p = −1 thì tắt
    B.lands = function (p, only) {
      [].forEach.call(tiles.children, function (e, i) {
        const on = p >= 0 && !!V && V.owner[i] === p && !(only >= 0 && only !== i);
        e.classList.toggle('lnd', on);
        if (on) e.style.setProperty('--c', color(p));
      });
    };
    B.spot = function (i) {
      const c = A.cell(i);
      return xy({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
    };
    B.lotSpot = function (i, k) {
      return xy(A.plot(i, k));
    };
    B.tokenSpot = function (p) {
      const e = tok[p];
      if (!e || e.hidden) return B.center();
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height * 0.2 };
    };
    B.center = function () {
      return xy({ x: 6, y: 6 });
    };
    B.deck = function (k) {
      const r = top.querySelector('.dk-' + k).getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    };
    B.home =
      B.follow =
      B.setFollow =
      B.city =
        function () {
          /* bàn phẳng không có máy quay */
        };
    B.signs = function () {
      const list = [].map.call(lay.querySelectorAll('.own'), function (e) {
        const i = +e.dataset.i,
          c = e.classList;
        return { i: i, w: was[i], row: c.contains('mo') ? 2 : c.contains('set') ? 1 : 0 };
      });
      return { list: list, lit: tiles.querySelectorAll('.tl.lnd').length };
    };
    B.info = function () {
      return { calls: 0, tweens: timers.size, scaffold: !!lay.querySelector('.scf') };
    };
    B.skin = function () {
      return cv;
    };
    B.destroy = function () {
      B.stop();
      el.remove();
    };
    return B;
  };
})(window);
