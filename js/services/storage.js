import { db } from "./supabase.js";

export function listGroupPhotos(groupId) {
  return db
    .from("photos")
    .select("id, file_path")
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });
}

export function createSignedUrls(paths, expiresIn = 3600) {
  return db.storage.from("photos").createSignedUrls(paths, expiresIn);
}

export function uploadPhoto(path, blob) {
  return db.storage.from("photos").upload(path, blob, { contentType: "image/jpeg" });
}

export function insertPhotoRecord(record) {
  return db.from("photos").insert(record);
}

export function removePhoto(paths) {
  return db.storage.from("photos").remove(paths);
}
