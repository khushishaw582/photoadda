import { state } from "../state.js";
import {
  getProfileName,
  getProfile,
  updateProfileName,
  updateAvatarPath,
  uploadAvatar,
  removeAvatarFile,
  getAvatarSignedUrl,
  setMyProfileCache,
  updatePassword,
  signOut,
} from "../services/auth.js";
import { listMyGroups } from "../services/groups.js";
import { countMyPhotos } from "../services/storage.js";
import { say, renderAvatar } from "../utils/dom.js";
import { cropAvatar } from "../utils/image.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function profilePage() {
  return `
    <div class="pf-page">
      <header class="pf-topbar">
        <div>
          <h2>Profile</h2>
          <p>Manage your account and preferences.</p>
        </div>
        <div class="home-avatar" id="pf-top-avatar" aria-hidden="true">?</div>
      </header>

      <p class="error" id="pf-msg" style="margin-top:-8px"></p>

      <div class="pf-layout">
        <div class="pf-main">
          <section class="pf-summary">
            <div class="pf-summary-top">
              <div class="pf-identity">
                <div class="pf-avatar-wrap" id="pf-avatar-wrap">
                  <button type="button" class="pf-avatar-trigger" id="pf-avatar" aria-label="Profile photo options" aria-haspopup="menu">?</button>
                  <button type="button" class="pf-cam-badge" id="pf-cam-btn" aria-label="Change profile photo">
                    ${iconSvg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" /><circle cx="12" cy="13" r="3" />')}
                  </button>
                  <div class="pf-avatar-menu" id="pf-avatar-menu" role="menu" hidden>
                    <button type="button" id="av-view" role="menuitem" hidden>
                      ${iconSvg('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />')}
                      <span>View Photo</span>
                    </button>
                    <button type="button" id="av-camera" role="menuitem">
                      ${iconSvg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" /><circle cx="12" cy="13" r="3" />')}
                      <span>Take Photo</span>
                    </button>
                    <button type="button" id="av-upload" role="menuitem">
                      ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
                      <span>Choose Photo</span>
                    </button>
                    <button type="button" class="danger" id="av-remove" role="menuitem" hidden>
                      ${iconSvg('<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />')}
                      <span>Remove Photo</span>
                    </button>
                  </div>
                  <input type="file" id="av-input-gallery" accept="image/*" hidden />
                  <input type="file" id="av-input-camera" accept="image/*" capture="user" hidden />
                </div>
                <div class="pf-identity-text">
                  <span class="pf-display-name" id="p-name">Loading...</span>
                  <span class="pf-email" id="p-email"></span>
                </div>
              </div>
              <button type="button" class="home-btn home-btn-secondary" id="pf-edit-btn">
                ${iconSvg('<path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />')}
                <span>Edit Profile</span>
              </button>
            </div>

            <div class="pf-stats">
              <div class="pf-stat">
                <div class="pf-stat-icon">
                  ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
                </div>
                <div>
                  <div class="pf-stat-value" id="stat-photos">—</div>
                  <div class="pf-stat-label">Your Uploads</div>
                </div>
              </div>
              <div class="pf-stat">
                <div class="pf-stat-icon">
                  ${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />')}
                </div>
                <div>
                  <div class="pf-stat-value" id="stat-groups">—</div>
                  <div class="pf-stat-label">Groups</div>
                </div>
              </div>
              <div class="pf-stat">
                <div class="pf-stat-icon">
                  ${iconSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />')}
                </div>
                <div>
                  <div class="pf-stat-value" id="stat-storage">Private</div>
                  <div class="pf-stat-label">Storage Bucket</div>
                </div>
              </div>
            </div>
          </section>

          <div class="pf-tabs" role="tablist" aria-label="Profile sections" id="pf-tabs">
            <button type="button" class="groups-tab active" data-tab="account" role="tab" aria-selected="true">Account</button>
            <button type="button" class="groups-tab" data-tab="storage" role="tab" aria-selected="false">Storage</button>
            <button type="button" class="groups-tab" data-tab="preferences" role="tab" aria-selected="false">Preferences</button>
            <button type="button" class="groups-tab" data-tab="security" role="tab" aria-selected="false">Security</button>
          </div>

          <div id="pf-tab-content"></div>
        </div>

        <aside class="pf-aside">
          <div class="pf-actions-card">
            <h3>Quick Actions</h3>
            <button type="button" class="pf-action-btn" id="qa-password">
              ${iconSvg('<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />')}
              <span>Change Password</span>
            </button>
            <button type="button" class="pf-action-btn danger" id="logout">
              ${iconSvg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />')}
              <span>Log Out</span>
            </button>
          </div>
        </aside>
      </div>
    </div>

    <!-- Edit Profile Modal -->
    <div class="modal-backdrop" id="edit-profile-modal" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="edit-profile-title">Edit Profile</h3>
          <button type="button" class="modal-close" data-close="edit-profile-modal" aria-label="Close">×</button>
        </div>
        <form id="edit-profile-form">
          <label>Display name
            <input name="name" id="edit-name-input" placeholder="Your name" required maxlength="80" />
          </label>
          <p class="error" id="edit-profile-msg"></p>
          <div class="modal-actions">
            <button type="button" class="home-btn home-btn-secondary" data-close="edit-profile-modal">Cancel</button>
            <button type="submit" class="home-btn home-btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Change Password Modal -->
    <div class="modal-backdrop" id="password-modal" role="dialog" aria-modal="true" aria-labelledby="password-modal-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="password-modal-title">Change Password</h3>
          <button type="button" class="modal-close" data-close="password-modal" aria-label="Close">×</button>
        </div>
        <form id="password-form">
          <label>New password
            <input type="password" name="password" placeholder="At least 6 characters" required minlength="6" />
          </label>
          <label>Confirm new password
            <input type="password" name="confirm" placeholder="Repeat new password" required minlength="6" />
          </label>
          <p class="error" id="password-msg"></p>
          <div class="modal-actions">
            <button type="button" class="home-btn home-btn-secondary" data-close="password-modal">Cancel</button>
            <button type="submit" class="home-btn home-btn-primary">Update Password</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Circular Avatar Crop Modal -->
    <div class="modal-backdrop" id="crop-modal" role="dialog" aria-modal="true" aria-labelledby="crop-modal-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="crop-modal-title">Adjust Profile Photo</h3>
          <button type="button" class="modal-close" data-close="crop-modal" aria-label="Close">×</button>
        </div>
        <div class="crop-body">
          <div class="crop-stage" id="crop-stage" aria-label="Drag to reposition photo">
            <img id="crop-img" alt="Crop preview" />
            <div class="crop-mask"></div>
            <div class="crop-ring"></div>
          </div>
          <div class="crop-zoom-row">
            <span>Zoom</span>
            <input type="range" id="crop-zoom" min="1" max="3" step="0.02" value="1" aria-label="Zoom" />
          </div>
          <p class="muted" style="font-size:12px">Drag to move · Use slider to zoom</p>
        </div>
        <p class="error" id="crop-msg"></p>
        <div class="modal-actions">
          <button type="button" class="home-btn home-btn-secondary" data-close="crop-modal">Cancel</button>
          <button type="button" class="home-btn home-btn-primary" id="crop-save-btn">Save Photo</button>
        </div>
      </div>
    </div>

    <!-- Full-size Profile Photo Viewer -->
    <div class="modal-backdrop" id="avatar-view-modal" role="dialog" aria-modal="true" aria-labelledby="av-view-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="av-view-title">Profile Photo</h3>
          <button type="button" class="modal-close" data-close="avatar-view-modal" aria-label="Close">×</button>
        </div>
        <img class="pf-viewer-img" id="av-view-img" alt="Profile photo full size" />
      </div>
    </div>`;
}

export async function setupProfile() {
  const user = state.currentUser;
  const msg = document.getElementById("pf-msg");
  const nameEl = document.getElementById("p-name");
  const emailEl = document.getElementById("p-email");
  const avatarEl = document.getElementById("pf-avatar");
  const topAvatar = document.getElementById("pf-top-avatar");
  const statPhotos = document.getElementById("stat-photos");
  const statGroups = document.getElementById("stat-groups");
  const tabContent = document.getElementById("pf-tab-content");
  const tabsEl = document.getElementById("pf-tabs");
  const storageText = document.getElementById("nav-storage-text");

  const editModal = document.getElementById("edit-profile-modal");
  const editForm = document.getElementById("edit-profile-form");
  const editInput = document.getElementById("edit-name-input");
  const editMsg = document.getElementById("edit-profile-msg");

  const pwModal = document.getElementById("password-modal");
  const pwForm = document.getElementById("password-form");
  const pwMsg = document.getElementById("password-msg");

  const avatarMenu = document.getElementById("pf-avatar-menu");
  const avViewBtn = document.getElementById("av-view");
  const avCameraBtn = document.getElementById("av-camera");
  const avUploadBtn = document.getElementById("av-upload");
  const avRemoveBtn = document.getElementById("av-remove");
  const avInputGallery = document.getElementById("av-input-gallery");
  const avInputCamera = document.getElementById("av-input-camera");

  const cropModal = document.getElementById("crop-modal");
  const cropStage = document.getElementById("crop-stage");
  const cropImg = document.getElementById("crop-img");
  const cropZoom = document.getElementById("crop-zoom");
  const cropMsg = document.getElementById("crop-msg");
  const cropSaveBtn = document.getElementById("crop-save-btn");

  const avViewModal = document.getElementById("avatar-view-modal");
  const avViewImg = document.getElementById("av-view-img");

  let profileName = "";
  let avatarPath = null;
  let avatarUrl = null;
  let avatarSchemaReady = true;
  let photoCount = null;
  let groupCount = null;
  let activeTab = "account";

  // Cropper state
  const VIEWPORT = 260;
  let cropObjectUrl = null;
  let cropState = { zoom: 1, offsetX: 0, offsetY: 0, dragging: false, startX: 0, startY: 0 };

  const isAlive = () => document.body.contains(tabContent);

  emailEl.textContent = user.email;

  function syncIdentity() {
    nameEl.textContent = profileName || "No name set";
    const init = getInitials(profileName, user.email);
    renderAvatar(avatarEl, avatarUrl, init, profileName || "Profile photo");
    renderAvatar(topAvatar, avatarUrl, init, profileName || "Profile photo");
    topAvatar.title = profileName || user.email;
    avViewBtn.hidden = !avatarUrl;
    avRemoveBtn.hidden = !avatarPath;
  }

  function closeAvatarMenu() {
    avatarMenu.hidden = true;
  }

  function clearCropUrl() {
    if (cropObjectUrl) {
      URL.revokeObjectURL(cropObjectUrl);
      cropObjectUrl = null;
    }
  }

  function clampCropOffsets() {
    if (!cropImg.naturalWidth || !cropImg.naturalHeight) return;
    const baseScale = Math.max(VIEWPORT / cropImg.naturalWidth, VIEWPORT / cropImg.naturalHeight);
    const scale = baseScale * cropState.zoom;
    const drawW = cropImg.naturalWidth * scale;
    const drawH = cropImg.naturalHeight * scale;
    const maxX = Math.max(0, (drawW - VIEWPORT) / 2);
    const maxY = Math.max(0, (drawH - VIEWPORT) / 2);
    cropState.offsetX = Math.max(-maxX, Math.min(maxX, cropState.offsetX));
    cropState.offsetY = Math.max(-maxY, Math.min(maxY, cropState.offsetY));
  }

  function applyCropTransform() {
    if (!cropImg.naturalWidth || !cropImg.naturalHeight) return;
    clampCropOffsets();
    const baseScale = Math.max(VIEWPORT / cropImg.naturalWidth, VIEWPORT / cropImg.naturalHeight);
    const scale = baseScale * cropState.zoom;
    cropImg.style.width = `${cropImg.naturalWidth * scale}px`;
    cropImg.style.height = `${cropImg.naturalHeight * scale}px`;
    cropImg.style.transform = `translate(calc(-50% + ${cropState.offsetX}px), calc(-50% + ${cropState.offsetY}px))`;
  }

  function openCropper(file) {
    closeAvatarMenu();
    if (!file || !file.type || !file.type.startsWith("image/")) {
      say(msg, "Please choose a valid image file.");
      return;
    }
    clearCropUrl();
    say(cropMsg, "");
    cropState = { zoom: 1, offsetX: 0, offsetY: 0, dragging: false, startX: 0, startY: 0 };
    cropZoom.value = "1";
    cropSaveBtn.disabled = false;
    cropSaveBtn.textContent = "Save Photo";

    cropObjectUrl = URL.createObjectURL(file);
    cropImg.onload = () => {
      applyCropTransform();
      cropModal.hidden = false;
    };
    cropImg.onerror = () => {
      clearCropUrl();
      say(msg, "Could not load that image format.");
    };
    cropImg.src = cropObjectUrl;
  }

  function applyTheme(value) {
    if (value) {
      localStorage.setItem("theme", value);
      document.documentElement.dataset.theme = value;
    } else {
      localStorage.removeItem("theme");
      delete document.documentElement.dataset.theme;
    }
  }

  function openModal(modal, focusEl) {
    modal.hidden = false;
    if (focusEl) setTimeout(() => focusEl.focus(), 0);
  }

  function closeModal(modal) {
    modal.hidden = true;
    if (modal === cropModal) clearCropUrl();
  }

  function openEditProfile() {
    say(editMsg, "");
    editInput.value = profileName;
    openModal(editModal, editInput);
  }

  function openPasswordModal() {
    say(pwMsg, "");
    pwForm.reset();
    openModal(pwModal, pwForm.elements.password);
  }

  function makeRow(iconPaths, label, value, sub, actionBtn) {
    const row = document.createElement("div");
    row.className = "pf-row";
    const left = document.createElement("div");
    left.className = "pf-row-left";
    const ic = document.createElement("div");
    ic.className = "pf-row-icon";
    ic.innerHTML = iconSvg(iconPaths);
    const meta = document.createElement("div");
    meta.className = "pf-row-meta";
    const l = document.createElement("span");
    l.className = "pf-row-label";
    l.textContent = label;
    const v = document.createElement("span");
    v.className = "pf-row-value";
    v.textContent = value;
    meta.append(l, v);
    if (sub) {
      const s = document.createElement("span");
      s.className = "pf-row-sub";
      s.textContent = sub;
      meta.append(s);
    }
    left.append(ic, meta);
    row.append(left);
    if (actionBtn) row.append(actionBtn);
    return row;
  }

  function renderAccountTab() {
    const card = document.createElement("div");
    card.className = "pf-card";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "home-btn home-btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", openEditProfile);

    const picBtn = document.createElement("button");
    picBtn.type = "button";
    picBtn.className = "home-btn home-btn-secondary";
    picBtn.textContent = avatarUrl ? "Change" : "Upload";
    picBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      avatarMenu.hidden = !avatarMenu.hidden;
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    card.append(
      makeRow(
        '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />',
        "Name",
        profileName || "No name set",
        null,
        editBtn
      ),
      makeRow(
        '<rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />',
        "Email",
        user.email,
        "Managed by Supabase Auth",
        null
      ),
      makeRow(
        '<circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66" />',
        "Profile Picture",
        avatarUrl ? "Custom photo" : `Initials (${getInitials(profileName, user.email)})`,
        avatarSchemaReady
          ? "Saved privately in your avatars bucket (512×512 JPEG)."
          : "Run the avatars SQL setup in Supabase to save profile photos.",
        picBtn
      )
    );

    tabContent.innerHTML = "";
    tabContent.append(card);
  }

  function renderStorageTab() {
    const card = document.createElement("div");
    card.className = "pf-card";

    card.append(
      makeRow(
        '<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />',
        "Photos Uploaded by You",
        photoCount === null ? "Unavailable" : (photoCount === 1 ? "1 photo" : `${photoCount} photos`),
        "Auto-compressed in browser (max 1600px JPEG, 80% quality) before upload.",
        null
      ),
      makeRow(
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />',
        "Groups",
        groupCount === null ? "Unavailable" : (groupCount === 1 ? "1 group" : `${groupCount} groups`),
        null,
        null
      ),
      makeRow(
        '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />',
        "Storage Quota & Byte Usage",
        "Private Supabase Storage bucket",
        "Exact byte usage and quota limits are not exposed to the client by the current backend setup.",
        null
      )
    );

    tabContent.innerHTML = "";
    tabContent.append(card);
  }

  function renderPreferencesTab() {
    const card = document.createElement("div");
    card.className = "pf-card";

    const current = localStorage.getItem("theme") || "";
    const row = document.createElement("div");
    row.style.padding = "12px 0 4px";
    const label = document.createElement("span");
    label.className = "pf-row-label";
    label.textContent = "Appearance (Lavender Dream)";
    row.append(label);

    const grid = document.createElement("div");
    grid.className = "pf-theme-grid";

    const options = [
      { value: "", label: "System", icon: '<rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />' },
      { value: "light", label: "Light", icon: '<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />' },
      { value: "dark", label: "Dark", icon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />' },
    ];

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pf-theme-option" + (current === opt.value ? " active" : "");
      btn.innerHTML = iconSvg(opt.icon);
      const txt = document.createElement("span");
      txt.textContent = opt.label;
      btn.append(txt);
      btn.addEventListener("click", () => {
        applyTheme(opt.value);
        renderPreferencesTab();
      });
      grid.append(btn);
    });

    card.append(row, grid);
    tabContent.innerHTML = "";
    tabContent.append(card);
  }

  function renderSecurityTab() {
    const card = document.createElement("div");
    card.className = "pf-card";

    const pwBtn = document.createElement("button");
    pwBtn.type = "button";
    pwBtn.className = "home-btn home-btn-secondary";
    pwBtn.textContent = "Change";
    pwBtn.addEventListener("click", openPasswordModal);

    card.append(
      makeRow(
        '<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
        "Password",
        "Email & password authentication",
        "Updates your Supabase Auth password.",
        pwBtn
      ),
      makeRow(
        '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />',
        "Email Verification",
        user.email_confirmed_at ? "Verified" : "Unverified",
        user.email_confirmed_at ? `Confirmed ${formatDateTime(user.email_confirmed_at)}` : "Check your email inbox to confirm.",
        null
      ),
      makeRow(
        '<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />',
        "Last Sign In",
        formatDateTime(user.last_sign_in_at),
        null,
        null
      )
    );

    tabContent.innerHTML = "";
    tabContent.append(card);
  }

  function renderTab() {
    if (activeTab === "account") renderAccountTab();
    else if (activeTab === "storage") renderStorageTab();
    else if (activeTab === "preferences") renderPreferencesTab();
    else if (activeTab === "security") renderSecurityTab();
  }

  function setActiveTab(tab) {
    activeTab = tab;
    tabsEl.querySelectorAll(".groups-tab").forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderTab();
  }

  // Wire events
  tabsEl.querySelectorAll(".groups-tab").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  document.getElementById("pf-edit-btn").addEventListener("click", openEditProfile);
  document.getElementById("qa-password").addEventListener("click", openPasswordModal);

  // WhatsApp-style avatar menu triggers
  const toggleAvMenu = (e) => {
    e.stopPropagation();
    avatarMenu.hidden = !avatarMenu.hidden;
  };
  avatarEl.addEventListener("click", toggleAvMenu);
  document.getElementById("pf-cam-btn").addEventListener("click", toggleAvMenu);

  avViewBtn.addEventListener("click", () => {
    closeAvatarMenu();
    if (!avatarUrl) return;
    avViewImg.src = avatarUrl;
    avViewModal.hidden = false;
  });

  avCameraBtn.addEventListener("click", () => {
    closeAvatarMenu();
    avInputCamera.click();
  });

  avUploadBtn.addEventListener("click", () => {
    closeAvatarMenu();
    avInputGallery.click();
  });

  avInputGallery.addEventListener("change", () => {
    const file = avInputGallery.files && avInputGallery.files[0];
    avInputGallery.value = "";
    if (file) openCropper(file);
  });

  avInputCamera.addEventListener("change", () => {
    const file = avInputCamera.files && avInputCamera.files[0];
    avInputCamera.value = "";
    if (file) openCropper(file);
  });

  avRemoveBtn.addEventListener("click", async () => {
    closeAvatarMenu();
    if (!avatarPath) return;
    if (!confirm("Remove your profile photo?")) return;
    const oldPath = avatarPath;
    const { error } = await updateAvatarPath(user.id, null);
    if (error) { say(msg, error.message); return; }
    await removeAvatarFile(oldPath);
    avatarPath = null;
    avatarUrl = null;
    setMyProfileCache(user.id, { name: profileName, avatarPath: null, avatarUrl: null });
    syncIdentity();
    renderTab();
    say(msg, "Profile photo removed.", true);
  });

  // Cropper drag & zoom interactions
  cropStage.addEventListener("pointerdown", (e) => {
    cropState.dragging = true;
    cropState.startX = e.clientX - cropState.offsetX;
    cropState.startY = e.clientY - cropState.offsetY;
    cropStage.setPointerCapture(e.pointerId);
  });

  cropStage.addEventListener("pointermove", (e) => {
    if (!cropState.dragging) return;
    cropState.offsetX = e.clientX - cropState.startX;
    cropState.offsetY = e.clientY - cropState.startY;
    applyCropTransform();
  });

  ["pointerup", "pointercancel"].forEach((ev) => {
    cropStage.addEventListener(ev, () => {
      cropState.dragging = false;
    });
  });

  cropZoom.addEventListener("input", () => {
    cropState.zoom = Number(cropZoom.value) || 1;
    applyCropTransform();
  });

  cropSaveBtn.addEventListener("click", async () => {
    say(cropMsg, "");
    cropSaveBtn.disabled = true;
    cropSaveBtn.textContent = "Saving...";
    let newPath = null;
    try {
      const blob = await cropAvatar(cropImg, {
        viewportSize: VIEWPORT,
        zoom: cropState.zoom,
        offsetX: cropState.offsetX,
        offsetY: cropState.offsetY,
        outputSize: 512,
      });
      newPath = `${user.id}/avatar-${Date.now()}.jpg`;
      const up = await uploadAvatar(newPath, blob);
      if (up.error) throw up.error;

      const oldPath = avatarPath;
      const upd = await updateAvatarPath(user.id, newPath);
      if (upd.error) {
        await removeAvatarFile(newPath);
        throw upd.error;
      }

      if (oldPath && oldPath !== newPath) {
        await removeAvatarFile(oldPath);
      }

      const signed = await getAvatarSignedUrl(newPath, 3600);
      avatarPath = newPath;
      avatarUrl = signed.data && signed.data.signedUrl ? signed.data.signedUrl : null;
      avatarSchemaReady = true;
      setMyProfileCache(user.id, { name: profileName, avatarPath, avatarUrl });
      closeModal(cropModal);
      syncIdentity();
      renderTab();
      say(msg, "Profile photo updated!", true);
    } catch (err) {
      say(cropMsg, err && err.message ? err.message : "Could not save profile photo.");
    } finally {
      cropSaveBtn.disabled = false;
      cropSaveBtn.textContent = "Save Photo";
    }
  });

  document.getElementById("logout").addEventListener("click", async () => {
    await signOut();
    location.hash = "#/login";
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [editModal, pwModal, cropModal, avViewModal].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) closeModal(m);
    });
  });

  const onDocClick = () => closeAvatarMenu();
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      closeAvatarMenu();
      closeModal(editModal);
      closeModal(pwModal);
      closeModal(cropModal);
      closeModal(avViewModal);
    }
  };
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onKeyDown);
  window.addEventListener(
    "hashchange",
    () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
      clearCropUrl();
    },
    { once: true }
  );

  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(editMsg, "");
    const btn = editForm.querySelector('button[type="submit"]');
    const newName = editInput.value.trim();
    if (!newName) { say(editMsg, "Enter a display name."); return; }
    btn.disabled = true;
    btn.textContent = "Saving...";
    const { error } = await updateProfileName(user.id, newName);
    btn.disabled = false;
    btn.textContent = "Save";
    if (error) { say(editMsg, error.message); return; }
    profileName = newName;
    setMyProfileCache(user.id, { name: profileName, avatarPath, avatarUrl });
    syncIdentity();
    closeModal(editModal);
    say(msg, "Profile updated.", true);
    renderTab();
  });

  pwForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(pwMsg, "");
    const btn = pwForm.querySelector('button[type="submit"]');
    const f = new FormData(pwForm);
    const pw = String(f.get("password") || "");
    const confirm = String(f.get("confirm") || "");
    if (pw.length < 6) { say(pwMsg, "Password must be at least 6 characters."); return; }
    if (pw !== confirm) { say(pwMsg, "Passwords do not match."); return; }
    btn.disabled = true;
    btn.textContent = "Updating...";
    const { error } = await updatePassword(pw);
    btn.disabled = false;
    btn.textContent = "Update Password";
    if (error) { say(pwMsg, error.message); return; }
    pwForm.reset();
    closeModal(pwModal);
    say(msg, "Password updated.", true);
  });

  // Initial render + real Supabase data fetch
  syncIdentity();
  renderTab();

  const [profRes, groupsRes, photosRes] = await Promise.all([
    getProfile(user.id),
    listMyGroups(user.id),
    countMyPhotos(user.id),
  ]);

  if (!isAlive()) return;

  if (profRes.error) {
    // Graceful fallback if avatar_path column hasn't been added in Supabase yet
    if (profRes.error.code === "42703") {
      avatarSchemaReady = false;
      const fallback = await getProfileName(user.id);
      if (fallback.error) say(msg, fallback.error.message);
      else if (fallback.data) profileName = fallback.data.name || "";
    } else {
      say(msg, profRes.error.message);
    }
  } else if (profRes.data) {
    profileName = profRes.data.name || "";
    avatarPath = profRes.data.avatar_path || null;
    if (avatarPath) {
      const signed = await getAvatarSignedUrl(avatarPath, 3600);
      if (signed.data && signed.data.signedUrl) avatarUrl = signed.data.signedUrl;
    }
  }

  if (!groupsRes.error && groupsRes.data) {
    groupCount = groupsRes.data.filter((m) => m.groups).length;
    statGroups.textContent = String(groupCount);
  }

  if (!photosRes.error && typeof photosRes.count === "number") {
    photoCount = photosRes.count;
    statPhotos.textContent = String(photoCount);
    if (storageText) {
      storageText.textContent = photoCount === 1
        ? "1 upload in private bucket"
        : `${photoCount} uploads in private bucket`;
    }
  }

  setMyProfileCache(user.id, { name: profileName, avatarPath, avatarUrl });
  syncIdentity();
  renderTab();
}
