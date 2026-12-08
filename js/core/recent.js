// "Recently viewed" strip. Records the last five packs opened from the grid.
import { RECENT_KEY, readJSON, writeJSON } from "../utils/storage.js";
import { loadRazorpay } from "./razorpay-loader.js";
import { isKnownPackage, openPackage } from "./package-nav.js";

const box = document.getElementById("recent");
const list = document.getElementById("recent-list");

const read = () => {
  const value = readJSON(RECENT_KEY, []);
  return Array.isArray(value) ? value : [];
};

function render() {
  // Drop stale ids from an older catalogue and anything that is not a real
  // pack, so a removed or renamed collection can never produce a button that
  // throws when clicked.
  const items = read().filter(
    (id) => isKnownPackage(id) && document.querySelector(`.pack[data-cat="${id}"] h3`),
  );
  box.hidden = !items.length;
  list.replaceChildren(
    ...items.map((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = document.querySelector(`.pack[data-cat="${id}"] h3`).textContent;
      // Ownership decides the target: an unpurchased pack opens the payment
      // dialog, a purchased one (or a Complete Library customer) opens My
      // Library. The card's own button swaps its attribute after purchase, so
      // looking it up by data-view-pack used to throw for owned packs.
      button.onclick = () => openPackage(id);
      return button;
    }),
  );
}

export function initRecent() {
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("[data-view-pack]");
      if (!button) return;
      // Preload checkout while the visitor reads the pack details.
      loadRazorpay().catch(() => {});
      const id = button.dataset.viewPack;
      if (!isKnownPackage(id)) return;
      writeJSON(RECENT_KEY, [id, ...read().filter((item) => item !== id)].slice(0, 5));
      render();
    },
    true,
  );
  render();
}
