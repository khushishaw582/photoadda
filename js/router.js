import { state } from "./state.js";
import { getSession } from "./services/auth.js";
import { joinGroup } from "./services/groups.js";
import { safeDecode, getPendingJoin, setPendingJoin, clearPendingJoin } from "./utils/invite.js";
import { feedPage, setupFeed } from "./pages/feed.js";
import { myPhotosPage, setupMyPhotos } from "./pages/my-photos.js";
import { sharedPage, setupShared } from "./pages/shared.js";
import { findPage, setupFind } from "./pages/find.js";
import { favoritesPage, setupFavorites } from "./pages/favorites.js";
import { trashPage, setupTrash } from "./pages/trash.js";
import { storagePage, setupStorage } from "./pages/storage.js";
import { uploadPage, setupUpload } from "./pages/upload.js";
import { groupPage, setupGroup } from "./pages/group.js";
import { groupsPage, setupGroups } from "./pages/groups.js";
import { createEventPage, setupCreateEvent } from "./pages/create-event.js";
import { profilePage, setupProfile } from "./pages/profile.js";
import { loginPage, signupPage, setupAuthForm } from "./pages/auth.js";

const pages = {
  feed: feedPage,
  "my-photos": myPhotosPage,
  shared: sharedPage,
  find: findPage,
  favorites: favoritesPage,
  trash: trashPage,
  storage: storagePage,
  upload: uploadPage,
  group: groupPage,
  groups: groupsPage,
  "create-event": createEventPage,
  profile: profilePage,
  login: loginPage,
  signup: signupPage,
};

const authRoutes = ["login", "signup"];
const view = document.getElementById("view");

export async function render() {
  const { data } = await getSession();
  state.currentUser = data.session ? data.session.user : null;

  const rawHash = location.hash;
  const search = new URLSearchParams(location.search);
  // Never overwrite an active OAuth callback before main.js finishes session exchange
  if (
    search.has("code") ||
    search.has("error") ||
    search.has("error_description") ||
    rawHash.includes("access_token=") ||
    rawHash.includes("error=")
  ) {
    return;
  }

  const parts = (rawHash.replace("#/", "") || "feed").split("/");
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

  const navRoute = (activeRoute === "group" || activeRoute === "create-event") ? "groups" : activeRoute;
  document.querySelectorAll(".nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === navRoute);
  });

  if (isAuth) setupAuthForm(route);
  if (activeRoute === "feed") setupFeed();
  if (activeRoute === "my-photos") setupMyPhotos();
  if (activeRoute === "shared") setupShared();
  if (activeRoute === "find") setupFind();
  if (activeRoute === "favorites") setupFavorites();
  if (activeRoute === "trash") setupTrash();
  if (activeRoute === "storage") setupStorage();
  if (route === "upload") setupUpload();
  if (route === "profile") setupProfile();
  if (route === "groups") setupGroups();
  if (route === "create-event") setupCreateEvent();
  if (route === "group") setupGroup(param);
}