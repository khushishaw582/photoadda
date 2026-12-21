import { db } from "./supabase.js";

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
  return db.auth.signOut();
}

export function getProfileName(userId) {
  return db.from("profiles").select("name").eq("id", userId).single();
}
