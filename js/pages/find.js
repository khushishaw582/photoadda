import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { listMyGroups, getProfilesByIds } from "../services/groups.js";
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

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function findPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>Find My Photos</h2>
          <p id="fp-subtitle">Search and filter across your events, people, and dates.</p>
        </div>
        <div class="dash-top-actions">
          <div class="home-search dash-search">
            ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
            <input id="fp-search" type="search" placeholder="Search event or uploader name..." aria-label="Search event or uploader name" />
          </div>
          <a href="#/profile" class="home-avatar" id="fp-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <section class="dash-section-card find-filters" aria-label="Search filters">
        <div class="find-filter-grid">
          <label>Event
            <select id="fp-event">
              <option value="all">All Events</option>
            </select>
          </label>
          <label>Uploaded by
            <select id="fp-uploader">
              <option value="all">Anyone</option>
            </select>
          </label>
          <label>Date range
            <select id="fp-date">
              <option value="all">All time</option>
              <option value="1">Today</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </label>
          <label>Sort
            <select id="fp-sort">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>
        <div class="find-filter-foot">
          <span class="muted" id="fp-count">Loading photos...</span>
          <button type="button" class="dash-view-all" id="fp-reset">Clear filters</button>
        </div>
      </section>

      <p class="error" id="fp-msg" style="margin-top:-8px"></p>
      <div id="fp-list">
        <div class="masonry" aria-busy="true">
          <div class="skeleton skeleton-tall"></div>
          <div class="skeleton skeleton-short"></div>
          <div class="skeleton skeleton-short"></div>
          <div class="skeleton skeleton-tall"></div>
        </div>
      </div>

      <p class="muted" style="font-size:12px">AI face matching ("Find photos with my face") is planned for a future phase and is not active yet.</p>
    </div>`;
}

export async function setupFind() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("fp-avatar");
  const searchInput = document.getElementById("fp-search");
  const eventSelect = document.getElementById("fp-event");
  const uploaderSelect = document.getElementById("fp-uploader");
  const dateSelect = document.getElementById("fp-date");
  const sortSelect = document.getElementById("fp-sort");
  const resetBtn = document.getElementById("fp-reset");
  const countEl = document.getElementById("fp-count");
  const msg = document.getElementById("fp-msg");
  const list = document.getElementById("fp-list");

  let photos = [];
  let profileNames = new Map();
  let favSet = new Set();

  const isAlive = () => document.body.contains(list);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  function render() {
    const q = searchInput.value.trim().toLowerCase();
    const gId = eventSelect.value;
    const upId = uploaderSelect.value;
    const days = dateSelect.value;
    const sort = sortSelect.value;
    const cutoff = days === "all" ? 0 : Date.now() - Number(days) * 86400000;

    const filtered = photos
      .filter((p) => {
        if (gId !== "all" && String(p.group_id) !== gId) return false;
        if (upId !== "all" && p.uploader_id !== upId) return false;
        if (cutoff) {
          const ts = p.created_at ? Date.parse(p.created_at) : 0;
          if (!ts || ts < cutoff) return false;
        }
        if (q) {
          const gName = (p.groupName || "").toLowerCase();
          const uName = (p.uploaderName || "").toLowerCase();
          if (!gName.includes(q) && !uName.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = a.created_at ? Date.parse(a.created_at) : 0;
        const tb = b.created_at ? Date.parse(b.created_at) : 0;
        return sort === "oldest" ? ta - tb : tb - ta;
      });

    countEl.textContent = filtered.length === 1
      ? "1 matching photo"
      : `${filtered.length} matching photos`;

    list.innerHTML = "";
    if (!filtered.length) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.innerHTML = `
        <div class="empty-state-icon">${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}</div>
        <h4>No photos found</h4>
        <p>${photos.length ? "Try broadening your search or clearing filters." : "Upload photos to an event to search them here."}</p>`;
      list.append(box);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "masonry";
    filtered.forEach((p) => {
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
      pill.textContent = p.uploaderName ? `${p.groupName} · ${p.uploaderName}` : p.groupName;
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

  [searchInput].forEach((el) => el.addEventListener("input", render));
  [eventSelect, uploaderSelect, dateSelect, sortSelect].forEach((el) => el.addEventListener("change", render));
  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    eventSelect.value = "all";
    uploaderSelect.value = "all";
    dateSelect.value = "all";
    sortSelect.value = "newest";
    render();
  });

  const [groupsRes, photosRes, favRes] = await Promise.all([
    listMyGroups(user.id),
    listRecentPhotos(100),
    getFavoriteIds(user.id),
  ]);
  if (!isAlive()) return;
  if (favRes && !favRes.error && favRes.data) {
    favSet = new Set(favRes.data.map((r) => r.photo_id));
  }

  if (groupsRes.data) {
    groupsRes.data.map((m) => m.groups).filter(Boolean).forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      eventSelect.append(opt);
    });
  }

  if (photosRes.error) {
    say(msg, photosRes.error.message);
    list.innerHTML = "";
    countEl.textContent = "Unavailable";
    return;
  }

  const rawPhotos = photosRes.data || [];
  const uploaderIds = Array.from(new Set(rawPhotos.map((p) => p.uploader_id).filter(Boolean)));
  if (uploaderIds.length) {
    const { data: profs } = await getProfilesByIds(uploaderIds);
    if (!isAlive()) return;
    if (profs) {
      profs.forEach((pr) => {
        if (pr.name) profileNames.set(pr.id, pr.name);
      });
    }
    uploaderIds.forEach((uid) => {
      const opt = document.createElement("option");
      opt.value = uid;
      opt.textContent = uid === user.id ? `${profileNames.get(uid) || "You"} (You)` : (profileNames.get(uid) || "Member");
      uploaderSelect.append(opt);
    });
  }

  if (!rawPhotos.length) {
    render();
    return;
  }

  const { data: urls, error: uErr } = await createSignedUrls(
    rawPhotos.map((p) => p.file_path),
    3600
  );
  if (!isAlive()) return;
  if (uErr) {
    say(msg, uErr.message);
    list.innerHTML = "";
    return;
  }

  photos = rawPhotos
    .map((p, i) => ({
      ...p,
      groupName: p.groups ? p.groups.name : "Event",
      uploaderName: profileNames.get(p.uploader_id) || "",
      url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
    }))
    .filter((p) => p.url);

  render();
}
