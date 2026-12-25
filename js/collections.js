/* ============================================================
   IS FF VOICE — issakib admin panel :: Firebase collections
   Generic CRUD engine + schema presets for IS FF VOICE data.
   ============================================================ */

const COLLECTION_ROUTES = ['keys', 'users', 'voices', 'coupons', 'push-tokens', 'reports', 'notices'];

const COLLECTIONS = {
  keys: {
    node: 'keys', title: 'License Keys', singular: 'Key',
    desc: 'License records under Firebase /keys. These are independent of the issakib.shop server database — use Key Lookup to verify a live key against the app API.',
    statusField: 'status', columns: ['key', 'status', 'plan', 'credits', 'expiresAt'],
    search: ['key', 'status', 'plan', 'device', 'note'],
    fields: [
      { name: 'key', label: 'License key', type: 'text', required: true, full: true, mono: true, placeholder: 'ISFF-XXXX-XXXX-XXXX' },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'expired', 'disabled'] },
      { name: 'plan', label: 'Plan', type: 'text', placeholder: 'monthly / lifetime / trial' },
      { name: 'credits', label: 'Credits', type: 'number', default: 0 },
      { name: 'unlimited', label: 'Unlimited credits', type: 'checkbox', hint: 'Unlimited' },
      { name: 'no_expiry', label: 'No expiry', type: 'checkbox', hint: 'Never expires' },
      { name: 'expiresAt', label: 'Expires at', type: 'text', format: 'when', placeholder: '2027-01-31 or epoch' },
      { name: 'device', label: 'Bound device', type: 'text', mono: true, placeholder: 'device hash' },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  users: {
    node: 'users', title: 'Users', singular: 'User',
    desc: 'App users under Firebase /users. Field names match the app account conventions (name, contact, plan, credits, device).',
    statusField: 'status', columns: ['name', 'contact', 'status', 'plan', 'credits'],
    search: ['name', 'contact', 'email', 'phone', 'device', 'plan', 'status', 'note'],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'contact', label: 'Contact', type: 'text', placeholder: 'phone / telegram / id' },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'banned'] },
      { name: 'plan', label: 'Plan', type: 'text', placeholder: 'free / premium' },
      { name: 'credits', label: 'Credits', type: 'number', default: 0 },
      { name: 'device', label: 'Device', type: 'text', mono: true },
      { name: 'createdAt', label: 'Created at', type: 'text', format: 'when' },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  voices: {
    node: 'voices', title: 'Voice Cards', singular: 'Voice',
    desc: 'Voice cards stored under Firebase /voices (name + Cartesia voice_id + model defaults sonic-3.6 / 2026-08-14 / bn).',
    statusField: 'enabled', trueLabel: 'enabled', falseLabel: 'disabled',
    columns: ['name', 'voice_id', 'model', 'lang', 'enabled'],
    search: ['name', 'voice_id', 'model', 'lang', 'note'],
    fields: [
      { name: 'name', label: 'Display name', type: 'text', required: true },
      { name: 'voice_id', label: 'Voice ID', type: 'text', required: true, mono: true, full: true, placeholder: 'Cartesia voice UUID' },
      { name: 'model', label: 'Model', type: 'text', default: 'sonic-3.6' },
      { name: 'ver', label: 'API version', type: 'text', default: '2026-08-14' },
      { name: 'lang', label: 'Language', type: 'text', default: 'bn' },
      { name: 'sort', label: 'Sort order', type: 'number', default: 0 },
      { name: 'enabled', label: 'Enabled', type: 'checkbox', hint: 'Enabled in app voice list', default: true },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  coupons: {
    node: 'coupons', title: 'Coupons & Redeem Codes', singular: 'Coupon',
    desc: 'Redeem codes for credit top-ups or plan extension under Firebase /coupons (type: credit or time).',
    statusField: 'active', trueLabel: 'active', falseLabel: 'inactive',
    columns: ['code', 'type', 'amount', 'uses_left', 'active', 'expiresAt'],
    search: ['code', 'type', 'note'],
    fields: [
      { name: 'code', label: 'Coupon code', type: 'text', required: true, full: true, mono: true, placeholder: 'ISFF-CREDIT-XXXX' },
      { name: 'type', label: 'Type', type: 'select', options: ['credit', 'time'] },
      { name: 'amount', label: 'Amount', type: 'number', default: 0, help: 'Credits for credit type, days for time type' },
      { name: 'uses_left', label: 'Uses left', type: 'number', default: 1 },
      { name: 'active', label: 'Active', type: 'checkbox', hint: 'Active', default: true },
      { name: 'expiresAt', label: 'Expires at', type: 'text', format: 'when' },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  'push-tokens': {
    node: 'push_tokens', title: 'Push Tokens', singular: 'Token',
    desc: 'FCM registration tokens collected from installed apps under Firebase /push_tokens.',
    statusField: 'active', trueLabel: 'active', falseLabel: 'inactive',
    columns: ['token', 'platform', 'device', 'active'],
    search: ['token', 'platform', 'device', 'note'],
    fields: [
      { name: 'token', label: 'FCM token', type: 'text', required: true, full: true, mono: true, placeholder: 'long device registration token' },
      { name: 'platform', label: 'Platform', type: 'select', options: ['android', 'ios', 'web'], default: 'android' },
      { name: 'device', label: 'Device', type: 'text', mono: true },
      { name: 'active', label: 'Active', type: 'checkbox', hint: 'Active', default: true },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  reports: {
    node: 'reports', title: 'Own-Key Reports', singular: 'Report',
    desc: 'Reports submitted from the app under Firebase /reports when users add their own Cartesia API keys.',
    statusField: 'status', columns: ['key', 'api_key', 'device', 'status', 'createdAt'],
    search: ['key', 'api_key', 'device', 'status', 'note'],
    fields: [
      { name: 'key', label: 'License key', type: 'text', mono: true },
      { name: 'status', label: 'Status', type: 'select', options: ['new', 'reviewing', 'resolved', 'dismissed'], default: 'new' },
      { name: 'api_key', label: 'Own API key', type: 'text', mono: true, full: true },
      { name: 'device', label: 'Device', type: 'text', mono: true },
      { name: 'createdAt', label: 'Created at', type: 'text', format: 'when' },
      { name: 'note', label: 'Note', type: 'textarea', rows: 3 },
    ],
  },
  notices: {
    node: 'notices', title: 'Notices', singular: 'Notice',
    desc: 'Push / in-app notices under Firebase /notices (title + body + optional URL, matching the FCM payload fields).',
    statusField: 'active', trueLabel: 'active', falseLabel: 'inactive',
    columns: ['title', 'audience', 'active', 'createdAt'],
    search: ['title', 'body', 'url', 'audience'],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'audience', label: 'Audience', type: 'select', options: [['all', 'All users'], ['active', 'Active keys only']], default: 'all' },
      { name: 'active', label: 'Active', type: 'checkbox', hint: 'Active', default: true },
      { name: 'url', label: 'Action URL', type: 'text', full: true, placeholder: 'https://t.me/issakib' },
      { name: 'body', label: 'Body', type: 'textarea', rows: 4 },
      { name: 'createdAt', label: 'Created at', type: 'text', format: 'when' },
    ],
  },
};

function statusLabelFor(def, value) {
  if (value === true || value === 'true') return def.trueLabel || 'enabled';
  if (value === false || value === 'false') return def.falseLabel || 'disabled';
  return String(value ?? '').toLowerCase();
}
function statusBadgeFor(def, value) {
  const raw = value === true || value === 'true' ? 'true' : value === false || value === 'false' ? 'false' : String(value ?? '').toLowerCase();
  return badge(statusClass(raw), statusLabelFor(def, value));
}

function renderFormField(f, value, prefix) {
  const id = `${prefix}-${f.name}`;
  const val = (value === undefined || value === null) ? (f.default ?? '') : value;
  if (f.type === 'textarea') return textareaField(f.label, id, val, { rows: f.rows || 4, placeholder: f.placeholder || '', help: f.help || '' });
  if (f.type === 'select') return selectField(f.label, id, val, f.options || [], { full: f.full, help: f.help || '' });
  if (f.type === 'checkbox') {
    return `<div class="field full"><label>${esc(f.label)}</label><div class="check-row"><label class="check"><input type="checkbox" id="${id}" ${val ? 'checked' : ''}><span>${esc(f.hint || f.label)}</span></label></div>${f.help ? `<div class="help">${esc(f.help)}</div>` : ''}</div>`;
  }
  return field(f.label, id, val, { type: f.type || 'text', placeholder: f.placeholder || '', full: f.full || f.type === 'textarea', help: f.help || '' });
}

function readFormField(f, prefix) {
  const el = document.getElementById(`${prefix}-${f.name}`);
  if (!el) return undefined;
  if (f.type === 'checkbox') return !!el.checked;
  const v = el.value.trim();
  if (f.type === 'number') return v === '' ? '' : Number(v);
  return v;
}

function openRecordEditor(def, rec, onSaved) {
  const isEdit = !!rec;
  const formHtml = `<form id="cf-form">
    <div class="form-grid">
      ${isEdit ? '' : field('Record ID', 'cf-__id', '', { full: true, placeholder: 'leave blank for auto ID', help: 'Optional custom key under /' + def.node + '. Leave blank to let Firebase generate a push ID.' })}
      ${def.fields.map((f) => renderFormField(f, isEdit ? rec[f.name] : undefined, 'cf')).join('')}
    </div>
    <div class="form-actions">
      <button type="button" class="btn" data-close>Cancel</button>
      <button type="submit" class="btn primary">${isEdit ? 'Save changes' : 'Create ' + esc(def.singular)}</button>
    </div>
  </form>`;
  openModal({
    title: `${isEdit ? 'Edit' : 'Add'} ${def.singular}`,
    wide: true,
    body: formHtml,
    onMount(modal) {
      const form = modal.querySelector('#cf-form');
      form.onsubmit = async (e) => {
        e.preventDefault();
        const next = isEdit ? { ...rec } : {};
        delete next._id; delete next.value;
        for (const f of def.fields) {
          const v = readFormField(f, 'cf');
          if (f.required && (v === '' || v === undefined || v === null)) {
            toast(`${f.label} is required`, 'error');
            document.getElementById(`cf-${f.name}`)?.focus();
            return;
          }
          if (f.type === 'number' && v !== '' && !isFinite(v)) {
            toast(`${f.label} must be a number`, 'error');
            document.getElementById(`cf-${f.name}`)?.focus();
            return;
          }
          if (f.type === 'checkbox') next[f.name] = !!v;
          else if (v === '') delete next[f.name];
          else next[f.name] = v;
        }
        const submit = form.querySelector('button[type="submit"]');
        submit.disabled = true;
        try {
          if (isEdit) {
            await dbSet(`${def.node}/${rec._id}`, next);
            logAction(`${def.singular} updated`, `${def.node}/${rec._id}`);
            toast(`${def.singular} updated`);
          } else {
            const customId = (modal.querySelector('#cf-__id')?.value || '').trim();
            if (customId) {
              if (/[.#$\[\]\/]/.test(customId)) { toast('Record ID cannot contain . # $ [ ] /', 'error'); submit.disabled = false; return; }
              await dbSet(`${def.node}/${customId}`, next);
              logAction(`${def.singular} created`, `${def.node}/${customId}`);
              toast(`${def.singular} created`);
            } else {
              const saved = await dbPush(def.node, next);
              logAction(`${def.singular} created`, `${def.node}/${saved && saved.name ? saved.name : ''}`);
              toast(`${def.singular} created`);
            }
          }
          clearCache(def.node);
          const closeBtn = modal.querySelector('.modal-x');
          if (closeBtn) closeBtn.click();
          if (onSaved) await onSaved();
        } catch (err) {
          toast(err.message || String(err), 'error');
          submit.disabled = false;
        }
      };
    },
  });
}

function collectionCell(def, rec, name) {
  const v = rec[name];
  const f = def.fields.find((x) => x.name === name);
  if (v === undefined || v === null || v === '') return '<span class="dim">—</span>';
  if (name === def.statusField) return statusBadgeFor(def, v);
  if (typeof v === 'boolean') return badge(v ? 'ok' : 'neutral', v ? 'yes' : 'no');
  if (typeof v === 'object') return `<span class="mono" title="${esc(pretty(v))}">${esc(truncate(JSON.stringify(v), 42))}</span>`;
  if (f && f.format === 'when') return `<span class="nowrap">${esc(fmtWhen(v))}</span>`;
  if (/^https?:\/\//i.test(String(v))) return `<a href="${esc(v)}" target="_blank" rel="noopener" style="color:var(--accent)">${esc(truncate(v, 40))}</a>`;
  if ((f && f.mono) || /(token|key|api_key|device|code|voice_id|sess)/i.test(name)) {
    return `<span class="key-cell"><span class="mono" title="${esc(v)}">${esc(truncate(v, 30))}</span><button type="button" class="copy-btn" data-copy="${esc(v)}" title="Copy">⧉</button></span>`;
  }
  return `<span title="${esc(v)}">${esc(truncate(v, 48))}</span>`;
}

function recTime(rec) {
  for (const k of ['createdAt', 'timestamp', 'updatedAt', 'ts']) {
    const v = rec[k];
    if (v === undefined || v === null || v === '') continue;
    if (typeof v === 'number' || /^\d{9,}$/.test(String(v))) { const n = Number(v); return n < 1e12 ? n * 1000 : n; }
    const t = new Date(v).getTime();
    if (!isNaN(t)) return t;
  }
  return 0;
}

async function renderCollection(view, def) {
  if (!(await ensureFirebase())) {
    view.innerHTML = lockedCardHtml(fb.error);
    bindLocked(view);
    return;
  }
  view.innerHTML = `
    <div class="section-head">
      <div>
        <h2>${esc(def.title)}</h2>
        <div class="hint">Firebase RTDB node <code class="inline-code">/${esc(def.node)}</code> · changes save live</div>
      </div>
      <div class="actions">
        <button class="btn sm" id="col-refresh" type="button">Refresh</button>
        <button class="btn sm" id="col-export" type="button">Export JSON</button>
        <button class="btn sm primary" id="col-add" type="button">+ Add ${esc(def.singular)}</button>
      </div>
    </div>
    <div class="notice">${esc(def.desc)}</div>
    <div class="toolbar">
      <input class="input search" id="col-search" placeholder="Search ${esc(def.title.toLowerCase())}…">
      <div class="filter-chips" id="col-chips"></div>
      <div class="spacer"></div>
      <span class="hint muted" id="col-count"></span>
    </div>
    <div class="table-wrap" id="col-body"></div>`;

  const body = view.querySelector('#col-body');
  const chipsEl = view.querySelector('#col-chips');
  const countEl = view.querySelector('#col-count');
  const state = { q: '', status: '' };
  let data = {};

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = entries(data);
    if (q) {
      list = list.filter((r) => {
        const fields = [r._id, ...(def.search || []).map((k) => r[k])];
        return fields.filter((v) => v !== undefined && v !== null).join(' ').toLowerCase().includes(q);
      });
    }
    if (state.status !== '') list = list.filter((r) => String(r[def.statusField]) === state.status);
    list.sort((a, b) => {
      const ta = recTime(a), tb = recTime(b);
      if (ta !== tb) return tb - ta;
      return String(b._id).localeCompare(String(a._id));
    });
    return list;
  }

  function paintChips() {
    if (!def.statusField) { chipsEl.innerHTML = ''; return; }
    const all = entries(data);
    const vals = Array.from(new Set(all.map((r) => r[def.statusField]).filter((v) => v !== undefined && v !== null && v !== '').map((v) => String(v))));
    if (!vals.length) { chipsEl.innerHTML = ''; return; }
    const items = [{ value: '', label: `All (${all.length})` }, ...vals.map((v) => ({ value: v, label: `${statusLabelFor(def, v)} (${all.filter((r) => String(r[def.statusField]) === v).length})` }))];
    chipsEl.innerHTML = items.map((it) => `<button type="button" class="chip ${state.status === it.value ? 'active' : ''}" data-status="${esc(it.value)}">${esc(it.label)}</button>`).join('');
  }

  function paintRows() {
    const list = filtered();
    countEl.textContent = `${list.length} of ${entries(data).length} record${entries(data).length === 1 ? '' : 's'}`;
    if (!list.length) {
      const empty = entries(data).length === 0;
      body.innerHTML = `<div class="empty" style="border:none"><strong>${empty ? 'No ' + esc(def.title.toLowerCase()) + ' yet' : 'No matching records'}</strong>${empty ? 'Create the first record under <code class="inline-code">/' + esc(def.node) + '</code>, or import existing JSON from the Database page.' : 'Try a different search or status filter.'}${empty ? `<br><button type="button" class="btn primary sm" id="col-empty-add">+ Add ${esc(def.singular)}</button>` : ''}</div>`;
      const b = body.querySelector('#col-empty-add');
      if (b) b.onclick = () => openRecordEditor(def, null, () => load(true));
      return;
    }
    body.innerHTML = `<table>
      <thead><tr><th>ID</th>${def.columns.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Actions</th></tr></thead>
      <tbody>${list.map((rec) => `<tr data-id="${esc(rec._id)}">
        <td><span class="key-cell"><span class="mono" title="${esc(rec._id)}">${esc(truncate(rec._id, 22))}</span><button type="button" class="copy-btn" data-copy="${esc(rec._id)}" title="Copy ID">⧉</button></span></td>
        ${def.columns.map((c) => `<td>${collectionCell(def, rec, c)}</td>`).join('')}
        <td><div class="actions"><button type="button" class="btn sm" data-act="edit">Edit</button><button type="button" class="btn sm danger" data-act="delete">Delete</button></div></td>
      </tr>`).join('')}</tbody>
    </table>`;
  }

  function paint() { paintChips(); paintRows(); }

  async function load(force = false) {
    if (!force && cache[def.node] !== undefined) { data = cache[def.node] || {}; paint(); return; }
    countEl.textContent = 'Loading…';
    body.innerHTML = '<div class="loading-block"><div class="spinner"></div><div>Loading ' + esc(def.node) + '…</div></div>';
    try {
      const fresh = await fetchCollection(def.node, (n) => { countEl.textContent = 'Loading… ' + n + ' loaded'; });
      data = (fresh && typeof fresh === 'object' && !Array.isArray(fresh)) ? fresh : {};
      cache[def.node] = data;
      paint();
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        view.innerHTML = lockedCardHtml(e.message);
        bindLocked(view);
        return;
      }
      countEl.textContent = '';
      body.innerHTML = `<div class="notice danger" style="margin:12px">Failed to load /${esc(def.node)}: ${esc(e.message || e)}<br><br><button type="button" class="btn sm" id="col-retry">Retry</button></div>`;
      const b = body.querySelector('#col-retry');
      if (b) b.onclick = () => load(true);
    }
  }

  view.querySelector('#col-search').addEventListener('input', (e) => { state.q = e.target.value; paintRows(); });
  chipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.status = chip.dataset.status || '';
    paint();
  });
  view.querySelector('#col-refresh').onclick = () => { clearCache(def.node); load(true); };
  view.querySelector('#col-add').onclick = () => openRecordEditor(def, null, () => load(true));
  view.querySelector('#col-export').onclick = () => {
    const list = filtered();
    download(`${def.node}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(entries(data), null, 2));
    toast(`Exported ${list.length} filtered record${list.length === 1 ? '' : 's'}`, 'info');
  };

  body.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    const empty = e.target.closest('#col-empty-add');
    if (empty) { openRecordEditor(def, null, () => load(true)); return; }
    if (!btn) return;
    const tr = btn.closest('tr');
    if (!tr) return;
    const id = tr.dataset.id;
    const rec = entries(data).find((r) => r._id === id);
    if (!rec) return;
    if (btn.dataset.act === 'edit') {
      openRecordEditor(def, rec, () => load(true));
    } else if (btn.dataset.act === 'delete') {
      const ok = await confirmDialog(`Delete ${def.singular.toLowerCase()} "${id}" from /${def.node}? This cannot be undone.`, { okText: 'Delete' });
      if (!ok) return;
      try {
        await dbDel(`${def.node}/${id}`);
        logAction(`${def.singular} deleted`, `${def.node}/${id}`);
        toast('Deleted ' + id);
        clearCache(def.node);
        await load(true);
      } catch (err) {
        toast(err.message || String(err), 'error');
      }
    }
  });

  load(false);
}
