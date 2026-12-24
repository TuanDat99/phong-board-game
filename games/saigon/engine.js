/* SaiGonMonopoly: luật Monopoly chuẩn cho 2–4 người (người chơi là số 0) và máy 3 mức độ. Luật và tên hàm: docs/rules/saigon.md.
   G là JSON thuần. Mọi khoản phải trả đi qua G.debts, mọi bước tiếp theo đi qua G.then; pump(G) chạy tới khi cần người quyết định. */
(function (g) {
  const tr =
    g.tr ||
    function (s) {
      return s;
    }; // chạy trên Node (test) thì để nguyên tiếng Việt
  const SG = g.SG,
    T = SG.TILES,
    CARDS = SG.CARDS;
  const START = 15000,
    SALARY = 2000,
    FINE = 500,
    HOUSES = 32,
    HOTELS = 12,
    STEP = 100;
  const CAP = { fast: 45, classic: 80, last: 0 }; // số vòng tối đa của ba nhịp chơi; 0 = chơi tới khi còn một người
  const RR = [5, 15, 25, 35],
    UT = [12, 28];
  Object.assign(SG, { START: START, SALARY: SALARY, FINE: FINE, HOUSES: HOUSES, HOTELS: HOTELS, STEP: STEP, CAP: CAP });
  const SETS = SG.GROUPS.map(function (_, k) {
    return T.filter(function (t) {
      return t.g === k;
    }).map(function (t) {
      return t.i;
    });
  });
  SG.SETS = SETS;
  SG.LOTS = T.filter(function (t) {
    return t.price;
  }).map(function (t) {
    return t.i;
  });
  const no = function (msg) {
      return { ok: false, msg: msg };
    },
    OK = { ok: true };

  /* ---------- Ngẫu nhiên: G.seed cho bài và máy, G.dseed riêng cho xúc xắc ---------- */
  function mul(s) {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return [s, (t ^ (t >>> 14)) >>> 0];
  }
  function rnd(G) {
    const r = mul(G.seed);
    G.seed = r[0];
    return r[1] / 4294967296;
  }
  // một mặt 1–6, không lệ thuộc thứ gì trong ván. Chơi thật: số ngẫu nhiên của trình duyệt; có seed: dãy riêng để chơi lại được
  const LIMIT = Math.floor(4294967296 / 6) * 6;
  function die(G) {
    for (;;) {
      let v;
      if (G.real) v = g.crypto.getRandomValues(new Uint32Array(1))[0];
      else {
        const r = mul(G.dseed);
        G.dseed = r[0];
        v = r[1];
      }
      if (v < LIMIT) return (v % 6) + 1; // bỏ phần dư để 6 mặt đúng bằng nhau
    }
  }
  SG.die = die;
  function shuffle(G, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd(G) * (i + 1)),
        t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  const fmt = (SG.fmt = function (n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, tr('.', 'sep')) + tr('đ', 'dong');
  });
  // màu của người p (ván lưu từ bản cũ chưa có col: lấy màu nhân vật)
  SG.color = function (G, p) {
    const P = G.P[p];
    return SG.COLORS[P.col == null ? P.ch : P.col].a;
  };
  const nm = (SG.nm = function (G, p) {
    return p < 0 ? tr('Ngân hàng') : p === 0 ? tr('Bạn') : SG.CHARS[G.P[p].ch].short;
  });
  function say(G, p, msg) {
    G.log.push({ p: p, msg: tr.log ? tr.log(msg) : msg });
    if (G.log.length > 80) G.log.shift();
  }
  function ev(G, o) {
    G.ev.push(o);
  }

  /* ---------- Ván mới ---------- */
  SG.newGame = function (o) {
    o = o || {};
    const n = o.n || 4,
      mode = CAP[o.mode] == null ? 'fast' : o.mode,
      real = o.seed == null;
    const seed =
      (!real
        ? o.seed
        : g.crypto && g.crypto.getRandomValues
          ? g.crypto.getRandomValues(new Uint32Array(1))[0]
          : Math.random() * 4294967296) | 0;
    const G = {
      seed: seed,
      dseed: mul(seed ^ 0x5bd1e995)[1] | 0,
      real: real && !!(g.crypto && g.crypto.getRandomValues),
      level: o.level || 'medium',
      mode: mode,
      n: n,
      cap: CAP[mode],
      rule: {
        speed: !!o.speed, // Luật Xe Lam: viên xúc xắc thứ ba, mặc định tắt ở mọi nhịp chơi
        deal: mode === 'fast', // chia sẵn 2 ô, trừ đúng giá mua
        spot: o.spot != null ? !!o.spot : mode !== 'classic', // xây kiểu Sài Gòn: đứng ô nào xây ô đó, khỏi đủ bộ
        fest: o.fest != null ? !!o.fest : mode !== 'classic',
        pot: !!o.pot,
        go2: !!o.go2,
        noAuc: !!o.noAuc
      },
      P: [],
      owner: T.map(function () {
        return -1;
      }),
      h: T.map(function () {
        return 0;
      }),
      mort: T.map(function () {
        return false;
      }),
      bank: { house: HOUSES, hotel: HOTELS },
      decks: { c: [], x: [] },
      pot: 0,
      fest: -1,
      cur: 0,
      phase: 'roll',
      then: 'roll',
      round: 1,
      played: [],
      dice: null,
      sum: 0,
      dbl: 0,
      again: false,
      lord: false,
      debts: [],
      mq: [],
      aucq: [],
      auc: null,
      offer: null,
      card: null,
      no: {},
      still: 0,
      // sổ thống kê cho bảng kết quả: tiền thuê từng người thu, từng ô thu, số lần vào khám
      tally: { got: Array(n).fill(0), lot: {}, jail: Array(n).fill(0) },
      log: [],
      ev: [],
      result: null
    };
    const mine = o.ch != null ? o.ch : 0,
      hue = o.col != null ? o.col : mine, // màu bạn chọn; máy nào vốn mang màu đó thì đổi sang màu của nhân vật bạn
      rest = shuffle(
        G,
        [0, 1, 2, 3, 4, 5].filter(function (c) {
          return c !== mine;
        })
      );
    for (let p = 0; p < n; p++)
      G.P.push({
        cash: START,
        pos: 0,
        jail: 0,
        free: [],
        out: false,
        ch: p ? rest[p - 1] : mine,
        col: p ? (rest[p - 1] === hue ? mine : rest[p - 1]) : hue,
        lv: (o.levels && o.levels[p]) || G.level,
        laps: 0,
        wait: 2 + p
      });
    ['c', 'x'].forEach(function (d) {
      G.decks[d] = shuffle(
        G,
        CARDS.filter(function (c) {
          return c.d === d && (G.rule.fest || !c.fest);
        }).map(function (c) {
          return c.id;
        })
      );
    });
    G.cur = Math.floor(rnd(G) * n);
    if (G.rule.deal) {
      const lots = shuffle(G, SG.LOTS.slice());
      for (let k = 0; k < 2; k++)
        for (let p = 0; p < n; p++) {
          const i = lots.pop();
          G.owner[i] = p;
          G.P[p].cash -= T[i].price;
          ev(G, { t: 'deal', p: p, i: i, amt: T[i].price });
        }
    }
    say(G, -1, nm(G, G.cur) + tr(' đi trước.'));
    return G;
  };

  /* ---------- Tra cứu ---------- */
  const freeLots = function (G) {
    return SG.LOTS.filter(function (i) {
      return G.owner[i] < 0;
    }).length;
  };
  SG.alive = function (G) {
    return G.P.map(function (P, p) {
      return p;
    }).filter(function (p) {
      return !G.P[p].out;
    });
  };
  SG.lotsOf = function (G, p) {
    return SG.LOTS.filter(function (i) {
      return G.owner[i] === p;
    });
  };
  const hasSet = (SG.hasSet = function (G, p, k) {
    return SETS[k].every(function (i) {
      return G.owner[i] === p;
    });
  });
  // các ô phố phải xây đều, bán đều cùng ô i: luật gốc là cả bộ màu, kiểu Sài Gòn thì ô nào tính ô đó
  const unit = (SG.unit = function (G, i) {
    return G.rule.spot ? [i] : SETS[T[i].g];
  });
  // còn nhà làm ô i chưa thế chấp, chưa đổi được
  const housed = function (G, i) {
    return (
      T[i].k === 'st' &&
      unit(G, i).some(function (x) {
        return G.h[x] > 0;
      })
    );
  };
  // tên các ô p còn thiếu để đủ bộ k, kèm người đang giữ
  const lacking = function (G, p, k) {
    return (
      SETS[k]
        .filter(function (x) {
          return G.owner[x] !== p;
        })
        .map(function (x) {
          return T[x].name + (G.owner[x] < 0 ? '' : ' (' + nm(G, G.owner[x]) + ')');
        })
        .join(', ') + '.'
    );
  };
  const countOf = function (G, p, list) {
    return list.filter(function (i) {
      return G.owner[i] === p;
    }).length;
  };
  SG.sib = function (i) {
    return T[i].k === 'rr' ? RR : T[i].k === 'ut' ? UT : SETS[T[i].g];
  };
  // tiền thuê ô i; sum = tổng xúc xắc (cho tiện ích), mult = nhân thêm do lá bài
  SG.rent = function (G, i, sum, mult) {
    const t = T[i],
      o = G.owner[i];
    if (o < 0 || G.mort[i]) return 0;
    let r;
    if (t.k === 'rr') r = 250 * Math.pow(2, countOf(G, o, RR) - 1);
    else if (t.k === 'ut') r = (mult === 'card' || countOf(G, o, UT) === 2 ? 100 : 40) * (sum || 7);
    else {
      r = t.rent[G.h[i]];
      if (!G.h[i] && hasSet(G, o, t.g)) r *= 2;
    }
    if (typeof mult === 'number') r *= mult;
    return G.fest === i ? r * 2 : r;
  };
  // vì sao ra số tiền thuê đó: "3 nhà · Lễ Hội ×2". Rỗng: thuê đất trống bình thường
  SG.rentWhy = function (G, i, sum, mult) {
    const t = T[i],
      o = G.owner[i],
      h = G.h[i],
      w = [];
    if (o < 0 || G.mort[i]) return '';
    if (t.k === 'rr') {
      const n = countOf(G, o, RR);
      w.push(n + tr(' bến', n > 1 ? 'stations' : 'station'));
    } else if (t.k === 'ut') {
      const n = countOf(G, o, UT);
      w.push(
        mult === 'card' ? tr('Cơ Hội') : n + tr(' tiện ích', n > 1 ? 'utilities' : 'utility'),
        tr('xúc xắc ') + (sum || 7)
      );
    } else if (h) w.push(h === 5 ? tr('Biệt thự') : h + tr(' nhà', h > 1 ? 'houses' : 'house'));
    else if (hasSet(G, o, t.g)) w.push(tr('đủ bộ ×2'));
    if (typeof mult === 'number' && mult > 1) w.push(tr('Cơ Hội') + ' ×' + mult);
    if (G.fest === i) w.push(tr('Lễ Hội ×2'));
    return w.join(' · ');
  };
  const mortVal = (SG.mortVal = function (i) {
    return T[i].price / 2;
  });
  const redeemCost = (SG.redeemCost = function (i) {
    return Math.round(mortVal(i) * 1.1);
  });
  // tài sản ròng: tiền + giá đất (đang thế chấp tính nửa) + nhà theo giá xây
  SG.worth = function (G, p) {
    return SG.lotsOf(G, p).reduce(function (s, i) {
      return s + (G.mort[i] ? T[i].price / 2 : T[i].price) + G.h[i] * (T[i].build || 0);
    }, G.P[p].cash);
  };
  // số tiền tối đa gom được nếu bán hết nhà và thế chấp hết đất
  SG.liquid = function (G, p) {
    return SG.lotsOf(G, p).reduce(function (s, i) {
      return s + (G.mort[i] ? 0 : mortVal(i)) + (G.h[i] * (T[i].build || 0)) / 2;
    }, G.P[p].cash);
  };
  // người đang phải quyết định (−1: hết ván)
  SG.actor = function (G) {
    if (G.phase === 'over') return -1;
    if (G.offer) return G.offer.to;
    return G.phase === 'auction'
      ? G.auc.turn
      : G.phase === 'debt'
        ? G.debts[0].p
        : G.phase === 'mort'
          ? G.mq[0].p
          : G.cur;
  };
  const busy = function (G, phase) {
    return G.offer
      ? tr('Hãy trả lời đề nghị giao dịch trước.')
      : G.phase !== phase
        ? tr('Chưa làm việc này lúc này được.')
        : '';
  };

  /* ---------- Tiền và nợ ---------- */
  function owe(G, p, to, amt, why, i, note) {
    if (amt <= 0) return;
    const d = { p: p, to: to, amt: amt, why: why, i: i == null ? -1 : i };
    if (note) d.note = note; // công thức tiền thuê, chỉ để ghi nhật ký
    G.debts.push(d);
  }
  function gain(G, p, amt, why) {
    G.P[p].cash += amt;
    ev(G, { t: 'cash', p: p, from: -1, amt: amt, why: why });
  }
  function transfer(G, d) {
    G.P[d.p].cash -= d.amt;
    if (d.to >= 0) G.P[d.to].cash += d.amt;
    else if (G.rule.pot && /^(tax|card|jail)$/.test(d.why)) G.pot += d.amt;
    if (d.why === 'rent') {
      G.tally.got[d.to] += d.amt;
      G.tally.lot[d.i] = (G.tally.lot[d.i] || 0) + d.amt;
    }
    ev(G, { t: 'pay', p: d.p, to: d.to, amt: d.amt, why: d.why, i: d.i });
    say(
      G,
      d.p,
      nm(G, d.p) +
        tr(' trả ') +
        fmt(d.amt) +
        tr(' cho ') +
        nm(G, d.to) +
        (d.i >= 0 ? ' (' + T[d.i].name + (d.note ? ': ' + d.note : '') + ')' : '') +
        '.'
    );
  }

  // p vừa nhận ô i đang thế chấp: xếp hàng chờ hỏi chuộc hay giữ. Ô đi vòng rồi quay lại thì chỉ hỏi một lần, hỏi người đang giữ
  function askMort(G, p, i) {
    G.mq = G.mq.filter(function (m) {
      return m.i !== i;
    });
    G.mq.push({ p: p, i: i });
  }

  /* ---------- Vòng điều khiển ---------- */
  function pump(G) {
    for (let guard = 0; guard < 400; guard++) {
      if (G.phase === 'over') return OK;
      if (SG.alive(G).length < 2) {
        finish(G, 'last_survivor');
        return OK;
      }
      if (G.debts.length) {
        const d = G.debts[0];
        if (G.P[d.p].out || (d.to >= 0 && G.P[d.to].out)) {
          G.debts.shift();
          continue;
        }
        if (G.P[d.p].cash >= d.amt) {
          G.debts.shift();
          transfer(G, d);
          continue;
        }
        if (G.phase !== 'debt') ev(G, { t: 'debt', p: d.p, to: d.to, amt: d.amt });
        G.phase = 'debt';
        return OK;
      }
      if (G.mq.length) {
        if (G.P[G.mq[0].p].out || G.owner[G.mq[0].i] !== G.mq[0].p || !G.mort[G.mq[0].i]) {
          G.mq.shift();
          continue;
        }
        G.phase = 'mort';
        return OK;
      }
      if (G.auc) {
        G.phase = 'auction';
        return OK;
      }
      if (G.aucq.length) {
        openAuction(G, G.aucq.shift());
        continue;
      }
      const P = G.P[G.cur];
      if (P.out && G.then !== 'next') {
        G.then = 'next';
        continue;
      }
      if (G.then === 'move') {
        G.then = 'after';
        walk(G, G.cur, G.sum);
        continue;
      }
      if (G.then === 'after') {
        if (G.lord && !P.jail) {
          G.lord = false;
          if (lordMove(G)) continue;
        }
        G.lord = false;
        G.then = !P.jail && G.again ? 'roll' : 'end';
        continue;
      }
      if (G.then === 'next') {
        nextTurn(G);
        continue;
      }
      G.phase = G.then;
      return OK;
    }
    return OK;
  }
  function nextTurn(G) {
    if (G.played.indexOf(G.cur) < 0) G.played.push(G.cur);
    if (
      SG.alive(G).every(function (p) {
        return G.played.indexOf(p) >= 0;
      })
    ) {
      G.played = [];
      G.round++;
      G.still = freeLots(G) > 3 ? 0 : G.still + 1;
      if (G.cap && G.round > G.cap) {
        finish(G, 'round_cap');
        return;
      }
      ev(G, { t: 'round', n: G.round });
    }
    do {
      G.cur = (G.cur + 1) % G.n;
    } while (G.P[G.cur].out);
    G.dbl = 0;
    G.again = false;
    G.lord = false;
    G.dice = null;
    G.card = null;
    G.then = 'roll';
    if (G.P[G.cur].wait > 0) G.P[G.cur].wait--;
    ev(G, { t: 'turn', p: G.cur });
  }
  // xếp hạng: người còn trụ trước (tài sản ròng, rồi tiền mặt, rồi số bộ màu; bằng cả ba thì đồng hạng), người phá sản sau thì đứng trên
  function finish(G, why) {
    G.phase = 'over';
    G.debts = [];
    G.mq = [];
    G.auc = null;
    G.aucq = [];
    G.offer = null;
    const rank = G.P.map(function (P, p) {
      return {
        p: p,
        worth: P.out ? 0 : SG.worth(G, p),
        cash: P.cash,
        sets: SETS.filter(function (S, k) {
          return hasSet(G, p, k);
        }).length,
        out: P.out,
        at: P.at || 0
      };
    });
    const cmp = function (a, b) {
      return (
        (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.at - a.at || b.worth - a.worth || b.cash - a.cash || b.sets - a.sets
      );
    };
    rank.sort(cmp);
    rank.forEach(function (r, k) {
      r.no = k && !cmp(rank[k - 1], r) ? rank[k - 1].no : k + 1;
    });
    G.result = {
      reason: why,
      winners: rank
        .filter(function (r) {
          return r.no === 1;
        })
        .map(function (r) {
          return r.p;
        }),
      rank: rank
    };
    ev(G, { t: 'over', p: G.result.winners[0] });
    G.result.winners.forEach(function (p) {
      say(G, -1, nm(G, p) + tr(' thắng ván này!'));
    });
  }
  // dừng ván ngay và chấm điểm (bạn phá sản không muốn xem tiếp, hoặc ván Tới Cùng quá dài)
  SG.finish = function (G) {
    if (G.phase !== 'over') finish(G, 'stopped');
    return OK;
  };

  /* ---------- Đi quân ---------- */
  /* Kiểu Sài Gòn nhịp Tới Cùng: từ vòng 61 qua Chợ Bến Thành không còn nhận tiền. Không có dòng này thì cứ 100 ván có 3 ván hai người
     càng đi càng giàu, 1.500 vòng vẫn chưa ai thua */
  SG.DRY = 60;
  SG.dry = function (G) {
    return !!G.rule.spot && !G.cap && G.round > SG.DRY;
  };
  function walk(G, p, steps, how) {
    const P = G.P[p],
      from = P.pos,
      to = (from + steps + 40) % 40,
      pass = steps > 0 && from + steps >= 40;
    P.pos = to;
    ev(G, { t: 'move', p: p, from: from, to: to, steps: steps, how: how || '' });
    if (pass) {
      P.laps++;
      const amt = SG.dry(G) ? 0 : to === 0 && G.rule.go2 ? SALARY * 2 : SALARY;
      if (amt) {
        gain(G, p, amt, 'go');
        say(
          G,
          p,
          nm(G, p) + (to === 0 ? tr(' dừng ở Chợ Bến Thành, nhận ') : tr(' qua Chợ Bến Thành, nhận ')) + fmt(amt) + '.'
        );
      }
    }
    land(G, p, how);
  }
  const ahead = function (from, to) {
    return (to - from + 40) % 40 || 40;
  };
  const nearest = function (from, list) {
    return list.slice().sort(function (a, b) {
      return ahead(from, a) - ahead(from, b);
    })[0];
  };
  function land(G, p, how) {
    const i = G.P[p].pos,
      t = T[i];
    ev(G, { t: 'land', p: p, i: i });
    if (t.price) {
      if (G.owner[i] < 0) {
        if (G.P[p].out) return;
        G.then = 'buy';
        return;
      }
      if (G.owner[i] === p) return;
      let sum = G.sum,
        mult = 1;
      if (how === 'rr2') mult = 2;
      // đất thế chấp thì miễn tiền thuê, khỏi tung lại xúc xắc
      if (how === 'ut10' && !G.mort[i]) {
        mult = 'card';
        const a = die(G),
          b = die(G);
        sum = a + b;
        ev(G, { t: 'roll', p: p, d: [a, b], util: true });
      }
      const amt = SG.rent(G, i, sum, mult);
      if (amt) {
        const note = SG.rentWhy(G, i, sum, mult);
        ev(G, { t: 'rent', p: p, to: G.owner[i], i: i, amt: amt, note: note });
        owe(G, p, G.owner[i], amt, 'rent', i, note);
      } else ev(G, { t: 'free', p: p, i: i });
      return;
    }
    if (t.k === 'tax') owe(G, p, -1, t.amt, 'tax');
    else if (t.k === 'gojail') toJail(G, p, 'tile');
    else if (t.k === 'c' || t.k === 'x') draw(G, p, t.k);
    else if (t.k === 'park') {
      if (G.rule.pot) {
        if (G.pot) {
          const amt = G.pot;
          G.pot = 0;
          gain(G, p, amt, 'pot');
          say(G, p, nm(G, p) + tr(' hốt hũ Thảo Cầm Viên: ') + fmt(amt) + '.');
        }
      } else if (G.rule.fest) festival(G, p);
    }
  }
  function toJail(G, p, why) {
    const P = G.P[p];
    ev(G, { t: 'jail', p: p, from: P.pos, why: why });
    say(G, p, nm(G, p) + tr(' vào Khám Chí Hòa.'));
    P.pos = 10;
    P.jail = 1;
    G.tally.jail[p]++;
    G.again = false;
    G.lord = false;
  }
  function draw(G, p, deck) {
    const id = G.decks[deck].shift(),
      c = CARDS[id],
      e = c.e,
      P = G.P[p];
    if (e[0] !== 'free') G.decks[deck].push(id);
    G.card = { id: id, p: p };
    ev(G, { t: 'card', p: p, id: id });
    say(G, p, nm(G, p) + tr(' rút: ') + c.title);
    // trả hay thu nhiều người: theo chiều vòng chơi, từ người ngay sau. Thiếu tiền thì ai trước được trước
    const others = G.P.map(function (_, k) {
      return (p + k) % G.P.length;
    }).filter(function (q) {
      return q !== p && !G.P[q].out;
    });
    switch (e[0]) {
      case 'go':
        walk(G, p, ahead(P.pos, e[1]), 'card');
        break;
      case 'rr':
        walk(G, p, ahead(P.pos, nearest(P.pos, RR)), 'rr2');
        break;
      case 'rrfest':
        gain(G, p, e[1], 'card');
        walk(G, p, ahead(P.pos, nearest(P.pos, RR)), 'card');
        break;
      case 'ut':
        walk(G, p, ahead(P.pos, nearest(P.pos, UT)), 'ut10');
        break;
      case 'back':
        walk(G, p, -e[1], 'back');
        break;
      case 'free':
        P.free.push(deck);
        break;
      case 'jail':
        toJail(G, p, 'card');
        break;
      case 'fix': {
        let a = 0;
        SG.lotsOf(G, p).forEach(function (i) {
          a += G.h[i] === 5 ? e[2] : G.h[i] * e[1];
        });
        owe(G, p, -1, a, 'card');
        break;
      }
      case 'get':
        gain(G, p, e[1], 'card');
        break;
      case 'pay':
        owe(G, p, -1, e[1], 'card');
        break;
      case 'each':
        others.forEach(function (q) {
          owe(G, p, q, e[1], 'card');
        });
        break;
      case 'from':
        others.forEach(function (q) {
          owe(G, q, p, e[1], 'card');
        });
        break;
      case 'fest':
        festival(G, p);
        break;
    }
  }

  /* ---------- Lễ Hội (gói mở rộng): cả bàn chỉ có một ô, tiền thuê ×2 tới khi dời đi ---------- */
  SG.festLots = function (G, p) {
    return SG.lotsOf(G, p).filter(function (i) {
      return !G.mort[i] && i !== G.fest;
    });
  };
  function festival(G, p) {
    if (SG.festLots(G, p).length) G.then = 'fest';
    else ev(G, { t: 'nofest', p: p });
  }
  SG.setFest = function (G, i) {
    const b = busy(G, 'fest');
    if (b) return no(b);
    if (SG.festLots(G, G.cur).indexOf(i) < 0) return no(tr('Chọn một ô đất của bạn, chưa thế chấp.'));
    G.fest = i;
    G.then = 'after';
    ev(G, { t: 'fest', p: G.cur, i: i });
    say(G, G.cur, nm(G, G.cur) + tr(' mở Lễ Hội ở ') + T[i].name + tr(': tiền thuê ×2.'));
    return pump(G);
  };

  /* ---------- Tung xúc xắc ---------- */
  const useSpeed = (SG.useSpeed = function (G) {
    return G.rule.speed && G.round >= 2 && !G.P[G.cur].jail;
  });
  SG.FACE = ['1', '2', '3', 'lord', 'lord', 'lam']; // 6 mặt của xúc xắc Xe Lam
  SG.roll = function (G) {
    const bad = busy(G, 'roll');
    if (bad) return no(bad);
    const p = G.cur,
      P = G.P[p],
      a = die(G),
      b = die(G),
      dbl = a === b,
      speed = useSpeed(G) ? SG.FACE[die(G) - 1] : null;
    G.dice = [a, b, speed];
    G.sum = a + b;
    G.lord = false;
    G.again = false;
    G.card = null;
    if (P.jail) {
      ev(G, { t: 'roll', p: p, d: [a, b], dbl: dbl, jail: P.jail });
      if (dbl) {
        P.jail = 0;
        ev(G, { t: 'free1', p: p, how: 'dbl' });
        say(G, p, nm(G, p) + tr(' tung đôi, ra khám.'));
        G.then = 'move';
        return pump(G);
      }
      if (P.jail < 3) {
        P.jail++;
        G.then = 'end';
        say(G, p, nm(G, p) + tr(' không ra đôi, ở lại khám.'));
        return pump(G);
      }
      P.jail = 0;
      owe(G, p, -1, FINE, 'jail');
      ev(G, { t: 'free1', p: p, how: 'fine' });
      G.then = 'move';
      return pump(G);
    }
    const triple = speed === String(a) && dbl;
    if (dbl && !triple) G.dbl++;
    ev(G, { t: 'roll', p: p, d: [a, b, speed], dbl: dbl && !triple, triple: triple, n: G.dbl });
    say(G, p, nm(G, p) + tr(' tung ') + a + ' + ' + b + (speed ? ' + ' + SG.faceName(speed) : '') + '.');
    if (triple) {
      G.sum = a * 3;
      G.then = 'any';
      return pump(G);
    }
    if (dbl && G.dbl >= 3) {
      toJail(G, p, 'dbl');
      G.then = 'after';
      return pump(G);
    }
    G.again = dbl;
    if (speed === 'lam') {
      G.then = 'bus';
      return pump(G);
    }
    if (speed === 'lord') G.lord = true;
    else if (speed) G.sum += +speed;
    G.then = 'move';
    return pump(G);
  };
  SG.faceName = function (f) {
    return f === 'lord' ? tr('Ông Phú Hộ') : f === 'lam' ? tr('Xe Lam') : f;
  };
  // mặt Xe Lam: đi theo viên 1, viên 2 hoặc tổng
  SG.busSteps = function (G) {
    if (!G.dice) return [];
    const a = G.dice[0],
      b = G.dice[1];
    return a === b ? [a, a + b] : [a, b, a + b];
  };
  SG.bus = function (G, steps) {
    const b = busy(G, 'bus');
    if (b) return no(b);
    if (SG.busSteps(G).indexOf(steps) < 0) return no(tr('Chọn một trong các bước đi đang hiện.'));
    G.then = 'after';
    walk(G, G.cur, steps);
    return pump(G);
  };
  // ba viên giống nhau: tới ô nào cũng được, rồi hết lượt
  SG.goAny = function (G, i) {
    const b = busy(G, 'any');
    if (b) return no(b);
    if (!Number.isInteger(i) || !T[i] || i === G.P[G.cur].pos) return no(tr('Chọn một ô khác ô đang đứng.'));
    G.then = 'after';
    G.again = false;
    walk(G, G.cur, ahead(G.P[G.cur].pos, i), 'any');
    return pump(G);
  };
  // mặt Ông Phú Hộ: tới ô đất trống kế tiếp; hết đất trống thì tới ô kế tiếp phải trả tiền thuê
  SG.lordTarget = function (G, p) {
    const pos = G.P[p].pos,
      seek = function (f) {
        for (let k = 1; k < 40; k++) {
          const i = (pos + k) % 40;
          if (T[i].price && f(i)) return i;
        }
        return -1;
      };
    const i = seek(function (x) {
      return G.owner[x] < 0;
    });
    return i >= 0
      ? i
      : seek(function (x) {
          return G.owner[x] !== p && !G.mort[x];
        });
  };
  function lordMove(G) {
    const i = SG.lordTarget(G, G.cur);
    if (i < 0) return false;
    ev(G, { t: 'lord', p: G.cur, i: i });
    walk(G, G.cur, ahead(G.P[G.cur].pos, i), 'lord');
    return true;
  }

  /* ---------- Khám Chí Hòa ---------- */
  SG.payJail = function (G) {
    const b = busy(G, 'roll');
    if (b) return no(b);
    const P = G.P[G.cur];
    if (!P.jail) return no(tr('Bạn không ở trong khám.'));
    if (P.cash < FINE) return no(tr('Không đủ tiền nộp phạt.'));
    P.jail = 0;
    owe(G, G.cur, -1, FINE, 'jail');
    ev(G, { t: 'free1', p: G.cur, how: 'pay' });
    return pump(G);
  };
  SG.useFree = function (G) {
    const b = busy(G, 'roll');
    if (b) return no(b);
    const P = G.P[G.cur];
    if (!P.jail || !P.free.length) return no(tr('Bạn không có giấy bảo lãnh để dùng.'));
    giveBack(G, P.free.pop());
    P.jail = 0;
    ev(G, { t: 'free1', p: G.cur, how: 'card' });
    say(G, G.cur, nm(G, G.cur) + tr(' dùng giấy bảo lãnh.'));
    return OK;
  };
  function giveBack(G, deck) {
    G.decks[deck].push(
      CARDS.findIndex(function (c) {
        return c.d === deck && c.e[0] === 'free';
      })
    );
  }

  /* ---------- Mua và đấu giá ---------- */
  function take(G, p, i, amt, how) {
    G.P[p].cash -= amt;
    G.owner[i] = p;
    ev(G, { t: 'buy', p: p, i: i, amt: amt, how: how });
    say(G, p, nm(G, p) + tr(' mua ') + T[i].name + tr(' giá ') + fmt(amt) + '.');
    checkSet(G, p, i);
  }
  function checkSet(G, p, i) {
    if (T[i].k === 'st' && hasSet(G, p, T[i].g)) {
      G.still = 0;
      ev(G, { t: 'set', p: p, g: T[i].g });
      say(G, p, nm(G, p) + tr(' có đủ bộ ') + SG.GROUPS[T[i].g].name + '!');
    }
  }
  SG.buy = function (G) {
    const b = busy(G, 'buy');
    if (b) return no(b);
    const i = G.P[G.cur].pos;
    if (G.P[G.cur].cash < T[i].price) return no(tr('Không đủ tiền. Thế chấp bớt đất hoặc đưa ra đấu giá.'));
    G.then = 'after';
    take(G, G.cur, i, T[i].price, 'buy');
    return pump(G);
  };
  SG.decline = function (G) {
    const b = busy(G, 'buy');
    if (b) return no(b);
    G.then = 'after';
    if (G.rule.noAuc) {
      ev(G, { t: 'skip', p: G.cur, i: G.P[G.cur].pos });
      return pump(G);
    }
    G.aucq.push(G.P[G.cur].pos);
    return pump(G);
  };
  function openAuction(G, i) {
    const start = G.P[G.cur].out ? SG.alive(G)[0] : G.cur;
    G.auc = {
      i: i,
      bid: 0,
      by: -1,
      turn: start,
      in: G.P.map(function (P) {
        return !P.out;
      }),
      lim: G.P.map(function () {
        return -1;
      })
    };
    ev(G, { t: 'auc', i: i, turn: start });
    say(G, -1, tr('Đấu giá ') + T[i].name + '.');
  }
  function aucNext(G) {
    const A = G.auc,
      left = A.in
        .map(function (x, p) {
          return x ? p : -1;
        })
        .filter(function (p) {
          return p >= 0;
        });
    if (!left.length || (left.length === 1 && A.by === left[0])) {
      G.auc = null;
      if (A.by >= 0) {
        ev(G, { t: 'won', p: A.by, i: A.i, amt: A.bid });
        take(G, A.by, A.i, A.bid, 'auc');
      } else {
        ev(G, { t: 'nosale', i: A.i });
        say(G, -1, tr('Không ai mua ') + T[A.i].name + '.');
      }
      return;
    }
    do {
      A.turn = (A.turn + 1) % G.n;
    } while (!A.in[A.turn]);
  }
  SG.bid = function (G, p, amt) {
    const b = busy(G, 'auction');
    if (b) return no(b);
    const A = G.auc;
    if (A.turn !== p) return no(tr('Chưa tới lượt bạn trả giá.'));
    if (!Number.isInteger(amt) || amt < A.bid + STEP || amt % STEP)
      return no(tr('Phải trả cao hơn ít nhất ') + fmt(STEP) + '.');
    if (amt > G.P[p].cash) return no(tr('Bạn không có đủ tiền mặt.'));
    const e = { t: 'bid', p: p, amt: amt, up: amt - A.bid };
    ev(G, e);
    A.bid = amt;
    A.by = p;
    aucNext(G);
    e.turn = G.auc ? G.auc.turn : -1;
    return pump(G);
  };
  SG.pass = function (G, p) {
    const b = busy(G, 'auction');
    if (b) return no(b);
    if (G.auc.turn !== p) return no(tr('Chưa tới lượt bạn trả giá.'));
    G.auc.in[p] = false;
    const e = { t: 'pass', p: p };
    ev(G, e);
    aucNext(G);
    e.turn = G.auc ? G.auc.turn : -1;
    return pump(G);
  };

  /* ---------- Nhà, biệt thự, thế chấp ---------- */
  // được quản lý tài sản lúc này không. Xây và chuộc: chỉ trong lượt mình. Bán và thế chấp: cả khi đang nợ, đang mua, đang đấu giá
  function gate(G, p, raise) {
    if (G.phase === 'over' || !G.P[p] || G.P[p].out) return tr('Chưa làm việc này lúc này được.');
    if (G.offer) return tr('Hãy trả lời đề nghị giao dịch trước.');
    // thế chấp mất ô cuối cùng thì không còn chỗ nào để mở Lễ Hội, ván đứng luôn
    if (G.phase === 'fest') return tr('Chọn ô mở Lễ Hội trước đã.');
    if (raise ? SG.actor(G) !== p : G.cur !== p || (G.phase !== 'roll' && G.phase !== 'end'))
      return tr('Chỉ làm được trong lượt của bạn.');
    return '';
  }
  SG.whyNotBuild = function (G, p, i) {
    const t = T[i];
    if (!t || t.k !== 'st') return tr('Chỉ xây được trên ô phố.');
    if (G.owner[i] !== p) return tr('Ô này không phải của bạn.');
    if (G.rule.spot) {
      if (G.h[i] >= 5) return tr('Ô này đã có biệt thự.');
      if (G.P[p].pos !== i) return tr('Dừng đúng ô này mới xây được.');
      // đầu lượt sau quân còn đậu ở ô cũ: đó không phải là vừa dừng ở đây
      if (G.phase === 'roll' && !G.dbl) return tr('Tung xúc xắc rồi dừng ở ô của bạn mới xây được.');
      if (G.mort[i]) return tr('Ô này đang thế chấp, chuộc lại rồi mới xây.');
      // ba vòng đầu chặn bớt: không thì mua xong dồn tiền xây 4 nhà ngay, có người phá sản từ vòng 5
      if (G.h[i] < 4 && G.h[i] >= G.round) return tr('Vòng #: mỗi ô chỉ xây tới # nhà.').replace(/#/g, G.round);
      if (G.h[i] === 4 && !hasSet(G, p, t.g))
        return tr('Đủ bộ màu mới lên được biệt thự. Còn thiếu: ') + lacking(G, p, t.g);
    } else {
      if (!hasSet(G, p, t.g)) return tr('Đủ bộ màu mới được xây. Còn thiếu: ') + lacking(G, p, t.g);
      if (
        SETS[t.g].some(function (x) {
          return G.mort[x];
        })
      )
        return tr('Bộ màu có ô đang thế chấp, chuộc lại rồi mới xây.');
      if (G.h[i] >= 5) return tr('Ô này đã có biệt thự.');
      if (
        SETS[t.g].some(function (x) {
          return G.h[x] < G.h[i];
        })
      )
        return tr('Phải xây đều: xây ô ít nhà hơn trước.');
    }
    if (G.h[i] === 4 ? !G.bank.hotel : !G.bank.house)
      return G.h[i] === 4 ? tr('Ngân hàng đã hết biệt thự.') : tr('Ngân hàng đã hết nhà phố.');
    if (G.P[p].cash < t.build) return tr('Không đủ tiền xây.');
    return '';
  };
  // các bộ màu mà người p xây thêm được ngay lúc này (đúng lượt, đủ tiền, ngân hàng còn nhà)
  SG.sites = function (G, p) {
    if (gate(G, p)) return [];
    return SETS.map(function (_, k) {
      return k;
    }).filter(function (k) {
      return SETS[k].some(function (i) {
        return !SG.whyNotBuild(G, p, i);
      });
    });
  };
  // đứng ở ô i thì p xây được tới nấc mấy ngay bây giờ, và vì sao chưa được nấc kế tiếp
  SG.upTo = function (G, p, i) {
    const W = Object.assign({}, G, {
      h: G.h.slice(),
      bank: Object.assign({}, G.bank),
      P: G.P.map(function (x) {
        return Object.assign({}, x);
      })
    });
    let why;
    while (!(why = SG.whyNotBuild(W, p, i))) {
      W.P[p].cash -= T[i].build;
      if (++W.h[i] === 5) {
        W.bank.hotel--;
        W.bank.house += 4;
      } else W.bank.house--;
    }
    return { h: W.h[i], why: W.h[i] < 5 ? why : '' };
  };
  SG.build = function (G, p, i) {
    const b = gate(G, p) || SG.whyNotBuild(G, p, i);
    if (b) return no(b);
    G.P[p].cash -= T[i].build;
    if (G.h[i] === 4) {
      G.bank.hotel--;
      G.bank.house += 4;
    } else G.bank.house--;
    G.h[i]++;
    G.still = 0;
    ev(G, { t: 'build', p: p, i: i, h: G.h[i], amt: T[i].build });
    say(G, p, nm(G, p) + (G.h[i] === 5 ? tr(' cất biệt thự ở ') : tr(' xây nhà ở ')) + T[i].name + '.');
    return OK;
  };
  // bán một nấc ở ô i. Biệt thự cần 4 nhà của ngân hàng; thiếu nhà thì phải hạ cả bộ xuống mức ngân hàng còn đủ
  SG.sellPlan = function (G, p, i) {
    const t = T[i],
      S = t && t.k === 'st' ? unit(G, i) : null;
    if (!S || G.owner[i] !== p) return no(tr('Ô này không phải của bạn.'));
    if (!G.h[i]) return no(tr('Ô này chưa có nhà.'));
    if (
      S.some(function (x) {
        return G.h[x] > G.h[i];
      })
    )
      return no(tr('Phải bán đều: bán ô nhiều nhà hơn trước.'));
    if (G.h[i] < 5 || G.bank.house >= 4)
      return {
        ok: true,
        whole: false,
        to: S.map(function (x) {
          return G.h[x] - (x === i ? 1 : 0);
        }),
        refund: t.build / 2
      };
    let left =
      G.bank.house +
      S.reduce(function (s, x) {
        return s + (G.h[x] < 5 ? G.h[x] : 0);
      }, 0);
    const to = S.map(function () {
      return 0;
    });
    for (let k = 0; k < 4; k++)
      for (let j = S.length - 1; j >= 0; j--)
        if (left > 0) {
          to[j]++;
          left--;
        }
    return {
      ok: true,
      whole: true,
      to: to,
      refund: S.reduce(function (s, x, j) {
        return s + ((G.h[x] - to[j]) * t.build) / 2;
      }, 0)
    };
  };
  SG.sell = function (G, p, i) {
    const b = gate(G, p, true);
    if (b) return no(b);
    const plan = SG.sellPlan(G, p, i);
    if (!plan.ok) return plan;
    unit(G, i).forEach(function (x, j) {
      const was = G.h[x],
        now = plan.to[j];
      if (was === now) return;
      if (was === 5) G.bank.hotel++;
      else G.bank.house += was;
      G.bank.house -= now;
      G.h[x] = now;
      ev(G, { t: 'sell', p: p, i: x, h: now, from: was });
    });
    gain(G, p, plan.refund, 'sell');
    say(G, p, nm(G, p) + tr(' bán nhà ở ') + T[i].name + tr(', thu ') + fmt(plan.refund) + '.');
    return OK;
  };
  SG.whyNotMortgage = function (G, p, i) {
    if (G.owner[i] !== p) return tr('Ô này không phải của bạn.');
    if (G.mort[i]) return tr('Ô này đã thế chấp.');
    if (housed(G, i))
      return G.rule.spot ? tr('Phải bán hết nhà ở ô này trước.') : tr('Phải bán hết nhà của cả bộ màu trước.');
    return '';
  };
  SG.mortgage = function (G, p, i) {
    const b = gate(G, p, true) || SG.whyNotMortgage(G, p, i);
    if (b) return no(b);
    G.mort[i] = true;
    if (G.fest === i) G.fest = -1;
    ev(G, { t: 'mort', p: p, i: i });
    gain(G, p, mortVal(i), 'mort');
    say(G, p, nm(G, p) + tr(' thế chấp ') + T[i].name + '.');
    return OK;
  };
  function unmort(G, p, i) {
    G.P[p].cash -= redeemCost(i);
    G.mort[i] = false;
    ev(G, { t: 'redeem', p: p, i: i, amt: redeemCost(i) });
    say(G, p, nm(G, p) + tr(' chuộc ') + T[i].name + '.');
  }
  SG.redeem = function (G, p, i) {
    const b = gate(G, p);
    if (b) return no(b);
    if (G.owner[i] !== p || !G.mort[i]) return no(tr('Ô này không cần chuộc.'));
    if (G.P[p].cash < redeemCost(i)) return no(tr('Không đủ tiền chuộc.'));
    unmort(G, p, i);
    return OK;
  };
  // vừa nhận đất đang thế chấp: chuộc ngay (110%) hoặc giữ thế chấp và nộp 10%
  SG.keepMort = function (G, redeemNow) {
    const b = busy(G, 'mort');
    if (b) return no(b);
    const m = G.mq[0];
    if (redeemNow) {
      if (G.P[m.p].cash < redeemCost(m.i)) return no(tr('Không đủ tiền chuộc.'));
      G.mq.shift();
      unmort(G, m.p, m.i);
    } else {
      G.mq.shift();
      owe(G, m.p, -1, Math.round(mortVal(m.i) * 0.1), 'mort', m.i);
    }
    return pump(G);
  };

  /* ---------- Thiếu nợ và phá sản ---------- */
  SG.payDebt = function (G) {
    const b = busy(G, 'debt');
    if (b) return no(b);
    const d = G.debts[0];
    if (G.P[d.p].cash < d.amt) return no(tr('Còn thiếu ') + fmt(d.amt - G.P[d.p].cash) + '.');
    return pump(G);
  };
  SG.bankrupt = function (G) {
    const b = busy(G, 'debt');
    if (b) return no(b);
    const d = G.debts[0],
      p = d.p,
      P = G.P[p],
      lots = SG.lotsOf(G, p);
    if (SG.liquid(G, p) >= d.amt) return no(tr('Bạn vẫn đủ tài sản để trả: bán nhà hoặc thế chấp đất.'));
    lots.forEach(function (i) {
      if (!G.h[i]) return;
      if (G.h[i] === 5) G.bank.hotel++;
      else G.bank.house += G.h[i];
      P.cash += (G.h[i] * T[i].build) / 2;
      G.h[i] = 0;
    });
    P.out = true;
    G.still = 0;
    P.jail = 0;
    P.at =
      G.round * 10 +
      G.P.filter(function (x) {
        return x.out;
      }).length;
    ev(G, { t: 'out', p: p, to: d.to, lots: lots });
    say(G, p, nm(G, p) + tr(' phá sản') + (d.to >= 0 ? tr(', giao hết tài sản cho ') + nm(G, d.to) : '') + '.');
    if (d.to >= 0) {
      G.P[d.to].cash += P.cash;
      G.P[d.to].free = G.P[d.to].free.concat(P.free);
      lots.forEach(function (i) {
        G.owner[i] = d.to;
        if (G.mort[i]) askMort(G, d.to, i);
      });
      lots.forEach(function (i, k) {
        if (
          T[i].k !== 'st' ||
          lots.findIndex(function (x) {
            return T[x].g === T[i].g;
          }) === k
        )
          checkSet(G, d.to, i);
      });
    } else {
      P.free.forEach(function (x) {
        giveBack(G, x);
      });
      lots.forEach(function (i) {
        G.owner[i] = -1;
        G.mort[i] = false;
        if (G.fest === i) G.fest = -1;
        if (!G.rule.noAuc) G.aucq.push(i);
      });
    }
    P.cash = 0;
    P.free = [];
    G.debts = G.debts.filter(function (x) {
      return x.p !== p && x.to !== p;
    });
    return pump(G);
  };
  SG.endTurn = function (G) {
    const b = busy(G, 'end');
    if (b) return no(b);
    G.then = 'next';
    return pump(G);
  };

  /* ---------- Giao dịch. o = { from, to, give: {cash, lots, free}, get: {cash, lots, free} } ---------- */
  // đề nghị phải đúng khuôn: hai người khác nhau còn trong ván, tiền là bội của 10đ, ô đất có thật và không trùng
  function shapely(G, o) {
    const side = function (x) {
      return (
        !!x &&
        Number.isInteger(x.cash) &&
        x.cash >= 0 &&
        x.cash % 10 === 0 &&
        Number.isInteger(x.free) &&
        x.free >= 0 &&
        Array.isArray(x.lots) &&
        new Set(x.lots).size === x.lots.length &&
        x.lots.every(function (i) {
          return SG.LOTS.indexOf(i) >= 0;
        })
      );
    };
    return side(o.give) && side(o.get);
  }
  SG.badTrade = function (G, o) {
    if (!o || !G.P[o.from] || !G.P[o.to]) return tr('Chọn một người còn trong ván.');
    const side = function (p, x, q) {
      if (x.cash > G.P[p].cash) return nm(G, p) + tr(' không có đủ tiền mặt.');
      if (x.free > G.P[p].free.length) return nm(G, p) + tr(' không có đủ giấy bảo lãnh.');
      for (const i of x.lots) {
        if (G.owner[i] !== p) return T[i].name + tr(' không thuộc về ') + nm(G, p) + '.';
        if (housed(G, i))
          return (
            (G.rule.spot ? tr('Phải bán hết nhà trước khi đổi ') : tr('Phải bán hết nhà của bộ màu trước khi đổi ')) +
            T[i].name +
            '.'
          );
      }
      // nhận đất đang thế chấp thì phải nộp 10% ngay
      const fee = x.lots.reduce(function (s, i) {
          return s + (G.mort[i] ? Math.round(mortVal(i) * 0.1) : 0);
        }, 0),
        other = q === o.to ? o.get : o.give;
      if (fee && G.P[q].cash - other.cash + x.cash < fee)
        return nm(G, q) + tr(' không đủ tiền nộp phí nhận đất thế chấp.');
      return '';
    };
    if (o.from === o.to || G.P[o.from].out || G.P[o.to].out) return tr('Chọn một người còn trong ván.');
    if (!shapely(G, o)) return tr('Giao dịch chưa hợp lệ.');
    const v = function (x) {
      return x.cash + x.free + x.lots.length;
    };
    if (!v(o.give) || !v(o.get)) return tr('Hai bên đều phải đưa ra thứ gì đó.');
    if (o.give.cash && o.get.cash) return tr('Chỉ một bên bù tiền thôi.');
    return side(o.from, o.give, o.to) || side(o.to, o.get, o.from);
  };
  function doTrade(G, o) {
    const A = G.P[o.from],
      B = G.P[o.to];
    A.cash += o.get.cash - o.give.cash;
    B.cash += o.give.cash - o.get.cash;
    for (let k = 0; k < o.give.free; k++) B.free.push(A.free.pop());
    for (let k = 0; k < o.get.free; k++) A.free.push(B.free.pop());
    const mv = function (lots, q) {
      lots.forEach(function (i) {
        G.owner[i] = q;
        if (G.mort[i]) askMort(G, q, i);
      });
    };
    mv(o.give.lots, o.to);
    mv(o.get.lots, o.from);
    ev(G, { t: 'trade', o: o });
    say(G, o.from, nm(G, o.from) + tr(' và ') + nm(G, o.to) + tr(' giao dịch xong.'));
    const seen = {};
    [
      [o.give.lots, o.to],
      [o.get.lots, o.from]
    ].forEach(function (x) {
      x[0].forEach(function (i) {
        const k = T[i].g;
        if (k != null && !seen[k]) {
          seen[k] = 1;
          checkSet(G, x[1], i);
        }
      });
    });
    return pump(G);
  }
  // gửi đề nghị. Máy trả lời ngay: {ok, yes} hoặc {ok, yes:false, counter}. Gửi cho người chơi (số 0) thì treo ở G.offer
  SG.propose = function (G, o) {
    if (G.offer) return no(tr('Hãy trả lời đề nghị giao dịch trước.'));
    if (!(G.phase === 'roll' || G.phase === 'end' || G.phase === 'debt') || !o || SG.actor(G) !== o.from)
      return no(tr('Chỉ giao dịch được trong lượt của bạn.'));
    const bad = SG.badTrade(G, o);
    if (bad) return no(bad);
    if (o.to === 0 && !o.auto) {
      G.offer = o;
      ev(G, { t: 'offer', p: o.from });
      return { ok: true, wait: true };
    }
    const a = SG.judge(G, o);
    if (a.yes) {
      doTrade(G, o);
      return { ok: true, yes: true };
    }
    ev(G, { t: 'refuse', p: o.to });
    return { ok: true, yes: false, counter: a.counter || null };
  };
  SG.answer = function (G, yes) {
    const o = G.offer;
    if (!o) return no(tr('Không có đề nghị nào.'));
    G.offer = null;
    if (!yes) {
      G.no[tradeKey(o)] = G.round;
      ev(G, { t: 'refuse', p: o.to });
      return OK;
    }
    const bad = SG.badTrade(G, o);
    if (bad) return no(bad);
    return doTrade(G, o);
  };
  function tradeKey(o) {
    return o.from + ':' + o.give.lots.slice().sort().join(',') + '>' + o.get.lots.slice().sort().join(',');
  }

  // phần chung cho ai.js; giao diện không dùng
  SG.core = {
    RR: RR,
    UT: UT,
    SETS: SETS,
    STEP: STEP,
    SALARY: SALARY,
    FINE: FINE,
    rnd: rnd,
    nearest: nearest,
    countOf: countOf,
    freeLots: freeLots,
    housed: housed,
    tradeKey: tradeKey
  };
})(typeof window !== 'undefined' ? window : globalThis);
