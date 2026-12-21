# CURRENT_STATUS.md

**Last updated:** 2026-12-21

## Summary

PhotoAdda is an **early vanilla HTML/CSS/JS PWA prototype** with Supabase Auth wiring, Lavender Dream light/dark/system theming, a **Groups** page (`#/groups`: create group, join by invite code, list groups, copy invite link, toggle QR code via `qrcode-generator@1.4.4`), **`#/join/CODE`** auto-join handling, and placeholder pages for Feed and Upload. Service worker cache is now `photoadda-v5` with `skipWaiting()`, `clients.claim()`, `cache: "no-store"`, and full local precache (`./js/config.js` and `./manifest.json` included). All JavaScript files (`js/app.js`, `js/config.js`, `sw.js`) pass `node --check`, `manifest.json` is valid JSON, and icon PNG dimensions match (`192x192`, `512x512`). End-to-end runtime testing in a browser has **not** yet been performed.

## Last Completed Work

- **2026-12-21:** Prepared repository for GitHub: created `.gitignore` and `.gitattributes`, initialized local Git repo (`git init -b main`), verified tracked file list via `git status --short --untracked-files=all` (15 files, no secrets/junk; `js/config.js` intentionally kept for static hosting with publishable key only), and synced `AGENTS.md`, `README.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md`.
- **2026-12-21:** Fixed misplaced `typeof qrcode === "undefined"` guard in `js/app.js` (moved from `copyBtn` into `qrBtn` so Copy link works without the QR CDN and clicking QR won't throw `ReferenceError`). Re-verified `js/app.js`, `js/config.js`, `sw.js` with `node --check` and `manifest.json` JSON parse. Synced all 5 docs (`README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) with the latest codebase (`photoadda-v5`, QR/`#/join/CODE`, `updateViaCache: "none"`, `if (!g) return;`).
- **2026-12-21:** Service worker caching & QR/invite updates (applied by user, verified statically):
  - **`sw.js`:** Bumped to `photoadda-v5`, added `./js/config.js` and `./manifest.json` to `FILES`, added `self.skipWaiting()`, `self.clients.claim()`, and `fetch(e.request, { cache: "no-store" })`.
  - **`index.html`:** Loaded `qrcode-generator@1.4.4` CDN before `js/app.js`; updated SW registration to `register("sw.js", { updateViaCache: "none" }).catch(console.error)`.
  - **`js/app.js` (235 → 282 lines):** Added `#/join/CODE` parsing with `sessionStorage.pendingJoin` and one-time `flash`, invite link Copy button, toggleable QR code box, and `if (!g) return;` null guard.
  - **`css/style.css` (315 → 337 lines):** Added `.group-item { flex-wrap: wrap }`, `.group-item .actions`, `.qr-box`, and `.qr-box img`.
- **2026-12-21:** Re-audited all workspace files after new Groups feature edits and updated `TASK_TRACKER.md` and `CURRENT_STATUS.md`:
  - **`js/app.js` (150 → 235 lines):** Replaced `#/groups` placeholder with Create group (`#create-form` → `db.rpc("create_group", { gname })`), Join with code (`#join-form` → `db.rpc("join_group", { code })`), My groups list (`db.from("group_members").select("role, groups(id, name, invite_code)")`), safe DOM rendering via `createElement` + `textContent`, and Copy code button (`navigator.clipboard.writeText` with text fallback). Also cleaned `signup` indentation.
  - **`css/style.css` (245 → 315 lines):** Added `.error`, `.card`, `.card h3`, `.row`, `.row input`, `.row button`, `.group-item`, `.group-item button`, `.group-item small` using Lavender Dream CSS variables (no hardcoded hex colors).
  - **`sw.js`:** Bumped `CACHE` from `"photoadda-v2"` to `"photoadda-v3"`.
  - **Static checks passed:** `node --check` on `js/app.js`, `js/config.js`, `sw.js` (exit code `0`) and `JSON.parse` on `manifest.json`.
- **2026-12-21:** Full file audit across all workspace files (`index.html`, `manifest.json`, `sw.js`, `css/style.css`, `js/config.js`, `js/app.js`, `icons/*.png`) and synced docs with verified static checks (`node --check` on all JS files, JSON validation on `manifest.json`, PNG dimension check).
- **2026-12-21:** Created the 5 minimal, codebase-accurate documentation files (`README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) after inspecting every file in `d:\photoAdda`.
- **2026-12-21:** Fixed syntax error (`Expression expected.` at line 36) and logic bug in `js/app.js`:
  - Moved the Theme `<label>` / `<select id="theme-select">` back inside the `profile` template literal and cleaned stray spaces inside the HTML tags.
  - Moved the `#theme-select` initialization and `change` handler out of the `#logout` click handler and added the missing closing `});`.
  - Verified syntax with `node --check d:\photoAdda\js\app.js` (exit code `0`).

## Current Task

- Local Git repository (`main`) is initialized with `.gitignore` and `.gitattributes`, ready for initial commit and push to GitHub. End-to-end browser verification of the prototype is still pending.

## Known Issues & Risks

1. **Untested in browser:** Auth (`login`, `signup`, `logout`), `profiles` query, **Groups (`create_group`, `join_group`, `group_members` query, Copy link, QR toggle, `#/join/CODE` auto-join)**, theme switching, responsive layout, and `sw.js` (`photoadda-v5`) update behavior have **not** been runtime-tested yet.
2. **External CDNs not offline-cached:** `@supabase/supabase-js@2` and `qrcode-generator@1.4.4` are loaded from jsDelivr CDN (not in `sw.js` `FILES`), though all local files (including `./js/config.js` and `./manifest.json`) are now precached.
3. **No DB schema / RPC / RLS definitions in repo:** `js/app.js` expects `profiles.name`, a signup trigger copying `options.data.name`, `groups(id, name, invite_code)`, `group_members(user_id, role, ...)`, and RPCs `create_group(gname)` and `join_group(code)`, but no SQL migration or RLS policy files exist in the workspace to verify or reproduce the backend.
4. **Column/model mismatch vs earlier planning docs:** Actual code uses `profiles.name` (planning notes wrote `display_name`) and `groups.invite_code` (planning notes described a separate expiring single-use `invites` table).
5. **No commit / remote configured yet:** Local `.git` is initialized on `main`, but no commit or GitHub `origin` remote exists yet.
6. **Minor code gaps:**
   - `pendingJoin` uses `sessionStorage`, which is lost if a new user signs up and opens an email-confirmation link in a new tab (`localStorage` avoids this).
   - Invite code in `#/join/CODE` is not URI-encoded/decoded, auto-join shows no success message (`flash = ""`), and `copyBtn` does not reset `"Copied"` / `"Copy failed"`.
   - `#create-form` / `#join-form`: HTML `required` lets whitespace-only strings through (`.trim()` sends `""` to RPCs), submit buttons are not disabled during RPC calls, and `load()` does not clear stale `#grp-msg`.
   - `setupProfile()` does not check or display errors from the `profiles` query.
   - Unknown hash routes render `pages.feed` without updating `location.hash` or active nav highlight.
   - `<meta name="theme-color" content="#7651B5">` is hardcoded for light mode.
   - `css/style.css` duplicates `.group-item` and the dark token block (minor maintainability items; no hardcoded colors outside token blocks).
   - Client-side `js/config.js` stores `SUPABASE_URL` and a publishable key directly (acceptable only if Supabase RLS is properly enabled).
   - Remaining placeholder views (`#/feed`, `#/upload`) contain no real functionality yet.

## Open Questions

- Does the live Supabase project already have `profiles.name`, signup trigger, `groups.invite_code`, `group_members`, `create_group(gname)`, `join_group(code)`, and RLS policies configured?
- Should `#/groups` keep direct `groups.invite_code` or later move to expiring single-use tokens in an `invites` table for QR invites?
- Which custom heading and body fonts should replace `system-ui, sans-serif`?
- Should sharing with a single friend (without creating a group) use an automatic private two-person group?
- Should the GitHub repository be public or private, and should a `LICENSE` file be added? When should Cloudflare Pages deployment be connected?

## Next Steps

1. Serve `d:\photoAdda` over HTTP (e.g., `python -m http.server 8000`) and manually test signup, email confirmation/login, profile name load, **Groups (create, join with valid/invalid code, list, copy link, QR toggle, `#/join/CODE` auto-join)**, theme switching (System/Light/Dark + reload), logout, responsive layout, and `sw.js` `photoadda-v5` activation.
2. Harden `setupGroups()` / `#/join` (`localStorage` for `pendingJoin`, URI encode/decode, success flash, whitespace check, disable submit buttons in flight, clear `#grp-msg` on load, reset `copyBtn` label), add error handling to `setupProfile()`, and fix unknown-route handling in `render()`.
3. Make the initial commit and push to GitHub, then add Supabase SQL schema/RPC/RLS documentation once verified against the live project.
4. Plan and implement Phase 3 (group photo views, Cloudflare R2/Worker upload, real feed).

## Changelog

- **2026-12-21:** Created `.gitignore` and `.gitattributes`, initialized local Git repo (`main`), verified file list with `git status`, and updated `AGENTS.md`, `README.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md`.
- **2026-12-21:** Fixed misplaced `typeof qrcode === "undefined"` guard in `js/app.js` (moved from `copyBtn` to `qrBtn`); passed static checks (`node --check` on all JS files, `manifest.json` JSON parse); synced all 5 docs to `photoadda-v5` and current Groups/QR/`#/join/CODE` implementation.
- **2026-12-21:** Re-checked all project files after `#/groups` implementation (`js/app.js`, `css/style.css`) and `sw.js` bump to `photoadda-v3`; passed static checks (`node --check` on all JS files, `manifest.json` JSON parse); updated `TASK_TRACKER.md` and `CURRENT_STATUS.md`.
- **2026-12-21:** Audited all project files (`node --check` on `js/app.js`, `js/config.js`, `sw.js`; `manifest.json` JSON parse; icon PNG dimensions) and updated `README.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, and `CURRENT_STATUS.md` (`AGENTS.md` reviewed, still accurate).
- **2026-12-21:** Created 5 project documentation files (`README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`) synced to actual codebase.
- **2026-12-21:** Fixed syntax error and misplaced `#theme-select` listener in `js/app.js`; passed `node --check`.
