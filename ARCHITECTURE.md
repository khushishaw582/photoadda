# Architecture

**Last updated:** 2026-12-26 | **Status:** Early modular client-side prototype (backend schema SQL documented; planned AI/feed features not yet built)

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
|  - js/pages/       (auth, feed, my-photos, shared,    |
|                     find, favorites, trash, storage,  |
|                     upload, groups, create-event,     |
|                     group, profile)                   |
|  - js/utils/       (dom, image, invite, nav-tooltip)  |
|  - manifest.json   (standalone PWA metadata)          |
|  - sw.js           (photoadda-v30, no-store net-1st)  |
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
|                      file_path, taken_at, created_at, |
|                      deleted_at),                     |
|              favorites (user_id, photo_id, created_at)|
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
| `index.html` | Metadata (`manifest.json`, `theme-color`, icons, Google Fonts `Playfair Display` + `DM Sans`), synchronous theme preload script, static `<nav class="nav">` (official continuous-line PhotoAdda camera logo + tagline, inline SVG nav icons, `aria-label`, `<span class="nav-label">`, desktop Storage card `#nav-storage`), `<main id="view">`, CSS load order (`tokens.css` → `base.css` → `components.css`), CDN scripts (`@supabase/supabase-js@2`, `qrcode-generator@1.4.4`), `<script type="module" src="js/main.js">`, and `sw.js` registration (`{ updateViaCache: "none" }`). |
| `manifest.json` | Standalone PWA identity (`PhotoAdda`), `start_url: "./index.html"`, `scope: "./"`, theme/bg colors, `192x192` & `512x512` PNG icons. |
| `sw.js` | Precaches local static startup `FILES` into `photoadda-v30` on `install` (`skipWaiting`, fetching each file with `{ cache: "no-store" }`), deletes old caches and calls `clients.claim()` on `activate`, serves same-origin non-OAuth `GET` requests network-first (`{ cache: "no-store" }`) with offline precache fallback (never intercepts Supabase Auth/Storage or Google OAuth). |
| `css/tokens.css` | Warm Cream & Espresso Editorial design tokens (`--font-display: Playfair Display`, `--font-body: DM Sans`, sunlit linen & dappled leaf-shadow SVG `--bg-artwork`, `--circle-bg`, `--input-bg`, `--glass-*`, `--surface`, `--sidebar-glass`, `--backdrop`, `--hero-*`, `--skeleton-*`) for light, system dark, and forced dark. |
| `css/base.css` | Reset, global typography (`Playfair Display` headings/logo + `DM Sans` body/forms), `html`/`body` fixed inline-SVG leaf-shadow layers (`body::before`/`body::after`, `isolation: isolate`, `z-index: -1`, `pointer-events: none`), frosted `.nav` with active pill (`--glass-active-bg`, `z-index: 20`), `main`, `main.no-nav` full-bleed auth reset, nav icon rules, and `.nav-tip` tooltip. |
| `css/components.css` | `.grid` & `.photo`, `.auth` forms, `.error`/`.ok`, `.card`, `.row`, `.group-item`/`.actions`, `.qr-box`, `.back`, `.group-link`, `label.btn`, `.grid img`, Home (`.home*`, `.recent-groups`, `.gallery-*`, `.masonry`, `.photo-tile`, `.photo-list`, `.skeleton`, `.empty-state`), Upload (`.upload-*`, `.dropzone`), Groups & modals (`.groups-*`, `.group-card*`, `.group-menu*`, `.modal-*`, `.qr-modal-*`), Group Details & lightbox (`.gd-*`, `.lightbox-*`), and Profile & avatar cropper (`.pf-*`, `.avatar-img`, `.crop-*`). |
| `js/config.js` | Exports `SUPABASE_URL` and `SUPABASE_KEY` (publishable key). |
| `js/state.js` | Holds shared mutable runtime state (`currentUser`, `myProfile` signed-avatar cache, one-time `flash`). |
| `js/main.js` | Entry point: waits cleanly for OAuth callbacks (`?code=`, `#access_token=`, `?error=`) before initial `render()`, cleans URL via `history.replaceState`, subscribes to `onAuthStateChange` (`SIGNED_IN`, `SIGNED_OUT`, `PASSWORD_RECOVERY`), initializes nav tooltip, and binds `hashchange`. |
| `js/router.js` | Calls `getSession()`, parses hash (`route`, `param`), handles `#/join/CODE` `pendingJoin` auto-join, enforces auth redirect guard, resolves `activeRoute`, renders page HTML, updates nav visibility & active link (`group` / `create-event` highlight `groups`), and calls page setup functions. |
| `js/services/supabase.js` | Creates and exports the single `db` client with explicit `auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }`. |
| `js/services/auth.js` | Wraps `getSession`, `signIn`, `signUp`, `signOut` (clears `state.myProfile`), `resetPassword`, `isGoogleAuthEnabled`, `signInWithGoogle`, `onAuthStateChange`, `getProfileName`, `getProfile` (`name, avatar_path`), `updateProfileName`, `updateAvatarPath`, `uploadAvatar`, `removeAvatarFile`, `getAvatarSignedUrl`, `getAvatarSignedUrls` (private `avatars` bucket), `setMyProfileCache`, `getMyProfileCached`, and `updatePassword`. |
| `js/services/groups.js` | Wraps `listMyGroups` (includes `created_by, created_at`), `getGroup` (`id, name, invite_code`), `listGroupMembersByGroupIds`, `listGroupMembers`, `getProfilesByIds` (`id, name, avatar_path`), `createGroup` RPC, `joinGroup` RPC, and `updateGroupDetails` (optional event metadata). |
| `js/services/storage.js` | Wraps `listGroupPhotos`, `listRecentPhotos`, `listMyPhotos`, `countMyPhotos`, `createSignedUrls`, `uploadPhoto`, `insertPhotoRecord`, `removePhoto`, `deletePhotoRecord`, plus optional Favorites (`listFavoritePhotos`, `addFavorite`, `removeFavorite`) and Trash (`listTrashedPhotos`, `restorePhoto`, `softDeletePhoto`) helpers. |
| `js/pages/auth.js` | Warm Editorial split-layout (desktop) / stacked (mobile) `loginPage()`, `signupPage()`, `setupAuthForm(route)`: minimalist line-art camera logo, `— PhotoAdda —` wordmark, tagline, icon inputs, password show/hide eye toggles, Remember me (`localStorage.rememberedEmail`), Forgot Password modal (`resetPassword`), Continue with Google (`signInWithGoogle`), inline field validation (`novalidate`, min 8 chars on signup, confirm match), and `pendingJoin` notice. |
| `js/pages/feed.js` | Warm Editorial Main Dashboard (`feedPage()`, `setupFeed()`): personalized time-of-day greeting + search bar + real avatar, stats row (`Total Events`, `Total Photos`, `My Memories`) + `+ Create New Event` modal (`createGroup` RPC), `Find My Photos` banner with polaroid art, `Recent Events` grid (+ dashed Create card), `Recently Uploaded Photos` strip (5 thumbs + `+N` overflow), `Shared Albums` (real joined/multi-member groups with creator name), mobile Storage card, and full filterable/sortable Masonry/List gallery (`All Photos` / `My Memories` / `Events`). |
| `js/pages/my-photos.js` | Dedicated My Photos page (`myPhotosPage()`, `setupMyPhotos()`): real photos uploaded by the current user (`listMyPhotos`), search by event name, `Newest`/`Oldest` sort, Grid/List toggle, empty state → Upload. |
| `js/pages/shared.js` | Dedicated Shared Albums page (`sharedPage()`, `setupShared()`): real joined / multi-member events with creator name, unique member count, photo count, cover thumbnails, and search. |
| `js/pages/find.js` | Dedicated Find My Photos page (`findPage()`, `setupFind()`): search & filter across events, uploaders, date range (`Today` / `7d` / `30d`), and sort (AI face matching noted as future phase). |
| `js/pages/favorites.js` | Dedicated Favorites page (`favoritesPage()`, `setupFavorites()`): real `public.favorites` list with signed URLs, trashed-photo filtering, and remove toggle. |
| `js/pages/trash.js` | Dedicated Trash page (`trashPage()`, `setupTrash()`): soft-deleted photos (`photos.deleted_at`) with Restore & permanent delete. |
| `js/pages/storage.js` | Dedicated Storage page (`storagePage()`, `setupStorage()`): real upload/event counts and verified private bucket limits (`photos`: 10 MB, JPEG/PNG/WEBP; `avatars`: 512×512 JPEG). |
| `js/pages/upload.js` | Redesigned Upload Photos page (`uploadPage()`, `setupUpload()`): search header + avatar initials, drag-and-drop card with vector cloud illustration & honest format note, destination selector (real user groups; `My Photos (Personal)` disabled until nullable `group_id` / Storage RLS confirmed), selected files thumbnail queue with size/status/progress bar/remove/individual retry, sequential real Supabase Storage upload (`compress()` → `uploadPhoto` → `insertPhotoRecord` with orphan cleanup on DB error), and summary banner linking to `#/group/<id>`. |
| `js/pages/create-event.js` | Dedicated Create New Event screen (`#/create-event`): 6 category tiles (`Wedding`, `Birthday`, `College Fest`, `Trip`, `Party`, `Other Events`), event name/description/privacy, drag-and-drop cover image (`compress()` → private `photos` bucket), custom interactive calendar date picker sheet, mobile category sheet + 2-step flow, real `createGroup()` RPC + best-effort `updateGroupDetails()`, and **Event Created!** celebration screen with real invitation link, copy, Web Share, and client-side QR code. |
| `js/pages/groups.js` | Clean modern Groups page (`groupsPage()`, `setupGroups()`): title header with horizontal `Create Group` / `Join with Code` buttons, `"Search your groups..."` input, underline `My Groups` (`admin`) / `Joined` (`non-admin`) tabs, 3/2/1-column equal-height cards with 16:9 signed cover photos (or flat lavender placeholder), role badge, **unique member count** (`listGroupMembersByGroupIds`, deduplicated via `Set`) · photo count, elevated `•••` menu (`Open Group`, `Show QR Code`, `Copy Invite Link`, `Upload Photos`), Create/Join/QR modals, and `state.flash` banner. |
| `js/pages/group.js` | Redesigned Group Details page (`groupPage()`, `setupGroup(groupId)`): breadcrumb + avatar header, large cover banner (newest signed photo, `Private`, member/photo counts, real initials avatar stack, Invite button, `•••` menu), 4 tabs (`Photos`, `Members`, `About`, admin-only `Settings`), `Add Photos` real upload workflow (compress + private bucket + orphan cleanup), Masonry/List photo gallery with filter/sort, Photo Viewer lightbox (uploader, date, Open, Download, authorized Remove), Members list (`profiles` lookup by IDs, no FK join required), and About/Settings cards. |
| `js/pages/profile.js` | Profile & Settings (`#/profile`): desktop 2-column / mobile drill-down navigation (**Profile**, **Account Settings** with Full Name, Email, Verification, Change Password, real Last Sign In & browser Device, **Preferences** with quick Dark/Light switch + System/Light/Dark cards, **About PhotoAdda** with real counts), WhatsApp-style avatar menu + enhanced **360° Photo Editor** (`cropAvatar` + rule-of-thirds grid, `0°–360°` rotation & ±90°, Brightness/Contrast/Saturation, Zoom/pan, 6 real canvas Filters, Reset), and **Logout?** confirmation modal. |
| `js/utils/dom.js` | `say(el, text, ok)`, `renderAvatar(el, url, initials, alt)`, and `createFavButton`/`setFavButtonState` pure DOM helpers. |
| `js/utils/image.js` | `compress(file)` (max 1600px JPEG 80%), `AVATAR_FILTERS`, `buildAvatarFilter`, and `cropAvatar(img, opts)` (360° rotation, Brightness/Contrast/Saturation, Filters, Zoom/pan → `512×512` JPEG). |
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

### 1.3 Theme & Typography Token System (Warm Cream & Espresso Editorial)

Defined in `css/tokens.css` with Google Fonts (`Playfair Display` headings/logo + `DM Sans` UI/body, loaded in `index.html` with graceful serif/sans fallbacks offline) and inline-SVG dappled leaf-shadow artwork (`--bg-artwork`):

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#F3E6DA` | `#1B130E` |
| `--bg-secondary` / `--sidebar` | `#ECDEC9` / `#EFE2D4` | `#241913` / `#201610` |
| `--surface` | `rgba(251, 246, 240, 0.94)` | `rgba(41, 29, 22, 0.90)` |
| `--primary` | `#7B4B2A` | `#D4A373` |
| `--primary-hover` | `#643B1F` | `#E0B68D` |
| `--on-primary` | `#FFFBF7` | `#1B130E` |
| `--border` | `#E0D0C0` | `rgba(212, 163, 115, 0.22)` |
| `--text` | `#3A2215` | `#F7EFE6` |
| `--muted` | `#756154` | `#C2AF9D` |
| `--selected` | `#ECE0D2` | `rgba(212, 163, 115, 0.20)` |

Global tokens (`--font-display`, `--font-body`, `--bg-artwork`, `--bg-overlay`, `--circle-bg`, `--input-bg`, `--glass-*`, `--sidebar-glass`, `--backdrop`) keep every screen, modal, and control bar synchronized across Light, Dark, and System themes.

### 1.4 Service Worker Cache Policy

- Current version: `const CACHE = "photoadda-v30";` (bumped for Google OAuth PKCE callback fix, hash-free redirect URL, `SIGNED_IN`/`SIGNED_OUT` listener, and cross-origin `sw.js` bypass).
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
- Static `<meta name="theme-color" content="#7B4B2A">` (light mode only).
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
