import { db } from "./supabase.js";

export function listMyGroups(userId) {
  return db
    .from("group_members")
    .select("role, groups(id, name, invite_code)")
    .eq("user_id", userId);
}

export function getGroup(groupId) {
  return db.from("groups").select("id, name, invite_code").eq("id", groupId).single();
}

export function listGroupMembersByGroupIds(groupIds) {
  return db
    .from("group_members")
    .select("group_id, user_id")
    .in("group_id", groupIds);
}

export function listGroupMembers(groupId) {
  return db
    .from("group_members")
    .select("user_id, role")
    .eq("group_id", groupId);
}

export function getProfilesByIds(userIds) {
  return db
    .from("profiles")
    .select("id, name, avatar_path")
    .in("id", userIds);
}

export function createGroup(name) {
  return db.rpc("create_group", { gname: name });
}

export function joinGroup(code) {
  return db.rpc("join_group", { code });
}
