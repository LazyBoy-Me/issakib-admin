# IS FF VOICE — issakib Admin Panel

Static admin panel for the **IS FF VOICE** Android app (`com.issakib.isffvoice`, v2.9 / code 11) and its Firebase project **`issakib`**. No build step, no framework, no server — pure HTML/CSS/JS hosted on GitHub Pages.

**Live:** https://lazyboy-me.github.io/issakib-admin/

## What it talks to

| Backend | Used for | Auth |
| --- | --- | --- |
| `https://issakib.shop` (Laravel app API) | **Live App Config**, **Key Lookup** | None needed — the panel sends the official app headers (`X-App-Version`, `X-Lang`, `X-Device`, `X-App-Sig`, and `X-Key` for verify) |
| `https://issakib-default-rtdb.firebaseio.com` (Firebase RTDB, project `issakib`) | Dashboard counts, **Keys / Users / Voices / Coupons / Push Tokens / Reports / Notices** collections, raw **Database** editor, config snapshots | Owner token / database secret pasted in **Setup** |

The APK's real data backend is `issakib.shop` (config, key verify, redeem, TTS auth, push token, own-key report). Firebase is used by the APK for FCM push and the locked RTDB. The panel surfaces both: live app data read-only from the signed API, and Firebase data as full CRUD once connected.

### Live config fallback

`issakib.shop` sits behind bot protection that can reject cross-origin calls from some browsers/networks. So **Live App Config** tries the direct call first; if that fails it falls back to `data/config.json` — a snapshot refreshed every 30 minutes by the GitHub Actions workflow [`.github/workflows/config-snapshot.yml`](.github/workflows/config-snapshot.yml) — and clearly labels it as a snapshot with its fetch time. **Key Lookup** needs a direct browser call; it shows the error per key when the host blocks the request.

## Pages

- **Dashboard** — Firebase + app API status, live config summary, collection counts (when connected).
- **Live App Config** — full read-only mirror of `/api/app/config` (maintenance, update, labels, links, tutorials, ticker, limits, Cartesia engine), copy/download JSON, and "Store snapshot in Firebase" when connected.
- **Key Lookup** — batch verify license keys (up to 20 per run, rate limit 20/min) against `/api/app/verify`; shows kind, credits, unlimited, expiry, session expiry, voice count and raw JSON per key.
- **Keys, Users, Voices, Coupons, Push Tokens, Reports, Notices** — schema-aware CRUD tables over the RTDB nodes `/keys`, `/users`, `/voices`, `/coupons`, `/push_tokens`, `/reports`, `/notices`, with search, status filter chips, JSON export and typed forms.
- **Database** — raw JSON editor for any RTDB path with load / format / copy / save / delete.
- **Activity Logs** — local audit trail of panel actions (max 400 entries, stored in this browser).
- **Setup** — connect/remove the Firebase token, test the app API, view the project config and how to get an owner token.

## Unlocking Firebase

Unauthenticated reads on `issakib-default-rtdb` return `401 Permission denied`, and Firebase Auth is not enabled on the project, so the panel ships in a degraded mode: live config and key lookup work immediately; Firebase pages show a connect card.

To unlock, open **Setup** (or the connect card) and paste one of:

1. **Google OAuth access token** (`ya29.…`) with scope `https://www.googleapis.com/auth/firebase.database` — e.g. from [OAuth Playground](https://developers.google.com/oauthplayground/). Sent as `?access_token=`. Expires in ~1 hour.
2. **Firebase ID token (JWT)** for the project — sent as `?auth=`.
3. **Legacy database secret** from Firebase Console → Project settings → Service accounts → Database secrets — sent as `?auth=`. Does not expire.

"Auto detect" picks `access_token` for `ya29.` tokens and `auth` otherwise. The token is kept in `localStorage` (`issakib_admin_token`, `issakib_admin_token_type`) only — never committed, never sent anywhere except the Firebase REST API. Remove it from Setup on shared devices.

## Files

```
index.html          shell: sidebar nav, topbar pills, view/modal/toast roots
styles.css          dark cyan/blue theme, responsive sidebar
js/core.js          config, helpers, Firebase REST layer, app API layer, logs, connect card
js/collections.js   collection schemas + generic CRUD engine
js/overview.js      dashboard, live app config, key lookup
js/system.js        setup, activity logs, raw database editor
js/main.js          router + boot
data/config.json    app config snapshot (refreshed every 30 min by GitHub Actions)
.github/workflows/config-snapshot.yml   scheduled snapshot job
```

localStorage keys: `issakib_admin_token`, `issakib_admin_token_type`, `issakib_admin_device`, `issakib_admin_logs`.

## Local run

```bash
python3 -m http.server 8099
# open http://127.0.0.1:8099/
```

## Notes

- Rate limits on the app API: `/api/app/config` 40/min, `/api/app/verify` 20/min per IP.
- Keys are normalised like the app does: uppercase, strip anything outside `A-Z 0-9 -`.
- A key bound to another device answers `device_locked` — that still confirms the key exists.
- Collection schemas are modelled from the app API fields; adjust `js/collections.js` if the RTDB nodes use different field names.
