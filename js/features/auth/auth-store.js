// Shared, non-DOM state for the account feature.
//
// One object instead of a dozen module-level `let`s: the UI reads it, the
// session layer writes it, and subscribers are told when the signed-in user
// changes so no module has to import another just to refresh a label.

export const state = {
  /** Supabase user object, or null when signed out. */
  user: null,
  /** "login" | "signup" | "forgot" | "recovery" | "account" */
  mode: "login",
  /** True while a form submission is in flight. */
  busy: false,
  /** Profile-page data (real Supabase rows only). */
  member: {
    userId: null,
    saved: [],
    purchases: [],
    sandboxAccess: [],
    sandboxTransactions: [],
    sandboxOrders: [],
    loading: false,
    error: "",
  },
  /** Bumped on every user change so a slow response can be discarded. */
  memberLoadToken: 0,
  memberLoadPromise: null,
};

export const emptyMember = (userId = null, loading = false) => ({
  userId,
  saved: [],
  purchases: [],
  sandboxAccess: [],
  sandboxTransactions: [],
  sandboxOrders: [],
  loading,
  error: "",
});

const sessionListeners = new Set();

/** Subscribe to sign-in / sign-out. Returns an unsubscribe function. */
export function onSessionChange(listener) {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}

export function setUser(user) {
  state.user = user || null;
  for (const listener of sessionListeners) listener(state.user);
}
