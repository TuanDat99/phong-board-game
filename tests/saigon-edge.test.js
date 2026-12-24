/* SaiGonMonopoly: các ván ngẫu nhiên của tests/saigon-soak.js với hạt giống cố định, chạy trong npm test.
   Một nửa bắt đầu từ thế dị nhưng hợp lệ; sau mỗi nước, bàn cờ bóng (tests/saigon-shadow.js) tính lại từng đồng.
   Muốn thử ván mới mỗi lần: npm run soak. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { one } = require('./saigon-soak.js');

// từng làm hỏng ván trong lúc chạy ngẫu nhiên: giữ lại để không tái phát
const ONCE_BAD = [
  756443912, // S24: lô thế chấp đi vòng, bị thu tiền chuộc hai lần
  346888230, // đổi lô thế chấp đi trong lúc còn nợ phí 10% của chính lô đó
  703524129 // Ông Phú Hộ đi tiếp sau khi tung lại vì lá "tiện ích gần nhất"
];

test('Sài Gòn S25: 600 ván ngẫu nhiên, nửa số ván từ thế dị, bàn bóng soát từng đồng', () => {
  const sum = { games: 0, odd: 0, steps: 0, stopped: 0 };
  for (let seed = 1; seed <= 600; seed++) {
    const r = one(seed);
    sum.games++;
    sum.steps += r.steps;
    if (r.odd) sum.odd++;
    if (r.why === 'stopped') sum.stopped++;
  }
  assert.ok(sum.odd > 250 && sum.odd < 350, JSON.stringify(sum));
  assert.ok(sum.steps > 100000, JSON.stringify(sum));
  assert.ok(sum.stopped < 15, 'quá nhiều ván dài bất thường ' + JSON.stringify(sum));
});

test('Sài Gòn S25: các ván từng lòi ra lỗi', () => {
  ONCE_BAD.forEach((seed) => [false, true].forEach((spot) => one(seed, spot)));
});
