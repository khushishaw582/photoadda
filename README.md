# PhotoAdda

> Share trip photos once. Everyone gets theirs.

**Last updated:** 2026-12-21 | **Status:** Early prototype (auth shell, theme system, groups/QR invite UI, and PWA base implemented; photo upload/feed/AI features not yet built)

## Overview

PhotoAdda is a responsive web app (PWA) for sharing trip photos among friends. The planned product uses in-browser face matching so each person sees **Photos with you** first and remaining group photos below, with QR-code invites for unregistered friends.

Right now, the repository contains a **vanilla HTML/CSS/JS frontend prototype** connected to Supabase Auth and group RPCs/tables, with placeholder screens for Feed and Upload.

## Actual Implemented State

| Area | Status | Notes |
|---|---|---|
| Responsive app shell & hash router | Implemented (untested in browser) | Bottom nav on mobile (`< 768px`), left sidebar on desktop (`>= 768px`) |
| Lavender Dream light/dark/system theme | Implemented (untested in browser) | CSS variables, `localStorage` persistence, selector on Profile page |
| PWA manifest & service worker | Implemented (static checks passed; untested in browser) | `manifest.json` valid JSON, icons verified `192x192` / `512x512`, `sw.js` (`photoadda-v5`, `skipWaiting`, `clients.claim`, network-first with `cache: "no-store"`, full local `FILES` list) |
| Login / Signup / Logout via Supabase Auth | Implemented (static checks passed; untested in browser) | Email/password auth with route guard; `js/app.js` & `js/config.js` pass `node --check` |
| Profile page (name, email, theme, logout) | Implemented (untested in browser) | Queries `profiles.name` from Supabase |
| Groups (`#/groups`) & Invite Links/QR (`#/join/CODE`) | Implemented (static checks passed; untested in browser) | Create group (`create_group` RPC), join by code (`join_group` RPC), list groups (`group_members` + `groups`), copy invite link, toggle QR code (`qrcode-generator@1.4.4`), auto-join via `sessionStorage` `pendingJoin` |
| Feed (`#/feed`) | Placeholder UI only | Hardcoded `"Goa Trip"` heading and 7 empty `.photo` divs |
| Upload (`#/upload`) | Placeholder UI only | `"Coming soon."` |
| Photo storage (R2/Worker), friends, face AI, notifications, ZIP download | Planned only | No code exists in this repository |

## Tech Stack (Actual Codebase)

| Part | Actual Implementation |
|---|---|
| Frontend | Vanilla HTML5, CSS3, ES6 JavaScript (no framework, no bundler, no `package.json`) |
| Backend / Auth / DB | Supabase JS SDK v2 loaded from CDN (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`) |
| QR Generation | `qrcode-generator@1.4.4` loaded from CDN (`https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js`) |
| Styling / Theme | Custom CSS variables (`Lavender Dream` palette), `system-ui, sans-serif` font |
| PWA | `manifest.json` + manual Service Worker (`sw.js`) |
| Planned (not yet added) | Cloudflare Pages, Cloudflare R2, Cloudflare Workers, in-browser face AI (`face-api.js` or `Human`), pgvector, Web Push |

## Project Structure

```text
photoAdda/
├── index.html          # SPA shell, theme preload, Supabase + QR CDNs, SW registration
├── manifest.json       # PWA manifest (standalone, icons, theme/background colors)
├── sw.js               # Service worker (photoadda-v5, skipWaiting/clients.claim, no-store net-first)
├── css/
│   └── style.css       # Theme tokens, responsive layout, auth/form/group/QR styles
├── js/
│   ├── config.js       # SUPABASE_URL and SUPABASE_KEY globals
│   └── app.js          # Supabase client, hash router, auth guard, groups/QR, page templates
├── icons/
│   ├── icon-192.png    # 192x192 app icon
│   └── icon-512.png    # 512x512 app icon
├── docs/
│   └── ARCHITECTURE.md # Current & planned architecture and data flow
├── .gitignore          # Ignores secrets, OS/editor files, logs, and temp/build artifacts
├── .gitattributes      # Normalizes LF line endings and marks binary assets
├── README.md           # Project overview and setup
├── AGENTS.md           # Rules for AI coding assistants
├── TASK_TRACKER.md     # Task breakdown and verification status
└── CURRENT_STATUS.md   # Last completed work, current task, issues, next steps
```

## Local Setup

No build step or package installation is required.

1. Serve the project root over HTTP (do not open `index.html` via `file://`, because service workers and some browser features require `http://localhost` or HTTPS). For example, using Python or Node:
   ```bash
   python -m http.server 8000
   ```
   or:
   ```bash
   npx serve .
   ```
2. Open `http://localhost:8000` in a browser.
3. **Supabase configuration:** `js/config.js` currently defines `SUPABASE_URL` and `SUPABASE_KEY` (publishable key). To point to your own Supabase project, replace those values and ensure:
   - Email/password Auth is enabled.
   - A `profiles` table exists with `id` (matching `auth.users.id`) and `name` columns, with Row Level Security policies allowing a user to read their own profile.
   - A database trigger populates `profiles.name` from `raw_user_meta_data->>'name'` on signup (referenced in `js/app.js`).
   - `groups` (`id`, `name`, `invite_code`), `group_members` (`user_id`, `role`, group foreign key), and RPCs `create_group(gname)` and `join_group(code)` exist with appropriate RLS policies.
   - *Note: No SQL migration files are included in this repository yet.*
4. **Static checks (optional, requires Node.js):**
   ```bash
   node --check js/app.js
   node --check js/config.js
   node --check sw.js
   ```

## Documentation

| File | Purpose |
|---|---|
| `README.md` | Project overview, actual stack, structure, and setup |
| `AGENTS.md` | Instructions and rules for AI coding assistants |
| `docs/ARCHITECTURE.md` | Current system architecture, data flow, theme tokens, and planned target design |
| `TASK_TRACKER.md` | Completed, ongoing, untested, and pending tasks |
| `CURRENT_STATUS.md` | Latest completed work, current task, known issues, and next steps |
