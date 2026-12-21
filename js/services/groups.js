import { db } from "./supabase.js";

export function listMyGroups(userId) {
  return db
    .from("group_members")
    .select("role, groups(id, name, invite_code)")
    .eq("user_id", userId);
}

export function getGroup(groupId) {
  return db.from("groups").select("name").eq("id", groupId).single();
}

export function createGroup(name) {
  return db.rpc("create_group", { gname: name });
}

export function joinGroup(code) {
  return db.rpc("join_group", { code });
}
