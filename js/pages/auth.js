import { signIn, signUp } from "../services/auth.js";
import { say } from "../utils/dom.js";
import { getPendingJoin } from "../utils/invite.js";

export function loginPage() {
  return `
    <div class="auth">
      <h2>Welcome to PhotoAdda</h2>
      <form id="auth-form">
        <label>Email <input type="email" name="email" required /></label>
        <label>Password <input type="password" name="password" required minlength="6" /></label>
        <p class="error" id="auth-msg"></p>
        <button type="submit">Log in</button>
      </form>
      <p class="muted">New here? <a href="#/signup">Create account</a></p>
    </div>`;
}

export function signupPage() {
  return `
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
    </div>`;
}

export function setupAuthForm(route) {
  const form = document.getElementById("auth-form");
  const msg = document.getElementById("auth-msg");
  const btn = form.querySelector("button");

  if (getPendingJoin()) {
    say(msg, "Log in or sign up to join your group.", true);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(msg, "");
    btn.disabled = true;

    const f = new FormData(form);
    const email = f.get("email");
    const password = f.get("password");

    const result = route === "signup"
      ? await signUp(email, password, f.get("name"))
      : await signIn(email, password);

    btn.disabled = false;
    if (result.error) {
      say(msg, result.error.message);
    } else if (!result.data.session) {
      say(msg, "Check your email to confirm, then log in.", true);
    } else {
      location.hash = "#/feed";
    }
  });
}
