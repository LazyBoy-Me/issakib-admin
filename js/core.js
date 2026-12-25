/* ============================================================
   IS FF VOICE — issakib admin panel :: core
   Firebase RTDB REST (project issakib) + live issakib.shop API.
   No build step. Static files for GitHub Pages.
   ============================================================ */

const CFG = Object.freeze({
  projectId: 'issakib',
  databaseURL: 'https://issakib-default-rtdb.firebaseio.com',
  apiKey: 'AIzaSyDkeq5R7Pr-7_BfB6iEVUv7zT-Jp3JB_Fk',
  appId: '1:900738339238:android:68368900b7f99548a73f67',
  senderId: '900738339238',
  storageBucket: 'issakib.firebasestorage.app',
  packageName: 'com.issakib.isffvoice',
  versionCode: 11,
  versionName: '2.9',
  appSig: '0015595be13e80374eddb467bc073d6d8c6c25475adf5d8b4abc53c65c5b825c',
  apiBase: 'https://issakib.shop',
  appName: 'IS FF VOICE',
});

const DB = CFG.databaseURL;
const TOKEN_KEY = 'issakib_admin_token';
const TOKEN_TYPE_KEY = 'issakib_admin_token_type';
const DEVICE_KEY = 'issakib_admin_device';
const LOG_KEY = 'issakib_admin_logs';

/* ---------- tiny helpers ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const pretty = (v) => {
  if (v === undefined) return '';
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); }
};
const fmtWhen = (v) => {
  if (v === null || v === undefined || v === '') return '—';
  let d;
  if (typeof v === 'number' || /^\d{9,}$/.test(String(v).trim())) {
    let n = Number(v);
    if (n < 1e12) n *= 1000;
    d = new Date(n);
  } else {
    d = new Date(v);
  }
  if (isNaN(d.getTime())) return String(v);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const fmtEpoch = (sec) => {
  if (!sec) return '—';
  const n = Number(sec);
  if (!isFinite(n) || n <= 0) return '—';
  const d = new Date(n < 1e12 ? n * 1000 : n);
  if (isNaN(d.getTime())) return '—';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const entries = (obj) => Object.entries(obj || {}).map(([key, v]) => (
  v && typeof v === 'object' && !Array.isArray(v) ? { _id: key, ...v } : { _id: key, value: v }
));
const truncate = (v, n = 34) => {
  const s = String(v ?? '');
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};
const download = (filename, content, type = 'application/json') => {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const copyText = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
};
const storage = {
  get(k, fallback = '') { try { const v = localStorage.getItem(k); return v === null ? fallback : v; } catch (e) { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

/* ---------- toast / modal ---------- */
function toast(msg, type = 'success') {
  const root = $('#toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(() => el.remove(), 260); }, 3400);
}

function openModal({ title, body, wide, narrow, foot, onMount }) {
  const root = $('#modal-root');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal ${wide ? 'wide' : ''} ${narrow ? 'narrow' : ''}">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="modal-x" data-close type="button">×</button></div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
  </div></div>`;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
  document.addEventListener('keydown', onKey);
  root.querySelectorAll('[data-close]').forEach((b) => { b.onclick = close; });
  root.querySelector('.modal-backdrop').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-backdrop')) close();
  });
  if (onMount) onMount(root.querySelector('.modal'), close);
  return close;
}

function confirmDialog(message, { title = 'Are you sure?', danger = true, okText = 'Confirm' } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v, close) => { if (done) return; done = true; resolve(v); if (close) close(); };
    openModal({
      title, narrow: true,
      body: `<div class="modal-msg">${esc(message)}</div>`,
      foot: `<button class="btn" data-cancel type="button">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-ok type="button">${esc(okText)}</button>`,
      onMount(modal, close) {
        modal.querySelector('[data-cancel]').onclick = () => finish(false, close);
        modal.querySelector('[data-ok]').onclick = () => finish(true, close);
        modal.querySelector('[data-close]').onclick = () => finish(false, close);
        modal.parentElement.addEventListener('click', (e) => { if (e.target === modal.parentElement) finish(false, close); });
      },
    });
  });
}

/* ---------- form helpers ---------- */
function field(label, id, value, opts = {}) {
  const { type = 'text', placeholder = '', full = false, help = '', min, step, max, attrs = '' } = opts;
  return `<div class="field ${full ? 'full' : ''}">
    <label for="${id}">${esc(label)}</label>
    <input class="input" id="${id}" type="${type}" value="${esc(value ?? '')}" placeholder="${esc(placeholder)}"
      ${min !== undefined ? `min="${min}"` : ''} ${max !== undefined ? `max="${max}"` : ''} ${step !== undefined ? `step="${step}"` : ''} ${attrs}>
    ${help ? `<div class="help">${esc(help)}</div>` : ''}
  </div>`;
}
function textareaField(label, id, value, opts = {}) {
  const { full = true, rows = 4, placeholder = '', help = '' } = opts;
  return `<div class="field ${full ? 'full' : ''}">
    <label for="${id}">${esc(label)}</label>
    <textarea class="input" id="${id}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(value ?? '')}</textarea>
    ${help ? `<div class="help">${esc(help)}</div>` : ''}
  </div>`;
}
function selectField(label, id, value, options, opts = {}) {
  const { full = false, help = '' } = opts;
  const html = options.map((o) => {
    const [v, t] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(t)}</option>`;
  }).join('');
  return `<div class="field ${full ? 'full' : ''}">
    <label for="${id}">${esc(label)}</label>
    <select class="input" id="${id}">${html}</select>
    ${help ? `<div class="help">${esc(help)}</div>` : ''}
  </div>`;
}
function check(label, id, checked) {
  return `<label class="check"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}><span>${esc(label)}</span></label>`;
}
const F = {
  val: (id) => (document.getElementById(id)?.value ?? '').trim(),
  num: (id) => Number(document.getElementById(id)?.value || 0),
  chk: (id) => !!document.getElementById(id)?.checked,
};
function badge(cls, text) {
  return `<span class="badge ${esc(cls)}">${esc(text)}</span>`;
}
function statusClass(s) {
  const t = String(s ?? '').toLowerCase();
  if (!t) return 'neutral';
  if (/(true|enabled|active|valid|ok|resolved|paid|online|connected|success)/.test(t)) return 'ok';
  if (/(false|disabled|inactive|invalid|expired|banned|failed|deleted|error|offline|dismissed|revoked)/.test(t)) return 'err';
  if (/(new|pending|reviewing|open|warn|locked|maintenance|update)/.test(t)) return 'warn';
  return 'neutral';
}
function statusBadge(status) {
  const s = status === true ? 'enabled' : status === false ? 'disabled' : String(status || 'unknown').toLowerCase();
  return badge(statusClass(s), s);
}
function kvLine(k, v) {
  return `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
}

/* ---------- cache ---------- */
const cache = {};
function clearCache(key) { if (key) delete cache[key]; else Object.keys(cache).forEach((k) => delete cache[k]); }

/* ============================================================
   FIREBASE RTDB REST LAYER
   ============================================================ */
const fb = { status: 'unknown', error: '', keys: [], latencyMs: null, checkedAt: 0 };
const apiState = { ok: null, note: '' };

function getToken() { return storage.get(TOKEN_KEY, '').trim(); }
function getTokenType() { return storage.get(TOKEN_TYPE_KEY, 'auto') || 'auto'; }
function saveToken(token, type) {
  storage.set(TOKEN_KEY, token.trim());
  storage.set(TOKEN_TYPE_KEY, type || 'auto');
}
function clearToken() { storage.del(TOKEN_KEY); storage.del(TOKEN_TYPE_KEY); }

function withAuth(url, params = {}) {
  const u = new URL(url);
  Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null) u.searchParams.set(k, String(v)); });
  const token = getToken();
  if (token) {
    const type = getTokenType();
    if (type === 'oauth' || (type === 'auto' && token.startsWith('ya29.'))) u.searchParams.set('access_token', token);
    else u.searchParams.set('auth', token);
  }
  return u.toString();
}

function encodeDbPath(path) {
  return String(path || '').replace(/^\/+|\/+$/g, '').split('/').filter((s) => s.length).map(encodeURIComponent).join('/');
}

async function fbRequest(method, path, body, params = {}) {
  const p = encodeDbPath(path);
  const url = withAuth(`${DB}/${p}.json`, params);
  const opts = { method, cache: 'no-store', headers: {} };
  if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try {
    res = await fetch(url, opts);
  } catch (e) {
    throw new Error('Firebase unreachable: ' + (e.message || e));
  }
  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (e) { data = text; }
  }
  if (!res.ok) {
    const raw = (data && typeof data === 'object' && data.error) ? data.error : (typeof data === 'string' && data ? data : 'HTTP ' + res.status);
    const msg = typeof raw === 'string' ? raw : JSON.stringify(raw);
    const err = new Error(res.status === 401 || res.status === 403 ? 'Permission denied — Firebase RTDB rejects this request (401). Connect an owner token in Setup.' : msg);
    err.status = res.status;
    throw err;
  }
  return data;
}
const dbGet = (p, params) => fbRequest('GET', p, undefined, params);
const dbSet = (p, v) => fbRequest('PUT', p, v);
const dbUpdate = (p, v) => fbRequest('PATCH', p, v);
const dbPush = (p, v) => fbRequest('POST', p, v);
const dbDel = (p) => fbRequest('DELETE', p);
async function dbShallow(p) { return (await fbRequest('GET', p, undefined, { shallow: 'true' })) || {}; }

async function loadAllPaginated(node, onProgress, startLimit = 500) {
  const out = {};
  let last = null, limit = startLimit, total = 0;
  while (true) {
    const params = { orderBy: '"$key"', limitToFirst: String(limit + 1) };
    if (last) params.startAt = JSON.stringify(last);
    let page;
    try {
      page = (await fbRequest('GET', node, undefined, params)) || {};
    } catch (e) {
      if (limit > 50 && e.status !== 401 && e.status !== 403) { limit = Math.max(50, Math.floor(limit / 2)); continue; }
      throw e;
    }
    let keys = Object.keys(page).sort();
    if (last && keys[0] === last) { delete page[last]; keys = keys.slice(1); }
    keys.forEach((k) => { out[k] = page[k]; });
    total += keys.length;
    if (onProgress) onProgress(total);
    if (keys.length < limit) break;
    last = keys[keys.length - 1];
  }
  return out;
}

async function fetchCollection(node, onProgress) {
  try {
    return (await fbRequest('GET', node)) || {};
  } catch (e) {
    if (e.status === 401 || e.status === 403) throw e;
    return await loadAllPaginated(node, onProgress);
  }
}

function setFbPill() {
  const pill = $('#net-pill');
  if (!pill) return;
  const map = {
    connecting: ['pill busy', '● firebase …'],
    connected: ['pill', '● firebase live'],
    locked: ['pill warn', '● firebase locked'],
    error: ['pill off', '● firebase error'],
    unknown: ['pill cyan', '● firebase'],
  };
  const [cls, text] = map[fb.status] || map.unknown;
  pill.className = cls;
  pill.textContent = text;
  pill.title = fb.error || 'Firebase RTDB: ' + CFG.databaseURL;
}
function setApiState(state, note = '') {
  // state: true | 'live' (direct response), 'snapshot' (GitHub Actions copy), false (unreachable), null (unknown)
  const norm = state === true ? 'live' : state === 'live' || state === 'snapshot' || state === false ? state : null;
  apiState.ok = norm; apiState.note = note;
  const pill = $('#api-pill');
  if (!pill) return;
  pill.className = 'pill ' + (norm === false ? 'off' : norm === 'snapshot' ? 'warn' : norm === 'live' ? '' : 'cyan');
  pill.textContent = norm === false ? '● app api off' : norm === 'snapshot' ? '● app api snapshot' : norm === 'live' ? '● app api live' : '● app api';
  pill.title = note || CFG.apiBase;
}

let fbPromise = null;
async function checkFirebase(force = false) {
  if (!force && fb.status === 'connected' && Date.now() - fb.checkedAt < 30000) return fb;
  if (fbPromise) return fbPromise;
  fbPromise = (async () => {
    fb.status = 'connecting'; setFbPill();
    try {
      const t0 = performance.now();
      const root = await fbRequest('GET', '', undefined, { shallow: 'true' });
      fb.status = 'connected';
      fb.error = '';
      fb.keys = root && typeof root === 'object' ? Object.keys(root) : [];
      fb.latencyMs = Math.round(performance.now() - t0);
    } catch (e) {
      fb.status = (e.status === 401 || e.status === 403) ? 'locked' : 'error';
      fb.error = e.message || String(e);
      fb.keys = [];
      fb.latencyMs = null;
    }
    fb.checkedAt = Date.now();
    setFbPill();
    return fb;
  })();
  try { return await fbPromise; } finally { fbPromise = null; }
}
async function ensureFirebase(force = false) {
  if (!force && fb.status === 'connected' && Date.now() - fb.checkedAt < 30000) return true;
  if (!force && fb.checkedAt && Date.now() - fb.checkedAt < 8000 && fb.status !== 'connecting') return fb.status === 'connected';
  const res = await checkFirebase(force);
  return res.status === 'connected';
}

/* ============================================================
   LIVE APP API LAYER (issakib.shop)
   ============================================================ */
function getDevice() {
  let dev = storage.get(DEVICE_KEY, '');
  if (!/^[a-f0-9]{32}$/.test(dev)) {
    const bytes = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    dev = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    storage.set(DEVICE_KEY, dev);
  }
  return dev;
}

async function appApi(method, path, { body, key } = {}) {
  const headers = {
    'Accept': 'application/json',
    'X-App-Version': String(CFG.versionCode),
    'X-Lang': 'en',
    'X-Device': getDevice(),
    'X-App-Sig': CFG.appSig,
  };
  if (key) headers['X-Key'] = key;
  const opts = { method, headers, cache: 'no-store' };
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const t0 = performance.now();
  let res, text;
  try {
    res = await fetch(CFG.apiBase + path, opts);
    text = await res.text();
  } catch (e) {
    setApiState(false, e.message || 'network error');
    throw new Error('App API unreachable: ' + (e.message || e));
  }
  const ms = Math.round(performance.now() - t0);
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
  const serverReached = res.status < 500;
  setApiState(serverReached, `HTTP ${res.status} · ${ms} ms`);
  return { status: res.status, ok: res.ok, data, text, ms };
}

const liveConfig = { data: null, at: 0, error: '', status: null, ms: null, source: '', fetchedAt: null, liveError: '' };
let cfgPromise = null;

// Static copy kept fresh by .github/workflows/config-snapshot.yml. Served from
// the same origin, so it works even when issakib.shop blocks a direct browser
// request (CORS preflight / WAF / rate limit).
async function fetchConfigSnapshot() {
  try {
    const u = new URL('data/config.json', location.href);
    u.searchParams.set('t', String(Date.now()));
    const res = await fetch(u.toString(), { cache: 'no-store' });
    if (!res.ok) return null;
    const snap = await res.json();
    if (snap && snap.config && snap.config.ok) return snap;
  } catch (e) {}
  return null;
}

async function fetchLiveConfig(force = false) {
  if (!force && liveConfig.data && liveConfig.source === 'live' && Date.now() - liveConfig.at < 60000) return liveConfig;
  if (!force && cfgPromise) return cfgPromise;
  const run = (async () => {
    let directError = '';
    try {
      const r = await appApi('GET', '/api/app/config');
      if (r.data && r.data.ok) {
        liveConfig.data = r.data;
        liveConfig.error = '';
        liveConfig.status = r.status;
        liveConfig.ms = r.ms;
        liveConfig.source = 'live';
        liveConfig.fetchedAt = null;
        liveConfig.liveError = '';
        liveConfig.at = Date.now();
        setApiState('live', `HTTP ${r.status} · ${r.ms} ms`);
        return liveConfig;
      }
      directError = (r.data && (r.data.error || r.data.message || r.data.code)) || ('HTTP ' + r.status);
      liveConfig.status = r.status;
    } catch (e) {
      directError = e.message || String(e);
      liveConfig.status = null;
    }
    // Direct call failed — fall back to the scheduled snapshot.
    const snap = await fetchConfigSnapshot();
    if (snap) {
      liveConfig.data = snap.config;
      liveConfig.error = '';
      liveConfig.status = 'snapshot';
      liveConfig.ms = null;
      liveConfig.source = 'snapshot';
      liveConfig.fetchedAt = snap.fetchedAt || null;
      liveConfig.liveError = directError;
      liveConfig.at = Date.now();
      setApiState('snapshot', `Direct request failed (${directError}) — showing snapshot from ${snap.fetchedAt || 'unknown time'}`);
    } else {
      liveConfig.data = null;
      liveConfig.source = '';
      liveConfig.fetchedAt = null;
      liveConfig.error = directError;
      liveConfig.liveError = directError;
      setApiState(false, directError);
    }
    liveConfig.at = Date.now();
    return liveConfig;
  })();
  if (!force) cfgPromise = run;
  try { return await run; } finally { if (cfgPromise === run) cfgPromise = null; }
}

const normalizeKey = (raw) => String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');

async function verifyLicenseKey(rawKey) {
  const key = normalizeKey(rawKey);
  if (!key) return { key: '', http: 0, data: null, text: '', error: 'empty key' };
  try {
    const r = await appApi('POST', '/api/app/verify', { body: { device: getDevice(), key }, key });
    return { key, http: r.status, data: r.data, text: r.text, httpOk: r.ok };
  } catch (e) {
    return { key, http: 0, data: null, text: '', error: e.message || String(e) };
  }
}

/* ============================================================
   LOCAL ACTIVITY LOG
   ============================================================ */
function readLogs() {
  try { const v = JSON.parse(storage.get(LOG_KEY, '[]')); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function logAction(action, target) {
  const logs = readLogs();
  logs.unshift({ action: String(action || 'Action'), target: String(target ?? ''), ts: Date.now(), by: 'admin' });
  storage.set(LOG_KEY, JSON.stringify(logs.slice(0, 400)));
}

/* ============================================================
   CONNECT / LOCKED CARD
   ============================================================ */
const TOKEN_TYPE_OPTIONS = [
  ['auto', 'Auto detect'],
  ['oauth', 'OAuth access token (ya29…)'],
  ['id', 'Firebase ID token (JWT)'],
  ['secret', 'Database secret (legacy)'],
];

function lockedCardHtml(reason = '') {
  const msg = reason && !/Permission denied/i.test(reason) ? `<div class="notice danger" style="text-align:left">${esc(reason)}</div>` : '';
  return `<div class="locked"><div class="locked-card">
    <div class="locked-icon">🔒</div>
    <h2>Firebase RTDB is locked</h2>
    <p>The supplied project <code class="inline-code">issakib-default-rtdb</code> rejects unauthenticated REST calls with <b>Permission denied (401)</b>, and Firebase Authentication is not enabled on the project. Paste an owner token below to unlock every Firebase data page. It is stored only in this browser and is never written to the repo.</p>
    ${msg}
    <div class="locked-form">
      <input class="input" id="lock-token" type="password" placeholder="Paste OAuth access token / ID token / database secret" autocomplete="off" spellcheck="false">
      <select class="input" id="lock-type" style="flex:0 0 auto;width:auto">${TOKEN_TYPE_OPTIONS.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>
      <button class="btn primary" id="lock-connect" type="button">Connect</button>
    </div>
    <div class="locked-help">
      <b>How to get a token</b>
      <ol>
        <li>Open <a href="https://developers.google.com/oauthplayground/" target="_blank" rel="noopener" style="color:var(--accent)">Google OAuth Playground</a>, authorize scope <code>https://www.googleapis.com/auth/firebase.database</code>, exchange the code and paste the access token (starts with <code>ya29.</code>).</li>
        <li>Or open <a href="https://console.firebase.google.com/project/issakib/settings/serviceaccounts/databasesecrets" target="_blank" rel="noopener" style="color:var(--accent)">Firebase Console → Project settings → Service accounts → Database secrets</a> and paste a legacy secret for <code>issakib-default-rtdb</code>.</li>
        <li>Or run <code>gcloud auth print-access-token</code> on a machine logged into an account with access to project <code>issakib</code>.</li>
      </ol>
      Access tokens usually expire in about an hour — reconnect from <b>Setup</b> when the pill turns amber.
    </div>
  </div></div>`;
}

function bindLocked(root, after) {
  const btn = root.querySelector('#lock-connect');
  if (!btn) return;
  const run = async () => {
    const input = root.querySelector('#lock-token');
    const token = (input?.value || '').trim();
    const type = root.querySelector('#lock-type')?.value || 'auto';
    if (!token) { toast('Paste a token or database secret first', 'error'); input?.focus(); return; }
    saveToken(token, type);
    btn.disabled = true; btn.textContent = 'Checking…';
    const res = await checkFirebase(true);
    if (res.status === 'connected') {
      toast('Firebase connected');
      if (after) after(); else renderRoute(true);
    } else {
      toast('Connection failed: ' + res.error, 'error');
      btn.disabled = false; btn.textContent = 'Connect';
    }
  };
  btn.onclick = run;
  root.querySelector('#lock-token')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
}
