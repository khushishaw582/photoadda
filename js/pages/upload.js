import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { listMyGroups } from "../services/groups.js";
import { uploadPhoto, insertPhotoRecord, removePhoto } from "../services/storage.js";
import { renderAvatar } from "../utils/dom.js";
import { compress } from "../utils/image.js";

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function uploadPage() {
  return `
    <div class="upload-page">
      <header class="home-header">
        <div class="home-search">
          ${iconSvg('<circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />')}
          <input id="upload-search" type="search" placeholder="Search selected files or events..." aria-label="Search selected files or events" />
        </div>
        <a href="#/profile" class="home-avatar" id="upload-avatar" aria-label="Profile">?</a>
      </header>

      <div class="upload-heading">
        <h2>Upload Photos</h2>
        <p>Add your memories and share them with your events.</p>
      </div>

      <div class="dropzone" id="dropzone" role="button" tabindex="0" aria-label="Drag and drop photos here or click to browse">
        <svg class="dropzone-accent" viewBox="0 0 80 80" aria-hidden="true">
          <g transform="rotate(10 42 40)">
            <rect x="18" y="14" width="48" height="44" rx="8" fill="#FFFBF7" stroke="#E0D0C0" stroke-width="2" />
            <rect x="23" y="19" width="38" height="28" rx="4" fill="#EAD6C2" />
            <circle cx="34" cy="29" r="4" fill="#FFF4E3" />
            <path d="M23 41 L35 30 L45 39 L53 33 L61 42 L61 47 L23 47 Z" fill="#7B4B2A" opacity="0.82" />
          </g>
        </svg>
        <div class="dropzone-icon">
          ${iconSvg('<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24" /><path d="M12 12v9" /><path d="m16 16-4-4-4 4" />')}
        </div>
        <h3>Drag &amp; drop photos here</h3>
        <p class="dropzone-sub">Or click to browse</p>
        <p class="dropzone-note">Supports browser image formats (JPG, PNG, WEBP, etc.) — auto-resized to max 1600px JPEG. No fixed client-side file-size cap configured.</p>
        <button type="button" class="home-btn home-btn-primary" id="choose-files-btn">
          ${iconSvg('<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />')}
          <span>Choose Files</span>
        </button>
        <input type="file" id="upload-input" accept="image/*" multiple hidden />
      </div>

      <section class="upload-dest">
        <label class="upload-dest-label" for="upload-group">Upload to</label>
        <div class="upload-dest-row">
          <div class="upload-dest-select-wrap">
            ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
            <select id="upload-group" disabled>
              <option value="">Loading events...</option>
            </select>
          </div>
          <a href="#/groups" class="home-btn home-btn-secondary">Back to Events</a>
        </div>
        <p class="upload-dest-hint" id="upload-dest-hint">My Photos (Personal) is disabled until nullable group_id &amp; Storage RLS policies are confirmed in Supabase.</p>
      </section>

      <div id="upload-banner" class="upload-banner" hidden></div>

      <section id="upload-queue-section" hidden>
        <div class="upload-queue-head">
          <h3 id="upload-count">Selected Files (0)</h3>
          <button type="button" class="upload-link-btn" id="clear-all-btn">Clear All</button>
        </div>
        <div class="upload-grid" id="upload-grid"></div>
      </section>

      <div class="upload-actions">
        <button type="button" class="home-btn home-btn-primary upload-submit" id="upload-submit" disabled>
          ${iconSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" />')}
          <span id="upload-submit-label">Upload Photos</span>
        </button>
      </div>
    </div>`;
}

export async function setupUpload() {
  const dropzone = document.getElementById("dropzone");
  const chooseBtn = document.getElementById("choose-files-btn");
  const input = document.getElementById("upload-input");
  const groupSelect = document.getElementById("upload-group");
  const destHint = document.getElementById("upload-dest-hint");
  const searchInput = document.getElementById("upload-search");
  const avatarEl = document.getElementById("upload-avatar");
  const banner = document.getElementById("upload-banner");
  const queueSection = document.getElementById("upload-queue-section");
  const countEl = document.getElementById("upload-count");
  const clearBtn = document.getElementById("clear-all-btn");
  const grid = document.getElementById("upload-grid");
  const submitBtn = document.getElementById("upload-submit");
  const submitLabel = document.getElementById("upload-submit-label");

  let groups = [];
  let items = []; // { id, file, url, status, progress, error }
  let isUploading = false;
  let searchQuery = "";
  let nextId = 1;

  // Populate user avatar (real signed photo if set, else initials)
  renderAvatar(avatarEl, null, getInitials("", state.currentUser.email), "Profile photo");
  getMyProfileCached(state.currentUser.id).then((prof) => {
    if (!document.body.contains(avatarEl) || !prof) return;
    renderAvatar(
      avatarEl,
      prof.avatarUrl,
      getInitials(prof.name, state.currentUser.email),
      prof.name || "Profile photo"
    );
    avatarEl.title = prof.name || state.currentUser.email;
  }).catch(() => {});

  function showBanner(text, ok, linkHref, linkLabel) {
    banner.hidden = false;
    banner.className = "upload-banner " + (ok ? "ok" : "error");
    banner.innerHTML = "";
    const span = document.createElement("span");
    span.textContent = text;
    banner.append(span);
    if (linkHref) {
      const a = document.createElement("a");
      a.href = linkHref;
      a.textContent = linkLabel;
      banner.append(a);
    }
  }

  function hideBanner() {
    banner.hidden = true;
    banner.innerHTML = "";
  }

  function revokeItem(item) {
    if (item.url) {
      URL.revokeObjectURL(item.url);
      item.url = null;
    }
  }

  function isAlive() {
    return document.body.contains(grid);
  }

  function renderGroupOptions() {
    const prev = groupSelect.value;
    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? groups.filter((g) => g.name.toLowerCase().includes(q)) : groups;

    groupSelect.innerHTML = "";

    const personal = document.createElement("option");
    personal.value = "";
    personal.disabled = true;
    personal.textContent = "My Photos (Personal) — requires DB/RLS update";
    groupSelect.append(personal);

    if (!groups.length) {
      groupSelect.disabled = true;
      destHint.textContent = "You have no events yet. Create or join an event first, then upload photos to it.";
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No events yet — create one first";
      opt.selected = true;
      groupSelect.append(opt);
      updateSubmitState();
      return;
    }

    if (!filtered.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No matching events";
      opt.selected = true;
      groupSelect.append(opt);
      groupSelect.disabled = false;
      updateSubmitState();
      return;
    }

    filtered.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      groupSelect.append(opt);
    });

    if (prev && filtered.some((g) => String(g.id) === String(prev))) {
      groupSelect.value = prev;
    } else {
      groupSelect.value = filtered[0].id;
    }
    groupSelect.disabled = isUploading;
    destHint.textContent = "Photos upload to the selected private event bucket and are served with 1-hour signed URLs. My Photos (Personal) requires confirming nullable group_id & RLS in Supabase.";
    updateSubmitState();
  }

  function updateSubmitState() {
    const pendingCount = items.filter((i) => i.status === "ready" || i.status === "failed").length;
    const hasGroup = Boolean(groupSelect.value);
    submitBtn.disabled = isUploading || !pendingCount || !hasGroup;
    clearBtn.disabled = isUploading || !items.length;
    input.disabled = isUploading;
    chooseBtn.disabled = isUploading;

    if (isUploading) {
      submitLabel.textContent = "Uploading...";
    } else if (pendingCount > 0) {
      const word = pendingCount === 1 ? "Photo" : "Photos";
      submitLabel.textContent = `Upload ${pendingCount} ${word}`;
    } else {
      submitLabel.textContent = "Upload Photos";
    }
  }

  function statusLabel(item) {
    if (item.status === "ready") return "Ready";
    if (item.status === "compressing") return "Compressing...";
    if (item.status === "uploading") return "Uploading...";
    if (item.status === "saving") return "Saving...";
    if (item.status === "done") return "Uploaded";
    if (item.status === "failed") return "Failed";
    return "";
  }

  function renderQueue() {
    if (!items.length) {
      queueSection.hidden = true;
      grid.innerHTML = "";
      updateSubmitState();
      return;
    }

    queueSection.hidden = false;
    countEl.textContent = `Selected Files (${items.length})`;
    const q = searchQuery.trim().toLowerCase();
    const visible = q
      ? items.filter((i) => i.file.name.toLowerCase().includes(q))
      : items;

    grid.innerHTML = "";
    if (!visible.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No selected files match your search.";
      grid.append(p);
      updateSubmitState();
      return;
    }

    visible.forEach((item) => {
      const card = document.createElement("div");
      card.className = "upload-item" + (item.status === "done" ? " done" : item.status === "failed" ? " failed" : "");

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "upload-thumb-wrap";
      const img = document.createElement("img");
      img.className = "upload-thumb";
      img.src = item.url;
      img.alt = item.file.name;
      thumbWrap.append(img);

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "upload-remove";
      rmBtn.textContent = "×";
      rmBtn.setAttribute("aria-label", "Remove " + item.file.name);
      rmBtn.disabled = isUploading && ["compressing", "uploading", "saving"].includes(item.status);
      rmBtn.addEventListener("click", () => {
        revokeItem(item);
        items = items.filter((x) => x.id !== item.id);
        renderQueue();
      });
      thumbWrap.append(rmBtn);

      const meta = document.createElement("div");
      meta.className = "upload-meta";

      const name = document.createElement("div");
      name.className = "upload-filename";
      name.textContent = item.file.name;
      name.title = item.file.name;

      const sizeRow = document.createElement("div");
      sizeRow.className = "upload-size-row";
      const size = document.createElement("span");
      size.textContent = formatSize(item.file.size);
      const st = document.createElement("span");
      st.className = "upload-status" + (item.status === "done" ? " ok" : item.status === "failed" ? " error" : "");
      st.textContent = statusLabel(item);
      sizeRow.append(size, st);

      const barWrap = document.createElement("div");
      barWrap.className = "upload-progress";
      const bar = document.createElement("div");
      bar.className = "upload-progress-bar";
      bar.style.width = `${item.progress}%`;
      barWrap.append(bar);

      meta.append(name, sizeRow, barWrap);

      if (item.status === "failed" && item.error) {
        const err = document.createElement("div");
        err.className = "upload-err-text";
        err.textContent = item.error;
        meta.append(err);
      }

      if (item.status === "failed" && !isUploading) {
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "upload-retry-btn";
        retry.textContent = "Retry";
        retry.addEventListener("click", () => uploadBatch([item]));
        meta.append(retry);
      }

      card.append(thumbWrap, meta);
      grid.append(card);
    });

    updateSubmitState();
  }

  function addFiles(fileList) {
    hideBanner();
    const raw = Array.from(fileList || []);
    if (!raw.length) return;

    let skipped = 0;
    raw.forEach((file) => {
      if (!file.type || !file.type.startsWith("image/")) {
        skipped++;
        return;
      }
      items.push({
        id: nextId++,
        file,
        url: URL.createObjectURL(file),
        status: "ready",
        progress: 0,
        error: "",
      });
    });

    if (skipped) {
      showBanner(`Skipped ${skipped} unsupported file(s). Only image files can be uploaded.`, false);
    }
    renderQueue();
  }

  async function uploadSingle(item, groupId) {
    let uploadedPath = null;
    try {
      item.status = "compressing";
      item.progress = 25;
      item.error = "";
      if (isAlive()) renderQueue();

      const blob = await compress(item.file);

      item.status = "uploading";
      item.progress = 60;
      if (isAlive()) renderQueue();

      const path = `${groupId}/${crypto.randomUUID()}.jpg`;
      const up = await uploadPhoto(path, blob);
      if (up.error) throw up.error;
      uploadedPath = path;

      item.status = "saving";
      item.progress = 85;
      if (isAlive()) renderQueue();

      const ins = await insertPhotoRecord({
        group_id: groupId,
        uploader_id: state.currentUser.id,
        file_path: path,
        taken_at: new Date(item.file.lastModified).toISOString(),
      });
      if (ins.error) {
        await removePhoto([uploadedPath]);
        throw ins.error;
      }

      item.status = "done";
      item.progress = 100;
      return true;
    } catch (err) {
      item.status = "failed";
      item.progress = 100;
      item.error = err && err.message ? err.message : "Upload failed";
      console.error(err);
      return false;
    } finally {
      if (isAlive()) renderQueue();
    }
  }

  async function uploadBatch(targetItems) {
    const groupId = groupSelect.value;
    if (!groupId) {
      showBanner("Please select a group destination first.", false);
      return;
    }
    if (!targetItems.length || isUploading) return;

    isUploading = true;
    hideBanner();
    groupSelect.disabled = true;
    updateSubmitState();

    let okCount = 0;
    let failCount = 0;
    for (const item of targetItems) {
      if (!isAlive()) break;
      const ok = await uploadSingle(item, groupId);
      if (ok) okCount++;
      else failCount++;
    }

    isUploading = false;
    if (!isAlive()) return;

    groupSelect.disabled = false;
    updateSubmitState();

    if (failCount) {
      showBanner(
        `${okCount} uploaded, ${failCount} failed. Use Retry on failed items.`,
        false,
        `#/group/${groupId}`,
        "View group →"
      );
    } else {
      const word = okCount === 1 ? "photo" : "photos";
      showBanner(`${okCount} ${word} uploaded!`, true, `#/group/${groupId}`, "View group →");
    }
  }

  // Wire events
  chooseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!isUploading) input.click();
  });

  dropzone.addEventListener("click", (e) => {
    if (e.target === input || isUploading) return;
    input.click();
  });

  dropzone.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !isUploading) {
      e.preventDefault();
      input.click();
    }
  });

  ["dragenter", "dragover"].forEach((ev) => {
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      if (!isUploading) dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((ev) => {
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    });
  });

  dropzone.addEventListener("drop", (e) => {
    if (isUploading) return;
    addFiles(e.dataTransfer && e.dataTransfer.files);
  });

  input.addEventListener("change", () => {
    addFiles(input.files);
    input.value = "";
  });

  clearBtn.addEventListener("click", () => {
    if (isUploading) return;
    items.forEach(revokeItem);
    items = [];
    hideBanner();
    renderQueue();
  });

  groupSelect.addEventListener("change", updateSubmitState);

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderGroupOptions();
    renderQueue();
  });

  submitBtn.addEventListener("click", () => {
    const queue = items.filter((i) => i.status === "ready" || i.status === "failed");
    uploadBatch(queue);
  });

  // Clean up object URLs when leaving the Upload page
  window.addEventListener(
    "hashchange",
    () => {
      if (location.hash !== "#/upload") items.forEach(revokeItem);
    },
    { once: true }
  );

  // Load real user groups
  const { data, error } = await listMyGroups(state.currentUser.id);
  if (!isAlive()) return;
  if (error) {
    showBanner(error.message, false);
    groups = [];
  } else {
    groups = (data || []).map((m) => m.groups).filter(Boolean);
  }
  renderGroupOptions();
}
