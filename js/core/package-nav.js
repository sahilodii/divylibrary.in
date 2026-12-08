// One rule for "open this package": an owned collection goes to My Library,
// everything else opens the existing payment dialog. Both the recently-viewed
// strip and the share/deep-link module use it, so there is no second copy of
// the ownership check or of the navigation call.
import { packs } from "../data/packs.js";
import { packageCatalog } from "../data/package-catalog.js";
import { isMember, isOwned } from "./library-state.js";

export function isKnownPackage(id) {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(packageCatalog, id);
}

/** True when the account holds every collection (a Complete Library customer). */
export function ownsAllCollections() {
  return isMember() && packs.every((pack) => isOwned(pack[0]));
}

/**
 * Open a package by id. Returns false for unknown ids so callers can ignore
 * stale or invalid values without throwing.
 */
export function openPackage(id) {
  if (!isKnownPackage(id)) return false;
  const owned = isOwned(id) || (id === "complete_library" && ownsAllCollections());
  if (owned) window.DIVY_AUTH?.open?.();
  else window.DIVY_PAYMENTS?.openPack?.(id);
  return true;
}
