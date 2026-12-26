import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import {
  listMyPhotos,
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

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function myPhotosPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>My Photos</h2>
          <p id="mp-subtitle">Photos you've uploaded across your events.</p>
        </div>
        <div class="dash-top-actions">
          <div class="home-search dash-search">
            ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
            <input id="mp-search" type="search" placeholder="Search by event name..." aria-label="Search my photos by event name" />
          </div>
          <a href="#/profile" class="home-avatar" id="mp-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <div class="gallery-toolbar">
        <a href="#/upload" class="home-btn home-btn-primary">
          ${iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />')}
          <span>Upload Photos</span>
        </a>
        <div class="gallery-controls">
          <select id="mp-sort" class="gallery-sort" aria-label="Sort photos">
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

      <p class="error" id="mp-msg" style="margin-top:-8px"></p>
      <div id="mp-list">
        <div class="masonry" aria-busy="true">
          <div class="skeleton skeleton-tall"></div>
          <div class="skeleton skeleton-short"></div>
          <div class="skeleton skeleton-short"></div>
          <div class="skeleton skeleton-tall"></div>
        </div>
      </div>
    </div>`;
}

export async function setupMyPhotos() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("mp-avatar");
  const subtitle = document.getElementById("mp-subtitle");
  const searchInput = document.getElementById("mp-search");
  const sortSelect = document.getElementById("mp-sort");
  const msg = document.getElementById("mp-msg");
  const list = document.getElementById("mp-list");

  let photos = [];
  let favSet = new Set();
  let query = "";
  let sort = "newest";
  let view = "grid";

  const isAlive = () => document.body.contains(list);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  function renderEmpty(heading, body, href, label) {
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
    if (href && label) {
      const a = document.createElement("a");
      a.className = "home-btn home-btn-primary";
      a.href = href;
      a.textContent = label;
      box.append(a);
    }
    list.innerHTML = "";
    list.append(box);
  }

  function render() {
    if (!photos.length) {
      renderEmpty("No uploads yet", "Upload photos to an event and they'll appear here.", "#/upload", "Upload Photos");
      return;
    }

    const q = query.trim().toLowerCase();
    const items = photos
      .filter((p) => !q || (p.groupName || "").toLowerCase().includes(q))
      .sort((a, b) => {
        const ta = a.created_at ? Date.parse(a.created_at) : 0;
        const tb = b.created_at ? Date.parse(b.created_at) : 0;
        return sort === "oldest" ? ta - tb : tb - ta;
      });

    if (!items.length) {
      renderEmpty("No matching photos", "Try searching a different event name.");
      return;
    }

    list.innerHTML = "";
    if (view === "list") {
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
        dt.textContent = formatDate(p.created_at) || "Uploaded photo";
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
      const link = document.createElement("a");
      link.href = p.url;
      link.target = "_blank";
      link.rel = "noopener";
      const img = document.createElement("img");
      img.src = p.url;
      img.loading = "lazy";
      img.alt = p.groupName + " photo";
      link.append(img);

      const overlay = document.createElement("div");
      overlay.className = "photo-overlay";
      const pill = document.createElement("a");
      pill.className = "photo-group-pill";
      pill.href = "#/group/" + p.group_id;
      pill.textContent = p.groupName;
      overlay.append(pill);

      const favBtn = createFavButton(favSet.has(p.id), async (btn) => {
        const wasFav = favSet.has(p.id);
        btn.disabled = true;
        const { error: fErr } = wasFav
          ? await removeFavorite(user.id, p.id)
          : await addFavorite(user.id, p.id);
        btn.disabled = false;
        if (fErr) { say(msg, fErr.message); return; }
        if (wasFav) favSet.delete(p.id);
        else favSet.add(p.id);
        setFavButtonState(btn, !wasFav);
      });

      tile.append(link, favBtn, overlay);
      wrap.append(tile);
    });
    list.append(wrap);
  }

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    render();
  });
  sortSelect.addEventListener("change", () => {
    sort = sortSelect.value;
    render();
  });
  document.querySelectorAll(".view-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      view = btn.dataset.view;
      document.querySelectorAll(".view-toggle button").forEach((b) =>
        b.classList.toggle("active", b === btn)
      );
      render();
    });
  });

  const [{ data: rawPhotos, error }, favRes] = await Promise.all([
    listMyPhotos(user.id, 100),
    getFavoriteIds(user.id),
  ]);
  if (!isAlive()) return;
  if (favRes && !favRes.error && favRes.data) {
    favSet = new Set(favRes.data.map((r) => r.photo_id));
  }
  if (error) {
    list.innerHTML = "";
    say(msg, error.message);
    return;
  }

  if (!rawPhotos || !rawPhotos.length) {
    subtitle.textContent = "0 photos uploaded by you.";
    render();
    return;
  }

  const { data: urls, error: uErr } = await createSignedUrls(
    rawPhotos.map((p) => p.file_path),
    3600
  );
  if (!isAlive()) return;
  if (uErr) {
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

  subtitle.textContent = photos.length === 1
    ? "1 photo uploaded by you."
    : `${photos.length} photos uploaded by you.`;
  render();
}
