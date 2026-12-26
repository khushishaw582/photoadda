import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { listMyGroups } from "../services/groups.js";
import { countMyPhotos, listRecentPhotos } from "../services/storage.js";
import { renderAvatar } from "../utils/dom.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

export function storagePage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>Storage</h2>
          <p>Real upload counts and private bucket details from Supabase.</p>
        </div>
        <div class="dash-top-actions" style="justify-content:flex-end">
          <a href="#/profile" class="home-avatar" id="st-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <section class="dash-stats-row" aria-label="Storage stats">
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="st-mine">—</div>
            <div class="dash-stat-label">Uploaded by You</div>
          </div>
        </div>
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="st-total">—</div>
            <div class="dash-stat-label">Event Photos</div>
          </div>
        </div>
        <div class="dash-stat-card">
          <div class="dash-stat-icon">
            ${iconSvg('<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />')}
          </div>
          <div>
            <div class="dash-stat-value" id="st-events">—</div>
            <div class="dash-stat-label">Events</div>
          </div>
        </div>
        <a href="#/upload" class="dash-create-btn" style="text-decoration:none">
          ${iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />')}
          <span>Upload Photos</span>
        </a>
      </section>

      <section class="pf-card">
        <div class="pf-row">
          <div class="pf-row-left">
            <div class="pf-row-icon">${iconSvg('<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />')}</div>
            <div class="pf-row-meta">
              <span class="pf-row-label">photos bucket</span>
              <span class="pf-row-value">Private · Max 10 MB per file</span>
              <span class="pf-row-sub">Allowed MIME types: JPEG, PNG, WEBP. Served via 1-hour signed URLs scoped by event membership RLS.</span>
            </div>
          </div>
        </div>
        <div class="pf-row">
          <div class="pf-row-left">
            <div class="pf-row-icon">${iconSvg('<circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66" />')}</div>
            <div class="pf-row-meta">
              <span class="pf-row-label">avatars bucket</span>
              <span class="pf-row-value">Private · 512×512 JPEG crop</span>
              <span class="pf-row-sub">Users can only upload, update, or delete inside their own folder.</span>
            </div>
          </div>
        </div>
        <div class="pf-row">
          <div class="pf-row-left">
            <div class="pf-row-icon">${iconSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />')}</div>
            <div class="pf-row-meta">
              <span class="pf-row-label">Byte Usage &amp; Quota</span>
              <span class="pf-row-value">Not exposed to client</span>
              <span class="pf-row-sub">Exact GB usage and total quota limits require a backend RPC or Supabase Dashboard check.</span>
            </div>
          </div>
          <a href="#/my-photos" class="home-btn home-btn-secondary">View My Photos</a>
        </div>
      </section>
    </div>`;
}

export async function setupStorage() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("st-avatar");
  const mineEl = document.getElementById("st-mine");
  const totalEl = document.getElementById("st-total");
  const eventsEl = document.getElementById("st-events");
  const storageText = document.getElementById("nav-storage-text");

  const isAlive = () => document.body.contains(mineEl);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  const [mineRes, recentRes, groupsRes] = await Promise.all([
    countMyPhotos(user.id),
    listRecentPhotos(100),
    listMyGroups(user.id),
  ]);
  if (!isAlive()) return;

  if (!mineRes.error && typeof mineRes.count === "number") {
    mineEl.textContent = String(mineRes.count);
  }
  if (!recentRes.error && recentRes.data) {
    const n = recentRes.data.length;
    totalEl.textContent = String(n);
    if (storageText) {
      storageText.textContent = n === 1
        ? "1 photo in private bucket"
        : `${n} photos in private bucket`;
    }
  }
  if (!groupsRes.error && groupsRes.data) {
    eventsEl.textContent = String(groupsRes.data.filter((m) => m.groups).length);
  }
}
