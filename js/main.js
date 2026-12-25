/* ============================================================
   IS FF VOICE — issakib admin panel :: router + init
   ============================================================ */

const collectionRoute = (route) => ({
  title: COLLECTIONS[route].title,
  sub: `Firebase RTDB · /${COLLECTIONS[route].node}`,
  collection: COLLECTIONS[route].node,
  render: (view) => renderCollection(view, COLLECTIONS[route]),
});

const ROUTES = {
  dashboard: { title: 'Dashboard', sub: 'Live overview · Firebase issakib + issakib.shop', render: renderDashboard },
  config: { title: 'Live App Config', sub: 'Read-only mirror · issakib.shop/api/app/config', render: renderConfig },
  lookup: { title: 'Key Lookup', sub: 'Verify license keys against the live app API', render: renderLookup },
  keys: collectionRoute('keys'),
  users: collectionRoute('users'),
  voices: collectionRoute('voices'),
  coupons: collectionRoute('coupons'),
  'push-tokens': collectionRoute('push-tokens'),
  reports: collectionRoute('reports'),
  notices: collectionRoute('notices'),
  raw: { title: 'Database', sub: 'Raw Firebase RTDB JSON editor', render: renderRaw },
  activity: { title: 'Activity Logs', sub: 'Local admin audit trail', render: renderActivity },
  setup: { title: 'Setup', sub: 'Connection, token and app API details', render: renderSetup },
};

function currentRouteName() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0] || 'dashboard';
  return ROUTES[hash] ? hash : 'dashboard';
}

function closeSidebar() {
  $('#sidebar')?.classList.remove('open');
  $('#sidebar-backdrop')?.classList.remove('show');
}
function openSidebar() {
  $('#sidebar')?.classList.add('open');
  $('#sidebar-backdrop')?.classList.add('show');
}

async function renderRoute(force = false) {
  const route = currentRouteName();
  const def = ROUTES[route];
  if (force) {
    if (route === 'dashboard' || route === 'config' || route === 'setup') liveConfig.at = 0;
    if (def.collection) clearCache(def.collection);
  }
  $$('.nav-item').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  $('#page-title').textContent = def.title;
  $('#page-sub').textContent = def.sub || '';
  closeSidebar();
  const view = $('#view');
  // Render into a detached container so a slow page that resolves after the
  // user switches tabs cannot overwrite the new route.
  view.innerHTML = '';
  const container = document.createElement('div');
  view.appendChild(container);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  try {
    await def.render(container, force);
  } catch (e) {
    console.error(e);
    if (!container.isConnected) return;
    if (e && (e.status === 401 || e.status === 403)) {
      container.innerHTML = lockedCardHtml(e.message);
      bindLocked(container);
    } else {
      container.innerHTML = `<div class="notice danger">Failed to load this page: ${esc(e && e.message ? e.message : e)}<br><br><button type="button" class="btn sm" onclick="renderRoute(true)">Retry</button></div>`;
    }
  }
}

/* global copy buttons */
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  const ok = await copyText(btn.dataset.copy || '');
  toast(ok ? 'Copied' : 'Copy failed', ok ? 'info' : 'error');
});

window.addEventListener('hashchange', () => renderRoute(false));

document.addEventListener('DOMContentLoaded', () => {
  const menu = $('#menu-btn'), backdrop = $('#sidebar-backdrop');
  if (menu) menu.onclick = openSidebar;
  if (backdrop) backdrop.onclick = closeSidebar;
  const refresh = $('#refresh-btn');
  if (refresh) refresh.onclick = () => renderRoute(true);

  setFbPill();
  setApiState(null);
  try {
    if (!location.hash) history.replaceState(null, '', '#/dashboard');
  } catch (e) { if (!location.hash) location.hash = '#/dashboard'; }

  // Kick off both connectivity checks once; pages reuse the in-flight promises.
  fetchLiveConfig().catch(() => {});
  checkFirebase().catch(() => {});
  renderRoute(false);

  // Keep the Firebase pill honest when an access token expires in the background.
  setInterval(() => {
    if (document.hidden) return;
    if ($('#modal-root')?.innerHTML) return;
    checkFirebase(true).catch(() => {});
  }, 180000);
});
