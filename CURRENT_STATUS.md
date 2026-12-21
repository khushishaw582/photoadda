# CURRENT_STATUS.md

**Last updated:** 2026-12-21 | **Service Worker Cache:** `photoadda-v22`

## Summary

PhotoAdda is a minimal **vanilla HTML + modular CSS + native ES Module JavaScript PWA**. Both **Dark** (confirmed live on `#/profile` — royal violet/magenta silk waves, rose-gold arcs, glossy active nav pill, zero `.pf-tabs` scrollbar) and **Light** (pearl white/lavender silk waves with shimmering lilac-white arcs) now share the exact same bespoke inline-SVG `--bg-artwork` wave design and glossy lavender glass pill bars (`--glass-*`). `sw.js` is bumped to `photoadda-v22`; static checks pass (`0` errors). *(Note: `README.md` intentionally not updated per user preference.)*

## Last Completed Work

- **2026-12-21 (Live `supabase/schema.sql` Snapshot & Security Audit):**
  - Populated `supabase/schema.sql` from the user's real read-only Supabase catalog snapshot: 4 RLS-enabled tables (`profiles`, `groups`, `group_members`, `photos`), constraints, `on_auth_user_created` trigger, 4 `SECURITY DEFINER` functions (`handle_new_user`, `is_member`, `create_group`, `join_group`), 2 private buckets (`photos`: 10 MB `jpeg/png/webp`; `avatars`: no limits yet), and all 15 `public`/`storage.objects` RLS policies.
  - Audited and documented 8 concrete gaps (admin photo-delete RLS mismatch vs. `group.js`, duplicate `profiles` `UPDATE` policy, missing `avatars` size/MIME limits, broad authenticated `profiles`/`avatars` reads, `is_member(group_id)` blocking `NULL` personal uploads, missing `ON DELETE` rules, `md5(random())` invite codes, no `groups`/`group_members` `UPDATE`/`DELETE` policies).
  - Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched; `sw.js` unchanged per docs/SQL-only rule).

- **2026-12-21 (Matching Light Silk-Wave & Glowing-Arc Theme):**
  - Updated Light `:root` `--bg-artwork` in `css/tokens.css` to mirror the Dark theme's exact silk-wave geometry, diagonal light beams, fine curved wireframe lines, and glowing arcs in pearl white/soft lavender/orchid (`#F7EEFF` / `#E9D4FF` / `#FFFFFF` / `#C084FC` / `#E69BE8`), plus translucent `--surface: rgba(255, 255, 255, 0.80)`.
  - Bumped `sw.js` to `photoadda-v22`. Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).

- **2026-12-21 (Custom Light Butterfly Aura, Dark Silk Waves & Glossy Lavender Glass Bars):**
  - Updated `css/tokens.css` with inline-SVG `--bg-artwork` for **Light** (soft white/lilac butterfly-wing mesh) and **Dark** (deep plum/magenta silk waves with diagonal beams, fine wireframe curves, and rose-gold glowing arcs — both `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]`).
  - Added centralized liquid-glass tokens (`--glass-bg`, `--glass-bg-focus`, `--glass-border`, `--glass-shadow`, `--glass-shadow-focus`, `--glass-active-bg`) and tuned translucent `--surface` / `--sidebar-glass` contrast.
  - Updated `css/base.css` (`body::before` renders `--bg-artwork`, `body::after` renders `--bg-overlay`, glossy active `.nav a.active` pill).
  - Updated `css/components.css` to apply glossy pill glass styling to `.home-search input`, `.groups-search input`, `.gallery-tabs`, `.gallery-sort`, `.view-toggle`, and `.upload-dest-select-wrap select`, with `z-index: 1` on nested `<svg>` icons so they stay crisp above `backdrop-filter`.
  - Bumped `sw.js` to `photoadda-v21`. Verified CSS brace balance + static import/asset verifier (`0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).

- **2026-12-21 (Cross-Page Profile Avatar Propagation + `.pf-tabs` Scrollbar Fix):**
  - Added `state.myProfile` cache in `js/state.js` and `getAvatarSignedUrls`, `setMyProfileCache`, `getMyProfileCached` (50m TTL, `42703` fallback, cleared in `signOut()`) in `js/services/auth.js`.
  - Updated `getProfilesByIds` in `js/services/groups.js` to include `avatar_path`.
  - Updated `js/pages/profile.js` to refresh `state.myProfile` on initial load, name update, avatar upload, and avatar removal.
  - Updated `js/pages/feed.js`, `js/pages/upload.js`, and `js/pages/group.js` to render real signed avatars via `renderAvatar()` (including Group Details banner stack and Members tab via batch `getAvatarSignedUrls`).
  - Added `overflow: hidden` to `.home-avatar`, `.gd-stack-avatar`, and `.gd-member-avatar`, and `overflow-y: hidden` to `.pf-tabs` (fixes small vertical scrollbar seen in Profile screenshot) in `css/components.css`.
  - Bumped `sw.js` to `photoadda-v20`. Verified statically (`node --check` + `verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).

- **2026-12-21 (Global Soft Lavender Aurora Background System):**
  - Updated `css/tokens.css` with exact Light (`#F8F6FC` / `#F0EBFA` / `#FFFFFF` / `#7950B5` / `#E9DDF9`) and Dark (`#171321` / `#211B30` / `#292238` / `#A78BFA` / `#493568`) palettes plus centralized `--bg-secondary`, `--bg-gradient`, `--aurora-1..3`, `--aurora-orb-1..2`, `--sidebar-glass`, and `--backdrop` tokens (system dark + forced dark kept synchronized).
  - Updated `css/base.css` with `html` base color, fixed `--bg-gradient` on `body` (`isolation: isolate; min-height: 100vh; overflow-x: clip`), static non-interactive `body::before`/`body::after` radial glows and blurred ambient orbs (`z-index: -1; pointer-events: none`), and frosted `.nav` (`--sidebar-glass`, `backdrop-filter: blur(12px)`, `z-index: 20` — safely below menus/tooltips/modals).
  - Updated `.modal-backdrop` in `css/components.css` to use `var(--backdrop)` + subtle `backdrop-filter: blur(6px)`.
  - Synced `<meta name="theme-color">` in `index.html` and `theme_color` in `manifest.json` to `#7950B5`.
  - Bumped `sw.js` to `photoadda-v19`. Verified statically (`verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).

- **2026-12-21 (WhatsApp-Style Profile Picture System on `#/profile`):**
  - Extended `js/services/auth.js` (`getProfile`, `updateAvatarPath`, `uploadAvatar`, `removeAvatarFile`, `getAvatarSignedUrl` targeting a dedicated private `avatars` bucket), `js/utils/image.js` (`cropAvatar` outputting `512×512` JPEG quality `0.85`), and `js/utils/dom.js` (`renderAvatar`).
  - Appended `.avatar-img`, `.pf-avatar-wrap`, `.pf-avatar-trigger`, `.pf-cam-badge`, `.pf-avatar-menu`, `.crop-*`, and `.pf-viewer-img` styles to `css/components.css`.
  - Updated `js/pages/profile.js` with camera badge, avatar action menu (`View Photo`, `Take Photo` via `capture="user"`, `Choose Photo`, `Remove Photo`), interactive circular crop modal (pointer drag + zoom slider `1`–`3`, updated hint `"Drag to move · Use slider to zoom"`), full-size circular photo viewer modal, orphan file cleanup on DB error, old file cleanup on replace/remove, `Account` tab `Profile Picture` row button, and graceful `42703` fallback to `getProfileName()` when `profiles.avatar_path` has not yet been added in Supabase.
  - Bumped `sw.js` to `photoadda-v18`. Verified statically (`node --check` + `verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).

- **2026-12-21 (Profile Page Redesign):**
  - Extended `js/services/auth.js` (`updateProfileName`, `updatePassword`) and `js/services/storage.js` (`countMyPhotos`).
  - Rebuilt `js/pages/profile.js` and added `.pf-*` styles in `css/components.css`: header + avatar, summary card (initials avatar, name, email, `Edit Profile` modal, real `Your Uploads` / `Groups` / `Private` stats), 4 tabs (`Account`, `Storage`, `Preferences` with System/Light/Dark cards, `Security` with verification/last sign-in + `Change Password` modal), and Quick Actions (`Change Password`, `Log Out`). Also handles `profiles` query errors via `say()`.
  - Intentionally omitted fake GB storage quotas, paid `Your Plan / Upgrade Now` card, notification bell, and fake `Download My Data` export.
  - Bumped `sw.js` to `photoadda-v17`. Verified statically (`node --check` + `verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).
- **2026-12-21 (Groups Member Count + Group Details Redesign):**
  - Extended `js/services/groups.js` (`getGroup` selects `id, name, invite_code`; added `listGroupMembersByGroupIds`, `listGroupMembers`, `getProfilesByIds` — no FK join required) and `js/services/storage.js` (`listGroupPhotos` selects `uploader_id, taken_at, created_at`; added `deletePhotoRecord`).
  - Updated `js/pages/groups.js` to fetch and deduplicate unique `user_id` per `group_id` via `Set`, displaying `👥 N members · M photos` (card layout/colors/sizes unchanged; automatically refreshes after create/join/load).
  - Rebuilt `js/pages/group.js` and added `.gd-*`/`.lightbox-*` styles in `css/components.css`: breadcrumb + avatar bar, cover banner (newest signed photo, `Private`, member/photo counts, initials avatar stack, Invite button, `•••` menu), 4 tabs (`Photos`, `Members`, `About`, admin-only `Settings`), real `Add Photos` upload flow, Masonry/List toggle + filter/sort, Photo Viewer lightbox (Open, Download, authorized Remove), Members list, and About/Settings cards.
  - Bumped `sw.js` to `photoadda-v16`. Verified statically (`node --check` + `verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).
- **2026-12-21 (Groups Page — Clean Modern Redesign):**
  - Replaced `js/pages/groups.js` markup and `.groups-*`/`.group-card*`/`.group-menu*` styles in `css/components.css`: removed extra top search/avatar row and decorative gradients; horizontal `Create Group` + `Join with Code` header row (stacks full-width on mobile); `"Search your groups..."` bar; underline `My Groups`/`Joined` tabs; 3-col desktop / 2-col tablet / 1-col mobile equal-height cards; 16:9 rounded cover images (real signed photo or flat lavender placeholder); bold group name + `•••` button + role badge + real photo count; elevated `•••` dropdown (`menu-open` `z-index: 50`) with icons for Open Group, Show QR Code, Copy Invite Link, and Upload Photos.
  - Bumped `sw.js` to `photoadda-v15`. Passed `node --check` and `verify_fast.js` (`0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` untouched).
- **2026-12-21 (Groups Page Redesign):**
  - Rebuilt `js/pages/groups.js` and added Groups/modal styles in `css/components.css` (Lavender Dream CSS variables only; no DB/backend/other-page changes).
  - Features: header `"Search groups..."` + user initials avatar, `+ Create Group` & `Join with Code` buttons, `My Groups` (`admin`) / `Joined` (`non-admin`) tabs (omitted `Invitations` tab — no pending invites table), image-based responsive group cards with real signed latest cover photo (or vector placeholder), role badge, photo count, invite code (member count omitted — RLS-safe honesty), `···` more-options menu (`Open group`, `Show QR code`, `Copy invite link`, `Upload photos`), polished modals for Create Group, Join Group, and QR Invite (with copy link + 2s reset), `state.flash` support, and Escape/backdrop closing.
  - Bumped `sw.js` to `photoadda-v14`. Passed `node --check` and `verify_fast.js` (`0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` left untouched).
- **2026-12-21 (Upload Photos Page Redesign):**
  - Rebuilt `js/pages/upload.js` (`uploadPage()`, `setupUpload()`) and added Upload styles in `css/components.css` (using Lavender Dream CSS variables only).
  - Wired `setupUpload()` in `js/router.js`.
  - Features: header search (filters selected files & destination groups) + user initials avatar, lavender dashed drag-and-drop card with vector cloud illustration & honest format note (no fake 50 MB cap), destination dropdown (real user groups; `My Photos (Personal)` disabled pending DB/RLS confirmation), thumbnail queue (filename, file size, remove, Clear All, staged progress bar, status, individual Retry), real sequential Supabase Storage upload (`compress()` → `uploadPhoto` → `insertPhotoRecord` with orphan cleanup), and summary banner with `View group →` link.
  - Bumped `sw.js` to `photoadda-v13`. Verified statically (`node --check` + `verify_fast.js`: `0` errors). Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` left untouched).
- **2026-12-21 (Home / Photos Page Redesign):**
  - Updated `css/tokens.css` (added shadow, radius, hero gradient, and skeleton shimmer tokens for light & dark themes).
  - Updated `index.html` and `css/base.css` (added PhotoAdda logo icon mark and desktop Storage card `#nav-storage`; kept ONLY Logo, Photos, Upload, Groups, Profile, Storage — no Settings, Help & Support, or Favorites).
  - Updated `js/services/storage.js` (read-only addition of `uploader_id, created_at` to `listRecentPhotos`, default limit `100` — no DB/backend changes).
  - Redesigned `js/pages/feed.js` and added styles in `css/components.css`: search bar + user avatar initials header, welcome hero with decorative SVG polaroid illustration & CTAs, Recent Groups cards (real cover thumbnails & counts), `All Photos` / `My Uploads` / `Groups` tabs + group chips, `Newest` / `Oldest` sort, Masonry / List view toggle, hover actions (group pill + open full photo), shimmer skeletons, empty states, and live sidebar photo count.
  - Bumped `sw.js` to `photoadda-v12`. Passed `node --check` and path/import verification. Updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` left untouched as requested).
- **2026-12-21 (Dynamic Feed + `sw.js` Cache-Bust Fix):**
  - Audited user's new `js/pages/feed.js` (`setupFeed()`), `js/services/storage.js` (`listRecentPhotos(60)`), and `js/router.js` (`if (activeRoute === "feed") setupFeed()`). All 19 JS files, 32 imports, 51 named imports, 26 `sw.js` `FILES`, and 7 HTML refs passed static verification (`0` errors).
  - Fixed `sw.js` `install` precaching to pass `new Request(url, { cache: "no-store" })` (prevents `c.addAll()` from caching stale HTTP responses) and bumped `CACHE` from `photoadda-v10` → `photoadda-v11`.
  - Added `!grids.size` fallback message in `js/pages/feed.js` when all signed URLs fail/return `null`.
  - Updated all 5 root docs with screenshot-verified status and `photoadda-v11`.
- **2026-12-21 (Modular Refactor — Strict 1:1 Behavior):**
  - Split `css/style.css` into `css/tokens.css`, `css/base.css`, and `css/components.css` (exact cascade preserved, including desktop `.grid` breakpoint inside `components.css`).
  - Converted `js/config.js` to ES Module exports (values unchanged).
  - Split `js/app.js` into `js/main.js`, `js/router.js`, `js/state.js`, `js/services/` (`supabase.js`, `auth.js`, `groups.js`, `storage.js`), `js/pages/` (`auth.js`, `feed.js`, `upload.js`, `groups.js`, `group.js`, `profile.js`), and `js/utils/` (`dom.js`, `image.js`, `invite.js`, `nav-tooltip.js`).
  - Updated `index.html` to load the 3 CSS files and `<script type="module" src="js/main.js">`.
  - Updated `sw.js` `FILES` to match all local assets and bumped `CACHE` once from `photoadda-v9` → `photoadda-v10`.
  - Moved `docs/ARCHITECTURE.md` → root `ARCHITECTURE.md` (removed empty `docs/`), removed old `css/style.css` and `js/app.js`, and created `supabase/schema.sql` placeholder.
  - Updated all 5 root docs (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) with multi-AI instructions (Antigravity, Claude Free, others) and SW cache policy. No `DATABASE.md`, `FEATURES.md`, `DEPLOYMENT.md`, or `CLAUDE.md` created.

## Current Implementation Snapshot

- **Implemented & statically verified (pending full browser testing):** Auth (`login`/`signup`/`logout`), redesigned `#/feed` (welcome hero, recent groups, filters/sort, Masonry/List, real signed URLs), redesigned `#/upload` (drag-and-drop queue, group destination, retry, orphan cleanup), redesigned `#/groups` (3/2/1-col 16:9 covers, real unique member counts, Create/Join/QR modals, elevated `•••` menu), redesigned `#/group/<id>` (cover banner, 4 tabs incl. admin-only `Settings`, Masonry/List gallery, lightbox with authorized Remove, Members via `getProfilesByIds`), redesigned `#/profile` (summary card, real stats, `Edit Profile` & `Change Password` modals, 4 tabs, Quick Actions, WhatsApp-style avatar menu/cropper/viewer), SVG icon nav + logo mark + `#nav-storage` card + 1s long-press tooltip, PWA manifest + `sw.js` (`photoadda-v18`).
- **Backend schema documented (`supabase/schema.sql`):** Verified live snapshot populated and audited. All 4 public tables have RLS enabled and both Storage buckets are private (`photos` 10 MB `jpeg/png/webp`; `avatars` unrestricted). `My Photos (Personal)` remains disabled because RLS requires `is_member(group_id)` (blocks `NULL`).
- **Planned only:** Avatar propagation to `feed.js`/`upload.js`/`group.js`, AI face matching, friends list, thumbnails, offline upload queue, ZIP download, Web Push, optional Cloudflare R2/Worker migration.

## Known Issues & Risks

1. **Avatar backend setup pending:** Until the user runs the `avatars` bucket + `profiles.avatar_path` SQL and RLS policies in Supabase, `#/profile` falls back gracefully (`42703`) to initials and shows a setup note under `Account → Profile Picture`.
2. **Untested in browser:** All 5 redesigned screens and the new WhatsApp-style avatar flow are statically verified (`node --check` + `verify_fast.js`) but need end-to-end runtime verification in Chrome/mobile.
3. **RLS / schema audit items (see `supabase/schema.sql` Section 8):** Admin photo-delete mismatch (`group.js` shows Remove, RLS allows uploader/owner only), duplicate `profiles` `UPDATE` policy, no `avatars` size/MIME limits, broad authenticated `profiles`/`avatars` reads, `md5(random())` invite codes, and no `ON DELETE` rules on `groups.created_by` / `photos.uploader_id`.
4. **Deferred minor issues:**
   - `js/pages/groups.js`: `load()` does not clear stale `#grp-msg`.
   - `js/utils/nav-tooltip.js`: long-press tooltip also triggers on desktop mouse hold.
   - `crypto.randomUUID()` in upload flows requires `localhost` or HTTPS (not plain `http://<LAN-IP>`).
   - `localStorage.pendingJoin` is not cleared on explicit logout.
   - No client-side file-size cap before `compress()` decodes images.
   - Static light-mode `<meta name="theme-color" content="#7651B5">`.
   - External CDN scripts (`supabase-js@2`, `qrcode-generator@1.4.4`) have no offline cache or SRI hashes; no CSP configured.
   - `css/components.css` / `css/base.css` retain the original duplicate `.group-item` and split `.nav a` rules.

## Immediate Next Steps

1. Run the SQL setup in Supabase SQL Editor to add `profiles.avatar_path`, create the private `avatars` bucket, and enable owner-write / authenticated-read RLS policies (and confirm `profiles` `UPDATE` policy allows `auth.uid() = id`).
2. Hard-refresh `http://localhost:8000` (`Ctrl + Shift + R`) to activate `sw.js` `photoadda-v19`, then verify the Soft Lavender Aurora background and contrast across every page in both Light and Dark themes (plus `#/profile` avatar upload/crop/view/remove).
3. Once verified, optionally propagate real signed avatars to header/member avatars on `feed.js`, `upload.js`, and `group.js`.
4. Paste actual Supabase SQL schema, RPCs, Storage bucket config, and RLS policies into `supabase/schema.sql` for security review.

## Changelog

- **2026-12-21:** Populated `supabase/schema.sql` from verified live Supabase snapshot and documented RLS/security audit findings in `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped; `sw.js` unchanged at `photoadda-v22`).

- **2026-12-21:** Matched Light theme background to Dark theme's silk-wave + diagonal beam + glowing-arc SVG artwork (pearl white & soft lavender); bumped `sw.js` to `photoadda-v22`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).

- **2026-12-21:** Implemented Light butterfly-aura SVG background, Dark violet/magenta silk-wave + rose-gold arc SVG background, and glossy lavender glass pill bars across search/sort/tab/toggle/select/nav controls; bumped `sw.js` to `photoadda-v21`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).

- **2026-12-21:** Propagated real signed profile avatars across `#/feed`, `#/upload`, and `#/group/<id>` (header, banner stack, Members tab) via shared `state.myProfile` cache; added `overflow: hidden` to avatar circles and fixed `.pf-tabs` vertical scrollbar; bumped `sw.js` to `photoadda-v20`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).

- **2026-12-21:** Implemented global **Soft Lavender Aurora** background and theme token system (`css/tokens.css`, `css/base.css`, `.modal-backdrop` in `css/components.css`, `index.html`, `manifest.json`); bumped `sw.js` to `photoadda-v19`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).

- **2026-12-21:** Added WhatsApp-style profile picture system on `#/profile` (camera badge, action menu, circular drag+zoom cropper, full-size viewer, private `avatars` bucket + `profiles.avatar_path` helpers with `42703` fallback); bumped `sw.js` to `photoadda-v18`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).

- **2026-12-21:** Redesigned Profile page (`#/profile`) with summary card, real stats, `Account`/`Storage`/`Preferences`/`Security` tabs, Edit Profile & Change Password modals, and Quick Actions; extended `auth.js`/`storage.js`; bumped `sw.js` to `photoadda-v17`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).
- **2026-12-21:** Added real unique member counts to Groups cards (`listGroupMembersByGroupIds` + `Set`) and redesigned Group Details page (`#/group/<id>`) with cover banner, 4 tabs (admin-only `Settings`), Masonry/List gallery, lightbox with authorized Remove, and Members/About tabs; bumped `sw.js` to `photoadda-v16`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).
- **2026-12-21:** Refined Groups page (`#/groups`) to clean modern 3/2/1-col 16:9 layout, underline tabs, flat placeholder, and elevated `•••` menu; bumped `sw.js` to `photoadda-v15`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md` (`README.md` skipped).
- **2026-12-21:** Redesigned Groups page (`#/groups`) with image-based cards, real signed covers, `My Groups`/`Joined` tabs, search, `···` options menu, and Create/Join/QR modals; bumped `sw.js` to `photoadda-v14`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md` (`README.md` skipped per instruction).
- **2026-12-21:** Redesigned Upload Photos page (`#/upload`) with real drag-and-drop queue, group destination selector, staged progress, retry, and orphan cleanup; wired `setupUpload()` in `js/router.js`; bumped `sw.js` to `photoadda-v13`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md` (`README.md` skipped per instruction).
- **2026-12-21:** Redesigned Home / Photos page (`#/feed`) and sidebar (logo mark + real photo-count Storage card); added `uploader_id, created_at` to `listRecentPhotos(100)`; bumped `sw.js` to `photoadda-v12`; updated `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md` (`README.md` skipped per instruction).
- **2026-12-21:** Audited dynamic `#/feed` (`setupFeed()`, `listRecentPhotos(60)`); fixed `sw.js` `install` precache to use `cache: "no-store"`, bumped `CACHE` to `photoadda-v11`, added `!grids.size` fallback in `js/pages/feed.js`, and updated all 5 root docs.
- **2026-12-21:** Refactored project to minimal native ES Modules + 3 CSS files (strict 1:1 behavior), bumped `sw.js` to `photoadda-v10`, moved `ARCHITECTURE.md` to root, added `supabase/schema.sql` placeholder, updated all 5 root docs.
- **2026-12-21:** Audited `#/group/<id>` photo gallery/upload updates; fixed missing `setupGroup(param)` call, `activeRoute` highlight, `!groupId` redirect, picker cancel guard, upload `input.disabled`, orphan Storage cleanup, and `#/upload` typo; bumped `sw.js` to `photoadda-v9`.
- **2026-12-21:** Audited SVG icon nav, `say()`, `localStorage.pendingJoin`, and long-press tooltip updates; fixed edge-case bugs and iOS safe-area bottom nav height; bumped `sw.js` to `photoadda-v7`.
- **2026-12-21:** Created `.gitignore` and `.gitattributes`, initialized Git (`e3886cd`), configured `origin`.
- **2026-12-21:** Fixed misplaced `qrcode` guard (moved to `qrBtn`); updated `sw.js` to `photoadda-v5`.
- **2026-12-21:** Implemented `#/groups` (`create_group`/`join_group` RPCs, list, copy code); `sw.js` `photoadda-v3`.
- **2026-12-21:** Created initial 5 project docs; fixed syntax error & misplaced `#theme-select` listener in `js/app.js`.
