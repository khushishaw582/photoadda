import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { listMyGroups } from "../services/groups.js";
import { listRecentPhotos, createSignedUrls } from "../services/storage.js";
import { say, renderAvatar } from "../utils/dom.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function renderSkeletonGallery() {
  return `
    <div class="masonry" aria-busy="true" aria-label="Loading photos">
      <div class="skeleton skeleton-tall"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-tall"></div>
      <div class="skeleton skeleton-tall"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-short"></div>
      <div class="skeleton skeleton-tall"></div>
    </div>`;
}

function renderSkeletonGroups() {
  return `
    <div class="recent-groups" aria-busy="true">
      <div class="skeleton skeleton-group"></div>
      <div class="skeleton skeleton-group"></div>
      <div class="skeleton skeleton-group"></div>
    </div>`;
}

export function feedPage() {
  return `
    <div class="home">
      <header class="home-header">
        <div class="home-search">
          ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
          <input id="home-search" type="search" placeholder="Search photos or groups..." aria-label="Search photos or groups" />
        </div>
        <a href="#/profile" class="home-avatar" id="home-avatar" aria-label="Profile">?</a>
      </header>

      <section class="home-hero">
        <div class="home-hero-copy">
          <h2>Your memories, all in one place.</h2>
          <p>Upload, organize and share photos with your groups.</p>
          <div class="home-hero-actions">
            <a href="#/upload" class="home-btn home-btn-primary">
              ${iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />')}
              <span>Upload Photos</span>
            </a>
            <a href="#/groups" class="home-btn home-btn-secondary">
              ${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" />')}
              <span>Create Group</span>
            </a>
          </div>
        </div>
        <div class="home-hero-art" aria-hidden="true">
          <svg viewBox="0 0 240 160">
            <defs>
              <linearGradient id="pa-sky-a" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#D7C2FF" />
                <stop offset="55%" stop-color="#F6B8D0" />
                <stop offset="100%" stop-color="#FFD8A8" />
              </linearGradient>
              <linearGradient id="pa-sky-b" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#B99CF5" />
                <stop offset="60%" stop-color="#E7C6FF" />
                <stop offset="100%" stop-color="#FDE2C4" />
              </linearGradient>
            </defs>
            <!-- decorative sparkles -->
            <path d="M28 52 L16 44 M31 66 L14 68 M34 80 L22 90" stroke="#7651B5" stroke-width="3" stroke-linecap="round" opacity="0.7" />
            <!-- back tilted frame -->
            <g transform="rotate(8 164 82)">
              <rect x="116" y="18" width="96" height="120" rx="12" fill="#FFFFFF" opacity="0.95" />
              <rect x="125" y="27" width="78" height="86" rx="7" fill="url(#pa-sky-a)" />
              <circle cx="164" cy="64" r="14" fill="#FFF4D6" />
              <path d="M125 96 Q148 76 170 92 T203 88 L203 113 L125 113 Z" fill="#5A3E8B" opacity="0.85" />
              <path d="M125 104 Q156 90 203 102 L203 113 L125 113 Z" fill="#29213A" opacity="0.9" />
            </g>
            <!-- front tilted frame -->
            <g transform="rotate(-10 88 94)">
              <rect x="44" y="40" width="88" height="106" rx="11" fill="#FFFFFF" />
              <rect x="52" y="48" width="72" height="74" rx="6" fill="url(#pa-sky-b)" />
              <circle cx="96" cy="74" r="10" fill="#FFF6DC" />
              <path d="M52 104 L74 82 L94 100 L108 88 L124 106 L124 122 L52 122 Z" fill="#65439E" opacity="0.88" />
              <path d="M52 112 Q84 100 124 114 L124 122 L52 122 Z" fill="#29213A" opacity="0.9" />
            </g>
          </svg>
        </div>
      </section>

      <section id="recent-groups-section">
        <div class="home-section-head">
          <h3>Recent Groups</h3>
          <a href="#/groups" class="home-see-all">View all</a>
        </div>
        <div id="recent-groups">${renderSkeletonGroups()}</div>
      </section>

      <section>
        <div class="gallery-toolbar">
          <div class="gallery-tabs" role="tablist" aria-label="Photo filters">
            <button type="button" class="gallery-tab active" data-tab="all" role="tab" aria-selected="true">All Photos</button>
            <button type="button" class="gallery-tab" data-tab="mine" role="tab" aria-selected="false">My Uploads</button>
            <button type="button" class="gallery-tab" data-tab="groups" role="tab" aria-selected="false">Groups</button>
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
      </section>

      <div id="group-chips" class="group-chips" hidden></div>
      <p class="error" id="f-msg" style="margin-top:-12px"></p>
      <div id="f-list">${renderSkeletonGallery()}</div>
    </div>`;
}

export async function setupFeed() {
  const msg = document.getElementById("f-msg");
  const list = document.getElementById("f-list");
  const recentGroupsEl = document.getElementById("recent-groups");
  const chipsEl = document.getElementById("group-chips");
  const searchInput = document.getElementById("home-search");
  const sortSelect = document.getElementById("gallery-sort");
  const avatarEl = document.getElementById("home-avatar");
  const storageText = document.getElementById("nav-storage-text");

  const ui = {
    tab: "all",       // "all" | "mine" | "groups"
    groupId: "all",   // "all" | <group id>
    sort: "newest",   // "newest" | "oldest"
    view: "grid",     // "grid" | "list"
    query: "",
  };

  let photos = [];
  let groups = [];

  // Populate user avatar (real signed photo if set, else initials)
  renderAvatar(avatarEl, null, getInitials("", state.currentUser.email), "Profile photo");
  getMyProfileCached(state.currentUser.id).then((prof) => {
    if (!document.body.contains(avatarEl) || !prof) return;
    renderAvatar(
      avatarEl,
      prof.avatarUrl,
      getInitials(prof.name, state.currentUser.email),
      prof.name || "Profile photo"
    );
    avatarEl.title = prof.name || state.currentUser.email;
  }).catch(() => {});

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

    chipsEl.append(makeChip("all", "All Groups"));
    groups.forEach((g) => chipsEl.append(makeChip(String(g.id), g.name)));
  }

  function renderRecentGroups() {
    const q = ui.query.trim().toLowerCase();
    const visible = q
      ? groups.filter((g) => g.name.toLowerCase().includes(q))
      : groups;

    recentGroupsEl.innerHTML = "";
    if (!groups.length) {
      recentGroupsEl.innerHTML = '<p class="muted">No groups yet. Create one to start sharing photos.</p>';
      return;
    }
    if (!visible.length) {
      recentGroupsEl.innerHTML = '<p class="muted">No matching groups.</p>';
      return;
    }

    // Count & cover thumbnail from fetched recent photos
    const stats = new Map();
    photos.forEach((p) => {
      const key = String(p.group_id);
      const entry = stats.get(key) || { count: 0, cover: null };
      entry.count++;
      if (!entry.cover && p.url) entry.cover = p.url;
      stats.set(key, entry);
    });

    visible.slice(0, 6).forEach((g) => {
      const st = stats.get(String(g.id)) || { count: 0, cover: null };
      const card = document.createElement("a");
      card.className = "recent-group-card";
      card.href = "#/group/" + g.id;

      if (st.cover) {
        const img = document.createElement("img");
        img.className = "recent-group-thumb";
        img.src = st.cover;
        img.alt = g.name + " cover";
        img.loading = "lazy";
        card.append(img);
      } else {
        const ph = document.createElement("div");
        ph.className = "recent-group-thumb";
        ph.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
        card.append(ph);
      }

      const meta = document.createElement("div");
      meta.className = "recent-group-meta";
      const name = document.createElement("span");
      name.className = "recent-group-name";
      name.textContent = g.name;
      const count = document.createElement("span");
      count.className = "recent-group-count";
      count.textContent = st.count === 1 ? "1 photo" : `${st.count} photos`;
      meta.append(name, count);

      card.append(meta);
      recentGroupsEl.append(card);
    });
  }

  function renderEmpty(heading, body, actionHref, actionLabel) {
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
    } else if (actionLabel) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "home-btn home-btn-secondary";
      btn.textContent = actionLabel;
      btn.addEventListener("click", () => {
        ui.query = "";
        ui.groupId = "all";
        ui.tab = "all";
        searchInput.value = "";
        syncTabButtons();
        renderChips();
        renderRecentGroups();
        renderPhotos();
      });
      box.append(btn);
    }

    list.innerHTML = "";
    list.append(box);
  }

  function renderPhotos() {
    if (!photos.length) {
      renderEmpty(
        "No photos yet",
        "Upload photos inside a group to start building your gallery.",
        groups.length ? "#/group/" + groups[0].id : "#/groups",
        groups.length ? "Upload Photos" : "Create Group"
      );
      return;
    }

    const q = ui.query.trim().toLowerCase();
    let items = photos.filter((p) => {
      if (ui.tab === "mine" && p.uploader_id !== state.currentUser.id) return false;
      if (ui.tab === "groups" && ui.groupId !== "all" && String(p.group_id) !== ui.groupId) return false;
      if (q) {
        const gName = (p.groupName || "").toLowerCase();
        if (!gName.includes(q)) return false;
      }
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
        null,
        "Clear filters"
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
        dt.textContent = formatDate(p.created_at) || "Group photo";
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

      tile.append(imgLink, overlay);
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

  // Wire controls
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
    renderRecentGroups();
    renderPhotos();
  });

  // Load real groups & recent photos in parallel
  const [groupsRes, photosRes] = await Promise.all([
    listMyGroups(state.currentUser.id),
    listRecentPhotos(100),
  ]);

  if (!document.body.contains(list)) return; // user navigated away

  if (!groupsRes.error && groupsRes.data) {
    groups = groupsRes.data.map((m) => m.groups).filter(Boolean);
  }

  if (photosRes.error) {
    renderRecentGroups();
    list.innerHTML = "";
    say(msg, photosRes.error.message);
    return;
  }

  const rawPhotos = photosRes.data || [];
  if (storageText) {
    storageText.textContent = rawPhotos.length === 1
      ? "1 photo in private bucket"
      : `${rawPhotos.length} photos in private bucket`;
  }

  if (!rawPhotos.length) {
    renderRecentGroups();
    renderChips();
    renderPhotos();
    return;
  }

  // private bucket: temporary links (valid 1 hour)
  const { data: urls, error: uErr } = await createSignedUrls(
    rawPhotos.map((p) => p.file_path),
    3600
  );

  if (!document.body.contains(list)) return;

  if (uErr) {
    renderRecentGroups();
    list.innerHTML = "";
    say(msg, uErr.message);
    return;
  }

  photos = rawPhotos
    .map((p, i) => ({
      ...p,
      groupName: p.groups ? p.groups.name : "Group",
      url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
    }))
    .filter((p) => p.url);

  if (!photos.length) {
    renderRecentGroups();
    renderChips();
    list.innerHTML = '<p class="muted">No photos could be loaded.</p>';
    return;
  }

  renderRecentGroups();
  renderChips();
  renderPhotos();
}
