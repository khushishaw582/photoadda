# TASK_TRACKER.md

**Last updated:** 2026-12-26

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
- [~] **Warm Cream & Espresso editorial rebrand + global typography (`index.html`, `manifest.json`, `css/tokens.css`, `css/base.css`, `css/components.css`, `feed.js`, `upload.js`, `profile.js`):** Loaded free Google Fonts (`Playfair Display` headings/logo + `DM Sans` body/forms), switched full Light (`#F3E6DA` / `#FBF6F0` / `#7B4B2A` / `#3A2215`) & Dark (`#1B130E` / `#291D16` / `#D4A373` / `#F7EFE6`) palettes with inline-SVG sunlit dappled leaf-shadow backdrop, warm frosted glass controls, updated decorative SVGs & `Appearance (Warm Espresso)` label (static checks passed; **browser visual check pending**)
- [~] **Main Dashboard redesign (`#/feed`) + official camera logo (`index.html`, `css/base.css`, `css/components.css`, `js/pages/auth.js`, `js/pages/feed.js`, `js/services/groups.js`):** Replaced brand icon with user's continuous single-line camera SVG + tagline across sidebar/auth; rebuilt `#/feed` as Warm Editorial Dashboard with personalized time-of-day greeting, stats row (`Total Events`, `Total Photos`, `My Memories`) + real `Create New Event` modal (`createGroup`), `Find My Photos` banner, `Recent Events` (+ dashed Create card), `Recently Uploaded Photos` strip (`5` + `+N`), `Shared Albums` (real joined/multi-member groups + creator name), mobile Storage card, and full filterable Masonry/List gallery (static checks passed; **browser visual & interaction check pending**)
- [~] **Sidebar typography polish + My Photos & Shared Albums pages + Google OAuth pre-check (`js/pages/my-photos.js`, `js/pages/shared.js`, `js/services/auth.js`, `js/pages/auth.js`, `css/components.css`):** Replaced synthetic `font-weight: 800` with `700` + `Playfair Display` on headings/display names/stats; created real **My Photos (`#/my-photos`)** and **Shared Albums (`#/shared`)** pages; added `isGoogleAuthEnabled()` pre-check to prevent raw Supabase JSON `400` page (static checks passed; **browser test & Google OAuth Dashboard setup pending**)
- [~] **Real PNG logo + flat active nav box + Find/Favorites/Trash/Storage pages (`index.html`, `css/base.css`, `css/components.css`, `js/router.js`, `js/services/storage.js`, `js/pages/auth.js`, `js/pages/feed.js`, `js/pages/find.js`, `js/pages/favorites.js`, `js/pages/trash.js`, `js/pages/storage.js`):** Replaced generated camera SVGs with actual `icons/icon-192.png` (sidebar `96px`) and `icons/icon-512.png` (auth `116px`/`184px`); flattened `.nav a.active`, `.gallery-tab.active`, and `.view-toggle button.active` to clean `var(--selected)` (removed glossy beveled shadow box); created **Find My Photos (`#/find`)**, **Favorites (`#/favorites`, `42P01` setup notice)**, **Trash (`#/trash`, `42703` setup notice)**, and **Storage (`#/storage`, clickable sidebar card)** with 5-icon mobile bottom bar + quick-nav chip strip; bumped `sw.js` to `photoadda-v26` (static checks passed; **browser test & optional Favorites/Trash SQL pending**)
- [~] **Login & Signup redesign (`js/pages/auth.js`, `js/services/auth.js`, `js/main.js`, `css/components.css`):** Desktop split 2-column & mobile stacked layouts with single-line camera logo, `— PhotoAdda —` wordmark, tagline, icon inputs, password show/hide eye toggles, Remember me (`localStorage.rememberedEmail`), Forgot Password modal (`resetPasswordForEmail` + `PASSWORD_RECOVERY` route handler), Continue with Google (`signInWithOAuth`), inline field validation (`novalidate`, min 8 chars on signup, confirm match), and `pendingJoin` notice (static checks passed; **browser test & Google OAuth Dashboard enablement pending**)

## In Progress (Implemented, Pending Full Browser Testing)

- [~] Responsive app shell & SVG icon nav (`index.html`, `css/base.css`, `js/utils/nav-tooltip.js`) — desktop sidebar verified before redesign; new logo mark/storage card + mobile icon-only bar + 1s long-press tooltip untested
- [~] Warm Cream & Espresso theme system (`css/tokens.css`, `css/base.css`, `js/pages/profile.js`) — static checks passed; Light/Dark/System browser testing pending
- [~] PWA setup (`manifest.json`, `icons/`, `sw.js` `photoadda-v30`) — offline/update behavior untested
- [~] Supabase Auth flow (`js/services/auth.js`, `js/pages/auth.js`, `js/router.js`) — login, signup, route guard, logout untested
- [~] Profile page (`js/pages/profile.js`) — email & `profiles.name` display verified; edit profile, avatar menu/cropper/viewer, password change, theme change & logout untested
- [~] Groups & QR invites (`js/services/groups.js`, `js/pages/groups.js`, `js/utils/invite.js`) — list verified; create, join, copy link, QR toggle, `#/join/CODE` auto-join untested
- [~] Group photo gallery & upload (`js/services/storage.js`, `js/pages/group.js`, `js/utils/image.js`) — signed URL photo display verified; multi-file upload & orphan cleanup untested
- [~] Redesigned Home / Photos Feed (`js/pages/feed.js`, `js/services/storage.js`, `css/components.css`) — static checks passed, pending browser testing across desktop/mobile and light/dark themes

## Pending

### Foundation & Backend Verification
- [x] Run Supabase SQL setup for private `avatars` bucket + `profiles.avatar_path` column + RLS policies (confirmed live via uploaded custom photo on `#/profile` screenshot)
- [ ] Hard-refresh / redeploy to Vercel (`photoadda-v30`) and test **Google Sign-In** on desktop, mobile browser, and installed PWA (confirm redirect to `#/feed`, refresh persistence, logout, and email/password login)
- [ ] Optional: run Supabase SQL to add `category`, `description`, `event_date`, `privacy`, `cover_path` columns + admin-only `UPDATE` RLS on `public.groups`
- [x] Run Supabase SQL for `public.favorites` table & `photos.deleted_at` soft-delete column + RLS policies (confirmed run by user; added to `supabase/schema.sql`)
- [~] **Live Favorites heart toggles & Trash soft-delete (`storage.js`, `dom.js`, `feed.js`, `my-photos.js`, `find.js`, `favorites.js`, `group.js`, `components.css`):** Filtered `.is("deleted_at", null)` across all active photo queries & `countMyPhotos`; added `getFavoriteIds()` & pure `createFavButton()`/`setFavButtonState()` helpers; wired live heart toggle buttons across Dashboard, My Photos, Find My Photos, Event Details tiles, and Lightbox; switched photo **Remove** in `group.js` to `softDeletePhoto()` (recoverable from `#/trash`) and aligned `canDelete` to uploader-only matching RLS (static checks passed; **browser test pending**)
- [~] **Create New Event screen (`#/create-event` — `js/pages/create-event.js`, `js/services/groups.js`, `js/router.js`, `js/pages/feed.js`, `js/pages/groups.js`, `css/components.css`):** Full desktop 2-column & mobile 2-step flow with Event Name, 6 categories (`Wedding`, `Birthday`, `College Fest`, `Trip`, `Party`, `Other Events`) + mobile bottom sheet, Description, custom interactive Calendar Date Picker sheet, drag-and-drop Cover Image upload into private `photos` bucket, real `createGroup()` RPC, best-effort `updateGroupDetails()` metadata save, and **Event Created!** celebration screen with real invitation link, copy, Web Share, and QR code (Privacy Settings dropdown removed per user request; static checks passed; **browser test & optional metadata SQL pending**)
- [~] **Profile & Settings redesign + 360° Photo Editor (`js/pages/profile.js`, `js/utils/image.js`, `css/components.css`):** Desktop 2-column & mobile drill-down Settings menu (**Account Settings**, **Preferences** with System/Light/Dark cards, **About PhotoAdda** — redundant Profile row & Dark Mode toggle removed per user request), **Logout?** confirmation modal, and enhanced **Edit Profile Photo** modal (`0°–360°` rotation, Adjust, Crop, Filters, Reset) (live desktop screenshot confirmed photo save & warm layout; **mobile & editor edge-case check pending**)
- [~] **Google OAuth callback & PWA auth fix (`js/services/supabase.js`, `js/services/auth.js`, `js/main.js`, `js/router.js`, `js/state.js`, `js/pages/auth.js`, `sw.js`):** Switched Supabase client to explicit `flowType: "pkce"` + `persistSession`/`autoRefreshToken`/`detectSessionInUrl`; removed `#/feed` / `#/login` hash fragments from `redirectTo` (normalizes trailing `index.html` → `/`); added `waitForCallbackSession()` + URL cleanup + `state.authError` display so router never overwrites OAuth tokens/errors; wired `SIGNED_IN`/`SIGNED_OUT`/`PASSWORD_RECOVERY` listeners cleanly; updated `sw.js` (`photoadda-v30`) to ignore cross-origin Auth/Storage/OAuth requests and `?code=`/`?error=` callbacks (static checks passed; **real mobile/PWA test pending**)
- [ ] Enable **Google OAuth** provider in Supabase Dashboard → Authentication → Providers (with Client ID/Secret & redirect URLs) if using "Continue with Google"
- [x] Populate `supabase/schema.sql` with verified live tables, constraints, trigger, RPCs, private buckets, RLS policies, and security audit notes (snapshot provided by user)
- [ ] Review & apply optional `schema.sql` security/bug fixes (sync admin photo-delete RLS vs. UI `Remove` button, remove duplicate `profiles update own` policy, add size/MIME limits to `avatars` bucket, tighten `profiles`/`avatars` reads to group members)
- [ ] Commit and push modular refactor to `origin/main` (user controls commits/pushes)
- [x] Custom heading and body fonts selected & loaded (`Playfair Display` + `DM Sans` via Google Fonts with system fallbacks)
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
