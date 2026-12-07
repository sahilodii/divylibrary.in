// "Recently viewed" strip. Records the last five packs opened from the grid.
import { RECENT_KEY, readJSON, writeJSON } from "../utils/storage.js";
import { loadRazorpay } from "./razorpay-loader.js";

const box = document.getElementById("recent");
const list = document.getElementById("recent-list");

const read = () => {
  const value = readJSON(RECENT_KEY, []);
  return Array.isArray(value) ? value : [];
};

function render() {
  const items = read().filter((id) => document.querySelector(`.pack[data-cat="${id}"]`));
  box.hidden = !items.length;
  list.replaceChildren(
    ...items.map((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = document.querySelector(`.pack[data-cat="${id}"] h3`).textContent;
      button.onclick = () => document.querySelector(`[data-view-pack="${id}"]`).click();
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
      writeJSON(RECENT_KEY, [id, ...read().filter((item) => item !== id)].slice(0, 5));
      render();
    },
    true,
  );
  render();
}
