/* ============================================================
   IS FF VOICE — issakib admin panel :: system pages
   Setup · Activity Logs · Raw Database editor
   ============================================================ */

/* ============================================================
   SETUP
   ============================================================ */
async function renderSetup(view) {
  view.innerHTML = loadingHtml('Checking connection…');
  await checkFirebase(false);
  const hasToken = !!getToken();
  const connected = fb.status === 'connected';
  const statusCls = connected ? 'ok' : fb.status === 'locked' ? 'warn' : 'danger';
  const statusText = connected
    ? `<b>Connected.</b> Root nodes: ${fb.keys.length}${fb.latencyMs !== null ? ` · ${fb.latencyMs} ms` : ''}.`
    : fb.status === 'locked'
      ? `<b>Locked — 401 Permission denied.</b> ${hasToken ? 'The saved token was rejected or expired. Replace it below.' : 'No token saved yet. Paste an owner token below.'}`
      : `<b>Connection error:</b> ${esc(fb.error || 'unknown error')}`;
  const tokenTail = hasToken ? `Saved token ends with …${esc(getToken().slice(-6))}. Leave blank to keep it.` : 'No token saved in this browser.';
  const apiPill = apiState.ok === 'live' ? badge('ok', 'online')
    : apiState.ok === 'snapshot' ? badge('warn', 'snapshot fallback')
      : apiState.ok === false ? badge('err', 'direct request blocked')
        : badge('neutral', 'not checked');

  view.innerHTML = `
    <div class="section-head">
      <div><h2>Connection Setup</h2><div class="hint">Firebase project <code class="inline-code">${esc(CFG.projectId)}</code> + live app API <code class="inline-code">${esc(CFG.apiBase)}</code></div></div>
    </div>

    <div class="setup-grid">
      <div class="card">
        <div class="section-head">
          <div><h2>Firebase RTDB connection</h2><div class="hint">Token is stored in this browser only (localStorage)</div></div>
          ${badge(connected ? 'ok' : fb.status === 'locked' ? 'warn' : 'err', fb.status)}
        </div>
        <div class="notice ${statusCls}">${statusText}</div>
        <div class="form-grid">
          ${selectField('Token type', 'setup-type', getTokenType(), TOKEN_TYPE_OPTIONS, { help: 'Auto works for ya29. OAuth tokens, ID tokens and database secrets.' })}
          ${field('Current token', 'setup-token-tail', hasToken ? '••••••' + getToken().slice(-6) : 'none', { attrs: 'disabled' })}
          ${field('New token / database secret', 'setup-token', '', { type: 'password', full: true, placeholder: hasToken ? 'Leave blank to keep the saved token' : 'Paste OAuth access token / ID token / database secret', help: tokenTail })}
        </div>
        <div class="form-actions" style="justify-content:flex-start">
          <button class="btn primary" id="setup-save" type="button">Save &amp; Test</button>
          <button class="btn" id="setup-test" type="button">Test current</button>
          <button class="btn danger" id="setup-remove" type="button" ${hasToken ? '' : 'disabled'}>Remove token</button>
        </div>
      </div>

      <div class="card">
        <div class="section-head"><div><h2>Firebase project</h2><div class="hint">Supplied Android app config</div></div></div>
        ${kvLine('project_id', `<code class="inline-code">${esc(CFG.projectId)}</code>`)}
        ${kvLine('databaseURL', `<code class="inline-code">${esc(CFG.databaseURL)}</code>`)}
        ${kvLine('storageBucket', `<code class="inline-code">${esc(CFG.storageBucket)}</code>`)}
        ${kvLine('google_app_id', `<code class="inline-code">${esc(CFG.appId)}</code>`)}
        ${kvLine('gcm_defaultSenderId', `<code class="inline-code">${esc(CFG.senderId)}</code>`)}
        ${kvLine('google_api_key', `<code class="inline-code">${esc(CFG.apiKey.slice(0, 12))}…${esc(CFG.apiKey.slice(-6))}</code>`)}
        ${kvLine('package', `<code class="inline-code">${esc(CFG.packageName)}</code>`)}
        ${kvLine('app version', `v${esc(CFG.versionName)} · code ${esc(CFG.versionCode)}`)}
        ${kvLine('APK cert SHA-256', `<code class="inline-code">${esc(CFG.appSig)}</code>`)}
      </div>
    </div>

    <div class="card">
      <div class="section-head"><div><h2>How to get an owner token</h2><div class="hint">The database rejects unauthenticated reads and writes (401)</div></div></div>
      <ol class="steps">
        <li><b>Google OAuth Playground (recommended, 2 minutes):</b> open <a href="https://developers.google.com/oauthplayground/" target="_blank" rel="noopener" style="color:var(--accent)">developers.google.com/oauthplayground</a> → in Step 1 paste scope <code>https://www.googleapis.com/auth/firebase.database</code> → Authorize APIs → sign in with a Google account that can access project <code>issakib</code> → Step 2 “Exchange authorization code for tokens” → copy the <b>Access token</b> (starts with <code>ya29.</code>) and paste it above.</li>
        <li><b>Legacy database secret:</b> open <a href="https://console.firebase.google.com/project/issakib/settings/serviceaccounts/databasesecrets" target="_blank" rel="noopener" style="color:var(--accent)">Firebase Console → Project settings → Service accounts → Database secrets</a> → show/copy a secret for <code>issakib-default-rtdb</code> → paste above with type <b>Database secret</b>. If the page does not list secrets, use the OAuth route.</li>
        <li><b>gcloud on a desktop:</b> <code>gcloud auth login</code> then <code>gcloud auth print-access-token</code> → paste the token above.</li>
        <li><b>Token lifetime:</b> OAuth access tokens usually expire after ~1 hour. When the top pill turns amber (<b>firebase locked</b>), come back here and paste a fresh token. A database secret does not expire.</li>
        <li><b>Rules note:</b> the panel uses REST with the token in the query string, exactly like the Firebase SDK does under the hood. It does not change or bypass security rules. <code class="inline-code">auth=</code> is used for ID tokens / secrets and <code class="inline-code">access_token=</code> for OAuth tokens (auto-detected).</li>
      </ol>
      <div class="notice warn" style="margin:12px 0 0">The panel is a static GitHub Pages site, so nothing is stored server-side. Only paste tokens on this page when you trust the device/browser you are using; remove the token when you are done on a shared device.</div>
    </div>

    <div class="card">
      <div class="section-head">
        <div><h2>Live app API (issakib.shop)</h2><div class="hint">Used by Live App Config and Key Lookup — no Firebase token needed</div></div>
        ${apiPill}
      </div>
      <div class="notice">The APK's data backend is <code class="inline-code">https://issakib.shop</code>. Its endpoints require the official app headers. This panel reconstructs them from the published IS FF VOICE APK (v${esc(CFG.versionName)}, code ${esc(CFG.versionCode)}):</div>
      ${kvLine('X-App-Version', `<code class="inline-code">${esc(CFG.versionCode)}</code>`)}
      ${kvLine('X-Lang', `<code class="inline-code">en</code>`)}
      ${kvLine('X-Device', `<code class="inline-code">${esc(getDevice())}</code>`)}
      ${kvLine('X-App-Sig', `<code class="inline-code">${esc(CFG.appSig)}</code>`)}
      ${kvLine('X-Key', 'sent by Key Lookup only (the normalized license key)')}
      <div class="notice warn" style="margin-top:12px"><b>If the direct request is blocked</b> (the host runs bot protection that can reject cross-origin browser calls): <b>Live App Config</b> falls back to <code class="inline-code">data/config.json</code>, refreshed every 30 minutes by the GitHub Actions workflow <code class="inline-code">.github/workflows/config-snapshot.yml</code>. <b>Key Lookup</b> always needs a direct call from this browser; if it fails, retry after a minute or from another network.</div>
      <div class="form-actions" style="justify-content:flex-start">
        <button class="btn" id="setup-api-test" type="button">Test live config request</button>
        <button class="btn" id="setup-lookup" type="button">Open Key Lookup</button>
      </div>
    </div>`;

  const saveBtn = view.querySelector('#setup-save');
  saveBtn.onclick = async () => {
    const input = view.querySelector('#setup-token');
    const newToken = (input.value || '').trim();
    const type = view.querySelector('#setup-type').value || 'auto';
    if (!newToken && !hasToken) { toast('Paste a token or database secret first', 'error'); input.focus(); return; }
    if (newToken) saveToken(newToken, type); else storage.set(TOKEN_TYPE_KEY, type);
    saveBtn.disabled = true; saveBtn.textContent = 'Testing…';
    const res = await checkFirebase(true);
    saveBtn.disabled = false; saveBtn.textContent = 'Save & Test';
    if (res.status === 'connected') toast('Firebase connected');
    else toast('Saved, but connection failed: ' + res.error, 'error');
    renderRoute(true);
  };
  view.querySelector('#setup-test').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Testing…';
    const res = await checkFirebase(true);
    btn.disabled = false; btn.textContent = 'Test current';
    toast(res.status === 'connected' ? 'Firebase connected' : 'Connection failed: ' + res.error, res.status === 'connected' ? 'success' : 'error');
    renderRoute(true);
  };
  view.querySelector('#setup-remove').onclick = async () => {
    const ok = await confirmDialog('Remove the saved Firebase token from this browser?', { okText: 'Remove token' });
    if (!ok) return;
    clearToken();
    await checkFirebase(true);
    toast('Token removed', 'info');
    renderRoute(true);
  };
  view.querySelector('#setup-api-test').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Testing…';
    const r = await fetchLiveConfig(true);
    btn.disabled = false; btn.textContent = 'Test live config request';
    if (r.data && liveConfig.source === 'live') toast(`App API online — ${r.data.labels ? r.data.labels.title || 'IS FF VOICE' : 'config ok'}`, 'success');
    else if (r.data) toast('Direct request blocked — snapshot data is shown instead', 'info');
    else toast('App API test failed: ' + (r.error || 'unknown error'), 'error');
    renderRoute(true);
  };
  view.querySelector('#setup-lookup').onclick = () => { location.hash = '#/lookup'; };
}

/* ============================================================
   ACTIVITY LOGS (local to this browser)
   ============================================================ */
function renderActivity(view) {
  const paint = () => {
    const logs = readLogs();
    view.innerHTML = `
      <div class="section-head">
        <div><h2>Activity Logs</h2><div class="hint">Panel actions recorded in this browser only (max 400 entries)</div></div>
        <button class="btn danger sm" id="act-clear" type="button" ${logs.length ? '' : 'disabled'}>Clear all logs</button>
      </div>
      ${logs.length ? `<div class="table-wrap"><table>
        <thead><tr><th>When</th><th>Action</th><th>Target</th><th>By</th><th>Actions</th></tr></thead>
        <tbody>${logs.map((l, i) => `<tr>
          <td class="nowrap muted">${esc(fmtWhen(l.ts))}</td>
          <td><strong>${esc(l.action || '—')}</strong></td>
          <td class="mono muted"><span title="${esc(l.target || '')}">${esc(truncate(l.target || '—', 58))}</span></td>
          <td class="dim">${esc(l.by || 'admin')}</td>
          <td><button type="button" class="btn sm danger" data-log="${i}">Delete</button></td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="empty"><strong>No activity yet</strong>Creating, editing or deleting Firebase records and storing config snapshots will show up here.</div>`}`;
    const clear = view.querySelector('#act-clear');
    if (clear) clear.onclick = async () => {
      const ok = await confirmDialog('Clear all locally recorded activity logs?', { okText: 'Clear logs' });
      if (!ok) return;
      storage.del(LOG_KEY);
      toast('Activity logs cleared', 'info');
      paint();
    };
    view.querySelectorAll('[data-log]').forEach((b) => {
      b.onclick = () => {
        const logs = readLogs();
        logs.splice(Number(b.dataset.log), 1);
        storage.set(LOG_KEY, JSON.stringify(logs));
        paint();
      };
    });
  };
  paint();
}

/* ============================================================
   RAW DATABASE EDITOR
   ============================================================ */
const RAW_SHORTCUTS = ['keys', 'users', 'voices', 'coupons', 'push_tokens', 'reports', 'notices', 'config', 'app_config_snapshot', 'admin_activity'];

async function renderRaw(view) {
  if (!(await ensureFirebase())) {
    view.innerHTML = lockedCardHtml(fb.error);
    bindLocked(view);
    return;
  }
  let rootKeys = Array.isArray(fb.keys) ? fb.keys : [];
  try { const root = await dbShallow(''); rootKeys = Object.keys(root || {}); fb.keys = rootKeys; } catch (e) {}
  const chips = Array.from(new Set([...RAW_SHORTCUTS, ...rootKeys]));
  const defaultPath = rootKeys.includes('keys') ? 'keys' : (rootKeys[0] || 'keys');

  view.innerHTML = `
    <div class="section-head">
      <div><h2>Database Editor</h2><div class="hint">Raw JSON read / write to <code class="inline-code">${esc(DB.replace('https://', ''))}</code></div></div>
    </div>
    <div class="notice warn">Advanced: saving overwrites the entire node at the chosen path; deleting removes it and cannot be undone. The root node is shown as shortcuts below.</div>
    <div class="card">
      <div class="section-head"><div><h2>JSON node</h2><div class="hint">Root keys: ${rootKeys.length ? esc(rootKeys.join(', ')) : 'database is empty'}</div></div></div>
      <div class="filter-chips" id="raw-chips" style="margin-bottom:12px">${chips.map((k) => `<button type="button" class="chip" data-node="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <div class="toolbar">
        <input class="input" id="raw-path" placeholder="path e.g. keys/-NxYz… or app_config_snapshot" value="${esc(defaultPath)}" style="flex:1;min-width:220px" spellcheck="false">
        <button class="btn" id="raw-load" type="button">Load</button>
        <button class="btn" id="raw-format" type="button">Format</button>
        <button class="btn" id="raw-copy" type="button">Copy</button>
        <button class="btn primary" id="raw-save" type="button">Save JSON</button>
        <button class="btn danger" id="raw-delete" type="button">Delete Node</button>
      </div>
      <textarea class="input code-area" id="raw-json" spellcheck="false" placeholder="Load a node to see its JSON…"></textarea>
      <div class="help muted" id="raw-status" style="margin-top:8px">Ready.</div>
    </div>`;

  const statusEl = view.querySelector('#raw-status');
  const area = view.querySelector('#raw-json');
  const pathEl = view.querySelector('#raw-path');
  const getPath = () => pathEl.value.trim().replace(/^\/+|\/+$/g, '');

  async function loadPath() {
    const path = getPath();
    if (!path) { toast('Enter a path', 'error'); return; }
    statusEl.textContent = 'Loading ' + path + '…';
    try {
      const data = await dbGet(path);
      area.value = data === null || data === undefined ? 'null' : JSON.stringify(data, null, 2);
      statusEl.textContent = `Loaded ${path} · ${new Date().toLocaleTimeString()}${data === null || data === undefined ? ' · node is empty' : ''}`;
    } catch (e) {
      statusEl.textContent = 'Load failed: ' + e.message;
      toast(e.message || String(e), 'error');
      if (e.status === 401 || e.status === 403) { view.innerHTML = lockedCardHtml(e.message); bindLocked(view); }
    }
  }

  view.querySelector('#raw-chips').onclick = (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    pathEl.value = chip.dataset.node;
    loadPath();
  };
  view.querySelector('#raw-load').onclick = loadPath;
  pathEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') loadPath(); });
  view.querySelector('#raw-format').onclick = () => {
    try { area.value = JSON.stringify(JSON.parse(area.value), null, 2); statusEl.textContent = 'Formatted' + (getPath() ? ' ' + getPath() : ''); }
    catch (e) { toast('Invalid JSON: ' + e.message, 'error'); }
  };
  view.querySelector('#raw-copy').onclick = async () => {
    const ok = await copyText(area.value);
    toast(ok ? 'JSON copied' : 'Copy failed', ok ? 'info' : 'error');
  };
  view.querySelector('#raw-save').onclick = async () => {
    const path = getPath();
    if (!path) { toast('Enter a path', 'error'); return; }
    let data;
    try { data = JSON.parse(area.value); } catch (e) { toast('Invalid JSON: ' + e.message, 'error'); return; }
    const ok = await confirmDialog(`Overwrite the entire "${path}" node with this JSON?`, { danger: true, okText: 'Save Node' });
    if (!ok) return;
    statusEl.textContent = 'Saving ' + path + '…';
    try {
      await dbSet(path, data);
      logAction('Raw DB saved', path);
      clearCache(path.split('/')[0]);
      statusEl.textContent = `Saved ${path} · ${new Date().toLocaleTimeString()}`;
      toast('Saved ' + path);
      checkFirebase(true).catch(() => {});
    } catch (e) {
      statusEl.textContent = 'Save failed: ' + e.message;
      toast(e.message || String(e), 'error');
    }
  };
  view.querySelector('#raw-delete').onclick = async () => {
    const path = getPath();
    if (!path) { toast('Enter a path', 'error'); return; }
    const ok = await confirmDialog(`Delete the entire "${path}" node? This cannot be undone.`, { danger: true, okText: 'Delete Node' });
    if (!ok) return;
    try {
      await dbDel(path);
      logAction('Raw DB deleted', path);
      clearCache(path.split('/')[0]);
      area.value = '';
      statusEl.textContent = 'Deleted ' + path + ' · ' + new Date().toLocaleTimeString();
      toast('Deleted ' + path);
      checkFirebase(true).catch(() => {});
    } catch (e) {
      statusEl.textContent = 'Delete failed: ' + e.message;
      toast(e.message || String(e), 'error');
    }
  };
  loadPath();
}
