// Finds moves on a tile board, scores them, and looks ahead to pick the strongest
const WBV = {
    A: 1,
    B: 4,
    C: 4,
    D: 2,
    E: 1,
    F: 4,
    G: 3,
    H: 3,
    I: 1,
    J: 10,
    K: 5,
    L: 2,
    M: 4,
    N: 2,
    O: 1,
    P: 4,
    Q: 10,
    R: 1,
    S: 1,
    T: 1,
    U: 2,
    V: 5,
    W: 4,
    X: 8,
    Y: 3,
    Z: 10,
  },
  WBVAL = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => WBV[c]),
  WBALL = 35;
// the top-left quarter of each board, middle row and column included. The rest is a mirror image. d=DL t=TL D=DW T=TW
// a quarter of each layout (the rest is mirrored). S is the Superscore board: W = QW, L = QL, M = a ? square (a surprise, no bonus of its own)
const WBQ = {
  15: ['...T..t.', '..d..D..', '.d..d...', 'T..t...D', '..d...d.', '.D...t..', 't...d...', '...D....'],
  11: ['t.T...', '.D...D', 'T.t.d.', '...t..', '..d...', '.D....'],
  S: ['..W...L.', '.M...T..', 'W...d...', '...M...D', '..d...t.', '.T...M..', 'L...t...', '...D....'],
};
const wbBonus = (n, lay = n) => {
  const h = (n - 1) / 2,
    m = { '.': '', d: 'DL', t: 'TL', D: 'DW', T: 'TW', W: 'QW', L: 'QL', M: 'MY' },
    Q = WBQ[lay] || WBQ[n];
  return Array.from({ length: n * n }, (_, i) => {
    const r = Math.floor(i / n),
      c = i % n;
    return m[Q[r > h ? n - 1 - r : r][c > h ? n - 1 - c : c]];
  });
};
// words as a letter tree: kid = first next letter, sib = the next choice at the same spot, end = 1 common word, 2 less common
// words the game is likely to take that the lists don't have: plurals of the extra Words With Friends words (FORCEOUT is there, FORCEOUTS wasn't).
// Only used for what your opponent might play, never for what WordWise tells you to play
function wbGuess(extra, known) {
  const out = [];
  for (const w of extra) {
    if (w.length > 13 || /S$|ED$|ING$|LY$|EST$|IC$|OUS$|FUL$|ISH$/.test(w)) continue;
    const p = /(CH|SH|X|Z)$/.test(w) ? w + 'ES' : /[^AEIOU]Y$/.test(w) ? w.slice(0, -1) + 'IES' : w + 'S';
    if (!known.has(p)) out.push(p);
  }
  return out;
}
function wbTree(com, rar) {
  const rare = new Set(rar),
    ws = [...new Set([...com, ...rar])].sort();
  let size = 1,
    p = '';
  const lcp = (a, b) => {
    let n = 0;
    while (n < a.length && n < b.length && a[n] === b[n]) n++;
    return n;
  };
  for (const w of ws) {
    size += w.length - lcp(p, w);
    p = w;
  }
  const ch = new Uint8Array(size),
    end = new Uint8Array(size),
    kid = new Int32Array(size),
    sib = new Int32Array(size),
    path = [0];
  let id = 1;
  p = '';
  for (const w of ws) {
    let n = lcp(p, w);
    for (let i = n; i < w.length; i++) {
      if (i === n && p.length > n) sib[path[n + 1]] = id;
      else kid[path[i]] = id;
      ch[id] = w.charCodeAt(i) - 65;
      path[i + 1] = id++;
    }
    end[path[w.length]] = rare.has(w) ? 2 : 1;
    path.length = w.length + 1;
    p = w;
  }
  const step = (nd, l) => {
    let k = kid[nd];
    while (k && ch[k] !== l) k = sib[k];
    return k;
  };
  return {
    ch,
    end,
    kid,
    sib,
    step,
    has: w => {
      let nd = 0;
      for (let i = 0; i < w.length; i++) if (!(nd = step(nd, w.charCodeAt(i) - 65))) return 0;
      return end[nd];
    },
  };
}
// b = squares ('' empty, 'A' a tile, 'a' a blank tile standing for A)
// what each empty square allows because of the letters on its other two sides, and what those letters are worth. Worked out once per board
// pts (optional): {cell:[points of a tile on the board, when it's worth more than usual], tiles:[[letter or ?, points or null], one per rack tile]}. ice (optional): squares your opponent can't play on
// a ? square (Mystery Tile) gives one surprise when you play on it. The game lists nine: DL, TL, QL, DW, TW, QW, Points Plus (+10 to the move),
// Powerful Tile (+10 to one rack letter) and Fire Tile (+5 to three rack letters for 3 turns). The last two add nothing to this move, so a move's
// points count no bonus: the least it can score. Smart pick counts what a ? is worth on average ('MV').
// The game doesn't publish the odds: each is taken as equally likely, except QW, which players say is rare (a fifth as likely)
const WBMQ = 0.2,
  WBMN = 8 + WBMQ,
  WBMW = 1 + (1 + 2 + 3 * WBMQ) / WBMN,
  WBML = 1 + (1 + 2 + 3) / WBMN / WBMW; // average word and letter multipliers
const WBMNOW = 10 / WBMN,
  WBMLATER = 20 / WBMN; // average flat points: now (+10), and later from the rack boosts (about 9 and 11, since not every boosted letter gets played in time)
// ? squares at their average: bx is the board to score on, and add gives the flat points for a move. The rack boosts only count if that player moves again
const wbMyst = (bon, on = bon.includes('MY')) => ({
  on,
  bx: on ? bon.map(x => (x === 'MY' ? 'MV' : x)) : bon,
  add: (put, again) =>
    on ? put.filter(([i]) => bon[i] === 'MY').length * (WBMNOW + (again ? WBMLATER : 0)) : 0,
});
const wbLM = x => (x === 'DL' ? 2 : x === 'TL' ? 3 : x === 'QL' ? 4 : x === 'MV' ? WBML : 1),
  wbWM = x => (x === 'DW' ? 2 : x === 'TW' ? 3 : x === 'QW' ? 4 : x === 'MV' ? WBMW : 1);
function wbPrep(n, b, bon, T, pts) {
  const N = n * n,
    L = new Int8Array(N),
    val = new Uint8Array(N),
    MA = bon.includes('MV') ? Float64Array : Uint8Array,
    lm = new MA(N),
    wm = new MA(N),
    cv = pts && pts.cell;
  let empty = true;
  for (let i = 0; i < N; i++) {
    const c = b[i];
    L[i] = c ? c.toUpperCase().charCodeAt(0) - 65 : -1;
    if (c) {
      empty = false;
      val[i] = c < 'a' ? (cv && cv[i]) || WBVAL[L[i]] : 0;
    }
    const x = bon[i];
    lm[i] = wbLM(x);
    wm[i] = wbWM(x);
  }
  const dirs = [0, 1].map(d => {
    const go = d ? n : 1,
      side = d ? 1 : n,
      mask = new Int32Array(N).fill(-1),
      sum = new Int32Array(N).fill(-1),
      near = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (L[i] >= 0) continue;
      const p = d ? Math.floor(i / n) : i % n,
        o = d ? i % n : Math.floor(i / n);
      if ((p > 0 && L[i - go] >= 0) || (p < n - 1 && L[i + go] >= 0)) near[i] = 1;
      let a = i,
        k = o;
      while (k > 0 && L[a - side] >= 0) {
        a -= side;
        k--;
      }
      let z = i,
        q = o;
      while (q < n - 1 && L[z + side] >= 0) {
        z += side;
        q++;
      }
      if (a === z) {
        if (empty && i === (N - 1) / 2) near[i] = 1;
        continue;
      }
      near[i] = 1;
      let s = 0,
        nd = 0,
        ok = 1;
      for (let x = a; x < i; x += side) {
        s += val[x];
        if (ok && !(nd = T.step(nd, L[x]))) ok = 0;
      }
      for (let x = i + side; x <= z; x += side) s += val[x];
      let m = 0;
      if (ok)
        for (let e = T.kid[nd]; e; e = T.sib[e]) {
          let y = e;
          for (let x = i + side; x <= z && y; x += side) y = T.step(y, L[x]);
          if (y && T.end[y]) m |= 1 << T.ch[e];
        }
      mask[i] = m;
      sum[i] = s;
    }
    return { go, mask, sum, near };
  });
  return { n, L, val, lm, wm, dirs };
}
// A boosted tile (Fire Tile, Powerful Tile) is a letter with its points after it: a hand of A6 and A holds one A worth 6 and one worth the usual.
// Hands keep that through the whole look-ahead, so only that copy is worth more: not the others, not ones drawn later, and not once it's played or swapped
const wbH = c => (c[0] === '?' ? 26 : c.charCodeAt(0) - 65),
  wbBase = c => (c[0] === '?' ? 0 : WBV[c[0]]);
const wbTok = (rack, pts) => {
  const left = pts && pts.tiles ? pts.tiles.slice() : [];
  return [...rack].map(c => {
    const j = left.findIndex(t => t[0] === c);
    if (j < 0) return c;
    const p = left.splice(j, 1)[0][1];
    return p != null && p !== wbBase(c) ? c + p : c;
  });
};
// for each letter that has a boosted copy in this hand, the values of its copies, as [points, how many], dearest first
const wbTv = rack => {
  let tv = null;
  for (const c of rack)
    if (c.length > 1) {
      tv = tv || Array(27).fill(null);
      tv[wbH(c)] = new Map();
    }
  if (!tv) return null;
  for (const c of rack) {
    const m = tv[wbH(c)];
    if (m) {
      const p = c.length > 1 ? +c.slice(1) : wbBase(c);
      m.set(p, (m.get(p) || 0) + 1);
    }
  }
  return tv.map(m => m && [...m].sort((a, z) => z[0] - a[0]));
};
// the board's points after a move: a boosted tile stays worth more once it's down
const wbCell = (pts, put, pv) => {
  let o = pts;
  if (pv)
    put.forEach(([i, c], j) => {
      if (c < 'a' && pv[j] !== WBV[c]) {
        if (o === pts) o = { ...pts, cell: pts && pts.cell ? pts.cell.slice() : [] };
        o.cell[i] = pv[j];
      }
    });
  return o;
};
// tries every move that starts on one line. out(score,line,start,d,put,length,node) is called for each
// ice: squares this player can't use. tv (from wbTv): the values of each copy, for letters with a boosted one. Each is tried, so a boosted copy goes where it scores most
function wbLine(P, T, have, hand, d, line, out, ice = null, tv = null) {
  const pv = [];
  const { n, L, val, lm, wm } = P,
    { go, mask, sum, near } = P.dirs[d],
    { ch, end, kid, sib, step } = T,
    base = d ? line : line * n,
    put = [];
  let x = 0,
    s = 0;
  const walk = (nd, k, used, main, mult, extra) => {
    const i = base + k * go,
      open = k < n && L[i] < 0;
    if ((k === n || open) && end[nd] && used && k > x && k - s > 1)
      out(main * mult + extra + (used === 7 ? WBALL : 0), line, s, d, put, k - s, nd, pv);
    if (k === n) return;
    if (!open) {
      const t = step(nd, L[i]);
      if (t) walk(t, k + 1, used, main + val[i], mult, extra);
      return;
    }
    if (used === hand || (ice && ice[i])) return;
    const mk = mask[i],
      sm = sum[i],
      w = wm[i];
    for (let e = kid[nd]; e; e = sib[e]) {
      const l = ch[e];
      if (!((mk >> l) & 1)) continue;
      if (have[l]) use(l, i * 64 + l, WBVAL[l], e, i, k, used, main, mult, extra, sm, w);
      if (have[26]) use(26, i * 64 + 32 + l, 0, e, i, k, used, main, mult, extra, sm, w);
    }
  };
  // puts one tile (letter h) on square i: once, or once for each different value its copies have
  const one = (h, code, p, e, i, k, used, main, mult, extra, sm, w) => {
    const v = p * lm[i];
    have[h]--;
    put.push(code);
    pv.push(p);
    walk(e, k + 1, used + 1, main + v, mult * w, extra + (sm >= 0 ? (sm + v) * w : 0));
    pv.pop();
    put.pop();
    have[h]++;
  };
  const use = (h, code, p, e, i, k, used, main, mult, extra, sm, w) => {
    const opts = tv && tv[h];
    if (!opts) {
      one(h, code, p, e, i, k, used, main, mult, extra, sm, w);
      return;
    }
    for (const o of opts)
      if (o[1]) {
        o[1]--;
        one(h, code, o[0], e, i, k, used, main, mult, extra, sm, w);
        o[1]++;
      }
  };
  for (s = 0; s < n; s++) {
    if (s > 0 && L[base + (s - 1) * go] >= 0) continue;
    // how many tiles until the word touches something? Skip starts that can't get there
    let need = 0;
    x = s;
    while (x < n && L[base + x * go] < 0 && !near[base + x * go]) {
      need++;
      x++;
    }
    if (x === n || need + (L[base + x * go] < 0 ? 1 : 0) > hand) continue;
    walk(0, s, 0, 0, 1, 0);
  }
}
const wbHand = rack => {
  const h = new Int8Array(27);
  for (const c of rack) h[wbH(c)]++;
  return h;
};
const wbPut = put => put.map(v => [v >> 6, String.fromCharCode((v & 32 ? 97 : 65) + (v & 31))]);
// all the good moves, best first. Calls rest() now and then so the page stays responsive, and stops if that gives true
// only (optional): a set of squares. Then only moves that put a tile on one of them are kept, however few points they score
async function wbFind(n, b, bon, rack, T, rest, pts, only) {
  const P = wbPrep(n, b, bon, T, pts),
    have = wbHand(rack),
    tv = wbTv(wbTok(rack, pts)),
    best = new Map(),
    B = b.map(c => c.toUpperCase());
  let min = 0;
  const out = (score, line, s, d, put, len, nd, pv) => {
    if (score <= min || (only && !put.some(v => only.has(v >> 6)))) return;
    const go = d ? n : 1,
      at = (d ? line : line * n) + s * go,
      nw = new Map(put.map(v => [v >> 6, String.fromCharCode(65 + (v & 31))]));
    let w = '';
    for (let k = 0; k < len; k++) w += nw.get(at + k * go) || B[at + k * go];
    const key = d + ',' + at + ',' + w,
      o = best.get(key);
    if (o && o.score >= score) return;
    best.set(key, {
      w,
      d,
      r: Math.floor(at / n),
      c: at % n,
      score,
      put: wbPut(put),
      pv: pv.slice(),
      rare: T.end[nd] === 2,
    });
    if (best.size > 1200) {
      const z = [...best].sort((x, y) => y[1].score - x[1].score).slice(0, 300);
      best.clear();
      z.forEach(([k, v]) => best.set(k, v));
      min = z[299][1].score;
    }
  };
  for (let d = 0; d < 2; d++)
    for (let line = 0; line < n; line++) {
      if (rest && (await rest())) return null;
      wbLine(P, T, have, rack.length, d, line, out, null, tv);
    }
  // one tile that makes words both ways is found twice. Keep one, with the longer word as its name
  const seen = new Map();
  for (const m of best.values()) {
    if (m.put.length > 1) {
      seen.set(m, m);
      continue;
    }
    const k = m.put[0].join('').toUpperCase(),
      o = seen.get(k);
    if (!o || m.score > o.score || (m.score === o.score && m.w.length > o.w.length)) seen.set(k, m);
  }
  return [...seen.values()].sort(
    (a, z) => z.score - a.score || z.w.length - a.w.length || (a.w < z.w ? -1 : 1),
  );
}
// only the single best move, as fast as possible
// pv: the points of each tile it puts down. ice: squares this player can't use
function wbTop(P, rack, T, ice = null) {
  const have = wbHand(rack),
    tv = wbTv(rack);
  let top = 0,
    put = null,
    dir = 0,
    pv = null;
  const out = (s, l, a, d, p, len, nd, v) => {
    if (s > top) {
      top = s;
      put = p.slice();
      pv = v.slice();
      dir = d;
    }
  };
  for (let d = 0; d < 2; d++)
    for (let l = 0; l < P.n; l++) wbLine(P, T, have, rack.length, d, l, out, ice, tv);
  return put && { score: top, put: wbPut(put), pv, d: dir };
}
// Zynga's rule for Tile Freeze: playing on a frozen square yourself cancels the whole freeze
const wbThaw = (ice, put) => (ice && put.some(([i]) => ice[i]) ? null : ice);
// ---- the exact endgame: the bag is empty, so both racks are known. Every plan is searched (all tiles at once, one at a time, passing),
// each side choosing what's best for it, and the result is the final margin. Up to WBALLSPOTS tiles, every spot is tried too
const WBALLSPOTS = 6;
function wbCands(P, rack, T, cap, ice = null) {
  const have = wbHand(rack),
    tv = wbTv(rack),
    by = new Map();
  const out = (s, l, a, d, p, len, nd, pv) => {
    let k = '';
    for (const c of p) k += c & 32 ? '?' : String.fromCharCode(65 + (c & 31));
    k = [...k].sort().join('');
    let g = by.get(k);
    if (!g) {
      g = [];
      by.set(k, g);
    }
    // the same tiles on the same squares, with the dearer copy in the better spot, is the one to keep
    if (tv) {
      const at = d + ':' + p.join(),
        j = g.findIndex(x => x.at === at);
      if (j >= 0) {
        if (g[j].score >= s) return;
        g.splice(j, 1);
      }
    }
    if (g.length < cap || s > g[g.length - 1].score) {
      g.push({ score: s, put: wbPut(p), pv: pv.slice(), d, key: k, at: tv ? d + ':' + p.join() : '' });
      g.sort((x, y) => y.score - x.score);
      if (g.length > cap) g.pop();
    }
  };
  for (let d = 0; d < 2; d++)
    for (let l = 0; l < P.n; l++) wbLine(P, T, have, rack.length, d, l, out, ice, tv);
  return [...by.values()].flat();
}
// what's left of a hand after a move. pv says which copy went, if some are boosted. Without it the usual copies go first
const wbLeft = (rack, put, pv) => {
  const a = [...rack];
  put.forEach(([, c], j) => {
    const l = c >= 'a' ? '?' : c,
      p = pv ? pv[j] : wbBase(l);
    let k = a.indexOf(p !== wbBase(l) ? l + p : l);
    if (k < 0) k = a.findIndex(x => x[0] === l);
    if (k >= 0) a.splice(k, 1);
  });
  return a;
};
// the copies to give up when swapping these letters. With two E's, the one worth less goes
const wbGive = (hand, letters) => {
  const a = [...hand],
    worth = t => (t.length > 1 ? +t.slice(1) : wbBase(t));
  return letters.map(c => {
    let k = -1;
    a.forEach((t, i) => {
      if (t[0] === c && (k < 0 || worth(t) < worth(a[k]))) k = i;
    });
    return a.splice(k, 1)[0];
  });
};
// what's left of a hand after swapping exactly these copies
const wbKept = (hand, out) => {
  const a = [...hand];
  for (const t of out) a.splice(a.indexOf(t), 1);
  return a;
};
// Returns the moves in the order given. cut: a better move was already found, so the search stopped at a reply that makes this one worse.
// Its v is then the most you could get, not what you will get. finish(e, until) searches a cut move completely.
// reaches(e, goal, until) only finds out whether it gets you to goal, which is much quicker. If it does, least is what you're sure of
// ice: squares they can't play on. turns: how many turns the game has after your move (event games stop after a set number).
// When the turns run out, letters still held count for nothing, and neither does going out on the very last turn
async function wbEnd(
  n,
  b,
  bon,
  T,
  pts,
  mine,
  theirs,
  moves,
  rest,
  until,
  deep = 8,
  ice = null,
  turns = Infinity,
) {
  let tick = 0;
  const To = T.op || T; // their moves may use words the game probably takes
  // how many spots to try for each set of tiles. With 7 or 8 tiles left, trying them all takes too long on a phone. In 21 test end games the limit
  // changed 7 of 624 margins, and never the best move
  const all = mine.length + theirs.length <= WBALLSPOTS,
    capMe = all ? 999 : deep > 4 ? 5 : 2,
    capYou = all ? 999 : deep > 4 ? 6 : 1;
  // past the searched turns, each side plays its best-scoring move until someone goes out (or both pass)
  const tail = (nb, me, you, turn, pts, ice, turns) => {
    let v = 0,
      passes = 0;
    const line = [];
    for (let k = 0; k < Math.min(16, turns); k++) {
      const TT = turn ? T : To,
        P = wbPrep(n, nb, bon, TT, pts),
        hand = turn ? me : you,
        t = wbTop(P, hand, TT, turn ? null : ice);
      if (!t) {
        line.push({ you: !!turn, pass: true });
        if (++passes > 1) break;
      } else {
        passes = 0;
        nb = nb.slice();
        t.put.forEach(([i, c]) => (nb[i] = c));
        pts = wbCell(pts, t.put, t.pv);
        if (turn) ice = wbThaw(ice, t.put);
        const left = wbLeft(hand, t.put, t.pv);
        v += (turn ? 1 : -1) * t.score;
        const e = { you: !!turn, w: wbMain(n, nb, t.put, t.d), score: t.score };
        line.push(e);
        if (turn) me = left;
        else you = left;
        if (!left.length && k + 1 < turns) {
          const o = wbWorth(turn ? you : me);
          v += (turn ? 2 : -2) * o;
          e.out = o;
          break;
        }
      }
      turn = 1 - turn;
    }
    return { v, line };
  };
  // the same position often comes up again with the moves in another order
  const known = new Map(),
    spot = (nb, me, you, turn, passes, depth, pts, ice, turns) =>
      [
        turn,
        passes,
        depth,
        !!ice,
        turns,
        me.slice().sort().join(''),
        you.slice().sort().join(''),
        nb.join(),
        pts && pts.cell ? pts.cell.join() : '',
      ].join('|');
  // value: (your points - theirs) from here to the end; turn 1 = yours. It's exact between alpha and beta. At or below alpha it's the most it could be,
  // at or above beta the least
  const search = async (nb, me, you, turn, passes, depth, alpha, beta, pts, ice, turns) => {
    if (turns <= 0) return { v: 0, line: [] };
    const key = spot(nb, me, you, turn, passes, depth, pts, ice, turns),
      k = known.get(key);
    if (k && ((k.lo < k.v && k.v < k.hi) || (k.v <= k.lo && k.v <= alpha) || (k.v >= k.hi && k.v >= beta)))
      return k;
    const r = await look(nb, me, you, turn, passes, depth, alpha, beta, pts, ice, turns);
    known.set(key, { v: r.v, line: r.line, lo: depth ? alpha : -1e9, hi: depth ? beta : 1e9 });
    return r;
  };
  const look = async (nb, me, you, turn, passes, depth, alpha, beta, pts, ice, turns) => {
    if (++tick % 40 === 0 && rest && (await rest())) throw 0;
    if (performance.now() > until) throw 1;
    if (depth === 0) return tail(nb, me, you, turn, pts, ice, turns);
    const P = wbPrep(n, nb, bon, turn ? T : To, pts),
      hand = turn ? me : you,
      ms = turn ? wbCands(P, hand, T, capMe) : wbCands(P, hand, To, capYou, ice);
    let best = turn ? -1e9 : 1e9,
      bl = null;
    for (const m of [...ms.sort((x, y) => y.score - x.score), null]) {
      let v, line;
      if (!m) {
        if (passes >= 1) {
          v = 0;
          line = [{ you: !!turn, pass: true }];
        } else {
          const r = await search(
            nb,
            me,
            you,
            1 - turn,
            passes + 1,
            depth - 1,
            alpha,
            beta,
            pts,
            ice,
            turns - 1,
          );
          v = r.v;
          line = [{ you: !!turn, pass: true }, ...r.line];
        }
      } else {
        const b2 = nb.slice();
        m.put.forEach(([i, c]) => (b2[i] = c));
        const left = wbLeft(hand, m.put, m.pv),
          sg = turn ? 1 : -1,
          w = wbMain(n, b2, m.put, m.d);
        if (!left.length && turns > 1) {
          const o = wbWorth(turn ? you : me);
          v = sg * (m.score + 2 * o);
          line = [{ you: !!turn, w, score: m.score, out: o }];
        } else {
          const gain = sg * m.score,
            r = await search(
              b2,
              turn ? left : me,
              turn ? you : left,
              1 - turn,
              0,
              depth - 1,
              alpha - gain,
              beta - gain,
              wbCell(pts, m.put, m.pv),
              turn ? wbThaw(ice, m.put) : ice,
              turns - 1,
            );
          v = gain + r.v;
          line = [{ you: !!turn, w, score: m.score }, ...r.line];
        }
      }
      if (turn ? v > best : v < best) {
        best = v;
        bl = line;
      }
      if (turn) alpha = Math.max(alpha, v);
      else beta = Math.min(beta, v);
      if (beta <= alpha) break;
    }
    return { v: best, line: bl };
  };
  // one of your moves, against every kind of plan they could follow: all their tiles at once, starting with one set, or passing.
  // Stops at the first reply that leaves you with less than floor. From enough up, all that matters is that it's no less than that
  const judge = async (m, floor, enough = 1e9) => {
    const b2 = b.slice();
    m.put.forEach(([i, c]) => (b2[i] = c));
    const left = wbLeft(mine, m.put, m.pv),
      pc = wbCell(pts, m.put, m.pv),
      cold = wbThaw(ice, m.put),
      first = { you: true, w: m.w, score: m.score };
    if (turns <= 0) return { m, v: m.score, line: [first], plans: [], cut: false };
    if (!left.length) {
      const o = wbWorth(theirs);
      return { m, v: m.score + 2 * o, line: [{ ...first, out: o }], plans: [], cut: false };
    }
    const P = wbPrep(n, b2, bon, To, pc),
      kinds = new Map();
    for (const o of wbCands(P, theirs, To, capYou, cold)) {
      const k = o.key.length === theirs.length ? 'all' : o.key;
      if (!kinds.has(k)) kinds.set(k, []);
      kinds.get(k).push(o);
    }
    // their biggest replies first, since those are the likeliest to rule a move out
    const top = os => Math.max(...os.map(o => o.score)),
      plans = [];
    for (const [kind, os] of [...[...kinds].sort((p, q) => top(q[1]) - top(p[1])), ['pass', [null]]]) {
      let v = 1e9,
        line = null;
      for (const o of os) {
        const gap = m.score - (o ? o.score : 0);
        let x, l;
        // only a result from floor up to their best reply of this kind so far needs to be exact
        const go = (nb, you, passes) =>
          search(
            nb,
            left,
            you,
            1,
            passes,
            deep - 1,
            floor - 1 - gap,
            Math.min(v, enough) - gap,
            pc,
            cold,
            turns - 1,
          );
        if (!o) {
          const r = await go(b2, theirs, 1);
          x = gap + r.v;
          l = [{ you: false, pass: true }, ...r.line];
        } else {
          const b3 = b2.slice();
          o.put.forEach(([i, c]) => (b3[i] = c));
          const tl = wbLeft(theirs, o.put),
            theirMove = { you: false, w: wbMain(n, b3, o.put, o.d), score: o.score };
          if (!tl.length && turns > 1) {
            const ow = wbWorth(left);
            x = gap - 2 * ow;
            l = [{ ...theirMove, out: ow }];
          } else {
            const r = await go(b3, tl, 0);
            x = gap + r.v;
            l = [theirMove, ...r.line];
          }
        }
        if (x < v) {
          v = x;
          line = [first, ...l];
        }
        if (v < floor) return { m, v, line, plans: [{ kind, v, line }], cut: true };
      }
      plans.push({ kind, v, line });
    }
    const rank = k => (k === 'all' ? 0 : k === 'pass' ? 2 : 1);
    plans.sort((x, y) => x.v - y.v || rank(x.kind) - rank(y.kind));
    return { m, v: plans[0].v, line: plans[0].line, plans, cut: false };
  };
  const res = [];
  let best = -1e9;
  for (const m of moves) {
    const e = await judge(m, best);
    res.push(e);
    best = Math.max(best, e.v);
  }
  return {
    res,
    finish: (e, stop) => {
      until = stop;
      return judge(e.m, -1e9);
    },
    reaches: async (e, goal, stop) => {
      until = stop;
      const r = await judge(e.m, goal, goal);
      return r.cut ? (r.v < e.v ? r : e) : { ...e, least: r.v };
    },
  };
}
// the main word a move makes (nb already has the new tiles), for telling the user what a reply would be
function wbMain(n, nb, put, d) {
  const go = d ? n : 1,
    ok = (i, j) => i >= 0 && i < n * n && (d || Math.floor(i / n) === Math.floor(j / n));
  let i = Math.min(...put.map(p => p[0]));
  while (ok(i - go, i) && nb[i - go]) i -= go;
  let w = '';
  for (let j = i; ok(j, i) && nb[j]; j += go) w += nb[j].toUpperCase();
  return w;
}
// every word a move makes, with its points
function wbWords(n, b, bon, put, d, pts, pv) {
  const cv = pts && pts.cell,
    own = new Map(pv ? put.map((p, j) => [p[0], pv[j]]) : []);
  const nb = b.slice(),
    at = new Set(put.map(p => p[0]));
  put.forEach(([i, c]) => (nb[i] = c));
  const out = [];
  const run = (i, d) => {
    const go = d ? n : 1,
      L = x => (d ? Math.floor(x / n) : x % n);
    let a = i;
    while (L(a) > 0 && nb[a - go]) a -= go;
    let w = '',
      s = 0,
      m = 1;
    for (let x = a; ; x += go) {
      const c = nb[x],
        v = own.has(x) ? own.get(x) : c < 'a' ? (!at.has(x) && cv && cv[x]) || WBV[c] : 0,
        q = at.has(x) ? bon[x] : '';
      w += c.toUpperCase();
      s += v * wbLM(q);
      m *= wbWM(q);
      if (L(x) === n - 1 || !nb[x + go]) break;
    }
    if (w.length > 1) out.push({ w, p: s * m });
  };
  run(put[0][0], d);
  put.forEach(p => run(p[0], d ? 0 : 1));
  return out;
}
// words the game accepts that aren't in the public list: from Zynga's 2026 update and from real boards (the last lines: 437 boards from December 2026, where every tile was read clearly)
// words another Words With Friends helper suggests, but that haven't been seen on a real board yet. They can be suggested, marked as not confirmed.
// Once one is seen on a board, move it to WBPLUS. If the game refuses one, take it out (see WORDS.md)
const WBMAYBE =
  'AMARONES BROMELIA DESTREAM GRAMPSES MATTERFUL MEDRESES MEISTERS MESOSAUR METRAZOL MICROMESH MINIMISER MISNUMBER MISRHYMED MIXMASTER PLEROMAS REDGUMS SCAMMERS SCAMSTER SEAMFREE SEROMAS SMOOGERS SOMBRER SOMBREST STORMERS SUPREMES SURFMEN'.split(
    ' ',
  );
const WBPLUS =
  `FORCEOUTS ATTED BIGGY DEPS DOBE GIF LANCH MIRINS NUG SHOOSH BU DA DI EE EO EW FE FES FI FU GI GIS IO JA JE KI KIS OI OK OO OU PO QI QIS TE VU YI ZA ZAS ZEN
HUGGY MUNSIF MUNSIFS TEJ
ACH ATM COQ CUZ DUM DUX DZO ESQ GAH ICK IDE LOQ LUR MID NAI ONO QUO SAZ SEQ UMU WAH XES ZHO
AAPA APPS AURA BESTIE BUROO COOKED FIQH FLEEK GRATA JAMUN LARP MIKVA OOER OPEX REGEX SEQQ TALAQ TITCH VAXX VIVAED WAQF
ACQHIRE AGRION CAMBOZOLA DEQUEUE DIGERATI ENDZONE FEIJOADA HOTFIX IZAKAYA JETSKI KOOZIE MAFFLED NITROX PIQUILLO QAWWAL QIBLAH QUAMBY SNATCHED SOAPFISH TAQUITO TARIQA TARIQAT TEXTING UBIQUITIN VARIMAX XEROGRAPH YASSIFY ZOOMIES
ADDIN AGS AHI ALLA ARGH AUDITEE BENTO BOOAI BOTTES BUNA CLINT CUZES DACITE DAI DAS DERECHO DINNAE DREARER DROID DZHO EEW ERF ESNE EXONYM FAB FADEIN FAH FAP FIRNI FOODY FRENULAR FREON GADO GEAN GEO GEOS GOMER GOS GYMP HAI HAINT HEMI HOC HOKI HOSER HUTIAS ITAL ITD JALI JIVY KIPPA LOWAN MARARI MESELF MOLVI MOLVIS NED NEDDIES NEUSTIC NUEE OBA ODAH OESTRUAL ONOS OOF OUTIE PALEOS POUFIER QADI RAHS RAVEY REA REJIGS SADZA SATINED SOC TAGMA TAI TAWA TFW TIAN TOELOOP TOWAI TWITE UGLIS UMMA UNI UTE VEGA VIDS VIN VOG VORTAL VUM WEY WIDGIE WUDU YIZ ZARDA ZOUK
ACAUSAL ACTIONER ADHAN AFROS AGAL AGALS AHIS AJI ALAI ALGOMETER AMEX ANGSTY APPUI AREG ASIAGO BAGH BAHAHA BER BES BHAI
BIDRI BIRDY BIRIS BOATIE BOCAGE BODGE BOKES BON BONCE BONSELA BOTHIE BURQAS BUTOH CAMO CHAV CHAVS CHOKOS CIDERY CIG CONVOS
COPOUTS CORMLET COUPONERS CRIT CRU DAN DAYTIMER DAYTIMERS DEF DEJUNK DER DIF DIVEY DIVI DOUCER DOXING DRACENA DUH DWAM EDS
EEJIT ELVEN EMAILING EMO EMOJI ENUF EQUANT ERHU ERK ERUV EXEAT EXEQUYS EZINES FALE FELO FENG FEROXES FIREPIT FIRIE FLO
FOGOUS FOIE FORI FORUMITES FOUDRE FYRD GACHED GARBA GARBO GDAY GEAS GILET GLATT GOETH GOTCHA GREBO GRIZ GROK GRRL GUB
HAAT HAC HANGRY HASNT HAVELI HAVENT HAWT HEADENDS HEIAU HEPTYL HIMS HOHO HOI HOON HOS HOTWIRE HUMINT HUNDO IMU INBOX
INSITU INVERTIN IORA ITER ITLL IZARD IZARDS JAI JAKEST JAMUNS JANDAL JANDALS JANK JATI JEEZE JEHADIS JETLAG JHIL JIM JIRD
JIT JORTS JUA KED KEWL KOKOWAI KYE LAH LAOGAI LEDE LESO LILO LOA LOERIE LOUNGEY MAGA MAGICK MAHWA MALA MEG
MENTO METAS MIC MOIT MUCHO MUNG MWA NANOWIRE NEF NEONIC NEWBS NIQABS NOAH NOLLE NONI NOOB NOOBIE NOVATE NUGS NUTHIN
NUTSO NUX OAKIER OBAS OBV ODA OER OHONE OHU OOM OPA ORGASMED OUTA OUTRO OVATES OWT PALAGI PARABOLAE PATDOWNS PAUA
PEEVER PEGO PEGTOP PELTAE PHOS PHOTINOS PHWOAH PICCY PIERISES PIERT PIEZO PLEX POGO POMO PST PUDGE PUNJIS QADIS QGP QUESOS
QUI QUOI RAGER RAGG REGIFT REO RETROD REWILDS REZ RIAD RIOTINGS RONIN ROO RUMPOT SABJI SAI SEVERY SHEN SHOJO SHTUM
SHTUMS SIRTAKI SNIDEY SOM SOOL SOYABEAN SOZ SQUARKS STIFADO TAL TALIK TARIQATS TAWAS TEAING TEM TEXTED THANX THEWED THEYD THEYLL
TIG TIX TIZ TOCO TOEY TONK TREYFA TRIXIES TUM TUR TWAITE UAN UNICA VAPE VATO VEY VIBED VIGIA VINTED VINTS
VIP VIVAT VON WAAH WABI WEBINAR WEI WERF WETA WETSUITS WHIFFY WHIRRA WIFIE WIKI WOOT WORLDE XED YAGNAS YARAK YEOW
YER YEZ ZES ZHOS ZINE ZOOT EMERG HELIOPAUSE PHYTIN TBH ZEDA CREDS BELLINGS COMPAS
DIVULSED CAURI VAX LOR GITCH ERUVS UNTRACKS COLBYS PERC RAVIER HOUSIEST LOTTER DOMA CHEUGY GALED VOLKS FAM MES LUN WELP
DEP ZAIDA REKNOT JARGONY GACH GORDITA WAGYU BARFIS COLBY TEC CHICALOTE DEVI DATINGS MEWSES YEET UNBURY HOTLINERS SHAMBLY GOY HORSIE
FAV FAVS FIDDLINGS OFFA BANC VOGS GAUCHERS ATRETIC YEETS ONCET CATRIGGED BEGEM JIAOS FUBAR EXOME SHHH TRACHL`.split(
    /\s+/,
  );
// the game has 104 tiles. Taking away the board and your letters leaves the ones your opponent and the bag hold
// the 11 by 11 game (Solo Challenge) has 64 tiles: from the game's own Tile Bag at the start of a game, plus the board and rack
const WBBAG11 = {
    A: 5,
    B: 2,
    C: 2,
    D: 2,
    E: 7,
    F: 2,
    G: 2,
    H: 2,
    I: 4,
    J: 1,
    K: 2,
    L: 2,
    M: 2,
    N: 2,
    O: 4,
    P: 2,
    Q: 1,
    R: 2,
    S: 4,
    T: 2,
    U: 2,
    V: 2,
    W: 2,
    X: 1,
    Y: 2,
    Z: 1,
    '?': 2,
  },
  // Legendary Ladder (11 by 11 with QL squares) has 66: the same with 2 more blanks. From its Tile Bag during a game, plus the board and rack
  WBLADDER = { ...WBBAG11, '?': 4 },
  // Superscore (15 by 15 with QW and QL squares) has 95, not 104. On 13 boards, the most ever seen of each tile adds up to exactly these 95
  WBSUPER = {
    A: 7,
    B: 2,
    C: 3,
    D: 4,
    E: 11,
    F: 2,
    G: 3,
    H: 4,
    I: 7,
    J: 1,
    K: 1,
    L: 3,
    M: 2,
    N: 4,
    O: 7,
    P: 2,
    Q: 1,
    R: 5,
    S: 4,
    T: 6,
    U: 4,
    V: 2,
    W: 2,
    X: 1,
    Y: 3,
    Z: 1,
    '?': 3,
  },
  // lad: the game has its own set: Legendary Ladder on 11 by 11, Superscore on 15 by 15
  wbBagOf = (n, lad) => (n === 11 ? (lad ? WBLADDER : WBBAG11) : lad ? WBSUPER : WBBAG);
const WBBAG = {
  A: 9,
  B: 2,
  C: 2,
  D: 5,
  E: 13,
  F: 2,
  G: 3,
  H: 4,
  I: 8,
  J: 1,
  K: 1,
  L: 4,
  M: 2,
  N: 5,
  O: 8,
  P: 2,
  Q: 1,
  R: 6,
  S: 5,
  T: 7,
  U: 4,
  V: 2,
  W: 2,
  X: 1,
  Y: 2,
  Z: 1,
  '?': 2,
};
const wbWorth = r => {
  let s = 0;
  for (const c of r) s += WBV[c[0]] || 0;
  return s;
};
// the letters you can't see: in the bag or with the other player
const wbUnseen = (b, rack, n = 15, lad = false) => {
  const left = { ...wbBagOf(n, lad) };
  for (const c of b) if (c) left[c >= 'a' ? '?' : c]--;
  for (const c of rack) left[c]--;
  return Object.keys(left).flatMap(c => Array(Math.max(0, left[c])).fill(c));
};
const wbUse = wbLeft;
// what the letters you keep are worth over your next two turns, compared with drawing new ones. Measured over 4,400 simulated games
const WBKEPT = {
  A: -0.3,
  B: -0.3,
  C: 0.4,
  D: -1.4,
  E: 0.7,
  F: -2.2,
  G: -2.2,
  H: -1.8,
  I: -1.7,
  J: 5.1,
  K: -0.5,
  L: -0.5,
  M: 1.5,
  N: -0.1,
  O: -1.6,
  P: 0.2,
  Q: -5,
  R: -1.2,
  S: 2.8,
  T: -2,
  U: -2.8,
  V: -3.1,
  W: -2.3,
  X: 3.7,
  Y: -2.6,
  Z: 4.8,
  '?': 12.8,
};
const wbKeep = r => {
  let s = 0,
    v = 0,
    k = 0;
  const n = {};
  for (const t of r) {
    const c = t[0];
    n[c] = (n[c] || 0) + 1;
    s += WBKEPT[c];
    if (c !== '?') {
      k++;
      if ('AEIOU'.includes(c)) v++;
    }
  }
  for (const c in n) if (n[c] > 1 && c !== '?') s -= ('AEIOU'.includes(c) ? 4.9 : 5.4) * (n[c] - 1);
  if (n.Q && n.U) s += 9.1;
  return s - (k > 1 ? 3.8 * Math.abs(v - 0.43 * k) : 0);
};
// how far a lead can still swing with this many letters unseen, from the same games
const WBSWING = [
  [0, 12],
  [7, 27],
  [10, 32],
  [16, 37],
  [25, 44],
  [35, 52],
  [48, 60],
  [62, 67],
  [78, 72],
  [98, 72],
];
const wbSwing = u => {
  let i = 1;
  while (i < WBSWING.length - 1 && WBSWING[i][0] < u) i++;
  const [a, x] = WBSWING[i - 1],
    [c, y] = WBSWING[i];
  return x + (y - x) * Math.min(1, (u - a) / (c - a));
};
const wbPhi = z => {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)),
    p =
      0.3989423 *
      Math.exp((-z * z) / 2) *
      t *
      (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
};
// every way to swap letters, best first by what's kept
const wbSwaps = (rack, bag) => {
  const r = [...rack],
    seen = new Map();
  for (let m = 1; m < 1 << r.length; m++) {
    const out = r.filter((_, i) => (m >> i) & 1),
      kept = r.filter((_, i) => !((m >> i) & 1));
    if (out.length <= bag && !out.includes('?')) seen.set(out.slice().sort().join(''), [wbKeep(kept), out]);
  }
  return [...seen.values()].sort((a, b) => b[0] - a[0]).map(x => x[1]);
};
// Strategy: plays each good move forward many times. The unseen letters are dealt at random, the other player gives their best answer, then you take your next turn,
// and the letters both of you would be left with are counted too. Once the bag is empty there's nothing to guess, so it plays the rest of the game out.
// lead = your points minus theirs, if known: then it goes for the best chance of winning instead of the most points
// left (optional): how many moves you have left in an event game (the pink board, Superscore). The game ends on your last move,
// so after this one your opponent has left-1 turns and so do you: 2*left-2 turns to go. On your last move that's none, so it's simply points.
// Letters still held at the end are worth nothing
// Defence: where your opponent could score big on the board as it is now. T: the words they might play. Their letters are dealt at random from the ones you can't see
// (so the S's and blanks still out are counted), and their best move each time is found. A bonus square their best move often lands on
// is a hot square. Moves that take it are looked at by Smart pick too, even when they score little, so the look-ahead can weigh
// the points you give up against what it stops them scoring
const WBHOTK = { TW: 1, QW: 1, DW: 1, TL: 1, QL: 1 };
// the bonus square their best answer used most often after this move, if it was at least 1 time in 3
const wbOpens = (c, bon) => {
  if (!c.used || !c.k) return null;
  let b = null;
  for (const [i, e] of c.used) if (!b || e.n > b.n) b = { i, kind: bon[i], n: e.n, sum: e.sum };
  return b && b.n / c.k >= 1 / 3 ? { i: b.i, kind: b.kind, share: b.n / c.k, avg: b.sum / b.n } : null;
};
function wbHot(n, b, bon, T, pts, unseen, cold, R = 16) {
  const P = wbPrep(n, b, bon, T, pts),
    at = new Map();
  let seed = 4242,
    sum = 0,
    got = 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  for (let k = 0; k < R; k++) {
    const u = unseen.slice();
    for (let i = 0; i < Math.min(7, u.length); i++) {
      const j = i + Math.floor(rnd() * (u.length - i));
      [u[i], u[j]] = [u[j], u[i]];
    }
    const t = wbTop(P, u.slice(0, 7), T, cold);
    if (!t) continue;
    sum += t.score;
    got++;
    for (const [i] of t.put)
      if (WBHOTK[bon[i]]) {
        const e = at.get(i) || { i, kind: bon[i], n: 0, sum: 0 };
        e.n++;
        e.sum += t.score;
        at.set(i, e);
      }
  }
  const avg = got ? sum / got : 0;
  // hot: their best move lands there at least 1 time in 4, and scores more than their usual best when it does
  return {
    avg,
    R,
    hot: [...at.values()]
      .filter(e => e.n / R >= 0.25 && e.sum / e.n > avg * 0.95)
      .sort((x, y) => y.n * y.sum - x.n * x.sum)
      .slice(0, 3)
      .map(e => ({ i: e.i, kind: e.kind, share: e.n / R, avg: e.sum / e.n })),
  };
}
// the pre-endgame starts when this many letters or fewer are left in the bag
const WBPRE = 10;
// lad: a game with its own tile set (Legendary Ladder or Superscore). need: the points still to go to its target. Until you're there only your own points matter, so what they score isn't counted against a move
async function wbSmart(
  {
    n,
    b,
    bon,
    rack,
    moves,
    level = 1,
    lead = null,
    limit = 5000,
    pts = null,
    ice = null,
    left = null,
    lad = false,
    need = 0,
  },
  T,
  rest,
  tell,
  first,
) {
  if (!rack) return null;
  const cold = ice && ice.length ? new Uint8Array(n * n) : null;
  if (cold) ice.forEach(i => (cold[i] = 1)); // frozen squares: only you can play there for now
  const tiles = Object.values(wbBagOf(n, lad)).reduce((s, v) => s + v, 0),
    unseen = wbUnseen(b, rack, n, lad),
    mine = wbTok(rack, pts),
    endgame = unseen.length <= 7,
    own = need > 0 && !endgame;
  if (own) lead = null;
  if (b.filter(Boolean).length + rack.length + unseen.length < tiles || !unseen.length) return null; // more than 104 is fine: real games sometimes show one more of a letter than the usual set
  // ? squares count for what they're worth on average, for both players, except in the exact endgame
  const { bx, add } = wbMyst(bon, !endgame && bon.includes('MY')),
    To = T.op || T; // To: their moves may use words the game probably takes
  const extra = m => {
    const flat = add(m.put, left !== 1);
    if (!flat) return 0;
    const sum = q => wbWords(n, b, q, m.put, m.d, pts, m.pv).reduce((t, x) => t + x.p, 0);
    return sum(bx) - sum(bon) + flat;
  };
  const pick = new Set(moves.slice(0, endgame ? 22 : 10));
  [...moves]
    .slice(0, 200)
    .map(m => [m.score + extra(m) + wbKeep(wbUse(mine, m.put, m.pv)), m])
    .sort((x, y) => y[0] - x[0])
    .slice(0, endgame ? 10 : 11)
    .forEach(x => pick.add(x[1]));
  let hot = null; // the squares they'd most like to use, and the moves that take them
  if (!endgame && !own && !(left && left <= 1)) {
    hot = wbHot(n, b, bx, To, pts, unseen, cold);
    if (hot.hot.length) {
      const sq = new Set(hot.hot.map(h => h.i)),
        key = m => [m.w, m.d, m.r, m.c].join(),
        known = new Map(moves.map(m => [key(m), m]));
      const bl = await wbFind(n, b, bon, rack, T, rest, pts, sq);
      if (bl === null) return null;
      for (const h of hot.hot) {
        let k = 0;
        for (const m of bl) {
          if (k >= 2) break;
          if (!m.put.some(p => p[0] === h.i)) continue;
          k++;
          const mm = known.get(key(m)) || m;
          if (!pick.has(mm)) {
            mm.block = true;
            pick.add(mm);
          }
        }
      }
    }
  }
  if (!endgame)
    wbSwaps(rack, unseen.length - 7)
      .slice(0, moves.length ? 2 : 8)
      .forEach(x => pick.add({ swap: x, put: [], score: 0, w: '' }));
  if (!pick.size) return null;
  const all = [...pick].map(m => {
    const nb = b.slice();
    m.put.forEach(([i, c]) => (nb[i] = c));
    const pc = wbCell(pts, m.put, m.pv);
    return {
      m,
      nb,
      pc,
      ev: m.swap ? 0 : extra(m),
      P: wbPrep(n, nb, bx, To, pc),
      left: m.swap ? wbKept(mine, wbGive(mine, m.swap)) : wbUse(mine, m.put, m.pv),
      reply: 0,
      next: 0,
      win: 0,
      reach: 0,
      rel: 0,
      obj: 0,
      sq: 0,
      oq: 0,
      k: 0,
    };
  });
  let live = all;
  const top = all.find(c => c.m === moves[0]) || all[0]; // everything is measured against the highest score
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  // the pre-endgame: 10 or fewer letters in the bag. Every look-ahead then plays the game out to the very end
  const inbag = unseen.length - 7,
    pre = !endgame && !left && inbag <= WBPRE;
  // with 1 or 2 in the bag, every way the letters can fall (which 7 they hold, and the order of the rest in the bag) is tried, each once
  let every = null,
    dn = 0;
  if (pre && inbag <= 2) {
    every = [];
    const u = unseen.length,
      pick = (st, ch) => {
        if (ch.length === 7) {
          const rest = [...Array(u).keys()].filter(i => !ch.includes(i)),
            th = ch.map(i => unseen[i]);
          const perms = rest.length < 2 ? [rest] : [rest, [rest[1], rest[0]]];
          for (const p of perms) every.push([...th, ...p.map(i => unseen[i])]);
          return;
        }
        for (let i = st; i < u; i++) pick(i + 1, [...ch, i]);
      };
    pick(0, []);
    for (let i = every.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [every[i], every[j]] = [every[j], every[i]];
    }
  }
  const deal = () => {
    if (every) return every[dn++ % every.length].slice();
    const u = unseen.slice();
    for (let i = u.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [u[i], u[j]] = [u[j], u[i]];
    }
    return u;
  };
  const turns = left ? 2 * left - 2 : Infinity; // after your move. Their last turn comes before your last one
  const play = (c, u) => {
    // how the game goes after this move with the letters dealt this way
    const theirs = u.slice(0, Math.min(7, u.length)),
      bag = u.slice(theirs.length);
    let me = [...c.left, ...bag.splice(0, mine.length - c.left.length)],
      you = theirs,
      diff = c.m.score + c.ev,
      nb = c.nb,
      pc = c.pc,
      ice = wbThaw(cold, c.m.put),
      turn = 1,
      pass = 0,
      reply = 0,
      next = 0,
      over = false,
      kept = [0, 0];
    if (c.m.swap) bag.push(...c.m.swap);
    const line = endgame ? [{ you: true, w: c.m.w, score: c.m.score }] : null;
    if (!me.length && turns > 0) {
      diff += (own ? 1 : 2) * wbWorth(you);
      over = true;
      if (line) line[0].out = wbWorth(you);
    }
    let ply = 0;
    for (; !over && ply < turns && (ply < 2 || ((!bag.length || pre) && ply < 30)); ply++) {
      const hand = turn ? you : me,
        TT = turn ? To : T,
        P = ply ? wbPrep(n, nb, bx, TT, pc) : c.P,
        t = wbTop(P, hand, TT, turn ? ice : null);
      if (!t) {
        if (line) line.push({ you: !turn, pass: true });
        if (++pass > 1) break;
      } else {
        pass = 0;
        t.score += add(t.put, ply + 2 < turns);
        diff += turn ? (own ? 0 : -t.score) : t.score;
        if (ply === 0) {
          reply = t.score;
          for (const [i] of t.put)
            if (WBHOTK[bon[i]]) {
              const um = c.used || (c.used = new Map()),
                e = um.get(i) || { n: 0, sum: 0 };
              e.n++;
              e.sum += t.score;
              um.set(i, e);
            }
        }
        if (ply === 1) next = t.score;
        if (line) {
          const tb = nb.slice();
          t.put.forEach(([i, x]) => (tb[i] = x));
          line.push({ you: !turn, w: wbMain(n, tb, t.put, t.d), score: t.score });
        }
        if (!turn) ice = wbThaw(ice, t.put);
        const held = wbUse(hand, t.put, t.pv);
        kept[turn] = bag.length ? wbKeep(held) : 0;
        const rest = [...held, ...bag.splice(0, t.put.length)];
        if (turn) you = rest;
        else me = rest;
        if (!rest.length && ply + 1 < turns) {
          diff += (turn ? -1 : 1) * (own ? 1 : 2) * wbWorth(turn ? me : you);
          over = true;
          if (line) line[line.length - 1].out = wbWorth(turn ? me : you);
          break;
        }
        if (ply < 1 || !bag.length || pre) {
          nb = nb === c.nb ? nb.slice() : nb;
          t.put.forEach(([i, x]) => (nb[i] = x));
          pc = wbCell(pc, t.put, t.pv);
        }
      }
      turn = 1 - turn;
    }
    if (ply >= turns)
      over = true; // the moves ran out: what's still held counts for nothing
    else if (bag.length) diff += kept[0] - (own ? 0 : kept[1]);
    // the other player is usually about 19 points ahead of the count when it's their turn next
    const u2 = over ? 0 : bag.length + (turn ? me : you).length,
      win =
        lead === null
          ? 0
          : over
            ? lead + diff > 0
              ? 1
              : lead + diff < 0
                ? 0
                : 0.5
            : wbPhi(
                (lead + diff - (over || !bag.length ? 0 : turn ? 19 : -19)) / wbSwing(bag.length ? u2 : 0),
              );
    return { diff, reply, next, win, line, reach: own && over && diff >= need ? 1 : 0 };
  };
  // the bag is empty: search every plan exactly, if it can be done in the time
  if (endgame && unseen.length <= 7) {
    try {
      const until = performance.now() + limit,
        cand = [...new Map(moves.slice(0, 60).map(m => [[m.w, m.r, m.c, m.d].join(), m])).values()].slice(
          0,
          40,
        );
      // with few letters left every turn is searched to the end. With more, every reply of theirs is tried and the rest is played out simply
      // each depth is tried in turn while there's time; the deepest one that finishes is used (8 turns covers any small endgame completely)
      let deep = 0,
        ex = null;
      for (const dp of mine.length + unseen.length <= 8 ? [8] : [2, 3, 4, 6]) {
        try {
          ex = await wbEnd(
            n,
            b,
            bon,
            T,
            pts,
            mine,
            unseen,
            dp > 4 ? cand : cand.slice(0, 12 + 4 * dp),
            rest,
            until,
            dp,
            cold,
            turns,
          );
          deep = dp;
        } catch (x) {
          if (x === 0) throw x;
          break;
        }
      }
      if (!ex && mine.length + unseen.length <= 8) {
        deep = 2;
        ex = await wbEnd(
          n,
          b,
          bon,
          T,
          pts,
          mine,
          unseen,
          cand.slice(0, 12),
          rest,
          performance.now() + limit,
          2,
          cold,
          turns,
        );
      }
      if (!ex) throw 1;
      const { res, finish } = ex,
        better = (x, y) => y.v - x.v || y.m.score - x.m.score;
      const report = done => {
        const z = res.find(e => e.m === moves[0]) || res[0];
        return {
          endgame,
          done,
          exact: deep > 4 && (mine.length + unseen.length <= 8 || turns <= deep),
          everySpot: mine.length + unseen.length <= WBALLSPOTS,
          depth: deep,
          searched: true,
          them: unseen,
          list: res
            .slice()
            .sort(better)
            .map(e => ({
              m: e.m,
              value: z.m.score + (e.v - z.v),
              reply: 0,
              next: 0,
              win:
                lead === null || (e.cut && lead + e.v >= 0 && e.least === undefined)
                  ? null
                  : lead + e.v > 0
                    ? 1
                    : lead + e.v < 0
                      ? 0
                      : 0.5,
              left: wbLeft(mine, e.m.put, e.m.pv).map(c => c[0]),
              line: e.line,
              plans: e.plans,
              margin: e.v,
              cut: e.cut,
              sure: e.cut && e.least !== undefined && lead + e.least > 0 ? lead + e.least : 0,
            })),
        };
      };
      // the pick is settled, so show it. Then go back to the moves that were cut: first whether each one wins or loses, which is quick, then by how much
      const stop = performance.now() + 2 * limit,
        again = async (pick, how) => {
          for (const e of res.filter(pick).sort((x, y) => y.m.score - x.m.score))
            res[res.indexOf(e)] = await how(e);
        };
      if (first && res.some(e => e.cut)) first(report(false));
      try {
        if (lead !== null) {
          await again(
            e => e.cut && lead + e.v >= 0,
            e => ex.reaches(e, 1 - lead, stop),
          );
          if (first && res.some(e => e.cut)) first(report(false));
        }
        await again(
          e => e.cut,
          e => finish(e, stop),
        );
      } catch (x) {
        if (x === 0) throw x;
      } // out of time: the rest stay marked as cut
      return report(true);
    } catch (x) {
      if (x === 0) return null;
    }
  } // too slow: fall back to the quicker look below
  // look at every move a little, drop the weaker ones, then look harder at the rest
  const D = every ? every.length : 0,
    plan = endgame
      ? [[99, 1]]
      : every
        ? [
            [99, Math.min(6, D)],
            [9, Math.min(10, Math.max(0, D - 6))],
            [4, Math.max(0, D - 16)],
          ]
        : [
            [99, 5],
            [9, 7],
            [4, 12],
          ].map(([a, k]) => [a, Math.round(k * level)]);
  const t0 = performance.now(),
    share = [0.3, 0.65, 1];
  let done = 0,
    step = 0;
  const total = plan.reduce((s, [a, k]) => s + Math.min(a + 1, live.length) * k, 0),
    rank = (x, y) => y.obj / y.k - x.obj / x.k || y.rel / y.k - x.rel / x.k;
  for (const [keep, k] of plan) {
    if (live.length > keep) {
      live = live.slice().sort(rank);
      live = live.slice(0, keep);
      if (!live.includes(top)) live.push(top);
    }
    const until = t0 + limit * share[step++];
    for (let j = 0; j < k && (j < 3 || performance.now() < until); j++) {
      const u = deal(),
        z = play(top, u);
      for (const c of live) {
        if (rest && (await rest())) return null;
        const r = c === top ? z : play(c, u);
        const df = r.diff - z.diff,
          ob = own ? df + 100 * (r.reach - z.reach) : lead === null ? df : 100 * (r.win - z.win) + 0.02 * df;
        c.reach += r.reach;
        c.rel += df;
        c.sq += df * df;
        c.obj += ob;
        c.oq += ob * ob;
        c.win += r.win;
        c.reply += r.reply;
        c.next += r.next;
        c.k++;
        if (r.line) c.line = r.line;
        if (tell && ++done % 5 === 0) tell(Math.min(1, done / total));
      }
    }
  }
  // how unsure the average still is. If nothing is clearly better than the highest score, take the points
  const err = (sum, sq, k) => (k < 2 ? 0 : Math.sqrt(Math.max(0, sq / k - (sum / k) ** 2) / (k - 1)));
  live = live.slice().sort(rank);
  if (live[0] !== top && !top.m.swap && live[0].obj / live[0].k < err(live[0].obj, live[0].oq, live[0].k))
    live = [top, ...live.filter(c => c !== top)];
  const fair = c => {
      const e = err(c.rel, c.sq, c.k);
      return ((c.rel / c.k) * 64) / (64 + e * e);
    },
    cap = Math.max(...live.map(fair)); // early averages are pulled toward zero, because the luckiest-looking one is usually partly luck
  // value = points, adjusted for what the move leads to. The highest score keeps its own points as its value, so the others can be read against it
  const item = c => ({
    m: c.m,
    ev: c.ev,
    value:
      top.m.score + top.ev + (live.includes(c) || lead !== null ? fair(c) : Math.min(fair(c), cap - 0.5)),
    reply: c.reply / c.k,
    next: c.next / c.k,
    win: lead === null ? null : c.win / c.k,
    reach: own && left && left <= 2 ? c.reach / c.k : null,
    left: c.left.map(x => x[0]),
    kept: c.left, // the same, with boosted copies marked
    line: c.line || null,
    takes: hot ? hot.hot.filter(h => c.m.put.some(p => p[0] === h.i)) : [],
    opens: wbOpens(c, bon),
  });
  return {
    endgame,
    own: own ? need : 0,
    pre: pre
      ? {
          inbag,
          every: D,
          tried: every
            ? Math.min(
                D,
                live.reduce((a, c) => Math.max(a, c.k), 0),
              )
            : 0,
        }
      : null,
    them: endgame ? unseen : null,
    hot,
    list: [...live, ...all.filter(c => !live.includes(c)).sort(rank)].map(item),
  };
}
// Swap check: what swapping these letters is likely to give you next turn. Many random draws from the letters you can't see
// (the bag and your opponent's rack, which is the same thing to you), and the best move each time on today's board.
// Playing your best move now is played forward the same way, so the two can be compared over this turn and the next.
// out = the copies to swap as they are in the hand (from wbTok, so E15 is the boosted E and E the plain one), or null to try the likeliest swaps and rank them. Doesn't count what your opponent plays in between,
// so frozen squares make no difference here: they only stop your opponent. ? squares count at their average, like in Smart pick.
// best = what your best move now is worth, bestPts = the least it scores. left = moves you have left, this one included: 2 or more, or there's no next turn
async function wbSwapCheck(
  { n, b, bon, rack, out, pts, limit = 2500, lad = false, left = null },
  T,
  rest,
  tell,
) {
  const unseen = wbUnseen(b, rack, n, lad),
    room = unseen.length - 7;
  if (room < 1) return { room: 0 };
  const { on, bx, add } = wbMyst(bon),
    P = wbPrep(n, b, bx, T, pts),
    hand = wbTok(rack, pts),
    now = wbTop(P, hand, T),
    best = now ? now.score + add(now.put, true) : 0;
  const bestPts = now
    ? wbWords(n, b, bon, now.put, now.d, pts, now.pv).reduce(
        (t, x) => t + x.p,
        now.put.length === 7 ? WBALL : 0,
      )
    : 0;
  let seed = 987;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const draw = k => {
    const u = unseen.slice(),
      o = [];
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(rnd() * (u.length - i));
      [u[i], u[j]] = [u[j], u[i]];
      o.push(u[i]);
    }
    return o;
  };
  // keep track of one option: best score next turn, how often it beats today's best, words and lengths
  const opt = (kept, k, P2) => ({ kept, k, P2, n: 0, sum: 0, beat: 0, all7: 0, len: {}, words: new Map() });
  const step = o => {
    const r = [...o.kept, ...draw(o.k)],
      t = wbTop(o.P2, r, T);
    o.n++;
    if (!t) return;
    t.score += add(t.put, left !== 2);
    o.sum += t.score;
    if (t.score > best) o.beat++;
    if (t.put.length === 7) o.all7++;
    const bb = o.base.slice();
    t.put.forEach(([i, c]) => (bb[i] = c));
    const w = wbMain(n, bb, t.put, t.d),
      L = w.length;
    o.len[L] = (o.len[L] || 0) + 1;
    const e = o.words.get(w) || { w, c: 0, s: 0 };
    e.c++;
    e.s = Math.max(e.s, t.score);
    o.words.set(w, e);
  };
  const sum = o => ({
    n: o.n,
    avg: o.n ? o.sum / o.n : 0,
    beat: o.n ? o.beat / o.n : 0,
    all7: o.n ? o.all7 / o.n : 0,
    len: o.len,
    words: [...o.words.values()].sort((x, y) => y.c - x.c || y.s - x.s).slice(0, 6),
  });
  // playing your best move now, then drawing
  let play = null;
  if (now) {
    const nb = b.slice();
    now.put.forEach(([i, c]) => (nb[i] = c));
    play = opt(
      wbUse(hand, now.put, now.pv),
      now.put.length,
      wbPrep(n, nb, bx, T, wbCell(pts, now.put, now.pv)),
    );
    play.base = nb;
    play.w = wbMain(n, nb, now.put, now.d);
  }
  const mk = x => {
    const o = opt(wbKept(hand, x), x.length, P);
    o.base = b;
    o.out = x;
    return o;
  };
  const t0 = performance.now();
  if (!out) {
    // try the likeliest swaps briefly, best first by average score next turn
    const cands = wbSwaps(rack, room)
      .slice(0, 10)
      .map(x => mk(wbGive(hand, x)));
    if (!cands.length) return { room };
    while (performance.now() - t0 < limit && cands.some(o => o.n < 40)) {
      for (const o of cands) {
        step(o);
        if (await rest()) return null;
      }
      if (play) {
        step(play);
      }
      tell && tell((performance.now() - t0) / limit);
    }
    return {
      room,
      my: on,
      best,
      bestPts,
      bestWord: play && play.w,
      play: play && sum(play),
      rank: cands.map(o => ({ out: o.out, ...sum(o) })).sort((x, y) => y.avg - x.avg),
    };
  }
  if (out.length > room) return { room, tooMany: true };
  const sw = mk(out);
  while (performance.now() - t0 < limit && sw.n < 600) {
    step(sw);
    if (play) step(play);
    if (await rest()) return null;
    if (sw.n % 20 === 0 && tell) tell((performance.now() - t0) / limit);
  }
  return {
    room,
    my: on,
    best,
    bestPts,
    bestWord: play && play.w,
    out,
    swap: sum(sw),
    play: play && sum(play),
  };
}
// in the background: gets the words once, then one position at a time. A newer position stops the one before
if (typeof document === 'undefined' && typeof importScripts === 'function') {
  let T = null,
    now = 0;
  onmessage = e => {
    const d = e.data;
    if (d.words) {
      T = wbTree(d.words[0], d.words[1]);
      T.op = d.words[2] && d.words[2].length ? wbTree([...d.words[0], ...d.words[2]], d.words[1]) : T;
      return;
    }
    now = d.id;
    let t = performance.now();
    const rest = async () => {
      if (performance.now() - t > 60) {
        await new Promise(r => setTimeout(r));
        t = performance.now();
      }
      return d.id !== now;
    };
    if (d.ask)
      wbSmart(
        d.ask,
        T,
        rest,
        p => postMessage({ id: d.id, p }),
        r => postMessage({ id: d.id, r }),
      ).then(
        r => postMessage({ id: d.id, r }),
        () => postMessage({ id: d.id, r: null }),
      );
  };
}
