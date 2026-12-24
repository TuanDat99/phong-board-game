/* Soi các bảng (popup) của SaiGonMonopoly mà không cần trình duyệt: dựng đúng HTML người chơi sẽ thấy từ panels.js, rồi
     1. bấm thử TỪNG nút trên một bản sao của ván: nút sáng phải làm được, nút mờ phải bị luật từ chối;
     2. đọc từng con số trên bảng, so với số tự tính lại ở đây;
     3. bảng nào mở phải đúng với việc ván đang chờ.
   Dùng: const bad = inspect(G) khi SG.actor(G) === 0; trả về danh sách chỗ sai (rỗng là ổn). */
'use strict';
const path = require('path');
const assert = require('node:assert');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { SG, sound, verdict } = require('./saigon-referee.js');
const { shadow } = require('./saigon-shadow.js');
globalThis.Common = globalThis.Common || { icon: () => '<svg></svg>' };
globalThis.window = globalThis; // hai file vẽ này viết cho trình duyệt
globalThis.tr = globalThis.tr || ((s) => s); // chữ gốc tiếng Việt
require(path.join(__dirname, '..', 'games', 'saigon', 'art.js'));
require(path.join(__dirname, '..', 'games', 'saigon', 'panels.js'));
delete globalThis.window;
const P = globalThis.SGPanel,
  T = SG.TILES;

const text = (h) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ';

// mọi nút trong HTML: việc, ô, giá trị, có mờ không
function buttons(html) {
  return (html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) || []).map((b) => {
    const at = (k) => (new RegExp('\\s' + k + '="([^"]*)"').exec(b) || [])[1];
    return {
      act: at('data-do'),
      i: at('data-i') == null ? null : +at('data-i'),
      v: at('data-v') == null ? null : +at('data-v'),
      off: /\boff\b/.test(at('class') || '') || at('aria-disabled') === 'true',
      say: text(b)
    };
  });
}
// nút nào gọi nước nào: chép lại đúng như hàm click() trong ui.js
const PRESS = {
  roll: (G) => SG.roll(G),
  payjail: (G) => SG.payJail(G),
  usefree: (G) => SG.useFree(G),
  buy: (G) => SG.buy(G),
  decline: (G) => SG.decline(G),
  bid: (G, b) => SG.bid(G, 0, G.auc.bid + b.v),
  pass: (G) => SG.pass(G, 0),
  bus: (G, b) => SG.bus(G, b.v),
  fest: (G, b) => SG.setFest(G, b.i),
  redeemnow: (G) => SG.keepMort(G, true),
  keepmort: (G) => SG.keepMort(G, false),
  // nút có số nấc (bảng xây kiểu Sài Gòn) phải lên đúng tới nấc đó và trả đúng số tiền ghi trên nút
  build: (G, b) => {
    const cash = G.P[0].cash,
      price = /([\d.]+)đ/.exec(b.say),
      try1 = JSON.parse(JSON.stringify(G)); // không lên được tới nấc đó thì không xây gì cả
    for (const g of [try1, G]) {
      let r = SG.build(g, 0, b.i);
      while (r.ok && g.h[b.i] < b.v) r = SG.build(g, 0, b.i);
      if (!r.ok) return r;
    }
    if (price && +price[1].replace(/\./g, '') !== cash - G.P[0].cash)
      return { ok: false, msg: 'ghi ' + price[0] + ' mà trừ ' + (cash - G.P[0].cash) };
    return { ok: true };
  },
  sell: (G, b) => SG.sell(G, 0, b.i),
  mortgage: (G, b) => SG.mortgage(G, 0, b.i),
  redeem: (G, b) => SG.redeem(G, 0, b.i),
  paydebt: (G) => SG.payDebt(G),
  // làm trọn các bước gợi ý rồi trả nợ: bước nào bị từ chối, hay làm hết mà vẫn thiếu, đều là gợi ý sai
  'apply-plan': (G) => {
    for (const s of G.debts.length ? SG.rescuePlan(G, 0, G.debts[0].amt).steps : []) {
      const r = SG[s.act](G, 0, s.i);
      if (!r.ok) return r;
    }
    return SG.payDebt(G);
  },
  bankrupt: (G) => SG.bankrupt(G),
  accept: (G) => SG.answer(G, true),
  refuse: (G) => SG.answer(G, false)
};

/* bảng phải mở ở ván này, khi tới lượt người 0 quyết định (đúng thứ tự ưu tiên của sheet() và prompt() trong ui.js) */
function open(G) {
  if (G.offer) return { kind: 'offer', html: P.offer(G) };
  if (G.auc) return { kind: 'auction', html: P.auction(G, { busy: false, done: '' }) };
  if (G.phase === 'debt') return { kind: 'debt', html: P.assets(G, 0, { debt: G.debts[0] }) };
  if (/^(buy|bus|any|fest|mort)$/.test(G.phase)) return { kind: G.phase, html: P[G.phase](G) };
  if (G.phase === 'roll' && G.P[0].jail) return { kind: 'jail', html: P.jail(G) };
  return { kind: 'assets', html: P.assets(G, 0, { debt: null }) }; // roll, end: bảng Nhà đất mở bằng nút trên thanh dưới
}

// tiền thuê tự tính lại
const kin = (i) => T.map((t, k) => k).filter((k) => T[k].k === T[i].k && T[k].g === T[i].g);
const rate = (G, i) => (kin(i).every((k) => G.owner[k] === G.owner[i]) ? 100 : 40) * (G.fest === i ? 2 : 1); // tiện ích: mỗi điểm xúc xắc
function rent(G, i) {
  const o = G.owner[i],
    n = kin(i).filter((k) => G.owner[k] === o).length,
    base =
      T[i].k === 'rr'
        ? 125 * 2 ** n
        : T[i].k === 'ut'
          ? 0
          : T[i].rent[G.h[i]] * (!G.h[i] && n === kin(i).length ? 2 : 1);
  return G.fest === i ? base * 2 : base;
}

// bấm từng nút trên bản sao: nút sáng thì luật phải cho, nút mờ thì luật phải từ chối, có lý do, và ván y nguyên
function press(G, list, kind, say) {
  const was = JSON.stringify(G);
  list.forEach((b) => {
    const f = PRESS[b.act];
    if (!f) return;
    const H = JSON.parse(was),
      r = f(H, b);
    if (!b.off && !r.ok) say(kind + ': nút “' + b.act + '” sáng mà bấm bị từ chối: ' + r.msg);
    if (b.off && r.ok) say(kind + ': nút “' + b.act + '” mờ mà luật cho làm');
    if (!r.ok && !r.msg) say(kind + ': nút “' + b.act + '” bị từ chối mà không nói lý do');
    if (!r.ok && JSON.stringify(H) !== was) say(kind + ': nút “' + b.act + '” bị từ chối mà ván vẫn đổi');
  });
}
/* bảng Nhà đất của mình mở được bất cứ lúc nào, kể cả lượt người khác: nút nào sáng phải đúng là lúc đó làm được */
function inspectAssets(G) {
  const bad = [],
    debt = SG.actor(G) === 0 && G.phase === 'debt' ? G.debts[0] : null;
  press(G, buttons(P.assets(G, 0, { debt })), 'nhà đất lúc ' + G.phase + (SG.actor(G) ? ' của người khác' : ''), (m) =>
    bad.push(m)
  );
  return bad;
}

/* bảng Giao dịch với từng người: lô nào chọn được phải đúng là lô luật cho đổi, lô khoá phải đúng là lô đang vướng nhà */
function inspectTrade(G) {
  const bad = [];
  G.P.forEach((Q, q) => {
    if (!q || Q.out) return;
    const o = { from: 0, to: q, give: { cash: 0, lots: [], free: 0 }, get: { cash: 0, lots: [], free: 0 } },
      list = buttons(P.trade(G, { to: q, give: [], get: [], gf: 0, wf: 0, cash: 0, counter: null }, o, null));
    [
      [0, 'pick-give'],
      [q, 'pick-get']
    ].forEach(([p, act]) => {
      const free = SG.LOTS.filter(
          (i) => G.owner[i] === p && (T[i].k !== 'st' || !(G.rule.spot ? [i] : kin(i)).some((x) => G.h[x]))
        ),
        got = list.filter((b) => b.act === act).map((b) => b.i);
      if (got.sort().join() !== free.sort().join())
        bad.push('giao dịch với ' + q + ': ' + act + ' cho chọn ' + got + ', đúng ra ' + free);
    });
    const shut = list.filter((b) => b.act === 'locked').map((b) => b.i),
      all = SG.LOTS.filter((i) => G.owner[i] === 0 || G.owner[i] === q);
    if (list.filter((b) => /^pick-/.test(b.act)).length + shut.length !== all.length)
      bad.push('giao dịch với ' + q + ': thiếu lô trong bảng');
  });
  return bad;
}

/* bảng xây kiểu Sài Gòn: chỉ có khi đang đứng trên đất của mình, đủ năm nấc, giá và tiền thuê từng nấc tự tính lại */
function inspectSite(G) {
  const bad = [],
    i = G.P[0].pos;
  if (!G.rule.spot || !SG.sites(G, 0).length) return bad;
  const html = P.up(G, i),
    list = buttons(html),
    lv = html.split('<div class="lv').slice(2).map(text), // [0] là khung, [1] là khung lưới
    h = G.h[i],
    t = T[i],
    top = SG.upTo(G, 0, i).h;
  press(G, list, 'bảng xây', (m) => bad.push(m));
  if (lv.length !== 5) bad.push('bảng xây có ' + lv.length + ' nấc');
  lv.forEach((w, k) => {
    const n = k + 1,
      say = (m) => bad.push('bảng xây ' + t.name + ' nấc ' + n + ': ' + m + ' trong “' + w + '”');
    if (!w.includes('Thuê ' + money(t.rent[n] * (G.fest === i ? 2 : 1)))) say('sai tiền thuê');
    if (w.includes('Đã xây') !== n <= h) say('sai dấu đã xây');
    if (w.includes('Xây ' + money((n - h) * t.build)) !== (n > h && n <= top)) say('sai giá xây');
  });
  const gold = list[list.length - 1];
  if (gold.act !== 'build' || gold.v !== h + 1 || gold.off || !gold.say.includes(money(t.build)))
    bad.push('nút vàng phải là đúng một nấc kế tiếp: ' + JSON.stringify(gold));
  return bad;
}

function inspect(G, opt) {
  const bad = [],
    say = (m) => bad.push(m),
    { kind, html } = open(G),
    words = text(html),
    list = buttons(html),
    X = G.P[0],
    has = (s) => words.includes(s),
    need = (s, why) => has(s) || say(kind + ': thiếu “' + s + '” (' + why + ')');
  if (SG.actor(G) !== 0) say('mở bảng khi chưa tới lượt');
  if (/undefined|NaN|\[object|Infinity|null/.test(words)) say(kind + ': chữ lạ trong bảng: ' + words.slice(0, 160));

  /* 1. bấm thử từng nút */
  if (!opt || opt.press !== false) press(G, list, kind, say);

  /* 2. số trên bảng */
  const acts = list.map((b) => b.act);
  const only = (names) => {
    const got = acts.filter((a) => PRESS[a]).sort();
    if (got.join() !== names.slice().sort().join()) say(kind + ': các nút là ' + got + ', đúng ra ' + names);
  };
  if (kind === 'buy') {
    const t = T[X.pos];
    if (G.owner[X.pos] !== -1 || !t.price) say('buy: hỏi mua ô không mua được');
    need(t.name, 'tên ô đang đứng');
    need(money(t.price), 'giá mua');
    need('Bạn đang có ' + money(X.cash), 'tiền đang có');
    if (X.cash < t.price) need('Còn thiếu ' + money(t.price - X.cash), 'số tiền thiếu');
    else if (has('Còn thiếu')) say('buy: đủ tiền mà báo thiếu');
    need(G.rule.noAuc ? 'Bỏ qua' : 'Đưa ra đấu giá', 'nút không mua');
    only(['buy', 'decline']);
  }
  if (kind === 'jail') {
    need('Khám Chí Hòa', 'tên bảng');
    need(X.jail === 3 ? 'Lượt cuối' : 'Lượt ' + X.jail + '/3', 'lượt thứ mấy trong khám');
    need('lần ' + X.jail + '/3', 'lần tung thứ mấy');
    need(X.free.length ? 'còn ' + X.free.length : 'Chưa có', 'số giấy bảo lãnh');
    need('Nộp phạt ' + money(500), 'tiền phạt');
    need('Bạn có ' + money(X.cash), 'tiền đang có');
    need(X.jail === 3 ? 'Trượt thì nộp ' + money(500) + ' rồi đi' : 'Trượt thì ở lại khám', 'hậu quả khi trượt');
    only(['usefree', 'payjail', 'roll']);
    if (/\bgo\b/.test((html.match(/class="cbtn[^"]*"/g) || []).join()))
      say('jail: có nút mang lớp go, phím Space sẽ tự chọn');
  }
  if (kind === 'auction') {
    const A = G.auc;
    need('Đấu giá ' + T[A.i].name, 'ô đang đấu');
    need((A.by < 0 ? 'Khởi điểm ' : 'Giá cao nhất ') + money(A.by < 0 ? 100 : A.bid), 'giá hiện tại');
    if (G.owner[A.i] !== -1) say('auction: đấu giá ô đã có chủ');
    if (A.by === 0) say('auction: đang dẫn giá mà vẫn bị hỏi trả tiếp');
    if (A.by >= 0) need(SG.nm(G, A.by), 'người dẫn giá');
    need('Bạn đang có ' + money(X.cash), 'tiền đang có');
    only(['bid', 'bid', 'bid', 'pass']);
  }
  if (kind === 'bus') {
    const [a, b] = G.dice,
      steps = [...new Set([a, b, a + b])];
    if (list.map((x) => x.v).join() !== steps.join())
      say('bus: các bước ' + list.map((x) => x.v) + ', đúng ra ' + steps);
    steps.forEach((s) => need('Đi ' + s + ' → ' + T[(X.pos + s) % 40].name, 'ô sẽ tới'));
  }
  if (kind === 'fest') {
    const can = SG.LOTS.filter((i) => G.owner[i] === 0 && !G.mort[i] && G.fest !== i);
    const got = list.filter((b) => b.act === 'fest').map((b) => b.i);
    if (got.slice().sort().join() !== can.slice().sort().join())
      say('fest: các ô được chọn ' + got + ', đúng ra ' + can);
    if (!can.length) say('fest: mở bảng mà không có ô nào để chọn, ván sẽ đứng');
    list.forEach((b) => {
      if (b.act !== 'fest') return;
      const twice = T[b.i].k === 'ut' ? money(rate(G, b.i) * 2) + ' × xúc xắc' : money(rent(G, b.i) * 2);
      if (!b.say.includes(twice))
        say('fest: ô ' + T[b.i].name + ' ghi “' + b.say + '”, tiền thuê gấp đôi phải là ' + twice);
    });
  }
  if (kind === 'mort') {
    const i = G.mq[0].i,
      p = T[i].price;
    if (G.owner[i] !== 0 || !G.mort[i]) say('mort: hỏi chuộc ô không phải của mình hoặc không cầm');
    need(T[i].name + ' đang thế chấp', 'ô vừa nhận');
    need('Chuộc luôn: ' + money(Math.round(p * 0.55)), 'giá chuộc');
    need('nộp phí ' + money(Math.round(p * 0.05)), 'phí 10%');
    only(['redeemnow', 'keepmort']);
  }
  if (kind === 'debt') {
    const d = G.debts[0],
      short = d.amt - X.cash;
    if (d.p !== 0) say('debt: đòi nhầm người');
    if (short > 0) need('Còn thiếu ' + money(short) + ' để trả cho ' + SG.nm(G, d.to), 'số còn thiếu');
    else need('Đã đủ tiền trả ' + money(d.amt), 'đã đủ');
    // tự cộng lại gia tài có thể gom: bán nhà nửa giá, thế chấp đất nửa giá
    const all = SG.LOTS.reduce(
      (s, i) => s + (G.owner[i] ? 0 : (G.h[i] * (T[i].build || 0)) / 2 + (G.mort[i] ? 0 : T[i].price / 2)),
      X.cash
    );
    const give = list.find((b) => b.act === 'bankrupt');
    if (give.off !== all >= d.amt)
      say('debt: nút Phá sản ' + (give.off ? 'mờ' : 'sáng') + ' khi gom được ' + all + ' trên ' + d.amt);
    need('Đang có ' + money(X.cash), 'đầu trái thanh tiền');
    need('Cần ' + money(d.amt), 'đầu phải thanh tiền');
    if ((short > 0 && all < d.amt) !== has('Bán hết nhà và thế chấp hết đất vẫn thiếu ' + money(d.amt - all)))
      say('debt: lời báo không đủ tài sản sai');
    // các bước gợi ý: cộng lại phải đủ, bước đầu phải trúng dòng được tô sáng và nút được viền
    const chips = [...html.matchAll(/class="adv-s[^"]*" data-i="(\d+)">([\s\S]*?)<\/span>/g)].map((m) => ({
      i: +m[1],
      gain: +/\+([\d.]+)đ/.exec(text(m[2]))[1].replace(/\./g, '')
    }));
    if (acts.includes('apply-plan') !== (short > 0 && all >= d.amt)) say('debt: nút Làm theo gợi ý hiện sai lúc');
    if (chips.length) {
      const sum = chips.reduce((s, c) => s + c.gain, 0),
        lit = /<li class="rec-next">[\s\S]*?data-i="(\d+)"[\s\S]*?class="cbtn [^"]*\brec\b[^"]*" data-do="(\w+)"/.exec(
          html
        );
      if (sum < short) say('debt: gợi ý thu ' + sum + ', còn thiếu ' + short);
      need(
        '+' + money(sum) + (sum > short ? ', trả xong còn ' + money(sum - short) : ', vừa đủ trả'),
        'tổng của gợi ý'
      );
      if (!lit || +lit[1] !== chips[0].i) say('debt: dòng được tô sáng không phải bước đầu của gợi ý');
    } else if (short > 0 && all >= d.amt) say('debt: còn gom được tiền mà không có gợi ý');
  }
  if (kind === 'debt' || kind === 'assets') {
    const mine = SG.LOTS.filter((i) => G.owner[i] === 0),
      rows = [...html.matchAll(/<li class="([^"]*)">([\s\S]*?)<\/li>/g)].map((m) => ({
        mt: m[1] === 'mt',
        h: m[2],
        w: text(m[2])
      })),
      worth = mine.reduce((s, i) => s + T[i].price / (G.mort[i] ? 2 : 1) + G.h[i] * (T[i].build || 0), X.cash);
    need(money(X.cash) + ' tiền mặt, tổng tài sản ' + money(worth), 'tài sản');
    need(G.bank.house + ' /32', 'nhà còn trong ngân hàng');
    need(G.bank.hotel + ' /12', 'biệt thự còn trong ngân hàng');
    if (rows.length !== mine.length) say(kind + ': hiện ' + rows.length + ' lô, có ' + mine.length);
    rows.forEach((r) => {
      const i = +/data-i="(\d+)"/.exec(r.h)[1];
      if (r.mt !== G.mort[i]) say(kind + ': ' + T[i].name + ' báo thế chấp sai');
      const want = G.mort[i]
        ? 'Chuộc ' + money(Math.round(T[i].price * 0.55))
        : T[i].k === 'ut'
          ? 'Thuê ' + money(rate(G, i)) + ' × xúc xắc'
          : 'Thuê ' + money(rent(G, i));
      if (!r.w.includes(want)) say(kind + ': dòng “' + r.w + '” thiếu “' + want + '”');
      if (r.w.includes('Lễ Hội ×2') !== (G.fest === i && !G.mort[i])) say(kind + ': nhãn Lễ Hội sai ở “' + r.w + '”');
      if (!G.mort[i] && !G.h[i] && !r.w.includes('Thế chấp +' + money(T[i].price / 2)))
        say(kind + ': giá thế chấp ' + r.w);
    });
  }
  if (kind === 'offer') {
    const o = G.offer;
    if (o.to !== 0) say('offer: đề nghị gửi cho người khác');
    need(SG.nm(G, o.from) + ' muốn đổi với bạn', 'người gạ');
    const [a, b] = html.split('class="tc outg"').map(text);
    [
      [a, o.give, 'Bạn nhận'],
      [b, o.get, 'Bạn đưa']
    ].forEach(([w, x, side]) => {
      x.lots.forEach((i) => w.includes(T[i].name) || say('offer: cột ' + side + ' thiếu ' + T[i].name));
      if (x.cash && !w.includes(money(x.cash))) say('offer: cột ' + side + ' thiếu tiền ' + x.cash);
    });
    // lời báo "sẽ đủ bộ"
    const own = G.owner.slice();
    o.give.lots.forEach((i) => (own[i] = 0));
    o.get.lots.forEach((i) => (own[i] = o.from));
    SG.SETS.forEach((S, k) =>
      [0, o.from].forEach((p) => {
        const will = S.every((i) => own[i] === p) && !S.every((i) => G.owner[i] === p);
        if (will !== has(SG.nm(G, p) + ' sẽ đủ bộ ' + SG.GROUPS[k].name))
          say('offer: lời báo đủ bộ ' + SG.GROUPS[k].name + ' sai');
      })
    );
    only(['accept', 'refuse']);
  }
  return bad;
}

/* bảng kết quả: đúng người thắng, đúng hạng, đúng tài sản. worth, order: do người gọi tự tính */
function inspectEnd(G, winners, worth) {
  const bad = [],
    html = P.end(G),
    words = text(html),
    rows = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1])),
    names = winners.map((p) => SG.nm(G, p));
  const head = winners.length > 1 ? 'Đồng hạng nhất: ' : winners[0] === 0 ? 'Bạn thắng!' : names[0] + ' thắng';
  if (!words.startsWith(head)) bad.push('kết quả ghi “' + words.slice(0, 60) + '”, đúng ra “' + head + '”');
  if (winners.length > 1)
    names.forEach(
      (n) => text(/<h2>([\s\S]*?)<\/h2>/.exec(html)[1]).includes(n) || bad.push('thiếu người đồng hạng ' + n)
    );
  if (rows.length !== G.n) bad.push('bảng kết quả có ' + rows.length + ' dòng');
  G.result.rank.forEach((r, k) => {
    const want = r.no + ' ' + SG.nm(G, r.p) + ' ' + (G.P[r.p].out ? 'Phá sản' : money(worth(r.p)));
    if (rows[k] !== want) bad.push('dòng ' + (k + 1) + ' ghi “' + rows[k] + '”, đúng ra “' + want + '”');
  });
  // ba con số vui: đúng người (đồng hạng thì ghi đủ tên), đúng số; con số nào chưa có thì bỏ ô đó
  const top = (L) => Math.max(...L),
    who = (L) => L.flatMap((x, p) => (x === top(L) ? [SG.nm(G, p)] : [])).join(', '),
    { got, lot, jail } = G.tally,
    lots = Object.keys(lot).filter((i) => lot[i] === top(Object.values(lot))),
    want = [
      top(got) ? 'Vua Thu Thuê ' + who(got) + ' ' + money(top(got)) : '',
      lots.length ? 'Phố Hốt Bạc ' + SG.TILES[lots[0]].name + ' ' + money(lot[lots[0]]) : '',
      top(jail) ? 'Khách Quen Chí Hòa ' + who(jail) + ' ' + top(jail) + ' lần' : ''
    ].filter(Boolean),
    fun = [.../<div class="fun">([\s\S]*?)<\/div>/.exec(html)[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) =>
      text(m[1])
    );
  if (fun.join('|') !== want.join('|'))
    bad.push('thống kê ghi “' + fun.join('|') + '”, đúng ra “' + want.join('|') + '”');
  return bad;
}

/* ---------- Ván thứ k: bốn máy tự đánh tới hết, soát mọi bảng người ngồi ghế 0 sẽ thấy ---------- */
const LV = ['easy', 'medium', 'hard'],
  MODES = ['last', 'fast', 'classic', 'last'];
// xoay đủ: 4 kiểu nhịp × 2–4 người × 32 tổ hợp công tắc × mức máy; cứ 3 ván có một ván mọi ghế cùng mức để đo công bằng ghế ngồi
function setup(k) {
  const n = 2 + (k % 3),
    bit = Math.floor(k / 3) % 32,
    same = LV[Math.floor(k / 9) % 3],
    levels = [0, 1, 2, 3].map((p) => (k % 9 < 3 ? same : LV[(k + p * (1 + (k % 2))) % 3]));
  return {
    n,
    seed: 5000 + k * 7919,
    mode: MODES[Math.floor(k / 2) % 4],
    levels,
    even: k % 9 < 3,
    speed: !!(bit & 1),
    fest: !!(bit & 2),
    pot: !!(bit & 4),
    go2: !!(bit & 8),
    noAuc: !!(bit & 16),
    spot: k % 5 < 3
  };
}
function game(k) {
  const o = setup(k),
    G = SG.newGame(o),
    tag = 'ván ' + k + ' (' + [o.mode, o.n + ' người', o.levels.slice(0, o.n).join('/')].join(', ') + ')',
    seen = {},
    out = [];
  G.ev = [];
  const see = shadow(G);
  let step = 0,
    popups = 0,
    pressed = 0;
  while (G.phase !== 'over') {
    const p = SG.actor(G),
      at = tag + ' bước ' + ++step;
    assert.ok(step < 40000, at + ': ván không chịu kết thúc, vòng ' + G.round);
    assert.ok(p >= 0 && !G.P[p].out, at + ': tới lượt người đã thua');
    G.log = [];
    let bad = [];
    if (p === 0) {
      const kind = open(G).kind,
        full = kind !== 'assets' || step % 7 === 0;
      bad = inspect(G, { press: full }).concat(inspectSite(G), full ? inspectTrade(G) : []);
      if (G.rule.spot && SG.sites(G, 0).length) seen.site = (seen.site || 0) + 1;
      seen[kind] = (seen[kind] || 0) + 1;
      popups++;
      if (full) pressed++;
    } else if (step % 23 === 0 && !G.P[0].out) bad = inspectAssets(G);
    assert.deepStrictEqual(bad, [], at);
    assert.ok(SG.aiStep(G, p), at + ': máy kẹt ở ' + G.phase);
    G.ev.forEach((e) => e.t === 'out' && out.push(e.p));
    see(G, G.ev, at);
    sound(G, at);
    G.ev = [];
  }
  /* người thắng, tính lại theo cách khác: ai còn sống, ai giàu hơn */
  verdict(G, tag, out);
  const worth = (p) =>
      SG.LOTS.reduce(
        (a, i) => a + (G.owner[i] !== p ? 0 : (T[i].price * (G.mort[i] ? 1 : 2)) / 2 + G.h[i] * (T[i].build || 0)),
        G.P[p].cash
      ),
    live = G.P.map((_, p) => p).filter((p) => !out.includes(p)),
    top = Math.max(...live.map(worth)),
    R = G.result;
  if (o.mode === 'last') assert.strictEqual(R.reason, 'last_survivor', tag + ': Tới Cùng phải còn đúng một người');
  else assert.ok(G.round <= { fast: 45, classic: 80 }[o.mode] + 1, tag + ': quá số vòng');
  if (R.reason === 'last_survivor') assert.deepStrictEqual([live.length, R.winners], [1, live], tag);
  else {
    assert.ok(live.length > 1, tag + ': còn một người mà không báo thắng');
    assert.ok(
      R.winners.every((p) => live.includes(p) && worth(p) === top),
      tag + ': người thắng không phải người giàu nhất'
    );
  }
  assert.deepStrictEqual(inspectEnd(G, R.winners, worth), [], tag + ': bảng kết quả');
  // hết ván rồi thì không nước nào đi được nữa
  const end = JSON.stringify(G);
  Object.keys(PRESS).forEach((a) => {
    if (a !== 'bid') assert.ok(!PRESS[a](G, { i: 1, v: 1 }).ok, tag + ': hết ván mà vẫn ' + a + ' được');
  });
  assert.strictEqual(JSON.stringify(G), end, tag + ': bấm sau khi hết ván làm đổi kết quả');
  return {
    mode: o.mode,
    n: o.n,
    even: o.even,
    why: R.reason,
    win: R.winners,
    rounds: G.round,
    step,
    popups,
    pressed,
    seen
  };
}
// chia n ván cho nhiều luồng
function games(n, lanes) {
  return Promise.all(
    Array.from(
      { length: lanes },
      (_, w) =>
        new Promise((yes, no) => {
          new Worker(__filename, { workerData: { popup: true, from: w, by: lanes, n } })
            .on('message', yes)
            .on('error', no);
        })
    )
  ).then((all) => all.flat());
}
module.exports = { inspect, inspectSite, inspectAssets, inspectEnd, open, buttons, text, P, setup, game, games };
if (!isMainThread && workerData && workerData.popup) {
  const done = [];
  for (let k = workerData.from; k < workerData.n; k += workerData.by) done.push(game(k));
  parentPort.postMessage(done);
}
