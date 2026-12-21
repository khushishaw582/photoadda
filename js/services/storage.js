import { db } from "./supabase.js";

export function listGroupPhotos(groupId) {
  return db
    .from("photos")
    .select("id, file_path, uploader_id, taken_at, created_at")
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

export function deletePhotoRecord(photoId) {
  return db.from("photos").delete().eq("id", photoId);
}

export function listRecentPhotos(limit = 100) {
  return db
    .from("photos")
    .select("id, file_path, group_id, uploader_id, created_at, groups(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
}

export function countMyPhotos(userId) {
  return db
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("uploader_id", userId);
}