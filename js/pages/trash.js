import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import {
  listTrashedPhotos,
  restorePhoto,
  deletePhotoRecord,
  removePhoto,
  createSignedUrls,
} from "../services/storage.js";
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

export function trashPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>Trash</h2>
          <p>Restore removed photos or delete them permanently.</p>
        </div>
        <div class="dash-top-actions" style="justify-content:flex-end">
          <a href="#/profile" class="home-avatar" id="tr-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <p class="error" id="tr-msg" style="margin-top:-8px"></p>
      <div id="tr-content" class="dash-section-card">
        <p class="muted">Checking Trash...</p>
      </div>
    </div>`;
}

export async function renderTrashInto(container, msgEl) {
  const isAlive = () => document.body.contains(container);

  function renderSetupCard() {
    container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "empty-state";
    box.innerHTML = `
      <div class="empty-state-icon">${iconSvg('<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />')}</div>
      <h4>Trash isn't enabled in Supabase yet</h4>
      <p>Right now, removing a photo deletes it immediately. Run the Trash SQL setup (adds <code>photos.deleted_at</code> &amp; update RLS) in Supabase SQL Editor to enable soft delete and restore.</p>
      <a href="#/feed" class="home-btn home-btn-secondary">Back to Dashboard</a>`;
    container.append(box);
  }

  function renderList(items) {
    container.innerHTML = "";
    if (!items.length) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.innerHTML = `
        <div class="empty-state-icon">${iconSvg('<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />')}</div>
        <h4>Trash is empty</h4>
        <p>Deleted photos will appear here for recovery before permanent removal.</p>
        <a href="#/feed" class="home-btn home-btn-secondary">Back to Dashboard</a>`;
      container.append(box);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "photo-list";
    items.forEach((p) => {
      const row = document.createElement("div");
      row.className = "photo-list-item";

      const img = document.createElement("img");
      img.className = "photo-list-thumb";
      if (p.url) img.src = p.url;
      img.alt = p.groupName + " deleted photo";

      const info = document.createElement("div");
      info.className = "photo-list-info";
      const gl = document.createElement("span");
      gl.className = "photo-list-group";
      gl.textContent = p.groupName;
      const dt = document.createElement("span");
      dt.className = "photo-list-date";
      dt.textContent = p.deleted_at ? `Deleted ${formatDate(p.deleted_at)}` : "Deleted photo";
      info.append(gl, dt);

      const restoreBtn = document.createElement("button");
      restoreBtn.type = "button";
      restoreBtn.className = "home-btn home-btn-secondary";
      restoreBtn.textContent = "Restore";
      restoreBtn.addEventListener("click", async () => {
        const { error } = await restorePhoto(p.id);
        if (error) { say(msgEl, error.message); return; }
        say(msgEl, "Photo restored.", true);
        load();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "home-btn home-btn-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!confirm("Permanently delete this photo? This cannot be undone.")) return;
        const { error } = await deletePhotoRecord(p.id);
        if (error) { say(msgEl, error.message); return; }
        await removePhoto([p.file_path]);
        say(msgEl, "Photo permanently deleted.", true);
        load();
      });

      row.append(img, info, restoreBtn, delBtn);
      wrap.append(row);
    });
    container.append(wrap);
  }

  async function load() {
    container.innerHTML = '<p class="muted">Checking Trash...</p>';
    const { data, error } = await listTrashedPhotos();
    if (!isAlive()) return;
    if (error) {
      if (error.code === "42703" || /deleted_at/i.test(error.message || "")) {
        renderSetupCard();
      } else {
        say(msgEl, error.message);
        container.innerHTML = "";
      }
      return;
    }

    const rows = data || [];
    if (!rows.length) {
      renderList([]);
      return;
    }

    const { data: urls } = await createSignedUrls(
      rows.map((p) => p.file_path),
      3600
    );
    if (!isAlive()) return;

    const items = rows.map((p, i) => ({
      ...p,
      groupName: p.groups ? p.groups.name : "Event",
      url: urls && urls[i] && urls[i].signedUrl ? urls[i].signedUrl : null,
    }));
    renderList(items);
  }

  load();
}

export async function setupTrash() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("tr-avatar");
  const msg = document.getElementById("tr-msg");
  const content = document.getElementById("tr-content");

  const isAlive = () => document.body.contains(content);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  renderTrashInto(content, msg);
}
