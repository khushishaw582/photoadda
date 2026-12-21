import { state } from "./state.js";
import { getSession } from "./services/auth.js";
import { joinGroup } from "./services/groups.js";
import { safeDecode, getPendingJoin, setPendingJoin, clearPendingJoin } from "./utils/invite.js";
import { feedPage, setupFeed } from "./pages/feed.js";
import { uploadPage, setupUpload } from "./pages/upload.js";
import { groupPage, setupGroup } from "./pages/group.js";
import { groupsPage, setupGroups } from "./pages/groups.js";
import { profilePage, setupProfile } from "./pages/profile.js";
import { loginPage, signupPage, setupAuthForm } from "./pages/auth.js";

const pages = {
  feed: feedPage,
  upload: uploadPage,
  group: groupPage,
  groups: groupsPage,
  profile: profilePage,
  login: loginPage,
  signup: signupPage,
};

const authRoutes = ["login", "signup"];
const view = document.getElementById("view");

export async function render() {
  const { data } = await getSession();
  state.currentUser = data.session ? data.session.user : null;

  const parts = (location.hash.replace("#/", "") || "feed").split("/");
  const route = parts[0];
  const param = parts[1];
  const isAuth = authRoutes.includes(route);

  // link like #/join/CODE: save code (localStorage survives new tab / installed app)
  if (route === "join" && param) {
    setPendingJoin(safeDecode(param));
  }

  // logged in + saved code -> join now
  const pending = getPendingJoin();
  if (state.currentUser && pending) {
    clearPendingJoin();
    const { error } = await joinGroup(pending);
    state.flash = error
      ? { text: error.message, ok: false }
      : { text: "Joined group!", ok: true };
    if (location.hash === "#/groups") render();
    else location.hash = "#/groups";
    return;
  }

  if (!state.currentUser && !isAuth) { location.hash = "#/login"; return; }
  if (state.currentUser && isAuth) { location.hash = "#/feed"; return; }

  const activeRoute = pages[route] ? route : "feed";
  view.innerHTML = pages[activeRoute]();
  document.querySelector(".nav").classList.toggle("hidden", isAuth);
  view.classList.toggle("no-nav", isAuth);

  const navRoute = activeRoute === "group" ? "groups" : activeRoute;
  document.querySelectorAll(".nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === navRoute);
  });

  if (isAuth) setupAuthForm(route);
  if (activeRoute === "feed") setupFeed();
  if (route === "upload") setupUpload();
  if (route === "profile") setupProfile();
  if (route === "groups") setupGroups();
  if (route === "group") setupGroup(param);
}