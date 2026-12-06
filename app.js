(() => {
  const packs = [
    [
      "history",
      "History & Indian Heritage",
      "INDIAN CLASSICS",
      "Mahabharata · Puranas · Vedas",
      "Mahabharata",
      "https://cdn01.sapnaonline.com/product_media/9788172764654/sm_9788172764654.jpg",
      9,
      180,
    ],
    [
      "mind",
      "Psychology & Self-Mastery",
      "MIND · HABITS",
      "Personal growth · habits · focus",
      "Atomic Habits",
      "https://m.media-amazon.com/images/I/81dYhMkYd7L._AC_UF400%2C600_QL80_.jpg",
      9,
      180,
    ],
    [
      "money",
      "Money & Business",
      "MONEY · WORK",
      "Finance · investing · ideas",
      "Psychology of Money",
      "https://images.unsplash.com/photo-1660854088062-c178a98550cd?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "marketing",
      "Marketing & Digital Growth",
      "MARKETING · DIGITAL",
      "Digital marketing · creator business",
      "Dotcom Secrets",
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "spirituality",
      "Spiritual Wisdom",
      "WISDOM · ASTROLOGY",
      "Spiritual reading · astrology",
      "Words to Keep",
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "wellness",
      "Holistic Health",
      "HEALTH · WELLNESS",
      "Yoga · Ayurveda · daily wellbeing",
      "Rest & Restore",
      "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "hindi",
      "Hindi Reading Vault",
      "HINDI EBOOKS",
      "Hindi bundles · mixed reading",
      "हिंदी संग्रह",
      "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "english",
      "English Reading Room",
      "ENGLISH · STORIES",
      "Stories · novels · self-help",
      "Stories That Stay",
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "food",
      "Recipe & Food Library",
      "FOOD · COOKING",
      "Recipes · cooking collections",
      "A Table of Ideas",
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "kids",
      "Kids Learning & Creativity",
      "KIDS · CREATIVITY",
      "Learning · coloring · comics",
      "Make Room to Wonder",
      "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "relationships",
      "Relationships & Human Nature",
      "RELATIONSHIPS · LIFE",
      "Connection · communication",
      "Better Together",
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
    [
      "career",
      "Career & Curiosity",
      "CAREER · SKILLS",
      "Competitive books · special topics",
      "Keep Learning",
      "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=500&q=80",
      9,
      180,
    ],
  ];
  // auth-config.js owns the frozen key, but that file can be served stale
  // independently of this one. Reading an undefined global here threw and
  // killed the entire IIFE above, so nothing rendered at all — no cards, no
  // search, no filters. The fallback is the same frozen value, so stored data
  // is untouched (PROJECT_RULES R2.4: the string never changes).
  const favKey = window.DIVY_STORAGE_KEYS?.saved || "divyLibrarySavedV1";
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(favKey) || '{"packs":[],"categories":[]}');
  } catch {
    saved = { packs: [] };
  }
  saved = { packs: Array.isArray(saved.packs) ? [...new Set(saved.packs)] : [] };
  localStorage.setItem(favKey, JSON.stringify(saved));
  let accountUserId = null;
  let savedOnly = false;
  const hasSaved = (t, k) => t === "packs" && saved.packs.includes(k);
  const persistSaved = () => {
    if (!accountUserId) localStorage.setItem(favKey, JSON.stringify(saved));
  };
  const updateSavedUI = () => {
    document.getElementById("saved-count").textContent = saved.packs.length;
    document.querySelectorAll("[data-favorite-pack],[data-favorite-category]").forEach(b => {
      const type = b.hasAttribute("data-favorite-pack") ? "packs" : "categories",
        key = b.dataset.favoritePack || b.dataset.favoriteCategory,
        on = hasSaved(type, key);
      b.classList.toggle("is-saved", on);
      b.setAttribute("aria-pressed", on);
      b.textContent = type === "packs" ? (on ? "♥ Saved" : "♡ Save") : on ? "♥" : "♡";
    });
  };
  document.getElementById("packs").innerHTML = packs
    .map(
      p =>
        '<article class="pack" data-cat="' +
        p[0] +
        '" data-search="' +
        // Search corpus = title + label + topics + cover title only. Deliberately
        // NOT textContent, which also contains UI chrome ("Save", "95% OFF",
        // "₹180 / pack", "VIEW PACK") and made those words match every card.
        (p[1] + " " + p[2] + " " + p[3] + " " + p[4]).toLowerCase() +
        '"><div class="art"><span class="sale">95% OFF</span><img loading="lazy" src="' +
        p[5] +
        '" alt="' +
        p[1] +
        ' collection"><strong>' +
        p[4] +
        '</strong></div><div class="label">' +
        p[2] +
        "</div><h3>" +
        p[1] +
        '</h3><div class="topics">' +
        p[3] +
        '</div><button class="save-toggle" type="button" data-favorite-pack="' +
        p[0] +
        '" aria-pressed="false">♡ Save</button><div class="price"><del>₹' +
        p[7] +
        "</del> ₹" +
        p[6] +
        ' / pack</div><button class="view" type="button" data-view-pack="' +
        p[0] +
        '">VIEW PACK ↗</button></article>'
    )
    .join("");
  document.querySelector('.pack[data-cat="history"] .art').innerHTML =
    '<span class="sale">95% OFF</span><div class="stack"><img src="https://cdn01.sapnaonline.com/product_media/9788172764654/sm_9788172764654.jpg" alt="Mahabharata book cover"><img src="https://hindubookshop.com/cdn/shop/products/agni_purana_hindi_300x300.jpg?v=1538480183" alt="Agni Purana cover"><img src="https://bookkish.com/cdn/shop/products/shivpuran_400x.jpg?v=1724674452" alt="Shiva Purana cover"><img src="https://rasbiharilal.com/cdn/shop/products/Visnu_Purana_300x300.jpg?v=1560692359" alt="Vishnu Purana cover"><img src="https://cdn.exoticindia.com/images/products/original/books-2019-009/mzi097.webp" alt="Rigveda cover"></div><strong>Mahabharata</strong>';
  let owned = new Set(),
    member = false;
  const paintOwned = () =>
    document.querySelectorAll(".pack").forEach(c => {
      const id = c.dataset.cat,
        on = member && owned.has(id),
        v = c.querySelector(".view");
      c.classList.toggle("is-owned", on);
      let st = c.querySelector(".state");
      if (!member) {
        st && st.remove();
      } else {
        if (!st) {
          st = document.createElement("span");
          st.className = "state";
          c.querySelector(".art").append(st);
        }
        st.textContent = on ? "✓ In your library" : "🔒 Locked";
      }
      if (on) {
        v.removeAttribute("data-view-pack");
        v.dataset.openLibrary = "1";
        v.textContent = "OPEN IN MY LIBRARY ↗";
      } else {
        v.dataset.viewPack = id;
        delete v.dataset.openLibrary;
        v.textContent = "VIEW PACK ↗";
      }
    });
  document.addEventListener("click", e => {
    if (e.target.closest("[data-open-library]")) window.DIVY_AUTH?.open?.();
  });
  let active = "all";
  const cards = [...document.querySelectorAll(".pack")],
    search = document.getElementById("search");
  function filter() {
    let n = 0;
    // trim so " history " behaves like "history"; type="search" strips newlines
    // but keeps leading spaces and tabs, which previously returned 0 results.
    const q = search.value.trim().toLowerCase();
    cards.forEach(c => {
      const ok =
        (active === "all" || c.dataset.cat === active) &&
        (!savedOnly || hasSaved("packs", c.dataset.cat)) &&
        (!q || (c.dataset.search || "").includes(q));
      c.hidden = !ok;
      if (ok) n++;
    });
    document.getElementById("count").textContent =
      "Showing " + n + (savedOnly ? " saved" : " curated") + " pack" + (n === 1 ? "" : "s");
    document.getElementById("empty").hidden = n !== 0;
  }
  function openPack(cat) {
    active = cat;
    search.value = "";
    document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b.dataset.filter === cat));
    filter();
    window.DIVY_PAYMENTS?.openPack(cat);
  }
  document.querySelectorAll(".filter").forEach(
    b =>
      (b.onclick = () => {
        active = b.dataset.filter;
        // Match openPack() and [data-jump]: choosing a category resets the
        // query. Previously the stale term was kept and ANDed with the chip,
        // so clicking "Hindi" while "mind" was in the box showed 0 results.
        search.value = "";
        document.querySelectorAll(".filter").forEach(x => x.classList.toggle("active", x === b));
        filter();
      })
  );
  search.oninput = filter;
  document.querySelectorAll("[data-jump]").forEach(
    b =>
      (b.onclick = e => {
        if (e.target.closest(".collection-save")) return;
        active = b.dataset.jump;
        search.value = "";
        document
          .querySelectorAll(".filter")
          .forEach(x => x.classList.toggle("active", x.dataset.filter === active));
        filter();
        document.getElementById("library").scrollIntoView({ behavior: "smooth" });
      })
  );
  document.getElementById("jump").onclick = () => {
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
    search.focus();
  };
  const slides = [
    {
      name: "Mahabharata",
      image: "https://cdn01.sapnaonline.com/product_media/9788172764654/md_9788172764654.jpg",
      alt: "Mahabharata printed book cover",
      kicker: "A bookshelf for curious minds",
      headline: "Good books.<br><em>Better questions.</em>",
      brand: "DIVY LIBRARY · HERITAGE",
      subtitle: "INDIAN CLASSIC · HISTORY & HERITAGE",
      color: "#a44735",
      left: "Shiva Purana",
      leftImage: "https://bookkish.com/cdn/shop/products/shivpuran_400x.jpg?v=1724674452",
      right: "Rigveda",
      rightImage: "https://cdn.exoticindia.com/images/products/original/books-2019-009/mzi097.webp",
      leftAlt: "Shiva Purana book cover",
      rightAlt: "Rigveda book cover",
    },
    {
      name: "Atomic Habits",
      image: "https://m.media-amazon.com/images/I/81dYhMkYd7L._AC_UF400%2C600_QL80_.jpg",
      alt: "Atomic Habits by James Clear original book cover",
      kicker: "A little more room to grow",
      headline: "Read to know<br><em>yourself better.</em>",
      brand: "DIVY LIBRARY · MIND",
      subtitle: "HABITS · PSYCHOLOGY · SELF-GROWTH",
      color: "#3e705c",
      left: "Psychology of Money",
      leftImage: "https://images.thenile.io/r500/9781804091043.jpg",
      right: "Atomic Habits",
      rightImage: "https://m.media-amazon.com/images/I/81dYhMkYd7L._AC_UF400%2C600_QL80_.jpg",
      leftAlt: "The Psychology of Money book cover",
      rightAlt: "Atomic Habits book cover",
    },
    {
      name: "The Psychology of Money",
      image: "https://images.thenile.io/r500/9781804091043.jpg",
      alt: "The Psychology of Money by Morgan Housel original book cover",
      kicker: "Ideas that move you forward",
      headline: "Make room for<br><em>what’s next.</em>",
      brand: "DIVY LIBRARY · MONEY",
      subtitle: "MONEY · BEHAVIOR · INVESTING",
      color: "#405d79",
      left: "Atomic Habits",
      leftImage: "https://m.media-amazon.com/images/I/81dYhMkYd7L._AC_UF400%2C600_QL80_.jpg",
      right: "The Psychology of Money",
      rightImage: "https://images.thenile.io/r500/9781804091043.jpg",
      leftAlt: "Atomic Habits book cover",
      rightAlt: "The Psychology of Money book cover",
    },
  ];
  let i = 0;
  function slideNow(n) {
    i = (n + slides.length) % slides.length;
    const item = slides[i],
      cover = document.querySelector(".cover"),
      left = document.querySelector(".side:not(.right)"),
      right = document.querySelector(".side.right");
    document.getElementById("cover-title").textContent = item.name;
    document.getElementById("kicker").textContent = item.kicker;
    document.getElementById("headline").innerHTML = item.headline;
    document.getElementById("hero-img").src = item.image;
    document.getElementById("hero-img").alt = item.alt;
    document.getElementById("cover-brand").textContent = item.brand;
    document.getElementById("cover-subtitle").textContent = item.subtitle;
    document.getElementById("slide-no").textContent = String(i + 1).padStart(2, "0") + " / 03";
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
    document.querySelectorAll(".pick").forEach((b, j) => b.classList.toggle("active", j === i));
    updateSavedUI();
  }
  slides.forEach(s =>
    [s.image, s.leftImage, s.rightImage].forEach(u => {
      const m = new Image();
      m.src = u;
    })
  );
  function slide(n) {
    if (slide.busy) return;
    if (!slide.ran || matchMedia("(prefers-reduced-motion:reduce)").matches) {
      slide.ran = 1;
      return slideNow(n);
    }
    slide.busy = 1;
    const els = [...document.querySelectorAll(".cover,.side,#headline,#kicker")],
      t = ((n % slides.length) + slides.length) % slides.length,
      s = slides[t];
    els.forEach(e => e.classList.add("leaving"));
    const load = u =>
      new Promise(r => {
        const m = new Image();
        m.onload = m.onerror = r;
        m.src = u;
      });
    Promise.race([
      Promise.all([s.image, s.leftImage, s.rightImage].map(load)),
      new Promise(r => setTimeout(r, 1200)),
    ]).then(() =>
      setTimeout(() => {
        slideNow(t);
        els.forEach(e => e.classList.remove("leaving"));
        slide.busy = 0;
      }, 260)
    );
  }
  window.DIVY_NEXT = () => slide(i + 1);
  window.DIVY_PREV = () => slide(i - 1);
  document.getElementById("prev").onclick = () => slide(i - 1);
  document.getElementById("forward").onclick = () => slide(i + 1);
  document.getElementById("next").onclick = () => slide(i + 1);
  document.querySelectorAll("[data-pick]").forEach(b => (b.onclick = () => slide(Number(b.dataset.pick))));
  updateSavedUI();
  document.querySelectorAll(".collection").forEach(b =>
    b.addEventListener("keydown", e => {
      if (e.target === b && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        b.click();
      }
    })
  );
  document.getElementById("saved-trigger").onclick = () => {
    savedOnly = !savedOnly;
    active = "all";
    search.value = "";
    document.getElementById("saved-trigger").classList.toggle("saved-on", savedOnly);
    document.getElementById("saved-trigger").setAttribute("aria-pressed", savedOnly);
    document
      .querySelectorAll(".filter")
      .forEach(x => x.classList.toggle("active", x.dataset.filter === "all"));
    filter();
    document.getElementById("library").scrollIntoView({ behavior: "smooth" });
  };
  function toggleSaved(t, k) {
    const a = saved[t],
      n = a.indexOf(k);
    if (n < 0) a.push(k);
    else a.splice(n, 1);
    persistSaved();
    updateSavedUI();
    if (t === "packs")
      window.dispatchEvent(new CustomEvent("divy:favorite-toggle", { detail: { packId: k, saved: n < 0 } }));
    if (savedOnly) filter();
  }
  window.DIVY_LIBRARY = {
    setAccountSavedPacks(userId, ids) {
      accountUserId = userId;
      saved = { packs: [...new Set(ids)] };
      updateSavedUI();
      if (savedOnly) filter();
    },
    clearAccountSavedPacks() {
      accountUserId = null;
      try {
        const guest = JSON.parse(localStorage.getItem(favKey) || '{"packs":[]}');
        saved = { packs: Array.isArray(guest.packs) ? [...new Set(guest.packs)] : [] };
      } catch {
        saved = { packs: [] };
      }
      updateSavedUI();
      if (savedOnly) filter();
    },
    toggleFavorite(id) {
      toggleSaved("packs", id);
    },
    getSavedPackIds() {
      return [...saved.packs];
    },
    setOwnedPacks(ids) {
      member = true;
      owned = new Set(ids.includes("all_access") ? packs.map(p => p[0]) : ids);
      paintOwned();
    },
    clearOwnedPacks() {
      member = false;
      owned = new Set();
      paintOwned();
    },
  };
  window.addEventListener("divy:open-pack", event => {
    const id = event.detail?.packId;
    if (id === "all_access") {
      document.getElementById("access").scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (packs.some(pack => pack[0] === id)) openPack(id);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-favorite-pack],[data-favorite-category]");
    if (b) {
      e.preventDefault();
      e.stopPropagation();
      toggleSaved(
        b.hasAttribute("data-favorite-pack") ? "packs" : "categories",
        b.dataset.favoritePack || b.dataset.favoriteCategory
      );
    }
  });
  document.addEventListener("keydown", e => {
    // optional chaining: e.target can be the document itself (synthetic events,
    // or some IME/edge cases), which has no .closest()
    if (e.target.closest?.(".featured-layout") && e.key === "ArrowRight") slide(i + 1);
    if (e.target.closest?.(".featured-layout") && e.key === "ArrowLeft") slide(i - 1);
  });
  document.getElementById("buy").onclick = () => window.DIVY_PAYMENTS?.openPack("complete_library");
  const offer = document.getElementById("offer");
  if (!sessionStorage.getItem("divyOfferSeen")) setTimeout(() => offer.classList.add("show"), 4000);
  document.getElementById("close-offer").onclick = () => {
    offer.classList.remove("show");
    sessionStorage.setItem("divyOfferSeen", "1");
  };
  document.getElementById("offer-cta").onclick = () => {
    offer.classList.remove("show");
    document.getElementById("access").scrollIntoView({ behavior: "smooth" });
  };
  const top = document.getElementById("top");
  addEventListener(
    "scroll",
    () => {
      top.classList.toggle("show", scrollY > 450);
    },
    { passive: true }
  );
  top.onclick = () => scrollTo({ top: 0, behavior: "smooth" });
  history.scrollRestoration = "manual";
  if (!location.hash) scrollTo(0, 0);
})();
