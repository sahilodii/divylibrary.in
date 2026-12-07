# Divy Library — Architecture

A static, single-page site for a curated digital library: a hero carousel, 12 pack
cards, search / category / saved filters, a Supabase account area, and Razorpay
Test Mode checkout.

There is **no framework, no bundler and no build step for the site itself**. The
browser loads `js/main.js` as a native ES module and resolves the rest of the
graph itself. `tools/build-public.ps1` only copies the public files into `dist/`
for deployment; it does not compile or transform anything.

## 1. Repository layout

The repository root is also the web root, so `index.html` is served directly from
the project folder. That keeps XAMPP (`C:\xampp\htdocs\divylibrary.in`) and any
static host working without a subdirectory.

```
divylibrary.in/
├── index.html              the whole page (markup + metadata)
├── css/
│   ├── styles.css          single source of truth for the design system
│   └── auth.css            account, profile-menu and logout surfaces
├── js/
│   ├── main.js             entry point: imports and starts every module
│   ├── config/             auth-config.js (classic script) + Supabase client
│   ├── data/               packs, hero slides, purchasable packages
│   ├── utils/              localStorage helpers
│   ├── core/               catalogue, filters, state, carousel, page chrome
│   └── features/
│       ├── auth/           Supabase account feature
│       └── payments/       Razorpay checkout feature
├── assets/fonts/           self-hosted woff2 files
├── favicon.ico, robots.txt, sitemap.xml
├── htaccess-apache.txt     Apache rules, copied to dist/.htaccess by the build
│
├── supabase/               migrations + Edge Functions      (not published)
├── tests/                  node:test suite                   (not published)
├── tools/                  local server + public build       (not published)
└── docs/                   this documentation                (not published)
```

### Public vs private

| Published | Never published |
| --- | --- |
| `index.html`, `robots.txt`, `sitemap.xml`, `favicon.ico` | `supabase/` (schema, functions, secrets) |
| `css/`, `js/`, `assets/` | `tests/`, `tools/`, `docs/` |
| `dist/.htaccess` (from `htaccess-apache.txt`) | `.env*`, `.git/` |

`tools/public-manifest.txt` lists exactly what the site needs. The build copies
only those entries, so privacy does **not** depend on `.htaccess` — which matters
because GitHub Pages ignores Apache rules entirely. `.htaccess` is still shipped
for Apache/cPanel hosts, where it adds compression, cache headers and
defence-in-depth 404s for `/supabase`, `/docs`, `/tests` and `/tools`.

## 2. Module layers

Dependencies point in one direction only:

```
data ──▶ utils ──▶ core ──▶ features
```

`core` never imports `features`. Where the catalogue needs the account dialog it
calls `window.DIVY_AUTH?.open?.()`; where the account needs the payment receipt it
calls `window.DIVY_PAYMENTS?.downloadReceipt(...)`. This keeps the page usable
when the account feature is unavailable and prevents import cycles.

### data/

| Module | Responsibility |
| --- | --- |
| `packs.js` | The 12 pack records: id, title, label, topics, cover title, cover image, price, list price. Also `ALL_ACCESS_ID`. |
| `slides.js` | The three hero slides (copy, images, accent colour). |
| `package-catalog.js` | Purchasable packages and their rupee amounts; must match the server-side order function. |

### utils/

`storage.js` wraps `localStorage` so private mode or disabled storage cannot throw
during rendering. It owns the storage keys (`divyLibrarySavedV1`,
`divyThemeV1`, `divyRecentV1`) and JSON read/write helpers.

### core/

| Module | Responsibility |
| --- | --- |
| `library-state.js` | Saved and owned state, persistence, `subscribe()` notification, `divy:favorite-toggle` event. No DOM. |
| `catalogue.js` | Renders the 12 cards from `packs.js`, keeps "owned / locked" state in sync, exposes `getCards()`. |
| `favorites-ui.js` | Paints the ♡/♥ buttons and the header saved counter; handles save clicks. |
| `search-filters.js` | Search box, category chips, the "Saved" toggle, `[data-jump]` collection cards, `divy:open-pack`. |
| `sort.js` | Featured / price / A–Z sorting from the original card order. |
| `carousel.js` | Hero slides, keyboard arrows, autoplay with pause/swipe, preloading. |
| `theme.js` | Light/dark theme, persisted, defaults to the OS preference. |
| `razorpay-loader.js` | Injects `checkout.js` on demand instead of on every page view. |
| `recent.js` | "Recently viewed" strip (last five packs). |
| `ui.js` | Sticky-header shadow, back-to-top, scroll progress, save toast, mobile menu, scroll reveal, active nav link, intro offer, image skeletons. |
| `deep-links.js` | `#pack-<id>` links and the "copy link" button. |

### features/auth/

| Module | Responsibility |
| --- | --- |
| `auth-store.js` | Shared state (`user`, `mode`, `busy`, `member` rows) and session listeners. |
| `auth-ui.js` | Dialog markup, mode switching, password visibility toggle, strength hint, focus trap, config note. |
| `session.js` | `syncSession`, `refreshMemberData`, Supabase auth events, password-recovery mode. |
| `forms.js` | Login, registration, password reset and recovery submissions. |
| `member.js` | Reads the member's saved packs, purchases and sandbox rows; renders the profile page. |
| `profile-menu.js` | Header account dropdown. |
| `logout.js` | Logout confirmation dialog and account-page logout button. |
| `edit-profile.js` | Display-name editor. |
| `admin.js` | Sandbox admin panel, visible only to `app_metadata.role === "admin"`. |
| `index.js` | Wires the above together and exposes `window.DIVY_AUTH`. |

### features/payments/

| Module | Responsibility |
| --- | --- |
| `dialog.js` | Pack payment dialog, order creation, Razorpay Test Mode checkout, verification, retry. |
| `receipt.js` | Generates the downloadable HTML test receipt. |
| `index.js` | Starts the feature and exposes `window.DIVY_PAYMENTS`. |

### config/

`auth-config.js` is a **classic** script loaded in `<head>` before the modules. It
sets `window.DIVY_AUTH_CONFIG` (project URL and publishable key — both public by
design) and the frozen storage keys. `supabase-client.js` reads that config,
creates the Supabase client once, and exports `supabase`, `configured`,
`projectUrl`, `functionsUrl` and `clearPersistedAuthSession`.

## 3. Startup order

`js/main.js` is the only script tag at the end of `<body>`:

```js
initTheme();          // set the theme before anything paints
initCatalogue();      // render the 12 cards: everything below reads the DOM
initFavoritesUI();    // paint ♡/♥ + counter now that the buttons exist
initSearchFilters();  // wire search, chips, saved toggle, collection cards
initSort();
initCarousel();
initRecent();
initUi();
initDeepLinks();
initAuth();           // account dialog, session, profile menu, logout
initPayments();       // payment dialog and the header #buy button
```

The order matters in three places:

* the catalogue must render before the favourite buttons, filters and sort exist;
* `initUi()` adds the toast and progress bar before the account layer can open;
* payments start last because the dialog needs `window.DIVY_AUTH` for the session.

`initTheme()` runs first so the saved theme is applied before the first paint
(no light-to-dark flash).

## 4. State and events

### Saved and owned packs — `core/library-state.js`

* `saved = { packs: [...] }` is the single copy of the saved list. Guests persist
  it to `localStorage`; a signed-in account persists it to Supabase and
  `accountUserId` stops the guest copy from being overwritten.
* `owned` + `member` drive the "✓ In your library / 🔒 Locked" card state.
* Changes call `subscribe()` listeners (`favorites-ui`, `catalogue`,
  `search-filters`) and dispatch `divy:favorite-toggle`, which `member.js`
  forwards to Supabase.
* Only packs are savable. The old `categories` branch was dead code that threw,
  so `toggleSaved()` now ignores anything that is not `"packs"`.

### Account — `features/auth/auth-store.js`

`state.user`, `state.mode`, `state.busy` and the `member` rows live in one object.
`state.memberLoadToken` is bumped on every user change so a slow response for the
previous account is discarded instead of overwriting the new one.

### Events

| Event | Raised by | Consumed by |
| --- | --- | --- |
| `divy:favorite-toggle` | `library-state.js` | `member.js` (writes `user_saved_packs`) |
| `divy:open-pack` | `member.js` ("Open pack") | `search-filters.js` → `openPack()` |

### Compatibility facades

The old code exposed a handful of globals; the refactor keeps them as thin
wrappers so nothing outside the modules had to change:

| Global | Backed by |
| --- | --- |
| `window.DIVY_LIBRARY` | `core/library-state.js` |
| `window.DIVY_AUTH` | `features/auth/index.js` |
| `window.DIVY_PAYMENTS` | `features/payments/index.js` |
| `window.DIVY_NEXT`, `window.DIVY_PREV` | `core/carousel.js` |
| `window.loadRazorpay` | `core/razorpay-loader.js` |
| `window.DIVY_AUTH_CONFIG`, `window.DIVY_STORAGE_KEYS` | `js/config/auth-config.js` |

## 5. Rendering flow

1. `catalogue.js` builds each card from the `packs.js` tuple and sets
   `data-search` to `title + label + topics + cover title`, lowercased. UI chrome
   ("Save", "95% OFF", "VIEW PACK") is deliberately excluded so those words do not
   match every card.
2. The history card replaces its cover with a five-book stack.
3. `getCards()` returns the cards captured in source order. Sorting always works
   from that copy, so changing the sort twice is stable and "Featured" restores the
   original order.
4. `search-filters.js` shows or hides cards using the active chip, the saved-only
   flag and the trimmed, lowercased query, then updates the count and empty state.
5. `paintOwned()` re-runs whenever `library-state` notifies: owned cards switch
   their button to "OPEN IN MY LIBRARY" and gain a state badge.

## 6. Account flow

```
form submit ─▶ forms.js ─▶ supabase.auth.signIn / signUp / resetPasswordForEmail
                                   │
                          onAuthStateChange
                                   ▼
              session.js syncSession() ─▶ auth-store state.user
                                   │
                 ┌─────────────────┴──────────────────┐
          profile-menu.js                       member.js
      (name, email, badge)          (saved packs, purchases, sandbox rows)
```

* On sign-in the guest's locally saved packs are merged into the account once,
  then the local copy is removed. A rejected merge row is logged, not thrown —
  it must not blank the profile.
* Member rows come from `user_saved_packs`, `user_pack_purchases` and the
  `razorpay-payment-history` Edge Function. There are no sample or placeholder
  statistics: an empty account shows empty states.
* **Logout** clears the persisted Supabase session synchronously, tears the UI
  down immediately, then lets `signOut()` revoke the server session in the
  background. This keeps logout instant *and* makes an immediate reload stay
  signed out (the old fast path left the token in `localStorage`).
* Password recovery is handled from the `PASSWORD_RECOVERY` auth event, which
  switches the dialog into the "choose a new password" mode.

## 7. Payment flow

```
#buy / VIEW PACK ─▶ dialog.openPack(id) ─▶ packageCatalog lookup
                              │
                     signed in? ──no──▶ open account dialog
                              │yes
                    razorpay-create-order (Edge Function)
                              │
                   Razorpay Test Mode checkout
                              │
                    razorpay-verify-payment (signature + capture)
                              │
              refreshMemberData() ─▶ owned cards unlocked + receipt
```

The client validates that the returned order is a `rzp_test_` order with the
expected amount, currency and package before opening checkout. A closed or failed
checkout never grants access; `razorpay-cancel-checkout` and
`razorpay-record-failure` keep the sandbox history accurate. Prices live in
`js/data/package-catalog.js` and are re-validated server-side.

## 8. CSS

`css/styles.css` remains the single source of truth for the design system. It was
deliberately **not** split into base/layout/components files: the media queries are
interleaved with the base rules, and re-ordering them would change the cascade.

`css/auth.css` is the only split, because those ~250 lines used to be injected by
`auth.js` at runtime. It is linked after `styles.css` and is now a normal
cacheable stylesheet; the injected `<style>` element is gone. A computed-style
snapshot of the 33 auth/profile/logout elements was identical before and after the
extraction (same FNV hash), so the visual result did not change.

The duplicate `css/styles.src.css` (byte-identical, referenced nowhere) was
deleted.

## 9. Refactor mapping

| Before | After |
| --- | --- |
| `app.js` (516 lines) | `data/packs.js`, `data/slides.js`, `core/catalogue.js`, `core/library-state.js`, `core/favorites-ui.js`, `core/search-filters.js`, `core/sort.js`, `core/carousel.js`, `core/ui.js`, `core/deep-links.js` |
| `extras.js` (334 lines) | `core/theme.js`, `core/razorpay-loader.js`, `core/recent.js`, `core/ui.js`, `core/carousel.js` (autoplay/swipe) |
| `auth.js` (1602 lines) | `features/auth/*` (10 modules) |
| `payments.js` (291 lines) | `features/payments/{dialog,receipt,index}.js`, `data/package-catalog.js` |
| `auth-config.js` | `js/config/auth-config.js` + new `js/config/supabase-client.js` |
| `styles.css` | `css/styles.css` |
| auth CSS inside `auth.js` | `css/auth.css` |
| `styles.src.css` | deleted (duplicate) |

Behaviour fixes made while moving the code (all verified in a browser):

* the dead `categories` save branch no longer throws;
* `#buy` has one click handler instead of an `onclick` plus a listener;
* the header shadow, back-to-top and progress bar share one rAF-throttled scroll
  handler instead of three;
* logout no longer leaves the token behind during the server round-trip.

## 10. Constraints and known limitations

* **No build step for the site.** Modules are served as written, which means the
  browser makes ~30 small JS requests instead of 4 large ones. HTTP/2 hosting
  handles this well; HTTP/1.1 is measurably slower on first load. There are no
  hashed filenames, so HTML/CSS/JS are served `no-cache` and revalidate via ETag.
* **Tests cover the backend only.** `tests/` exercises the Supabase Edge Function
  helpers with `node:test`; UI behaviour is verified manually in a browser. There
  is no Playwright/CI setup in this repository.
* **Payments are Test Mode.** `ENABLE_LIVE_PAYMENTS` stays `false`; live keys are
  not used by the client.
* **Deployment is not automated.** `tools/build-public.ps1` produces `dist/`; the
  upload/publish step is manual (see `docs/SETUP.md`).
