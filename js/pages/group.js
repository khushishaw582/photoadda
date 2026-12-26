import { state } from "../state.js";
import { getMyProfileCached, getAvatarSignedUrls } from "../services/auth.js";
import { getGroup, listGroupMembers, getProfilesByIds, deleteGroup } from "../services/groups.js";
import {
  listGroupPhotos,
  listAllGroupPhotoPaths,
  createSignedUrls,
  uploadPhoto,
  insertPhotoRecord,
  removePhoto,
  softDeletePhoto,
  getFavoriteIds,
  addFavorite,
  removeFavorite,
} from "../services/storage.js";
import { say, renderAvatar, createFavButton, setFavButtonState } from "../utils/dom.js";
import { compress } from "../utils/image.js";
import { buildInviteLink } from "../utils/invite.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, fallback = "M") {
  const src = (name || fallback || "M").trim();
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

export function groupPage() {
  return `
    <div class="gd-page">
      <div class="gd-topbar">
        <nav class="gd-breadcrumb" aria-label="Breadcrumb">
          <a href="#/groups">← Events</a>
          <span class="gd-breadcrumb-sep" aria-hidden="true">/</span>
          <span class="gd-breadcrumb-cur" id="gd-crumb">Loading...</span>
        </nav>
        <a href="#/profile" class="home-avatar" id="gd-avatar" aria-label="Profile">?</a>
      </div>

      <section class="gd-banner" id="gd-banner">
        <div class="gd-banner-media" id="gd-banner-media" hidden>
          <img class="gd-banner-img" id="gd-banner-img" alt="" />
          <div class="gd-banner-scrim"></div>
        </div>
        <div class="gd-banner-content">
          <div class="gd-banner-text">
            <h2 id="g-title">Loading...</h2>
            <div class="gd-banner-meta" id="gd-meta">
              ${iconSvg('<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />')}
              <span>Private</span>
            </div>
          </div>
          <div class="gd-banner-right">
            <div class="gd-avatar-stack" id="gd-avatar-stack" aria-label="Members"></div>
            <button type="button" class="home-btn gd-invite-btn" id="gd-invite-btn" hidden>
              ${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" />')}
              <span>Invite</span>
            </button>
            <div class="group-menu-wrap" id="gd-menu-wrap" hidden>
              <button type="button" class="gd-more-btn" id="gd-more-btn" aria-label="More options" aria-haspopup="menu">
                ${iconSvg('<circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />')}
              </button>
              <div class="group-menu" id="gd-menu" role="menu" hidden></div>
            </div>
          </div>
        </div>
      </section>

      <div class="gd-tabs-bar">
        <div class="gd-tabs" role="tablist" aria-label="Event sections" id="gd-tabs">
          <button type="button" class="groups-tab active" data-tab="photos" role="tab" aria-selected="true">Photos</button>
          <button type="button" class="groups-tab" data-tab="members" role="tab" aria-selected="false">Members</button>
          <button type="button" class="groups-tab" data-tab="about" role="tab" aria-selected="false">About</button>
        </div>
        <label class="home-btn home-btn-primary gd-add-btn" id="gd-add-label">
          ${iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />')}
          <span>Add Photos</span>
          <input type="file" id="file-input" accept="image/*" multiple hidden />
        </label>
      </div>

      <p class="error" id="g-msg" style="margin-top:-8px"></p>
      <div id="gd-content"></div>
    </div>

    <!-- Invite / QR Modal -->
    <div class="modal-backdrop" id="gd-qr-modal" role="dialog" aria-modal="true" aria-labelledby="gd-qr-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="gd-qr-title">Invite via QR</h3>
          <button type="button" class="modal-close" data-close="gd-qr-modal" aria-label="Close">×</button>
        </div>
        <div class="qr-modal-body" id="gd-qr-body"></div>
      </div>
    </div>

    <!-- Photo Viewer Lightbox -->
    <div class="modal-backdrop" id="gd-lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden>
      <div class="lightbox-card">
        <div class="lightbox-media">
          <img id="lb-img" alt="Event photo preview" />
        </div>
        <div class="lightbox-footer">
          <div class="lightbox-meta">
            <strong id="lb-uploader">Event photo</strong>
            <span id="lb-date"></span>
          </div>
          <div class="lightbox-actions">
            <a class="home-btn home-btn-secondary" id="lb-open" target="_blank" rel="noopener">Open</a>
            <a class="home-btn home-btn-secondary" id="lb-download" download>Download</a>
            <button type="button" class="home-btn home-btn-secondary" id="lb-fav">Favorite</button>
            <button type="button" class="home-btn home-btn-danger" id="lb-delete" hidden>Remove</button>
            <button type="button" class="home-btn home-btn-secondary" data-close="gd-lightbox">Close</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Event Confirmation Modal -->
    <div class="modal-backdrop" id="gd-delete-modal" role="dialog" aria-modal="true" aria-labelledby="gd-delete-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="gd-delete-title">Delete Event?</h3>
          <button type="button" class="modal-close" data-close="gd-delete-modal" aria-label="Close">×</button>
        </div>
        <p class="muted" id="gd-delete-text">This will permanently delete this event, remove all members, and delete its photo records. This cannot be undone.</p>
        <p class="error" id="gd-delete-msg"></p>
        <div class="modal-actions">
          <button type="button" class="home-btn home-btn-secondary" data-close="gd-delete-modal">Cancel</button>
          <button type="button" class="home-btn home-btn-danger" id="gd-delete-confirm">Delete Event</button>
        </div>
      </div>
    </div>`;
}

export async function setupGroup(groupId) {
  const crumb = document.getElementById("gd-crumb");
  const title = document.getElementById("g-title");
  const banner = document.getElementById("gd-banner");
  const bannerMedia = document.getElementById("gd-banner-media");
  const bannerImg = document.getElementById("gd-banner-img");
  const metaEl = document.getElementById("gd-meta");
  const avatarStack = document.getElementById("gd-avatar-stack");
  const topAvatar = document.getElementById("gd-avatar");
  const inviteBtn = document.getElementById("gd-invite-btn");
  const menuWrap = document.getElementById("gd-menu-wrap");
  const moreBtn = document.getElementById("gd-more-btn");
  const menuEl = document.getElementById("gd-menu");
  const tabsEl = document.getElementById("gd-tabs");
  const addLabel = document.getElementById("gd-add-label");
  const input = document.getElementById("file-input");
  const msg = document.getElementById("g-msg");
  const content = document.getElementById("gd-content");

  const qrModal = document.getElementById("gd-qr-modal");
  const qrTitle = document.getElementById("gd-qr-title");
  const qrBody = document.getElementById("gd-qr-body");

  const lightbox = document.getElementById("gd-lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbUploader = document.getElementById("lb-uploader");
  const lbDate = document.getElementById("lb-date");
  const lbOpen = document.getElementById("lb-open");
  const lbDownload = document.getElementById("lb-download");
  const lbFav = document.getElementById("lb-fav");
  const lbDelete = document.getElementById("lb-delete");

  const delModal = document.getElementById("gd-delete-modal");
  const delText = document.getElementById("gd-delete-text");
  const delMsg = document.getElementById("gd-delete-msg");
  const delConfirm = document.getElementById("gd-delete-confirm");

  if (!groupId) { location.hash = "#/groups"; return; }

  let group = null;
  let photos = [];        // { id, file_path, uploader_id, taken_at, created_at, url }
  let members = [];       // unique [{ user_id, role, name }]
  let profileMap = new Map(); // user_id -> name
  let avatarUrlMap = new Map(); // user_id -> signed avatar URL
  let favSet = new Set();       // favorited photo IDs
  let myRole = "";
  let activeTab = "photos";
  let photoFilter = "all"; // "all" | "mine"
  let photoSort = "newest"; // "newest" | "oldest"
  let photoView = "grid";  // "grid" | "list"
  let activePhoto = null;
  let isUploading = false;

  const isAlive = () => document.body.contains(content);
  const isAdmin = () => String(myRole).toLowerCase() === "admin";

  // Top user avatar (real signed photo if set, else initials)
  renderAvatar(topAvatar, null, getInitials("", state.currentUser.email), "Profile photo");
  getMyProfileCached(state.currentUser.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(
      topAvatar,
      prof.avatarUrl,
      getInitials(prof.name, state.currentUser.email),
      prof.name || "Profile photo"
    );
    topAvatar.title = prof.name || state.currentUser.email;
  }).catch(() => {});

  function closeModal(m) { m.hidden = true; }
  function closeMenu() { menuEl.hidden = true; }

  function renderBannerMeta() {
    metaEl.innerHTML = "";
    const lock = document.createElement("span");
    lock.style.display = "inline-flex";
    lock.innerHTML = iconSvg('<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />');
    const parts = ["Private"];
    if (members.length) parts.push(members.length === 1 ? "1 member" : `${members.length} members`);
    parts.push(photos.length === 1 ? "1 photo" : `${photos.length} photos`);
    const txt = document.createElement("span");
    txt.textContent = parts.join(" · ");
    metaEl.append(lock, txt);

    // Cover banner photo (newest signed photo)
    const cover = photos[0] && photos[0].url;
    if (cover) {
      bannerImg.src = cover;
      bannerImg.alt = group.name + " cover";
      bannerMedia.hidden = false;
      banner.classList.add("has-cover");
    } else {
      bannerMedia.hidden = true;
      banner.classList.remove("has-cover");
    }

    // Member avatar stack (max 4 + overflow count)
    avatarStack.innerHTML = "";
    members.slice(0, 4).forEach((m) => {
      const s = document.createElement("span");
      s.className = "gd-stack-avatar";
      const label = m.name || (m.user_id === state.currentUser.id ? "You" : "Member");
      renderAvatar(
        s,
        avatarUrlMap.get(m.user_id) || null,
        getInitials(m.name, m.user_id === state.currentUser.id ? state.currentUser.email : "M"),
        label
      );
      s.title = label;
      avatarStack.append(s);
    });
    if (members.length > 4) {
      const more = document.createElement("span");
      more.className = "gd-stack-avatar gd-stack-more";
      more.textContent = `+${members.length - 4}`;
      avatarStack.append(more);
    }
  }

  function openInviteModal() {
    closeMenu();
    if (!group || !group.invite_code) {
      say(msg, "Invite code unavailable for this event.");
      return;
    }
    if (typeof window.qrcode === "undefined") {
      say(msg, "QR library did not load. Check internet.");
      return;
    }
    const link = buildInviteLink(group.invite_code);
    const qr = window.qrcode(0, "M");
    qr.addData(link);
    qr.make();

    qrTitle.textContent = "Invite to " + group.name;
    qrBody.innerHTML = "";

    const img = document.createElement("img");
    img.src = qr.createDataURL(6, 4);
    img.alt = "QR code to join " + group.name;

    const pill = document.createElement("span");
    pill.className = "qr-code-pill";
    pill.textContent = "Code: " + group.invite_code;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "home-btn home-btn-primary";
    copyBtn.textContent = "Copy invite link";
    let timer;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(link);
        copyBtn.textContent = "Copied!";
      } catch {
        copyBtn.textContent = "Copy failed";
      }
      clearTimeout(timer);
      timer = setTimeout(() => (copyBtn.textContent = "Copy invite link"), 2000);
    });

    const cap = document.createElement("p");
    cap.className = "muted";
    cap.textContent = "Share this link or QR code with friends to join.";

    qrBody.append(img, pill, cap, copyBtn);
    qrModal.hidden = false;
  }

  function openLightbox(photo) {
    activePhoto = photo;
    lbImg.src = photo.url;
    const uploaderName = profileMap.get(photo.uploader_id) ||
      (photo.uploader_id === state.currentUser.id ? "You" : "Event member");
    lbUploader.textContent = uploaderName;
    lbDate.textContent = formatDate(photo.taken_at || photo.created_at) || "";
    lbOpen.href = photo.url;
    lbDownload.href = photo.url;
    lbDownload.setAttribute("download", `${(group && group.name) || "photo"}-${photo.id}.jpg`);
    lbFav.textContent = favSet.has(photo.id) ? "Favorited" : "Favorite";
    lbFav.disabled = false;
    // Matches RLS "photos update own": only uploader can move photo to Trash
    const canDelete = photo.uploader_id === state.currentUser.id;
    lbDelete.hidden = !canDelete;
    lbDelete.disabled = false;
    lbDelete.textContent = "Remove";
    lightbox.hidden = false;
  }

  function renderMenu() {
    menuEl.innerHTML = "";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.setAttribute("role", "menuitem");
    copyBtn.textContent = "Copy Invite Link";
    copyBtn.addEventListener("click", async () => {
      closeMenu();
      if (!group.invite_code) { say(msg, "Invite code unavailable."); return; }
      try {
        await navigator.clipboard.writeText(buildInviteLink(group.invite_code));
        say(msg, "Invite link copied.", true);
      } catch {
        say(msg, "Could not copy invite link.");
      }
    });

    const qrBtn = document.createElement("button");
    qrBtn.type = "button";
    qrBtn.setAttribute("role", "menuitem");
    qrBtn.textContent = "Show QR Code";
    qrBtn.addEventListener("click", openInviteModal);

    const membersBtn = document.createElement("button");
    membersBtn.type = "button";
    membersBtn.setAttribute("role", "menuitem");
    membersBtn.textContent = "View Members";
    membersBtn.addEventListener("click", () => {
      closeMenu();
      setActiveTab("members");
    });

    menuEl.append(copyBtn, qrBtn, membersBtn);

    if (isAdmin()) {
      const settingsBtn = document.createElement("button");
      settingsBtn.type = "button";
      settingsBtn.setAttribute("role", "menuitem");
      settingsBtn.textContent = "Event Settings";
      settingsBtn.addEventListener("click", () => {
        closeMenu();
        setActiveTab("settings");
      });
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "danger";
      delBtn.setAttribute("role", "menuitem");
      delBtn.textContent = "Delete Event";
      delBtn.addEventListener("click", openDeleteModal);
      menuEl.append(settingsBtn, delBtn);
    }
  }

  function openDeleteModal() {
    closeMenu();
    if (!group || !isAdmin()) return;
    say(delMsg, "");
    delText.textContent = `Permanently delete "${group.name}"? All members and photo records in this event will be removed. This cannot be undone.`;
    delConfirm.disabled = false;
    delConfirm.textContent = "Delete Event";
    delModal.hidden = false;
  }

  function ensureAdminTab() {
    const existing = tabsEl.querySelector('[data-tab="settings"]');
    if (isAdmin() && !existing) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "groups-tab";
      btn.dataset.tab = "settings";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", "false");
      btn.textContent = "Settings";
      btn.addEventListener("click", () => setActiveTab("settings"));
      tabsEl.append(btn);
    } else if (!isAdmin() && existing) {
      existing.remove();
      if (activeTab === "settings") activeTab = "photos";
    }
  }

  function setActiveTab(tab) {
    if (tab === "settings" && !isAdmin()) return;
    activeTab = tab;
    tabsEl.querySelectorAll(".groups-tab").forEach((b) => {
      const active = b.dataset.tab === activeTab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderTabContent();
  }

  function renderPhotosTab() {
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "16px";

    if (!photos.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const ic = document.createElement("div");
      ic.className = "empty-state-icon";
      ic.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
      const h = document.createElement("h4");
      h.textContent = "No photos yet";
      const p = document.createElement("p");
      p.textContent = "Add the first photo to start building this event's album.";
      const cta = document.createElement("button");
      cta.type = "button";
      cta.className = "home-btn home-btn-primary";
      cta.textContent = "Add Photos";
      cta.addEventListener("click", () => input.click());
      empty.append(ic, h, p, cta);
      wrap.append(empty);
      content.innerHTML = "";
      content.append(wrap);
      return;
    }

    // Toolbar
    const bar = document.createElement("div");
    bar.className = "gd-toolbar";

    const filterSel = document.createElement("select");
    filterSel.className = "gallery-sort";
    filterSel.setAttribute("aria-label", "Filter photos");
    filterSel.innerHTML = '<option value="all">All Photos</option><option value="mine">My Uploads</option>';
    filterSel.value = photoFilter;
    filterSel.addEventListener("change", () => {
      photoFilter = filterSel.value;
      renderPhotosTab();
    });

    const rightControls = document.createElement("div");
    rightControls.className = "gallery-controls";

    const sortSel = document.createElement("select");
    sortSel.className = "gallery-sort";
    sortSel.setAttribute("aria-label", "Sort photos");
    sortSel.innerHTML = '<option value="newest">Sort: Newest</option><option value="oldest">Sort: Oldest</option>';
    sortSel.value = photoSort;
    sortSel.addEventListener("change", () => {
      photoSort = sortSel.value;
      renderPhotosTab();
    });

    const toggle = document.createElement("div");
    toggle.className = "view-toggle";
    const gBtn = document.createElement("button");
    gBtn.type = "button";
    gBtn.className = photoView === "grid" ? "active" : "";
    gBtn.setAttribute("aria-label", "Grid view");
    gBtn.innerHTML = iconSvg('<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />');
    gBtn.addEventListener("click", () => { photoView = "grid"; renderPhotosTab(); });

    const lBtn = document.createElement("button");
    lBtn.type = "button";
    lBtn.className = photoView === "list" ? "active" : "";
    lBtn.setAttribute("aria-label", "List view");
    lBtn.innerHTML = iconSvg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />');
    lBtn.addEventListener("click", () => { photoView = "list"; renderPhotosTab(); });

    toggle.append(gBtn, lBtn);
    rightControls.append(sortSel, toggle);
    bar.append(filterSel, rightControls);
    wrap.append(bar);

    let filtered = photos.filter((p) => photoFilter === "mine" ? p.uploader_id === state.currentUser.id : true);
    filtered = filtered.slice().sort((a, b) => {
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return photoSort === "oldest" ? ta - tb : tb - ta;
    });

    if (!filtered.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "You haven't uploaded any photos to this event yet.";
      wrap.append(p);
      content.innerHTML = "";
      content.append(wrap);
      return;
    }

    if (photoView === "list") {
      const list = document.createElement("div");
      list.className = "photo-list";
      filtered.forEach((p) => {
        const row = document.createElement("div");
        row.className = "photo-list-item";
        const img = document.createElement("img");
        img.className = "photo-list-thumb";
        img.src = p.url;
        img.loading = "lazy";
        img.alt = "Event photo";
        img.style.cursor = "pointer";
        img.addEventListener("click", () => openLightbox(p));

        const info = document.createElement("div");
        info.className = "photo-list-info";
        const up = document.createElement("span");
        up.className = "photo-list-group";
        up.textContent = profileMap.get(p.uploader_id) ||
          (p.uploader_id === state.currentUser.id ? "You" : "Event member");
        const dt = document.createElement("span");
        dt.className = "photo-list-date";
        dt.textContent = formatDate(p.taken_at || p.created_at) || "";
        info.append(up, dt);

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.className = "home-btn home-btn-secondary";
        viewBtn.textContent = "View";
        viewBtn.addEventListener("click", () => openLightbox(p));
        row.append(img, info, viewBtn);
        list.append(row);
      });
      wrap.append(list);
    } else {
      const masonry = document.createElement("div");
      masonry.className = "masonry";
      filtered.forEach((p) => {
        const tile = document.createElement("div");
        tile.className = "photo-tile";
        tile.style.cursor = "pointer";

        const img = document.createElement("img");
        img.src = p.url;
        img.loading = "lazy";
        img.alt = "Event photo";
        img.addEventListener("click", () => openLightbox(p));

        const overlay = document.createElement("div");
        overlay.className = "photo-overlay";
        const tag = document.createElement("span");
        tag.className = "photo-group-pill";
        tag.textContent = profileMap.get(p.uploader_id) ||
          (p.uploader_id === state.currentUser.id ? "You" : "Member");

        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "photo-open-btn";
        openBtn.style.border = "none";
        openBtn.style.cursor = "pointer";
        openBtn.setAttribute("aria-label", "View photo");
        openBtn.innerHTML = iconSvg('<path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />');
        openBtn.addEventListener("click", (e) => { e.stopPropagation(); openLightbox(p); });

        overlay.append(tag, openBtn);

        const favBtn = createFavButton(favSet.has(p.id), async (btn) => {
          const wasFav = favSet.has(p.id);
          btn.disabled = true;
          const { error: fErr } = wasFav
            ? await removeFavorite(state.currentUser.id, p.id)
            : await addFavorite(state.currentUser.id, p.id);
          btn.disabled = false;
          if (fErr) { say(msg, fErr.message); return; }
          if (wasFav) favSet.delete(p.id);
          else favSet.add(p.id);
          setFavButtonState(btn, !wasFav);
        });

        tile.append(img, favBtn, overlay);
        masonry.append(tile);
      });
      wrap.append(masonry);
    }

    content.innerHTML = "";
    content.append(wrap);
  }

  function renderMembersTab() {
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "12px";

    if (!members.length) {
      wrap.innerHTML = '<p class="muted">Member list unavailable.</p>';
      content.innerHTML = "";
      content.append(wrap);
      return;
    }

    const list = document.createElement("div");
    list.className = "gd-members-list";
    members.forEach((m) => {
      const row = document.createElement("div");
      row.className = "gd-member-row";

      const left = document.createElement("div");
      left.className = "gd-member-left";
      const av = document.createElement("div");
      av.className = "gd-member-avatar";
      const displayName = m.name || (m.user_id === state.currentUser.id ? state.currentUser.email : "Event member");
      renderAvatar(
        av,
        avatarUrlMap.get(m.user_id) || null,
        getInitials(m.name, m.user_id === state.currentUser.id ? state.currentUser.email : "M"),
        displayName
      );

      const info = document.createElement("div");
      info.className = "gd-member-info";
      const nameEl = document.createElement("span");
      nameEl.className = "gd-member-name";
      nameEl.textContent = m.user_id === state.currentUser.id ? `${displayName} (You)` : displayName;
      info.append(nameEl);
      left.append(av, info);

      const badge = document.createElement("span");
      badge.className = "group-role-badge";
      badge.textContent = m.role || "member";
      row.append(left, badge);
      list.append(row);
    });
    wrap.append(list);

    if (isAdmin()) {
      const note = document.createElement("p");
      note.className = "muted";
      note.textContent = "Role changes and member removal require confirming admin RPCs/RLS policies in supabase/schema.sql.";
      wrap.append(note);
    }

    content.innerHTML = "";
    content.append(wrap);
  }

  function renderAboutTab() {
    const card = document.createElement("div");
    card.className = "gd-panel-card";
    const h = document.createElement("h3");
    h.textContent = "About this event";

    const grid = document.createElement("div");
    grid.className = "gd-info-grid";

    const addItem = (label, value) => {
      const it = document.createElement("div");
      it.className = "gd-info-item";
      const l = document.createElement("span");
      l.className = "gd-info-label";
      l.textContent = label;
      const v = document.createElement("span");
      v.className = "gd-info-value";
      v.textContent = value;
      it.append(l, v);
      grid.append(it);
    };

    addItem("Event Name", group.name);
    addItem("Privacy", "Private (members only)");
    addItem("Members", members.length ? (members.length === 1 ? "1 member" : `${members.length} members`) : "—");
    addItem("Photos", photos.length === 1 ? "1 photo" : `${photos.length} photos`);

    const codeRow = document.createElement("div");
    codeRow.className = "gd-code-row";
    const pill = document.createElement("span");
    pill.className = "qr-code-pill";
    pill.textContent = "Code: " + group.invite_code;
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "home-btn home-btn-secondary";
    copyBtn.textContent = "Copy Invite Link";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildInviteLink(group.invite_code));
        say(msg, "Invite link copied.", true);
      } catch {
        say(msg, "Could not copy invite link.");
      }
    });
    codeRow.append(pill, copyBtn);

    card.append(h, grid, codeRow);
    content.innerHTML = "";
    content.append(card);
  }

  function renderSettingsTab() {
    if (!isAdmin()) return;
    const card = document.createElement("div");
    card.className = "gd-panel-card";
    const h = document.createElement("h3");
    h.textContent = "Event Settings (Admin)";

    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Photos remain private in Supabase Storage using 1-hour signed URLs scoped by event membership RLS.";

    const row = document.createElement("div");
    row.className = "gd-code-row";
    const pill = document.createElement("span");
    pill.className = "qr-code-pill";
    pill.textContent = "Invite Code: " + group.invite_code;
    const qrBtn = document.createElement("button");
    qrBtn.type = "button";
    qrBtn.className = "home-btn home-btn-primary";
    qrBtn.textContent = "Show QR Code";
    qrBtn.addEventListener("click", openInviteModal);
    row.append(pill, qrBtn);

    const note = document.createElement("p");
    note.className = "muted";
    note.textContent = "Renaming events and rotating invite codes are not enabled until the corresponding Supabase RPCs & RLS rules are added.";

    const dangerTitle = document.createElement("h4");
    dangerTitle.className = "ps-group-label";
    dangerTitle.style.marginLeft = "0";
    dangerTitle.textContent = "Danger Zone";

    const dangerRow = document.createElement("div");
    dangerRow.className = "gd-code-row";
    const dangerDesc = document.createElement("span");
    dangerDesc.className = "muted";
    dangerDesc.textContent = "Permanently delete this event and remove all members and photo records from it.";
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "home-btn home-btn-danger";
    delBtn.textContent = "Delete Event";
    delBtn.addEventListener("click", openDeleteModal);
    dangerRow.append(dangerDesc, delBtn);

    card.append(h, p, row, note, dangerTitle, dangerRow);
    content.innerHTML = "";
    content.append(card);
  }

  function renderTabContent() {
    if (activeTab === "photos") renderPhotosTab();
    else if (activeTab === "members") renderMembersTab();
    else if (activeTab === "about") renderAboutTab();
    else if (activeTab === "settings") renderSettingsTab();
  }

  async function loadAll() {
    const [gRes, mRes, pRes, favRes] = await Promise.all([
      getGroup(groupId),
      listGroupMembers(groupId),
      listGroupPhotos(groupId),
      getFavoriteIds(state.currentUser.id),
    ]);

    if (!isAlive()) return;

    if (favRes && !favRes.error && favRes.data) {
      favSet = new Set(favRes.data.map((r) => r.photo_id));
    }

    if (gRes.error || !gRes.data) {
      title.textContent = "Event not found";
      crumb.textContent = "Not found";
      content.innerHTML = '<p class="muted">This event may not exist or you may not have access.</p>';
      return;
    }

    group = gRes.data;
    title.textContent = group.name;
    crumb.textContent = group.name;
    inviteBtn.hidden = false;
    menuWrap.hidden = false;

    // Deduplicate unique members
    const seen = new Set();
    const rawMembers = (mRes.data || []).filter((m) => {
      if (seen.has(m.user_id)) return false;
      seen.add(m.user_id);
      return true;
    });
    const me = rawMembers.find((m) => m.user_id === state.currentUser.id);
    myRole = me ? me.role : "";

    // Fetch real names from profiles (no FK join needed)
    const userIds = Array.from(new Set([
      ...rawMembers.map((m) => m.user_id),
      ...((pRes.data || []).map((p) => p.uploader_id).filter(Boolean)),
      state.currentUser.id,
    ]));

    if (userIds.length) {
      const { data: profs } = await getProfilesByIds(userIds);
      if (profs) {
        const avatarEntries = [];
        profs.forEach((pr) => {
          if (pr.name) profileMap.set(pr.id, pr.name);
          if (pr.avatar_path) avatarEntries.push({ id: pr.id, path: pr.avatar_path });
        });
        if (avatarEntries.length) {
          const { data: signedAvatars } = await getAvatarSignedUrls(
            avatarEntries.map((e) => e.path),
            3600
          );
          if (signedAvatars) {
            avatarEntries.forEach((entry, i) => {
              const s = signedAvatars[i];
              if (s && s.signedUrl) avatarUrlMap.set(entry.id, s.signedUrl);
            });
          }
        }
      }
    }

    const myName = profileMap.get(state.currentUser.id);
    const myAvUrl = avatarUrlMap.get(state.currentUser.id) || (state.myProfile && state.myProfile.avatarUrl) || null;
    if (myName || myAvUrl) {
      renderAvatar(
        topAvatar,
        myAvUrl,
        getInitials(myName || "", state.currentUser.email),
        myName || "Profile photo"
      );
      if (myName) topAvatar.title = myName;
    }

    members = rawMembers.map((m) => ({
      ...m,
      name: profileMap.get(m.user_id) || "",
    }));

    // Sign photos (1 hour)
    photos = [];
    if (!pRes.error && pRes.data && pRes.data.length) {
      const { data: urls, error: uErr } = await createSignedUrls(
        pRes.data.map((p) => p.file_path),
        3600
      );
      if (uErr) {
        say(msg, uErr.message);
      } else if (urls) {
        photos = pRes.data
          .map((p, i) => ({
            ...p,
            url: urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
          }))
          .filter((p) => p.url);
      }
    } else if (pRes.error) {
      say(msg, pRes.error.message);
    }

    ensureAdminTab();
    renderMenu();
    renderBannerMeta();
    renderTabContent();
  }

  // Event wiring
  tabsEl.querySelectorAll(".groups-tab").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  inviteBtn.addEventListener("click", openInviteModal);

  moreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    menuEl.hidden = !menuEl.hidden;
  });

  const onDocClick = () => closeMenu();
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      closeMenu();
      closeModal(qrModal);
      closeModal(lightbox);
      closeModal(delModal);
    }
  };
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onKeyDown);
  window.addEventListener(
    "hashchange",
    () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    },
    { once: true }
  );

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [qrModal, lightbox, delModal].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  delConfirm.addEventListener("click", async () => {
    if (!group || !isAdmin()) return;
    say(delMsg, "");
    delConfirm.disabled = true;
    delConfirm.textContent = "Deleting...";

    // Collect admin-owned storage paths before cascade removes DB rows
    let myPaths = [];
    const pathRes = await listAllGroupPhotoPaths(group.id);
    if (!pathRes.error && pathRes.data) {
      myPaths = pathRes.data
        .filter((p) => p.uploader_id === state.currentUser.id && p.file_path)
        .map((p) => p.file_path);
    }

    const { error } = await deleteGroup(group.id);
    if (error) {
      delConfirm.disabled = false;
      delConfirm.textContent = "Delete Event";
      const missingRpc = error.code === "PGRST202" || /delete_group|could not find the function/i.test(error.message || "");
      say(
        delMsg,
        missingRpc
          ? "Delete Event isn't enabled in Supabase yet. Run the delete_group SQL function in Supabase SQL Editor first."
          : (error.message || "Could not delete event.")
      );
      return;
    }

    if (myPaths.length) {
      await removePhoto(myPaths);
    }

    closeModal(delModal);
    state.flash = { text: `Deleted "${group.name}".`, ok: true };
    location.hash = "#/groups";
  });

  // Lightbox Favorite toggle
  lbFav.addEventListener("click", async () => {
    if (!activePhoto) return;
    const wasFav = favSet.has(activePhoto.id);
    lbFav.disabled = true;
    const { error: fErr } = wasFav
      ? await removeFavorite(state.currentUser.id, activePhoto.id)
      : await addFavorite(state.currentUser.id, activePhoto.id);
    lbFav.disabled = false;
    if (fErr) { say(msg, fErr.message); return; }
    if (wasFav) favSet.delete(activePhoto.id);
    else favSet.add(activePhoto.id);
    lbFav.textContent = wasFav ? "Favorite" : "Favorited";
    renderTabContent();
  });

  // Soft-delete photo into Trash (recoverable)
  lbDelete.addEventListener("click", async () => {
    if (!activePhoto) return;
    if (!confirm("Move this photo to Trash? You can restore it anytime from Trash.")) return;
    lbDelete.disabled = true;
    lbDelete.textContent = "Moving...";

    const { error: dbErr } = await softDeletePhoto(activePhoto.id);
    if (dbErr) {
      lbDelete.disabled = false;
      lbDelete.textContent = "Remove";
      say(msg, dbErr.message);
      return;
    }

    closeModal(lightbox);
    say(msg, "Moved to Trash.", true);
    loadAll();
  });

  // Real photo upload (exact existing flow)
  input.addEventListener("change", async () => {
    const files = Array.from(input.files);
    if (!files.length || isUploading) return;
    let done = 0, failed = 0, lastErr = "";
    isUploading = true;
    input.disabled = true;
    addLabel.classList.add("disabled");

    for (const file of files) {
      say(msg, `Uploading ${done + failed + 1} of ${files.length}...`, true);
      let uploadedPath = null;
      try {
        const blob = await compress(file);
        const path = `${groupId}/${crypto.randomUUID()}.jpg`;
        const up = await uploadPhoto(path, blob);
        if (up.error) throw up.error;
        uploadedPath = path;
        const ins = await insertPhotoRecord({
          group_id: groupId,
          uploader_id: state.currentUser.id,
          file_path: path,
          taken_at: new Date(file.lastModified).toISOString(),
        });
        if (ins.error) {
          await removePhoto([uploadedPath]);
          throw ins.error;
        }
        done++;
      } catch (err) {
        failed++;
        lastErr = err.message;
        console.error(err);
      }
    }

    isUploading = false;
    input.disabled = false;
    input.value = "";
    addLabel.classList.remove("disabled");
    say(msg, failed ? `${done} uploaded, ${failed} failed: ${lastErr}` : `${done} photo(s) uploaded.`, !failed);
    loadAll();
  });

  loadAll();
}
