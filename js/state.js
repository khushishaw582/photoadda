export const state = {
  currentUser: null,
  myProfile: null, // { userId, name, avatarPath, avatarUrl, expiresAt }
  flash: null, // { text, ok } shown once on Groups page
  authError: null, // one-time message shown on Login after failed OAuth redirect
};
