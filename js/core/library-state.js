// Single source of truth for "saved packs" and "owned packs".
//
// Pure state + persistence: no DOM here. The catalogue, the save buttons and
// the filter bar subscribe and re-render themselves. Keeping this separate is
// what lets the account layer (auth) and the catalogue layer talk without
// importing each other.
import { packs, ALL_ACCESS_ID } from "../data/packs.js";
import { SAVED_KEY, readJSON, writeJSON } from "../utils/storage.js";

const normalize = (list) => (Array.isArray(list) ? [...new Set(list)] : []);

// The stored shape has always been { packs: [...] }; keep it that way.
let saved = { packs: [] };
let accountUserId = null;
let owned = new Set();
let member = false;
const listeners = new Set();

const initial = readJSON(SAVED_KEY, { packs: [] });
saved = { packs: normalize(initial.packs) };
writeJSON(SAVED_KEY, saved);

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(reason) {
  for (const listener of listeners) listener(reason);
}

export const hasSaved = (type, key) => type === "packs" && saved.packs.includes(key);
export const getSavedPackIds = () => [...saved.packs];
export const getSavedCount = () => saved.packs.length;
export const isMember = () => member;
export const isOwned = (id) => member && owned.has(id);

// Guests persist to localStorage; a signed-in account persists to Supabase
// through the divy:favorite-toggle event, so it must not overwrite local state.
function persist() {
  if (!accountUserId) writeJSON(SAVED_KEY, saved);
}

/**
 * Toggle one saved pack. Returns true when the pack is now saved.
 * Only packs are savable today; the old code also accepted a "categories"
 * type whose array was never initialised, so clicking such a button threw.
 */
export function toggleSaved(type, key) {
  if (type !== "packs") return false;
  const index = saved.packs.indexOf(key);
  const nowSaved = index < 0;
  if (nowSaved) saved.packs.push(key);
  else saved.packs.splice(index, 1);
  persist();
  notify("saved");
  window.dispatchEvent(
    new CustomEvent("divy:favorite-toggle", {
      detail: { packId: key, saved: nowSaved },
    }),
  );
  return nowSaved;
}

export function setAccountSavedPacks(userId, ids) {
  accountUserId = userId;
  saved = { packs: normalize(ids) };
  notify("saved");
}

export function clearAccountSavedPacks() {
  accountUserId = null;
  saved = { packs: normalize(readJSON(SAVED_KEY, { packs: [] }).packs) };
  notify("saved");
}

export function setOwnedPacks(ids) {
  member = true;
  owned = new Set(ids.includes(ALL_ACCESS_ID) ? packs.map((pack) => pack[0]) : ids);
  notify("owned");
}

export function clearOwnedPacks() {
  member = false;
  owned = new Set();
  notify("owned");
}

// Compatibility surface: auth.js and payments.js still call window.DIVY_LIBRARY.
// It is now a thin facade over this module rather than the only implementation.
window.DIVY_LIBRARY = {
  setAccountSavedPacks,
  clearAccountSavedPacks,
  toggleFavorite: (id) => toggleSaved("packs", id),
  getSavedPackIds,
  setOwnedPacks,
  clearOwnedPacks,
};
