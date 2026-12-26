import { state } from "./state.js";
import { render } from "./router.js";
import { getSession, onAuthStateChange } from "./services/auth.js";
import { initNavTooltip } from "./utils/nav-tooltip.js";

function readAuthCallback() {
  const search = new URLSearchParams(location.search);
  const rawHash = location.hash.startsWith("#") ? location.hash.slice(1) : location.hash;
  // Handle both "#access_token=..." and "#/route#access_token=..." edge cases safely
  const hashTokenPart = rawHash.includes("access_token=") || rawHash.includes("error=")
    ? rawHash.slice(rawHash.search(/(?:access_token|error)=/))
    : "";
  const hashParams = new URLSearchParams(hashTokenPart);

  const error =
    search.get("error_description") ||
    search.get("error") ||
    hashParams.get("error_description") ||
    hashParams.get("error");
  const hasCode = search.has("code");
  const hasToken = hashParams.has("access_token");

  return { error, hasCode, hasToken, isCallback: Boolean(error || hasCode || hasToken) };
}

function cleanUrlTo(hashRoute) {
  const basePath = location.pathname.replace(/index\.html$/, "");
  history.replaceState(null, "", `${basePath}${hashRoute}`);
}

async function waitForCallbackSession(timeoutMs = 5000) {
  return new Promise((resolve) => {
    let settled = false;
    let recoverySeen = false;
    let sub = null;
    let timer = null;

    const finish = (session, event) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (sub && sub.data && sub.data.subscription) sub.data.subscription.unsubscribe();
      resolve({ session: session || null, event: event || (recoverySeen ? "PASSWORD_RECOVERY" : null) });
    };

    sub = onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        recoverySeen = true;
        if (session) finish(session, event);
        return;
      }
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")) {
        finish(session, event);
      }
    });

    timer = setTimeout(async () => {
      const retry = await getSession();
      finish(retry.data ? retry.data.session : null, null);
    }, timeoutMs);

    getSession().then(({ data }) => {
      if (data && data.session && !location.hash.includes("type=recovery")) {
        finish(data.session, recoverySeen ? "PASSWORD_RECOVERY" : "INITIAL_SESSION");
      }
    }).catch(() => {});
  });
}

async function bootstrap() {
  initNavTooltip();

  const cb = readAuthCallback();
  if (cb.error) {
    try {
      state.authError = decodeURIComponent(cb.error.replace(/\+/g, " "));
    } catch {
      state.authError = cb.error;
    }
    cleanUrlTo("#/login");
  } else if (cb.hasCode || cb.hasToken) {
    const view = document.getElementById("view");
    if (view) {
      view.innerHTML = '<div class="auth-shell"><p class="muted">Completing sign-in…</p></div>';
    }
    const { session, event } = await waitForCallbackSession();
    if (session) {
      state.currentUser = session.user;
      cleanUrlTo(event === "PASSWORD_RECOVERY" ? "#/profile" : "#/feed");
    } else {
      state.authError = "Google sign-in could not be completed. Please check your connection or try again.";
      cleanUrlTo("#/login");
    }
  }

  let activeUserId = state.currentUser ? state.currentUser.id : null;

  onAuthStateChange((event, session) => {
    const nextUserId = session && session.user ? session.user.id : null;
    state.currentUser = session ? session.user : null;

    if (event === "PASSWORD_RECOVERY") {
      location.hash = "#/profile";
      return;
    }

    if (event === "SIGNED_IN" && session) {
      const route = (location.hash.replace("#/", "") || "").split("/")[0];
      const userChanged = nextUserId !== activeUserId;
      activeUserId = nextUserId;
      if (!route || route === "login" || route === "signup") {
        location.hash = "#/feed";
      } else if (userChanged) {
        render();
      }
      return;
    }

    if (event === "SIGNED_OUT") {
      activeUserId = null;
      state.myProfile = null;
      const route = (location.hash.replace("#/", "") || "").split("/")[0];
      if (route !== "login" && route !== "signup") {
        location.hash = "#/login";
      }
    }
  });

  window.addEventListener("hashchange", render);
  render();
}

bootstrap();
