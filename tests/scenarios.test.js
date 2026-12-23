/* Tình huống luật, mỗi tình huống một test nhỏ, đóng cả hai vai (bạn = số 0, và máy).
   Câu hỏi lấy từ các trang hỏi đáp của người chơi (rulespal.com, geekyhobbies.com); lời đáp theo sách luật gốc:
   [TTR] Ticket to Ride: Europe, Days of Wonder · [LL] Love Letter 16 lá, AEG 2012 · [HK] Hanamikoji, EmperorS4 2016.
   Đường dẫn từng nguồn nằm ở cuối docs/rules/<id>.md. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games');
['ttr/map.js', 'ttr/map-pos.js', 'ttr/engine.js', 'loveletter/engine.js', 'geisha/engine.js'].forEach((f) => require(path.join(DIR, f)));
const T = globalThis.TTR, E = T.G, LL = globalThis.LL, HK = globalThis.HK;
const eq = assert.deepStrictEqual, is = assert.ok, no = (r, why) => assert.strictEqual(r.ok, false, why);
const copy = (x) => JSON.parse(JSON.stringify(x));

/* ==================== Ticket to Ride: Europe ==================== */
const EMPTY = { red: 0, orange: 0, yellow: 0, green: 0, blue: 0, purple: 0, black: 0, white: 0, loco: 0 };
// ván đã qua bước chọn vé, tới lượt người p, tay bài của p đúng như hand
function rail(n, hand, p) {
  const S = E.newGame({ n, seed: 77 + n });
  for (let q = 0; q < n; q++) E.keepTickets(S, q, S.pend[q].ids.slice(0, 2));
  S.cur = p || 0;
  if (hand) S.P[S.cur].hand = Object.assign({}, EMPTY, hand);
  S.ev = [];
  return S;
}
const R = (f) => T.ROUTES.find(f), plain = (r) => !r.tunnel && !r.ferry && r.twin < 0;
const pays = (S, id) => E.payOptions(S, S.cur, id).map((o) => o.n + '+' + o.loco).sort();
const link = (a, b) => R((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));

test('TTR chuẩn bị: 110 lá, 46 vé, mỗi người 4 lá, 1 vé dài + 3 vé thường, 45 toa, 3 ga [TTR tr.2]', () => {
  for (const n of [2, 3, 4, 5]) {
    const S = E.newGame({ n, seed: n });
    eq(T.TICKETS.length, 46); eq(T.TICKETS.filter((t) => t.long).length, 6);
    S.P.forEach((P, p) => {
      eq(E.handSize(S, p), 4); eq([P.trains, P.stations], [45, 3]);
      eq(S.pend[p].ids.map((id) => !!T.TICKETS[id].long), [true, false, false, false]);
    });
    is(S.tdeck.every((id) => !T.TICKETS[id].long), 'vé dài không được nằm trong chồng vé rút giữa ván');
  }
});
test('TTR: vé dài cũng được trả lại lúc đầu; giữ 1 vé thì không cho; giữ cả 4 được [TTR tr.2]', () => {
  const S = E.newGame({ n: 2, seed: 5 }), ids = S.pend[0].ids.slice();
  no(E.keepTickets(S, 0, ids.slice(0, 1)));
  is(E.keepTickets(S, 0, ids.slice(1, 3)).ok); is(!S.P[0].tickets.some((id) => T.TICKETS[id].long));
  is(S.tdeck.indexOf(ids[0]) < 0 && S.tdeck.indexOf(ids[3]) < 0, 'vé trả lúc đầu phải ra khỏi ván');
  is(E.keepTickets(S, 1, S.pend[1].ids.slice()).ok); eq(S.P[1].tickets.length, 4);
});
test('TTR: lá thay vào chỗ lá thứ nhất là Đầu máy thì không được lấy làm lá thứ hai [TTR tr.4]', () => {
  const S = rail(2); S.faceUp = ['red', 'blue', 'green', 'black', 'white']; S.deck.push('loco');
  is(E.drawFaceUp(S, 0).ok); eq(S.faceUp[0], 'loco'); no(E.drawFaceUp(S, 0)); eq(S.cur, 0);
  is(E.drawFaceUp(S, 1).ok); eq(S.cur, 1);
});
test('TTR: rút úp trước rồi cũng không được lấy Đầu máy ngửa; nhưng rút úp trúng 2 Đầu máy thì giữ cả hai [TTR tr.4]', () => {
  const S = rail(2, {}); S.faceUp = ['loco', 'blue', 'green', 'black', 'white']; S.deck.push('loco', 'loco');
  is(E.drawDeck(S).ok); no(E.drawFaceUp(S, 0)); is(E.drawDeck(S).ok); eq(S.P[0].hand.loco, 2); eq(S.cur, 1);
});
test('TTR: Đầu máy ngửa thứ ba xuất hiện là thay cả 5 lá ngay [TTR tr.3]', () => {
  const S = rail(2); S.faceUp = ['loco', 'loco', 'green', 'black', 'white']; S.deck.push('red', 'red', 'blue', 'blue', 'green', 'loco');
  const bin = S.discard.length;
  is(E.drawFaceUp(S, 2).ok);
  eq(S.faceUp, ['green', 'blue', 'blue', 'red', 'red']); eq(S.discard.length, bin + 5); is(S.ev.some((e) => e.t === 'flush'));
});
test('TTR: không giới hạn bài trên tay; hết sạch bài rút thì vẫn còn rút vé, xây tuyến, đặt ga [TTR tr.3]', () => {
  const S = rail(2, { red: 12, blue: 12, green: 12 }); is(E.drawDeck(S).ok); eq(E.handSize(S, 0), 37);
  const Q = rail(2, { red: 3 }); Q.deck = []; Q.discard = []; Q.faceUp = [null, null, null, null, null];
  no(E.drawDeck(Q)); no(E.pass(Q), 'còn việc làm được thì không được bỏ lượt'); is(E.station(copy(Q), 'par', { color: 'red', loco: 0 }).ok); is(E.drawTickets(Q).ok);
});
test('TTR: ví dụ 1 trong sách, tuyến vàng 3 ô trả được bằng 3 vàng, 2+1, 1+2 hoặc 3 Đầu máy [TTR tr.5]', () => {
  const r = R((x) => x.color === 'yellow' && x.len === 3 && !x.tunnel);
  eq(pays(rail(4, { yellow: 3, loco: 3 }), r.id), ['0+3', '1+2', '2+1', '3+0']);
  eq(pays(rail(4, { red: 9, yellow: 2 }), r.id), [], 'màu khác không thay được');
});
test('TTR: ví dụ 2 trong sách, tuyến xám 2 ô: 2 đỏ, 1 vàng + 1 Đầu máy, 2 Đầu máy; không được trộn hai màu [TTR tr.5]', () => {
  const r = R((x) => x.color === 'gray' && x.len === 2 && !x.tunnel && !x.ferry && x.twin < 0);
  eq(pays(rail(2, { red: 2 }), r.id), ['2+0']); eq(pays(rail(2, { yellow: 1, loco: 1 }), r.id), ['1+1']); eq(pays(rail(2, { loco: 2 }), r.id), ['0+2']);
  eq(pays(rail(2, { red: 1, yellow: 1 }), r.id), []);
});
test('TTR: xây tuyến không cần dính với tuyến cũ, mỗi lượt đúng 1 tuyến, điểm cộng ngay 1-2-4-7-15-21 [TTR tr.4, 7]', () => {
  eq([1, 2, 3, 4, 6, 8].map((k) => T.SCORE[k]), [1, 2, 4, 7, 15, 21]);
  const a = link('lis', 'cad'), b = R((r) => plain(r) && r.a !== 'lis' && r.a !== 'cad' && r.b !== 'cad' && r.len === 3), S = rail(2, { loco: 14 });
  S.owner[a.id] = 0;
  is(E.claim(S, b.id, { color: null, loco: 3 }).ok); eq(S.P[0].score, 4); eq(S.P[0].trains, 42); eq(S.cur, 1);
});
test('TTR: thiếu toa thì không xây được dù đủ bài [TTR tr.4]', () => {
  const r = R((x) => plain(x) && x.len === 4), S = rail(2, { loco: 14 }); S.P[0].trains = 3;
  no(E.claim(S, r.id, { color: null, loco: 4 })); S.P[0].trains = 4; is(E.claim(S, r.id, { color: null, loco: 4 }).ok);
});
test('TTR tuyến đôi: 2–3 người thì làn kia đóng với mọi người; 4–5 người thì người khác xây được, mình thì không [TTR tr.4]', () => {
  T.ROUTES.filter((r) => r.twin >= 0).forEach((r) => {
    const t = T.ROUTES[r.twin]; eq([t.a, t.b, t.len].join(), [r.a, r.b, r.len].join(), 'tuyến đôi phải cùng hai thành phố và cùng số ô');
    for (const n of [2, 3, 4, 5]) { const S = rail(n); S.owner[r.id] = 0; eq([0, 1].map((p) => E.canClaim(S, p, t.id)), [false, n >= 4]); }
  });
});
test('TTR phà: luôn là tuyến xám; mỗi ô có đầu tàu trả bằng Đầu máy, dùng nhiều Đầu máy hơn cũng được [TTR tr.5]', () => {
  const ferries = T.ROUTES.filter((r) => r.ferry); is(ferries.length > 0);
  ferries.forEach((r) => {
    eq(r.color, 'gray', r.a + '-' + r.b + ' là phà nên phải xám');
    eq(pays(rail(4, { red: r.len, loco: r.ferry - 1 }), r.id), [], 'thiếu Đầu máy');
    const o = E.payOptions(rail(4, { red: r.len, loco: r.len }), 0, r.id);
    is(o.every((x) => x.loco >= r.ferry && x.n + x.loco === r.len)); eq(o.length, r.len - r.ferry + 1, 'từ ít nhất tới toàn Đầu máy');
  });
});
// xây hầm: trả pay, lật ra flip, trả về số lá phải trả thêm
const TUN = R((r) => r.tunnel && r.len === 2 && r.color === 'red'), GTUN = R((r) => r.tunnel && r.len === 2 && r.color === 'gray');
function dig(r, hand, opt, flip) { const S = rail(4, hand); S.deck.push(...flip.slice().reverse()); is(E.claim(S, r.id, opt).ok); return S; }
test('TTR hầm: ba ví dụ trong sách (đỏ gặp đỏ, xanh lá gặp Đầu máy, toàn Đầu máy gặp Đầu máy) đều thêm 1 lá [TTR tr.5]', () => {
  let S = dig(TUN, { red: 3 }, { color: 'red', loco: 0 }, ['red', 'blue', 'white']); eq(S.tunnel.extra, 1); is(E.tunnelPay(S, true).ok); eq(S.owner[TUN.id], 0); eq(S.P[0].hand.red, 0);
  S = dig(GTUN, { green: 3 }, { color: 'green', loco: 0 }, ['loco', 'blue', 'white']); eq(S.tunnel.extra, 1); eq(S.tunnel.ways, [{ n: 1, loco: 0 }]);
  S = dig(TUN, { loco: 3, red: 5 }, { color: null, loco: 2 }, ['loco', 'red', 'red']); eq(S.tunnel.extra, 1); eq(S.tunnel.ways, [{ n: 0, loco: 1 }], 'trả toàn Đầu máy thì phần thêm cũng phải là Đầu máy');
});
test('TTR hầm: trả màu kèm Đầu máy thì cả màu đó lẫn Đầu máy lật ra đều tính; màu khác thì không [TTR tr.5]', () => {
  const S = dig(TUN, { red: 3, loco: 3 }, { color: 'red', loco: 1 }, ['red', 'loco', 'green']); eq(S.tunnel.extra, 2); eq(S.tunnel.ways.length, 3);
  eq(dig(TUN, { red: 2 }, { color: 'red', loco: 0 }, ['blue', 'white', 'green']).owner[TUN.id], 0, 'không trùng lá nào thì xây xong ngay');
});
test('TTR hầm xám: so với màu mình đã trả [TTR tr.5]', () => {
  eq(dig(GTUN, { blue: 5 }, { color: 'blue', loco: 0 }, ['blue', 'blue', 'red']).tunnel.extra, 2);
});
test('TTR hầm: lá trả thêm không cho thêm điểm, không tốn thêm toa [TTR tr.5]', () => {
  const S = dig(TUN, { red: 5 }, { color: 'red', loco: 0 }, ['red', 'red', 'red']); is(E.tunnelPay(S, true).ok); eq([S.P[0].score, S.P[0].trains, S.P[0].hand.red], [2, 43, 0]);
});
test('TTR hầm: không muốn trả thì lấy lại đủ bài, 3 lá lật ra bị bỏ, hết lượt [TTR tr.5]', () => {
  const S = dig(TUN, { red: 3, loco: 1 }, { color: 'red', loco: 1 }, ['red', 'blue', 'white']), bin = S.discard.length;
  is(E.tunnelPay(S, false).ok); eq([S.owner[TUN.id], S.P[0].hand.red, S.P[0].hand.loco, S.cur, S.discard.length], [-1, 3, 1, 1, bin + 3]);
});
test('TTR hầm: cả hai chồng chỉ còn 2 lá thì lật 2 lá đó [TTR tr.5]', () => {
  const S = rail(4, { red: 4 }); S.deck = ['red']; S.discard = ['red']; is(E.claim(S, TUN.id, { color: 'red', loco: 0 }).ok); eq([S.tunnel.revealed.length, S.tunnel.extra], [2, 2]);
});
/* ---------- vét cạn mọi cách phối lá màu với Đầu máy: tự tính lại bằng cách khác rồi so với engine ---------- */
const COLS = T.COLORS, key = (o) => (o.n ? o.color : 'loco') + ':' + o.n + '+' + o.loco;
// mọi cách hợp lệ trả need lá: n lá cùng một màu được phép + phần còn lại là Đầu máy, ít nhất minLoco Đầu máy
function allWays(h, colors, need, minLoco) {
  const out = new Set();
  colors.forEach((c) => { for (let n = 0; n <= need; n++) if (n <= h[c] && need - n <= h.loco && need - n >= minLoco) out.add(key({ color: c, n, loco: need - n })); });
  return [...out].sort();
}
// các tay bài khác nhau: thiếu, vừa đủ, thừa; một màu, nhiều màu; không, ít, nhiều Đầu máy
const HANDS = [{}, { loco: 1 }, { loco: 8 }, { red: 1 }, { red: 2, blue: 2 }, { red: 3, loco: 1 }, { red: 1, orange: 1, yellow: 1, green: 1, blue: 1, purple: 1, black: 1, white: 1 },
  { red: 1, orange: 1, yellow: 1, green: 1, blue: 1, purple: 1, black: 1, white: 1, loco: 1 }, { red: 4, green: 3, white: 2, loco: 2 }, { red: 6, orange: 5, yellow: 4, green: 3, blue: 2, purple: 1, black: 7, white: 8, loco: 3 },
  { red: 8, orange: 8, yellow: 8, green: 8, blue: 8, purple: 8, black: 8, white: 8, loco: 8 }];
const tally = (cards) => cards.reduce((a, c) => { a[c] = (a[c] || 0) + 1; return a; }, {});
test('TTR trả bài: mọi tuyến × 11 tay bài, danh sách cách trả đúng bằng danh sách tự tính (màu, xám, phà, hầm) [TTR tr.4, 5]', () => {
  let seen = 0;
  HANDS.forEach((hand) => { const S = rail(4, hand), h = S.P[0].hand;
    T.ROUTES.forEach((r) => {
      const got = E.payOptions(S, 0, r.id), want = allWays(h, r.color === 'gray' ? COLS : [r.color], r.len, r.ferry || 0);
      eq(got.map(key).sort(), want, r.a + '-' + r.b + ' với ' + JSON.stringify(hand)); eq(E.affordable(S, 0, r.id), want.length > 0); seen += want.length;
      // cách đứng đầu của mỗi màu luôn là cách ít Đầu máy nhất (giao diện chọn sẵn cách này)
      COLS.forEach((c) => { const l = got.filter((o) => o.color === c).map((o) => o.loco); eq(l, l.slice().sort((a, b) => a - b)); });
    }); });
  is(seen > 2000, 'phải thử đủ nhiều cách, mới có ' + seen);
});
test('TTR trả bài: xây bằng từng cách một thì trừ đúng lá, bỏ đúng lá (cả Đầu máy) vào chồng bỏ, đúng điểm, toa và lượt [TTR tr.4, 5]', () => {
  const kinds = {}; T.ROUTES.filter((r) => !r.tunnel).forEach((r) => { kinds[[r.color === 'gray', r.ferry, r.len].join()] = r; });
  Object.values(kinds).forEach((r) => { const base = rail(4, HANDS[9]);
    E.payOptions(base, 0, r.id).forEach((o) => {
      const S = copy(base), h = copy(S.P[0].hand), bin = S.discard.length; is(E.claim(S, r.id, o).ok);
      const paid = {}; if (o.n) paid[o.color] = o.n; if (o.loco) paid.loco = o.loco;
      Object.keys(h).forEach((c) => eq(S.P[0].hand[c], h[c] - (paid[c] || 0), key(o) + ' còn lại ' + c));
      eq(tally(S.discard.slice(bin)), paid); eq([S.owner[r.id], S.P[0].score, S.P[0].trains, S.cur], [0, T.SCORE[r.len], 45 - r.len, 1]);
    }); });
});
test('TTR trả bài sai: trộn màu, màu khác tuyến, thiếu Đầu máy cho phà, trả dư, trả thiếu đều bị từ chối và ván giữ nguyên [TTR tr.4, 5]', () => {
  const red3 = R((x) => plain(x) && x.color === 'red' && x.len >= 3), gray3 = R((x) => plain(x) && x.color === 'gray' && x.len === 3), ferry = R((x) => x.ferry === 1), S = rail(4, { red: 2, blue: 8, loco: 2 }), was = copy(S);
  const bad = [[red3, { color: 'blue', loco: 0 }], [red3, { color: 'red', loco: 0 }], [red3, { color: null, loco: red3.len }], [red3, { color: 'red', loco: red3.len + 1 }], [red3, { color: 'red', loco: -1 }],
    [gray3, { color: 'red', loco: 0 }], [gray3, { color: 'green', loco: 2 }], [gray3, { color: 'blue', loco: 3 }], [gray3, { color: 'loco', loco: 1 }], [ferry, { color: 'blue', loco: 0 }], [gray3, {}]];
  bad.forEach(([r, o]) => { no(E.claim(S, r.id, o), r.a + '-' + r.b + ' ' + JSON.stringify(o)); eq(S, was); });
  is(E.claim(S, gray3.id, { color: 'red', loco: 1 }).ok, '2 đỏ + 1 Đầu máy thì được');
});
test('TTR hầm: 27 kiểu lật 3 lá × mọi cách trả ban đầu × mọi cách trả thêm, cả bỏ hầm [TTR tr.5]', () => {
  let ran = 0;
  [[TUN, 'red', 'blue'], [GTUN, 'green', 'white']].forEach(([r, c, other]) => {
    [{ [c]: 2 }, { [c]: 3, loco: 1 }, { [c]: 5, loco: 5 }, { loco: 4 }, { [c]: 9, loco: 2 }].forEach((hand) => E.payOptions(rail(4, hand), 0, r.id).forEach((o) => {
      for (let k = 0; k < 27; k++) {
        const flip = [k % 3, Math.floor(k / 3) % 3, Math.floor(k / 9)].map((x) => [c, 'loco', other][x]), S = dig(r, hand, o, flip), extra = flip.filter((x) => x === 'loco' || (o.n && x === c)).length;
        ran++;
        if (!extra) { eq(S.owner[r.id], 0); continue; }
        const left = copy(S.P[0].hand); if (o.n) left[c] -= o.n; left.loco -= o.loco; // bài chỉ bị trừ khi thật sự xây
        const want = []; for (let n = extra; n >= 0; n--) if ((n === 0 || o.n) && n <= left[c] && extra - n <= left.loco) want.push({ n, loco: extra - n });
        eq(S.tunnel.extra, extra); eq(S.tunnel.ways, want, key(o) + ' lật ' + flip); no(E.tunnelPay(copy(S), true, 9), 'cách trả không có thật'); no(E.claim(copy(S), r.id, o), 'đang chờ trả thêm thì không làm việc khác');
        want.forEach((w, i) => { const Q = copy(S); is(E.tunnelPay(Q, true, i).ok); eq([Q.owner[r.id], Q.P[0].hand[c], Q.P[0].hand.loco, Q.P[0].score, Q.P[0].trains, Q.cur], [0, left[c] - w.n, left.loco - w.loco, 2, 43, 1]); });
        const Q = copy(S); is(E.tunnelPay(Q, false).ok); eq([Q.owner[r.id], Q.P[0].hand, Q.P[0].score, Q.cur], [-1, S.P[0].hand, 0, 1]);
        if (!want.length) { const Z = copy(S); E.tunnelPay(Z, true); eq(Z.owner[r.id], -1, 'không đủ bài thì đồng ý cũng không xây được'); }
      } }));
  });
  is(ran > 500, 'mới thử ' + ran);
});
test('TTR ga: ga thứ nhất, hai, ba × 11 tay bài, cách trả đúng bằng danh sách tự tính và trừ đúng bài [TTR tr.6]', () => {
  for (const cost of [1, 2, 3]) HANDS.forEach((hand) => {
    const S = rail(3, hand); S.P[0].stations = 4 - cost;
    const o = E.stationOptions(S, 0, 'par'); eq(o.map(key).sort(), allWays(S.P[0].hand, COLS, cost, 0));
    o.forEach((x) => { const Q = copy(S); is(E.station(Q, 'par', x).ok); eq(Object.values(Q.P[0].hand).reduce((a, b) => a + b, 0), Object.values(S.P[0].hand).reduce((a, b) => a + b, 0) - cost); eq([Q.station.par, Q.P[0].stations, Q.cur], [0, 3 - cost, 1]); });
    if (!o.length) no(E.station(S, 'par', { color: 'red', loco: 0 }));
  });
});
test('TTR Đầu máy đã dùng xây đường: vào chồng bỏ, hết chồng rút thì xáo lại và rút lên được lần nữa [TTR tr.3, 5]', () => {
  const r = R((x) => plain(x) && x.len === 3), S = rail(2, { loco: 3 });
  S.deck = []; S.discard = []; is(E.claim(S, r.id, { color: null, loco: 3 }).ok); eq(S.discard, ['loco', 'loco', 'loco']);
  const before = S.P[1].hand.loco; is(E.drawDeck(S).ok); eq([S.P[1].hand.loco, S.deck.length, S.discard.length], [before + 1, 2, 0]); is(S.ev.some((e) => e.t === 'reshuffle' && e.n === 3));
  is(E.drawDeck(S).ok, 'Đầu máy rút úp thì vẫn được rút lá thứ hai'); eq(S.P[1].hand.loco, before + 2);
});
test('TTR vé: rút vé là cả lượt; còn 1 vé thì rút 1; hết vé thì không rút được; vé cũ không trả lại được [TTR tr.6]', () => {
  const S = rail(2, { loco: 9 }), old = S.P[0].tickets.slice(); is(E.drawTickets(S).ok);
  no(E.drawDeck(S)); no(E.keepTickets(S, 0, [])); no(E.keepTickets(S, 0, [old[0]]), 'vé cũ không thay cho vé mới');
  is(E.keepTickets(S, 0, S.pend[0].ids.slice(0, 1)).ok); eq(S.cur, 1); is(old.every((id) => S.P[0].tickets.indexOf(id) >= 0));
  S.tdeck = S.tdeck.slice(0, 1); is(E.drawTickets(S).ok); eq(S.pend[1].ids.length, 1); is(E.keepTickets(S, 1, S.pend[1].ids.slice()).ok);
  no(E.drawTickets(S));
});
test('TTR ga: đặt được ở thành phố chưa có tuyến nào, kể cả thành phố đối thủ đã nối; mỗi thành phố 1 ga [TTR tr.6]', () => {
  const S = rail(2, { red: 6 }); S.owner[link('par', 'bre').id] = 1;
  is(E.station(copy(S), 'par', { color: 'red', loco: 0 }).ok); is(E.station(S, 'mos', { color: 'red', loco: 0 }).ok); eq(S.cur, 1);
  S.P[1].hand = Object.assign({}, EMPTY, { red: 3 }); no(E.station(S, 'mos', { color: 'red', loco: 0 }));
});
test('TTR ga: tốn 1, 2, 3 lá cùng màu, Đầu máy thay được; ga thứ tư thì không còn [TTR tr.6]', () => {
  const S = rail(2, { red: 1, blue: 1, green: 2, loco: 3 }), at = (c, o) => { const r = E.station(S, c, o); S.cur = 0; return r; };
  is(at('par', { color: 'red', loco: 0 }).ok); is(at('ber', { color: 'blue', loco: 1 }).ok); is(at('rom', { color: 'green', loco: 1 }).ok); eq(S.P[0].hand.loco, 1); no(at('mad', { color: null, loco: 1 }));
});
// vé tạm cho các test nhà ga
function withTickets(list, f) { const base = T.TICKETS.length; list.forEach((t, i) => T.TICKETS.push({ id: base + i, a: t[0], b: t[1], pts: t[2] })); try { f(list.map((_, i) => base + i)); } finally { T.TICKETS.length = base; } }
const done = (S, p) => { const u = E.bestStations(S, p).use; return S.P[p].tickets.map((id) => E.connected(S, p, T.TICKETS[id].a, T.TICKETS[id].b, u)); };
test('TTR ga: không mượn được tuyến chưa ai xây; tuyến đôi mới xây một làn thì mượn được làn đó [TTR tr.6]', () => withTickets([['bru', 'par', 5]], (ids) => {
  const S = rail(2), r = link('bru', 'par'); S.P[0].tickets = ids; S.station = { par: 0 };
  eq(done(S, 0), [false]); S.owner[r.id] = 1; eq(done(S, 0), [true]);
}));
test('TTR ga: ga của người khác không giúp mình; hai ga mượn được của hai người khác nhau [TTR tr.6]', () => withTickets([['bre', 'bru', 9]], (ids) => {
  const S = rail(3); S.P[0].tickets = ids; S.owner[link('bre', 'par').id] = 1; S.owner[link('par', 'bru').id] = 2;
  S.station = { bre: 1, bru: 2 }; eq(done(S, 0), [false]);
  S.station = { bre: 0 }; eq(done(S, 0), [false], 'một ga chỉ mượn một tuyến');
  S.station = { bre: 0, bru: 0 }; eq(done(S, 0), [true]);
}));
test('TTR ga: ga của đối thủ không cắt đường của mình [TTR tr.6]', () => withTickets([['bre', 'bru', 9]], (ids) => {
  const S = rail(2); S.P[0].tickets = ids; S.owner[link('bre', 'par').id] = 0; S.owner[link('par', 'bru').id] = 0; S.station = { par: 1 }; eq(done(S, 0), [true]);
}));
// kết thúc ván ngay với điểm có sẵn
function closing(S) { S.final = 1; S.phase = 'play'; is(E.drawTickets(S).ok); is(E.keepTickets(S, S.cur, S.pend[S.cur].ids.slice(0, 1)).ok); eq(S.phase, 'over'); return S.result; }
test('TTR tính điểm: vé hỏng bị trừ (tổng có thể âm), ga thừa 4 điểm mỗi ga, hoà đường dài nhất thì cùng được 10 [TTR tr.7]', () => {
  const S = rail(2); S.cur = 1; S.P[0].tickets = []; const r = T.ROUTES.filter((x) => plain(x) && x.len === 3);
  S.owner[r[0].id] = 0; S.owner[r[1].id] = 1; S.P[0].stations = 1;
  const a = closing(S).players[0]; eq([a.bonus, S.result.players[1].bonus, a.stationPts, a.ticketPts, a.total], [10, 10, 4, 0, 14]);
  withTickets([['lis', 'mos', 20]], (ids) => { const Q = rail(2); Q.cur = 1; Q.P[0].tickets = ids; Q.P[0].stations = 0; const x = closing(Q).players[0]; eq([x.ticketPts, x.total], [-20, -20]); });
});
test('TTR kết thúc: còn 3 toa thì chưa, còn 2 toa thì mỗi người thêm đúng 1 lượt, người kích hoạt đi cuối cùng [TTR tr.6]', () => {
  for (const n of [2, 3, 4, 5]) for (const left of [3, 2, 0]) {
    const r = R((x) => plain(x) && x.len === 2), S = rail(n, { loco: 5 }); S.P[0].trains = left + 2; is(E.claim(S, r.id, { color: null, loco: 2 }).ok);
    const order = [];
    for (let i = 0; i < n + 2 && S.phase === 'play'; i++) { order.push(S.cur); is(E.drawTickets(S).ok); is(E.keepTickets(S, S.cur, S.pend[S.cur].ids.slice(0, 1)).ok); if (S.tdeck.length < 3) break; }
    if (left === 3) eq(S.phase, 'play'); else { eq(S.phase, 'over'); eq(order, Array.from({ length: n }, (_, i) => (i + 1) % n)); }
  }
});

/* ==================== Love Letter ==================== */
// vòng mới: tới lượt p, tay bài hands (người p cầm 2 lá), chồng còn deck
function court(hands, p, o) {
  const n = hands.length, S = LL.newGame({ n, seed: 40 + n });
  Object.assign(S, { cur: p, drawn: true, hands: copy(hands), deck: [1, 1, 2, 4], removed: 3, faceUp: [], ev: [] }, o || {});
  return S;
}
const play = (S, i, target, guess) => { const pl = { i }; if (target != null) pl.target = target; if (guess) pl.guess = guess; return LL.play(S, pl); };
// cùng một tình huống, bạn đánh máy và máy đánh bạn
function roles(f) { f(0, 1); f(1, 0); }
const deal = (p, mine, his) => (p === 0 ? [mine, his] : [his, mine]);

test('LL chuẩn bị: 5-2-2-2-2-1-1-1 lá; 2 người lật ngửa 3 lá, 3–4 người thì không; Công chúa nằm trong 3 lá ngửa không loại ai [LL tr.9]', () => {
  eq(LL.COUNTS, { 1: 5, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1, 8: 1 }); eq(LL.GOAL, { 2: 7, 3: 5, 4: 4 });
  let seen = 0;
  for (const n of [2, 3, 4]) for (let s = 0; s < 40; s++) {
    const S = LL.newGame({ n, seed: s }); eq([S.faceUp.length, S.deck.length], [n === 2 ? 3 : 0, 16 - 1 - (n === 2 ? 3 : 0) - n]);
    if (S.faceUp.indexOf(8) >= 0) { seen++; is(!S.out.some(Boolean) && S.phase === 'play'); }
  }
  is(seen > 0);
});
test('LL Cận vệ: đoán đúng thì loại, sai thì thôi; không được gọi tên Cận vệ, không nhắm chính mình [LL tr.22]', () => roles((p, q) => {
  let S = court(deal(p, [1, 4], [6]), p); no(play(S, 0, q, 1)); no(play(S, 0, p, 4)); is(play(S, 0, q, 6).ok); eq(S.out[q], true); eq(S.result.winners, [p]);
  S = court(deal(p, [1, 4], [6]), p); is(play(S, 0, q, 7).ok); eq([S.out[q], S.cur], [false, q]);
}));
test('LL Cận vệ: được đoán đúng lá mình đang cầm (còn lá thứ hai trong bộ) [LL tr.22]', () => { const S = court([[1, 5], [5]], 0); is(play(S, 0, 1, 5).ok); eq(S.out[1], true); });
test('LL Mục sư: chỉ người đánh biết lá đó, người thứ ba không biết [LL tr.22]', () => {
  const S = court([[2, 4], [8], [6]], 0); is(play(S, 0, 1).ok); eq(S.know, [[null, 8, null], [null, null, null], [null, null, null]]); eq(S.hands[1], [8]);
});
test('LL Nam tước: so lá CÒN LẠI trên tay; thua, thắng, hoà đều đúng ở cả hai vai [LL tr.21]', () => roles((p, q) => {
  let S = court(deal(p, [3, 6], [5]), p); is(play(S, 0, q).ok); eq([S.out[p], S.out[q]], [false, true]);
  S = court(deal(p, [3, 1], [2]), p); is(play(S, 0, q).ok); eq([S.out[p], S.out[q]], [true, false], 'lá 1 còn lại thua lá 2, không phải so lá Nam tước');
  S = court(deal(p, [3, 4], [4]), p); is(play(S, 0, q).ok); eq([S.out[p], S.out[q]], [false, false]);
}));
test('LL bị loại: lật ngửa lá trên tay, không dùng hiệu ứng, không đi nữa trong vòng [LL tr.12]', () => {
  const S = court([[1, 2], [4], [6]], 0); is(play(S, 0, 1, 4).ok);
  eq(S.discards[1].slice(-1), [4]); eq([S.hands[1].length, S.protect[1], S.cur], [0, false, 2], 'bỏ lượt người đã bị loại');
});
test('LL Cô hầu: chặn cả Cận vệ, Mục sư, Nam tước, Hoàng tử, Nhà vua đến đầu lượt sau của mình [LL tr.20]', () => {
  const S = court([[4, 6], [2], [2]], 0); is(play(S, 0).ok); eq(S.protect[0], true);
  for (const c of [1, 2, 3, 5, 6]) { const Q = copy(S); Q.drawn = true; Q.hands[1] = [c, 2]; is(LL.legalPlays(Q, 1).filter((x) => x.i === 0).every((x) => x.target !== 0), 'lá ' + c + ' nhắm được người đang có Cô hầu'); }
  S.cur = 0; S.drawn = false; LL.beginTurn(S); eq(S.protect[0], false, 'tới lượt mình thì hết bảo vệ');
});
test('LL Cô hầu: đang cầm trên tay hoặc bị ép bỏ thì không được bảo vệ [LL tr.19]', () => {
  const S = court([[5, 2], [4], [1]], 0); is(LL.targets(S, 0).indexOf(1) >= 0); is(play(S, 0, 1).ok); eq([S.discards[1].slice(-1)[0], S.protect[1]], [4, false]);
});
test('LL Cô hầu: hai người cùng có Cô hầu thì cả hai đều được bảo vệ [LL tr.20]', () => {
  const S = court([[1, 2], [4], [4]], 0, { protect: [false, true, true] }); eq(LL.targets(S, 0), []); eq(LL.legalPlays(S, 0).filter((x) => x.i === 0), [{ i: 0, none: true }]);
});
test('LL mọi đối thủ có Cô hầu: Cận vệ, Mục sư, Nam tước, Nhà vua đánh ra không tác dụng; Hoàng tử phải chọn mình [LL tr.18–23]', () => {
  for (const c of [1, 2, 3, 6]) { const S = court([[c, 2], [8]], 0, { protect: [false, true] }); is(play(S, 0).ok); eq([S.out, S.hands[0], S.hands[1]], [[false, false], [2], [8]]); }
  const S = court([[5, 2], [8]], 0, { protect: [false, true] }); no(play(S, 0, 1)); no(play(S, 0)); is(play(S, 0, 0).ok); eq([S.out[1], S.hands[0]], [false, [4]], 'mình bỏ lá rồi rút lá trên cùng');
});
test('LL Nhà vua: còn người chưa được bảo vệ thì buộc phải đổi với người đó, không được đánh suông [LL tr.18]', () => {
  const S = court([[6, 1], [8], [2]], 0, { protect: [false, true, false] }); no(play(S, 0)); no(play(S, 0, 1)); is(play(S, 0, 2).ok); eq([S.hands[0], S.hands[2]], [[2], [1]]);
});
test('LL Nhà vua: đổi Công chúa đi hay nhận Công chúa đều không bị loại [LL tr.15, 18]', () => roles((p, q) => {
  let S = court(deal(p, [6, 8], [2]), p); is(play(S, 0, q).ok); eq([S.out, S.hands[q]], [[false, false], [8]]);
  S = court(deal(p, [6, 2], [8]), p); is(play(S, 0, q).ok); eq([S.out, S.hands[p]], [[false, false], [8]]);
}));
test('LL Hoàng tử: đối thủ bỏ lá (không dùng hiệu ứng) và rút lá mới; bỏ trúng Công chúa thì bị loại, không rút [LL tr.19]', () => roles((p, q) => {
  let S = court(deal(p, [5, 1], [3]), p); is(play(S, 0, q).ok); eq([S.hands[q], S.discards[q].slice(-1), S.out[q]], [[4], [3], false]);
  S = court(deal(p, [5, 1], [8]), p); const left = S.deck.length; is(play(S, 0, q).ok); eq([S.out[q], S.deck.length, S.result.winners], [true, left, [p]]);
}));
test('LL Hoàng tử: tự chọn mình khi đang cầm Công chúa thì tự loại [LL tr.15]', () => { const S = court([[5, 8], [1]], 0); is(play(S, 0, 0).ok); eq([S.out[0], S.result.winners], [true, [1]]); });
test('LL Hoàng tử ở lượt cuối: hết bộ bài thì rút lá bỏ úp đầu vòng, rồi mới so bài [LL tr.19]', () => {
  const S = court([[5, 6], [2]], 0, { deck: [], removed: 7 }); is(play(S, 0, 1).ok); eq([S.result.hands[1], S.result.winners], [[7], [1]]);
});
test('LL Nữ bá tước: cầm cùng Nhà vua hoặc Hoàng tử thì phải đánh; cùng lá khác thì tuỳ; đánh ra không có hiệu ứng [LL tr.16–17]', () => {
  for (const x of [5, 6]) { const S = court([[x, 7], [2]], 0); is(LL.mustCountess(S, 0)); no(play(S, 0, 1)); is(play(S, 1).ok); eq([S.out, S.hands[0]], [[false, false], [x]]); }
  for (const x of [1, 2, 3, 4, 8]) { const S = court([[x, 7], [2]], 0); is(!LL.mustCountess(S, 0)); is(play(S, 1).ok, 'tự ý đánh Nữ bá tước để lừa'); }
});
test('LL Công chúa: tự đánh ra là bị loại [LL tr.15]', () => { const S = court([[8, 1], [2]], 0); is(play(S, 0).ok); eq([S.out[0], S.result.winners], [true, [1]]); });
test('LL hết vòng: rút lá cuối thì vẫn đi hết lượt đó rồi mới so bài [LL tr.13]', () => {
  const S = court([[1], [6]], 0, { deck: [4], drawn: false }); LL.beginTurn(S); eq([S.deck.length, S.phase], [0, 'play']); is(play(S, 1).ok); eq([S.phase, S.result.reason, S.result.winners], ['roundEnd', 'showdown', [1]]);
});
test('LL hết vòng: giữ Công chúa tới cuối thì chắc chắn thắng; hoà thì so tổng các lá đã bỏ [LL tr.13]', () => {
  let S = court([[4, 8], [7]], 0, { deck: [], discards: [[], [5, 5]] }); is(play(S, 0).ok); eq(S.result.winners, [0]);
  S = court([[4, 5], [5]], 0, { deck: [], discards: [[1], [3, 1]] }); is(play(S, 0).ok); eq([S.result.reason, S.result.winners], ['discards', [0]], '1+4 = 5 lớn hơn 3+1 = 4');
});
test('LL chỉ còn một người thì thắng ngay dù cầm lá nhỏ; người thắng đi trước vòng sau [LL tr.13–14]', () => {
  const S = court([[1, 1], [8]], 0); is(play(S, 1, 1, 8).ok); eq([S.result.reason, S.tokens], ['out', [1, 0]]); LL.nextRound(S); eq([S.cur, S.round, S.out, S.deck.length], [0, 2, [false, false], 10]);
});
test('LL đủ dấu thì thắng ván: 7, 5, 4 theo số người; chưa đủ thì chơi tiếp [LL tr.14]', () => {
  for (const [n, goal] of [[2, 7], [3, 5], [4, 4]]) for (const have of [goal - 2, goal - 1]) {
    const S = court([[8, 1]].concat(Array.from({ length: n - 1 }, () => [2])), 0, { deck: [], tokens: [have].concat(Array(n - 1).fill(goal - 1)) });
    is(play(S, 1, 1, 7).ok); eq(S.phase, have === goal - 1 ? 'gameEnd' : 'roundEnd'); if (S.phase === 'gameEnd') eq(S.winners, [0]);
  }
});

/* ==================== Hanamikoji ==================== */
function street(p, hand, o) { const S = HK.newGame({ seed: 11 }); S.cur = p; S.step = 'act'; S.hands[p] = hand.slice(); S.ev = []; return Object.assign(S, o || {}); }
// đưa thẳng tới lúc tính vòng: người 1 còn Đổi chác, hai lá bỏ đi không tính
function judge(b0, b1, o) {
  const S = HK.newGame({ seed: 12 });
  Object.assign(S, { board: [b0.slice(), b1.slice()], secret: [-1, -1], turns: [4, 3], cur: 1, step: 'act', used: [[true, true, true, true], [true, false, true, true]], hands: [[], [6, 6]], deck: [] }, o || {});
  is(HK.act(S, { a: 1, cards: [0, 1] }).ok); return S;
}
const Z = [0, 0, 0, 0, 0, 0, 0];

test('HK chuẩn bị: 21 lá theo điểm 2-2-2-3-3-4-5, bỏ úp 1, mỗi người 6, chồng 8; vòng nào cũng vậy [HK tr.2]', () => {
  const S = HK.newGame({ seed: 3 });
  for (let k = 0; k < 4; k++) {
    eq([S.hands[0].length, S.hands[1].length, S.deck.length], [6, 6, 8]);
    const c = Z.slice(); S.hands[0].concat(S.hands[1], S.deck, [S.removed]).forEach((t) => { c[t]++; }); eq(c, HK.VAL);
    eq(S.used, [[false, false, false, false], [false, false, false, false]]); S.phase = 'roundEnd'; is(HK.nextRound(S));
  }
});
test('HK: không rút bù lại 6 lá; dùng xong hành động thì chỉ còn số lá thừa [HK tr.2]', () => {
  [6, 5, 4, 3].forEach((left, a) => { const S = street(0, [0, 1, 2, 3, 4, 5, 6]); is(HK.act(S, { a, cards: [0, 1, 2, 3].slice(0, a + 1) }).ok); eq(S.hands[0].length, left); });
});
test('HK: đi luân phiên, mỗi lượt rút trước rồi mới dùng; mỗi thẻ 1 lần; 8 lượt thì hết chồng rút [HK tr.2]', () => {
  const S = HK.newGame({ seed: 8 }), seq = []; no(HK.act(S, { a: 0, cards: [0] }), 'chưa rút thì chưa được dùng thẻ');
  while (S.phase === 'play') {
    if (S.step === 'draw') { seq.push(S.cur); is(HK.draw(S)); is(!HK.draw(S), 'không rút 2 lần'); continue; }
    if (S.step === 'respond') { is(HK.respond(S, 1).ok); continue; }
    const p = S.cur, a = S.used[p].indexOf(false); if (a > 0) no(HK.act(copy(S), { a: 0, cards: [0] }), 'thẻ đã dùng'); is(HK.act(S, { a, cards: [0, 1, 2, 3].slice(0, a + 1) }).ok);
  }
  eq(seq, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i % 2 ? 1 - seq[0] : seq[0]))); eq(S.deck.length, 0);
});
test('HK Bí mật: úp tới cuối vòng mới lật và tính cho chủ của nó, ở cả hai vai [HK tr.3]', () => {
  for (const p of [0, 1]) { const S = street(p, [6, 0, 1]); is(HK.act(S, { a: 0, cards: [0] }).ok); eq([S.board[0][6] + S.board[1][6], S.secret[p]], [0, 6]); }
  const S = judge(Z, Z, { secret: [6, 5] }); eq([S.board[0][6], S.board[1][5]], [1, 1]); eq([S.favor[6], S.favor[5]], [0, 1]);
});
test('HK Đổi chác: hai lá bỏ đi không tính cho ai [HK tr.3]', () => { const S = judge(Z, Z); eq(S.favor, [-1, -1, -1, -1, -1, -1, -1]); eq(S.result.trade[1], [6, 6]); });
test('HK Tặng quà: đối thủ chọn 1, mình nhận đúng 2 lá còn lại, ở cả hai vai [HK tr.3]', () => {
  for (const p of [0, 1]) for (const ch of [0, 1, 2]) {
    const S = street(p, [3, 4, 5, 0]); is(HK.act(S, { a: 2, cards: [0, 1, 2] }).ok); eq(S.step, 'respond'); no(HK.respond(S, 3)); is(HK.respond(S, ch).ok);
    const q = 1 - p, his = Z.slice(), mine = Z.slice(); [3, 4, 5].forEach((t, i) => { (i === ch ? his : mine)[t]++; }); eq([S.board[q], S.board[p]], [his, mine]);
    eq([S.cur, S.step], [q, 'draw'], 'chọn quà không làm mất lượt của người chọn');
  }
});
test('HK Thi đấu: người đưa tự chia 2 bộ (đủ 3 cách chia), người kia chọn 1 bộ, ở cả hai vai [HK tr.3]', () => {
  for (const p of [0, 1]) for (const g of [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]]) for (const ch of [0, 1]) {
    const S = street(p, [6, 6, 0, 1]); is(HK.act(S, { a: 3, cards: [0, 1, 2, 3], groups: g }).ok); no(HK.respond(S, 2)); is(HK.respond(S, ch).ok);
    const count = (ix) => { const c = Z.slice(); ix.forEach((i) => { c[[6, 6, 0, 1][i]]++; }); return c; }; eq([S.board[1 - p], S.board[p]], [count(g[ch]), count(g[1 - ch])]);
  }
});
test('HK dấu ủng hộ: hoà hoặc không ai có lá thì đứng yên, dù đang ở giữa hay ở bên ai; nhiều hơn thì giành về [HK tr.4]', () => {
  const S = judge([1, 2, 0, 0, 1, 0, 0], [1, 1, 0, 1, 1, 0, 0], { favor: [-1, 1, 0, 0, 1, -1, 1] }); eq(S.favor, [-1, 0, 0, 1, 1, -1, 1]);
});
test('HK: hơn áp đảo giữa vòng vẫn phải chơi hết 8 lượt [HK tr.4]', () => { const S = street(0, [0, 1, 2], { board: [[2, 2, 2, 3, 3, 4, 5], Z.slice()] }); is(HK.act(S, { a: 0, cards: [0] }).ok); eq([S.phase, S.winner], ['play', -1]); });
test('HK ví dụ trong sách: 3 Geisha 8 điểm gặp 3 Geisha 11 điểm thì bên 11 điểm thắng [HK tr.4]', () => {
  const S = judge([1, 0, 0, 1, 1, 0, 0], [0, 1, 0, 0, 0, 1, 1]); eq([S.result.geishas, S.result.charm, S.winner], [[3, 3], [8, 11], 1]);
});
test('HK: một bên 4 Geisha, một bên 11 điểm thì bên 11 điểm thắng; chỉ 4 Geisha (dưới 11 điểm) cũng thắng [HK tr.1]', () => {
  let S = judge([1, 1, 1, 1, 0, 0, 0], [0, 0, 0, 0, 1, 1, 1]); eq([S.result.charm, S.winner], [[9, 12], 1]); S = judge([0, 0, 0, 0, 1, 1, 1], [1, 1, 1, 1, 0, 0, 0]); eq(S.winner, 0);
  S = judge([1, 1, 1, 1, 0, 0, 0], Z); eq([S.result.charm[0], S.winner], [9, 0]);
});
test('HK: điểm không cộng dồn qua các vòng; mất Geisha là mất điểm của cô ấy [HK tr.1, 4]', () => {
  const S = judge([0, 0, 0, 0, 0, 0, 1], Z); eq([S.result.charm, S.phase], [[5, 0], 'roundEnd']); is(HK.nextRound(S)); eq(S.favor[6], 0);
  const Q = judge(Z, [0, 0, 0, 0, 0, 0, 1], { favor: S.favor.slice() }); eq(Q.result.charm, [0, 5]);
});
test('HK: chưa ai đạt mục tiêu thì chơi tiếp, không dừng ở vòng 3; người đi sau vòng trước đi trước [HK tr.4]', () => {
  const S = HK.newGame({ seed: 5 }), first = S.starter;
  for (let k = 1; k <= 5; k++) { eq([S.round, S.cur], [k, k % 2 ? first : 1 - first]); S.phase = 'roundEnd'; is(HK.nextRound(S)); }
});

/* ==================== Người chơi bấm bừa nhưng đúng luật ==================== */
function dice(seed) { let x = seed; return (n) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >>> 8) % n; }; }
test('TTR: mọi người đi ngẫu nhiên (gom bài, bỏ hầm, đặt ga bừa) thì ván vẫn kết thúc, đủ 110 lá, điểm cộng đúng', () => {
  for (let s = 1; s <= 40; s++) {
    const n = 2 + (s % 4), d = dice(s * 97), S = E.newGame({ n, seed: s }), pick = (a) => a[d(a.length)];
    for (let p = 0; p < n; p++) is(E.keepTickets(S, p, S.pend[p].ids.slice(0, 2 + d(3))).ok);
    let k = 0;
    while (S.phase !== 'over' && k++ < 9000) {
      const p = S.cur;
      if (S.phase === 'tunnel') is(E.tunnelPay(S, d(2) === 0, S.tunnel.ways.length && d(2) ? d(S.tunnel.ways.length) : undefined).ok);
      else if (S.pend[p]) is(E.keepTickets(S, p, S.pend[p].ids.slice(0, 1 + d(S.pend[p].ids.length))).ok);
      else {
        const w = d(100), can = S.sub ? [] : T.ROUTES.filter((r) => E.affordable(S, p, r.id));
        const city = pick(Object.keys(T.CITY_DATA)), st = S.sub ? [] : E.stationOptions(S, p, city), up = [0, 1, 2, 3, 4].filter((i) => S.faceUp[i] && !(S.sub && S.faceUp[i] === 'loco'));
        if (can.length && w < 45) { const r = pick(can); is(E.claim(S, r.id, pick(E.payOptions(S, p, r.id))).ok); }
        else if (st.length && w < 48) is(E.station(S, city, pick(st)).ok);
        else if (!S.sub && S.tdeck.length && w < 50) is(E.drawTickets(S).ok);
        else if (up.length && w < 75) is(E.drawFaceUp(S, pick(up)).ok);
        else if (S.deck.length + S.discard.length) is(E.drawDeck(S).ok);
        else if (up.length) is(E.drawFaceUp(S, pick(up)).ok);
        else if (can.length) { const r = pick(can); is(E.claim(S, r.id, pick(E.payOptions(S, p, r.id))).ok); }
        else if (S.tdeck.length && !S.sub) is(E.drawTickets(S).ok);
        else if (st.length) is(E.station(S, city, pick(st)).ok);
        else if (!E.canAct(S, p)) is(E.pass(S).ok);
      }
      S.ev = [];
      const hands = S.P.reduce((a, P) => a + Object.values(P.hand).reduce((x, y) => { is(y >= 0); return x + y; }, 0), 0);
      eq(S.deck.length + S.discard.length + S.faceUp.filter(Boolean).length + hands + (S.tunnel ? S.tunnel.revealed.length : 0), 110);
    }
    eq(S.phase, 'over', 'ván ' + s + ' không kết thúc');
    S.result.players.forEach((x) => {
      const own = T.ROUTES.filter((r) => S.owner[r.id] === x.p);
      eq(x.routePts, own.reduce((a, r) => a + T.SCORE[r.len], 0)); eq(S.P[x.p].trains, 45 - own.reduce((a, r) => a + r.len, 0)); eq(S.P[x.p].stations, 3 - Object.values(S.station).filter((q) => q === x.p).length);
    });
  }
});
test('LL: mọi người đánh ngẫu nhiên 2–4 người, ván luôn kết thúc, luôn đủ 16 lá, ai còn trong vòng cầm đúng 1 lá', () => {
  for (let s = 1; s <= 300; s++) {
    const n = 2 + (s % 3), d = dice(s * 31), S = LL.newGame({ n, seed: s }); let k = 0;
    while (S.phase !== 'gameEnd' && k++ < 5000) {
      if (S.phase === 'roundEnd') { is(LL.nextRound(S)); continue; }
      LL.beginTurn(S); const L = LL.legalPlays(S, S.cur); is(L.length > 0, 'không còn nước đi'); is(LL.play(S, L[d(L.length)]).ok); S.ev = [];
      eq(S.deck.length + (S.removed ? 1 : 0) + S.faceUp.length + S.hands.concat(S.discards).reduce((a, x) => a + x.length, 0), 16);
      if (S.phase === 'play') S.hands.forEach((h, q) => eq(h.length, S.out[q] ? 0 : 1));
    }
    eq(S.phase, 'gameEnd'); is(S.winners.every((w) => S.tokens[w] >= S.goal));
  }
});
test('HK: cả hai chọn ngẫu nhiên, ván luôn kết thúc và người thắng đúng điều kiện', () => {
  for (let s = 1; s <= 300; s++) {
    const d = dice(s * 13), S = HK.newGame({ seed: s }); let k = 0;
    while (S.phase !== 'gameEnd' && k++ < 20000) {
      if (S.phase === 'roundEnd') { is(HK.nextRound(S)); continue; }
      if (S.step === 'draw') { is(HK.draw(S)); continue; }
      if (S.step === 'respond') { is(HK.respond(S, d(S.pend.kind === 'gift' ? 3 : 2)).ok); continue; }
      const c = HK.candidates(S, S.cur, false); is(c.length > 0); is(HK.act(S, HK.toAct(c[d(c.length)])).ok); S.ev = [];
    }
    const t = HK.tally(S), w = S.winner; is(t.geishas[w] >= 4 || t.charm[w] >= 11); is(t.charm[1 - w] < 11);
  }
});
