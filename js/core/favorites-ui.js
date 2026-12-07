// Keeps the ♡/♥ buttons and the header saved counter in sync with state.
import { getSavedCount, hasSaved, subscribe, toggleSaved } from "./library-state.js";

export function refreshFavorites() {
  document.getElementById("saved-count").textContent = getSavedCount();
  document
    .querySelectorAll("[data-favorite-pack],[data-favorite-category]")
    .forEach((button) => {
      const type = button.hasAttribute("data-favorite-pack") ? "packs" : "categories";
      const key = button.dataset.favoritePack || button.dataset.favoriteCategory;
      const on = hasSaved(type, key);
      button.classList.toggle("is-saved", on);
      button.setAttribute("aria-pressed", on);
      button.textContent =
        type === "packs" ? (on ? "♥ Saved" : "♡ Save") : on ? "♥" : "♡";
    });
}

export function initFavoritesUI() {
  refreshFavorites();
  subscribe(refreshFavorites);

  document.addEventListener("click", (event) => {
    const button = event.target.closest(
      "[data-favorite-pack],[data-favorite-category]",
    );
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    toggleSaved(
      button.hasAttribute("data-favorite-pack") ? "packs" : "categories",
      button.dataset.favoritePack || button.dataset.favoriteCategory,
    );
  });
}
