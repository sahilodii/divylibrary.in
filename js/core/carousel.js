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

// Autoplay, pause on hover/focus/hidden tab, swipe. The first rotation is
// delayed: swapping the hero image mid-load replaced the largest contentful
// paint with whichever slide happened to be showing when LCP was recorded, so
// LCP tracked this timer instead of the real paint (and the headline changed
// while a reader was still on it). Manual controls stay immediate.
function initAutoplay() {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let paused = false;
  let timer;

  const play = () => {
    clearInterval(timer);
    if (reduce) return;
    timer = setInterval(() => {
      if (!paused && !document.hidden) next();
    }, 6000);
  };

  stage.addEventListener("pointerenter", () => (paused = true));
  stage.addEventListener("pointerleave", () => (paused = false));
  stage.addEventListener("focusin", () => (paused = true));
  stage.addEventListener("focusout", () => (paused = false));

  let startX = null;
  stage.addEventListener("pointerdown", (event) => {
    startX = event.clientX;
  });
  stage.addEventListener("pointerup", (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 45) {
      if (dx < 0) next();
      else prev();
      play();
    }
  });

  document
    .querySelectorAll("#prev,#forward,#next,.pick")
    .forEach((button) => button.addEventListener("click", play));

  const start = () => setTimeout(play, 12000);
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}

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
  initAutoplay();
  // Compatibility: extras.js autoplay used to call these through window.
  window.DIVY_NEXT = next;
  window.DIVY_PREV = prev;
}
