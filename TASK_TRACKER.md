# TASK_TRACKER.md

**Last updated:** 2026-12-21

Categories:
- **Completed** (`[x]`): verified statically or end-to-end (note clearly how verified)
- **In Progress** (`[~]`): implemented in code, **not yet runtime-tested in browser**
- **Pending** (`[ ]`): not implemented yet

> Rule: Never mark an untested runtime feature as completed/verified.

## Completed

- [x] Define problem, concept, free-tier stack, and Lavender Dream theme tokens (planning phase)
- [x] Confirm vanilla HTML/CSS/JS zero-build architecture (no framework/bundler/`package.json`)
- [x] Initialize Git repository (`main`, initial commit `e3886cd`), `.gitignore`, `.gitattributes`, remote `origin`
- [x] Fix initial `js/app.js` syntax error & misplaced `#theme-select` logic (superseded by modular refactor)
- [x] Fix `sw.js` precache list, `skipWaiting()` / `clients.claim()` / `cache: "no-store"`, and `index.html` `{ updateViaCache: "none" }` + `.catch(console.error)` (static check)
- [x] Move `typeof qrcode === "undefined"` guard from `copyBtn` into `qrBtn` (preserved in `js/pages/groups.js`)
- [x] Fix malformed `#/join/` `decodeURIComponent` risk, `activeRoute` nav highlight, `longPressed` cancel reset, `copyBtn` timer cleanup, group form in-flight button disable, and iOS safe-area bottom nav height
- [x] Fix missing `setupGroup(param)` call, `!groupId` redirect, cancelled picker guard, upload `input.disabled`, orphan Storage cleanup on DB insert failure, and `#/upload` typo
- [x] **Modular refactor (strict 1:1 behavior):** split `css/style.css` → `css/tokens.css`, `css/base.css`, `css/components.css`; split `js/app.js` → native ES Modules (`js/main.js`, `js/router.js`, `js/state.js`, `js/config.js`, `js/services/*`, `js/pages/*`, `js/utils/*`); moved `docs/ARCHITECTURE.md` → root `ARCHITECTURE.md` (removed `docs/`); added `supabase/schema.sql` placeholder; bumped `sw.js` once to `photoadda-v10` with updated `FILES` (static checks passed; **not yet browser-tested**)

- [x] **Browser spot-check (from screenshots):** Desktop sidebar + Light theme, Profile display (`profiles.name` + email), Groups list (`Banaras`, `japan`), and Group photo gallery (`#/group/<id>` rendering uploaded photo via signed URL) all confirmed working
- [x] Fix `sw.js` `install` precache to fetch fresh copies (`cache: "no-store"`), bump to `photoadda-v11`, and add empty-signed-URL guard in `js/pages/feed.js` (statically verified)
- [~] **Home / Photos page redesign (`#/feed`):** Lavender Dream welcome hero (vector polaroid art, Upload Photos / Create Group buttons), search header + user initials avatar (no notification bell — not implemented), sidebar logo mark + real photo-count Storage card (no Settings / Help & Support / Favorites), Recent Groups cards (real covers & counts), `All Photos` / `My Uploads` / `Groups` tabs + group chips, `Newest` / `Oldest` sort, Masonry / List view toggle, hover open/group actions (no Favorites — not implemented), loading skeletons, empty states (static checks passed; **not yet browser-tested**)
- [~] **Upload Photos page redesign (`#/upload`):** Drag-and-drop card with cloud illustration & honest format note (no fake 50 MB cap), destination dropdown (real user groups; `My Photos (Personal)` disabled pending nullable `group_id` & RLS confirmation), search header + user initials avatar (no notification bell), thumbnail queue with filename/size/remove/per-item progress bar/status/retry, real sequential Supabase Storage upload + DB insert + orphan cleanup (static checks passed; **actual uploads not yet browser-tested**)
- [~] **Groups page clean modern redesign (`#/groups`):** Header with `Create Group` / `Join with Code` buttons, `"Search your groups..."` bar, underline `My Groups` (`admin`) / `Joined` tabs, 3/2/1-column equal-height cards with 16:9 signed cover photo (or flat placeholder), role badge, **real unique member count** (`listGroupMembersByGroupIds` + `Set` deduplication) · photo count, elevated `•••` menu with icons & `menu-open` `z-index` stacking, and Create/Join/QR modals (static checks passed; **not yet browser-tested**)
- [~] **Group Details page redesign (`#/group/<id>`):** Breadcrumb + avatar header, large cover banner (newest signed photo, `Private`, member/photo counts, initials avatar stack, Invite button, `•••` menu), `Photos` / `Members` / `About` / admin-only `Settings` tabs, `Add Photos` real upload workflow, Masonry/List toggle + filter/sort, Photo Viewer lightbox (uploader, date, Open, Download, authorized Remove via `deletePhotoRecord` + `removePhoto`), Members list via `getProfilesByIds` (static checks passed; **not yet browser-tested**)
- [~] **Profile page redesign (`#/profile`):** Summary card with avatar, name, email, real stats (`countMyPhotos`, `listMyGroups`, `Private` bucket — no fake GB quota or Upgrade card), `Edit Profile` modal (`updateProfileName`), `Account` / `Storage` / `Preferences` (System/Light/Dark cards) / `Security` (verification, last sign-in, `updatePassword` modal) tabs, Quick Actions (`Change Password`, `Log Out` — no fake Download My Data) (static checks passed; **not yet browser-tested**)
- [x] **WhatsApp-style profile picture on `#/profile` (live browser screenshot confirmed):** Custom photo uploaded, saved privately in `avatars` bucket, and rendered in both summary card and `#/profile` header avatar (SQL setup confirmed live)
- [~] **Cross-page profile avatar propagation (`state.myProfile`, `auth.js`, `groups.js`, `feed.js`, `upload.js`, `group.js`, `profile.js`, `components.css`):** Shared 50m signed-avatar cache (`getMyProfileCached` / `setMyProfileCache`, cleared on `signOut`), batch `getAvatarSignedUrls` for group members, `overflow: hidden` on circular avatar containers, real avatars rendered in Home/Upload/Group headers + Group banner stack + Members tab, and `.pf-tabs` `overflow-y: hidden` vertical scrollbar fix; bumped `sw.js` to `photoadda-v20` (static checks passed; **browser verification on Home/Upload/Group pending**)
- [~] **Custom silk-wave theme artwork + glossy lavender glass bars (`css/tokens.css`, `css/base.css`, `css/components.css`):** Zero-dependency inline-SVG `--bg-artwork` with diagonal light beams, fine curved wireframe wave lines & glowing arcs in both **Dark** (royal violet/magenta & rose-gold — **confirmed live in Profile screenshot**) and matching **Light** (pearl white/lavender & shimmering lilac-white arcs), plus liquid-glass `--glass-*` pill styling on search/tab/sort/toggle/select/active-nav bars; bumped `sw.js` to `photoadda-v22` (**Light mode & other pages browser check pending**)

## In Progress (Implemented, Pending Full Browser Testing)

- [~] Responsive app shell & SVG icon nav (`index.html`, `css/base.css`, `js/utils/nav-tooltip.js`) — desktop sidebar verified before redesign; new logo mark/storage card + mobile icon-only bar + 1s long-press tooltip untested
- [~] Lavender Dream / Soft Lavender Aurora theme system (`css/tokens.css`, `css/base.css`, `js/pages/profile.js`) — previous light mode verified; updated Aurora light/dark/system untested
- [~] PWA setup (`manifest.json`, `icons/`, `sw.js` `photoadda-v22`) — offline/update behavior untested
- [~] Supabase Auth flow (`js/services/auth.js`, `js/pages/auth.js`, `js/router.js`) — login, signup, route guard, logout untested
- [~] Profile page (`js/pages/profile.js`) — email & `profiles.name` display verified; edit profile, avatar menu/cropper/viewer, password change, theme change & logout untested
- [~] Groups & QR invites (`js/services/groups.js`, `js/pages/groups.js`, `js/utils/invite.js`) — list verified; create, join, copy link, QR toggle, `#/join/CODE` auto-join untested
- [~] Group photo gallery & upload (`js/services/storage.js`, `js/pages/group.js`, `js/utils/image.js`) — signed URL photo display verified; multi-file upload & orphan cleanup untested
- [~] Redesigned Home / Photos Feed (`js/pages/feed.js`, `js/services/storage.js`, `css/components.css`) — static checks passed, pending browser testing across desktop/mobile and light/dark themes

## Pending

### Foundation & Backend Verification
- [x] Run Supabase SQL setup for private `avatars` bucket + `profiles.avatar_path` column + RLS policies (confirmed live via uploaded custom photo on `#/profile` screenshot)
- [ ] Hard-refresh `http://localhost:8000` (`Ctrl + Shift + R`) to activate `photoadda-v22` and visually check matching Light silk waves, glossy glass bars, and cross-page avatars across `#/feed`, `#/upload`, `#/groups`, `#/group/<id>`, and `#/profile`
- [x] Populate `supabase/schema.sql` with verified live tables, constraints, trigger, RPCs, private buckets, RLS policies, and security audit notes (snapshot provided by user)
- [ ] Review & apply optional `schema.sql` security/bug fixes (sync admin photo-delete RLS vs. UI `Remove` button, remove duplicate `profiles update own` policy, add size/MIME limits to `avatars` bucket, tighten `profiles`/`avatars` reads to group members)
- [ ] Commit and push modular refactor to `origin/main` (user controls commits/pushes)
- [ ] Confirm custom heading and body fonts (currently `system-ui, sans-serif`)
- [ ] Set up Cloudflare Pages / GitHub Pages deployment and verify production HTTPS behavior

### Minor Code Cleanups (Deferred from 1:1 Refactor)
- [x] Check & display `profiles` query `error` in `js/pages/profile.js` (completed during Profile redesign; static check passed)
- [ ] Clear stale `#grp-msg` when `load()` runs in `js/pages/groups.js`
- [ ] Skip long-press nav tooltip on desktop mouse interactions where labels are visible
- [ ] Clear `localStorage.pendingJoin` if user explicitly signs out (or decide intended UX)
- [ ] Add dynamic dark-mode `theme-color` meta tag, PWA install prompt (`beforeinstallprompt`), and SRI/CSP review
- [ ] Deduplicate `.group-item` / split `.nav a` CSS rules

### Features (Phases 2–5)
- [~] Profile photo system (live on `#/profile`; propagation to `feed.js`, `upload.js`, and `group.js` wired and statically verified, pending browser check)
- [ ] 3–5 selfie capture for future AI face matching
- [ ] Friends list / add friend flow
- [ ] QR in-app camera scanner & decision on expiring single-use `invites` tokens
- [~] Direct group-picker upload flow inside `#/upload` (`js/pages/upload.js`, `js/router.js`; static checks passed, pending actual upload test in browser)
- [ ] Enable `My Photos (Personal)` uploads (`photos.group_id` is already nullable, but RLS `is_member(group_id)` blocks `NULL` — needs explicit personal policies & non-UUID storage path plan)
- [ ] Replace `#/feed` placeholder with real group photos and realtime updates
- [ ] Thumbnails, upload progress/retry queue, offline queue, in-app photo viewer, delete/download/ZIP
- [ ] Decide Supabase Storage vs. Cloudflare R2 + Worker presigned URLs
- [ ] AI face matching (choose `face-api.js` or `Human`, selfie embeddings, `photo_faces`/`photo_people`, `"Photos with you"` / `"Other photos"`, `"Maybe you"` / `"Not me"`)
- [ ] Biometric privacy consent screen, delete my face data, account deletion
- [ ] Web Push notifications & storage auto-delete cleanup policy
- [ ] Cross-device manual testing (Android, iOS, desktop)
