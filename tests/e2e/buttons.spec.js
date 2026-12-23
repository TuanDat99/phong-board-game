// Kiểm tra chống lỗi nút khi người chơi bấm nhầm, bấm đúp, bấm sai thứ tự, bấm nút bị khoá, bấm nền hộp thoại hoặc hủy giữa chừng.
const { test, expect } = require('@playwright/test');
const { prepare, youFirst } = require('./helpers');

test('Thư Tình Hoàng Cung (nút 2 người): bấm sai thứ tự, bấm đúp bộ bài, phóng to lá, nút header và hủy Thoát', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/loveletter/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await youFirst(page);
  await page.locator('.lby-go').click();
  await page.waitForFunction(() => !LLUI.busy() && LLUI.state() && LLUI.state().cur === 0, null, { timeout: 15000 });

  // Ép trạng thái đầu lượt chưa rút bài, có sẵn 3 lá bỏ ngửa để thử bấm phóng to
  await page.evaluate(() => {
    const S = LLUI.state();
    S.phase = 'play'; S.cur = 0; S.drawn = false; S.out = [false, false]; S.protect = [false, false];
    S.hands = [[2], [3]]; S.deck = [4, 1, 1, 6]; S.faceUp = [1, 2, 5];
    LLUI.redraw();
  });

  // 1. Bấm nhầm lá trên tay TRƯỚC khi rút -> không chọn được, hiện toast nhắc rút bài
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('.hc.sel')).toHaveCount(0);
  await expect(page.locator('#toast')).toHaveClass(/on/);

  // 2. Bấm liên tiếp 2 lần vào bộ bài -> chỉ rút đúng 1 lá (tay còn đúng 2 lá, không thành 3)
  await page.locator('#deck').click();
  await page.locator('#deck').click();
  expect(await page.evaluate(() => LLUI.state().hands[0].length)).toBe(2);

  // 3. Bấm chọn lá 0 rồi bấm lại chính nó để bỏ chọn, sau đó chọn lá 1
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('.hc[data-i="0"]')).toHaveClass(/sel/);
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('.hc.sel')).toHaveCount(0);
  await page.locator('.hc[data-i="1"]').click();
  await expect(page.locator('.hc[data-i="1"]')).toHaveClass(/sel/);

  // 4. Đang chọn lá mà bấm phóng to 1 lá bỏ ngửa -> mở rồi tự đóng ở ?fast mà không làm mất lá đang chọn
  await page.locator('#mid .zoomable[data-v]').first().click();
  await expect(page.locator('#ov')).toBeHidden({ timeout: 3000 });
  await expect(page.locator('.hc[data-i="1"]')).toHaveClass(/sel/);

  // 5. Bấm các nút điều khiển trên thanh đầu giữa lượt & phím ArrowLeft ở trang 1 hướng dẫn không lỗi
  for (const id of ['#bSnd', '#bMus', '#bNote']) {
    const btn = page.locator(id);
    const before = await btn.getAttribute('aria-pressed');
    await btn.click();
    expect(await btn.getAttribute('aria-pressed')).not.toBe(before);
    await btn.click();
    expect(await btn.getAttribute('aria-pressed')).toBe(before);
  }
  await page.locator('#bGuide').click();
  await expect(page.locator('.gd-wrap')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.gd-count')).toContainText('1 /');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gd-wrap')).toHaveCount(0);

  // 6. Bấm Thoát rồi bấm nền tối ngoài hộp thoại -> đóng hộp thoại và giữ nguyên lượt
  await page.locator('#bQuit').click();
  await expect(page.locator('.cf-wrap')).toBeVisible();
  await page.locator('.cf-wrap').click({ position: { x: 8, y: 8 } });
  await expect(page.locator('.cf-wrap')).toHaveCount(0);
  expect(await page.evaluate(() => !LLUI.busy() && LLUI.state().cur === 0 && LLUI.state().drawn)).toBe(true);

  expect(errors).toEqual([]);
});

test('Thư Tình Hoàng Cung (nút 3 người & hộp thoại): đổi mục tiêu, mọi đối thủ có khiên, bấm đúp nút đánh, bấm nền hộp thoại bắt buộc', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/loveletter/index.html?fast');

  // 1. Trong Lobby: đổi lựa chọn số người, mở Hướng dẫn từ Lobby rồi đóng bằng Escape -> Lobby vẫn còn nguyên
  await page.locator('.lby [data-g="n"] [data-v="4"]').click();
  await page.locator('.lby [data-g="n"] [data-v="3"]').click();
  await page.locator('.lby [data-guide]').click();
  await expect(page.locator('.gd-wrap')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.gd-wrap')).toHaveCount(0);
  await expect(page.locator('.lby')).toBeVisible();
  await youFirst(page);
  await page.locator('.lby-go').click();
  await page.waitForFunction(() => !LLUI.busy() && LLUI.state() && LLUI.state().n === 3, null, { timeout: 15000 });

  // 2. Chọn Cận vệ ở ván 3 người: chưa chọn mục tiêu -> chưa có nút đoán; chọn Máy 1 -> đổi sang Máy 2 -> bấm ghế Máy 1 -> chuyển sang Hoàng tử reset mục tiêu
  await page.evaluate(() => {
    const S = LLUI.state();
    S.phase = 'play'; S.cur = 0; S.drawn = true; S.out = [false, false, false]; S.protect = [false, false, false];
    S.hands = [[1, 5], [3], [4]]; S.deck = [1, 1, 2, 3];
    LLUI.redraw();
  });
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('#bar [data-t]')).toHaveCount(2);
  await expect(page.locator('#bar [data-pl]')).toHaveCount(0);
  await page.locator('#bar [data-t="1"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(7);
  await page.locator('#bar [data-t="2"]').click();
  await expect(page.locator('#bar [data-t="2"]')).toHaveClass(/on/);
  await page.locator('.pick[data-seat="1"]').click();
  await expect(page.locator('#bar [data-t="1"]')).toHaveClass(/on/);
  await page.locator('.hc[data-i="1"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(3); // Máy 1, Máy 2 và Tự bỏ bài

  // 3. Cả 2 đối thủ đều đang được Cô hầu bảo vệ -> Cận vệ hiện nút không tác dụng, Hoàng tử vẫn có nút tự bỏ bài (không kẹt)
  await page.evaluate(() => {
    const S = LLUI.state();
    S.protect = [false, true, true];
    LLUI.redraw();
  });
  await page.locator('.hc[data-i="0"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(1);
  await page.locator('.hc[data-i="1"]').click();
  await expect(page.locator('#bar [data-pl]')).toHaveCount(1);

  // 4. Bấm đúp nhanh nút đánh [data-pl] -> chỉ đánh đúng 1 lá (không gửi 2 lần)
  await page.evaluate(() => {
    const S = LLUI.state();
    S.phase = 'play'; S.cur = 0; S.drawn = true; S.protect = [false, false, false];
    S.hands = [[4, 2], [4], [4]]; S.discards = [[], [], []]; S.deck = [4, 4, 4, 4];
    LLUI.redraw();
  });
  await page.locator('.hc[data-i="0"]').click();
  const playBtn = page.locator('#bar [data-pl]');
  await expect(playBtn).toHaveCount(1);
  await playBtn.dblclick();
  await page.waitForFunction(() => !LLUI.busy() && LLUI.state().cur === 0 && document.querySelector('#ov').hidden, null, { timeout: 15000 });
  expect(await page.evaluate(() => LLUI.state().discards[0].length)).toBe(1);

  // 5. Hộp thoại kết quả (hold:true, keep:true): bấm ra nền tối không được đóng nhầm, chỉ bấm nút mới đóng
  await page.evaluate(() => {
    const S = LLUI.state();
    S.phase = 'gameEnd'; S.winner = 0; S.winners = [0]; S.tokens = [5, 1, 0];
    S.result = { winners: [0], reason: 'out', hands: [[6], [], []] };
    Common.setPlaying(false);
    LLUI.redraw();
  });
  await page.locator('#bResult').click();
  await expect(page.locator('#ov [data-act="close"]')).toBeVisible({ timeout: 5000 });
  await page.locator('#ov').click({ position: { x: 6, y: 6 } });
  await expect(page.locator('#ov [data-act="close"]')).toBeVisible();
  await page.locator('#ov [data-act="close"]').click();
  await expect(page.locator('#ov')).toBeHidden();

  expect(errors).toEqual([]);
});

test('Phố Geisha (nút): bấm sai pha, đổi hành động giữa chừng, thiếu/thừa lá, bấm đúp Xác nhận và bấm nhầm lúc chọn quà', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html?fast');
  await page.locator('.lby-go').click();
  await page.waitForFunction(() => !HKUI.busy() && HKUI.state() && HKUI.state().cur === 0, null, { timeout: 15000 });

  // Ép trạng thái đầu lượt chưa rút (step='draw')
  await page.evaluate(() => {
    const S = HKUI.state();
    S.phase = 'play'; S.cur = 0; S.step = 'draw'; S.pend = null;
    S.hands[0] = [0, 1, 2, 3, 4, 5]; S.deck = [6, 0, 1, 2];
    S.used[0] = [true, false, false, false]; // Bí mật đã dùng
    HKUI.redraw();
  });

  // 1. Khi chưa rút bài: mọi lá trên tay phải bị khoá (disabled)
  await expect(page.locator('.hc').first()).toBeDisabled();

  // 2. Bấm bộ bài 2 lần liên tiếp -> chỉ rút đúng 1 lá (6 -> 7 lá), lần 2 báo toast nhắc đã rút
  await page.locator('#deck').click();
  await page.waitForFunction(() => !HKUI.busy() && HKUI.state().step === 'act', null, { timeout: 15000 });
  await page.locator('#deck').click();
  expect(await page.evaluate(() => HKUI.state().hands[0].length)).toBe(7);
  await expect(page.locator('#toast')).toHaveClass(/on/);

  // 3. Hành động Bí mật (a=0) đã dùng phải disabled; ép click cũng không mở được chế độ chọn lá
  await expect(page.locator('#bar [data-a="0"]')).toBeDisabled();
  await page.locator('#bar [data-a="0"]').click({ force: true });
  await expect(page.locator('#bar [data-do="ok"]')).toHaveCount(0);

  // 4. Chọn Tặng quà (a=2, cần 3 lá): chọn thiếu (2 lá) -> ok disabled; chọn đủ -> bật; chọn thừa lá thứ 4 -> bị chặn & toast
  await page.locator('#bar [data-a="2"]').click();
  await page.locator('.hc[data-i="0"]').click();
  await page.locator('.hc[data-i="1"]').click();
  await expect(page.locator('#bar [data-do="ok"]')).toBeDisabled();
  await page.locator('.hc[data-i="2"]').click();
  await expect(page.locator('#bar [data-do="ok"]')).toBeEnabled();
  await page.locator('.hc[data-i="3"]').click();
  await expect(page.locator('.hc.pick')).toHaveCount(3);
  await expect(page.locator('#toast')).toHaveClass(/on/);

  // 5. Đang chọn dở Tặng quà mà bấm thẳng sang Thi đấu (a=3) -> tự xoá lá chọn cũ; chọn 4 lá hiện nút đổi cặp, bỏ chọn 1 lá ẩn nút đổi cặp & khoá ok
  await page.locator('#bar [data-a="3"]').click();
  await expect(page.locator('.hc.pick')).toHaveCount(0);
  for (let i = 0; i < 4; i++) await page.locator('.hc[data-i="' + i + '"]').click();
  await expect(page.locator('#bar [data-do="pair"]')).toBeVisible();
  await expect(page.locator('#bar [data-do="ok"]')).toBeEnabled();
  await page.locator('.hc[data-i="2"]').click();
  await expect(page.locator('.hc.pick')).toHaveCount(3);
  await expect(page.locator('#bar [data-do="pair"]')).toHaveCount(0);
  await expect(page.locator('#bar [data-do="ok"]')).toBeDisabled();

  // 6. Bấm Chọn lại (clear), Hủy (cancel), bấm 2 lần cùng nút hành động thì bật rồi tắt
  await page.locator('#bar [data-do="clear"]').click();
  await expect(page.locator('.hc.pick')).toHaveCount(0);
  await page.locator('#bar [data-do="cancel"]').click();
  await expect(page.locator('#bar [data-do="ok"]')).toHaveCount(0);
  await page.locator('#bar [data-a="1"]').click();
  await expect(page.locator('#bar [data-a="1"]')).toHaveClass(/on/);
  await page.locator('#bar [data-a="1"]').click();
  await expect(page.locator('#bar [data-do="ok"]')).toHaveCount(0);

  // 7. Bấm vào chân dung Geisha mở xem chi tiết -> không làm hỏng trạng thái; bấm đúp Xác nhận Đổi chác không bị gửi 2 lần
  await page.locator('.gcard').first().click();
  await expect(page.locator('#ov')).toBeHidden({ timeout: 3000 });
  await page.locator('#bar [data-a="1"]').click();
  await page.locator('.hc[data-i="0"]').click();
  await page.locator('.hc[data-i="1"]').click();
  await page.locator('#bar [data-do="ok"]').dblclick();
  await page.waitForFunction(() => !HKUI.busy(), null, { timeout: 15000 });
  expect(await page.evaluate(() => HKUI.state().trade[0].length)).toBe(2);

  // 8. Lúc đang phải chọn quà từ Máy (Tặng quà & Thi đấu): bấm nhầm #deck hoặc lá tay bị khoá không hỏng, chọn quà vẫn chạy mượt
  await page.evaluate(() => {
    const S = HKUI.state();
    S.phase = 'play'; S.cur = 1; S.step = 'respond';
    S.pend = { kind: 'comp', by: 1, groups: [[0, 1], [5, 6]] };
    HKUI.redraw();
  });
  await page.locator('#deck').click();
  await expect(page.locator('.hc').first()).toBeDisabled();
  await expect(page.locator('[data-ch]')).toHaveCount(2);
  await page.locator('[data-ch="1"]').click();
  await page.waitForFunction(() => !HKUI.busy(), null, { timeout: 15000 });

  // 9. Bấm Thoát rồi bấm nền tối ngoài hộp xác nhận -> vẫn ở nguyên ván
  await page.locator('#bQuit').click();
  await expect(page.locator('.cf-wrap')).toBeVisible();
  await page.locator('.cf-wrap').click({ position: { x: 8, y: 8 } });
  await expect(page.locator('.cf-wrap')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('Tàu Xuyên Âu (nút cơ bản): thiếu vé setup, bấm tuyến/ga sai, hủy bảng trả bài/nhà ga, đang rút lá 2 & nút 3D', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await page.locator('.lby-go').click();

  // 1. Setup chọn vé: 0 vé hoặc 1 vé -> #keep phải disabled; chọn 2 -> bật; bỏ chọn 1 -> quay lại disabled
  await expect(page.locator('#keep')).toBeDisabled();
  await page.locator('#sheet [data-k]').nth(0).click();
  await expect(page.locator('#keep')).toBeDisabled();
  await page.locator('#sheet [data-k]').nth(1).click();
  await expect(page.locator('#keep')).toBeEnabled();
  await page.locator('#sheet [data-k]').nth(1).click();
  await expect(page.locator('#keep')).toBeDisabled();
  await page.locator('#sheet [data-k]').nth(1).click();
  await page.locator('#keep').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // 2. Bấm sai vào tuyến đã có chủ, tuyến đôi bị khoá (ván 2 người), tuyến thiếu bài, thành phố đã có ga, thiếu bài đặt ga
  const badChecks = await page.evaluate(() => {
    const S = TTRUI.state();
    Object.keys(S.P[0].hand).forEach((c) => { S.P[0].hand[c] = 0; });
    const dbl = TTR.ROUTES.find((r) => r.twin >= 0);
    const open = TTR.ROUTES.find((r) => r.twin < 0 && r.id !== dbl.id && S.owner[r.id] === -1);
    S.owner[dbl.id] = 1;
    S.station['par'] = 1;
    const results = [];
    for (const [label, fn] of [
      ['taken', () => TTRUI.route(dbl.id)],
      ['blocked', () => TTRUI.route(dbl.twin)],
      ['unaffordable', () => TTRUI.route(open.id)],
      ['hasStation', () => TTRUI.city('par')],
      ['noCardsStation', () => TTRUI.city('lon')]
    ]) {
      fn();
      results.push({ label, sheetHidden: document.querySelector('#sheet').hidden, toastOn: document.querySelector('#toast').classList.contains('on') });
    }
    return results;
  });
  for (const r of badChecks) {
    expect(r.sheetHidden, 'Không được mở sheet khi ' + r.label).toBe(true);
    expect(r.toastOn, 'Phải báo toast khi ' + r.label).toBe(true);
  }

  // 3. Mở bảng trả bài tuyến (có nút "Dùng nhiều Đầu máy hơn") rồi bấm ✕ hủy -> không xây tuyến, không mất lượt; tương tự với đặt nhà ga
  const openedRouteId = await page.evaluate(() => {
    const S = TTRUI.state();
    S.P[0].hand.red = 6; S.P[0].hand.loco = 2;
    const r = TTR.ROUTES.find((x) => !x.tunnel && x.len >= 2 && (x.color === 'red' || x.color === 'gray') && S.owner[x.id] === -1 && !TTR.G.isBlocked(S, x.id, 0));
    TTRUI.route(r.id);
    return r.id;
  });
  await expect(page.locator('#sheet')).toBeVisible();
  const moreBtn = page.locator('#sheet [data-more="1"]');
  if (await moreBtn.count()) {
    await moreBtn.click(); await expect(page.locator('#sheet .pay.alt').first()).toBeVisible();
    await moreBtn.click(); await expect(page.locator('#sheet .pay.alt').first()).toBeHidden();
  }
  await page.locator('#sheet .x').click();
  await expect(page.locator('#sheet')).toBeHidden();
  expect(await page.evaluate((id) => TTRUI.state().owner[id], openedRouteId)).toBe(-1);

  await page.evaluate(() => { TTRUI.city('lon'); });
  await expect(page.locator('#sheet .pay')).not.toHaveCount(0);
  await page.locator('#sheet .x').click();
  await expect(page.locator('#sheet')).toBeHidden();
  expect(await page.evaluate(() => TTRUI.state().station['lon'])).toBeUndefined();

  // 4. Đang rút lá thứ 2 (sub=1): Đầu máy ngửa và chồng vé đích phải disabled; bấm tuyến trên bản đồ bị chặn
  await page.evaluate(() => {
    const S = TTRUI.state();
    S.faceUp = ['loco', 'red', 'blue', 'green', 'black'];
    S.P[0].hand.pink = 1;
  });
  await page.locator('#deck').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().sub === 1, null, { timeout: 15000 });
  await expect(page.locator('#tdeck')).toBeDisabled();
  const locoSlots = await page.evaluate(() => TTRUI.state().faceUp.map((c, i) => (c === 'loco' ? i : -1)).filter((i) => i >= 0));
  for (const idx of locoSlots) await expect(page.locator('#market .fu[data-i="' + idx + '"]')).toBeDisabled();
  const blockedWhileDrawing = await page.evaluate(() => {
    const r = TTR.ROUTES.find((x) => TTRUI.state().owner[x.id] === -1 && x.twin < 0);
    TTRUI.route(r.id);
    return document.querySelector('#sheet').hidden;
  });
  expect(blockedWhileDrawing).toBe(true);
  await page.locator('#deck').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // 5. Bấm lá bài màu trên tay không đủ xây tuyến -> bật chọn + hiện toast, bấm lại bỏ chọn
  await page.evaluate(() => {
    const S = TTRUI.state();
    Object.keys(S.P[0].hand).forEach((c) => { S.P[0].hand[c] = 0; });
    S.P[0].hand.pink = 1;
  });
  await page.locator('#deck').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().sub === 1, null, { timeout: 15000 });
  const pinkBtn = page.locator('#hand .hg[data-c="pink"]');
  if (await pinkBtn.count()) {
    await pinkBtn.click();
    await expect(pinkBtn).toHaveClass(/on/);
    await pinkBtn.click();
    await expect(pinkBtn).not.toHaveClass(/on/);
  }
  await page.locator('#deck').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // 6. Bấm nhanh nút 3D, Âm thanh, Nhạc, Hướng dẫn & hủy Thoát
  const b3d = page.locator('#b3d');
  const d3Before = await b3d.getAttribute('aria-pressed');
  await b3d.click();
  expect(await b3d.getAttribute('aria-pressed')).not.toBe(d3Before);
  await b3d.click();
  expect(await b3d.getAttribute('aria-pressed')).toBe(d3Before);
  for (const id of ['#bSnd', '#bMus']) {
    const b = page.locator(id);
    const p = await b.getAttribute('aria-pressed');
    await b.click();
    expect(await b.getAttribute('aria-pressed')).not.toBe(p);
  }
  await page.locator('#bGuide').click();
  await expect(page.locator('.gd-wrap')).toBeVisible();
  await page.locator('.gd-x').click();
  await expect(page.locator('.gd-wrap')).toHaveCount(0);
  await page.locator('#bQuit').click();
  await expect(page.locator('.cf-wrap')).toBeVisible();
  await page.locator('.cf-wrap [data-no]').click();
  await expect(page.locator('.cf-wrap')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('Tàu Xuyên Âu (hộp thoại bắt buộc): rút vé giữa ván và đường hầm trả thêm không bị tắt nhầm khi bấm bản đồ', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast');
  await page.locator('.lby [data-g="n"] [data-v="2"]').click();
  await page.locator('.lby-go').click();
  await page.locator('#sheet [data-k]').nth(0).click();
  await page.locator('#sheet [data-k]').nth(1).click();
  await page.locator('#keep').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // 1. Rút vé giữa ván (min=1): nút chợ phải disabled; bấm tuyến/thành phố trên bản đồ không được tắt hoặc ghi đè bảng chọn vé
  await page.locator('#tdeck').click();
  await expect(page.locator('#sheet #keep')).toBeDisabled();
  await expect(page.locator('#deck')).toBeDisabled();
  await expect(page.locator('#tdeck')).toBeDisabled();
  const stillTicketSheet = await page.evaluate(() => {
    const r = TTR.ROUTES.find((x) => TTRUI.state().owner[x.id] === -1 && x.twin < 0);
    TTRUI.route(r.id);
    TTRUI.city('par');
    return !document.querySelector('#sheet').hidden && !!document.querySelector('#sheet #keep');
  });
  expect(stillTicketSheet).toBe(true);
  await page.locator('#sheet [data-k]').nth(0).click();
  await expect(page.locator('#keep')).toBeEnabled();
  await page.locator('#sheet [data-k]').nth(0).click();
  await expect(page.locator('#keep')).toBeDisabled();
  await page.locator('#sheet [data-k]').nth(0).click();
  await page.locator('#keep').click();
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().cur === 0, null, { timeout: 15000 });

  // 2. Đường hầm gặp phụ phí (phase='tunnel'): bấm tuyến/thành phố không tắt bảng đường hầm; bấm "Bỏ, giữ bài" trả bài và chuyển lượt sạch
  const tunnelId = await page.evaluate(() => {
    const S = TTRUI.state();
    const r = TTR.ROUTES.find((x) => x.tunnel && S.owner[x.id] === -1 && !TTR.G.isBlocked(S, x.id, 0));
    const col = r.color === 'gray' ? 'red' : r.color;
    S.P[0].hand[col] = Math.max(S.P[0].hand[col], r.len + 2);
    // Đẩy 3 Đầu máy lên đỉnh chồng rút để chắc chắn kích hoạt phụ phí +3
    S.deck.push('loco', 'loco', 'loco');
    TTRUI.route(r.id);
    return r.id;
  });
  await expect(page.locator('#sheet .pay')).not.toHaveCount(0);
  await page.locator('#sheet .pay').first().click();
  await page.locator('#payGo').click();
  await expect(page.locator('#sheet [data-pay="0"]')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('#deck')).toBeDisabled();
  const stillTunnelSheet = await page.evaluate(() => {
    const r = TTR.ROUTES.find((x) => !x.tunnel && TTRUI.state().owner[x.id] === -1 && x.twin < 0);
    TTRUI.route(r.id);
    TTRUI.city('lon');
    return !document.querySelector('#sheet').hidden && !!document.querySelector('#sheet [data-pay="0"]');
  });
  expect(stillTunnelSheet).toBe(true);
  await page.locator('#sheet [data-pay="0"]').click();
  // lỡ tay thì quay lại được; bấm xác nhận mới mất lượt
  if (await page.locator('#giveUp').count()) {
    await page.locator('#sheet [data-stay]').click(); await expect(page.locator('#payGo')).toBeVisible();
    await page.locator('#sheet [data-pay="0"]').click(); await page.locator('#sheet [data-give]').click();
  }
  await page.waitForFunction(() => !TTRUI.busy() && TTRUI.state().phase === 'play' && TTRUI.state().cur === 0, null, { timeout: 15000 });
  expect(await page.evaluate((id) => TTRUI.state().owner[id], tunnelId)).toBe(-1);

  expect(errors).toEqual([]);
});

test('Trang chủ (nút): Hướng dẫn từ thẻ game, chuyển tab trước khi chơi, bấm đúp hash & hash không hợp lệ khi đang chơi', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('index.html');

  // 1. Khi CHƯA bắt đầu ván (đang ở Lobby), mở game từ thẻ rồi bấm tab về Trang chủ không bật hộp xác nhận thừa và không lỗi
  await page.locator('#grid button[data-go="geisha"]:not([data-guide])').click();
  await expect(page.locator('#v-geisha')).toHaveClass(/on/);
  await page.locator('#tabs [data-go="home"]').click();
  await expect(page.locator('#v-home')).toHaveClass(/on/);
  await expect(page.locator('.cf-wrap')).toHaveCount(0);

  // 2. Bấm "Hướng dẫn" ngay trên thẻ Thư Tình ở trang chủ -> vào game và tự bật hộp Hướng dẫn
  await page.locator('#grid [data-go="loveletter"][data-guide="1"]').click();
  const llFrame = page.frameLocator('#v-loveletter iframe');
  await expect(llFrame.locator('.gd-wrap')).toBeVisible({ timeout: 20000 });
  await llFrame.locator('.gd-x').click();
  await expect(llFrame.locator('.gd-wrap')).toHaveCount(0);

  // 3. Bắt đầu chơi, đổi hash liên tiếp sang game khác -> chỉ hiện đúng 1 hộp xác nhận, bấm Escape vẫn ở nguyên game
  await llFrame.locator('.lby-go').click();
  await expect(page.locator('body')).toHaveClass(/ingame/);
  await page.evaluate(() => { location.hash = '#geisha'; location.hash = '#ttr'; });
  await expect(page.locator('.cf-wrap')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.cf-wrap')).toHaveCount(0);
  await expect(page.locator('body')).toHaveClass(/ingame/);
  await expect(page.locator('#v-loveletter')).toHaveClass(/on/);

  // 4. Hash không hợp lệ khi đang chơi -> vẫn hỏi xác nhận bình thường, đồng ý Hủy ván thì rơi về trang chủ #v-home
  await page.evaluate(() => { location.hash = '#game-khong-ton-tai'; });
  await expect(page.locator('.cf-wrap')).toHaveCount(1);
  await page.locator('.cf-wrap [data-yes]').click();
  await expect(page.locator('#v-home')).toHaveClass(/on/);
  await expect(page.locator('body')).not.toHaveClass(/ingame/);

  expect(errors).toEqual([]);
});

test('Bấm đúp vào lá hoặc vé là chọn, không phải chọn rồi bỏ chọn (cả 3 game)', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/ttr/index.html?fast'); await page.locator('.lby-go').click();
  const t = page.locator('#sheet [data-k]').first();
  await t.dblclick(); await expect(t).toHaveClass(/on/); await expect(t).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(600); await t.click(); await expect(t).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#sheet [data-k]').nth(1).dblclick(); await t.dblclick(); await page.locator('#keep').click();
  await page.waitForFunction(() => window.TTRUI.state().phase === 'play' && window.TTRUI.state().cur === 0 && !window.TTRUI.busy());
  await page.locator('#hand .hg').first().dblclick(); await expect(page.locator('#hand .hg.on')).toHaveCount(1);
  await page.goto('games/loveletter/index.html?fast'); await youFirst(page); await page.locator('.lby-go').click();
  await page.locator('#deck.can').waitFor({ timeout: 20000 });
  await page.evaluate(() => { const G = window.LLUI.state(); G.hands[0] = [1]; G.deck[G.deck.length - 1] = 2; window.LLUI.redraw(); });
  await page.locator('#deck').click(); await page.waitForFunction(() => window.LLUI.state().hands[0].length === 2 && !window.LLUI.busy());
  await page.locator('#meRow .hc').first().dblclick(); await expect(page.locator('#meRow .hc.sel')).toHaveCount(1);
  await page.goto('games/geisha/index.html?fast'); await page.locator('.lby-go').click();
  await page.waitForFunction(() => window.HKUI && window.HKUI.state() && window.HKUI.state().phase === 'play' && window.HKUI.state().cur === 0 && !window.HKUI.busy(), null, { timeout: 20000 });
  if (await page.evaluate(() => window.HKUI.state().step === 'draw')) await page.locator('#deck').click();
  await page.locator('#bar [data-a="0"]').dblclick();
  await page.locator('#meZone .hc').first().dblclick(); await expect(page.locator('#meZone .hc.pick')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Phố Geisha: bấm Chọn lại, Hủy ngay sau khi vừa Xác nhận thì không lỗi, ván vẫn chạy tiếp', async ({ page }) => {
  const errors = await prepare(page);
  await page.goto('games/geisha/index.html'); await page.locator('.lby-go').click();
  await page.waitForFunction(() => window.HKUI && window.HKUI.state() && window.HKUI.state().phase === 'play' && window.HKUI.state().cur === 0 && !window.HKUI.busy(), null, { timeout: 60000 });
  if (await page.evaluate(() => window.HKUI.state().step === 'draw')) await page.locator('#deck').click();
  await page.waitForFunction(() => window.HKUI.state().step === 'act' && !window.HKUI.busy());
  await page.locator('#bar [data-a="0"]').click(); await page.locator('#meZone .hc').first().click();
  // giữ lại các nút của thanh hành động rồi bấm dồn dập ngay sau Xác nhận
  await page.evaluate(() => { const bar = document.querySelector('#bar'), b = (k) => bar.querySelector('[data-do="' + k + '"]'), more = ['clear', 'cancel', 'pair', 'ok'].map((k) => b(k) || Object.assign(document.createElement('button'), { hidden: true })); b('ok').click(); more.forEach((x) => { if (!x.dataset.do) x.dataset.do = 'pair'; bar.appendChild(x); x.click(); }); });
  await page.waitForFunction(() => { const G = window.HKUI.state(); return G.turns[0] === 1 && G.secret[0] != null; });
  await page.waitForFunction(() => { const G = window.HKUI.state(); return !window.HKUI.busy() && ((G.step === 'respond' && G.pend.by === 1) || (G.cur === 0 && G.turns[1] === 1)); }, null, { timeout: 60000 });
  expect(errors).toEqual([]);
});
