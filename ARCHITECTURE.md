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
|  - sw.js           (photoadda-v22, no-store net-1st)  |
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
|  - Postgres: profiles (id, name, created_at,           |
|                        avatar_path),                  |
|              groups (id, name, invite_code,           |
|                      created_by, created_at),         |
|              group_members (group_id, user_id, role), |
|              photos (id, group_id*, uploader_id,      |
|                      file_path, taken_at, created_at) |
|  - Storage: private "photos" (10MB, jpg/png/webp)     |
|             private "avatars" (no size/MIME limit yet)|
|  - RPCs/FNs: handle_new_user, is_member,              |
|              create_group(gname), join_group(code)    |
|    * documented in supabase/schema.sql (live snapshot)|
+-------------------------------------------------------+
```

### 1.1 File & Module Responsibilities

| Path | Responsibility |
|---|---|
| `index.html` | Metadata (`manifest.json`, `theme-color`, icons), synchronous theme preload script, static `<nav class="nav">` (PhotoAdda logo mark, inline SVG nav icons, `aria-label`, `<span class="nav-label">`, desktop Storage card `#nav-storage`), `<main id="view">`, CSS load order (`tokens.css` → `base.css` → `components.css`), CDN scripts (`@supabase/supabase-js@2`, `qrcode-generator@1.4.4`), `<script type="module" src="js/main.js">`, and `sw.js` registration (`{ updateViaCache: "none" }`). |
| `manifest.json` | Standalone PWA identity (`PhotoAdda`), `start_url: "./index.html"`, `scope: "./"`, theme/bg colors, `192x192` & `512x512` PNG icons. |
| `sw.js` | Precaches local static startup `FILES` into `photoadda-v22` on `install` (`skipWaiting`, fetching each file with `{ cache: "no-store" }`), deletes old caches and calls `clients.claim()` on `activate`, serves `GET` requests network-first (`{ cache: "no-store" }`) with precache fallback offline. |
| `css/tokens.css` | Matching Light (pearl lavender) & Dark (royal violet/magenta) silk-wave + glowing-arc CSS tokens (`--bg-artwork`, `--bg-overlay`, `--glass-*` liquid-glass bar tokens, `--surface`, `--sidebar-glass`, `--backdrop`, `--hero-*`, `--skeleton-*`) for light (default), system dark, and forced dark. |
| `css/base.css` | Reset, `html`/`body` fixed inline-SVG artwork layers (`body::before`/`body::after`, `isolation: isolate`, `z-index: -1`, `pointer-events: none`), frosted `.nav` with glossy active nav pill (`--glass-active-bg`, `z-index: 20`), `main`, typography defaults, nav icon rules, and `.nav-tip` tooltip. |
| `css/components.css` | `.grid` & `.photo`, `.auth` forms, `.error`/`.ok`, `.card`, `.row`, `.group-item`/`.actions`, `.qr-box`, `.back`, `.group-link`, `label.btn`, `.grid img`, Home (`.home*`, `.recent-groups`, `.gallery-*`, `.masonry`, `.photo-tile`, `.photo-list`, `.skeleton`, `.empty-state`), Upload (`.upload-*`, `.dropzone`), Groups & modals (`.groups-*`, `.group-card*`, `.group-menu*`, `.modal-*`, `.qr-modal-*`), Group Details & lightbox (`.gd-*`, `.lightbox-*`), and Profile & avatar cropper (`.pf-*`, `.avatar-img`, `.crop-*`). |
| `js/config.js` | Exports `SUPABASE_URL` and `SUPABASE_KEY` (publishable key). |
| `js/state.js` | Holds shared mutable runtime state (`currentUser`, `myProfile` signed-avatar cache, one-time `flash`). |
| `js/main.js` | Entry point: calls `initNavTooltip()`, registers `hashchange` → `render()`, invokes initial `render()`. |
| `js/router.js` | Calls `getSession()`, parses hash (`route`, `param`), handles `#/join/CODE` `pendingJoin` auto-join, enforces auth redirect guard, resolves `activeRoute`, renders page HTML, updates nav visibility & active link (`group` highlights `groups`), and calls page setup functions (`setupFeed`, `setupUpload`, `setupProfile`, `setupGroups`, `setupGroup`). |
| `js/services/supabase.js` | Creates and exports the single `db` client from `window.supabase.createClient`. |
| `js/services/auth.js` | Wraps `getSession`, `signIn`, `signUp`, `signOut` (clears `state.myProfile`), `getProfileName`, `getProfile` (`name, avatar_path`), `updateProfileName`, `updateAvatarPath`, `uploadAvatar`, `removeAvatarFile`, `getAvatarSignedUrl`, `getAvatarSignedUrls` (private `avatars` bucket), `setMyProfileCache`, `getMyProfileCached`, and `updatePassword`. |
| `js/services/groups.js` | Wraps `listMyGroups`, `getGroup` (`id, name, invite_code`), `listGroupMembersByGroupIds`, `listGroupMembers`, `getProfilesByIds` (`id, name, avatar_path`), `createGroup` RPC, and `joinGroup` RPC. |
| `js/services/storage.js` | Wraps `listGroupPhotos` (`id, file_path, uploader_id, taken_at, created_at`), `listRecentPhotos(limit = 100)`, `countMyPhotos(userId)`, `createSignedUrls`, `uploadPhoto`, `insertPhotoRecord`, `removePhoto`, and `deletePhotoRecord`. |
| `js/pages/auth.js` | `loginPage()`, `signupPage()`, `setupAuthForm(route)` (with `pendingJoin` prompt). |
| `js/pages/feed.js` | Redesigned Home / Photos page: search bar + profile avatar initials header, welcome hero with decorative vector polaroid art & CTAs, Recent Groups cards (real covers & photo counts), `All Photos` / `My Uploads` / `Groups` filter tabs + group chips, `Newest` / `Oldest` sort, Masonry / List view toggle, hover actions (group pill + open full photo), loading skeletons, empty states, and updates sidebar `#nav-storage-text` with real loaded photo count. |
| `js/pages/upload.js` | Redesigned Upload Photos page (`uploadPage()`, `setupUpload()`): search header + avatar initials, drag-and-drop card with vector cloud illustration & honest format note, destination selector (real user groups; `My Photos (Personal)` disabled until nullable `group_id` / Storage RLS confirmed), selected files thumbnail queue with size/status/progress bar/remove/individual retry, sequential real Supabase Storage upload (`compress()` → `uploadPhoto` → `insertPhotoRecord` with orphan cleanup on DB error), and summary banner linking to `#/group/<id>`. |
| `js/pages/groups.js` | Clean modern Groups page (`groupsPage()`, `setupGroups()`): title header with horizontal `Create Group` / `Join with Code` buttons, `"Search your groups..."` input, underline `My Groups` (`admin`) / `Joined` (`non-admin`) tabs, 3/2/1-column equal-height cards with 16:9 signed cover photos (or flat lavender placeholder), role badge, **unique member count** (`listGroupMembersByGroupIds`, deduplicated via `Set`) · photo count, elevated `•••` menu (`Open Group`, `Show QR Code`, `Copy Invite Link`, `Upload Photos`), Create/Join/QR modals, and `state.flash` banner. |
| `js/pages/group.js` | Redesigned Group Details page (`groupPage()`, `setupGroup(groupId)`): breadcrumb + avatar header, large cover banner (newest signed photo, `Private`, member/photo counts, real initials avatar stack, Invite button, `•••` menu), 4 tabs (`Photos`, `Members`, `About`, admin-only `Settings`), `Add Photos` real upload workflow (compress + private bucket + orphan cleanup), Masonry/List photo gallery with filter/sort, Photo Viewer lightbox (uploader, date, Open, Download, authorized Remove), Members list (`profiles` lookup by IDs, no FK join required), and About/Settings cards. |
| `js/pages/profile.js` | Redesigned Profile page (`profilePage()`, `setupProfile()`): summary card with WhatsApp-style avatar (camera badge, action menu: View/Take/Choose/Remove Photo, circular drag+zoom crop modal outputting `512×512` JPEG, full-size viewer modal, graceful `42703` fallback if `profiles.avatar_path` is not yet created), display name, email, real stats (`Your Uploads`, `Groups`, `Private` bucket), `Edit Profile` modal (`updateProfileName`), 4 tabs (`Account` with Profile Picture action, `Storage`, `Preferences` System/Light/Dark cards, `Security` with verification/last sign-in + `Change Password` modal), and Quick Actions (`Change Password`, `Log Out`). *(No fake GB quotas, paid plan card, or data export.)* |
| `js/utils/dom.js` | `say(el, text, ok)` message helper and `renderAvatar(el, url, initials, alt)` avatar/initials renderer. |
| `js/utils/image.js` | `compress(file)` canvas JPEG compressor (max 1600px, quality 0.8) and `cropAvatar(img, opts)` square-to-JPEG avatar cropper (`512×512`, quality 0.85). |
| `js/utils/invite.js` | `safeDecode(param)`, `pendingJoin` localStorage helpers, `buildInviteLink(inviteCode)`. |
| `js/utils/nav-tooltip.js` | `initNavTooltip()` 1-second long-press tooltip for nav icons. |
| `supabase/schema.sql` | Verified live snapshot of Supabase tables, constraints, `handle_new_user` trigger, RPCs (`is_member`, `create_group`, `join_group`), private `photos`/`avatars` buckets, RLS policies, and security audit notes. |

### 1.2 Execution & Data Flow

1. Browser loads `index.html`: applies saved theme before paint, loads CSS (`tokens.css` → `base.css` → `components.css`), loads CDN globals (`supabase`, `qrcode`), executes `js/main.js`, and registers `sw.js`.
2. `js/main.js` attaches `initNavTooltip()` and `hashchange`, then runs `render()`.
3. `router.js` fetches the active session via `services/auth.js` → updates `state.currentUser`.
4. If hash is `#/join/<code>`, decodes safely via `utils/invite.js` and saves `pendingJoin` in `localStorage`.
5. If signed in with `pendingJoin`, consumes the code, calls `services/groups.js` `joinGroup(code)`, stores `{ text, ok }` in `state.flash`, and navigates/re-renders `#/groups`.
6. Applies auth guard (`!currentUser && !isAuth` → `#/login`; `currentUser && isAuth` → `#/feed`).
7. Resolves `activeRoute = pages[route] ? route : "feed"`, injects template into `#view`, toggles `.hidden`/`.no-nav`, highlights active nav link (`group` → `groups`), and calls the page setup handler.
8. Pages call `services/*` for Supabase I/O and `utils/*` for pure helpers (`say`, `compress`, invite links).

### 1.3 Theme Token System (Silk Waves & Glowing Arcs + Glass Pills)

Defined in `css/tokens.css` using zero-dependency inline SVG `data:image/svg+xml` artwork (`--bg-artwork`) + centralized liquid-glass bar tokens (`--glass-*`):

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FBF7FF` | `#220533` |
| `--bg-secondary` / `--sidebar` | `#F2E8FC` / `#F4ECFD` | `#310847` / `#260638` |
| `--surface` | `rgba(255, 255, 255, 0.80)` | `rgba(42, 12, 59, 0.80)` |
| `--primary` | `#7950B5` | `#C084FC` |
| `--primary-hover` | `#6741A0` | `#D8B4FE` |
| `--on-primary` | `#FFFFFF` | `#1E052D` |
| `--border` | `rgba(146, 102, 214, 0.24)` | `rgba(224, 174, 255, 0.22)` |
| `--text` | `#2A1940` | `#FCF6FF` |
| `--muted` | `#6C5A86` | `#D7C0E6` |
| `--selected` | `#E9DDF9` | `rgba(192, 132, 252, 0.26)` |

Global tokens (`--bg-artwork`, `--bg-overlay`, `--glass-bg`, `--glass-border`, `--glass-shadow`, `--glass-active-bg`, `--sidebar-glass`, `--backdrop`) power both theme backgrounds, search/sort/tab/upload-destination/view-toggle glossy pill bars, active nav pill, and modal overlays consistently across every route.

### 1.4 Service Worker Cache Policy

- Current version: `const CACHE = "photoadda-v22";` (bumped to give Light theme the matching silk-wave + glowing-arc SVG artwork).
- Precache `FILES` lists every local file loaded at startup (HTML, manifest, 3 CSS files, all 16 JS modules, 2 icons).
- Network-first (`fetch(e.request, { cache: "no-store" })`), falling back to `caches.match(e.request)` when offline.
- **No dynamic caching:** Private photos, signed URLs, and authenticated Supabase responses are never written to the cache.
- Do **not** bump `CACHE` for documentation-only edits; bump only when precached app assets change and a fresh cache generation is needed.

### 1.5 Known Gaps & Technical Debt (Preserved 1:1 During Refactor)

- External CDNs (`@supabase/supabase-js@2`, `qrcode-generator@1.4.4`) are not offline-cached and have no SRI `integrity` attributes.
- **Database / RLS audit findings (captured in `supabase/schema.sql`):**
  - `group.js` shows **Remove** to group admins, but RLS `"photos delete own"` only allows the uploader/owner to delete (table + storage).
  - Duplicate `UPDATE` policy on `public.profiles` (`"profiles update own"` vs. `"Users can update own profile"`).
  - `avatars` bucket lacks `file_size_limit` and `allowed_mime_types` (unlike `photos`: `10 MB`, `jpeg/png/webp`).
  - `profiles` & `avatars` `SELECT` policies allow any authenticated user to read any profile/avatar if they know its ID/path (can tighten to fellow group members later).
  - `photos.group_id` is nullable, but `is_member(group_id)` blocks `NULL` inserts/reads (keeps `My Photos (Personal)` disabled until personal policies are added).
  - `groups.invite_code` uses `md5(random())` (non-CSPRNG, no expiry); `groups.created_by` & `photos.uploader_id` lack `ON DELETE` rules; no `UPDATE`/`DELETE` policies on `groups` or `group_members`.
- `setupGroups()` `load()` does not clear stale `#grp-msg` if invoked independently.
- Long-press tooltip also triggers on desktop mouse click-and-hold where labels are visible.
- `crypto.randomUUID()` requires a secure context (`localhost` or HTTPS; fails on plain `http://<LAN-IP>`).
- No thumbnails, upload retry queue, in-app photo viewer, or delete/download actions yet.
- Static `<meta name="theme-color" content="#7950B5">` (light mode only).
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
