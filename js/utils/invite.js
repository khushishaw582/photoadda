const PENDING_JOIN_KEY = "pendingJoin";

export function safeDecode(param) {
  let code = param;
  try { code = decodeURIComponent(param); } catch { /* keep raw param */ }
  return code;
}

export function getPendingJoin() {
  return localStorage.getItem(PENDING_JOIN_KEY);
}

export function setPendingJoin(code) {
  localStorage.setItem(PENDING_JOIN_KEY, code);
}

export function clearPendingJoin() {
  localStorage.removeItem(PENDING_JOIN_KEY);
}

export function buildInviteLink(inviteCode) {
  return location.origin + location.pathname + "#/join/" + encodeURIComponent(inviteCode);
}
