// Sort control. Sorts from the original card order, so repeated changes are
// stable and the default ("Featured") order can be restored by re-appending.
// Price sorting was removed: all 12 packs cost the same, so it reordered
// nothing while adding dead extraction code.
import { getCards } from "./catalogue.js";

const grid = document.getElementById("packs");

const byTitle = (a, b) =>
  a.querySelector("h3").textContent.localeCompare(b.querySelector("h3").textContent);

export function initSort() {
  document.getElementById("sort")?.addEventListener("change", (event) => {
    const value = event.target.value;
    const list = getCards();
    if (value === "az") list.sort(byTitle);
    if (value === "za") list.sort((a, b) => byTitle(b, a));
    list.forEach((card) => grid.append(card));
  });
}
