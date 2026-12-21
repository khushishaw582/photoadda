# Architecture

**Last updated:** 2026-12-21 | **Status:** Early client-side prototype (planned backend/AI layers not yet built)

This document separates the **actual implemented architecture** from the **planned target architecture**.

---

## 1. Current Implemented Architecture

The app is a static, zero-build, hash-routed Single Page Application (SPA) with Progressive Web App (PWA) scaffolding and direct browser-to-Supabase Auth/DB calls.

```text
+----------------------------------------------------+
| Browser / PWA (d:\photoAdda static files)           |
|  - index.html      (shell, nav, theme preload, CDNs)|
|  - css/style.css   (Lavender Dream CSS variables)  |
|  - js/config.js    (SUPABASE_URL, SUPABASE_KEY)    |
|  - js/app.js       (hash router, auth, groups, QR) |
|  - manifest.json   (standalone PWA metadata)       |
|  - sw.js           (photoadda-v5, no-store net-1st)|
+--------------------------+-------------------------+
                           |
           HTTPS (Supabase JS SDK v2 via CDN)
           + qrcode-generator@1.4.4 CDN (client QR)
                           |
                           v
+----------------------------------------------------+
| External Supabase Project                          |
|  - Auth: getSession, signUp, signInWithPassword,   |
|          signOut                                   |
|  - Postgres: profiles (id, name),                  |
|              groups (id, name, invite_code),       |
|              group_members (user_id, role, group)  |
|  - RPCs: create_group(gname), join_group(code)     |
|    * Schema/triggers/RPCs/RLS are NOT in repo *    |
+----------------------------------------------------+
```

### 1.1 File Responsibilities

| File | Responsibility |
|---|---|
| `index.html` | Declares metadata (`manifest.json`, `theme-color`, icons), runs synchronous pre-paint script to apply `localStorage.getItem("theme")` to `<html data-theme="...">`, renders static `<nav class="nav">` and `<main id="view">`, loads Supabase SDK v2 CDN, `js/config.js`, `qrcode-generator@1.4.4` CDN, `js/app.js`, and registers `sw.js` with `{ updateViaCache: "none" }` and `.catch(console.error)`. |
| `js/config.js` | Declares global constants `SUPABASE_URL` and `SUPABASE_KEY` (publishable key). |
| `js/app.js` | Initializes `db = supabase.createClient(...)`, tracks `currentUser` and one-time `flash` message, defines `pages` template map, manages hash routing (`#/route` and `#/join/CODE`) + auth guard + `pendingJoin` auto-join in `render()`, wires login/signup in `setupAuthForm()`, wires profile fetch + theme selector + logout in `setupProfile()`, and wires group create/join/list/copy-link/QR-toggle in `setupGroups()`. |
| `css/style.css` | Defines Lavender Dream CSS variables for light (default), dark via `@media (prefers-color-scheme: dark)` (unless `data-theme="light"`), and forced dark via `:root[data-theme="dark"]`. Handles mobile-first bottom nav (`< 768px`), desktop left sidebar (`>= 768px`), `.photo` grid, `.auth` forms, `.card` / `.row` / `.group-item` / `.actions` / `.qr-box`, and global `.error`. |
| `manifest.json` | Defines PWA identity (`PhotoAdda`), `start_url: "./index.html"`, `scope: "./"`, `display: "standalone"`, colors (`#F8F6FC` / `#7651B5`), and `192x192` + `512x512` PNG icons. |
| `sw.js` | On `install`, calls `self.skipWaiting()` and precaches local `FILES` (including `js/config.js` and `manifest.json`) into `photoadda-v5`. On `activate`, deletes older caches and calls `self.clients.claim()`. On `fetch` (`GET` only), runs `fetch(e.request, { cache: "no-store" })` and falls back to `caches.match(e.request)` when offline (does not dynamically store responses). |

### 1.2 Current Routes & Data Flow

All routing is client-side via `location.hash` and the `hashchange` event:

| Route | Auth Required | Current Implementation |
|---|---|---|
| `#/login` | No (redirects to `#/feed` if signed in) | Email/password form -> `db.auth.signInWithPassword({ email, password })` -> `#/feed` |
| `#/signup` | No (redirects to `#/feed` if signed in) | Name/email/password form -> `db.auth.signUp({ email, password, options: { data: { name } } })` -> confirmation message or `#/feed` |
| `#/join/<code>` | Redirects via auth flow | Stores `code` in `sessionStorage.pendingJoin`; once signed in, calls `db.rpc("join_group", { code })`, puts any error into `flash`, and redirects to `#/groups` |
| `#/feed` (default) | Yes (redirects to `#/login` if signed out) | Static placeholder: `"Goa Trip"`, 3 + 4 empty `.photo` divs |
| `#/upload` | Yes | Static placeholder: `"Coming soon."` |
| `#/groups` | Yes | Create form (`create_group` RPC), Join form (`join_group` RPC), list (`group_members` + `groups`), safe DOM rendering (`createElement` + `textContent`), null-guarded `m.groups`, Copy link button, and toggleable QR code (`qrcode-generator` with `typeof qrcode === "undefined"` guard) |
| `#/profile` | Yes | Reads `currentUser.email`, queries `db.from("profiles").select("name").eq("id", currentUser.id).single()`, theme `<select>` -> `localStorage` + `data-theme`, logout button -> `db.auth.signOut()` -> `#/login` |

**Render flow:**
1. On initial load and every `hashchange`, `render()` calls `db.auth.getSession()`.
2. Sets `currentUser` from `data.session?.user || null`.
3. Splits `location.hash.replace("#/", "") || "feed"` on `"/"` into `route` and `param`.
4. If `route === "join"` and `param`, saves `sessionStorage.setItem("pendingJoin", param)`.
5. If `currentUser` and `sessionStorage.getItem("pendingJoin")`, consumes the code, calls `db.rpc("join_group", { code })`, stores any error in `flash`, redirects to `#/groups`, and returns.
6. Applies auth guard redirect (returns early, letting the new `hashchange` re-render).
7. Sets `view.innerHTML = (pages[route] || pages.feed)()`.
8. Toggles `.hidden` on `.nav` and `.no-nav` on `#view` for auth routes, and highlights matching `.nav a[data-route]`.
9. Calls `setupAuthForm(route)` for auth routes, `setupProfile()` for `profile`, or `setupGroups()` for `groups`.

### 1.3 Theme Token System (Lavender Dream)

Defined in `css/style.css`:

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

Typography currently defaults to `system-ui, sans-serif` (no custom font pair chosen yet).

### 1.4 Current Architecture Gaps

- **External CDNs not cached for offline use:** `@supabase/supabase-js@2` and `qrcode-generator@1.4.4` are loaded from jsDelivr CDN and are not in `sw.js` `FILES` (local assets including `./js/config.js` and `./manifest.json` are now precached in `photoadda-v5`).
- **`pendingJoin` uses `sessionStorage`:** Lost if a new user signs up and opens the email-confirmation link in a new tab (`localStorage` would survive across tabs).
- **Invite link encoding / UX:** `#/join/<code>` does not `encodeURIComponent` / `decodeURIComponent` the code, shows no success message when auto-join succeeds (`flash = ""`), and `copyBtn` does not reset `"Copied"` / `"Copy failed"`.
- **Form hardening:** `#create-form` / `#join-form` allow whitespace-only input past HTML `required` (sending `""` after `.trim()`) and do not disable submit buttons while RPCs are in flight; `load()` does not clear stale `#grp-msg`.
- **No `profiles` error handling:** `setupProfile()` ignores the `error` returned by Supabase and silently falls back to `""`.
- **Unknown routes:** `(pages[route] || pages.feed)()` renders the feed UI without updating the hash or marking the `Photos` nav link active.
- **Static `theme-color` meta:** `<meta name="theme-color" content="#7651B5">` does not update in dark mode.
- **Duplicated CSS blocks:** `css/style.css` repeats the dark custom properties block (`@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`) and declares `.group-item` twice (harmless).
- **No database/RLS/RPC definitions in repo:** Backend schema cannot be reproduced or reviewed from source control alone.

---

## 2. Planned Target Architecture (Not Yet Implemented)

The following components are planned design goals only and do **not** exist in the repository yet:

- **Hosting:** Cloudflare Pages (static deploy from GitHub).
- **Photo Storage:** Cloudflare R2 free tier, with direct browser uploads via presigned URLs issued by a **Cloudflare Worker** so image bytes never pass through an app server.
- **Planned Data Model (Supabase Postgres + RLS):**
  - `profiles` — *Note: code currently queries `name`; earlier planning notes referenced `display_name` (needs alignment).*
  - `user_faces` (`id`, `user_id`, `embedding`, `created_at`)
  - `friendships` (`id`, `requester_id`, `addressee_id`, `status`)
  - `groups` (`id`, `name`, `created_by`, `created_at`)
  - `group_members` (`group_id`, `user_id`, `role`, `joined_at`)
  - `invites` (`id`, `token`, `inviter_id`, `group_id`, `expires_at`, `used_by`)
  - `photos` (`id`, `group_id`, `uploader_id`, `storage_key`, `thumb_key`, `taken_at`, `width`, `height`)
  - `photo_faces` (`id`, `photo_id`, `embedding`, `bbox`)
  - `photo_people` (`photo_id`, `user_id`, `face_id`, `score`, `status`: `auto` | `confirmed` | `rejected`)
- **Planned Flows:**
  - **Onboarding:** Register -> profile photo + 3–5 selfies -> browser generates embeddings -> system photo picker -> add friend / create group.
  - **QR Invite:** Generate expiring single-use token -> QR / link `/join/<token>` -> unregistered friend installs PWA & registers -> redeems token -> auto-adds friendship and optional group membership.
  - **Upload:** System photo picker -> client-side compress & thumbnail -> in-browser face scan -> presigned URL from Worker -> upload to R2 -> save metadata & embeddings in Supabase -> realtime group update.
  - **Face Matching:** Cosine similarity in browser or `pgvector` -> `photo_people` -> `"Photos with you"` / `"Other photos"` feed, plus `"Maybe you"` / `"Not me"` feedback.
  - **Notifications:** Web Push (iOS requires installed PWA).

### Known Platform Limits & Risks (Planned)

- **Web gallery access:** Browsers cannot silently scan the full gallery; users must pick photos via the system photo picker.
- **Background uploads:** Unreliable once the tab closes (especially iOS). Plan for progress display and resumable/retry queue.
- **Saving to gallery:** Users must tap download or share.
- **Free tier limits:** Supabase project inactivity pauses and R2 storage caps require compression and cleanup policies.
- **Biometric privacy:** Face embeddings require explicit opt-in consent, group-scoped RLS, and user-initiated deletion.
