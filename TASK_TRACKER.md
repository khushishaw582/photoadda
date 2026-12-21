# TASK_TRACKER.md

**Last updated:** 2026-12-21

Status legend:
- `[x]` Completed & verified
- `[~]` Implemented in code, **not yet runtime-tested in browser**
- `[ ]` Pending / not implemented

> Rule: Never mark a task `[x]` until it has been actually tested and verified.

## Phase 0: Planning & Documentation

- [x] Define problem, concept, free-tier stack, and theme tokens (from planning docs)
- [x] Establish minimal 5-file workspace documentation (`README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) aligned with actual codebase

## Phase 1: Foundation (Current Prototype)

- [x] Confirm frontend stack of existing codebase (vanilla HTML/CSS/JS, no framework/bundler)
- [~] Responsive app shell (`index.html`, `css/style.css`: mobile bottom nav, desktop sidebar)
- [~] Lavender Dream CSS tokens & Light / Dark / System theme switcher (`localStorage` + `data-theme`)
- [~] PWA manifest (`manifest.json` valid JSON), icons (verified `192x192`, `512x512`), and service worker (`sw.js`, `photoadda-v5`, passes `node --check`)
- [x] Fix `sw.js` precache list (`./js/config.js`, `./manifest.json`), add `skipWaiting()` / `clients.claim()` / `cache: "no-store"`, and add `{ updateViaCache: "none" }` + `.catch(console.error)` in `index.html` (statically verified)
- [x] Full static audit of all workspace files (`node --check` on `js/app.js`, `js/config.js`, `sw.js`; JSON parse on `manifest.json`; PNG dimension check)
- [x] Fix syntax error and misplaced `#theme-select` logic in `js/app.js` (verified via `node --check`)
- [x] Move `typeof qrcode === "undefined"` guard from `copyBtn` into `qrBtn` in `js/app.js` (verified via `node --check`)
- [ ] Add runtime browser verification for auth, profile fetch, groups (create/join/list/copy link/QR/`#/join/CODE`), theme toggle, responsive layout, and SW registration/update
- [x] Initialize Git repository (`git init -b main`) and create `.gitignore` and `.gitattributes` (verified with `git status`; no commit/remote push yet)
- [ ] Make initial Git commit and push to GitHub remote
- [ ] Document/commit Supabase SQL schema (`profiles`, `groups` with `invite_code`, `group_members`, `create_group`/`join_group` RPCs, signup trigger, RLS policies) in repo and align `name` vs `display_name`
- [ ] Confirm custom heading and body fonts (currently `system-ui, sans-serif`)
- [ ] Set up Cloudflare Pages deployment connected to GitHub
- [ ] Add dynamic dark-mode `theme-color` meta tag support and PWA install prompt (`beforeinstallprompt`)

## Phase 2: Auth, Onboarding & Social

- [~] Email/password login and signup screens (`js/app.js` + Supabase Auth)
- [~] Auth route guard & logout flow (`js/app.js`)
- [~] Profile page displaying email, `profiles.name`, theme selector, and logout
- [ ] Add error handling / loading feedback for `profiles` query and unknown-route handling in `render()`
- [ ] Profile photo and 3–5 selfie capture
- [ ] Gallery permission step (system photo picker)
- [ ] Add a friend & friend list
- [~] Groups page (`#/groups`): create group (`create_group` RPC), join with invite code (`join_group` RPC), list user groups (`group_members` + `groups`, null-guarded `m.groups`), copy invite link, and toggle QR code (`qrcode-generator@1.4.4`, guarded in `qrBtn`) (`js/app.js`, `css/style.css`; static checks passed, untested in browser)
- [~] Invite link auto-join (`#/join/CODE`): saves `pendingJoin` in `sessionStorage` and calls `join_group` RPC after sign-in (`js/app.js`; untested in browser)
- [ ] Harden `#/groups` & `#/join` edge cases (use `localStorage` for `pendingJoin` across email-confirmation tabs, URI-encode/decode invite code, show success flash on auto-join, reject whitespace-only inputs after `.trim()`, disable submit buttons while RPC runs, clear stale `#grp-msg` on `load()`, reset copy button label)
- [ ] Add QR camera scanner (in-app scanning beyond native phone camera) and decide whether to migrate `groups.invite_code` to expiring single-use `invites` tokens

## Phase 3: Photos & Storage

- [ ] Cloudflare R2 bucket and Cloudflare Worker for presigned upload URLs
- [ ] Replace `#/upload` placeholder with photo picker, client-side compression, thumbnail generation, upload progress, and offline retry queue
- [ ] Group detail / per-group photo views (beyond current `#/groups` list & invite-code UI)
- [ ] Replace `#/feed` hardcoded placeholder with real group photos and realtime updates
- [ ] Photo viewer, single download, and ZIP download

## Phase 4: AI Face Matching

- [ ] Select face library (`face-api.js` or `Human`) and evaluate accuracy on real trip photos
- [ ] Selfie embeddings & in-browser face scan on upload
- [ ] Match logic (`pgvector` or client cosine similarity) and `photo_people` table
- [ ] Two-section feed powered by real matches (`Photos with you` / `Other photos`)
- [ ] `"Not me"` and `"Maybe you"` confirmation controls and threshold tuning

## Phase 5: Privacy, Polish & Launch

- [ ] Biometric privacy consent screen, delete my face data, and account deletion
- [ ] Web Push notifications
- [ ] Storage cleanup / auto-delete policy
- [ ] Cross-device manual testing (Android, iOS, desktop)
