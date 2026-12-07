// Sort control. Sorts from the original card order, so repeated changes are
// stable and the default ("Featured") order can be restored by re-appending.
import { getCards } from "./catalogue.js";

const grid = document.getElementById("packs");

const priceOf = (card) => {
  const match = [...card.querySelector(".price").textContent.matchAll(/₹(\d+)/g)].pop();
  return match ? +match[1] : 0;
};

export function initSort() {
  document.getElementById("sort")?.addEventListener("change", (event) => {
    const value = event.target.value;
    const list = getCards();
    if (value === "p-asc") list.sort((a, b) => priceOf(a) - priceOf(b));
    if (value === "p-desc") list.sort((a, b) => priceOf(b) - priceOf(a));
    if (value === "az")
      list.sort((a, b) =>
        a.querySelector("h3").textContent.localeCompare(b.querySelector("h3").textContent),
      );
    list.forEach((card) => grid.append(card));
  });
}
