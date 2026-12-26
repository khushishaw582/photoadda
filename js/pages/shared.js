import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import {
  listMyGroups,
  listGroupMembersByGroupIds,
  getProfilesByIds,
} from "../services/groups.js";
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

export function sharedPage() {
  return `
    <div class="dash">
      <header class="dash-topbar">
        <div class="dash-greeting">
          <h2>Shared Albums</h2>
          <p>Events you joined or share with friends and family.</p>
        </div>
        <div class="dash-top-actions">
          <div class="home-search dash-search">
            ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
            <input id="sh-search" type="search" placeholder="Search shared albums..." aria-label="Search shared albums" />
          </div>
          <a href="#/profile" class="home-avatar" id="sh-avatar" aria-label="Profile">?</a>
        </div>
      </header>

      <div class="gallery-toolbar">
        <a href="#/groups" class="home-btn home-btn-primary">
          ${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" />')}
          <span>Join or Manage Events</span>
        </a>
      </div>

      <p class="error" id="sh-msg" style="margin-top:-8px"></p>
      <div id="sh-list" class="dash-section-card">
        <p class="muted">Loading shared albums...</p>
      </div>
    </div>`;
}

export async function setupShared() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("sh-avatar");
  const searchInput = document.getElementById("sh-search");
  const msg = document.getElementById("sh-msg");
  const listEl = document.getElementById("sh-list");

  let shared = [];
  let query = "";

  const isAlive = () => document.body.contains(listEl);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => {});

  function render() {
    listEl.innerHTML = "";
    const q = query.trim().toLowerCase();
    const visible = q ? shared.filter((g) => g.name.toLowerCase().includes(q)) : shared;

    if (!shared.length) {
      const box = document.createElement("div");
      box.className = "empty-state";
      box.innerHTML = `
        <div class="empty-state-icon">${iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />')}</div>
        <h4>No shared albums yet</h4>
        <p>Invite friends into an event or join someone's album using an invite code.</p>
        <a href="#/groups" class="home-btn home-btn-primary">Go to Events</a>`;
      listEl.append(box);
      return;
    }

    if (!visible.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No shared albums match your search.";
      listEl.append(p);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "dash-shared-grid";

    visible.forEach((g) => {
      const card = document.createElement("a");
      card.className = "dash-shared-card";
      card.href = "#/group/" + g.id;

      const thumb = document.createElement("div");
      thumb.className = "dash-shared-thumb";
      if (g.cover) {
        const img = document.createElement("img");
        img.src = g.cover;
        img.alt = g.name + " cover";
        img.loading = "lazy";
        thumb.append(img);
      } else {
        thumb.innerHTML = iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />');
      }

      const info = document.createElement("div");
      info.className = "dash-shared-info";
      const name = document.createElement("span");
      name.className = "dash-shared-name";
      name.textContent = g.name;
      const sub = document.createElement("span");
      sub.className = "dash-shared-sub";
      const parts = [];
      if (g.creator) parts.push(`Shared by ${g.creator}`);
      parts.push(g.members === 1 ? "1 member" : `${g.members} members`);
      if (g.photos) parts.push(g.photos === 1 ? "1 photo" : `${g.photos} photos`);
      sub.textContent = parts.join(" · ");
      info.append(name, sub);

      card.append(thumb, info);
      grid.append(card);
    });

    listEl.append(grid);
  }

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    render();
  });

  const [groupsRes, photosRes] = await Promise.all([
    listMyGroups(user.id),
    listRecentPhotos(100),
  ]);
  if (!isAlive()) return;
  if (groupsRes.error) {
    say(msg, groupsRes.error.message);
    listEl.innerHTML = "";
    return;
  }

  const allGroups = (groupsRes.data || [])
    .filter((m) => m.groups)
    .map((m) => ({ ...m.groups, role: m.role || "member" }));

  const gIds = allGroups.map((g) => g.id);
  const creatorIds = Array.from(new Set(allGroups.map((g) => g.created_by).filter(Boolean)));
  const [memRes, profRes] = await Promise.all([
    gIds.length ? listGroupMembersByGroupIds(gIds) : Promise.resolve({ data: [] }),
    creatorIds.length ? getProfilesByIds(creatorIds) : Promise.resolve({ data: [] }),
  ]);
  if (!isAlive()) return;

  const memberCounts = new Map();
  if (memRes && memRes.data) {
    const sets = new Map();
    memRes.data.forEach((r) => {
      const k = String(r.group_id);
      if (!sets.has(k)) sets.set(k, new Set());
      sets.get(k).add(r.user_id);
    });
    sets.forEach((s, k) => memberCounts.set(k, s.size));
  }

  const creatorNames = new Map();
  if (profRes && profRes.data) {
    profRes.data.forEach((pr) => {
      if (pr.name) creatorNames.set(pr.id, pr.name);
    });
  }

  // Cover photo & counts from recent photos
  const photoCounts = new Map();
  const coverPaths = new Map();
  (photosRes.data || []).forEach((p) => {
    const k = String(p.group_id);
    photoCounts.set(k, (photoCounts.get(k) || 0) + 1);
    if (!coverPaths.has(k)) coverPaths.set(k, p.file_path);
  });

  const filtered = allGroups.filter((g) => {
    const mc = memberCounts.get(String(g.id)) || 1;
    return g.role !== "admin" || mc > 1;
  });

  const pathsToSign = filtered.map((g) => coverPaths.get(String(g.id))).filter(Boolean);
  const urlByPath = new Map();
  if (pathsToSign.length) {
    const { data: signed } = await createSignedUrls(pathsToSign, 3600);
    if (signed) {
      pathsToSign.forEach((p, i) => {
        if (signed[i] && signed[i].signedUrl) urlByPath.set(p, signed[i].signedUrl);
      });
    }
  }
  if (!isAlive()) return;

  shared = filtered.map((g) => {
    const k = String(g.id);
    const cp = coverPaths.get(k);
    return {
      ...g,
      members: memberCounts.get(k) || 1,
      photos: photoCounts.get(k) || 0,
      cover: cp ? urlByPath.get(cp) || null : null,
      creator: g.created_by && g.created_by !== user.id ? creatorNames.get(g.created_by) || "" : "",
    };
  });

  render();
}
