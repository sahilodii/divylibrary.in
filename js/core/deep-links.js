// Shareable #pack-<id> deep links and the "copy link" button on pack details.
//
// The selected package has exactly one owner — the payment dialog — which
// announces every change through `divy:pack-selected`. This module only
// mirrors it, so a copied link always points at the package that is on screen
// (including the ₹29 Complete Library upgrade, which used to keep the previous
// pack's id) and never points at an empty or stale value.
import { isKnownPackage, openPackage } from "./package-nav.js";

let current = "";

const shareLabel = "🔗 Copy link to this pack";

const shareUrl = (id) => `${location.origin}${location.pathname}#pack-${encodeURIComponent(id)}`;

function setCurrent(id) {
  if (!isKnownPackage(id)) return;
  current = id;
  history.replaceState(null, "", "#pack-" + id);
}

export function initDeepLinks() {
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("[data-view-pack]");
      if (button) setCurrent(button.dataset.viewPack);
    },
    true,
  );

  window.addEventListener("divy:pack-selected", (event) => {
    setCurrent(event.detail?.packageId);
  });

  const share = document.getElementById("pack-share");
  share?.addEventListener("click", async () => {
    if (!isKnownPackage(current)) {
      share.textContent = "Open a pack to share";
      setTimeout(() => (share.textContent = shareLabel), 1800);
      return;
    }
    const url = shareUrl(current);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Divy Library", url });
      } else {
        await navigator.clipboard.writeText(url);
        share.textContent = "✓ Link copied";
      }
    } catch (error) {
      // A dismissed native share sheet is a user choice, not a failure.
      if (error?.name === "AbortError") return;
      // Native sharing failed (or the browser refused it): fall back to the
      // clipboard before reporting anything as failed.
      try {
        await navigator.clipboard.writeText(url);
        share.textContent = "✓ Link copied";
      } catch {
        share.textContent = "Copy failed";
      }
    }
    setTimeout(() => (share.textContent = shareLabel), 1800);
  });

  // Accept every valid package id, including complete_library (the old
  // [a-z]+ pattern rejected underscores) and unknown values are ignored.
  const match = location.hash.match(/^#pack-([A-Za-z0-9_-]+)$/);
  if (!match || !isKnownPackage(match[1])) return;
  const id = match[1];
  addEventListener("load", () =>
    setTimeout(() => {
      setCurrent(id);
      openPackage(id);
    }, 400),
  );
}
