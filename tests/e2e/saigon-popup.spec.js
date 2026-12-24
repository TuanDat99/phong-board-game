// SaiGonMonopoly: popup trên trang thật. Lấy thế cờ từ các ván máy đấu máy, nạp vào trang rồi so:
// popup mở ra đúng loại, đủ nút, đúng số, nút nào sáng nút nào mờ, thanh nút dưới, và bảng kết quả báo đúng người thắng.
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');
const { SG } = require('../saigon-referee.js');
const { open, buttons, setup, P: PANEL } = require('../saigon-popup.js');

const copy = (x) => JSON.parse(JSON.stringify(x)),
  flat = (s) => s.replace(/&amp;/g, '&').replace(/\s+/g, '');

// các bộ người 0 xây được lúc này
const canBuild = (G) =>
  G.rule.spot
    ? SG.SETS.filter((set) => set.includes(G.P[0].pos) && !SG.whyNotBuild(G, 0, G.P[0].pos)) // kiểu Sài Gòn: chỉ ô đang đứng
    : SG.SETS.filter((set) => set.every((i) => G.owner[i] === 0) && set.some((i) => !SG.whyNotBuild(G, 0, i)));
// phải mời xây ngay: vừa đi xong, quân đang đứng trên một ô thuộc bộ xây được
const invited = (G) =>
  !G.offer &&
  (G.phase === 'end' || (G.phase === 'roll' && G.dbl > 0)) &&
  canBuild(G).some((set) => set.includes(G.P[0].pos));

// tên của tình huống người 0 đang gặp: mỗi tên lấy vài thế cờ
function situation(G) {
  const X = G.P[0],
    kind = open(G).kind,
    t = SG.TILES[X.pos];
  const more = {
    jail: () => ['khám ' + X.jail, X.cash < SG.FINE ? 'thiếu tiền' : '', X.free.length ? 'có giấy' : ''],
    assets: () => [
      G.phase,
      G.phase === 'roll' ? 'đôi ' + G.dbl : '',
      SG.LOTS.some((i) => G.owner[i] === 0 && G.mort[i]) ? 'có thế chấp' : '',
      SG.LOTS.some((i) => G.owner[i] === 0 && G.h[i]) ? 'có nhà' : ''
    ],
    buy: () => [t.k, X.cash < t.price ? 'thiếu tiền' : 'đủ tiền', G.rule.auc === false ? 'không đấu giá' : ''],
    auction: () => [G.auc.bid ? 'đã có giá' : 'mở giá', X.cash < G.auc.bid + 100 ? 'hết tiền' : ''],
    bus: () => [SG.busSteps(G).length + ' cách đi'],
    fest: () => [Math.min(SG.festLots(G, 0).length, 3) + ' ô'],
    debt: () => [
      G.debts[0].to >= 0 ? 'nợ người' : 'nợ ngân hàng',
      SG.liquid(G, 0) < G.debts[0].amt ? 'hết cách' : 'xoay được'
    ],
    offer: () => [
      G.offer.give.lots.length ? 'nhận đất' : '',
      G.offer.get.lots.length ? 'đưa đất' : '',
      G.offer.give.lots.concat(G.offer.get.lots).some((i) => G.mort[i]) ? 'có thế chấp' : '',
      G.offer.give.cash ? 'thêm tiền' : ''
    ],
    mort: () => [X.cash < 500 ? 'ít tiền' : 'đủ tiền'],
    any: () => []
  }[kind]();
  if (invited(G)) more.unshift('được mời xây');
  return [kind].concat(more).filter(Boolean).join(', ');
}

// thế cờ trước mỗi quyết định của người 0, và thế cờ ngay trước nước cuối cùng của ván
function collect(games, each) {
  const got = {},
    ends = [];
  for (let k = 0; k < games; k++) {
    const o = setup(k),
      G = SG.newGame(o);
    let last = null;
    while (G.phase !== 'over') {
      G.ev = [];
      G.log = [];
      const p = SG.actor(G);
      if (p === 0) {
        const s = situation(G),
          a = (got[s] = got[s] || []);
        if (a.length < each) a.push(copy(G));
      }
      // chỉ giữ bản sao khi ván sắp xong: còn hai người, hoặc sắp hết vòng
      if (p !== 0 && (G.P.filter((P) => !P.out).length === 2 || G.round > 40)) last = copy(G);
      else last = null;
      SG.aiStep(G, p);
    }
    if (last && !last.P[0].out) ends.push({ from: last, result: copy(G.result), ch: G.P.map((P) => P.ch) });
  }
  return { got, ends };
}

// thanh nút dưới, tính lại từ ván: [việc, mờ]
function barOf(G, asked) {
  const X = G.P[0],
    turn = !G.offer && /^(roll|end)$/.test(G.phase),
    tools = [...(turn && !asked && canBuild(G).length ? [['site', false]] : []), ['assets', false], ['trade', false]];
  if (G.offer || G.auc) return [];
  if (G.phase === 'roll' && X.jail) return tools; // ba cách ra khám nằm trên phiếu giữa bàn
  if (G.phase === 'roll') return [['roll', false], ...tools];
  if (G.phase === 'end') return [['end', false], ...tools];
  if (G.phase === 'debt')
    return [['paydebt', X.cash < G.debts[0].amt], ...tools, ['bankrupt', SG.liquid(G, 0) >= G.debts[0].amt]];
  return [];
}

// chạy trong trang: đọc popup đang mở
function look() {
  const list = (root) =>
      [...root.querySelectorAll('button')].map((b) => ({
        act: b.dataset.do,
        i: b.dataset.i == null ? null : +b.dataset.i,
        v: b.dataset.v == null ? null : +b.dataset.v,
        off: b.classList.contains('off') || b.getAttribute('aria-disabled') === 'true',
        say: b.textContent.replace(/\s+/g, '')
      })),
    // nút nằm trong màn hình và không bị lớp khác che
    lost = (root) =>
      [...root.querySelectorAll('button')]
        .filter((b) => {
          b.scrollIntoView({ block: 'nearest' });
          const r = b.getBoundingClientRect(),
            hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !hit || !(hit === b || b.contains(hit));
        })
        .map((b) => b.dataset.do + ':' + (b.dataset.i || '')),
    sheet = document.querySelector('#sheet'),
    ov = document.querySelector('#ov'),
    inOv = !ov.hidden && ov.children.length > 0;
  return {
    sheet: sheet.dataset.k || '',
    ov: inOv,
    list: list(inOv ? ov : sheet),
    lost: lost(inOv ? ov : sheet),
    bar: list(document.querySelector('#bar')).map((b) => [b.act, b.off])
  };
}

// chạy trong trang: từ câu hỏi đang chờ, mở từng thứ xem được, có khi mở chồng hai lớp, rồi đóng bằng cả ba cách.
// kind: đang ở bàn nào, để thử thêm việc đổi bàn giữa chừng; '' thì thôi
async function peekAll(kind) {
  const VIEW = /^(tile|assets|trade)$/,
    bad = [],
    sign = () => JSON.stringify(Object.assign({}, SGUI.state(), { ev: 0, log: 0 })),
    was = sign(),
    list = () =>
      [...document.querySelectorAll('#ov:not([hidden]) button, #sheet button, #bar button, .pl')].filter((b) => {
        const r = b.getBoundingClientRect(),
          h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return VIEW.test(b.dataset.do || '') && !!h && b.contains(h);
      }),
    name = (b) => b.dataset.do + ':' + (b.dataset.i || b.dataset.v || ''),
    nap = () => new Promise((r) => setTimeout(r, 0));
  let opened = 0;
  const done = async (how, path) => {
    opened++;
    const e = window.__sgClear(how);
    await nap();
    const late = e || window.__sgAsk();
    if (late) bad.push(path + ' → ' + late);
    if (sign() !== was) bad.push(path + ' → ván bị đổi dù chỉ mở xem');
    return !bad.length;
  };
  const first = [...new Map(list().map((b) => [name(b), b])).keys()];
  for (let k = 0; k < Math.min(first.length, 14); k++)
    for (let how = 0; how < 3; how++) {
      const b = list().find((x) => name(x) === first[k]);
      if (!b) continue;
      b.click();
      const next = list(),
        c = next[(k * 5 + how) % (next.length || 1)];
      if (how && c) c.click(); // lớp thứ hai
      if (!(await done(how, first[k] + (how && c ? ' + ' + name(c) : '')))) return { bad, opened };
    }
  // trên thanh đầu: hướng dẫn, cài đặt, đổi bàn đồ, nhật ký; và bấm một ô trên bàn
  for (const [how, id] of ['#bGuide', '#bSet', '#bNote'].entries()) {
    const b = document.querySelector(id);
    if (!b) continue;
    b.click();
    if (!(await done(how, id))) return { bad, opened };
    if (id === '#bNote') b.click();
  }
  const G = SGUI.state();
  if (!/^(any|bus|fest)$/.test(G.phase) && !G.offer && document.querySelector('#ov').hidden)
    for (const how of [0, 1, 2]) {
      SGUI.view().onPick([1, 10, 28][how]);
      if (!(await done(how, 'ô trên bàn ' + how))) return { bad, opened };
    }
  // đổi loại bàn giữa lúc đang hỏi, rồi đổi về
  for (const to of kind ? [kind === '3d' ? 'flat' : '3d', kind] : []) {
    SGUI.use(to);
    if (!(await done(0, 'đổi bàn ' + to))) return { bad, opened };
  }
  return { bad, opened };
}

const { got, ends } = collect(90, 2);
const cases = Object.keys(got)
  .sort()
  .flatMap((s) => got[s].map((G, k) => ({ s: s + ' #' + (k + 1), G })));
const LANES = 4;

test.describe('SaiGonMonopoly: popup trên trang thật', () => {
  test.describe.configure({ mode: 'parallel' });
  for (let lane = 0; lane < LANES; lane++)
    test('P1: popup mở đúng loại, đúng nút, đúng số; phần ' + (lane + 1) + '/' + LANES, async ({ page }) => {
      test.setTimeout(180000);
      const errors = await prepare(page),
        mine = cases.filter((_, k) => k % LANES === lane),
        kinds = {};
      await page.setViewportSize(
        [
          { width: 1366, height: 768 },
          { width: 1280, height: 720 },
          { width: 1536, height: 864 },
          { width: 1100, height: 700 }
        ][lane]
      );
      await page.goto('games/saigon/index.html?fast&view=' + (lane % 2 ? '3d' : 'flat'));
      await page.locator('.lby-go').click();
      for (const { s, G } of mine) {
        const want = open(G);
        await page.evaluate((G) => {
          const x = document.querySelector('#ov [data-do="close"]');
          if (x) x.click();
          SGUI.loadSnapshot(G);
        }, G);
        await page.waitForFunction(() => !SGUI.busy() && SG.actor(SGUI.state()) === 0, null, { timeout: 15000 });
        // đứng trên đất mình mà xây được: bảng xây nhà mời trước, bấm Để sau rồi mới soi tiếp
        const asked = invited(G);
        if (asked) {
          await expect(page.locator('#sheet .site'), s + ': phải mời xây nhà').toBeVisible();
          const w = await page.evaluate(look);
          expect(w.bar, s + ': thanh nút lúc đang mời xây').toEqual(barOf(G, true));
          expect(w.lost, s + ': bảng xây nhà có nút bị che').toEqual([]);
          if (G.rule.spot)
            expect(w.list, s + ': nút trong bảng xây').toEqual(
              buttons(PANEL.up(G, G.P[0].pos)).map((b) => ({
                act: b.act,
                i: b.i,
                v: b.v,
                off: b.off,
                say: flat(b.say)
              }))
            );
          await page.locator('#sheet [data-do="nosite"]').click();
          kinds.site = (kinds.site || 0) + 1;
        }
        // popup có thể mở sau một nhịp: chờ tới khi hiện, tối đa 3 giây
        if (want.kind !== 'assets')
          await page
            .waitForFunction(
              () => document.querySelector('#sheet').dataset.k || document.querySelector('#ov').children.length,
              null,
              {
                timeout: 3000
              }
            )
            .catch(() => {});
        let r = await page.evaluate(look);
        expect(r.bar, s + ': thanh nút dưới').toEqual(barOf(G));
        if (want.kind === 'assets') {
          expect([r.sheet, r.ov], s + ': chưa bấm gì thì không có popup nào').toEqual(['', false]);
          await page.locator('#bar [data-do="assets"]').click();
          r = await page.evaluate(look);
        }
        const inDialog = /^(assets|debt|offer)$/.test(want.kind);
        expect([r.ov, r.sheet], s + ': loại popup').toEqual([inDialog, inDialog ? '' : want.kind]);
        expect(r.list, s + ': nút trong popup').toEqual(
          buttons(want.html).map((b) => ({ act: b.act, i: b.i, v: b.v, off: b.off, say: flat(b.say) }))
        );
        expect(r.lost, s + ': nút bị che hoặc nằm ngoài màn hình').toEqual([]);
        kinds[want.kind] = (kinds[want.kind] || 0) + 1;
      }
      console.log('  popup trên trang ' + (lane + 1) + ': ' + JSON.stringify(kinds));
      expect(errors).toEqual([]);
    });

  // mọi thứ chỉ để xem, không phải trả lời: mở chồng lên nhau rồi đóng kiểu gì thì câu hỏi vẫn phải còn trên màn hình
  for (let lane = 0; lane < LANES; lane++)
    test(
      'P3: mở xem đủ thứ rồi đóng lại, câu hỏi không bao giờ biến mất; phần ' + (lane + 1) + '/' + LANES,
      async ({ page }) => {
        test.setTimeout(180000);
        const kind = lane % 2 ? '3d' : 'flat',
          mine = cases.filter((_, k) => (k >> 1) % LANES === lane),
          swapped = {}; // đổi loại bàn phải dựng lại cả bàn 3D: mỗi loại câu hỏi thử một lần
        const errors = await prepare(page);
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.goto('games/saigon/index.html?fast&view=' + kind);
        await page.locator('.lby-go').click();
        let opened = 0;
        for (const { s, G } of mine) {
          const ask = s.split(',')[0].split(' #')[0];
          await page.evaluate((g) => SGUI.loadSnapshot(g), G);
          await page.waitForFunction(() => !SGUI.busy() && SG.actor(SGUI.state()) === 0 && !window.__sgAsk(), null, {
            timeout: 15000
          });
          const r = await page.evaluate(peekAll, swapped[ask] ? '' : kind);
          swapped[ask] = true;
          expect(r.bad, s).toEqual([]);
          opened += r.opened;
        }
        console.log('  mở rồi đóng trên bàn ' + kind + ': ' + mine.length + ' tình huống, ' + opened + ' lượt');
        expect(errors).toEqual([]);
      }
    );

  test('P2: hết ván thì bảng kết quả mở ra và báo đúng người thắng', async ({ page }) => {
    test.setTimeout(120000);
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    // bạn thắng, máy thắng, thắng vì còn một người, thắng vì hết vòng
    const pick = {};
    ends.forEach((e) => {
      const key = (e.result.winners[0] === 0 ? 'bạn' : 'máy') + ' thắng, ' + e.result.reason;
      (pick[key] = pick[key] || []).push(e);
    });
    expect(Object.keys(pick).length, 'các kiểu kết thúc gom được: ' + Object.keys(pick)).toBeGreaterThanOrEqual(3);
    await page.goto('games/saigon/index.html?fast&view=flat');
    await page.locator('.lby-go').click();
    for (const key of Object.keys(pick))
      for (const e of pick[key].slice(0, 4)) {
        await page.evaluate((G) => SGUI.loadSnapshot(G), e.from);
        await page.waitForFunction(() => SGUI.state().phase === 'over', null, { timeout: 20000 });
        await page.locator('#ov .end').waitFor({ timeout: 15000 });
        const r = await page.evaluate(() => ({
          result: SGUI.state().result,
          head: document.querySelector('#ov .end h2').textContent,
          win: document.querySelector('#ov .end').classList.contains('win'),
          first: document.querySelector('#ov .end .rk li').textContent,
          names: SGUI.state().P.map((P) => SG.CHARS[P.ch].short)
        }));
        const w = e.result.winners[0];
        expect(r.result, key).toEqual(e.result);
        expect(r.head, key).toContain(w === 0 ? 'Bạn thắng' : r.names[w] + ' thắng');
        expect(r.win, key).toBe(w === 0);
        expect(r.first, key + ': người đứng đầu bảng').toContain(w === 0 ? 'Bạn' : r.names[w]);
      }
    console.log(
      '  kiểu kết thúc: ' +
        Object.keys(pick)
          .map((k) => k + ' × ' + pick[k].length)
          .join('; ')
    );
    expect(errors).toEqual([]);
  });
});
