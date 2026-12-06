// Public Supabase project settings. The anon/publishable key is designed for
// browser use; never put a service_role key or database password here.
window.DIVY_AUTH_CONFIG = {
  url: "https://kupggdxtgkgxahnuypsc.supabase.co",
  anonKey: "sb_publishable_yUyKLFmxDC35pJgsyQrqeA_uYAEKmpq"
};

// Single source of truth for browser storage keys (PROJECT_RULES R2.4).
// These values are frozen on purpose: renaming one would orphan the data
// existing users already have saved, so the strings must never change.
window.DIVY_STORAGE_KEYS = Object.freeze({
  saved: "divyLibrarySavedV1",
  offer: "divyOfferSeen"
});
