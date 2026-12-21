# AGENTS.md

**Last updated:** 2026-12-21

Instructions for AI coding assistants (and contributors) working in `d:\photoAdda`.

## 1. Before Making Any Changes

1. **Read all 5 documentation files first** before modifying code or docs:
   - `README.md`
   - `AGENTS.md`
   - `docs/ARCHITECTURE.md`
   - `TASK_TRACKER.md`
   - `CURRENT_STATUS.md`
2. **Inspect the actual files** you plan to touch. Never assume a feature, table, column, build tool, or dependency exists just because it was planned in docs.
3. **Never overwrite existing documentation blindly** — inspect it first and preserve accurate context.

## 2. Current Codebase Reality

- **No framework, no bundler, no `package.json`.** This is a plain HTML/CSS/JS SPA served statically. Do not introduce React/Vite/npm dependencies unless explicitly requested.
- **Global scripts (order matters in `index.html`):**
  1. Supabase JS SDK v2 CDN (`window.supabase`)
  2. `js/config.js` (defines global `SUPABASE_URL`, `SUPABASE_KEY`)
  3. `qrcode-generator@1.4.4` CDN (`window.qrcode`)
  4. `js/app.js` (uses `supabase`, `SUPABASE_URL`, `SUPABASE_KEY`, `qrcode`)
- **Local Git repository** is initialized (`main` branch) with `.gitignore` and `.gitattributes`, though no initial commit or remote push has been made yet.
- **No backend/worker code or SQL migrations** exist in this workspace.
- **No automated test suite** exists. JavaScript syntax can be checked with `node --check js/app.js`.

## 3. Documentation Sync Rules

- Update the relevant documentation **after completing and testing** a feature or fix.
- **Never mark untested features as completed/verified.** Distinguish clearly between:
  - code implemented + syntax-checked only,
  - manually tested in browser / verified end-to-end,
  - placeholder / stub UI,
  - planned only.
- **Do not create additional documentation files** unless the user explicitly asks for them. Only maintain these 5 files: `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `TASK_TRACKER.md`, `CURRENT_STATUS.md`.
- Keep the `Last updated` date in sync when updating docs.
- Keep docs concise and accurate — remove outdated claims when code changes.

## 4. Coding & Product Constraints

- **Free-only stack:** Do not introduce paid services or dependencies.
- **Responsive design:** Every screen must work on mobile (`< 768px`, bottom nav) and desktop (`>= 768px`, 200px left sidebar).
- **Theme support (Lavender Dream):** Every screen must support light, dark, and system themes. Use CSS custom properties (`--bg`, `--surface`, `--sidebar`, `--primary`, `--primary-hover`, `--on-primary`, `--border`, `--text`, `--muted`, `--selected`, `--success`, `--error`, `--warning`, `--info`) instead of hardcoded hex colors.
- **Safe DOM rendering:** Prefer `textContent` for untrusted user data (as currently done for `#p-name` and `#p-email`). Be cautious with `innerHTML` template literals.
- **Service worker cache:** When adding or renaming local static assets loaded at startup, check `FILES` and bump `CACHE` in `sw.js`.
- **Privacy & secrets:** Never commit private/service-role keys or server secrets. Only the Supabase publishable/anon key belongs in client-side code, protected by Row Level Security. Face data (when built) is biometric: requires opt-in consent, group-scoped access, and user deletion.
- **Small, focused edits:** Make one logical change at a time; avoid unrelated refactors.
- **Naming:** Use `PhotoAdda` consistently as the user-facing product name.

## 5. Verification Checklist

Before declaring a task complete:
1. Run `node --check js/app.js` (and any other edited JS files, e.g., `sw.js`, `js/config.js`).
2. Note clearly what was **tested in a browser** versus what was **only statically verified**.
3. Update `TASK_TRACKER.md` and `CURRENT_STATUS.md` (plus `README.md`, `docs/ARCHITECTURE.md`, and `AGENTS.md` if affected).
4. Confirm no unrequested documentation or scratch files were created inside `d:\photoAdda`.
