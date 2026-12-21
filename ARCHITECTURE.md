# Architecture

**Last updated:** 2026-12-21 | **Status:** Early modular client-side prototype (backend schema SQL not yet in repo; planned AI/feed features not yet built)

This document separates the **actual implemented architecture** from the **planned target architecture**.

---

## 1. Current Implemented Architecture

PhotoAdda is a static, zero-build, hash-routed Single Page Application (SPA) built with **native ES Modules**, Progressive Web App (PWA) scaffolding, and direct browser-to-Supabase Auth, Postgres, RPC, and Storage calls.

```text
+-------------------------------------------------------+
| Browser / PWA (d:\photoAdda static files)             |
|  - index.html      (shell, SVG nav, CDNs, main.js)    |
|  - css/            (tokens.css, base.css,             |
|                     components.css)                   |
|  - js/main.js      (bootstraps tooltip + router)      |
|  - js/router.js    (hash routing, guard, pendingJoin) |
|  - js/state.js     (currentUser, flash)               |
|  - js/config.js    (exported Supabase public config)  |
|  - js/services/    (supabase, auth, groups, storage)  |
|  - js/pages/       (auth, feed, upload, groups,       |
|                     group, profile)                   |
|  - js/utils/       (dom, image, invite, nav-tooltip)  |
|  - manifest.json   (standalone PWA metadata)          |
|  - sw.js           (photoadda-v10, no-store net-1st)  |
+---------------------------+---------------------------+
                            |
            HTTPS (Supabase JS SDK v2 CDN)
            + qrcode-generator@1.4.4 CDN (client QR)
                            |
                            v
+-------------------------------------------------------+
| External Supabase Project                             |
|  - Auth: getSession, signUp, signInWithPassword,      |
|          signOut                                      |
|  - Postgres: profiles (id, name),                     |
|              groups (id, name, invite_code),          |
|              group_members (user_id, role, groups FK),|
|              photos (id, group_id, uploader_id,       |
|                      file_path, taken_at, created_at) |
|  - Storage: private bucket "photos" (1h signed URLs)  |
|  - RPCs: create_group(gname), join_group(code)        |
|    * supabase/schema.sql is currently a placeholder * |
+-------------------------------------------------------+
```

### 1.1 File & Module Responsibilities

| Path | Responsibility |
|---|---|
| `index.html` | Metadata (`manifest.json`, `theme-color`, icons), synchronous theme preload script, static `<nav class="nav">` (inline SVG icons, `aria-label`, `<span class="nav-label">`), `<main id="view">`, CSS load order (`tokens.css` → `base.css` → `components.css`), CDN scripts (`@supabase/supabase-js@2`, `qrcode-generator@1.4.4`), `<script type="module" src="js/main.js">`, and `sw.js` registration (`{ updateViaCache: "none" }`). |
| `manifest.json` | Standalone PWA identity (`PhotoAdda`), `start_url: "./index.html"`, `scope: "./"`, theme/bg colors, `192x192` & `512x512` PNG icons. |
| `sw.js` | Precaches local static startup `FILES` into `photoadda-v10` on `install` (`skipWaiting`), deletes old caches and calls `clients.claim()` on `activate`, serves `GET` requests network-first (`{ cache: "no-store" }`) with precache fallback offline. |
| `css/tokens.css` | Lavender Dream CSS custom properties for light (default), system dark (`@media (prefers-color-scheme: dark)`), and forced dark (`:root[data-theme="dark"]`). |
| `css/base.css` | Reset, `body` defaults, responsive `.nav` (mobile bottom bar with `env(safe-area-inset-bottom)` / desktop 200px left sidebar), `main`, typography defaults, nav icon rules, and `.nav-tip` tooltip. |
| `css/components.css` | `.grid` (mobile + desktop breakpoint) & `.photo`, `.auth` forms, `.error`/`.ok`, `.card`, `.row`, `.group-item`/`.actions`, `.qr-box`, `.back`, `.group-link`, `label.btn`, and `.grid img`. |
| `js/config.js` | Exports `SUPABASE_URL` and `SUPABASE_KEY` (publishable key). |
| `js/state.js` | Holds shared mutable runtime state (`currentUser`, one-time `flash`). |
| `js/main.js` | Entry point: calls `initNavTooltip()`, registers `hashchange` → `render()`, invokes initial `render()`. |
| `js/router.js` | Calls `getSession()`, parses hash (`route`, `param`), handles `#/join/CODE` `pendingJoin` auto-join, enforces auth redirect guard, resolves `activeRoute`, renders page HTML, updates nav visibility & active link (`group` highlights `groups`), and calls page setup functions. |
| `js/services/supabase.js` | Creates and exports the single `db` client from `window.supabase.createClient`. |
| `js/services/auth.js` | Wraps `getSession`, `signIn`, `signUp`, `signOut`, and `getProfileName`. |
| `js/services/groups.js` | Wraps `listMyGroups`, `getGroup`, `createGroup` RPC, and `joinGroup` RPC. |
| `js/services/storage.js` | Wraps `listGroupPhotos`, `createSignedUrls`, `uploadPhoto`, `insertPhotoRecord`, and `removePhoto`. |
| `js/pages/auth.js` | `loginPage()`, `signupPage()`, `setupAuthForm(route)` (with `pendingJoin` prompt). |
| `js/pages/feed.js` | `feedPage()` static placeholder. |
| `js/pages/upload.js` | `uploadPage()` helper text pointing to Groups. |
| `js/pages/groups.js` | `groupsPage()`, `setupGroups()` (create/join forms, whitespace check, in-flight button disable, safe DOM list, invite copy with 2s timer reset, guarded `window.qrcode` toggle). |
| `js/pages/group.js` | `groupPage()`, `setupGroup(groupId)` (missing-ID redirect, group title, 1h signed URL gallery, multi-file compress/upload with `input.disabled` and orphan Storage removal on DB insert failure). |
| `js/pages/profile.js` | `profilePage()`, `setupProfile()` (email/name via `textContent`, theme selector persisted to `localStorage`, logout). |
| `js/utils/dom.js` | `say(el, text, ok)` message helper. |
| `js/utils/image.js` | `compress(file)` canvas JPEG compressor (max 1600px, quality 0.8). |
| `js/utils/invite.js` | `safeDecode(param)`, `pendingJoin` localStorage helpers, `buildInviteLink(inviteCode)`. |
| `js/utils/nav-tooltip.js` | `initNavTooltip()` 1-second long-press tooltip for nav icons. |
| `supabase/schema.sql` | Placeholder file awaiting user-supplied SQL schema, RPCs, Storage policies, and RLS rules. |

### 1.2 Execution & Data Flow

1. Browser loads `index.html`: applies saved theme before paint, loads CSS (`tokens.css` → `base.css` → `components.css`), loads CDN globals (`supabase`, `qrcode`), executes `js/main.js`, and registers `sw.js`.
2. `js/main.js` attaches `initNavTooltip()` and `hashchange`, then runs `render()`.
3. `router.js` fetches the active session via `services/auth.js` → updates `state.currentUser`.
4. If hash is `#/join/<code>`, decodes safely via `utils/invite.js` and saves `pendingJoin` in `localStorage`.
5. If signed in with `pendingJoin`, consumes the code, calls `services/groups.js` `joinGroup(code)`, stores `{ text, ok }` in `state.flash`, and navigates/re-renders `#/groups`.
6. Applies auth guard (`!currentUser && !isAuth` → `#/login`; `currentUser && isAuth` → `#/feed`).
7. Resolves `activeRoute = pages[route] ? route : "feed"`, injects template into `#view`, toggles `.hidden`/`.no-nav`, highlights active nav link (`group` → `groups`), and calls the page setup handler.
8. Pages call `services/*` for Supabase I/O and `utils/*` for pure helpers (`say`, `compress`, invite links).

### 1.3 Theme Token System (Lavender Dream)

Defined in `css/tokens.css`:

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F8F6FC` | `#191421` |
| `--surface` | `#FFFFFF` | `#241D30` |
| `--sidebar` | `#F2EDFA` | `#211A2C` |
| `--primary` | `#7651B5` | `#C6A9FF` |
| `--primary-hover` | `#65439E` | `#D7C2FF` |
| `--on-primary` | `#FFFFFF` | `#191421` |
| `--border` | `#E9E2F2` | `#3A3048` |
| `--text` | `#29213A` | `#F6F1FC` |
| `--muted` | `#777181` | `#B5AABD` |
| `--selected` | `#EEE6FC` | `#3A2B50` |
| `--success` | `#24845B` | `#65D6A0` |
| `--error` | `#C44552` | `#FF8290` |
| `--warning` | `#A66B18` | `#F5C36B` |
| `--info` | `#386CB5` | `#8AB9FF` |

### 1.4 Service Worker Cache Policy

- Current version: `const CACHE = "photoadda-v10";` (bumped once for the ES Module / CSS split).
- Precache `FILES` lists every local file loaded at startup (HTML, manifest, 3 CSS files, all 16 JS modules, 2 icons).
- Network-first (`fetch(e.request, { cache: "no-store" })`), falling back to `caches.match(e.request)` when offline.
- **No dynamic caching:** Private photos, signed URLs, and authenticated Supabase responses are never written to the cache.
- Do **not** bump `CACHE` for documentation-only edits; bump only when precached app assets change and a fresh cache generation is needed.

### 1.5 Known Gaps & Technical Debt (Preserved 1:1 During Refactor)

- External CDNs (`@supabase/supabase-js@2`, `qrcode-generator@1.4.4`) are not offline-cached and have no SRI `integrity` attributes.
- `supabase/schema.sql` is a placeholder — live DB schema, RPC definitions, Storage bucket config, and RLS policies cannot yet be audited from the repo.
- `setupProfile()` ignores Supabase query `error` and silently renders `""`.
- `setupGroups()` `load()` does not clear stale `#grp-msg` if invoked independently.
- Long-press tooltip also triggers on desktop mouse click-and-hold where labels are visible.
- `crypto.randomUUID()` requires a secure context (`localhost` or HTTPS; fails on plain `http://<LAN-IP>`).
- No thumbnails, upload retry queue, in-app photo viewer, or delete/download actions yet.
- Static `<meta name="theme-color" content="#7651B5">` (light mode only).
- `localStorage.pendingJoin` is not cleared on explicit logout.
- CSS preserves the existing duplicate `.group-item` rule and split `.nav a` rules (exact 1:1 refactor).

---

## 2. Planned Target Architecture (Not Yet Implemented)

Planned goals that do **not** exist in the codebase yet:
- **Hosting:** Cloudflare Pages (static deploy from GitHub).
- **Optional Storage Migration:** Cloudflare R2 + Cloudflare Worker presigned upload URLs (currently implemented via private Supabase Storage bucket `photos`).
- **Additional Tables (planned):** `user_faces`, `friendships`, `invites` (expiring single-use tokens), `photo_faces`, `photo_people`. *(Current code uses `profiles.name` and `groups.invite_code`.)*
- **AI Face Matching:** In-browser library (`face-api.js` or `Human`), selfie embeddings, cosine similarity / `pgvector`, `"Photos with you"` / `"Other photos"` feed, `"Maybe you"` / `"Not me"` feedback.
- **Notifications & Polish:** Web Push, biometric consent & deletion, thumbnails, ZIP download, storage cleanup policy.
