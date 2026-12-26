import { db } from "./supabase.js";
import { state } from "../state.js";
import { SUPABASE_URL, SUPABASE_KEY } from "../config.js";

const AVATAR_CACHE_TTL_MS = 50 * 60 * 1000; // refresh before 1h signed URL expiry

export function getSession() {
  return db.auth.getSession();
}

export function signIn(email, password) {
  return db.auth.signInWithPassword({ email, password });
}

export function signUp(email, password, name) {
  return db.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
}

export function signOut() {
  state.myProfile = null;
  return db.auth.signOut();
}

export function getProfileName(userId) {
  return db.from("profiles").select("name").eq("id", userId).single();
}

export function getProfile(userId) {
  return db.from("profiles").select("name, avatar_path").eq("id", userId).single();
}

export function updateProfileName(userId, name) {
  return db.from("profiles").update({ name }).eq("id", userId);
}

export function updateAvatarPath(userId, avatarPath) {
  return db.from("profiles").update({ avatar_path: avatarPath }).eq("id", userId);
}

export function uploadAvatar(path, blob) {
  return db.storage.from("avatars").upload(path, blob, {
    contentType: "image/jpeg",
    upsert: true,
  });
}

export function removeAvatarFile(path) {
  return db.storage.from("avatars").remove([path]);
}

export function getAvatarSignedUrl(path, expiresIn = 3600) {
  return db.storage.from("avatars").createSignedUrl(path, expiresIn);
}

export function getAvatarSignedUrls(paths, expiresIn = 3600) {
  return db.storage.from("avatars").createSignedUrls(paths, expiresIn);
}

export function setMyProfileCache(userId, { name, avatarPath, avatarUrl }) {
  state.myProfile = {
    userId,
    name: name || "",
    avatarPath: avatarPath || null,
    avatarUrl: avatarUrl || null,
    expiresAt: Date.now() + AVATAR_CACHE_TTL_MS,
  };
  return state.myProfile;
}

export async function getMyProfileCached(userId, force = false) {
  const cached = state.myProfile;
  if (!force && cached && cached.userId === userId && Date.now() < cached.expiresAt) {
    return cached;
  }

  let name = "";
  let avatarPath = null;
  let avatarUrl = null;

  const res = await getProfile(userId);
  if (res.error && res.error.code === "42703") {
    const fb = await getProfileName(userId);
    if (fb.data) name = fb.data.name || "";
  } else if (res.data) {
    name = res.data.name || "";
    avatarPath = res.data.avatar_path || null;
    if (avatarPath) {
      const signed = await getAvatarSignedUrl(avatarPath, 3600);
      if (signed.data && signed.data.signedUrl) avatarUrl = signed.data.signedUrl;
    }
  }

  return setMyProfileCache(userId, { name, avatarPath, avatarUrl });
}

export function updatePassword(password) {
  return db.auth.updateUser({ password });
}

function getAuthRedirectUrl() {
  // Strip trailing index.html and omit hash fragments so OAuth ?code= / #access_token= never collide with #/ routes
  const basePath = location.pathname.replace(/index\.html$/, "");
  return `${location.origin}${basePath}`;
}

export function resetPassword(email) {
  return db.auth.resetPasswordForEmail(email, { redirectTo: getAuthRedirectUrl() });
}

export async function isGoogleAuthEnabled() {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!res.ok) return null;
    const settings = await res.json();
    return Boolean(settings && settings.external && settings.external.google);
  } catch {
    return null;
  }
}

export function signInWithGoogle() {
  return db.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: getAuthRedirectUrl(),
    },
  });
}

export function onAuthStateChange(callback) {
  return db.auth.onAuthStateChange(callback);
}
