// SaiGonMonopoly trên máy tính: D1–D7 và S20 trong docs/SAIGONOPOLY-TEST-PLAN.md mục 4.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { prepare } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..');
const FAST = 'games/saigon/index.html?fast';
const bot = (page, o) => page.evaluate((x) => window.__sgBot(x), o);
const state = (page, f) => page.evaluate('(' + f + ')(SGUI.state())');
const idle = (page) => page.waitForFunction(() => SGUI.state() && !SGUI.busy(), null, { timeout: 30000 });

async function open(page, url) {
  const errors = await prepare(page);
  await page.goto(url || FAST);
  await page.locator('.lby-go').waitFor();
  return errors;
}
/* Nạp một thế bàn dựng sẵn: f(G) chạy trong trang, sửa ván mới (chưa ai có đất, lượt của bạn) trước khi đưa lên bàn. */
async function put(page, f) {
  await page.evaluate((code) => {
    if (window.Common.closeLobby) window.Common.closeLobby();
    // các thế ở file này dựng theo luật xây gốc (đủ bộ); kiểu Sài Gòn có test riêng trong saigon-ui.spec.js
    const G = SG.newGame({ n: 4, seed: 5, mode: 'last', speed: false, level: 'medium', spot: false });
    G.ev = [];
    G.cur = 0;
    new Function('G', '(' + code + ')(G)')(G);
    SGUI.loadSnapshot(G);
  }, String(f));
}

test.describe('SaiGonMonopoly', () => {
  test.use({ actionTimeout: 8000 }); // nút không bấm được thì báo ngay, khỏi chờ hết giờ

  test('D1: chơi trọn ván Nhanh 4 người, bảng kết quả đúng và mở lại được', async ({ page }) => {
    const errors = await open(page);
    const r = await bot(page, { mode: 'fast', level: 'medium', ch: 2, ms: 120000 });
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, diff: [] });
    expect(r.checks).toBeGreaterThan(5);
    expect(await page.evaluate(() => Common.isPlaying())).toBe(false);
    const shown = () =>
      page.evaluate(() => {
        const R = SGUI.state().result;
        const rows = [...document.querySelectorAll('#ov .rk li')];
        return {
          no: rows.map((e) => +e.querySelector('b').textContent),
          name: rows.map((e) => e.querySelector('span:not(.fc)').textContent),
          worth: rows.map((e) => e.querySelector('em').textContent),
          want: {
            no: R.rank.map((x) => x.no),
            name: R.rank.map((x) => SG.nm(SGUI.state(), x.p)),
            worth: R.rank.map((x) => (x.out ? 'Phá sản' : SG.fmt(x.worth)))
          }
        };
      });
    const first = await shown();
    expect({ no: first.no, name: first.name, worth: first.worth }).toEqual(first.want);
    await page.locator('#ov footer [data-act="close"]').click();
    await expect(page.locator('#ov')).toBeHidden();
    await page.locator('#bResult').click();
    expect(await shown()).toEqual(first);
    expect(errors).toEqual([]);
  });

  test('D2: Tới Cùng chơi tới khi ba người phá sản', async ({ page }) => {
    const errors = await open(page);
    const r = await bot(page, { mode: 'last', level: 'hard', ms: 200000 });
    expect(r, JSON.stringify(r)).toMatchObject({ ok: true, reason: 'last_survivor', diff: [] });
    expect(r.winners).toHaveLength(1);
    await expect(page.locator('.plw.out')).toHaveCount(3);
    await expect(page.locator('.plw.out .tags .bad')).toHaveText(['Phá sản', 'Phá sản', 'Phá sản']);
    await expect(page.locator('#round')).toHaveText('Vòng ' + r.rounds); // không có giới hạn thì không ghi "/ …"
    const rank = await state(page, 'G => G.result.rank.map(r => ({ no: r.no, at: r.out ? G.P[r.p].at : 1e9 }))');
    expect(rank.map((x) => x.no)).toEqual([1, 2, 3, 4]);
    expect(rank.map((x) => x.at)).toEqual(rank.map((x) => x.at).sort((a, b) => b - a)); // ai trụ lâu hơn đứng trên
    expect(errors).toEqual([]);
  });

  test('D3: Sổ Đỏ, thẻ nhân vật và bảng Nhà đất khớp với ván', async ({ page }) => {
    const errors = await open(page);
    await put(page, (G) => {
      [1, 3, 5, 12].forEach((i) => (G.owner[i] = 0));
      [6, 8, 9].forEach((i) => (G.owner[i] = 1));
      G.h[1] = 5;
      G.h[3] = 4;
      G.h[6] = 2;
      G.h[8] = 1;
      G.h[9] = 1;
      G.mort[12] = true;
      G.bank = { house: 24, hotel: 11 };
      G.P[1].cash = 12340;
      G.P[2].jail = 2;
      G.P[2].pos = 10;
      G.P[3].out = true;
      G.P[3].cash = 0;
    });
    expect(await page.evaluate(() => window.__sgCheck())).toEqual([]);
    await expect(page.locator('#pl2 .tags')).toContainText('2/3');
    // Sổ Đỏ của cả 40 ô: đúng tên, đúng giá, đúng tiền thuê
    const wrong = await page.evaluate(() => {
      const bad = [];
      SG.TILES.forEach((t, i) => {
        document.querySelector('#board .tl[data-i="' + i + '"]').click();
        const e = document.querySelector('#ov .md');
        const text = e ? e.textContent.replace(/\s+/g, ' ') : '';
        const want = [t.name].concat(t.price ? [SG.fmt(t.price)] : [], t.rent ? t.rent.map((x) => SG.fmt(x)) : []);
        want.forEach((w) => {
          if (!text.includes(w)) bad.push(i + ' thiếu ' + w);
        });
        if (e) e.querySelector('.px').click();
      });
      return bad;
    });
    expect(wrong).toEqual([]);
    await page.locator('#pl1 .pl').click();
    await expect(page.locator('#ov .assets')).toContainText('12.340đ');
    await expect(page.locator('#ov .assets')).toContainText(await state(page, 'G => SG.fmt(SG.worth(G, 1))'));
    await expect(page.locator('#ov .assets [data-do="build"]')).toHaveCount(0); // đất người khác chỉ xem
    expect(errors).toEqual([]);
  });

  for (const [w, h] of [
    [1280, 800],
    [1366, 768]
  ]) {
    test('D4: bố cục ' + w + '×' + h + ', bàn 3D và bàn phẳng đều bấm trúng ô', async ({ page }) => {
      test.setTimeout(120000);
      const errors = await prepare(page);
      await page.setViewportSize({ width: w, height: h });
      await page.goto('games/saigon/index.html?view=3d&fast');
      await page.locator('.lby-go').click();
      await idle(page);
      for (const kind of ['3d', 'flat']) {
        expect(await page.evaluate((k) => SGUI.use(k), kind)).toBe(kind);
        await page.waitForTimeout(400);
        await page.locator('#bSet').click(); // mở bảng cài đặt để đo luôn các dòng trong đó
        const r = await page.evaluate(() => {
          const out = (e) => {
            const b = e.getBoundingClientRect();
            return b.width && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1);
          };
          const ids = [...document.querySelectorAll('svg defs [id]')].map((e) => e.id);
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            cut: [...document.querySelectorAll('#bar button,.pl,#cam button,.top button')].filter(out).length,
            broken: [...document.querySelectorAll('img')].filter((e) => !e.complete || !e.naturalWidth).length,
            dup: ids.filter((x, i) => ids.indexOf(x) !== i)
          };
        });
        expect(r.overflow).toBeLessThanOrEqual(2);
        expect(r).toMatchObject({ cut: 0, broken: 0, dup: [] });
        await page.keyboard.press('Escape');
        // ô nào không bị thẻ hay nút che thì bấm vào phải mở đúng Sổ Đỏ của ô đó
        const spots = await page.evaluate(() =>
          SG.TILES.map((t) => Object.assign({ i: t.i, name: t.name }, SGUI.view().spot(t.i))).filter((s) => {
            const e = document.elementFromPoint(s.x, s.y);
            return e && e.closest('#board');
          })
        );
        expect(spots.length, kind).toBeGreaterThan(32);
        for (const s of spots) {
          await page.mouse.click(s.x, s.y);
          await expect(page.locator('#ov .md'), kind + ' ô ' + s.i).toHaveAttribute('aria-label', s.name);
          await page.keyboard.press('Escape');
          await expect(page.locator('#ov')).toBeHidden();
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test('D4: có nhiều đất thì bảng Nhà đất cuộn được, không nhóm nào bị cắt; bảng Giao dịch thấy đủ đất', async ({
    page
  }) => {
    const errors = await open(page);
    await put(page, (G) => {
      SG.LOTS.forEach((i) => (G.owner[i] = i % 7 ? 0 : 1));
      G.P[0].free = ['c'];
    });
    for (const [w, h] of [
      [1280, 720],
      [390, 844]
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.locator('#bar [data-do="assets"]').click();
      const cut = await page.evaluate(
        () => [...document.querySelectorAll('#ov .ag')].filter((e) => e.scrollHeight > e.clientHeight + 1).length
      );
      expect(cut, w + '×' + h).toBe(0);
      expect(await page.locator('#ov .ag').count()).toBeGreaterThan(8);
      await page.locator('#ov .ag').last().scrollIntoViewIfNeeded();
      await expect(page.locator('#ov .ag').last()).toBeInViewport();
      await page.keyboard.press('Escape');
    }
    // máy đang chờ bạn trả lời đề nghị: không để lại viên nhãn trống ở thanh nút
    await put(page, (G) => {
      G.cur = 1;
      G.owner[1] = 0;
      G.owner[6] = 1;
      G.offer = { from: 1, to: 0, give: { cash: 0, lots: [6], free: 0 }, get: { cash: 0, lots: [1], free: 0 } };
    });
    await expect(page.locator('#ov [data-do="accept"]')).toBeVisible();
    await expect(page.locator('#bar .ainote:empty')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('D4: đủ ảnh sg-*.jpg và bản đóng gói cho máy mở thẳng file còn khớp', async ({ page }) => {
    const errors = await open(page);
    const files = fs.readdirSync(path.join(ROOT, 'assets/art')).filter((f) => /^sg-.*\.jpg$/.test(f));
    expect(files.length).toBe(64);
    const bad = await page.evaluate(
      (list) =>
        Promise.all(
          list.map((f) => {
            const im = new Image();
            im.src = '../../assets/art/' + f;
            return im.decode().then(
              () => (im.naturalWidth > 0 ? '' : f),
              () => f
            );
          })
        ).then((r) => r.filter(Boolean)),
      files
    );
    expect(bad).toEqual([]);
    const { build, OUT } = require('../../tools/embed-art.js');
    expect(fs.readFileSync(OUT, 'utf8') === build(), 'ảnh đã đổi: chạy npm run embed-art').toBe(true);
    expect(errors).toEqual([]);
  });

  test('D4: bản đồ và tranh trên ô phố có thật trên mặt bàn, đổi ảnh nền thì mặt bàn đổi theo', async ({ page }) => {
    test.setTimeout(60000);
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html?view=3d&fast');
    await page.locator('.lby-go').click();
    await idle(page);
    for (const kind of ['3d', 'flat']) {
      expect(await page.evaluate((k) => SGUI.use(k), kind)).toBe(kind);
      const seen = [];
      for (let k = 0; k < 2; k++) {
        const a = await page.evaluate(() => SGUI.textureAudit());
        expect(a.images).toEqual({ total: 64, loaded: 64 });
        expect(a.center.dev, kind + ': giữa bàn phải có nét bản đồ').toBeGreaterThan(12);
        a.tiles.forEach((t) => expect(t.dev, kind + ' ô ' + t.i).toBeGreaterThan(20));
        // tranh phủ kín ô phố: sát mép trái và mép phải cũng là tranh, không còn lề giấy trống
        const blank = await page.evaluate(() => {
          const skin = SGUI.view().skin(),
            u = skin.width / 13,
            k = skin.getContext('2d'),
            out = [];
          SG.TILES.forEach((t, i) => {
            if (t.k !== 'st') return;
            const b = SGArt.cell(i),
              left = b.x + 0.5 + (b.s === 'r' ? 0.36 : 0),
              right = b.x + 0.5 + b.w - (b.s === 'l' ? 0.36 : 0),
              y = b.y + 0.5 + (b.s === 'b' ? 0.36 : 0) + 0.52 * (b.s === 't' || b.s === 'b' ? 1.14 : 1);
            [left + 0.05, right - 0.09].forEach((x, side) => {
              const d = k.getImageData(x * u, y * u, Math.ceil(0.04 * u), Math.ceil(0.2 * u)).data;
              let lo = 255,
                hi = 0;
              for (let j = 0; j < d.length; j += 4) {
                lo = Math.min(lo, d[j + 1]);
                hi = Math.max(hi, d[j + 1]);
              }
              if (hi - lo < 14) out.push('ô ' + i + (side ? ' mép phải' : ' mép trái') + ' trống: ' + (hi - lo));
            });
          });
          return out;
        });
        expect(blank, kind).toEqual([]);
        seen.push(a.center);
        // ảnh chụp thật của bàn cờ: không trắng, không đen, không một màu
        const shot = (await page.locator('#board').screenshot({ type: 'png' })).toString('base64');
        const px = await page.evaluate(async (b64) => {
          const im = new Image();
          im.src = 'data:image/png;base64,' + b64;
          await im.decode();
          const c = document.createElement('canvas');
          c.width = c.height = 120;
          const k = c.getContext('2d');
          const s = Math.min(im.width, im.height) * 0.5;
          k.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 120, 120);
          const d = k.getImageData(0, 0, 120, 120).data;
          const n = {};
          let dark = 0;
          for (let i = 0; i < d.length; i += 4) {
            const key = [d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join();
            n[key] = (n[key] || 0) + 1;
            if (d[i] + d[i + 1] + d[i + 2] < 60) dark++;
          }
          return { top: Math.max(...Object.values(n)) / 14400, dark: dark / 14400, kinds: Object.keys(n).length };
        }, shot);
        expect(px.top, kind + ': một màu chiếm gần hết').toBeLessThan(0.85);
        expect(px.dark, kind + ': bàn đen').toBeLessThan(0.3);
        expect(px.kinds).toBeGreaterThan(20);
        await page.locator('#bSet').click();
        await page.locator('#cam [data-do="map"]').click();
        await page.keyboard.press('Escape');
        await idle(page);
      }
      const far = seen[0].rgb.reduce((s, x, i) => s + Math.abs(x - seen[1].rgb[i]), 0);
      expect(far, 'hai ảnh nền phải khác màu nhau').toBeGreaterThan(8);
    }
    expect(errors).toEqual([]);
  });

  test('D4: mở thẳng file từ ổ đĩa vẫn có bản đồ trên bàn 3D', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto(pathToFileURL(path.join(ROOT, 'games/saigon/index.html')).href + '?view=3d&fast');
    await page.locator('.lby-go').click();
    await idle(page);
    expect(await page.evaluate(() => SGUI.view().kind)).toBe('3d');
    // giữa bàn phải là giấy bản đồ sáng, không phải tấm đen
    const c = await page.evaluate(() => SGUI.view().center());
    const shot = await page.screenshot({ clip: { x: c.x - 40, y: c.y - 40, width: 80, height: 80 } });
    const light = await page.evaluate(async (b64) => {
      const im = new Image();
      im.src = 'data:image/png;base64,' + b64;
      await im.decode();
      const k = document.createElement('canvas').getContext('2d');
      k.drawImage(im, 0, 0);
      // trung bình cả khung: chính giữa là chữ vàng viền nâu trên nền quảng trường sáng
      const d = k.getImageData(0, 0, im.width, im.height).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      return sum / (d.length / 4);
    }, shot.toString('base64'));
    expect(light).toBeGreaterThan(110);
    expect(errors).toEqual([]);
  });

  test('D5: bấm dồn, nút khoá, phím tắt và hộp bắt buộc', async ({ page }) => {
    const errors = await open(page);
    await put(page, () => {});
    // năm cú bấm liền vào Tung xúc xắc: đúng một lần tung
    const rolls = await page.evaluate(async () => {
      const real = SG.roll;
      let n = 0;
      SG.roll = (G) => {
        const r = real(G);
        if (r.ok && G.cur === 0) n++;
        return r;
      };
      const b = document.querySelector('#bar [data-do="roll"]');
      for (let k = 0; k < 5; k++) b.click();
      await new Promise((r) => setTimeout(r, 60));
      SG.roll = real;
      return n;
    });
    expect(rolls).toBe(1);

    // đủ bộ mà thiếu tiền: nút xây mờ, bấm vào thì nói lý do
    await put(page, (G) => {
      [1, 3].forEach((i) => (G.owner[i] = 0));
      G.P[0].cash = 100;
    });
    await page.locator('#bar [data-do="assets"]').click();
    // nút mờ vẫn bấm được để nghe lý do, nên phải ép: Playwright tự bỏ qua nút aria-disabled
    await page.locator('#ov [data-do="build"][data-i="1"]').click({ force: true });
    await expect(page.locator('#toast')).toContainText('Không đủ tiền xây');
    expect(await state(page, 'G => [G.h[1], G.phase, G.P[0].cash]')).toEqual([0, 'roll', 100]);

    // đang nợ: bấm nền tối, Escape đều không thoát được; nút Phá sản còn khoá vì vẫn đủ của
    await put(page, (G) => {
      G.owner[39] = G.owner[37] = 0;
      G.P[0].cash = 100;
      G.debts = [{ p: 0, to: 1, amt: 1500, why: 'rent', i: 5 }];
      G.phase = 'debt';
      G.then = 'end';
    });
    const box = page.locator('#ov .assets');
    await expect(box).toBeVisible();
    await page.mouse.click(8, 400);
    await page.keyboard.press('Escape');
    await expect(box).toBeVisible();
    await box.locator('[data-do="bankrupt"]').click({ force: true });
    await expect(page.locator('#toast')).toContainText('vẫn đủ tài sản');
    await expect(page.locator('.cf-wrap')).toHaveCount(0);
    await box.locator('[data-do="mortgage"][data-i="39"]').click();
    await box.locator('[data-do="paydebt"]').click();
    await expect(page.locator('#ov')).toBeHidden();
    expect(await state(page, 'G => [G.debts.length, G.P[0].out, G.mort[39]]')).toEqual([0, false, true]);

    // máy đề nghị đổi đất: phải trả lời, không đóng ngang được
    await put(page, (G) => {
      G.owner[1] = 0;
      G.owner[5] = 1;
      G.cur = 1;
      G.offer = {
        from: 1,
        to: 0,
        give: { cash: 0, lots: [5], free: 0 },
        get: { cash: 0, lots: [1], free: 0 }
      };
    });
    await expect(page.locator('#ov .offer')).toBeVisible();
    await page.mouse.click(8, 400);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    await expect(page.locator('#ov .offer')).toBeVisible();
    expect(await state(page, 'G => !!G.offer')).toBe(true);
    await page.locator('#ov [data-do="accept"]').click();
    expect(await state(page, 'G => [G.owner[1], G.owner[5]]')).toEqual([1, 0]);

    // đấu giá: chưa tới lượt thì nút trả giá báo lý do; Escape không làm mất bảng
    await put(page, (G) => {
      G.phase = 'auction';
      G.then = 'end';
      G.auc = { i: 39, bid: 500, by: 3, turn: 0, in: [true, true, true, true], lim: [-1, -1, -1, -1] };
    });
    await expect(page.locator('#sheet .auc')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.mouse.click(8, 400);
    await expect(page.locator('#sheet .auc')).toBeVisible();
    await page.locator('#sheet [data-do="bid"][data-v="100"]').click();
    expect(await state(page, 'G => !G.auc || G.auc.bid >= 600')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('D5: lá bài đang mở thì phím Space chỉ bấm nút của lá bài', async ({ page }) => {
    const errors = await open(page);
    // đi 7 ô từ Bến Thành tới Cơ Hội: thử vài mầm cho tới khi bạn rút bài ở lượt đầu
    await page.evaluate(async () => {
      Common.closeLobby();
      for (let seed = 1; seed < 400; seed++) {
        const G = SG.newGame({ n: 4, seed, mode: 'last', speed: false });
        G.cur = 0;
        G.ev = [];
        const S = JSON.parse(JSON.stringify(G));
        SG.roll(S);
        if (S.ev.some((e) => e.t === 'card') && S.phase === 'end') return SGUI.loadSnapshot(G);
      }
    });
    await page.keyboard.press('Space');
    await expect(page.locator('#cardv [data-do="cardok"]')).toBeVisible();
    const before = await state(page, 'G => [G.cur, G.phase]');
    expect(before).toEqual([0, 'end']);
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Space');
    await expect(page.locator('#cardv')).toBeHidden();
    await idle(page);
    expect(await state(page, 'G => [G.cur, G.phase]')).toEqual(before); // không bấm lố sang Xong lượt
    expect(errors).toEqual([]);
  });

  test('D5: phá sản thì máy chờ bạn chọn Xem tiếp hay Kết thúc', async ({ page }) => {
    const errors = await open(page);
    const broke = (G) => {
      G.P[0].cash = 0;
      G.debts = [{ p: 0, to: 1, amt: 900, why: 'rent', i: 5 }];
      G.phase = 'debt';
      G.then = 'end';
    };
    await put(page, broke);
    await page.locator('#ov [data-do="bankrupt"]').click();
    await page.locator('.cf-wrap [data-no]').click();
    expect(await state(page, 'G => [G.phase, G.P[0].out]')).toEqual(['debt', false]); // Khoan đã
    await page.locator('#ov [data-do="bankrupt"]').click();
    await page.locator('.cf-wrap [data-yes]').click();
    await expect(page.locator('.cf-wrap h2')).toHaveText('Bạn đã phá sản');
    const n = await state(page, 'G => G.log.length');
    await page.waitForTimeout(500);
    expect(await state(page, 'G => G.log.length')).toBe(n);
    await page.locator('.cf-wrap [data-no]').click();
    await expect.poll(() => state(page, 'G => G.log.length')).toBeGreaterThan(n);
    // dòng chữ bên cạnh dài ngắn thế nào thì nút cũng phải đứng yên
    const spots = await page.evaluate(async () => {
      const at = new Set();
      for (let k = 0; k < 40; k++) {
        const b = document.querySelector('#bar [data-do="stop"]');
        if (b) at.add([b.getBoundingClientRect().x, b.getBoundingClientRect().y].map(Math.round).join());
        await new Promise((ok) => setTimeout(ok, 25));
      }
      return [...at];
    });
    expect(spots).toHaveLength(1);
    await page.locator('#bar [data-do="stop"]').click();
    await expect(page.locator('#ov .end')).toBeVisible({ timeout: 20000 });

    await put(page, broke);
    await page.locator('#ov [data-do="bankrupt"]').click();
    await page.locator('.cf-wrap [data-yes]').click();
    await expect(page.locator('.cf-wrap h2')).toHaveText('Bạn đã phá sản');
    await page.locator('.cf-wrap [data-yes]').click();
    await expect(page.locator('#ov .end')).toBeVisible({ timeout: 20000 });
    expect(await state(page, 'G => G.phase')).toBe('over');
    expect(errors).toEqual([]);
  });

  test('D5: Hướng dẫn trang nào cũng có nội dung; Thoát rồi Chơi tiếp giữ nguyên lượt', async ({ page }) => {
    const errors = await open(page);
    await put(page, () => {});
    await page.locator('#bGuide').click();
    const total = +(await page.locator('.gd-count').textContent()).split('/')[1];
    expect(total).toBeGreaterThan(8);
    const seen = new Set();
    for (let k = 0; k < total; k++) {
      const text = await page.locator('.gd-wrap').innerText();
      expect(text.length, 'trang ' + (k + 1)).toBeGreaterThan(120);
      seen.add(text);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(200);
    }
    expect(seen.size).toBe(total);
    await page.keyboard.press('Escape');
    const before = await state(page, 'G => JSON.stringify(G)');
    await page.locator('#bQuit').click();
    await page.locator('.cf-wrap [data-no]').click();
    expect(await state(page, 'G => JSON.stringify(G)')).toBe(before);
    await page.locator('#bar [data-do="roll"]').click();
    await expect.poll(() => state(page, 'G => G.P[0].pos !== 0 || G.phase !== "roll"')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('D6: trang chủ bốn game, mở Hướng dẫn, chơi và thoát', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('index.html');
    await expect(page.locator('#grid article')).toHaveCount(4);
    const g = await page.evaluate(() => {
      const r = [...document.querySelectorAll('#grid article')].map((e) => e.getBoundingClientRect());
      return {
        over: document.documentElement.scrollWidth - innerWidth,
        rows: new Set(r.map((b) => Math.round(b.top))).size,
        high: Math.max(...r.map((b) => b.height)) - Math.min(...r.map((b) => b.height))
      };
    });
    expect(g.over).toBeLessThanOrEqual(2);
    expect(g.rows).toBe(1);
    expect(g.high).toBeLessThan(2);
    await page.locator('#grid [data-go="saigon"][data-guide="1"]').click();
    const f = page.frameLocator('#v-saigon iframe');
    await expect(f.locator('.gd-wrap')).toBeVisible({ timeout: 20000 });
    await f.locator('.gd-x').click();
    await f.locator('.lby-go').click();
    await expect(page.locator('body')).toHaveClass(/ingame/);
    await f.locator('#bQuit').click();
    await f.locator('.cf-wrap [data-yes]').click();
    await expect(page.locator('body')).not.toHaveClass(/ingame/);
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  /* ---------- hoạt ảnh thật, không có ?fast ---------- */
  for (const kind of ['3d', 'flat']) {
    test('D7: hoạt ảnh thật trên bàn ' + kind + ', ngắt ngang và tạo 5 ván liền không sót rác', async ({ page }) => {
      test.setTimeout(150000);
      const errors = await prepare(page);
      await page.goto('games/saigon/index.html?view=' + kind);
      await page.locator('.lby-go').waitFor();
      await put(page, () => {});
      await page.evaluate((k) => SGUI.use(k), kind);
      // từng chuỗi hoạt ảnh của bàn cờ: tung bốn phía, đi quân, xây, bán, lên biệt thự, vào khám
      const r = await page.evaluate(async () => {
        const v = SGUI.view();
        const S = JSON.parse(JSON.stringify(SGUI.state()));
        const out = { hits: 0, houses: [] };
        const level = async (h, up) => {
          if (up) {
            S.h[1] = h;
            S.bank.house = h < 5 ? 32 - h : 32;
            v.sync(S);
            await v.raise(1, h);
          } else {
            await v.lower(1, S.h[1]);
            S.h[1] = h;
            v.sync(S);
          }
          out.houses.push(S.h[1]);
        };
        for (let p = 0; p < 4; p++) await v.roll(p, [3, 5, 'lam'], { hit: () => out.hits++ });
        v.clearDice();
        S.owner[1] = S.owner[3] = 0;
        v.sync(S);
        for (let h = 1; h <= 4; h++) await level(h, true);
        await level(3, false); // bán một nhà: chỉ một nhà biến mất
        await level(4, true);
        await v.lower(1, 4, true); // gom bốn nhà
        await level(5, true);
        v.mood(0, true);
        await v.move(0, 0, 6);
        await v.fly(0, 10, true);
        v.bars(true);
        v.home();
        await new Promise((ok) => setTimeout(ok, 1500));
        out.stats = SGUI.animStats();
        return out;
      });
      expect(r.hits).toBeGreaterThanOrEqual(4);
      expect(r.houses).toEqual([1, 2, 3, 4, 3, 4, 5]);
      expect(r.stats.tweens).toBe(0);
      if (kind === '3d') expect(r.stats.drawCalls).toBeLessThanOrEqual(45);

      // S20: tung xúc xắc rồi ngắt ngang bằng đủ kiểu, mỗi lần đều phải sạch
      const geo = () =>
        page.evaluate(() => (SGUI.view().info().geometries || 0) + document.querySelectorAll('#board *').length);
      // ván mới mà bạn đi trước, khỏi ngồi chờ máy
      await page.evaluate(() => {
        let seed = 1;
        while (SG.newGame({ n: 4, seed }).cur) seed++;
        window.__fresh = () => SGUI.newGame({ n: 4, seed });
        window.__fresh();
      });
      await idle(page);
      const base = await geo();
      const other = kind === '3d' ? 'flat' : '3d';
      const cuts = [
        () => window.__fresh(),
        ([a, b]) => (SGUI.use(b), SGUI.use(a), window.__fresh()),
        () => (document.querySelector('[data-do="map"]').click(), window.__fresh()),
        () => (SGFx.firework(SGUI.view().center(), 4), SGFx.rain('mai', 30), window.__fresh()),
        () => (document.dispatchEvent(new Event('visibilitychange')), window.__fresh())
      ];
      for (const cut of cuts) {
        const roll = page.locator('#bar [data-do="roll"]');
        await expect(roll).toBeVisible({ timeout: 30000 });
        for (let k = 0; k < 5; k++) await roll.click({ force: true, timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(350); // xúc xắc đang bay
        // ván mới chia đất ngay nên có thể có nhãn mới; chỉ nhãn của ván cũ là không được sót
        await page.evaluate(() => {
          SGFx.label(SGUI.view().center(), 'cũ', 'up');
          document.querySelectorAll('.fl, .dmini').forEach((e) => e.classList.add('cu'));
        });
        await page.evaluate(cut, [kind, other]);
        await expect(page.locator('.cu')).toHaveCount(0, { timeout: 60 });
        await expect(page.locator('#cardv')).toBeHidden();
        expect(await state(page, 'G => [G.round, G.cur, G.phase, G.P[0].pos]')).toEqual([1, 0, 'roll', 0]);
      }
      await idle(page);
      await expect.poll(() => page.evaluate(() => SGUI.animStats().fxCount), { timeout: 8000 }).toBe(0);
      expect((await geo()) - base, 'phần tử và khối 3D không được tăng dần').toBeLessThanOrEqual(6);
      expect(await page.locator('#board canvas').count()).toBe(1);

      // về màn chọn rồi vào lại giữa lúc xúc xắc bay
      await page.locator('#bar [data-do="roll"]').click();
      await page.waitForTimeout(300);
      await page.locator('#bQuit').click();
      await page.locator('.cf-wrap [data-no]').click();
      await expect.poll(() => state(page, 'G => G.P[0].pos > 0 || G.P[0].jail > 0'), { timeout: 15000 }).toBe(true);
      expect(errors).toEqual([]);
    });
  }

  for (const kind of ['3d', 'flat']) {
    test('D7: xây nhà có giàn giáo rồi dọn sạch, bán từng nhà, trên bàn ' + kind, async ({ page }) => {
      test.setTimeout(60000);
      const errors = await prepare(page);
      await page.goto('games/saigon/index.html?view=' + kind);
      await page.locator('.lby-go').waitFor();
      await put(page, (G) => {
        [1, 3, 37, 39].forEach((i) => (G.owner[i] = 0));
        G.h[1] = 2;
        G.h[3] = 3;
        G.h[37] = G.h[39] = 4;
        G.bank = { house: 19, hotel: 12 };
        G.P[0].cash = 30000;
      });
      await idle(page);
      const act = async (what, i) => {
        await page.locator('#bar [data-do="assets"]').click();
        await page.evaluate(() => {
          window.__scaf = 0;
          const look = () => {
            if (SGUI.animStats().scaffoldVisible) window.__scaf++;
            window.__raf = requestAnimationFrame(look);
          };
          look();
        });
        await page.locator('#ov [data-do="' + what + '"][data-i="' + i + '"]').click();
        await page.keyboard.press('Escape');
        await idle(page);
        const r = await page.evaluate((n) => {
          cancelAnimationFrame(window.__raf);
          return { seen: window.__scaf, now: SGUI.animStats().scaffoldVisible, h: SGUI.state().h[n] };
        }, i);
        expect(r.now, 'xong việc thì không còn giàn giáo').toBe(false);
        return r;
      };
      let r = await act('build', 1);
      expect(r).toMatchObject({ h: 3 });
      expect(r.seen, 'có giàn giáo lúc xây nhà').toBeGreaterThan(3);
      r = await act('build', 39);
      expect(r).toMatchObject({ h: 5 });
      expect(r.seen, 'có giàn giáo lúc lên khách sạn').toBeGreaterThan(3);
      r = await act('build', 1);
      expect(r.h).toBe(4);
      r = await act('sell', 1);
      expect(r).toMatchObject({ h: 3, seen: 0 });
      if (kind === 'flat') {
        expect(await page.locator('#board [data-h^="1-"]').count()).toBe(3);
        const box = await page.locator('#board .htl').boundingBox();
        expect(box.height, 'cạnh bên thì khách sạn đứng dọc').toBeGreaterThan(box.width);
      } else expect(await page.evaluate(() => SGUI.animStats().drawCalls)).toBeLessThanOrEqual(45);
      // đang xây mà bỏ ván: giàn giáo biến mất ngay
      await page.locator('#bar [data-do="assets"]').click();
      await page.locator('#ov [data-do="build"][data-i="1"]').click();
      await page.waitForFunction(() => SGUI.animStats().scaffoldVisible);
      await page.evaluate(() => SGUI.newGame({ n: 4, seed: 3 }));
      expect(await page.evaluate(() => SGUI.animStats().scaffoldVisible)).toBe(false);
      expect(errors).toEqual([]);
    });
  }

  test('D7: emoji đúng cảm xúc từng tình huống, tự hết, bỏ ván giữa chừng không dính sang ván mới', async ({
    page
  }) => {
    test.setTimeout(120000);
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html?view=flat');
    await page.locator('.lby-go').waitFor();
    // ghi lại mọi emoji từng hiện trên thẻ của từng người, kèm lớp vui hay buồn
    await page.evaluate(() => {
      window.__em = [];
      new MutationObserver((list) =>
        list.forEach((m) => {
          const w = m.target.closest && m.target.closest('.plw');
          const em = w && w.querySelector('.em').textContent;
          if (em) window.__em.push(em + (w.classList.contains('joy') ? '+' : w.classList.contains('sad') ? '-' : ''));
        })
      ).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    });
    // dựng thế bàn, ép xúc xắc và lá trên cùng, bấm nút, rồi xem emoji nào đã hiện
    const see = async (f, click) => {
      await put(page, f);
      await page.evaluate(() => (window.__em.length = 0));
      if (click) await page.locator(click).first().click();
      await page.waitForFunction(() => window.__em.length > 0, null, { timeout: 20000 });
      await page.waitForTimeout(1500);
      return page.evaluate(() => window.__em.slice());
    };
    await page.evaluate(() => {
      window.rig = (G, want) => {
        for (let s = 1; ; s++) {
          const X = { dseed: s };
          if (want.every((d) => SG.die(X) === d)) return (G.dseed = s);
        }
      };
      window.top1 = (G, d, test) => {
        const id = SG.CARDS.find((c) => c.d === d && test(c)).id;
        G.decks[d] = [id].concat(G.decks[d].filter((x) => x !== id));
      };
    });
    const ROLL = '#bar [data-do="roll"]';
    const cases = [
      ['😎+', (G) => window.rig(G, [5, 5])],
      ['😄+', (G) => (window.rig(G, [1, 2]), (G.P[0].pos = 37))],
      ['😅-', (G) => window.rig(G, [1, 3])],
      ['😱-', (G) => (window.rig(G, [1, 2]), (G.P[0].pos = 27))],
      ['🔥+', (G) => (window.rig(G, [2, 2, 2]), (G.rule.speed = true), (G.round = 2))],
      [
        '😭-',
        (G) => {
          window.rig(G, [1, 2]);
          G.P[0].pos = 36;
          G.owner[39] = G.owner[37] = 1;
          G.h[39] = G.h[37] = 3;
          G.bank.house -= 6;
        }
      ]
    ];
    for (const [want, f] of cases) {
      const got = await see(f, ROLL);
      expect(got, want + ' trong ' + got.join(' ')).toContain(want);
    }
    // chủ đất nhận khoản lớn, máy trả tiền thuê
    const rent = await see((G) => {
      G.cur = 1;
      window.rig(G, [1, 2]);
      G.P[1].pos = 36;
      G.owner[39] = G.owner[37] = 0;
      G.h[39] = G.h[37] = 3;
      G.bank.house -= 6;
    });
    expect(rent).toEqual(expect.arrayContaining(['🤩+', '😭-']));
    // lên khách sạn: chủ ăn mừng, một đối thủ lo
    await put(page, (G) => {
      G.owner[1] = G.owner[3] = 0;
      G.h[1] = G.h[3] = 4;
      G.bank.house -= 8;
    });
    await page.evaluate(() => (window.__em.length = 0));
    await page.locator('#bar [data-do="assets"]').click();
    await page.locator('#ov [data-do="build"][data-i="1"]').click();
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => window.__em.slice())).toEqual(expect.arrayContaining(['🥳+', '😰-']));
    const lit = () =>
      page.evaluate(() => [...document.querySelectorAll('.plw .em')].map((e) => e.textContent).join(''));
    await expect.poll(lit, { timeout: 3000 }).toBe(''); // tự hết
    expect(await page.locator('.plw.joy, .plw.sad').count()).toBe(0);
    // bỏ ván đúng lúc emoji đang hiện
    await put(page, (G) => window.rig(G, [5, 5]));
    await page.evaluate(() => (window.__em.length = 0));
    await page.locator(ROLL).click();
    await page.waitForFunction(() => window.__em.length > 0);
    const after = await page.evaluate(() => {
      let seed = 1;
      while (SG.newGame({ n: 4, seed }).cur) seed++;
      SGUI.newGame({ n: 4, seed });
      return {
        em: [...document.querySelectorAll('.plw .em')].map((e) => e.textContent).join(''),
        on: document.querySelectorAll('.plw.joy, .plw.sad').length
      };
    });
    expect(after).toEqual({ em: '', on: 0 });
    // phá sản và người thắng
    await put(page, (G) => {
      [2, 3].forEach((p) => {
        G.P[p].out = true;
        G.P[p].cash = 0;
        G.P[p].at = 10 + p;
      });
      G.P[1].cash = 0;
      G.cur = 1;
      G.debts = [{ p: 1, to: 0, amt: 900, why: 'rent', i: 5 }];
      G.phase = 'debt';
      G.then = 'end';
    });
    await expect.poll(() => page.evaluate(() => window.__em.slice()), { timeout: 15000 }).toContain('💸-');
    await expect(page.locator('.plw.champ')).toHaveCount(1);
    await expect(page.locator('#ov .end.win')).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });

  test('D7: ván chạy với hoạt ảnh thật, 60 giây không kẹt, thắng ván có pháo hoa', async ({ page }) => {
    test.setTimeout(150000);
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html');
    const r = await bot(page, { mode: 'last', level: 'medium', ms: 60000, idle: 25000 });
    expect(r.ok || r.why === 'hết giờ', JSON.stringify(r)).toBe(true);
    // ép thế: đối thủ cuối cùng không còn gì, trả không nổi là bạn thắng
    await put(page, (G) => {
      [2, 3].forEach((p) => {
        G.P[p].out = true;
        G.P[p].cash = 0;
        G.P[p].at = 10 + p;
      });
      G.P[1].cash = 0;
      G.cur = 1;
      G.debts = [{ p: 1, to: 0, amt: 900, why: 'rent', i: 5 }];
      G.phase = 'debt';
      G.then = 'end';
    });
    await expect(page.locator('#ov .end.win')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#ov .end h2')).toHaveText('Bạn thắng!');
    await expect.poll(() => page.evaluate(() => SGFx.count()), { timeout: 12000 }).toBe(0);
    expect(errors).toEqual([]);
  });

  test('D7: mất đồ hoạ 3D giữa ván thì tự sang bàn phẳng và chơi tiếp được', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html?view=3d&fast');
    await page.locator('.lby-go').waitFor();
    await put(page, () => {});
    expect(await page.evaluate(() => SGUI.view().kind)).toBe('3d');
    await page.evaluate(() => {
      const c = document.querySelector('#board canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      gl.getExtension('WEBGL_lose_context').loseContext();
    });
    await expect(page.locator('body')).toHaveAttribute('data-view', 'flat');
    await expect(page.locator('#toast')).toContainText('bàn phẳng');
    await page.locator('#board .tl[data-i="39"]').click();
    await expect(page.locator('#ov .md')).toHaveAttribute('aria-label', await page.evaluate(() => SG.TILES[39].name));
    await page.keyboard.press('Escape');
    const r = await page.evaluate(() => {
      document.querySelector('#bar [data-do="roll"]').click();
      return new Promise((ok) => setTimeout(() => ok(SGUI.state().P[0].pos > 0), 800));
    });
    expect(r).toBe(true);
    expect(errors).toEqual([]);
  });

  test('D8: bàn 3D đủ nhà cửa, sông, đủ bộ, lễ hội; bấm trúng cả 40 ô ở hai góc nhìn; bấm đúp thì lại gần', async ({
    page
  }) => {
    test.setTimeout(60000);
    const errors = await prepare(page),
      warns = [];
    page.on('console', (m) => {
      if (/THREE|WebGL|shader/i.test(m.text()) && !/deprecated/.test(m.text())) warns.push(m.text());
    });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?view=3d&fast');
    await page.locator('.lby-go').waitFor();
    await put(page, (G) => {
      [1, 3, 6, 8, 9].forEach((i) => (G.owner[i] = 0));
      [16, 18, 19].forEach((i) => (G.owner[i] = 1));
      G.h[1] = G.h[3] = G.h[6] = G.h[8] = 4;
      G.h[9] = G.h[16] = G.h[18] = G.h[19] = 5;
      G.bank = { house: 16, hotel: 8 };
      G.rule.fest = true;
      G.fest = 9;
    });
    await idle(page);
    const s = await page.evaluate(() => SGUI.view().info());
    expect(s.calls).toBeLessThanOrEqual(52); // kể cả vòng phố mở rộng
    expect(s.triangles, 'khu phố dày nhưng vẫn vừa sức máy thường').toBeLessThan(105000);
    // đèn và bóng đúng bản thiết kế: đủ sâu nhưng không lớp nào đậm tới mức chồng nhau thành mảng đen
    const L = await page.evaluate(() => SGUI.shadowAudit());
    expect(L.sun).toEqual([-8.5, 8.2, 5.2]);
    expect(L.radius).toBeGreaterThanOrEqual(2.5);
    expect(L.normalBias).toBeGreaterThanOrEqual(0.02);
    expect(L.ground).toBeLessThanOrEqual(0.36);
    expect(L.desk).toBeLessThanOrEqual(0.28);
    expect(L.water).toBeLessThanOrEqual(0.22);
    expect(Math.max(L.under, L.foot)).toBeLessThanOrEqual(0.22);
    expect(L.offset, 'bóng tiếp xúc phải nằm đúng dưới chân').toBeLessThan(0.001);
    expect(L.metalness).toBeLessThanOrEqual(0.72);
    expect(L.roughness).toBeGreaterThanOrEqual(0.28);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => SGUI.shadowAudit().count), 'bàn đứng yên thì không tính lại bóng').toBe(L.count);
    // hai góc nhìn: tâm ô nào bấm cũng ra đúng ô đó, và bàn không chui xuống dưới bốn thẻ nhân vật
    for (const front of [false, true]) {
      const bad = await page.evaluate(async (front) => {
        const v = SGUI.view(),
          W = document.querySelector('#board canvas'),
          real = v.onPick,
          got = [];
        v.home(front);
        await new Promise((r) => setTimeout(r, 250));
        v.onPick = (i) => got.push(i);
        const miss = [];
        for (let i = 0; i < 40; i++) {
          const p = v.spot(i),
            o = { clientX: p.x, clientY: p.y, pointerId: 7, bubbles: true, pointerType: 'mouse' },
            hit = document.elementFromPoint(p.x, p.y);
          if (hit !== W) miss.push('ô ' + i + ' bị ' + (hit && (hit.id || hit.className)) + ' che');
          W.dispatchEvent(new PointerEvent('pointerdown', o));
          W.dispatchEvent(new PointerEvent('pointerup', o));
          if (got.pop() !== i) miss.push('ô ' + i + ' bấm trượt');
        }
        v.onPick = real;
        return miss;
      }, front);
      expect(bad).toEqual([]);
      // quét ảnh chụp: gần như không có điểm đen chết trong vùng bàn cờ
      const box = await page.evaluate(() => {
        const at = SG.TILES.map((t, i) => SGUI.view().spot(i)),
          x = at.map((p) => p.x),
          y = at.map((p) => p.y);
        return {
          x: Math.min(...x),
          y: Math.min(...y),
          width: Math.max(...x) - Math.min(...x),
          height: Math.max(...y) - Math.min(...y)
        };
      });
      const shot = (await page.screenshot({ clip: box })).toString('base64');
      const black = await page.evaluate(async (b64) => {
        const im = new Image();
        im.src = 'data:image/png;base64,' + b64;
        await im.decode();
        const c = document.createElement('canvas');
        c.width = im.width;
        c.height = im.height;
        const k = c.getContext('2d');
        k.drawImage(im, 0, 0);
        const d = k.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] < 22 && d[i + 1] < 18 && d[i + 2] < 15) n++;
        return n / (d.length / 4);
      }, shot);
      expect(black, 'tỉ lệ điểm đen chết').toBeLessThan(0.005);
    }
    // bấm đúp giữa khu phố: lại gần; bấm đúp lần nữa: lùi về toàn cảnh
    const size = () =>
      page.evaluate(() => {
        const v = SGUI.view(),
          a = v.spot(1),
          b = v.spot(9);
        return Math.hypot(a.x - b.x, a.y - b.y);
      });
    const far = await size(),
      c = await page.evaluate(() => SGUI.view().center());
    await page.mouse.dblclick(c.x, c.y);
    await expect.poll(size).toBeGreaterThan(far * 1.8);
    await page.mouse.dblclick(c.x, c.y);
    await expect.poll(size).toBeLessThan(far * 1.3);
    expect(warns).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('D8: chuột trái xoay góc nhìn, chuột phải rê bàn, bấm chuột phải không mở ô', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?view=3d&fast');
    await page.locator('.lby-go').click();
    await idle(page);
    await page.evaluate(() => {
      window.__menu = [];
      window.__pick = [];
      SGUI.view().onPick = (i) => window.__pick.push(i);
      window.addEventListener('contextmenu', (e) => window.__menu.push(e.defaultPrevented));
      SGUI.view().home();
    });
    await page.waitForTimeout(300);
    const look = () =>
        page.evaluate(() => {
          const v = SGUI.view(),
            [a, b, c] = [0, 10, 20].map((i) => v.spot(i));
          return {
            a,
            turn: Math.atan2(b.y - a.y, b.x - a.x),
            size: Math.hypot(c.x - a.x, c.y - a.y),
            saved: (JSON.parse(localStorage.getItem('sg-angle3')) || { x: 0 }).x
          };
        }),
      drag = async (button, x, y, to) => {
        await page.mouse.move(x, y);
        await page.mouse.down({ button });
        await page.mouse.move(to[0], to[1], { steps: 8 });
        await page.mouse.up({ button });
        await page.waitForTimeout(300);
      };
    const s0 = await look();
    // rê chuột phải từ ngay tâm ô ĐI: ô ấy đi theo đúng con trỏ, góc xoay giữ nguyên
    await drag('right', s0.a.x, s0.a.y, [s0.a.x - 120, s0.a.y - 70]);
    const s1 = await look();
    expect(Math.abs(s1.a.x - (s0.a.x - 120)), 'ô bám theo con trỏ, ngang').toBeLessThan(6);
    expect(Math.abs(s1.a.y - (s0.a.y - 70)), 'ô bám theo con trỏ, dọc').toBeLessThan(6);
    expect(s1.saved, 'chỗ vừa rê tới được nhớ cho lần sau').not.toBe(0);
    const c = await page.evaluate(() => SGUI.view().center());
    // chuột trái: góc xoay đổi
    await drag('left', c.x, c.y, [c.x + 120, c.y]);
    const s2 = await look();
    expect(Math.abs(s2.turn - s0.turn), 'chuột trái phải xoay bàn').toBeGreaterThan(0.2);
    expect(await page.evaluate(() => window.__pick), 'kéo chuột không được mở ô').toEqual([]);
    // bấm chuột phải tại chỗ: không mở ô, không hiện bảng của trình duyệt
    await page.mouse.click(s2.a.x, s2.a.y, { button: 'right' });
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__pick)).toEqual([]);
    // rê ra ngoài bàn, thả trên thẻ nhân vật: cũng không hiện bảng của trình duyệt
    const p = await page.locator('.pl').first().boundingBox();
    await drag('right', c.x, c.y, [p.x + p.width / 2, p.y + p.height / 2]);
    const menus = await page.evaluate(() => window.__menu);
    expect(menus.length).toBeGreaterThan(0);
    expect(menus.every(Boolean), 'bảng chuột phải của trình duyệt phải bị chặn: ' + menus).toBe(true);
    // rê hết cỡ thì bàn vẫn còn trong màn hình
    for (let k = 0; k < 4; k++) await drag('right', 200, 700, [1300, 60]);
    const far = await page.evaluate(() => SGUI.view().center());
    expect(far.x > 0 && far.x < 1366 && far.y > 0 && far.y < 768, JSON.stringify(far)).toBe(true);
    await page.evaluate(() => SGUI.view().home());
    await page.waitForTimeout(300);
    const s3 = await look();
    expect(Math.hypot(s3.a.x - s0.a.x, s3.a.y - s0.a.y), 'nút Góc chuẩn đưa bàn về giữa').toBeLessThan(3);
    // Shift + chuột trái cũng là rê bàn (tiện cho bàn di của MacBook)
    await page.keyboard.down('Shift');
    await drag('left', s3.a.x, s3.a.y, [s3.a.x - 90, s3.a.y - 50]);
    await page.keyboard.up('Shift');
    const s4 = await look();
    expect(Math.hypot(s4.a.x - (s3.a.x - 90), s4.a.y - (s3.a.y - 50)), 'Shift: ô bám theo con trỏ').toBeLessThan(6);
    // giữ trái rồi bấm thêm phải, thả từng nút: không kẹt, không mở ô
    await page.mouse.move(c.x, c.y);
    await page.mouse.down({ button: 'left' });
    await page.mouse.down({ button: 'right' });
    await page.mouse.up({ button: 'right' });
    await page.mouse.up({ button: 'left' });
    const s5 = await look();
    await page.mouse.move(c.x + 200, c.y + 60, { steps: 5 });
    await page.waitForTimeout(300);
    const s6 = await look();
    expect(Math.hypot(s6.a.x - s5.a.x, s6.a.y - s5.a.y), 'thả hết nút thì bàn đứng yên').toBeLessThan(1);
    expect(await page.evaluate(() => window.__pick), 'bấm chồng hai nút không được mở ô').toEqual([]);
    expect(errors).toEqual([]);
  });

  /* Chrome trên MacBook mở bảng chuột phải ngay lúc nhấn rồi nuốt mất pointerup: bàn từng dính theo con trỏ tới khi bấm thêm phát nữa.
     Giả lại đúng chuỗi sự kiện đó, và mọi cách khác làm mất pointerup */
  test('D8: mất tin thả chuột (MacBook) thì bàn vẫn buông ra ngay', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?view=3d&fast');
    await page.locator('.lby-go').click();
    await idle(page);
    const r = await page.evaluate(async () => {
      const v = SGUI.view(),
        W = document.querySelector('#board canvas'),
        c = v.center(),
        nap = (ms) => new Promise((ok) => setTimeout(ok, ms)),
        spot = () => [0, 10].flatMap((i) => [v.spot(i).x, v.spot(i).y]),
        fire = (to, type, x, y, o) =>
          to.dispatchEvent(
            new PointerEvent(
              type,
              Object.assign(
                {
                  bubbles: true,
                  cancelable: true,
                  pointerId: 1,
                  pointerType: 'mouse',
                  clientX: c.x + x,
                  clientY: c.y + y
                },
                o
              )
            )
          ),
        far = (a, b) => Math.max(...a.map((n, k) => Math.abs(n - b[k]))),
        out = {},
        picks = [];
      v.onPick = (i) => picks.push(i);
      const press = {
          'chuột phải': { button: 2, buttons: 2 },
          'chuột trái': { button: 0, buttons: 1 },
          'Ctrl + trái': { button: 0, buttons: 1, ctrlKey: true },
          'chuột giữa': { button: 1, buttons: 4 }
        },
        lose = {
          'nuốt pointerup': () => {},
          'rời cửa sổ': () => window.dispatchEvent(new Event('blur')),
          'mất quyền bắt con trỏ': () => fire(W, 'lostpointercapture', 60, 30, {}),
          'thả ở chỗ khác': () => fire(document.body, 'pointerup', 60, 30, { button: 0 })
        };
      for (const p in press)
        for (const l in lose) {
          v.home();
          await nap(60);
          const a = spot();
          fire(W, 'pointerdown', 0, 0, press[p]);
          const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
          W.dispatchEvent(menu);
          for (let k = 1; k <= 4; k++) fire(W, 'pointermove', k * 15, k * 8, { button: -1, buttons: press[p].buttons });
          await nap(40);
          const b = spot();
          lose[l]();
          // đã thả hết nút: con trỏ đi tiếp mà bàn phải đứng yên. Cả khi trình duyệt vẫn báo còn giữ nút sau khi mất cửa sổ
          const still = l === 'nuốt pointerup' ? 0 : press[p].buttons;
          for (let k = 5; k <= 12; k++) fire(W, 'pointermove', k * 15, k * 8, { button: -1, buttons: still });
          await nap(40);
          out[p + ', ' + l] = [far(a, b) > 15, far(b, spot()) < 0.5, W.style.cursor !== 'move', menu.defaultPrevented];
        }
      // nút Lùi trên thân chuột: không đụng gì tới bàn
      const a = spot();
      fire(W, 'pointerdown', 0, 0, { button: 3, buttons: 8 });
      fire(W, 'pointermove', 90, 40, { button: -1, buttons: 8 });
      await nap(40);
      out['nút Lùi'] = far(a, spot()) < 0.5;
      await nap(300);
      return { out, picks };
    });
    for (const k in r.out)
      expect(r.out[k], k + ': [có đi theo tay, thả thì đứng yên, con trỏ trở lại, chặn bảng chuột phải]').toEqual(
        k === 'nút Lùi' ? true : [true, true, true, true]
      );
    expect(r.picks).toEqual([]);
    expect(errors).toEqual([]);
  });

  for (const kind of ['3d', 'flat'])
    test(
      'D8: biển chủ đất đúng chủ, đủ bộ, thế chấp, đổi chủ; rê chuột lên thẻ thì đất sáng lên, bàn ' + kind,
      async ({ page }) => {
        const errors = await prepare(page);
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.goto('games/saigon/index.html?fast&view=' + kind);
        await page.locator('.lby-go').waitFor();
        await put(page, (G) => {
          [1, 3, 5].forEach((i) => (G.owner[i] = 0));
          [6, 8, 24].forEach((i) => (G.owner[i] = 2));
          G.mort[5] = G.mort[24] = true;
        });
        await idle(page);
        const signs = () =>
          page.evaluate(() => {
            const r = SGUI.view().signs();
            return { of: Object.fromEntries(r.list.map((x) => [x.i, x.w + ':' + x.row])), lit: r.lit, list: r.list };
          });
        const a = await signs();
        expect(a.of).toEqual({ 1: '0:1', 3: '0:1', 5: '0:2', 6: '2:0', 8: '2:0', 24: '2:2' });
        if (kind === '3d') {
          const y = (i) => a.list.find((x) => x.i === i).y;
          expect(y(24), 'biển thế chấp phải thấp hơn').toBeLessThan(y(6) + 0.001);
          expect(y(5)).toBeLessThan(y(1));
        }
        // rê chuột lên thẻ: chỉ đất của người đó sáng
        await page.locator('#pl2 .pl').hover();
        await expect.poll(async () => (await signs()).lit).toBe(3);
        await page.locator('#pl1 .pl').hover();
        await expect.poll(async () => (await signs()).lit).toBe(0);
        // mua thật bằng nút, rồi đổi chủ
        await page.evaluate(() => {
          const G = JSON.parse(JSON.stringify(SGUI.state()));
          G.P[0].pos = 9;
          G.phase = 'buy';
          G.then = 'after';
          G.dice = [4, 5, null];
          SGUI.loadSnapshot(G);
        });
        await page.locator('[data-do="buy"]').first().click();
        await expect.poll(async () => (await signs()).of[9]).toBe('0:0');
        await page.evaluate(() => {
          const G = JSON.parse(JSON.stringify(SGUI.state()));
          G.owner[9] = 2;
          SGUI.loadSnapshot(G);
        });
        await expect.poll(async () => (await signs()).of).toMatchObject({ 6: '2:1', 8: '2:1', 9: '2:1' });
        expect(errors).toEqual([]);
      }
    );

  test('Thẻ nhân vật: tổng tài sản, số lô, đang đi, trong khám, phá sản', async ({ page }) => {
    const errors = await open(page);
    await put(page, (G) => {
      [1, 3, 39].forEach((i) => (G.owner[i] = 0));
      G.h[1] = G.h[3] = 2;
      G.bank.house = 28;
      G.P[1].jail = 2;
      G.P[1].pos = 10;
      G.P[2].out = true;
      G.P[2].cash = 0;
    });
    await idle(page);
    const r = await page.evaluate(() => {
      const G = SGUI.state(),
        box = (e) => e.getBoundingClientRect();
      return G.P.map((P, p) => {
        const e = document.getElementById('pl' + p),
          c = box(e.querySelector('.pl'));
        return {
          net: e.querySelector('.net b').textContent === 'TS ' + SG.fmt(P.out ? 0 : SG.worth(G, p)),
          lots: e.querySelector('.net span').textContent,
          now: getComputedStyle(e.querySelector('.now')).display !== 'none',
          bars: e.classList.contains('cell'),
          stamp: !!e.querySelector('.tags .bad'),
          sets: e.querySelectorAll('.pips .set').length,
          // không dòng chữ nào thò ra khỏi thẻ
          out: [...e.querySelectorAll('.pi b,.cash,.net,.pips')].some((x) => box(x).right > c.right + 1)
        };
      });
    });
    const plain = { net: true, lots: '0 lô', now: false, bars: false, stamp: false, sets: 0, out: false };
    expect(r[0]).toEqual({ ...plain, lots: '3 lô', now: true, sets: 1 });
    expect(r[1]).toEqual({ ...plain, bars: true });
    expect(r[2]).toEqual({ ...plain, stamp: true });
    expect(r[3]).toEqual(plain);
    expect(errors).toEqual([]);
  });

  for (const kind of ['3d', 'flat'])
    test(
      'Rê chuột lên mảnh đất trong khay và trong hộp Giao dịch thì hiện đúng Sổ Đỏ, bàn ' + kind,
      async ({ page }) => {
        const errors = await prepare(page);
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('games/saigon/index.html?fast&view=' + kind);
        await page.locator('.lby-go').waitFor();
        await put(page, (G) => {
          [1, 3, 5].forEach((i) => (G.owner[i] = 0));
          [6, 8, 9, 37, 39].forEach((i) => (G.owner[i] = 1));
          [16, 18, 35].forEach((i) => (G.owner[i] = 3));
          G.h[37] = G.h[39] = 3;
          G.bank.house -= 6;
          G.mort[18] = true;
        });
        await idle(page);
        const tip = page.locator('#tip'),
          lit = () => page.evaluate(() => SGUI.view().signs().lit),
          inside = async () => {
            const b = await tip.boundingBox();
            expect(b.x).toBeGreaterThanOrEqual(0);
            expect(b.y).toBeGreaterThanOrEqual(46);
            expect(b.x + b.width).toBeLessThanOrEqual(1280);
            expect(b.y + b.height).toBeLessThanOrEqual(800);
          };
        // ba nhà: tô đúng dòng 3 nhà phố, chỉ mình ô đó sáng trên bàn, Sổ Đỏ không đè lên thẻ
        await page.locator('#pl1 .pips [data-i="39"]').hover();
        await expect(tip).toBeVisible();
        await expect(tip).toContainText(await page.evaluate(() => SG.TILES[39].name));
        await expect(tip.locator('tr.on')).toHaveText(/^3 nhà phố/);
        await expect.poll(lit).toBe(1);
        await inside();
        const card = await page.locator('#pl1').boundingBox(),
          deed = await tip.boundingBox();
        expect(deed.x >= card.x + card.width || deed.x + deed.width <= card.x, 'Sổ Đỏ che thẻ').toBe(true);
        // rời mảnh đất nhưng còn trên thẻ: Sổ Đỏ tắt, cả năm lô cùng sáng
        await page.locator('#pl1 .cash').hover();
        await expect(tip).toBeHidden();
        await expect.poll(lit).toBe(5);
        await page.locator('#pl3 .pips [data-i="18"]').hover();
        await expect(tip.locator('.mort')).toBeVisible();
        await inside();
        await page.mouse.move(640, 60);
        await expect(tip).toBeHidden();
        await expect.poll(lit).toBe(0);
        // hộp Giao dịch: Sổ Đỏ mở ra phía ngoài, bấm chọn thì tắt
        await page.locator('[data-do="trade"]').first().click();
        const lot = page.locator('.trade [data-do="pick-give"][data-i="5"]');
        await lot.hover();
        await expect(tip).toBeVisible();
        await expect(tip).toContainText(await page.evaluate(() => SG.TILES[5].name));
        await inside();
        await lot.click();
        await expect(page.locator('.trade [data-do="pick-give"][data-i="5"]')).toHaveAttribute('aria-pressed', 'true');
        await page.keyboard.press('Escape');
        await expect(tip).toBeHidden();
        expect(errors).toEqual([]);
      }
    );

  // dò hạt giống để được đúng mặt xúc xắc cần xem
  const dealt = (page, want) =>
    page.evaluate((w) => {
      Common.closeLobby();
      for (let s = 1; s < 5000; s++) {
        const G = SG.newGame({ n: 4, seed: s, mode: 'last', speed: !!w.third });
        G.ev = [];
        G.cur = 0;
        G.phase = 'roll';
        G.dbl = w.before || 0;
        if (w.third) G.round = 3;
        if (w.jail) Object.assign(G.P[0], { jail: 1, pos: 10 });
        const c = JSON.parse(JSON.stringify(G));
        SG.roll(c, 0);
        const e = c.ev.find((x) => x.t === 'roll');
        if (!e || !!e.dbl !== !!w.dbl || !!e.triple !== !!w.triple) continue;
        if (w.sum && e.d[0] + e.d[1] !== w.sum) continue;
        if (w.third && !w.triple && e.d[2] !== w.third) continue;
        SGUI.loadSnapshot(G);
        return e.d;
      }
      return null;
    }, want);
  const plate = (page) =>
    page.evaluate(() => {
      const e = document.querySelector('#sum'),
        t = (q) => (e.querySelector(q) || { textContent: '' }).textContent;
      return {
        on: !e.hidden,
        // chữ số đang nằm trong ô kính, đo bằng vị trí thật
        n: [...e.querySelectorAll('.sm-n i')]
          .map((c) => {
            const w = c.parentNode.getBoundingClientRect(),
              m = w.top + w.height / 2;
            return [...c.children].find((u) => {
              const r = u.getBoundingClientRect();
              return r.top <= m && r.bottom > m;
            }).textContent;
          })
          .join(''),
        dice: e.querySelectorAll('.die').length,
        top: t('.sm-top'),
        tag: t('.sm-tag'),
        lit: e.querySelectorAll('.sm-tag i.on').length,
        read: t('.srt')
      };
    });
  for (const kind of ['3d', 'flat'])
    test('Biển số xúc xắc: đúng tổng, đôi, ba viên, Xe Lam, trong khám; bàn ' + kind, async ({ page }) => {
      const errors = await prepare(page);
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto('games/saigon/index.html?fast&view=' + kind);
      await page.locator('.lby-go').waitFor();
      const roll = async (want) => {
        const d = await dealt(page, want);
        expect(d, JSON.stringify(want)).not.toBeNull();
        expect((await plate(page)).on, 'ván mới thì biển cũ phải mất').toBe(false);
        await page.locator('[data-do="roll"]').first().click();
        await expect.poll(async () => (await plate(page)).on).toBe(true);
        return { d, ...(await plate(page)) };
      };
      expect(await roll({ sum: 10 })).toMatchObject({ n: '10', dice: 2, top: '', tag: '', lit: 0, read: '10' });
      expect(await roll({ sum: 8, dbl: true })).toMatchObject({ n: '8', top: 'ĐÔI 4!', tag: '', lit: 1 });
      expect(await roll({ sum: 8, dbl: true, before: 1 })).toMatchObject({ lit: 2, tag: 'đôi nữa là vào khám' });
      expect(await roll({ sum: 7, jail: true })).toMatchObject({ n: '7', top: '', tag: 'không ra đôi', lit: 0 });
      expect(await roll({ sum: 7, third: 'lam' })).toMatchObject({ n: '7', dice: 3, tag: 'Xe Lam', lit: 0 });
      expect(await roll({ sum: 7, third: '2' })).toMatchObject({ n: '9', dice: 3, tag: '' });
      const tri = await roll({ third: '1', triple: true });
      expect(tri).toMatchObject({ n: String(tri.d[0] * 3), dice: 3, top: 'BA VIÊN ' + tri.d[0] + '!', lit: 0 });
      // biển nằm trọn trên bàn và không chặn cú bấm
      const box = await page.locator('.sm-pl').boundingBox();
      expect(box.x).toBeGreaterThan(300);
      expect(box.x + box.width).toBeLessThan(1066);
      expect(box.y).toBeGreaterThan(46);
      expect(
        await page.evaluate(([x, y]) => !document.elementFromPoint(x, y).closest('#sum'), [box.x + 9, box.y + 9])
      ).toBe(true);
      expect(errors).toEqual([]);
    });
  test('Biển số xúc xắc: số chạy rồi dừng đúng tổng, đi xong thì thu nhỏ, không sót hoạt ảnh', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?view=flat');
    await page.locator('.lby-go').waitFor();
    await dealt(page, { sum: 10 });
    // xem từng khung hình: ô số lúc nào cũng phải có chữ số, không được trống
    await page.evaluate(() => {
      window.seen = { frames: 0, blank: 0, moving: 0 };
      const look = () => {
        const w = document.querySelector('.sm-n');
        if (w) {
          const m = w.offsetHeight / 2;
          seen.frames++;
          [...w.children].forEach((c) => {
            const y = new DOMMatrix(getComputedStyle(c).transform).f;
            if (Math.abs(y) > 1) seen.moving++;
            const hit = [...c.children].some((u) => u.offsetTop + y <= m && u.offsetTop + u.offsetHeight + y > m);
            if (!hit) seen.blank++;
          });
        }
        requestAnimationFrame(look);
      };
      look();
    });
    await page.locator('[data-do="roll"]').first().click();
    await expect.poll(async () => (await plate(page)).on, { intervals: [30] }).toBe(true);
    // đang chạy: cột số có nhiều chữ số; chữ cho máy đọc chỉ có đúng tổng
    expect(await page.locator('.sm-n i').first().locator('u').count()).toBeGreaterThan(3);
    expect((await plate(page)).read).toBe('10');
    await expect.poll(async () => (await plate(page)).n).toBe('10');
    await expect(page.locator('#sum')).toHaveClass(/\blo\b/, { timeout: 9000 });
    const seen = await page.evaluate(() => window.seen);
    expect(seen.moving, 'số phải chạy thật').toBeGreaterThan(5);
    expect(seen.blank, 'khung hình ô số bị trống').toBe(0);
    expect((await plate(page)).n).toBe('10');
    await expect
      .poll(() => page.evaluate(() => document.querySelector('#sum').getAnimations({ subtree: true }).length))
      .toBe(0);
    expect(errors).toEqual([]);
  });

  test('Nút Cài đặt: mở, đóng, bật tắt phố mở rộng, đổi bàn', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?fast&view=3d');
    await page.locator('.lby-go').waitFor();
    await put(page, () => {});
    await idle(page);
    const menu = page.locator('#cam'),
      gear = page.locator('#bSet'),
      city = page.locator('#cam [data-do="city"]'),
      calls = () => page.evaluate(() => SGUI.view().info().calls);
    await expect(menu).toBeHidden();
    await gear.click();
    await expect(menu).toBeVisible();
    await expect(gear).toHaveAttribute('aria-expanded', 'true');
    // phố mở rộng: tắt thì bớt lượt vẽ, nhớ lựa chọn, bật lại như cũ
    const full = await calls();
    await expect(city).toHaveAttribute('aria-checked', 'true');
    await city.click();
    await expect(city).toHaveAttribute('aria-checked', 'false');
    await expect.poll(calls).toBeLessThan(full);
    expect(await page.evaluate(() => Common.store.get('sg-city', true))).toBe(false);
    await city.click();
    await expect.poll(calls).toBe(full);
    // đóng bằng Esc, bằng cách bấm ra ngoài, và khi đã chọn góc nhìn
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await gear.click();
    await page.mouse.click(683, 60);
    await expect(menu).toBeHidden();
    await gear.click();
    await page.locator('#cam [data-do="front"]').click();
    await expect(menu).toBeHidden();
    // bàn phẳng: chỉ còn hai dòng về bàn cờ, cộng Ván mới và Đổi thiết lập
    await gear.click();
    await page.locator('#cam [data-do="view"]').click();
    await expect(page.locator('#cam button')).toHaveCount(4);
    expect(await page.evaluate(() => SGUI.view().kind)).toBe('flat');
    await page.locator('#cam [data-do="view"]').click();
    await expect(page.locator('#cam button')).toHaveCount(8);
    expect(errors).toEqual([]);
  });

  test('D8: xúc xắc lăn, quân nhảy thì bóng chạy theo từng khung hình', async ({ page }) => {
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html?view=3d');
    await page.locator('.lby-go').waitFor();
    await put(page, () => {});
    await page.locator('#bar [data-do="roll"]').click();
    const r = await page.evaluate(async () => {
      const from = SGUI.shadowAudit().count;
      let frames = 0;
      const end = performance.now() + 900;
      while (performance.now() < end) {
        await new Promise((f) => requestAnimationFrame(f));
        frames++;
      }
      return { frames, shades: SGUI.shadowAudit().count - from };
    });
    expect(r.shades).toBeGreaterThan(r.frames * 0.7);
    expect(errors).toEqual([]);
  });

  /* ---------- D9: hoạt ảnh theo docs/SAIGON-ANIMATION-PLAN.md, chạy thật, không ?fast ---------- */
  const real = async (page, kind) => {
    const errors = await prepare(page);
    await page.goto('games/saigon/index.html?view=' + kind);
    await page.locator('.lby-go').waitFor();
    await page.evaluate(() => {
      // ép hai viên xúc xắc kế tiếp, và đặt một lá lên đầu chồng
      window.rig = (G, want) => {
        for (let s = 1; ; s++) {
          const X = { dseed: s };
          if (want.every((d) => SG.die(X) === d)) return (G.dseed = s);
        }
      };
      window.top1 = (G, d, test) => {
        const id = SG.CARDS.find((c) => c.d === d && test(c)).id;
        G.decks[d] = [id].concat(G.decks[d].filter((x) => x !== id));
      };
      window.slides = 0; // bảng trượt vào mấy lần
      document.addEventListener('animationstart', (e) => e.animationName === 'pnin' && window.slides++);
    });
    return errors;
  };
  const ROLL = '#bar [data-do="roll"]';

  for (const kind of ['3d', 'flat']) {
    test(
      'D9: sóng đủ bộ, đóng dấu, sập nhà, bật cổng hội: chạy xong sạch, ngắt ngang không lỗi; bàn ' + kind,
      async ({ page }) => {
        const errors = await real(page, kind);
        await put(page, () => {});
        const r = await page.evaluate(async () => {
          const v = SGUI.view(),
            S = JSON.parse(JSON.stringify(SGUI.state())),
            wait = (ms) => new Promise((ok) => setTimeout(ok, ms)),
            out = {};
          [1, 3, 6, 8, 9].forEach((i) => (S.owner[i] = 0));
          S.h[1] = 4;
          S.h[3] = 5;
          S.mort[6] = true;
          S.fest = 8;
          v.sync(S);
          await wait(600);
          const all = () => [v.setWave([6, 8, 9], '#f2c651'), v.split(1, 4), v.stamp(6), v.festPop(), v.vanish(2)];
          out.kinds = all().map((x) => x instanceof Promise);
          await Promise.all(all());
          await wait(250);
          out.done = SGUI.animStats().tweens;
          // ngắt giữa chừng: dừng ngay, vẽ lại vẫn đúng
          S.pos = 0;
          all();
          v.lower(1, 4);
          await wait(90);
          v.stop();
          out.cut = SGUI.animStats().tweens;
          v.sync(S);
          await wait(700);
          out.after = SGUI.animStats().tweens;
          out.signs = v.signs().list.length;
          // người phá sản: quân cờ không còn trên bàn
          S.P[2].out = true;
          await v.vanish(2);
          v.sync(S);
          out.calls = SGUI.animStats().drawCalls;
          return out;
        });
        expect(r.kinds).toEqual([true, true, true, true, true]);
        expect(r).toMatchObject({ done: 0, cut: 0, after: 0, signs: 5 });
        expect(r.calls).toBeLessThanOrEqual(52);
        expect(errors).toEqual([]);
      }
    );

    test('D9: quân đáp xuống ô có người đứng sẵn thì không giật sang bên; bàn ' + kind, async ({ page }) => {
      const errors = await real(page, kind);
      await put(page, (G) => {
        window.rig(G, [2, 3]);
        G.P[0].pos = 1;
        G.P[1].pos = G.P[2].pos = 6;
        G.owner[6] = 0;
      });
      await page.waitForTimeout(400);
      const jump = await page.evaluate(async (roll) => {
        const v = SGUI.view(),
          sync = v.sync,
          at = () => [0, 1, 2].map((q) => v.tokenSpot(q));
        return new Promise((ok) => {
          v.sync = function (V) {
            const a = at();
            sync(V);
            const b = at();
            if (V.P[0].pos !== 6) return;
            v.sync = sync;
            ok(Math.max(...a.map((s, q) => Math.hypot(s.x - b[q].x, s.y - b[q].y))));
          };
          document.querySelector(roll).click();
        });
      }, ROLL);
      expect(jump).toBeLessThan(3);
      await idle(page);
      expect(errors).toEqual([]);
    });
  }

  test('D9: bảng đấu giá và bảng Nhà đất đổi số thì đứng yên, không trượt vào lại; xây nhà chỉ tính bóng một lần mỗi khung', async ({
    page
  }) => {
    test.setTimeout(90000);
    const errors = await real(page, '3d');
    await put(page, (G) => {
      G.phase = 'auction';
      G.then = 'end';
      G.auc = { i: 39, bid: 500, by: 3, turn: 1, in: [false, true, true, true], lim: [-1, -1, -1, -1] };
    });
    await page.waitForFunction(() => SGUI.state().phase !== 'auction', null, { timeout: 40000 });
    expect(await page.evaluate(() => window.slides)).toBe(1);
    await put(page, (G) => (G.owner[1] = G.owner[3] = 0));
    await page.locator('#bar [data-do="assets"]').click();
    await page.waitForTimeout(350);
    await page.evaluate(() => {
      window.slides = 0;
      window.__f = { n: 0, from: SGUI.shadowAudit().count, on: true };
      const tick = () => {
        window.__f.n++;
        if (window.__f.on) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.locator('#ov [data-do="build"][data-i="1"]').click();
    await idle(page);
    const f = await page.evaluate(() => {
      window.__f.on = false;
      return { frames: window.__f.n, shades: SGUI.shadowAudit().count - window.__f.from, slides: window.slides };
    });
    expect(f.slides).toBe(0);
    expect(f.shades).toBeLessThan(f.frames * 1.25);
    await expect(page.locator('#ov .assets')).toBeVisible();
    // đóng rồi mở lại thì vẫn trượt vào như thường
    await page.keyboard.press('Escape');
    await page.locator('#bar [data-do="assets"]').click();
    await expect.poll(() => page.evaluate(() => window.slides)).toBe(1);
    expect(errors).toEqual([]);
  });

  test('D9: vé số trúng độc đắc: số seri quay rồi chốt đúng, có dấu vàng; tiền thưởng bay ra từ tờ vé', async ({
    page
  }) => {
    const errors = await real(page, 'flat');
    await put(page, (G) => {
      window.rig(G, [1, 2]);
      G.P[0].pos = 39;
      window.top1(G, 'x', (c) => c.e[0] === 'get' && c.e[1] >= 2000);
    });
    const want = await page.evaluate(() => {
      const d = document.createElement('div');
      d.innerHTML = SGArt.card(SGUI.state().decks.x[0]);
      window.__ser = [];
      new MutationObserver(() => {
        const e = document.querySelector('#cardv .ser');
        if (e) window.__ser.push(e.textContent);
      }).observe(document.querySelector('#cardv'), { subtree: true, childList: true, characterData: true });
      return d.querySelector('.ser').textContent;
    });
    await page.locator(ROLL).click();
    await expect(page.locator('#cardv .cv-jack')).toHaveText('TRÚNG ĐỘC ĐẮC!', { timeout: 15000 });
    await expect(page.locator('#cardv .cv-ray.big')).toHaveCount(1);
    await expect(page.locator('#cardv .ser')).toHaveText(want, { timeout: 3000 });
    const seen = await page.evaluate(() => window.__ser);
    expect(new Set(seen).size, 'số có chạy').toBeGreaterThan(5);
    expect(seen[0], 'lúc lá còn úp chưa lộ số').not.toBe(want);
    // lúc quay chỉ năm chữ số cuối đổi (có thể tình cờ trùng số thật rồi đổi tiếp); chốt xong thì đứng yên
    for (const s of seen) expect(s.slice(0, -5) + s.length).toBe(want.slice(0, -5) + want.length);
    await page.waitForTimeout(500);
    const last = await page.evaluate(() => [window.__ser[window.__ser.length - 1], window.__ser.length]);
    await page.waitForTimeout(300);
    expect(last[0]).toBe(want);
    expect(await page.evaluate(() => window.__ser.length), 'số chốt rồi thì không quay nữa').toBe(last[1]);
    const from = await page.evaluate(() => {
      const r = document.querySelector('#cardv .cv-in').getBoundingClientRect(),
        cash = SGFx.cash;
      window.__from = null;
      SGFx.cash = function (a, b, n) {
        if (!window.__from) window.__from = { x: a.x, y: a.y, n };
        return cash(a, b, n);
      };
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.locator('#cardv [data-do="cardok"]').click();
    await page.waitForFunction(() => window.__from);
    const got = await page.evaluate(() => window.__from);
    expect(got.n).toBe(2000);
    expect(Math.hypot(got.x - from.x, got.y - from.y)).toBeLessThan(3);
    await idle(page);
    expect(await page.locator('.cv-ray, .cv-jack').count()).toBe(0);
    expect(errors).toEqual([]);
  });

  test('D9: hai ô thuế hiện biên lai đóng dấu rồi tự mất; bỏ ván giữa chừng không sót', async ({ page }) => {
    const errors = await real(page, 'flat');
    for (const [pos, words, lux] of [
      [1, 'MÔN BÀI · ĐÃ THU', false],
      [35, 'XA XỈ PHẨM', true]
    ]) {
      await put(
        page,
        pos === 1 ? (G) => (window.rig(G, [1, 2]), (G.P[0].pos = 1)) : (G) => (window.rig(G, [1, 2]), (G.P[0].pos = 35))
      );
      await page.locator(ROLL).click();
      const slip = page.locator('.taxslip');
      await expect(slip.locator('i')).toHaveText(words, { timeout: 15000 });
      expect(await slip.evaluate((e) => e.classList.contains('lux'))).toBe(lux);
      expect(await slip.locator('b').textContent()).toBe(pos === 1 ? '2.000đ' : '1.000đ');
      const box = await slip.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      await expect(slip).toHaveCount(0, { timeout: 2500 });
      await idle(page);
    }
    await put(page, (G) => (window.rig(G, [1, 2]), (G.P[0].pos = 1)));
    await page.locator(ROLL).click();
    await page.locator('.taxslip').waitFor();
    await page.evaluate(() => SGUI.newGame({ n: 4, seed: 3 }));
    expect(await page.locator('.taxslip').count()).toBe(0);
    expect(errors).toEqual([]);
  });

  test('D9: phá sản còn nhà: nhà sập hết, có câu than, tiền giao cho chủ nợ khớp với luật', async ({ page }) => {
    test.setTimeout(60000);
    const errors = await real(page, 'flat');
    await put(page, (G) => {
      G.P[1].cash = 130;
      [1, 3, 37, 39].forEach((i) => (G.owner[i] = 1));
      G.h[1] = G.h[3] = 2;
      G.h[37] = G.h[39] = 5;
      G.bank.house -= 4;
      G.bank.hotel -= 2;
      G.cur = 1;
      G.debts = [{ p: 1, to: 0, amt: 90000, why: 'rent', i: 5 }];
      G.phase = 'debt';
      G.then = 'end';
      // tiền trên thẻ của bạn đổi những lần nào, và người phá sản có kịp nói câu gì không
      window.__say = '';
      window.__cash = [];
      new MutationObserver(() => {
        const b = document.querySelector('#pl1 .bub');
        if (b && !b.hidden) window.__say = b.textContent;
        const c = document.querySelector('#pl0 .cash');
        if (c) window.__cash.push(+c.dataset.n);
      }).observe(document.body, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-n', 'hidden']
      });
    });
    await expect(page.locator('#pl1 .tags .bad')).toHaveText('Phá sản', { timeout: 15000 });
    await expect(page.locator('#board [data-h]')).toHaveCount(0, { timeout: 4000 });
    await page.waitForFunction(() => SGUI.state().P[1].out && !document.querySelector('.fx-banner'), null, {
      timeout: 15000
    });
    await page.waitForFunction(() => window.__cash.length && window.__cash[window.__cash.length - 1] > 15000, null, {
      timeout: 15000
    });
    const r = await page.evaluate(() => ({
      cash: [...new Set(window.__cash)],
      say: window.__say,
      bank: SGUI.state().bank,
      rule: SGUI.state().P[0].cash
    }));
    expect(r.say.length, 'người phá sản nói một câu').toBeGreaterThan(3);
    // 130 tiền mặt + nửa giá nhà: 4 căn × 250 và 2 biệt thự × 5 × 1.000 (giá xây 500 và 2.000)
    const gift = await page.evaluate(() => 130 + (4 * SG.TILES[1].build) / 2 + (10 * SG.TILES[39].build) / 2);
    expect(r.cash.slice(0, 2)).toEqual([15000, 15000 + gift]);
    expect(r.bank).toEqual({ house: 32, hotel: 12 });
    expect(errors).toEqual([]);
  });

  // người chơi thiếu 5.200đ: đất lẻ, bến và bộ Cam 5-5-4; làm hết gợi ý là vừa đủ
  const POOR = (G) => {
    [16, 18, 19, 21, 23, 5].forEach((i) => (G.owner[i] = 0));
    G.h[16] = G.h[18] = 5;
    G.h[19] = 4;
    G.bank.hotel -= 2;
    G.bank.house -= 4;
    G.P[0].cash = 300;
    G.P[0].pos = 24;
    G.owner[24] = 1;
    G.phase = 'debt';
    G.then = 'end';
    G.debts = [{ p: 0, to: 1, amt: 5500, why: 'rent', i: 24 }];
  };
  ['3d', 'flat'].forEach((kind) =>
    test(
      'D10: thiếu nợ: gợi ý hiện Sổ Đỏ khi rê chuột, làm theo từng bước rồi dừng cho bạn tự trả; bàn ' + kind,
      async ({ page }) => {
        const errors = await real(page, kind);
        await put(page, POOR);
        const box = page.locator('#ov .adv'),
          chips = box.locator('.adv-s'),
          pay = page.locator('#ov [data-do="paydebt"]');
        await expect(box).toBeVisible();
        await expect(pay).toHaveClass(/\boff\b/);
        const n = await chips.count();
        expect(n).toBeGreaterThan(3);
        // bước đầu: chip, dòng đất được tô và nút được viền là cùng một ô, nằm trên cùng
        const first = await chips.first().getAttribute('data-i');
        await expect(page.locator('#ov .rec-next .an')).toHaveAttribute('data-i', first);
        await expect(page.locator('#ov .cbtn.rec')).toHaveAttribute('data-i', first);
        await expect(page.locator('#ov .ag').first().locator('.rec-next')).toHaveCount(1);
        // rê chuột lên một bước: Sổ Đỏ của đúng ô đó, nằm ngoài hộp
        await chips.nth(2).hover();
        const name = await page.evaluate(() => SG.TILES[+document.querySelectorAll('#ov .adv-s')[2].dataset.i].name);
        await expect(page.locator('#tip')).toBeVisible();
        await expect(page.locator('#tip')).toContainText(name);
        await page.locator('#ov h2').hover();
        await expect(page.locator('#tip')).toBeHidden();

        // trong lúc chạy: bấm nút khác hay bấm ra ngoài đều không ăn, hộp không trượt vào lại
        await page.evaluate(() => (window.slides = 0));
        await box.locator('[data-do="apply-plan"]').click();
        await expect(chips.nth(1)).toHaveClass(/did/);
        await page.locator('#ov [data-do="trade"]').click();
        await page.mouse.click(5, 400);
        await page.keyboard.press('Escape');
        await expect(page.locator('#ov .debt.ok')).toBeVisible({ timeout: 15000 });
        await expect(box.locator('[data-do="apply-plan"]')).toHaveCount(0);
        await expect(box.locator('.adv-s.did')).toHaveCount(n);
        await expect(pay).toHaveClass(/\bhot\b/);
        expect(await page.evaluate(() => window.slides)).toBe(0);
        // đủ tiền thì dừng: vẫn đang nợ, chưa ai trả hộ
        const S1 = await page.evaluate(() => SGUI.state());
        expect([S1.phase, S1.P[0].cash, S1.P[1].cash]).toEqual(['debt', 5500, 15000]);
        expect([16, 18, 19].every((i) => S1.h[i] >= 3)).toBe(true);
        await pay.click();
        await idle(page);
        const S2 = await page.evaluate(() => SGUI.state());
        expect([S2.phase, S2.P[0].cash, S2.P[1].cash]).toEqual(['end', 0, 20500]);
        await expect(page.locator('#ov')).toBeHidden();

        // bỏ ván giữa lúc đang chạy: ván mới sạch, bấm được ngay
        await put(page, POOR);
        await page.locator('#ov [data-do="apply-plan"]').click();
        await expect(chips.first()).toHaveClass(/did/);
        await page.evaluate(() => SGUI.newGame({ n: 2, seed: 4, speed: false }));
        await expect(page.locator('#ov')).toBeHidden();
        await idle(page);
        // không gom đủ: nói rõ còn thiếu bao nhiêu, mời giao dịch, không có gợi ý
        await put(page, (G) => {
          G.owner[12] = 0;
          G.P[0].cash = 200;
          G.phase = 'debt';
          G.then = 'end';
          G.debts = [{ p: 0, to: -1, amt: 2000, why: 'tax', i: 4 }];
        });
        await expect(page.locator('#ov .debt small')).toContainText('vẫn thiếu 1.050đ');
        await expect(page.locator('#ov [data-do="trade"]')).toHaveClass(/\bhot\b/);
        await expect(page.locator('#ov .adv')).toHaveCount(0);
        expect(errors).toEqual([]);
      }
    )
  );
  test('D10: tự bấm từng ô khi thiếu nợ: gợi ý tính lại theo, thanh tiền đầy dần; hết nợ thì nhắc ô nên chuộc', async ({
    page
  }) => {
    const errors = await real(page, 'flat');
    await put(page, POOR);
    const ratio = () => page.evaluate(() => +document.querySelector('#ov .debt-bar').dataset.r),
      r0 = await ratio();
    await page.locator('#ov [data-do="mortgage"][data-i="5"]').click();
    await idle(page);
    expect(await ratio()).toBeGreaterThan(r0);
    expect(await page.locator('#ov .adv-s[data-i="5"]').count()).toBe(0);
    await put(page, (G) => {
      [16, 18, 19].forEach((i) => (G.owner[i] = 0));
      G.mort[18] = true;
    });
    await page.locator('#bar [data-do="assets"]').click();
    await expect(page.locator('#ov .rec-tag.good')).toHaveText('Nên chuộc');
    await page.locator('#ov [data-do="redeem"][data-i="18"]').click();
    await idle(page);
    await expect(page.locator('#ov .rec-tag')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Bộ bài trên bàn không lộ lá sắp rút', async ({ page }) => {
    const errors = await open(page);
    await put(page, () => {});
    const html = () => page.evaluate(() => document.body.outerHTML.replace(/uid?\d+|id="[^"]*"|url\(#[^)]*\)/g, ''));
    const a = await html();
    await page.evaluate(() => {
      const G = JSON.parse(JSON.stringify(SGUI.state()));
      G.decks.c.reverse();
      G.decks.x.reverse();
      G.seed += 99;
      SGUI.loadSnapshot(G);
    });
    expect(await html()).toBe(a);
    expect(errors).toEqual([]);
  });
});
