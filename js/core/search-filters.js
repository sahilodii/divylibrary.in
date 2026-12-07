// Search box, category chips, "Saved" toggle and the deep-link open flow.
import { getCards } from "./catalogue.js";
import { packs, ALL_ACCESS_ID } from "../data/packs.js";
import { hasSaved, subscribe } from "./library-state.js";

const search = document.getElementById("search");
const count = document.getElementById("count");
const empty = document.getElementById("empty");

let active = "all";
let savedOnly = false;

export function filter() {
  let visible = 0;
  // trim so " history " behaves like "history"; type="search" strips newlines
  // but keeps leading spaces and tabs, which previously returned 0 results.
  const query = search.value.trim().toLowerCase();
  getCards().forEach((card) => {
    const ok =
      (active === "all" || card.dataset.cat === active) &&
      (!savedOnly || hasSaved("packs", card.dataset.cat)) &&
      (!query || (card.dataset.search || "").includes(query));
    card.hidden = !ok;
    if (ok) visible++;
  });
  count.textContent =
    "Showing " + visible + (savedOnly ? " saved" : " curated") + " pack" + (visible === 1 ? "" : "s");
  empty.hidden = visible !== 0;
}

function setActiveChip(id) {
  document
    .querySelectorAll(".filter")
    .forEach((button) => button.classList.toggle("active", button.dataset.filter === id));
}

export function openPack(cat) {
  active = cat;
  search.value = "";
  setActiveChip(cat);
  filter();
  window.DIVY_PAYMENTS?.openPack(cat);
}

export function initSearchFilters() {
  document.querySelectorAll(".filter").forEach((button) => {
    button.onclick = () => {
      active = button.dataset.filter;
      // Match openPack() and [data-jump]: choosing a category resets the
      // query. Previously the stale term was kept and ANDed with the chip,
      // so clicking "Hindi" while "mind" was in the box showed 0 results.
      search.value = "";
      setActiveChip(active);
      filter();
    };
  });

  search.oninput = filter;

  document.querySelectorAll("[data-jump]").forEach((button) => {
    button.onclick = (event) => {
      if (event.target.closest(".collection-save")) return;
      active = button.dataset.jump;
      search.value = "";
      setActiveChip(active);
      filter();
      document.getElementById("library").scrollIntoView({ behavior: "smooth" });
    };
  });

  // The collection cards are <div role="button" tabindex="0">, so Enter/Space
  // does not activate them on its own. Skip when the key lands on the inner
  // save button, which has its own handler.
  document.querySelectorAll(".collection").forEach((card) => {
    card.addEventListener("keydown", (event) => {
      if (event.target === card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        card.click();
      }
    });
  });

  document.getElementById("jump").onclick = () => {
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
    search.focus();
  };

  document.getElementById("saved-trigger").onclick = () => {
    savedOnly = !savedOnly;
    active = "all";
    search.value = "";
    const trigger = document.getElementById("saved-trigger");
    trigger.classList.toggle("saved-on", savedOnly);
    trigger.setAttribute("aria-pressed", savedOnly);
    setActiveChip("all");
    filter();
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
  };

  // A saved-pack change from the account layer must update a filtered view.
  subscribe(() => {
    if (savedOnly) filter();
  });

  window.addEventListener("divy:open-pack", (event) => {
    const id = event.detail?.packId;
    if (id === ALL_ACCESS_ID) {
      document.getElementById("access").scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (packs.some((pack) => pack[0] === id)) openPack(id);
  });
}
