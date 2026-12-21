const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let currentUser = null;
let flash = ""; // one-time message after auto-join

const pages = {
  feed: () => `
    <h2>Goa Trip</h2>
    <div class="section">
      <h3>Photos with you</h3>
      <div class="grid">
        <div class="photo"></div><div class="photo"></div><div class="photo"></div>
      </div>
    </div>
    <div class="section">
      <h3>Other photos</h3>
      <div class="grid">
        <div class="photo"></div><div class="photo"></div>
        <div class="photo"></div><div class="photo"></div>
      </div>
    </div>`,
  upload: () => `<h2>Upload</h2><p class="muted">Coming soon.</p>`,

  groups: () => `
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
    <div id="group-list"><p class="muted">Loading...</p></div>`,

  profile: () => `
    <h2>Profile</h2>
    <p>Name: <span id="p-name"></span></p>
    <p>Email: <span id="p-email"></span></p>
    <label style="max-width:240px;margin-top:16px">Theme
      <select id="theme-select">
        <option value="">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
    <div class="auth" style="margin:24px 0;padding:0;border:none;background:none">
      <button id="logout">Log out</button>
    </div>`,

  login: () => `
    <div class="auth">
      <h2>Welcome to PhotoAdda</h2>
      <form id="auth-form">
        <label>Email <input type="email" name="email" required /></label>
        <label>Password <input type="password" name="password" required minlength="6" /></label>
        <p class="error" id="auth-msg"></p>
        <button type="submit">Log in</button>
      </form>
      <p class="muted">New here? <a href="#/signup">Create account</a></p>
    </div>`,

  signup: () => `
    <div class="auth">
      <h2>Create account</h2>
      <form id="auth-form">
        <label>Name <input type="text" name="name" required /></label>
        <label>Email <input type="email" name="email" required /></label>
        <label>Password <input type="password" name="password" required minlength="6" /></label>
        <p class="error" id="auth-msg"></p>
        <button type="submit">Sign up</button>
      </form>
      <p class="muted">Have account? <a href="#/login">Log in</a></p>
    </div>`,
};

const authRoutes = ["login", "signup"];
const view = document.getElementById("view");

async function render() {
  const { data } = await db.auth.getSession();
  currentUser = data.session ? data.session.user : null;

  const parts = (location.hash.replace("#/", "") || "feed").split("/");
  const route = parts[0];
  const param = parts[1];
  const isAuth = authRoutes.includes(route);

  // link like #/join/CODE: remember code, join once logged in
  if (route === "join" && param) sessionStorage.setItem("pendingJoin", param);

  if (currentUser && sessionStorage.getItem("pendingJoin")) {
    const code = sessionStorage.getItem("pendingJoin");
    sessionStorage.removeItem("pendingJoin");
    const { error } = await db.rpc("join_group", { code });
    flash = error ? error.message : "";
    location.hash = "#/groups";
    return;
  }

  if (!currentUser && !isAuth) { location.hash = "#/login"; return; }
  if (currentUser && isAuth) { location.hash = "#/feed"; return; }

  view.innerHTML = (pages[route] || pages.feed)();
  document.querySelector(".nav").classList.toggle("hidden", isAuth);
  view.classList.toggle("no-nav", isAuth);

  document.querySelectorAll(".nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === route);
  });

  if (isAuth) setupAuthForm(route);
  if (route === "profile") setupProfile();
  if (route === "groups") setupGroups();
}

function setupAuthForm(route) {
  const form = document.getElementById("auth-form");
  const msg = document.getElementById("auth-msg");
  const btn = form.querySelector("button");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";
    btn.disabled = true;

    const f = new FormData(form);
    const email = f.get("email");
    const password = f.get("password");

    let result;
    if (route === "signup") {
      result = await db.auth.signUp({
        email, password,
        options: { data: { name: f.get("name") } },
      });
    } else {
      result = await db.auth.signInWithPassword({ email, password });
    }

    btn.disabled = false;
    if (result.error) {
      msg.textContent = result.error.message;
    } else if (!result.data.session) {
      msg.textContent = "Check your email to confirm, then log in.";
    } else {
      location.hash = "#/feed";
    }
  });
}

async function setupProfile() {
  document.getElementById("p-email").textContent = currentUser.email;
  const { data } = await db.from("profiles").select("name").eq("id", currentUser.id).single();
  document.getElementById("p-name").textContent = data ? data.name : "";

  document.getElementById("logout").addEventListener("click", async () => {
    await db.auth.signOut();
    location.hash = "#/login";
  });

  const sel = document.getElementById("theme-select");
  sel.value = localStorage.getItem("theme") || "";
  sel.addEventListener("change", () => {
    if (sel.value) {
      localStorage.setItem("theme", sel.value);
      document.documentElement.dataset.theme = sel.value;
    } else {
      localStorage.removeItem("theme");
      delete document.documentElement.dataset.theme;
    }
  });
}

async function setupGroups() {
  const msg = document.getElementById("grp-msg");
  const list = document.getElementById("group-list");
  if (flash) { msg.textContent = flash; flash = ""; }

  async function load() {
    const { data, error } = await db
      .from("group_members")
      .select("role, groups(id, name, invite_code)")
      .eq("user_id", currentUser.id);

    list.innerHTML = "";
    if (error) { msg.textContent = error.message; return; }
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
      const name = document.createElement("strong");
      name.textContent = g.name;
      const small = document.createElement("small");
      small.textContent = "Code: " + g.invite_code + " · " + m.role;
      info.append(name, small);

      const link = location.origin + location.pathname + "#/join/" + g.invite_code;

      const qrBtn = document.createElement("button");
      qrBtn.textContent = "QR";
      const copyBtn = document.createElement("button");
      copyBtn.textContent = "Copy link";
      const actions = document.createElement("div");
      actions.className = "actions";
      actions.append(qrBtn, copyBtn);

      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(link);
          copyBtn.textContent = "Copied";
        } catch {
          copyBtn.textContent = "Copy failed";
        }
      });

      let box = null; // click QR again to hide
      qrBtn.addEventListener("click", () => {
        if (box) { box.remove(); box = null; return; }
        if (typeof qrcode === "undefined") {
          msg.textContent = "QR library did not load. Check internet.";
          return;
        }
        const qr = qrcode(0, "M");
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
    msg.textContent = "";
    const name = new FormData(e.target).get("name").trim();
    const { error } = await db.rpc("create_group", { gname: name });
    if (error) { msg.textContent = error.message; return; }
    e.target.reset();
    load();
  });

  document.getElementById("join-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";
    const code = new FormData(e.target).get("code").trim();
    const { error } = await db.rpc("join_group", { code });
    if (error) { msg.textContent = error.message; return; }
    e.target.reset();
    load();
  });

  load();
}

window.addEventListener("hashchange", render);
render();