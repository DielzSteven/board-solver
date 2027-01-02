// Reads a tile board and the letters under it from a screenshot. Works on the device: nothing is uploaded
const PAGE = typeof document !== 'undefined';
if (!PAGE) importScripts('shapes.js'); // on the page, index.html loads it
const SCAN = (() => {
  const canvas = (w = 1, h = 1) => {
    if (!PAGE) return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  let RQ = 0.13,
    BM = 15;
  const N = 20,
    STD = {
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
    };
  const c1 = canvas(),
    c2 = canvas();
  let TPL = null;
  function norm(L, W, b, thr) {
    c1.width = b.w;
    c1.height = b.h;
    const x1 = c1.getContext('2d');
    const id = x1.createImageData(b.w, b.h);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const v = L[(b.y + y) * W + b.x + x] < thr ? 0 : 255,
          i = (y * b.w + x) * 4;
        id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
        id.data[i + 3] = 255;
      }
    x1.putImageData(id, 0, 0);
    c2.width = c2.height = N;
    const x2 = c2.getContext('2d', { willReadFrequently: true });
    x2.fillStyle = '#fff';
    x2.fillRect(0, 0, N, N);
    x2.imageSmoothingEnabled = true;
    x2.imageSmoothingQuality = 'high';
    const s = (N - 2) / Math.max(b.w, b.h),
      w = b.w * s,
      h = b.h * s;
    x2.drawImage(c1, (N - w) / 2, (N - h) / 2, w, h);
    const d = x2.getImageData(0, 0, N, N).data,
      v = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) v[i] = 1 - d[i * 4] / 255;
    return { v, a: b.w / b.h };
  }
  function bbox(L, W, x0, y0, x1, y1, thr) {
    let a = 1e9,
      b = 1e9,
      c = -1,
      d = -1;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++)
        if (L[y * W + x] < thr) {
          if (x < a) a = x;
          if (x > c) c = x;
          if (y < b) b = y;
          if (y > d) d = y;
        }
    return c < 0 ? null : { x: a, y: b, w: c - a + 1, h: d - b + 1 };
  }
  async function templates() {
    if (!TPL) TPL = unpack(SHAPES.letters);
    return TPL;
  }
  function coarse(v) {
    const q = new Float32Array(25);
    for (let i = 0; i < N * N; i++) q[((i / 80) | 0) * 5 + ((i % N) >> 2)] += v[i] / 4;
    return q;
  }
  function classifyD(s, only) {
    let best = '?',
      bd = 1e9;
    const a = s.v,
      qa = coarse(a),
      n = TPL.length,
      lb = new Float32Array(n);
    let first = -1;
    for (let k = 0; k < n; k++) {
      const t = TPL[k];
      if (only && !only.includes(t.ch)) {
        lb[k] = Infinity;
        continue;
      }
      const r = Math.log(s.a / t.a),
        qb = t.q || (t.q = coarse(t.v));
      let d = 30 * r * r;
      for (let i = 0; i < 25; i++) {
        const e = qa[i] - qb[i];
        d += e * e;
      }
      lb[k] = d;
      if (first < 0 || d < lb[first]) first = k;
    }
    const full = k => {
      const t = TPL[k],
        b = t.v,
        r = Math.log(s.a / t.a);
      let d = 30 * r * r;
      for (let i = 0; i < a.length && d < bd; i += 20)
        for (let j = i; j < i + 20; j++) {
          const e = a[j] - b[j];
          d += e * e;
        }
      if (d < bd) {
        bd = d;
        best = t.ch;
      }
    };
    if (first >= 0) full(first);
    for (let k = 0; k < n; k++) if (k !== first && lb[k] < bd + 0.01) full(k);
    return [best, bd];
  }
  const GOOD = 32; // a letter whose misfit is under this was read clearly
  const median = a => {
    const b = a.slice().sort((x, y) => x - y);
    return b[b.length >> 1];
  };
  function comps(mask, W, H, x0, y0, x1, y1) {
    const lab = new Int32Array(W * H),
      st = [],
      out = [];
    let id = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const p = y * W + x;
        if (!mask[p] || lab[p]) continue;
        id++;
        let n = 0,
          a = x,
          b = y,
          c = x,
          d = y;
        st.push(p);
        lab[p] = id;
        while (st.length) {
          const q = st.pop(),
            qx = q % W,
            qy = (q - qx) / W;
          n++;
          if (qx < a) a = qx;
          if (qx > c) c = qx;
          if (qy < b) b = qy;
          if (qy > d) d = qy;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const nx = qx + dx,
              ny = qy + dy;
            if (nx < x0 || nx >= x1 || ny < y0 || ny >= y1) continue;
            const r = ny * W + nx;
            if (mask[r] && !lab[r]) {
              lab[r] = id;
              st.push(r);
            }
          }
        }
        out.push({ id, n, x: a, y: b, w: c - a + 1, h: d - b + 1 });
      }
    return { out, lab };
  }
  // each line of a list in shapes.js: a label, then a byte for width against height and two dots to a byte, 0 to 15 for how dark
  const unpack = list =>
    list
      .trim()
      .split('\n')
      .map(line => {
        const [ch, code] = line.split(' '),
          s = atob(code),
          v = new Float32Array(N * N);
        for (let i = 0; i < (N * N) / 2; i++) {
          const x = s.charCodeAt(1 + i);
          v[2 * i] = (x >> 4) / 15;
          v[2 * i + 1] = (x & 15) / 15;
        }
        return { ch, a: Math.exp((s.charCodeAt(0) - 128) / 40), v };
      });
  let DGT = null,
    TVT = null;
  // digits for the scores at the top: the game's own lettering, averaged from real screenshots (a 6 is a 9 turned round).
  // The device's fonts are added after them for other lettering. On their own they aren't enough: Android's font has no match for the game's 1
  function digitTemplates() {
    if (DGT) return DGT;
    DGT = unpack(SHAPES.scores);
    const c = canvas(160, 160);
    const x = c.getContext('2d', { willReadFrequently: true });
    for (const f of [
      'bold 110px sans-serif',
      '800 110px sans-serif',
      '600 110px sans-serif',
      'bold 110px Arial',
      'bold 110px Helvetica',
      'bold 110px Roboto',
      'bold 110px "Avenir Next"',
      'bold 110px Verdana',
    ])
      for (const d of '0123456789') {
        x.fillStyle = '#fff';
        x.fillRect(0, 0, 160, 160);
        x.fillStyle = '#000';
        x.font = f;
        x.textBaseline = 'alphabetic';
        x.fillText(d, 20, 130);
        const D = x.getImageData(0, 0, 160, 160).data,
          Lc = new Float32Array(160 * 160);
        for (let i = 0; i < Lc.length; i++) Lc[i] = D[i * 4];
        const b = bbox(Lc, 160, 0, 0, 160, 160, 128);
        if (b) DGT.push({ ch: d, ...norm(Lc, 160, b, 128) });
      }
    return DGT;
  }
  function tileDigits() {
    if (TVT) return TVT;
    const sevens = digitTemplates().filter(t => t.ch === '7'),
      points = unpack(SHAPES.points);
    TVT = points.map(t => ({ ...t, kind: +t.ch[0], ch: t.ch[2] }));
    sevens.forEach(t => TVT.push({ ...t, kind: 0 }, { ...t, kind: 1 }, { ...t, kind: 2 }));
    return TVT;
  }
  // a 0 has one hole that runs most of its height; a 9 or 6 has a smaller one at the top or bottom, an 8 two. The badge digits had
  // no 0 to learn from, so the 0 of a boosted 10 was read as a 9
  function tallHole(s) {
    const N2 = 20,
      ink = i => s.v[i] > 0.5,
      seen = new Uint8Array(N2 * N2),
      st = [];
    for (let i = 0; i < N2; i++)
      for (const p of [i, (N2 - 1) * N2 + i, i * N2, i * N2 + N2 - 1])
        if (!ink(p) && !seen[p]) {
          seen[p] = 1;
          st.push(p);
        }
    while (st.length) {
      const p = st.pop(),
        x = p % N2,
        y = (p / N2) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = x + dx,
          w = y + dy,
          q = w * N2 + u;
        if (u >= 0 && w >= 0 && u < N2 && w < N2 && !seen[q] && !ink(q)) {
          seen[q] = 1;
          st.push(q);
        }
      }
    }
    let h0 = 99,
      h1 = -1,
      i0 = 99,
      i1 = -1,
      holes = 0;
    for (let p = 0; p < N2 * N2; p++) {
      const y = (p / N2) | 0;
      if (ink(p)) {
        i0 = Math.min(i0, y);
        i1 = Math.max(i1, y);
      } else if (seen[p] !== 1) {
        h0 = Math.min(h0, y);
        h1 = Math.max(h1, y);
        if (seen[p] !== 2) {
          let sz = 1;
          const q2 = [p];
          seen[p] = 2;
          while (q2.length) {
            sz++;
            const r = q2.pop(),
              x = r % N2,
              yy = (r / N2) | 0;
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const u = x + dx,
                w = yy + dy,
                q = w * N2 + u;
              if (u >= 0 && w >= 0 && u < N2 && w < N2 && !seen[q] && !ink(q)) {
                seen[q] = 2;
                q2.push(q);
              }
            }
          }
          if (sz > 4) holes++;
        }
      }
    }
    return holes === 1 && i1 > i0 && (h1 - h0 + 1) / (i1 - i0 + 1) > 0.55;
  }
  // how close a tile number is to each digit, best first
  function tileRank(s, kind) {
    const o = {};
    if (!tileDigits().some(t => t.kind === kind)) kind = 2;
    for (const t of tileDigits()) {
      if (t.kind !== kind) continue;
      let d = 0;
      for (let i = 0; i < s.v.length; i++) {
        const e = s.v[i] - t.v[i];
        d += e * e;
      }
      const r = Math.log(s.a / t.a);
      d += 30 * r * r;
      if (!(t.ch in o) || d < o[t.ch]) o[t.ch] = d;
    }
    return Object.entries(o).sort((a, b) => a[1] - b[1]);
  }
  // thin digits, as on Legendary Ladder's target bar
  let THIN = null;
  function thinDigits() {
    if (THIN) return THIN;
    THIN = [];
    const c = canvas(160, 160),
      x = c.getContext('2d', { willReadFrequently: true });
    for (const f of [
      '300 110px sans-serif',
      'normal 110px sans-serif',
      '300 110px Roboto',
      'normal 110px Roboto',
      '300 110px "Avenir Next"',
      'normal 110px Helvetica',
      'normal 110px Arial',
      '500 110px sans-serif',
    ])
      for (const d of '0123456789') {
        x.fillStyle = '#fff';
        x.fillRect(0, 0, 160, 160);
        x.fillStyle = '#000';
        x.font = f;
        x.textBaseline = 'alphabetic';
        x.fillText(d, 20, 130);
        const D = x.getImageData(0, 0, 160, 160).data,
          Lc = new Float32Array(160 * 160);
        for (let i = 0; i < Lc.length; i++) Lc[i] = D[i * 4];
        const b = bbox(Lc, 160, 0, 0, 160, 160, 128);
        if (b) THIN.push({ ch: d, ...norm(Lc, 160, b, 128) });
      }
    return THIN;
  }
  // the bar's digits: those learnt from a real Ladder screenshot (kind 4), then thin fonts for the rest
  function barDigits() {
    const own = tileDigits().filter(t => t.kind === 4),
      have = new Set(own.map(t => t.ch));
    return own.concat(thinDigits().filter(t => !have.has(t.ch)));
  }
  function digitOf(s, set = digitTemplates()) {
    let best = '?',
      bd = 1e9;
    for (const t of set) {
      let d = 0;
      for (let i = 0; i < s.v.length; i++) {
        const e = s.v[i] - t.v[i];
        d += e * e;
      }
      const r = Math.log(s.a / t.a);
      d += 30 * r * r;
      if (d < bd) {
        bd = d;
        best = t.ch;
      }
    }
    return [best, bd];
  }
  // the two big numbers above the board: your score on the left, theirs on the right
  function readScores(L, W, H, yEnd) {
    digitTemplates();
    if (yEnd < 20) return null;
    const r = Math.max(8, Math.round(0.04 * W)),
      I = new Float64Array((W + 1) * (yEnd + 1));
    for (let y = 0; y < yEnd; y++) {
      let rs = 0;
      for (let x = 0; x < W; x++) {
        rs += L[y * W + x];
        I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + rs;
      }
    }
    const box = (x, y) => {
      const a = Math.max(0, x - r),
        b = Math.max(0, y - r),
        c = Math.min(W, x + r + 1),
        d = Math.min(yEnd, y + r + 1);
      return (
        (I[d * (W + 1) + c] - I[b * (W + 1) + c] - I[d * (W + 1) + a] + I[b * (W + 1) + a]) /
        ((c - a) * (d - b))
      );
    };
    const m = new Uint8Array(W * H);
    for (let y = 0; y < yEnd; y++)
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        if (L[p] > box(x, y) + 30 && L[p] > 140) m[p] = 1;
      }
    const { out, lab } = comps(m, W, H, 0, 0, W, yEnd);
    const ch = out
      .filter(
        c =>
          c.h > 0.03 * W && c.h < 0.075 * W && c.w > 0.008 * W && c.w < 1.1 * c.h && c.n > 0.15 * c.w * c.h,
      )
      .map(c => {
        const Wt = new Float32Array(c.w * c.h).fill(255);
        for (let y = 0; y < c.h; y++)
          for (let x = 0; x < c.w; x++) if (lab[(c.y + y) * W + c.x + x] === c.id) Wt[y * c.w + x] = 0;
        const nv = norm(Wt, c.w, { x: 0, y: 0, w: c.w, h: c.h }, 128);
        let [d, dist] = digitOf(nv);
        // 3 and 5 look alike: a 5 has a stroke down the left side near the top, a 3 is open there
        if (d === '3' || d === '5') {
          let ink = 0,
            t = 0;
          const x0 = Math.round(10 - 10 * Math.min(1, nv.a)) + 1;
          for (let y = 5; y <= 8; y++)
            for (let x = x0; x < x0 + 3; x++) {
              ink += nv.v[y * 20 + x];
              t++;
            }
          d = ink / t > 0.45 ? '5' : '3';
        }
        return { ...c, d, dist, cy: c.y + c.h / 2 };
      })
      .filter(c => c.dist < 30); // real score digits match the game's lettering closely (under 20); icons and avatars don't (over 40)
    // join digits that sit side by side into numbers
    ch.sort((a, b) => a.x - b.x);
    const groups = [];
    for (const c of ch) {
      const g = groups.find(g => {
        const l = g[g.length - 1];
        return (
          Math.abs(l.cy - c.cy) < 0.3 * l.h &&
          Math.abs(l.h - c.h) < 0.25 * l.h &&
          c.x - (l.x + l.w) < 0.8 * l.h &&
          c.x > l.x
        );
      });
      if (g) g.push(c);
      else groups.push([c]);
    }
    const nums = groups
      .map(g => ({
        v: +g.map(c => c.d).join(''),
        h: g[0].h,
        cy: g[0].cy,
        cx: (g[0].x + g[g.length - 1].x + g[g.length - 1].w) / 2,
        len: g.length,
      }))
      .filter(n => n.len <= 4);
    let best = null;
    for (const a of nums)
      for (const b of nums) {
        if (a.cx >= 0.5 * W || b.cx <= 0.5 * W) continue;
        if (Math.abs(a.cy - b.cy) > 0.5 * a.h || Math.abs(a.h - b.h) > 0.2 * a.h) continue;
        const sz = a.h + b.h;
        if (!best || sz > best.sz) best = { sz, me: a.v, them: b.v };
      }
    return best ? [best.me, best.them] : null;
  }
  // ---- tile board screenshot: the letters on a 15x15 or 11x11 board, its blank tiles, and your rack ----
  // Finds the coloured bonus squares that are still showing, works out from them where the board is, then reads every square
  // what an empty square is, from its colour: a bonus, a CT (many colours, no bonus of its own), plain, or '?' for a colour we don't know yet
  const BNAME = { t: 'TL', d: 'DL', D: 'DW', T: 'TW' };
  function squareKind(m, px, tot) {
    let bd = 1e9,
      k = '';
    for (const c of BCOL) {
      const e = Math.hypot(m[0] - c[0], m[1] - c[1], m[2] - c[2]);
      if (e < bd) {
        bd = e;
        k = c[3];
      }
    }
    if (bd < 40) return BNAME[k];
    if (Math.hypot(m[0] - 8, m[1] - 163, m[2] - 151) < 40) return 'QL';
    if (Math.hypot(m[0] - 196, m[1] - 63, m[2] - 162) < 40) return 'QW';
    if (Math.hypot(m[0] - 152, m[1] - 87, m[2] - 226) < 35) return 'MY';
    if (Math.max(...m) - Math.min(...m) < 30) return '';
    // a ? square (Mystery Tile) has a rainbow edge, so on some phones its colours alone looked like a CT. Its middle is violet: over half of it, against under a fifth of a CT
    let vio = 0;
    for (let i = 0; i < tot; i++) {
      const r = px[0][i],
        g = px[1][i],
        b = px[2][i];
      if (b >= r && r > g && b - g > 0.4 * b) vio++;
    }
    let hue = new Set();
    for (let i = 0; i < tot; i++) {
      const r = px[0][i],
        g = px[1][i],
        b = px[2][i],
        hi = Math.max(r, g, b),
        lo = Math.min(r, g, b);
      if (hi - lo < 60) continue;
      const h =
        hi === r
          ? ((g - b) / (hi - lo) + 6) % 6
          : hi === g
            ? (b - r) / (hi - lo) + 2
            : (r - g) / (hi - lo) + 4;
      hue.add(Math.floor(h));
    }
    return hue.size < 4 ? '?' : vio > 0.3 * tot ? 'MY' : 'CT';
  }
  // squares under a see-through layer: ice (a freeze, 36% light blue, always a plus shape) or the green of a power-up's highlight (43%).
  // Each empty square is matched as it looks and with the layer taken off; the closer match wins. Returns the frozen squares
  const KC = [
      ['', 238, 237, 235],
      ['TL', 171, 193, 112],
      ['DL', 98, 164, 216],
      ['DW', 225, 119, 103],
      ['TW', 240, 160, 104],
      ['QL', 8, 163, 151],
      ['QW', 196, 63, 162],
      ['MY', 152, 87, 226],
    ],
    ICE = [42, 225, 244, 0.36],
    GRN = [129, 187, 9, 0.43];
  const near = c => {
    let b = ['', 1e9];
    for (const [k, r, g, u] of KC) {
      const e = Math.hypot(c[0] - r, c[1] - g, c[2] - u);
      if (e < b[1]) b = [k, e];
    }
    return b;
  };
  const lift = (m, L) => m.map((v, z) => (v - L[3] * L[z]) / (1 - L[3]));
  function underLayers(n, cells, bon, mc) {
    const N = n * n,
      cand = L => {
        const o = new Map();
        for (let i = 0; i < N; i++) {
          if (cells[i] || !mc[i] || bon[i] === 'CT') continue;
          const d = near(mc[i]),
            u = near(lift(mc[i], L));
          if (u[1] < 25 && u[1] < d[1] - 15) o.set(i, u[0]);
        }
        return o;
      };
    const g = cand(GRN);
    if (g.size >= 4) for (const [i, k] of g) bon[i] = k;
    const c = cand(ICE);
    if (c.size < 2) return [];
    const plus = i => {
      const r = Math.floor(i / n),
        k = i % n,
        o = [i];
      if (r > 0) o.push(i - n);
      if (r < n - 1) o.push(i + n);
      if (k > 0) o.push(i - 1);
      if (k < n - 1) o.push(i + 1);
      return o;
    };
    let best = null,
      bs = -1;
    for (let i = 0; i < N; i++) {
      const p = plus(i),
        s =
          p.filter(j => c.has(j)).length * 10 -
          p.filter(j => !c.has(j) && !cells[j] && mc[j] && near(lift(mc[j], ICE))[1] > 40).length;
      if (s > bs) {
        bs = s;
        best = p;
      }
    }
    if (bs < 20) return [];
    for (const j of best)
      if (!cells[j] && mc[j] && bon[j] !== 'CT' && bon[j] !== 'MY') {
        const u = near(lift(mc[j], ICE)),
          d = near(mc[j]);
        bon[j] = u[1] < d[1] ? u[0] : d[1] < 40 ? d[0] : bon[j];
      }
    return best.sort((a, b) => a - b);
  }
  const BCOL = [
    [171, 193, 112, 't'],
    [98, 164, 216, 'd'],
    [225, 119, 103, 'D'],
    [240, 160, 104, 'T'],
  ];
  // Finds the board's grid from the bonus squares alone, wherever they are: their spacing gives the square size and where the lines fall,
  // then the rows and columns that look like a board (plain grey squares and bonus colours, not the white panel or the header) give its edges.
  // pts: centres of bonus squares found in the picture. Returns {n,p,x0,y0,fill} or null
  function gridFit(pts, size, D, W, H) {
    pts = pts.filter(q => Math.abs(q.s - size) < 0.2 * size);
    if (pts.length < 4) return null;
    let bp = 0,
      bR = -1;
    for (let p = size * 1.02; p < size * 1.32; p += size * 0.004) {
      let a = 0,
        b = 0,
        c = 0,
        d = 0;
      for (const q of pts) {
        const u = (2 * Math.PI * q.x) / p,
          v = (2 * Math.PI * q.y) / p;
        a += Math.cos(u);
        b += Math.sin(u);
        c += Math.cos(v);
        d += Math.sin(v);
      }
      const R = (Math.hypot(a, b) + Math.hypot(c, d)) / (2 * pts.length);
      if (R > bR) {
        bR = R;
        bp = p;
      }
    }
    if (bR < 0.8) return null;
    // where the lines fall, then each square's column and row, then the best straight fit through them
    const ph = k => {
      let a = 0,
        b = 0;
      for (const q of pts) {
        const u = (2 * Math.PI * q[k]) / bp;
        a += Math.cos(u);
        b += Math.sin(u);
      }
      return ((Math.atan2(b, a) / (2 * Math.PI)) * bp + bp) % bp;
    };
    const fx = ph('x'),
      fy = ph('y'),
      off = (v, f) => {
        const d = (((v - f) % bp) + bp) % bp;
        return Math.min(d, bp - d);
      };
    pts = pts.filter(q => off(q.x, fx) < 0.2 * bp && off(q.y, fy) < 0.2 * bp);
    if (pts.length < 4) return null;
    const cs = pts.map(q => Math.round((q.x - fx) / bp)),
      rs = pts.map(q => Math.round((q.y - fy) / bp));
    const lsq = (v, k) => {
      const n = v.length,
        mk = k.reduce((s, z) => s + z, 0) / n,
        mv = v.reduce((s, z) => s + z, 0) / n;
      let a = 0,
        b = 0;
      for (let i = 0; i < n; i++) {
        a += (k[i] - mk) * (v[i] - mv);
        b += (k[i] - mk) ** 2;
      }
      const p = b ? a / b : bp;
      return [p, mv - mk * p];
    };
    const [px, ox] = lsq(
        pts.map(q => q.x),
        cs,
      ),
      [py, oy] = lsq(
        pts.map(q => q.y),
        rs,
      ),
      p = (px + py) / 2;
    // does the square at column c, row r look like part of a board? 1 = plain board grey or a bonus colour, 0 = anything else
    const look = new Map(),
      like = (c, r) => {
        const key = c * 1000 + r;
        if (look.has(key)) return look.get(key);
        const x = ox + c * px,
          y = oy + r * py,
          e = 0.18 * p,
          v = [[], [], []];
        for (let j = Math.round(y - e); j <= y + e; j += 2)
          for (let i = Math.round(x - e); i <= x + e; i += 2) {
            if (i < 0 || j < 0 || i >= W || j >= H) continue;
            const k = (j * W + i) * 4;
            for (let z = 0; z < 3; z++) v[z].push(D[k + z]);
          }
        let o = 0;
        if (v[0].length) {
          const m = v.map(median);
          if (Math.abs(m[0] - 238) < 13 && Math.abs(m[1] - 237) < 13 && Math.abs(m[2] - 235) < 13) o = 1;
          else
            for (const c of KC)
              if (c[0] && Math.hypot(m[0] - c[1], m[1] - c[2], m[2] - c[3]) < 38) {
                o = 1;
                break;
              }
        }
        look.set(key, o);
        return o;
      };
    const c0 = Math.min(...cs),
      c1 = Math.max(...cs),
      r0 = Math.min(...rs),
      r1 = Math.max(...rs),
      need = Math.ceil(0.9 * pts.length);
    let best = null;
    for (const n of [15, 11]) {
      for (let a = c0 - n + 1; a <= c1; a++) {
        if (cs.filter(c => c >= a && c < a + n).length < need) continue;
        const x0 = ox + a * px;
        if (x0 - 0.5 * p < -0.03 * W || x0 + (n - 0.5) * p > 1.03 * W) continue;
        for (let b = r0 - n + 1; b <= r1; b++) {
          if (pts.filter((q, i) => cs[i] >= a && cs[i] < a + n && rs[i] >= b && rs[i] < b + n).length < need)
            continue;
          const y0 = oy + b * py;
          if (y0 - 0.5 * p < 0 || y0 + (n - 0.5) * p > H) continue;
          let in_ = 0;
          for (let r = b; r < b + n; r++) for (let c = a; c < a + n; c++) in_ += like(c, r);
          // a ring just outside should not look like a board
          let out = 0;
          for (let c = a - 1; c <= a + n; c++) {
            out += like(c, b - 1) + like(c, b + n);
          }
          for (let r = b; r < b + n; r++) {
            out += like(a - 1, r) + like(a + n, r);
          }
          const sc = in_ - 3 * out,
            fill = in_ / (n * n);
          if (!best || sc > best.sc) best = { n, p, x0, y0, sc, fill, px, py };
        }
      }
    }
    return best && best.fill > 0.45 ? best : null;
  }
  // a bonus square in a colour we don't know: read its label instead (white letters: D, T or Q, then L or W)
  function readLabel(x, y, p, D, L, W, H) {
    const a = Math.max(0, Math.round(x - 0.45 * p)),
      b = Math.max(0, Math.round(y - 0.45 * p)),
      c = Math.min(W, Math.round(x + 0.45 * p)),
      d = Math.min(H, Math.round(y + 0.45 * p)),
      w = c - a,
      h = d - b;
    if (w < 8 || h < 8) return null;
    // letters lighter than the square: white, or a little darker under a see-through highlight
    const ls = [];
    for (let j = b; j < d; j += 2) for (let i = a; i < c; i += 2) ls.push(L[j * W + i]);
    const cut = Math.min(215, median(ls) + 45),
      m = new Uint8Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) m[j * w + i] = L[(b + j) * W + a + i] > cut ? 1 : 0;
    const k = comps(m, w, h, 0, 0, w, h),
      big = k.out
        .filter(o => o.h > 0.2 * p && o.h < 0.6 * p && o.w < 0.5 * p)
        .sort((u, v) => v.n - u.n)
        .slice(0, 2)
        .sort((u, v) => u.x - v.x);
    if (big.length !== 2 || Math.abs(big[0].h - big[1].h) > 0.2 * big[0].h) return null;
    const ch = big.map((o, j) => {
      const F = new Float32Array(w * h).fill(255);
      for (let i = 0; i < w * h; i++) if (k.lab[i] === o.id) F[i] = 0;
      return classifyD(norm(F, w, o, 128), j ? 'LW' : 'DTQ');
    });
    if (ch.some(([, ds]) => ds > 90)) return null;
    /* only two or three letters to choose from, so a rougher match is enough */ const t =
      ch[0][0] + ch[1][0];
    return ['DL', 'TL', 'QL', 'DW', 'TW', 'QW'].includes(t) ? t : null;
  }
  async function readBoard(file, quarters, dim) {
    await templates();
    digitTemplates();
    const img = await createImageBitmap(file),
      sc = Math.min(2.4, Math.max(1, 1200 / img.width), 1400 / img.width),
      W = Math.round(img.width * sc),
      H = Math.round(img.height * sc),
      cv = canvas(W, H),
      cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, W, H);
    if (img.close) img.close();
    const D = cx.getImageData(0, 0, W, H).data,
      N = W * H;
    // the game sometimes dims the whole screen with a dark blue layer: 39% while a CT is placing squares, 25% when a game is over. Take it off
    if (dim) {
      const [a, c] = dim;
      for (let i = 0; i < N * 4; i += 4)
        for (let z = 0; z < 3; z++)
          D[i + z] = Math.max(0, Math.min(255, Math.round((D[i + z] - a * c[z]) / (1 - a))));
    }
    const kind = new Uint8Array(N),
      L = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = D[i * 4],
        g = D[i * 4 + 1],
        b = D[i * 4 + 2];
      L[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      let bd = 900,
        k = 0;
      for (let j = 0; j < 4; j++) {
        const c = BCOL[j],
          e = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
        if (e < bd) {
          bd = e;
          k = j + 1;
        }
      }
      kind[i] = k;
    }
    const sq = [];
    for (let k = 1; k < 5; k++) {
      const m = new Uint8Array(N);
      for (let i = 0; i < N; i++) m[i] = kind[i] === k ? 1 : 0;
      for (const c of comps(m, W, H, 0, 0, W, H).out)
        if (c.w > 0.02 * W && c.w < 0.14 * W && c.w / c.h > 0.82 && c.w / c.h < 1.22 && c.n > 0.4 * c.w * c.h)
          sq.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, s: (c.w + c.h) / 2, t: BCOL[k - 1][3] });
    }
    // every square votes for where the top-left corner would be. The right size and place collects the most votes
    let best = null;
    const size = sq.length ? median(sq.map(q => q.s)) : 0;
    if (size)
      for (const lay of Object.keys(quarters)) {
        const n = lay === 'S' ? 15 : +lay,
          Q = quarters[lay],
          h = (n - 1) / 2,
          spots = { t: [], d: [], D: [], T: [] };
        for (let r = 0; r < n; r++)
          for (let c = 0; c < n; c++) {
            const t = Q[r > h ? n - 1 - r : r][c > h ? n - 1 - c : c];
            if (spots[t]) spots[t].push([r, c]);
          }
        for (let p = size * 1.02; p < size * 1.3; p += size * 0.01) {
          const bin = new Map(),
            u = p * 0.2;
          sq.forEach((q, i) => {
            for (const [r, c] of spots[q.t]) {
              const X = Math.round((q.x - c * p) / u),
                Y = Math.round((q.y - r * p) / u);
              for (let a = -1; a < 2; a++)
                for (let b = -1; b < 2; b++) {
                  const k = (X + a) * 1e5 + Y + b;
                  let z = bin.get(k);
                  if (!z) bin.set(k, (z = new Map()));
                  if (!z.has(i)) z.set(i, [r, c]);
                }
            }
          });
          for (const z of bin.values())
            if (z.size > 3 && (!best || z.size >= best.z.size)) {
              let err = 0;
              const it = [...z];
              const mx = it.reduce((s, [i, [, c]]) => s + sq[i].x - c * p, 0) / it.length,
                my = it.reduce((s, [i, [r]]) => s + sq[i].y - r * p, 0) / it.length;
              for (const [i, [r, c]] of it)
                err += Math.abs(sq[i].x - c * p - mx) + Math.abs(sq[i].y - r * p - my);
              err /= it.length * p;
              if (!best || z.size > best.z.size || err < best.err) best = { n, lay, p, z, mx, my, err };
            }
        }
      }
    // the squares of the other bonus colours (QL, QW, ?) help find the grid when the layout isn't known
    const sqx = sq.slice();
    for (const [k, cr, cg, cb] of KC.slice(5)) {
      const m = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const e = (D[i * 4] - cr) ** 2 + (D[i * 4 + 1] - cg) ** 2 + (D[i * 4 + 2] - cb) ** 2;
        m[i] = e < 900 ? 1 : 0;
      }
      for (const c of comps(m, W, H, 0, 0, W, H).out)
        if (c.w > 0.02 * W && c.w < 0.14 * W && c.w / c.h > 0.82 && c.w / c.h < 1.22 && c.n > 0.4 * c.w * c.h)
          sqx.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, s: (c.w + c.h) / 2, t: k });
    }
    {
      const m = new Uint8Array(N);
      for (let i = 0; i < N; i++)
        m[i] =
          Math.abs(D[i * 4] - 238) < 8 && Math.abs(D[i * 4 + 1] - 237) < 8 && Math.abs(D[i * 4 + 2] - 235) < 8
            ? 1
            : 0;
      for (const c of comps(m, W, H, 0, 0, W, H).out)
        if (c.w > 0.02 * W && c.w < 0.14 * W && c.w / c.h > 0.82 && c.w / c.h < 1.22 && c.n > 0.6 * c.w * c.h)
          sqx.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, s: (c.w + c.h) / 2, t: '' });
    }
    const fit = gridFit(sqx, sqx.length ? median(sqx.map(q => q.s)) : 0, D, W, H);
    let n,
      p,
      x0,
      y0,
      lay,
      how = 'layout';
    if (best && best.z.size >= 0.5 * sq.length) {
      n = best.n;
      p = best.p;
      x0 = best.mx;
      y0 = best.my;
      lay = best.lay;
      {
        const it = [...best.z],
          m = it.length,
          mc = it.reduce((s, [, [, c]]) => s + c, 0) / m,
          mr = it.reduce((s, [, [r]]) => s + r, 0) / m,
          ax = it.reduce((s, [i]) => s + sq[i].x, 0) / m,
          ay = it.reduce((s, [i]) => s + sq[i].y, 0) / m;
        let a = 0,
          b = 0;
        for (const [i, [r, c]] of it) {
          a += (c - mc) * (sq[i].x - ax) + (r - mr) * (sq[i].y - ay);
          b += (c - mc) ** 2 + (r - mr) ** 2;
        }
        if (b) p = a / b;
        x0 = ax - mc * p;
        y0 = ay - mr * p;
      }
    }
    // a known layout that explains only some of the squares, or puts the board somewhere else than the grid does, was a lucky match: the grid wins
    if (
      fit &&
      (!n || fit.n !== n || Math.abs(fit.x0 - x0) > 0.35 * p || Math.abs(fit.y0 - y0) > 0.35 * p) &&
      (!n || best.z.size < 0.9 * sq.length)
    ) {
      n = fit.n;
      p = fit.p;
      x0 = fit.x0;
      y0 = fit.y0;
      lay = String(n);
      how = 'grid';
    }
    if (!n) throw new Error('No board found');
    // the letter in a box around (x,y). hs = how tall letters can be. Tries dark letters, then the white ones used for the last move
    const ink = (x, y, rx, ry, lo, hi) => {
      const a = Math.max(0, Math.round(x - rx)),
        b = Math.max(0, Math.round(y - ry)),
        c = Math.min(W, Math.round(x + rx)),
        d = Math.min(H, Math.round(y + ry)),
        w = c - a,
        h = d - b;
      if (w < 8 || h < 8) return null;
      const v = [];
      for (let j = b; j < d; j += 2) for (let i = a; i < c; i += 2) v.push(L[j * W + i]);
      const bg = median(v);
      let got = null;
      for (const white of [0, 1]) {
        const m = new Uint8Array(w * h),
          cut = white ? Math.max(205, (bg + 255) / 2) : Math.min(95, (bg + 35) / 2);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const q = (b + j) * W + a + i;
            m[j * w + i] = white
              ? Math.min(D[q * 4], D[q * 4 + 1], D[q * 4 + 2]) > cut
                ? 1
                : 0
              : L[q] < cut
                ? 1
                : 0;
          }
        const k = comps(m, w, h, 0, 0, w, h),
          o = k.out
            .filter(
              z =>
                z.h > lo &&
                z.h < hi &&
                z.w < hi * 1.15 &&
                Math.abs(z.x + z.w / 2 + a - x) < 0.3 * hi &&
                Math.abs(z.y + z.h / 2 + b - y) < 0.4 * hi,
            )
            .sort((s, t) => t.n - s.n)[0];
        if (!o) continue;
        const F = new Float32Array(w * h).fill(255);
        for (let i = 0; i < w * h; i++) if (k.lab[i] === o.id) F[i] = 0;
        const [ch, ds] = classifyD(norm(F, w, o, 128));
        if (!got || ds < got.ds) got = { ch, ds, x: a + o.x, y: b + o.y, w: o.w, h: o.h, o, k, w2: w, white };
      }
      return got;
    };
    // the points printed on a tile, in its top-right corner (they can change in some games). null: no number, so a blank tile
    const pts = (x, y, q, t, isRack) => {
      const a = Math.max(0, Math.round(x - 0.08 * q)),
        b = Math.max(0, Math.round(y - 0.5 * q)),
        c = Math.min(W, Math.round(x + 0.5 * q)),
        d = Math.min(H, Math.round(y - 0.14 * q)),
        w = c - a,
        h = d - b;
      if (w < 6 || h < 6) return null;
      const mn = k => Math.min(D[k * 4], D[k * 4 + 1], D[k * 4 + 2]),
        v = [];
      for (let j = b; j < d; j += 2)
        for (let i = a; i < c; i += 2) v.push(t.white ? mn(j * W + i) : L[j * W + i]);
      v.sort((u, z) => u - z);
      const bg = v[v.length >> 1],
        hi = v[Math.floor(0.98 * (v.length - 1))],
        m = new Uint8Array(w * h),
        cut = t.white ? (bg + hi) / 2 : Math.min(110, (bg + 40) / 2);
      if (t.white && hi - bg < 50) return null;

      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = (b + j) * W + a + i;
          m[j * w + i] = t.white ? (mn(k) > cut ? 1 : 0) : L[k] < cut ? 1 : 0;
        }
      // a boosted rack tile has its points in a cream circle
      let cream = 0;
      if (isRack)
        for (let j = b; j < d; j++)
          for (let i = a; i < c; i++) {
            const q = (j * W + i) * 4,
              r = D[q],
              g = D[q + 1],
              u = D[q + 2];
            if (r > 225 && g > 195 && u > 100 && u < 215 && r - u > 35) cream++;
          }
      cream /= w * h;
      const k = comps(m, w, h, 0, 0, w, h),
        lx = t.x,
        ly = t.y,
        lw = t.w,
        lh = t.h;
      const ds = k.out
        .filter(
          z =>
            z.h > 0.09 * q &&
            z.h < 0.24 * q &&
            z.w < 0.2 * q &&
            z.n > 0.12 * z.w * z.h &&
            !(a + z.x < lx + lw && a + z.x + z.w > lx && b + z.y < ly + lh && b + z.y + z.h > ly),
        )
        .sort((u, v) => u.x - v.x);
      const none = { v: null, sure: false, dist: 1e9, gap: 0, cream };
      if (!ds.length) return none;
      const hh = median(ds.map(z => z.h)),
        yy = median(ds.map(z => z.y + z.h / 2));
      const row = ds
        .filter(z => Math.abs(z.h - hh) < 0.3 * hh && Math.abs(z.y + z.h / 2 - yy) < 0.3 * hh)
        .slice(-2);
      if (!row.length) return none;
      let out = '',
        dist = 0,
        gap = 1e9;
      const rks = [];
      for (const z of row) {
        const F = new Float32Array(w * h).fill(255);
        for (let i = 0; i < w * h; i++) if (k.lab[i] === z.id) F[i] = 0;
        const nz = norm(F, w, z, 128),
          rk = tileRank(nz, isRack ? 2 : t.white ? 1 : 0);
        rks.push(Object.fromEntries(rk));
        out += rk[0][0];
        dist = Math.max(dist, rk[0][1]);
        gap = Math.min(gap, rk[1][1] - rk[0][1]);
      }
      // sure: every digit looks like one digit and not another (checked on 5,600 real tile numbers)
      return { v: +out, sure: dist < 20 && gap > 10, dist, gap, cream, rks };
    };
    // the points in the cream circle of a boosted rack tile: find the circle, then the dark digits inside it
    const badge = (x, y, q) => {
      const a = Math.max(0, Math.round(x - 0.1 * q)),
        b = Math.max(0, Math.round(y - 0.66 * q)),
        c = Math.min(W, Math.round(x + 0.78 * q)),
        d = Math.min(H, Math.round(y - 0.1 * q)),
        w = c - a,
        h = d - b;
      if (w < 8 || h < 8) return null;
      const cm = new Uint8Array(w * h);
      let n = 0;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = ((b + j) * W + a + i) * 4,
            r = D[k],
            g = D[k + 1],
            u = D[k + 2];
          if (r > 225 && g > 195 && u > 100 && u < 215 && r - u > 35) {
            cm[j * w + i] = 1;
            n++;
          }
        }
      if (n < 0.04 * w * h) return null;
      const parts = comps(cm, w, h, 0, 0, w, h).out.sort((u, v) => v.n - u.n),
        big = parts[0];
      if (!big || big.h < 0.12 * q) return null;
      // two-digit numbers can split the circle into pieces: join the pieces that sit beside the biggest one
      const disc = { ...big };
      for (const z of parts.slice(1))
        if (
          z.n > 0.08 * big.n &&
          z.h > 0.75 * big.h &&
          z.y < big.y + big.h &&
          z.y + z.h > big.y &&
          z.x < disc.x + disc.w + 0.12 * big.h &&
          z.x + z.w > disc.x - 0.12 * big.h &&
          Math.max(disc.x + disc.w, z.x + z.w) - Math.min(disc.x, z.x) < 1.3 * big.h
        ) {
          const x1 = Math.min(disc.x, z.x),
            y1 = Math.min(disc.y, z.y);
          disc.w = Math.max(disc.x + disc.w, z.x + z.w) - x1;
          disc.h = Math.max(disc.y + disc.h, z.y + z.h) - y1;
          disc.x = x1;
          disc.y = y1;
        }
      const pad = Math.round(0.1 * disc.h),
        bx = Math.max(0, disc.x - pad),
        by = Math.max(0, disc.y - pad),
        bw = Math.min(w, disc.x + disc.w + pad) - bx,
        bh = Math.min(h, disc.y + disc.h + pad) - by,
        dm = new Uint8Array(bw * bh);
      for (let j = 0; j < bh; j++)
        for (let i = 0; i < bw; i++) dm[j * bw + i] = L[(b + by + j) * W + a + bx + i] < 120 ? 1 : 0;
      const ox = disc.x - bx,
        k = comps(dm, bw, bh, 0, 0, bw, bh);
      // a digit broken into a top and a bottom piece (by a sparkle) is put back together
      const oy = disc.y - by,
        pc = k.out
          .filter(
            z =>
              z.n > 0.004 * disc.w * disc.h &&
              z.y + z.h / 2 > oy + 0.12 * disc.h &&
              z.y + z.h / 2 < oy + 0.88 * disc.h &&
              z.x + z.w / 2 > ox + 0.1 * disc.w &&
              z.x + z.w / 2 < ox + 0.9 * disc.w &&
              z.y >= oy - 1 &&
              z.y + z.h <= oy + disc.h + 1,
          )
          .sort((u, v) => u.y - v.y),
        grp = [];
      for (const z of pc) {
        const g = grp.find(
          g =>
            Math.min(g.x + g.w, z.x + z.w) - Math.max(g.x, z.x) > 0.5 * Math.min(g.w, z.w) &&
            z.y - (g.y + g.h) < 0.12 * disc.h,
        );
        if (g) {
          const x1 = Math.min(g.x, z.x),
            y1 = Math.min(g.y, z.y);
          g.w = Math.max(g.x + g.w, z.x + z.w) - x1;
          g.h = Math.max(g.y + g.h, z.y + z.h) - y1;
          g.x = x1;
          g.y = y1;
          g.ids.push(z.id);
        } else grp.push({ x: z.x, y: z.y, w: z.w, h: z.h, ids: [z.id] });
      }
      const ds = grp
        .filter(
          z =>
            z.h > 0.35 * disc.h &&
            z.h < 0.95 * disc.h &&
            z.w < 0.8 * disc.w &&
            z.x + z.w / 2 > ox + 0.1 * disc.w &&
            z.x + z.w / 2 < ox + 0.9 * disc.w,
        )
        .sort((u, v) => u.x - v.x)
        .slice(-2);
      if (!ds.length) return { v: null, cream: 1 };
      let out = '',
        dist = 0,
        gap = 1e9;
      for (const z of ds) {
        const F = new Float32Array(bw * bh).fill(255);
        for (let i = 0; i < bw * bh; i++) if (z.ids.includes(k.lab[i])) F[i] = 0;
        const nz = norm(F, bw, z, 128),
          rk = tileRank(nz, 3);
        let ch = rk[0][0];
        if ('689'.includes(ch) && tallHole(nz)) ch = '0';
        out += ch;
        dist = Math.max(dist, rk[0][1]);
        gap = Math.min(gap, rk.length > 1 ? rk[1][1] - rk[0][1] : 99);
      }
      return { v: +out, dist, gap, cream: 1 };
    };
    // a tile on fire (the Fire Tile bonus): white digits in a pink and purple flame, in the same corner as the cream circle
    const flame = (x, y, q) => {
      const a = Math.max(0, Math.round(x - 0.1 * q)),
        b = Math.max(0, Math.round(y - 0.8 * q)),
        c = Math.min(W, Math.round(x + 0.8 * q)),
        d = Math.min(H, Math.round(y - 0.02 * q)),
        w = c - a,
        h = d - b;
      if (w < 8 || h < 8) return null;
      const fm = new Uint8Array(w * h),
        wm = new Uint8Array(w * h);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = ((b + j) * W + a + i) * 4,
            r = D[k],
            g = D[k + 1],
            u = D[k + 2];
          if (r - g > 50 && u - g > 90 && u > 165 && g < 130) fm[j * w + i] = 1;
          if (Math.min(r, g, u) > 185) wm[j * w + i] = 1;
        }
      // white shapes the size of a digit, with flame on nearly all of the ring around them. The smoke has no number in it
      const k = comps(wm, w, h, 0, 0, w, h),
        pad = Math.max(2, Math.round(0.03 * q)),
        ds = k.out
          .filter(v => {
            if (v.h < 0.1 * q || v.h > 0.26 * q || v.w > 0.2 * q || v.n < 0.2 * v.w * v.h) return false;
            let t = 0,
              f = 0;
            const x0 = v.x - pad,
              x1 = v.x + v.w + pad - 1,
              y0 = v.y - pad,
              y1 = v.y + v.h + pad - 1;
            for (let j = y0; j <= y1; j++)
              for (let i = x0; i <= x1; i++) {
                if (j > y0 && j < y1 && i > x0 && i < x1) continue;
                t++;
                if (i >= 0 && j >= 0 && i < w && j < h && (fm[j * w + i] || wm[j * w + i])) f++;
              }
            return f > 0.8 * t;
          })
          .sort((u, v) => u.x - v.x)
          .slice(0, 2);
      if (!ds.length) return null;
      let out = '',
        dist = 0;
      for (const t of ds) {
        const F = new Float32Array(w * h).fill(255);
        for (let i = 0; i < w * h; i++) if (k.lab[i] === t.id) F[i] = 0;
        const nz = norm(F, w, t, 128),
          rk = tileRank(nz, 3);
        let ch = rk[0][0];
        if ('689'.includes(ch) && tallHole(nz)) ch = '0';
        out += ch;
        dist = Math.max(dist, rk[0][1]);
      }
      return { v: +out, dist };
    };
    // what a tile on fire is worth: the number if it reads clearly, or its usual points plus 5
    const burn = (x, y, q, base) => {
      const f = flame(x, y, q);
      return f ? (f.v >= base + 5 && f.v <= 50 && f.dist < 45 ? f.v : base + 5) : null;
    };
    // how well the number matches a given value (lower is better)
    const fits = (pv, v) => {
      const s = String(v);
      if (!pv || !pv.rks || pv.rks.length !== s.length) return 1e9;
      let d = 0;
      for (let j = 0; j < s.length; j++) d += pv.rks[j][s[j]] ?? 1e9;
      return d;
    };
    // boosts seen so far add 1 point. So on the board, a tile is boosted if its number looks clearly more like that than its usual value
    const boosted = (pv, c) => {
      if (!pv || pv.v === null) return null;
      const s = STD[c],
        up = fits(pv, s + 1),
        no = fits(pv, s);
      if (up < no - BM && up < 22 * String(s + 1).length) return s + 1;
      return pv.sure && pv.gap > 15 && pv.v > s + 1 && pv.v <= 50 ? pv.v : null;
    };
    const cells = [],
      soft = [],
      blanks = [],
      vals = [],
      bon = [],
      mc = [];
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const x = x0 + c * p,
          y = y0 + r * p,
          e = 0.34 * p,
          px = [[], [], []];
        let tot = 0;
        for (let j = Math.round(y - e); j <= y + e; j += 2)
          for (let i = Math.round(x - e); i <= x + e; i += 2) {
            const q = j * W + i;
            if (q < 0 || q >= N || i < 0 || i >= W) continue;
            tot++;
            for (let z = 0; z < 3; z++) px[z].push(D[q * 4 + z]);
          }
        if (!tot) {
          bon[cells.length] = '';
          cells.push('');
          continue;
        } // off the edge of the picture: nothing to read
        const m = px.map(median);
        let flat = 0;
        for (let i = 0; i < tot; i++)
          if (Math.abs(px[0][i] - m[0]) + Math.abs(px[1][i] - m[1]) + Math.abs(px[2][i] - m[2]) < 30) flat++;
        bon[cells.length] = squareKind(m, px, tot);
        if (bon[cells.length] === '?' && cells.length !== (n * n - 1) / 2) {
          const t = readLabel(x, y, p, D, L, W, H),
            k = near(m);
          const kb = ['DL', 'TL', 'QL', 'DW', 'TW', 'QW'].includes(k[0]) && k[1] < 75 ? k[0] : '';
          bon[cells.length] = t && (t[0] === 'T' || !kb || kb[1] !== t[1]) ? t : kb || '?';
        }
        /* the label decides; colour only settles D or Q, which look alike in a label */ mc[cells.length] = m;
        if (flat > 0.93 * tot) {
          cells.push('');
          continue;
        } // plain empty square
        const t = ink(x, y, 0.5 * p, 0.5 * p, 0.42 * p, 0.72 * p);
        if (!t || t.ds > 42) {
          cells.push('');
          if (t) soft.push(cells.length - 1);
          continue;
        } // a bonus label or the start square
        // the points in the top corner, compared with how dark (or white) the letter is. Nothing there means it's a blank tile
        const v = [],
          dk = [],
          w = t.w2;
        let red = 0;
        for (let j = Math.max(0, Math.round(y - 0.425 * p)); j <= y - 0.255 * p; j++)
          for (let i = Math.round(x + 0.2 * p); i <= x + 0.4 * p && i < W; i++) {
            const q = j * W + i;
            v.push(L[q]);
            if (
              Math.max(Math.abs(D[q * 4] - 245), Math.abs(D[q * 4 + 1] - 83), Math.abs(D[q * 4 + 2] - 34)) <
              14
            )
              red++;
          }
        for (let j = 0; j < t.h; j++)
          for (let i = 0; i < t.w; i++)
            if (t.k.lab[(t.o.y + j) * w + t.o.x + i] === t.o.id) dk.push(L[(t.y + j) * W + t.x + i]);
        v.sort((a, b) => a - b);
        const bg = v[v.length >> 1],
          k = Math.max(2, Math.round(v.length * 0.06)),
          num = (bg - v[t.white ? v.length - k : k]) / (bg - median(dk));
        // the last move's score sits in an orange bubble (245, 83, 34 once the browser has applied the picture's colour profile) that can hide the number. Then there's no telling, and few tiles are blanks
        if (num < 0.3 && red < 0.1 * v.length) blanks.push([num, cells.length]);
        const pv = pts(x, y, p, t); // a letter worth more than usual (a boost in some games). Its points only go up, and stay a sure read, so plain tiles never change
        vals[cells.length] = boosted(pv, t.ch);
        if (t.ds >= GOOD) soft.push(cells.length);
        bon[cells.length] = '';
        cells.push(t.ch);
      }
    if (bon[(n * n - 1) / 2] === '?') bon[(n * n - 1) / 2] = ''; // the purple start square
    const ice = underLayers(n, cells, bon, mc);
    // event games (the 11 by 11 boards: 5 moves each; Superscore: 10 each) show how many moves you have left just above the board, on the left: "5 Moves". Normal games show other things there
    let bar = null;
    const moves = (() => {
      const top = y0 - 0.5 * p,
        q = W;
      const at = yc => {
        const pv = [];
        for (let j = Math.round(yc - 0.005 * q); j <= yc + 0.005 * q; j++)
          for (let i = Math.round(0.012 * q); i < 0.03 * q; i++) {
            const k = (j * W + i) * 4;
            pv.push([D[k], D[k + 1], D[k + 2]]);
          }
        if (!pv.length) return null;
        const pc = [0, 1, 2].map(z => median(pv.map(x => x[z]))),
          a = 0,
          b = Math.max(0, Math.round(yc - 0.032 * q)),
          c = Math.round(0.45 * q),
          d = Math.min(H, Math.round(yc + 0.032 * q)),
          w = c - a,
          h = d - b;
        if (h < 10) return null;
        const m = new Uint8Array(w * h);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const k = ((b + j) * W + a + i) * 4;
            m[j * w + i] = Math.hypot(D[k] - pc[0], D[k + 1] - pc[1], D[k + 2] - pc[2]) > 55 ? 1 : 0;
          }
        const k = comps(m, w, h, 0, 0, w, h),
          cs = k.out
            .filter(
              z =>
                z.h > 0.018 * q &&
                z.h < 0.05 * q &&
                z.w < 0.06 * q &&
                z.n > 0.15 * z.w * z.h &&
                z.y > 0 &&
                z.y + z.h < h,
            )
            .sort((u, z) => u.x - z.x);
        if (cs.length < 4) return null;
        const first = cs.find(z => Math.abs(z.y + z.h / 2 - (yc - b)) < 0.012 * q);
        if (!first || first.x > 0.09 * q) return null;
        const row = [first];
        for (const z of cs) {
          if (z.x <= first.x) continue;
          const l = row[row.length - 1];
          if (
            z.y < first.y + first.h &&
            z.y + z.h > first.y &&
            z.x - (l.x + l.w) < (row.length === 1 ? 1.6 : 0.9) * first.h
          )
            row.push(z);
        }
        if (row.length < 4) return null;
        let out = '',
          j = 0;
        for (; j < 2 && j < row.length; j++) {
          const z = row[j],
            F = new Float32Array(w * h).fill(255);
          for (let i = 0; i < w * h; i++) if (k.lab[i] === z.id) F[i] = 0;
          const [ch, dd] = digitOf(norm(F, w, z, 128));
          if (dd > 45) break;
          out += ch;
        }
        // after the number comes "Moves" or "moves": an M or m, wider than tall, with a gap before it
        const M = row[j];
        if (
          !out ||
          !M ||
          M.w < 0.85 * M.h ||
          M.h < 0.55 * row[0].h ||
          M.h > 1.2 * row[0].h ||
          M.x - (row[j - 1].x + row[j - 1].w) < 0.12 * row[0].h
        )
          return null;
        const n = +out;
        return n >= 1 && n <= 20 ? n : null;
      };
      // Legendary Ladder shows the target score on the same line: a bar reading "172/365" (your score / the target), in white
      const goal = yc => {
        const a = Math.round(0.26 * q),
          b = Math.max(0, Math.round(yc - 0.03 * q)),
          c = Math.round(0.78 * q),
          d = Math.min(H, Math.round(yc + 0.03 * q)),
          w = c - a,
          h = d - b,
          m = new Uint8Array(w * h);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const k = ((b + j) * W + a + i) * 4;
            m[j * w + i] = Math.min(D[k], D[k + 1], D[k + 2]) > 205 ? 1 : 0;
          }
        const k = comps(m, w, h, 0, 0, w, h),
          cs = k.out
            .filter(
              z =>
                z.h > 0.02 * q &&
                z.h < 0.05 * q &&
                z.w < 0.05 * q &&
                Math.abs(z.y + z.h / 2 - (yc - b)) < 0.012 * q,
            )
            .sort((u, z) => u.x - z.x);
        if (cs.length < 3) return null;
        const row = [cs[0]];
        for (const z of cs.slice(1)) {
          const l = row[row.length - 1];
          if (z.x - (l.x + l.w) < 0.6 * cs[0].h) row.push(z);
          else break;
        }
        return row
          .map(z => {
            const F = new Float32Array(w * h).fill(255);
            for (let i = 0; i < w * h; i++) if (k.lab[i] === z.id) F[i] = 0;
            const nz = norm(F, w, z, 128);
            const [ch, dd] = digitOf(nz, barDigits());
            return lean(z, k.lab, w) ? '#' : dd > 45 ? '?' : ch;
          })
          .join('');
      };
      // the / leans: its ink is further right at the top than at the bottom
      const lean = (z, lab, w) => {
        let t = 0,
          tn = 0,
          u = 0,
          un = 0;
        for (let j = 0; j < z.h; j++)
          for (let i = 0; i < z.w; i++)
            if (lab[(z.y + j) * w + z.x + i] === z.id) {
              if (j < z.h / 3) {
                t += i;
                tn++;
              } else if (j > (2 * z.h) / 3) {
                u += i;
                un++;
              }
            }
        return tn && un && t / tn - u / un > 0.3 * z.w;
      };
      for (let yc = top - 0.01 * q; yc > top - 0.27 * q && yc > 0.04 * q; yc -= 0.006 * q) {
        const n = at(Math.round(yc));
        if (n) {
          bar = goal(Math.round(yc));
          return n;
        }
      }
      return null;
    })();
    // your letters: a row of big tiles under the board, seven places across the same width
    const wide = n * p,
      left = x0 - 0.5 * p,
      slot = i => left + (0.0577 + 0.1474 * i) * wide,
      lt = 0.052 * wide,
      ht = 0.095 * wide;
    let rack = '',
      used = '';
    const rv = []; // used: which of the 7 places hold a tile, as 1s and 0s
    {
      const m = new Uint8Array(N),
        ya = Math.round(y0 + (n - 0.3) * p);
      for (let i = ya * W; i < N; i++) m[i] = L[i] < 62 ? 1 : 0;
      const big =
        ya < H
          ? comps(m, W, H, 0, ya, W, H).out.filter(
              z =>
                z.h > lt &&
                z.h < ht &&
                z.w < ht &&
                [0, 1, 2, 3, 4, 5, 6].some(i => Math.abs(slot(i) - z.x - z.w / 2) < 0.03 * wide),
            )
          : [];
      let row = [];
      for (const s of big) {
        const g = big.filter(z => Math.abs(z.y + z.h / 2 - s.y - s.h / 2) < 0.02 * wide);
        if (g.length > row.length) row = g;
      }
      if (row.length) {
        const y = median(row.map(z => z.y + z.h / 2));
        for (let i = 0; i < 7; i++) {
          const x = slot(i),
            t = ink(x, y, 0.07 * wide, 0.065 * wide, lt, ht);
          if (t && !t.white && t.ds < 42) {
            const pv = pts(x, y, RQ * wide, t, 1);
            const fv = burn(x, y, RQ * wide, STD[t.ch]),
              bg = fv ? null : badge(x, y, RQ * wide);
            rv.push(
              fv
                ? fv
                : bg
                  ? bg.v > STD[t.ch] && bg.v <= 50 && bg.dist < 60
                    ? bg.v
                    : pv && pv.v === STD[t.ch] && pv.dist < 20
                      ? null
                      : STD[t.ch] + 1
                  : null,
            );
            /* a cream patch with no number in it, while the tile's own number clearly reads the usual value: a tile design with cream in it (like the ice-cream tiles), not a boosted letter */ rack +=
              t.ch;
            used += 1;
            continue;
          }
          let s = 0,
            k = 0;
          for (let b = -8; b <= 8; b += 2)
            for (let a = -8; a <= 8; a += 2) {
              const q = (Math.round(y + b * 0.004 * wide) * W + Math.round(x + a * 0.004 * wide)) * 4;
              k++;
              if (Math.max(D[q], D[q + 1], D[q + 2]) - Math.min(D[q], D[q + 1], D[q + 2]) > 45) s++;
            }
          if (s > 0.7 * k) {
            rack += '?';
            const fv = burn(x, y, RQ * wide, 0),
              bg = fv ? null : badge(x, y, RQ * wide);
            rv.push(fv ? fv : bg ? (bg.v > 0 && bg.v <= 50 && bg.dist < 60 ? bg.v : 1) : null);
            used += 1;
          } else used += 0;
        }
      }
    }
    // how many blanks the game has: 4 on Legendary Ladder, 3 on Superscore, otherwise 2 (the same as the tile sets in solver.js).
    // The clearest ones on the board are kept, after any on your rack
    const quad = bon.some(k => k === 'QL' || k === 'QW'),
      most = n === 11 ? (quad || (bar && bar.includes('#')) ? 4 : 2) : quad || lay === 'S' ? 3 : 2,
      held = rack.split('?').length - 1;
    blanks
      .sort((a, b) => a[0] - b[0])
      .slice(0, Math.max(0, most - held))
      .forEach(([, i]) => (cells[i] = cells[i].toLowerCase()));
    let scores = null;
    try {
      scores = readScores(L, W, H, Math.max(0, Math.round(y0 - 0.6 * p)));
    } catch (e) {}
    // a gap between your letters means some of them are on the board but not played yet
    const placed = /10+1/.test(used);
    // the board runs off the picture: at the sides when it's zoomed in, at the top or bottom when the picture was cropped
    const zoomed =
      x0 - 0.5 * p < -0.02 * W ||
      x0 + (n - 0.5) * p > 1.02 * W ||
      y0 - 0.5 * p < -0.02 * W ||
      y0 + (n - 0.5) * p > H + 0.02 * W;
    return {
      n,
      cells,
      rack,
      soft,
      scores,
      placed,
      used,
      zoomed,
      vals,
      rv,
      bon,
      ice,
      lay,
      how,
      target: (() => {
        if (!bar) return null;
        const me = scores && String(scores[0]);
        let t = null;
        // trusted only when the number before the / reads as your score: that checks the thin digits were read right
        if (me && bar.startsWith(me + '#')) t = bar.slice(me.length + 1);
        return t && /^\d{2,4}$/.test(t) ? +t : null;
      })(),
      bar,
      moves: moves && moves <= (n === 11 ? 5 : lay === 'S' ? 10 : 20) ? moves : null,
      geo: [x0 / W, y0 / W, p / W],
    };
  }
  const DIMS = [
    [0.394, [7, 34, 62]],
    [0.245, [0, 11, 50]],
  ];
  // a dimmed screen is only tried when the normal reading finds no board
  async function read(file, quarters) {
    let o = null,
      err = null;
    try {
      o = await readBoard(file, quarters);
    } catch (e) {
      if (e.message !== 'No board found') throw e;
      err = e;
    }
    const unk = x => (x.bon || []).filter(k => k === '?').length;
    if (o && !(o.how === 'grid' && unk(o) > 2)) return o;
    for (const d of DIMS) {
      try {
        const q = await readBoard(file, quarters, d);
        q.dimmed = true;
        if (!o || unk(q) < unk(o)) return q;
      } catch (e) {
        if (e.message !== 'No board found') throw e;
      }
    }
    if (o) return o;
    throw err;
  }
  return { read };
})();
if (!PAGE)
  onmessage = async e => {
    try {
      postMessage({ ok: await SCAN.read(e.data.file, e.data.q) });
    } catch (err) {
      postMessage({ err: err.message });
    }
  };
else {
  // read in the background so the page doesn't freeze. If that's blocked or not supported, read it on the page
  const here = SCAN.read,
    src = document.currentScript && document.currentScript.src;
  SCAN.read = (file, q) => {
    if (!src || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return here(file, q);
    return new Promise((ok, no) => {
      let w;
      const end = () => {
          if (w) w.terminate();
          w = null;
        },
        onPage = () => {
          end();
          here(file, q).then(ok, no);
        };
      try {
        w = new Worker(src);
        w.onmessage = e => {
          const d = e.data;
          if (d.ok) {
            end();
            ok(d.ok);
          } else if (d.err === 'No board found') {
            end();
            no(new Error(d.err));
          } else onPage();
        };
        w.onerror = e => {
          e.preventDefault();
          onPage();
        };
        w.postMessage({ file, q });
      } catch (e) {
        onPage();
      }
    });
  };
}
