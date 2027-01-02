// Brings up the newest screenshot by itself. It gets them from the Android app (APP), or on a computer from the Screenshots folder you choose once.
// In a browser this is for computers only (Chrome or Edge). On Android, Chrome stops responding when a page lists a folder with many files (crbug.com/376097630),
// so there the app never touches the folder, and forgets one that was chosen in version 0.5
const SHOTS = (() => {
  const APP = window.BoardApp || null; // the bridge to the Android app, see android/MainActivity.java
  const $ = id => document.getElementById(id),
    PIC = /\.(jpe?g|png|webp)$/i,
    get = k => {
      try {
        return JSON.parse(localStorage.getItem('board-solver-shots') || '{}')[k];
      } catch (e) {}
    },
    set = (k, v) => {
      try {
        const o = JSON.parse(localStorage.getItem('board-solver-shots') || '{}');
        o[k] = v;
        localStorage.setItem('board-solver-shots', JSON.stringify(o));
      } catch (e) {}
    };
  // the folder is remembered in the browser's own database: it's the only place that can hold one
  const db = (mode, f) =>
    new Promise((ok, no) => {
      const o = indexedDB.open('board-solver', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('keep');
      o.onerror = () => no(o.error);
      // a failed request ends in an abort too, and so does a full disk, which gives no error event. close() waits for the transaction to finish
      o.onsuccess = () => {
        const d = o.result;
        try {
          const t = d.transaction('keep', mode),
            r = f(t.objectStore('keep'));
          t.oncomplete = () => ok(r.result);
          t.onabort = () => no(t.error);
        } catch (e) {
          no(e);
        } finally {
          d.close();
        }
      };
    });
  let dir = null,
    solve = null,
    list = [],
    shown = [],
    urls = [],
    ready = null,
    denied = false,
    busy = 0;
  // newest first. Screenshot names carry the date and time, so only a few files need opening
  const when = n => {
    const m = n.match(/20\d\d[-_.]?\d\d[-_.]?\d\d[-_ .T]*(?:at)?[-_ .]*\d\d[-_.]?\d\d[-_.]?\d\d/);
    return m ? m[0].replace(/\D/g, '') : '';
  };
  const items = j =>
    JSON.parse(j || '[]').map(x => ({
      name: String(x.id),
      lastModified: x.t,
      src: 'shot/' + x.id,
      small: 'thumb/' + x.id,
      blob: () =>
        fetch('shot/' + x.id).then(r => {
          if (!r.ok) throw Error('gone');
          return r.blob();
        }),
    }));
  async function newest(want) {
    if (APP) return items(APP.recent(want));
    const names = [];
    for await (const h of dir.values())
      if (h.kind === 'file' && PIC.test(h.name) && h.name[0] !== '.') names.push(h);
    const dated = names.filter(h => when(h.name)).sort((a, b) => (when(b.name) < when(a.name) ? -1 : 1)),
      rest = names
        .filter(h => !when(h.name))
        .sort((a, b) => b.name.localeCompare(a.name, undefined, { numeric: true }));
    const out = [];
    for (const h of [...dated.slice(0, want), ...rest.slice(0, Math.max(want, 60))])
      try {
        const f = await h.getFile();
        if (f.size) out.push(f);
      } catch (e) {}
    return out
      .sort((a, b) => b.lastModified - a.lastModified)
      .slice(0, want)
      .map(f => ({
        name: f.name,
        lastModified: f.lastModified,
        get src() {
          return url(f);
        },
        get small() {
          return url(f);
        },
        blob: async () => f,
      }));
  }
  const ago = t => {
    const m = Math.round((Date.now() - t) / 60000);
    return m < 1
      ? 'Taken just now'
      : m < 60
        ? `Taken ${m} minute${m > 1 ? 's' : ''} ago`
        : m < 1440
          ? `Taken ${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago`
          : `Taken ${new Date(t).toLocaleDateString()}`;
  };
  const free = () => {
      urls.forEach(u => URL.revokeObjectURL(u));
      urls = [];
    },
    url = f => {
      const u = URL.createObjectURL(f);
      urls.push(u);
      return u;
    };
  const view = v => {
    for (const x of ['sone', 'smany', 'sask']) $(x).hidden = x !== v;
  };
  const open = () => {
      const d = $('shots');
      if (!d.open) d.showModal();
    },
    close = () => {
      if ($('shots').open) $('shots').close();
    };
  const use = async (f, r) => {
    set('seen', f.name);
    close();
    try {
      solve(await f.blob(), r);
    } catch (e) {
      $('scst').textContent = "That screenshot isn't there any more.";
    }
  };
  function one(f) {
    list = [f];
    set('seen', f.name);
    $('simg').src = f.src;
    $('sago').textContent = ago(f.lastModified);
    ready = f.blob().then(b => SCAN.read(b, SHOTS.Q));
    ready.catch(() => {});
    view('sone');
    open();
    $('suse').focus();
  } // starts reading while you look, so the answer is there sooner
  async function many(n) {
    view('smany');
    open();
    $('sgrid').textContent = 'Looking for your screenshots…';
    $('smore').hidden = true;
    try {
      shown = await newest(n);
    } catch (e) {
      return lost(e);
    }
    $('sgrid').textContent = shown.length ? '' : 'There are no pictures in that folder.';
    shown.forEach((f, i) => {
      const b = document.createElement('button'),
        m = document.createElement('img');
      m.loading = 'lazy';
      m.decoding = 'async';
      m.alt = `Screenshot ${i + 1}. ${ago(f.lastModified)}`;
      m.src = f.small;
      b.append(m);
      b.onclick = () => use(f);
      $('sgrid').append(b);
    });
    $('smore').hidden = shown.length < n;
  }
  const lost = e => {
    close();
    if (e && e.name === 'NotFoundError') {
      dir = null;
      db('readwrite', s => s.delete('dir')).catch(() => {});
      draw();
      $('scst').textContent = 'Your Screenshots folder has moved. Choose it again.';
    } else
      $('scst').textContent = "Your phone didn't let the app open that folder. Choose a screenshot instead.";
  };
  const allowed = async ask => {
    if (APP) return APP.access() === 'full';
    const o = { mode: 'read' };
    let p = await dir.queryPermission(o);
    if (p !== 'granted' && ask) p = await dir.requestPermission(o);
    return p === 'granted';
  };
  // asked: you tapped the button. Otherwise the app was just opened, so it only speaks up for a screenshot it hasn't shown you yet
  async function look(asked) {
    if (!(dir || APP) || (busy && !asked)) return;
    const my = ++busy;
    try {
      if (!(await allowed(asked))) {
        if (APP) {
          if (asked) APP.ask();
          return;
        }
        if (asked)
          $('scst').textContent =
            "Without your OK, the app can't see that folder. You can still choose a screenshot.";
        else if (!denied) {
          denied = true;
          view('sask');
          open();
        }
        return;
      }
      // a screenshot can take a few seconds to be saved, so look again a couple of times
      for (const wait of asked ? [0] : [0, 1200, 3000]) {
        if (wait) await new Promise(r => setTimeout(r, wait));
        if (my !== busy || document.hidden || ($('shots').open && !asked)) return;
        const [f] = await newest(1);
        if (!f) {
          if (asked) $('scst').textContent = 'There are no pictures in that folder yet.';
          continue;
        }
        if (asked || (f.name !== get('seen') && Date.now() - f.lastModified < 36e5)) {
          if (!asked && get('auto')) use(f);
          else one(f);
          return;
        }
      }
    } catch (e) {
      if (asked || (e && e.name === 'NotFoundError')) lost(e);
    } finally {
      if (my === busy) busy = 0;
    }
  }
  async function pick() {
    let d;
    try {
      d = await showDirectoryPicker({ id: 'shots', startIn: 'pictures', mode: 'read' });
    } catch (e) {
      if (e.name !== 'AbortError')
        $('scst').textContent = "Chrome doesn't allow that folder. Choose the one called Screenshots.";
      return;
    }
    // Pictures or DCIM chosen instead: go into the Screenshots folder inside it
    try {
      let pics = 0;
      const subs = [];
      for await (const h of d.values()) {
        if (h.kind === 'directory' && /^screen ?shots?$/i.test(h.name)) subs.push(h);
        else if (PIC.test(h.name)) pics++;
      }
      if (subs.length) d = subs[0];
      else if (!pics) {
        $('scst').textContent =
          `There are no pictures in ${d.name}. Your Screenshots folder is usually inside Pictures or DCIM.`;
        return;
      }
    } catch (e) {
      return lost(e);
    }
    dir = d;
    set('seen', '');
    await db('readwrite', s => s.put(d, 'dir')).catch(() => {});
    draw();
    look(true);
  }
  const draw = () => {
    const on = APP ? APP.access() === 'full' : !!dir;
    $('latest').hidden = !on;
    $('folder').hidden = on;
    $('drop').classList.toggle('second', on);
    if (on || APP) $('paste').hidden = true;
    if (APP) {
      $('foldert').innerHTML =
        APP.access() === 'part'
          ? "<b>One more step.</b> You allowed only some photos, so new screenshots can't be seen. Tap below and choose <b>Allow all</b>. If it doesn't ask, it opens the settings: Permissions, then Photos and videos, then Allow all."
          : "<b>Bring up your newest screenshot by itself.</b> When Android asks, choose <b>Allow all</b>. This app has no internet access, so your pictures can't leave your phone.";
      $('pickdir').textContent = 'Allow screenshots';
    }
  };
  const wire = () => {
    $('latest').onclick = () => look(true);
    $('suse').onclick = $('simgb').onclick = () => use(list[0], ready);
    $('sother').onclick = () => many(12);
    $('smore').onclick = () => many(shown.length + 18);
    $('schange').hidden = !!APP;
    $('schange').onclick = () => {
      close();
      pick();
    };
    $('sok').onclick = () => {
      close();
      look(true);
    };
    $('shots').onclose = () => {
      free();
      $('simg').removeAttribute('src');
      $('sgrid').textContent = '';
    };
    document.querySelectorAll('#shots [data-x]').forEach(b => (b.onclick = close));
    $('sauto').checked = !!get('auto');
    $('sauto').onchange = () => set('auto', $('sauto').checked);
  };
  return {
    Q: null,
    seenNow: async () => {
      try {
        if (dir && (await allowed(false))) {
          const [f] = await newest(1);
          if (f) set('seen', f.name);
        }
      } catch (e) {}
    },
    async start(o) {
      if (APP) return SHOTS.app(o);
      if (typeof showDirectoryPicker !== 'function') return;
      if (/Android/.test(navigator.userAgent)) {
        if (localStorage.getItem('board-solver-shots')) {
          localStorage.removeItem('board-solver-shots');
          db('readwrite', s => s.delete('dir')).catch(() => {});
        }
        return;
      }
      solve = o.solve;
      SHOTS.Q = o.q;
      try {
        dir = (await db('readonly', s => s.get('dir'))) || null;
      } catch (e) {}
      draw();
      wire();
      $('pickdir').onclick = pick;
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) look(false);
      });
      if (o.shared) await SHOTS.seenNow();
      else look(false);
    },
    // inside the Android app. It calls these when it's opened, when a screenshot is saved, when one is shared to it, and for the Back button
    app(o) {
      solve = o.solve;
      SHOTS.Q = o.q;
      wire();
      draw();
      // coming back to the app, Android can call look() a moment before the page counts as showing, and then it does nothing. So look again once it's showing
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && window.boardApp) window.boardApp.look();
      });
      $('pickdir').onclick = () => APP.ask();
      const shared = () => {
        const p = APP.takeShared();
        if (!p) return false;
        close();
        busy = 0;
        fetch(p)
          .then(r => r.blob())
          .then(b => {
            // remembering it as seen only stops the popup from offering it again, so a problem there mustn't stop the board from being read
            try {
              const [f] = items(APP.recent(1));
              if (f) set('seen', f.name);
            } catch (e) {}
            solve(b);
          })
          .catch(() => {
            $('scst').textContent = "That picture couldn't be opened.";
          });
        return true;
      };
      window.boardApp = {
        look: () => {
          draw();
          if (!shared()) look(false);
        },
        back: () => {
          if ($('shots').open) {
            close();
            return true;
          }
          return false;
        },
      };
      if (APP.hasGame()) {
        $('game').hidden = false;
        $('game').onclick = () => APP.openGame();
      }
      window.boardApp.look();
    },
  };
})();
