# PhotoAdda

> Share trip photos once. Everyone gets theirs.

**Last updated:** 2026-12-21 | **Status:** Early modular prototype (auth, theme, groups/QR invites, per-group upload/gallery, dynamic recent-photos feed, and PWA base implemented; AI face matching not yet built)

## Overview

PhotoAdda is a responsive web app (PWA) for sharing trip photos among friends. The planned product uses in-browser face matching so each person sees **Photos with you** first and remaining group photos below, with QR-code invites for unregistered friends.

The codebase is a **zero-build vanilla HTML, CSS, and native ES Module JavaScript SPA** connected directly to Supabase (Auth, Postgres, RPCs, and private Storage).

## Implemented vs. Planned Features

| Area | Status | Notes |
|---|---|---|
| Responsive app shell & hash router | Desktop verified in browser; mobile untested | Icon-only bottom nav on mobile (`< 768px`, 1s long-press tooltip), icon + label left sidebar on desktop (`>= 768px`), iOS safe-area height fix |
| Lavender Dream light/dark/system theme | Light verified in browser; dark/system untested | CSS custom properties (`css/tokens.css`), `localStorage` persistence, selector on Profile page |
| PWA manifest & service worker | Static checks passed; offline/update untested | `manifest.json`, icons (`192x192`, `512x512`), `sw.js` (`photoadda-v11`, `skipWaiting`, `clients.claim`, `cache: "no-store"` on install precache & fetch, full local `FILES` list) |
| Login / Signup / Logout via Supabase Auth | Static checks passed; untested in browser | Email/password auth with route guard |
| Profile page (name, email, theme, logout) | Display verified in browser; logout untested | Queries `profiles.name` from Supabase |
| Groups (`#/groups`) & Invite Links/QR (`#/join/CODE`) | List verified in browser; create/join/QR/copy untested | Create group (`create_group` RPC), join by code (`join_group` RPC), list groups (`group_members` + `groups`) linked to `#/group/<id>`, copy invite link (2s reset), toggle QR code (`qrcode-generator@1.4.4`), `localStorage.pendingJoin` auto-join with success/error `flash` |
| Group Photo Gallery & Upload (`#/group/<id>`) | Gallery display verified in browser; upload untested | Client-side JPEG compress (max 1600px, quality 0.8), upload to private **Supabase Storage** bucket `photos`, insert row into `photos` table (removes storage object on DB insert failure), display via 1-hour signed URLs |
| Feed (`#/feed`) | Implemented (static checks passed; awaiting browser reload) | Loads up to 60 recent photos (`listRecentPhotos(60)`), groups them into sections per group with clickable group header links and 1-hour signed URLs (relies on RLS for group scoping) |
| Upload tab (`#/upload`) | Helper text only | Points users to open a group from **Groups** and tap **Add photos** |
| Face AI, friends list, thumbnails, retry queue, photo viewer/delete/ZIP, Web Push, Cloudflare R2/Worker | Planned only | No code exists in this repository |

## Tech Stack

| Part | Implementation |
|---|---|
| Frontend | Vanilla HTML5, CSS3 (3 files), Native ES Modules (no framework, no bundler, no `package.json`) |
| Backend / Auth / DB / Storage | Supabase JS SDK v2 CDN (`@supabase/supabase-js@2`) — Auth, Postgres, RPCs, private `photos` Storage bucket |
| QR Generation | `qrcode-generator@1.4.4` CDN (`qrcode.js`) |
| Styling / Theme | Custom CSS variables (`Lavender Dream`), `system-ui, sans-serif` |
| PWA | `manifest.json` + manual Service Worker (`sw.js`) |
| Version Control / Hosting | GitHub (`origin`: `khushishaw582/photoadda.git`); static hosting target (e.g., Cloudflare Pages / GitHub Pages) |

## Project Structure

```text
photoAdda/
├── index.html                  # SPA shell, SVG nav, theme preload, CDN scripts, module entry
├── manifest.json               # PWA manifest (standalone, icons, theme/background colors)
├── sw.js                       # Service worker (photoadda-v11, network-first no-store)
├── .gitignore                  # Ignores secrets, OS/editor files, logs, temp/build artifacts
├── .gitattributes              # LF line endings, binary assets
├── css/
│   ├── tokens.css              # Lavender Dream light/dark/system CSS variables
│   ├── base.css                # Reset, typography, layout, responsive nav + long-press tooltip
│   └── components.css          # Photo grid, auth/forms, cards, groups/QR, buttons, messages
├── js/
│   ├── main.js                 # Entry point: initializes nav tooltip, hashchange listener, initial render
│   ├── router.js               # Hash router, pendingJoin auto-join, auth guard, active nav highlight
│   ├── config.js               # Exported SUPABASE_URL and SUPABASE_KEY (publishable key)
│   ├── state.js                # Shared runtime state (currentUser, flash)
│   ├── services/
│   │   ├── supabase.js         # Single Supabase client instance (db)
│   │   ├── auth.js             # Auth session/login/signup/logout + profile name query
│   │   ├── groups.js           # Group list/get + create_group/join_group RPCs
│   │   ├── storage.js          # Group/recent photo queries, signed URLs, upload/insert/remove
│   ├── pages/
│   │   ├── auth.js             # Login & signup views and form submit handler
│   │   ├── feed.js             # Recent photos feed grouped by group (signed URLs)
│   │   ├── upload.js           # Upload helper view
│   │   ├── groups.js           # Groups CRUD, copy link, QR toggle
│   │   ├── group.js            # Group photo gallery + multi-file upload
│   │   └── profile.js          # Profile info, theme selector, logout
│   └── utils/
│       ├── dom.js              # say() status message helper
│       ├── image.js            # compress() canvas JPEG resizer
│       ├── invite.js           # safeDecode(), pendingJoin storage, buildInviteLink()
│       └── nav-tooltip.js      # 1s long-press nav icon tooltip
├── icons/
│   ├── icon-192.png            # 192x192 app icon
│   └── icon-512.png            # 512x512 app icon
├── supabase/
│   └── schema.sql              # Placeholder for user-supplied Supabase SQL schema & RLS policies
├── README.md                   # Project overview, stack, structure, setup
├── AGENTS.md                   # Shared instructions for all AI coding assistants
├── ARCHITECTURE.md             # Architecture, module map, data flow, theme tokens, SW rules
├── TASK_TRACKER.md             # Completed / In Progress / Pending tasks
└── CURRENT_STATUS.md           # Current state, known issues, next steps, changelog
```

## Local Setup

No build step or package installation is required.

1. Serve the project root over HTTP (required for both **ES Modules** and **Service Workers** — do not open `index.html` via `file://`):
   ```bash
   python -m http.server 8000
   ```
   or:
   ```bash
   npx serve .
   ```
2. Open `http://localhost:8000` in a browser (`localhost` or HTTPS is also required for `crypto.randomUUID()` during photo uploads).
3. **Supabase configuration:** `js/config.js` exports `SUPABASE_URL` and `SUPABASE_KEY` (public publishable key). Replace them with your own project's values if self-hosting, and ensure the required tables, RPCs, trigger, private `photos` Storage bucket, and RLS policies are configured (paste your real SQL into `supabase/schema.sql`).
4. **Static syntax checks (requires Node.js):**
   Check `sw.js` and JS modules via `node --check <file>` (see `AGENTS.md`).

## Deployment Overview

Because PhotoAdda uses plain static files (HTML, CSS, native ES Modules), it can be deployed directly to any static host (e.g., Cloudflare Pages or GitHub Pages) with:
- **Build command:** *(none)*
- **Output directory:** `/` (repo root)
- Ensure HTTPS is enabled (required for PWA, Service Worker, Clipboard API, and `crypto.randomUUID()`).

## Documentation

| File | Purpose |
|---|---|
| `README.md` | Project overview, stack, structure, and local setup |
| `AGENTS.md` | Shared workflow & rules for Antigravity, Claude Free, and other AI assistants |
| `ARCHITECTURE.md` | Modular architecture, data flow, Supabase integration, theme tokens, and SW policy |
| `TASK_TRACKER.md` | Completed, In Progress, and Pending tasks |
| `CURRENT_STATUS.md` | Latest state, known issues/risks, next steps, and changelog |
