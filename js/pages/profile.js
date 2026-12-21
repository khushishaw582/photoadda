import { state } from "../state.js";
import { getProfileName, signOut } from "../services/auth.js";

export function profilePage() {
  return `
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
    </div>`;
}

export async function setupProfile() {
  document.getElementById("p-email").textContent = state.currentUser.email;
  const { data } = await getProfileName(state.currentUser.id);
  document.getElementById("p-name").textContent = data ? data.name : "";

  document.getElementById("logout").addEventListener("click", async () => {
    await signOut();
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
