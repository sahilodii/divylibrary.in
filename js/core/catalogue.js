// Renders the 12 pack cards and keeps their "owned / locked" state in sync.
import { packs } from "../data/packs.js";
import { isMember, isOwned, subscribe } from "./library-state.js";

const grid = document.getElementById("packs");
let cardElements = [];

function cardMarkup(pack) {
  const [id, title, label, topics, coverTitle, coverImage, price, listPrice] = pack;
  // Search corpus = title + label + topics + cover title only. Deliberately
  // NOT textContent, which also contains UI chrome ("Save", "95% OFF",
  // "₹180 / pack", "VIEW PACK") and made those words match every card.
  const search = [title, label, topics, coverTitle].join(" ").toLowerCase();
  return `<article class="pack" data-cat="${id}" data-search="${search}"><div class="art"><span class="sale">95% OFF</span><img loading="lazy" src="${coverImage}" alt="${title} collection"><strong>${coverTitle}</strong></div><div class="label">${label}</div><h3>${title}</h3><div class="topics">${topics}</div><button class="save-toggle" type="button" data-favorite-pack="${id}" aria-pressed="false">♡ Save</button><div class="price"><del>₹${listPrice}</del> ₹${price} / pack</div><button class="view" type="button" data-view-pack="${id}">VIEW PACK ↗</button></article>`;
}

// The history pack shows a stack of real covers instead of a single image.
const HISTORY_STACK =
  '<span class="sale">95% OFF</span><div class="stack"><img src="https://cdn01.sapnaonline.com/product_media/9788172764654/sm_9788172764654.jpg" alt="Mahabharata book cover"><img src="https://hindubookshop.com/cdn/shop/products/agni_purana_hindi_300x300.jpg?v=1538480183" alt="Agni Purana cover"><img src="https://bookkish.com/cdn/shop/products/shivpuran_400x.jpg?v=1724674452" alt="Shiva Purana cover"><img src="https://rasbiharilal.com/cdn/shop/products/Visnu_Purana_300x300.jpg?v=1560692359" alt="Vishnu Purana cover"><img src="https://cdn.exoticindia.com/images/products/original/books-2019-009/mzi097.webp" alt="Rigveda cover"></div><strong>Mahabharata</strong>';

export function renderCatalogue() {
  grid.innerHTML = packs.map(cardMarkup).join("");
  document.querySelector('.pack[data-cat="history"] .art').innerHTML = HISTORY_STACK;
  // Captured once, in source order: the sort module always sorts from this
  // original list, so sorting twice is stable and "Featured" stays reachable.
  cardElements = [...grid.children];
  paintOwned();
}

function paintOwned() {
  const member = isMember();
  document.querySelectorAll(".pack").forEach((card) => {
    const id = card.dataset.cat;
    const on = member && isOwned(id);
    const view = card.querySelector(".view");
    card.classList.toggle("is-owned", on);
    let state = card.querySelector(".state");
    if (!member) {
      state?.remove();
    } else {
      if (!state) {
        state = document.createElement("span");
        state.className = "state";
        card.querySelector(".art").append(state);
      }
      state.textContent = on ? "✓ In your library" : "🔒 Locked";
    }
    if (on) {
      view.removeAttribute("data-view-pack");
      view.dataset.openLibrary = "1";
      view.textContent = "OPEN IN MY LIBRARY ↗";
    } else {
      view.dataset.viewPack = id;
      delete view.dataset.openLibrary;
      view.textContent = "VIEW PACK ↗";
    }
  });
}

/** The original card order, used by the sort module. */
export const getCards = () => [...cardElements];
export const getPacks = () => packs;

export function initCatalogue() {
  renderCatalogue();
  subscribe(paintOwned);
  // Owned cards open the account library instead of the payment dialog.
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-library]")) window.DIVY_AUTH?.open?.();
  });
}
