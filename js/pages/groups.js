import { state } from "../state.js";
import { listMyGroups, createGroup, joinGroup } from "../services/groups.js";
import { say } from "../utils/dom.js";
import { buildInviteLink } from "../utils/invite.js";

export function groupsPage() {
  return `
    <h2>Groups</h2>
    <div class="card">
      <h3>Create group</h3>
      <form id="create-form" class="row">
        <input name="name" placeholder="Goa Trip" required />
        <button type="submit">Create</button>
      </form>
    </div>
    <div class="card">
      <h3>Join with code</h3>
      <form id="join-form" class="row">
        <input name="code" placeholder="Invite code" required />
        <button type="submit">Join</button>
      </form>
    </div>
    <p class="error" id="grp-msg"></p>
    <h3>My groups</h3>
    <div id="group-list"><p class="muted">Loading...</p></div>`;
}

export async function setupGroups() {
  const msg = document.getElementById("grp-msg");
  const list = document.getElementById("group-list");
  if (state.flash) { say(msg, state.flash.text, state.flash.ok); state.flash = null; }

  async function load() {
    const { data, error } = await listMyGroups(state.currentUser.id);

    list.innerHTML = "";
    if (error) { say(msg, error.message); return; }
    if (!data.length) {
      list.innerHTML = '<p class="muted">No groups yet.</p>';
      return;
    }

    data.forEach((m) => {
      const g = m.groups;
      if (!g) return;
      const item = document.createElement("div");
      item.className = "group-item";

      const info = document.createElement("div");
      const name = document.createElement("a");
      name.className = "group-link";
      name.href = "#/group/" + g.id;
      name.textContent = g.name;
      const small = document.createElement("small");
      small.textContent = "Code: " + g.invite_code + " · " + m.role;
      info.append(name, small);

      const link = buildInviteLink(g.invite_code);

      const qrBtn = document.createElement("button");
      qrBtn.textContent = "QR";
      const copyBtn = document.createElement("button");
      copyBtn.textContent = "Copy link";
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(qrBtn, copyBtn);

      let copyTimer;
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(link);
          copyBtn.textContent = "Copied";
        } catch {
          copyBtn.textContent = "Copy failed";
        }
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => (copyBtn.textContent = "Copy link"), 2000);
      });

      let box = null; // click QR again to hide
      qrBtn.addEventListener("click", () => {
        if (typeof window.qrcode === "undefined") {
          say(msg, "QR library did not load. Check internet.");
          return;
        }
        if (box) { box.remove(); box = null; return; }
        const qr = window.qrcode(0, "M");
        qr.addData(link);
        qr.make();
        box = document.createElement("div");
        box.className = "qr-box";
        const img = document.createElement("img");
        img.src = qr.createDataURL(6, 4);
        img.alt = "QR code to join " + g.name;
        const cap = document.createElement("small");
        cap.textContent = "Scan to join " + g.name;
        box.append(img, cap);
        item.append(box);
      });

      item.append(info, actions);
      list.append(item);
    });
  }

  document.getElementById("create-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    say(msg, "");
    const btn = e.target.querySelector("button");
    const name = new FormData(e.target).get("name").trim();
    if (!name) { say(msg, "Enter a group name."); return; }
    btn.disabled = true;
    const { error } = await createGroup(name);
    btn.disabled = false;
    if (error) { say(msg, error.message); return; }
    e.target.reset();
    say(msg, "Group created.", true);
    load();
  });

  document.getElementById("join-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    say(msg, "");
    const btn = e.target.querySelector("button");
    const code = new FormData(e.target).get("code").trim();
    if (!code) { say(msg, "Enter an invite code."); return; }
    btn.disabled = true;
    const { error } = await joinGroup(code);
    btn.disabled = false;
    if (error) { say(msg, error.message); return; }
    e.target.reset();
    say(msg, "Joined group!", true);
    load();
  });

  load();
}
