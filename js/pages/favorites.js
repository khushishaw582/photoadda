import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { listFavoritePhotos, removeFavorite, createSignedUrls } from "../services/storage.js";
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

export function favoritesPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>Favorites</h2>
          <p>Photos you've saved to revisit anytime.</p>
        </div>
        <div class="dash-top-actions" style="justify-content:flex-end">
          <a href="#/profile" class="home-avatar" id="fav-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <p class="error" id="fav-msg" style="margin-top:-8px"></p>
      <div id="fav-content" class="dash-section-card">
        <p class="muted">Loading favorites...</p>
      </div>
    </div>`;
}

export async function renderFavoritesInto(container, msgEl) {
  const user = state.currentUser;
  const isAlive = () => document.body.contains(container);

  function renderSetupCard() {
    container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "empty-state";
    box.innerHTML = `
      <div class="empty-state-icon">${iconSvg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />')}</div>
      <h4>Favorites isn't enabled in Supabase yet</h4>
      <p>Run the Favorites SQL setup in Supabase SQL Editor to save favorite photos privately per account. No fake local favorites are shown.</p>
      <a href="#/feed" class="home-btn home-btn-secondary">Back to Dashboard</a>`;
    container.append(box);
  }

  function renderList(items) {
    container.innerHTML = "";
    if (!items.length) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.innerHTML = `
        <div class="empty-state-icon">${iconSvg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />')}</div>
        <h4>No favorite photos yet</h4>
        <p>Tap the heart icon on any photo to save it here.</p>
        <a href="#/feed" class="home-btn home-btn-primary">Browse Photos</a>`;
      container.append(box);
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
      link.setAttribute("aria-label", "Open favorite photo from " + p.groupName);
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

      const actions = document.createElement("div");
      actions.style.display = "inline-flex";
      actions.style.gap = "6px";

      const openBtn = document.createElement("a");
      openBtn.className = "photo-open-btn";
      openBtn.href = p.url;
      openBtn.target = "_blank";
      openBtn.rel = "noopener";
      openBtn.title = "Open photo";
      openBtn.setAttribute("aria-label", "Open photo");
      openBtn.innerHTML = iconSvg('<path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />');

      const dlBtn = document.createElement("a");
      dlBtn.className = "photo-open-btn";
      dlBtn.href = p.url;
      dlBtn.setAttribute("download", `${p.groupName || "photo"}-${p.id}.jpg`);
      dlBtn.title = "Download photo";
      dlBtn.setAttribute("aria-label", "Download photo");
      dlBtn.innerHTML = iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />');

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "photo-open-btn";
      rmBtn.style.border = "none";
      rmBtn.style.cursor = "pointer";
      rmBtn.title = "Remove from favorites";
      rmBtn.setAttribute("aria-label", "Remove from favorites");
      rmBtn.innerHTML = iconSvg('<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />');
      rmBtn.addEventListener("click", async () => {
        const { error } = await removeFavorite(user.id, p.id);
        if (error) { say(msgEl, error.message); return; }
        say(msgEl, "Removed from Favorites.", true);
        load();
      });

      actions.append(openBtn, dlBtn, rmBtn);
      overlay.append(pill, actions);
      tile.append(link, overlay);
      wrap.append(tile);
    });
    container.append(wrap);
  }

  async function load() {
    container.innerHTML = '<p class="muted">Loading favorites...</p>';
    const { data, error } = await listFavoritePhotos(user.id);
    if (!isAlive()) return;
    if (error) {
      if (error.code === "42P01" || /favorites/i.test(error.message || "")) {
        renderSetupCard();
      } else {
        say(msgEl, error.message);
        container.innerHTML = "";
      }
      return;
    }

    const rows = (data || []).map((r) => r.photos).filter((p) => p && !p.deleted_at);
    if (!rows.length) {
      renderList([]);
      return;
    }

    const { data: urls, error: uErr } = await createSignedUrls(
      rows.map((p) => p.file_path),
      3600
    );
    if (!isAlive()) return;
    if (uErr) { say(msgEl, uErr.message); return; }

    const items = rows
      .map((p, i) => ({
        ...p,
        groupName: p.groups ? p.groups.name : "Event",
        url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
      }))
      .filter((p) => p.url);

    renderList(items);
  }

  load();
}

export async function setupFavorites() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("fav-avatar");
  const msg = document.getElementById("fav-msg");
  const content = document.getElementById("fav-content");

  const isAlive = () => document.body.contains(content);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  renderFavoritesInto(content, msg);
}
