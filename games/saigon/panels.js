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
    return SG.CHARS[V.P[p].ch].a;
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
      '<span>' +
      label +
      '</span></button>'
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
  P.buy = function (V) {
    const i = V.P[V.cur].pos,
      t = T[i],
      short = t.price - V.P[0].cash;
    return (
      '<div class="pn buy" role="dialog" aria-label="' +
      t.name +
      '">' +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r"><h3>' +
      tr('Mua ') +
      t.name +
      '?</h3><p class="mn">' +
      tr('Bạn đang có ') +
      '<b>' +
      fmt(V.P[0].cash) +
      '</b></p>' +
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

  /* ---------- đấu giá nhanh ---------- */
  P.auction = function (V, o) {
    const U = V.auc,
      i = U.i,
      mine = U.turn === 0 && U.in[0] && !o.busy,
      done = o.done;
    return (
      '<div class="pn auc" role="dialog" aria-label="' +
      tr('Đấu giá') +
      '">' +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r"><h3>' +
      tr('Đấu giá ') +
      T[i].name +
      '</h3><div class="abid"><small>' +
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
  P.bus = function (V) {
    const pos = V.P[0].pos;
    return (
      '<div class="pn slim" role="dialog" aria-label="' +
      tr('Xe Lam') +
      '"><h3>' +
      A.icon('bus') +
      tr('Xe Lam: chọn quãng đường') +
      '</h3><div class="pn-b col">' +
      SG.busSteps(V)
        .map(function (s) {
          const i = (pos + s) % 40;
          return btn('bus', tr('Đi ') + s + ' → ' + T[i].name, { v: s, cls: 'pick' });
        })
        .join('') +
      '</div></div>'
    );
  };
  P.any = function () {
    return (
      '<div class="pn slim" role="dialog" aria-label="' +
      tr('Ba viên giống nhau') +
      '"><h3>' +
      A.icon('dice') +
      tr('Ba viên giống nhau!') +
      '</h3><p>' +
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
      '"><h3>' +
      A.icon('lamp') +
      tr('Mở Lễ Hội ở đâu? Tiền thuê ×2') +
      '</h3><div class="lots">' +
      lots
        .map(function (i) {
          return P.lot(V, i, { act: 'fest', extra: fmt(SG.rent(V, i, 7) * 2) });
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
      '<div class="pn" role="dialog" aria-label="' +
      T[i].name +
      '">' +
      A.deed(i, V, { small: true }) +
      '<div class="pn-r"><h3>' +
      T[i].name +
      tr(' đang thế chấp') +
      '</h3><p>' +
      tr('Đất vừa về tay bạn còn cầm ở ngân hàng. Chọn một cách:') +
      '</p><div class="pn-b col">' +
      btn('redeemnow', tr('Chuộc luôn: ') + fmt(red), { cls: 'go', off: V.P[0].cash < red }) +
      btn('keepmort', tr('Giữ thế chấp, nộp phí ') + fmt(fee), { cls: 'line' }) +
      '</div></div></div>'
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
    groups.sort(function (a, b) {
      return (b.set ? 1 : 0) - (a.set ? 1 : 0);
    });
    const row = function (i, G) {
      let b = '';
      if (mine) {
        if (V.mort[i])
          b = btn('redeem', tr('Chuộc ') + fmt(SG.redeemCost(i)), {
            i: i,
            cls: 'xs',
            off: V.P[0].cash < SG.redeemCost(i)
          });
        else {
          if (G.set)
            b += btn('build', V.h[i] === 4 ? tr('+ Biệt thự') : tr('+ Nhà'), {
              i: i,
              img: V.h[i] === 4 ? 'hotel' : 'house',
              cls: 'xs go',
              off: !!SG.whyNotBuild(V, 0, i),
              title: fmt(T[i].build)
            });
          if (V.h[i])
            b += btn('sell', tr('− Nhà'), {
              i: i,
              cls: 'xs line',
              off: !SG.sellPlan(V, 0, i).ok,
              title: '+' + fmt(T[i].build / 2)
            });
          else
            b += btn('mortgage', tr('Thế chấp ') + '+' + fmt(SG.mortVal(i)), {
              i: i,
              cls: 'xs line',
              off: !!SG.whyNotMortgage(V, 0, i)
            });
        }
      }
      return (
        '<li class="' +
        (V.mort[i] ? 'mt' : '') +
        '"><button type="button" class="an" data-do="tile" data-i="' +
        i +
        '">' +
        T[i].name +
        mini(V.h[i]) +
        '</button><small>' +
        (V.mort[i]
          ? tr('Đang thế chấp')
          : tr('Thuê ') +
            (T[i].k === 'ut'
              ? SG.sib(i).every(function (x) {
                  return V.owner[x] === p;
                })
                ? tr('100đ × xúc xắc')
                : tr('40đ × xúc xắc')
              : fmt(SG.rent(V, i, 7)))) +
        '</small><span class="ab">' +
        b +
        '</span></li>'
      );
    };
    const short = d ? d.amt - X.cash : 0;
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
          (short > 0 && SG.liquid(V, 0) < d.amt
            ? '<small>' +
              tr('Bán hết nhà và thế chấp hết đất vẫn không đủ. Còn cách giao dịch, hoặc phá sản.') +
              '</small>'
            : '') +
          btn('paydebt', tr('Trả nợ'), { cls: 'go', off: short > 0 }) +
          btn('trade', tr('Giao dịch'), { cls: 'line', ic: 'swap' }) +
          btn('bankrupt', tr('Phá sản'), { cls: 'line', off: SG.liquid(V, 0) >= d.amt }) +
          '</div>'
        : '') +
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
      '<p class="ow">' +
      (o < 0
        ? tr('Chưa ai mua')
        : '<span class="by" style="--c:' + col(V, o) + '">' + tr('Chủ: ') + nm(V, o) + '</span>') +
      '</p>' +
      siblings(V, i) +
      '</div>'
    );
  };
  P.tip = function (V, i) {
    const t = T[i],
      o = V.owner[i];
    return t.price
      ? A.deed(i, V, { small: true }) +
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
  const canTrade = function (V, i) {
    return (
      T[i].k !== 'st' ||
      !SG.sib(i).some(function (x) {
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
      '<div class="eh">' +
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
            '"><b>' +
            r.no +
            '</b>' +
            face(V, r.p) +
            '<span>' +
            nm(V, r.p) +
            '</span><em>' +
            (r.out ? tr('Phá sản') : fmt(r.worth)) +
            '</em></li>'
          );
        })
        .join('') +
      '</ol><footer><button type="button" class="cbtn line" data-act="close">' +
      tr('Xem bàn') +
      '</button><button type="button" class="cbtn line" data-act="lobby">' +
      tr('Đổi thiết lập') +
      '</button><button type="button" class="cbtn go" data-act="new">' +
      tr('Ván mới') +
      '</button></footer></div>'
    );
  };
})(window);
