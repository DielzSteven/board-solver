{
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
  let CL = [],
    RL = [],
    XL = [],
    wbHold = /[?&]shared\b/.test(location.search) && self === top; // opened by a shared screenshot: wait for it instead of solving the last board
  const FEEDBACK = 'wordwise.fb@gmail.com'; // where problems, ideas and new words are sent
  const LEVEL = 3; // how hard Smart pick thinks
  const WBKINDS = ['', 'DL', 'TL', 'DW', 'TW', 'QL', 'QW', 'CT', 'MY']; // CT gives no bonus itself; ? (MY) is a Mystery Tile, which gives a surprise bonus
  const wbList = t => [
    ...new Set(
      String(t || '')
        .toUpperCase()
        .split(/[^A-Z]+/)
        .filter(w => w.length > 1 && w.length < 16),
    ),
  ];
  const wbNum = v =>
    v === '' || v == null || !Number.isFinite(+v) ? null : Math.max(0, Math.min(2000, Math.round(+v)));
  // the standard squares of a board. lay is the game it's for: S = Superscore, L = Legendary Ladder, otherwise the usual game of that size.
  // Both 11 by 11 games have DL on the four inner squares where wbBonus(11) has TL. The Ladder also has QL, not DW, near the corners
  const wbStd = (n, lay) => {
    const q = wbBonus(n, lay);
    if (n === 11) {
      for (const i of [24, 30, 90, 96]) q[i] = 'DL';
      if (lay === 'L') for (const i of [12, 20, 100, 108]) q[i] = 'QL';
    }
    return q;
  };
  const WB = (() => {
    const s = store('board-solver') || {},
      o = {
        n: s.n === 11 ? 11 : 15,
        b: {},
        q: {},
        qs: {},
        r: String(s.r || '')
          .toUpperCase()
          .replace(/[^A-Z?]/g, '')
          .slice(0, 7),
        yes: wbList(s.yes),
        seen: wbList(s.seen),
        no: wbList(s.no),
        ex: s.ex !== false && (!s.b || s.ex === true),
        me: wbNum(s.me),
        op: wbNum(s.op),
        by: s.by === 'value' ? 'value' : 'points',
        v: {},
        ice: {},
        rt: [],
        goal: wbNum(s.goal) || null,
        lay: { 15: s.lay && s.lay[15] === 'S' ? 'S' : 15, 11: s.lay && s.lay[11] === 'L' ? 'L' : 11 },
        nw: { 15: [], 11: [] },
        ml: wbNum(s.ml) || null,
      }; // lay: which game each board is from, for wbStd
    // boosted rack tiles from the last screenshot, as [letter or ?, points]
    const rt = a =>
      Array.isArray(a)
        ? a
            .filter(t => Array.isArray(t) && /^[A-Z?]$/.test(t[0]) && wbNum(t[1]))
            .map(t => [t[0], wbNum(t[1])])
            .slice(0, 7)
        : [];
    o.rt = rt(s.rt);
    // the game on the other board size, kept while you're not looking at it
    o.g = {};
    const on = 26 - o.n,
      g = s.g && s.g[on];
    if (g && typeof g === 'object')
      o.g[on] = {
        ex: g.ex === true,
        r: String(g.r || '')
          .toUpperCase()
          .replace(/[^A-Z?]/g, '')
          .slice(0, 7),
        me: wbNum(g.me),
        op: wbNum(g.op),
        ml: wbNum(g.ml) || null,
        goal: wbNum(g.goal) || null,
        rt: rt(g.rt),
      };
    for (const n of [15, 11]) {
      const b = s.b && s.b[n],
        q = s.q && s.q[n];
      o.b[n] =
        typeof b === 'string' && b.length === n * n
          ? [...b].map(c => (/[A-Za-z]/.test(c) ? c : ''))
          : Array(n * n).fill('');
      o.q[n] =
        Array.isArray(q) && q.length === n * n && q.every(x => WBKINDS.includes(x)) ? q : wbStd(n, o.lay[n]);
      // up to 0.72 an unused 11 by 11 board was saved with TL on its four inner squares. A board with letters keeps the squares it has
      if (n === 11 && !o.b[n].some(Boolean) && o.q[n].join() === wbBonus(n).join()) o.q[n] = wbStd(n, n);
      // letters worth more than usual on the board (square: [letter, points]) and squares frozen for your opponent
      const v = s.v && s.v[n];
      o.v[n] = {};
      if (v && typeof v === 'object')
        for (const i in v) {
          const [c, p] = v[i] || [];
          if (+i >= 0 && +i < n * n && /^[A-Z]$/.test(c) && wbNum(p)) o.v[n][i] = [c, wbNum(p)];
        }
      const ice = s.ice && s.ice[n];
      o.ice[n] = Array.isArray(ice) ? ice.filter(i => Number.isInteger(i) && i >= 0 && i < n * n) : [];
    }
    return o;
  })();
  let wbT = null,
    wbRun = 0,
    wbAll = [],
    wbTimer = 0,
    wbMoves = [],
    wbSel = -1,
    wbN = 8,
    wbAt = -1,
    wbDown = 0,
    wbTyped = '',
    wbPaint = null,
    wbHist = [],
    wbBad = new Set(),
    wbSoft = new Set(),
    wbNew = new Map();
  const wbSave = () =>
    store('board-solver', {
      ex: WB.ex,
      me: WB.me,
      op: WB.op,
      by: WB.by,
      n: WB.n,
      b: { 15: WB.b[15].map(c => c || '.').join(''), 11: WB.b[11].map(c => c || '.').join('') },
      q: WB.q,
      v: WB.v,
      ice: WB.ice,
      rt: WB.rt,
      lay: WB.lay,
      ml: WB.ml,
      goal: WB.goal,
      g: WB.g,
      r: WB.r,
      yes: WB.yes.join(' '),
      seen: WB.seen.filter(w => WB.yes.includes(w)).join(' '),
      no: WB.no.join(' '),
    });
  // what the tiles are worth right now, for the solver: boosted tiles still on the board, and boosted letters still in your rack
  const wbPts = () => {
    const n = WB.n,
      b = WB.b[n],
      cell = [];
    let any = false;
    for (const i in WB.v[n]) {
      const [c, p] = WB.v[n][i];
      if (b[i] === c) {
        cell[i] = p;
        any = true;
      }
    }
    const tiles = [],
      left = WB.rt.slice();
    for (const c of WB.r) {
      const j = left.findIndex(t => t[0] === c);
      if (j < 0) {
        tiles.push([c, null]);
        continue;
      }
      const p = left.splice(j, 1)[0][1];
      tiles.push([c, p]);
      any = true;
    }
    return any ? { cell, tiles } : null;
  };
  // takes the bonus squares and tile points from a scan. Returns a note about anything unusual, for the message
  // the Superscore board is always the same. In a dull picture QL can pass for DL, and TW for DW. So when everything else matches the Superscore board
  // (its ? squares included), those pairs are settled by the board. A board that differs in any other way keeps what the picture shows
  const wbSuper = o => {
    if (o.n !== 15 || !o.bon || (!o.bon.includes('MY') && !o.bon.includes('CT'))) return;
    const S = wbBonus(15, 'S'),
      dull = { QL: 'DL', TW: 'DW' },
      fix = [];
    let off = 0,
      my = 0;
    for (let i = 0; i < 225; i++) {
      if (o.cells[i]) continue;
      const k = o.bon[i] === 'CT' ? 'MY' : o.bon[i];
      if (k === undefined || k === '?') continue;
      if (k === S[i]) {
        if (k === 'MY') my++;
      } else if (dull[S[i]] === k) fix.push(i);
      else off++;
    }
    if (off > 1 || my < 3) return;
    o.lay = 'S';
    for (const i of fix) o.bon[i] = S[i];
  };
  const wbFromScan = o => {
    wbSuper(o);
    const n = o.n;
    const quad = (o.bon || []).some(x => x === 'QL' || x === 'QW'),
      goal = o.target && o.scores ? o.target : null;
    WB.lay[n] = n === 11 ? (quad || goal ? 'L' : 11) : o.lay === 'S' ? 'S' : 15;
    const grid = o.how === 'grid',
      solo = WB.lay[n] === 11,
      std = wbStd(n, WB.lay[n]),
      q = std.slice(),
      // Confetti Tiles are only on the 11 by 11 board. On a 15 by 15 board with QW or QL squares, a square of many colours is a ? square, whatever the reader made of it
      my = n === 15 && (WB.lay[n] === 'S' || quad);
    let unk = 0,
      ct = 0,
      moved = 0;
    WB.nw[n] = [];
    if (o.bon)
      for (let i = 0; i < n * n; i++) {
        if (o.cells[i]) continue;
        const k = my && o.bon[i] === 'CT' ? 'MY' : o.bon[i];
        if (k === '?') {
          unk++;
          continue;
        }
        if (k === undefined) continue;
        q[i] = k;
        if (k === 'CT') ct++;
        else if (k !== std[i]) {
          moved++;
          if (solo && !grid && k) WB.nw[n].push(i);
        }
      }
    WB.q[n] = q;
    WB.qs[n] = q.slice();
    WB.ice[n] = (o.ice || []).filter(i => i >= 0 && i < n * n);
    WB.v[n] = {};
    const up = [];
    (o.vals || []).forEach((p, i) => {
      if (p && o.cells[i] && o.cells[i] < 'a') {
        WB.v[n][i] = [o.cells[i], p];
        up.push(o.cells[i] + ' ' + p);
      }
    });
    WB.rt = [];
    (o.rv || []).forEach((p, j) => {
      const c = o.rack[j];
      if (p && c) {
        WB.rt.push([c, p]);
        up.push((c === '?' ? 'blank' : c) + ' ' + p);
      }
    });
    WB.ml = o.moves || null;
    WB.goal = goal;
    const odd11 = n === 11 && q.some(x => x === 'QL' || x === 'QW');
    let t = WB.lay[n] === 'S' ? 'Superscore board. ' : '';
    const all = n === 11 ? 5 : WB.lay[n] === 'S' ? 10 : 0;
    if (o.moves)
      t +=
        o.moves === 1
          ? 'Your last move, so Smart pick goes for points. '
          : `${o.moves}${all ? ` of ${all}` : ''} moves left. `;
    if (WB.goal) {
      const need = WB.goal - o.scores[0];
      t +=
        need > 0
          ? `Legendary Ladder: you need ${need} more points to reach the target of ${WB.goal}${o.moves ? ` in ${o.moves} move${o.moves > 1 ? 's' : ''}` : ''}. `
          : `Legendary Ladder: you've reached the target of ${WB.goal}. Beat the Legend's score too for a bonus. `;
    }
    if (up.length) t += `Letters worth more than usual: ${up.join(', ')}. `;
    if (grid)
      t += `This board's bonus squares aren't in any layout I know, so I read each one from the picture. If one looks wrong, tap Fix squares under the board. `;
    else if (solo && WB.nw[n].length)
      t += `${WB.nw[n].length} bonus square${WB.nw[n].length > 1 ? 's' : ''} from Confetti Tiles (ringed in yellow). Whoever didn't play the Confetti Tile gets the first chance at them. `;
    else if (moved && !solo) t += 'This board has its own bonus squares, so I used the ones in the picture. ';
    const mys = q.filter((x, i) => x === 'MY' && !o.cells[i]).length;
    if (mys) t += `${mys} Mystery Tile${mys > 1 ? 's' : ''} (?): playing on one gives a surprise bonus. `;
    if (ct)
      t += `${ct} Confetti Tile${ct > 1 ? 's' : ''} (CT): no bonus for the word, but playing on one adds 2 new bonus squares. `;
    if (WB.ice[n].length) t += `${WB.ice[n].length} frozen squares (shown in blue). `;
    if (odd11 && !WB.goal)
      t +=
        "This looks like a Legendary Ladder board, but I couldn't read its target, so Smart pick plays to beat your opponent. ";
    if (unk)
      t += `${unk} square${unk > 1 ? 's have a colour' : ' has a colour'} I don't know yet, so check them with Fix squares under the board. `;
    return t;
  };
  // boards with QL or QW squares have their own tile set. 11 by 11: Legendary Ladder, 66 (the pink ones are Solo Challenge, 64). 15 by 15: Superscore, 95 instead of 104
  const wbOwnSet = () =>
    (WB.n === 11 && !!WB.goal) ||
    (WB.n === 15 && WB.lay[15] === 'S') ||
    WB.q[WB.n].some(x => x === 'QL' || x === 'QW');
  const wbNeed = () => (WB.goal && WB.me !== null ? Math.max(0, WB.goal - WB.me) : 0);
  const wbNow = () => wbMoves[wbSel].all[wbMoves[wbSel].at];
  // undo keeps everything about the game, for both board sizes, since a scan can switch size. Only your word lists and the sort order are left out:
  // undoing a move shouldn't forget a word. A new field on WB is covered without adding it here
  const wbMark = () => {
    const { yes, seen, no, by, ...game } = WB;
    wbHist.push(JSON.stringify({ game, soft: [...wbSoft], short: rkShort }));
    if (wbHist.length > 40) wbHist.shift();
    WB.ex = false;
  };
  // a new game on this board size: nothing carries over from the last one, its layout and tile set included
  const wbFresh = () => {
    const n = WB.n;
    WB.lay[n] = n;
    WB.q[n] = wbStd(n, n);
    delete WB.qs[n];
    WB.v[n] = {};
    WB.ice[n] = [];
    WB.nw[n] = [];
    WB.rt = [];
    WB.me = WB.op = WB.ml = WB.goal = null;
    wbSoft.clear();
    rkShort = 0;
    wbScores();
  };
  // the squares a typed word would cover, or null if it runs off the board
  const wbFit = () => {
    const n = WB.n,
      L = wbDown ? Math.floor(wbAt / n) : wbAt % n;
    return L + wbTyped.length > n ? null : [...wbTyped].map((c, i) => [wbAt + i * (wbDown ? n : 1), c]);
  };
  function wbDraw() {
    const n = WB.n,
      b = WB.b[n],
      q = WB.q[n],
      mid = (n * n - 1) / 2,
      ghost = new Map();
    if (wbAt >= 0 && wbTyped)
      (wbFit() || []).forEach(([i, c]) => {
        if ((b[i] || '').toUpperCase() !== c) ghost.set(i, c);
      });
    else if (wbAt < 0 && !wbPaint && wbSel >= 0 && wbMoves[wbSel])
      wbNow().put.forEach(([i, c]) => ghost.set(i, c));
    const el = $('wbb');
    el.style.setProperty('--n', n);
    if (el.children.length !== n * n)
      el.innerHTML = b
        .map((_, i) => `<button data-i="${i}" tabindex="${i === mid ? 0 : -1}"></button>`)
        .join('');
    b.forEach((t, i) => {
      const e = el.children[i],
        g = ghost.get(i),
        c = g || t;
      e.className = c ? 't' + (g ? ' new' : wbBad.has(i) ? ' bad' : '') + (c >= 'a' ? ' bl' : '') : q[i];
      if (wbSoft.has(i) && !g) e.className += ' un';
      if (i === wbAt) e.className += ' sel';
      const up = !g && t && t < 'a' && WB.v[n][i] && WB.v[n][i][0] === t ? WB.v[n][i][1] : 0;
      if (up) e.className += ' up';
      if (WB.ice[n].includes(i)) e.className += ' ice';
      if (!c && WB.nw[n].includes(i)) e.className += ' nw';
      if (up) {
        e.textContent = c.toUpperCase();
        const x = document.createElement('i');
        x.textContent = up;
        e.append(x);
      } else e.textContent = c ? c.toUpperCase() : q[i] === 'MY' ? '?' : q[i] || (i === mid ? '★' : '');
      e.setAttribute(
        'aria-label',
        `Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}: ${c ? c.toUpperCase() + (c >= 'a' ? ', blank tile' : '') + (g ? ', suggested' : '') : { DL: 'double letter', TL: 'triple letter', DW: 'double word', TW: 'triple word', QL: 'quadruple letter', QW: 'quadruple word', CT: 'Confetti Tile: no bonus itself, adds 2 bonus squares when played on', MY: 'Mystery Tile: a surprise bonus when played on' }[q[i]] || (i === mid ? 'start' : 'empty')}${up ? `, worth ${up}` : ''}${WB.ice[n].includes(i) ? ', frozen for your opponent' : ''}`,
      );
    });
    $('wb15').setAttribute('aria-pressed', n === 15);
    $('wb11').setAttribute('aria-pressed', n === 11);
    $('wbundo').hidden = !wbHist.length;
    $('exnote').hidden = !WB.ex;
    $('wbbon').setAttribute('aria-pressed', !!wbPaint);
    $('wbfix').setAttribute('aria-pressed', !!wbPaint);
    $('wbtip').hidden = wbAt >= 0 || !!wbPaint || b.some(Boolean);
    $('wbex').hidden = b.some(Boolean);
  }
  function wbPanel(focus) {
    const p = $('wbpan');
    p.hidden = wbAt < 0 && !wbPaint;
    if (p.hidden) {
      p.innerHTML = '';
      return;
    }
    if (wbPaint) {
      p.innerHTML = `<p><b>Pick what a square should be, then tap it on the board.</b> For example, pick TW and tap a square marked DW to change it. Tap more squares to change them too. Undo takes back each change.</p><div class="ln">${['DL', 'TL', 'DW', 'TW', 'QL', 'QW', 'CT', 'MY', ''].map(v => `<button class="chip ${v}" data-v="${v}" aria-pressed="${wbPaint.v === v}">${v === 'MY' ? '?' : v || 'None'}</button>`).join('')}<button class="chip ice" data-v="ice" aria-pressed="${wbPaint.v === 'ice'}">Frozen</button></div><div class="ln"><button class="btn" data-a="done">Done</button>${WB.qs[WB.n] ? '<button class="chip" data-a="shot">Back to the screenshot\'s squares</button>' : ''}<button class="chip" data-a="std">Use the standard layout</button></div>`;
      return;
    }
    const n = WB.n,
      t = WB.b[n][wbAt];
    p.innerHTML = `<p>Row ${Math.floor(wbAt / n) + 1}, column ${(wbAt % n) + 1}${t ? `: <b>${t.toUpperCase()}</b>` : ''}</p>${t ? `<div class="ln"><button class="chip" data-a="blank" aria-pressed="${t >= 'a'}">Blank tile (0 points)</button><button class="chip" data-a="del">Remove letter</button></div>` : ''}
<div class="ln"><button class="chip" data-a="across" aria-pressed="${!wbDown}">Across →</button><button class="chip" data-a="down" aria-pressed="${!!wbDown}">Down ↓</button></div>
<form class="ln"><input type="text" id="wbword" maxlength="${n}" value="${wbTyped}" placeholder="Whole word" aria-label="Word starting on this square" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"><button class="btn" id="wbadd">Add word</button></form><p id="wbfit" hidden>That runs off the board.</p>
<div class="ln"><span class="sub">Wrong square?</span>${[
      ['←', -1, 0],
      ['↑', 0, -1],
      ['↓', 0, 1],
      ['→', 1, 0],
    ]
      .map(
        ([s, x, y]) =>
          `<button class="chip nud" data-x="${x}" data-y="${y}" aria-label="Move ${{ '←': 'left', '↑': 'up', '↓': 'down', '→': 'right' }[s]}">${s}</button>`,
      )
      .join('')}<button class="chip" data-a="close">Close</button></div>`;
    wbTypedCheck();
    if (focus) $('wbword').focus();
  }
  const wbTypedCheck = () => {
    const bad = !!wbTyped && !wbFit();
    $('wbfit').hidden = !bad;
    $('wbadd').disabled = bad || !wbTyped;
  };
  const wbClose = () => {
    wbAt = -1;
    wbTyped = '';
    wbPanel();
  };
  // words on the board that aren't in the word list are usually typing slips
  function wbCheck() {
    const n = WB.n,
      b = WB.b[n],
      bad = new Map();
    wbBad = new Set();
    wbNew = new Map();
    if (wbT)
      for (let d = 0; d < 2; d++)
        for (let l = 0; l < n; l++)
          for (let k = 0; k < n; k++) {
            const at = x => (d ? x * n + l : l * n + x);
            if (!b[at(k)]) continue;
            let w = '',
              s = k;
            while (k < n && b[at(k)]) w += b[at(k++)].toUpperCase();
            if (w.length > 1 && !wbT.has(w)) {
              bad.set(w, 1);
              let clear = true;
              for (let x = s; x < k; x++) {
                wbBad.add(at(x));
                if (wbSoft.has(at(x))) clear = false;
              }
              wbNew.set(w, wbNew.get(w) || clear);
            }
          }
    const ws = [...bad.keys()];
    $('wbwarn').hidden = !ws.length && !wbSoft.size;
    $('wbwarn').innerHTML =
      (wbSoft.size
        ? '<p><b>Check the squares outlined in red.</b> They were hard to read. Tap one to correct it.</p>'
        : '') +
      (ws.length
        ? `<p><b>${ws.length > 1 ? "These words aren't" : "This word isn't"} in the word list yet.</b> If ${ws.length > 1 ? 'they were' : 'it was'} read correctly, your game accepts ${ws.length > 1 ? 'them' : 'it'}, so add ${ws.length > 1 ? 'them' : 'it'}. If not, tap the wrong letter on the board.</p><div class="ln">${ws.length > 1 ? '<button class="btn" data-all="1">Add all</button>' : ''}${ws.map(w => `<button class="chip" data-w="${esc(w)}">Add ${esc(w)}</button>`).join('')}</div>`
        : '');
  }
  // the words in a move that no real board has backed up yet
  const wbMaybe = m =>
    m.put
      ? [m.w, ...wbWords(WB.n, WB.b[WB.n], WB.q[WB.n], m.put, m.d, wbPts(), m.pv).map(x => x.w)]
          .map(w => w.toUpperCase())
          .filter((w, i, l) => WBMAYBE.includes(w) && !WB.yes.includes(w) && l.indexOf(w) === i)
      : [];
  const wbGrow = () => {
    const no = new Set(WB.no),
      yes = new Set([...WBPLUS, ...XL, ...WB.yes]),
      f = w => !no.has(w),
      ws = [[...CL.filter(f), ...[...yes].filter(f)], [...RL, ...WBMAYBE].filter(w => f(w) && !yes.has(w))];
    const known = new Set([...ws[0], ...ws[1]]);
    ws[2] = wbGuess([...XL, ...WB.yes], known);
    wbT = wbTree(ws[0], ws[1]);
    wbT.op = ws[2].length ? wbTree([...ws[0], ...ws[2]], ws[1]) : wbT;
    if (typeof Worker !== 'undefined' && smW !== false)
      try {
        if (!smW) {
          smW = new Worker('solver.js');
          smW.onmessage = e => smTell(e.data);
          smW.onerror = e => {
            e.preventDefault();
            smW = false;
            if (smAsk) smHere(smAsk);
          };
        }
        smW.postMessage({ words: ws });
      } catch (e) {
        smW = false;
      }
  };
  // ---- Smart pick: looks ahead in the background, then shows the move that leaves you best off ----
  let smW = null,
    smId = 0,
    smAsk = null,
    smR = null,
    smV = new Map(),
    smTimer = 0,
    smEmpty = false;
  const smKey = m => [m.w, m.d, m.r, m.c].join(),
    smOf = m => smV.get(smKey(m));
  const smHere = ask => {
    const id = smId;
    let t = performance.now();
    wbSmart(
      ask,
      wbT,
      async () => {
        if (performance.now() - t > 30) {
          await new Promise(r => setTimeout(r));
          t = performance.now();
        }
        return id !== smId;
      },
      p => smTell({ id, p }),
      r => smTell({ id, r }),
    ).then(r => smTell({ id, r }));
  };
  function smStart(ms) {
    smId++;
    smR = null;
    smAsk = null;
    smV = new Map();
    smDraw();
    if (!WB.r || (WB.ex && !ms.length)) {
      if (smW) smW.postMessage({ id: smId });
      return;
    }
    smAsk = {
      n: WB.n,
      b: WB.b[WB.n],
      bon: WB.q[WB.n],
      rack: WB.r,
      left: WB.ml,
      pts: wbPts(),
      ice: WB.ice[WB.n],
      moves: ms.slice(0, 200),
      level: LEVEL,
      lead: WB.me !== null && WB.op !== null ? WB.me - WB.op : null,
      lad: wbOwnSet(),
      need: wbNeed(),
    };
    smDraw(0);
    if (smW) smW.postMessage({ id: smId, ask: smAsk });
    else smHere(smAsk);
  }
  let smTouched = false; // once you've tapped a move yourself, it isn't changed under you
  const smTell = d => {
    if (d.id !== smId) return;
    if (d.p !== undefined) return smDraw(d.p);
    smR = d.r;
    smAsk = null;
    if (smR) {
      const have = new Set(wbAll.map(smKey)),
        add = smR.list.filter(x => !x.m.swap && !have.has(smKey(x.m))).map(x => x.m);
      if (add.length) {
        wbAll = [...wbAll, ...add].sort((a, b) => b.score - a.score);
        if (WB.by !== 'value') {
          const on = wbSel >= 0 && wbMoves[wbSel] && wbNow();
          wbGroup();
          if (on) wbOpen(on);
        }
      }
    }
    smV = new Map(smR ? smR.list.filter(x => !x.m.swap).map(x => [smKey(x.m), x]) : []);
    // put the list in the new order, but keep the move that's open on the board
    if (WB.by === 'value' && wbMoves.length) {
      const on = wbSel > 0 && wbNow();
      wbGroup();
      wbSel = 0;
      if (on) wbOpen(on);
    }
    if (smR && !smTouched && !smR.list[0].m.swap) wbOpen(smR.list[0].m);
    smDraw();
    wbDraw();
    wbOut();
  };
  // one line per word, in the chosen order. Moves that were played forward come first when sorting by value
  function wbGroup() {
    const v = m => {
        const x = WB.by === 'value' && smOf(m);
        return x ? x.value : -1e6 + m.score;
      },
      by = new Map();
    for (const m of wbAll.slice().sort((a, b) => v(b) - v(a) || b.score - a.score)) {
      const g = by.get(m.w);
      if (g) g.all.push(m);
      else by.set(m.w, { w: m.w, all: [m], at: 0 });
    }
    wbMoves = [...by.values()];
  }
  function wbOpen(m) {
    const i = wbMoves.findIndex(g => g.w === m.w);
    if (i < 0) return;
    wbMoves[i].at = Math.max(
      0,
      wbMoves[i].all.findIndex(x => smKey(x) === smKey(m)),
    );
    wbSel = i;
    wbN = Math.max(wbN, i + 1);
  }
  // what a Mystery Tile can do for a move: the points for each bonus the game lists
  function wbMystery(m, k, at) {
    const last = +WB.ml === 1,
      later = last
        ? ''
        : ` Or it boosts your rack for later: Powerful Tile (+10 on one letter) or Fire Tile (+5 on three letters for 3 turns).`;
    if (k > 1)
      return `<p class="sub">This uses ${k} Mystery Tiles (?). Each gives its own surprise: DL, TL, QL, DW, TW, QW, +10 points or a boost for your rack. ${m.score} points is the least this move can score.</p>`;
    return `<p class="sub">This uses a Mystery Tile (?), which gives one surprise bonus. ${m.score} points is the least this move can score. With each bonus it scores:</p><div class="myb">${['DL', 'TL', 'QL', 'DW', 'TW', 'QW'].map(x => `<span class="${x}"><b>${x}</b> ${at(x)}</span>`).join('')}<span><b>Pt+</b> ${m.score + 10}</span></div>${later ? `<p class="sub">${later.trim()}</p>` : ''}`;
  }
  const smSq = h => `the ${h.kind} at row ${Math.floor(h.i / WB.n) + 1}, column ${(h.i % WB.n) + 1}`;
  const smMy = m => !m.swap && m.put.some(p => WB.q[WB.n][p[0]] === 'MY');
  const pct = w => (w > 0.99 ? 'over 99%' : w < 0.01 ? 'under 1%' : 'about ' + Math.round(w * 100) + '%');
  // why the pick beats the top scorer: a Mystery Tile, your next turn or their answer, the biggest reason first, leaving out differences too small to matter.
  // And whether it matters at all when you're far ahead
  function smBecause(a, z) {
    const R = Math.round,
      mine = a.next - z.next,
      theirs = z.reply - a.reply,
      w = z.m.w,
      // what the Mystery Tiles it lands on are worth on average, over any the top scorer lands on
      my = (a.ev || 0) - (z.ev || 0),
      why = [
        [my, `Its Mystery Tile (?) should add about ${R(my)} on average.`],
        [mine, `Your next turn averages ${R(a.next)} points after it, against ${R(z.next)} after ${w}.`],
        [theirs, `Their best answer averages ${R(a.reply)} points, against ${R(z.reply)} after ${w}.`],
      ].sort((p, q) => q[0] - p[0]);
    return (
      why
        .filter(([d], i) => d >= (i ? 4 : 1.5))
        .slice(0, 2)
        .map(([, t]) => ' ' + t)
        .join('') +
      (a.win !== null && Math.min(a.win, z.win) >= 0.985
        ? ` You're far enough ahead to win with either, so ${w} is fine too.`
        : '')
    );
  }
  function smDraw(p) {
    const el = $('smart');
    el.hidden = p === undefined && !smR;
    $('sort').hidden = !wbMoves.length;
    if (p !== undefined) {
      el.disabled = true;
      el.innerHTML = `<small>Smart pick</small><span>Looking ahead… ${Math.round(p * 100)}%</span>`;
      return;
    }
    if (!smR) return;
    let odds;
    const a = smR.list[0],
      m = a.m,
      top = wbAll[0],
      z = top && smOf(top),
      R = Math.round;
    odds =
      (a.win === null ? '' : ` Against an equally strong player, you'd win ${pct(a.win)} of the time.`) +
      (smR.pre
        ? ` Only ${smR.pre.inbag} ${smR.pre.inbag === 1 ? 'letter is' : 'letters are'} left in the bag, so every look-ahead played the game out to the end${smR.pre.every ? `, trying ${smR.pre.tried >= smR.pre.every ? 'all' : smR.pre.tried + ' of the'} ${smR.pre.every} ways your opponent's letters and the last draw could turn out` : ''}.`
        : '');
    el.disabled = !!m.swap;
    if (m.swap) {
      el.innerHTML = `<small>Smart pick</small><b>Swap ${m.swap.join(' ')}</b><span>${top ? `Scoring nothing this turn looks better than ${top.w} for ${top.score}, because of the letters you'd keep${a.kept.length ? `: ${a.kept.map(swName).join(' ')}` : ''}.` : a.kept.length ? `There's no move to play. Keep ${a.kept.map(swName).join(' ')} and swap the rest.` : `There's no move to play, so swap them all.`}${odds}</span>`;
      return;
    }
    const same = !z || z === a,
      gain = z ? R(a.value - z.value) : 0,
      unsure = wbMaybe(m);
    if (unsure.length)
      odds += ` ${unsure.join(' and ')} ${unsure.length > 1 ? "aren't" : "isn't"} confirmed yet, so the game may refuse ${unsure.length > 1 ? 'them' : 'it'}.`;
    // Legendary Ladder, still short of the target: only your own points count
    if (smR.own && +WB.ml !== 1) {
      const two = a.reach !== null;
      el.innerHTML = `<small>Smart pick</small><b>${m.w}</b><em>${m.score}${smMy(m) ? '+' : ''} points</em><span>${same ? 'It scores the most, and nothing else looks clearly better for reaching the target.' : gain > 0 ? `${top.score > m.score ? `${top.score - m.score} fewer points than ${top.w} now` : 'The same points as the top move'}, but worth about ${gain} more to your own score once you look ahead.` : 'It gives you the best chance of reaching the target.'} You need ${smR.own} more points, so this counts your own points, not what the Legend scores. Your next turn averages ${R(a.next)} points.${two ? (a.reach > 0 ? ` You reached the target in ${pct(a.reach)} of the games played forward.` : ' None of the games played forward reached the target, so it goes for the most points.') : ''}${odds}${smMy(m) ? ` It lands on a Mystery Tile (?), so ${m.score} is the least it can score.` : ''}</span>`;
      return;
    }
    const fin =
      smR.endgame && a.line
        ? ` They hold ${smR.them.map(c => (c === '?' ? 'a blank' : c)).join(' ')}. ${(() => {
            const L = smLine(a),
              r = a.line.find(e => !e.you && !e.pass);
            if (smR.searched && a.plans && a.plans.length) {
              const w = a.plans[0],
                same = a.plans.filter(p => p.kind !== 'pass' && p.v === w.v).length > 1;
              return `${smR.exact ? 'All their plans were checked' : `Their plans were checked ${smR.depth} turns ahead`}: their letters all at once, some at a time, or passing${smR.everySpot ? '' : ', in the best few spots for each'}. Their best is to ${smKind(w.kind)}${same ? ', but splitting their letters or not makes no difference' : ''}.`;
            }
            return r
              ? `After ${m.w}, their best reply is ${r.w} for ${r.score}${r.out !== undefined ? ', which uses all their letters and ends the game' : ''}.`
              : '';
          })()} ${smEnd(a, true)}`
        : '';
    // your last move in an event game: nothing comes after it, so it's simply the most points
    if (+WB.ml === 1 && !m.swap) {
      const me = WB.me !== null ? WB.me + m.score : null;
      el.innerHTML = `<small>Smart pick</small><b>${m.w}</b><em>${m.score}${smMy(m) ? '+' : ''} points</em><span>It's your last move, so nothing comes after it: the most points is the best move.${smMy(m) ? ` It lands on a Mystery Tile (?), so ${m.score} is the least it can score, and on average it's worth the most.` : WB.goal && me !== null && WB.me < WB.goal ? (me >= WB.goal ? ` That takes you to ${me}, past the target of ${WB.goal}.` : ` That takes you to ${me}, ${WB.goal - me} short of the target.`) : me !== null && WB.op !== null ? ` That ends the game ${me} to ${WB.op}${me > WB.op ? ', a win' : me < WB.op ? '. No word scores enough to win' : ', a tie'}.` : ''}</span>`;
      return;
    }
    el.innerHTML = `<small>Smart pick</small><b>${m.w}</b><em>${m.score}${smMy(m) ? '+' : ''} points</em>${smFate(m, 'You ')}<span>${
      same
        ? `It scores the most, and nothing else looks clearly better when the game is played forward.${smR.endgame ? '' : ` Their best answer averages ${R(a.reply)} points.`}`
        : gain > 0
          ? `${top.score > m.score ? `${top.score - m.score} fewer points than ${top.w} now` : 'The same points as the top move'}, but worth ${z.cut ? 'at least ' : smR.exact ? '' : 'about '}${gain} more ${smR.endgame ? 'by the end of the game' : 'once you look ahead'}.${smR.endgame || R(z.reply - a.reply) <= 1 || a.next - z.next > z.reply - a.reply ? '' : a.takes && a.takes.length ? ` It takes ${smSq(a.takes[0])}, where they could score about ${R(a.takes[0].avg)}.` : z.opens && (!a.opens || a.opens.i !== z.opens.i) ? ` ${top.w} would leave ${smSq(z.opens)} open: their best answer used it ${pct(z.opens.share)} of the time.` : ''}${smR.endgame ? '' : smBecause(a, z)}`
          : `It gives you the best chance of winning from this score, though ${top.w} is worth as much or more in points.`
    }${fin || odds}${smMy(m) ? ` It lands on a Mystery Tile (?), so ${m.score} is the least it can score.` : ''}</span>`;
  }
  $('sort').onclick = e => {
    smTouched = true;
    const c = e.target.closest('[data-by]');
    if (!c || c.dataset.by === WB.by) return;
    WB.by = c.dataset.by;
    wbSave();
    wbGroup();
    wbSel = wbMoves.length ? 0 : -1;
    wbClose();
    wbDraw();
    wbOut();
  };
  function wbSolve() {
    clearTimeout(wbTimer);
    const run = ++wbRun;
    smTouched = false;
    wbMoves = [];
    wbAll = [];
    smEmpty = false;
    wbSel = -1;
    smId++;
    smR = null;
    smAsk = null;
    smV = new Map();
    smDraw();
    wbSave();
    wbCheck();
    wbDraw();
    wbOut();
    if (!wbT) return;
    if (!WB.r) {
      $('wbst').textContent = 'Type your letters to see the best moves.';
      return;
    }
    $('wbst').textContent = 'Looking for moves…';
    wbTimer = setTimeout(async () => {
      let t = performance.now();
      if (smW) smW.postMessage({ id: smId });
      const ms = await wbFind(
        WB.n,
        WB.b[WB.n],
        WB.q[WB.n],
        WB.r,
        wbT,
        async () => {
          if (performance.now() - t > 30) {
            await new Promise(r => setTimeout(r));
            t = performance.now();
          }
          return run !== wbRun;
        },
        wbPts(),
      );
      if (!ms || run !== wbRun) return;
      wbAll = ms;
      smEmpty = !ms.length;
      wbGroup();
      wbSel = ms.length ? 0 : -1;
      wbN = 8;
      $('wbst').textContent = ms.length
        ? `${ms[0].score} points is the highest score`
        : 'No moves with these letters.';
      wbOut();
      wbDraw();
      smStart(ms);
    }, 250);
  }
  function wbTiles() {
    const el = $('wbleft'),
      b = WB.b[WB.n].filter(Boolean),
      left = { ...wbBagOf(WB.n, wbOwnSet()) };
    if (!b.length && !WB.r) {
      el.hidden = true;
      return;
    }
    for (const c of b) left[c >= 'a' ? '?' : c]--;
    for (const c of WB.r) left[c]--;
    const over = Object.keys(left).filter(c => left[c] < 0),
      n = Object.values(left).reduce((s, v) => s + Math.max(0, v), 0);
    el.hidden = false;
    el.innerHTML = `<h2>${over.length ? 'Check the letters' : n && n <= 7 ? 'Your opponent holds' : 'Letters still to come'}</h2><p>${over.length ? `There are more of these than the game has: ${over.map(c => (c === '?' ? 'blank' : c)).join(', ')}. One may be a blank tile or typed wrong.` : n ? (n <= 7 ? "These are the only letters you can't see." : `${n} letters are in the bag or with your opponent.`) : 'Every letter has been played or is yours.'}</p>${
      n && !over.length
        ? `<div class="set">${Object.keys(left)
            .filter(c => left[c] > 0)
            .map(
              c =>
                `<span>${c === '?' ? 'Blank' : c}${left[c] > 1 ? ` <small>× ${left[c]}</small>` : ''}</span>`,
            )
            .join('')}</div>`
        : ''
    }`;
  }
  // Swap check: tap the letters you'd swap to see your chances of a better word next turn
  const swHand = () => wbTok(WB.r, wbPts()); // your letters in rack order, boosted ones with their points (E15)
  const swName = t => (t[0] === '?' ? 'blank' : t[0]) + (t.length > 1 ? `(${t.slice(1)})` : '');
  let swSel = [],
    swKey = '',
    swT = null, // the word list the result was worked out with
    swRes = null,
    swRank = null,
    swId = 0,
    swProg = null,
    swTimer = 0;
  function swPanel() {
    const el = $('wbswap');
    if (!WB.r || !wbT || WB.ex) {
      el.hidden = true;
      return;
    }
    const b = WB.b[WB.n],
      room = wbUnseen(b, WB.r, WB.n, wbOwnSet()).length - 7;
    if (room < 1 || WB.ml === 1) {
      el.hidden = true;
      return;
    } // on your last move there's no next turn to swap for
    // everything swRun hands over. A result stays up only while all of it is the same. Scores aren't used, so changing one keeps it
    const key = JSON.stringify([WB.n, b, WB.q[WB.n], WB.r, wbPts(), wbOwnSet(), WB.ml]);
    if (key !== swKey || swT !== wbT) {
      swKey = key;
      swT = wbT;
      swSel = [];
      swRes = null;
      swRank = null;
      swId++;
    }
    el.hidden = false;
    swDraw();
  }
  function swDraw() {
    const el = $('wbswap'),
      r = swHand(),
      R = Math.round;
    let h = `<h2>Thinking of swapping?</h2><p>Tap the letters you'd swap to see your chances of a better word next turn. Or let the app pick them.</p>
<div class="swr" role="group" aria-label="Letters to swap">${r.map((c, i) => `<button class="swt" data-i="${i}" aria-pressed="${swSel.includes(i)}">${c[0] === '?' ? '&nbsp;' : c[0]}${c.length > 1 ? `<small>${c.slice(1)}</small>` : ''}</button>`).join('')}</div>
<div class="ln"><button class="chip" id="swpick">Pick the best letters to swap</button>${swSel.length ? '<button class="chip" id="swnone">Clear</button>' : ''}</div>`;
    if (swProg !== null) h += `<p>Trying hundreds of draws… ${R(100 * Math.min(1, swProg))}%</p>`;
    else if (swRes && swRes.tooMany)
      h += `<p>There aren't enough letters in the bag to swap that many. You can swap up to ${swRes.room}.</p>`;
    else if (swRes && swRes.swap) {
      const x = swRes,
        s = x.swap,
        p = x.play,
        out = x.out.map(swName).join(' ');
      const lens = Object.entries(s.len).sort((a, b) => b[1] - a[1]),
        tot = s.n || 1;
      h +=
        `<p class="swv"><b>Swap ${out}:</b> over ${s.n} random draws of new letters, your best word next turn scores about <b>${R(s.avg)}</b> points on average` +
        (x.best
          ? `, and beats ${esc(x.bestWord)} (${x.bestPts}${x.best > x.bestPts ? `, about ${R(x.best)} with its ? bonus` : ''}, your best now) ${pct(s.beat)} of the time.`
          : '.') +
        (s.all7 >= 0.01
          ? ` ${pct(s.all7).replace(/^./, c => c.toUpperCase())} of the time you could use all 7 letters for the 35-point bonus.`
          : '') +
        `</p>`;
      if (lens.length)
        h += `<p>Kinds of words you'd likely play: ${lens
          .slice(0, 3)
          .map(([L, c]) => `${L}-letter words ${R((100 * c) / tot)}%`)
          .join(', ')}. For example:</p><div class="set">${s.words
          .slice(0, 6)
          .map(w => `<span>${esc(w.w)} <small>${R(w.s)} pts</small></span>`)
          .join('')}</div>`;
      if (p && x.best) {
        const a = x.best + p.avg,
          z = s.avg,
          d = R(Math.abs(a - z));
        h += `<p class="swv">Over this turn and the next: playing ${esc(x.bestWord)} now gives about ${R(a)} (${R(x.best)} + ${R(p.avg)} next turn). Swapping gives about ${R(z)} (0 now + ${R(z)}). ${d < 3 ? 'They come out about even.' : a > z ? `<b>Playing looks better by about ${d} points.</b>` : `<b>Swapping looks better by about ${d} points.</b>`}</p>`;
      } else if (!x.best)
        h += `<p class="swv">You have no word to play now, so swapping is the way to score next turn.</p>`;
      h += `<p class="sm">Your opponent's move in between isn't counted here. Smart pick weighs that too.${x.my ? " ? squares are counted at what they're worth on average." : ''}</p>`;
    } else if (swRank && swRank.length) h += `<p>No swap tried yet.</p>`;
    el.innerHTML = h;
  }
  function swRun(out) {
    const id = ++swId;
    swProg = 0;
    swDraw();
    let t = performance.now();
    const ask = {
      n: WB.n,
      b: WB.b[WB.n],
      bon: WB.q[WB.n],
      rack: WB.r,
      out,
      pts: wbPts(),
      lad: wbOwnSet(),
      left: WB.ml,
      limit: out ? 2200 : 1800,
    };
    wbSwapCheck(
      ask,
      wbT,
      async () => {
        if (performance.now() - t > 30) {
          await new Promise(r => setTimeout(r));
          t = performance.now();
        }
        return id !== swId;
      },
      p => {
        if (id === swId) {
          swProg = p;
          swDraw();
        }
      },
    ).then(res => {
      if (id !== swId || !res) return;
      swProg = null;
      if (!out) {
        swRank = res.rank || [];
        const top = swRank[0];
        if (!top) {
          swRes = null;
          swDraw();
          return;
        }
        // select the best swap's letters in the rack, then look at it properly
        const used = new Set(),
          hand = swHand();
        swSel = top.out
          .map(c => {
            const i = hand.findIndex((x, k) => x === c && !used.has(k));
            used.add(i);
            return i;
          })
          .filter(i => i >= 0);
        swRun(top.out);
        return;
      }
      swRes = res;
      swDraw();
    });
  }
  $('wbswap').onclick = e => {
    const t = e.target.closest('[data-i]');
    if (t) {
      const i = +t.dataset.i,
        k = swSel.indexOf(i);
      if (k < 0) swSel.push(i);
      else swSel.splice(k, 1);
      swRes = null;
      swId++;
      swProg = null;
      swDraw();
      clearTimeout(swTimer);
      swTimer = setTimeout(() => {
        if (!swSel.length) return; // cleared, or the rack changed, since the tap
        const hand = swHand();
        swRun(
          swSel
            .slice()
            .sort((a, b) => a - b)
            .map(i => hand[i]),
        );
      }, 400);
      return;
    }
    if (e.target.closest('#swpick')) {
      swSel = [];
      swRes = null;
      swRun(null);
      return;
    }
    if (e.target.closest('#swnone')) {
      swSel = [];
      swRes = null;
      swId++;
      swProg = null;
      swDraw();
    }
  };
  // the end of the game played out, once the bag is empty and their letters are known: each move in turn, and the final score
  function smLine(x) {
    if (!x || !x.line) return null;
    let me = WB.me,
      op = WB.op;
    const known = me !== null && op !== null,
      steps = [];
    let theirs = 0,
      mine = 0;
    for (const e of x.line) {
      if (e.pass) {
        steps.push(e.you ? "You can't play, so you pass" : "They can't play, so they pass");
        continue;
      }
      if (e.you) {
        mine++;
        me += e.score;
        steps.push(
          `You play ${e.w} for ${e.score}${e.out !== undefined ? ` and go out: their leftover letters (${e.out} point${e.out === 1 ? '' : 's'}) come to you` : ''}`,
        );
      } else {
        theirs++;
        op += e.score;
        steps.push(
          `They play ${e.w} for ${e.score}${e.out !== undefined ? ` and go out: your leftover letters (${e.out} point${e.out === 1 ? '' : 's'}) go to them` : ''}`,
        );
      }
      if (e.out !== undefined) {
        if (e.you) {
          me += e.out;
          op -= e.out;
        } else {
          op += e.out;
          me -= e.out;
        }
      }
    }
    return { steps, theirs, mine, me: known ? me : null, op: known ? op : null };
  }
  // green when it ends in a win for you, red for a loss, grey for a tie. The words always say it too, for anyone who can't tell the colours apart
  const smCol = (d, t) => `<mark class="${d > 0 ? 'won' : d < 0 ? 'lost' : 'tied'}">${t}</mark>`;
  // once the bag is empty: how far ahead or behind you finish if you play this move (0 is a tie). null when that isn't known
  function smBy(m) {
    if (!smR || !smR.endgame || m.swap || +WB.ml === 1) return null;
    const L = smLine(smOf(m));
    return !L || L.me === null || (WB.ml && L.mine > WB.ml) ? null : L.me - L.op;
  }
  // how a move ends. When it was cut, d is the best it could be: a loss is still certainly a loss, but a win is only promised if sure is set,
  // which is the least you'd win by
  const smHow = (d, cut, you = '', sure = 0) => {
    if (sure) return smCol(1, `${you}win by ${sure} or more`);
    const w = cut
      ? d < 0
        ? `lose by ${-d} or more`
        : d > 0
          ? `finish ${d} ahead at best`
          : 'tie at best'
      : d > 0
        ? `win by ${d}`
        : d < 0
          ? `lose by ${-d}`
          : 'tie';
    return smCol(cut ? Math.min(d, 0) : d, you + w);
  };
  function smFate(m, you = '') {
    const d = smBy(m);
    if (d === null) return '';
    const { cut, sure } = smOf(m);
    if (sure) return smCol(1, `Win by ${sure}+`);
    if (cut && d >= 0) return '';
    if (you) return d ? smHow(d, false, you) : smCol(0, 'It ends in a tie');
    return smCol(d, cut ? `Lose by ${-d}+` : d > 0 ? `Win by ${d}` : d < 0 ? `Lose by ${-d}` : 'Tie');
  }
  function smEnd(x, short) {
    const L = smLine(x);
    if (!L) return '';
    if (x.cut)
      return L.me === null
        ? ''
        : `It wasn't searched to the end, because a better move was already found. ${smHow(L.me - L.op, true, 'You ', x.sure)}.`;
    const fin =
      L.me === null
        ? ''
        : L.me > L.op
          ? ` You finish ${L.me} to ${L.op}, ${smCol(1, `winning by ${L.me - L.op}`)}.`
          : L.me < L.op
            ? ` You finish ${L.me} to ${L.op}, ${smCol(-1, `losing by ${L.op - L.me}`)}.`
            : ` It ends ${smCol(0, `level at ${L.me}`)}.`;
    if (short) return fin.trim();
    return `${L.theirs === 1 ? 'They get 1 more move' : `They get ${L.theirs} more moves`}${L.theirs === 1 && L.steps.some(t => /^They.*go out/.test(t)) ? ', and it ends the game' : ''}.${fin}`;
  }
  // a plan of theirs, in words: all their letters at once, starting with some of them, or passing
  const smKind = k =>
    k === 'all'
      ? `play ${smR.them.map(c => (c === '?' ? 'a blank' : c)).join(' and ')} together`
      : k === 'pass'
        ? 'pass'
        : `play ${[...k].map(c => (c === '?' ? 'a blank' : c)).join(' ')} first`;
  const smShort = l =>
    l
      .slice(1)
      .map(e =>
        e.pass
          ? `${e.you ? 'you' : 'they'} pass`
          : `${e.you ? 'you' : 'they'} ${e.w} ${e.score}${e.out !== undefined ? ' and go out' : ''}`,
      )
      .join(', ');
  function smPlans(x) {
    if (x.cut || !x.plans || x.plans.length < 2) return '';
    const R = p => {
      const L = smLine({ line: p.line });
      return L && L.me !== null ? smHow(L.me - L.op, false, 'You ') : '';
    };
    return `${smR.exact ? 'Every plan of theirs, each followed to the end with both sides playing their best' : `Every plan of theirs, searched ${smR.depth} turns ahead and then played out simply`}${smR.everySpot ? '' : ', trying the best few spots for each set of letters'}:<ul>${x.plans.map(p => `<li>If they ${smKind(p.kind)}: ${smShort(p.line)}. ${R(p)}</li>`).join('')}</ul>`;
  }
  // the next best plays, each played to the end, so the user can see what this move gains over them
  function smOthers(m) {
    const out = [],
      seen = new Set([m.w]);
    for (const x of smR.list) {
      if (out.length >= 3) break;
      if (x.m.swap || seen.has(x.m.w)) continue;
      seen.add(x.m.w);
      const L = smLine(x);
      if (!L || L.me === null) continue;
      const r = x.line.find(e => !e.you && !e.pass);
      out.push(
        `${x.m.w} ${x.m.score}: ${r ? `they answer ${r.w} ${r.score}, ` : ''}${smHow(L.me - L.op, x.cut, 'you ', x.sure)}`,
      );
    }
    return out.length
      ? `Compared with the next best plays, each played out the same way:<ul>${out.map(t => `<li>${t}</li>`).join('')}</ul>`
      : '';
  }
  function smWhy(m) {
    const x = smOf(m);
    if (!x) return '';
    const R = Math.round,
      li = [];
    if (!smR.endgame) {
      li.push(
        x.left.length
          ? `Keeps ${x.left.map(c => (c === '?' ? 'a blank' : c)).join(' ')}${wbKeep(x.left) > 3 ? ', good letters to hold' : wbKeep(x.left) < -9 ? ', an awkward set to hold' : ''}`
          : 'Uses every letter',
      );
      if (!smR.own) li.push(`Their best answer averages ${R(x.reply)} points`);
      if (x.takes && x.takes.length)
        li.push(
          `Takes ${smSq(x.takes[0])}. Right now their best move lands there ${pct(x.takes[0].share)} of the time, for about ${R(x.takes[0].avg)} points`,
        );
      if (x.opens && !smR.own)
        li.push(
          `Leaves ${smSq(x.opens)} for them: their best answer used it ${pct(x.opens.share)} of the time, for about ${R(x.opens.avg)} points`,
        );
      li.push(`Your next turn averages ${R(x.next)} points`);
      if (x.reach) li.push(`Reaches the target in ${pct(x.reach)} of the games played forward`);
    } else {
      li.push(
        `The bag is empty, so their letters are known: ${smR.them.map(c => (c === '?' ? 'a blank' : c)).join(' ')}`,
      );
      const L = smLine(x);
      if (L) {
        li.push(
          `${x.cut ? 'One way it could go' : smR.searched ? 'How it plays out with their best plan' : 'How it plays out, with each side making its best move'}:<ol>${L.steps.map(t => `<li>${t}</li>`).join('')}</ol>`,
        );
        li.push(smEnd(x));
        const p = smPlans(x);
        if (p) li.push(p);
        const o = smOthers(m);
        if (o) li.push(o);
      } else li.push(`Worth ${R(x.value)} once the game is played to the end`);
    }
    if (x.win !== null) li.push(`Wins ${pct(x.win)} of the time against an equally strong player`);
    return `<ul class="why">${li.map(t => `<li>${t}</li>`).join('')}</ul>`;
  }
  // the best few in a row under the board, so a move can be picked without scrolling
  function wbStrip() {
    const el = $('strip'),
      a = smR && smR.list[0],
      now = wbSel >= 0 && wbMoves[wbSel] ? wbNow() : null,
      chip = (m, x, t) =>
        `<button class="chip" ${x} aria-pressed="${!!now && smKey(now) === smKey(m)}">${t ? `<u>${t}</u>` : ''}<b>${m.w}</b> ${m.score}${smFate(m)}</button>`;
    el.hidden = !wbMoves.length;
    el.innerHTML =
      (a
        ? a.m.swap
          ? `<span class="chip sw"><u>Smart pick</u>Swap ${a.m.swap.join(' ')}</span>`
          : chip(a.m, 'data-s="1"', 'Smart pick')
        : '') +
      wbMoves
        .slice(0, 12)
        .map((g, i) =>
          a && !a.m.swap && smKey(g.all[g.at]) === smKey(a.m) ? '' : chip(g.all[g.at], `data-i="${i}"`),
        )
        .join('');
  }
  $('strip').onclick = e => {
    const c = e.target.closest('button');
    if (!c) return;
    const x = $('strip').scrollLeft;
    smTouched = true;
    wbPaint = null;
    wbClose();
    if (c.dataset.s) wbOpen(smR.list[0].m);
    else wbSel = +c.dataset.i;
    wbDraw();
    wbOut();
    $('strip').scrollLeft = x;
    $('strip').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
  };
  function wbOut() {
    wbStrip();
    $('sort').hidden = !wbMoves.length;
    $('sort')
      .querySelectorAll('[data-by]')
      .forEach(c => c.setAttribute('aria-pressed', c.dataset.by === WB.by));
    wbTiles();
    swPanel();
    $('wbmore').hidden = wbMoves.length <= wbN;
    $('wbout').innerHTML = wbMoves
      .slice(0, wbN)
      .map((g, i) => {
        const on = i === wbSel,
          m = g.all[g.at],
          bl = new Set(m.put.filter(p => p[1] >= 'a').map(p => p[0])),
          go = m.d ? WB.n : 1,
          s = m.r * WB.n + m.c;
        const name = [...m.w].map((c, k) => (bl.has(s + k * go) ? `<i>${c}</i>` : c)).join('');
        let h = `<button class="wbm" data-i="${i}" aria-pressed="${on}"><span><b>${name}</b><small>${m.d ? 'Down' : 'Across'} from row ${m.r + 1}, column ${m.c + 1}${wbMaybe(m).length ? ' · not confirmed yet' : m.rare ? ' · less common' : ''}${m.put.some(p => WB.q[WB.n][p[0]] === 'MY') ? ' · on a Mystery Tile (?)' : ''}${m.put.some(p => WB.q[WB.n][p[0]] === 'CT') ? ' · on a Confetti Tile' : ''}${WB.goal && WB.me !== null && WB.me < WB.goal && WB.me + m.score >= WB.goal ? ' · reaches the target' : ''}${smR && g.all.some(x => smKey(x) === smKey(smR.list[0].m)) ? '<u>Smart pick</u>' : ''}</small></span><em>${m.score} <small>points</small>${smOf(m) ? `<small class="val">value ${Math.round(smOf(m).value)}${smOf(m).cut ? ' at most' : ''}</small>` : ''}${smFate(m)}</em></button>`;
        if (on) {
          const ws = wbWords(WB.n, WB.b[WB.n], WB.q[WB.n], m.put, m.d, wbPts(), m.pv),
            my = m.put.filter(p => WB.q[WB.n][p[0]] === 'MY');
          // a Mystery Tile (?): the points shown count no bonus there. Work out what each surprise would make this move score
          const myAt = k => {
              const q = WB.q[WB.n].slice();
              my.forEach(p => (q[p[0]] = k));
              return (
                wbWords(WB.n, WB.b[WB.n], q, m.put, m.d, wbPts(), m.pv).reduce((s, x) => s + x.p, 0) +
                (m.put.length === 7 ? WBALL : 0)
              );
            },
            myTxt = my.length ? wbMystery(m, my.length, myAt) : '';
          h += `<div class="wbx"><p>${ws.map(x => `${x.w} ${x.p}`).join(' + ')}${m.put.length === 7 ? ` + all 7 letters ${WBALL}` : ''}${
            bl.size
              ? `. Blank used for ${m.put
                  .filter(p => p[1] >= 'a')
                  .map(p => p[1].toUpperCase())
                  .join(' and ')}`
              : ''
          }</p>${m.put.some(p => WB.q[WB.n][p[0]] === 'CT') ? `<p class="sub">This uses a Confetti Tile (CT). It adds nothing to this word, but it scatters 2 new bonus squares (DL, TL, DW or TW) somewhere on the board. Your opponent gets the first chance to use them, unless this is the last move of the game (and when they play on one, you get the first chance). Take a new screenshot after playing, so the app sees where they landed.</p>` : ''}${(u => (u.length ? `<p class="sub"><b>${u.join(' and ')} ${u.length > 1 ? "aren't" : "isn't"} confirmed yet.</b> Another helper app suggests ${u.length > 1 ? 'them' : 'it'}, but I haven't seen the game accept ${u.length > 1 ? 'them' : 'it'}. Try ${u.length > 1 ? 'them' : 'it'}: if the game says no, you can still play something else. Tap "was refused" below so it isn't suggested again.</p>` : ''))(wbMaybe(m))}${myTxt}${smWhy(m)}<div class="ln"><button class="btn" data-a="play">I played this</button><button class="chip" data-a="see">See on board</button></div>${g.all.length > 1 ? `<p class="sub">Other places for ${m.w}</p><div class="ln">${g.all.map((o, k) => (k > 5 && k !== g.at ? '' : k === g.at ? '' : `<button class="chip" data-alt="${k}">${o.score} points, ${o.d ? 'down' : 'across'} from row ${o.r + 1}, column ${o.c + 1}</button>`)).join('')}</div>` : ''}<p class="sub">Did your game refuse a word?</p><div class="ln">${[...new Set(ws.map(x => x.w))].map(w => `<button class="chip" data-no="${w}">${w} was refused</button>`).join('')}</div></div>`;
        }
        return h;
      })
      .join('');
  }
  $('wbout').onclick = e => {
    smTouched = true;
    const m = e.target.closest('.wbm'),
      a = e.target.closest('[data-a]'),
      no = e.target.closest('[data-no]'),
      alt = e.target.closest('[data-alt]'),
      mv = wbMoves[wbSel] && wbNow();
    if (m) {
      wbSel = +m.dataset.i;
      if (wbPaint) wbPaint = null;
      wbClose();
      wbDraw();
      wbOut();
      $('wbout').querySelector(`.wbm[data-i="${wbSel}"]`).focus({ preventScroll: true });
    } else if (alt) {
      wbMoves[wbSel].at = +alt.dataset.alt;
      wbClose();
      wbDraw();
      wbOut();
      $('wbout').querySelector('.wbm[aria-pressed=true]').focus({ preventScroll: true });
    } else if (no) {
      const w = no.dataset.no;
      WB.no = wbList([...WB.no, w].join(' '));
      WB.yes = WB.yes.filter(x => x !== w);
      wbLists();
      wbGrow();
      wbSolve();
    } else if (a && a.dataset.a === 'see') {
      wbClose();
      wbDraw();
      $('wbb').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (a && mv) {
      wbMark();
      let r = WB.r;
      mv.put.forEach(([i, c], j) => {
        const l = c >= 'a' ? '?' : c,
          p = mv.pv && mv.pv[j],
          k = WB.rt.findIndex(t => t[0] === l && t[1] === p);
        WB.b[WB.n][i] = c;
        r = r.replace(l, '');
        // a boosted tile takes its points with it onto the board, so the letters you keep or draw don't get them
        if (k >= 0) {
          WB.rt.splice(k, 1);
          if (c < 'a') WB.v[WB.n][i] = [c, p];
        }
      });
      WB.r = r;
      $('wbr').value = r;
      if (WB.me !== null) {
        WB.me += mv.score;
        wbScores();
      }
      wbClose();
      wbSolve();
      $('wbb').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  $('smart').onclick = () => {
    smTouched = true;
    if (!smR || smR.list[0].m.swap) return;
    wbOpen(smR.list[0].m);
    wbPaint = null;
    wbClose();
    wbDraw();
    wbOut();
    const r = $('wbb').getBoundingClientRect();
    if (r.bottom < 200) $('wbb').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $('wbmore').onclick = () => {
    wbN += 12;
    wbOut();
  };
  $('wbb').onclick = e => {
    const c = e.target.closest('[data-i]');
    if (!c) return;
    const i = +c.dataset.i;
    if (wbPaint) {
      const n = WB.n;
      if (wbPaint.v !== 'ice' && WB.q[n][i] === wbPaint.v) return;
      wbMark();
      if (wbPaint.v === 'ice') {
        const z = WB.ice[n],
          k = z.indexOf(i);
        if (k < 0) z.push(i);
        else z.splice(k, 1);
      } else WB.q[n][i] = wbPaint.v;
      wbSolve();
      return;
    }
    if (i === wbAt && !wbTyped) {
      wbClose();
      wbDraw();
      return;
    }
    wbAt = i;
    wbTyped = '';
    wbDraw();
    wbPanel(!WB.b[WB.n][i]);
  };
  // arrow keys move around the board
  $('wbb').onkeydown = e => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key],
      c = e.target.closest('[data-i]');
    if (!k || !c) return;
    const n = WB.n,
      i = +c.dataset.i,
      x = (i % n) + k[0],
      y = Math.floor(i / n) + k[1];
    e.preventDefault();
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    c.tabIndex = -1;
    const t = $('wbb').children[y * n + x];
    t.tabIndex = 0;
    t.focus();
  };
  $('wbpan').oninput = e => {
    if (e.target.id !== 'wbword') return;
    wbTyped = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
    if (e.target.value !== wbTyped) e.target.value = wbTyped;
    wbTypedCheck();
    wbDraw();
  };
  $('wbpan').onsubmit = e => {
    e.preventDefault();
    const f = wbTyped && wbFit();
    if (!f) return;
    wbMark();
    const b = WB.b[WB.n];
    f.forEach(([i, c]) => {
      wbSoft.delete(i);
      if ((b[i] || '').toUpperCase() !== c) b[i] = c;
    });
    document.activeElement.blur();
    wbClose();
    wbSolve();
  };
  $('wbpan').onclick = e => {
    const c = e.target.closest('button');
    if (!c || c.id === 'wbadd') return;
    const n = WB.n,
      b = WB.b[n],
      a = c.dataset.a;
    if (c.dataset.v !== undefined) {
      wbPaint.v = c.dataset.v;
      wbPanel();
    } else if (c.dataset.x) {
      const x = Math.min(n - 1, Math.max(0, (wbAt % n) + +c.dataset.x)),
        y = Math.min(n - 1, Math.max(0, Math.floor(wbAt / n) + +c.dataset.y));
      wbAt = y * n + x;
      wbPanel();
      $('wbpan')
        .querySelector(`[data-x="${c.dataset.x}"][data-y="${c.dataset.y}"]`)
        .focus({ preventScroll: true });
      wbDraw();
    } else if (a === 'across' || a === 'down') {
      wbDown = a === 'down' ? 1 : 0;
      wbPanel(true);
      wbDraw();
    } else if (a === 'done') {
      wbPaint = null;
      wbPanel();
      wbDraw();
    } else if (a === 'shot') {
      wbMark();
      WB.q[n] = WB.qs[n].slice();
      wbSolve();
    } else if (a === 'std') {
      wbMark();
      WB.q[n] = wbStd(n, WB.lay[n]);
      WB.nw[n] = [];
      WB.ice[n] = [];
      wbSolve();
    } else if (a === 'close') {
      wbClose();
      wbDraw();
    } else if (a === 'blank') {
      wbMark();
      b[wbAt] = b[wbAt] >= 'a' ? b[wbAt].toUpperCase() : b[wbAt].toLowerCase();
      wbPanel();
      wbSolve();
    } else if (a === 'del') {
      wbMark();
      b[wbAt] = '';
      wbSoft.delete(wbAt);
      wbPanel();
      wbSolve();
    }
  };
  $('wbwarn').onclick = e => {
    const c = e.target.closest('button');
    if (!c) return;
    const ws = c.dataset.all
      ? [...$('wbwarn').querySelectorAll('[data-w]')].map(x => x.dataset.w)
      : [c.dataset.w];
    WB.yes = wbList([...WB.yes, ...ws].join(' '));
    WB.no = WB.no.filter(x => !ws.includes(x));
    wbLists();
    wbGrow();
    wbSolve();
  };
  // after a scan: while there are letters in the bag you always hold 7, so fewer means some weren't read
  let rkShort = 0;
  const rkCheck = () => {
    const n = WB.r.length,
      el = $('rkwarn');
    if (n >= 7 || !n) rkShort = 0;
    const on = rkShort > 0;
    el.hidden = !on;
    $('wbr').style.borderColor = on ? '#e0533a' : '';
    if (on)
      el.textContent = `I could only read ${n} of your 7 letters. Type in the missing ${7 - n > 1 ? `${7 - n} letters` : 'letter'} (use ? for a blank), or the moves will be wrong.`;
  };
  $('wbr').oninput = () => {
    const v = $('wbr')
      .value.toUpperCase()
      .replace(/[^A-Z?]/g, '')
      .slice(0, 7);
    if (v !== $('wbr').value) $('wbr').value = v;
    WB.r = v;
    WB.ex = false;
    rkCheck();
    wbSolve();
  };
  $('wbundo').onclick = () => {
    const h = wbHist.pop();
    if (!h) return;
    const { game, soft, short } = JSON.parse(h);
    Object.assign(WB, game);
    wbSoft = new Set(soft);
    rkShort = short;
    wbScores();
    $('wbr').value = WB.r;
    rkCheck();
    wbClose();
    wbSolve();
  };
  $('wbfix').onclick = () => $('wbbon').onclick();
  $('wbbon').onclick = () => {
    $('wbb').scrollIntoView({ behavior: 'smooth', block: 'center' });
    wbPaint = wbPaint ? null : { v: 'DL' };
    wbAt = -1;
    wbTyped = '';
    wbPanel();
    wbDraw();
  };
  $('wbclear').onclick = () => {
    wbMark();
    wbFresh();
    WB.b[WB.n] = Array(WB.n * WB.n).fill('');
    WB.r = '';
    $('wbr').value = '';
    rkCheck();
    wbClose();
    wbSolve();
  };
  // each board size keeps its own game: score, moves left, target and letters, boosted ones included. Leaving a size puts its game away
  const wbPark = () => {
    const { ex, r, me, op, ml, goal, rt } = WB;
    WB.g[WB.n] = { ex, r, me, op, ml, goal, rt, soft: [...wbSoft], short: rkShort };
  };
  // going to a size brings its game back. One with no game yet starts empty, but letters you've typed come along
  const wbSize = n => {
    if (WB.n === n) return;
    wbPark();
    const { soft, short, ...g } = WB.g[n] || { r: WB.ex ? '' : WB.r };
    delete WB.g[n];
    Object.assign(WB, { ex: false, me: null, op: null, ml: null, goal: null, rt: [] }, g, { n });
    wbSoft = new Set(soft);
    rkShort = short || 0;
    wbScores();
    $('wbr').value = WB.r;
    rkCheck();
    wbPaint = null;
    wbClose();
    wbSolve();
    $('wbb').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $('wb15').onclick = () => wbSize(15);
  $('wb11').onclick = () => wbSize(11);
  const wbExample = () => {
    wbFresh();
    wbPaint = null;
    WB.ex = true;
    const n = WB.n,
      b = Array(n * n).fill(''),
      m = (n - 1) / 2,
      w = (s, r, c, d) => [...s].forEach((x, i) => (b[(r + (d ? i : 0)) * n + c + (d ? 0 : i)] = x));
    w('PLANET', m, m - 2, 0);
    w('GARDEN', m - 4, m + 2, 1);
    WB.b[n] = b;
    WB.r = 'RAISIN?';
    $('wbr').value = WB.r;
    rkCheck();
    wbClose();
    wbSolve();
  };
  $('wbex').onclick = () => {
    wbMark();
    wbExample();
  };
  const wbScores = () => {
    $('sme').value = WB.me ?? '';
    $('sop').value = WB.op ?? '';
    $('sml').value = WB.ml ?? '';
  };
  $('sme').oninput =
    $('sop').oninput =
    $('sml').oninput =
      () => {
        WB.me = wbNum($('sme').value);
        WB.op = wbNum($('sop').value);
        WB.ml = Math.min(20, wbNum($('sml').value) || 0) || null;
        WB.ex = false;
        wbSave();
        swPanel();
        clearTimeout(smTimer);
        smTimer = setTimeout(() => {
          if (wbAll.length || smEmpty) smStart(wbAll);
        }, 500);
      };
  const wbLists = () => {
    $('wbyes').value = WB.yes.join(' ');
    $('wbno').value = WB.no.join(' ');
    if (typeof wordsMail === 'function') wordsMail();
  };
  // Added words count only on this device. They are kept in two groups: read from a scanned board, or put in by hand (typed, or added with the Add button),
  // which nothing backs up. One tap emails both, kept apart. Which ones go into the list for everyone is decided by the rules in WORDS.md
  function wbAdded() {
    const built = new Set([...WBPLUS, ...XL, ...CL, ...RL]),
      ws = WB.yes.filter(w => !built.has(w)),
      seen = new Set(WB.seen);
    return { board: ws.filter(w => seen.has(w)), hand: ws.filter(w => !seen.has(w)) };
  }
  function wordsMail() {
    if (!CL.length) return; // the word list isn't in yet, so there's nothing to compare with
    const { board, hand } = wbAdded(),
      n = board.length + hand.length,
      a = $('rpwords'),
      src = $('wbsrc');
    if (src) {
      src.hidden = !n;
      src.textContent = n
        ? `Words you've added that the list doesn't have. Read from your boards: ${board.join(', ') || 'none'}. Added by hand, not checked: ${hand.join(', ') || 'none'}.`
        : '';
    }
    if (!a) return;
    a.hidden = !n;
    if (!n) return;
    a.textContent = `Send ${n} new word${n > 1 ? 's' : ''}`;
    const body = `${board.length ? `READ FROM A BOARD (${board.length})\n${board.join(' ')}\n\nPlease attach the game screenshot that shows ${board.length > 1 ? 'each word' : 'the word'}. A word is only added for everyone once it's been seen on a real board.\n\n` : ''}${hand.length ? `ADDED BY HAND, NOT CHECKED (${hand.length})\n${hand.join(' ')}\n\nIf your game accepted ${hand.length > 1 ? 'any of these' : 'this'}, please attach a screenshot with the word on the board. Without one, ${hand.length > 1 ? 'they wait' : 'it waits'} until ${hand.length > 1 ? 'they turn' : 'it turns'} up on a real board.\n` : ''}`;
    a.href = `mailto:${FEEDBACK}?subject=${encodeURIComponent('Board Solver: new words')}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  }
  // every word on the board whose letters were all read clearly
  function wbClear() {
    const n = WB.n,
      b = WB.b[n],
      out = new Set();
    for (let d = 0; d < 2; d++)
      for (let l = 0; l < n; l++)
        for (let k = 0, w = '', ok = true; k <= n; k++) {
          const i = d ? k * n + l : l * n + k,
            c = k < n ? b[i] : '';
          if (c) {
            w += c.toUpperCase();
            if (wbSoft.has(i)) ok = false;
          } else {
            if (w.length > 1 && ok) out.add(w);
            w = '';
            ok = true;
          }
        }
    return out;
  }
  $('wbyes').onchange = $('wbno').onchange = () => {
    WB.no = wbList($('wbno').value);
    WB.yes = wbList($('wbyes').value).filter(w => !WB.no.includes(w));
    wbLists();
    if (wbT) {
      wbGrow();
      wbSolve();
    } else wbSave();
  };
  $('wbr').value = WB.r;
  wbScores();
  wbLists();
  if (WB.ex) wbExample();
  else wbDraw();
  // the word list
  const unpack = s => {
    let p = '';
    return s.split(' ').map(t => (p = p.slice(0, parseInt(t[0], 36)) + t.slice(1)));
  };
  function loadWords() {
    $('wbst').textContent = 'Loading the word list…';
    fetch('dict.json')
      .then(r => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(([c, r, x]) => {
        CL = unpack(c);
        RL = unpack(r);
        XL = x ? unpack(x) : [];
        wbGrow();
        wordsMail();
        if (!wbHold) wbSolve();
      })
      .catch(() => {
        $('wbst').innerHTML =
          'The word list did not load. <button class="chip" id="again">Try again</button>';
        $('again').onclick = loadWords;
      });
  }
  loadWords();
  // ---- read a screenshot ----
  let scanNo = 0;
  // true once a board has been read. ready: the answer, if it's already being read
  async function scanBoard(f, ready) {
    if (!f) return;
    const my = ++scanNo,
      say = t => {
        $('scst').textContent = t;
      };
    if (f.type && !/^image\//.test(f.type)) {
      say("That file isn't a picture. Choose a screenshot of your game.");
      return;
    }
    say('Reading your board…');
    $('learnt').hidden = true;
    $('drop').classList.add('busy');
    try {
      await new Promise(r => setTimeout(r, 30));
      const o = await (ready || SCAN.read(f, WBQ));
      if (my !== scanNo) return;
      if (o.zoomed) {
        say(
          "Part of your board is cut off, so the moves would be wrong. If it's zoomed in, zoom back out in the game and tap Recall if you placed any letters. Then take the screenshot again, and don't crop it.",
        );
        return;
      }
      if (o.placed) {
        say(
          'Some of your letters are on the board but not played yet. In the game, tap Recall, then take the screenshot again.',
        );
        return;
      }
      const ex = WB.ex;
      wbMark();
      wbPaint = null;
      if (WB.n !== o.n) {
        wbPark();
        WB.g[WB.n].ex = ex;
        delete WB.g[o.n];
      }
      WB.n = o.n;
      WB.b[o.n] = o.cells.slice();
      WB.r = o.rack.slice(0, 7);
      // the squares as the picture shows them (some boards have their own layout, and CT squares), and letters worth more than usual
      const odd = wbFromScan(o);
      $('wbr').value = WB.r;
      [WB.me, WB.op] = o.scores || [null, null];
      wbScores();
      wbSoft = new Set(o.soft.filter(i => o.cells[i]));
      wbClose();
      // every word on a real board was accepted by the game, so learn the new ones whose letters were all read clearly,
      // even when a letter somewhere else on the board was hard to read. Many new words at once usually means a misread board, so then none are learned
      wbCheck();
      const fresh = [...wbNew].filter(([w, clear]) => clear && !WB.no.includes(w)).map(([w]) => w);
      // a word that was waiting to be confirmed, now on a real board
      if (wbT)
        for (const w of wbClear())
          if (WBMAYBE.includes(w) && !WB.yes.includes(w) && !WB.no.includes(w)) fresh.push(w);
      // a word added earlier that shows up clearly on a scanned board now has a board behind it
      if (wbT && fresh.length < 9) {
        const on = wbClear(),
          had = WB.yes.filter(w => on.has(w) && !WB.seen.includes(w));
        if (had.length) {
          WB.seen = wbList([...WB.seen, ...had].join(' '));
          wbLists();
          wbSave();
        }
      }
      if (wbT && fresh.length && fresh.length < 9) {
        WB.yes = wbList([...WB.yes, ...fresh].join(' '));
        WB.seen = wbList([...WB.seen, ...fresh].join(' '));
        wbLists();
        wbGrow();
        $('learnt').hidden = false;
        $('learnt').innerHTML =
          `<p>Added to your dictionary: <b>${fresh.join(', ')}</b></p><button class="chip">Take ${fresh.length > 1 ? 'them' : 'it'} out</button>`;
        $('learnt').querySelector('button').onclick = () => {
          WB.yes = WB.yes.filter(w => !fresh.includes(w));
          WB.seen = WB.seen.filter(w => !fresh.includes(w));
          wbLists();
          wbGrow();
          $('learnt').hidden = true;
          wbSolve();
        };
      }
      wbSolve();
      rkShort =
        o.rack && o.rack.length < 7 && wbUnseen(WB.b[WB.n], WB.r, WB.n, wbOwnSet()).length > 7 ? 1 : 0;
      rkCheck();
      const k = o.cells.filter(Boolean).length,
        bl = o.cells.filter(c => c >= 'a').length;
      say(
        `${odd}Read ${k ? `${k} letters on the board` : 'an empty board'}${bl ? ` (${bl} blank ${bl > 1 ? 'tiles' : 'tile'})` : ''}${o.scores ? `, the score (${o.scores[0]} to ${o.scores[1]})` : ''} and ${o.rack ? `${rkShort ? `only ${o.rack.length} of your 7 letters` : 'your letters'}: ${o.rack}` : 'no letters below it. Type yours in below'}.${o.scores ? '' : ' The scores were hidden, maybe by a banner, so type them in below for the win chance.'}`,
      );
      return true;
    } catch (e) {
      if (my === scanNo)
        say(
          "Couldn't find a board in that picture. Use a full screenshot that shows the whole board, with the coloured DL, TL, DW and TW squares. You can also type the words in below.",
        );
    } finally {
      if (my === scanNo) $('drop').classList.remove('busy');
    }
  }
  $('file').onchange = e => {
    scanBoard(e.target.files[0]);
    e.target.value = '';
  };
  for (const t of ['dragover', 'dragleave', 'drop'])
    $('drop').addEventListener(t, e => {
      e.preventDefault();
      $('drop').classList.toggle('over', t === 'dragover');
      if (t === 'drop') scanBoard(e.dataTransfer.files[0]);
    });
  addEventListener('paste', e => {
    const f = [...((e.clipboardData || {}).files || [])].find(x => /^image\//.test(x.type));
    if (f) scanBoard(f);
  });
  // go to the board once it's read. If it wasn't, stay at the top, where the message says why
  const fromShot = async (f, r) => {
    scrollTo(0, 0);
    if (await scanBoard(f, r)) $('wbb').scrollIntoView({ block: 'start' });
  };
  if (window.BoardApp) SHOTS.start({ q: WBQ, solve: fromShot });
  // ---- on its own web address: installs like an app, works offline, and takes a screenshot shared from the game ----
  // The Android app does all of that itself, so none of this may run there, whatever address it loads from
  // A copy shown inside another page, like the one in Claude, can't be installed or paste pictures, so it's left out there too
  else if (self === top) {
    // the icon and the manifest are all a phone needs to add the app properly, so they don't wait for sw.js
    const link = (rel, href) => {
      const l = document.createElement('link');
      l.rel = rel;
      l.href = href;
      document.head.appendChild(l);
    };
    link('manifest', 'manifest.webmanifest');
    link('apple-touch-icon', 'icons/apple-180.png');
    // ready: sw.js is in. It only loads on a secure site that has it, so the card is never shown where the app can't work offline.
    // ask: Chrome's offer to install, which can come before that and is only sent once
    let ready = false,
      ask = null,
      installed = false;
    const tell = (t, b) => {
      $('link').hidden = false;
      $('linkt').innerHTML = t;
      $('linkb').hidden = !b;
    };
    const card = () => {
      if (!ready) return;
      const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
        android = /Android/.test(navigator.userAgent),
        ios =
          /iPhone|iPad|iPod/.test(navigator.userAgent) ||
          (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      if (installed)
        tell(
          '<b>Installed.</b> After a screenshot, tap Send (or Share) under its preview, then Board Solver.',
          false,
        );
      else if (ask)
        tell(
          '<b>Install it on your phone.</b> It updates itself, and you can share a screenshot straight to Board Solver so it reads the board at once.',
          true,
        );
      else if (ios)
        tell(
          app
            ? 'After a screenshot, tap its preview, then Share and Copy. Come back here and tap Paste screenshot.'
            : "<b>Add it to your phone.</b> Tap your browser's Share button, then Add to Home Screen.",
          false,
        );
      else if (app && android)
        tell(
          '<b>Quickest way:</b> after a screenshot, tap Send (or Share) under its preview, then Board Solver. It solves straight away, with no list to pick from.',
          false,
        );
      // Chrome only offers its one-tap install after you've used the page for a bit (a tap and about 30 seconds), so say where the menu item is until then
      else if (android)
        tell(
          '<b>Install it on your phone.</b> Tap ⋮ at the top right of Chrome, then <b>Add to home screen</b>, then <b>Install</b>. It updates itself, the same as this page.',
          false,
        );
    };
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      ask = e;
      card();
    });
    addEventListener('appinstalled', () => {
      installed = true;
      card();
    });
    $('linkb').onclick = async () => {
      if (!ask) return;
      const a = ask;
      ask = null;
      $('linkb').hidden = true;
      a.prompt();
      if ((await a.userChoice).outcome !== 'accepted')
        tell(
          "<b>Install it later</b> from Chrome's ⋮ menu: <b>Add to home screen</b>, then <b>Install</b>.",
          false,
        );
    };
    if ('serviceWorker' in navigator) {
      const sw = navigator.serviceWorker;
      // it opens from the copy on this device, then checks for a newer version. The worker from an earlier visit does that,
      // so updates still come through if registering fails this time
      sw.addEventListener('message', e => {
        if (e.data === 'updated') $('upd').hidden = false;
      });
      $('upd').onclick = () => location.reload();
      setTimeout(() => {
        if (sw.controller) sw.controller.postMessage('check');
      }, 2500);
      sw.register('sw.js').then(
        () => {
          ready = true;
          card();
        },
        () => {},
      );
    }
    // copy a screenshot, then one tap here
    if (navigator.clipboard && navigator.clipboard.read) {
      $('paste').hidden = false;
      $('paste').onclick = async () => {
        try {
          for (const it of await navigator.clipboard.read()) {
            const t = it.types.find(x => /^image\//.test(x));
            if (t) return scanBoard(await it.getType(t));
          }
          $('scst').textContent = "There's no picture to paste. Copy your screenshot first.";
        } catch (e) {
          $('scst').textContent = "Your phone didn't allow pasting. Choose the screenshot instead.";
        }
      };
    }
    // a screenshot shared from the game is read at once
    const shared = async () => {
        const c = await caches.open('board-solver'),
          k = new URL('shared-screenshot', location.href.split(/[?#]/)[0]).href,
          r = await c.match(k);
        if (!r) return;
        await c.delete(k);
        await fromShot(await r.blob());
      },
      wasShared = /[?&]shared\b/.test(location.search);
    if (wasShared) {
      history.replaceState(null, '', location.pathname);
      shared()
        .catch(() => {})
        .finally(() => {
          if (wbHold) {
            wbHold = false;
            if (!wbAll.length) wbSolve();
          }
        });
    }
    SHOTS.start({ q: WBQ, shared: wasShared, solve: fromShot });
  }
  // Report a problem / Suggest an improvement: each opens an email, with the details that help fix it filled in
  const reportMail = () => {
    const st = $('scst') ? $('scst').textContent : '',
      sm = $('smart') && !$('smart').hidden ? $('smart').innerText.replace(/\s+/g, ' ').slice(0, 300) : '';
    const body = `What went wrong?\n\n\n\n(Please attach your screenshot to this email.)\n\n--- Details that help us fix it ---\nApp: Board Solver\nBoard: ${WB.n} by ${WB.n}${WB.r ? `, your letters ${WB.r}` : ''}\n${st ? `The page said: ${st}\n` : ''}${sm ? `Smart pick said: ${sm}\n` : ''}${(({ board, hand }) => `${board.length ? `New words read from your boards (${board.length}): ${board.slice(-150).join(' ')}\n` : ''}${hand.length ? `New words added by hand, not checked (${hand.length}): ${hand.slice(-150).join(' ')}\n` : ''}`)(wbAdded())}Screen: ${innerWidth} x ${innerHeight}\nPage updated: ${document.lastModified}\nBrowser: ${navigator.userAgent}`;
    return `mailto:${FEEDBACK}?subject=${encodeURIComponent('Board Solver problem')}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  };
  // ideas get their own subject line, so they're easy to tell apart from problems
  const ideaMail = () =>
    `mailto:${FEEDBACK}?subject=${encodeURIComponent('Board Solver idea')}&body=${encodeURIComponent('What would you like Board Solver to do, or do better?\r\n\r\n\r\n')}`;
  $('rpaddr').textContent = FEEDBACK;
  $('rpgo').href = reportMail();
  $('rpidea').href = ideaMail();
  wordsMail();
  // refresh the details at the moment of the tap
  $('rpgo').addEventListener('click', () => {
    $('rpgo').href = reportMail();
  });
  $('rpcopy').onclick = async () => {
    let ok = 1;
    try {
      await navigator.clipboard.writeText(FEEDBACK);
    } catch (e) {
      ok = 0;
      const r = document.createRange();
      r.selectNodeContents($('rpaddr'));
      const z = getSelection();
      z.removeAllRanges();
      z.addRange(r);
    }
    $('rpcopy').textContent = ok ? 'Copied' : 'Selected, now copy';
    setTimeout(() => {
      $('rpcopy').textContent = 'Copy address';
    }, 2500);
  };
  // back to the top: shows once you've scrolled down about a screen, and stays out of the way while you type
  const topBtn = () => {
    $('top').hidden =
      scrollY < innerHeight * 0.8 || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');
  };
  addEventListener('scroll', topBtn, { passive: true });
  addEventListener('resize', topBtn);
  addEventListener('focusin', topBtn);
  addEventListener('focusout', () => setTimeout(topBtn));
  $('top').onclick = () =>
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
