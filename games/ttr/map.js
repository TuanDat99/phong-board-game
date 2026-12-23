/* "Tàu Xuyên Âu": thành phố thật (kinh độ, vĩ độ), mạng tuyến đường và vé đích do mình tự thiết kế. */
(function (g) {
  const tr = g.tr || function (s) { return s; }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const T = (g.TTR = g.TTR || {});
  T.VIEW = { w: 1600, h: 1100 };
  // id: [tên, kinh độ, vĩ độ, vị trí nhãn r|l|t|b]
  const C = {
    lis: ['Lisboa', -9.14, 38.72, 't'], cad: ['Cádiz', -6.29, 36.53, 'b'], mad: ['Madrid', -3.7, 40.42, 'b'], bar: ['Barcelona', 2.17, 41.38, 'b'],
    pam: ['Pamplona', -1.65, 42.82, 'l'], bre: ['Brest', -4.49, 48.39, 'l'], par: ['Paris', 2.35, 48.86, 'b'], mar: ['Marseille', 5.37, 43.3, 'b'],
    lon: ['London', -0.13, 51.51, 'l'], edi: ['Edinburgh', -3.19, 55.95, 't'], dub: ['Dublin', -6.26, 53.35, 'l'], bru: ['Bruxelles', 4.35, 50.85, 'l'],
    ams: ['Amsterdam', 4.9, 52.37, 't'], fra: ['Frankfurt', 8.68, 50.11, 'r'], zur: ['Zürich', 8.54, 47.37, 'l'], mun: ['München', 11.58, 48.14, 'b'],
    ven: ['Venezia', 12.32, 45.44, 'r'], rom: ['Roma', 12.5, 41.9, 'l'], pal: ['Palermo', 13.36, 38.12, 'b'], bri: ['Brindisi', 17.94, 40.63, 'r'],
    ber: ['Berlin', 13.4, 52.52, 't'], ham: ['Hamburg', 9.99, 53.55, 'l'], kob: ['København', 12.57, 55.68, 'l'], osl: ['Oslo', 10.75, 59.91, 't'],
    sto: ['Stockholm', 18.07, 59.33, 't'], dan: ['Danzig', 18.65, 54.35, 't'], war: ['Warszawa', 21.0, 52.23, 'r'], rig: ['Riga', 24.1, 56.95, 'l'],
    pet: ['Petrograd', 30.3, 59.94, 't'], mos: ['Moskva', 37.6, 55.75, 'r'], vil: ['Vilnius', 25.28, 54.69, 'r'], smo: ['Smolensk', 32.05, 54.78, 't'],
    kyi: ['Kyiv', 30.52, 50.45, 't'], kha: ['Kharkiv', 36.23, 49.99, 'r'], ros: ['Rostov', 39.7, 47.23, 'r'], soc: ['Sochi', 39.72, 43.6, 'r'],
    sev: ['Sevastopol', 33.52, 44.6, 't'], wie: ['Wien', 16.37, 48.21, 't'], pra: ['Praha', 14.42, 50.09, 'r'], bud: ['Budapest', 19.04, 47.5, 'r'],
    zag: ['Zagreb', 15.98, 45.81, 'b'], sar: ['Sarajevo', 18.41, 43.86, 'r'], buc: ['București', 26.1, 44.43, 't'], sof: ['Sofia', 23.32, 42.7, 'b'],
    ath: ['Athína', 23.73, 37.98, 'b'], con: ['Constantinople', 28.98, 41.01, 't'], smy: ['Smyrna', 27.14, 38.42, 'b'], ank: ['Angora', 32.86, 39.93, 'b'],
    erz: ['Erzurum', 41.27, 39.9, 'b']
  };
  T.CITY_DATA = C;

  T.COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'black', 'white'];
  T.COLOR_NAME = { red: tr('Đỏ'), orange: tr('Cam'), yellow: tr('Vàng'), green: tr('Xanh lá'), blue: tr('Xanh dương'), purple: tr('Tím'), black: tr('Đen'), white: tr('Trắng'), loco: tr('Đầu máy'), gray: tr('Màu bất kỳ') };
  T.HEX = { red: '#a92c24', orange: '#cf6c1e', yellow: '#dca928', green: '#337541', blue: '#235e96', purple: '#94437e', black: '#2a2623', white: '#f2ead6', gray: '#9d9483' };
  T.SYM = { red: '●', orange: '◎', yellow: '▲', green: '✚', blue: '☾', purple: '♣', black: '◆', white: '❄', loco: '★' };

  // [a, b, màu | [màu1, màu2], số ô, độ cong, 't' = đường hầm | số = phà (số ô phải trả bằng Đầu máy)]
  const R = [
    ['lis', 'cad', 'blue', 2, -18], ['lis', 'mad', ['purple', 'yellow'], 3, 16], ['cad', 'mad', 'orange', 3, -22], ['mad', 'pam', ['black', 'white'], 2, 0, 't'],
    ['mad', 'bar', 'green', 3, 14], ['pam', 'bar', 'gray', 2, -10, 't'], ['bar', 'mar', 'gray', 3, -30], ['pam', 'bre', 'purple', 4, 36],
    ['pam', 'par', ['blue', 'green'], 4, 6], ['pam', 'mar', 'red', 3, 0],
    ['bre', 'par', 'black', 3, -14], ['bre', 'lon', 'gray', 3, -26, 1], ['par', 'lon', ['gray', 'gray'], 2, 0, 1], ['par', 'bru', ['yellow', 'red'], 2, 0],
    ['par', 'fra', ['white', 'orange'], 3, 0], ['par', 'zur', 'gray', 3, -6, 't'], ['par', 'mar', 'purple', 4, 18], ['mar', 'zur', 'yellow', 3, 8, 't'],
    ['mar', 'rom', 'gray', 4, -48, 't'],
    ['lon', 'edi', ['orange', 'black'], 4, 26], ['dub', 'edi', 'gray', 2, -16, 1], ['dub', 'lon', 'gray', 3, 26, 1], ['edi', 'osl', 'gray', 6, -40, 2],
    ['lon', 'ams', 'gray', 2, -16, 2], ['bru', 'ams', 'black', 1, 0], ['bru', 'fra', 'blue', 2, 0], ['ams', 'fra', 'white', 2, -6], ['ams', 'ham', 'green', 2, -10],
    ['fra', 'ham', 'orange', 2, 0], ['fra', 'ber', ['black', 'red'], 3, 0], ['fra', 'mun', 'purple', 2, 0], ['fra', 'zur', 'gray', 2, 6],
    ['zur', 'mun', 'yellow', 2, -8, 't'], ['zur', 'ven', 'green', 2, 8, 't'], ['mun', 'ven', 'blue', 2, -6, 't'], ['mun', 'wie', 'orange', 3, 0],
    ['mun', 'pra', 'gray', 2, -8],
    ['ham', 'ber', 'gray', 2, -10], ['ham', 'kob', 'red', 2, -20], ['ber', 'kob', 'gray', 2, 14, 1], ['kob', 'osl', 'gray', 3, -20, 1], ['kob', 'sto', ['yellow', 'white'], 3, -16],
    ['osl', 'sto', 'gray', 2, -14, 't'], ['sto', 'pet', 'gray', 4, -34, 't'], ['sto', 'rig', 'gray', 3, 16, 2], ['ber', 'pra', 'white', 2, 6], ['ber', 'wie', 'green', 4, 58],
    ['ber', 'dan', 'gray', 2, -10], ['ber', 'war', ['purple', 'yellow'], 3, 8], ['pra', 'wie', 'black', 2, 0],
    ['dan', 'war', 'green', 2, -6], ['dan', 'rig', 'black', 3, -12], ['rig', 'vil', 'white', 2, 8], ['rig', 'pet', 'red', 4, -14], ['pet', 'vil', 'blue', 4, 10],
    ['pet', 'mos', 'white', 4, -16], ['pet', 'smo', 'orange', 3, -14], ['vil', 'war', 'red', 3, 8], ['vil', 'smo', 'yellow', 3, -8], ['vil', 'kyi', 'green', 3, 8],
    ['smo', 'mos', 'orange', 2, -10], ['smo', 'kyi', 'red', 3, 8], ['mos', 'kha', 'gray', 3, -10], ['kyi', 'kha', 'gray', 2, 6], ['kyi', 'war', 'blue', 4, -20],
    ['kyi', 'bud', 'gray', 6, 40, 't'], ['kyi', 'buc', 'black', 4, 10], ['war', 'wie', 'orange', 3, -10], ['kha', 'ros', 'green', 2, -6], ['ros', 'soc', 'gray', 2, -12],
    ['ros', 'sev', 'purple', 4, 16], ['sev', 'soc', 'gray', 2, 14, 1], ['sev', 'buc', 'white', 3, 20], ['sev', 'con', 'gray', 3, -20, 2], ['sev', 'erz', 'gray', 4, -30, 2],
    ['soc', 'erz', 'red', 2, -20, 't'], ['erz', 'ank', 'black', 4, 16], ['ank', 'con', 'gray', 2, 14, 't'], ['ank', 'smy', 'orange', 3, -14, 't'], ['con', 'smy', 'gray', 2, 14, 't'],
    ['con', 'sof', 'blue', 3, -10], ['con', 'buc', 'yellow', 3, 14], ['buc', 'sof', 'gray', 2, -6, 't'], ['buc', 'bud', 'purple', 4, -14],
    ['sof', 'sar', 'gray', 2, -8, 't'], ['sof', 'ath', 'purple', 3, -12], ['ath', 'sar', 'green', 4, 24], ['ath', 'smy', 'gray', 2, -16, 1], ['ath', 'bri', 'gray', 3, 30, 1],
    ['bri', 'rom', 'white', 2, -12], ['bri', 'pal', 'gray', 3, -26, 1], ['pal', 'rom', 'gray', 3, -30, 1], ['pal', 'smy', 'gray', 8, 70, 2],
    ['rom', 'ven', 'black', 2, -14], ['ven', 'zag', 'gray', 2, -10], ['zag', 'wie', 'gray', 2, 6], ['zag', 'bud', 'orange', 2, -6], ['zag', 'sar', 'red', 2, 8],
    ['sar', 'bud', 'purple', 3, 10], ['bud', 'wie', ['red', 'white'], 1, 0]
  ];

  T.ROUTES = [];
  R.forEach(function (r) {
    const cols = Array.isArray(r[2]) ? r[2] : [r[2]];
    const first = T.ROUTES.length;
    cols.forEach(function (c, k) {
      T.ROUTES.push({ id: first + k, a: r[0], b: r[1], color: c, len: r[3], bend: r[4] || 0, tunnel: r[5] === 't', ferry: typeof r[5] === 'number' ? r[5] : 0, twin: cols.length > 1 ? first + 1 - k : -1, side: cols.length > 1 ? (k ? 1 : -1) : 0 });
    });
  });

  T.SCORE = { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 };
  T.TRAINS = 45;
  T.STATIONS = 3;

  const ADJ = {};
  Object.keys(C).forEach(function (k) { ADJ[k] = []; });
  T.ROUTES.forEach(function (r) { ADJ[r.a].push(r.id); ADJ[r.b].push(r.id); });
  T.ADJ = ADJ;
  // Độ dài đường ngắn nhất (tính theo số toa), dùng làm điểm vé đích
  T.dist = function (a, b) {
    const d = {}, done = {};
    d[a] = 0;
    for (;;) {
      let u = null;
      for (const k in d) if (!done[k] && (u === null || d[k] < d[u])) u = k;
      if (u === null) return 99;
      if (u === b) return d[u];
      done[u] = 1;
      ADJ[u].forEach(function (id) { const r = T.ROUTES[id], v = r.a === u ? r.b : r.a, w = d[u] + r.len; if (d[v] === undefined || w < d[v]) d[v] = w; });
    }
  };
  // 6 vé đường dài (mỗi người được 1 lúc đầu), còn lại là vé thường
  const LONG = [['edi', 'ath'], ['cad', 'ber'], ['dub', 'sof'], ['bre', 'mos'], ['pal', 'pet'], ['kob', 'erz']];
  const SHORT = [['lis', 'par'], ['mad', 'zur'], ['bar', 'mun'], ['bre', 'ven'], ['lon', 'ber'], ['lon', 'wie'], ['edi', 'par'], ['dub', 'bru'], ['ams', 'rom'], ['par', 'war'],
    ['par', 'zag'], ['mar', 'ham'], ['bru', 'dan'], ['fra', 'kob'], ['ham', 'bud'], ['ber', 'rom'], ['ber', 'buc'], ['osl', 'war'], ['sto', 'wie'], ['kob', 'kyi'],
    ['rig', 'bud'], ['pet', 'kha'], ['mos', 'sev'], ['war', 'con'], ['vil', 'soc'], ['smo', 'ros'], ['kyi', 'ank'], ['wie', 'ath'], ['mun', 'sof'], ['ven', 'con'],
    ['rom', 'smy'], ['pal', 'con'], ['zur', 'bri'], ['sar', 'sev'], ['bud', 'erz'], ['mar', 'ber'], ['mad', 'ams'], ['pam', 'fra'], ['ath', 'ank'], ['dan', 'sar']];
  T.TICKETS = LONG.map(function (p) { return { a: p[0], b: p[1], long: true }; }).concat(SHORT.map(function (p) { return { a: p[0], b: p[1], long: false }; }))
    .map(function (t, i) { t.id = i; t.pts = T.dist(t.a, t.b); return t; });

  /* ---------- hình học: vị trí trên bản đồ (T.POS sinh từ dữ liệu địa lý thật, xem map-pos.js) ---------- */
  T.layout = function () {
    const CITIES = {};
    Object.keys(C).forEach(function (id) { CITIES[id] = { id: id, name: C[id][0], x: T.POS[id][0], y: T.POS[id][1], lab: C[id][3] }; });
    T.CITIES = CITIES;
    T.ROUTES.forEach(function (r) {
      const a = CITIES[r.a], b = CITIES[r.b];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
      const off = r.side * 8.6;
      const p0 = [a.x + nx * off, a.y + ny * off], p2 = [b.x + nx * off, b.y + ny * off];
      const p1 = [(a.x + b.x) / 2 + nx * (r.bend * 2 + off), (a.y + b.y) / 2 + ny * (r.bend * 2 + off)];
      const pt = function (t) { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };
      const S = [[p0, 0]];
      let L = 0, prev = p0;
      for (let i = 1; i <= 80; i++) { const q = pt(i / 80); L += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; S.push([q, L]); }
      const at = function (s) {
        let i = 1; while (i < S.length - 1 && S[i][1] < s) i++;
        const u = (s - S[i - 1][1]) / (S[i][1] - S[i - 1][1] || 1), A = S[i - 1][0], B = S[i][0];
        return { x: A[0] + (B[0] - A[0]) * u, y: A[1] + (B[1] - A[1]) * u, ang: Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI };
      };
      const m = r.len === 1 ? 14 : 17, usable = Math.max(20, L - m * 2), seg = usable / r.len, gap = 3.2;
      r.slots = [];
      for (let k = 0; k < r.len; k++) { const c = at(m + seg * (k + 0.5)); c.len = Math.min(58, seg - gap); r.slots.push(c); }
      r.path = 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' Q' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
      r.at = function (f) { return at(f * L); };
      r.seg = seg;
    });
    return CITIES;
  };
})(typeof window !== 'undefined' ? window : globalThis);
