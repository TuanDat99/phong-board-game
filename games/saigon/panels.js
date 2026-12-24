/* SaiGonMonopoly: HTML của các bảng (mua đất, đấu giá, nhà đất, giao dịch, ô đất, kết quả). Chỉ đọc ván V và trả về chuỗi, không đổi trạng thái.
   Nút mang data-do="…" (và data-i, data-v); ui.js nghe chung một chỗ. Nút không dùng được vẫn bấm được để nghe lý do, không khoá cứng. */
(function (g) {
  'use strict';
  const SG = g.SG,
    A = g.SGArt,
    T = SG.TILES,
    C = g.Common,
    P = (g.SGPanel = {}),
    fmt = SG.fmt;
  const nm = function (V, p) {
    return SG.nm(V, p);
  };
  const col = function (V, p) {
    return SG.color(V, p);
  };
  P.gcolor = function (i) {
    const t = T[i];
    return t.k === 'st' ? SG.GROUPS[t.g].a : t.k === 'rr' ? '#4a3420' : '#1e6f73';
  };
  const btn = (P.btn = function (act, label, o) {
    o = o || {};
    return (
      '<button type="button" class="cbtn' +
      (o.cls ? ' ' + o.cls : '') +
      (o.off ? ' off' : '') +
      '" data-do="' +
      act +
      '"' +
      (o.i != null ? ' data-i="' + o.i + '"' : '') +
      (o.v != null ? ' data-v="' + o.v + '"' : '') +
      (o.off ? ' aria-disabled="true"' : '') +
      (o.title ? ' title="' + o.title + '"' : '') +
      '>' +
      (o.ic ? (A.IC[o.ic] ? A.icon(o.ic) : C.icon(o.ic)) : '') +
      (o.img ? '<img class="bi" src="' + A.ART + o.img + '.jpg" alt="">' : '') +
      (o.dot ? '<i class="dt" style="background:' + o.dot + '"></i>' : '') +
      '<span>' +
      label +
      '</span>' +
      (o.side ? '<em>' + o.side + '</em>' : '') +
      '</button>'
    );
  });
  const face = (P.face = function (V, p, cls) {
    return (
      '<span class="fc' +
      (cls ? ' ' + cls : '') +
      '" style="--c:' +
      col(V, p) +
      '"><img src="' +
      A.face(V.P[p].ch) +
      '" alt=""></span>'
    );
  });
  const close =
    '<button type="button" class="px" data-do="close" aria-label="' + tr('Đóng') + '">' + C.icon('close') + '</button>';
  // chữ trên nền màu của ô đất
  const ink = function (i) {
    return T[i].k === 'st' ? SG.GROUPS[T[i].g].ink : '#fff6df';
  };
  // dải tiêu đề màu trên đỉnh phiếu; right: thứ nằm ở góc phải (vd. kho nhà)
  const head = function (title, bg, fg, right) {
    return (
      '<div class="pn-head" style="--g:' +
      bg +
      ';--gi:' +
      (fg || '#fff6df') +
      '"><h3>' +
      title +
      '</h3>' +
      (right || '') +
      '</div>'
    );
  };
  // một dòng sổ: nhãn bên trái, số bên phải; low: số dư còn ít thì đổi màu nhắc
  const line = function (label, money, low) {
    return '<p class="ln' + (low ? ' low' : '') + '"><span>' + label + '</span><b>' + fmt(money) + '</b></p>';
  };
  const LOW = 1000; // còn dưới mức này là dễ kẹt khi trúng ô đất của người khác
  // ô nhỏ cho biết ai giữ các lô cùng bộ
  function siblings(V, i) {
    return (
      '<div class="sib">' +
      SG.sib(i)
        .map(function (x) {
          const o = V.owner[x];
          return (
            '<span class="' +
            (x === i ? 'me' : '') +
            '" style="--g:' +
            P.gcolor(x) +
            ';--c:' +
            (o < 0 ? 'transparent' : col(V, o)) +
            '"><i></i>' +
            T[x].name +
            '<small>' +
            (o < 0 ? tr('còn trống') : nm(V, o)) +
            '</small></span>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  /* ---------- mua đất ---------- */
  // mua ô i thì bạn đủ bộ màu
  P.fills = function (V, i) {
    return (
      T[i].k === 'st' &&
      SG.SETS[T[i].g].every(function (x) {
        return x === i || V.owner[x] === 0;
      })
    );
  };
  P.buy = function (V) {
    const i = V.P[V.cur].pos,
      t = T[i],
      cash = V.P[0].cash,
      short = t.price - cash,
      whole = P.fills(V, i);
    return (
      '<div class="pn buy hd" role="dialog" aria-label="' +
      t.name +
      '">' +
      head(tr('Mua ') + t.name + '?', P.gcolor(i), ink(i)) +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r">' +
      line(tr('Bạn đang có '), cash) +
      (short > 0 ? '' : line(tr('Mua xong còn '), -short, -short < LOW)) +
      (whole ? '<p class="whole">★ ' + tr('Mua ô này là đủ bộ!') + '</p>' : '') +
      siblings(V, i) +
      '<div class="pn-b">' +
      btn('buy', tr('Mua ') + fmt(t.price), { cls: 'go', ic: 'key', off: short > 0 }) +
      btn('decline', V.rule.noAuc ? tr('Bỏ qua') : tr('Đưa ra đấu giá'), { cls: 'line' }) +
      '</div>' +
      (short > 0
        ? '<p class="hint">' +
          tr('Còn thiếu ') +
          fmt(short) +
          '. ' +
          btn('assets', tr('Thế chấp bớt đất'), { cls: 'lnk' }) +
          '</p>'
        : '') +
      '</div></div>'
    );
  };

  /* ---------- mời xây nhà: bộ màu k; can = mọi bộ đang xây được. Không dùng lớp go: phím Space là để tung, không phải để xây ---------- */
  // ô nên xây tiếp trong bộ k: ô dưới chân bạn nếu xây được, không thì ô xây được đầu tiên; -1: hiện chưa ô nào xây được
  P.next = function (V, k) {
    const ok = SG.SETS[k].filter(function (i) {
        return !SG.whyNotBuild(V, 0, i);
      }),
      here = V.P[0].pos;
    return ok.indexOf(here) >= 0 ? here : ok.length ? ok[0] : -1;
  };
  // tiền thuê ô i nếu xây thêm một nấc
  const rentUp = function (V, i) {
    return T[i].rent[V.h[i] + 1] * (V.fest === i ? 2 : 1);
  };
  const pic = function (name, cls) {
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + A.ART + name + '.jpg" alt="">';
  };
  // tranh công trình ở nấc h (1–4: nhà phố lớn dần, 5: biệt thự)
  const lvPic = function (h) {
    return pic(h === 5 ? 'hotel' : 'house' + h);
  };
  const lvName = (P.lvName = function (h) {
    return h === 5 ? tr('Biệt thự') : h + tr(' nhà', h === 1 ? 'house' : 'houses');
  });
  // một lô trong bảng xây: bấm thẳng vào lô là xây; chưa xây được thì mờ, vẫn bấm được để nghe lý do
  function plot(V, i, next) {
    const h = V.h[i],
      why = SG.whyNotBuild(V, 0, i),
      uneven =
        h < 5 &&
        SG.sib(i).some(function (x) {
          return V.h[x] < h;
        }),
      up = !why && (h ? h + 1 : 1); // nấc sắp xây, vẽ mờ trong khung nét đứt
    return (
      '<button type="button" class="sp' +
      (i === next ? ' next' : '') +
      (h === 5 ? ' max' : '') +
      (why ? ' off" aria-disabled="true' : '') +
      '" data-do="build" data-i="' +
      i +
      '"><b class="sp-n">' +
      T[i].name +
      '</b><span class="sp-i">' +
      (h ? lvPic(h) : '') +
      (up ? '<i class="gh">' + lvPic(up) + '</i>' : '') +
      '</span><span class="sp-s">' +
      [1, 2, 3, 4, 5]
        .map(function (x) {
          return '<i' + (x <= h ? ' class="on"' : '') + '>' + (x === 3 ? '★' : x === 5 ? A.icon('hotel') : '') + '</i>';
        })
        .join('') +
      '</span><span class="sp-f">' +
      (h === 5
        ? '★ ' + tr('Đã có biệt thự')
        : why
          ? uneven
            ? tr('Xây ô ít nhà hơn trước')
            : why
          : (h === 4 ? tr('+ Biệt thự') : tr('+ Nhà')) + ' ' + fmt(T[i].build)) +
      '</span>' +
      (i === next ? '<em class="sp-t">' + tr('Lượt xây tiếp theo') + '</em>' : '') +
      '</button>'
    );
  }
  // dải sổ sách của ô i: tiền thuê trước và sau, chi phí, còn lại bao nhiêu
  P.ledger = function (V, i) {
    const h = V.h[i],
      cost = T[i].build,
      left = V.P[0].cash - cost,
      cell = function (label, val, cls) {
        return '<span' + (cls ? ' class="' + cls + '"' : '') + '><small>' + label + '</small><b>' + val + '</b></span>';
      };
    return (
      cell(
        tr('Thuê ') + T[i].name + (V.fest === i ? ' · ' + tr('Lễ Hội ×2') : ''),
        fmt(SG.rent(V, i, 7)) +
          (h < 5 ? ' → <strong>' + fmt(rentUp(V, i)) + '</strong>' : '') +
          (h === 2 ? ' <em title="' + tr('Từ 2 lên 3 nhà thường là bước lời nhất.') + '">★</em>' : '')
      ) +
      cell(tr('Chi phí'), h < 5 ? fmt(cost) : '—') +
      (left < 0 && h < 5
        ? cell(tr('Còn thiếu '), fmt(-left), 'low')
        : cell(tr('Còn lại'), fmt(h < 5 ? left : left + cost), h < 5 && left < LOW ? 'low' : ''))
    );
  };
  // sổ sách khi xây ô i một lượt tới nấc `to`
  P.upLedger = function (V, i, to) {
    const t = T[i],
      cost = (to - V.h[i]) * t.build,
      left = V.P[0].cash - cost,
      cell = function (label, val, cls) {
        return '<span' + (cls ? ' class="' + cls + '"' : '') + '><small>' + label + '</small><b>' + val + '</b></span>';
      };
    return (
      cell(
        tr('Thuê ') + t.name + (V.fest === i ? ' · ' + tr('Lễ Hội ×2') : ''),
        fmt(SG.rent(V, i, 7)) + ' → <strong>' + fmt(t.rent[to] * (V.fest === i ? 2 : 1)) + '</strong>'
      ) +
      cell(tr('Chi phí'), fmt(cost)) +
      cell(tr('Còn lại'), fmt(left), left < LOW ? 'low' : '')
    );
  };
  /* bảng xây kiểu Sài Gòn: đúng một ô bạn đang đứng, năm nấc nằm cạnh nhau. Nút nào cũng là chốt luôn, không có bước chọn rồi mới xác nhận:
     nút vàng xây đúng một nấc kế tiếp; nút dưới mỗi tranh xây một lượt tới nấc đó */
  P.up = function (V, i) {
    const t = T[i],
      g = SG.GROUPS[t.g],
      h = V.h[i],
      can = SG.upTo(V, 0, i),
      next = Math.min(h + 1, 5);
    return (
      '<div class="pn slim site up" role="dialog" aria-label="' +
      tr('Xây nhà') +
      '" style="--g:' +
      g.a +
      ';--gi:' +
      g.ink +
      '">' +
      head(tr('Xây ở ') + t.name, g.a, g.ink, P.bank(V)) +
      '<div class="lvs">' +
      [1, 2, 3, 4, 5]
        .map(function (n) {
          const done = n <= h,
            shut = !done && n > can.h;
          return (
            '<div class="lv' +
            (done ? ' done' : shut ? ' off' : n === next ? ' to' : '') +
            '"' +
            (done || shut ? '' : ' data-lv="' + n + '"') +
            '>' +
            lvPic(n) +
            '<b>' +
            lvName(n) +
            (n === 3 ? ' <em>★</em>' : '') +
            '</b><small>' +
            tr('Thuê ') +
            fmt(t.rent[n] * (V.fest === i ? 2 : 1)) +
            '</small>' +
            (done
              ? '<span class="lv-d">' + tr('Đã xây') + '</span><i class="lv-t">✓</i>'
              : btn('build', shut ? C.icon('lock') : tr('Xây') + ' ' + fmt((n - h) * t.build), {
                  i: i,
                  v: n,
                  cls: 'lv-b',
                  off: shut,
                  title: shut ? can.why : ''
                })) +
            '</div>'
          );
        })
        .join('') +
      '</div>' +
      (can.h < 5 ? '<p class="lv-w">' + can.why + '</p>' : '') +
      '<div class="ledger" data-v="' +
      next +
      '">' +
      P.upLedger(V, i, next) +
      '</div><div class="pn-b">' +
      btn('nosite', tr('Để sau'), { cls: 'line' }) +
      btn(
        'build',
        (next === 5 ? tr('Xây biệt thự') : h ? tr('Xây thêm 1 nhà') : tr('Xây 1 nhà')) + ' · ' + fmt(t.build),
        { i: i, v: next, img: next === 5 ? 'hotel' : 'house' + next, cls: 'gold', off: can.h <= h }
      ) +
      '</div></div>'
    );
  };
  P.site = function (V, k, can) {
    const g = SG.GROUPS[k],
      i = P.next(V, k),
      at = i < 0 ? SG.SETS[k][0] : i,
      big = V.h[at] === 4;
    return (
      '<div class="pn slim site n' +
      SG.SETS[k].length +
      '" role="dialog" aria-label="' +
      tr('Xây nhà') +
      '" style="--g:' +
      g.a +
      ';--gi:' +
      g.ink +
      '">' +
      head(tr('Cụm # · Đủ bộ').replace('#', g.name), g.a, g.ink, P.bank(V)) +
      (can.length > 1
        ? '<div class="tabs">' +
          can
            .map(function (x) {
              return (
                '<button type="button" data-do="site" data-v="' +
                x +
                '" aria-pressed="' +
                (x === k) +
                '" style="--g:' +
                SG.GROUPS[x].a +
                '"><i></i>' +
                SG.GROUPS[x].name +
                '</button>'
              );
            })
            .join('') +
          '</div>'
        : '') +
      '<div class="sps">' +
      SG.SETS[k]
        .map(function (x) {
          return plot(V, x, i);
        })
        .join('') +
      '</div><div class="ledger" data-i="' +
      at +
      '">' +
      P.ledger(V, at) +
      '</div><div class="pn-b">' +
      btn('nosite', tr('Để sau'), { cls: 'line' }) +
      btn('build', (big ? tr('Xây biệt thự') : tr('Xây nhà')) + ' · ' + fmt(T[at].build), {
        i: at,
        img: big ? 'hotel' : 'house1',
        cls: 'gold',
        off: i < 0
      }) +
      '</div></div>'
    );
  };
  // nút xây thêm một nấc ở ô i; chưa xây được thì nút mờ, bấm vào nghe lý do. ok: đang đúng lúc được xây
  function more(V, i, ok, cls) {
    const big = V.h[i] === 4;
    return btn('build', (big ? tr('+ Biệt thự') : tr('+ Nhà')) + ' ' + fmt(T[i].build), {
      i: i,
      img: big ? 'hotel' : 'house' + (V.h[i] + 1),
      cls: cls || '',
      off: !ok || !!SG.whyNotBuild(V, 0, i)
    });
  }

  /* ---------- đấu giá nhanh ---------- */
  P.auction = function (V, o) {
    const U = V.auc,
      i = U.i,
      mine = U.turn === 0 && U.in[0] && !o.busy,
      done = o.done;
    return (
      '<div class="pn auc hd" role="dialog" aria-label="' +
      tr('Đấu giá') +
      '">' +
      head(tr('Đấu giá ') + T[i].name, '#a92822') +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r"><div class="abid"><small>' +
      (U.by < 0 ? tr('Khởi điểm') : tr('Giá cao nhất')) +
      '</small><b class="num">' +
      fmt(U.by < 0 ? SG.STEP : U.bid) +
      '</b>' +
      (U.by < 0 ? '' : '<span class="by" style="--c:' + col(V, U.by) + '">' + nm(V, U.by) + '</span>') +
      '</div>' +
      '<div class="ain">' +
      V.P.map(function (X, p) {
        return X.out
          ? ''
          : '<span class="' +
              (U.in[p] ? '' : 'gone') +
              (U.by === p ? ' lead' : '') +
              (U.turn === p && !done ? ' now' : '') +
              '">' +
              face(V, p) +
              '<small>' +
              nm(V, p) +
              '</small></span>';
      }).join('') +
      '</div>' +
      (done
        ? '<p class="sold">' + done + '</p>'
        : U.in[0] && !V.P[0].out
          ? '<div class="pn-b">' +
            [100, 500, 1000]
              .map(function (d) {
                return btn('bid', '+' + fmt(d), {
                  v: d,
                  cls: d === 100 ? 'go' : '',
                  off: !mine || U.bid + d > V.P[0].cash
                });
              })
              .join('') +
            btn('pass', tr('Bỏ cuộc'), { cls: 'line', off: !mine }) +
            '</div><p class="hint">' +
            tr('Bạn đang có ') +
            fmt(V.P[0].cash) +
            '</p>'
          : '<p class="hint">' + tr('Bạn đã rút khỏi phiên này.') + '</p>') +
      '</div></div>'
    );
  };

  /* ---------- chọn bước đi của Xe Lam, chọn ô mở Lễ Hội, nhận đất đang thế chấp ---------- */
  // tới ô i thì được hay mất: xanh = đất trống mua được, đỏ = phải trả tiền, vàng = rút thẻ hoặc lãnh lương, xám = không có gì
  const omen = function (V, i) {
    const t = T[i],
      o = V.owner[i];
    if (t.price) return o < 0 ? '#2f8f57' : o === 0 || V.mort[i] ? '#b9a98a' : '#c2321f';
    return { tax: '#c2321f', gojail: '#c2321f', c: '#e0a21f', x: '#e0a21f', go: '#e0a21f' }[t.k] || '#b9a98a';
  };
  P.bus = function (V) {
    const pos = V.P[0].pos;
    return (
      '<div class="pn slim" role="dialog" aria-label="' +
      tr('Xe Lam') +
      '">' +
      head(A.icon('bus') + tr('Xe Lam: chọn quãng đường'), '#1f5c59') +
      '<div class="pn-b col">' +
      SG.busSteps(V)
        .map(function (s) {
          const i = (pos + s) % 40;
          return btn('bus', tr('Đi ') + s + ' → ' + T[i].name, { v: s, cls: 'pick', dot: omen(V, i) });
        })
        .join('') +
      '</div></div>'
    );
  };
  P.any = function () {
    return (
      '<div class="pn slim" role="dialog" aria-label="' +
      tr('Ba viên giống nhau') +
      '">' +
      head(A.icon('dice') + tr('Ba viên giống nhau!'), '#1f5c59') +
      '<p>' +
      tr('Bấm một ô bất kỳ trên bàn để tới đó.') +
      '</p></div>'
    );
  };
  P.fest = function (V) {
    const lots = SG.festLots(V, 0).sort(function (a, b) {
      return SG.rent(V, b, 7) * SG.PROB[b] - SG.rent(V, a, 7) * SG.PROB[a];
    });
    return (
      '<div class="pn slim" role="dialog" aria-label="' +
      tr('Lễ Hội') +
      '">' +
      head(A.icon('lamp') + tr('Mở Lễ Hội ở đâu? Tiền thuê ×2'), '#a92822') +
      '<div class="lots">' +
      lots
        .map(function (i) {
          return P.lot(V, i, { act: 'fest', extra: A.fee(V, i, 2) });
        })
        .join('') +
      '</div></div>'
    );
  };
  P.mort = function (V) {
    const i = V.mq[0].i,
      fee = Math.round(SG.mortVal(i) * 0.1),
      red = SG.redeemCost(i);
    return (
      '<div class="pn hd" role="dialog" aria-label="' +
      T[i].name +
      '">' +
      head(T[i].name + tr(' đang thế chấp'), P.gcolor(i), ink(i)) +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r"><p>' +
      tr('Đất vừa về tay bạn còn cầm ở ngân hàng. Chọn một cách:') +
      '</p>' +
      P.where(V, i) +
      '<div class="pn-b col">' +
      btn('redeemnow', tr('Chuộc luôn: ') + fmt(red), { cls: 'go', off: V.P[0].cash < red }) +
      '<small>' +
      tr('Thu tiền thuê lại ngay') +
      '</small>' +
      btn('keepmort', tr('Giữ thế chấp, nộp phí ') + fmt(fee), { cls: 'line' }) +
      '<small>' +
      tr('Đỡ tốn tiền lúc này') +
      '</small>' +
      '</div></div></div>'
    );
  };

  // đang bị giam: ba cách ra khám, mỗi cách một nút kèm hậu quả. Không nút nào mang lớp go: phím Space không tự chọn thay bạn
  P.jail = function (V) {
    const X = V.P[0],
      n = X.free.length,
      last = X.jail === 3,
      poor = X.cash < SG.FINE,
      way = function (act, ic, title, note, side, o) {
        return btn(act, '<b>' + title + '</b><small>' + note + '</small>', Object.assign({ ic: ic, side: side }, o));
      },
      out = tr('Ra khám, rồi tung đi như thường.');
    return (
      '<div class="pn slim jail" role="dialog" aria-label="' +
      T[10].name +
      '">' +
      head(
        C.icon('lock') +
          T[10].name +
          (last ? '<i class="last">' + tr('Lượt cuối') + '</i>' : tr(' · Lượt ') + X.jail + '/3'),
        '#7d2a1c',
        '',
        btn('nojail', tr('Thu gọn'), { cls: 'line xs' })
      ) +
      '<div class="pn-b col ways">' +
      way('usefree', 'shield', tr('Dùng giấy bảo lãnh'), out, n ? tr('còn ') + n : tr('Chưa có'), {
        off: !n,
        cls: n ? 'best' : ''
      }) +
      way('payjail', 'tax', tr('Nộp phạt ') + fmt(SG.FINE), out, tr('Bạn có ') + fmt(X.cash), { off: poor }) +
      (poor && SG.liquid(V, 0) > X.cash
        ? '<p class="hint">' + btn('assets', tr('Thế chấp bớt đất'), { cls: 'lnk' }) + '</p>'
        : '') +
      way(
        'roll',
        'dice',
        tr('Tung tìm đôi'),
        last
          ? tr('Ra đôi thì được đi. Trượt thì nộp ') + fmt(SG.FINE) + tr(' rồi đi.')
          : tr('Ra đôi thì được đi. Trượt thì ở lại khám.'),
        tr('lần ') + X.jail + '/3'
      ) +
      '</div></div>'
    );
  };

  // thẻ đất nhỏ bấm được
  P.lot = function (V, i, o) {
    o = o || {};
    return (
      '<button type="button" class="lotc' +
      (o.on ? ' on' : '') +
      (V.mort[i] ? ' mt' : '') +
      '" data-do="' +
      (o.act || 'tile') +
      '" data-i="' +
      i +
      '"' +
      (o.on != null ? ' aria-pressed="' + !!o.on + '"' : '') +
      ' style="--g:' +
      P.gcolor(i) +
      '"><i>' +
      (T[i].k === 'st' ? '' : A.icon(A.tileIcon(i))) +
      '</i><b>' +
      T[i].name +
      '</b><small>' +
      (V.mort[i] ? tr('Thế chấp') : o.extra || fmt(T[i].price)) +
      '</small></button>'
    );
  };

  /* ---------- cố vấn trả nợ: thanh tiền và các bước gợi ý (SG.rescuePlan trong ai.js) ---------- */
  // màu thanh tiền: thiếu nhiều thì đỏ son, hơn nửa thì vàng đồng, đủ thì xanh
  P.tone = function (r) {
    return r < 0.5 ? '#b83226' : r < 1 ? '#c98a1c' : '#1b6b3f';
  };
  const debtBar = function (cash, amt) {
    const r = cash >= amt ? 1 : Math.min(0.99, cash / amt).toFixed(3);
    return (
      '<div class="debt-bar" data-r="' +
      r +
      '"><span>' +
      tr('Đang có ') +
      '<b>' +
      fmt(cash) +
      '</b></span><u><i style="transform:scaleX(' +
      r +
      ');background-color:' +
      P.tone(r) +
      '"></i></u><span>' +
      tr('Cần ') +
      '<b>' +
      fmt(amt) +
      '</b></span></div>'
    );
  };
  const WHY = {
    loose_first: tr('Chưa phải bán nhà: chuộc đất lại chỉ tốn thêm 10%, còn bán nhà là mất nửa tiền xây.'),
    keep_3h: tr('Chỉ hạ từ căn thứ tư trở lên, giữ mốc 3 nhà sinh lời tốt nhất.'),
    keep_core: tr('Giữ trọn một bộ màu để còn cửa lật ngược thế cờ.'),
    last_resort: tr('Đây là cách ít thiệt hại nhất để đủ tiền.')
  };
  const doing = function (s) {
    return s.act === 'mortgage'
      ? tr('Thế chấp ') + T[s.i].name
      : s.tag === 'whole'
        ? s.alone // kiểu Sài Gòn: thiếu nhà để hạ biệt thự thì chỉ ô đó xuống thấp hơn
          ? tr('Hạ biệt thự ') + T[s.i].name
          : tr('Hạ nhà cả bộ ') + SG.GROUPS[T[s.i].g].name
        : (s.from === 5 ? tr('Hạ biệt thự ') : tr('Bán 1 nhà ')) + T[s.i].name;
  };
  // way = { plan, done, on }: đang (on) hoặc vừa làm xong theo gợi ý, done bước đầu đã đánh dấu ✓
  const advice = function (plan, way) {
    const done = way ? way.done : 0;
    return (
      '<div class="adv"><div class="adv-h">' +
      A.icon('lamp') +
      '<b>' +
      tr('Gợi ý giữ thế mạnh') +
      '</b><em>+' +
      fmt(plan.totalGain) +
      (plan.leftCash ? tr(', trả xong còn ') + fmt(plan.leftCash) : tr(', vừa đủ trả')) +
      '</em>' +
      (way && !way.on ? '' : btn('apply-plan', tr('Làm theo gợi ý'), { cls: 'xs go', off: !!way })) +
      '</div><p>' +
      WHY[plan.summary] +
      '</p><div class="adv-steps">' +
      plan.steps
        .map(function (s, k) {
          return (
            '<span class="adv-s' +
            (k < done ? ' did' : k === done ? ' nx' : '') +
            '" data-i="' +
            s.i +
            '"><b>' +
            (k < done ? '✓' : k + 1) +
            '</b>' +
            doing(s) +
            '<em>+' +
            fmt(s.gain) +
            '</em></span>'
          );
        })
        .join('') +
      '</div></div>'
    );
  };
  const BACK = {
    unlock_set: tr('Chuộc xong là xây nhà được ngay'),
    set_x2: tr('Đủ bộ nên thu tiền thuê ×2'),
    high_roi: tr('Thu tiền thuê khá nhất trong các ô đang thế chấp')
  };

  /* ---------- nhà đất: của mình (có nút) hoặc xem của người khác ---------- */
  const mini = function (h) {
    return h
      ? '<span class="mh">' + (h === 5 ? '<i class="big"></i>' : new Array(h + 1).join('<i></i>')) + '</span>'
      : '';
  };
  P.assets = function (V, p, o) {
    const mine = p === 0,
      X = V.P[p],
      lots = SG.lotsOf(V, p),
      d = o.debt,
      // xây và chuộc: chỉ trước khi tung hoặc trước khi xong lượt mình. Bán và thế chấp: mỗi khi ván đang chờ mình (cả lúc nợ), trừ lúc chọn ô Lễ Hội
      grow = V.cur === 0 && /^(roll|end)$/.test(V.phase) && !V.offer,
      raise = SG.actor(V) === 0 && V.phase !== 'fest' && !V.offer,
      // đang nợ: các bước nên làm (todo[0] là bước kế tiếp); không nợ: ô nên chuộc
      short = d ? d.amt - X.cash : 0,
      way = d ? o.way : null,
      plan = way ? way.plan : short > 0 ? SG.rescuePlan(V, 0, d.amt) : null,
      done = way ? way.done : 0,
      todo = plan ? plan.steps.slice(done) : [],
      best = mine && !d ? SG.bestRedeem(V, 0) : null,
      groups = [];
    SG.SETS.forEach(function (S, k) {
      const own = S.filter(function (i) {
        return V.owner[i] === p;
      });
      if (own.length)
        groups.push({
          name: SG.GROUPS[k].name,
          c: SG.GROUPS[k].a,
          own: own,
          n: S.length,
          set: own.length === S.length,
          st: true
        });
    });
    [
      [[5, 15, 25, 35], tr('Bến xe, bến tàu'), '#4a3420'],
      [[12, 28], tr('Tiện ích'), '#1e6f73']
    ].forEach(function (z) {
      const own = z[0].filter(function (i) {
        return V.owner[i] === p;
      });
      if (own.length) groups.push({ name: z[1], c: z[2], own: own, n: z[0].length });
    });
    // nhóm có trong gợi ý lên đầu theo thứ tự các bước, khỏi phải cuộn tìm; rồi tới các bộ đã đủ
    const turn = function (G) {
      const k = plan
        ? plan.steps.findIndex(function (s) {
            return G.own.indexOf(s.i) >= 0;
          })
        : -1;
      return k < 0 ? 999 : k;
    };
    groups.sort(function (a, b) {
      return turn(a) - turn(b) || (b.set ? 1 : 0) - (a.set ? 1 : 0);
    });
    const row = function (i, G) {
      const k = todo.findIndex(function (s) {
          return s.i === i;
        }),
        rec = k === 0 ? ' rec' : '';
      let b = '';
      if (mine) {
        if (V.mort[i])
          b = btn('redeem', tr('Chuộc ') + fmt(SG.redeemCost(i)), {
            i: i,
            cls: 'xs',
            off: !grow || V.P[0].cash < SG.redeemCost(i)
          });
        else {
          // kiểu Sài Gòn: chỉ ô đang đứng mới có nút xây
          if (G.st && (!V.rule.spot || X.pos === i) && V.h[i] < 5)
            b += btn('build', V.h[i] === 4 ? tr('+ Biệt thự') : tr('+ Nhà'), {
              i: i,
              img: V.h[i] === 4 ? 'hotel' : 'house' + (V.h[i] + 1),
              cls: 'xs go',
              off: !grow || !!SG.whyNotBuild(V, 0, i),
              title: fmt(T[i].build)
            });
          if (V.h[i])
            b += btn('sell', tr('− Nhà'), {
              i: i,
              cls: 'xs line' + rec,
              off: !raise || !SG.sellPlan(V, 0, i).ok,
              title: '+' + fmt(T[i].build / 2)
            });
          else
            b += btn('mortgage', tr('Thế chấp ') + '+' + fmt(SG.mortVal(i)), {
              i: i,
              cls: 'xs line' + rec,
              off: !raise || !!SG.whyNotMortgage(V, 0, i)
            });
        }
      }
      return (
        '<li class="' +
        (V.mort[i] ? 'mt' : rec && 'rec-next') +
        '"><button type="button" class="an" data-do="tile" data-i="' +
        i +
        '">' +
        T[i].name +
        mini(V.h[i]) +
        '</button><small>' +
        (V.mort[i]
          ? tr('Đang thế chấp')
          : tr('Thuê ') + A.fee(V, i) + (V.fest === i ? '<em class="fst-tag">' + tr('Lễ Hội ×2') + '</em>' : '')) +
        (k >= 0
          ? '<em class="rec-tag">' + tr('Gợi ý #') + (done + k + 1) + '</em>'
          : best && best.i === i
            ? '<em class="rec-tag good" title="' + BACK[best.reason] + '">' + tr('Nên chuộc') + '</em>'
            : '') +
        '</small><span class="ab">' +
        b +
        '</span></li>'
      );
    };
    // bán và cầm hết vẫn thiếu: còn đất hay giấy bảo lãnh thì giao dịch là đường sống cuối cùng
    const swap = plan && !plan.ok && lots.length + X.free.length > 0;
    return (
      '<div class="md assets" role="dialog" aria-modal="true" aria-label="' +
      tr('Nhà đất') +
      '">' +
      close +
      '<header>' +
      face(V, p) +
      '<div><h2>' +
      (mine ? tr('Nhà đất của bạn') : tr('Nhà đất của ') + nm(V, p)) +
      '</h2><p>' +
      fmt(X.cash) +
      tr(' tiền mặt, tổng tài sản ') +
      fmt(SG.worth(V, p)) +
      '</p></div></header>' +
      (d
        ? '<div class="debt' +
          (short > 0 ? '' : ' ok') +
          '"><p>' +
          (short > 0
            ? tr('Còn thiếu ') + '<b>' + fmt(short) + '</b>' + tr(' để trả cho ') + nm(V, d.to)
            : tr('Đã đủ tiền trả ') + '<b>' + fmt(d.amt) + '</b>' + tr(' cho ') + nm(V, d.to)) +
          '</p>' +
          btn('paydebt', tr('Trả nợ'), { cls: short > 0 ? 'go' : 'go hot', off: short > 0 }) +
          btn('trade', tr('Giao dịch'), { cls: swap ? 'line hot' : 'line', ic: 'swap' }) +
          btn('bankrupt', tr('Phá sản'), { cls: 'line', off: SG.liquid(V, 0) >= d.amt }) +
          debtBar(X.cash, d.amt) +
          (plan && !plan.ok
            ? '<small>' +
              tr('Bán hết nhà và thế chấp hết đất vẫn thiếu ') +
              '<b>' +
              fmt(short - plan.totalGain) +
              '</b>. ' +
              (swap
                ? tr('Thử giao dịch, bán bớt đất cho người khác trước khi chịu phá sản.')
                : tr('Không còn gì để bán.')) +
              '</small>'
            : '') +
          '</div>'
        : '') +
      (plan && plan.steps.length ? advice(plan, way) : '') +
      '<div class="scr">' +
      (lots.length
        ? groups
            .map(function (G) {
              return (
                '<section class="ag" style="--g:' +
                G.c +
                '"><h4><i></i>' +
                G.name +
                '<span class="' +
                (G.set ? 'set' : '') +
                '">' +
                (G.set ? tr('Đủ bộ') : G.own.length + '/' + G.n) +
                '</span></h4><ul>' +
                G.own
                  .map(function (i) {
                    return row(i, G);
                  })
                  .join('') +
                '</ul></section>'
              );
            })
            .join('')
        : '<p class="none">' + tr('Chưa có miếng đất nào.') + '</p>') +
      '</div><footer>' +
      P.bank(V) +
      (X.free.length ? '<span class="fr">' + C.icon('shield') + X.free.length + tr(' giấy bảo lãnh') + '</span>' : '') +
      '</footer></div>'
    );
  };
  P.bank = function (V) {
    return (
      '<span class="bk" title="' +
      tr('Nhà phố và biệt thự còn trong ngân hàng') +
      '">' +
      A.icon('house') +
      '<b>' +
      V.bank.house +
      '</b>/' +
      SG.HOUSES +
      A.icon('hotel') +
      '<b>' +
      V.bank.hotel +
      '</b>/' +
      SG.HOTELS +
      '</span>'
    );
  };

  /* ---------- xem một ô ---------- */
  P.about = function (V, i) {
    const t = T[i],
      r = V.rule;
    return {
      go:
        tr('Đi qua hoặc dừng ở đây nhận ') + fmt(SG.SALARY) + '.' + (r.go2 ? tr(' Dừng đúng ô thì nhận gấp đôi.') : ''),
      jail: tr(
        'Đi bình thường tới đây chỉ là thăm nuôi, không sao cả. Chỉ bị tạm giam khi dừng ở ô Vào Khám, rút lá Vào Khám hoặc tung đôi ba lần liền. Trong khám vẫn thu tiền thuê, đấu giá, xây nhà và giao dịch được.'
      ),
      park: r.pot
        ? tr('Hũ Thảo Cầm Viên: tiền thuế và tiền phạt dồn vào hũ, ai dừng ở đây lấy hết. Đang có ') + fmt(V.pot) + '.'
        : r.fest
          ? tr('Dừng ở đây được mở Lễ Hội trên một ô đất của mình: tiền thuê ×2.')
          : tr('Chỗ nghỉ chân, không mất gì và cũng không được gì.'),
      gojail: tr('Dừng ở đây là vào thẳng Khám Chí Hòa, không nhận tiền qua Bến Thành.'),
      tax: tr('Nộp ngân hàng ') + fmt(t.amt || 0) + '.',
      c: tr('Rút một lá Cơ Hội và làm theo.'),
      x: tr('Rút một lá Xổ Số Kiến Thiết và làm theo.')
    }[t.k];
  };
  P.tile = function (V, i) {
    const t = T[i],
      o = V.owner[i];
    if (!t.price)
      return (
        '<div class="md tile plain" role="dialog" aria-modal="true" aria-label="' +
        t.name +
        '">' +
        close +
        (t.k === 'c' || t.k === 'x'
          ? '<div class="tbk">' + A.back(t.k) + '</div>'
          : i % 10 === 0
            ? '<img src="' + A.ART + 'corner' + i / 10 + '.jpg" alt="">'
            : '') +
        '<h2>' +
        t.name +
        '</h2><p>' +
        P.about(V, i) +
        '</p></div>'
      );
    return (
      '<div class="md tile" role="dialog" aria-modal="true" aria-label="' +
      t.name +
      '">' +
      close +
      A.deed(i, V) +
      '<div class="tl-r"><p class="ow">' +
      (o < 0
        ? tr('Chưa ai mua')
        : '<span class="by" style="--c:' + col(V, o) + '">' + tr('Chủ: ') + nm(V, o) + '</span>') +
      '</p>' +
      (o === 0 && t.k === 'st' && !SG.hasSet(V, 0, t.g) ? need(V, i) : siblings(V, i)) +
      (o === 0 && t.k === 'st' && V.h[i] < 5 && (V.rule.spot || SG.hasSet(V, 0, t.g)) ? own(V, i) : '') +
      '</div></div>'
    );
  };
  // đang là lúc bạn được xây và giao dịch
  const myTurn = function (V) {
    return V.cur === 0 && /^(roll|end)$/.test(V.phase) && !V.offer;
  };
  // đất của bạn, đã đủ bộ: xây được ngay tại đây; chưa được thì nói vì sao
  function own(V, i) {
    const turn = myTurn(V),
      why = SG.whyNotBuild(V, 0, i) || (turn ? '' : tr('Chỉ làm được trong lượt của bạn.'));
    return (
      '<div class="mk">' +
      (why
        ? ''
        : '<p class="up">' +
          tr('Thuê ') +
          fmt(SG.rent(V, i, 7)) +
          ' → <strong>' +
          fmt(rentUp(V, i)) +
          '</strong></p>') +
      (!V.rule.spot ? more(V, i, turn, 'go') : why ? '' : btn('site', tr('Xây nhà'), { cls: 'go', img: 'house1' })) +
      (why ? '<p>' + why + '</p>' : '') +
      (!V.rule.spot && turn && SG.sites(V, 0).indexOf(T[i].g) >= 0
        ? btn('site', tr('Mở bảng xây cả cụm') + ' →', { v: T[i].g, cls: 'lnk' })
        : '') +
      '</div>'
    );
  }
  // đất của bạn, chưa đủ bộ: đã được mấy ô, ô còn thiếu ai giữ; máy giữ thì có nút mở sẵn hộp Giao dịch đúng ô đó
  function need(V, i) {
    const S = SG.SETS[T[i].g],
      mine = S.filter(function (x) {
        return V.owner[x] === 0;
      }).length;
    return (
      '<div class="need" style="--g:' +
      P.gcolor(i) +
      '"><p class="need-h"><b>' +
      tr('Bộ # của bạn: ').replace('#', SG.GROUPS[T[i].g].name) +
      mine +
      '/' +
      S.length +
      '</b>' +
      S.map(function (x) {
        return '<i' + (V.owner[x] === 0 ? ' class="on"' : '') + '></i>';
      }).join('') +
      '</p>' +
      S.filter(function (x) {
        return V.owner[x] !== 0;
      })
        .map(function (x) {
          const o = V.owner[x];
          return (
            '<p><span>' +
            T[x].name +
            '</span>' +
            (o < 0
              ? '<small>' + tr('còn trống') + '</small>'
              : myTurn(V)
                ? '<button type="button" class="cbtn xs line" data-do="trade" data-i="' +
                  x +
                  '" data-v="' +
                  o +
                  '" style="--c:' +
                  col(V, o) +
                  '"><i class="dt"></i><span>' +
                  tr('Gạ đổi với ') +
                  nm(V, o) +
                  '</span></button>'
                : '<span class="by" style="--c:' + col(V, o) + '">' + nm(V, o) + '</span>') +
            '</p>'
          );
        })
        .join('') +
      '<p class="need-f">' +
      (V.rule.spot ? tr('Đủ bộ: thuê đất trống ×2, lên được biệt thự.') : tr('Đủ bộ mới được xây nhà.')) +
      '</p></div>'
    );
  }
  // bản đồ nhỏ của cả bàn cờ: ô i nhấp nháy, chấm tròn là chỗ quân của bạn đang đứng
  P.where = function (V, i) {
    const box = function (k, cls, extra) {
        const c = A.cell(k);
        return (
          '<rect class="' +
          cls +
          '" x="' +
          c.x +
          '" y="' +
          c.y +
          '" width="' +
          c.w +
          '" height="' +
          c.h +
          '"' +
          extra +
          '/>'
        );
      },
      me = A.cell(V.P[0].pos);
    return (
      '<svg class="wh" viewBox="-.35 -.35 12.7 12.7" aria-hidden="true"><rect class="wb" x="-.2" y="-.2" width="12.4" height="12.4" rx=".5"/>' +
      T.map(function (t) {
        return box(t.i, t.price ? 'wt' : 'wo', t.price ? ' fill="' + P.gcolor(t.i) + '"' : '');
      }).join('') +
      box(i, 'wx', ' fill="' + P.gcolor(i) + '"') +
      (V.P[0].out
        ? ''
        : '<circle cx="' + (me.x + me.w / 2) + '" cy="' + (me.y + me.h / 2) + '" r=".42" fill="' + col(V, 0) + '"/>') +
      '</svg>'
    );
  };
  // Sổ Đỏ nhỏ khi rê chuột; map: thêm bản đồ chỉ chỗ, dùng khi hộp thoại đang che bàn cờ
  P.tip = function (V, i, map) {
    const t = T[i],
      o = V.owner[i];
    return t.price
      ? A.deed(i, V, { small: true }) +
          (map ? '<div class="whb">' + P.where(V, i) + '</div>' : '') +
          (o < 0 ? '' : '<p class="ow"><span class="by" style="--c:' + col(V, o) + '">' + nm(V, o) + '</span></p>')
      : '<div class="tipx"><b>' + t.name + '</b><p>' + P.about(V, i) + '</p></div>';
  };

  /* ---------- giao dịch ---------- */
  // báo trước ai sẽ đủ bộ màu sau giao dịch
  function setNotes(V, o) {
    const own = V.owner.slice(),
      out = [];
    o.give.lots.forEach(function (i) {
      own[i] = o.to;
    });
    o.get.lots.forEach(function (i) {
      own[i] = o.from;
    });
    SG.SETS.forEach(function (S, k) {
      [o.from, o.to].forEach(function (p) {
        if (
          !SG.hasSet(V, p, k) &&
          S.every(function (i) {
            return own[i] === p;
          })
        )
          out.push(
            '<span class="' +
              (p === 0 ? 'good' : 'bad') +
              '">' +
              nm(V, p) +
              tr(' sẽ đủ bộ ') +
              SG.GROUPS[k].name +
              '</span>'
          );
      });
    });
    return out.length ? '<p class="sn">' + out.join('') + '</p>' : '';
  }
  // còn nhà thì chưa đổi được: kiểu Sài Gòn xét riêng ô đó, luật gốc xét cả bộ màu
  const canTrade = function (V, i) {
    return (
      T[i].k !== 'st' ||
      !SG.unit(V, i).some(function (x) {
        return V.h[x];
      })
    );
  };
  const MOOD = [
    [0.2, tr('Lắc đầu'), '😠'],
    [0.5, tr('Nhăn mặt'), '😕'],
    [0.8, tr('Đang cân nhắc'), '🤔'],
    [0.999, tr('Gần được rồi'), '🙂'],
    [2, tr('Gật đầu'), '😄']
  ];
  P.mood = function (V, m, o) {
    if (m == null)
      return (
        '<div class="mood wait"><span>🤝</span><b>' + tr('Chọn thứ hai bên đưa ra') + '</b></div>' + setNotes(V, o)
      );
    const k = MOOD.filter(function (x) {
      return m < x[0];
    })[0];
    return (
      '<div class="mood' +
      (m >= 1 ? ' yes' : '') +
      '"><span>' +
      k[2] +
      '</span><div class="mbar"><i style="transform:scaleX(' +
      m.toFixed(3) +
      ')"></i></div><b>' +
      k[1] +
      '</b></div>' +
      setNotes(V, o)
    );
  };
  P.cashLine = function (V, tm) {
    return tm.cash === 0
      ? tr('Không bù tiền')
      : tm.cash > 0
        ? tr('Bạn bù ') + '<b>' + fmt(tm.cash) + '</b>'
        : nm(V, tm.to) + tr(' bù ') + '<b>' + fmt(-tm.cash) + '</b>';
  };
  P.trade = function (V, tm, o, mood) {
    const side = function (p, x, k) {
      const lots = SG.lotsOf(V, p);
      return (
        '<section class="tc"><h4>' +
        face(V, p) +
        (p === 0 ? tr('Bạn đưa') : nm(V, p) + tr(' đưa')) +
        '<small>' +
        fmt(V.P[p].cash) +
        '</small></h4><div class="lots">' +
        lots
          .map(function (i) {
            return canTrade(V, i)
              ? P.lot(V, i, { act: 'pick-' + k, on: x.lots.indexOf(i) >= 0 })
              : '<button type="button" class="lotc off" aria-disabled="true" data-do="locked" data-i="' +
                  i +
                  '" style="--g:' +
                  P.gcolor(i) +
                  '"><i></i><b>' +
                  T[i].name +
                  '</b><small>' +
                  tr('đang có nhà') +
                  '</small></button>';
          })
          .join('') +
        (lots.length ? '' : '<p class="none">' + tr('Chưa có miếng đất nào.') + '</p>') +
        (V.P[p].free.length
          ? '<button type="button" class="lotc fr' +
            (x.free ? ' on' : '') +
            '" aria-pressed="' +
            !!x.free +
            '" data-do="free-' +
            k +
            '" style="--g:#1d4a44"><i>' +
            C.icon('shield') +
            '</i><b>' +
            tr('Giấy bảo lãnh') +
            '</b><small>' +
            x.free +
            '/' +
            V.P[p].free.length +
            '</small></button>'
          : '') +
        '</div></section>'
      );
    };
    const others = SG.alive(V).filter(function (p) {
      return p;
    });
    return (
      '<div class="md trade" role="dialog" aria-modal="true" aria-label="' +
      tr('Giao dịch') +
      '">' +
      close +
      '<header><h2>' +
      tr('Giao dịch với') +
      '</h2><div class="who">' +
      others
        .map(function (p) {
          return (
            '<button type="button" class="' +
            (tm.to === p ? 'on' : '') +
            '" data-do="to" data-v="' +
            p +
            '" aria-pressed="' +
            (tm.to === p) +
            '">' +
            face(V, p) +
            nm(V, p) +
            '</button>'
          );
        })
        .join('') +
      '</div></header>' +
      '<div class="cols">' +
      side(0, o.give, 'give') +
      side(tm.to, o.get, 'get') +
      '</div><label class="cash"><span id="tCash">' +
      P.cashLine(V, tm) +
      '</span><span class="rg"><small>' +
      nm(V, tm.to) +
      tr(' bù') +
      '</small><input type="range" id="tRange" min="' +
      -Math.floor(V.P[tm.to].cash / 100) * 100 +
      '" max="' +
      Math.floor(V.P[0].cash / 100) * 100 +
      '" step="100" value="' +
      tm.cash +
      '" aria-label="' +
      tr('Tiền bù') +
      '"><small>' +
      tr('Bạn bù') +
      '</small></span></label>' +
      '<div id="tMood">' +
      P.mood(V, mood, o) +
      '</div>' +
      (tm.counter
        ? '<div class="ctr">' +
          face(V, tm.to) +
          '<p>' +
          P.counter(V, o, tm.counter) +
          '</p>' +
          btn('counter', tr('Đồng ý'), { cls: 'go', ic: 'check' }) +
          btn('nocounter', tr('Thôi bỏ'), { cls: 'line' }) +
          '</div>'
        : '<footer>' +
          btn('clear', tr('Xóa hết'), { cls: 'line' }) +
          btn('send', tr('Gửi đề nghị'), { cls: 'go', ic: 'swap' }) +
          '</footer>') +
      '</div>'
    );
  };
  P.counter = function (V, o, c) {
    const d = c.give.cash - c.get.cash - (o.give.cash - o.get.cash);
    return (
      '“' +
      (c.give.cash > o.give.cash
        ? tr('Bù thêm ') + fmt(d) + tr(' nữa là tui gật đầu liền!')
        : tr('Tui bớt phần bù lại ') + fmt(d) + tr(' thì tui chịu!')) +
      '”'
    );
  };
  // máy gạ người chơi: o.from là máy, o.to = 0
  P.offer = function (V) {
    const o = V.offer,
      box = function (x) {
        return (
          '<div class="lots">' +
          x.lots
            .map(function (i) {
              return P.lot(V, i);
            })
            .join('') +
          (x.cash
            ? '<span class="lotc cashc"><i>' +
              A.icon('tax') +
              '</i><b>' +
              tr('Tiền mặt') +
              '</b><small>' +
              fmt(x.cash) +
              '</small></span>'
            : '') +
          (x.free
            ? '<span class="lotc fr" style="--g:#1d4a44"><i>' +
              C.icon('shield') +
              '</i><b>' +
              tr('Giấy bảo lãnh') +
              '</b><small>' +
              x.free +
              '</small></span>'
            : '') +
          '</div>'
        );
      };
    return (
      '<div class="md trade offer" role="dialog" aria-modal="true" aria-label="' +
      tr('Đề nghị giao dịch') +
      '"><header>' +
      face(V, o.from) +
      '<div><h2>' +
      nm(V, o.from) +
      tr(' muốn đổi với bạn') +
      '</h2><p>' +
      tr('Xem kỹ hai bên rồi trả lời.') +
      '</p></div></header><div class="cols"><section class="tc in"><h4>' +
      tr('Bạn nhận') +
      '</h4>' +
      box(o.give) +
      '</section><section class="tc outg"><h4>' +
      tr('Bạn đưa') +
      '</h4>' +
      box(o.get) +
      '</section></div>' +
      setNotes(V, o) +
      '<footer>' +
      btn('refuse', tr('Từ chối'), { cls: 'line' }) +
      btn('accept', tr('Đồng ý'), { cls: 'go', ic: 'check' }) +
      '</footer></div>'
    );
  };

  /* ---------- hết ván ---------- */
  // ba tem danh hiệu của ván; chưa ai trả thuê hay chưa ai vào khám thì bỏ tem đó
  const funny = function (V) {
    const best = function (list) {
        const top = Math.max.apply(null, list);
        return top > 0
          ? list.reduce(function (a, x, p) {
              return x === top ? a.concat(p) : a;
            }, [])
          : [];
      },
      names = function (W) {
        return W.map(function (p) {
          return nm(V, p);
        }).join(', ');
      },
      got = best(V.tally.got),
      jail = best(V.tally.jail),
      lot = Object.keys(V.tally.lot).sort(function (a, b) {
        return V.tally.lot[b] - V.tally.lot[a] || a - b;
      })[0],
      box = function (ic, label, who, num) {
        return '<p>' + A.icon(ic) + '<b>' + label + '</b><small>' + who + '</small><em>' + num + '</em></p>';
      };
    return (
      '<div class="fun">' +
      (got.length ? box('crown', tr('Vua Thu Thuê'), names(got), fmt(V.tally.got[got[0]])) : '') +
      (lot ? box('shops', tr('Phố Hốt Bạc'), T[lot].name, fmt(V.tally.lot[lot])) : '') +
      (jail.length
        ? box(
            'cell',
            tr('Khách Quen Chí Hòa'),
            names(jail),
            V.tally.jail[jail[0]] + tr(' lần', V.tally.jail[jail[0]] > 1 ? 'times' : 'time')
          )
        : '') +
      '</div>'
    );
  };
  P.end = function (V) {
    const R = V.result,
      W = R.winners,
      win = W.indexOf(0) >= 0,
      rounds = V.cap ? Math.min(V.round, V.cap) : V.round;
    const head =
      W.length > 1
        ? tr('Đồng hạng nhất: ') +
          W.map(function (p) {
            return nm(V, p);
          }).join(', ')
        : win
          ? tr('Bạn thắng!')
          : nm(V, W[0]) + tr(' thắng');
    return (
      '<div class="md end' +
      (win ? ' win' : '') +
      '" role="dialog" aria-modal="true" aria-label="' +
      tr('Kết quả') +
      '">' +
      close +
      '<div class="eh"><i class="rib"></i>' +
      face(V, W[0], 'xl') +
      '<div><h2>' +
      head +
      '</h2><p>' +
      (R.reason === 'last_survivor' ? tr('Người cuối cùng còn trụ lại, sau ') : tr('Nhiều tài sản nhất sau ')) +
      rounds +
      tr(' vòng.') +
      '</p></div></div><ol class="rk">' +
      R.rank
        .map(function (r) {
          return (
            '<li class="' +
            (r.p === 0 ? 'me' : '') +
            '"><b class="no' +
            (r.no < 4 ? ' m' + r.no : '') +
            '">' +
            r.no +
            '</b>' +
            face(V, r.p) +
            '<span>' +
            nm(V, r.p) +
            '</span><em' +
            (r.out ? ' class="bust"' : '') +
            '>' +
            (r.out ? tr('Phá sản') : fmt(r.worth)) +
            '</em></li>'
          );
        })
        .join('') +
      '</ol>' +
      funny(V) +
      '<footer><button type="button" class="cbtn line" data-act="close">' +
      tr('Xem bàn') +
      '</button><button type="button" class="cbtn line" data-act="lobby">' +
      tr('Đổi thiết lập') +
      '</button><button type="button" class="cbtn go" data-act="new">' +
      tr('Ván mới') +
      '</button></footer></div>'
    );
  };
})(window);
