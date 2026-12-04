/*
 * Ritm — logica comună (folosită și de server, și de Mini App).
 * Streak-uri, date, validare și toate modificările de date (apply).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Core = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const ID_RE = /^[a-z0-9]{6,32}$/;
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const COLORS = ['#FF9500', '#34C759', '#007AFF', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFCC00', '#FF3B30'];

  /* ---------- date & timp ---------- */
  const fmtCache = new Map();
  function formatter(tz) {
    if (!fmtCache.has(tz)) {
      fmtCache.set(tz, new Intl.DateTimeFormat('en-US', {
        timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }));
    }
    return fmtCache.get(tz);
  }
  function validTz(tz) {
    if (!tz || typeof tz !== 'string') return false;
    try { formatter(tz); return true; } catch (e) { return false; }
  }
  function parts(tz, now) {
    const f = validTz(tz) ? formatter(tz) : formatter('UTC');
    const o = {};
    for (const p of f.formatToParts(now || new Date())) o[p.type] = p.value;
    if (o.hour === '24') o.hour = '00';
    return o;
  }
  function todayKey(tz, now) { const p = parts(tz, now); return `${p.year}-${p.month}-${p.day}`; }
  function localTime(tz, now) { const p = parts(tz, now); return `${p.hour}:${p.minute}`; }
  function isKey(k) { return typeof k === 'string' && KEY_RE.test(k) && !isNaN(Date.parse(k + 'T00:00:00Z')); }
  function addDays(key, n) {
    const d = new Date(key + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function weekday(key) { return new Date(key + 'T00:00:00Z').getUTCDay(); } // 0 = duminică
  function toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; }

  /* ---------- streak-uri ---------- */
  function isScheduled(h, key) { return key >= h.createdAt && h.days.includes(weekday(key)); }
  function isDone(h, key) { return h.done.includes(key); }

  // Zile programate consecutive bifate. Dacă azi nu e încă bifat, streak-ul nu se pierde până la finalul zilei.
  function streak(h, today) {
    const done = new Set(h.done);
    let k = today, s = 0;
    if (isScheduled(h, k) && !done.has(k)) k = addDays(k, -1);
    for (let i = 0; i < 3660 && k >= h.createdAt; i++) {
      if (h.days.includes(weekday(k))) {
        if (done.has(k)) s++; else break;
      }
      k = addDays(k, -1);
    }
    return s;
  }
  function bestStreak(h, today) {
    const done = new Set(h.done);
    let best = 0, cur = 0;
    for (let k = h.createdAt, i = 0; k <= today && i < 3660; k = addDays(k, 1), i++) {
      if (!h.days.includes(weekday(k))) continue;
      if (done.has(k)) { cur++; if (cur > best) best = cur; }
      else if (k !== today) cur = 0;
    }
    return best;
  }
  function stats(h, today) {
    let sched = 0, ok = 0;
    for (let i = 0; i < 30; i++) {
      const k = addDays(today, -i);
      if (!isScheduled(h, k)) continue;
      if (i === 0 && !isDone(h, k)) continue; // azi încă nu contează ca ratat
      sched++; if (isDone(h, k)) ok++;
    }
    return {
      streak: streak(h, today),
      best: bestStreak(h, today),
      total: h.done.length,
      rate30: sched ? Math.round((ok / sched) * 100) : 0
    };
  }

  function pending(u, today) {
    return {
      habits: u.habits.filter(h => isScheduled(h, today) && !isDone(h, today)),
      tasks: u.tasks.filter(t => !t.done && t.date <= today)
    };
  }

  /* ---------- modificări ---------- */
  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function err(code) { const e = new Error(code); e.code = code; e.userError = true; return e; }
  function clean(s, max) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max); }
  function cleanDays(d) {
    if (!Array.isArray(d)) return [0, 1, 2, 3, 4, 5, 6];
    const out = [...new Set(d.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort();
    return out.length ? out : [0, 1, 2, 3, 4, 5, 6];
  }
  function pickColor(c, i) { return COLORS.includes(c) ? c : COLORS[i % COLORS.length]; }
  function freshId(u, id) {
    const taken = x => u.habits.some(h => h.id === x) || u.tasks.some(t => t.id === x);
    return (typeof id === 'string' && ID_RE.test(id) && !taken(id)) ? id : uid();
  }
  function findHabit(u, id) { const h = u.habits.find(x => x.id === id); if (!h) throw err('e_notfound'); return h; }
  function findTask(u, id) { const t = u.tasks.find(x => x.id === id); if (!t) throw err('e_notfound'); return t; }

  function newUser(id, tz) {
    return {
      id, chatId: null, name: '', tz: validTz(tz) ? tz : 'Europe/Chisinau', tzAuto: true,
      reminderTime: '21:00', remindersOn: true, lastReminded: null, lang: 'ro',
      morningOn: true, morningTime: '08:00', lastMorning: null, weeklyOn: true, lastWeekly: null,
      habits: [], tasks: [], createdAt: Date.now()
    };
  }

  function apply(u, a, today) {
    if (!a || typeof a !== 'object') throw err('e_invalid');
    switch (a.type) {
      case 'habit.add': {
        const title = clean(a.title, 60);
        if (!title) throw err('e_title');
        if (u.habits.length >= 60) throw err('e_limit');
        u.habits.push({
          id: freshId(u, a.id), title, emoji: clean(a.emoji, 8) || '✨',
          color: pickColor(a.color, u.habits.length), days: cleanDays(a.days),
          createdAt: today, done: []
        });
        return;
      }
      case 'habit.update': {
        const h = findHabit(u, a.id);
        if (a.title !== undefined) { const t = clean(a.title, 60); if (t) h.title = t; }
        if (a.emoji !== undefined) h.emoji = clean(a.emoji, 8) || h.emoji;
        if (a.color !== undefined) h.color = pickColor(a.color, 0);
        if (a.days !== undefined) h.days = cleanDays(a.days);
        return;
      }
      case 'habit.delete':
        u.habits = u.habits.filter(h => h.id !== a.id);
        return;
      case 'habit.toggle': {
        const h = findHabit(u, a.id);
        const d = isKey(a.date) ? a.date : today;
        if (d > today) throw err('e_future');
        const i = h.done.indexOf(d);
        const want = a.value === undefined ? i < 0 : !!a.value;
        if (want && i < 0) { h.done.push(d); h.done.sort(); if (d < h.createdAt) h.createdAt = d; }
        if (!want && i >= 0) h.done.splice(i, 1);
        return;
      }
      case 'task.add': {
        const title = clean(a.title, 140);
        if (!title) throw err('e_title');
        if (u.tasks.length >= 1000) throw err('e_limit');
        const date = isKey(a.date) && a.date >= today ? a.date : today;
        const time = TIME_RE.test(a.time || '') ? a.time : null;
        const task = { id: freshId(u, a.id), title, date, time, done: false, doneDate: null };
        const from = clean(a.from, 40), note = String(a.note == null ? '' : a.note).trim().slice(0, 600);
        if (from) task.from = from;
        if (note) task.note = note;
        if (a.urgent) task.urgent = true;
        if (isKey(a.due)) task.due = a.due;
        u.tasks.push(task);
        return;
      }
      case 'task.update': {
        const t = findTask(u, a.id);
        if (a.title !== undefined) { const s = clean(a.title, 140); if (s) t.title = s; }
        if (isKey(a.date)) { t.date = a.date; t.notified = null; }
        if (a.time !== undefined) {
          t.notified = null;
          if (a.time === null || a.time === '') t.time = null;
          else if (TIME_RE.test(a.time)) t.time = a.time;
          else throw err('e_time');
        }
        if (a.urgent !== undefined) { if (a.urgent) t.urgent = true; else delete t.urgent; }
        if (a.due !== undefined) { if (isKey(a.due)) t.due = a.due; else delete t.due; }
        return;
      }
      case 'restore': {
        const r = cleanBackup(a.data);
        if (!r) throw err('e_invalid');
        Object.assign(u, r);
        u.lastReminded = null; u.lastMorning = null;
        return;
      }
      case 'task.toggle': {
        const t = findTask(u, a.id);
        const want = a.value === undefined ? !t.done : !!a.value;
        t.done = want;
        t.doneDate = want ? today : null;
        return;
      }
      case 'task.delete':
        u.tasks = u.tasks.filter(t => t.id !== a.id);
        return;
      case 'settings': {
        if (a.reminderTime !== undefined) {
          if (!TIME_RE.test(a.reminderTime)) throw err('e_time');
          if (a.reminderTime !== u.reminderTime) u.lastReminded = null;
          u.reminderTime = a.reminderTime;
        }
        if (a.remindersOn !== undefined) u.remindersOn = !!a.remindersOn;
        if (a.lang !== undefined && ['ro', 'ru', 'en'].includes(a.lang)) u.lang = a.lang;
        if (a.morningOn !== undefined) u.morningOn = !!a.morningOn;
        if (a.weeklyOn !== undefined) u.weeklyOn = !!a.weeklyOn;
        if (a.morningTime !== undefined) {
          if (!TIME_RE.test(a.morningTime)) throw err('e_time');
          if (a.morningTime !== u.morningTime) u.lastMorning = null;
          u.morningTime = a.morningTime;
        }
        return;
      }
      default:
        throw err('e_invalid');
    }
  }

  // Șterge sarcinile finalizate mai vechi de 90 de zile.
  function prune(u, today) {
    const limit = addDays(today, -90);
    u.tasks = u.tasks.filter(t => !t.done || !t.doneDate || t.doneDate >= limit);
  }


  /* ---------- fus orar → UTC (pentru calendar) ---------- */
  function zonedToUtc(key, time, tz) {
    const [y, mo, d] = key.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    const wall = Date.UTC(y, mo - 1, d, hh, mm);
    let guess = wall;
    for (let i = 0; i < 3; i++) {
      const p = parts(tz, new Date(guess));
      const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
      const offset = asUtc - Math.floor(guess / 60000) * 60000;
      guess = wall - offset;
    }
    return new Date(guess);
  }

  /* ---------- parser text (RO / RU / EN) — fără internet ---------- */
  const B = '(^|[\\s,.;:!?«»"„”()-])';
  const E = '(?=$|[\\s,.;:!?«»"„”()-])';
  const rx = (alt, flags) => new RegExp(B + '(' + alt + ')' + E, flags || 'iu');
  const WEEKDAYS = [
    // 0 duminică ... 6 sâmbătă
    'duminic[aă]|воскресенье|sunday',
    'luni|понедельник|monday',
    'mar[tț]i|вторник|tuesday',
    'miercuri|сред[аеу]|wednesday',
    'joi|четверг|thursday',
    'vineri|пятниц[аеу]|friday',
    's[aâ]mb[aă]t[aă]|суббот[аеу]|saturday'
  ];
  function parseText(input, today) {
    let s = ' ' + String(input || '').replace(/\s+/g, ' ').trim() + ' ';
    let date = null, time = null, type = 'task', days = null;
    const cut = (re, fn) => { const m = s.match(re); if (m) { if (fn(m) !== false) s = s.replace(m[0], m[1] || ' '); return true; } return false; };

    // recurent → obicei
    cut(rx('[iî]n fiecare zi|zilnic|every ?day|daily|each day|каждый день|ежедневно'), () => { type = 'habit'; days = [0, 1, 2, 3, 4, 5, 6]; });
    if (type === 'task') cut(rx('[iî]n zilele lucr[aă]toare|every weekday|on weekdays|по будням'), () => { type = 'habit'; days = [1, 2, 3, 4, 5]; });

    // urgent
    let urgent = false, due = null;
    cut(rx('urgent[aă]?|urgen[tț]|срочно|срочная|срочный|asap|urgently'), () => { urgent = true; });

    // date explicite: 12.12.2026, 12/12, 12-12-26
    const DATE = '(\\d{1,2})[./-](\\d{1,2})(?:[./-](\\d{2,4}))?';
    const dmy = (d, m, y) => {
      d = +d; m = +m;
      let yy = y ? +y : +today.slice(0, 4);
      if (y && y.length === 2) yy += 2000;
      if (m < 1 || m > 12 || d < 1 || d > 31) return null;
      let k = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!isKey(k) || new Date(k + 'T00:00:00Z').getUTCDate() !== d) return null;
      if (!y && k < today) k = `${yy + 1}${k.slice(4)}`;
      return k;
    };
    // termen limită: „până pe 12.12.2026”, „до 12.12”, „by 12/12”
    cut(new RegExp(B + '(?:p[aâ]n[aă](?:\\s+(?:pe|la|[iî]n))?|termen(?:\\s+limit[aă])?(?:\\s+(?:pe|la))?|deadline|до|к|by|until|before|due)\\s+(?:data\\s+de\\s+|the\\s+)?' + DATE + E, 'iu'),
      m => { const k = dmy(m[2], m[3], m[4]); if (!k) return false; due = k; });
    cut(new RegExp(B + '(?:(?:pe|on|la|[iî]n|на)\\s+)?(?:data\\s+de\\s+)?' + DATE + E, 'iu'),
      m => { const k = dmy(m[2], m[3], m[4]); if (!k) return false; date = k; });

    // ora
    const ampm = (h, ap) => {
      ap = (ap || '').toLowerCase().replace(/\./g, '');
      const pm = /^(pm|вечера|дня|seara|in the evening)$/.test(ap), am = /^(am|утра|ночи|diminea[tț]a|in the morning)$/.test(ap);
      if (pm && h < 12) h += 12; if (am && h === 12) h = 0; return h;
    };
    const setT = (h, m) => { if (h >= 0 && h <= 23 && m >= 0 && m <= 59) { time = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); return true; } return false; };
    cut(new RegExp(B + '(?:la\\s+ora|pe\\s+la|la|ora|в|во|к|at|@|by)\\s*(\\d{1,2})(?:[:.h](\\d{2}))?\\s*(?:часов|часа|час|ч)?\\s*(a\\.?m\\.?|p\\.?m\\.?|утра|вечера|дня|ночи|seara|diminea[tț]a|in the evening|in the morning)?' + E, 'iu'),
      m => setT(ampm(+m[2], m[4]), +(m[3] || 0)) ? undefined : false) ||
    cut(new RegExp(B + '(\\d{1,2}):(\\d{2})\\s*(a\\.?m\\.?|p\\.?m\\.?)?' + E, 'iu'),
      m => setT(ampm(+m[2], m[4]), +m[3]) ? undefined : false) ||
    cut(new RegExp(B + '(\\d{1,2})\\s*(a\\.?m\\.?|p\\.?m\\.?)' + E, 'iu'),
      m => setT(ampm(+m[2], m[3]), 0) ? undefined : false);
    if (!time) {
      cut(rx('diminea[tț]a|in the morning|утром'), () => { time = '09:00'; });
      cut(rx('la pr[aâ]nz|at noon|в обед'), () => { time = '13:00'; });
      cut(rx('seara|desear[aă]|disear[aă]|in the evening|tonight|вечером'), () => { time = '20:00'; if (!date) date = today; });
    }

    // data
    cut(rx('poim[aâ]ine|day after tomorrow|послезавтра'), () => { date = addDays(today, 2); }) ||
    cut(rx('m[aâ]ine|tomorrow|завтра'), () => { date = addDays(today, 1); }) ||
    cut(rx('azi|ast[aă]zi|today|сегодня'), () => { date = today; });
    if (!date) {
      WEEKDAYS.some((alt, wd) => cut(new RegExp(B + '(?:(?:[iî]n|pe|on|this|next|в|во)\\s+)?(' + alt + ')' + E, 'iu'), () => {
        let k = today;
        for (let i = 0; i < 7; i++) { if (weekday(k) === wd) break; k = addDays(k, 1); }
        date = k;
      }));
    }

    // curăță titlul
    let title = s
      .replace(rx('aminte[sș]te-mi s[aă]|aminteste-mi sa|trebuie s[aă]|s[aă] nu uit s[aă]|remind me to|i need to|need to|напомни(?:\\s+мне)?|мне нужно|нужно|надо'), '$1')
      .replace(/\s+(la|pe|în|in|on|at|в|во|на)\s*$/iu, ' ')
      .replace(/^\s*(s[aă]|to)\s+/iu, ' ')
      .replace(/\s+/g, ' ').replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, '').trim();
    if (!title) title = String(input || '').trim();
    title = title.charAt(0).toUpperCase() + title.slice(1);
    const isTask = type === 'task';
    return { type, title: title.slice(0, 140), date: isTask ? (date || today) : null, time: isTask ? time : null, days, urgent: isTask && urgent, due: isTask ? due : null };
  }

  /* ---------- backup ---------- */
  const SETTINGS_KEYS = ['lang', 'reminderTime', 'remindersOn', 'morningOn', 'morningTime', 'weeklyOn'];
  function makeBackup(u) {
    const data = { habits: u.habits, tasks: u.tasks };
    for (const k of SETTINGS_KEYS) if (u[k] !== undefined) data[k] = u[k];
    return { app: 'ritm', v: 1, exported: new Date().toISOString(), data };
  }
  // validează un backup (obiect sau text); întoarce câmpurile de copiat în user sau null
  function cleanBackup(input) {
    let o = input;
    if (typeof o === 'string') { try { o = JSON.parse(o); } catch (e) { return null; } }
    if (o && o.data && typeof o.data === 'object') o = o.data;
    if (!o || !Array.isArray(o.habits) || !Array.isArray(o.tasks)) return null;
    const ids = new Set();
    const okId = id => { const v = typeof id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(id) && !ids.has(id) ? id : uid(); ids.add(v); return v; };
    const habits = o.habits.slice(0, 60).filter(h => h && clean(h.title, 60)).map((h, i) => ({
      id: okId(h.id), title: clean(h.title, 60), emoji: clean(h.emoji, 8) || '✨', color: pickColor(h.color, i),
      days: cleanDays(h.days), createdAt: isKey(h.createdAt) ? h.createdAt : '2000-01-01',
      done: Array.isArray(h.done) ? [...new Set(h.done.filter(isKey))].sort() : []
    }));
    const tasks = o.tasks.slice(0, 1000).filter(t => t && clean(t.title, 140) && isKey(t.date)).map(t => {
      const x = { id: okId(t.id), title: clean(t.title, 140), date: t.date, time: TIME_RE.test(t.time || '') ? t.time : null, done: !!t.done, doneDate: t.done && isKey(t.doneDate) ? t.doneDate : null };
      if (t.from) x.from = clean(t.from, 40);
      if (t.note) x.note = String(t.note).slice(0, 600);
      if (t.urgent) x.urgent = true;
      if (isKey(t.due)) x.due = t.due;
      return x;
    });
    const out = { habits, tasks };
    if (['ro', 'ru', 'en'].includes(o.lang)) out.lang = o.lang;
    for (const k of ['reminderTime', 'morningTime']) if (TIME_RE.test(o[k] || '')) out[k] = o[k];
    for (const k of ['remindersOn', 'morningOn', 'weeklyOn']) if (typeof o[k] === 'boolean') out[k] = o[k];
    return out;
  }

  /* ---------- statistici ---------- */
  // obiceiuri programate / bifate într-o zi
  function habitDay(u, k) {
    let sched = 0, done = 0;
    for (const h of u.habits) if (isScheduled(h, k)) { sched++; if (isDone(h, k)) done++; }
    return { sched, done };
  }
  function tasksDoneOn(u, k) { let n = 0; for (const t of u.tasks) if (t.done && t.doneDate === k) n++; return n; }
  // statistici pe interval [from, to]; ziua de azi contează doar ce e deja bifat
  function rangeStats(u, from, to, today) {
    const end = to < today ? to : today;
    const per = new Map(u.habits.map(h => [h.id, { id: h.id, sched: 0, done: 0 }]));
    let sched = 0, done = 0, perfect = 0, tasks = 0, days = 0;
    for (let k = from, i = 0; k <= end && i < 400; k = addDays(k, 1), i++) {
      days++;
      let ds = 0, dd = 0;
      for (const h of u.habits) {
        if (!isScheduled(h, k)) continue;
        const ok = isDone(h, k);
        if (k === today && !ok) continue;
        ds++; if (ok) dd++;
        const p = per.get(h.id); p.sched++; if (ok) p.done++;
      }
      sched += ds; done += dd;
      if (ds > 0 && dd === ds && (k !== today || habitDay(u, k).done === habitDay(u, k).sched)) perfect++;
      tasks += tasksDoneOn(u, k);
    }
    const perHabit = [...per.values()].filter(p => p.sched > 0).map(p => Object.assign(p, { rate: Math.round(p.done / p.sched * 100) }));
    return { sched, done, rate: sched ? Math.round(done / sched * 100) : null, perfect, tasks, days, perHabit };
  }
  function weekStart(key) { return addDays(key, -((weekday(key) + 6) % 7)); }
  // consecvență pe zile ale săptămânii (ultimele N săptămâni) → [{wd, rate, sched}]
  function weekdayRates(u, today, weeks) {
    const acc = [0, 1, 2, 3, 4, 5, 6].map(wd => ({ wd, sched: 0, done: 0 }));
    for (let i = 1; i <= (weeks || 12) * 7; i++) {
      const k = addDays(today, -i);
      const d = habitDay(u, k);
      acc[weekday(k)].sched += d.sched; acc[weekday(k)].done += d.done;
    }
    return acc.map(a => ({ wd: a.wd, sched: a.sched, rate: a.sched ? Math.round(a.done / a.sched * 100) : null }));
  }

  /* ---------- potrivire text ↔ sarcini (pentru „am spălat vesela”) ---------- */
  function normWords(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length >= 3);
  }
  const STOP = new Set(['am', 'sa', 'si', 'cu', 'pentru', 'the', 'and', 'for', 'with', 'это', 'для', 'мне', 'уже', 'tot', 'deja', 'already', 'just', 'azi', 'today', 'сегодня', 'gata', 'done', 'готово', 'facut', 'terminat', 'сделал', 'сделала', 'did', 'finished']);
  function matchItems(text, items) {
    const words = normWords(text).filter(w => !STOP.has(w));
    if (!words.length) return [];
    const stems = new Set(words.map(w => w.slice(0, 4)));
    const out = [];
    for (const it of items) {
      const tw = normWords(it.title).filter(w => !STOP.has(w));
      if (!tw.length) continue;
      const hit = tw.filter(w => stems.has(w.slice(0, 4))).length;
      const score = hit / tw.length;
      if (hit && score >= 0.5) out.push({ item: it, score });
    }
    out.sort((a, b) => b.score - a.score);
    if (!out.length) return [];
    return out.filter(o => o.score === out[0].score).map(o => o.item);
  }
  // detectează fraze de tip „am făcut X” (fără AI)
  function looksDone(text) {
    const s = ' ' + String(text || '').toLowerCase().trim() + ' ';
    if (/(^|\s)(gata|am terminat|am f[aă]cut|done|finished|completed|did|готово|сделал[аи]?|выполнил[аи]?|закончил[аи]?)(?=\s|[,.!])/u.test(s)) return true;
    if (/^\s*(am|am mai|deja am)\s+\S+(at|it|ut|ât|ăt|as|is|ăs|ut)\b/iu.test(s)) return true;          // am spălat, am citit, am făcut
    if (/^\s*(я\s+)?(уже\s+)?\S+(ал|ял|ил|ыл|ела|ала|яла|ила|ыла)(\s|$)/iu.test(s)) return true;          // помыл, купила
    if (/^\s*i\s+(have\s+|already\s+|just\s+)*\S+ed\b/iu.test(s)) return true;                           // i washed
    return false;
  }

  return {
    COLORS, TIME_RE, todayKey, localTime, isKey, validTz, addDays, weekday, toMin,
    isScheduled, isDone, streak, bestStreak, stats, pending, apply, prune, newUser, uid, parseText, zonedToUtc,
    makeBackup, cleanBackup, habitDay, tasksDoneOn, rangeStats, weekStart, weekdayRates, matchItems, looksDone
  };
});
