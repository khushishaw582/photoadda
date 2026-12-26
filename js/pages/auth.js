import { state } from "../state.js";
import { signIn, signUp, signInWithGoogle, isGoogleAuthEnabled, resetPassword } from "../services/auth.js";
import { getPendingJoin } from "../utils/invite.js";

const REMEMBER_KEY = "rememberedEmail";

const ICON_USER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>`;
const ICON_MAIL = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>`;
const ICON_LOCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>`;
const ICON_EYE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>`;
const ICON_EYE_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" y1="2" x2="22" y2="22" /></svg>`;

const ICON_GOOGLE = `
  <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z" />
  </svg>`;

function brandColumn() {
  return `
    <div class="auth-brand">
      <div class="auth-logo-circle"><img src="icons/icon-512.png" alt="PhotoAdda logo" /></div>
      <div class="auth-wordmark">
        <span class="auth-rule" aria-hidden="true"></span>
        <span>PhotoAdda</span>
        <span class="auth-rule" aria-hidden="true"></span>
      </div>
      <p class="auth-tagline">Every Moment. One Place.</p>
    </div>`;
}

function inputField({ id, name, type, label, placeholder, icon, autocomplete, toggleEye = false }) {
  return `
    <div class="auth-field" data-field="${name}">
      <label for="${id}">${label}</label>
      <div class="auth-input-wrap${toggleEye ? " has-eye" : ""}">
        <span class="auth-input-icon">${icon}</span>
        <input
          id="${id}"
          name="${name}"
          type="${type}"
          placeholder="${placeholder}"
          autocomplete="${autocomplete}"
          aria-describedby="err-${name}"
        />
        ${toggleEye
          ? `<button type="button" class="auth-eye-btn" data-toggle-pw="${id}" aria-label="Show password">${ICON_EYE}</button>`
          : ""}
      </div>
      <span class="auth-field-error" id="err-${name}" role="alert"></span>
    </div>`;
}

export function loginPage() {
  return `
    <div class="auth-shell">
      <div class="auth-grid">
        ${brandColumn()}
        <section class="auth-card" aria-labelledby="auth-heading">
          <h2 id="auth-heading">Welcome Back!</h2>
          <p class="auth-subtitle">Sign in to PhotoAdda and relive your memories.</p>

          <p class="auth-alert" id="auth-msg" role="status" hidden></p>

          <form id="auth-form" class="auth-form" novalidate>
            ${inputField({
              id: "auth-email",
              name: "email",
              type: "email",
              label: "Email",
              placeholder: "Enter your email",
              icon: ICON_MAIL,
              autocomplete: "email",
            })}
            ${inputField({
              id: "auth-password",
              name: "password",
              type: "password",
              label: "Password",
              placeholder: "Enter your password",
              icon: ICON_LOCK,
              autocomplete: "current-password",
              toggleEye: true,
            })}

            <div class="auth-row-between">
              <label class="auth-check" for="auth-remember">
                <input type="checkbox" id="auth-remember" name="remember" />
                <span>Remember me</span>
              </label>
              <button type="button" class="auth-link-btn" id="forgot-pw-btn">Forgot password?</button>
            </div>

            <button type="submit" class="auth-submit" id="auth-submit">Sign In</button>
          </form>

          <div class="auth-divider"><span>or</span></div>

          <button type="button" class="auth-google" id="google-btn">
            ${ICON_GOOGLE}
            <span>Continue with Google</span>
          </button>

          <p class="auth-footer">
            Don't have an account? <a href="#/signup">Create Account</a>
          </p>
        </section>
      </div>
    </div>

    <!-- Forgot Password Modal -->
    <div class="modal-backdrop" id="forgot-modal" role="dialog" aria-modal="true" aria-labelledby="forgot-title" hidden>
      <div class="modal-card">
        <div class="modal-head">
          <h3 id="forgot-title">Reset Password</h3>
          <button type="button" class="modal-close" id="forgot-close" aria-label="Close">×</button>
        </div>
        <p class="muted">Enter your account email and we'll send you a link to reset your password.</p>
        <form id="forgot-form" novalidate>
          <label>Email
            <input type="email" id="forgot-email" name="email" placeholder="Enter your email" autocomplete="email" required />
          </label>
          <p class="error" id="forgot-msg"></p>
          <div class="modal-actions">
            <button type="button" class="home-btn home-btn-secondary" id="forgot-cancel">Cancel</button>
            <button type="submit" class="home-btn home-btn-primary" id="forgot-submit">Send Reset Link</button>
          </div>
        </form>
      </div>
    </div>`;
}

export function signupPage() {
  return `
    <div class="auth-shell">
      <div class="auth-grid">
        ${brandColumn()}
        <section class="auth-card auth-card-signup" aria-labelledby="auth-heading">
          <h2 id="auth-heading">Create Your Account</h2>
          <p class="auth-subtitle">Join PhotoAdda to keep, organize and share your memories.</p>

          <p class="auth-alert" id="auth-msg" role="status" hidden></p>

          <form id="auth-form" class="auth-form" novalidate>
            ${inputField({
              id: "auth-name",
              name: "name",
              type: "text",
              label: "Full Name",
              placeholder: "Enter your full name",
              icon: ICON_USER,
              autocomplete: "name",
            })}
            ${inputField({
              id: "auth-email",
              name: "email",
              type: "email",
              label: "Email",
              placeholder: "Enter your email",
              icon: ICON_MAIL,
              autocomplete: "email",
            })}
            ${inputField({
              id: "auth-password",
              name: "password",
              type: "password",
              label: "Password",
              placeholder: "Create a password (min 8 characters)",
              icon: ICON_LOCK,
              autocomplete: "new-password",
              toggleEye: true,
            })}
            ${inputField({
              id: "auth-confirm",
              name: "confirm",
              type: "password",
              label: "Confirm Password",
              placeholder: "Re-enter your password",
              icon: ICON_LOCK,
              autocomplete: "new-password",
              toggleEye: true,
            })}

            <button type="submit" class="auth-submit" id="auth-submit">Create Account</button>
          </form>

          <div class="auth-divider"><span>or</span></div>

          <button type="button" class="auth-google" id="google-btn">
            ${ICON_GOOGLE}
            <span>Continue with Google</span>
          </button>

          <p class="auth-footer">
            Already have an account? <a href="#/login">Sign In</a>
          </p>
        </section>
      </div>
    </div>`;
}

function isValidEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

export function setupAuthForm(route) {
  const isSignup = route === "signup";
  const form = document.getElementById("auth-form");
  const msg = document.getElementById("auth-msg");
  const submitBtn = document.getElementById("auth-submit");
  const googleBtn = document.getElementById("google-btn");
  const emailInput = document.getElementById("auth-email");
  const rememberBox = document.getElementById("auth-remember");

  function showAlert(text, ok = false) {
    if (!text) {
      msg.hidden = true;
      msg.textContent = "";
      msg.className = "auth-alert";
      return;
    }
    msg.hidden = false;
    msg.textContent = text;
    msg.className = "auth-alert " + (ok ? "ok" : "error");
  }

  function setFieldError(name, text) {
    const field = form.querySelector(`[data-field="${name}"]`);
    const errEl = document.getElementById(`err-${name}`);
    const input = form.elements[name];
    if (field) field.classList.toggle("is-invalid", Boolean(text));
    if (errEl) errEl.textContent = text || "";
    if (input) {
      if (text) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearAllErrors() {
    ["name", "email", "password", "confirm"].forEach((k) => setFieldError(k, ""));
    showAlert("");
  }

  if (state.authError) {
    showAlert(state.authError);
    state.authError = null;
  } else if (getPendingJoin()) {
    showAlert("Sign in or create an account to join your group.", true);
  }

  // Prefill remembered email on Login screen
  if (!isSignup && rememberBox && emailInput) {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      emailInput.value = saved;
      rememberBox.checked = true;
    }
  }

  // Password show/hide toggles
  form.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.togglePw);
      if (!target) return;
      const show = target.type === "password";
      target.type = show ? "text" : "password";
      btn.innerHTML = show ? ICON_EYE_OFF : ICON_EYE;
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  // Clear field error on input
  form.querySelectorAll("input").forEach((inp) => {
    inp.addEventListener("input", () => {
      if (inp.name) setFieldError(inp.name, "");
    });
  });

  // Google OAuth button — check provider status first so we never hit a raw JSON 400 page
  googleBtn.addEventListener("click", async () => {
    showAlert("");
    googleBtn.disabled = true;
    const enabled = await isGoogleAuthEnabled();
    if (enabled === false) {
      googleBtn.disabled = false;
      showAlert("Google Sign-In isn't enabled yet in Supabase. Please use Email & Password, or enable Google in Supabase Dashboard → Authentication → Providers.");
      return;
    }
    const { error } = await signInWithGoogle();
    if (error) {
      googleBtn.disabled = false;
      const hint = /provider|enabled|oauth/i.test(error.message || "")
        ? "Google Sign-In is not enabled in your Supabase Auth settings yet."
        : (error.message || "Could not start Google Sign-In.");
      showAlert(hint);
    }
  });

  // Forgot Password modal (Login only)
  const forgotBtn = document.getElementById("forgot-pw-btn");
  const forgotModal = document.getElementById("forgot-modal");
  if (forgotBtn && forgotModal) {
    const forgotForm = document.getElementById("forgot-form");
    const forgotEmail = document.getElementById("forgot-email");
    const forgotMsg = document.getElementById("forgot-msg");
    const forgotSubmit = document.getElementById("forgot-submit");

    const closeForgot = () => { forgotModal.hidden = true; };
    const setForgotMsg = (text, ok = false) => {
      forgotMsg.textContent = text;
      forgotMsg.className = ok ? "ok" : "error";
    };

    forgotBtn.addEventListener("click", () => {
      setForgotMsg("");
      forgotEmail.value = emailInput ? emailInput.value.trim() : "";
      forgotModal.hidden = false;
      setTimeout(() => forgotEmail.focus(), 0);
    });

    document.getElementById("forgot-close").addEventListener("click", closeForgot);
    document.getElementById("forgot-cancel").addEventListener("click", closeForgot);
    forgotModal.addEventListener("click", (e) => {
      if (e.target === forgotModal) closeForgot();
    });

    const onEsc = (e) => {
      if (e.key === "Escape") closeForgot();
    };
    document.addEventListener("keydown", onEsc);
    window.addEventListener("hashchange", () => document.removeEventListener("keydown", onEsc), { once: true });

    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      setForgotMsg("");
      const val = forgotEmail.value.trim();
      if (!isValidEmail(val)) {
        setForgotMsg("Please enter a valid email address.");
        forgotEmail.focus();
        return;
      }
      forgotSubmit.disabled = true;
      forgotSubmit.textContent = "Sending...";
      const { error } = await resetPassword(val);
      forgotSubmit.disabled = false;
      forgotSubmit.textContent = "Send Reset Link";
      if (error) {
        setForgotMsg(error.message || "Could not send reset link.");
      } else {
        setForgotMsg("Reset link sent! Check your email inbox.", true);
      }
    });
  }

  // Main form submit + inline validation
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAllErrors();

    const f = new FormData(form);
    const name = String(f.get("name") || "").trim();
    const email = String(f.get("email") || "").trim();
    const password = String(f.get("password") || "");
    const confirm = String(f.get("confirm") || "");

    let firstBad = null;
    const mark = (field, text) => {
      setFieldError(field, text);
      if (!firstBad && form.elements[field]) firstBad = form.elements[field];
    };

    if (isSignup && name.length < 2) mark("name", "Please enter your full name.");
    if (!email) mark("email", "Email is required.");
    else if (!isValidEmail(email)) mark("email", "Enter a valid email address.");

    if (!password) mark("password", "Password is required.");
    else if (isSignup && password.length < 8) mark("password", "Use at least 8 characters.");
    else if (!isSignup && password.length < 6) mark("password", "Password must be at least 6 characters.");

    if (isSignup) {
      if (!confirm) mark("confirm", "Please confirm your password.");
      else if (password && confirm !== password) mark("confirm", "Passwords do not match.");
    }

    if (firstBad) {
      firstBad.focus();
      return;
    }

    if (!isSignup && rememberBox) {
      if (rememberBox.checked) localStorage.setItem(REMEMBER_KEY, email);
      else localStorage.removeItem(REMEMBER_KEY);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = isSignup ? "Creating account..." : "Signing in...";

    const result = isSignup
      ? await signUp(email, password, name)
      : await signIn(email, password);

    submitBtn.disabled = false;
    submitBtn.textContent = isSignup ? "Create Account" : "Sign In";

    if (result.error) {
      showAlert(result.error.message);
    } else if (!result.data.session) {
      showAlert("Check your email to confirm your account, then sign in.", true);
    } else {
      location.hash = "#/feed";
    }
  });
}
