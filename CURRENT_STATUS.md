# CURRENT_STATUS.md

**Last updated:** 2026-12-21 | **Service Worker Cache:** `photoadda-v10`

## Summary

PhotoAdda has been refactored into a clean, minimal **vanilla HTML + modular CSS + native ES Module JavaScript** structure with **strict 1:1 behavior** (no new dependencies, no framework, no cleanups/bug fixes mixed into the refactor). Exactly **5 root docs** are maintained (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`), plus a `supabase/schema.sql` placeholder awaiting the user's real SQL. Static checks pass; end-to-end **runtime browser testing is still pending**.

## Last Completed Work

- **2026-12-21 (Modular Refactor — Strict 1:1 Behavior):**
  - Split `css/style.css` into `css/tokens.css`, `css/base.css`, and `css/components.css` (exact cascade preserved, including desktop `.grid` breakpoint inside `components.css`).
  - Converted `js/config.js` to ES Module exports (values unchanged).
  - Split `js/app.js` into `js/main.js`, `js/router.js`, `js/state.js`, `js/services/` (`supabase.js`, `auth.js`, `groups.js`, `storage.js`), `js/pages/` (`auth.js`, `feed.js`, `upload.js`, `groups.js`, `group.js`, `profile.js`), and `js/utils/` (`dom.js`, `image.js`, `invite.js`, `nav-tooltip.js`).
  - Updated `index.html` to load the 3 CSS files and `<script type="module" src="js/main.js">`.
  - Updated `sw.js` `FILES` to match all local assets and bumped `CACHE` once from `photoadda-v9` → `photoadda-v10`.
  - Moved `docs/ARCHITECTURE.md` → root `ARCHITECTURE.md` (removed empty `docs/`), removed old `css/style.css` and `js/app.js`, and created `supabase/schema.sql` placeholder.
  - Updated all 5 root docs (`README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) with multi-AI instructions (Antigravity, Claude Free, others) and SW cache policy. No `DATABASE.md`, `FEATURES.md`, `DEPLOYMENT.md`, or `CLAUDE.md` created.

## Current Implementation Snapshot

- **Implemented & statically verified (NOT yet browser-tested):** Auth (`login`/`signup`/`logout`), Profile (`profiles.name`, theme switcher), Groups (`#/groups` CRUD, copy link, QR toggle), `#/join/CODE` auto-join, Group Photo Gallery & Upload (`#/group/<id>` via private Supabase Storage `photos` bucket + 1h signed URLs), SVG icon nav + 1s long-press tooltip, PWA manifest + `sw.js` (`photoadda-v10`).
- **Placeholder / helper only:** `#/feed` (hardcoded `"Goa Trip"` + 7 empty boxes), `#/upload` (helper text pointing to Groups), `supabase/schema.sql` (placeholder awaiting user's SQL).
- **Planned only:** AI face matching, friends list, thumbnails, upload retry queue, in-app viewer/delete/ZIP, Web Push, optional Cloudflare R2/Worker migration.

## Known Issues & Risks

1. **Untested in browser:** Neither the original latest features nor the new ES Module refactor have been runtime-tested in a browser yet.
2. **Git state note:** At refactor start, `git log` showed `e3886cd Initial commit` and 9 uncommitted modified files (all preserved 1:1 during the refactor; no automatic commit/push performed).
3. **Database / RLS unverified in repo:** `supabase/schema.sql` is still a placeholder. Live RLS policies on `profiles`, `groups`, `group_members`, `photos`, Storage bucket `photos`, and RPCs `create_group`/`join_group` must be verified directly.
4. **Deferred minor issues (kept 1:1 during refactor):**
   - `js/pages/profile.js`: ignores `error` from `getProfileName()`.
   - `js/pages/groups.js`: `load()` does not clear stale `#grp-msg`.
   - `js/utils/nav-tooltip.js`: long-press tooltip also triggers on desktop mouse hold.
   - `js/pages/group.js`: `crypto.randomUUID()` requires `localhost` or HTTPS (not plain `http://<LAN-IP>`).
   - `localStorage.pendingJoin` is not cleared on explicit logout.
   - No client-side file-size cap before `compress()` decodes images.
   - Static light-mode `<meta name="theme-color" content="#7651B5">`.
   - External CDN scripts (`supabase-js@2`, `qrcode-generator@1.4.4`) have no offline cache or SRI hashes; no CSP configured.
   - `css/components.css` / `css/base.css` retain the original duplicate `.group-item` and split `.nav a` rules.

## Immediate Next Steps

1. Serve `d:\photoAdda` over HTTP (`python -m http.server 8000` or `npx serve .`), open `http://localhost:8000`, and verify zero console errors across all routes: login/signup, profile + theme, groups (create/join/copy link/QR/`#/join/CODE`), group photo upload + signed URL display, nav icons/long-press tooltip, responsive layout, and `sw.js` `photoadda-v10` activation.
2. Paste actual Supabase SQL schema, RPCs, Storage bucket config, and RLS policies into `supabase/schema.sql` for security review.
3. Commit and push the modular refactor to `origin/main` once verified.
4. Pick the next feature milestone (deferred minor cleanups, `#/feed` real group photos, or Phase 4 face matching).

## Changelog

- **2026-12-21:** Refactored project to minimal native ES Modules + 3 CSS files (strict 1:1 behavior), bumped `sw.js` to `photoadda-v10`, moved `ARCHITECTURE.md` to root, added `supabase/schema.sql` placeholder, updated all 5 root docs.
- **2026-12-21:** Audited `#/group/<id>` photo gallery/upload updates; fixed missing `setupGroup(param)` call, `activeRoute` highlight, `!groupId` redirect, picker cancel guard, upload `input.disabled`, orphan Storage cleanup, and `#/upload` typo; bumped `sw.js` to `photoadda-v9`.
- **2026-12-21:** Audited SVG icon nav, `say()`, `localStorage.pendingJoin`, and long-press tooltip updates; fixed edge-case bugs and iOS safe-area bottom nav height; bumped `sw.js` to `photoadda-v7`.
- **2026-12-21:** Created `.gitignore` and `.gitattributes`, initialized Git (`e3886cd`), configured `origin`.
- **2026-12-21:** Fixed misplaced `qrcode` guard (moved to `qrBtn`); updated `sw.js` to `photoadda-v5`.
- **2026-12-21:** Implemented `#/groups` (`create_group`/`join_group` RPCs, list, copy code); `sw.js` `photoadda-v3`.
- **2026-12-21:** Created initial 5 project docs; fixed syntax error & misplaced `#theme-select` listener in `js/app.js`.
