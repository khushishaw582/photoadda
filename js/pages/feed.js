import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import {
  listMyGroups,
  listGroupMembersByGroupIds,
  getProfilesByIds,
  createGroup,
} from "../services/groups.js";
import {
  listRecentPhotos,
  createSignedUrls,
  getFavoriteIds,
  addFavorite,
  removeFavorite,
} from "../services/storage.js";
import { say, renderAvatar, createFavButton, setFavButtonState } from "../utils/dom.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function getGreetingPrefix() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function firstName(name, email) {
  const raw = (name || "").trim();
  if (raw) return raw.split(/\s+/)[0];
  const fallback = String(email || "Friend").split("@")[0];
  return fallback ? fallback.charAt(0).toUpperCase() + fallback.slice(1) : "Friend";
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function formatRelative(iso) {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffDays = Math.floor((Date.now() - ts) / 86400000);
  if (diffDays <= 0) return "today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 5) return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  return formatDate(iso);
}

function renderSkeletonEvents() {
  return `
    <div class="dash-events-grid" aria-busy="true">
      <div class="skeleton dash-skel-event"></div>
      <div class="skeleton dash-skel-event"></div>
      <div class="skeleton dash-skel-event"></div>
      <div class="skeleton dash-skel-event"></div>
    </div>`;
}

function renderSkeletonStrip() {
  return `
    <div class="dash-photo-strip" aria-busy="true">
      <div class="skeleton dash-skel-sq"></div>
      <div class="skeleton dash-skel-sq"></div>
      <div class="skeleton dash-skel-sq"></div>
      <div class="skeleton dash-skel-sq"></div>
      <div class="skeleton dash-skel-sq"></div>
      <div class="skeleton dash-skel-sq"></div>
    </div>`;
}

function renderSkeletonGallery() {
  return `
    <div class="masonry" aria-busy="true" aria-label="Loading photos">
      <div class="skeleton skeleton-tall"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-tall"></div>
    </div>`;
}

export function feedPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2 id="dash-greeting-text">${getGreetingPrefix()}!</h2>
          <p>Ready to relive your favorite moments?</p>
        </div>
        <div class="dash-top-actions">
          <div class="home-search dash-search">
            ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
            <input id="home-search" type="search" placeholder="Find photos or events..." aria-label="Find photos or events" />
          </div>
          <a href="#/profile" class="home-avatar" id="home-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <!-- Mobile Quick Links (keeps bottom nav crisp with 5 primary icons) -->
      <nav class="dash-mobile-chips" aria-label="Quick navigation">
        <a href="#/my-photos">My Photos</a>
        <a href="#/shared">Shared Albums</a>
        <a href="#/favorites">Favorites</a>
        <a href="#/trash">Trash</a>
        <a href="#/storage">Storage</a>
      </nav>

      <!-- Stats Row + Primary Action -->
      <section class="dash-stats-row" aria-label="Overview stats">
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="dash-stat-events">—</div>
            <div class="dash-stat-label">Total Events</div>
          </div>
        </div>
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="dash-stat-photos">—</div>
            <div class="dash-stat-label">Total Photos</div>
          </div>
        </div>
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="dash-stat-memories">—</div>
            <div class="dash-stat-label">My Memories</div>
          </div>
        </div>
        <button type="button" class="dash-create-btn" id="dash-create-btn">
          ${iconSvg('<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />')}
          <span>Create New Event</span>
        </button>
      </section>

      <!-- Find My Photos Banner -->
      <section class="dash-find-banner">
        <div class="dash-find-copy">
          <h3>Find My Photos</h3>
          <p>Search and filter your memories by event, uploader, or upload date.</p>
          <button type="button" class="dash-pill-btn" id="dash-find-btn">
            <span>Find Photos</span>
            ${iconSvg('<line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />')}
          </button>
        </div>
        <div class="home-hero-art dash-find-art" aria-hidden="true">
          <svg viewBox="0 0 240 150">
            <defs>
              <linearGradient id="pa-sky-a" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#F2D7BE" />
                <stop offset="55%" stop-color="#E7BA96" />
                <stop offset="100%" stop-color="#D99B72" />
              </linearGradient>
              <linearGradient id="pa-sky-b" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#EEDCC8" />
                <stop offset="60%" stop-color="#C8B6C8" />
                <stop offset="100%" stop-color="#F4DECA" />
              </linearGradient>
              <linearGradient id="pa-sky-c" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#B9D2E6" />
                <stop offset="100%" stop-color="#EBF2F7" />
              </linearGradient>
            </defs>
            <g transform="rotate(10 185 78)">
              <rect x="148" y="34" width="70" height="84" rx="8" fill="#FFFBF7" opacity="0.96" />
              <rect x="155" y="41" width="56" height="58" rx="4" fill="url(#pa-sky-c)" />
              <path d="M155 86 Q178 72 211 84 L211 99 L155 99 Z" fill="#8FA8BD" opacity="0.72" />
            </g>
            <g transform="rotate(-4 126 74)">
              <rect x="78" y="18" width="90" height="110" rx="10" fill="#FFFBF7" />
              <rect x="86" y="26" width="74" height="78" rx="6" fill="url(#pa-sky-a)" />
              <circle cx="123" cy="60" r="12" fill="#FFF4E3" />
              <path d="M86 88 Q109 70 132 84 T160 80 L160 104 L86 104 Z" fill="#8C5938" opacity="0.82" />
              <path d="M86 96 Q116 82 160 94 L160 104 L86 104 Z" fill="#3A2215" opacity="0.9" />
            </g>
            <g transform="rotate(-10 56 96)">
              <rect x="20" y="56" width="68" height="76" rx="8" fill="#FFFBF7" />
              <rect x="26" y="62" width="56" height="52" rx="4" fill="url(#pa-sky-b)" />
              <circle cx="56" cy="80" r="7" fill="#FFF6E8" />
              <path d="M26 100 L42 84 L58 96 L70 86 L82 98 L82 114 L26 114 Z" fill="#7B4B2A" opacity="0.85" />
            </g>
          </svg>
        </div>
      </section>

      <p class="error" id="f-msg" style="margin-top:-6px"></p>

      <!-- Recent Events -->
      <section class="dash-section-card" id="recent-groups-section">
        <div class="dash-section-head">
          <h3>
            ${iconSvg('<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />')}
            <span>Recent Events</span>
          </h3>
          <a href="#/groups" class="dash-view-all">View All →</a>
        </div>
        <div id="recent-groups">${renderSkeletonEvents()}</div>
      </section>

      <!-- Recently Uploaded Photos -->
      <section class="dash-section-card" id="dash-recent-photos-section">
        <div class="dash-section-head">
          <h3>
            ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
            <span>Recently Uploaded Photos</span>
          </h3>
          <button type="button" class="dash-view-all" id="dash-photos-view-all">View All →</button>
        </div>
        <div id="dash-recent-strip">${renderSkeletonStrip()}</div>
      </section>

      <!-- Shared Albums -->
      <section class="dash-section-card" id="dash-shared-section">
        <div class="dash-section-head">
          <h3>
            ${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />')}
            <span>Shared Albums</span>
          </h3>
          <a href="#/groups" class="dash-view-all">View All →</a>
        </div>
        <div id="dash-shared-list"><p class="muted">Loading shared albums...</p></div>
      </section>

      <!-- Mobile Storage Indicator -->
      <section class="dash-section-card dash-storage-mobile" aria-label="Storage usage">
        <div class="dash-section-head">
          <h3>
            ${iconSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />')}
            <span>Storage</span>
          </h3>
          <span class="muted" id="dash-storage-count">Private bucket</span>
        </div>
        <p class="muted" style="font-size:13px">Photos are stored privately in Supabase Storage using 1-hour signed URLs. Exact byte quota is not exposed to the client.</p>
      </section>

      <!-- Full Gallery & Filters -->
      <section class="dash-gallery-section" id="dash-gallery">
        <div class="gallery-toolbar">
          <div class="gallery-tabs" role="tablist" aria-label="Photo filters">
            <button type="button" class="gallery-tab active" data-tab="all" role="tab" aria-selected="true">All Photos</button>
            <button type="button" class="gallery-tab" data-tab="mine" role="tab" aria-selected="false">My Memories</button>
            <button type="button" class="gallery-tab" data-tab="groups" role="tab" aria-selected="false">Events</button>
          </div>
          <div class="gallery-controls">
            <select id="gallery-sort" class="gallery-sort" aria-label="Sort photos">
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
            </select>
            <div class="view-toggle" role="group" aria-label="Gallery layout">
              <button type="button" class="active" data-view="grid" aria-label="Grid view" title="Grid view">
                ${iconSvg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />')}
              </button>
              <button type="button" data-view="list" aria-label="List view" title="List view">
                ${iconSvg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />')}
              </button>
            </div>
          </div>
        </div>
        <div id="group-chips" class="group-chips" hidden></div>
        <div id="f-list">${renderSkeletonGallery()}</div>
      </section>
    </div>

    <!-- Create New Event Modal -->
    <div class="modal-backdrop" id="dash-create-modal" role="dialog" aria-modal="true" aria-labelledby="dash-create-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="dash-create-title">Create New Event</h3>
          <button type="button" class="modal-close" data-close="dash-create-modal" aria-label="Close">×</button>
        </div>
        <form id="dash-create-form">
          <label>Event name
            <input name="name" id="dash-create-input" placeholder="e.g. Goa Trip, Birthday Bash" required maxlength="80" />
          </label>
          <p class="error" id="dash-create-msg"></p>
          <div class="modal-actions">
            <button type="button" class="home-btn home-btn-secondary" data-close="dash-create-modal">Cancel</button>
            <button type="submit" class="home-btn home-btn-primary" id="dash-create-submit">Create Event</button>
          </div>
        </form>
      </div>
    </div>`;
}

export async function setupFeed() {
  const user = state.currentUser;
  const greetingEl = document.getElementById("dash-greeting-text");
  const avatarEl = document.getElementById("home-avatar");
  const searchInput = document.getElementById("home-search");
  const statEvents = document.getElementById("dash-stat-events");
  const statPhotos = document.getElementById("dash-stat-photos");
  const statMemories = document.getElementById("dash-stat-memories");
  const recentGroupsEl = document.getElementById("recent-groups");
  const recentStripEl = document.getElementById("dash-recent-strip");
  const sharedListEl = document.getElementById("dash-shared-list");
  const storageText = document.getElementById("nav-storage-text");
  const mobileStorage = document.getElementById("dash-storage-count");
  const chipsEl = document.getElementById("group-chips");
  const sortSelect = document.getElementById("gallery-sort");
  const list = document.getElementById("f-list");
  const msg = document.getElementById("f-msg");

  const createModal = document.getElementById("dash-create-modal");
  const createForm = document.getElementById("dash-create-form");
  const createInput = document.getElementById("dash-create-input");
  const createMsg = document.getElementById("dash-create-msg");
  const createSubmit = document.getElementById("dash-create-submit");

  const ui = {
    tab: "all",       // "all" | "mine" | "groups"
    groupId: "all",   // "all" | <group id>
    sort: "newest",   // "newest" | "oldest"
    view: "grid",     // "grid" | "list"
    query: "",
  };

  let photos = [];
  let groups = [];       // { id, name, invite_code, created_by, created_at, role }
  let memberCounts = new Map(); // group_id -> unique count
  let creatorNames = new Map(); // user_id -> name
  let favSet = new Set();       // favorited photo IDs

  const isAlive = () => document.body.contains(list);

  // Personalized greeting + real avatar (cached)
  greetingEl.textContent = `${getGreetingPrefix()}, ${firstName("", user.email)}!`;
  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    greetingEl.textContent = `${getGreetingPrefix()}, ${firstName(prof.name, user.email)}!`;
    renderAvatar(
      avatarEl,
      prof.avatarUrl,
      getInitials(prof.name, user.email),
      prof.name || "Profile photo"
    );
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  function scrollToGallery() {
    const el = document.getElementById("dash-gallery");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openCreateModal() {
    location.hash = "#/create-event";
  }

  function closeCreateModal() {
    createModal.hidden = true;
  }

  function buildPhotoStats() {
    const stats = new Map();
    photos.forEach((p) => {
      const key = String(p.group_id);
      const entry = stats.get(key) || { count: 0, cover: null, latest: null };
      entry.count++;
      if (!entry.cover && p.url) entry.cover = p.url;
      if (p.created_at && (!entry.latest || p.created_at > entry.latest)) entry.latest = p.created_at;
      stats.set(key, entry);
    });
    return stats;
  }

  function renderRecentEvents() {
    const q = ui.query.trim().toLowerCase();
    const visible = q ? groups.filter((g) => g.name.toLowerCase().includes(q)) : groups;
    const stats = buildPhotoStats();

    recentGroupsEl.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "dash-events-grid";

    visible.slice(0, 3).forEach((g) => {
      const st = stats.get(String(g.id)) || { count: 0, cover: null, latest: g.created_at };
      const card = document.createElement("a");
      card.className = "dash-event-card";
      card.href = "#/group/" + g.id;

      const media = document.createElement("div");
      media.className = "dash-event-cover";
      if (st.cover) {
        const img = document.createElement("img");
        img.src = st.cover;
        img.alt = g.name + " cover";
        img.loading = "lazy";
        media.append(img);
      } else {
        media.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
      }

      const name = document.createElement("div");
      name.className = "dash-event-name";
      name.textContent = g.name;

      const metaParts = [st.count === 1 ? "1 photo" : `${st.count} photos`];
      const rel = formatRelative(st.latest || g.created_at);
      if (rel) metaParts.push(rel);
      const meta = document.createElement("div");
      meta.className = "dash-event-meta";
      meta.textContent = metaParts.join(" · ");

      card.append(media, name, meta);
      grid.append(card);
    });

    // Dashed "+ Create New Event" card matching Dashboard design
    const addCard = document.createElement("button");
    addCard.type = "button";
    addCard.className = "dash-event-add";
    addCard.innerHTML = `${iconSvg('<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />')}<span>Create New Event</span>`;
    addCard.addEventListener("click", openCreateModal);
    grid.append(addCard);

    recentGroupsEl.append(grid);
  }

  function renderRecentStrip() {
    recentStripEl.innerHTML = "";
    const q = ui.query.trim().toLowerCase();
    const filtered = q
      ? photos.filter((p) => (p.groupName || "").toLowerCase().includes(q))
      : photos;

    if (!filtered.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = q
        ? "No recently uploaded photos match your search."
        : "No photos uploaded yet. Create an event or upload memories to see them here.";
      recentStripEl.append(p);
      return;
    }

    const sorted = filtered.slice().sort((a, b) => {
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return tb - ta;
    });

    const strip = document.createElement("div");
    strip.className = "dash-photo-strip";
    const maxTiles = sorted.length > 6 ? 5 : 6;

    sorted.slice(0, maxTiles).forEach((p) => {
      const a = document.createElement("a");
      a.className = "dash-strip-tile";
      a.href = p.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.title = p.groupName;
      const img = document.createElement("img");
      img.src = p.url;
      img.loading = "lazy";
      img.alt = p.groupName + " photo";
      a.append(img);
      strip.append(a);
    });

    if (sorted.length > maxTiles) {
      const last = sorted[maxTiles];
      const more = document.createElement("button");
      more.type = "button";
      more.className = "dash-strip-tile dash-strip-more";
      if (last && last.url) {
        const bg = document.createElement("img");
        bg.src = last.url;
        bg.alt = "";
        bg.loading = "lazy";
        more.append(bg);
      }
      const overlay = document.createElement("span");
      overlay.className = "dash-strip-more-label";
      overlay.textContent = `+${sorted.length - maxTiles}`;
      more.append(overlay);
      more.addEventListener("click", scrollToGallery);
      strip.append(more);
    }

    recentStripEl.append(strip);
  }

  function renderSharedAlbums() {
    sharedListEl.innerHTML = "";
    const q = ui.query.trim().toLowerCase();
    const stats = buildPhotoStats();

    // Real shared albums: joined (non-admin) OR groups with more than 1 unique member
    const shared = groups.filter((g) => {
      const count = memberCounts.get(String(g.id)) || 1;
      const isShared = g.role !== "admin" || count > 1;
      if (!isShared) return false;
      if (q && !g.name.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!shared.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No shared albums yet. Share an invite code or join a friend's event from Groups.";
      sharedListEl.append(p);
      return;
    }

    const row = document.createElement("div");
    row.className = "dash-shared-grid";

    shared.slice(0, 6).forEach((g) => {
      const st = stats.get(String(g.id)) || { count: 0, cover: null };
      const members = memberCounts.get(String(g.id)) || 1;
      const creator = g.created_by && g.created_by !== user.id ? creatorNames.get(g.created_by) : "";

      const card = document.createElement("a");
      card.className = "dash-shared-card";
      card.href = "#/group/" + g.id;

      const thumb = document.createElement("div");
      thumb.className = "dash-shared-thumb";
      if (st.cover) {
        const img = document.createElement("img");
        img.src = st.cover;
        img.alt = g.name + " cover";
        img.loading = "lazy";
        thumb.append(img);
      } else {
        thumb.innerHTML = iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />');
      }

      const info = document.createElement("div");
      info.className = "dash-shared-info";
      const title = document.createElement("span");
      title.className = "dash-shared-name";
      title.textContent = g.name;
      const sub = document.createElement("span");
      sub.className = "dash-shared-sub";
      sub.textContent = creator
        ? `Shared by ${creator}`
        : (members === 1 ? "1 member" : `${members} members`);
      info.append(title, sub);

      card.append(thumb, info);
      row.append(card);
    });

    sharedListEl.append(row);
  }

  function renderChips() {
    if (ui.tab !== "groups" || !groups.length) {
      chipsEl.hidden = true;
      chipsEl.innerHTML = "";
      return;
    }
    chipsEl.hidden = false;
    chipsEl.innerHTML = "";

    const makeChip = (id, label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "group-chip" + (ui.groupId === id ? " active" : "");
      btn.textContent = label;
      btn.addEventListener("click", () => {
        ui.groupId = id;
        renderChips();
        renderPhotos();
      });
      return btn;
    };

    chipsEl.append(makeChip("all", "All Events"));
    groups.forEach((g) => chipsEl.append(makeChip(String(g.id), g.name)));
  }

  function renderEmpty(heading, body, actionLabel, onClick, actionHref) {
    const box = document.createElement("div");
    box.className = "empty-state";
    const ic = document.createElement("div");
    ic.className = "empty-state-icon";
    ic.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
    const h = document.createElement("h4");
    h.textContent = heading;
    const p = document.createElement("p");
    p.textContent = body;
    box.append(ic, h, p);

    if (actionHref) {
      const a = document.createElement("a");
      a.className = "home-btn home-btn-primary";
      a.href = actionHref;
      a.textContent = actionLabel;
      box.append(a);
    } else if (actionLabel && onClick) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "home-btn home-btn-secondary";
      btn.textContent = actionLabel;
      btn.addEventListener("click", onClick);
      box.append(btn);
    }

    list.innerHTML = "";
    list.append(box);
  }

  function renderPhotos() {
    if (!photos.length) {
      renderEmpty(
        "No photos yet",
        "Create an event or upload photos inside an existing event to build your gallery.",
        groups.length ? "Upload Photos" : "Create New Event",
        groups.length ? null : openCreateModal,
        groups.length ? "#/upload" : null
      );
      return;
    }

    const q = ui.query.trim().toLowerCase();
    let items = photos.filter((p) => {
      if (ui.tab === "mine" && p.uploader_id !== user.id) return false;
      if (ui.tab === "groups" && ui.groupId !== "all" && String(p.group_id) !== ui.groupId) return false;
      if (q && !(p.groupName || "").toLowerCase().includes(q)) return false;
      return true;
    });

    items = items.slice().sort((a, b) => {
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return ui.sort === "oldest" ? ta - tb : tb - ta;
    });

    if (!items.length) {
      renderEmpty(
        "No matching photos",
        "Try another search term or switch filters.",
        "Clear filters",
        () => {
          ui.query = "";
          ui.groupId = "all";
          ui.tab = "all";
          searchInput.value = "";
          syncTabButtons();
          renderChips();
          renderRecentEvents();
          renderRecentStrip();
          renderSharedAlbums();
          renderPhotos();
        }
      );
      return;
    }

    list.innerHTML = "";
    if (ui.view === "list") {
      const wrap = document.createElement("div");
      wrap.className = "photo-list";
      items.forEach((p) => {
        const row = document.createElement("div");
        row.className = "photo-list-item";

        const img = document.createElement("img");
        img.className = "photo-list-thumb";
        img.src = p.url;
        img.loading = "lazy";
        img.alt = p.groupName + " photo";

        const info = document.createElement("div");
        info.className = "photo-list-info";
        const gl = document.createElement("a");
        gl.className = "photo-list-group";
        gl.href = "#/group/" + p.group_id;
        gl.textContent = p.groupName;
        const dt = document.createElement("span");
        dt.className = "photo-list-date";
        dt.textContent = formatDate(p.created_at) || "Event photo";
        info.append(gl, dt);

        const open = document.createElement("a");
        open.className = "home-btn home-btn-secondary";
        open.href = p.url;
        open.target = "_blank";
        open.rel = "noopener";
        open.textContent = "Open";

        row.append(img, info, open);
        wrap.append(row);
      });
      list.append(wrap);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "masonry";
    items.forEach((p) => {
      const tile = document.createElement("div");
      tile.className = "photo-tile";

      const imgLink = document.createElement("a");
      imgLink.href = p.url;
      imgLink.target = "_blank";
      imgLink.rel = "noopener";
      imgLink.setAttribute("aria-label", "Open photo from " + p.groupName);
      const img = document.createElement("img");
      img.src = p.url;
      img.loading = "lazy";
      img.alt = p.groupName + " photo";
      imgLink.append(img);

      const overlay = document.createElement("div");
      overlay.className = "photo-overlay";
      const pill = document.createElement("a");
      pill.className = "photo-group-pill";
      pill.href = "#/group/" + p.group_id;
      pill.textContent = p.groupName;
      const openBtn = document.createElement("a");
      openBtn.className = "photo-open-btn";
      openBtn.href = p.url;
      openBtn.target = "_blank";
      openBtn.rel = "noopener";
      openBtn.title = "Open full photo";
      openBtn.setAttribute("aria-label", "Open full photo");
      openBtn.innerHTML = iconSvg('<path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />');
      overlay.append(pill, openBtn);

      const favBtn = createFavButton(favSet.has(p.id), async (btn) => {
        const wasFav = favSet.has(p.id);
        btn.disabled = true;
        const { error } = wasFav
          ? await removeFavorite(user.id, p.id)
          : await addFavorite(user.id, p.id);
        btn.disabled = false;
        if (error) { say(msg, error.message); return; }
        if (wasFav) favSet.delete(p.id);
        else favSet.add(p.id);
        setFavButtonState(btn, !wasFav);
      });

      tile.append(imgLink, favBtn, overlay);
      wrap.append(tile);
    });
    list.append(wrap);
  }

  function syncTabButtons() {
    document.querySelectorAll(".gallery-tab").forEach((btn) => {
      const active = btn.dataset.tab === ui.tab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function updateAllCounts(totalCount) {
    statEvents.textContent = String(groups.length);
    statPhotos.textContent = String(totalCount);
    const mine = photos.filter((p) => p.uploader_id === user.id).length;
    statMemories.textContent = String(mine);
    const storageLabel = totalCount === 1
      ? "1 photo in private bucket"
      : `${totalCount} photos in private bucket`;
    if (storageText) storageText.textContent = storageLabel;
    if (mobileStorage) mobileStorage.textContent = storageLabel;
  }

  // Wire controls
  document.getElementById("dash-create-btn").addEventListener("click", openCreateModal);
  document.getElementById("dash-find-btn").addEventListener("click", () => {
    location.hash = "#/find";
  });
  document.getElementById("dash-photos-view-all").addEventListener("click", scrollToGallery);

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) target.hidden = true;
    });
  });
  createModal.addEventListener("click", (e) => {
    if (e.target === createModal) closeCreateModal();
  });
  const onEsc = (e) => {
    if (e.key === "Escape") closeCreateModal();
  };
  document.addEventListener("keydown", onEsc);
  window.addEventListener("hashchange", () => document.removeEventListener("keydown", onEsc), { once: true });

  createForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(createMsg, "");
    const name = createInput.value.trim();
    if (!name) { say(createMsg, "Enter an event name."); return; }
    createSubmit.disabled = true;
    createSubmit.textContent = "Creating...";
    const { data, error } = await createGroup(name);
    createSubmit.disabled = false;
    createSubmit.textContent = "Create Event";
    if (error) { say(createMsg, error.message); return; }
    closeCreateModal();
    if (data) location.hash = "#/group/" + data;
    else location.hash = "#/groups";
  });

  document.querySelectorAll(".gallery-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.tab = btn.dataset.tab;
      if (ui.tab !== "groups") ui.groupId = "all";
      syncTabButtons();
      renderChips();
      renderPhotos();
    });
  });

  sortSelect.addEventListener("change", () => {
    ui.sort = sortSelect.value;
    renderPhotos();
  });

  document.querySelectorAll(".view-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.view = btn.dataset.view;
      document.querySelectorAll(".view-toggle button").forEach((b) =>
        b.classList.toggle("active", b === btn)
      );
      renderPhotos();
    });
  });

  searchInput.addEventListener("input", () => {
    ui.query = searchInput.value;
    renderRecentEvents();
    renderRecentStrip();
    renderSharedAlbums();
    renderPhotos();
  });

  // Load real events, photos & favorites in parallel
  const [groupsRes, photosRes, favRes] = await Promise.all([
    listMyGroups(user.id),
    listRecentPhotos(100),
    getFavoriteIds(user.id),
  ]);

  if (!isAlive()) return;

  if (favRes && !favRes.error && favRes.data) {
    favSet = new Set(favRes.data.map((r) => r.photo_id));
  }

  if (!groupsRes.error && groupsRes.data) {
    groups = groupsRes.data
      .filter((m) => m.groups)
      .map((m) => ({ ...m.groups, role: m.role || "member" }));
  }

  // Fetch unique member counts & creator names for Shared Albums
  const gIds = groups.map((g) => g.id);
  const creatorIds = Array.from(new Set(groups.map((g) => g.created_by).filter(Boolean)));
  const [memRes, profRes] = await Promise.all([
    gIds.length ? listGroupMembersByGroupIds(gIds) : Promise.resolve({ data: [] }),
    creatorIds.length ? getProfilesByIds(creatorIds) : Promise.resolve({ data: [] }),
  ]);

  if (!isAlive()) return;

  if (memRes && memRes.data) {
    const sets = new Map();
    memRes.data.forEach((row) => {
      const k = String(row.group_id);
      if (!sets.has(k)) sets.set(k, new Set());
      sets.get(k).add(row.user_id);
    });
    sets.forEach((set, k) => memberCounts.set(k, set.size));
  }

  if (profRes && profRes.data) {
    profRes.data.forEach((pr) => {
      if (pr.name) creatorNames.set(pr.id, pr.name);
    });
  }

  if (photosRes.error) {
    updateAllCounts(0);
    renderRecentEvents();
    renderRecentStrip();
    renderSharedAlbums();
    list.innerHTML = "";
    say(msg, photosRes.error.message);
    return;
  }

  const rawPhotos = photosRes.data || [];
  if (!rawPhotos.length) {
    updateAllCounts(0);
    renderRecentEvents();
    renderRecentStrip();
    renderSharedAlbums();
    renderChips();
    renderPhotos();
    return;
  }

  const { data: urls, error: uErr } = await createSignedUrls(
    rawPhotos.map((p) => p.file_path),
    3600
  );

  if (!isAlive()) return;

  if (uErr) {
    updateAllCounts(rawPhotos.length);
    renderRecentEvents();
    renderRecentStrip();
    renderSharedAlbums();
    list.innerHTML = "";
    say(msg, uErr.message);
    return;
  }

  photos = rawPhotos
    .map((p, i) => ({
      ...p,
      groupName: p.groups ? p.groups.name : "Event",
      url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
    }))
    .filter((p) => p.url);

  updateAllCounts(photos.length);
  renderRecentEvents();
  renderRecentStrip();
  renderSharedAlbums();
  renderChips();
  renderPhotos();
}
