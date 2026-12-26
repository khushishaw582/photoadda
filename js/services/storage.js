import { db } from "./supabase.js";

export function listGroupPhotos(groupId) {
  return db
    .from("photos")
    .select("id, file_path, uploader_id, taken_at, created_at")
    .eq("group_id", groupId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
}

// Includes soft-deleted rows for storage cleanup when an event is deleted
export function listAllGroupPhotoPaths(groupId) {
  return db
    .from("photos")
    .select("file_path, uploader_id")
    .eq("group_id", groupId);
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
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit);
}

export function countMyPhotos(userId) {
  return db
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("uploader_id", userId)
    .is("deleted_at", null);
}

export function listMyPhotos(userId, limit = 100) {
  return db
    .from("photos")
    .select("id, file_path, group_id, uploader_id, created_at, groups(name)")
    .eq("uploader_id", userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(limit);
}

// Favorites (public.favorites table)
export function getFavoriteIds(userId) {
  return db.from("favorites").select("photo_id").eq("user_id", userId);
}

export function listFavoritePhotos(userId) {
  return db
    .from("favorites")
    .select("photo_id, created_at, photos(id, file_path, group_id, uploader_id, created_at, deleted_at, groups(name))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
}

export function addFavorite(userId, photoId) {
  return db.from("favorites").insert({ user_id: userId, photo_id: photoId });
}

export function removeFavorite(userId, photoId) {
  return db.from("favorites").delete().eq("user_id", userId).eq("photo_id", photoId);
}

// Trash (requires photos.deleted_at column & RLS policies in Supabase)
export function listTrashedPhotos() {
  return db
    .from("photos")
    .select("id, file_path, group_id, uploader_id, created_at, deleted_at, groups(name)")
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
}

export function restorePhoto(photoId) {
  return db.from("photos").update({ deleted_at: null }).eq("id", photoId);
}

export function softDeletePhoto(photoId) {
  return db.from("photos").update({ deleted_at: new Date().toISOString() }).eq("id", photoId);
}