import { state } from "../state.js";
import { getMyProfileCached } from "../services/auth.js";
import { createGroup, getGroup, updateGroupDetails } from "../services/groups.js";
import { uploadPhoto, insertPhotoRecord, removePhoto } from "../services/storage.js";
import { say, renderAvatar } from "../utils/dom.js";
import { compress } from "../utils/image.js";
import { buildInviteLink } from "../utils/invite.js";

const CATEGORIES = [
  {
    id: "wedding",
    label: "Wedding",
    fullLabel: "Wedding",
    icon: '<circle cx="9" cy="14" r="5" /><circle cx="15" cy="14" r="5" /><path d="M12 6l1.5 2L12 10l-1.5-2Z" />',
  },
  {
    id: "birthday",
    label: "Birthday",
    fullLabel: "Birthday",
    icon: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" /><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" /><path d="M2 21h20" /><path d="M7 8v3M12 8v3M17 8v3" /><path d="M7 4h.01M12 4h.01M17 4h.01" />',
  },
  {
    id: "college_fest",
    label: "College Fest",
    fullLabel: "College Fest",
    icon: '<path d="m22 10-10-5L2 10l10 5 10-5Z" /><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5" /><path d="M22 10v6" />',
  },
  {
    id: "trip",
    label: "Trip",
    fullLabel: "Trip",
    icon: '<path d="m8 3 4 8 5-5 5 15H2L8 3Z" />',
  },
  {
    id: "party",
    label: "Party",
    fullLabel: "Party",
    icon: '<path d="M5.8 11.3 2 22l10.7-3.79" /><path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01" /><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10" /><path d="m11 13 2 2" /><path d="M5.8 11.3a6.5 6.5 0 0 1 6.9 6.9" />',
  },
  {
    id: "other",
    label: "Other",
    fullLabel: "Other Events",
    icon: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />',
  },
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function iconSvg(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDisplayDate(iso) {
  if (!iso) return "Select date";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

export function createEventPage() {
  const catTiles = CATEGORIES.map((c) => `
    <button type="button" class="ce-cat-tile${c.id === "birthday" ? " active" : ""}" data-cat="${c.id}" aria-pressed="${c.id === "birthday"}">
      <span class="ce-cat-icon">${iconSvg(c.icon)}</span>
      <span class="ce-cat-label">${c.label}</span>
    </button>
  `).join("");

  const catSheetRows = CATEGORIES.map((c) => `
    <button type="button" class="ce-sheet-row" data-sheet-cat="${c.id}">
      <span class="ce-sheet-left">
        ${iconSvg(c.icon)}
        <span>${c.fullLabel}</span>
      </span>
      <span class="ce-sheet-check" aria-hidden="true">
        ${iconSvg('<polyline points="20 6 9 17 4 12" />')}
      </span>
    </button>
  `).join("");

  return `
    <div class="ce-page">
      <div class="ce-topbar">
        <a href="#/groups" class="ce-back">
          ${iconSvg('<line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />')}
          <span>Back to Events</span>
        </a>
        <a href="#/profile" class="home-avatar" id="ce-avatar" aria-label="Profile">?</a>
      </div>

      <!-- FORM VIEW -->
      <section class="ce-card" id="ce-form-view">
        <div class="ce-head">
          <h2>Create New Event</h2>
          <p>Start a new photo collection and invite your loved ones to add their memories.</p>
        </div>

        <form id="ce-form" class="ce-grid" novalidate>
          <!-- Left / Main fields -->
          <div class="ce-fields">
            <div class="ce-step" data-step="1">
              <div class="ce-field">
                <label for="ce-name">Event Name <span class="ce-req">*</span></label>
                <input id="ce-name" name="name" type="text" placeholder="e.g. Birthday Bash" maxlength="80" required />
                <span class="auth-field-error" id="ce-err-name" role="alert"></span>
              </div>

              <div class="ce-field">
                <div class="ce-label-row">
                  <label>Event Category <span class="ce-req">*</span></label>
                  <button type="button" class="ce-mobile-browse" id="ce-open-cat-sheet">Choose from list</button>
                </div>
                <div class="ce-cat-grid" role="group" aria-label="Event category" id="ce-cat-grid">
                  ${catTiles}
                </div>
              </div>

              <div class="ce-field">
                <label for="ce-desc">Event Description</label>
                <textarea id="ce-desc" name="description" rows="3" maxlength="300" placeholder="Write a short description about this event..."></textarea>
              </div>
            </div>

            <div class="ce-step ce-step-2" data-step="2">
              <div class="ce-field">
                <label for="ce-date-btn">Event Date <span class="ce-req">*</span></label>
                <button type="button" class="ce-picker-btn" id="ce-date-btn" aria-haspopup="dialog">
                  ${iconSvg('<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />')}
                  <span id="ce-date-label"></span>
                </button>
              </div>
            </div>

            <p class="error" id="ce-msg"></p>

            <!-- Desktop submit + Mobile step actions -->
            <div class="ce-actions-desktop">
              <button type="submit" class="auth-submit ce-submit" id="ce-submit">Create Event</button>
            </div>
            <div class="ce-actions-mobile">
              <button type="button" class="home-btn home-btn-secondary" id="ce-back-step" hidden>Back</button>
              <button type="button" class="auth-submit ce-submit" id="ce-next-step">Continue</button>
              <button type="submit" class="auth-submit ce-submit" id="ce-submit-mobile" hidden>Create Event</button>
            </div>
          </div>

          <!-- Right / Cover Image -->
          <div class="ce-cover-col" data-step="2">
            <label class="ce-cover-heading">Event Cover Image</label>
            <div class="ce-cover-drop" id="ce-cover-drop" role="button" tabindex="0" aria-label="Upload event cover image">
              <img id="ce-cover-preview" alt="Event cover preview" hidden />
              <div class="ce-cover-empty" id="ce-cover-empty">
                <div class="ce-cover-empty-icon">
                  ${iconSvg('<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />')}
                </div>
                <strong>Add a cover photo</strong>
                <span>Click or drag an image here</span>
              </div>
              <div class="ce-cover-overlay" id="ce-cover-overlay" hidden>
                ${iconSvg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" /><circle cx="12" cy="13" r="3" />')}
                <span>Change Cover Image</span>
              </div>
              <input type="file" id="ce-cover-input" accept="image/*" hidden />
            </div>
            <p class="ce-cover-hint">Recommended: 1240 × 720 (JPG, PNG, WEBP)</p>
            <button type="button" class="ce-cover-clear" id="ce-cover-clear" hidden>Remove cover image</button>
          </div>
        </form>
      </section>

      <!-- SUCCESS / EVENT CREATED VIEW -->
      <section class="ce-card ce-success" id="ce-success-view" hidden>
        <div class="ce-success-badge" aria-hidden="true">
          <div class="ce-success-rays"></div>
          <div class="ce-success-circle">
            ${iconSvg('<polyline points="20 6 9 17 4 12" />')}
          </div>
        </div>
        <h2>Event Created!</h2>
        <p class="ce-success-sub" id="ce-success-sub">Your event is ready to collect memories.</p>

        <div class="ce-summary-box">
          <div class="ce-summary-thumb" id="ce-sum-thumb"></div>
          <div class="ce-summary-info">
            <h3 id="ce-sum-name"></h3>
            <div class="ce-summary-meta">
              <span id="ce-sum-cat"></span>
              <span id="ce-sum-date"></span>
              <span class="ce-privacy-chip">
                ${iconSvg('<rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />')}
                <span>Invite Only</span>
              </span>
            </div>
          </div>
        </div>

        <div class="ce-share-grid">
          <div class="ce-share-box">
            <div class="ce-share-label">
              ${iconSvg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />')}
              <span>Invitation Link</span>
            </div>
            <div class="ce-link-row">
              <input type="text" id="ce-invite-input" readonly aria-label="Invitation link" />
              <button type="button" class="ce-copy-btn" id="ce-copy-btn" aria-label="Copy invitation link" title="Copy link">
                ${iconSvg('<rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />')}
              </button>
            </div>
            <span class="ce-code-hint" id="ce-code-hint"></span>
          </div>

          <div class="ce-share-box ce-qr-box-wrap">
            <div class="ce-share-label"><span>QR Code</span></div>
            <div id="ce-qr-holder" class="ce-qr-holder"></div>
          </div>
        </div>

        <p class="muted ce-meta-note" id="ce-meta-note" hidden></p>

        <div class="ce-success-actions">
          <a href="#/groups" class="auth-submit ce-view-btn" id="ce-view-event">View Event →</a>
          <button type="button" class="home-btn home-btn-secondary ce-share-btn" id="ce-share-btn">
            ${iconSvg('<circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />')}
            <span>Share Invitation</span>
          </button>
        </div>
      </section>
    </div>

    <!-- Category Bottom Sheet (mobile-friendly) -->
    <div class="modal-backdrop ce-sheet-backdrop" id="ce-cat-sheet" role="dialog" aria-modal="true" aria-labelledby="ce-cat-sheet-title" hidden>
      <div class="modal-card ce-sheet">
        <div class="modal-head">
          <h3 id="ce-cat-sheet-title">Select Event Category</h3>
          <button type="button" class="modal-close" data-close="ce-cat-sheet" aria-label="Close">×</button>
        </div>
        <div class="ce-sheet-list">${catSheetRows}</div>
      </div>
    </div>

    <!-- Custom Calendar Date Picker Sheet -->
    <div class="modal-backdrop ce-sheet-backdrop" id="ce-date-sheet" role="dialog" aria-modal="true" aria-labelledby="ce-date-sheet-title" hidden>
      <div class="modal-card ce-sheet">
        <div class="modal-head">
          <h3 id="ce-date-sheet-title">Select Event Date</h3>
          <button type="button" class="modal-close" data-close="ce-date-sheet" aria-label="Close">×</button>
        </div>
        <div class="ce-cal">
          <div class="ce-cal-head">
            <button type="button" class="ce-cal-nav" id="ce-cal-prev" aria-label="Previous month">
              ${iconSvg('<polyline points="15 18 9 12 15 6" />')}
            </button>
            <strong id="ce-cal-title"></strong>
            <button type="button" class="ce-cal-nav" id="ce-cal-next" aria-label="Next month">
              ${iconSvg('<polyline points="9 18 15 12 9 6" />')}
            </button>
          </div>
          <div class="ce-cal-weekdays">${WEEKDAYS.map((w) => `<span>${w}</span>`).join("")}</div>
          <div class="ce-cal-days" id="ce-cal-days"></div>
        </div>
        <button type="button" class="auth-submit ce-submit" id="ce-date-done">Done</button>
      </div>
    </div>`;
}

export async function setupCreateEvent() {
  const user = state.currentUser;
  const avatarEl = document.getElementById("ce-avatar");
  const formView = document.getElementById("ce-form-view");
  const successView = document.getElementById("ce-success-view");
  const form = document.getElementById("ce-form");
  const nameInput = document.getElementById("ce-name");
  const nameErr = document.getElementById("ce-err-name");
  const descInput = document.getElementById("ce-desc");
  const dateBtn = document.getElementById("ce-date-btn");
  const dateLabel = document.getElementById("ce-date-label");
  const msg = document.getElementById("ce-msg");
  const submitBtn = document.getElementById("ce-submit");
  const submitMobile = document.getElementById("ce-submit-mobile");
  const nextStepBtn = document.getElementById("ce-next-step");
  const backStepBtn = document.getElementById("ce-back-step");

  const coverDrop = document.getElementById("ce-cover-drop");
  const coverInput = document.getElementById("ce-cover-input");
  const coverPreview = document.getElementById("ce-cover-preview");
  const coverEmpty = document.getElementById("ce-cover-empty");
  const coverOverlay = document.getElementById("ce-cover-overlay");
  const coverClear = document.getElementById("ce-cover-clear");

  const catSheet = document.getElementById("ce-cat-sheet");
  const dateSheet = document.getElementById("ce-date-sheet");
  const calTitle = document.getElementById("ce-cal-title");
  const calDays = document.getElementById("ce-cal-days");

  const today = new Date();
  let selectedCat = "birthday";
  let selectedDate = toIsoDate(today);
  let pendingDate = selectedDate;
  let calYear = today.getFullYear();
  let calMonth = today.getMonth();
  let coverFile = null;
  let coverObjectUrl = null;
  let mobileStep = 1;
  let createdLink = "";
  let createdName = "";

  const isAlive = () => document.body.contains(form);

  renderAvatar(avatarEl, null, getInitials("", user.email), "Profile photo");
  getMyProfileCached(user.id).then((prof) => {
    if (!isAlive() || !prof) return;
    renderAvatar(avatarEl, prof.avatarUrl, getInitials(prof.name, user.email), prof.name || "Profile photo");
    avatarEl.title = prof.name || user.email;
  }).catch(() => { });

  function syncCategoryUi() {
    document.querySelectorAll("[data-cat]").forEach((btn) => {
      const active = btn.dataset.cat === selectedCat;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll("[data-sheet-cat]").forEach((row) => {
      row.classList.toggle("active", row.dataset.sheetCat === selectedCat);
    });
  }

  function syncDateUi() {
    dateLabel.textContent = formatDisplayDate(selectedDate);
  }

  function syncMobileStep() {
    form.dataset.mobileStep = String(mobileStep);
    backStepBtn.hidden = mobileStep === 1;
    nextStepBtn.hidden = mobileStep === 2;
    submitMobile.hidden = mobileStep === 1;
  }

  function clearCover() {
    coverFile = null;
    if (coverObjectUrl) {
      URL.revokeObjectURL(coverObjectUrl);
      coverObjectUrl = null;
    }
    coverPreview.hidden = true;
    coverPreview.removeAttribute("src");
    coverEmpty.hidden = false;
    coverOverlay.hidden = true;
    coverClear.hidden = true;
    coverInput.value = "";
  }

  function setCover(file) {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      say(msg, "Please choose a valid image file (JPG, PNG, or WEBP).");
      return;
    }
    say(msg, "");
    if (coverObjectUrl) URL.revokeObjectURL(coverObjectUrl);
    coverFile = file;
    coverObjectUrl = URL.createObjectURL(file);
    coverPreview.src = coverObjectUrl;
    coverPreview.hidden = false;
    coverEmpty.hidden = true;
    coverOverlay.hidden = false;
    coverClear.hidden = false;
  }

  function renderCalendar() {
    calTitle.textContent = `${MONTHS[calMonth]} ${calYear}`;
    calDays.innerHTML = "";
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const spacer = document.createElement("span");
      spacer.className = "ce-cal-empty";
      calDays.append(spacer);
    }

    for (let day = 1; day <= totalDays; day++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ce-cal-day" + (iso === pendingDate ? " active" : "");
      btn.textContent = String(day);
      btn.addEventListener("click", () => {
        pendingDate = iso;
        renderCalendar();
      });
      calDays.append(btn);
    }
  }

  function validateStep1() {
    const val = nameInput.value.trim();
    if (!val) {
      nameErr.textContent = "Please enter an event name.";
      nameInput.focus();
      return false;
    }
    nameErr.textContent = "";
    return true;
  }

  // Initial UI sync
  syncCategoryUi();
  syncDateUi();
  syncMobileStep();

  // Category tile clicks (desktop + mobile)
  document.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedCat = btn.dataset.cat;
      syncCategoryUi();
    });
  });

  // Mobile category bottom sheet
  document.getElementById("ce-open-cat-sheet").addEventListener("click", () => {
    syncCategoryUi();
    catSheet.hidden = false;
  });
  document.querySelectorAll("[data-sheet-cat]").forEach((row) => {
    row.addEventListener("click", () => {
      selectedCat = row.dataset.sheetCat;
      syncCategoryUi();
      catSheet.hidden = true;
    });
  });

  // Calendar bottom sheet
  dateBtn.addEventListener("click", () => {
    pendingDate = selectedDate;
    const parts = pendingDate.split("-").map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      calYear = parts[0];
      calMonth = parts[1] - 1;
    }
    renderCalendar();
    dateSheet.hidden = false;
  });
  document.getElementById("ce-cal-prev").addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById("ce-cal-next").addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });
  document.getElementById("ce-date-done").addEventListener("click", () => {
    selectedDate = pendingDate;
    syncDateUi();
    dateSheet.hidden = true;
  });

  // Mobile steps
  nextStepBtn.addEventListener("click", () => {
    if (!validateStep1()) return;
    mobileStep = 2;
    syncMobileStep();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  backStepBtn.addEventListener("click", () => {
    mobileStep = 1;
    syncMobileStep();
  });

  // Clear validation error while typing
  nameInput.addEventListener("input", () => {
    nameErr.textContent = "";
  });

  // Cover photo picker + drag & drop
  coverDrop.addEventListener("click", () => coverInput.click());
  coverDrop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      coverInput.click();
    }
  });
  coverInput.addEventListener("change", () => {
    const file = coverInput.files && coverInput.files[0];
    if (file) setCover(file);
  });
  ["dragenter", "dragover"].forEach((ev) => {
    coverDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      coverDrop.classList.add("drag-over");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    coverDrop.addEventListener(ev, (e) => {
      e.preventDefault();
      coverDrop.classList.remove("drag-over");
    });
  });
  coverDrop.addEventListener("drop", (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) setCover(file);
  });
  coverClear.addEventListener("click", clearCover);

  // Close sheets / Escape
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) target.hidden = true;
    });
  });
  [catSheet, dateSheet].forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) m.hidden = true;
    });
  });
  const onEsc = (e) => {
    if (e.key === "Escape") {
      catSheet.hidden = true;
      dateSheet.hidden = true;
    }
  };
  document.addEventListener("keydown", onEsc);
  window.addEventListener("hashchange", () => {
    document.removeEventListener("keydown", onEsc);
    if (coverObjectUrl) {
      URL.revokeObjectURL(coverObjectUrl);
      coverObjectUrl = null;
    }
  }, { once: true });

  // Copy & Share handlers on Success Screen
  const copyBtn = document.getElementById("ce-copy-btn");
  const inviteInput = document.getElementById("ce-invite-input");
  const shareBtn = document.getElementById("ce-share-btn");

  let copyTimer;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(createdLink);
      copyBtn.classList.add("copied");
      copyBtn.title = "Copied!";
    } catch {
      inviteInput.select();
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove("copied");
      copyBtn.title = "Copy link";
    }, 2000);
  });

  shareBtn.addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: createdName,
          text: `Join "${createdName}" on PhotoAdda and add your photos!`,
          url: createdLink,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(createdLink);
      shareBtn.querySelector("span").textContent = "Link Copied!";
      setTimeout(() => {
        if (shareBtn.querySelector("span")) {
          shareBtn.querySelector("span").textContent = "Share Invitation";
        }
      }, 2000);
    } catch {
      inviteInput.select();
    }
  });

  // Form submit: real Supabase event creation + cover upload + optional metadata save
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(msg, "");
    if (!validateStep1()) {
      mobileStep = 1;
      syncMobileStep();
      return;
    }

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const privacy = "invite_only";
    const cat = getCategory(selectedCat);

    const setBusy = (busy) => {
      [submitBtn, submitMobile, nextStepBtn, backStepBtn].forEach((b) => (b.disabled = busy));
      submitBtn.textContent = busy ? "Creating Event..." : "Create Event";
      submitMobile.textContent = busy ? "Creating Event..." : "Create Event";
    };

    setBusy(true);

    // 1. Create the group via verified RPC create_group(gname)
    const { data: gid, error: cErr } = await createGroup(name);
    if (cErr || !gid) {
      setBusy(false);
      say(msg, cErr ? cErr.message : "Could not create event.");
      return;
    }

    // 2. Upload cover image into private photos bucket (works immediately with existing schema!)
    let coverPath = null;
    if (coverFile) {
      try {
        const blob = await compress(coverFile);
        const path = `${gid}/${crypto.randomUUID()}.jpg`;
        const up = await uploadPhoto(path, blob);
        if (!up.error) {
          const ins = await insertPhotoRecord({
            group_id: gid,
            uploader_id: user.id,
            file_path: path,
            taken_at: new Date().toISOString(),
          });
          if (!ins.error) {
            coverPath = path;
          } else {
            await removePhoto([path]);
          }
        }
      } catch (err) {
        console.warn("Cover upload skipped:", err);
      }
    }

    // 3. Best-effort save of optional event metadata columns (graceful if SQL not run yet)
    let metadataSaved = true;
    const { error: metaErr } = await updateGroupDetails(gid, {
      category: selectedCat,
      description: description || null,
      event_date: selectedDate || null,
      privacy,
      cover_path: coverPath,
    });
    if (metaErr) metadataSaved = false;

    // 4. Fetch invite_code for real invitation link & QR code
    const { data: grp } = await getGroup(gid);
    setBusy(false);

    if (!isAlive()) return;

    const inviteCode = grp && grp.invite_code ? grp.invite_code : "";
    createdName = name;
    createdLink = inviteCode ? buildInviteLink(inviteCode) : `${location.origin}${location.pathname}#/group/${gid}`;

    // Populate celebration screen
    document.getElementById("ce-success-sub").textContent = `Your event "${name}" is ready.`;
    document.getElementById("ce-sum-name").textContent = name;
    document.getElementById("ce-sum-cat").innerHTML = `${iconSvg(cat.icon)}<span>${cat.fullLabel}</span>`;
    document.getElementById("ce-sum-date").innerHTML = `${iconSvg('<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />')}<span>${formatDisplayDate(selectedDate)}</span>`;
    document.getElementById("ce-view-event").href = "#/group/" + gid;
    inviteInput.value = createdLink;
    document.getElementById("ce-code-hint").textContent = inviteCode ? `Invite code: ${inviteCode}` : "";

    const sumThumb = document.getElementById("ce-sum-thumb");
    sumThumb.innerHTML = "";
    if (coverObjectUrl) {
      const img = document.createElement("img");
      img.src = coverObjectUrl;
      img.alt = name + " cover";
      sumThumb.append(img);
    } else {
      sumThumb.innerHTML = iconSvg(cat.icon);
    }

    const qrHolder = document.getElementById("ce-qr-holder");
    qrHolder.innerHTML = "";
    if (typeof window.qrcode !== "undefined" && createdLink) {
      const qr = window.qrcode(0, "M");
      qr.addData(createdLink);
      qr.make();
      const qrImg = document.createElement("img");
      qrImg.src = qr.createDataURL(5, 2);
      qrImg.alt = `QR code to join ${name}`;
      qrHolder.append(qrImg);
    } else {
      qrHolder.innerHTML = '<span class="muted" style="font-size:12px">QR unavailable</span>';
    }

    const metaNote = document.getElementById("ce-meta-note");
    if (!metadataSaved) {
      metaNote.hidden = false;
      metaNote.textContent = "Note: Event, invite link, QR code" +
        (coverPath ? ", and cover photo" : "") +
        " are saved. To also store category, description, and event date in Supabase, run the optional Create Event SQL update.";
    } else {
      metaNote.hidden = true;
    }

    formView.hidden = true;
    successView.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}
