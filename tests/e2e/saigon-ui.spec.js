// SaiGonMonopoly: D11, những chỗ chủ dự án báo khi chơi thật (xây nhà, lá bài, màu quân, chữ bị che, bốn góc bàn).
const { test, expect } = require('@playwright/test');
const { prepare } = require('./helpers');

async function open(page, q) {
  const errors = await prepare(page);
  await page.goto('games/saigon/index.html?' + (q || 'fast&view=flat'));
  await page.locator('.lby-go').waitFor();
  return errors;
}
// nạp thế bàn dựng sẵn: f(G) sửa ván mới, lượt của bạn
// spot: xây kiểu Sài Gòn; không ghi gì thì luật gốc
const put = (page, f, spot) =>
  page.evaluate(
    ([code, spot]) => {
      Common.closeLobby();
      const G = SG.newGame({ n: 4, seed: 5, mode: 'last', speed: false, level: 'medium', spot });
      G.ev = [];
      G.cur = 0;
      new Function('G', '(' + code + ')(G)')(G);
      SGUI.loadSnapshot(G);
    },
    [String(f), !!spot]
  );
const get = (page, f) => page.evaluate('(' + f + ')(SGUI.state())');
const idle = (page) => page.waitForFunction(() => SGUI.state() && !SGUI.busy(), null, { timeout: 20000 });

test.describe('SaiGonMonopoly D11', () => {
  test.use({ actionTimeout: 8000 });

  test('Mời xây nhà: chỉ khi quân bạn dừng trên đất của mình', async ({ page }) => {
    const errors = await open(page),
      site = page.locator('#sheet .site'),
      build = (i) => page.locator('#sheet .sp[data-i="' + i + '"]'),
      ledger = page.locator('#sheet .ledger');
    // vừa mua ô cuối của bộ: đang đứng trên đất mình, đủ bộ → hỏi ngay
    await put(page, (G) => {
      G.owner[1] = 0;
      G.P[0].pos = 3;
      G.P[0].cash = 4000;
      G.phase = 'buy';
    });
    await page.locator('#sheet [data-do="buy"]').click();
    await expect(site).toBeVisible();
    // dải sổ sách: đang nói về ô sắp xây; rê sang ô khác thì đổi theo
    for (const i of [1, 3]) {
      await build(i).hover();
      const t = await page.evaluate((x) => SG.TILES[x], i);
      await expect(ledger).toContainText(t.name);
      await expect(ledger).toContainText(2 * t.rent[0] + 'đ → ' + t.rent[1] + 'đ');
      await expect(ledger).toContainText('2.900đ'); // 3.400đ còn lại sau khi mua, trừ 500đ tiền xây
    }
    await build(1).click();
    await idle(page);
    expect(await get(page, 'G => [G.h[1], G.h[3], G.P[0].cash]')).toEqual([1, 0, 2900]);
    // bấm là chốt: xây xong bảng đóng lại, muốn xây nữa thì mở bằng nút trên thanh dưới
    const again = async () => {
      await expect(site).toHaveCount(0);
      await page.locator('#bar [data-do="site"]').click();
      await expect(site).toBeVisible();
    };
    await again();
    // phải xây đều: ô vừa xây bị mờ, bấm vào thì nghe lý do, ván không đổi
    await expect(build(1)).toHaveAttribute('aria-disabled', 'true');
    await build(1).click({ force: true });
    await expect(page.locator('#toast')).toContainText('Phải xây đều');
    expect(await get(page, 'G => [G.h[1], G.h[3], G.P[0].cash]')).toEqual([1, 0, 2900]);
    // Để sau: không hỏi lại ở cùng một lần dừng, nút Xây nhà vẫn còn để mở lại
    await page.locator('#sheet [data-do="nosite"]').click();
    // nút lớn luôn xây vào ô ít nhà nhất: không bao giờ bị từ chối; hết tiền thì nút trên thanh dưới cũng mất
    for (let k = 0; k < 4; k++) {
      await again();
      await expect(page.locator('#sheet .sp.next')).toHaveCount(1);
      await page.locator('#sheet .cbtn[data-do="build"]').click();
      await idle(page);
    }
    expect(await get(page, 'G => [G.h[1], G.h[3], G.P[0].cash]')).toEqual([2, 3, 900]); // bằng nhà thì ưu tiên ô đang đứng (ô 3)
    await again();
    await build(1).click();
    await idle(page);
    await expect(site).toHaveCount(0);
    await expect(page.locator('#bar [data-do="site"]')).toHaveCount(0);
    // hai bộ xây được: bấm thẻ màu để đổi bộ
    await put(page, (G) => {
      [1, 3, 37, 39].forEach((i) => (G.owner[i] = 0));
      G.P[0].pos = 37;
      G.phase = 'end';
    });
    const tab = page.locator('#sheet .tabs [data-do="site"]');
    await expect(tab).toHaveCount(2);
    await expect(build(37)).toBeVisible();
    await tab.first().click();
    await expect(build(1)).toBeVisible();
    await expect(build(37)).toHaveCount(0);
    await build(1).click();
    await idle(page);
    expect(await get(page, 'G => [G.h[1], G.h[37]]')).toEqual([1, 0]);
    // phím Space là để đi tiếp, không bao giờ tự xây hộ
    await put(page, (G) => {
      G.owner[1] = G.owner[3] = 0;
      G.P[0].pos = 1;
      G.phase = 'end';
    });
    await expect(site).toBeVisible();
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Space');
    await expect.poll(() => get(page, 'G => G.cur')).not.toBe(0);
    expect(await get(page, 'G => G.h[1] + G.h[3]')).toBe(0);

    // có đủ bộ nhưng đứng chỗ khác, hoặc đầu lượt chưa đi: không tự hỏi, chỉ có nút
    for (const [pos, phase] of [
      [20, 'end'],
      [1, 'roll']
    ]) {
      await put(page, '(G) => { G.owner[1] = G.owner[3] = 0; G.P[0].pos = ' + pos + '; G.phase = "' + phase + '"; }');
      await expect(page.locator('#bar [data-do="site"]')).toBeVisible();
      await expect(site).toHaveCount(0);
    }
    // đứng trên đất mình mà chưa đủ bộ: nói còn thiếu ô nào, ai giữ
    await put(page, (G) => {
      G.owner[21] = 0;
      G.owner[23] = 1;
      G.P[0].pos = 21;
      G.phase = 'end';
    });
    const miss = await page.evaluate(() => [SG.TILES[23].name, SG.TILES[24].name]);
    await expect(site).toHaveCount(0);
    await expect(page.locator('#bar [data-do="site"]')).toHaveCount(0);
    for (const m of miss) await expect(page.locator('#toast')).toContainText(m);
    expect(errors).toEqual([]);
  });

  for (const kind of ['3d', 'flat'])
    test('Xây kiểu Sài Gòn: bấm nút nào là xây luôn đúng nút đó rồi đóng bảng; bàn ' + kind, async ({ page }) => {
      const errors = await prepare(page);
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto('games/saigon/index.html?fast&view=' + kind);
      await page.locator('.lby-go').waitFor();
      const form = page.locator('#sheet .up'),
        bar = page.locator('#bar [data-do="site"]'),
        lv = (n) => form.locator('.lv').nth(n - 1),
        now = () => get(page, (G) => [G.h[24], G.P[0].cash]);
      await put(
        page,
        (G) => {
          G.owner[24] = 0;
          G.round = 9;
          G.P[0].pos = 24;
          G.P[0].cash = 20000;
          G.phase = G.then = 'end';
        },
        true
      );
      await expect(form).toBeVisible();
      await expect(form.locator('.lv')).toHaveCount(5);
      // nút vàng: đúng một nhà, xây xong bảng đóng, không tự mở lại
      const gold = form.locator('.pn-b [data-do="build"]');
      await expect(gold).toHaveText(/Xây 1 nhà · 1.500đ/);
      await gold.click();
      await idle(page);
      expect(await now()).toEqual([1, 18500]);
      await expect(form).toHaveCount(0);
      // muốn xây nữa thì bấm nút trên thanh dưới; rê lên nấc nào thì sổ sách tính tới nấc đó
      await bar.click();
      await expect(gold).toHaveText(/Xây thêm 1 nhà · 1.500đ/);
      await expect(lv(1)).toContainText('Đã xây');
      await lv(4).hover();
      await expect(form.locator('.ledger')).toContainText('4.500đ');
      await expect(form.locator('.ledger')).toContainText('14.000đ');
      await lv(3).getByRole('button').click();
      await idle(page);
      expect(await now()).toEqual([3, 15500]);
      await expect(form).toHaveCount(0);
      // nấc bị khoá: nói lý do, không xây, bảng còn nguyên
      await bar.click();
      await lv(5).locator('.lv-b').click({ force: true });
      await expect(page.locator('#toast')).toContainText('Đủ bộ màu mới lên được biệt thự');
      expect(await now()).toEqual([3, 15500]);
      await form.locator('[data-do="nosite"]').click();
      await expect(form).toHaveCount(0);
      expect(await page.evaluate(() => SGUI.state().phase)).toBe('end');
      // không đứng ở đó, hoặc đầu lượt sau chưa tung: không có bảng, không có nút
      for (const [pos, phase] of [
        [5, 'end'],
        [24, 'roll']
      ]) {
        await page.evaluate(
          ([pos, phase]) => {
            const G = JSON.parse(JSON.stringify(SGUI.state()));
            G.P[0].pos = pos;
            G.phase = G.then = phase;
            SGUI.loadSnapshot(G);
          },
          [pos, phase]
        );
        await idle(page);
        await expect(page.locator('#bar [data-do="' + phase + '"]')).toBeVisible();
        await expect(form).toHaveCount(0);
        await expect(bar).toHaveCount(0);
      }
      expect(errors).toEqual([]);
    });

  // J1, J2, J4c, J4d trong docs/SAIGON-JAIL-AND-BUTTONS-UX-PLAN.md
  for (const [w, h, kind, lang] of [
    [1280, 720, 'flat', 'vi'],
    [1366, 768, '3d', 'en']
  ])
    test(
      'Khám Chí Hòa: phiếu ba lựa chọn giữa bàn, Space không tự tung; ' + [w, h, kind, lang].join(' '),
      async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        const errors = await open(page, 'fast&view=' + kind + '&lang=' + lang),
          form = page.locator('#sheet .jail'),
          on = (act) => form.locator('[data-do="' + act + '"]'),
          bar = (act) => page.locator('#bar [data-do="' + act + '"]'),
          me = () => get(page, 'G => [G.phase, G.P[0].jail, G.P[0].free.length, G.P[0].cash, G.P[0].pos]');
        await put(page, (G) => {
          [1, 3].forEach((i) => (G.owner[i] = 0));
          Object.assign(G.P[0], { pos: 10, jail: 1, free: ['c'], cash: 8000 });
          G.decks.c = G.decks.c.filter((x) => SG.CARDS[x].e[0] !== 'free');
          G.phase = 'roll';
        });
        // J1: đủ ba cách, số giấy hiện rõ, thanh dưới không lặp lại nút nào và nằm gọn một hàng
        await expect(form).toBeVisible();
        for (const act of ['usefree', 'payjail', 'roll']) {
          await expect(on(act)).toBeVisible();
          await expect(bar(act)).toHaveCount(0);
        }
        await expect(on('usefree')).toContainText(lang === 'en' ? 'have 1' : 'còn 1');
        await expect(on('usefree')).toHaveClass(/best/);
        const tops = await page.locator('#bar button').evaluateAll((l) => l.map((b) => b.getBoundingClientRect().top));
        expect(tops.length).toBe(3);
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(2);
        // J2: phím cách và Enter không chọn thay bạn
        const was = await me();
        await page.evaluate(() => document.activeElement.blur());
        for (const key of ['Space', 'Enter', 'Space', 'Enter', 'Escape']) await page.keyboard.press(key);
        expect(await me()).toEqual(was);
        await expect(form).toBeVisible();
        // thu gọn để soi bàn, phím cách vẫn không tung; bấm nút dưới thì phiếu mở lại
        await on('nojail').click();
        await expect(form).toHaveCount(0);
        await page.evaluate(() => document.activeElement.blur());
        await page.keyboard.press('Space');
        expect(await me()).toEqual(was);
        await bar('jail').click();
        await expect(form).toBeVisible();
        // mở bảng xây nhà rồi thôi: phiếu ra khám quay lại
        await bar('site').click();
        await expect(form).toHaveCount(0);
        await page.locator('#sheet [data-do="nosite"]').click();
        await expect(form).toBeVisible();
        // J4c: dùng giấy thì ra khám, không mất tiền, nút Tung xúc xắc hiện ra và tung được
        await on('usefree').click();
        await idle(page);
        expect(await me()).toEqual(['roll', 0, 0, 8000, 10]);
        await expect(form).toHaveCount(0);
        await expect(bar('roll')).toHaveClass(/go/);
        await bar('roll').click();
        await expect.poll(() => get(page, 'G => G.P[0].pos')).not.toBe(10);
        // J4d: thiếu tiền phạt thì nút khoá, thế chấp xong thì mở khoá ngay
        await put(page, (G) => {
          G.owner[39] = 0;
          Object.assign(G.P[0], { pos: 10, jail: 2, cash: 200 });
          G.phase = 'roll';
        });
        await expect(on('payjail')).toHaveClass(/off/);
        await expect(on('usefree')).toHaveClass(/off/);
        await on('payjail').click({ force: true });
        await expect(page.locator('#toast')).toContainText(lang === 'en' ? 'fine' : 'Không đủ tiền nộp phạt');
        expect(await me()).toEqual(['roll', 2, 0, 200, 10]);
        await on('assets').click();
        await page.locator('#ov [data-do="mortgage"][data-i="39"]').click();
        await idle(page);
        await page.keyboard.press('Escape');
        await expect(on('payjail')).not.toHaveClass(/off/);
        await expect(on('assets')).toHaveCount(0);
        await on('payjail').click();
        await idle(page);
        expect(await me()).toEqual(['roll', 0, 0, 1700, 10]);
        // lượt cuối: nói rõ trượt thì phải nộp phạt; tung trượt thì đi luôn và mất 500đ
        await put(page, (G) => {
          Object.assign(G.P[0], { pos: 10, jail: 3, cash: 9000 });
          G.phase = 'roll';
          for (let s = 1, a = 1, b = 1; a === b || a + b === 7; s++) {
            const X = { dseed: s };
            a = SG.die(X);
            b = SG.die(X);
            G.dseed = s;
          }
        });
        await expect(form.locator('.last')).toBeVisible();
        await expect(on('roll')).toContainText('500');
        await on('roll').click();
        await idle(page);
        const end = await me();
        expect(end[1]).toBe(0);
        expect(end[3]).toBe(8500);
        expect(end[4]).toBeGreaterThan(12);
        expect(errors).toEqual([]);
      }
    );

  // J6, J8: đang có phiếu bắt buộc thì không có đường đi lướt qua; nút nào cũng nằm trong màn hình, không đè thẻ người chơi
  for (const [w, h, kind] of [
    [1280, 720, '3d'],
    [1366, 768, 'flat']
  ])
    test(
      'Phiếu bắt buộc không lướt qua được, mọi nút đều thấy và bấm được; ' + [w, h, kind].join(' '),
      async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        const errors = await open(page, 'fast&view=' + kind),
          CASES = {
            roll: (G) => (G.phase = 'roll'),
            jail: (G) => {
              Object.assign(G.P[0], { pos: 10, jail: 1, free: ['c'] });
              G.decks.c = G.decks.c.filter((x) => SG.CARDS[x].e[0] !== 'free');
              G.phase = 'roll';
            },
            buy: (G) => {
              G.P[0].pos = 24;
              G.phase = 'buy';
            },
            auction: (G) => {
              G.P[0].pos = 24;
              G.phase = 'auction';
              G.auc = { i: 24, bid: 1200, by: 2, turn: 0, in: [true, true, true, false] };
            },
            bus: (G) => {
              G.phase = 'bus';
              G.dice = [3, 5];
            },
            any: (G) => (G.phase = 'any'),
            fest: (G) => {
              [1, 3, 5, 12, 24].forEach((i) => (G.owner[i] = 0));
              G.phase = 'fest';
            },
            mort: (G) => {
              G.owner[24] = 0;
              G.mort[24] = true;
              G.phase = 'mort';
              G.mq = [{ p: 0, i: 24 }];
            },
            debt: (G) => {
              G.owner[24] = 0;
              G.P[0].cash = 100;
              G.phase = 'debt';
              G.debts = [{ p: 0, to: 1, amt: 900, why: 'rent', i: -1 }];
            },
            end: (G) => (G.phase = 'end'),
            site: (G) => {
              G.owner[24] = 0;
              G.P[0].pos = 24;
              G.phase = 'end';
            }
          };
        const sign = () => get(page, 'G => JSON.stringify([G.phase, G.cur, G.round, G.P, G.owner, G.h, G.fest])');
        for (const k of Object.keys(CASES)) {
          await put(page, CASES[k], true);
          await idle(page);
          const seen = await page.evaluate(() => {
            const cards = [...document.querySelectorAll('.pl')].map((e) => e.getBoundingClientRect()),
              ov = document.querySelector('#ov'),
              all = [...document.querySelectorAll(ov.hidden ? '#sheet button,#bar button' : '#ov button')];
            return {
              bar: ov.hidden ? [...document.querySelectorAll('#bar button')].map((b) => b.dataset.do) : [],
              n: all.length,
              bad: all
                .filter((b) => {
                  const r = b.getBoundingClientRect(),
                    hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2),
                    out = r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight,
                    over =
                      ov.hidden &&
                      cards.some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top);
                  return out || over || !hit || !b.contains(hit);
                })
                .map((b) => b.dataset.do + ':' + b.textContent),
              flash: getComputedStyle(document.querySelector('#bar .go') || document.body, '::after').display
            };
          });
          expect(seen.bad, k + ': nút bị che, lọt ra ngoài hoặc đè thẻ người chơi').toEqual([]);
          if (k !== 'any') expect(seen.n, k).toBeGreaterThan(1);
          if (k !== 'roll') expect(seen.bar, k).not.toContain('roll');
          if (!/^(end|site)$/.test(k)) expect(seen.bar, k).not.toContain('end');
          if (k === 'end') expect(seen.flash, 'Xong lượt mời bấm').not.toBe('none');
          if (k === 'site') expect(seen.flash, 'đang mời xây thì Xong lượt thôi nhấp nháy').toBe('none');
          if (/^(jail|bus|any|fest)$/.test(k)) {
            const was = await sign();
            await page.evaluate(() => document.activeElement.blur());
            await page.keyboard.press('Space');
            await page.keyboard.press('Enter');
            expect(await sign(), k + ': phím cách làm ván đổi').toBe(was);
          }
        }
        expect(errors).toEqual([]);
      }
    );

  for (const kind of ['3d', 'flat'])
    test('Ô Lễ Hội: khai hội, dời hội, trúng hội, bỏ ván giữa chừng; bàn ' + kind, async ({ page }) => {
      const errors = await open(page, 'view=' + kind),
        gate = () =>
          page.evaluate((k) => {
            if (k === 'flat') return document.querySelectorAll('.lt,.ft-aura,.ft-arch').length / 3;
            return +SGUI.view().info().fest.on;
          }, kind);
      await put(page, (G) => {
        [1, 3, 24].forEach((i) => (G.owner[i] = 0));
        G.owner[6] = 1;
        G.phase = 'fest';
        G.then = 'end';
        G.fest = 24;
      });
      expect(await gate()).toBe(1);
      // dời hội từ ô 24 sang ô 3: không lúc nào có hai cổng, xong thì cổng ở ô mới
      await page.evaluate(() => {
        window.__max = 0;
        window.__fly = 0;
        (function look() {
          window.__max = Math.max(window.__max, document.querySelectorAll('.lt').length);
          window.__fly = Math.max(window.__fly, SGUI.animStats().fxCount);
          window.__raf = requestAnimationFrame(look);
        })();
      });
      await page.locator('#sheet [data-do="fest"][data-i="3"]').click();
      await idle(page);
      expect(await get(page, 'G => G.fest')).toBe(3);
      expect(await gate()).toBe(1);
      const r = await page.evaluate(() => (cancelAnimationFrame(window.__raf), [window.__max, window.__fly]));
      expect(r[0]).toBeLessThanOrEqual(1);
      expect(r[1], 'có pháo hoa, hoa mai').toBeGreaterThan(10);
      // máy dừng đúng ô đang mở hội: chữ Lễ Hội ×2! hiện lên trước khi tiền bay đi, tiền thuê gấp đôi
      await put(page, (G) => {
        G.owner[24] = 1;
        G.fest = 24;
        G.P[0].pos = 20;
        G.phase = 'roll';
        for (let s = 1, a = 0, b = 0; a + b !== 4 || a === b; s++) {
          const X = { dseed: s };
          a = SG.die(X);
          b = SG.die(X);
          G.dseed = s;
        }
      });
      const cash = await get(page, 'G => G.P[0].cash');
      await page.locator('#bar [data-do="roll"]').click();
      await expect(page.locator('.fl.fest')).toHaveText('Lễ Hội ×2!', { timeout: 15000 });
      await idle(page);
      const rent = await page.evaluate(() => SG.TILES[24].rent[0]);
      expect(await get(page, 'G => G.P[0].cash')).toBe(cash - 2 * rent);
      if (kind === '3d') {
        const i = await page.evaluate(() => SGUI.view().info());
        expect(i.fest.scale, 'nhún xong thì về đúng cỡ').toEqual([1, 1, 1]);
        expect(i.calls).toBeLessThanOrEqual(48);
      }
      // bỏ ván giữa lúc cổng đang nảy: ván mới không còn cổng, không còn hiệu ứng
      await put(page, (G) => {
        G.owner[3] = 0;
        G.owner[1] = 0;
        G.phase = 'fest';
        G.then = 'end';
      });
      await page.locator('#sheet [data-do="fest"][data-i="3"]').click();
      await page.waitForTimeout(150);
      await page.evaluate(() => SGUI.newGame({ n: 4, seed: 3 }));
      expect(await gate()).toBe(0);
      if (kind === '3d') expect((await page.evaluate(() => SGUI.view().info())).fest.scale).toEqual([1, 1, 1]);
      expect(errors).toEqual([]);
    });

  test('Rút trúng giấy bảo lãnh: lá nhỏ bay về thẻ của bạn; đất nên chuộc thì nút Nhà đất có chấm vàng', async ({
    page
  }) => {
    const errors = await open(page, 'view=flat');
    await put(page, (G) => {
      const free = SG.CARDS.findIndex((c) => c.d === 'c' && c.e[0] === 'free');
      G.decks.c = [free, ...G.decks.c.filter((x) => x !== free)];
      G.P[0].pos = 0;
      G.phase = 'roll';
      for (let s = 1, a = 0, b = 0; a + b !== 7; s++) {
        const X = { dseed: s };
        a = SG.die(X);
        b = SG.die(X);
        G.dseed = s;
      }
    });
    await page.locator('#bar [data-do="roll"]').click();
    await page.locator('#cardv [data-do="cardok"]').click({ timeout: 15000 });
    await expect(page.locator('.dmini.pass')).toBeVisible();
    await expect(page.locator('#toast')).toContainText('Đã cất Giấy bảo lãnh');
    await expect(page.locator('#pl0 .fr')).toHaveText('1');
    await expect(page.locator('.dmini.pass')).toHaveCount(0);
    const tip = page.locator('#bar .tip[data-do="assets"]');
    for (const [mort, n] of [
      [true, 1],
      [false, 0]
    ]) {
      await put(page, '(G) => { G.owner[24] = 0; G.mort[24] = ' + mort + '; G.phase = "roll"; }');
      await expect(page.locator('#bar [data-do="assets"]')).toBeVisible();
      await expect(tip).toHaveCount(n);
    }
    expect(errors).toEqual([]);
  });

  test('Kiểu xây ở màn bắt đầu: Cổ Điển là luật gốc, tự chọn thì giữ cho ván sau', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?fast&view=flat');
    const sw = page
        .locator('.lby')
        .getByText('Xây kiểu Sài Gòn')
        .locator('xpath=ancestor-or-self::*[.//input or @role="switch" or self::label][1]'),
      go = page.locator('.lby-go');
    await go.waitFor();
    const on = () => page.evaluate(() => SGUI.state().rule.spot);
    await go.click();
    await page.waitForFunction(() => SGUI.state());
    expect(await on(), 'nhịp mặc định').toBe(true);
    await page.reload();
    await page.locator('.lby').getByText('Cổ Điển', { exact: true }).click();
    await go.click();
    await page.waitForFunction(() => SGUI.state());
    expect(await on(), 'Cổ Điển').toBe(false);
    await page.reload();
    await sw.first().click();
    await go.click();
    await page.waitForFunction(() => SGUI.state());
    expect(await on(), 'Cổ Điển nhưng tự bật').toBe(true);
    expect(errors).toEqual([]);
  });

  test('Hai xúc xắc là mặc định ở mọi nhịp; thiết lập cũ còn bật ba viên thì bỏ, tự bật thì giữ', async ({ page }) => {
    const errors = await prepare(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('games/saigon/index.html?fast&view=flat');
    const lobby = page.locator('.lby'),
      sw = lobby
        .getByText('Luật Xe Lam')
        .locator('xpath=ancestor-or-self::*[.//input or @role="switch" or self::label][1]')
        .first(),
      go = page.locator('.lby-go'),
      start = async () => {
        await go.click();
        await page.waitForFunction(() => SGUI.state());
        return page.evaluate(() => {
          const G = SGUI.state();
          return [G.mode, G.rule.speed, G.rule.deal, G.P[0].ch];
        });
      };
    await go.waitFor();
    // người chơi cũ: lần trước máy tự lưu "bật ba viên" vì hồi đó là mặc định; nhân vật đã chọn thì vẫn phải nhớ
    await page.evaluate(() => {
      localStorage.setItem('sg-opt', JSON.stringify({ n: '3', mode: 'last', ch: '2', level: 'easy', speed: true }));
    });
    await page.reload();
    const first = await start();
    expect(first).toEqual(['last', false, false, 2]);
    for (const [name, mode, deal] of [
      ['Nhanh', 'fast', true],
      ['Cổ Điển', 'classic', false],
      ['Tới Cùng', 'last', false]
    ]) {
      await page.reload();
      await lobby.getByText(name, { exact: true }).click();
      expect((await start()).slice(0, 3), name).toEqual([mode, false, deal]);
    }
    // tự bật thì ván sau vẫn nhớ; bấm sang Cổ Điển thì về luật gốc
    await page.reload();
    await sw.click();
    expect((await start())[1], 'tự bật').toBe(true);
    await page.reload();
    expect((await start())[1], 'ván sau vẫn nhớ').toBe(true);
    await page.reload();
    await lobby.getByText('Cổ Điển', { exact: true }).click();
    expect((await start())[1], 'sang Cổ Điển').toBe(false);
    expect(errors).toEqual([]);
  });

  test('Bảng ô đất của mình có nút xây; đất người khác thì không', async ({ page }) => {
    const errors = await open(page),
      btn = page.locator('#ov .tile [data-do="build"]'),
      need = page.locator('#ov .tile .need'),
      tap = (i) => page.evaluate((x) => SGUI.view().onPick(x), i);
    await put(page, (G) => {
      G.owner[1] = G.owner[3] = 0;
      G.owner[6] = 0;
      G.owner[8] = 2;
      G.owner[16] = 1;
      G.owner[5] = 0;
    });
    await tap(1);
    await btn.click();
    await idle(page);
    expect(await get(page, 'G => G.h[1]')).toBe(1);
    await page.keyboard.press('Escape');
    // từ ô của mình mở được bảng xây cả bộ
    await tap(3);
    await page.locator('#ov [data-do="site"]').click();
    await expect(page.locator('#ov')).toBeHidden();
    await expect(page.locator('#sheet .site .sp')).toHaveCount(2);
    await page.locator('#sheet [data-do="nosite"]').click();
    await tap(6); // của mình, thiếu ô 8 (máy số 2 giữ) và 9 (còn trống)
    await expect(btn).toHaveCount(0);
    await expect(need).toContainText('1/3');
    for (const i of [8, 9]) await expect(need).toContainText(await page.evaluate((x) => SG.TILES[x].name, i));
    // chỉ ô máy giữ mới có nút gạ đổi; bấm là hộp Giao dịch mở đúng người, đúng ô
    const ask = need.locator('[data-do="trade"]');
    await expect(ask).toHaveCount(1);
    await ask.click();
    const deal = await page.evaluate(() => {
      const on = (s) => [...document.querySelectorAll('#ov ' + s)].map((b) => b.dataset.v || b.dataset.i);
      return { lots: on('.lotc.on'), text: document.querySelector('#ov').textContent };
    });
    expect(deal.lots).toEqual(['8']);
    expect(deal.text).toContain(await page.evaluate(() => SG.nm(SGUI.state(), 2)));
    await page.keyboard.press('Escape');
    for (const i of [16, 9, 5]) {
      await tap(i);
      await expect(page.locator('#ov .tile')).toBeVisible();
      await expect(btn).toHaveCount(0);
      await expect(need).toHaveCount(0);
      await page.keyboard.press('Escape');
    }
    expect(errors).toEqual([]);
  });

  for (const kind of ['flat', '3d'])
    test('Lá Cơ Hội, Xổ Số: nút sáng, bấm đâu cũng đóng, không bấm xuyên xuống bàn; bàn ' + kind, async ({ page }) => {
      const errors = await open(page, 'fast&view=' + kind),
        card = page.locator('#cardv'),
        ok = page.locator('#cardv [data-do="cardok"]');
      for (const how of ['cạnh trái', 'trên lá bài', 'góc dưới', 'Escape', 'nút']) {
        await page.evaluate(() => {
          Common.closeLobby();
          for (let seed = 1; seed < 900; seed++) {
            const G = SG.newGame({ n: 4, seed, mode: 'last', speed: false });
            G.cur = 0;
            G.ev = [];
            const S = JSON.parse(JSON.stringify(G));
            SG.roll(S);
            if (S.ev.some((e) => e.t === 'card') && S.phase === 'end') return SGUI.loadSnapshot(G);
          }
        });
        await page.locator('#bar [data-do="roll"]').click();
        await expect(ok).toBeVisible();
        // viền vàng nhấp nháy quanh nút, giống nút Tung xúc xắc
        expect(await ok.evaluate((e) => getComputedStyle(e, '::after').borderTopWidth)).toBe('4px');
        const s = page.viewportSize();
        if (how === 'cạnh trái') await page.mouse.click(30, s.height / 2);
        else if (how === 'trên lá bài') await page.mouse.click(s.width / 2, s.height / 2 - 60);
        else if (how === 'góc dưới') await page.mouse.click(s.width - 20, s.height - 20);
        else if (how === 'nút') await ok.click();
        else await page.keyboard.press('Escape');
        await expect(card, how).toBeHidden();
        await idle(page);
        await expect(page.locator('#ov'), how).toBeHidden(); // không mở nhầm ô đất nằm phía sau
        expect(await get(page, 'G => [G.cur, G.phase]'), how).toEqual([0, 'end']); // cũng không lỡ tay Xong lượt
      }
      expect(errors).toEqual([]);
    });

  test('Chọn màu: theo nhân vật, tự chọn thì giữ, máy không trùng màu', async ({ page }) => {
    const errors = await open(page),
      on = () => page.locator('.lby [data-g="color"] .on').getAttribute('data-v'),
      pick = (g, v) => page.locator('.lby [data-g="' + g + '"] [data-v="' + v + '"]').click();
    await pick('ch', 4);
    expect(await on()).toBe('4');
    await pick('color', 6);
    await pick('ch', 0);
    expect(await on(), 'đã tự chọn màu thì đổi nhân vật không đổi màu').toBe('6');
    // chọn đúng màu quen của từng nhân vật khác: máy nào trùng thì phải đổi
    for (let c = 0; c < 6; c++) {
      if (c) await open(page);
      await pick('n', 4);
      await pick('ch', 0);
      await pick('color', c);
      await page.locator('.lby-go').click();
      await page.waitForFunction(() => SGUI.state());
      const r = await page.evaluate(() => {
        const G = SGUI.state(),
          show = (e) => getComputedStyle(e).getPropertyValue('--c').trim();
        return {
          want: G.P.map((_, i) => SG.color(G, i)),
          seat: G.P.map((_, i) => show(document.querySelector('#pl' + i + ' .pl'))),
          pick: SG.COLORS.map((x) => x.a)
        };
      });
      expect(r.want[0]).toBe(r.pick[c]);
      expect(new Set(r.want).size, 'bốn người bốn màu').toBe(4);
      expect(r.seat).toEqual(r.want);
    }
    expect(errors).toEqual([]);
  });

  for (const lang of ['vi', 'en'])
    test('Nút đóng không che chữ ở bảng nào trong 40 ô (' + lang + ')', async ({ page }) => {
      const errors = await open(page, 'fast&view=flat&lang=' + lang);
      await put(page, (G) => SG.LOTS.forEach((i, k) => (G.owner[i] = k % 5 ? 0 : 1)));
      const bad = await page.evaluate(() => {
        const out = [];
        for (let i = 0; i < 40; i++) {
          SGUI.view().onPick(i);
          const box = document.querySelector('#ov .md'),
            x = box.querySelector('.px').getBoundingClientRect(),
            w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
          for (let n; (n = w.nextNode());) {
            if (!n.data.trim()) continue;
            const r = document.createRange();
            r.selectNodeContents(n);
            for (const c of r.getClientRects())
              if (c.right > x.left + 2 && c.left < x.right - 2 && c.bottom > x.top + 2 && c.top < x.bottom - 2)
                out.push(i + ': ' + n.data);
          }
          document.querySelector('#ov .px').click();
        }
        return out;
      });
      expect(bad).toEqual([]);
      expect(errors).toEqual([]);
    });

  test('Màn bắt đầu vừa màn hình laptop, không phải cuộn', async ({ page }) => {
    const errors = await open(page);
    for (const [w, h] of [
      [1920, 950],
      [1536, 730],
      [1366, 650],
      [1280, 720],
      [1280, 600]
    ]) {
      await page.setViewportSize({ width: w, height: h });
      const r = await page.evaluate(() => {
        const e = document.querySelector('.lby'),
          b = document.querySelector('.lby-go').getBoundingClientRect();
        return [e.scrollHeight - e.clientHeight, b.bottom <= innerHeight];
      });
      expect(r, w + '×' + h).toEqual([0, true]);
    }
    expect(errors).toEqual([]);
  });

  test('Bốn góc bàn 3D: diễn xong về đúng chỗ, bỏ ván giữa chừng không sót', async ({ page }) => {
    const errors = await open(page, 'view=3d');
    await put(page, () => {});
    await page.waitForTimeout(1200);
    const rest = { corners: [0, 10, 20, 30].map(() => [0, 1, 1, 0]), siren: false },
      now = () =>
        page.evaluate(() => {
          const i = SGUI.view().info();
          return { corners: i.corners, siren: i.siren };
        });
    expect(await now()).toEqual(rest);
    for (const [i, k] of [
      [0, 'go'],
      [10, 'bust'],
      [20, 'pot'],
      [30, 'bust']
    ]) {
      const moved = await page.evaluate(
        ([i, k]) =>
          new Promise((res) => {
            const v = SGUI.view(),
              still = JSON.stringify([0, 1, 1, 0]),
              t0 = performance.now();
            v.cornerAct(i, k);
            (function look() {
              if (JSON.stringify(v.info().corners[i / 10]) !== still) return res(true);
              if (performance.now() - t0 > 2500) return res(false);
              requestAnimationFrame(look);
            })();
          }),
        [i, k]
      );
      expect(moved, 'góc ' + i + ' phải nhúc nhích').toBe(true);
    }
    await expect.poll(now, { timeout: 8000 }).toEqual(rest);
    await page.evaluate(() => {
      SGUI.view().cornerAct(30, 'bust');
      SGUI.view().cornerAct(10, 'bust');
    });
    await page.waitForTimeout(150);
    await page.evaluate(() => SGUI.view().stop());
    expect(await now()).toEqual(rest);
    expect(errors).toEqual([]);
  });

  // hộp hỏi lại: đang mở cái nào, ghi gì
  const box = (page, id) => page.locator('.cf-wrap[data-k="' + id + '"]');

  for (const spot of [false, true])
    test(
      'Bán biệt thự khi ngân hàng thiếu nhà thì hỏi lại; ' + (spot ? 'kiểu Sài Gòn' : 'kiểu gốc'),
      async ({ page }) => {
        const errors = await open(page),
          sell = page.locator('#ov [data-do="sell"][data-i="39"]'),
          state = () => get(page, 'G => [G.h[37], G.h[39], G.bank.house, G.bank.hotel, G.P[0].cash]'),
          set = (house) =>
            put(
              page,
              '(G) => { [37, 39].forEach((i) => { G.owner[i] = 0; G.h[i] = 5; }); G.phase = "roll"; G.P[0].cash = 300; G.bank = { house: ' +
                house +
                ', hotel: 10 }; }',
              spot
            );
        await set(2);
        await page.locator('#bar [data-do="assets"]').click();
        await sell.hover();
        await expect(page.locator('#tip')).toBeVisible();
        await sell.click();
        const ask = box(page, 'sell');
        await expect(ask).toBeVisible();
        await expect(page.locator('#tip')).toBeHidden();
        await expect(ask).toContainText('Ngân hàng còn 2 nhà');
        await expect(ask).toContainText(spot ? 'Đường Tự Do 2 nhà' : 'Thương Xá Tax 1 nhà, Đường Tự Do 1 nhà');
        await expect(ask.locator('[data-yes]')).toHaveText(spot ? 'Bán, thu 3.000đ' : 'Bán, thu 8.000đ');
        // đổi ý, bằng nút, bằng Esc, bằng phím cách: không mất gì, bảng Nhà đất vẫn mở
        for (const no of [
          () => ask.locator('[data-no]').click(),
          () => page.keyboard.press('Escape'),
          () => page.keyboard.press('Space')
        ]) {
          if (!(await ask.count())) await sell.click();
          await no();
          await expect(ask).toHaveCount(0);
          expect(await state()).toEqual([5, 5, 2, 10, 300]);
          await expect(sell).toBeVisible();
        }
        await sell.click();
        await ask.locator('[data-yes]').click();
        await idle(page);
        expect(await state()).toEqual(spot ? [5, 2, 0, 11, 3300] : [1, 1, 0, 12, 8300]);
        // kho đủ 4 nhà: mỗi lần chỉ xuống một nấc nên bán luôn, khỏi hỏi
        await set(4);
        await page.locator('#bar [data-do="assets"]').click();
        await sell.click();
        await expect.poll(state).toEqual([5, 4, 0, 11, 1300]);
        await expect(page.locator('.cf-wrap')).toHaveCount(0);
        expect(errors).toEqual([]);
      }
    );

  test('Bỏ qua ô mua là đủ bộ: chỉ hỏi lại khi đang đủ tiền', async ({ page }) => {
    const errors = await open(page),
      skip = page.locator('#sheet [data-do="decline"]'),
      phase = () => get(page, 'G => G.phase'),
      set = (mate, cash, noAuc) =>
        put(
          page,
          '(G) => { G.owner[37] = ' +
            mate +
            '; G.P[0].pos = 39; G.P[0].cash = ' +
            cash +
            '; G.rule.noAuc = ' +
            noAuc +
            '; G.phase = "buy"; }'
        );
    for (const noAuc of [false, true]) {
      await set(0, 4000, noAuc);
      await skip.click();
      const ask = box(page, 'skip');
      await expect(ask).toContainText('Không mua Đường Tự Do?');
      await expect(ask.locator('[data-yes]')).toHaveText(noAuc ? 'Bỏ qua' : 'Đưa ra đấu giá');
      await ask.locator('[data-no]').click();
      expect(await phase()).toBe('buy');
      await expect(page.locator('#sheet [data-do="buy"]')).toBeVisible();
      await page.waitForTimeout(500); // qua khoảng chặn bấm đúp
      await skip.click();
      await ask.locator('[data-yes]').click();
      await expect.poll(phase).toBe(noAuc ? 'end' : 'auction');
    }
    // thiếu tiền, hoặc mua cũng chưa đủ bộ: không hỏi
    for (const [mate, cash] of [
      [0, 3990],
      [1, 9000],
      [-1, 9000]
    ]) {
      await set(mate, cash, true);
      await skip.click();
      await expect.poll(phase).toBe('end');
      await expect(page.locator('.cf-wrap')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test('Cài đặt có Ván mới và Đổi thiết lập, hỏi lại khi ván đang chơi', async ({ page }) => {
    const errors = await open(page),
      seed = () => get(page, 'G => [G.seed, G.P[0].ch, G.log.length].join()'),
      menu = async (k) => {
        await page.locator('#bSet').click();
        await page.locator('#cam [data-do="' + k + '"]').click();
        await expect(page.locator('#cam')).toBeHidden();
      };
    for (const spot of [true, false]) {
      await put(page, (G) => (G.phase = 'roll'), spot);
      await page.locator('#bSet').click();
      await expect(page.locator('#cam p')).toHaveText(
        (spot ? 'Xây kiểu Sài Gòn' : 'Xây kiểu gốc') + ' · Lễ Hội · Đấu giá'
      );
      await page.keyboard.press('Escape');
    }
    const was = await seed();
    for (const k of ['again', 'setup']) {
      await menu(k);
      await expect(box(page, k)).toContainText('Bỏ ván đang chơi?');
      await box(page, k).locator('[data-no]').click();
      expect(await seed()).toBe(was);
      await expect(page.locator('#bar [data-do="roll"]')).toBeVisible();
    }
    await menu('again');
    await box(page, 'again').locator('[data-yes]').click();
    await expect.poll(seed).not.toBe(was);
    expect(await get(page, 'G => G.round')).toBe(1);
    await menu('setup');
    await box(page, 'setup').locator('[data-yes]').click();
    await expect(page.locator('.lby-go')).toBeVisible();
    await expect(page.locator('.cf-wrap')).toHaveCount(0);
    // ván đã xong thì không còn gì để mất: khỏi hỏi
    await put(page, (G) => {
      G.P.forEach((X, p) => (X.out = p > 0));
      G.phase = 'over';
      G.result = {
        reason: 'last_survivor',
        winners: [0],
        rank: G.P.map((X, p) => ({ p, no: p + 1, out: p > 0, worth: 0 }))
      };
    });
    await page.locator('#ov .end [data-act="close"]').click();
    await menu('setup');
    await expect(page.locator('.lby-go')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Phiếu tiền thuê: từ 2.000đ hoặc ô đang mở hội; ghi ai trả ai, ô nào, vì sao, rồi tự tắt', async ({ page }) => {
    test.setTimeout(120000);
    const errors = await open(page, 'view=flat');
    await page.evaluate(() => {
      window.bills = [];
      new MutationObserver((L) =>
        L.forEach((m) =>
          m.addedNodes.forEach((e) => {
            if (e.classList && e.classList.contains('bill'))
              window.bills.push([
                e.innerText.replace(/\s+/g, ' ').trim(),
                getComputedStyle(e).pointerEvents,
                innerWidth
              ]);
          })
        )
      ).observe(document.querySelector('#table'), { childList: true });
    });
    // người p đứng cách ô i đúng 7 bước và sẽ tung ra 7
    const walk = async (p, i, owner, h, fest) => {
      await page.evaluate(() => (window.bills.length = 0));
      await put(
        page,
        '(G) => { G.P.forEach((X) => (X.cash = 90000)); G.owner[' +
          i +
          '] = ' +
          owner +
          '; G.h[' +
          i +
          '] = ' +
          h +
          '; G.fest = ' +
          fest +
          '; G.cur = ' +
          p +
          '; G.P[' +
          p +
          '].pos = ' +
          (i - 7) +
          '; G.phase = "roll"; for (let s = 1, a = 0, b = 0; a + b !== 7; s++) { const X = { dseed: s }; a = SG.die(X); b = SG.die(X); G.dseed = s; } }',
        true
      );
      if (!p) await page.locator('#bar [data-do="roll"]').click();
      await page.waitForFunction(
        (i) => SGUI.state().P[SGUI.state().cur].pos === i && !!SGUI.state().log.some((l) => /trả .*đ cho/.test(l.msg)),
        i,
        { timeout: 20000 }
      );
      await page.waitForFunction(() => SGUI.state().phase === 'end' || SGUI.state().phase === 'roll', null, {
        timeout: 20000
      });
      if (!p) await idle(page);
      // máy chỉ bấm Hết lượt sau khi diễn xong cảnh trả tiền
      else await page.waitForFunction((p) => SGUI.state().cur !== p, p, { timeout: 25000 });
      return page.evaluate(() => window.bills.map((b) => b[0]));
    };
    // bạn trả: biệt thự đang mở hội
    expect(await walk(0, 39, 1, 5, 39)).toEqual([
      expect.stringMatching(/^Đường Tự Do Biệt thự · Lễ Hội ×2 −40\.000đ$/)
    ]);
    expect(await page.evaluate(() => window.bills[0][1])).toBe('none');
    await expect(page.locator('.bill')).toHaveCount(0, { timeout: 4000 });
    // máy trả bạn
    expect(await walk(1, 39, 0, 1, -1)).toEqual([expect.stringMatching(/^Đường Tự Do 1 nhà \+2\.000đ$/)]);
    // máy trả máy: không dấu cộng trừ
    expect(await walk(1, 39, 2, 5, -1)).toEqual([expect.stringMatching(/^Đường Tự Do Biệt thự 20\.000đ$/)]);
    // dưới 2.000đ thì không hiện, trừ khi ô đang mở hội
    expect(await walk(0, 37, 1, 1, -1)).toEqual([]);
    expect(await walk(0, 37, 1, 0, 37)).toEqual([expect.stringMatching(/^Thương Xá Tax Lễ Hội ×2 −700đ$/)]);
    expect(errors).toEqual([]);
  });

  test('Bảng kết quả có ba tem danh hiệu, tem nào chưa có thì bỏ', async ({ page }) => {
    const errors = await open(page),
      over = (tally) =>
        put(
          page,
          '(G) => { G.tally = ' +
            JSON.stringify(tally) +
            '; G.P.forEach((X, p) => (X.out = p > 0)); G.phase = "over"; G.result = { reason: "last_survivor", winners: [0], rank: G.P.map((X, p) => ({ p, no: p + 1, out: p > 0, worth: 0 })) }; }'
        ),
      fun = page.locator('#ov .fun p');
    for (const [w, h] of [
      [1280, 720],
      [1024, 640]
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await over({ got: [12400, 8600, 12400, 0], lot: { 5: 2100, 39: 16000 }, jail: [0, 4, 0, 1] });
      await expect(fun).toHaveCount(3);
      await expect(fun.nth(0)).toContainText('12.400đ');
      await expect(fun.nth(1)).toContainText('Đường Tự Do');
      await expect(fun.nth(2)).toContainText('4 lần');
      // cả bảng nằm gọn trong màn hình, chữ trên tem không bị cắt
      expect(
        await page.evaluate(() => {
          const e = document.querySelector('#ov .end');
          return [
            e.scrollHeight - e.clientHeight,
            [...e.querySelectorAll('.fun b')].filter((b) => b.scrollWidth > b.parentNode.clientWidth - 16).length
          ];
        })
      ).toEqual([0, 0]);
    }
    await over({ got: [0, 0, 0, 0], lot: {}, jail: [0, 0, 1, 0] });
    await expect(fun).toHaveCount(1);
    await over({ got: [0, 0, 0, 0], lot: {}, jail: [0, 0, 0, 0] });
    await expect(page.locator('#ov .end')).toBeVisible();
    await expect(fun).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
