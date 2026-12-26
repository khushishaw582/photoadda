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
import { renderFavoritesInto } from "./favorites.js";
import { renderTrashInto } from "./trash.js";
import { say, renderAvatar } from "../utils/dom.js";
import { cropAvatar, buildAvatarFilter, AVATAR_FILTERS } from "../utils/image.js";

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

function formatSigned(val) {
  const n = Number(val || 0);
  return n > 0 ? `+${n}` : String(n);
}

function detectDevice() {
  const ua = navigator.userAgent || "";
  let os = "Unknown OS";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  return `${os} · ${browser}`;
}

export function profilePage() {
  const filterButtons = AVATAR_FILTERS.map((f) => `
    <button type="button" class="ed-filter-btn${f.id === "normal" ? " active" : ""}" data-filter="${f.id}">
      ${f.label}
    </button>
  `).join("");

  return `
    <div class="ps-page" id="ps-page" data-mobile-view="menu">
      <header class="ps-topbar">
        <div>
          <h2>Profile</h2>
          <p>Manage your personal information and photo library.</p>
        </div>
        <div class="home-avatar" id="pf-top-avatar" aria-hidden="true">?</div>
      </header>

      <p class="error" id="pf-msg" style="margin-top:-6px"></p>

      <div class="ps-layout">
        <!-- LEFT COLUMN: Summary + Settings Menu + Logout -->
        <div class="ps-sidebar-col">
          <h4 class="ps-group-label" style="margin-top:0">Personal Information</h4>
          <section class="ps-summary-card">
            <div class="ps-avatar-wrap" id="pf-avatar-wrap">
              <button type="button" class="pf-avatar-trigger ps-avatar-trigger" id="pf-avatar" aria-label="Profile photo options" aria-haspopup="menu">?</button>
              <button type="button" class="pf-cam-badge" id="pf-cam-btn" aria-label="Change profile photo">
                ${iconSvg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" /><circle cx="12" cy="13" r="3" />')}
              </button>
              <div class="pf-avatar-menu" id="pf-avatar-menu" role="menu" hidden>
                <button type="button" id="av-view" role="menuitem" hidden>
                  ${iconSvg('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" />')}
                  <span>View Photo</span>
                </button>
                <button type="button" id="av-edit-current" role="menuitem" hidden>
                  ${iconSvg('<path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />')}
                  <span>Edit Photo</span>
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

            <div class="ps-identity">
              <span class="pf-display-name" id="p-name">Loading...</span>
              <span class="pf-email" id="p-email"></span>
              <button type="button" class="ps-edit-pill" id="pf-edit-btn">
                ${iconSvg('<path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />')}
                <span>Edit Profile</span>
              </button>
            </div>
          </section>

          <div id="ps-menu">
            <nav class="ps-menu-card" aria-label="Personal information">
              <button type="button" class="ps-menu-row active" data-section="account">
                <span class="ps-menu-icon">${iconSvg('<circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />')}</span>
                <span class="ps-menu-text">
                  <strong>Account Settings</strong>
                  <small>Account info, password &amp; sign-in activity</small>
                </span>
                <span class="ps-chevron">${iconSvg('<polyline points="9 18 15 12 9 6" />')}</span>
              </button>
              <button type="button" class="ps-menu-row" data-section="preferences">
                <span class="ps-menu-icon">${iconSvg('<line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" />')}</span>
                <span class="ps-menu-text">
                  <strong>Preferences</strong>
                  <small>Dark, Light &amp; System theme</small>
                </span>
                <span class="ps-chevron">${iconSvg('<polyline points="9 18 15 12 9 6" />')}</span>
              </button>
              <button type="button" class="ps-menu-row" data-section="about">
                <span class="ps-menu-icon">${iconSvg('<circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />')}</span>
                <span class="ps-menu-text">
                  <strong>About PhotoAdda</strong>
                  <small>Storage, privacy &amp; stats</small>
                </span>
                <span class="ps-chevron">${iconSvg('<polyline points="9 18 15 12 9 6" />')}</span>
              </button>
            </nav>

            <h4 class="ps-group-label">My Photo Library</h4>
            <nav class="ps-menu-card" aria-label="My Photo Library">
              <button type="button" class="ps-menu-row" data-section="favorites">
                <span class="ps-menu-icon">${iconSvg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />')}</span>
                <span class="ps-menu-text">
                  <strong>Favorites</strong>
                  <small>Saved photos to open, download or remove</small>
                </span>
                <span class="ps-chevron">${iconSvg('<polyline points="9 18 15 12 9 6" />')}</span>
              </button>
              <button type="button" class="ps-menu-row" data-section="trash">
                <span class="ps-menu-icon">${iconSvg('<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />')}</span>
                <span class="ps-menu-text">
                  <strong>Trash</strong>
                  <small>Restore or permanently delete photos</small>
                </span>
                <span class="ps-chevron">${iconSvg('<polyline points="9 18 15 12 9 6" />')}</span>
              </button>
            </nav>
          </div>

          <button type="button" class="ps-logout-btn" id="open-logout-btn">
            ${iconSvg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />')}
            <span>Logout</span>
          </button>
        </div>

        <!-- RIGHT COLUMN: Active Panel -->
        <div class="ps-detail-col" id="ps-detail-col">
          <button type="button" class="ps-mobile-back" id="ps-mobile-back">
            ${iconSvg('<line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />')}
            <span>Back to Profile</span>
          </button>
          <div id="ps-panel"></div>
        </div>
      </div>
    </div>

    <!-- Edit Profile Name Modal -->
    <div class="modal-backdrop" id="edit-profile-modal" role="dialog" aria-modal="true" aria-labelledby="edit-profile-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="edit-profile-title">Edit Profile</h3>
          <button type="button" class="modal-close" data-close="edit-profile-modal" aria-label="Close">×</button>
        </div>
        <form id="edit-profile-form">
          <label>Full name
            <input name="name" id="edit-name-input" placeholder="Your full name" required maxlength="80" />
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

    <!-- Logout Confirmation Modal -->
    <div class="modal-backdrop" id="logout-modal" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title" hidden>
      <div class="modal-card ps-logout-modal">
        <button type="button" class="modal-close ps-logout-close" data-close="logout-modal" aria-label="Close">×</button>
        <div class="ps-logout-icon">
          ${iconSvg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />')}
        </div>
        <h3 id="logout-modal-title">Logout?</h3>
        <p class="muted">You will be signed out of your PhotoAdda account.</p>
        <button type="button" class="auth-submit" id="logout-confirm-btn">Logout</button>
        <button type="button" class="home-btn home-btn-secondary" data-close="logout-modal" style="width:100%;justify-content:center">Cancel</button>
      </div>
    </div>

    <!-- Enhanced Profile Photo Editor (360° Rotate + Adjust + Crop + Filters) -->
    <div class="modal-backdrop" id="crop-modal" role="dialog" aria-modal="true" aria-labelledby="crop-modal-title" hidden>
      <div class="modal-card ed-card">
        <div class="modal-head">
          <h3 id="crop-modal-title">Edit Profile Photo</h3>
          <button type="button" class="modal-close" data-close="crop-modal" aria-label="Close">×</button>
        </div>

        <div class="ed-stage-wrap">
          <div class="crop-stage ed-stage" id="crop-stage" aria-label="Drag to reposition photo">
            <img id="crop-img" alt="Crop preview" />
            <div class="ed-grid" aria-hidden="true"></div>
            <div class="crop-mask"></div>
            <div class="crop-ring"></div>
          </div>
        </div>

        <!-- 360° Rotation Controls -->
        <div class="ed-rotate-bar">
          <div class="ed-rotate-head">
            <button type="button" class="ed-rot-btn" id="ed-rot-ccw" title="Rotate left 90°" aria-label="Rotate left 90 degrees">
              ${iconSvg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" />')}
            </button>
            <span class="ed-deg-label"><strong id="ed-deg-val">0°</strong> · 360°</span>
            <button type="button" class="ed-rot-btn" id="ed-rot-cw" title="Rotate right 90°" aria-label="Rotate right 90 degrees">
              ${iconSvg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" />')}
            </button>
          </div>
          <input type="range" class="ed-range ed-rot-range" id="ed-rotate" min="0" max="360" step="1" value="0" aria-label="Rotate photo 0 to 360 degrees" />
        </div>

        <!-- Editor Mode Tabs -->
        <div class="ed-tabs" role="tablist" aria-label="Photo edit tools">
          <button type="button" class="ed-tab active" data-ed-tab="adjust" role="tab" aria-selected="true">
            ${iconSvg('<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />')}
            <span>Adjust</span>
          </button>
          <button type="button" class="ed-tab" data-ed-tab="crop" role="tab" aria-selected="false">
            ${iconSvg('<path d="M6 2v14a2 2 0 0 0 2 2h14" /><path d="M18 22V8a2 2 0 0 0-2-2H2" />')}
            <span>Crop</span>
          </button>
          <button type="button" class="ed-tab" data-ed-tab="filters" role="tab" aria-selected="false">
            ${iconSvg('<circle cx="12" cy="9" r="5" /><circle cx="8.5" cy="15" r="5" /><circle cx="15.5" cy="15" r="5" />')}
            <span>Filters</span>
          </button>
        </div>

        <!-- Adjust Controls -->
        <div class="ed-panel" data-ed-panel="adjust">
          <div class="ed-slider-row">
            <span class="ed-slider-label">
              ${iconSvg('<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2" />')}
              Brightness
            </span>
            <input type="range" class="ed-range" id="ed-brightness" min="-50" max="50" step="1" value="0" aria-label="Brightness" />
            <span class="ed-slider-val" id="ed-brightness-val">0</span>
          </div>
          <div class="ed-slider-row">
            <span class="ed-slider-label">
              ${iconSvg('<circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" />')}
              Contrast
            </span>
            <input type="range" class="ed-range" id="ed-contrast" min="-50" max="50" step="1" value="0" aria-label="Contrast" />
            <span class="ed-slider-val" id="ed-contrast-val">0</span>
          </div>
          <div class="ed-slider-row">
            <span class="ed-slider-label">
              ${iconSvg('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />')}
              Saturation
            </span>
            <input type="range" class="ed-range" id="ed-saturation" min="-50" max="50" step="1" value="0" aria-label="Saturation" />
            <span class="ed-slider-val" id="ed-saturation-val">0</span>
          </div>
        </div>

        <!-- Crop / Zoom Controls -->
        <div class="ed-panel" data-ed-panel="crop" hidden>
          <div class="ed-slider-row">
            <span class="ed-slider-label">Zoom</span>
            <input type="range" class="ed-range" id="crop-zoom" min="1" max="3" step="0.02" value="1" aria-label="Zoom" />
            <span class="ed-slider-val" id="ed-zoom-val">1.0×</span>
          </div>
          <p class="muted" style="font-size:12px;text-align:center">Drag the image to position your face inside the circle.</p>
        </div>

        <!-- Filters Controls -->
        <div class="ed-panel" data-ed-panel="filters" hidden>
          <div class="ed-filters-grid">${filterButtons}</div>
        </div>

        <p class="error" id="crop-msg"></p>
        <div class="ed-actions">
          <button type="button" class="home-btn home-btn-secondary" id="ed-reset-btn">Reset</button>
          <button type="button" class="auth-submit ed-save-btn" id="crop-save-btn">Save Changes</button>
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
  const pageEl = document.getElementById("ps-page");
  const msg = document.getElementById("pf-msg");
  const nameEl = document.getElementById("p-name");
  const emailEl = document.getElementById("p-email");
  const avatarEl = document.getElementById("pf-avatar");
  const topAvatar = document.getElementById("pf-top-avatar");
  const panelEl = document.getElementById("ps-panel");
  const menuEl = document.getElementById("ps-menu");
  const mobileBackBtn = document.getElementById("ps-mobile-back");
  const storageText = document.getElementById("nav-storage-text");

  const editModal = document.getElementById("edit-profile-modal");
  const editForm = document.getElementById("edit-profile-form");
  const editInput = document.getElementById("edit-name-input");
  const editMsg = document.getElementById("edit-profile-msg");

  const pwModal = document.getElementById("password-modal");
  const pwForm = document.getElementById("password-form");
  const pwMsg = document.getElementById("password-msg");

  const logoutModal = document.getElementById("logout-modal");

  const avatarMenu = document.getElementById("pf-avatar-menu");
  const avViewBtn = document.getElementById("av-view");
  const avEditCurBtn = document.getElementById("av-edit-current");
  const avCameraBtn = document.getElementById("av-camera");
  const avUploadBtn = document.getElementById("av-upload");
  const avRemoveBtn = document.getElementById("av-remove");
  const avInputGallery = document.getElementById("av-input-gallery");
  const avInputCamera = document.getElementById("av-input-camera");

  const cropModal = document.getElementById("crop-modal");
  const cropStage = document.getElementById("crop-stage");
  const cropImg = document.getElementById("crop-img");
  const cropZoom = document.getElementById("crop-zoom");
  const edRotate = document.getElementById("ed-rotate");
  const edDegVal = document.getElementById("ed-deg-val");
  const edBrightness = document.getElementById("ed-brightness");
  const edBrightnessVal = document.getElementById("ed-brightness-val");
  const edContrast = document.getElementById("ed-contrast");
  const edContrastVal = document.getElementById("ed-contrast-val");
  const edSaturation = document.getElementById("ed-saturation");
  const edSaturationVal = document.getElementById("ed-saturation-val");
  const edZoomVal = document.getElementById("ed-zoom-val");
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
  let activeSection = "account";

  // Editor state
  const VIEWPORT = 260;
  let cropObjectUrl = null;
  const defaultEd = () => ({
    zoom: 1,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    filter: "normal",
    dragging: false,
    startX: 0,
    startY: 0,
  });
  let ed = defaultEd();

  const isAlive = () => document.body.contains(panelEl);

  emailEl.textContent = user.email;

  function syncIdentity() {
    nameEl.textContent = profileName || "No name set";
    const init = getInitials(profileName, user.email);
    renderAvatar(avatarEl, avatarUrl, init, profileName || "Profile photo");
    renderAvatar(topAvatar, avatarUrl, init, profileName || "Profile photo");
    topAvatar.title = profileName || user.email;
    avViewBtn.hidden = !avatarUrl;
    avEditCurBtn.hidden = !avatarUrl;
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

  function clampOffsets() {
    if (!cropImg.naturalWidth || !cropImg.naturalHeight) return;
    const baseScale = Math.max(VIEWPORT / cropImg.naturalWidth, VIEWPORT / cropImg.naturalHeight);
    const scale = baseScale * ed.zoom;
    const drawW = cropImg.naturalWidth * scale;
    const drawH = cropImg.naturalHeight * scale;
    // Allow slightly more drag freedom when rotated so corners stay reachable
    const maxDim = Math.max(drawW, drawH);
    const maxX = Math.max(60, (maxDim - VIEWPORT) / 2 + 40);
    const maxY = Math.max(60, (maxDim - VIEWPORT) / 2 + 40);
    ed.offsetX = Math.max(-maxX, Math.min(maxX, ed.offsetX));
    ed.offsetY = Math.max(-maxY, Math.min(maxY, ed.offsetY));
  }

  function syncEditorControls() {
    edRotate.value = String(ed.rotation);
    edDegVal.textContent = `${ed.rotation}°`;
    edBrightness.value = String(ed.brightness);
    edBrightnessVal.textContent = formatSigned(ed.brightness);
    edContrast.value = String(ed.contrast);
    edContrastVal.textContent = formatSigned(ed.contrast);
    edSaturation.value = String(ed.saturation);
    edSaturationVal.textContent = formatSigned(ed.saturation);
    cropZoom.value = String(ed.zoom);
    edZoomVal.textContent = `${Number(ed.zoom).toFixed(1)}×`;
    cropModal.querySelectorAll("[data-filter]").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === ed.filter);
    });
  }

  function applyEditorTransform() {
    if (!cropImg.naturalWidth || !cropImg.naturalHeight) return;
    clampOffsets();
    const baseScale = Math.max(VIEWPORT / cropImg.naturalWidth, VIEWPORT / cropImg.naturalHeight);
    const scale = baseScale * ed.zoom;
    cropImg.style.width = `${cropImg.naturalWidth * scale}px`;
    cropImg.style.height = `${cropImg.naturalHeight * scale}px`;
    cropImg.style.transform = `translate(calc(-50% + ${ed.offsetX}px), calc(-50% + ${ed.offsetY}px)) rotate(${ed.rotation}deg)`;
    cropImg.style.filter = buildAvatarFilter(ed);
  }

  function openEditorWithSrc(src, isObjectUrl = false) {
    closeAvatarMenu();
    say(cropMsg, "");
    ed = defaultEd();
    syncEditorControls();
    cropSaveBtn.disabled = false;
    cropSaveBtn.textContent = "Save Changes";

    if (isObjectUrl) cropObjectUrl = src;
    cropImg.onload = () => {
      applyEditorTransform();
      cropModal.hidden = false;
    };
    cropImg.onerror = () => {
      clearCropUrl();
      say(msg, "Could not load that image format.");
    };
    cropImg.crossOrigin = isObjectUrl ? null : "anonymous";
    cropImg.src = src;
  }

  function openEditorForFile(file) {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      say(msg, "Please choose a valid image file.");
      return;
    }
    clearCropUrl();
    const url = URL.createObjectURL(file);
    openEditorWithSrc(url, true);
  }

  async function openEditorForCurrent() {
    if (!avatarUrl) return;
    closeAvatarMenu();
    try {
      const res = await fetch(avatarUrl);
      if (!res.ok) throw new Error("Fetch failed");
      const blob = await res.blob();
      clearCropUrl();
      openEditorWithSrc(URL.createObjectURL(blob), true);
    } catch {
      say(msg, "Couldn't load current photo for editing. Choose a photo from your device instead.");
    }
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

  function makeRow(iconPaths, label, value, sub, actionEl) {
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
    if (actionEl) row.append(actionEl);
    return row;
  }

  function panelHeading(title, sub) {
    const head = document.createElement("div");
    head.className = "ps-panel-head";
    const h = document.createElement("h3");
    h.textContent = title;
    const p = document.createElement("p");
    p.textContent = sub;
    head.append(h, p);
    return head;
  }

  function renderAccountPanel() {
    panelEl.innerHTML = "";
    panelEl.append(panelHeading("Account Settings", "Manage your account, security and sign-in activity."));

    const infoTitle = document.createElement("h4");
    infoTitle.className = "ps-group-label";
    infoTitle.textContent = "Account Information";
    const infoCard = document.createElement("div");
    infoCard.className = "pf-card";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "home-btn home-btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", openEditProfile);

    infoCard.append(
      makeRow(
        '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />',
        "Full Name",
        profileName || "No name set",
        null,
        editBtn
      ),
      makeRow(
        '<rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />',
        "Email",
        user.email,
        user.email_confirmed_at ? `Verified · ${formatDateTime(user.email_confirmed_at)}` : "Unverified email",
        null
      )
    );

    const secTitle = document.createElement("h4");
    secTitle.className = "ps-group-label";
    secTitle.textContent = "Security";
    const secCard = document.createElement("div");
    secCard.className = "pf-card";

    const pwBtn = document.createElement("button");
    pwBtn.type = "button";
    pwBtn.className = "home-btn home-btn-secondary";
    pwBtn.textContent = "Change";
    pwBtn.addEventListener("click", openPasswordModal);

    secCard.append(
      makeRow(
        '<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
        "Change Password",
        "Email & password authentication",
        "Updates your Supabase Auth password.",
        pwBtn
      )
    );

    const actTitle = document.createElement("h4");
    actTitle.className = "ps-group-label";
    actTitle.textContent = "Sign-in Activity";
    const actCard = document.createElement("div");
    actCard.className = "pf-card";

    actCard.append(
      makeRow(
        '<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />',
        "Last Sign In",
        formatDateTime(user.last_sign_in_at),
        null,
        null
      ),
      makeRow(
        '<rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />',
        "Device",
        detectDevice(),
        "Detected from your current browser.",
        null
      )
    );

    panelEl.append(infoTitle, infoCard, secTitle, secCard, actTitle, actCard);
  }

  function renderPreferencesPanel() {
    panelEl.innerHTML = "";
    panelEl.append(panelHeading("Preferences", "Customize how PhotoAdda looks on your device."));

    const card = document.createElement("div");
    card.className = "pf-card";

    const current = localStorage.getItem("theme") || "";

    const gridWrap = document.createElement("div");
    gridWrap.style.padding = "12px 0 8px";
    const lbl = document.createElement("span");
    lbl.className = "pf-row-label";
    lbl.textContent = "Appearance Mode";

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
        renderPreferencesPanel();
      });
      grid.append(btn);
    });

    gridWrap.append(lbl, grid);
    card.append(gridWrap);
    panelEl.append(card);
  }

  function renderAboutPanel() {
    panelEl.innerHTML = "";
    panelEl.append(panelHeading("About PhotoAdda", "Storage, privacy and your current usage snapshot."));

    const card = document.createElement("div");
    card.className = "pf-card";

    card.append(
      makeRow(
        '<circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />',
        "Application",
        "PhotoAdda · Every Moment. One Place.",
        "Your private space to keep photos safe. No one can see your uploads unless you share them.",
        null
      ),
      makeRow(
        '<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />',
        "Your Uploads",
        photoCount === null ? "Unavailable" : (photoCount === 1 ? "1 photo" : `${photoCount} photos`),
        "Photos are compressed in browser.",
        null
      ),
      makeRow(
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />',
        "Events & Groups",
        groupCount === null ? "Unavailable" : (groupCount === 1 ? "1 event" : `${groupCount} events`),
        null,
        null
      ),
      makeRow(
        '<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />',
        "Privacy",

        null
      )
    );

    panelEl.append(card);
  }

  function renderFavoritesPanel() {
    panelEl.innerHTML = "";
    panelEl.append(panelHeading("Favorites", "Photos you've saved to revisit, download, or remove."));
    const card = document.createElement("div");
    card.className = "pf-card";
    card.style.padding = "16px";
    panelEl.append(card);
    renderFavoritesInto(card, msg);
  }

  function renderTrashPanel() {
    panelEl.innerHTML = "";
    panelEl.append(panelHeading("Trash", "Restore removed photos or delete them permanently."));
    const card = document.createElement("div");
    card.className = "pf-card";
    card.style.padding = "16px";
    panelEl.append(card);
    renderTrashInto(card, msg);
  }

  function renderPanel() {
    if (activeSection === "account") renderAccountPanel();
    else if (activeSection === "preferences") renderPreferencesPanel();
    else if (activeSection === "about") renderAboutPanel();
    else if (activeSection === "favorites") renderFavoritesPanel();
    else if (activeSection === "trash") renderTrashPanel();
  }

  function selectSection(section, drillMobile = false) {
    activeSection = section;
    menuEl.querySelectorAll(".ps-menu-row").forEach((b) => {
      b.classList.toggle("active", b.dataset.section === section);
    });
    renderPanel();
    if (drillMobile) {
      pageEl.dataset.mobileView = "detail";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // Wire menu & mobile back
  menuEl.querySelectorAll(".ps-menu-row").forEach((btn) => {
    btn.addEventListener("click", () => selectSection(btn.dataset.section, true));
  });
  mobileBackBtn.addEventListener("click", () => {
    pageEl.dataset.mobileView = "menu";
  });

  document.getElementById("pf-edit-btn").addEventListener("click", openEditProfile);
  document.getElementById("open-logout-btn").addEventListener("click", () => openModal(logoutModal));
  document.getElementById("logout-confirm-btn").addEventListener("click", async () => {
    await signOut();
    location.hash = "#/login";
  });

  // Avatar menu triggers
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

  avEditCurBtn.addEventListener("click", openEditorForCurrent);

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
    if (file) openEditorForFile(file);
  });

  avInputCamera.addEventListener("change", () => {
    const file = avInputCamera.files && avInputCamera.files[0];
    avInputCamera.value = "";
    if (file) openEditorForFile(file);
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
    renderPanel();
    say(msg, "Profile photo removed.", true);
  });

  // Editor tab switching
  cropModal.querySelectorAll("[data-ed-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.edTab;
      cropModal.querySelectorAll("[data-ed-tab]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      cropModal.querySelectorAll("[data-ed-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.edPanel !== target;
      });
    });
  });

  // Pointer drag inside crop stage
  cropStage.addEventListener("pointerdown", (e) => {
    ed.dragging = true;
    ed.startX = e.clientX - ed.offsetX;
    ed.startY = e.clientY - ed.offsetY;
    cropStage.setPointerCapture(e.pointerId);
  });
  cropStage.addEventListener("pointermove", (e) => {
    if (!ed.dragging) return;
    ed.offsetX = e.clientX - ed.startX;
    ed.offsetY = e.clientY - ed.startY;
    applyEditorTransform();
  });
  ["pointerup", "pointercancel"].forEach((ev) => {
    cropStage.addEventListener(ev, () => { ed.dragging = false; });
  });

  // 360° Rotation + +/- 90° buttons
  edRotate.addEventListener("input", () => {
    ed.rotation = Number(edRotate.value) || 0;
    edDegVal.textContent = `${ed.rotation}°`;
    applyEditorTransform();
  });
  document.getElementById("ed-rot-ccw").addEventListener("click", () => {
    ed.rotation = (ed.rotation + 270) % 360;
    syncEditorControls();
    applyEditorTransform();
  });
  document.getElementById("ed-rot-cw").addEventListener("click", () => {
    ed.rotation = (ed.rotation + 90) % 360;
    syncEditorControls();
    applyEditorTransform();
  });

  // Brightness, Contrast, Saturation, Zoom sliders
  edBrightness.addEventListener("input", () => {
    ed.brightness = Number(edBrightness.value) || 0;
    edBrightnessVal.textContent = formatSigned(ed.brightness);
    applyEditorTransform();
  });
  edContrast.addEventListener("input", () => {
    ed.contrast = Number(edContrast.value) || 0;
    edContrastVal.textContent = formatSigned(ed.contrast);
    applyEditorTransform();
  });
  edSaturation.addEventListener("input", () => {
    ed.saturation = Number(edSaturation.value) || 0;
    edSaturationVal.textContent = formatSigned(ed.saturation);
    applyEditorTransform();
  });
  cropZoom.addEventListener("input", () => {
    ed.zoom = Number(cropZoom.value) || 1;
    edZoomVal.textContent = `${ed.zoom.toFixed(1)}×`;
    applyEditorTransform();
  });

  // Filter presets
  cropModal.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ed.filter = btn.dataset.filter;
      syncEditorControls();
      applyEditorTransform();
    });
  });

  // Reset all adjustments
  document.getElementById("ed-reset-btn").addEventListener("click", () => {
    ed = defaultEd();
    syncEditorControls();
    applyEditorTransform();
  });

  // Save edited photo (upload + DB update + orphan cleanup + cache sync)
  cropSaveBtn.addEventListener("click", async () => {
    say(cropMsg, "");
    cropSaveBtn.disabled = true;
    cropSaveBtn.textContent = "Saving...";
    let newPath = null;
    try {
      const blob = await cropAvatar(cropImg, {
        viewportSize: VIEWPORT,
        zoom: ed.zoom,
        rotation: ed.rotation,
        offsetX: ed.offsetX,
        offsetY: ed.offsetY,
        brightness: ed.brightness,
        contrast: ed.contrast,
        saturation: ed.saturation,
        filter: ed.filter,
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
      renderPanel();
      say(msg, "Profile photo updated!", true);
    } catch (err) {
      say(cropMsg, err && err.message ? err.message : "Could not save profile photo.");
    } finally {
      cropSaveBtn.disabled = false;
      cropSaveBtn.textContent = "Save Changes";
    }
  });

  // Modal close / Escape / outside click cleanup
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });
  [editModal, pwModal, logoutModal, cropModal, avViewModal].forEach((m) => {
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
      closeModal(logoutModal);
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

  // Edit Name submit
  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(editMsg, "");
    const btn = editForm.querySelector('button[type="submit"]');
    const newName = editInput.value.trim();
    if (!newName) { say(editMsg, "Enter your full name."); return; }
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
    renderPanel();
    say(msg, "Profile updated.", true);
  });

  // Change Password submit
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
  renderPanel();

  const [profRes, groupsRes, photosRes] = await Promise.all([
    getProfile(user.id),
    listMyGroups(user.id),
    countMyPhotos(user.id),
  ]);

  if (!isAlive()) return;

  if (profRes.error) {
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
  }

  if (!photosRes.error && typeof photosRes.count === "number") {
    photoCount = photosRes.count;
    if (storageText) {
      storageText.textContent = photoCount === 1
        ? "1 upload in private bucket"
        : `${photoCount} uploads in private bucket`;
    }
  }

  setMyProfileCache(user.id, { name: profileName, avatarPath, avatarUrl });
  syncIdentity();
  renderPanel();
}
