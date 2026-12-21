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

## In Progress (Implemented, Pending Browser Testing)

- [~] Responsive app shell & SVG icon nav (`index.html`, `css/base.css`, `js/utils/nav-tooltip.js`) — phone icon-only bottom bar + 1s long-press tooltip, desktop sidebar
- [~] Lavender Dream theme system (`css/tokens.css`, `js/pages/profile.js`) — light/dark/system + `localStorage`
- [~] PWA setup (`manifest.json`, `icons/`, `sw.js` `photoadda-v10`)
- [~] Supabase Auth flow (`js/services/auth.js`, `js/pages/auth.js`, `js/router.js`) — login, signup, route guard, logout
- [~] Profile page (`js/pages/profile.js`) — email, `profiles.name`, theme switcher, logout
- [~] Groups & QR invites (`js/services/groups.js`, `js/pages/groups.js`, `js/utils/invite.js`) — create, join, list linked to `#/group/<id>`, copy link, QR toggle, `#/join/CODE` auto-join
- [~] Group photo gallery & upload (`js/services/storage.js`, `js/pages/group.js`, `js/utils/image.js`) — client JPEG compress, private Supabase Storage `photos` bucket, `photos` table, 1h signed URLs, orphan cleanup

## Pending

### Foundation & Backend Verification
- [ ] Run full end-to-end browser verification of the refactored ES Module app (auth, profile, groups, QR/`#/join/CODE`, photo upload/gallery, nav icons/tooltip, theme toggle, responsive layout, `sw.js` `photoadda-v10` activation, console errors)
- [ ] Populate `supabase/schema.sql` with actual tables, trigger, RPCs, Storage bucket setup, and RLS policies (user will provide SQL), and audit security
- [ ] Commit and push modular refactor to `origin/main` (user controls commits/pushes)
- [ ] Confirm custom heading and body fonts (currently `system-ui, sans-serif`)
- [ ] Set up Cloudflare Pages / GitHub Pages deployment and verify production HTTPS behavior

### Minor Code Cleanups (Deferred from 1:1 Refactor)
- [ ] Check & display `profiles` query `error` in `js/pages/profile.js`
- [ ] Clear stale `#grp-msg` when `load()` runs in `js/pages/groups.js`
- [ ] Skip long-press nav tooltip on desktop mouse interactions where labels are visible
- [ ] Clear `localStorage.pendingJoin` if user explicitly signs out (or decide intended UX)
- [ ] Add dynamic dark-mode `theme-color` meta tag, PWA install prompt (`beforeinstallprompt`), and SRI/CSP review
- [ ] Deduplicate `.group-item` / split `.nav a` CSS rules

### Features (Phases 2–5)
- [ ] Profile photo and 3–5 selfie capture
- [ ] Friends list / add friend flow
- [ ] QR in-app camera scanner & decision on expiring single-use `invites` tokens
- [ ] Direct group-picker flow inside `#/upload` (currently helper text pointing to `#/groups`)
- [ ] Replace `#/feed` placeholder with real group photos and realtime updates
- [ ] Thumbnails, upload progress/retry queue, offline queue, in-app photo viewer, delete/download/ZIP
- [ ] Decide Supabase Storage vs. Cloudflare R2 + Worker presigned URLs
- [ ] AI face matching (choose `face-api.js` or `Human`, selfie embeddings, `photo_faces`/`photo_people`, `"Photos with you"` / `"Other photos"`, `"Maybe you"` / `"Not me"`)
- [ ] Biometric privacy consent screen, delete my face data, account deletion
- [ ] Web Push notifications & storage auto-delete cleanup policy
- [ ] Cross-device manual testing (Android, iOS, desktop)
