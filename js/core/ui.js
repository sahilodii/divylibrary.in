// Site chrome: sticky-header shadow, back-to-top, scroll progress, save toast,
// mobile menu, scroll reveal, intro offer, and image load skeletons.
import { packs } from "../data/packs.js";
import { isOwned, subscribe } from "./library-state.js";

const header = document.querySelector(".header");
const backToTop = document.getElementById("top");

function initScrollChrome() {
  const bar = document.createElement("div");
  bar.id = "progress";
  document.body.append(bar);

  // One rAF-throttled scroll handler for all three effects. They used to be
  // three separate listeners doing the same layout reads.
  const onScroll = () => {
    const y = scrollY;
    header?.classList.toggle("scrolled", y > 8);
    backToTop.classList.toggle("show", y > 450);
    const doc = document.documentElement;
    bar.style.transform = `scaleX(${y / Math.max(1, doc.scrollHeight - innerHeight)})`;
  };

  let frame = 0;
  addEventListener(
    "scroll",
    () => {
      frame ||
        (frame = requestAnimationFrame(() => {
          frame = 0;
          onScroll();
        }));
    },
    { passive: true },
  );
  onScroll();

  backToTop.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
}

function initImageSkeletons() {
  const done = (image) => image.classList.add("loaded");
  document.addEventListener(
    "load",
    (event) => {
      if (event.target.tagName === "IMG") done(event.target);
    },
    true,
  );
  document.addEventListener(
    "error",
    (event) => {
      if (event.target.tagName === "IMG") done(event.target);
    },
    true,
  );
  document.querySelectorAll("img").forEach((image) => {
    if (image.complete) done(image);
  });
}

function initReveal() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
        setTimeout(() => entry.target.classList.remove("reveal", "in"), 900);
      }),
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );
  document
    .querySelectorAll(".section .head,.collection,.benefit,.faq details,.pricing>*,.footer section")
    .forEach((element, index) => {
      element.classList.add("reveal");
      element.style.transitionDelay = (index % 4) * 70 + "ms";
      observer.observe(element);
    });
}

function initActiveNav() {
  const links = [...document.querySelectorAll(".navlinks a")];
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting)
          links.forEach((link) =>
            link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id),
          );
      }),
    { rootMargin: "-45% 0px -50% 0px" },
  );
  links.forEach((link) => {
    const section = document.querySelector(link.getAttribute("href"));
    if (section) observer.observe(section);
  });
}

function initToast() {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  let timer;
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite-pack]");
    if (!button) return;
    // Deferred so the save handler has already flipped aria-pressed.
    setTimeout(() => {
      toast.textContent =
        button.getAttribute("aria-pressed") === "true"
          ? "♥ Saved to your shelf"
          : "Removed from saved";
      toast.classList.add("show");
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove("show"), 1800);
    }, 0);
  });
}

function initMobileMenu() {
  const menuButton = document.getElementById("menu-toggle");
  if (!header || !menuButton) return;
  const setOpen = (open) => {
    header.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", open);
    menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuButton.textContent = open ? "✕" : "☰";
  };
  menuButton.addEventListener("click", () => setOpen(!header.classList.contains("open")));
  document.querySelectorAll(".navlinks a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });
  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("open")) {
      setOpen(false);
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (header.classList.contains("open") && !header.contains(event.target)) setOpen(false);
  });
  matchMedia("(min-width:901px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

function initOffer() {
  const offer = document.getElementById("offer");
  // The bar sells the ₹29 Complete Library, so a customer who already owns
  // every shelf must never be shown it. Ownership arrives asynchronously from
  // the account layer, and it can land BEFORE this module initialises, so the
  // state is read once up front as well as on every "owned" notification.
  const ownsEverything = () => packs.every((pack) => isOwned(pack[0]));
  // allowShow keeps the original 4-second delay: the first call only syncs
  // visibility, it never reveals the bar early.
  const refresh = (allowShow) => {
    const own = ownsEverything();
    offer.hidden = own;
    if (own) offer.classList.remove("show");
    else if (allowShow && !sessionStorage.getItem("divyOfferSeen"))
      offer.classList.add("show");
  };
  subscribe((reason) => {
    if (reason === "owned") refresh(true);
  });
  refresh(false);

  setTimeout(() => refresh(true), 4000);
  document.getElementById("close-offer").onclick = () => {
    offer.classList.remove("show");
    sessionStorage.setItem("divyOfferSeen", "1");
  };
  document.getElementById("offer-cta").onclick = () => {
    offer.classList.remove("show");
    // On phones the bar is parked over the catalogue, so scrolling to the
    // pricing section would only move the customer away from the packs: open
    // the existing ₹29 checkout instead. One dialog, no extra payment code.
    if (matchMedia("(max-width: 700px)").matches)
      window.DIVY_PAYMENTS?.openPack?.("complete_library");
    else document.getElementById("access").scrollIntoView({ behavior: "smooth" });
  };
}

export function initUi() {
  initScrollChrome();
  initImageSkeletons();
  initReveal();
  initActiveNav();
  initToast();
  initMobileMenu();
  initOffer();

  // The site is a single page; keep the browser from restoring a stale scroll
  // position on reload, but respect explicit #section deep links.
  history.scrollRestoration = "manual";
  if (!location.hash) scrollTo(0, 0);
}
