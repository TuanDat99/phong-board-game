/* Bàn cờ bóng của SaiGonMonopoly: một bản kế toán viết riêng, dựng lại ván chỉ từ các sự kiện G.ev rồi so với ván thật.
   Bắt hai loại lỗi: tiền, đất, nhà đổi mà không có sự kiện (giao diện sẽ hiện sai) và số tiền tính sai so với sách luật.
   Dùng: const see = shadow(G); … mỗi nước đi: see(G, G.ev, 'nhãn'); G.ev = []; */
'use strict';
const assert = require('node:assert');
const { SG } = require('./saigon-referee.js');
const T = SG.TILES,
  CARDS = SG.CARDS,
  eq = assert.strictEqual,
  is = assert.ok;
const BUILD = 5; // nấc biệt thự

function shadow(G0) {
  const S = JSON.parse(JSON.stringify(G0)),
    rule = S.rule,
    owed = [], // nợ phải trả theo luật
    due = [], // tiền phải nhận theo luật
    fees = []; // lần nhận đất đang thế chấp chưa thu phí 10%: 'người:ô'
  let dice = { sum: S.sum },
    again = 0,
    how = '',
    sold = 0,
    bid = 0,
    turn = S.cur,
    may = true, // còn được tung không
    pairs = S.dbl,
    jailed = false, // ra đôi lần ba: việc kế tiếp phải là vào khám
    drawn = null,
    round = S.round,
    gone = false; // người đang đi vừa phá sản
  S.debts.forEach((d) => owed.push({ p: d.p, to: d.to, amt: d.amt, why: d.why }));
  const free = (d) => CARDS.findIndex((c) => c.d === d && c.e[0] === 'free'),
    kin = (i) =>
      T.map((t, k) => k).filter((k) => (T[i].k === 'st' ? T[k].g === T[i].g && T[k].k === 'st' : T[k].k === T[i].k)),
    whole = (i) => kin(i).every((k) => S.owner[k] === S.owner[i]),
    joint = (i) => (rule.spot ? [i] : kin(i)), // các ô phải hết nhà mới cầm, mới đổi được ô i
    pass = (i, q) => {
      S.owner[i] = q;
      if (S.mort[i]) fees.push(q + ':' + i);
    },
    owe = (p, to, amt, why) => amt && owed.push({ p, to, amt, why }),
    alive = () => S.P.map((_, p) => p).filter((p) => !S.P[p].out);
  // tiền thuê theo sách luật, tính trên bàn bóng
  function rent(i) {
    const t = T[i],
      n = kin(i).filter((k) => S.owner[k] === S.owner[i]).length;
    let r;
    if (t.k === 'rr') r = [0, 250, 500, 1000, 2000][n] * (how === 'rr2' ? 2 : 1);
    else if (t.k === 'ut') r = how === 'ut10' ? again * 100 : dice.sum * (n === 2 ? 100 : 40);
    else r = t.rent[S.h[i]] * (!S.h[i] && whole(i) ? 2 : 1);
    return S.fest === i ? r * 2 : r;
  }
  const act = {
    roll(e) {
      e.d.slice(0, 2).forEach((x) => is(x >= 1 && x <= 6));
      const a = e.d[0],
        b = e.d[1],
        c = e.d[2];
      // lá "tiện ích gần nhất": tung lại hai viên chỉ để tính tiền, không đụng tới lần tung chính
      if (e.util) {
        again = a + b;
        return;
      }
      eq(e.p, turn, 'tung khi chưa tới lượt');
      if (S.P[e.p].jail) {
        eq(e.jail, S.P[e.p].jail);
        if (a !== b && e.jail < 3) S.P[e.p].jail++;
      } else {
        is(c == null || rule.speed, 'viên thứ ba khi đã tắt');
        eq(!!e.triple, a === b && c === String(a));
        eq(!!e.dbl, a === b && !e.triple);
      }
      is(may, 'tung khi không còn lượt tung');
      const out = !S.P[e.p].jail && e.jail == null;
      if (out && e.dbl) pairs++;
      may = out && !!e.dbl && pairs < 3;
      jailed = out && !!e.dbl && pairs >= 3;
      dice = { sum: a + b + (/^\d$/.test(c) ? +c : 0), d: e.d, triple: e.triple, lam: c === 'lam', lord: c === 'lord' };
    },
    move(e) {
      const P = S.P[e.p];
      eq(e.from, P.pos, 'đi từ ô khác chỗ đang đứng');
      eq((e.from + e.steps + 40) % 40, e.to);
      is(!P.jail && !jailed, 'đáng lẽ ở trong khám mà lại đi');
      // số bước và ô đến phải đúng thứ vừa tung hoặc vừa rút
      const ahead = (ok) => {
          let k = 1;
          while (k < 41 && !ok((e.from + k) % 40)) k++;
          return k;
        },
        c = drawn ? drawn.e : [];
      if (e.how === 'any') is(dice.triple, 'đi tuỳ ý khi không có ba viên giống nhau');
      else if (e.how === 'lord') {
        is(dice.lord, 'đi nước Phú Hộ khi không ra mặt đó');
        const bare = T.some((t, i) => t.price && S.owner[i] < 0 && i !== e.from);
        eq(
          e.steps,
          ahead((i) => T[i].price && (bare ? S.owner[i] < 0 : S.owner[i] !== e.p && !S.mort[i])),
          'ô đến của Phú Hộ'
        );
      } else if (e.how === 'back') eq(e.steps, -c[1]);
      else if (e.how === 'rr2' || (e.how === 'card' && c[0] === 'rrfest'))
        eq(
          e.steps,
          ahead((i) => T[i].k === 'rr')
        );
      else if (e.how === 'ut10')
        eq(
          e.steps,
          ahead((i) => T[i].k === 'ut')
        );
      else if (e.how === 'card')
        eq(
          e.steps,
          ahead((i) => i === c[1])
        );
      else if (dice.lam) is([dice.d[0], dice.d[1], dice.sum].includes(e.steps), 'bước đi Xe Lam');
      else eq(e.steps, dice.sum, 'số bước khác tổng vừa tung');
      if (e.how === 'any') may = false;
      P.pos = e.to;
      how = e.how;
      if (e.steps > 0 && e.from + e.steps >= 40)
        if (S.cap || !rule.spot || round <= 60)
          // Tới Cùng kiểu Sài Gòn: từ vòng 61 không còn tiền qua Bến Thành
          due.push({ p: e.p, why: 'go', amt: e.to === 0 && rule.go2 ? 4000 : 2000 });
    },
    land(e) {
      const t = T[e.i];
      eq(e.i, S.P[e.p].pos);
      if (t.k === 'tax') owe(e.p, -1, t.amt, 'tax');
      if (t.k === 'park' && rule.pot && S.pot) due.push({ p: e.p, why: 'pot', amt: S.pot });
    },
    rent(e) {
      eq(e.i, S.P[e.p].pos);
      eq(e.to, S.owner[e.i]);
      is(e.to >= 0 && e.to !== e.p && !S.mort[e.i], 'thu tiền thuê sai chỗ');
      eq(e.amt, rent(e.i), 'tiền thuê ' + T[e.i].name);
      owe(e.p, e.to, e.amt, 'rent');
    },
    free(e) {
      is(S.owner[e.i] >= 0 && S.mort[e.i], 'miễn tiền thuê mà ô không thế chấp');
    },
    pay(e) {
      const k = owed.findIndex((d) => d.p === e.p && d.to === e.to && d.amt === e.amt && d.why === e.why);
      if (e.why === 'mort') {
        // đã nhận là nợ phí, đem lô đó đổi cho người khác trước khi trả cũng vẫn phải trả; mỗi lần nhận thu một lần
        const f = fees.indexOf(e.p + ':' + e.i);
        is(f >= 0, 'thu phí đất thế chấp vô cớ');
        fees.splice(f, 1);
        eq(e.amt, Math.round(T[e.i].price * 0.05), 'phí nhận đất thế chấp');
      } else {
        is(k >= 0, 'trả một khoản không có trong luật: ' + JSON.stringify(e));
        owed.splice(k, 1);
      }
      S.P[e.p].cash -= e.amt;
      is(S.P[e.p].cash >= 0, 'trả quá số tiền đang có');
      if (e.to >= 0) S.P[e.to].cash += e.amt;
      else if (rule.pot && e.why !== 'mort') S.pot += e.amt;
    },
    cash(e) {
      if (e.why === 'sell') {
        eq(e.amt, sold, 'tiền bán nhà');
        sold = 0;
      } else if (e.why !== 'mort') {
        const k = due.findIndex((d) => d.p === e.p && d.why === e.why && d.amt === e.amt);
        is(k >= 0, 'nhận một khoản không có trong luật: ' + JSON.stringify(e));
        due.splice(k, 1);
        if (e.why === 'pot') S.pot = 0;
      } else {
        eq(e.amt, last.i >= 0 && T[last.i].price / 2);
      }
      S.P[e.p].cash += e.amt;
    },
    card(e) {
      const c = CARDS[e.id],
        k = c.e[0],
        v = c.e[1],
        rest = alive().filter((q) => q !== e.p);
      drawn = c;
      eq(S.decks[c.d].shift(), e.id, 'rút không đúng lá trên cùng');
      eq(T[S.P[e.p].pos].k, c.d, 'rút lá ở ô không có chồng bài đó');
      if (k === 'free') S.P[e.p].free.push(c.d);
      else S.decks[c.d].push(e.id);
      if (k === 'get' || k === 'rrfest') due.push({ p: e.p, why: 'card', amt: v });
      if (k === 'pay') owe(e.p, -1, v, 'card');
      if (k === 'each') rest.forEach((q) => owe(e.p, q, v, 'card'));
      if (k === 'from') rest.forEach((q) => owe(q, e.p, v, 'card'));
      if (k === 'fix')
        owe(
          e.p,
          -1,
          S.h.reduce((s, h, i) => s + (S.owner[i] !== e.p ? 0 : h === BUILD ? c.e[2] : h * v), 0),
          'card'
        );
    },
    jail(e) {
      if (jailed) eq(e.why, 'dbl', 'ba lần đôi mà không vào khám vì đôi');
      else if (e.why === 'tile') eq(T[S.P[e.p].pos].k, 'gojail');
      else eq(drawn && drawn.e[0], 'jail', 'vào khám vô cớ');
      jailed = may = false;
      S.P[e.p].pos = 10;
      S.P[e.p].jail = 1;
    },
    free1(e) {
      const P = S.P[e.p];
      is(P.jail, 'ra khám khi không ở khám');
      P.jail = 0;
      if (e.how === 'card') {
        const d = P.free.pop();
        is(d, 'dùng giấy bảo lãnh không có');
        S.decks[d].push(free(d));
      }
      if (e.how === 'pay' || e.how === 'fine') owe(e.p, -1, 500, 'jail');
    },
    fest(e) {
      is(rule.fest && S.owner[e.i] === e.p && !S.mort[e.i] && e.i !== S.fest, 'mở lễ hội sai ô');
      S.fest = e.i;
    },
    bid(e) {
      is(e.amt > bid && e.amt <= S.P[e.p].cash && !S.P[e.p].out, 'trả giá sai');
      bid = e.amt;
    },
    auc() {
      bid = 0;
    },
    buy(e) {
      eq(S.owner[e.i], -1, 'mua ô đã có chủ');
      eq(e.amt, e.how === 'auc' ? bid : T[e.i].price, 'giá mua');
      if (e.how !== 'auc') eq(e.i, S.P[e.p].pos);
      S.owner[e.i] = e.p;
      S.P[e.p].cash -= e.amt;
    },
    build(e) {
      eq(S.owner[e.i], e.p, 'xây trên đất người khác');
      if (rule.spot) {
        eq(S.P[e.p].pos, e.i, 'xây ở ô không đứng');
        is(!S.mort[e.i], 'xây trên ô đang thế chấp');
        if (S.h[e.i] === 4) is(whole(e.i), 'lên biệt thự khi chưa đủ bộ');
        else is(S.h[e.i] < round, 'vòng ' + round + ' mà xây nhà thứ ' + (S.h[e.i] + 1));
      } else {
        is(whole(e.i) && !kin(e.i).some((k) => S.mort[k]), 'xây khi chưa đủ bộ');
        is(
          kin(e.i).every((k) => S.h[k] >= S.h[e.i]),
          'xây không đều'
        );
      }
      eq(e.h, ++S.h[e.i]);
      eq(e.amt, T[e.i].build);
      S.P[e.p].cash -= e.amt;
    },
    sell(e) {
      eq(e.from, S.h[e.i]);
      // thiếu nhà để hạ biệt thự thì cả bộ hạ chung, ô nhỏ có thể được thêm nhà: cộng trừ theo từng ô
      sold += ((e.from - e.h) * T[e.i].build) / 2;
      S.h[e.i] = e.h;
    },
    mort(e) {
      is(S.owner[e.i] === e.p && !S.mort[e.i] && !joint(e.i).some((k) => S.h[k]), 'thế chấp sai');
      S.mort[e.i] = true;
      if (S.fest === e.i) S.fest = -1;
    },
    redeem(e) {
      is(S.owner[e.i] === e.p && S.mort[e.i], 'chuộc sai');
      eq(e.amt, Math.round(T[e.i].price * 0.55), 'giá chuộc');
      S.mort[e.i] = false;
      S.P[e.p].cash -= e.amt;
      const f = fees.indexOf(e.p + ':' + e.i);
      if (f >= 0) fees.splice(f, 1);
    },
    trade(e) {
      const o = e.o,
        A = S.P[o.from],
        B = S.P[o.to];
      [
        [o.give, o.from],
        [o.get, o.to]
      ].forEach(([x, p]) =>
        x.lots.forEach((i) => {
          eq(S.owner[i], p, 'đổi đất không phải của mình');
          is(!joint(i).some((k) => S.h[k]), 'đổi đất còn nhà');
        })
      );
      is(o.give.cash <= A.cash && o.get.cash <= B.cash, 'bù quá số tiền đang có');
      A.cash += o.get.cash - o.give.cash;
      B.cash += o.give.cash - o.get.cash;
      for (let k = 0; k < o.give.free; k++) B.free.push(A.free.pop());
      for (let k = 0; k < o.get.free; k++) A.free.push(B.free.pop());
      o.give.lots.forEach((i) => pass(i, o.to));
      o.get.lots.forEach((i) => pass(i, o.from));
    },
    out(e) {
      const P = S.P[e.p],
        mine = T.map((_, i) => i).filter((i) => S.owner[i] === e.p),
        d = owed.find((x) => x.p === e.p && x.to === e.to) || { amt: Infinity };
      let cash = P.cash;
      mine.forEach((i) => {
        cash += (S.h[i] * (T[i].build || 0)) / 2;
        S.h[i] = 0;
      });
      is(cash + mine.reduce((s, i) => s + (S.mort[i] ? 0 : T[i].price / 2), 0) < d.amt, 'phá sản khi vẫn đủ tài sản');
      if (e.to >= 0) {
        S.P[e.to].cash += cash;
        S.P[e.to].free = S.P[e.to].free.concat(P.free);
        mine.forEach((i) => pass(i, e.to));
      } else {
        P.free.forEach((x) => S.decks[x].push(free(x)));
        mine.forEach((i) => {
          S.owner[i] = -1;
          S.mort[i] = false;
          if (S.fest === i) S.fest = -1;
        });
      }
      Object.assign(P, { cash: 0, free: [], out: true, jail: 0 });
      if (e.p === turn) gone = true;
      for (let k = owed.length - 1; k >= 0; k--) if (owed[k].p === e.p || owed[k].to === e.p) owed.splice(k, 1);
    },
    round(e) {
      eq(e.n, round + 1, 'nhảy vòng');
      round = e.n;
    },
    turn(e) {
      let q = turn;
      do q = (q + 1) % S.n;
      while (S.P[q].out);
      eq(e.p, q, 'sai thứ tự lượt');
      turn = q;
      is(!may || gone, 'hết lượt khi vẫn còn được tung');
      may = true;
      gone = false;
      pairs = 0;
    }
  };
  let last = {};
  return function (G, evs, tag) {
    evs.forEach((e) => {
      try {
        if (act[e.t]) act[e.t](e);
      } catch (x) {
        x.message = tag + ' [bàn bóng, ' + JSON.stringify(e).slice(0, 160) + '] ' + x.message;
        throw x;
      }
      last = e;
    });
    const same = (a, b, what) => assert.deepStrictEqual(a, b, tag + ' [bàn bóng] lệch ' + what);
    same(G.owner, S.owner, 'chủ đất');
    same(G.h, S.h, 'nhà');
    same(G.mort, S.mort, 'thế chấp');
    same(G.decks, S.decks, 'chồng bài');
    ['cash', 'pos', 'jail', 'out', 'free'].forEach((k) =>
      same(
        G.P.map((P) => P[k]),
        S.P.map((P) => P[k]),
        k
      )
    );
    eq(G.pot, S.pot, tag + ' [bàn bóng] lệch hũ');
    eq(G.fest, S.fest, tag + ' [bàn bóng] lệch lễ hội');
    is(!due.length, tag + ' [bàn bóng] còn tiền chưa nhận ' + JSON.stringify(due));
    if (G.phase !== 'over') {
      const list = (a) => a.map((d) => [d.p, d.to, d.amt, d.why].join()).sort();
      same(list(G.debts.filter((d) => d.why !== 'mort')), list(owed), 'sổ nợ');
    }
  };
}
module.exports = { shadow };
