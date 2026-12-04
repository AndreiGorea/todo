(function () {
  'use strict';

  const tg = window.Telegram && window.Telegram.WebApp;
  const DEMO = !(tg && tg.initData);
  const API = String(window.API_BASE || '').replace(/\/+$/, '');
  const C = window.Core;
  const I = window.I18N;
  const app = document.getElementById('app');
  const UA = navigator.userAgent || '';
  const PLATFORM = (tg && tg.platform && tg.platform !== 'unknown') ? tg.platform
    : /iPhone|iPad|iPod|Macintosh/.test(UA) ? 'ios' : /Android/.test(UA) ? 'android' : 'web';

  const S = {
    d: null, sel: null, seq: 0, pop: null, newId: null, ringPrev: null, weekPrev: null,
    anim: 'enter', sheet: null, refocusQuick: false, lastAct: Promise.resolve(), lastKind: null
  };

  const EMOJIS = ['💧', '📖', '🏃', '🧘', '💪', '🥗', '😴', '🦷', '✍️', '🎯', '🚶', '🧠', '💊', '🌱', '📵', '🙏', '🎸', '💻', '🧹', '☀️', '🍎', '🚭', '💰', '❤️'];
  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    chev: '<svg viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 1 7 7 1 13"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    apple: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.9-1.1-2.9-4.2zM13.9 5.3c.7-.9 1.2-2 1-3.3-1 .1-2.2.7-3 1.6-.6.7-1.2 1.9-1 3.1 1.1.1 2.3-.6 3-1.4z"/></svg>',
    google: '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 14h6M9 17h4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l6 6-6 6"/><path d="M21 11H10a6 6 0 0 0-6 6v2"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
  };

  /* ---------- limbă & formatare ---------- */
  const lang = () => (S.d && S.d.lang) || I.detect((tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code) || navigator.language);
  const t = (k, v) => I.t(lang(), k, v);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (k, o) => I.fmtDate(lang(), k, o);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const longDate = k => fmt(k, { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDate = k => fmt(k, { day: 'numeric', month: 'short' });
  const daysWord = n => I.days(lang(), n);
  const daysLabel = d => I.daysLabel(lang(), d);
  function dayTitle(k, today) {
    if (k === today) return t('today');
    if (k === C.addDays(today, -1)) return t('yesterday');
    if (k === C.addDays(today, 1)) return t('tomorrow');
    return cap(fmt(k, { weekday: 'long' }));
  }
  function whenLabel(date, time) {
    const today = S.d.today;
    const d = date === today ? t('today') : date === C.addDays(today, 1) ? t('tomorrow') : cap(fmt(date, { weekday: 'short', day: 'numeric', month: 'short' }));
    return time ? `${d} · ${time}` : d;
  }
  const errMsg = e => (e && e.code ? t(e.code) : (e && e.message) || t('net_error'));

  /* ---------- feedback ---------- */
  function haptic(type) {
    try {
      const h = tg && tg.HapticFeedback;
      if (!h || (tg.isVersionAtLeast && !tg.isVersionAtLeast('6.1'))) return;
      if (type === 'success' || type === 'warning' || type === 'error') h.notificationOccurred(type);
      else if (type === 'select') h.selectionChanged();
      else h.impactOccurred(type || 'light');
    } catch (e) { /* ignore */ }
  }
  let toastTimer;
  function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function confirmBox(msg) {
    return new Promise(res => {
      if (tg && tg.showConfirm && tg.isVersionAtLeast && tg.isVersionAtLeast('6.2')) tg.showConfirm(msg, ok => res(!!ok));
      else res(window.confirm(msg));
    });
  }

  /* ---------- animații: particule & confetti ---------- */
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function burst(el, color) {
    if (reduceMotion || !el || !el.animate) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ring = document.createElement('div');
    ring.className = 'burst-ring';
    ring.style.cssText = `left:${cx}px;top:${cy}px;border-color:${color}`;
    document.body.appendChild(ring);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(2.1)', opacity: 0 }],
      { duration: 550, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ring.remove();
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const a = (Math.PI * 2 * i) / 12 + Math.random() * .4;
      const dist = 26 + Math.random() * 22;
      const size = 4 + Math.random() * 4;
      p.style.cssText = `left:${cx}px;top:${cy}px;width:${size}px;height:${size}px;background:${i % 3 ? color : '#FFCC00'}`;
      document.body.appendChild(p);
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(0)`, opacity: 0 }
      ], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  function confetti() {
    if (reduceMotion || !document.body.animate) return;
    const colors = ['#FF9500', '#34C759', '#007AFF', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFCC00'];
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < 90; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      const x = Math.random() * W;
      c.style.cssText = `left:${x}px;background:${colors[i % colors.length]};width:${6 + Math.random() * 5}px;height:${8 + Math.random() * 8}px;border-radius:${Math.random() > .5 ? '50%' : '2px'}`;
      document.body.appendChild(c);
      const drift = (Math.random() - .5) * 220;
      c.animate([
        { transform: 'translate3d(0,-20px,0) rotate(0deg)', opacity: 1 },
        { transform: `translate3d(${drift}px,${H + 40}px,0) rotate(${(Math.random() - .5) * 1080}deg)`, opacity: .9 }
      ], { duration: 1700 + Math.random() * 1300, delay: Math.random() * 350, easing: 'cubic-bezier(.25,.6,.45,1)', fill: 'both' })
        .onfinish = () => c.remove();
    }
  }

  /* ---------- temă ---------- */
  function applyTheme() {
    const dark = tg && tg.colorScheme && !DEMO ? tg.colorScheme === 'dark'
      : window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.classList.toggle('dark', !!dark);
    const bg = dark ? '#000000' : '#F2F2F7';
    try {
      if (tg && tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); }
      if (tg && tg.setBottomBarColor && tg.isVersionAtLeast('7.10')) tg.setBottomBarColor(bg);
    } catch (e) { /* ignore */ }
  }

  /* ---------- API (+ mod demo) ---------- */
  let demo = null;
  function demoUser() {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Chisinau';
    const today = C.todayKey(tz);
    const L = lang();
    const u = { name: 'Andrei', tz, lang: L, reminderTime: '21:00', remindersOn: true, morningOn: true, morningTime: '08:00', weeklyOn: true, habits: [], tasks: [], voice: true };
    const tx = {
      ro: ['Bea 2L de apă', 'Citește 10 pagini', 'Sală', 'Meditație 5 min', 'Cumpărături: lapte, pâine, ouă', 'Achită factura la lumină', 'Spală vesela', 'Programare la dentist'],
      ru: ['Выпить 2 л воды', 'Читать 10 страниц', 'Спортзал', 'Медитация 5 мин', 'Продукты: молоко, хлеб, яйца', 'Оплатить свет', 'Помыть посуду', 'Запись к стоматологу'],
      en: ['Drink 2L of water', 'Read 10 pages', 'Gym', 'Meditate 5 min', 'Groceries: milk, bread, eggs', 'Pay the electricity bill', 'Wash the dishes', 'Dentist appointment']
    }[L];
    const mk = (title, emoji, color, days, sure, rate, seed) => {
      const h = { id: C.uid(), title, emoji, color, days, createdAt: C.addDays(today, -70), done: [] };
      for (let i = 70; i >= 1; i--) {
        seed = (seed * 9301 + 49297) % 233280;
        const k = C.addDays(today, -i);
        if (C.isScheduled(h, k) && (i <= sure || (i > sure + 1 && seed / 233280 < rate))) h.done.push(k);
      }
      return h;
    };
    u.habits.push(mk(tx[0], '💧', '#5AC8FA', [0, 1, 2, 3, 4, 5, 6], 23, .8, 3));
    u.habits.push(mk(tx[1], '📖', '#FF9500', [0, 1, 2, 3, 4, 5, 6], 12, .7, 7));
    u.habits.push(mk(tx[2], '💪', '#FF2D55', [1, 3, 5], 6, .8, 11));
    u.habits.push(mk(tx[3], '🧘', '#AF52DE', [0, 1, 2, 3, 4, 5, 6], 0, .5, 5));
    u.habits[0].done.push(today);
    u.tasks.push({ id: C.uid(), title: tx[4], date: today, time: null, done: false, doneDate: null });
    u.tasks.push({ id: C.uid(), title: { ro: 'Depune declarația de impozit', ru: 'Подать налоговую декларацию', en: 'File the tax return' }[L], date: today, time: null, done: false, doneDate: null, urgent: true, due: C.addDays(today, 8) });
    u.tasks.push({ id: C.uid(), title: tx[5], date: C.addDays(today, -1), time: null, done: false, doneDate: null, from: 'Premier Energy', note: 'Factura pentru noiembrie: 342 lei. Termen de plată: 5 decembrie.' });
    for (let i = 1; i < 120; i++) if (i % 3 === 0 || i % 7 === 1) u.tasks.push({ id: C.uid(), title: [tx[4], tx[6], tx[7]][i % 3], date: C.addDays(today, -i), time: null, done: true, doneDate: C.addDays(today, -i) });
    u.tasks.push({ id: C.uid(), title: tx[6], date: today, time: '21:00', done: false, doneDate: null });
    u.tasks.push({ id: C.uid(), title: tx[7], date: today, time: '10:30', done: true, doneDate: today });
    return u;
  }
  function demoSnapshot() { const s = JSON.parse(JSON.stringify(demo)); s.today = C.todayKey(demo.tz); return s; }

  /* ---------- mod autonom: fără server, datele în Telegram CloudStorage ---------- */
  let LOCAL = !DEMO && String(window.API_BASE || '').toLowerCase() === 'local';
  let local = null, lastChunks = 0, saveTimer = 0;
  const CS = tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9') ? tg.CloudStorage : null;
  const csCall = (fn, ...args) => new Promise(res => {
    try { CS[fn](...args, (err, val) => res(err ? null : val)); } catch (e) { res(null); }
  });
  async function localLoad() {
    let txt = null, at = 0;
    if (CS) {
      const meta = await csCall('getItem', 'ritm_meta');
      try {
        const m = meta ? JSON.parse(meta) : null;
        if (m && m.n) {
          const keys = Array.from({ length: m.n }, (_, i) => 'ritm_' + i);
          const vals = await csCall('getItems', keys);
          if (vals) { txt = keys.map(k => vals[k] || '').join(''); at = m.at || 0; lastChunks = m.n; }
        }
      } catch (e) { txt = null; }
    }
    try {
      const ls = JSON.parse(localStorage.getItem('ritm_state') || 'null');
      if (ls && ls.data && (!txt || (ls.at || 0) > at)) txt = ls.data;
    } catch (e) { /* ignore */ }
    let u = null;
    try { u = txt ? JSON.parse(txt) : null; } catch (e) { u = null; }
    const tu = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || {};
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Chisinau';
    if (!u || !Array.isArray(u.habits)) {
      u = C.newUser(tu.id || 0, tz);
      u.lang = I.detect(tu.language_code || navigator.language);
    }
    if (tu.first_name) u.name = tu.first_name;
    if (C.validTz(tz)) u.tz = tz;
    return u;
  }
  function localSave() { clearTimeout(saveTimer); saveTimer = setTimeout(localFlush, 350); }
  async function localFlush() {
    const data = JSON.stringify(local), at = Date.now();
    try { localStorage.setItem('ritm_state', JSON.stringify({ at, data })); } catch (e) { /* ignore */ }
    if (!CS) return;
    const chunks = [];
    for (let i = 0; i < data.length; i += 3500) chunks.push(data.slice(i, i + 3500));
    for (let i = 0; i < chunks.length; i++) await csCall('setItem', 'ritm_' + i, chunks[i]);
    await csCall('setItem', 'ritm_meta', JSON.stringify({ n: chunks.length, at }));
    if (lastChunks > chunks.length) await csCall('removeItems', Array.from({ length: lastChunks - chunks.length }, (_, i) => 'ritm_' + (chunks.length + i)));
    lastChunks = chunks.length;
  }
  function localSnapshot() {
    const today = C.todayKey(local.tz);
    return {
      name: local.name, tz: local.tz, lang: local.lang, reminderTime: local.reminderTime, remindersOn: local.remindersOn,
      morningOn: local.morningOn, morningTime: local.morningTime, weeklyOn: local.weeklyOn,
      habits: JSON.parse(JSON.stringify(local.habits)), tasks: JSON.parse(JSON.stringify(local.tasks)),
      today, voice: false, local: true
    };
  }
  window.addEventListener('pagehide', () => { if (LOCAL && local) localFlush(); });

  async function api(method, path, body) {
    if (LOCAL) {
      if (!local) local = await localLoad();
      const today = C.todayKey(local.tz);
      if (path === '/api/action') { C.apply(local, body, today); localSave(); }
      else if (path === '/api/state') C.prune(local, today);
      else { const e = new Error(t('voice_unsupported')); throw e; }
      return localSnapshot();
    }
    if (DEMO) {
      if (!demo) demo = demoUser();
      await new Promise(r => setTimeout(r, 40));
      if (path === '/api/action') C.apply(demo, body, C.todayKey(demo.tz));
      return demoSnapshot();
    }
    const isBlob = typeof Blob !== 'undefined' && body instanceof Blob;
    let r;
    try {
      r = await fetch(API + path, {
      method,
      headers: {
        'content-type': isBlob ? (body.type || 'audio/webm') : 'application/json',
        'x-init-data': tg.initData,
        'x-timezone': Intl.DateTimeFormat().resolvedOptions().timeZone || ''
      },
      body: body ? (isBlob ? body : JSON.stringify(body)) : undefined
      });
    } catch (e) {
      if (!API && path === '/api/state') { LOCAL = true; return api(method, path, body); }
      throw e;
    }
    // fără server (ex. GitHub Pages) → trecem pe modul autonom
    if (!API && path === '/api/state' && (r.status === 404 || r.status === 405 || !(r.headers.get('content-type') || '').includes('json'))) {
      LOCAL = true;
      return api(method, path, body);
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Error ' + r.status); e.apiCode = j.code; throw e; }
    return j;
  }

  async function load() {
    try {
      const d = await api('GET', '/api/state');
      const oldToday = S.d && S.d.today;
      const same = S.d && JSON.stringify(S.d) === JSON.stringify(d);
      S.d = d;
      if (!S.sel || S.sel === oldToday) S.sel = d.today;
      if (!same) render();
      if (!oldToday && /[?&]view=stats/.test(location.search)) setTimeout(openStats, 500);
    } catch (e) {
      app.className = '';
      const noServer = !API && /github\.io$/i.test(location.hostname);
      const msg = noServer ? 'GitHub Pages găzduiește doar interfața. Scrie adresa serverului în public/config.js (API_BASE).' : e.message;
      app.innerHTML = `<div class="error-view"><div class="big">⚠️</div><h2>${esc(t('conn_error'))}</h2><div>${esc(msg)}</div>
        <button class="primary" style="margin-top:22px" data-act="retry">${esc(t('retry'))}</button></div>`;
    }
  }

  function act(a) {
    try { C.apply(S.d, a, S.d.today); }
    catch (e) { toast(errMsg(e)); haptic('error'); return false; }
    render();
    const my = ++S.seq;
    S.lastAct = api('POST', '/api/action', a)
      .then(d => {
        if (my !== S.seq) return;
        const same = JSON.stringify(d) === JSON.stringify(S.d);
        S.d = d;
        if (!same) render();
      })
      .catch(e => { toast(e.message || t('net_error')); load(); });
    return true;
  }
  function removeAnimated(id, action) {
    const row = app.querySelector(`.row[data-id="${id}"]`);
    if (row && !reduceMotion) { row.classList.add('leaving'); setTimeout(() => act(action), 280); }
    else act(action);
  }

  /* ---------- calcule pe zi ---------- */
  function tasksFor(sel) {
    const d = S.d, today = d.today;
    const order = (a, b) => {
      if (!!a.urgent !== !!b.urgent) return a.urgent ? -1 : 1;
      const da = a.due || '9999', db = b.due || '9999';
      if (da !== db) return da < db ? -1 : 1;
      const oa = a.date < today ? 0 : 1, ob = b.date < today ? 0 : 1;
      if (oa !== ob) return oa - ob;
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.time || '99:99').localeCompare(b.time || '99:99');
    };
    if (sel === today) {
      const open = d.tasks.filter(x => !x.done && x.date <= today).sort(order);
      const done = d.tasks.filter(x => x.done && x.doneDate === today);
      return open.concat(done);
    }
    if (sel < today) return d.tasks.filter(x => x.done && x.doneDate === sel);
    return d.tasks.filter(x => !x.done && x.date === sel).sort(order);
  }
  function progressFor(k) {
    const hs = S.d.habits.filter(h => C.isScheduled(h, k));
    const ts = tasksFor(k);
    return {
      total: hs.length + ts.length,
      done: hs.filter(h => C.isDone(h, k)).length + ts.filter(x => x.done).length
    };
  }

  /* ---------- randare ---------- */
  function ringHTML(done, total) {
    const c = 2 * Math.PI * 21;
    const pct = total ? done / total : 0;
    const full = total > 0 && done === total;
    const target = c * (1 - pct);
    const start = S.ringPrev == null ? c : S.ringPrev;
    S.ringPrev = target;
    return `<div class="ring ${full ? 'full' : ''}" data-target="${target}">
      <svg viewBox="0 0 52 52"><circle class="ring-bg" cx="26" cy="26" r="21"/>
      <circle class="ring-fg" cx="26" cy="26" r="21" stroke-dasharray="${c}" stroke-dashoffset="${start}"/></svg>
      <span>${full ? ICON.check : total ? `${done}/${total}` : '–'}</span></div>`;
  }

  function weekHTML() {
    const today = S.d.today;
    const mon = C.addDays(today, -((C.weekday(today) + 6) % 7));
    let selIdx = -1, cells = '';
    for (let i = 0; i < 7; i++) {
      const k = C.addDays(mon, i);
      if (k === S.sel) selIdx = i;
      const hs = S.d.habits.filter(h => C.isScheduled(h, k));
      const done = hs.filter(h => C.isDone(h, k)).length;
      const pct = hs.length && k <= today ? done / hs.length : 0;
      const c = 2 * Math.PI * 15.5;
      const cls = ['wd', k === S.sel ? 'sel' : '', k === today ? 'today' : '', k > today ? 'future' : '', pct === 1 ? 'full' : ''].join(' ');
      cells += `<button class="${cls}" data-act="day" data-k="${k}" style="--i:${i}">
        <span class="wl">${I.WD[I.norm(lang())][C.weekday(k)]}</span>
        <span class="wn"><svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15.5"/>
          ${pct ? `<circle class="fg" cx="18" cy="18" r="15.5" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/>` : ''}</svg>
          <b>${Number(k.slice(8))}</b></span></button>`;
    }
    const from = S.weekPrev == null || S.weekPrev < 0 ? selIdx : S.weekPrev;
    S.weekPrev = selIdx;
    const pill = selIdx >= 0 ? `<span class="week-pill" data-to="${selIdx}" style="transform:translateX(${from * 100}%)"></span>` : '';
    return `<div class="week">${pill}${cells}</div>`;
  }

  function habitRow(h, sel, today, i) {
    const done = C.isDone(h, sel);
    const s = C.streak(h, today);
    const future = sel > today;
    const popped = S.pop === h.id;
    let sub;
    if (s > 0) {
      const risk = sel === today && !done;
      sub = `<span class="streak ${popped ? 'bump' : ''}"><span class="flame ${risk ? '' : 'lit'}">🔥</span>${s}</span> ${esc(daysWord(s))} ${esc(t('in_a_row'))}${risk ? ` · <span class="risk">${esc(t('keep_it'))}</span>` : ''}`;
    } else {
      sub = `<span>${esc(daysLabel(h.days))}</span>`;
    }
    return `<div class="row habit ${done ? 'is-done' : ''} ${S.newId === h.id ? 'appear' : ''}" data-act="oh" data-id="${h.id}" style="--i:${i}">
      <div class="tile" style="--c:${h.color}">${esc(h.emoji)}</div>
      <div class="main"><div class="title">${esc(h.title)}</div><div class="sub">${sub}</div></div>
      <button class="check ${popped ? 'pop' : ''}" style="--c:${h.color}" data-act="th" data-id="${h.id}" ${future ? 'disabled' : ''} aria-label="✓">${ICON.check}</button>
    </div>`;
  }

  function dueBadge(due, today) {
    const left = Math.round((Date.parse(due) - Date.parse(today)) / 86400000);
    let txt, cls;
    if (left < 0) { txt = t('due_over', { d: shortDate(due) }); cls = 'over'; }
    else if (left === 0) { txt = t('due_today'); cls = 'soon'; }
    else if (left === 1) { txt = t('due_tomorrow'); cls = 'soon'; }
    else { txt = `${t('due_by', { d: shortDate(due) })} · ${t('due_in', { n: left, days: daysWord(left) })}`; cls = left <= 3 ? 'near' : ''; }
    return `<span class="due-badge ${cls}">⏳ ${esc(txt)}</span>`;
  }
  function taskRow(x, today, i) {
    const overdue = !x.done && x.date < today;
    const popped = S.pop === x.id;
    const meta = [];
    if (x.urgent && !x.done) meta.push(`<span class="urgent-badge">❗ ${esc(t('urgent'))}</span>`);
    if (x.due && !x.done) meta.push(dueBadge(x.due, today));
    if (overdue && !x.due) meta.push(`<span class="red">${esc(t('overdue'))} · ${esc(shortDate(x.date))}</span>`);
    if (x.time) meta.push(`<span class="time-badge">${ICON.clock}${x.time}</span>`);
    if (x.from) meta.push(`<span class="from-badge">${ICON.fwd}${esc(x.from)}</span>`);
    return `<div class="row task ${x.urgent && !x.done ? 'urgent' : ''} ${x.done ? 'is-done' : ''} ${popped ? 'just' : ''} ${S.newId === x.id ? 'appear' : ''}" data-act="ot" data-id="${x.id}" style="--i:${i}">
      <button class="check sm ${popped ? 'pop' : ''}" data-act="tt" data-id="${x.id}" aria-label="✓">${ICON.check}</button>
      <div class="main"><div class="title"><span>${esc(x.title)}</span></div>${meta.length ? `<div class="sub">${meta.join('')}</div>` : ''}</div>
    </div>`;
  }

  function render() {
    const d = S.d, today = d.today, sel = S.sel;
    const quick = document.getElementById('quick');
    const quickFocused = quick && document.activeElement === quick;
    const quickVal = quick ? quick.value : '';
    document.documentElement.lang = lang();

    const habits = d.habits.filter(h => C.isScheduled(h, sel));
    const otherCount = d.habits.length - habits.length;
    const tasks = tasksFor(sel);
    const { total, done } = progressFor(sel);
    const hDone = habits.filter(h => C.isDone(h, sel)).length;
    const tDone = tasks.filter(x => x.done).length;

    let habitsBody;
    if (!d.habits.length) {
      habitsBody = `<div class="card"><div class="empty"><div class="em float">🌱</div>${t('empty_habits')}<br>
        <button data-act="add" data-kind="habit">${esc(t('add_habit'))}</button></div></div>`;
    } else if (!habits.length) {
      habitsBody = `<div class="card"><div class="empty">${esc(t('no_habits_day'))}</div></div>`;
    } else {
      habitsBody = `<div class="card">${habits.map((h, i) => habitRow(h, sel, today, i)).join('')}</div>`;
    }
    if (otherCount > 0 && d.habits.length) habitsBody += `<div class="muted-line">${esc(t('other_days', { n: otherCount }))}</div>`;

    let tasksRows = tasks.map((x, i) => taskRow(x, today, i + habits.length)).join('');
    if (!tasks.length && sel < today) tasksRows = `<div class="empty">${esc(t('no_done_tasks'))}</div>`;
    const ph = sel === today ? t('quick_ph') : t('quick_ph_for', { d: dayTitle(sel, today).toLowerCase() });
    const quickRow = sel >= today
      ? `<div class="row add-row" data-act="focus-quick"><span class="plus-ic">+</span>
          <form id="qf" autocomplete="off"><input id="quick" placeholder="${esc(ph)}" maxlength="140" enterkeyhint="done"></form></div>`
      : '';

    app.className = S.anim ? 'anim-' + S.anim : '';
    S.anim = null;
    app.innerHTML = `
      <header class="hdr">
        <div class="hdr-text"><div class="eyebrow">${esc(longDate(sel))}</div><h1>${esc(dayTitle(sel, today))}</h1></div>
        <div class="hdr-right">
          <button class="icon-btn" data-act="stats" aria-label="${esc(t('stats'))}">${ICON.chart}</button>
          ${ringHTML(done, total)}
        </div>
      </header>
      ${weekHTML()}
      <section class="s1">
        <div class="sec-h"><h2>${esc(t('habits'))}</h2>${habits.length ? `<span class="count">${hDone}/${habits.length}</span>` : ''}</div>
        ${habitsBody}
      </section>
      <section class="s2">
        <div class="sec-h"><h2>${esc(t('tasks'))}</h2>${tasks.length ? `<span class="count">${tDone}/${tasks.length}</span>` : ''}</div>
        <div class="card">${tasksRows}${quickRow}</div>
      </section>
      <section class="foot s3">
        <div class="card">
          <div class="row" data-act="stats"><div class="main">📊 ${esc(t('stats'))}</div>
            <div class="val">${ICON.chev}</div></div>
          <div class="row" data-act="backup"><div class="main">💾 ${esc(t('backup'))}</div>
            <div class="val">${ICON.chev}</div></div>
          ${d.local ? '' : `<div class="row" data-act="settings"><div class="main">${esc(t('reminder'))}</div>
            <div class="val">${d.remindersOn ? esc(d.reminderTime) : esc(t('off'))} ${ICON.chev}</div></div>`}
          <div class="row" data-act="settings"><div class="main">${esc(t('language'))}</div>
            <div class="val">${esc(I.LANG_NAME[lang()])} ${ICON.chev}</div></div>
        </div>
        <div class="caption">${esc(t(d.local ? 'local_note' : 'foot_caption'))}</div>
        ${DEMO ? `<div class="center"><span class="demo-badge">${esc(t('demo'))}</span></div>` : ''}
      </section>
      <div class="fabs">
        ${d.local ? '' : `<button class="fab mic" data-act="voice" aria-label="${esc(t('voice'))}">${ICON.mic}</button>`}
        <button class="fab" data-act="add" aria-label="${esc(t('add'))}">${ICON.plus}</button>
      </div>`;

    S.pop = null; S.newId = null;

    // animații persistente: inel + indicator săptămână
    const ring = app.querySelector('.ring');
    const fg = ring && ring.querySelector('.ring-fg');
    const pill = app.querySelector('.week-pill');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (fg) fg.setAttribute('stroke-dashoffset', ring.dataset.target);
      if (pill) pill.style.transform = `translateX(${pill.dataset.to * 100}%)`;
    }));

    const q2 = document.getElementById('quick');
    if (q2) {
      q2.value = quickVal;
      if (quickFocused || S.refocusQuick) q2.focus({ preventScroll: true });
    }
    S.refocusQuick = false;
  }

  function celebrateIfComplete(before) {
    const after = progressFor(S.sel);
    if (S.sel === S.d.today && after.total > 0 && after.done === after.total && before.done < before.total) {
      haptic('success');
      const ring = app.querySelector('.ring');
      if (ring) ring.classList.add('celebrate');
      setTimeout(confetti, 150);
      toast(t('perfect_day'));
    }
  }

  /* ---------- evenimente ---------- */
  app.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const id = el.dataset.id;
    switch (el.dataset.act) {
      case 'retry': load(); break;
      case 'day': {
        const k = el.dataset.k;
        if (S.sel === k) break;
        S.anim = k > S.sel ? 'left' : 'right';
        S.sel = k; haptic('select'); render();
        break;
      }
      case 'th': {
        e.stopPropagation();
        const h = S.d.habits.find(x => x.id === id);
        const before = progressFor(S.sel);
        const willBeDone = !C.isDone(h, S.sel);
        S.pop = willBeDone ? id : null;
        haptic(willBeDone ? 'medium' : 'light');
        if (act({ type: 'habit.toggle', id, date: S.sel }) && willBeDone) {
          burst(app.querySelector(`.check[data-id="${id}"]`), h.color);
          celebrateIfComplete(before);
        }
        break;
      }
      case 'tt': {
        e.stopPropagation();
        const x = S.d.tasks.find(y => y.id === id);
        const before = progressFor(S.sel);
        const willBeDone = !x.done;
        S.pop = willBeDone ? id : null;
        haptic(willBeDone ? 'medium' : 'light');
        if (act({ type: 'task.toggle', id }) && willBeDone) {
          burst(app.querySelector(`.check[data-id="${id}"]`), getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#007AFF');
          celebrateIfComplete(before);
        }
        break;
      }
      case 'oh': openHabitDetail(id); break;
      case 'ot': openTaskSheet(id); break;
      case 'add': openAddSheet(null, el.dataset.kind); break;
      case 'voice': openVoice(); break;
      case 'settings': openSettings(); break;
      case 'stats': openStats(); break;
      case 'backup': openBackup(); break;
      case 'focus-quick': { const q = document.getElementById('quick'); if (q && e.target !== q) q.focus(); break; }
    }
  });

  app.addEventListener('submit', e => {
    if (e.target.id !== 'qf') return;
    e.preventDefault();
    const q = document.getElementById('quick');
    const raw = q.value.trim();
    if (!raw) { q.blur(); return; }
    const today = S.d.today;
    const p = C.parseText(raw, today);
    const date = p.date && p.date !== today ? p.date : (S.sel >= today ? S.sel : today);
    q.value = '';
    S.refocusQuick = true;
    const id = C.uid();
    S.newId = id;
    haptic('light');
    if (act({ type: 'task.add', id, title: p.title, date, time: p.time, due: p.due, urgent: p.urgent }) && date !== S.sel) toast(t('added_for', { d: whenLabel(date, p.time) }));
  });

  /* ---------- sheet (panou de jos) ---------- */
  function openSheet(html, onMount, onClose) {
    closeSheet(true);
    const root = document.createElement('div');
    root.className = 'sheet-root';
    root.innerHTML = `<div class="backdrop"></div><div class="sheet" role="dialog"><div class="grabber"></div><div class="sheet-body">${html}</div></div>`;
    document.body.appendChild(root);
    document.body.classList.add('locked');
    const sheet = root.querySelector('.sheet');
    root.querySelector('.backdrop').addEventListener('click', () => closeSheet());
    enableDrag(sheet);
    S.sheet = { root, onClose };
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('open')));
    try { if (tg && tg.isVersionAtLeast('6.1')) tg.BackButton.show(); } catch (e) { /* ignore */ }
    if (onMount) onMount(sheet);
    return sheet;
  }
  function closeSheet(instant) {
    const s = S.sheet;
    if (!s) return;
    S.sheet = null;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    s.root.classList.remove('open');
    setTimeout(() => s.root.remove(), instant ? 0 : 400);
    document.body.classList.remove('locked');
    try { if (tg && tg.isVersionAtLeast('6.1')) tg.BackButton.hide(); } catch (e) { /* ignore */ }
    if (s.onClose) s.onClose();
  }
  function enableDrag(sheet) {
    let y0 = null, dy = 0;
    sheet.addEventListener('touchstart', e => {
      if (sheet.scrollTop > 0 || e.target.closest('input, .emoji-grid, .heat')) { y0 = null; return; }
      y0 = e.touches[0].clientY; dy = 0;
    }, { passive: true });
    sheet.addEventListener('touchmove', e => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (dy > 4) { sheet.classList.add('dragging'); sheet.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    sheet.addEventListener('touchend', () => {
      if (y0 == null) return;
      sheet.classList.remove('dragging');
      sheet.style.transform = '';
      if (dy > 110) closeSheet();
      y0 = null;
    });
  }
  // schimbă conținutul unui sheet deschis cu o tranziție
  function swapView(box, html) {
    box.classList.remove('view-in');
    box.innerHTML = html;
    void box.offsetWidth;
    box.classList.add('view-in');
  }

  /* ---------- formular (adăugare / editare / confirmare vocală) ---------- */
  function formHTML(st, mode) {
    const today = S.d.today;
    return `
      ${mode === 'edit' ? '' : `<div class="seg" data-v="${st.type}"><span class="thumb"></span>
        <button data-kind="habit">${esc(t('seg_habit'))}</button><button data-kind="task">${esc(t('seg_task'))}</button></div>`}
      <div class="field-big">
        <div class="tile big" id="f-tile" style="--c:${st.color}">${esc(st.emoji)}</div>
        <input id="f-title" maxlength="140" autocomplete="off" value="${esc(st.title || '')}">
      </div>
      <div class="only-habit">
        <div class="label">${esc(t('repeat'))}</div>
        <div class="group">
          <div class="chips">
            <button class="chip" data-preset="0,1,2,3,4,5,6">${esc(t('daily'))}</button>
            <button class="chip" data-preset="1,2,3,4,5">${esc(t('weekdays_chip'))}</button>
            <button class="chip" data-preset="0,6">${esc(t('weekend'))}</button>
          </div>
          <div class="days">${DAY_ORDER.map(n => `<button data-day="${n}">${I.WD[I.norm(lang())][n]}</button>`).join('')}</div>
        </div>
        <div class="label">${esc(t('icon'))}</div>
        <div class="group"><div class="emoji-grid">${EMOJIS.map(em => `<button data-em="${em}">${em}</button>`).join('')}</div></div>
        <div class="label">${esc(t('color'))}</div>
        <div class="group"><div class="colors">${C.COLORS.map(c => `<button data-color="${c}" style="--c:${c}"></button>`).join('')}</div></div>
      </div>
      <div class="only-task">
        <div class="label">${esc(t('when'))}</div>
        <div class="group">
          <div class="chips" style="margin-bottom:10px">
            <button class="chip" data-when="${today}">${esc(t('today'))}</button>
            <button class="chip" data-when="${C.addDays(today, 1)}">${esc(t('tomorrow'))}</button>
            <label class="chip" id="f-other"><span>${esc(t('other_date'))}</span><input type="date" id="f-date" min="${today}"></label>
          </div>
          <div class="set-line"><span class="sl-label">${ICON.clock}${esc(t('time'))}</span>
            <span class="time-wrap"><input type="time" id="f-time" value="${st.time || ''}"><button class="clear" data-clear="1" aria-label="×">✕</button></span></div>
          <div class="set-line"><span class="sl-label">⏳ ${esc(t('deadline'))}</span>
            <span class="time-wrap due-wrap"><input type="date" id="f-due" min="${today}" value="${st.due || ''}"><button class="clear" data-cleardue="1" aria-label="×">✕</button></span></div>
          <div class="set-line"><span class="sl-label">❗ ${esc(t('urgent'))}</span>
            <label class="switch red-sw"><input type="checkbox" id="f-urgent" ${st.urgent ? 'checked' : ''}><span></span></label></div>
          ${mode === 'add' ? `<div class="set-line"><span class="sl-label">📅 ${esc(t('also_calendar'))}</span>
            <label class="switch"><input type="checkbox" id="f-cal"><span></span></label></div>` : ''}
        </div>
      </div>`;
  }

  function bindForm(root, st, onSave) {
    const $ = s => root.querySelector(s);
    const title = $('#f-title');
    const timeIn = $('#f-time');
    function sync() {
      const isHabit = st.type === 'habit';
      $('.only-habit').style.display = isHabit ? '' : 'none';
      $('.only-task').style.display = isHabit ? 'none' : '';
      const seg = $('.seg');
      if (seg) { seg.dataset.v = st.type; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.kind === st.type)); }
      title.placeholder = isHabit ? t('ph_habit') : t('ph_task');
      const tile = $('#f-tile');
      tile.style.display = isHabit ? '' : 'none';
      tile.textContent = st.emoji;
      tile.style.setProperty('--c', st.color);
      const key = [...st.days].sort().join(',');
      root.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('on', b.dataset.preset === key));
      root.querySelectorAll('[data-day]').forEach(b => { b.classList.toggle('on', st.days.includes(+b.dataset.day)); b.style.setProperty('--c', st.color); });
      root.querySelectorAll('[data-em]').forEach(b => b.classList.toggle('on', b.dataset.em === st.emoji));
      root.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === st.color));
      let matched = false;
      root.querySelectorAll('[data-when]').forEach(b => { const on = b.dataset.when === st.date; matched = matched || on; b.classList.toggle('on', on); });
      const other = $('#f-other');
      other.classList.toggle('on', !matched);
      other.querySelector('span').textContent = matched ? t('other_date') : cap(fmt(st.date, { weekday: 'short', day: 'numeric', month: 'short' }));
      $('.time-wrap').classList.toggle('has', !!st.time);
      $('.due-wrap').classList.toggle('has', !!st.due);
    }
    root.addEventListener('click', e => {
      const b = e.target.closest('button, label');
      if (!b || !root.contains(b)) return;
      if (b.dataset.kind) { st.type = b.dataset.kind; haptic('select'); }
      else if (b.dataset.preset) { st.days = b.dataset.preset.split(',').map(Number); haptic('select'); }
      else if (b.dataset.day) {
        const n = +b.dataset.day;
        st.days = st.days.includes(n) ? st.days.filter(x => x !== n) : st.days.concat(n);
        if (!st.days.length) st.days = [n];
        haptic('select');
      }
      else if (b.dataset.em) { st.emoji = b.dataset.em; haptic('select'); const tile = $('#f-tile'); tile.classList.remove('wiggle'); void tile.offsetWidth; tile.classList.add('wiggle'); }
      else if (b.dataset.color) { st.color = b.dataset.color; haptic('select'); }
      else if (b.dataset.when) { st.date = b.dataset.when; haptic('select'); }
      else if (b.dataset.clear) { st.time = null; timeIn.value = ''; haptic('select'); }
      else if (b.dataset.cleardue) { st.due = null; $('#f-due').value = ''; haptic('select'); }
      else return;
      sync();
    });
    $('#f-date').addEventListener('change', e => { if (C.isKey(e.target.value) && e.target.value >= S.d.today) { st.date = e.target.value; sync(); } });
    timeIn.addEventListener('change', () => { st.time = C.TIME_RE.test(timeIn.value) ? timeIn.value : null; sync(); });
    $('#f-due').addEventListener('change', e => { st.due = C.isKey(e.target.value) ? e.target.value : null; haptic('select'); sync(); });
    $('#f-urgent').addEventListener('change', e => { st.urgent = e.target.checked; haptic(st.urgent ? 'medium' : 'select'); });
    title.addEventListener('input', () => { st.title = title.value; });
    title.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); onSave(); } });
    sync();
    return { title, sync, wantsCalendar: () => { const c = $('#f-cal'); return !!(c && c.checked); } };
  }

  // salvează formularul; întoarce id-ul sarcinii create (pentru calendar) sau null
  function commitForm(st, editingHabit) {
    const title = String(st.title || '').trim();
    if (!title) { haptic('error'); return false; }
    const id = C.uid();
    let ok;
    if (editingHabit) ok = act({ type: 'habit.update', id: editingHabit.id, title, emoji: st.emoji, color: st.color, days: st.days });
    else if (st.type === 'habit') { S.newId = id; ok = act({ type: 'habit.add', id, title, emoji: st.emoji, color: st.color, days: st.days }); }
    else { S.newId = id; ok = act({ type: 'task.add', id, title, date: st.date, time: st.time, due: st.due, urgent: st.urgent }); }
    if (!ok) return false;
    S.lastKind = st.type;
    haptic('success');
    return { id, type: editingHabit ? 'edit' : st.type };
  }

  function newFormState(over) {
    const d = S.d, today = d.today;
    return Object.assign({
      type: S.lastKind || 'habit', title: '',
      emoji: EMOJIS[d.habits.length % EMOJIS.length],
      color: C.COLORS[d.habits.length % C.COLORS.length],
      days: [0, 1, 2, 3, 4, 5, 6],
      date: S.sel > today ? S.sel : today,
      time: null, due: null, urgent: false
    }, over || {});
  }

  function openAddSheet(habit, kind) {
    const editing = !!habit;
    const st = editing
      ? newFormState({ type: 'habit', title: habit.title, emoji: habit.emoji, color: habit.color, days: habit.days.slice() })
      : newFormState(kind ? { type: kind } : null);
    const mode = editing ? 'edit' : 'add';
    const html = `
      <div class="sheet-head">
        <button class="link" data-x="cancel">${esc(t('cancel'))}</button>
        <div class="sheet-title">${esc(editing ? t('edit_habit') : t('new'))}</div>
        <button class="link right" data-x="save">${esc(editing ? t('save') : t('add'))}</button>
      </div>
      <div id="form">${formHTML(st, mode)}</div>
      <button class="primary" data-x="save">${esc(editing ? t('save') : t('add'))}</button>`;
    openSheet(html, sheet => {
      let form;
      const save = () => {
        st.title = form.title.value;
        const res = commitForm(st, habit);
        if (!res) { form.title.focus(); return; }
        const cal = res.type === 'task' && form.wantsCalendar();
        closeSheet(cal);
        if (cal) openCalendar(res.id);
        else if (res.type === 'task' && st.date !== S.sel) toast(t('added_for', { d: whenLabel(st.date, st.time) }));
      };
      form = bindForm(sheet.querySelector('#form'), st, save);
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-x]');
        if (!b) return;
        if (b.dataset.x === 'cancel') closeSheet();
        if (b.dataset.x === 'save') save();
      });
      if (!editing) setTimeout(() => form.title.focus(), 380);
    });
  }

  /* ---------- calendar (iPhone / Apple Calendar) ---------- */
  const evDate = task => task.due && !task.time ? task.due : task.date;
  function calendarHTML(task) {
    const k = evDate(task);
    const month = fmt(k, { month: 'short' }).replace('.', '').toUpperCase();
    const order = S.d.local || DEMO ? ['apple'] : ['apple', 'file'];
    const btn = {
      apple: `<button data-cal="apple"><span class="bi apple">${ICON.apple}</span>${esc(t('cal_apple'))}</button>`,
      file: `<button data-cal="file"><span class="bi file">${ICON.file}</span>${esc(t('cal_file'))}</button>`
    };
    return `
      <div class="cal-hero">
        <div class="cal-icon"><div class="cm">${esc(month)}</div><div class="cd">${Number(k.slice(8))}</div></div>
        <h3>${esc(t('cal_title'))}</h3>
        <div class="muted"><b>${esc(task.title)}</b><br>${esc(whenLabel(k, task.time))}</div>
      </div>
      <div class="list-btns cal-btns">${order.map(x => btn[x]).join('')}</div>
      <button class="ghost" data-cal="no">${esc(t('cal_no'))}</button>`;
  }
  // pagina cal.html (pe același site) generează evenimentul și îl deschide în Calendar, în Safari
  function calPageLink(task) {
    const params = new URLSearchParams({ t: task.title, d: evDate(task), l: lang() });
    if (task.time) params.set('h', task.time);
    if (task.urgent) params.set('u', '1');
    return new URL('cal.html', location.href.split('#')[0]).href + '#' + params.toString();
  }
  function openExternal(url) {
    try { tg.openLink(url, { try_instant_view: false }); } catch (e) { window.open(url, '_blank'); }
  }
  async function calendarAction(kind, taskId) {
    haptic('light');
    await S.lastAct.catch(() => {});
    const task = S.d.tasks.find(x => x.id === taskId);
    if (!task) return false;
    if (DEMO || S.d.local) { openExternal(calPageLink(task)); return true; }
    try {
      if (kind === 'file') { await api('POST', '/api/calendar/send', { id: taskId }); toast(t('cal_sent')); return true; }
      const r = await api('POST', '/api/calendar', { id: taskId });
      openExternal(r.ics);
      return true;
    } catch (e) { openExternal(calPageLink(task)); return true; }
  }
  function bindCalendar(box, taskId) {
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-cal]');
      if (!b) return;
      if (b.dataset.cal === 'no') { closeSheet(); return; }
      b.classList.add('busy');
      const ok = await calendarAction(b.dataset.cal, taskId);
      b.classList.remove('busy');
      if (ok) { haptic('success'); closeSheet(); }
    });
  }
  function openCalendar(taskId) {
    const task = S.d.tasks.find(x => x.id === taskId);
    if (!task) return;
    const sheet = openSheet(`<div id="cal" class="view-in">${calendarHTML(task)}</div>`);
    bindCalendar(sheet.querySelector('#cal'), taskId);
  }

  /* ---------- mesaj vocal ---------- */
  const DEMO_PHRASE = { ro: 'Spală vesela azi la ora 21:00', ru: 'Помыть посуду сегодня в 21:00', en: 'Wash the dishes today at 9 pm' };
  function openVoice() {
    haptic('medium');
    let rec = null, stream = null, ctx = null, raf = 0, timer = 0, autoStop = 0, chunks = [], closed = false, t0 = 0;
    const cleanup = () => {
      clearInterval(timer); clearTimeout(autoStop); cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach(tr => tr.stop());
      if (ctx && ctx.close) ctx.close().catch(() => {});
      stream = null; ctx = null;
    };
    const sheet = openSheet('<div id="vz" class="voice"></div>', null, () => {
      closed = true;
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { /* ignore */ }
      cleanup();
    });
    const box = sheet.querySelector('#vz');
    const head = title => `<div class="sheet-head"><button class="link" data-v="cancel">${esc(t('cancel'))}</button><div class="sheet-title">${esc(title)}</div><span></span></div>`;

    function setLevel(l) { const w = box.querySelector('.orb-wrap'); if (w) w.style.setProperty('--lvl', l.toFixed(3)); }
    function tick() {
      const s = Math.floor((Date.now() - t0) / 1000);
      const el = box.querySelector('#vt'); if (el) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }
    function viewRecording() {
      swapView(box, `${head(t('voice'))}
        <div class="orb-wrap"><div class="orb-glow"></div><div class="orb-ring"></div><div class="orb-ring r2"></div><div class="orb-ring r3"></div>
          <button class="orb" data-v="stop">${ICON.mic}</button></div>
        <div class="v-status">${esc(t('voice_listening'))}</div>
        <div class="v-timer" id="vt">0:00</div>
        <div class="bars">${'<i></i>'.repeat(24)}</div>
        <div class="v-hint">${t('voice_hint')}</div>
        <button class="primary" data-v="stop">${esc(t('done'))}</button>`);
    }
    function viewProcessing() {
      swapView(box, `${head(t('voice'))}<div class="proc"><div class="dots"><i></i><i></i><i></i></div><div class="v-status">${esc(t('voice_processing'))}</div></div>`);
    }
    function viewError(msg) {
      swapView(box, `${head(t('voice'))}<div class="proc"><div class="big-emoji">😕</div><div class="v-status">${esc(msg)}</div></div>
        <button class="primary" data-v="again">${esc(t('retry'))}</button>`);
    }
    function viewConfirm(text, draft) {
      const st = newFormState({
        type: draft.type === 'habit' ? 'habit' : 'task', title: draft.title,
        emoji: draft.emoji && draft.type === 'habit' ? draft.emoji : undefined,
        days: Array.isArray(draft.days) && draft.days.length ? draft.days : [0, 1, 2, 3, 4, 5, 6],
        date: draft.date && draft.date >= S.d.today ? draft.date : S.d.today,
        time: draft.time || null,
        due: C.isKey(draft.due) ? draft.due : null, urgent: !!draft.urgent
      });
      if (!st.emoji) st.emoji = EMOJIS[S.d.habits.length % EMOJIS.length];
      swapView(box, `${head(t('voice_confirm'))}
        <div class="heard"><div class="hl">🎙 ${esc(t('voice_heard'))}</div><div class="quote">${esc(text)}</div></div>
        <div id="vform">${formHTML(st, 'voice')}</div>
        <button class="primary" data-v="yes">${ICON.check}${esc(t('yes_add'))}</button>
        <button class="ghost" data-v="again">${esc(t('no_retry'))}</button>`);
      const form = bindForm(box.querySelector('#vform'), st, () => yes());
      function yes() {
        st.title = form.title.value;
        const res = commitForm(st, null);
        if (!res) { form.title.focus(); return; }
        if (res.type === 'task') {
          const task = S.d.tasks.find(x => x.id === res.id);
          swapView(box, `<div class="added-badge">${ICON.check}<span>${esc(t('task_added'))}</span></div>${calendarHTML(task)}`);
          bindCalendar(box, res.id);
        } else { toast(t('habit_added')); closeSheet(); }
      }
      box.onclickYes = yes;
    }

    function viewCompleted(text, matches) {
      swapView(box, `${head(t('checked_off'))}
        <div class="done-hero"><div class="done-check">${ICON.check}</div></div>
        <div class="heard"><div class="hl">🎙 ${esc(t('voice_heard'))}</div><div class="quote">${esc(text)}</div></div>
        <div class="list-btns done-list">${matches.map(m => `<div class="set-row"><span>${m.emoji ? esc(m.emoji) + ' ' : ''}${esc(m.title)}</span><span class="ok">${ICON.check}</span></div>`).join('')}</div>
        <button class="primary" data-v="close">${esc(t('done'))}</button>
        <button class="ghost" data-v="undo">${esc(t('undo'))}</button>`);
      const el = box.querySelector('.done-check');
      setTimeout(() => burst(el, getComputedStyle(document.documentElement).getPropertyValue('--green').trim() || '#34C759'), 250);
      box.onUndo = () => {
        for (const m of matches) act(m.kind === 'habit' ? { type: 'habit.toggle', id: m.id, date: S.d.today, value: false } : { type: 'task.toggle', id: m.id, value: false });
        toast(t('undone')); closeSheet();
      };
    }

    async function start() {
      chunks = [];
      viewRecording();
      t0 = Date.now();
      timer = setInterval(tick, 250);
      if (DEMO) {
        const bars = box.querySelectorAll('.bars i');
        let bi = 0;
        const loop = () => {
          const lvl = .2 + .6 * Math.abs(Math.sin(Date.now() / 220)) * Math.random();
          setLevel(lvl);
          if (bars.length) bars[bi++ % bars.length].style.setProperty('--h', lvl.toFixed(2));
          raf = requestAnimationFrame(loop);
        };
        loop();
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { closeSheet(); toast(t('voice_unsupported')); return; }
      if (!S.d.voice) { closeSheet(); toast(t('voice_no_key')); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { closeSheet(); toast(t('mic_denied')); return; }
      if (closed) { cleanup(); return; }
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
        .find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); }
      catch (e) { closeSheet(); toast(t('voice_unsupported')); return; }
      rec.ondataavailable = ev => { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = onStopped;
      rec.start(250);
      haptic('light');
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        const an = ctx.createAnalyser(); an.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(an);
        const data = new Uint8Array(an.fftSize);
        const bars = box.querySelectorAll('.bars i');
        let bi = 0;
        const loop = () => {
          an.getByteTimeDomainData(data);
          let sum = 0; for (let i = 0; i < data.length; i++) { const x = (data[i] - 128) / 128; sum += x * x; }
          const lvl = Math.min(1, Math.sqrt(sum / data.length) * 5);
          setLevel(lvl);
          if (bars.length) { bars[bi % bars.length].style.setProperty('--h', (0.15 + lvl * 0.85).toFixed(2)); bi++; }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (e) { /* vizualizarea nivelului e opțională */ }
      autoStop = setTimeout(stop, 30000);
    }
    function stop() {
      haptic('medium');
      if (DEMO) {
        cleanup();
        viewProcessing();
        const text = DEMO_PHRASE[lang()];
        setTimeout(() => { if (!closed) viewConfirm(text, Object.assign({ emoji: '' }, C.parseText(text, S.d.today))); }, 900);
        return;
      }
      clearTimeout(autoStop);
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch (e) { /* ignore */ }
    }
    async function onStopped() {
      const type = (rec && rec.mimeType) || 'audio/webm';
      cleanup();
      if (closed) return;
      const blob = new Blob(chunks, { type });
      if (blob.size < 800) { viewError(t('voice_empty')); return; }
      viewProcessing();
      try {
        const r = await api('POST', '/api/voice', blob);
        if (closed) return;
        haptic('success');
        if (r.intent === 'complete') { S.d = r.state; render(); viewCompleted(r.text, r.matches); }
        else viewConfirm(r.text, r.draft);
      } catch (e) { if (!closed) viewError(e.message); }
    }

    box.addEventListener('click', e => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      const v = b.dataset.v;
      if (v === 'cancel') closeSheet();
      else if (v === 'stop') stop();
      else if (v === 'again') { cleanup(); start(); }
      else if (v === 'yes' && box.onclickYes) box.onclickYes();
      else if (v === 'close') closeSheet();
      else if (v === 'undo' && box.onUndo) box.onUndo();
    });
    start();
  }

  /* ---------- detaliu obicei ---------- */
  function openHabitDetail(id) {
    if (!S.d.habits.find(x => x.id === id)) return;
    haptic('light');
    const sheet = openSheet('<div id="hd"></div>');
    const box = sheet.querySelector('#hd');
    let first = true;

    function draw() {
      const h = S.d.habits.find(x => x.id === id);
      if (!h) { closeSheet(); return; }
      const today = S.d.today;
      const st = C.stats(h, today);
      const mon = C.addDays(today, -((C.weekday(today) + 6) % 7));
      const start = C.addDays(mon, -7 * 11);
      let cells = '';
      for (let i = 0; i < 84; i++) {
        const k = C.addDays(start, i);
        let cls = k > today ? 'fut' : C.isDone(h, k) ? 'on' : C.isScheduled(h, k) ? '' : 'off';
        if (k === today) cls += ' today';
        cells += `<i class="${cls}" data-k="${k}" style="--i:${i}"></i>`;
      }
      box.innerHTML = `
        <div class="sheet-head"><span></span><span></span><button class="link right" data-x="close">${esc(t('done'))}</button></div>
        <div class="detail-head">
          <div class="tile xl" style="--c:${h.color}">${esc(h.emoji)}</div>
          <h3>${esc(h.title)}</h3>
          <div class="muted">${esc(daysLabel(h.days))}</div>
        </div>
        <div class="stats">
          <div class="stat hot"><div class="k">${esc(t('streak_current'))}</div><div class="v"><span class="flame lit">🔥</span><span data-count="${st.streak}">${first ? 0 : st.streak}</span><small>${esc(daysWord(st.streak))}</small></div></div>
          <div class="stat"><div class="k">${esc(t('record'))}</div><div class="v"><span data-count="${st.best}">${first ? 0 : st.best}</span><small>${esc(daysWord(st.best))}</small></div></div>
          <div class="stat"><div class="k">${esc(t('total'))}</div><div class="v"><span data-count="${st.total}">${first ? 0 : st.total}</span></div></div>
          <div class="stat"><div class="k">${esc(t('last30'))}</div><div class="v"><span data-count="${st.rate30}">${first ? 0 : st.rate30}</span><small>%</small></div></div>
        </div>
        <div class="label">${esc(t('last12w'))}</div>
        <div class="group" style="--c:${h.color}">
          <div class="heat ${first ? 'heat-in' : ''}">${cells}</div>
          <div class="heat-legend"><span>${esc(shortDate(start))}</span><span>${esc(t('heat_hint'))}</span><span>${esc(t('today'))}</span></div>
        </div>
        <div class="list-btns">
          <button data-x="edit">${esc(t('edit'))}</button>
          <button class="red" data-x="delete">${esc(t('delete_habit'))}</button>
        </div>`;
      if (first) countUp(box);
      first = false;
    }

    box.addEventListener('click', async e => {
      const cell = e.target.closest('.heat i');
      if (cell && !cell.classList.contains('fut')) {
        haptic('light');
        const h = S.d.habits.find(x => x.id === id);
        const willBeDone = !C.isDone(h, cell.dataset.k);
        act({ type: 'habit.toggle', id, date: cell.dataset.k });
        draw();
        if (willBeDone) burst(box.querySelector(`.heat i[data-k="${cell.dataset.k}"]`), h.color);
        return;
      }
      const b = e.target.closest('[data-x]');
      if (!b) return;
      if (b.dataset.x === 'close') closeSheet();
      if (b.dataset.x === 'edit') { const h = S.d.habits.find(x => x.id === id); closeSheet(true); openAddSheet(h); }
      if (b.dataset.x === 'delete') {
        if (await confirmBox(t('confirm_delete_habit'))) { haptic('warning'); closeSheet(); setTimeout(() => removeAnimated(id, { type: 'habit.delete', id }), 250); }
      }
    });
    draw();
  }
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = Number(el.dataset.count);
      if (!to || reduceMotion) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 700;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }


  /* ---------- statistici ---------- */
  function openStats() {
    haptic('light');
    const sheet = openSheet('<div id="st" class="stats-view"></div>');
    sheet.classList.add('tall');
    const box = sheet.querySelector('#st');
    const today = S.d.today;
    let month = today.slice(0, 7); // YYYY-MM

    function monthHTML() {
      const [y, m] = month.split('-').map(Number);
      const first = `${month}-01`;
      const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
      let bars = '', sum = 0, cnt = 0;
      for (let d = 1; d <= daysIn; d++) {
        const k = `${month}-${String(d).padStart(2, '0')}`;
        const hd = C.habitDay(S.d, k);
        const fut = k > today;
        const rate = hd.sched ? hd.done / hd.sched : 0;
        if (!fut && hd.sched && (k !== today || hd.done)) { sum += rate; cnt++; }
        const cls = fut ? 'fut' : rate === 1 ? 'full' : rate ? 'part' : hd.sched ? 'zero' : 'none';
        bars += `<div class="mb ${cls} ${k === today ? 'today' : ''}" style="--h:${fut ? 0 : Math.max(rate, hd.sched ? .04 : 0)};--i:${d}" title="${k}: ${Math.round(rate * 100)}%"><i></i>${d === 1 || d % 5 === 0 ? `<em>${d}</em>` : ''}</div>`;
      }
      const label = cap(fmt(first, { month: 'long', year: 'numeric' }));
      const canNext = month < today.slice(0, 7);
      return `<div class="sc-head"><div class="sc-title">${esc(t('month_progress'))}</div>
          <div class="mnav"><button data-m="-1">‹</button><span>${esc(label)}</span><button data-m="1" ${canNext ? '' : 'disabled'}>›</button></div></div>
        <div class="mchart">${bars}</div>
        <div class="sc-foot">${cnt ? `<b>${Math.round(sum / cnt * 100)}%</b> · ${esc(t('habits'))}` : esc(t('no_data'))}</div>`;
    }

    function draw() {
      const wkFrom = C.weekStart(today);
      const cur = C.rangeStats(S.d, wkFrom, today, today);
      const prev = C.rangeStats(S.d, C.addDays(wkFrom, -7), C.addDays(wkFrom, -1), today);
      const monthStats = C.rangeStats(S.d, today.slice(0, 8) + '01', today, today);
      const diff = cur.rate != null && prev.rate != null ? cur.rate - prev.rate : null;
      const maxStreak = S.d.habits.reduce((m, h) => Math.max(m, C.streak(h, today)), 0);

      // zile ale săptămânii
      const wr = C.weekdayRates(S.d, today, 12);
      const valid = wr.filter(w => w.rate != null);
      const best = valid.slice().sort((a, b) => b.rate - a.rate)[0];
      const worst = valid.slice().sort((a, b) => a.rate - b.rate)[0];
      const wdLong = wd => cap(fmt(C.addDays('2026-01-04', wd), { weekday: 'long' })); // 2026-01-04 = duminică
      const wdBars = DAY_ORDER.map((wd, i) => {
        const w = wr[wd];
        return `<div class="wb ${best && w.wd === best.wd ? 'best' : ''}" style="--h:${(w.rate || 0) / 100};--i:${i}">
          <span class="pv">${w.rate == null ? '–' : w.rate + '%'}</span><div class="track"><i></i></div><span class="wl">${I.WD[I.norm(lang())][wd]}</span></div>`;
      }).join('');

      // calendar anual
      const end = C.addDays(C.weekStart(today), 6);
      const start = C.addDays(C.weekStart(today), -52 * 7);
      let cells = '', months = '', total = 0, lastMonth = '';
      for (let w = 0; w < 53; w++) {
        const colStart = C.addDays(start, w * 7);
        const mk = colStart.slice(0, 7);
        if (mk !== lastMonth && Number(colStart.slice(8)) <= 7) { months += `<span style="grid-column:${w + 1}">${esc(fmt(colStart, { month: 'short' }).replace('.', ''))}</span>`; lastMonth = mk; }
        for (let d = 0; d < 7; d++) {
          const k = C.addDays(colStart, d);
          if (k > today) { cells += '<i class="fut"></i>'; continue; }
          const hd = C.habitDay(S.d, k), tk = C.tasksDoneOn(S.d, k);
          total += hd.done + tk;
          let lvl = 0;
          if (hd.sched) lvl = hd.done ? Math.ceil(hd.done / hd.sched * 4) : (tk ? 1 : 0);
          else lvl = Math.min(4, tk);
          cells += `<i class="l${lvl}${k === today ? ' today' : ''}" title="${k}"></i>`;
        }
      }
      void end;

      // obiceiuri 30 zile
      const h30 = S.d.habits.map(h => ({ h, st: C.stats(h, today) })).sort((a, b) => b.st.rate30 - a.st.rate30);

      box.innerHTML = `
        <div class="sheet-head"><span></span><div class="sheet-title">${esc(t('stats'))}</div><button class="link right" data-x="close">${esc(t('done'))}</button></div>
        <div class="stats">
          <div class="stat big-stat"><div class="k">${esc(t('this_week'))}</div>
            <div class="v"><span data-count="${cur.rate || 0}">0</span><small>%</small></div>
            ${diff == null ? '' : `<div class="trend ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : '＝ '}${diff}% ${esc(t('vs_last'))}</div>`}</div>
          <div class="stat hot"><div class="k">${esc(t('streak_current'))}</div><div class="v"><span class="flame lit">🔥</span><span data-count="${maxStreak}">0</span><small>${esc(daysWord(maxStreak))}</small></div></div>
          <div class="stat"><div class="k">${esc(t('perfect_days'))}</div><div class="v"><span data-count="${monthStats.perfect}">0</span></div><div class="trend">${esc(cap(fmt(today, { month: 'long' })))}</div></div>
          <div class="stat"><div class="k">${esc(t('tasks_done'))}</div><div class="v"><span data-count="${cur.tasks}">0</span></div><div class="trend">${esc(t('this_week'))}</div></div>
        </div>

        <div class="scard" id="month">${monthHTML()}</div>

        <div class="scard">
          <div class="sc-head"><div class="sc-title">${esc(t('best_weekday'))}</div></div>
          ${best ? `<div class="sc-lead">🏆 ${esc(t('best_weekday_txt', { d: wdLong(best.wd), p: best.rate }))}</div>` : `<div class="sc-lead muted">${esc(t('no_data'))}</div>`}
          <div class="wchart">${wdBars}</div>
          ${worst && best && worst.wd !== best.wd ? `<div class="sc-foot">${esc(t('weakest_weekday', { d: wdLong(worst.wd), p: worst.rate }))}</div>` : ''}
        </div>

        <div class="scard">
          <div class="sc-head"><div class="sc-title">${esc(t('year'))}</div><div class="sc-sub">${esc(t('year_total', { n: total }))}</div></div>
          <div class="year-scroll"><div class="year-months">${months}</div><div class="year">${cells}</div></div>
          <div class="legend"><span>${esc(t('less'))}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${esc(t('more'))}</span></div>
        </div>

        ${h30.length ? `<div class="label">${esc(t('habits_30'))}</div>
        <div class="list-btns h30">${h30.map(({ h, st }, i) => `<div class="hrow" style="--c:${h.color};--i:${i}">
          <div class="tile" style="--c:${h.color}">${esc(h.emoji)}</div>
          <div class="hmain"><div class="htitle">${esc(h.title)}</div><div class="hbar"><i style="--w:${st.rate30 / 100}"></i></div></div>
          <div class="hpct">${st.rate30}%</div></div>`).join('')}</div>` : ''}`;
      countUp(box);
      const ys = box.querySelector('.year-scroll');
      if (ys) requestAnimationFrame(() => { ys.scrollLeft = ys.scrollWidth; });
    }

    box.addEventListener('click', e => {
      if (e.target.closest('[data-x="close"]')) return closeSheet();
      const b = e.target.closest('[data-m]');
      if (!b || b.disabled) return;
      const [y, m] = month.split('-').map(Number);
      const d = new Date(Date.UTC(y, m - 1 + Number(b.dataset.m), 1));
      month = d.toISOString().slice(0, 7);
      haptic('select');
      const mc = box.querySelector('#month');
      mc.innerHTML = monthHTML();
      mc.classList.remove('swap'); void mc.offsetWidth; mc.classList.add('swap');
    });
    draw();
  }


  /* ---------- backup ---------- */
  function backupText() {
    return JSON.stringify(C.makeBackup(S.d), null, 1);
  }
  async function copyText(txt, ta) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) { /* fallback */ }
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length); return document.execCommand('copy'); } catch (e) { return false; }
  }
  function openBackup() {
    haptic('light');
    const sheet = openSheet(`
      <div class="sheet-head"><span></span><div class="sheet-title">${esc(t('backup'))}</div><button class="link right" data-x="close">${esc(t('done'))}</button></div>
      <div class="backup-hero"><div class="bk-icon">💾</div></div>
      <div class="list-btns bk-btns">
        <button data-x="save"><span class="bi bk-save">⬇️</span>${esc(t('backup_save'))}</button>
        <button data-x="load"><span class="bi bk-load">⬆️</span>${esc(t('backup_load'))}</button>
      </div>
      <input type="file" id="bk-file" accept=".json,.txt,application/json,text/plain" hidden>
      <div class="caption" style="padding:10px 4px 16px">${esc(t('backup_caption'))}</div>
      <div id="bk-manual"></div>
      <div class="label">${esc(t('restore_paste'))}</div>
      <textarea id="bk-paste" class="bk-text" rows="4" placeholder='{"app":"ritm", ...}'></textarea>
      <button class="primary" data-x="restore-text">${esc(t('restore_btn'))}</button>`);
    const fileIn = sheet.querySelector('#bk-file');

    async function restoreFrom(txt) {
      const data = C.cleanBackup(txt);
      if (!data) { haptic('error'); toast(t('restore_bad')); return; }
      let when = '';
      try { const o = JSON.parse(txt); if (o.exported) when = new Date(o.exported).toLocaleDateString(I.LOCALE[lang()]); } catch (e) { /* ignore */ }
      const info = t('restore_info', { d: when || '—', h: data.habits.length, t: data.tasks.length });
      if (!(await confirmBox(info + '\n\n' + t('restore_confirm')))) return;
      await S.lastAct.catch(() => {});
      if (act({ type: 'restore', data })) {
        haptic('success'); closeSheet(); S.anim = 'fade'; render();
        setTimeout(confetti, 200); toast(t('restore_ok'));
      }
    }

    async function save() {
      await S.lastAct.catch(() => {});
      const txt = backupText();
      const name = `ritm-backup-${S.d.today}.json`;
      // 1) cu server: botul trimite fișierul în chat
      if (!DEMO && !S.d.local) {
        try { await api('POST', '/api/backup/send', {}); haptic('success'); toast(t('backup_sent')); return; } catch (e) { /* încearcă altfel */ }
      }
      // 2) meniul Share al telefonului (iPhone: „Salvează în Fișiere”)
      try {
        const f = new File([txt], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); haptic('success'); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      // 3) descărcare directă (calculator)
      if (PLATFORM === 'web' || PLATFORM === 'tdesktop' || PLATFORM === 'macos' || PLATFORM === 'weba' || PLATFORM === 'webk') {
        try {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
          a.download = name; document.body.appendChild(a); a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
          haptic('success'); return;
        } catch (e) { /* fallback */ }
      }
      // 4) copiere manuală
      const box = sheet.querySelector('#bk-manual');
      box.innerHTML = `<div class="caption" style="padding:0 4px 8px">${esc(t('backup_manual'))}</div>
        <textarea class="bk-text" id="bk-out" rows="5" readonly></textarea>
        <button class="primary" data-x="copy">${esc(t('backup_copy'))}</button><div style="height:18px"></div>`;
      const ta = box.querySelector('#bk-out');
      ta.value = txt;
      box.classList.remove('view-in'); void box.offsetWidth; box.classList.add('view-in');
      if (await copyText(txt, ta)) toast(t('backup_copied'));
    }

    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => restoreFrom(String(rd.result || ''));
      rd.onerror = () => toast(t('restore_bad'));
      rd.readAsText(f);
      fileIn.value = '';
    });
    sheet.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]');
      if (!b) return;
      const x = b.dataset.x;
      if (x === 'close') closeSheet();
      if (x === 'save') { b.classList.add('busy'); await save(); b.classList.remove('busy'); }
      if (x === 'load') fileIn.click();
      if (x === 'restore-text') restoreFrom(sheet.querySelector('#bk-paste').value.trim());
      if (x === 'copy') { const ta = sheet.querySelector('#bk-out'); if (await copyText(ta.value, ta)) toast(t('backup_copied')); }
    });
  }

  /* ---------- acțiuni sarcină ---------- */
  function openTaskSheet(id) {
    const x = S.d.tasks.find(y => y.id === id);
    if (!x) return;
    haptic('light');
    const today = S.d.today, tomorrow = C.addDays(today, 1);
    const sheet = openSheet(`
      <div class="sheet-head"><span></span><div class="sheet-title">${esc(t('task'))}</div><button class="link right" data-x="close">${esc(t('done'))}</button></div>
      <div class="field-big"><input id="t-title" maxlength="140" value="${esc(x.title)}" autocomplete="off"></div>
      ${x.note || x.from ? `<div class="heard fwd"><div class="hl">${ICON.fwd} ${esc(x.from ? t('from_n', { n: x.from }) : t('original'))}</div>${x.note ? `<div class="quote">${esc(x.note)}</div>` : ''}</div>` : ''}
      ${x.done ? '' : `<div class="group"><div class="set-line" style="border:0"><span class="sl-label">${ICON.clock}${esc(t('time'))}</span>
        <span class="time-wrap ${x.time ? 'has' : ''}"><input type="time" id="t-time" value="${x.time || ''}"><button class="clear" data-x="clear-time">✕</button></span></div>
        <div class="set-line"><span class="sl-label">⏳ ${esc(t('deadline'))}</span>
        <span class="time-wrap due-wrap ${x.due ? 'has' : ''}"><input type="date" id="t-due" value="${x.due || ''}"><button class="clear" data-x="clear-due">✕</button></span></div>
        <div class="set-line"><span class="sl-label">❗ ${esc(t('urgent'))}</span>
        <label class="switch red-sw"><input type="checkbox" id="t-urgent" ${x.urgent ? 'checked' : ''}><span></span></label></div></div>`}
      <div class="list-btns">
        ${!x.done ? `<button data-x="calendar">📅 ${esc(t('add_to_calendar'))}</button>` : ''}
        ${!x.done && x.date !== tomorrow ? `<button data-x="tomorrow">${esc(t('move_tomorrow'))}</button>` : ''}
        ${!x.done && x.date !== today ? `<button data-x="today">${esc(t('move_today'))}</button>` : ''}
        <button data-x="toggle">${esc(x.done ? t('mark_undone') : t('mark_done'))}</button>
        <button class="red" data-x="delete">${esc(t('delete'))}</button>
      </div>`);
    const input = sheet.querySelector('#t-title');
    const timeIn = sheet.querySelector('#t-time');
    const commitTitle = () => {
      const v = input.value.trim();
      const cur = S.d.tasks.find(y => y.id === id);
      if (cur && v && v !== cur.title) act({ type: 'task.update', id, title: v });
    };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    input.addEventListener('blur', commitTitle);
    if (timeIn) timeIn.addEventListener('change', () => {
      const v = C.TIME_RE.test(timeIn.value) ? timeIn.value : null;
      timeIn.parentNode.classList.toggle('has', !!v);
      act({ type: 'task.update', id, time: v });
    });
    const dueIn = sheet.querySelector('#t-due');
    if (dueIn) dueIn.addEventListener('change', () => {
      const v = C.isKey(dueIn.value) ? dueIn.value : null;
      dueIn.parentNode.classList.toggle('has', !!v);
      act({ type: 'task.update', id, due: v });
    });
    const urgIn = sheet.querySelector('#t-urgent');
    if (urgIn) urgIn.addEventListener('change', () => { haptic('select'); act({ type: 'task.update', id, urgent: urgIn.checked }); });
    sheet.addEventListener('click', e => {
      const b = e.target.closest('[data-x]');
      if (!b) return;
      const xx = b.dataset.x;
      if (xx === 'clear-due') { dueIn.value = ''; dueIn.parentNode.classList.remove('has'); act({ type: 'task.update', id, due: null }); return; }
      if (xx === 'clear-time') { timeIn.value = ''; timeIn.parentNode.classList.remove('has'); act({ type: 'task.update', id, time: null }); return; }
      commitTitle();
      if (xx === 'calendar') { closeSheet(true); openCalendar(id); return; }
      if (xx === 'tomorrow') { act({ type: 'task.update', id, date: tomorrow }); toast(t('moved_tomorrow')); }
      if (xx === 'today') act({ type: 'task.update', id, date: today });
      if (xx === 'toggle') { const cur = S.d.tasks.find(y => y.id === id); if (cur && !cur.done) S.pop = id; act({ type: 'task.toggle', id }); }
      closeSheet();
      if (xx === 'delete') { haptic('warning'); setTimeout(() => removeAnimated(id, { type: 'task.delete', id }), 200); }
    });
  }

  /* ---------- setări ---------- */
  function openSettings() {
    const d = S.d;
    const sheet = openSheet(`
      <div class="sheet-head"><span></span><div class="sheet-title">${esc(t('settings'))}</div><button class="link right" data-x="close">${esc(t('done'))}</button></div>
      <div class="list-btns" style="margin-bottom:18px"><button data-x="backup">💾 ${esc(t('backup'))}</button></div>
      <div class="label">${ICON.globe} ${esc(t('language'))}</div>
      <div class="seg seg3" data-i="${I.LANGS.indexOf(lang())}"><span class="thumb"></span>
        ${I.LANGS.map(l => `<button data-lang="${l}" class="${l === lang() ? 'on' : ''}">${esc(I.LANG_NAME[l])}</button>`).join('')}</div>
      ${d.local ? `<div class="caption" style="padding-bottom:16px">${esc(t('local_note'))}</div>` : `<div class="label">${esc(t('reminder'))}</div>
      <div class="list-btns" style="margin-bottom:8px">
        <div class="set-row"><span>${esc(t('reminder'))}</span><label class="switch"><input type="checkbox" id="s-on" ${d.remindersOn ? 'checked' : ''}><span></span></label></div>
        <div class="set-row"><span>${esc(t('time'))}</span><input type="time" id="s-time" value="${esc(d.reminderTime)}"></div>
      </div>
      <div class="caption" style="padding-bottom:18px">${esc(t('reminder_caption'))}</div>
      <div class="label">${esc(t('notifications'))}</div>
      <div class="list-btns" style="margin-bottom:8px">
        <div class="set-row"><span>☀️ ${esc(t('morning'))}</span><label class="switch"><input type="checkbox" id="s-mon" ${d.morningOn ? 'checked' : ''}><span></span></label></div>
        <div class="set-row"><span>${esc(t('time'))}</span><input type="time" id="s-mtime" value="${esc(d.morningTime || '08:00')}"></div>
        <div class="set-row"><span>📊 ${esc(t('weekly'))}</span><label class="switch"><input type="checkbox" id="s-won" ${d.weeklyOn ? 'checked' : ''}><span></span></label></div>
      </div>
      <div class="caption" style="padding-bottom:16px">${esc(t('weekly_caption'))}<br><br>${esc(t('timezone'))}: ${esc(d.tz)}</div>`}`);
    if (!d.local) {
    sheet.querySelector('#s-mon').addEventListener('change', e => { haptic('select'); act({ type: 'settings', morningOn: e.target.checked }); });
    sheet.querySelector('#s-won').addEventListener('change', e => { haptic('select'); act({ type: 'settings', weeklyOn: e.target.checked }); });
    sheet.querySelector('#s-mtime').addEventListener('change', e => { if (C.TIME_RE.test(e.target.value)) act({ type: 'settings', morningTime: e.target.value }); });
    sheet.querySelector('#s-on').addEventListener('change', e => { haptic('select'); act({ type: 'settings', remindersOn: e.target.checked }); });
    sheet.querySelector('#s-time').addEventListener('change', e => {
      if (C.TIME_RE.test(e.target.value)) { act({ type: 'settings', reminderTime: e.target.value }); toast(t('reminder_at', { t: e.target.value })); }
    });
    }
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-x="close"]')) return closeSheet();
      if (e.target.closest('[data-x="backup"]')) { closeSheet(true); return openBackup(); }
      const b = e.target.closest('[data-lang]');
      if (!b || b.dataset.lang === lang()) return;
      haptic('select');
      const seg = sheet.querySelector('.seg3');
      seg.dataset.i = I.LANGS.indexOf(b.dataset.lang);
      if (DEMO && demo) demo.lang = b.dataset.lang;
      S.anim = 'fade';
      act({ type: 'settings', lang: b.dataset.lang });
      setTimeout(() => { closeSheet(true); openSettings(); }, 280);
    });
  }

  /* ---------- pornire ---------- */
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('7.7') && tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      tg.onEvent('themeChanged', applyTheme);
      if (tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) tg.BackButton.onClick(() => closeSheet());
    } catch (e) { /* ignore */ }
  }
  applyTheme();
  if (window.matchMedia) {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', applyTheme);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.d) load(); });
  load();
})();
