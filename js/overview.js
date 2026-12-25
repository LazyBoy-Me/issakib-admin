/* ============================================================
   IS FF VOICE — issakib admin panel :: overview pages
   Dashboard · Live App Config · Key Lookup
   ============================================================ */

const loadingHtml = (text = 'Loading…') => `<div class="loading-block"><div class="spinner"></div><div>${esc(text)}</div></div>`;
const statCard = (label, value, sub = '', cls = '') => `<div class="stat ${cls}"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></div>`;
const safeLink = (v) => (/^https?:\/\//i.test(String(v || '')) ? `<a href="${esc(v)}" target="_blank" rel="noopener" style="color:var(--accent)">${esc(truncate(v, 46))}</a>` : (v ? esc(v) : '<span class="dim">—</span>'));

/* ============================================================
   DASHBOARD
   ============================================================ */
async function renderDashboard(view) {
  view.innerHTML = loadingHtml('Checking Firebase and live app…');
  const cfgRes = await Promise.all([fetchLiveConfig(), checkFirebase()]).then((r) => r[0]);
  const cfg = cfgRes.data;
  const connected = fb.status === 'connected';
  const locked = fb.status === 'locked';

  let counts = null;
  if (connected) {
    counts = {};
    const results = await Promise.all(COLLECTION_ROUTES.map(async (route) => {
      const def = COLLECTIONS[route];
      try {
        const d = await fbRequest('GET', def.node, undefined, { shallow: 'true' });
        const n = d === null || d === undefined ? 0 : (typeof d === 'object' ? Object.keys(d).length : 1);
        return [def.node, n];
      } catch (e) { return [def.node, null]; }
    }));
    results.forEach(([k, v]) => { counts[k] = v; });
  }

  const fbText = connected ? 'Live' : locked ? 'Locked' : fb.status === 'connecting' ? '…' : 'Offline';
  const fbCls = connected ? 'green' : locked ? 'yellow' : 'red';
  const fbSub = connected ? `${fb.latencyMs} ms · ${fb.keys.length} root node${fb.keys.length === 1 ? '' : 's'}` : 'owner token required';
  const cfgIsSnapshot = cfg && liveConfig.source === 'snapshot';
  const apiText = cfg ? (cfgIsSnapshot ? 'Snapshot' : 'Online') : (cfgRes.error ? 'Offline' : '—');
  const apiCls = cfg ? (cfgIsSnapshot ? 'yellow' : 'green') : 'red';
  const apiSub = cfg
    ? (cfgIsSnapshot ? `GitHub snapshot · ${fmtWhen(liveConfig.fetchedAt)}` : `${cfgRes.ms ?? liveConfig.ms ?? '—'} ms · signed app headers`)
    : (cfgRes.error || 'no response');
  const latest = cfg && cfg.update ? cfg.update.latest_code : null;
  const maint = cfg ? (cfg.maintenance ? 'ON' : 'OFF') : '—';
  const ttsLimit = cfg && cfg.limits && cfg.limits.tts_max_chars !== undefined ? String(cfg.limits.tts_max_chars) : '—';
  const pool = cfg ? (cfg.pool_ok ? 'OK' : 'DOWN') : '—';

  view.innerHTML = `
    <div class="hero">
      <h2>${connected ? 'Control room is live' : 'IS FF VOICE control room'}</h2>
      <p>Admin for the <b>issakib</b> Firebase project (RTDB <code class="inline-code">${esc(DB.replace('https://', ''))}</code>) plus the real IS FF VOICE app backend on <code class="inline-code">issakib.shop</code>. No build step — straight REST from this page.</p>
      <div class="chips">
        ${badge(connected ? 'ok' : locked ? 'warn' : 'err', 'firebase ' + fb.status)}
        ${badge(cfg ? (cfgIsSnapshot ? 'warn' : 'ok') : 'err', 'app api ' + (cfg ? (cfgIsSnapshot ? 'snapshot' : 'online') : 'offline'))}
        <span class="tag">project ${esc(CFG.projectId)}</span>
        <span class="tag">app v${esc(CFG.versionName)} (${esc(CFG.versionCode)})</span>
        <span class="tag">${esc(CFG.packageName)}</span>
      </div>
      <div class="hero-actions">
        <button class="btn primary" id="dash-refresh" type="button">Refresh</button>
        <a class="btn" href="#/config">Live App Config</a>
        <a class="btn" href="#/lookup">Key Lookup</a>
        <a class="btn" href="#/setup">Connection Setup</a>
      </div>
    </div>

    <div class="stats">
      ${statCard('Firebase RTDB', fbText, fbSub, fbCls)}
      ${statCard('App API', apiText, apiSub, apiCls)}
      ${statCard('App version', 'v' + CFG.versionName, 'code ' + CFG.versionCode + (latest !== null ? ' · config code ' + latest : ''), 'cyan')}
      ${statCard('Maintenance', maint, cfg ? 'live flag on issakib.shop' : 'config unavailable', cfg && cfg.maintenance ? 'yellow' : '')}
      ${statCard('TTS limit', ttsLimit, 'chars per request', 'blue')}
      ${statCard('Server pool', pool, 'Cartesia key pool', cfg && !cfg.pool_ok ? 'red' : '')}
    </div>

    ${locked ? lockedCardHtml(fb.error) : ''}
    ${fb.status === 'error' ? `<div class="notice danger"><b>Firebase request failed:</b> ${esc(fb.error)} <button class="btn sm" id="dash-fb-retry" type="button" style="margin-left:8px">Retry</button></div>` : ''}

    ${connected ? `
      <div class="section-head" style="margin-top:18px">
        <div><h2>Firebase collections</h2><div class="hint">Live counts from <code class="inline-code">/${esc(CFG.projectId)}</code> shallow reads</div></div>
        <div class="actions"><a class="btn sm" href="#/raw">Open Database editor</a></div>
      </div>
      <div class="cfg-grid" style="margin-bottom:14px">
        ${COLLECTION_ROUTES.map((route) => {
          const def = COLLECTIONS[route];
          const n = counts ? counts[def.node] : null;
          return `<a class="cfg-card" href="#/${route}" style="display:block">
            <h3>${esc(def.title)}</h3>
            <div style="font-size:24px;font-weight:850;letter-spacing:-.5px">${n === null || n === undefined ? '—' : n}</div>
            <div class="hint muted" style="font-size:11px;margin-top:2px">/${esc(def.node)} →</div>
          </a>`;
        }).join('')}
      </div>
      <div class="card" style="margin-bottom:14px">
        <div class="section-head"><div><h2>Root nodes</h2><div class="hint">Top-level keys currently in Firebase RTDB</div></div></div>
        ${fb.keys.length ? `<div class="chips">${fb.keys.map((k) => `<span class="tag">${esc(k)}</span>`).join('')}</div>` : '<div class="notice warn" style="margin:0">Connected, but the database is empty. Create records from any collection page or import JSON from the Database page.</div>'}
      </div>
    ` : ''}

    <div class="card">
      <div class="section-head">
        <div><h2>Live app status</h2><div class="hint">Source: <code class="inline-code">issakib.shop/api/app/config</code> with the official app signature headers</div></div>
        <a class="btn sm" href="#/config">Open Live Config</a>
      </div>
      ${cfgIsSnapshot ? `<div class="notice warn"><b>Showing a snapshot</b> fetched ${esc(fmtWhen(liveConfig.fetchedAt))} by the scheduled GitHub Action — this browser's direct request to issakib.shop failed (${esc(liveConfig.liveError || 'blocked')}).</div>` : ''}
      ${cfg ? `
        <div class="cfg-grid">
          <div class="cfg-card">
            <h3>Labels</h3>
            ${Object.entries(cfg.labels || {}).map(([k, v]) => `<div class="line"><span class="k">${esc(k)}</span><span class="v">${esc(v || '—')}</span></div>`).join('') || '<div class="muted">No labels</div>'}
          </div>
          <div class="cfg-card">
            <h3>Update</h3>
            <div class="line"><span class="k">enabled</span><span class="v">${cfg.update && cfg.update.on ? badge('ok', 'on') : badge('err', 'off')}</span></div>
            <div class="line"><span class="k">latest code</span><span class="v">${esc(cfg.update ? cfg.update.latest_code : '—')}</span></div>
            <div class="line"><span class="k">latest name</span><span class="v">${esc(cfg.update ? cfg.update.latest_name : '—')}</span></div>
            <div class="line"><span class="k">url</span><span class="v">${safeLink(cfg.update && cfg.update.url)}</span></div>
          </div>
          <div class="cfg-card">
            <h3>Engine</h3>
            <div class="line"><span class="k">TTS chars</span><span class="v">${esc(cfg.limits ? cfg.limits.tts_max_chars : '—')}</span></div>
            <div class="line"><span class="k">Cartesia model</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.model : '—')}</span></div>
            <div class="line"><span class="k">API version</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.ver : '—')}</span></div>
            <div class="line"><span class="k">language</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.lang : '—')}</span></div>
            <div class="line"><span class="k">server time</span><span class="v">${esc(fmtEpoch(cfg.server_time))}</span></div>
          </div>
        </div>
        ${cfg.busy_message ? `<div class="muted" style="margin-top:10px;font-size:12px"><b>Busy message:</b> ${esc(cfg.busy_message)}</div>` : ''}
      ` : `<div class="notice danger" style="margin:0">Live config unavailable: ${esc(cfgRes.error || 'unknown error')}. <button class="btn sm" id="dash-cfg-retry" type="button" style="margin-left:8px">Retry</button></div>`}
    </div>

    <div class="notice" style="margin-top:14px">
      <b>How this panel is wired:</b> the APK's real data backend is <code class="inline-code">issakib.shop</code> (Laravel API: <code class="inline-code">/api/app/config</code>, <code class="inline-code">/api/app/verify</code>, <code class="inline-code">/api/app/redeem</code>, …). Firebase project <code class="inline-code">issakib</code> is used by the APK for FCM and a locked RTDB. <b>Live App Config</b> and <b>Key Lookup</b> hit the real API; Firebase Data pages write directly to RTDB once an owner token is connected.
    </div>`;

  const bind = (id, fn) => { const el = view.querySelector('#' + id); if (el) el.onclick = fn; };
  bind('dash-refresh', () => renderRoute(true));
  bind('dash-fb-retry', async () => { await checkFirebase(true); renderRoute(true); });
  bind('dash-cfg-retry', async () => { await fetchLiveConfig(true); renderRoute(true); });
  bindLocked(view, () => renderRoute(true));
}

/* ============================================================
   LIVE APP CONFIG
   ============================================================ */
async function renderConfig(view) {
  view.innerHTML = loadingHtml('Fetching live app config…');
  let res = await fetchLiveConfig(false);
  paintConfig(view, res, false);

  view.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-cfg]');
    if (!btn) return;
    const act = btn.dataset.cfg;
    const cfg = res.data;
    if (act === 'refresh') {
      view.innerHTML = loadingHtml('Refreshing live app config…');
      res = await fetchLiveConfig(true);
      paintConfig(view, res, false);
    } else if (act === 'copy' && cfg) {
      const ok = await copyText(JSON.stringify(cfg, null, 2));
      toast(ok ? 'Config JSON copied' : 'Copy failed', ok ? 'info' : 'error');
    } else if (act === 'download' && cfg) {
      download(`issakib-app-config-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(cfg, null, 2));
      toast('Config JSON downloaded', 'info');
    } else if (act === 'snapshot' && cfg) {
      try {
        await dbSet('app_config_snapshot', { savedAt: Date.now(), savedBy: 'issakib-admin', config: cfg });
        logAction('App config snapshot saved', 'app_config_snapshot');
        toast('Snapshot saved to Firebase /app_config_snapshot');
      } catch (err) { toast(err.message || String(err), 'error'); }
    }
  });
}

function paintConfig(view, res, force) {
  const cfg = res.data;
  const connected = fb.status === 'connected';
  if (cfg) liveConfig.data = cfg;
  if (!cfg) {
    view.innerHTML = `<div class="section-head"><div><h2>Live App Config</h2><div class="hint">Source: <code class="inline-code">${esc(CFG.apiBase)}/api/app/config</code></div></div><button class="btn sm" data-cfg="refresh" type="button">Retry</button></div>
      <div class="notice danger">Could not load the live app config: ${esc(res.error || 'unknown error')}</div>`;
    return;
  }
  const update = cfg.update || {};
  const labels = Object.entries(cfg.labels || {});
  const links = Object.entries(cfg.links || {});
  const tutorials = Array.isArray(cfg.tutorials) ? cfg.tutorials : [];
  const ticker = Array.isArray(cfg.ticker) ? cfg.ticker : [];
  const srcLine = liveConfig.source === 'snapshot'
    ? `snapshot fetched ${esc(fmtWhen(liveConfig.fetchedAt))} by GitHub Actions`
    : `live fetch ${esc(fmtWhen(liveConfig.at))}${liveConfig.ms !== null && liveConfig.ms !== undefined ? ` · ${esc(liveConfig.ms)} ms` : ''}`;
  view.innerHTML = `
    <div class="section-head">
      <div>
        <h2>Live App Config</h2>
        <div class="hint">Read-only mirror of <code class="inline-code">${esc(CFG.apiBase)}/api/app/config</code> · ${srcLine}</div>
      </div>
      <div class="actions">
        <button class="btn sm" data-cfg="refresh" type="button">Refresh</button>
        <button class="btn sm" data-cfg="copy" type="button">Copy JSON</button>
        <button class="btn sm" data-cfg="download" type="button">Download</button>
        <button class="btn sm primary" data-cfg="snapshot" type="button" ${connected ? '' : 'disabled title="Connect Firebase first"'}>Store snapshot in Firebase</button>
      </div>
    </div>
    ${liveConfig.source === 'snapshot' ? `<div class="notice warn"><b>Showing the GitHub Actions snapshot</b> fetched ${esc(fmtWhen(liveConfig.fetchedAt))}. This browser's direct request to issakib.shop failed: ${esc(liveConfig.liveError || 'blocked')}. Press <b>Refresh</b> to retry the live call.</div>` : ''}
    ${res.error ? `<div class="notice warn">Showing the last cached copy — latest request failed: ${esc(res.error)}</div>` : ''}
    ${cfg.maintenance ? `<div class="notice warn"><b>Maintenance is ON.</b> Message: ${esc(cfg.maintenance_message || '—')}</div>` : ''}
    ${update.on ? `<div class="notice warn"><b>Force update is ON.</b> App code ${esc(CFG.versionCode)} vs latest code ${esc(update.latest_code)} (${esc(update.latest_name || '')}).</div>` : ''}
    ${!connected ? `<div class="notice">Firebase is not connected in this browser, so <b>Store snapshot</b> is disabled. <a href="#/setup">Connect in Setup →</a></div>` : ''}

    <div class="cfg-grid">
      <div class="cfg-card">
        <h3>Service status</h3>
        <div class="line"><span class="k">ok</span><span class="v">${badge(cfg.ok ? 'ok' : 'err', cfg.ok ? 'true' : 'false')}</span></div>
        <div class="line"><span class="k">maintenance</span><span class="v">${cfg.maintenance ? badge('warn', 'ON') : badge('ok', 'OFF')}</span></div>
        <div class="line"><span class="k">pool_ok</span><span class="v">${cfg.pool_ok ? badge('ok', 'true') : badge('err', 'false')}</span></div>
        <div class="line"><span class="k">server_time</span><span class="v">${esc(fmtEpoch(cfg.server_time))}</span></div>
        <div class="line"><span class="k">ticker items</span><span class="v">${ticker.length}</span></div>
        <div class="line"><span class="k">tutorials</span><span class="v">${tutorials.length}</span></div>
      </div>
      <div class="cfg-card">
        <h3>Update channel</h3>
        <div class="line"><span class="k">on</span><span class="v">${update.on ? badge('ok', 'on') : badge('err', 'off')}</span></div>
        <div class="line"><span class="k">latest_code</span><span class="v">${esc(update.latest_code ?? '—')}</span></div>
        <div class="line"><span class="k">latest_name</span><span class="v">${esc(update.latest_name || '—')}</span></div>
        <div class="line"><span class="k">url</span><span class="v">${safeLink(update.url)}</span></div>
        <div style="margin-top:8px"><div class="k muted" style="font-size:11px;margin-bottom:4px">message</div><div class="cfg-message">${esc(update.message || '—')}</div></div>
      </div>
      <div class="cfg-card">
        <h3>Limits & engine</h3>
        <div class="line"><span class="k">tts_max_chars</span><span class="v">${esc(cfg.limits ? cfg.limits.tts_max_chars : '—')}</span></div>
        <div class="line"><span class="k">cartesia.model</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.model : '—')}</span></div>
        <div class="line"><span class="k">cartesia.ver</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.ver : '—')}</span></div>
        <div class="line"><span class="k">cartesia.lang</span><span class="v">${esc(cfg.cartesia ? cfg.cartesia.lang : '—')}</span></div>
        <div class="line"><span class="k">message</span><span class="v">${esc(cfg.message || '—')}</span></div>
        <div style="margin-top:8px"><div class="k muted" style="font-size:11px;margin-bottom:4px">busy_message</div><div class="cfg-message">${esc(cfg.busy_message || '—')}</div></div>
      </div>
      <div class="cfg-card">
        <h3>Labels</h3>
        ${labels.length ? labels.map(([k, v]) => `<div class="line"><span class="k">${esc(k)}</span><span class="v">${esc(v || '—')}</span></div>`).join('') : '<div class="muted">No labels</div>'}
      </div>
      <div class="cfg-card">
        <h3>Links</h3>
        ${links.length ? links.map(([k, v]) => `<div class="line"><span class="k">${esc(k)}</span><span class="v">${safeLink(v)}</span></div>`).join('') : '<div class="muted">No links</div>'}
      </div>
      <div class="cfg-card">
        <h3>Tutorials</h3>
        ${tutorials.length ? tutorials.map((t) => `<div style="padding:7px 0;border-bottom:1px dashed #18263d">
          <div style="font-weight:700;font-size:12.5px">${esc(t.title_en || t.title || 'Tutorial')}</div>
          <div class="muted" style="font-size:11.5px;margin-top:2px">${esc(t.title || '')}</div>
          <div class="line" style="border:none;padding:4px 0 0"><span class="k">type</span><span class="v">${esc(t.type || '—')}${t.ratio ? ' · ' + esc(t.ratio) : ''}</span></div>
          <div class="line" style="border:none;padding:2px 0 0"><span class="k">video_id</span><span class="v">${t.video_id ? `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(t.video_id)}" target="_blank" rel="noopener" style="color:var(--accent)">${esc(t.video_id)} ↗</a>` : '<span class="dim">—</span>'}</span></div>
          ${t.url ? `<div class="line" style="border:none;padding:2px 0 0"><span class="k">url</span><span class="v">${safeLink(t.url)}</span></div>` : ''}
        </div>`).join('') : '<div class="muted">No tutorials</div>'}
      </div>
      <div class="cfg-card">
        <h3>Ticker</h3>
        ${ticker.length ? `<div class="cfg-message" style="margin-top:0">${esc(JSON.stringify(ticker, null, 2))}</div>` : '<div class="muted">No ticker entries</div>'}
      </div>
      <div class="cfg-card">
        <h3>Raw fields</h3>
        <div class="line"><span class="k">server_now</span><span class="v">${esc(new Date().toLocaleString())}</span></div>
        <div class="line"><span class="k">config age</span><span class="v">${esc(liveConfig.at ? Math.max(0, Math.round((Date.now() - liveConfig.at) / 1000)) + 's' : '—')}</span></div>
        <div class="line"><span class="k">source</span><span class="v">${esc(CFG.apiBase)}</span></div>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="section-head"><div><h2>Raw config JSON</h2><div class="hint">Exact response from the app API</div></div></div>
      <pre class="json-view">${esc(JSON.stringify(cfg, null, 2))}</pre>
    </div>`;
}

/* ============================================================
   KEY LOOKUP (live issakib.shop API)
   ============================================================ */
const VERIFY_LABELS = {
  invalid_key: 'invalid key', expired: 'expired', device_locked: 'device locked',
  update_required: 'update required', maintenance: 'maintenance', session: 'session expired',
  rate_limited: 'rate limited',
};
function verifySummary(r) {
  if (r.pending) return { cls: 'info', label: 'checking…', detail: 'waiting for API response' };
  if (r.skipped) return { cls: 'neutral', label: 'skipped', detail: 'not checked — API rate limit reached' };
  if (r.error) return { cls: 'err', label: 'network error', detail: r.error };
  const d = r.data || {};
  if (d.ok) {
    const k = d.key || {};
    const parts = [];
    if (k.kind) parts.push(String(k.kind));
    if (k.unlimited) parts.push('unlimited credits');
    else if (k.credits !== undefined) parts.push(String(k.credits) + ' credits');
    if (k.no_expiry) parts.push('no expiry');
    else if (k.expires_epoch) parts.push('expires ' + fmtEpoch(k.expires_epoch));
    if (k.sess_exp) parts.push('session ' + fmtEpoch(k.sess_exp));
    if (d.voices && Array.isArray(d.voices)) parts.push(d.voices.length + ' voices');
    return { cls: 'ok', label: 'valid', detail: parts.join(' · ') || 'key accepted' };
  }
  const code = d.code || (r.http === 429 ? 'rate_limited' : '');
  const cls = code === 'invalid_key' ? 'err' : ['expired', 'device_locked', 'maintenance', 'update_required', 'rate_limited'].includes(code) ? 'warn' : (r.http && r.http >= 500 ? 'err' : 'neutral');
  return { cls, label: VERIFY_LABELS[code] || code || ('HTTP ' + r.http), detail: d.error || d.message || ('HTTP ' + r.http) };
}

async function renderLookup(view) {
  const cached = sessionStorage.getItem('issakib_lookup_input') || '';
  view.innerHTML = `
    <div class="section-head">
      <div><h2>Key Lookup</h2><div class="hint">Check license keys against the real app API <code class="inline-code">${esc(CFG.apiBase)}/api/app/verify</code></div></div>
    </div>
    <div class="card">
      <div class="notice warn">Live requests to <code class="inline-code">/api/app/verify</code> are rate limited (20/min per IP) and each key is checked from this browser's device hash. A key bound to another phone may answer <b>device_locked</b> — that still confirms the key exists.</div>
      <label for="lookup-keys" style="display:block;font-size:11px;font-weight:700;color:var(--muted);margin-bottom:5px;text-transform:uppercase;letter-spacing:.5px">Keys — one per line (or space separated)</label>
      <textarea class="input code-area" id="lookup-keys" style="min-height:140px" spellcheck="false" placeholder="ISFF-XXXX-XXXX-XXXX&#10;ISFF-YYYY-YYYY-YYYY">${esc(cached)}</textarea>
      <div class="toolbar" style="margin:10px 0 0">
        <button class="btn primary" id="lookup-run" type="button">Verify keys</button>
        <button class="btn" id="lookup-clear" type="button">Clear</button>
        <span class="spacer"></span>
        <span class="hint muted" id="lookup-hint">Up to 20 keys per batch · 1 request per key</span>
      </div>
    </div>
    <div class="lookup-result" id="lookup-result"></div>`;
  const textarea = view.querySelector('#lookup-keys');
  const runBtn = view.querySelector('#lookup-run');
  const resultEl = view.querySelector('#lookup-result');
  let results = [];

  function resultTableHtml() {
    if (!results.length) return '<div class="empty"><strong>No keys checked yet</strong>Paste one or more keys above and press Verify keys. The API response is shown as-is, with credits, plan kind and expiry parsed when valid.</div>';
    const netErr = results.find((r) => r.error);
    const netBanner = netErr ? `<div class="notice warn"><b>Could not reach ${esc(CFG.apiBase)} directly from this browser</b> (${esc(netErr.error)}). The host runs bot protection that can reject cross-origin calls from some networks or IPs, and Key Lookup needs a direct call. Wait a minute or try another network — <b>Live App Config</b> still works via the GitHub Actions snapshot.</div>` : '';
    return `${netBanner}<div class="table-wrap"><table>
      <thead><tr><th>Key</th><th>Result</th><th>Details</th><th>HTTP</th><th>Actions</th></tr></thead>
      <tbody>${results.map((r, i) => {
        const s = verifySummary(r);
        return `<tr data-i="${i}">
          <td><span class="key-cell"><span class="mono">${esc(r.key)}</span><button type="button" class="copy-btn" data-copy="${esc(r.key)}" title="Copy key">⧉</button></span></td>
          <td>${badge(s.cls, s.label)}</td>
          <td><span title="${esc(s.detail)}">${esc(truncate(s.detail, 72))}</span></td>
          <td class="mono muted">${r.pending || r.skipped ? '—' : esc(r.http || (r.error ? 'ERR' : '—'))}</td>
          <td>${r.pending ? '' : `<button type="button" class="btn sm" data-detail="${i}">Details</button>`}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div>`;
  }
  function paintResults() { resultEl.innerHTML = resultTableHtml(); }

  resultEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-detail]');
    if (!btn) return;
    const r = results[Number(btn.dataset.detail)];
    if (!r) return;
    const d = r.data || {};
    const k = d.key || {};
    const s = verifySummary(r);
    openModal({
      title: 'Key check — ' + r.key,
      wide: true,
      body: `
        <div class="key-detail-grid">
          <div class="line"><span class="k">key</span><span class="v mono">${esc(r.key)}</span></div>
          <div class="line"><span class="k">result</span><span class="v">${badge(s.cls, s.label)}</span></div>
          <div class="line"><span class="k">HTTP status</span><span class="v">${esc(r.http || '—')}</span></div>
          <div class="line"><span class="k">message</span><span class="v">${esc(d.error || d.message || r.error || '—')}</span></div>
          <div class="line"><span class="k">kind</span><span class="v">${esc(k.kind || '—')}</span></div>
          <div class="line"><span class="k">credits</span><span class="v">${k.unlimited ? '∞ unlimited' : esc(k.credits ?? '—')}</span></div>
          <div class="line"><span class="k">expires</span><span class="v">${k.no_expiry ? 'never' : esc(k.expires_epoch ? fmtEpoch(k.expires_epoch) : '—')}</span></div>
          <div class="line"><span class="k">session expires</span><span class="v">${esc(k.sess_exp ? fmtEpoch(k.sess_exp) : '—')}</span></div>
          <div class="line"><span class="k">server time</span><span class="v">${esc(k.server_time ? fmtEpoch(k.server_time) : '—')}</span></div>
        </div>
        <div class="form-section-title">Raw API response</div>
        <pre class="json-view">${esc(r.data ? JSON.stringify(r.data, null, 2) : (r.text || r.error || 'no response body'))}</pre>`,
      foot: `<button type="button" class="btn" data-close>Close</button>`,
    });
  });

  runBtn.onclick = async () => {
    const raw = textarea.value.split(/\s+/).map((s) => s.trim()).filter(Boolean);
    let keys = [];
    raw.forEach((k) => { const n = normalizeKey(k); if (n && !keys.includes(n)) keys.push(n); });
    if (!keys.length) { toast('Enter at least one key', 'error'); textarea.focus(); return; }
    let capped = false;
    if (keys.length > 20) { keys = keys.slice(0, 20); capped = true; }
    sessionStorage.setItem('issakib_lookup_input', textarea.value);
    results = keys.map((k) => ({ key: k, pending: true }));
    paintResults();
    runBtn.disabled = true; runBtn.textContent = 'Verifying…';
    for (let i = 0; i < results.length; i++) {
      const key = results[i].key;
      const r = await verifyLicenseKey(key);
      results[i] = { key, ...r };
      paintResults();
      if (r.http === 429) {
        for (let j = i + 1; j < results.length; j++) results[j] = { key: results[j].key, skipped: true };
        paintResults();
        toast('Rate limit reached (20/min) — remaining keys were skipped', 'error');
        break;
      }
      if (i < results.length - 1) await new Promise((res) => setTimeout(res, 180));
    }
    runBtn.disabled = false; runBtn.textContent = 'Verify keys';
    if (capped) toast('API limit is 20/min — checked the first 20 keys', 'info');
  };
  runBtn.disabled = false; runBtn.textContent = 'Verify keys';
  paintResults();

  view.querySelector('#lookup-clear').onclick = () => {
    textarea.value = ''; sessionStorage.removeItem('issakib_lookup_input'); results = []; paintResults(); runBtn.disabled = false; runBtn.textContent = 'Verify keys';
  };
}
