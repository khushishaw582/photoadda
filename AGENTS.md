# AGENTS.md

**Last updated:** 2026-12-26

Shared instructions for **all** AI coding assistants (Antigravity, Claude Free, and others) and human contributors working on PhotoAdda (`d:\photoAdda`).

## 1. Multi-AI Workflow & Source of Truth

- **GitHub is the shared source of truth** (`origin`: `https://github.com/khushishaw582/photoadda.git`, branch `main`).
- Different AI assistants have different workspace access (e.g., Claude Free may require uploading the 5 root `.md` docs and relevant source files manually — do not assume it can read local files automatically).
- Keep documentation concise, accurate, and synchronized so any assistant can resume work without repeated re-explanation.

## 2. Before Making Any Changes

1. **Read all 5 root documentation files first:**
   - `AGENTS.md`
   - `README.md`
   - `ARCHITECTURE.md`
   - `TASK_TRACKER.md`
   - `CURRENT_STATUS.md`
2. **Inspect the actual source files** you plan to touch (and `supabase/schema.sql` once populated). Never assume a feature, table, column, policy, or dependency exists just because it was planned.
3. **Never overwrite existing documentation blindly** — inspect it first and preserve accurate context.

## 3. Current Codebase Reality

- **No framework, no bundler, no `package.json`.** Plain HTML/CSS + **native ES Modules** (`<script type="module" src="js/main.js"></script>`). Do not introduce React, TypeScript, Vite, or npm dependencies without explicit user approval.
- **Global CDN scripts loaded before `js/main.js` in `index.html`:**
  1. `@supabase/supabase-js@2` (`window.supabase`) — used in `js/services/supabase.js`
  2. `qrcode-generator@1.4.4` (`window.qrcode`) — used in `js/pages/groups.js`
- **Module layout:**
  - `css/`: `tokens.css` → `base.css` → `components.css` (order matters!)
  - `js/`: `main.js`, `router.js`, `config.js`, `state.js`
  - `js/services/`: `supabase.js`, `auth.js`, `groups.js`, `storage.js`
  - `js/pages/`: `auth.js`, `feed.js`, `my-photos.js`, `shared.js`, `find.js`, `favorites.js`, `trash.js`, `storage.js`, `upload.js`, `groups.js`, `create-event.js`, `group.js`, `profile.js`
  - `js/utils/`: `dom.js`, `image.js`, `invite.js`, `nav-tooltip.js`
- **Database schema:** `supabase/schema.sql` contains the verified live snapshot (tables, constraints, triggers, RPCs, buckets, RLS policies, and audit notes). Never invent unverified schema details or weaken RLS policies.
- **No automated test suite.** Use `node --check <file>` for syntax checks (with ESM supported via `.js` / `--input-type=module` when needed).

## 4. Strict Documentation Rules

- **Maintain exactly 5 root documentation files:** `README.md`, `AGENTS.md`, `ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`.
- Do **not** create extra docs (`DATABASE.md`, `FEATURES.md`, `DEPLOYMENT.md`, `CLAUDE.md`, etc.) unless the user explicitly asks for them.
- Update relevant docs after completing a feature, refactor, or fix:
  - `ARCHITECTURE.md` if structure, module responsibilities, flows, or SW rules change.
  - `TASK_TRACKER.md` and `CURRENT_STATUS.md` after every significant change.
  - `README.md` / `AGENTS.md` if setup, stack, structure, or rules change.
- **Never mark untested features as verified.** Clearly distinguish:
  - statically checked only (e.g., `node --check`),
  - runtime-tested in a browser,
  - placeholder / stub UI,
  - planned only.
- Keep `Last updated` dates consistent.

## 5. Architecture & Coding Rules

- **Free-only stack:** Do not introduce paid services or dependencies.
- **Separation of concerns:** Keep Supabase/API calls in `js/services/`, view rendering & event wiring in `js/pages/`, pure helpers in `js/utils/`, routing in `js/router.js`, and shared state in `js/state.js`. Avoid over-engineering.
- **Responsive design:** Every screen must work on mobile (`< 768px`, bottom nav with iOS safe-area support) and desktop (`>= 768px`, 200px left sidebar).
- **Theme support (Warm Cream & Espresso Editorial):** Every screen must support light, dark, and system themes using CSS custom properties from `css/tokens.css` (`Playfair Display` headings + `DM Sans` UI; no hardcoded hex colors in components).
- **Safe DOM rendering:** Always use `textContent` / `createElement` for untrusted user data. Be careful with `innerHTML`.
- **Small, focused edits:** Preserve existing working functionality; avoid unrelated refactors.
- **Product naming:** Use `PhotoAdda` consistently.
- **Never automatically `git commit`, `git push`, delete, or discard uncommitted user changes.**

## 6. Service Worker Cache Management (`sw.js`)

Current cache: `const CACHE = "photoadda-v29";`

1. Do **not** bump `CACHE` after every code edit or for **documentation-only** changes.
2. Bump `CACHE` once when precached application files change and a new cache generation is required (e.g., after moving/adding/renaming files).
3. Keep `FILES` synchronized with actual local startup asset paths (never list missing paths or external CDNs).
4. Keep obsolete cache deletion in `activate`, and preserve network-first (`cache: "no-store"`) + offline precache fallback.
5. **Never cache private photos, signed URLs, or sensitive authenticated API responses.**

## 7. Security & Data Protection

- **Never commit private/service-role keys or server secrets.** Only the Supabase publishable/anon key belongs in `js/config.js`, protected by Row Level Security. Do not print secret credentials in chat or docs.
- **Keep photo storage private:** Never make the `photos` or `avatars` buckets public; serve images through short-lived signed URLs scoped by RLS.
- **Do not weaken RLS policies or auth checks.** Explain any needed dashboard/SQL changes and ask the user first.
- **Biometric privacy (when face matching is built):** Requires opt-in consent, group-scoped access, and user-initiated deletion.

## 8. Post-Change Checklist

1. Verify syntax and imports for every modified JS file (`node --check`).
2. Verify all relative CSS/JS/SW paths match actual files on disk.
3. State clearly what was **tested in a browser** vs. **statically verified only**.
4. Update the affected docs (out of the 5 root `.md` files).
5. Report all created, modified, moved, or deleted files and remaining pending items.
