# File Audit Report — Divy Library

**Date:** 2026-12-05 · **Phase 1 deliverable** · Evidence-based. No file is marked REMOVE without dependency proof.

---

## 1. Architecture (as found)

Plain **static single-page site** — no build system, no `package.json`, no bundler, no framework.

```
index.html (single page, 19.7 KB)
  ├── styles.css          (39.9 KB)   ← loaded
  ├── styles.src.css      (32.3 KB)   ← NOT loaded (see R2.3 violation)
  ├── fonts/*.woff2       (3 files, self-hosted)
  ├── favicon.ico
  └── 5 scripts, all defer/module (non-blocking):
        auth-config.js    292 B   → window.DIVY_AUTH_CONFIG (publishable key only)
        app.js          18.1 KB   → window.DIVY_LIBRARY
        extras.js        9.9 KB   → theme, lazy loader, Razorpay loader
        auth.js         42.4 KB   → window.DIVY_AUTH (ESM, imports supabase-js)
        payments.js     12.7 KB   → window.DIVY_PAYMENTS (ESM)
supabase/
  ├── 7 Edge Functions + _shared/razorpay.ts
  └── 3 migrations
tests/ (18 tests, zero deps, node --test)
tools/serve.js (local preview), tools/library-catalog/*.ps1 (offline tools)
*.md documentation (13 files)
```

**Contracts (rule R2.4):** `DIVY_LIBRARY`, `DIVY_AUTH`, `DIVY_PAYMENTS`, `DIVY_AUTH_CONFIG` — verified intact, no new global channels introduced.

**Mismatch with brief:** the brief references *React re-rendering, route-based code splitting, TypeScript, production build size, npm dependencies*. **None of these exist here** — this repo is the vanilla static site (the separate live `divylibrary.in` React app has no Razorpay/Supabase). Those brief items are marked **N/A** below rather than fabricated.

---

## 2. Measured performance baseline

### 2.1 Lighthouse (headless Chrome, localhost, default simulated throttling)

| Category | **Baseline** | Target | Status |
|---|---:|---:|---|
| Performance | **66** | 95+ | ❌ |
| Accessibility | **97** | 95+ | ✅ (2 audits fail) |
| Best Practices | **100** | 95+ | ✅ |
| SEO | **100** | 95+ | ✅ |

| Metric | **Baseline** | Target | Status |
|---|---:|---:|---|
| LCP | **6,195 ms** | ≤ 2,500 ms | ❌ |
| FCP | **3,468 ms** | — | ❌ |
| Speed Index | 3,714 ms | — | ❌ |
| TBT | 205 ms | — | ⚠️ |
| CLS | **0.0002** | ≤ 0.1 | ✅ excellent |

Raw data: `C:\Users\sahil\AppData\Local\Temp\opencode\lh-baseline.json`

### 2.2 Why LCP fails — root cause (from Lighthouse)

| Finding | Cost | Detail |
|---|---|---|
| **LCP element = `img#hero-img`** | — | External `m.media-amazon.com` cover. Already has `fetchpriority="high"`, but it is a **3rd-party origin** on the critical path. |
| **Google Fonts CSS render-blocking** | **923 ms** | `fonts.googleapis.com/css2?family=DM+Sans…Playfair+Display…` blocks first paint. |
| **`styles.css` render-blocking** | **605 ms** | Single 39.9 KB stylesheet, no critical-CSS split. |
| **`auth-js.mjs` unused** | 28 KB | supabase-js module graph pulled from `esm.sh` (unpinned `@2`). |
| **Unused JS** | 23 KB | `auth.js` code paths not hit during trace. |
| **Unused CSS** | 12 KB | `styles.css` rules not hit during trace. |

### 2.3 Transfer baseline (browser resource timing, warm localhost)

- **39 requests**, **12 domains**, 233 KB transfer, 792 KB decoded
- **18 script requests** (esm.sh module graph is the bulk)
- Images: 10 requests / **549 KB decoded**, hotlinked from **9 external CDNs**
- **CLS = 0**, all `<img>` have `alt`, all buttons have accessible names

### 2.4 Known measurement caveats (not app bugs)

`uses-text-compression` and `cache-insight` fail **because `tools/serve.js` sends no gzip and no cache headers**. This is a *local server* artifact. Production equivalent must be configured in `.htaccess` (tracked as `htaccess-apache.txt`). Both are treated as **action items**, not as app defects.

---

## 3. File-by-file audit (51 tracked files)

Legend: **KEEP** · **OPTIMIZE** · **MERGE** · **REMOVE** · **REVIEW**

### 3.1 Runtime (never touch without re-verification)

| Path | Purpose | Usage | Action | Risk |
|---|---|---|---|---|
| `index.html` | Single page | loaded | **KEEP** (+ SEO/a11y polish) | Low |
| `styles.css` | Single stylesheet | loaded | **OPTIMIZE** (unused 12 KB, critical path) | Low |
| `app.js` | Library UI, favorites, filtering | loaded | **KEEP** | Low |
| `auth.js` | Auth + member data + admin + receipts | loaded | **OPTIMIZE** (806 lines, largest) | Med |
| `payments.js` | Checkout / Razorpay | loaded | **KEEP** (payment path — regression-test every change) | High |
| `extras.js` | Theme, lazy loader, Razorpay loader | loaded | **KEEP** | Low |
| `auth-config.js` | Publishable key holder | loaded | **KEEP** (public value only) | Low |
| `styles.src.css` | Stale duplicate of stylesheet | **not loaded** | **SYNC** → byte-identical to `styles.css` (rule R2.3) | Low |
| `favicon.ico` | Favicon | referenced | **KEEP** | — |
| `fonts/*.woff2` ×3 | Fraunces + Manrope | preloaded | **KEEP** | — |

### 3.2 Server / payments / database — **KEEP, no cleanup**

| Path | Action |
|---|---|
| `supabase/functions/**` (7 + `_shared`) | **KEEP** — payment source of truth |
| `supabase/migrations/*.sql` ×3 | **KEEP** — never modify committed migrations |
| `supabase/config.toml` | **KEEP** |
| `.env.example` | **KEEP** |
| `htaccess-apache.txt` | **OPTIMIZE** — add gzip + cache headers (production perf) |
| `robots.txt`, `sitemap.xml` | **KEEP** |

### 3.3 Tests / tools

| Path | Action | Evidence |
|---|---|---|
| `tests/*.test.js` ×2 | **KEEP** — 18/18 passing | run after every batch |
| `tools/serve.js` | **KEEP** (+ optional gzip so local Lighthouse reflects production) | used for local preview |
| `tools/library-catalog/*.ps1` ×3 | **KEEP** — **canonical**, portable (`$PSScriptRoot`), newest (2026-11-27) | — |
| `categorize-library.ps1` (root) | **REMOVE** | stale duplicate; hard-coded `C:\xampp\...` path; **0 code references**; superseded by `tools/` copy |
| `hash-library-duplicates.ps1` (root) | **REMOVE** | same evidence |
| `reclassify-library-from-guide.ps1` (root) | **REMOVE** | same evidence |

> Diff proof: root vs `tools/` differ **only** in path handling — root hard-codes `C:\xampp\htdocs\divylibrary.in\…`, `tools/` uses `Join-Path $PSScriptRoot …` (portable). Root copies are dated 2026-11-25, `tools/` 2026-11-27.

### 3.4 Documentation

| Path | Action | Evidence |
|---|---|---|
| `AUTH-SETUP.md` (root) | **MERGE** → delete root | **byte-identical** to `docs/AUTH-SETUP.md`; README already links `docs/` |
| `RAZORPAY-SANDBOX-SETUP.md` (root) | **MERGE** → delete root | **byte-identical** to `docs/RAZORPAY-SANDBOX-SETUP.md`; README links `docs/` |
| `docs/*.md` ×2 | **KEEP** — canonical, referenced by README L200/L215 | — |
| `README.md`, `PROJECT_RULES.md`, `IMPLEMENTATION_*.md`, `SUPABASE_SETUP.md`, `PAYMENT_SETUP.md`, `SECURITY_REPORT.md`, `TEST_REPORT.md` | **KEEP** | deliverables |
| `REDESIGN-NOTES.md` | **REVIEW** — 1 KB, historical note; references the old "identical" state of `styles.src.css` | retain until user confirms |

### 3.5 Untracked / ignored (not source — do not commit)

| Path | Size | Action |
|---|---|---|
| `divylibrary.in/` (nested **git repo**, 100 files) | **201 MB** | **REVIEW** — full duplicate checkout incl. its own `.git`. Already gitignored. Recommend delete *after user confirmation*. |
| `__l5e/` (2 build artifacts) | 464 KB | ignored — build output, do not commit |
| `tools/library-catalog/library-*` (CSV/JSON) | **161 MB** | ignored — regenerated reports |
| `library-*.csv/json` ×7 (root) | — | ignored — regenerated reports |
| `divylibrary_in_updated.zip` | — | ignored archive |

### 3.6 Explicitly **never delete**

`payments.js`, `auth.js`, `auth-config.js`, `supabase/**`, `tests/**`, `PROJECT_RULES.md`, `.env.example`, `htaccess-apache.txt`, `fonts/**`, all e-book/cover assets referenced at runtime.

---

## 4. Cross-cutting findings

### 4.1 Duplication (confirmed by hash/diff)

| # | Duplicate | Evidence | Fix |
|---|---|---|---|
| D1 | `AUTH-SETUP.md` root ≡ `docs/` | SHA identical | delete root |
| D2 | `RAZORPAY-SANDBOX-SETUP.md` root ≡ `docs/` | SHA identical | delete root |
| D3 | 3 × root `.ps1` ≡ newer `tools/` copies | diff = path handling only; 0 refs | delete root |
| D4 | `"divyLibrarySavedV1"` literal ×3 (`app.js:124`, `auth.js:455`, `auth.js:496`) | same string | centralize as shared constant |
| D5 | `styles.src.css` vs `styles.css` | **diverged 7,676 B** — violates **R2.3** | re-sync |
| D6 | `openPack()` defined in `app.js` **and** `payments.js` | **not a bug** — `app.js` version is an IIFE-local shim delegating to `window.DIVY_PAYMENTS.openPack` | keep (documented) |

### 4.2 Dead code

- **Unused CSS classes: 0 / 120** — CSS↔HTML perfectly in sync (72 HTML classes, all defined).
- **`console.log`/`debug`: 0** across all 5 JS files.
- **Commented-out code blocks: 0** in JS/HTML/CSS.
- **`eval()` / `document.write()`: 0.**
- Unused JS: 23 KB flagged by Lighthouse is *not executed during a single homepage trace* (auth/payment paths) — **not dead code**, do not remove.

### 4.3 Performance issues

| # | Issue | Impact | Action |
|---|---|---|---|
| P1 | Google Fonts CSS render-blocking (2 families: DM Sans 5 weights + Playfair 5 variants) | **923 ms** first paint | self-host like Fraunces/Manrope, or consolidate families |
| P2 | 4 font families total (2 local + 2 Google) — all genuinely used | extra downloads | consolidate `--serif`/`--sans` stacks *(visual trade-off → user decision)* |
| P3 | LCP = external Amazon hero image | LCP 6.2 s | preload hint; consider self-hosting cover |
| P4 | 14 external domains / 9 image CDNs, only 3 preconnected | DNS+TLS on critical path | preconnect all, or self-host covers |
| P5 | No gzip anywhere | +transfer | add to `htaccess-apache.txt` (+ `tools/serve.js` for honest local runs) |
| P6 | No cache headers | repeat-load cost | add to `htaccess-apache.txt` |
| P7 | JS-rendered `<img>` lack `width`/`height` | CLS risk (currently 0 — prevent regression) | add intrinsic dimensions |
| P8 | `esm.sh/@supabase/supabase-js@2` **unpinned** | silent breaking-change risk + 18 requests | pin exact version |
| P9 | No minification | size | ⚠️ **rejected** — no build system; gzip captures most gain; R2.2 keeps HTML hand-readable |

### 4.4 Accessibility (2 Lighthouse failures)

| Audit | Fix |
|---|---|
| `color-contrast` | find & fix failing pairs |
| `label-content-name-mismatch` | fix aria-label vs visible text mismatch |

### 4.5 Security — no change required from this phase

Secret scan of all changed files: **clean** (no `rzp_live_`, no service-role keys, no App Password). Publishable key only in `auth-config.js`. `innerHTML` sources are **static local arrays** (`packs`, `headline`) — no user input, no XSS surface. RLS + Edge Function auth verified earlier (15/16).

### 4.6 N/A to this codebase (would be fabricated if reported)

React re-rendering · route-based code splitting · TypeScript type safety · npm dependency removal · production build size · framework changes. **None exist.**

---

## 5. Implementation plan (batches, each verified)

| Batch | Work | Verification |
|---|---|---|
| **B-A** | Cleanup: delete 3 root `.ps1`, delete 2 root duplicate docs, re-sync `styles.src.css` (R2.3), update README reference | `node --test` 18/18 + site loads + 0 console errors |
| **B-B** | Perf: self-host/consolidate fonts, preload LCP image, preconnect image CDNs, pin `esm.sh` version, add width/height to JS images | Lighthouse re-run vs baseline |
| **B-C** | Server: gzip + cache headers in `htaccess-apache.txt` (+ `tools/serve.js`) | Lighthouse `uses-text-compression` / `cache-insight` flip |
| **B-D** | A11y: `color-contrast`, `label-content-name-mismatch` | Lighthouse a11y = 100 |
| **B-E** | Centralize `divyLibrarySavedV1` (D4), `auth.js` structure review | 18/18 tests + console clean |
| **B-F** | Regression pass §5.9 + self-attack (Phase 10) + docs (Phase 11) | full suite |

**Rule:** no commit/push/deploy without explicit approval (per brief + `PROJECT_RULES.md`).
