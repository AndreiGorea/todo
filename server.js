'use strict';
/*
 * Ritm — server: Mini App (fișiere statice) + API + bot Telegram + memento-uri
 * + mesaje vocale (Groq Whisper, gratuit) + export în calendar (.ics / Google Calendar).
 * Fără dependențe externe. Necesită Node.js 18+.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Core = require('./public/core.js');
const I = require('./public/i18n.js');

/* ---------- configurare ---------- */
// Cheile se citesc din token.txt (sau .env). Variabilele de mediu setate pe server au prioritate.
if (process.env.TOKEN_FILE) loadKeyFile(process.env.TOKEN_FILE);   // cale personalizată către fișierul cu chei
loadKeyFile(path.join(__dirname, 'token.txt'));
loadKeyFile('/etc/secrets/token.txt');                                  // „Secret Files” pe unele hosturi
loadKeyFile(path.join(__dirname, '.env'));

const BOT_TOKEN = (process.env.BOT_TOKEN || '').trim();
if (!BOT_TOKEN) {
  console.error('❌ Lipsește BOT_TOKEN. Pune-l în token.txt (local) sau ca variabilă BOT_TOKEN în setările serverului (vezi README).');
  process.exit(1);
}
const PORT = Number(process.env.PORT) || 3000;
const WEBAPP_URL = (
  process.env.WEBAPP_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : '') ||
  (process.env.KOYEB_PUBLIC_DOMAIN ? 'https://' + process.env.KOYEB_PUBLIC_DOMAIN : '')
).replace(/\/+$/, '');
const DEFAULT_TZ = Core.validTz(process.env.DEFAULT_TZ) ? process.env.DEFAULT_TZ : 'Europe/Chisinau';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const ALLOWED = (process.env.ALLOWED_USERS || '').split(',').map(s => s.trim()).filter(Boolean);
const GROQ_KEY = (process.env.GROQ_API_KEY || '').trim();
const STT_MODEL = process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo';
const LLM_MODEL = process.env.GROQ_LLM_MODEL || 'llama-3.3-70b-versatile';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function loadKeyFile(file) {
  if (!fs.existsSync(file)) return;
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  let loaded = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    let key, val;
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/i);
    if (m) { key = m[1].toUpperCase(); val = m[2]; }
    else if (/^\d+:[\w-]{20,}$/.test(line)) { key = 'BOT_TOKEN'; val = line; } // doar tokenul botului, fără „BOT_TOKEN=”
    else continue;
    val = val.trim().replace(/^["']|["']$/g, '');
    if (!val || /PUNE_AICI|^xxx/i.test(val)) continue; // valori goale / exemple
    if (!process.env[key]) { process.env[key] = val; loaded++; }
  }
  if (loaded) console.log(`🔑 Am citit ${loaded} ${loaded === 1 ? 'cheie' : 'chei'} din ${path.basename(file)}`);
}

/* ---------- bază de date (fișier JSON) ---------- */
let db = { users: {} };
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  if (!db.users) db.users = {};
} catch (e) {
  console.error('⚠️  Nu am putut citi baza de date:', e.message);
}
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 250); }
function flush() {
  clearTimeout(saveTimer);
  try {
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) { console.error('⚠️  Salvare eșuată:', e.message); }
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { flush(); process.exit(0); });

function isAllowed(id) { return !ALLOWED.length || ALLOWED.includes(String(id)); }
function getUser(id, from) {
  const key = String(id);
  let u = db.users[key];
  if (!u) {
    u = db.users[key] = Core.newUser(id, DEFAULT_TZ);
    u.chatId = id;
    u.lang = I.detect(from && from.language_code);
    save();
  }
  if (!u.lang) u.lang = I.detect(from && from.language_code);
  if (!u.drafts) u.drafts = {};
  if (from && from.first_name && u.name !== from.first_name) { u.name = from.first_name; save(); }
  return u;
}
function publicState(u) {
  return {
    name: u.name, tz: u.tz, lang: u.lang, reminderTime: u.reminderTime, remindersOn: u.remindersOn,
    morningOn: u.morningOn !== false, morningTime: u.morningTime || '08:00', weeklyOn: u.weeklyOn !== false,
    habits: u.habits, tasks: u.tasks, today: Core.todayKey(u.tz), voice: !!GROQ_KEY
  };
}
const T = (u, key, vars) => I.t(u.lang, key, vars);

/* ---------- autentificare Mini App (initData) ---------- */
const WEBAPP_SECRET = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
const LINK_SECRET = crypto.createHash('sha256').update('ritm-links:' + BOT_TOKEN).digest();
function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
  const calc = crypto.createHmac('sha256', WEBAPP_SECRET).update(dcs).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  const authDate = Number(p.get('auth_date'));
  if (!authDate || Date.now() / 1000 - authDate > 7 * 86400) return null;
  try { return JSON.parse(p.get('user')); } catch (e) { return null; }
}

/* ---------- calendar (.ics + Google Calendar) ---------- */
const pad = n => String(n).padStart(2, '0');
const b64u = buf => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function icsFold(line) {
  const out = []; let cur = '', bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > 73) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}
function utcStamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
function buildIcs(ev) {
  // ev: { id, title, date, time, tz }
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ritm//Telegram//RO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${ev.id}@ritm`, `DTSTAMP:${utcStamp(new Date())}`
  ];
  if (ev.time) {
    const start = Core.zonedToUtc(ev.date, ev.time, ev.tz);
    const end = new Date(start.getTime() + 30 * 60000);
    L.push(`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`);
  } else {
    L.push(`DTSTART;VALUE=DATE:${ev.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${Core.addDays(ev.date, 1).replace(/-/g, '')}`);
  }
  L.push(`SUMMARY:${icsEscape(ev.title)}`, 'DESCRIPTION:Ritm',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(ev.title)}`,
    ev.time ? 'TRIGGER:-PT10M' : 'TRIGGER:PT9H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
function googleLink(ev) {
  const d = ev.date.replace(/-/g, '');
  let dates;
  if (ev.time) {
    const [h, m] = ev.time.split(':').map(Number);
    let endMin = h * 60 + m + 30, endDate = ev.date;
    if (endMin >= 1440) { endMin -= 1440; endDate = Core.addDays(ev.date, 1); }
    dates = `${d}T${pad(h)}${pad(m)}00/${endDate.replace(/-/g, '')}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;
  } else {
    dates = `${d}/${Core.addDays(ev.date, 1).replace(/-/g, '')}`;
  }
  return 'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({ action: 'TEMPLATE', text: ev.title, dates, ctz: ev.tz, details: 'Ritm' }).toString();
}
function eventFor(u, task) { return { id: task.id, title: task.title, date: task.date, time: task.time || null, tz: u.tz }; }
function icsLink(base, ev) {
  const payload = b64u(JSON.stringify({ i: ev.id, t: ev.title, d: ev.date, h: ev.time, z: ev.tz }));
  const sig = b64u(crypto.createHmac('sha256', LINK_SECRET).update(payload).digest()).slice(0, 22);
  return `${base}/cal/${payload}.${sig}.ics`;
}
function readIcsToken(tok) {
  const m = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{22})\.ics$/.exec(tok);
  if (!m) return null;
  const sig = b64u(crypto.createHmac('sha256', LINK_SECRET).update(m[1]).digest()).slice(0, 22);
  if (sig !== m[2]) return null;
  try {
    const o = JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!Core.isKey(o.d) || typeof o.t !== 'string') return null;
    return { id: String(o.i || 'x'), title: o.t, date: o.d, time: Core.TIME_RE.test(o.h || '') ? o.h : null, tz: Core.validTz(o.z) ? o.z : DEFAULT_TZ };
  } catch (e) { return null; }
}
function fileName(title) { return (title.replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 40) || 'event') + '.ics'; }

/* ---------- voce: Groq (Whisper + LLM), gratuit ---------- */
async function transcribe(buf, mime) {
  if (!GROQ_KEY) { const e = new Error('no_key'); e.code = 'no_key'; throw e; }
  mime = String(mime || 'audio/ogg').split(';')[0];
  const ext = /ogg|opus/.test(mime) ? 'ogg' : /mp4|m4a|aac/.test(mime) ? 'm4a' : /mpeg|mp3/.test(mime) ? 'mp3' : /wav/.test(mime) ? 'wav' : 'webm';
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: mime }), 'voice.' + ext);
  fd.append('model', STT_MODEL);
  fd.append('response_format', 'json');
  fd.append('temperature', '0');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST', headers: { authorization: 'Bearer ' + GROQ_KEY }, body: fd
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Groq STT ${r.status}: ${(j.error && j.error.message) || ''}`);
  return String(j.text || '').trim();
}

async function llmParse(text, today, tz, opts) {
  opts = opts || {};
  const wd = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(today + 'T00:00:00Z'));
  const cands = (opts.candidates || []).map(c => `${c.id} | ${c.title}`).join('\n');
  const intro = opts.forwarded
    ? `The user forwarded a message that ${opts.from ? '"' + opts.from + '"' : 'someone'} sent them. Turn it into ONE to-do item describing what the USER has to do (e.g. "Send the report to Ion"). Write the title in the language of the user interface: ${opts.lang || 'ro'}.`
    : 'You turn a short voice note (Romanian, Russian or English) into one to-do item.';
  const completion = cands
    ? `\nThe user may instead be saying they ALREADY DID something (e.g. "am spălat vesela", "я помыл посуду", "I washed the dishes", "gata cu factura"). Open items (id | title):\n${cands}\nIf so, reply {"intent":"complete","ids":[matching ids]} using only ids from the list. Otherwise use "intent":"add".`
    : '';
  const system =
`${intro} Today is ${today} (${wd}), timezone ${tz}.${completion}
Reply with ONLY a JSON object: {"intent":"add"|"complete","ids":string[]|null,"type":"task"|"habit","title":string,"emoji":string,"date":"YYYY-MM-DD"|null,"time":"HH:MM"|null,"days":number[]|null}
Rules:
- "habit" only if the user clearly says it repeats (every day, daily, every Monday, în fiecare zi, zilnic, каждый день, ежедневно). Otherwise "task".
- title: short phrase in the SAME language the user spoke, first letter capitalized, WITHOUT date/time words and without filler like "remind me to", "trebuie să", "amintește-mi", "напомни".
- date: resolve relative words (azi/today/сегодня, mâine/tomorrow/завтра, poimâine/послезавтра, weekday names = next occurrence, today included). null if not mentioned.
- time: 24-hour HH:MM. "seara", "вечера", "pm", "in the evening" mean PM. null if not mentioned.
- days (only for habit): 0=Sunday … 6=Saturday. Every day = [0,1,2,3,4,5,6].
- emoji: one fitting emoji.`;
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + GROQ_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: LLM_MODEL, temperature: 0, max_tokens: 200,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: text }]
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Groq LLM ${r.status}: ${(j.error && j.error.message) || ''}`);
  return JSON.parse(j.choices[0].message.content);
}

// lucruri nebifate azi (pentru „am făcut X”)
function openItems(u) {
  const today = Core.todayKey(u.tz);
  return u.tasks.filter(t => !t.done && t.date <= today).map(t => ({ kind: 'task', id: t.id, title: t.title, emoji: '' }))
    .concat(u.habits.filter(h => Core.isScheduled(h, today) && !Core.isDone(h, today)).map(h => ({ kind: 'habit', id: h.id, title: h.title, emoji: h.emoji })));
}
// Text → { intent: 'complete', matches } sau { intent: 'add', draft }
async function interpret(text, u, useAi, opts) {
  opts = opts || {};
  const today = Core.todayKey(u.tz);
  const cands = opts.forwarded ? [] : openItems(u);
  let ai = null;
  if (useAi && GROQ_KEY) {
    try { ai = await llmParse(text, today, u.tz, Object.assign({ candidates: cands, lang: u.lang }, opts)); }
    catch (e) { console.error('LLM:', e.message); }
  }
  if (cands.length) {
    let matches = [];
    if (ai && ai.intent === 'complete' && Array.isArray(ai.ids)) matches = cands.filter(c => ai.ids.includes(c.id));
    else if (!ai && Core.looksDone(text)) matches = Core.matchItems(text, cands);
    if (matches.length) return { intent: 'complete', matches };
  }
  return { intent: 'add', draft: await understand(text, u, false, ai) };
}
// marchează ca făcute; întoarce rândurile pentru mesaj
function completeItems(u, matches) {
  const today = Core.todayKey(u.tz);
  for (const m of matches) {
    if (m.kind === 'habit') Core.apply(u, { type: 'habit.toggle', id: m.id, date: today, value: true }, today);
    else Core.apply(u, { type: 'task.toggle', id: m.id, value: true }, today);
  }
  save();
  return matches.map(m => {
    const h = m.kind === 'habit' && u.habits.find(x => x.id === m.id);
    return `• ${m.emoji ? esc(m.emoji) + ' ' : ''}${esc(m.title)}${h ? '  ' + T(u, 'b_streak_short', { n: Core.streak(h, today) }) : ''}`;
  });
}
function undoKeyboard(u, matches) {
  return matches.slice(0, 6).map(m => [{ text: `${T(u, 'b_undo')}${matches.length > 1 ? ': ' + m.title : ''}`.slice(0, 60), callback_data: `u:${m.kind === 'habit' ? 'h' : 't'}:${m.id}` }]);
}

// Text → propunere {type, title, emoji, date, time, days}. Folosește AI dacă există cheie, altfel parserul local.
async function understand(text, u, useAi, preAi) {
  const today = Core.todayKey(u.tz);
  const local = Core.parseText(text, today);
  let ai = preAi || null;
  if (!ai && useAi && GROQ_KEY) {
    try { ai = await llmParse(text, today, u.tz); } catch (e) { console.error('LLM:', e.message); }
  }
  const d = Object.assign({}, local);
  if (ai && typeof ai === 'object') {
    if (ai.type === 'habit' || ai.type === 'task') d.type = ai.type;
    if (typeof ai.title === 'string' && ai.title.trim()) d.title = ai.title.trim().slice(0, 140);
    if (typeof ai.emoji === 'string') d.emoji = ai.emoji.trim().slice(0, 8);
    // AI are prioritate; parserul local rămâne doar când AI n-a găsit nimic dar textul conține explicit ziua/ora
    if (Core.isKey(ai.date)) d.date = ai.date;
    else if (local.date === today) d.date = null;
    if (Core.TIME_RE.test(ai.time || '')) d.time = ai.time;
    if (Array.isArray(ai.days) && ai.days.length) d.days = ai.days.map(Number).filter(n => n >= 0 && n <= 6);
  }
  if (d.type === 'task') {
    if (!d.date || d.date < today) d.date = today;
    d.days = null;
  } else {
    d.date = null; d.time = null;
    if (!Array.isArray(d.days) || !d.days.length) d.days = [0, 1, 2, 3, 4, 5, 6];
  }
  d.emoji = d.emoji || (d.type === 'habit' ? '✨' : '');
  d.text = text;
  return d;
}

/* ---------- server HTTP ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8'
};
function send(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
async function readJson(req) { const b = await readBody(req, 100000); return JSON.parse(b.toString('utf8') || '{}'); }
function serveStatic(res, pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch (e) { p = '/'; }
  if (p === '/' || p === '') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(buf);
  });
}
function baseUrl(req) {
  if (WEBAPP_URL) return WEBAPP_URL;
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0];
  return `${proto}://${req.headers.host}`;
}

async function handleApi(req, res, url) {
  const tgUser = verifyInitData(req.headers['x-init-data']);
  if (!tgUser) return send(res, 401, { error: I.t('ro', 'e_auth'), code: 'e_auth' });
  if (!isAllowed(tgUser.id)) return send(res, 403, { error: I.t('ro', 'e_private'), code: 'e_private' });
  const u = getUser(tgUser.id, tgUser);
  const fail = (code, status) => send(res, status || 400, { error: T(u, code), code });

  if (req.method === 'GET' && url.pathname === '/api/state') {
    const tz = req.headers['x-timezone'];
    if (u.tzAuto !== false && tz && tz !== u.tz && Core.validTz(tz)) { u.tz = tz; save(); }
    Core.prune(u, Core.todayKey(u.tz));
    return send(res, 200, publicState(u));
  }
  if (req.method === 'POST' && url.pathname === '/api/action') {
    let body;
    try { body = await readJson(req); } catch (e) { return fail('e_invalid'); }
    try { Core.apply(u, body, Core.todayKey(u.tz)); }
    catch (e) { return fail(e.userError ? e.code : 'e_invalid'); }
    save();
    return send(res, 200, publicState(u));
  }
  if (req.method === 'POST' && url.pathname === '/api/voice') {
    if (!GROQ_KEY) return send(res, 400, { error: T(u, 'voice_no_key'), code: 'voice_no_key' });
    let buf;
    try { buf = await readBody(req, 12 * 1024 * 1024); } catch (e) { return fail('e_invalid', 413); }
    if (buf.length < 800) return send(res, 400, { error: T(u, 'voice_empty'), code: 'voice_empty' });
    try {
      const text = await transcribe(buf, req.headers['content-type']);
      if (!text) return send(res, 400, { error: T(u, 'voice_empty'), code: 'voice_empty' });
      const r = await interpret(text, u, true);
      if (r.intent === 'complete') {
        completeItems(u, r.matches);
        return send(res, 200, { text, intent: 'complete', matches: r.matches, state: publicState(u) });
      }
      return send(res, 200, { text, intent: 'add', draft: r.draft });
    } catch (e) {
      console.error('voice:', e.message);
      return send(res, 502, { error: T(u, 'b_voice_fail').replace(/<[^>]+>/g, ''), code: 'voice_fail' });
    }
  }
  if (req.method === 'POST' && (url.pathname === '/api/calendar' || url.pathname === '/api/calendar/send')) {
    let body;
    try { body = await readJson(req); } catch (e) { return fail('e_invalid'); }
    const task = u.tasks.find(t => t.id === body.id);
    if (!task) return fail('e_notfound', 404);
    const ev = eventFor(u, task);
    if (url.pathname === '/api/calendar') return send(res, 200, { ics: icsLink(baseUrl(req), ev), google: googleLink(ev) });
    try { await sendIcs(u, u.chatId || u.id, ev); return send(res, 200, { ok: true }); }
    catch (e) { console.error('ics send:', e.message); return fail('e_invalid', 502); }
  }
  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type, x-init-data, x-timezone');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/health') return send(res, 200, { ok: true });
    if (url.pathname.startsWith('/cal/')) {
      const ev = readIcsToken(url.pathname.slice(5));
      if (!ev) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, {
        'content-type': 'text/calendar; charset=utf-8',
        'content-disposition': `inline; filename="ritm.ics"`,
        'cache-control': 'no-store'
      });
      return res.end(buildIcs(ev));
    }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return serveStatic(res, url.pathname);
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Server error' });
  }
});

/* ---------- bot Telegram ---------- */
async function tg(method, params) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params || {})
  });
  const j = await r.json();
  if (!j.ok) throw new Error(`${method}: ${j.description}`);
  return j.result;
}
async function tgForm(method, fields, file) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v != null) fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  fd.append(file.field, new Blob([file.data], { type: file.type }), file.name);
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, { method: 'POST', body: fd });
  const j = await r.json();
  if (!j.ok) throw new Error(`${method}: ${j.description}`);
  return j.result;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function openRow(u) { return WEBAPP_URL ? [{ text: T(u, 'b_open'), web_app: { url: WEBAPP_URL } }] : null; }
function dateLabel(u, key) {
  const today = Core.todayKey(u.tz);
  if (key === today) return T(u, 'today');
  if (key === Core.addDays(today, 1)) return T(u, 'tomorrow');
  return I.fmtDate(u.lang, key, { weekday: 'long', day: 'numeric', month: 'long' });
}
function whenLine(u, t) { return `📅 ${esc(dateLabel(u, t.date))}${t.time ? ' · ⏰ ' + t.time : ''}`; }
const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99');

async function sendIcs(u, chatId, ev) {
  return tgForm('sendDocument', {
    chat_id: chatId, caption: T(u, 'b_cal_caption'),
    reply_markup: { inline_keyboard: [[{ text: 'Google Calendar', url: googleLink(ev) }]] }
  }, { field: 'document', data: Buffer.from(buildIcs(ev), 'utf8'), type: 'text/calendar', name: fileName(ev.title) });
}

function dayMessage(u, kind) {
  const today = Core.todayKey(u.tz);
  const p = Core.pending(u, today);
  p.tasks.sort(byTime);
  const total = p.habits.length + p.tasks.length;
  const kb = [];
  if (!total) {
    const o = openRow(u); if (o) kb.push(o);
    return { text: kind === 'reminder' ? null : T(u, 'b_all_done'), keyboard: kb };
  }
  const L = [T(u, kind === 'reminder' ? 'b_evening' : 'b_left_today')];
  if (p.habits.length) {
    L.push('', `<b>${T(u, 'habits')}</b>`);
    for (const h of p.habits) {
      const s = Core.streak(h, today);
      L.push(`${esc(h.emoji)} ${esc(h.title)}${s > 0 ? ' — ' + T(u, 'b_keep', { n: s, days: I.days(u.lang, s) }) : ''}`);
    }
  }
  if (p.tasks.length) {
    L.push('', `<b>${T(u, 'tasks')}</b>`);
    for (const t of p.tasks) L.push(`▫️ ${t.time ? '<b>' + t.time + '</b> ' : ''}${esc(t.title)}${t.date < today ? ' <i>' + T(u, 'b_overdue') + '</i>' : ''}`);
  }
  L.push('', T(u, 'b_tap_hint'));
  for (const h of p.habits.slice(0, 12)) kb.push([{ text: `✓ ${h.emoji} ${h.title}`.slice(0, 60), callback_data: `h:${h.id}:${today}` }]);
  for (const t of p.tasks.slice(0, 12)) kb.push([{ text: `✓ ${t.title}`.slice(0, 60), callback_data: `t:${t.id}` }]);
  const o = openRow(u); if (o) kb.push(o);
  return { text: L.join('\n'), keyboard: kb };
}

function draftText(u, d) {
  const L = [T(u, 'b_confirm'), ''];
  if (d.from !== undefined) L.push(T(u, 'b_fwd_from', { n: esc(d.from || '?') }), `<i>„${esc(String(d.note || d.text || '').slice(0, 300))}”</i>`, '');
  else if (d.text) L.push(T(u, 'b_heard', { text: esc(d.text) }), '');
  if (d.type === 'habit') L.push(`${esc(d.emoji || '✨')} <b>${esc(d.title)}</b>`, `🔁 ${esc(I.daysLabel(u.lang, d.days))} · ${T(u, 'habit')}`);
  else L.push(`📝 <b>${esc(d.title)}</b>`, whenLine(u, d));
  return L.join('\n');
}
async function showDraft(u, chatId, messageId, d) {
  const now = Date.now();
  for (const [k, v] of Object.entries(u.drafts)) if (now - v.at > 86400000) delete u.drafts[k];
  const id = Core.uid().slice(0, 12);
  u.drafts[id] = Object.assign({}, d, { at: now });
  save();
  const params = {
    chat_id: chatId, parse_mode: 'HTML', text: draftText(u, d),
    reply_markup: { inline_keyboard: [[{ text: T(u, 'b_yes'), callback_data: `vy:${id}` }, { text: T(u, 'b_no'), callback_data: `vn:${id}` }]] }
  };
  if (messageId) return tg('editMessageText', Object.assign({ message_id: messageId }, params));
  return tg('sendMessage', params);
}

function forwardInfo(m) {
  const o = m.forward_origin;
  if (o) {
    if (o.type === 'user' && o.sender_user) return [o.sender_user.first_name, o.sender_user.last_name].filter(Boolean).join(' ');
    if (o.type === 'hidden_user') return o.sender_user_name || '';
    if ((o.type === 'chat' || o.type === 'channel')) return (o.chat && o.chat.title) || (o.sender_chat && o.sender_chat.title) || '';
    return '';
  }
  if (m.forward_from) return [m.forward_from.first_name, m.forward_from.last_name].filter(Boolean).join(' ');
  if (m.forward_sender_name) return m.forward_sender_name;
  if (m.forward_from_chat) return m.forward_from_chat.title || '';
  if (m.forward_date) return '';
  return null;
}
async function safeLlm(text, u, opts) {
  if (!GROQ_KEY) return null;
  try { return await llmParse(text, Core.todayKey(u.tz), u.tz, Object.assign({ lang: u.lang }, opts)); }
  catch (e) { console.error('LLM:', e.message); return null; }
}

async function handleVoice(m, u) {
  const chatId = m.chat.id;
  if (!GROQ_KEY) return tg('sendMessage', { chat_id: chatId, text: T(u, 'b_voice_off') });
  const v = m.voice || m.audio || m.video_note;
  const status = await tg('sendMessage', { chat_id: chatId, text: T(u, 'b_listening'), reply_to_message_id: m.message_id });
  try {
    if (v.file_size && v.file_size > 20 * 1024 * 1024) throw new Error('too big');
    const f = await tg('getFile', { file_id: v.file_id });
    const r = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${f.file_path}`);
    const buf = Buffer.from(await r.arrayBuffer());
    const text = await transcribe(buf, v.mime_type || (m.video_note ? 'video/mp4' : 'audio/ogg'));
    if (!text) throw new Error('empty');
    const fwd = forwardInfo(m);
    if (fwd) {
      const d = await understand(text, u, false, await safeLlm(text, u, { forwarded: true, from: fwd }));
      Object.assign(d, { from: fwd, note: text });
      return showDraft(u, chatId, status.message_id, d);
    }
    const res = await interpret(text, u, true);
    if (res.intent === 'complete') {
      const lines = completeItems(u, res.matches);
      return tg('editMessageText', {
        chat_id: chatId, message_id: status.message_id, parse_mode: 'HTML',
        text: `${T(u, 'b_heard', { text: esc(text) })}\n\n${T(u, 'b_checked_voice')}\n${lines.join('\n')}`,
        reply_markup: { inline_keyboard: undoKeyboard(u, res.matches) }
      });
    }
    await showDraft(u, chatId, status.message_id, res.draft);
  } catch (e) {
    console.error('voice:', e.message);
    await tg('editMessageText', { chat_id: chatId, message_id: status.message_id, text: T(u, 'b_voice_fail') }).catch(() => {});
  }
}

async function handleMessage(m) {
  if (m.chat.type !== 'private' || !m.from) return;
  const chatId = m.chat.id;
  if (!isAllowed(m.from.id)) return tg('sendMessage', { chat_id: chatId, text: I.t(I.detect(m.from.language_code), 'e_private') });
  const u = getUser(m.from.id, m.from);
  if (u.chatId !== chatId) { u.chatId = chatId; save(); }

  if (m.voice || m.audio || m.video_note) return handleVoice(m, u);

  const fwd = forwardInfo(m);
  if (fwd !== null) {
    const body = (m.text || m.caption || '').trim();
    if (!body) return;
    const d = await understand(body, u, false, await safeLlm(body, u, { forwarded: true, from: fwd }));
    if (!GROQ_KEY) d.title = Core.parseText(body.split('\n')[0], Core.todayKey(u.tz)).title.slice(0, 100);
    Object.assign(d, { type: 'task', days: null, from: fwd, note: body });
    if (!d.date) d.date = Core.todayKey(u.tz);
    return showDraft(u, chatId, null, d);
  }

  const text = (m.text || '').trim();
  if (!text) return;
  const [rawCmd, ...args] = text.split(/\s+/);
  const cmd = rawCmd.toLowerCase().replace(/@.*$/, '');
  const today = Core.todayKey(u.tz);

  if (cmd === '/start' || cmd === '/help') {
    const kb = []; const o = openRow(u); if (o) kb.push(o);
    return tg('sendMessage', {
      chat_id: chatId, parse_mode: 'HTML', reply_markup: { inline_keyboard: kb },
      text: T(u, 'b_welcome', { name: u.name ? ', ' + esc(u.name) : '', t: u.reminderTime })
    });
  }
  if (cmd === '/azi' || cmd === '/today') {
    const d = dayMessage(u, 'list');
    return tg('sendMessage', { chat_id: chatId, text: d.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: d.keyboard } });
  }
  if (cmd === '/ora' || cmd === '/time') {
    const t = (args[0] || '').replace('.', ':').padStart(5, '0');
    if (!Core.TIME_RE.test(t)) return tg('sendMessage', { chat_id: chatId, text: T(u, 'b_time_usage') });
    Core.apply(u, { type: 'settings', reminderTime: t, remindersOn: true }, today); save();
    return tg('sendMessage', { chat_id: chatId, text: T(u, 'b_time_set', { t }) });
  }
  if (cmd === '/memento' || cmd === '/reminder') {
    u.remindersOn = !u.remindersOn; save();
    return tg('sendMessage', { chat_id: chatId, text: u.remindersOn ? T(u, 'b_rem_on', { t: u.reminderTime }) : T(u, 'b_rem_off') });
  }
  if (cmd === '/limba' || cmd === '/lang' || cmd === '/language' || cmd === '/язык') {
    return tg('sendMessage', {
      chat_id: chatId, text: T(u, 'b_lang_pick'),
      reply_markup: { inline_keyboard: [[
        { text: '🇷🇴 Română', callback_data: 'L:ro' }, { text: '🇷🇺 Русский', callback_data: 'L:ru' }, { text: '🇬🇧 English', callback_data: 'L:en' }
      ]] }
    });
  }
  if (cmd === '/raport' || cmd === '/report' || cmd === '/stats') {
    return tg('sendMessage', Object.assign({ chat_id: chatId, parse_mode: 'HTML' }, weeklyMessage(u)));
  }
  if (text.startsWith('/')) return tg('sendMessage', { chat_id: chatId, text: T(u, 'b_unknown') });

  // „am spălat vesela” → bifează
  if (Core.looksDone(text)) {
    const matches = Core.matchItems(text, openItems(u));
    if (matches.length) {
      const lines = completeItems(u, matches);
      return tg('sendMessage', {
        chat_id: chatId, parse_mode: 'HTML', reply_to_message_id: m.message_id,
        text: `${T(u, 'b_checked_voice')}\n${lines.join('\n')}`,
        reply_markup: { inline_keyboard: undoKeyboard(u, matches) }
      });
    }
  }

  // Mesaj text → sarcină (cu dată/oră detectate). Dacă e recurent → propunere de obicei, cu confirmare.
  const d = await understand(text, u, false);
  if (d.type === 'habit') return showDraft(u, chatId, null, d);
  const id = Core.uid();
  try { Core.apply(u, { type: 'task.add', id, title: d.title, date: d.date, time: d.time }, today); }
  catch (e) { return tg('sendMessage', { chat_id: chatId, text: T(u, e.code || 'e_invalid') }); }
  save();
  return tg('sendMessage', {
    chat_id: chatId, parse_mode: 'HTML', reply_to_message_id: m.message_id,
    text: `${T(u, 'b_added')}\n📝 <b>${esc(d.title)}</b>\n${whenLine(u, d)}`,
    reply_markup: { inline_keyboard: [[{ text: T(u, 'b_undo'), callback_data: `d:${id}` }, { text: '📅 ' + T(u, 'add_to_calendar'), callback_data: `cy:${id}` }]] }
  });
}

async function handleCallback(q) {
  const answer = (text) => tg('answerCallbackQuery', { callback_query_id: q.id, text }).catch(() => {});
  if (!isAllowed(q.from.id)) return answer('🔒');
  const u = getUser(q.from.id, q.from);
  const [kind, id, date] = String(q.data || '').split(':');
  const today = Core.todayKey(u.tz);
  const msg = q.message;
  const edit = (text, keyboard) => msg && tg('editMessageText', {
    chat_id: msg.chat.id, message_id: msg.message_id, parse_mode: 'HTML', text,
    reply_markup: { inline_keyboard: keyboard || [] }
  }).catch(() => {});
  const dropKeyboard = () => msg && tg('editMessageReplyMarkup', {
    chat_id: msg.chat.id, message_id: msg.message_id, reply_markup: { inline_keyboard: [] }
  }).catch(() => {});

  try {
    switch (kind) {
      case 'L': {
        if (!I.LANGS.includes(id)) return answer();
        u.lang = id; save();
        await answer(T(u, 'b_lang_set'));
        return edit(T(u, 'b_lang_set'));
      }
      case 'd': {
        Core.apply(u, { type: 'task.delete', id }, today); save();
        await answer(T(u, 'b_undone'));
        return edit(T(u, 'b_undone'));
      }
      case 'vn': {
        delete u.drafts[id]; save();
        await answer();
        return edit(T(u, 'b_retry'));
      }
      case 'vy': {
        const d = u.drafts[id];
        if (!d) { await answer(T(u, 'b_expired')); return dropKeyboard(); }
        delete u.drafts[id];
        const newId = Core.uid();
        if (d.type === 'habit') {
          Core.apply(u, { type: 'habit.add', id: newId, title: d.title, emoji: d.emoji, days: d.days }, today); save();
          await answer(T(u, 'habit_added'));
          return edit(T(u, 'b_habit_new', { title: esc(d.title), days: esc(I.daysLabel(u.lang, d.days)) }), openRow(u) ? [openRow(u)] : []);
        }
        Core.apply(u, { type: 'task.add', id: newId, title: d.title, date: d.date, time: d.time, from: d.from, note: d.note }, today); save();
        await answer(T(u, 'task_added'));
        return edit(`${T(u, 'b_added')}\n📝 <b>${esc(d.title)}</b>\n${whenLine(u, d)}\n\n${T(u, 'b_ask_cal')}`,
          [[{ text: T(u, 'b_cal_yes'), callback_data: `cy:${newId}` }, { text: T(u, 'b_cal_no'), callback_data: 'cn:x' }]]);
      }
      case 'cy': {
        const task = u.tasks.find(t => t.id === id);
        if (!task) return answer(T(u, 'e_notfound'));
        await answer('📅');
        await sendIcs(u, msg ? msg.chat.id : u.chatId, eventFor(u, task));
        return dropKeyboard();
      }
      case 'cn':
        await answer();
        return dropKeyboard();
      case 'u': {
        const [, k, uid] = String(q.data).split(':');
        if (k === 'h') Core.apply(u, { type: 'habit.toggle', id: uid, date: today, value: false }, today);
        else Core.apply(u, { type: 'task.toggle', id: uid, value: false }, today);
        save();
        await answer(T(u, 'undone'));
        return edit(T(u, 'b_undo_done'));
      }
      case 'h': {
        Core.apply(u, { type: 'habit.toggle', id, date: Core.isKey(date) ? date : today, value: true }, today); save();
        const h = u.habits.find(x => x.id === id);
        await answer(h ? T(u, 'b_streak', { n: Core.streak(h, today) }) : T(u, 'b_checked'));
        break;
      }
      case 't': {
        Core.apply(u, { type: 'task.toggle', id, value: true }, today); save();
        await answer(T(u, 'b_checked'));
        if (msg && msg.text && !msg.text.includes('\n')) return edit(`✅ <s>${esc(msg.text.replace(/^⏰\s*/, ''))}</s>`);
        break;
      }
      default:
        return answer();
    }
  } catch (e) {
    console.error('callback:', e.message);
    return answer(e.userError ? T(u, e.code) : '⚠️');
  }
  // reîmprospătează lista zilei
  const m = dayMessage(u, 'list');
  return edit(m.text, m.keyboard);
}

function openRowView(u, view) {
  return WEBAPP_URL ? [{ text: T(u, view === 'stats' ? 'b_report_btn' : 'b_open'), web_app: { url: WEBAPP_URL + (view ? '/?view=' + view : '') } }] : null;
}
function morningMessage(u) {
  const today = Core.todayKey(u.tz);
  const p = Core.pending(u, today);
  p.tasks.sort(byTime);
  const habits = u.habits.filter(h => Core.isScheduled(h, today));
  const L = [T(u, 'b_morning', { name: u.name ? ', ' + esc(u.name) : '' }), `<i>${esc(I.quote(u.lang, today))}</i>`];
  if (!p.tasks.length && !habits.length) L.push('', T(u, 'b_morning_empty'));
  if (p.tasks.length) {
    L.push('', T(u, 'b_morning_tasks'));
    for (const t of p.tasks.slice(0, 15)) L.push(`▫️ ${t.time ? '<b>' + t.time + '</b> ' : ''}${esc(t.title)}${t.date < today ? ' <i>' + T(u, 'b_overdue') + '</i>' : ''}`);
  }
  if (habits.length) {
    L.push('', T(u, 'b_morning_habits'));
    for (const h of habits) {
      const s = Core.streak(h, today);
      L.push(`${esc(h.emoji)} ${esc(h.title)}${s ? '  ' + T(u, 'b_streak_short', { n: s }) : ''}`);
    }
  }
  const o = openRow(u);
  return { text: L.join('\n'), reply_markup: { inline_keyboard: o ? [o] : [] } };
}
function weeklyMessage(u) {
  const today = Core.todayKey(u.tz);
  const from = Core.weekStart(today);
  const cur = Core.rangeStats(u, from, today, today);
  const prev = Core.rangeStats(u, Core.addDays(from, -7), Core.addDays(from, -1), today);
  const dm = k => I.fmtDate(u.lang, k, { day: 'numeric', month: 'short' });
  const L = [T(u, 'b_week_title', { range: `${dm(from)} – ${dm(Core.addDays(from, 6))}` }), ''];
  if (cur.rate == null) L.push(T(u, 'b_week_none'));
  else {
    L.push(T(u, 'b_week_rate', { p: cur.rate }));
    if (prev.rate != null) {
      const d = cur.rate - prev.rate;
      L.push(d > 0 ? T(u, 'b_trend_up', { d }) : d < 0 ? T(u, 'b_trend_down', { d: -d }) : T(u, 'b_trend_same'));
    }
    L.push(T(u, 'b_week_perfect', { n: cur.perfect }));
  }
  L.push(T(u, 'b_week_tasks', { n: cur.tasks }));
  const hs = cur.perHabit.map(p => Object.assign({}, p, { h: u.habits.find(x => x.id === p.id) })).filter(p => p.h);
  if (hs.length) {
    const sorted = hs.slice().sort((a, b) => b.rate - a.rate || b.done - a.done);
    const best = sorted[0], worst = sorted[sorted.length - 1];
    L.push('', T(u, 'b_week_best', { e: esc(best.h.emoji), t: esc(best.h.title), p: best.rate }));
    if (hs.length > 1 && worst.rate < 100 && worst.id !== best.id) L.push(T(u, 'b_week_hard', { e: esc(worst.h.emoji), t: esc(worst.h.title), p: worst.rate }));
  }
  const streaks = u.habits.map(h => ({ h, s: Core.streak(h, today) })).sort((a, b) => b.s - a.s);
  if (streaks.length && streaks[0].s > 1) L.push(T(u, 'b_week_streak', { e: esc(streaks[0].h.emoji), t: esc(streaks[0].h.title), n: streaks[0].s, days: I.days(u.lang, streaks[0].s) }));
  L.push('', T(u, cur.rate != null && cur.rate >= 80 ? 'b_week_good' : 'b_week_ok'));
  const o = openRowView(u, 'stats');
  return { text: L.join('\n'), reply_markup: { inline_keyboard: o ? [o] : [] } };
}

async function poll() {
  let offset = 0;
  for (;;) {
    try {
      const updates = await tg('getUpdates', { offset, timeout: 50, allowed_updates: ['message', 'callback_query'] });
      for (const up of updates) {
        offset = up.update_id + 1;
        const job = up.message ? handleMessage(up.message) : up.callback_query ? handleCallback(up.callback_query) : null;
        if (job) job.catch(e => console.error('update error:', e.message));
      }
    } catch (e) {
      console.error('polling:', e.message);
      await new Promise(r => setTimeout(r, /409|Conflict/.test(e.message) ? 10000 : 3000));
    }
  }
}

/* ---------- memento-uri ---------- */
let checking = false;
async function checkReminders() {
  if (checking) return;
  checking = true;
  try {
    for (const u of Object.values(db.users)) {
      if (!u.chatId || !isAllowed(u.id)) continue;
      const today = Core.todayKey(u.tz);
      const now = Core.toMin(Core.localTime(u.tz));
      try {
        // 1) memento la ora fiecărei sarcini
        for (const t of (u.remindersOn ? u.tasks : [])) {
          if (t.done || !t.time || t.date !== today) continue;
          const key = t.date + ' ' + t.time;
          if (t.notified === key) continue;
          const at = Core.toMin(t.time);
          if (now < at || now > at + 60) continue;
          t.notified = key; save();
          await tg('sendMessage', {
            chat_id: u.chatId, parse_mode: 'HTML', text: T(u, 'b_task_due', { title: esc(t.title) }),
            reply_markup: { inline_keyboard: [[{ text: '✓ ' + T(u, 'mark_done'), callback_data: `t:${t.id}` }]] }
          });
        }
        // 2) mesaj de dimineață
        if (u.morningOn !== false && u.lastMorning !== today) {
          const at = Core.toMin(u.morningTime || '08:00');
          if (now >= at && now <= at + 120) {
            u.lastMorning = today; save();
            await tg('sendMessage', Object.assign({ chat_id: u.chatId, parse_mode: 'HTML' }, morningMessage(u)));
          }
        }
        // 3) raport duminică seara (20:00)
        if (u.weeklyOn !== false && Core.weekday(today) === 0 && u.lastWeekly !== today && now >= 20 * 60) {
          u.lastWeekly = today; save();
          await tg('sendMessage', Object.assign({ chat_id: u.chatId, parse_mode: 'HTML' }, weeklyMessage(u)));
        }
        // 4) memento de seară
        if (u.remindersOn && u.lastReminded !== today) {
          const at = Core.toMin(u.reminderTime);
          if (now >= at && now <= at + 120) {
            u.lastReminded = today; save();
            const m = dayMessage(u, 'reminder');
            if (m.text) await tg('sendMessage', { chat_id: u.chatId, text: m.text, parse_mode: 'HTML', reply_markup: { inline_keyboard: m.keyboard } });
          }
        }
      } catch (e) {
        console.error('memento:', e.message);
        if (/blocked|deactivated|chat not found/i.test(e.message)) { u.remindersOn = false; save(); }
      }
    }
  } finally { checking = false; }
}

/* ---------- pornire ---------- */
server.listen(PORT, async () => {
  console.log(`✅ Server pornit pe portul ${PORT}`);
  if (!WEBAPP_URL) console.warn('⚠️  WEBAPP_URL nu e setat — butonul care deschide Mini App nu va apărea.');
  console.log(GROQ_KEY ? '🎙 Mesaje vocale: activ (Groq)' : '🎙 Mesaje vocale: inactiv (setează GROQ_API_KEY)');
  try {
    const me = await tg('getMe');
    console.log(`🤖 Bot: @${me.username}`);
    await tg('deleteWebhook', { drop_pending_updates: false });
    for (const lang of ['ro', 'ru', 'en']) {
      const commands = [
        { command: 'azi', description: I.t(lang, 'cmd_today') },
        { command: 'ora', description: I.t(lang, 'cmd_time') },
        { command: 'memento', description: I.t(lang, 'cmd_rem') },
        { command: 'limba', description: I.t(lang, 'cmd_lang') },
        { command: 'raport', description: I.t(lang, 'cmd_report') },
        { command: 'start', description: I.t(lang, 'cmd_start') }
      ];
      await tg('setMyCommands', lang === 'ro' ? { commands } : { commands, language_code: lang });
    }
    if (WEBAPP_URL) await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Ritm', web_app: { url: WEBAPP_URL } } });
  } catch (e) {
    console.error('❌ Telegram:', e.message);
  }
  poll();
  setInterval(checkReminders, 30000);
  checkReminders();
});
