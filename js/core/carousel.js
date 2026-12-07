// Hero carousel: content swap, preloading, keyboard arrows.
import { slides } from "../data/slides.js";
import { refreshFavorites } from "./favorites-ui.js";

let index = 0;
let busy = false;
let ran = false;

function slideNow(n) {
  index = (n + slides.length) % slides.length;
  const item = slides[index];
  const cover = document.querySelector(".cover");
  const left = document.querySelector(".side:not(.right)");
  const right = document.querySelector(".side.right");
  document.getElementById("cover-title").textContent = item.name;
  document.getElementById("kicker").textContent = item.kicker;
  document.getElementById("headline").innerHTML = item.headline;
  document.getElementById("hero-img").src = item.image;
  document.getElementById("hero-img").alt = item.alt;
  document.getElementById("cover-brand").textContent = item.brand;
  document.getElementById("cover-subtitle").textContent = item.subtitle;
  document.getElementById("slide-no").textContent = String(index + 1).padStart(2, "0") + " / 03";
  document.getElementById("side-title-left").textContent = item.left;
  document.getElementById("side-title-right").textContent = item.right;
  document.getElementById("side-img-left").src = item.leftImage;
  document.getElementById("side-img-left").alt = item.leftAlt;
  document.getElementById("side-img-right").src = item.rightImage;
  document.getElementById("side-img-right").alt = item.rightAlt;
  cover.style.setProperty("--c", item.color);
  cover.classList.remove("arrive");
  left.classList.remove("arrive");
  right.classList.remove("arrive");
  void cover.offsetWidth;
  cover.classList.add("arrive");
  left.classList.add("arrive");
  right.classList.add("arrive");
  document.querySelectorAll(".pick").forEach((button, i) => button.classList.toggle("active", i === index));
  refreshFavorites();
}

export function slide(n) {
  if (busy) return;
  if (!ran || matchMedia("(prefers-reduced-motion:reduce)").matches) {
    ran = true;
    return slideNow(n);
  }
  busy = true;
  const elements = [...document.querySelectorAll(".cover,.side,#headline,#kicker")];
  const target = ((n % slides.length) + slides.length) % slides.length;
  const item = slides[target];
  elements.forEach((element) => element.classList.add("leaving"));
  const load = (url) =>
    new Promise((resolve) => {
      const image = new Image();
      image.onload = image.onerror = resolve;
      image.src = url;
    });
  Promise.race([
    Promise.all([item.image, item.leftImage, item.rightImage].map(load)),
    new Promise((resolve) => setTimeout(resolve, 1200)),
  ]).then(() =>
    setTimeout(() => {
      slideNow(target);
      elements.forEach((element) => element.classList.remove("leaving"));
      busy = false;
    }, 260),
  );
}

export const next = () => slide(index + 1);
export const prev = () => slide(index - 1);

export function initCarousel() {
  // Warm the cache so the first transition never waits on the network.
  slides.forEach((item) =>
    [item.image, item.leftImage, item.rightImage].forEach((url) => {
      const image = new Image();
      image.src = url;
    }),
  );

  document.getElementById("prev").onclick = () => slide(index - 1);
  document.getElementById("forward").onclick = () => slide(index + 1);
  document.getElementById("next").onclick = () => slide(index + 1);
  document.querySelectorAll("[data-pick]").forEach((button) => {
    button.onclick = () => slide(Number(button.dataset.pick));
  });

  document.addEventListener("keydown", (event) => {
    // optional chaining: event.target can be the document itself (synthetic
    // events, or some IME/edge cases), which has no .closest()
    if (event.target.closest?.(".featured-layout") && event.key === "ArrowRight") slide(index + 1);
    if (event.target.closest?.(".featured-layout") && event.key === "ArrowLeft") slide(index - 1);
  });

  refreshFavorites();
  // Compatibility: extras.js autoplay used to call these through window.
  window.DIVY_NEXT = next;
  window.DIVY_PREV = prev;
}
