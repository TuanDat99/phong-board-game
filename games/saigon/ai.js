/* SaiGonMonopoly: máy chơi 3 mức độ (định giá đất, giao dịch, đấu giá, xây nhà, khám). Nạp sau engine.js.
   Chỉ dùng thông tin công khai và chỉ đi qua các hàm luật của engine.js, nên sửa ở đây không làm sai luật. */
(function (g) {
  'use strict';
  const SG = g.SG,
    K = SG.core,
    T = SG.TILES,
    CARDS = SG.CARDS;
  const RR = K.RR,
    UT = K.UT,
    SETS = K.SETS,
    STEP = K.STEP,
    SALARY = K.SALARY,
    FINE = K.FINE;
  const rnd = K.rnd,
    nearest = K.nearest,
    countOf = K.countOf,
    freeLots = K.freeLots,
    housed = K.housed,
    tradeKey = K.tradeKey;
  const sib = SG.sib,
    hasSet = SG.hasSet,
    mortVal = SG.mortVal,
    redeemCost = SG.redeemCost;

  /* ---------- Máy: định giá. Chỉ dùng thông tin công khai (tiền, đất, nhà, vị trí); không đọc chồng bài, không đọc hạt giống xúc xắc ---------- */
  // xác suất đứng ở mỗi ô sau nhiều lượt (chuỗi Markov, tính cả Vào Khám và các lá bài đi chuyển)
  const PROB = (SG.PROB = (function () {
    let v = T.map(function () {
      return 1 / 40;
    });
    const put = function (w, i, x) {
      const t = T[i];
      if (t.k === 'gojail') w[10] += x;
      else if (t.k === 'c' || t.k === 'x') {
        const deck = CARDS.filter(function (c) {
            return c.d === t.k && !c.fest;
          }),
          y = x / deck.length;
        deck.forEach(function (c) {
          const e = c.e[0];
          w[
            e === 'go'
              ? c.e[1]
              : e === 'jail'
                ? 10
                : e === 'rr'
                  ? nearest(i, RR)
                  : e === 'ut'
                    ? nearest(i, UT)
                    : e === 'back'
                      ? i - 3
                      : i
          ] += y;
        });
      } else w[i] += x;
    };
    for (let k = 0; k < 60; k++) {
      const w = T.map(function () {
        return 0;
      });
      v.forEach(function (x, i) {
        for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) put(w, (i + a + b) % 40, x / 36);
      });
      v = w;
    }
    return v;
  })());
  const D2 = (function () {
    const d = [];
    for (let a = 1; a < 7; a++) for (let b = 1; b < 7; b++) d[a + b] = (d[a + b] || 0) + 1 / 36;
    return d;
  })();
  const POWER = [0.95, 1.1, 1.15, 1.35, 1.25, 1.15, 1, 1.1]; // sức mạnh mỗi cụm khi có đủ bộ
  // tiền thuê trung bình p phải trả ở nước tới, và mức cao nhất trong tầm 2–12 ô
  const danger = (SG.danger = function (G, p) {
    let avg = 0,
      max = 0;
    for (let s = 2; s < 13; s++) {
      const i = (G.P[p].pos + s) % 40,
        r = T[i].price && G.owner[i] !== p ? SG.rent(G, i, s) : T[i].k === 'tax' ? T[i].amt : 0;
      avg += D2[s] * r;
      if (r > max) max = r;
    }
    return { avg: avg, max: max };
  });
  const topRent = function (G, p) {
    let m = 0;
    SG.LOTS.forEach(function (i) {
      if (G.owner[i] >= 0 && G.owner[i] !== p) m = Math.max(m, SG.rent(G, i, 7));
    });
    return m;
  };
  // bế tắc: hết đất trống mà nhiều vòng liền không ai lập bộ, xây nhà hay phá sản. 0 = bình thường … 1 = máy sẵn lòng đổi ngang giá
  const thaw = (SG.thaw = function (G) {
    return Math.max(0, Math.min(1, (G.still - 7) / 12));
  });
  // đủ bộ đáng giá bao nhiêu lần tiền đất: luật gốc thì đủ bộ mới được xây nên rất đáng; kiểu Sài Gòn chỉ còn thuê ×2 và biệt thự
  const FULL = function (G, k) {
    return G.rule.spot ? 1.5 * POWER[k] : 2.3 * POWER[k];
  };
  const reserve = function (G, p) {
    const lv = G.P[p].lv;
    const k = 1 - 0.6 * thaw(G);
    if (lv === 'easy') return 1500 * k;
    if (lv === 'medium') return Math.max(1200, Math.min(2800, topRent(G, p) * 0.35)) * k;
    const d = danger(G, p);
    return Math.max(200, Math.min(3000, d.avg * 1 + d.max * 0.05)) * k;
  };
  // khẩu vị nhân vật: chỉ lệch nhẹ khi mua và đấu giá
  const taste = function (G, p, i) {
    const C = SG.CHARS[G.P[p].ch],
      k = T[i].k === 'st' ? T[i].g : T[i].k;
    return C.like.indexOf(k) >= 0 ? 1 + C.w : 1;
  };
  // giá trị ô i với p khi mua lẻ: tính cả ghép bộ và chặn bộ đối thủ
  SG.lotValue = function (G, p, i) {
    const t = T[i],
      S = sib(i),
      mine = countOf(
        G,
        p,
        S.filter(function (x) {
          return x !== i;
        })
      ),
      lv = G.P[p].lv;
    let v;
    if (t.k === 'rr') v = t.price * (0.95 + 0.25 * mine);
    else if (t.k === 'ut') v = t.price * (0.75 + 0.35 * mine);
    else {
      v = t.price * (lv === 'easy' ? 0.95 : 0.6 + 0.4 * POWER[t.g]);
      if (mine === S.length - 1) v += t.price * (lv === 'easy' ? 0.5 : G.rule.spot ? 0.6 : 0.9) * POWER[t.g];
      else if (mine) v *= 1.15;
    }
    if (lv !== 'easy')
      for (let q = 0; q < G.n; q++)
        if (
          q !== p &&
          !G.P[q].out &&
          t.k === 'st' &&
          countOf(
            G,
            q,
            S.filter(function (x) {
              return x !== i;
            })
          ) ===
            S.length - 1
        ) {
          v += t.price * (G.rule.spot ? 0.25 : 0.4) * POWER[t.g];
          break;
        }
    return v * taste(G, p, i);
  };
  // giá trị toàn bộ tài sản của p với bảng chủ đất cho trước (để chấm giao dịch)
  function estate(G, own, p) {
    let v = 0;
    SETS.forEach(function (S, k) {
      const n = S.filter(function (i) {
        return own[i] === p;
      }).length;
      if (!n) return;
      const sum = S.reduce(function (s, i) {
        return s + (own[i] === p ? T[i].price : 0);
      }, 0);
      v += sum * (n === S.length ? FULL(G, k) : n === S.length - 1 ? 1.3 : 1.05);
      S.forEach(function (i) {
        if (own[i] === p) v += G.h[i] * T[i].build * 1.1;
      });
    });
    const r = countOf({ owner: own }, p, RR),
      u = countOf({ owner: own }, p, UT);
    v += [0, 2000, 4700, 8000, 12400][r] + [0, 1200, 3300][u];
    SG.LOTS.forEach(function (i) {
      if (own[i] === p && G.mort[i]) v -= mortVal(i) * 1.1;
    });
    return v;
  }
  // p được (dương) hay mất (âm) bao nhiêu sau giao dịch, đã trừ phần làm lợi cho đối phương
  function swing(G, o, p, lv) {
    const own = G.owner.slice(),
      q = p === o.to ? o.from : o.to,
      inn = p === o.to ? o.give : o.get,
      out = p === o.to ? o.get : o.give;
    o.give.lots.forEach(function (i) {
      own[i] = o.to;
    });
    o.get.lots.forEach(function (i) {
      own[i] = o.from;
    });
    const cash = inn.cash - out.cash,
      free = (inn.free - out.free) * 400;
    const me = estate(G, own, p) - estate(G, G.owner, p) + cash + free,
      it = estate(G, own, q) - estate(G, G.owner, q) - cash - free;
    const share = SG.alive(G).length === 2 ? 0.95 - 0.1 * thaw(G) : (lv === 'easy' ? 0.15 : 0.35) * (1 - 0.6 * thaw(G));
    const gross = estate(G, own, p) - estate(G, G.owner, p),
      lostSet = SETS.some(function (S, k) {
        return (
          hasSet(G, p, k) &&
          !S.every(function (i) {
            return own[i] === p;
          })
        );
      });
    return {
      net: me - share * Math.max(0, it),
      size: Math.max(500, Math.abs(gross) + inn.cash + out.cash),
      lostSet: lostSet
    };
  }
  // máy (o.to) chấm một đề nghị: nhận, từ chối, hoặc mặc cả thêm tiền
  SG.judge = function (G, o) {
    const p = o.to,
      lv = G.P[p].lv,
      s = swing(G, o, p, lv),
      margin = (lv === 'easy' ? 0 : 100) - s.size * 0.18 * thaw(G);
    const need = margin - s.net;
    if (s.lostSet) return { yes: false, mood: 0 };
    if (need <= 0) return { yes: true, mood: 1 };
    const mood = Math.max(0, Math.min(0.99, 1 - need / (s.size * 0.6)));
    if (lv === 'easy' || need > s.size * 0.35) return { yes: false, mood: mood };
    // xin bù tiền: giảm phần mình phải trả trước, còn thiếu thì người kia đưa thêm
    const share = SG.alive(G).length === 2 ? 1.75 : 1.35,
      ask = Math.ceil(need / share / 100) * 100 + 100;
    const c = JSON.parse(JSON.stringify(o)),
      cut = Math.min(c.get.cash, ask);
    c.get.cash -= cut;
    c.give.cash += ask - cut;
    for (let k = 0; k < 12 && !(swing(G, c, p, lv).net >= margin); k++) {
      if (c.get.cash >= 100) c.get.cash -= 100;
      else c.give.cash += 100;
    }
    if (SG.badTrade(G, c) || swing(G, c, p, lv).net < margin) return { yes: false, mood: mood };
    return { yes: false, mood: mood, counter: c };
  };

  /* ---------- Máy: hành động ---------- */
  // bán hoặc thế chấp để có đủ tiền: đất lẻ ít giá trị trước, bộ màu và nhà sau cùng
  function raise(G, p, need) {
    const lv = G.P[p].lv;
    for (let guard = 0; guard < 120 && G.P[p].cash < need; guard++) {
      const lots = SG.lotsOf(G, p).filter(function (i) {
        return !SG.whyNotMortgage(G, p, i);
      });
      const loss = function (i) {
        const t = T[i],
          own = t.k === 'st' && hasSet(G, p, t.g);
        return (
          (own ? 4000 : 0) +
          (lv === 'easy'
            ? t.price
            : SG.rent(G, i, 7) * PROB[i] * 400 -
              mortVal(i) * 0.4 +
              (t.k === 'st' && countOf(G, p, sib(i)) > 1 ? 500 : 0))
        );
      };
      lots.sort(function (a, b) {
        return loss(a) - loss(b);
      });
      const loose = lots.filter(function (i) {
        return T[i].k !== 'st' || !hasSet(G, p, T[i].g);
      });
      if (loose.length) {
        if (!SG.mortgage(G, p, loose[0]).ok) return false;
        continue;
      }
      const built = SG.lotsOf(G, p).filter(function (i) {
        return G.h[i] && SG.sellPlan(G, p, i).ok;
      });
      // bán nhà ở nấc lời ít nhất trước (nấc thứ 4, 5), giữ mốc 3 nhà
      built.sort(function (a, b) {
        const f = function (i) {
          const t = T[i];
          return ((t.rent[G.h[i]] - t.rent[G.h[i] - 1]) * PROB[i]) / t.build;
        };
        return f(a) - f(b);
      });
      if (built.length && (!lots.length || G.h[built[0]] > 3 || T[built[0]].build >= mortVal(lots[0]))) {
        if (!SG.sell(G, p, built[0]).ok) return false;
        continue;
      }
      if (lots.length) {
        if (!SG.mortgage(G, p, lots[0]).ok) return false;
        continue;
      }
      if (built.length) {
        if (!SG.sell(G, p, built[0]).ok) return false;
        continue;
      }
      return false;
    }
    return G.P[p].cash >= need;
  }

  /* ---------- Cố vấn cho người chơi: thiếu nợ thì thế chấp hay bán gì, rủng rỉnh thì chuộc ô nào. Thông tin công khai, không đổi ván ---------- */
  // tiền thuê trông đợi ở các ô S trong mỗi lượt tung của một đối thủ
  const income = function (G, S) {
    return S.reduce(function (s, i) {
      return s + SG.rent(G, i, 7) * PROB[i];
    }, 0);
  };
  // bản sao để làm thử qua đúng luật; coi như p đang bị đòi nợ nên lúc nào cũng được xoay tiền
  const sandbox = function (G, p) {
    return JSON.parse(
      JSON.stringify(Object.assign({}, G, { log: [], ev: [], offer: null, phase: 'debt', debts: [{ p: p }] }))
    );
  };
  /* Các chuỗi việc ra tiền. Ô lẻ, bến, tiện ích: mỗi ô một việc. Đủ bộ màu: bán đều từng nấc, hết nhà mới thế chấp, nên phải làm từ đầu chuỗi.
     Xây kiểu Sài Gòn thì mỗi ô phố là một chuỗi riêng.
     loss là thiệt hại ước tính bằng đồng, chung một thang cho mọi việc: tiền thuê mất trong chừng mười vòng, cộng nửa giá nhà mất hẳn
     hoặc 10% tiền chuộc, cộng quyền xây khi khoá một bộ, cộng 40đ để ít bước hơn thì hơn. Tụt dưới mốc 3 nhà (mốc sinh lời nhất) tính nặng
     thêm 30%; kho hết nhà làm sập cả bộ thì tính gấp 4 */
  function chains(G, p) {
    const span = 10 * (SG.alive(G).length - 1),
      out = [];
    const spot = G.rule.spot,
      groups = spot
        ? SG.lotsOf(G, p)
            .filter(function (i) {
              return T[i].k === 'st';
            })
            .map(function (i) {
              return [i];
            })
        : SETS.filter(function (S, k) {
            return hasSet(G, p, k);
          });
    groups.forEach(function (S) {
      const k = T[S[0]].g,
        full = hasSet(G, p, k),
        W = sandbox(G, p),
        lock = !full
          ? countOf(G, p, SETS[k]) > 1
            ? 60
            : 0
          : S.reduce(function (s, i) {
              return s + T[i].price * POWER[k] * 0.2;
            }, 0),
        fall = function (i) {
          const r = T[i].rent,
            h = W.h[i];
          return (h ? r[h] - (h > 1 ? r[h - 1] : r[0] * (full ? 2 : 1)) : r[0]) * PROB[i];
        },
        list = [];
      for (;;) {
        const built = S.filter(function (i) {
            return SG.sellPlan(W, p, i).ok;
          }),
          can = built.length
            ? built
            : S.filter(function (i) {
                return !SG.whyNotMortgage(W, p, i);
              });
        if (!can.length) break;
        const i = can.reduce(function (a, b) {
            return fall(b) < fall(a) ? b : a;
          }),
          from = W.h[i],
          whole = !!from && SG.sellPlan(W, p, i).whole,
          free = S.every(function (x) {
            return !W.mort[x];
          }),
          cash = W.P[p].cash,
          was = income(W, S);
        SG[from ? 'sell' : 'mortgage'](W, p, i);
        const gain = W.P[p].cash - cash,
          lost = (was - income(W, S)) * span;
        list.push({
          act: from ? 'sell' : 'mortgage',
          i: i,
          from: from,
          gain: gain,
          alone: G.rule.spot,
          tag: whole ? 'whole' : from > 3 ? 'trim4' : from ? 'sell3' : full ? 'set' : 'loose',
          loss: 40 + (from ? (lost + gain) * (whole ? 4 : from > 3 ? 1 : 1.3) : lost + gain * 0.1 + (free ? lock : 0))
        });
      }
      if (list.length) out.push(list);
    });
    SG.lotsOf(G, p).forEach(function (i) {
      const st = T[i].k === 'st';
      if (G.mort[i] || (st && (spot || hasSet(G, p, T[i].g)))) return;
      out.push([
        {
          act: 'mortgage',
          i: i,
          from: 0,
          gain: mortVal(i),
          tag: T[i].k === 'rr' ? 'station' : 'loose',
          loss: 40 + income(G, [i]) * span + mortVal(i) * 0.1 + (st && countOf(G, p, sib(i)) > 1 ? 60 : 0)
        }
      ]);
    });
    return out;
  }
  const ORDER = ['loose', 'station', 'set', 'trim4', 'sell3', 'whole'];
  // tổ hợp việc thu đủ `short` mà tổng thiệt hại nhỏ nhất, dư oan tính 15%. Quy hoạch động theo tờ 50đ: mọi khoản thu đều chia hết cho 50
  function cheapest(G, p, short) {
    const all = chains(G, p),
      goal = Math.ceil(short / 50),
      most = all.reduce(function (m, L) {
        return L.reduce(function (x, s) {
          return Math.max(x, s.gain / 50);
        }, m);
      }, 0),
      N = goal + most; // thu quá mức này thì chắc chắn bỏ bớt được một việc
    let best = new Array(N + 1).fill(Infinity);
    best[0] = 0;
    const took = all.map(function (L) {
      const next = best.slice(),
        how = new Array(N + 1).fill(0);
      let sum = 0,
        loss = 0;
      L.forEach(function (s, k) {
        sum += s.gain / 50;
        loss += s.loss;
        for (let t = sum; t <= N; t++)
          if (best[t - sum] + loss < next[t]) {
            next[t] = best[t - sum] + loss;
            how[t] = k + 1;
          }
      });
      best = next;
      return how;
    });
    let at = goal;
    for (let t = goal; t <= N; t++) if (best[t] + (t - goal) * 7.5 < best[at] + (at - goal) * 7.5) at = t;
    const pick = [];
    for (let j = all.length - 1; j >= 0; j--) {
      const L = all[j].slice(0, took[j][at]);
      if (!L.length) continue;
      pick.push(L);
      L.forEach(function (s) {
        at -= s.gain / 50;
      });
    }
    // dễ mất trước: đất lẻ, bến, đất trong bộ chưa xây, rồi mới tới nhà
    const rank = function (L) {
      return ORDER.indexOf(L[0].tag) * 100 + L[0].loss / L[0].gain;
    };
    return [].concat.apply(
      [],
      pick.sort(function (a, b) {
        return rank(a) - rank(b);
      })
    );
  }
  /* Kế hoạch gom đủ `need` cho p. ok = false khi bán và thế chấp hết vẫn thiếu (steps rỗng, totalGain là số gom được tối đa).
     summary: loose_first (không phải bán nhà), keep_3h (chỉ bán nhà từ căn thứ tư), keep_core (còn giữ trọn một bộ), last_resort, short_all */
  SG.rescuePlan = function (G, p, need) {
    const cash = G.P[p].cash,
      all = SG.liquid(G, p),
      plan = { ok: all >= need, need: need, short: need - cash, totalGain: 0, leftCash: 0, steps: [], summary: '' };
    if (plan.ok && plan.short > 0) {
      const S = sandbox(G, p),
        doIt = function (s) {
          const had = S.P[p].cash;
          // bộ khác vừa bán nhà làm kho đổi, cú bán này không còn như đã tính: thôi, tính lại từ đây
          if (s.act === 'sell' && SG.sellPlan(S, p, s.i).whole !== (s.tag === 'whole')) return false;
          if (!SG[s.act](S, p, s.i).ok) return false;
          plan.steps.push({ act: s.act, i: s.i, gain: S.P[p].cash - had, tag: s.tag, from: s.from, alone: s.alone });
          return S.P[p].cash < need;
        };
      for (let k = 0; k < 200 && S.P[p].cash < need; k++) cheapest(S, p, need - S.P[p].cash).every(doIt);
      // tính lại giữa chừng thì có khi dư ra một ô: khỏi cầm ô đó, các bước khác vẫn làm được như thường
      let spare = S.P[p].cash - need;
      for (let k = plan.steps.length - 1; k >= 0; k--)
        if (plan.steps[k].act === 'mortgage' && plan.steps[k].gain <= spare) spare -= plan.steps.splice(k, 1)[0].gain;
      const tags = plan.steps.map(function (s) {
        return s.tag;
      });
      plan.totalGain = need + spare - cash;
      plan.summary = !tags.some(function (t) {
        return /^(trim4|sell3|whole)$/.test(t);
      })
        ? 'loose_first'
        : tags.every(function (t) {
              return !/^(sell3|whole)$/.test(t);
            })
          ? 'keep_3h'
          : SETS.some(function (L, k) {
                return (
                  hasSet(G, p, k) &&
                  L.every(function (i) {
                    return (
                      !G.mort[i] &&
                      !plan.steps.some(function (s) {
                        return s.i === i;
                      })
                    );
                  })
                );
              })
            ? 'keep_core'
            : 'last_resort';
    } else if (plan.short > 0) {
      plan.totalGain = all - cash;
      plan.summary = 'short_all';
    }
    plan.leftCash = cash + plan.totalGain - need;
    return plan;
  };
  // ô đang thế chấp đáng chuộc nhất trong lượt của p: mở khoá quyền xây, rồi tới ô trong đủ bộ (thuê ×2), rồi ô thu tiền thuê khá nhất trên mỗi đồng chuộc
  SG.bestRedeem = function (G, p) {
    if (G.cur !== p || G.offer || !/^(roll|end)$/.test(G.phase)) return null;
    const RANK = ['unlock_set', 'set_x2', 'high_roi'];
    const list = SG.lotsOf(G, p)
      .filter(function (i) {
        return G.mort[i];
      })
      .map(function (i) {
        const full = T[i].k === 'st' && hasSet(G, p, T[i].g),
          alone = sib(i).every(function (x) {
            return x === i || !G.mort[x];
          }),
          back = Object.assign({}, G, {
            mort: G.mort.map(function (m, x) {
              return m && x !== i;
            })
          });
        return {
          i: i,
          cost: redeemCost(i),
          reason: full ? (alone && !G.rule.spot ? 'unlock_set' : 'set_x2') : 'high_roi',
          worth: (income(back, [i]) * (full ? POWER[T[i].g] : 1)) / redeemCost(i)
        };
      })
      .filter(function (x) {
        return G.P[p].cash - x.cost >= (x.reason === 'unlock_set' ? 0 : 1000);
      })
      .sort(function (a, b) {
        return RANK.indexOf(a.reason) - RANK.indexOf(b.reason) || b.worth - a.worth;
      });
    return list.length ? { i: list[0].i, cost: list[0].cost, reason: list[0].reason } : null;
  };

  function wantBuy(G, p, i) {
    const P = G.P[p],
      price = T[i].price,
      left = P.cash - price,
      val = SG.lotValue(G, p, i),
      key = val > price * 1.6;
    if (P.lv === 'easy') return left >= 1500 && !(price >= 1800 && rnd(G) < 0.5) && !(rnd(G) < 0.25);
    return left >= (key ? 0 : 1500 - freeLots(G) * 25);
  }
  function wantBid(G, p) {
    const A = G.auc,
      P = G.P[p],
      price = T[A.i].price;
    if (A.lim[p] < 0) {
      const v = SG.lotValue(G, p, A.i),
        wob = 1 + (rnd(G) - 0.5) * { easy: 0.2, medium: 0.14, hard: 0.1 }[P.lv];
      let lim = Math.min(v, price * { easy: 1, medium: 1.45, hard: 2 }[P.lv]) * wob * SG.CHARS[P.ch].auc;
      if (P.lv === 'easy') lim *= 0.8;
      const keep = v > price * 1.6 ? 200 : P.lv === 'hard' ? 500 : 900;
      A.lim[p] = Math.max(0, Math.min(lim, P.cash - keep));
      // nâng giá hù: đối thủ rất cần lô này thì đẩy giá lên một đoạn, nhưng không quá giá gốc
      if (P.lv === 'hard' && A.lim[p] < price * 0.9 && P.cash > price * 1.5) A.lim[p] = price * 0.9;
    }
    const next = A.bid + STEP;
    if (next > A.lim[p] || next > P.cash) return 0;
    let up = STEP;
    const gap = A.lim[p] - A.bid,
      r = rnd(G);
    if (gap > price * 0.5) up = r < 0.5 ? 500 : 300;
    else if (gap > 700 && r < 0.4) up = 300;
    return Math.min(Math.floor(A.lim[p] / STEP) * STEP, A.bid + up);
  }
  // lời thêm mỗi đồng bỏ ra khi xây thêm một nấc ở ô i
  function gainOf(G, i) {
    const t = T[i],
      h = G.h[i],
      now = h ? t.rent[h] : t.rent[0] * (hasSet(G, G.owner[i], t.g) ? 2 : 1);
    return ((t.rent[h + 1] - now) * PROB[i]) / t.build;
  }
  function wantBuild(G, p) {
    const P = G.P[p],
      lv = P.lv,
      C = SG.CHARS[P.ch],
      res = reserve(G, p) / C.build;
    const can = SG.LOTS.filter(function (i) {
      return T[i].k === 'st' && !SG.whyNotBuild(G, p, i);
    });
    if (!can.length) return -1;
    if (lv === 'easy') {
      const a = can.filter(function (i) {
        return G.h[i] < 3 || P.cash > 9000 - 5000 * thaw(G);
      });
      // kiểu Sài Gòn: lâu mới dừng đúng ô mình một lần, để dành và chần chừ như luật gốc thì cả bàn chẳng ai có nhà
      const keep = G.rule.spot ? 2000 : 3800;
      return a.length && P.cash - T[a[0]].build >= keep * (1 - 0.6 * thaw(G)) && rnd(G) < (G.rule.spot ? 0.8 : 0.5)
        ? a[Math.floor(rnd(G) * a.length)]
        : -1;
    }
    // giữ 4 nhà để kho cạn, đối thủ không xây được; giằng co 15 vòng, mình đã quá giàu hoặc họ hết tiền xây thì thôi, lên biệt thự kết liễu
    const locked =
      lv === 'hard' &&
      !G.rule.spot &&
      G.still < 15 &&
      G.bank.house <= 6 &&
      P.cash < SG.START * 2 &&
      SETS.some(function (S, k) {
        const o = G.owner[S[0]];
        return o >= 0 && o !== p && hasSet(G, o, k) && G.P[o].cash >= T[S[0]].build;
      });
    const ok = can.filter(function (i) {
      return (
        P.cash - T[i].build >= (G.h[i] < 3 ? res * (lv !== 'hard' ? 1 : G.rule.spot ? 0.4 : 0.7) : res * 1.3) &&
        !(locked && G.h[i] === 4)
      );
    });
    if (!ok.length) return -1;
    ok.sort(function (a, b) {
      const f = function (i) {
        return gainOf(G, i) * (G.h[i] < 3 ? 1.6 : 1) * (lv === 'medium' && T[i].g >= 3 && T[i].g <= 5 ? 1.3 : 1);
      };
      return f(b) - f(a);
    });
    return ok[0];
  }
  /* kho hết nhà phố, nhiều vòng không ai xây được gì: bán nhà ở các bộ rẻ, dồn cho một bộ lên hẳn biệt thự (mỗi biệt thự trả 4 nhà về kho).
     Làm trọn trong một lần, không đủ nhà hay tiền thì không bán gì cả */
  function regroup(G, p) {
    if (G.rule.spot || G.still < 10) return false; // đứng xa thì không xây được, dồn nhà vô ích
    const sum = function (S, f) {
      return S.reduce(function (s, i) {
        return s + f(i);
      }, 0);
    };
    const mine = SETS.filter(function (S, k) {
      return (
        hasSet(G, p, k) &&
        !S.some(function (i) {
          return G.mort[i];
        })
      );
    }).sort(function (a, b) {
      const worth = function (S) {
        return sum(S, function (i) {
          return T[i].rent[5] * PROB[i];
        });
      };
      return worth(b) - worth(a);
    });
    const at = mine.findIndex(function (S) {
      return S.some(function (i) {
        return G.h[i] < 5;
      });
    });
    if (at < 0) return false;
    const goal = mine[at],
      cost = sum(goal, function (i) {
        return (5 - G.h[i]) * T[i].build;
      });
    let need =
      sum(goal, function (i) {
        return Math.max(0, 4 - G.h[i]);
      }) - G.bank.house;
    if (need <= 0 || G.bank.hotel < goal.length || G.P[p].cash - cost < reserve(G, p)) return false;
    const from = [];
    for (let k = mine.length - 1; k > at && need > 0; k--) {
      const h = mine[k].map(function (i) {
        return G.h[i];
      });
      if (Math.max.apply(null, h) === 5) continue;
      while (need > 0 && Math.max.apply(null, h) > 0) {
        const j = h.indexOf(Math.max.apply(null, h));
        h[j]--;
        need--;
        from.push(mine[k][j]);
      }
    }
    if (need > 0) return false;
    from.forEach(function (i) {
      SG.sell(G, p, i);
    });
    for (;;) {
      const i = goal.reduce(function (x, y) {
        return G.h[y] < G.h[x] ? y : x;
      });
      if (G.h[i] === 5 || !SG.build(G, p, i).ok) return true;
    }
  }
  function wantRedeem(G, p) {
    const P = G.P[p],
      lots = SG.lotsOf(G, p).filter(function (i) {
        return G.mort[i];
      });
    if (!lots.length) return -1;
    const own = function (i) {
      return T[i].k === 'st' && hasSet(G, p, T[i].g);
    };
    lots.sort(function (a, b) {
      return (own(b) ? 1 : 0) - (own(a) ? 1 : 0) || PROB[b] * SG.lotValue(G, p, b) - PROB[a] * SG.lotValue(G, p, a);
    });
    const i = lots[0],
      res = P.lv === 'easy' ? 4000 : own(i) ? reserve(G, p) * 0.7 : reserve(G, p) + (P.lv === 'hard' ? 4000 : 2500);
    return P.cash - redeemCost(i) >= res ? i : -1;
  }
  // tìm một giao dịch có lợi cho p mà đối phương cũng có lý do nhận
  function findTrade(G, p) {
    const P = G.P[p],
      lv = P.lv,
      soft = thaw(G),
      out = [],
      cashFree = Math.max(0, P.cash - reserve(G, p) * 0.7);
    const mineOf = function (k) {
      return SETS[k].filter(function (i) {
        return G.owner[i] === p;
      });
    };
    const sellable = function (q, i) {
      return T[i].k !== 'st' || (!housed(G, i) && !hasSet(G, q, T[i].g));
    };
    SETS.forEach(function (S, k) {
      if (hasSet(G, p, k) || !mineOf(k).length) return;
      const need = S.filter(function (i) {
          return G.owner[i] !== p;
        }),
        whole = need.every(function (i) {
          return G.owner[i] === G.owner[need[0]];
        });
      // bình thường chỉ hỏi khi một người giữ hết phần còn thiếu; bế tắc thì gom dần từng ô
      if (whole) ask(S, k, need);
      else if (soft)
        need.forEach(function (i) {
          ask(S, k, [i]);
        });
    });
    function ask(S, k, miss) {
      const q = G.owner[miss[0]];
      if (
        q < 0 ||
        miss.some(function (i) {
          return !sellable(q, i);
        })
      )
        return;
      const wants = SG.lotsOf(G, p).filter(function (i) {
        return sellable(p, i) && T[i].g !== k;
      });
      wants.sort(function (a, b) {
        return countOf(G, q, sib(b)) / sib(b).length - countOf(G, q, sib(a)) / sib(a).length;
      });
      [[]]
        .concat(
          wants.slice(0, 4).map(function (x) {
            return [x];
          }),
          wants.length > 1 ? [[wants[0], wants[1]]] : []
        )
        .forEach(function (give) {
          const o = { from: p, to: q, give: { cash: 0, lots: give, free: 0 }, get: { cash: 0, lots: miss, free: 0 } };
          const its = G.P[q].lv === 'easy' ? 'easy' : 'medium',
            aim = q === 0 ? 'medium' : its;
          // bù tiền tới mức đối phương vừa chịu
          for (let c = 0; c <= cashFree; c += 200) {
            o.give.cash = c;
            const w = swing(G, o, q, q === 0 ? aim : G.P[q].lv);
            if (w.lostSet) return;
            if (w.net >= (q === 0 ? 200 : 250) - w.size * 0.18 * soft) break;
          }
          const w = swing(G, o, q, q === 0 ? aim : G.P[q].lv);
          if (w.net < 100 - w.size * 0.18 * soft) return;
          if (!give.length && !o.give.cash) return;
          const s = swing(G, o, p, lv);
          if (s.lostSet || SG.badTrade(G, o) || s.net < (lv === 'hard' ? 300 : 600) * (1 - soft)) return;
          if (G.no[tradeKey(o)] != null && G.round - G.no[tradeKey(o)] < 5) return;
          out.push({ o: o, net: s.net });
        });
    }
    out.sort(function (a, b) {
      return b.net - a.net;
    });
    return out.length ? out[0].o : null;
  }
  // chọn ô mở Lễ Hội: nơi thu được nhiều nhất
  function bestFest(G, p) {
    return SG.festLots(G, p).sort(function (a, b) {
      return SG.rent(G, b, 7) * PROB[b] - SG.rent(G, a, 7) * PROB[a];
    })[0];
  }
  // ở lại khám hay ra: đầu ván ra sớm để mua đất, cuối ván ở lại né tiền thuê
  function leaveJail(G, p) {
    const P = G.P[p],
      d = danger(G, p),
      open = freeLots(G);
    if (P.lv === 'easy') return P.jail > 1 || rnd(G) < 0.5;
    if (P.lv === 'medium') return open > 5 || d.max < 1500;
    let gain = 0;
    for (let s = 2; s < 13; s++) {
      const i = (10 + s) % 40;
      if (T[i].price && G.owner[i] < 0) gain += D2[s] * Math.min(T[i].price, SG.lotValue(G, p, i)) * 0.45;
    }
    return gain + 150 > d.avg;
  }
  function bestSpot(G, p, list) {
    const P = G.P[p],
      score = function (i) {
        const t = T[i],
          pass = i < P.pos ? SALARY : 0;
        if (t.price) {
          if (G.owner[i] < 0) return pass + (P.cash >= t.price ? SG.lotValue(G, p, i) - t.price * 0.6 : 0);
          return pass - (G.owner[i] === p ? 0 : SG.rent(G, i, G.sum));
        }
        return (
          pass +
          (t.k === 'tax'
            ? -t.amt
            : t.k === 'gojail'
              ? freeLots(G) > 5
                ? -900
                : 200
              : t.k === 'go'
                ? 100
                : t.k === 'park'
                  ? G.pot || 50
                  : 100)
        );
      };
    return list.slice().sort(function (a, b) {
      return score(b) - score(a);
    })[0];
  }

  /* Máy (hoặc người p trong test) làm đúng một việc. Trả false nếu chưa tới lượt p. */
  SG.aiStep = function (G, p) {
    if (SG.actor(G) !== p) return false;
    const P = G.P[p];
    if (G.offer) {
      SG.answer(G, SG.judge(G, G.offer).yes);
      return true;
    }
    switch (G.phase) {
      case 'buy': {
        const i = P.pos;
        if (wantBuy(G, p, i) && P.cash >= T[i].price) SG.buy(G);
        else SG.decline(G);
        return true;
      }
      case 'auction': {
        const a = wantBid(G, p);
        if (a) SG.bid(G, p, a);
        else SG.pass(G, p);
        return true;
      }
      case 'mort':
        SG.keepMort(G, P.lv !== 'easy' && P.cash - redeemCost(G.mq[0].i) > reserve(G, p) + 1000);
        return true;
      case 'debt': {
        const d = G.debts[0];
        if (SG.liquid(G, p) >= d.amt && raise(G, p, d.amt)) SG.payDebt(G);
        else SG.bankrupt(G);
        return true;
      }
      case 'fest':
        SG.setFest(
          G,
          P.lv === 'easy' ? SG.festLots(G, p)[Math.floor(rnd(G) * SG.festLots(G, p).length)] : bestFest(G, p)
        );
        return true;
      case 'bus': {
        const s = SG.busSteps(G);
        SG.bus(
          G,
          P.lv === 'easy'
            ? s[Math.floor(rnd(G) * s.length)]
            : (bestSpot(
                G,
                p,
                s.map(function (x) {
                  return (P.pos + x) % 40;
                })
              ) -
                P.pos +
                40) %
                40
        );
        return true;
      }
      case 'any':
        SG.goAny(
          G,
          bestSpot(
            G,
            p,
            T.map(function (t) {
              return t.i;
            }).filter(function (i) {
              return i !== P.pos;
            })
          )
        );
        return true;
    }
    // trong lượt mình: chuộc, xây, gạ đổi đất, rồi mới tung hoặc xong lượt
    let i = wantRedeem(G, p);
    if (i >= 0 && SG.redeem(G, p, i).ok) return true;
    i = wantBuild(G, p);
    if (i >= 0 && SG.build(G, p, i).ok) return true;
    if (regroup(G, p)) return true;
    if (P.wait <= 0 && (P.lv !== 'easy' || thaw(G))) {
      P.wait = SG.CHARS[P.ch].deal;
      const o = findTrade(G, p);
      if (o) {
        const r = SG.propose(G, o);
        if (r.counter && swing(G, r.counter, p, P.lv).net > 300 && r.counter.give.cash <= P.cash - 500)
          SG.propose(G, r.counter);
        return true;
      }
    }
    if (G.phase === 'end') {
      SG.endTurn(G);
      return true;
    }
    if (P.jail) {
      const go = leaveJail(G, p);
      if (go && P.free.length) {
        SG.useFree(G);
        return true;
      }
      if (go && P.cash >= FINE + (P.lv === 'easy' ? 500 : 0)) {
        SG.payJail(G);
        return true;
      }
    }
    SG.roll(G);
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
