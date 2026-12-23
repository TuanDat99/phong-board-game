// Đóng vai người chơi qua giao diện thật: đánh đủ 8 nhân vật, dùng và nhận đủ 4 hành động Geisha, làm đủ các việc trong Tàu Xuyên Âu.
// Mỗi vai chạy cả tiếng Việt lẫn tiếng Anh; bản tiếng Anh không được sót chữ Việt nào trên màn hình.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

// gom mọi chữ Việt còn hiện trên màn hình (bỏ tên thành phố và nút đổi tiếng) trong lúc trang đang chạy
async function watchEnglish(page) {
  await page.addInitScript(() => {
    const VI = /[àảãạăằắẳẵặâầấẩẫậèẻẽẹêềếểễệìỉĩịòỏõọôồốổỗộơờớởỡợùủũụưừứửữựỳýỷỹỵđ]/i; window.__vi = [];
    const plain = (s) => (window.TTR ? Object.values(TTR.CITY_DATA).reduce((x, c) => x.split(c[0]).join(''), s) : s).replace(/Ngôn ngữ|Tiếng Việt/g, '');
    const scan = () => {
      if (!document.body || window.__vi.length > 20) return;
      const seen = document.body.innerText.split('\n'); document.querySelectorAll('[title],[aria-label]').forEach((e) => seen.push(e.getAttribute('title') || '', e.getAttribute('aria-label') || ''));
      seen.push(document.title); seen.forEach((s) => { if (VI.test(plain(s)) && window.__vi.indexOf(s) < 0) window.__vi.push(s); });
      if (window.tr) Object.keys(tr.miss).forEach((k) => { if (window.__vi.indexOf(k) < 0) window.__vi.push(k); });
    };
    addEventListener('load', () => { scan(); setInterval(scan, 150); });
  });
}
const viLeft = (page) => page.evaluate(() => new Promise((r) => setTimeout(() => r(window.__vi || []), 200)));
const LANGS = ['vi', 'en'];
async function open(page, game, lang) {
  const errors = await prepare(page);
  if (lang === 'en') await watchEnglish(page);
  await page.goto('games/' + game + '/index.html?fast&lang=' + lang);
  await page.locator('.lby-go').waitFor();
  return errors;
}

/* ---------- Thư Tình Hoàng Cung ---------- */
// [việc, bài của bạn, bài của máy, nước đi, dòng nhật ký tiếng Việt, tiếng Anh, thay đổi thêm của thế bài]
const LETTER = [
  ['Cận vệ đoán đúng', [1, 4], [6], { i: 0, target: 1, guess: 6 }, 'đoán Máy cầm Nhà vua và đoán trúng!', 'guessed that Bot held King: correct!'],
  ['Cận vệ đoán sai', [1, 4], [6], { i: 0, target: 1, guess: 8 }, 'đoán Máy cầm Công chúa nhưng sai.', 'guessed that Bot held Princess: wrong.'],
  ['Mục sư xem bài', [2, 4], [6], { i: 0, target: 1 }, 'Bạn đánh Mục sư và xem bài của Máy.', 'You played the Priest and looked at the hand of Bot.'],
  ['Nam tước thắng', [3, 6], [2], { i: 0, target: 1 }, 'so bài với Máy: Máy thấp hơn.', 'compared hands with Bot: Bot had the lower card.'],
  ['Nam tước thua vì lá còn lại nhỏ', [3, 1], [3], { i: 0, target: 1 }, 'so bài với Máy: Bạn thấp hơn.', 'compared hands with Bot: You had the lower card.'],
  ['Nam tước hoà', [3, 4], [4], { i: 0, target: 1 }, 'so bài với Máy: hòa.', 'compared hands with Bot: tie.'],
  ['Cô hầu', [4, 6], [2], { i: 0 }, 'Bạn đánh Cô hầu, được bảo vệ đến lượt sau.', 'You played the Handmaid: protected until the next turn.'],
  ['Hoàng tử bắt máy bỏ Công chúa', [5, 1], [8], { i: 0, target: 1 }, 'Bạn đánh Hoàng tử: Máy bỏ Công chúa.', 'You played the Prince: Bot discarded Princess.'],
  ['Hoàng tử lên chính mình', [5, 1], [4], { i: 0, target: 0 }, 'Bạn đánh Hoàng tử lên chính mình: Bạn bỏ Cận vệ.', 'You played the Prince (self): You discarded Guard.'],
  ['Nhà vua đổi bài', [6, 1], [4], { i: 0, target: 1 }, 'Bạn đánh Nhà vua và đổi bài với Máy.', 'You played the King and traded hands with Bot.'],
  ['Nữ bá tước', [7, 2], [4], { i: 0 }, 'Bạn đánh Nữ bá tước (không có hiệu ứng).', 'You played the Countess (no effect).'],
  ['Công chúa tự bỏ', [8, 2], [4], { i: 0 }, 'Bạn bỏ Công chúa và bị loại!', 'You discarded the Princess and got knocked out!'],
  ['Máy có Cô hầu, Cận vệ vô hiệu', [1, 2], [4], { i: 0, none: true }, 'Bạn đánh Cận vệ nhưng không còn ai nhắm được', 'You played Guard, but there was nobody to target', { protect: [false, true] }]
];
for (const lang of LANGS) {
  test('Thư Tình, đóng vai đủ 8 nhân vật (' + lang + ')', async ({ page }) => {
    const errors = await open(page, 'loveletter', lang);
    await page.locator('.lby [data-g="n"] [data-v="2"]').click();
    await page.locator('.lby-go').click();
    for (const [name, me, bot, pl, vi, en, more] of LETTER) {
      await page.evaluate(([me, bot, more]) => {
        LLUI.newGame();
        Object.assign(LLUI.state(), { cur: 0, drawn: true, hands: [me, bot], deck: [1, 1, 2, 4, 5], removed: 3, faceUp: [3, 5, 1], discards: [[], []], protect: [false, false] }, more || {});
        LLUI.redraw();
      }, [me, bot, more]);
      await page.locator('.hc[data-i="' + pl.i + '"]').click();
      await page.evaluate((pl) => {
        const b = [...document.querySelectorAll('#bar [data-pl]')].find((x) => { const d = JSON.parse(x.dataset.pl); return d.i === pl.i && d.target === pl.target && d.guess === pl.guess; });
        if (!b) throw new Error('không thấy nút cho nước đi ' + JSON.stringify(pl) + ': ' + document.querySelector('#bar').innerText);
        b.click();
      }, pl);
      await expect.poll(() => page.evaluate(() => LLUI.state().log.map((l) => l.msg).join('\n')), { message: name }).toContain(lang === 'vi' ? vi : en);
    }
    // thua vì so bài: màn hết vòng phải nói rõ lá nào nhỏ hơn lá nào
    await page.evaluate(() => { LLUI.newGame(); Object.assign(LLUI.state(), { cur: 0, drawn: true, hands: [[3, 1], [3]], deck: [1, 1, 2], protect: [false, false] }); LLUI.redraw(); });
    await page.locator('.hc[data-i="0"]').click();
    await expect(page.locator('#bar [data-pl]')).toContainText(lang === 'vi' ? 'So lá Cận vệ (1) của bạn với Máy' : 'Compare your Guard (1) with Bot');
    await page.locator('#bar [data-pl]').click();
    await page.locator('#ov [data-act="next"]').waitFor();
    await expect(page.locator('#ov')).toContainText(lang === 'vi' ? 'Bạn thua khi so bài: Cận vệ (1) nhỏ hơn Nam tước (3).' : 'You lost the comparison: Guard (1) is lower than Baron (3).');
    if (lang === 'en') expect(await viLeft(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

/* ---------- Phố Geisha ---------- */
for (const lang of LANGS) {
  test('Phố Geisha, dùng đủ 4 hành động và nhận quà của máy (' + lang + ')', async ({ page }) => {
    const errors = await open(page, 'geisha', lang);
    await page.locator('.lby-go').click();
    const logs = () => page.evaluate(() => HKUI.state().log.map((l) => l.msg).join('\n'));
    const mine = { vi: ['Bạn úp 1 lá làm Bí mật.', 'Bạn đổi chác: úp bỏ 2 lá.', 'Máy nhận 1 lá, bạn giữ 2 lá còn lại.', 'Máy chọn một cặp, bạn nhận cặp còn lại.'],
      en: ['You placed 1 card face down as the Secret.', 'You made a Trade-off: 2 cards removed face down.', 'Bot took 1 card, you kept the other 2.', 'Bot took one set, you got the other set.'] }[lang];
    for (let a = 0; a < 4; a++) {
      await page.evaluate(() => { HKUI.newGame(); Object.assign(HKUI.state(), { cur: 0, step: 'act' }); HKUI.state().hands[0] = [0, 1, 2, 3, 4, 5, 6]; HKUI.redraw(); });
      await page.locator('#bar [data-a="' + a + '"]').click();
      for (let i = 0; i <= a; i++) await page.locator('.hc[data-i="' + i + '"]').click();
      await page.locator('#bar [data-do="ok"]').click();
      await expect.poll(logs).toContain(mine[a]);
    }
    // vai người nhận: máy tặng quà, rồi máy thi đấu
    for (const [pend, ch, want, say] of [[{ kind: 'gift', by: 1, cards: [6, 5, 0] }, 0, [0, 0, 0, 0, 0, 0, 1], { vi: 'Bạn nhận 1 lá, máy giữ 2 lá còn lại.', en: 'You took 1 card, bot kept the other 2.' }],
      [{ kind: 'comp', by: 1, groups: [[6, 6], [5, 0]] }, 1, [1, 0, 0, 0, 0, 1, 0], { vi: 'Bạn chọn một cặp, máy nhận cặp còn lại.', en: 'You took one set, bot got the other set.' }]]) {
      await page.evaluate((pend) => { HKUI.newGame(); Object.assign(HKUI.state(), { cur: 1, step: 'respond', pend }); HKUI.redraw(); }, pend);
      await page.locator('[data-ch="' + ch + '"]').click();
      await expect.poll(logs).toContain(say[lang]);
      expect(await page.evaluate(() => HKUI.state().board[0])).toEqual(want);
    }
    if (lang === 'en') expect(await viLeft(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

/* ---------- Tàu Xuyên Âu ---------- */
for (const lang of LANGS) {
  test('Tàu Xuyên Âu, đóng vai: xây tuyến, phà, hầm (trả thêm và bỏ), nhà ga, rút vé (' + lang + ')', async ({ page }) => {
    const errors = await open(page, 'ttr', lang);
    const W = { vi: { claim: 'Bạn xây tuyến', fail: 'Bạn không qua được đường hầm', station: 'Bạn xây nhà ga tại Paris.', keep: 'Bạn giữ 1 vé đích.' }, en: { claim: 'You claimed', fail: 'You could not pay for the tunnel', station: 'You built a station in Paris.', keep: 'You kept Destination Tickets: 1.' } }[lang];
    const logs = () => page.evaluate(() => TTRUI.state().log.map((l) => l.msg).join('\n'));
    // ván mới, tới lượt bạn, tay bài cho sẵn; trả về mã tuyến cần dùng
    const setup = async (kind) => {
      await page.evaluate(() => { Common.closeLobby(); TTRUI.newGame(2, 'easy', 'red', 11); });
      await page.locator('#sheet [data-k]').nth(0).click(); await page.locator('#sheet [data-k]').nth(1).click(); await page.locator('#keep').click();
      await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0 && TTRUI.state().phase === 'play', null, { timeout: 15000 });
      return page.evaluate((kind) => {
        const G = TTRUI.state(), free = (r) => G.owner[r.id] < 0 && !TTR.G.isBlocked(G, r.id, 0);
        Object.keys(G.P[0].hand).forEach((c) => { G.P[0].hand[c] = 0; }); G.P[0].hand.red = 6; G.P[0].hand.loco = 2;
        const r = TTR.ROUTES.find((x) => free(x) && (x.color === 'gray' || x.color === 'red') && (kind === 'ferry' ? x.ferry && x.len <= 3 : kind === 'tunnel' ? x.tunnel && x.len <= 3 : !x.ferry && !x.tunnel && x.len === 3));
        if (kind === 'tunnel') G.deck.push('blue', 'white', 'red'); // đúng 1 lá trùng màu đỏ
        return r.id;
      }, kind);
    };
    for (const kind of ['plain', 'ferry', 'tunnel', 'tunnelNo']) {
      const id = await setup(kind.replace('No', ''));
      await page.evaluate((id) => TTRUI.route(id), id);
      await page.locator('#sheet .pay:visible').first().click(); await page.locator('#payGo').click();
      if (kind === 'tunnel') await page.locator('#payGo').click();
      if (kind === 'tunnelNo') { await page.locator('#sheet [data-pay="0"]').click(); await page.locator('#sheet [data-give]').click(); }
      await expect.poll(logs, { message: kind }).toContain(kind === 'tunnelNo' ? W.fail : W.claim);
      expect(await page.evaluate((id) => TTRUI.state().owner[id], id), kind).toBe(kind === 'tunnelNo' ? -1 : 0);
    }
    await setup('plain'); await page.evaluate(() => TTRUI.city('par')); await page.locator('#sheet .pay:visible').first().click(); await page.locator('#payGo').click(); await expect.poll(logs).toContain(W.station);
    await setup('plain'); await page.locator('#tdeck').click(); await page.locator('#sheet [data-k]').first().click(); await page.locator('#keep').click(); await expect.poll(logs).toContain(W.keep);
    if (lang === 'en') expect(await viLeft(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

/* ---------- cả ván bằng tiếng Anh, hướng dẫn và nút đổi tiếng ---------- */
for (const [game, bot] of [['ttr', '__ttrBot(3, "medium")'], ['loveletter', '__llBot(3, "medium")'], ['geisha', '__hkBot("medium")'], ['saigon', '__sgBot({ mode: "fast", level: "medium" })']]) {
  test(game + ': chơi hết ván và đọc hết hướng dẫn bằng tiếng Anh, không sót chữ Việt', async ({ page }) => {
    const errors = await open(page, game, 'en');
    await page.locator('.lby').getByRole('button', { name: 'How to play' }).click();
    const n = await page.locator('.gd-wrap [data-s], .gd-wrap .gd-nav button').count();
    for (let i = 0; i < Math.max(n, 12); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(170); }
    await page.keyboard.press('Escape');
    const r = await page.evaluate('window.' + bot);
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true });
    expect(await viLeft(page)).toEqual([]);
    expect(errors).toEqual([]);
  });
}
test('Đổi tiếng ở trang chủ và ở màn bắt đầu: nhớ lựa chọn, mở lại đúng game', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('index.html');
  await expect(page.locator('.gc h2')).toHaveText(['Tàu Xuyên Âu', 'Thư Tình Hoàng Cung', 'Phố Geisha', 'SaiGonMonopoly']);
  await page.locator('.hd [data-lang="en"]').click();
  await expect(page.locator('.gc h2')).toHaveText(['Ticket to Ride', 'Love Letter', 'Hanamikoji', 'SaiGonMonopoly']);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('.gc-loveletter .btn').first().click();
  const f = page.frameLocator('#v-loveletter iframe');
  await expect(f.locator('.lby-go')).toHaveText('Start');
  await f.locator('.lby-hero [data-lang="vi"]').click();
  await expect(f.locator('.lby-go')).toHaveText('Bắt đầu chơi');
  await expect(page).toHaveURL(/#loveletter$/);
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  expect(errors).toEqual([]);
});

/* ---------- lá đã dùng hoặc đã bỏ: xám, nằm riêng ở góc; dùng lại thì lên màu ---------- */
const grey = (l) => l.evaluate((e) => /grayscale\(1\)/.test(getComputedStyle(e).filter));
const mid = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('Thư Tình: lá đã đánh và lá bỏ đầu vòng màu xám, xa bộ bài; bài trên tay giữ màu', async ({ page }) => {
  const errors = await open(page, 'loveletter', 'vi');
  for (const n of [2, 3, 4]) {
    if (n > 2) { await page.reload(); await page.locator('.lby-go').waitFor(); }
    await page.locator('.lby [data-g="n"] [data-v="' + n + '"]').click(); await page.locator('.lby-go').click();
    await page.evaluate(() => {
      LLUI.newGame();
      const G = LLUI.state(), of = (f) => Array.from({ length: G.n }, (_, p) => f(p));
      Object.assign(G, { cur: 0, drawn: true, hands: of((p) => (p ? [4] : [1, 5])), discards: of((p) => (p ? [3] : [2, 4])), deck: [1, 1, 2], removed: 8, faceUp: G.n === 2 ? [7, 1, 3] : [] });
      LLUI.redraw();
    });
    const dead = page.locator('.disc .lc, .out .lc'), count = await dead.count();
    expect(count).toBe(n === 2 ? 7 : n + 2);
    for (let i = 0; i < count; i++) await expect.poll(() => grey(dead.nth(i)), { message: n + ' người, lá bỏ thứ ' + i }).toBe(true);
    for (const l of await page.locator('.hand .lc, #deck .lc').all()) expect(await grey(l)).toBe(false);
    const deck = await mid(page.locator('#deck'));
    for (const l of await page.locator('#meRow .disc .lc, .out .lc').all()) expect(far(await mid(l), deck)).toBeGreaterThan(200);
  }
  // rê chuột vào lá bỏ thì thấy lại màu
  const card = page.locator('#meRow .disc .lc').last(); await card.hover(); await expect.poll(() => grey(card)).toBe(false);
  expect(errors).toEqual([]);
});
test('Phố Geisha: lá bỏ đầu vòng và hai lá Đổi chác màu xám, lá Bí mật vẫn có màu', async ({ page }) => {
  const errors = await open(page, 'geisha', 'vi');
  await page.locator('.lby-go').click();
  await page.evaluate(() => { HKUI.newGame(); Object.assign(HKUI.state(), { cur: 0, step: 'act', secret: [6, 5], trade: [[0, 1], [2, 3]] }); HKUI.redraw(); });
  const dead = page.locator('[data-k="rem"] .lc, [data-k^="t0-"] .lc, [data-k^="t1-"] .lc'); await expect(dead).toHaveCount(5);
  for (const l of await dead.all()) await expect.poll(() => grey(l)).toBe(true);
  for (const l of await page.locator('[data-k="s0"] .lc, [data-k="s1"] .lc, .hand .lc, #deck .lc').all()) expect(await grey(l)).toBe(false);
  expect(far(await mid(page.locator('[data-k="rem"]')), await mid(page.locator('#deck')))).toBeGreaterThan(70);
  expect(errors).toEqual([]);
});
test('Tàu Xuyên Âu: bài đã trả vào chồng bỏ màu xám; hết chồng rút thì xáo lại thành chồng rút có màu', async ({ page }) => {
  const errors = await open(page, 'ttr', 'vi');
  await page.evaluate(() => { Common.closeLobby(); TTRUI.newGame(2, 'easy', 'red', 11); });
  await page.locator('#sheet [data-k]').nth(0).click(); await page.locator('#sheet [data-k]').nth(1).click(); await page.locator('#keep').click();
  const myTurn = () => page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0 && TTRUI.state().phase === 'play', null, { timeout: 15000 });
  await myTurn();
  const id = await page.evaluate(() => {
    const G = TTRUI.state(), h = G.P[0].hand; Object.keys(h).forEach((c) => { G.discard = G.discard.concat(Array(h[c]).fill(c)); h[c] = 0; }); h.red = 3;
    return TTR.ROUTES.find((x) => G.owner[x.id] < 0 && !TTR.G.isBlocked(G, x.id, 0) && !x.ferry && !x.tunnel && x.len === 3 && (x.color === 'gray' || x.color === 'red')).id;
  });
  await page.evaluate((id) => TTRUI.route(id), id); await page.locator('#sheet .pay:visible').first().click(); await page.locator('#payGo').click();
  await myTurn();
  const n = await page.evaluate(() => TTRUI.state().discard.length); expect(n).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#dump .cnt')).toHaveText(String(n)); await expect.poll(() => grey(page.locator('#dump'))).toBe(true); expect(await grey(page.locator('#deck'))).toBe(false);
  // chồng rút cạn: bấm rút là chồng bỏ thành chồng rút mới, ô bỏ bài trống lại
  await page.evaluate(() => { const G = TTRUI.state(); G.discard = G.discard.concat(G.deck.splice(0)); });
  await page.locator('#deck').click();
  await expect(page.locator('#dump')).toHaveClass(/none/); await expect(page.locator('#dump .tc')).toHaveCount(0);
  expect(await page.evaluate(() => TTRUI.state().deck.length)).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

/* ---------- bảng trả bài: chọn, đổi ý, quay lại rồi mới xây ---------- */
async function ttrTurn(page, hand) {
  await page.evaluate(() => { Common.closeLobby(); TTRUI.newGame(2, 'easy', 'red', 11); });
  await page.locator('#sheet [data-k]').nth(0).click(); await page.locator('#sheet [data-k]').nth(1).click(); await page.locator('#keep').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0 && TTRUI.state().phase === 'play', null, { timeout: 15000 });
  await page.evaluate((hand) => { const h = TTRUI.state().P[0].hand; Object.keys(h).forEach((c) => { h[c] = hand[c] || 0; }); }, hand);
}
// mở bảng của tuyến đầu tiên hợp điều kiện (viết bằng chữ), trả về mã tuyến
const openRoute = (page, cond) => page.evaluate((cond) => {
  const G = TTRUI.state(), ok = new Function('x', 'return ' + cond), r = TTR.ROUTES.find((x) => G.owner[x.id] < 0 && !TTR.G.isBlocked(G, x.id, 0) && ok(x));
  TTRUI.route(r.id); return r.id;
}, cond);
const inHand = (page) => page.evaluate(() => { const h = TTRUI.state().P[0].hand, o = {}; Object.keys(h).forEach((c) => { if (h[c]) o[c] = h[c]; }); return o; });
const owner = (page, id) => page.evaluate((id) => TTRUI.state().owner[id], id);
const chosen = (page) => page.locator('#sheet .pay.on').getAttribute('aria-label');

test('Bảng trả bài, tuyến một màu: đổi cách trả nhiều lần, thu gọn, quay lại không mất gì, xây đúng cách đã chọn', async ({ page }) => {
  const errors = await open(page, 'ttr', 'vi'), hand = { red: 4, loco: 3 }, red4 = 'x.color==="red"&&x.len===4&&!x.tunnel';
  await ttrTurn(page, hand);
  let id = await openRoute(page, red4);
  // một màu: chọn sẵn cách ít Đầu máy nhất, xây được ngay
  expect(await chosen(page)).toBe('Trả 4 lá Đỏ'); await expect(page.locator('#payGo')).toBeEnabled(); await expect(page.locator('#sheet .pay:visible')).toHaveCount(1);
  await page.locator('[data-more]').click(); await expect(page.locator('#sheet .pay:visible')).toHaveCount(4);
  for (const [i, say] of [[3, 'Trả 1 lá Đỏ 3 Đầu máy'], [1, 'Trả 3 lá Đỏ 1 Đầu máy'], [0, 'Trả 4 lá Đỏ'], [2, 'Trả 2 lá Đỏ 2 Đầu máy']]) {
    await page.locator('#sheet .pay').nth(i).click(); expect(await chosen(page)).toBe(say); await expect(page.locator('#sheet .pay.on')).toHaveCount(1);
  }
  expect(await inHand(page)).toEqual(hand); expect(await owner(page, id)).toBe(-1); // mới chọn thôi, chưa trả
  await page.locator('[data-more]').click(); expect(await chosen(page)).toBe('Trả 4 lá Đỏ'); // thu gọn: cách đang ẩn trả về cách mặc định
  await page.locator('[data-back]').click(); await expect(page.locator('#sheet')).toBeHidden();
  expect(await inHand(page)).toEqual(hand); expect(await page.evaluate(() => TTRUI.state().cur)).toBe(0);
  id = await openRoute(page, red4); await page.locator('[data-more]').click(); await page.locator('#sheet .pay').nth(2).click(); await page.locator('#payGo').click();
  await expect.poll(() => owner(page, id)).toBe(0); expect(await inHand(page)).toEqual({ red: 2, loco: 1 });
  expect(errors).toEqual([]);
});
test('Bảng trả bài, tuyến xám: nhiều màu thì phải tự chọn, nhấc màu nào trên tay thì chọn sẵn màu đó; phà bắt buộc Đầu máy', async ({ page }) => {
  const errors = await open(page, 'ttr', 'vi'), hand = { red: 3, blue: 3, green: 2, white: 1, loco: 2 };
  await ttrTurn(page, hand);
  await openRoute(page, 'x.color==="gray"&&x.len===3&&!x.tunnel&&!x.ferry');
  await expect(page.locator('#sheet')).toContainText('Các lá phải cùng một màu'); await expect(page.locator('#payGo')).toBeDisabled(); await expect(page.locator('#sheet .pay.on')).toHaveCount(0);
  const labels = () => page.locator('#sheet .pay:visible').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label')).sort());
  expect(await labels()).toEqual(['Trả 1 lá Trắng 2 Đầu máy', 'Trả 2 lá Xanh lá 1 Đầu máy', 'Trả 3 lá Xanh dương', 'Trả 3 lá Đỏ']);
  await page.locator('#sheet .pay:visible').first().click(); await expect(page.locator('#payGo')).toBeEnabled(); await page.locator('#sheet .x').click();
  // nhấc nhóm xanh lá trên tay rồi mở tuyến
  await page.evaluate(() => { TTRUI.city('par'); }); await page.locator('[data-back]').click();
  await page.locator('#hand .hg').first().click(); const picked = await page.locator('#hand .hg.on').getAttribute('data-c');
  if (picked !== 'loco' && hand[picked]) { const id = await openRoute(page, 'x.color==="gray"&&x.len===3&&!x.tunnel&&!x.ferry'); await expect(page.locator('#sheet .pay.on')).toHaveCount(1); expect(await owner(page, id)).toBe(-1); await page.locator('[data-back]').click(); }
  // phà 2 đầu máy: cách nào cũng có ít nhất 2 Đầu máy; bớt còn 1 Đầu máy thì không mở được bảng
  await page.evaluate(() => { const h = TTRUI.state().P[0].hand; h.red = 6; }); await openRoute(page, 'x.ferry===2');
  for (const l of await labels()) expect(l).toMatch(/[2-9] Đầu máy/);
  await page.locator('[data-back]').click(); await page.evaluate(() => { TTRUI.state().P[0].hand.loco = 1; }); await openRoute(page, 'x.ferry===2'); await expect(page.locator('#sheet')).toBeHidden(); await expect(page.locator('#toast')).toContainText('Đầu máy');
  expect(errors).toEqual([]);
});
test('Đường hầm: đổi cách trả thêm, bấm Bỏ hầm rồi quay lại, trả đúng cách cuối cùng; không đủ bài thì chỉ lấy lại bài', async ({ page }) => {
  const errors = await open(page, 'ttr', 'vi'), red2 = 'x.tunnel&&x.color==="red"&&x.len===2';
  await ttrTurn(page, { red: 5, loco: 2 });
  await page.evaluate(() => TTRUI.state().deck.push('white', 'loco', 'red'));
  let id = await openRoute(page, red2); await expect(page.locator('#payGo')).toHaveText('Đào hầm'); await expect(page.locator('#spare')).toHaveText('Bạn còn 5 lá để trả thêm: chắc chắn qua được.');
  // trả toàn Đầu máy thì chỉ Đầu máy mới tính nên dư 0; đổi lại màu Đỏ thì dòng báo đổi theo
  await page.locator('#sheet .pay[aria-label="Trả  2 Đầu máy"]').click(); await expect(page.locator('#spare')).toHaveClass(/none/); await page.locator('#sheet .pay').first().click(); await expect(page.locator('#spare')).toHaveClass(/ok/);
  await page.locator('#payGo').click();
  await expect(page.locator('#sheet')).toContainText('Lật trúng 2 lá Đỏ hoặc Đầu máy nên phải trả thêm 2 lá'); await expect(page.locator('#sheet .p1')).toHaveCount(2); await expect(page.locator('#sheet .pay:visible')).toHaveCount(3); expect(await chosen(page)).toBe('Trả 2 lá Đỏ');
  await page.locator('#sheet .pay').nth(2).click(); await page.locator('#sheet .pay').nth(1).click(); expect(await chosen(page)).toBe('Trả 1 lá Đỏ 1 Đầu máy');
  await page.locator('[data-pay="0"]').click(); await expect(page.locator('#payGo')).toBeHidden(); await expect(page.locator('#sheet')).toContainText('mất lượt');
  await page.locator('[data-stay]').click(); await expect(page.locator('#payGo')).toBeVisible(); expect(await chosen(page)).toBe('Trả 1 lá Đỏ 1 Đầu máy');
  expect(await inHand(page)).toEqual({ red: 5, loco: 2 }); await page.locator('#payGo').click();
  await expect.poll(() => owner(page, id)).toBe(0); expect(await inHand(page)).toEqual({ red: 2, loco: 1 });
  // vừa đủ 2 lá mà phải trả thêm: chỉ còn nút lấy lại bài
  await ttrTurn(page, { red: 2 }); await page.evaluate(() => TTRUI.state().deck.push('white', 'blue', 'red'));
  id = await openRoute(page, red2); await expect(page.locator('#spare')).toHaveText(/không còn lá nào để trả thêm/); await page.locator('#payGo').click(); await expect(page.locator('#sheet')).toContainText('Bạn không còn lá nào để trả.'); await expect(page.locator('#sheet')).toContainText('chỉ mất lượt này'); await expect(page.locator('#payGo')).toHaveCount(0);
  await page.locator('[data-pay="0"]').click(); await expect.poll(() => page.evaluate(() => TTRUI.state().phase)).toBe('play');
  expect(await owner(page, id)).toBe(-1); expect((await inHand(page)).red).toBe(2);
  expect(errors).toEqual([]);
});

test('Đường hầm: máy đào hầm, dù qua hay không, bảng đánh dấu +1 đúng các lá trùng màu', async ({ page }) => {
  const errors = await open(page, 'ttr', 'vi');
  for (const [reds, top, plus, says] of [[2, ['white', 'blue', 'red'], 1, 'phải trả thêm 1 lá'], [4, ['loco', 'blue', 'red'], 2, 'phải trả thêm 2 lá'], [2, ['white', 'blue', 'blue'], 0, 'không trúng lá nào']]) {
    // vòng sau mở ván mới ngay lúc bảng hầm của ván trước còn đang hiện: bảng cũ không được đóng nhầm bảng chọn vé mới
    await ttrTurn(page, { red: 4 });
    const r = await page.evaluate(([reds, top]) => new Promise((res) => {
      const G = TTRUI.state(), E = TTR.G, ai = E.aiStep, x = TTR.ROUTES.find((q) => q.tunnel && q.color === 'red' && q.len === 2 && E.canClaim(G, 0, q.id));
      Object.keys(G.P[1].hand).forEach((c) => { G.P[1].hand[c] = c === 'red' ? reds : 0; });
      // bắt máy đào đúng đường hầm này; chép lại bảng ngay khi hiện (chế độ ?fast đóng rất nhanh)
      E.aiStep = function (S) { E.aiStep = ai; S.deck.push(...top); E.claim(S, x.id, { color: 'red', loco: 0 }); if (S.phase === 'tunnel') E.tunnelPay(S, !!S.tunnel.more); return true; };
      new MutationObserver((_, o) => { const f = document.querySelector('#sheet .flips'); if (!f) return; o.disconnect(); res({ plus: f.querySelectorAll('.p1').length, hit: [...f.children].map((e) => e.classList.contains('hit')), text: document.querySelector('#sheet').textContent }); }).observe(document.querySelector('#sheet'), { childList: true, subtree: true });
      G.sub = 1; TTRUI.redraw(); document.querySelector('#deck').click(); setTimeout(() => res({ why: [G.cur, G.phase, G.sub, TTRUI.busy(), G.owner[x.id], G.log.slice(-4).map((l) => l.msg)].join(' / ') }), 6000);
    }), [reds, top]);
    expect(r.why).toBeUndefined(); expect(r.plus).toBe(plus); expect(r.hit).toEqual(top.slice().reverse().map((c) => c === 'red' || c === 'loco')); expect(r.text).toContain(says);
  }
  expect(errors).toEqual([]);
});
