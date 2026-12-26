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

function getGreetingPrefix(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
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
            <input id="home-search" type="search" placeholder="Find photos, events or people..." aria-label="Find photos, events or people" />
          </div>
          <div class="dash-bell-wrap" id="dash-bell-wrap">
            <button type="button" class="dash-bell-btn" id="dash-bell-btn" aria-label="Notifications" aria-expanded="false" aria-controls="dash-notif-popover">
              ${iconSvg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />')}
            </button>
            <div class="dash-notif-popover" id="dash-notif-popover" role="region" aria-label="Notifications" hidden>
              <h4>Notifications</h4>
              <p class="muted">No notifications yet. Activity alerts for events and uploads aren't enabled yet.</p>
            </div>
          </div>
          <a href="#/profile" class="home-avatar" id="home-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <!-- Stats Row + Create Event -->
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
        <a href="#/create-event" class="dash-create-btn" style="text-decoration:none">
          ${iconSvg('<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />')}
          <span>Create Event</span>
        </a>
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
          <button type="button" class="dash-view-all" id="dash-photos-toggle" hidden>View All →</button>
        </div>
        <div id="dash-recent-photos">${renderSkeletonStrip()}</div>
      </section>
    </div>`;
}

export async function setupFeed() {
  const user = state.currentUser;
  const greetingEl = document.getElementById("dash-greeting-text");
  const avatarEl = document.getElementById("home-avatar");
  const searchInput = document.getElementById("home-search");
  const bellWrap = document.getElementById("dash-bell-wrap");
  const bellBtn = document.getElementById("dash-bell-btn");
  const notifPopover = document.getElementById("dash-notif-popover");
  const statEvents = document.getElementById("dash-stat-events");
  const statPhotos = document.getElementById("dash-stat-photos");
  const statMemories = document.getElementById("dash-stat-memories");
  const recentGroupsEl = document.getElementById("recent-groups");
  const recentPhotosEl = document.getElementById("dash-recent-photos");
  const toggleBtn = document.getElementById("dash-photos-toggle");
  const msg = document.getElementById("f-msg");

  let photos = [];
  let groups = [];
  let favSet = new Set();
  let uploaderNames = new Map();
  let showAllPhotos = false;
  let query = "";

  const isAlive = () => document.body.contains(recentPhotosEl);

  let displayName = firstName("", user.email);
  const updateGreeting = () => {
    if (!isAlive()) return;
    greetingEl.textContent = `${getGreetingPrefix()}, ${displayName}!`;
  };

  // Personalized greeting + real avatar (cached)
  updateGreeting();
  const greetingTimer = setInterval(updateGreeting, 60 * 1000);
  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    displayName = firstName(prof.name, user.email);
    updateGreeting();
    renderAvatar(
      avatarEl,
      prof.avatarUrl,
      getInitials(prof.name, user.email),
      prof.name || "Profile photo"
    );
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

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

  function updateStats() {
    statEvents.textContent = String(groups.length);
    statPhotos.textContent = String(photos.length);
    const mine = photos.filter((p) => p.uploader_id === user.id).length;
    statMemories.textContent = String(mine);
  }

  function renderRecentEvents() {
    const q = query.trim().toLowerCase();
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

    const addCard = document.createElement("a");
    addCard.href = "#/create-event";
    addCard.className = "dash-event-add";
    addCard.style.textDecoration = "none";
    addCard.innerHTML = `${iconSvg('<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />')}<span>Create Event</span>`;
    grid.append(addCard);

    recentGroupsEl.append(grid);
  }

  function renderRecentPhotos() {
    recentPhotosEl.innerHTML = "";
    const q = query.trim().toLowerCase();
    const filtered = q
      ? photos.filter((p) => {
          const eventMatch = (p.groupName || "").toLowerCase().includes(q);
          const uploader = (uploaderNames.get(p.uploader_id) || "").toLowerCase();
          return eventMatch || uploader.includes(q);
        })
      : photos;

    if (!filtered.length) {
      const box = document.createElement("div");
      box.className = "empty-state";
      const ic = document.createElement("div");
      ic.className = "empty-state-icon";
      ic.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
      const h = document.createElement("h4");
      h.textContent = q ? "No matching photos" : "No photos yet";
      const p = document.createElement("p");
      p.textContent = q
        ? "Try another event or uploader name."
        : "Open an event to add photos and see your recent memories here.";
      box.append(ic, h, p);
      if (q) {
        const clr = document.createElement("button");
        clr.type = "button";
        clr.className = "home-btn home-btn-secondary";
        clr.textContent = "Clear search";
        clr.addEventListener("click", () => {
          query = "";
          searchInput.value = "";
          renderRecentEvents();
          renderRecentPhotos();
        });
        box.append(clr);
      } else {
        const cta = document.createElement("a");
        cta.className = "home-btn home-btn-primary";
        cta.href = groups.length ? "#/groups" : "#/create-event";
        cta.textContent = groups.length ? "Open Events" : "Create Event";
        box.append(cta);
      }
      recentPhotosEl.append(box);
      toggleBtn.hidden = true;
      return;
    }

    const sorted = filtered.slice().sort((a, b) => {
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return tb - ta;
    });

    if (sorted.length > 6) {
      toggleBtn.hidden = false;
      toggleBtn.textContent = showAllPhotos ? "Show Less" : "View All →";
    } else {
      toggleBtn.hidden = true;
    }

    if (!showAllPhotos) {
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
        more.addEventListener("click", () => {
          showAllPhotos = true;
          renderRecentPhotos();
        });
        strip.append(more);
      }

      recentPhotosEl.append(strip);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "masonry";
    sorted.forEach((p) => {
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
    recentPhotosEl.append(wrap);
  }

  function closeNotifications() {
    notifPopover.hidden = true;
    bellBtn.setAttribute("aria-expanded", "false");
  }

  bellBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = notifPopover.hidden;
    notifPopover.hidden = !open;
    bellBtn.setAttribute("aria-expanded", String(open));
  });

  const onDocClick = (e) => {
    if (!bellWrap.contains(e.target)) closeNotifications();
  };
  const onEsc = (e) => {
    if (e.key === "Escape") closeNotifications();
  };
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onEsc);
  window.addEventListener(
    "hashchange",
    () => {
      clearInterval(greetingTimer);
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onEsc);
    },
    { once: true }
  );

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    renderRecentEvents();
    renderRecentPhotos();
  });

  toggleBtn.addEventListener("click", () => {
    showAllPhotos = !showAllPhotos;
    renderRecentPhotos();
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

  if (photosRes.error) {
    updateStats();
    renderRecentEvents();
    recentPhotosEl.innerHTML = "";
    say(msg, photosRes.error.message);
    return;
  }

  const rawPhotos = photosRes.data || [];
  if (!rawPhotos.length) {
    updateStats();
    renderRecentEvents();
    renderRecentPhotos();
    return;
  }

  const uploaderIds = Array.from(new Set(rawPhotos.map((p) => p.uploader_id).filter(Boolean)));
  const [urlRes, profRes] = await Promise.all([
    createSignedUrls(rawPhotos.map((p) => p.file_path), 3600),
    uploaderIds.length ? getProfilesByIds(uploaderIds) : Promise.resolve({ data: [] }),
  ]);

  if (!isAlive()) return;

  if (profRes && profRes.data) {
    profRes.data.forEach((pr) => {
      if (pr.name) uploaderNames.set(pr.id, pr.name);
    });
  }

  if (urlRes.error) {
    updateStats();
    renderRecentEvents();
    recentPhotosEl.innerHTML = "";
    say(msg, urlRes.error.message);
    return;
  }

  const urls = urlRes.data || [];
  photos = rawPhotos
    .map((p, i) => ({
      ...p,
      groupName: p.groups ? p.groups.name : "Event",
      url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
    }))
    .filter((p) => p.url);

  updateStats();
  renderRecentEvents();
  renderRecentPhotos();
}
