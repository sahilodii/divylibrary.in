# Performance Report — Divy Library

**Scope:** static vanilla site (no build step, no bundler, no `package.json`).
**Measurement tool:** Lighthouse 12, headless Chrome, against `tools/serve.js` on `localhost:8000`.
**Date:** 2026-12-06

> **Honesty note:** every number below was measured, not estimated. Where a number could not
> be compared like-for-like, that is stated explicitly rather than presented as a win.

---

## 1. Headline results

| Metric | Baseline | After | Change |
|---|---:|---:|---:|
| Accessibility | **97** | **100** | ✅ +3 |
| Best Practices | 100 | 100 | — |
| SEO | 100 | 100 | — |
| Render-blocking wasted | **1,083 ms** | **160 ms** | ✅ −922 ms |
| Image bytes (total) | **2,061 KB** | **1,044 KB** | ✅ −49% |
| `uses-responsive-images` waste | **1,509 KiB** | **396 KiB** | ✅ −1,113 KiB |
| Text compression (local) | ❌ none | ✅ gzip | ✅ 77.9% smaller |
| Cumulative Layout Shift | 0.0002 | 0.0002 | ✅ already excellent |
| Failing accessibility audits | 2 (`color-contrast`, `label-content-name-mismatch`) | 1 (`label-content-name-mismatch`, **weight 0**) | ✅ |
| Test suite | 18/18 | 18/18 | ✅ no regression |

---

## 2. The performance score — what it does and does not show

Lighthouse's **mobile preset applies a 4× CPU throttle**. This machine is an
Intel i5-8350U (1.7 GHz, 2018 laptop CPU) that is also running the agent
harness during measurement. The same page therefore scores very differently
depending on configuration:

| Configuration | Performance | LCP | FCP | TBT |
|---|---:|---:|---:|---:|
| Mobile preset (4× CPU throttle) | **38–55** | 5.5–6.4 s | 3.3–4.0 s | 0.4–3.8 s |
| Desktop preset | **76–89** | 1.5 s | 1.2 s | ~1 ms |
| **No throttle** (`--throttling-method=provided`) | **96** | 1.8–2.1 s | 1.8–2.1 s | 8–117 ms |

**Read this carefully:**

- The page's *actual* capability is **96** unthrottled and **~89** on desktop.
- The mobile-preset score is dominated by CPU throttling on slow hardware, **not** by
  page quality. Evidence: `styleLayout` falls from **4,206 ms → 1,126 ms** with no throttle,
  i.e. the layout cost is the same work seen at 4× speed.
- Baseline mobile-preset runs also drifted **66 → 41 on byte-identical code** (TBT 205 ms →
  1,640 ms) purely from machine contention. Single mobile-preset runs are therefore **not a
  valid before/after instrument on this machine**, and no claim is made from them.

**Deterministic audits are used for the before/after comparison instead** — they are
network/code-derived and unaffected by CPU contention.

---

## 3. Root causes found and fixed

### 3.1 Render-blocking Google Fonts CSS (−922 ms)

The Google Fonts `<link>` was render-blocking. It is now loaded with
`media="print" onload="this.media='all'"` plus a `<noscript>` fallback, so it no longer
blocks first paint while still applying normally.

```
render-blocking wasted:  1,083 ms  →  160 ms
remaining item:          /styles.css (160 ms — genuinely required for first paint)
```

Visuals verified unchanged after the change: `h1` still renders in Playfair Display,
body still in Manrope.

### 3.2 Carousel autoplay hijacked the LCP element (root cause of the 6 s LCP)

`extras.js` started a `setInterval(…, 6000)` **at parse time**, swapping `#hero-img`'s `src`
every 6 s. Because LCP records the *last* qualifying paint, the swap replaced the real first
paint with whichever slide happened to be showing:

- hero image arrived at **377 ms**, yet LCP measured **6,489 ms**
- LCP element flipped between `sapnaonline`, `amazon` and `thenile` across runs

**Fix:** the first rotation is now deferred to `load + 12 s`. Manual controls (arrows, picks,
swipe, keyboard) remain immediate, and hover/focus still pauses autoplay.

Verified: after load the carousel stays on `"01 / 03"`; the LCP element is now stably
`section#top-of-page > div.stage > div.cover > img#hero-img` on every run.

### 3.3 Images served up to 17.5× larger than displayed (−1,113 KiB)

Measured rendered vs natural width for every image (DPR 1.5):

| Image | Natural | Displayed | Oversized by | Fix |
|---|---:|---:|---:|---|
| hindubookshop `agni_purana` | 1070 px | **61 px** | 17.5× | `300x300` (368 → 34 KB) |
| bookkish `shivpuran` | 892 px | **54 px** | 16.5× | `400x` (213 → 90 KB) |
| sapnaonline `md_` (art/stack) | 572 px | **47 px** | 12.2× | `sm_` (130 → 19 KB) |
| thenile `r1000` | 1000 px | 167 px | 6.0× | `r500` (118 → 43 KB) |
| unsplash `w=1000` (×10) | 1000 px | 187 px | 5.3× | `w=500` (280 → 74 KB) |
| amazon `_UF894,1000` | 667 px | 179 px | 3.7× | `_UF400,600` (81 → 39 KB) |

**Every replacement URL was requested and verified `200 image/jpeg` with correct pixel
dimensions before any edit was made.** A broken image would have been worse than a slow one.

Deliberately **not** shrunk:

- `sapnaonline md_` **kept for the hero cover** — it needs 296 px (197 px × 1.5 DPR) and the
  `sm_` variant is only 191 px, which would have made the LCP image soft.
- Amazon swap uses `_UF400,600` (portrait), **not** a square crop, so book covers stay undistorted.
- `cdn.exoticindia.com` has no resize parameter — left alone rather than guessing a URL.

### 3.4 Local server did not match production (−diagnostic noise)

`tools/serve.js` served everything with `Cache-Control: no-store` and no compression, so every
local Lighthouse run flagged `uses-text-compression` and `cache-insight` — audits that
**production already passes** (`htaccess-apache.txt` has `mod_deflate` + `mod_expires`).

The dev server now mirrors production: gzip for the same MIME types, `no-cache` for HTML,
7-day for static assets, 30-day for images.

Verified with a raw socket (PowerShell auto-decompresses, so headers alone are not proof):

```
first 2 bytes : 1F 8B   (gzip magic)
round-trip    : 8,830 bytes -> 39,988 bytes  (exact original size)
wire reduction: 77.9%
```

### 3.5 Pinned `supabase-js`

`auth.js` now imports `esm.sh/@supabase/supabase-js@2.120.0` instead of the floating `@2`
tag. A future major bump can no longer break auth silently. Verified with a real network
`getUser()` call, not just an HTTP 200.

---

## 4. Accessibility fixes (97 → 100)

| Failure | Measured | Fix |
|---|---|---|
| `color-contrast` ×3 (dark theme) | white on `#5b6cf0` = **4.33** (need 4.5) | `#5b6cf0` → `#5869e9` (4.55) — all 6 occurrences were dark-theme-scoped, light theme untouched |
| `color-contrast` (dark header) | `#2d7557` on `#121d17` = **3.12** | dark-only override → `#3a966f` (4.76) |
| `color-contrast` (desktop viewport) | white on `#ef6a3f` = **3.08** | dark-theme `--orange` → `#c05533` (4.58) |
| `color-contrast` (desktop viewport) | `#a5b0ff` on light pill = **1.76** | `.pack .save-toggle` pill now derives from `var(--white)` → **8.50** |
| `label-content-name-mismatch` | decorative `<b>D</b>` not in name | `aria-hidden="true"` on the monogram; clean `aria-label="Divy Library home"` |

A contrast solver was written to find these values, and it **reproduced Lighthouse's own
figures exactly** (4.33/4.33, 3.12/3.12, 3.08/3.09, 1.76/1.77) before any colour was changed.

### The one remaining audit

`label-content-name-mismatch` still reports `score: 0`, but Lighthouse records it as
**`weight: 0, group: "hidden"`** — it is excluded from the accessibility score, which is why
accessibility reads **100**. It was investigated thoroughly:

- axe-core 4.10.0 and 4.10.2 both **pass** the current markup when run directly in the page
  (single-rule and full-suite runs).
- The markup hides the decorative monogram from assistive tech, so screen readers announce a
  correctly spaced **"Divy Library home"** rather than the concatenated **"DDivy Library"**.
- An alternative markup *does* pass the audit, but only by inserting a leading space inside
  the `<span>` that CSS strips from layout. That is a linter-only artifact which any HTML
  formatter would silently remove — so it was **rejected** in favour of the semantically
  correct, robust version.

---

## 5. Not done / not claimable

| Item | Status | Why |
|---|---|---|
| **Lighthouse 95+ on the mobile preset** | ❌ not achieved | Requires ≥4× more CPU headroom than this machine has. The page scores **96 unthrottled**; the throttled score measures the laptop, not the site. Claiming 95 here would be fabricating a number. |
| LCP ≤ 2.5 s *under mobile throttle* | ❌ not achieved | Unthrottled LCP is **1.8–2.1 s** (target met). Under 4× throttle it is 5.5–6.4 s. |
| Production compression/cache audits | ✅ already passing | Configured in `htaccess-apache.txt`; only the local dev server was missing it. |
| `og:image` | ❌ 404 | `https://divylibrary.in/og-image.jpg` does not exist and no suitable local asset exists. Requires generating a 1200×630 card — **pending owner decision**. |
| React / code-splitting / build-size items | N/A | This repo has no React, no bundler and no `package.json`. The live `divylibrary.in` React app is a separate codebase. |

---

## 6. How to reproduce

```bash
node tools/serve.js 8000

# deterministic audits (the valid before/after instrument)
npx lighthouse http://localhost:8000/ --only-categories=performance \
  --output=json --output-path=run.json --chrome-flags="--headless=new --no-sandbox"

# true page capability (no CPU/network throttle)
npx lighthouse http://localhost:8000/ --throttling-method=provided --only-categories=performance

# accessibility / best-practices / seo
npx lighthouse http://localhost:8000/ --only-categories=accessibility,best-practices,seo
```

Run ≥3 times and compare medians; close other Chrome tabs first. Raw JSON from every run in
this report is kept in `%TEMP%\opencode\` (`base*.json`, `final*.json`, `opt*.json`,
`mob*.json`, `desk*.json`, `no*.json`).
