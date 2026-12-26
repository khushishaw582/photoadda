import { state } from "../state.js";
import { listMyGroups, listGroupMembersByGroupIds, joinGroup, deleteGroup } from "../services/groups.js";
import { listRecentPhotos, listAllGroupPhotoPaths, removePhoto, createSignedUrls } from "../services/storage.js";
import { say } from "../utils/dom.js";
import { buildInviteLink } from "../utils/invite.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function renderSkeletonCards() {
  return `
    <div class="groups-grid" aria-busy="true" aria-label="Loading events">
      <div class="skeleton skeleton-group-card"></div>
      <div class="skeleton skeleton-group-card"></div>
      <div class="skeleton skeleton-group-card"></div>
    </div>`;
}

export function groupsPage() {
  return `
    <div class="groups-page">
      <header class="groups-title-row">
        <div>
          <h2>Events</h2>
          <p>Create, join and manage your photo events.</p>
        </div>
        <div class="groups-header-actions">
          <button type="button" class="home-btn home-btn-primary" id="open-create-btn">
            ${iconSvg('<path d="M12 5v14M5 12h14" />')}
            <span>Create Event</span>
          </button>
          <button type="button" class="home-btn home-btn-secondary" id="open-join-btn">
            ${iconSvg('<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" /><rect x="7" y="7" width="10" height="10" rx="1" />')}
            <span>Join with Code</span>
          </button>
        </div>
      </header>

      <div class="groups-search">
        ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
        <input id="group-search" type="search" placeholder="Search your events..." aria-label="Search your events" />
      </div>

      <div class="groups-tabs" role="tablist" aria-label="Event categories">
        <button type="button" class="groups-tab active" data-tab="mine" role="tab" aria-selected="true">My Events</button>
        <button type="button" class="groups-tab" data-tab="joined" role="tab" aria-selected="false">Joined</button>
      </div>

      <p class="error" id="grp-msg" style="margin-top:-6px"></p>
      <div id="group-list">${renderSkeletonCards()}</div>
    </div>

    <!-- Join Event Modal -->
    <div class="modal-backdrop" id="join-modal" role="dialog" aria-modal="true" aria-labelledby="join-modal-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="join-modal-title">Join with Code</h3>
          <button type="button" class="modal-close" data-close="join-modal" aria-label="Close">×</button>
        </div>
        <form id="join-form">
          <label>Invite code
            <input name="code" placeholder="Enter invite code" required />
          </label>
          <p class="error" id="join-msg"></p>
          <div class="modal-actions">
            <button type="button" class="home-btn home-btn-secondary" data-close="join-modal">Cancel</button>
            <button type="submit" class="home-btn home-btn-primary">Join</button>
          </div>
        </form>
      </div>
    </div>

    <!-- QR Invite Modal -->
    <div class="modal-backdrop" id="qr-modal" role="dialog" aria-modal="true" aria-labelledby="qr-modal-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="qr-modal-title">Invite via QR</h3>
          <button type="button" class="modal-close" data-close="qr-modal" aria-label="Close">×</button>
        </div>
        <div class="qr-modal-body" id="qr-modal-body"></div>
      </div>
    </div>

    <!-- Delete Event Confirmation Modal -->
    <div class="modal-backdrop" id="delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="delete-modal-title">Delete Event?</h3>
          <button type="button" class="modal-close" data-close="delete-modal" aria-label="Close">×</button>
        </div>
        <p class="muted" id="delete-modal-text">This will permanently delete this event, remove all members, and delete its photo records. This cannot be undone.</p>
        <p class="error" id="delete-msg"></p>
        <div class="modal-actions">
          <button type="button" class="home-btn home-btn-secondary" data-close="delete-modal">Cancel</button>
          <button type="button" class="home-btn home-btn-danger" id="delete-confirm-btn">Delete Event</button>
        </div>
      </div>
    </div>`;
}

export async function setupGroups() {
  const msg = document.getElementById("grp-msg");
  const list = document.getElementById("group-list");
  const searchInput = document.getElementById("group-search");
  const storageText = document.getElementById("nav-storage-text");

  const joinModal = document.getElementById("join-modal");
  const joinForm = document.getElementById("join-form");
  const joinMsg = document.getElementById("join-msg");

  const qrModal = document.getElementById("qr-modal");
  const qrTitle = document.getElementById("qr-modal-title");
  const qrBody = document.getElementById("qr-modal-body");

  const deleteModal = document.getElementById("delete-modal");
  const deleteText = document.getElementById("delete-modal-text");
  const deleteMsg = document.getElementById("delete-msg");
  const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

  let pendingDelete = null;   // group object awaiting confirmation

  let rows = [];              // group_members entries
  let photoStats = new Map(); // group_id -> { count, cover }
  let memberCounts = new Map(); // group_id -> unique member count
  let activeTab = "mine";     // "mine" (admin) | "joined" (non-admin)
  let query = "";
  let activeMenu = null;      // { menu, card }

  if (state.flash) {
    say(msg, state.flash.text, state.flash.ok);
    state.flash = null;
  }

  function closeMenus() {
    if (activeMenu) {
      activeMenu.menu.hidden = true;
      activeMenu.card.classList.remove("menu-open");
      activeMenu = null;
    }
  }

  function openModal(modal, focusInput) {
    closeMenus();
    modal.hidden = false;
    if (focusInput) setTimeout(() => focusInput.focus(), 0);
  }

  function closeModal(modal) {
    modal.hidden = true;
  }

  function openQrModal(group) {
    if (typeof window.qrcode === "undefined") {
      say(msg, "QR library did not load. Check internet.");
      return;
    }
    const link = buildInviteLink(group.invite_code);
    const qr = window.qrcode(0, "M");
    qr.addData(link);
    qr.make();

    qrTitle.textContent = "Join " + group.name;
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
    let copyTimer;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(link);
        copyBtn.textContent = "Copied!";
      } catch {
        copyBtn.textContent = "Copy failed";
      }
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (copyBtn.textContent = "Copy invite link"), 2000);
    });

    const cap = document.createElement("p");
    cap.className = "muted";
    cap.textContent = "Scan with a phone camera or share the link.";

    qrBody.append(img, pill, cap, copyBtn);
    openModal(qrModal);
  }

  function renderEmpty(heading, body, actionLabel, onAction) {
    const box = document.createElement("div");
    box.className = "empty-state";
    const ic = document.createElement("div");
    ic.className = "empty-state-icon";
    ic.innerHTML = iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />');
    const h = document.createElement("h4");
    h.textContent = heading;
    const p = document.createElement("p");
    p.textContent = body;
    box.append(ic, h, p);

    if (actionLabel && onAction) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "home-btn home-btn-primary";
      btn.textContent = actionLabel;
      btn.addEventListener("click", onAction);
      box.append(btn);
    }

    list.innerHTML = "";
    list.append(box);
  }

  function renderCards() {
    closeMenus();
    const q = query.trim().toLowerCase();

    const byTab = rows.filter((m) => {
      if (!m.groups) return false;
      const isAdmin = String(m.role || "").toLowerCase() === "admin";
      return activeTab === "mine" ? isAdmin : !isAdmin;
    });

    const filtered = q
      ? byTab.filter((m) =>
          m.groups.name.toLowerCase().includes(q) ||
          String(m.groups.invite_code || "").toLowerCase().includes(q)
        )
      : byTab;

    if (!rows.length) {
      renderEmpty(
        "No events yet",
        "Create your first event or join a friend's event with an invite code.",
        "Create Event",
        () => { location.hash = "#/create-event"; }
      );
      return;
    }

    if (!byTab.length) {
      renderEmpty(
        activeTab === "mine" ? "No events created by you" : "No joined events yet",
        activeTab === "mine"
          ? "Create an event to invite friends and share photos."
          : "Use an invite code or scan a QR code to join a friend's event.",
        activeTab === "mine" ? "Create Event" : "Join with Code",
        () => {
          if (activeTab === "mine") location.hash = "#/create-event";
          else openModal(joinModal, joinForm.elements.code);
        }
      );
      return;
    }

    if (!filtered.length) {
      renderEmpty("No matching events", "Try a different name or invite code.", "Clear search", () => {
        query = "";
        searchInput.value = "";
        renderCards();
      });
      return;
    }

    const grid = document.createElement("div");
    grid.className = "groups-grid";

    filtered.forEach((m) => {
      const g = m.groups;
      const st = photoStats.get(String(g.id)) || { count: 0, cover: null };
      const link = buildInviteLink(g.invite_code);

      const card = document.createElement("article");
      card.className = "group-card";

      const coverLink = document.createElement("a");
      coverLink.className = "group-card-cover-link";
      coverLink.href = "#/group/" + g.id;
      coverLink.setAttribute("aria-label", "Open " + g.name);

      if (st.cover) {
        const img = document.createElement("img");
        img.className = "group-card-cover";
        img.src = st.cover;
        img.alt = g.name + " cover photo";
        img.loading = "lazy";
        coverLink.append(img);
      } else {
        const ph = document.createElement("div");
        ph.className = "group-card-placeholder";
        ph.innerHTML = iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />');
        coverLink.append(ph);
      }

      const body = document.createElement("div");
      body.className = "group-card-body";

      const head = document.createElement("div");
      head.className = "group-card-head";

      const name = document.createElement("a");
      name.className = "group-card-name";
      name.href = "#/group/" + g.id;
      name.textContent = g.name;

      // Three-dot menu
      const menuWrap = document.createElement("div");
      menuWrap.className = "group-menu-wrap";

      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "group-more-btn";
      moreBtn.setAttribute("aria-label", "More options for " + g.name);
      moreBtn.setAttribute("aria-haspopup", "menu");
      moreBtn.innerHTML = iconSvg('<circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />');

      const menu = document.createElement("div");
      menu.className = "group-menu";
      menu.setAttribute("role", "menu");
      menu.hidden = true;

      const openLink = document.createElement("a");
      openLink.href = "#/group/" + g.id;
      openLink.setAttribute("role", "menuitem");
      openLink.innerHTML = iconSvg('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><path d="M15 3h6v6" /><path d="M10 14 21 3" />') + "<span>Open Event</span>";

      const qrItem = document.createElement("button");
      qrItem.type = "button";
      qrItem.setAttribute("role", "menuitem");
      qrItem.innerHTML = iconSvg('<rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2" />') + "<span>Show QR Code</span>";
      qrItem.addEventListener("click", () => openQrModal(g));

      const copyItem = document.createElement("button");
      copyItem.type = "button";
      copyItem.setAttribute("role", "menuitem");
      copyItem.innerHTML = iconSvg('<rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />') + "<span>Copy Invite Link</span>";
      copyItem.addEventListener("click", async () => {
        closeMenus();
        try {
          await navigator.clipboard.writeText(link);
          say(msg, `Invite link copied for ${g.name}.`, true);
        } catch {
          say(msg, "Could not copy invite link.");
        }
      });

      const uploadLink = document.createElement("a");
      uploadLink.href = "#/upload";
      uploadLink.setAttribute("role", "menuitem");
      uploadLink.innerHTML = iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />') + "<span>Upload Photos</span>";

      menu.append(openLink, qrItem, copyItem, uploadLink);

      if (String(m.role || "").toLowerCase() === "admin") {
        const delItem = document.createElement("button");
        delItem.type = "button";
        delItem.className = "danger";
        delItem.setAttribute("role", "menuitem");
        delItem.innerHTML = iconSvg('<path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />') + "<span>Delete Event</span>";
        delItem.addEventListener("click", () => {
          pendingDelete = g;
          say(deleteMsg, "");
          deleteText.textContent = `Permanently delete "${g.name}"? All members and photo records in this event will be removed. This cannot be undone.`;
          deleteConfirmBtn.disabled = false;
          deleteConfirmBtn.textContent = "Delete Event";
          openModal(deleteModal);
        });
        menu.append(delItem);
      }

      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isSame = activeMenu && activeMenu.menu === menu;
        closeMenus();
        if (!isSame) {
          menu.hidden = false;
          card.classList.add("menu-open");
          activeMenu = { menu, card };
        }
      });

      menuWrap.append(moreBtn, menu);
      head.append(name, menuWrap);

      const badge = document.createElement("span");
      badge.className = "group-role-badge";
      badge.textContent = m.role || "member";

      const meta = document.createElement("div");
      meta.className = "group-card-meta";
      const memberCount = memberCounts.get(String(g.id));
      const photoLabel = st.count === 1 ? "1 photo" : `${st.count} photos`;
      if (typeof memberCount === "number") {
        const iconWrap = document.createElement("span");
        iconWrap.innerHTML = iconSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />');
        iconWrap.style.display = "inline-flex";
        const memberLabel = memberCount === 1 ? "1 member" : `${memberCount} members`;
        const text = document.createElement("span");
        text.textContent = `${memberLabel} · ${photoLabel}`;
        meta.append(iconWrap, text);
      } else {
        meta.textContent = photoLabel;
      }

      body.append(head, badge, meta);
      card.append(coverLink, body);
      grid.append(card);
    });

    list.innerHTML = "";
    list.append(grid);
  }

  async function load() {
    const [groupsRes, photosRes] = await Promise.all([
      listMyGroups(state.currentUser.id),
      listRecentPhotos(100),
    ]);

    if (!document.body.contains(list)) return;

    if (groupsRes.error) {
      list.innerHTML = "";
      say(msg, groupsRes.error.message);
      return;
    }

    rows = (groupsRes.data || []).filter((m) => m.groups);
    photoStats = new Map();
    memberCounts = new Map();

    // Count unique members per group using existing group_members relationship
    const groupIds = rows.map((m) => m.groups.id);
    if (groupIds.length) {
      const { data: memberRows, error: memErr } = await listGroupMembersByGroupIds(groupIds);
      if (!memErr && memberRows) {
        const sets = new Map();
        memberRows.forEach((mr) => {
          const gid = String(mr.group_id);
          if (!sets.has(gid)) sets.set(gid, new Set());
          sets.get(gid).add(mr.user_id);
        });
        sets.forEach((set, gid) => memberCounts.set(gid, set.size));
      }
    }

    if (!photosRes.error && photosRes.data && photosRes.data.length) {
      const raw = photosRes.data;
      if (storageText) {
        storageText.textContent = raw.length === 1
          ? "1 photo in private bucket"
          : `${raw.length} photos in private bucket`;
      }

      // Sign only the newest cover photo per group to keep requests light
      const coverPaths = [];
      const coverGroupIds = [];
      raw.forEach((p) => {
        const key = String(p.group_id);
        const entry = photoStats.get(key) || { count: 0, cover: null };
        entry.count++;
        if (!entry.cover && p.file_path) {
          entry.cover = "pending";
          coverPaths.push(p.file_path);
          coverGroupIds.push(key);
        }
        photoStats.set(key, entry);
      });

      if (coverPaths.length) {
        const { data: urls } = await createSignedUrls(coverPaths, 3600);
        if (urls) {
          urls.forEach((u, i) => {
            const entry = photoStats.get(coverGroupIds[i]);
            if (entry) entry.cover = u && u.signedUrl ? u.signedUrl : null;
          });
        }
      }
    }

    const hasMine = rows.some((m) => String(m.role || "").toLowerCase() === "admin");
    const hasJoined = rows.some((m) => String(m.role || "").toLowerCase() !== "admin");
    if (!hasMine && hasJoined && activeTab === "mine") {
      activeTab = "joined";
      syncTabs();
    }

    renderCards();
  }

  function syncTabs() {
    document.querySelectorAll(".groups-tab").forEach((btn) => {
      const active = btn.dataset.tab === activeTab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  document.getElementById("open-create-btn").addEventListener("click", () => {
    location.hash = "#/create-event";
  });

  document.getElementById("open-join-btn").addEventListener("click", () => {
    say(joinMsg, "");
    joinForm.reset();
    openModal(joinModal, joinForm.elements.code);
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [joinModal, qrModal, deleteModal].forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  const onDocClick = () => closeMenus();
  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      closeMenus();
      closeModal(joinModal);
      closeModal(qrModal);
      closeModal(deleteModal);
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

  document.querySelectorAll(".groups-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      syncTabs();
      renderCards();
    });
  });

  searchInput.addEventListener("input", () => {
    query = searchInput.value;
    renderCards();
  });

  joinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(joinMsg, "");
    const btn = joinForm.querySelector('button[type="submit"]');
    const code = new FormData(joinForm).get("code").trim();
    if (!code) { say(joinMsg, "Enter an invite code."); return; }
    btn.disabled = true;
    btn.textContent = "Joining...";
    const { error } = await joinGroup(code);
    btn.disabled = false;
    btn.textContent = "Join";
    if (error) { say(joinMsg, error.message); return; }
    joinForm.reset();
    closeModal(joinModal);
    say(msg, "Joined event!", true);
    load();
  });

  deleteConfirmBtn.addEventListener("click", async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    say(deleteMsg, "");
    deleteConfirmBtn.disabled = true;
    deleteConfirmBtn.textContent = "Deleting...";

    // Collect photo paths owned by current admin before cascade removes DB rows
    let myPaths = [];
    const pathRes = await listAllGroupPhotoPaths(target.id);
    if (!pathRes.error && pathRes.data) {
      myPaths = pathRes.data
        .filter((p) => p.uploader_id === state.currentUser.id && p.file_path)
        .map((p) => p.file_path);
    }

    const { error } = await deleteGroup(target.id);
    if (error) {
      deleteConfirmBtn.disabled = false;
      deleteConfirmBtn.textContent = "Delete Event";
      const missingRpc = error.code === "PGRST202" || /delete_group|could not find the function/i.test(error.message || "");
      say(
        deleteMsg,
        missingRpc
          ? "Delete Event isn't enabled in Supabase yet. Run the delete_group SQL function in Supabase SQL Editor first."
          : (error.message || "Could not delete event.")
      );
      return;
    }

    if (myPaths.length) {
      await removePhoto(myPaths);
    }

    pendingDelete = null;
    closeModal(deleteModal);
    say(msg, `Deleted "${target.name}".`, true);
    load();
  });

  load();
}
