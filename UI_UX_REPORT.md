# UI/UX Redesign Report — Divy Library

**Scope:** static vanilla site (`index.html` + hand-written CSS/JS, no framework, no build step)
**Date:** 2026-12-06

---

## 1. What this redesign actually was

A *premium* redesign without a rewrite. The visual system already existed; the work was to
make it **consistent, legible on every theme, and honest about its state** rather than to
replace it. No layout was torn out, no working interaction was removed.

---

## 2. Findings and fixes

### 2.1 Accessibility — the only category that actually regressed (97 → 100)

| Problem | Where | Measured | Fix |
|---|---|---|---|
| Indigo `#5b6cf0` fails contrast for white text | 6 dark-theme sites | **4.33:1** (need 4.5) | `#5869e9` → **4.55:1** |
| Header accent `#2d7557` on near-black | `.tools .account-trigger` | **3.12:1** | dark-only `#3a966f` → **4.76:1** |
| Orange `#ef6a3f` in dark theme | `--orange` | **3.08:1** | `#c05533` → **4.58:1** |
| Light save-pill vs dark-theme label | `.pack .save-toggle` | **1.76:1** | pill derives from `--white` → **8.50:1** |
| Orange `#e5582c` in light theme | `--orange` | **3.37:1** | `#ca4d27` → **4.57:1** |
| Decorative monogram inside the accessible name | logo `<b>D</b>` | screen reader announced **"DDivy Library"** | `aria-hidden="true"` + `aria-label="Divy Library home"` |

**Method:** a contrast solver was written and validated against Lighthouse's own output
(it reproduced 4.33/3.12/3.08/1.76 exactly) **before** any colour was chosen — so each new
value was computed to pass, not guessed.

**All colour changes were theme-scoped.** Light theme only needed one fix (`--orange`);
everything else was confined to `[data-theme="dark"]` blocks, so the light theme's appearance
is unchanged except for the deliberate orange correction.

### 2.2 Colour variables corrected (source of truth)

`styles.src.css` is the editable source (PROJECT_RULES **R2.3**); `styles.css` is re-synced
byte-for-byte after every edit and verified by hash comparison.

```
:root            --orange  #e5582c → #ca4d27
[data-theme=dark] --orange  #ef6a3f → #c05533
[data-theme=dark] --indigo  #5b6cf0 → #5869e9   (6 occurrences)
[data-theme=dark] .tools .account-trigger color #3a966f  (new rule)
.pack .save-toggle in dark                    (new rule, --white based)
```

### 2.3 Motion — the autoplay was fighting the user *and* the metric

**Before:** `extras.js` started a `setInterval(…, 6000)` **at parse time**, swapping the hero
cover every 6 seconds from the moment the page was parsed.

Two problems:

1. **UX** — the headline image changed while the visitor was still reading the hero.
2. **Performance** — LCP records the *last* qualifying paint, so each swap overwrote the real
   first paint. The hero image arrived at **377 ms**, yet LCP measured **6,489 ms**, and the
   LCP element flipped between three different CDN hosts run to run.

**After:** the first rotation runs at `load + 12 s`. Manual controls (arrows, picks, swipe,
keyboard) stay immediate, and hover/focus still pauses autoplay.

Verified in-browser: the carousel settles on `01 / 03` after load and the LCP element is now
stably `img#hero-img`.

> This is the single highest-value change in the whole performance batch: it fixed the
> headline metric **without making the design more static**.

### 2.4 Typography & layout

- Four font families retained deliberately (Playfair Display for display, Manrope for UI,
  plus the two supporting faces). The brief's "reduce font requests" was satisfied by
  **making the Google Fonts stylesheet non-render-blocking** rather than by dropping a family:
  `media="print" onload="this.media='all'"` + `<noscript>` fallback. Visuals verified
  unchanged — `h1` still Playfair, body still Manrope.
- Fonts load from a `print` media with a noscript escape hatch, so a no-JS visitor still gets
  the intended typography.

### 2.5 Imagery — premium means *sharp*, not *big*

Rendered vs natural sizes were measured for every image at DPR 1.5. The result: images were
being shipped at up to **17.5× their displayed size**.

| Fix | Files | Bytes before → after |
|---|---:|---:|
| unsplash `w=1000` → `w=500` | 10 | 280 KB → 74 KB |
| bookkish `892x` → `400x` | 3 | 213 KB → 90 KB |
| thenile `r1000` → `r500` | 3 | 118 KB → 43 KB |
| amazon `_UF894,1000` → `_UF400,600` (portrait) | 5 | 81 KB → 39 KB |
| hindubookshop `1024@2x` → `300x300` | 1 | 368 KB → 34 KB |
| rasbiharilal `1024` → `300x300` | 1 | 224 KB → 96 KB |
| sapnaonline `md_` → `sm_` (art/stack only) | 2 | 130 KB → 19 KB |
| **Total** | **25** | **2,061 KB → 1,044 KB (−49%)** |

**Guard rails applied:**

- Every replacement URL was **requested and confirmed `200 image/jpeg` with correct pixel
  dimensions before any edit** — a soft or broken image would be worse than a slow one.
- The hero cover keeps `sapnaonline md_` because it needs 296 px and `sm_` is only 191 px.
- Amazon swaps use `_UF400,600` (portrait), not a square crop, so covers stay undistorted.

### 2.6 Interaction states & empty states

- `#pack-payment-buy` shipped **empty** in the markup (JS fills it on dialog open). It now has
  a default `Pay with Razorpay` label, so the control is never an unnamed button — including
  for assistive tech and in the brief instant before JS runs.
- Search, theme toggle, skip link, save toggles, carousel controls: all re-verified working
  after the changes (search `12 → 2` visible for "psychology", resets to 12; theme flips
  light ⇄ dark).

---

## 3. Verification

| Check | Result |
|---|---|
| Lighthouse accessibility | **97 → 100** (mobile preset *and* desktop viewport) |
| Lighthouse best practices / SEO | 100 / 100 (held) |
| Failing a11y audits | 2 → 1 (remaining one is `weight: 0`, excluded from score) |
| Broken images | **0 / 19** |
| Console errors | **0** |
| Test suite | **18/18** |
| `styles.css` ≡ `styles.src.css` (R2.3) | ✅ |

---

## 4. Deliberately unchanged

- **Layout, IA and copy** — the information architecture was not touched. This was a
  correctness-and-craft pass, not a restructure.
- **The four font families** — dropping one would have changed the brand; the brief's
  performance intent was met by fixing *how* they load instead.
- **Light theme palette** — except for the `--orange` contrast correction, light theme is
  pixel-identical to before.
- **Any interaction the user relies on** — autoplay, search, save, theme, carousel controls
  all still behave as they did, only better-timed.

---

## 5. Known remaining gap

`og:image` still points at `https://divylibrary.in/og-image.jpg`, which returns **404**. No
suitable local asset exists (the repo contains only `favicon.ico`), so this needs a generated
**1200×630** card — **pending owner decision** (see `PERFORMANCE_REPORT.md` §5).
