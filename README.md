# Divy Library

A Hindi and English eBook storefront. Visitors browse **12 curated collections**, save the ones they like, create an account, and buy either a single collection (**₹9**) or the **complete library of all 12 (₹29)** through Razorpay.

> **Payments run in Razorpay _Test Mode_ only.** The server code refuses live Razorpay keys, so no real money moves. See [Going live](#going-live) before accepting real payments.

| | |
|---|---|
| **Website** | https://divylibrary.in |
| **Type** | Static website (HTML + CSS + JavaScript) with a Supabase backend |
| **Build step** | None. There is no `package.json`, bundler or compile step. |
| **Payments** | Razorpay Standard Checkout, Test Mode |
| **Accounts and data** | Supabase Auth, Postgres and Edge Functions |

---

## Contents

1. [Features](#features)
2. [Technology stack](#technology-stack)
3. [Project structure](#project-structure)
4. [How it works](#how-it-works)
5. [Pricing and where it is defined](#pricing-and-where-it-is-defined)
6. [Getting started](#getting-started)
7. [Configuration reference](#configuration-reference)
8. [Deployment](#deployment)
9. [Customizing](#customizing)
10. [Security](#security)
11. [Troubleshooting](#troubleshooting)
12. [Known limitations](#known-limitations)
13. [Glossary](#glossary)

---

## Features

**For visitors**

- Landing page with a rotating featured-book showcase and a map of all 12 collections.
- Catalogue of 12 collection cards with search, category filters and sorting (by price or name).
- Save collections for later. Saved items live in the browser for guests and sync to the account after sign-in.
- Collection details and checkout in one dialog, with a one-click upgrade to the complete library.
- Dark and light themes, a "recently viewed" strip, shareable collection links (`#pack-history`) and keyboard shortcuts (`/` focuses search, `Esc` closes dialogs).
- Responsive layout (checked from 320 px to 1920 px wide) with a mobile menu.

**For members** (signed-in users)

- Email and password sign-up, sign-in, confirmation-email resend, password reset and sign-out.
- A **My Library** dashboard showing saved collections, collections they have access to, and test-payment history.
- Cards switch to **In your library** or **Locked** states based on the account's access.

**For the site owner**

- Seven Supabase Edge Functions that create orders, verify payments, record failures and cancellations, return payment history, handle Razorpay webhooks, and provide a test-mode admin dashboard with refunds.

---

## Technology stack

You do not need to know these tools to read the code. Each row says what the tool is and why it is here.

| Technology | What it is | Why Divy Library uses it | Where |
|---|---|---|---|
| **HTML** | The structure and text of a web page. | One page, `index.html`, holds every section and the checkout dialog. | `index.html` |
| **CSS** | Rules for colours, spacing, fonts and layout. | Styles the whole site, including dark mode and mobile layouts, with no framework. | `styles.css` |
| **JavaScript** (plain, in the browser) | The language that makes a page interactive. | Builds the cards, search, filters, account dialog and checkout. No React, no build tools. | `app.js`, `extras.js`, `auth.js`, `payments.js` |
| **Supabase Auth** | A hosted login system. | Handles registration, login and password reset, so the site never stores passwords itself. | `auth.js`, `auth-config.js` |
| **Supabase Postgres** | A hosted database. | Stores saved collections, purchases and test-payment records, protected by row-level security. | `supabase/migrations/` |
| **Supabase Edge Functions** (TypeScript) | Small server programs hosted by Supabase. | Do everything that must not run in a browser: set prices, talk to Razorpay with secret keys, verify payments, grant access. | `supabase/functions/` |
| **Razorpay** | An Indian payment gateway. | Provides the checkout popup and test payments. | `payments.js`, `extras.js`, `supabase/functions/` |
| **Fraunces and Manrope** | Web fonts. | Self-hosted for speed and privacy. DM Sans and Playfair Display load from Google Fonts for the hero and catalogue. | `fonts/`, `index.html` |
| **Apache `.htaccess`** (optional) | Web-server settings. | Compression, caching, basic security headers and blocking of developer files. | `htaccess-apache.txt` |
| **PowerShell** | A Windows scripting language. | Offline tools that sort the library inventory into categories and find duplicate files. They are not part of the website. | `tools/library-catalog/` |

Third-party code loaded at runtime:

- `@supabase/supabase-js` v2, imported from the `esm.sh` CDN in `auth.js`.
- Razorpay's `checkout.js`, loaded from `checkout.razorpay.com` the first time it is needed (`extras.js`).
- Cover images come from external hosts (Unsplash, Amazon, Sapna Online, Exotic India and others); the exact URLs are in `app.js` and `index.html`.

---

## Project structure

```text
divylibrary.in/
├── index.html              The whole site: markup, SEO tags, checkout dialog, script tags
├── styles.css              All styling (design tokens at the top, responsive rules at the bottom)
├── app.js                  Collection data, card rendering, search/filter/sort, saved items, hero showcase
├── extras.js               Theme, lazy-loaded Razorpay, recently viewed, shortcuts, deep links, toasts
├── auth-config.js          Public Supabase URL and anon key (safe for browsers)
├── auth.js                 Account dialog, Supabase sign-in, My Library dashboard (ES module)
├── payments.js             Checkout dialog and the Razorpay payment flow (ES module)
├── favicon.ico
├── fonts/                  Self-hosted .woff2 font files
├── robots.txt              Crawler rules
├── sitemap.xml             Sitemap for search engines
├── htaccess-apache.txt     Rename to .htaccess on Apache hosting
├── .env.example            Names of the server-side settings (no values)
├── supabase/
│   ├── config.toml         Edge Function settings
│   ├── migrations/         SQL that creates the database tables, policies and functions
│   └── functions/
│       ├── _shared/razorpay.ts            Package prices, CORS, Razorpay helpers (single source of truth)
│       ├── razorpay-create-order/         Creates a Razorpay order at the server-side price
│       ├── razorpay-verify-payment/       Verifies the payment signature, then grants access
│       ├── razorpay-record-failure/       Records a failed payment attempt
│       ├── razorpay-cancel-checkout/      Records a closed checkout popup
│       ├── razorpay-payment-history/      Returns the signed-in user's orders and access
│       ├── razorpay-webhook/              Receives Razorpay's own server-to-server events
│       └── razorpay-admin/                Test-mode admin dashboard and refunds
├── docs/
│   ├── AUTH-SETUP.md                      Step-by-step Supabase Auth setup
│   └── RAZORPAY-SANDBOX-SETUP.md          Step-by-step Razorpay test-mode and deployment setup
└── tools/
    └── library-catalog/    Offline PowerShell scripts and generated catalogue reports (not deployed)
```

---

## How it works

### 1. Page load

`index.html` loads, in this order: `styles.css`, `auth-config.js`, then `app.js` and `extras.js` (deferred), then `auth.js` and `payments.js` (ES modules). They talk to each other through a few small `window.DIVY_*` objects, for example `app.js` exposes `DIVY_LIBRARY` and `payments.js` exposes `DIVY_PAYMENTS`.

### 2. Collections, search and filters

`app.js` holds a list of the 12 collections (id, title, label, topics, cover image, price, original price). On load it builds the 12 cards inside `<div id="packs">`. The search box matches each card's text, the filter chips and the collection map match its category, and the sort menu reorders the cards. Saved collections are kept in browser storage under the key `divyLibrarySavedV1`.

### 3. Registration and login

`auth.js` creates the account dialog and uses the Supabase JavaScript client to sign users up and in. Passwords go straight to Supabase over HTTPS. On first sign-in, collections saved as a guest are imported into the account (table `user_saved_packs`).

### 4. Buying a collection

Clicking **VIEW PACK** opens the checkout dialog (`payments.js`). The price the customer sees is for display. The amount actually charged is decided on the server.

```text
VIEW PACK ──> signed in? ──no──> account dialog
                  │ yes
                  ▼
   razorpay-create-order    server looks up the price by package id, creates a Razorpay test order
                  │
                  ▼
   Razorpay checkout popup  customer pays with a test card / UPI
                  │
                  ▼
   razorpay-verify-payment  server checks signature, order id, amount and status with Razorpay
                  │
                  ▼
   database function        records the transaction; grants access only for a captured payment
                  │
                  ▼
   My Library reloads       shows the new access and the payment in the history
```

A failed payment goes to `razorpay-record-failure`, and a closed popup goes to `razorpay-cancel-checkout`. Neither grants access. Separately, `razorpay-webhook` receives Razorpay's own event notifications, checks their signature, and ignores duplicates by event id.

### 5. Single collection vs complete library

There are 13 purchasable packages: 12 single collections and `complete_library`. A single collection costs ₹9 and unlocks only itself. `complete_library` costs ₹29 and unlocks all 12. The package list lives in `supabase/functions/_shared/razorpay.ts`.

### 6. The My Library dashboard

`auth.js` reads the signed-in user's saved collections and purchases from the database (row-level security limits each query to that user's own rows). It then calls `razorpay-payment-history` for test orders, transactions and collection access, and renders the results with loading, empty and error states. The collection cards read the same access data to show **In your library** or **Locked**.

---

## Pricing and where it is defined

The server is the authority on price. The browser copies are for display only.

| What | Value | File | Note |
|---|---|---|---|
| Charged price, single collection | 900 paise (₹9) | `supabase/functions/_shared/razorpay.ts` | Amounts are in **paise** (1 rupee = 100 paise). |
| Charged price, complete library | 2900 paise (₹29) | `supabase/functions/_shared/razorpay.ts` | |
| Price in the checkout dialog | ₹9 / ₹29 | `payments.js` | Display only. The page checks the server's order matches before opening the popup. |
| Price on each card (₹9, struck-through ₹180) | per collection | `app.js` | Display only. |
| Hero stats, ticker, access panel, upsell | ₹9 / ₹29 / ₹580 / ₹108 | `index.html` | Marketing text. ₹108 is 12 × ₹9. |
| Allowed package ids | 13 ids | `supabase/migrations/*.sql` | A database rule rejects unknown ids. |

---

## Getting started

### Preview the site locally

You only need a static file server. From the project folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Do not open `index.html` by double-clicking it, because ES modules need a real `http://` address. Without a Supabase project configured, the page, catalogue, search, saved items and checkout dialog work. Sign-in and payments need the backend below.

### Set up the backend

1. **Create a Supabase project**, then put its URL and **anon/publishable** key in `auth-config.js` (never the service-role key). Follow [`docs/AUTH-SETUP.md`](docs/AUTH-SETUP.md) for email and redirect settings.
2. **Run the three SQL files** in `supabase/migrations/` in filename order (Supabase SQL Editor or `supabase db push`).
3. **Add the secrets** from the next section under **Edge Functions → Secrets**, using Razorpay **Test Mode** keys.
4. **Deploy the functions** with the [Supabase CLI](https://supabase.com/docs/guides/cli) from the project folder:

   ```bash
   supabase functions deploy razorpay-create-order
   supabase functions deploy razorpay-verify-payment
   supabase functions deploy razorpay-record-failure
   supabase functions deploy razorpay-payment-history
   supabase functions deploy razorpay-cancel-checkout
   supabase functions deploy razorpay-admin
   supabase functions deploy razorpay-webhook --no-verify-jwt
   ```

5. **Add the webhook** in Razorpay's Test Mode settings. The URL, events and secret are described in [`docs/RAZORPAY-SANDBOX-SETUP.md`](docs/RAZORPAY-SANDBOX-SETUP.md).

> Nothing in this repository proves the backend is currently deployed or that a payment has been completed. Check your own Supabase and Razorpay dashboards.

---

## Configuration reference

Copy the names from `.env.example` into **Supabase → Edge Functions → Secrets**. Never commit real values, and never put them in a browser file.

| Name | Purpose |
|---|---|
| `PAYMENT_MODE` | Must be `test`. Anything else is rejected. |
| `RAZORPAY_TEST_KEY_ID` | Razorpay Test Mode key id (starts with `rzp_test_`). |
| `RAZORPAY_TEST_KEY_SECRET` | Razorpay Test Mode secret. Server only. |
| `RAZORPAY_TEST_WEBHOOK_SECRET` | Signs webhook calls from Razorpay. Server only. |
| `ENABLE_LIVE_PAYMENTS` | Keep `false`. If `true`, the functions refuse to run. |
| `PAYMENT_ALLOWED_ORIGINS` | Comma-separated website addresses allowed to call the functions (CORS). |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Provided to Edge Functions by Supabase. The service-role key is server only. |

`.env.example` also lists three `RAZORPAY_LIVE_*` names. The current functions do not read them.

---

## Deployment

The website is plain static files, so any static host works.

1. Upload `index.html`, `styles.css`, the four `.js` files, `auth-config.js`, `favicon.ico`, `robots.txt`, `sitemap.xml` and the `fonts/` folder.
2. You do **not** need to upload `supabase/`, `docs/`, `tools/` or `.env.example` to the web server.
3. On Apache hosting, rename `htaccess-apache.txt` to `.htaccess` for compression, caching and blocking of developer files.
4. Serve the site over **HTTPS**, and add the live address to Supabase's allowed redirect URLs and to `PAYMENT_ALLOWED_ORIGINS`.

### Going live

Real payments are intentionally blocked today. Before accepting real money you would need to: add Live Mode keys and secrets, change the server code that currently rejects non-test keys (`_shared/razorpay.ts`) and the `rzp_test_` check in `payments.js`, update the database rules that only allow the `test` environment, set up a real delivery method for the eBook files (see [Known limitations](#known-limitations)), and test the full flow end to end.

---

## Customizing

| I want to... | Edit |
|---|---|
| **Change a price** | The amount in paise in `supabase/functions/_shared/razorpay.ts` (this is what is charged), then the display copies in `payments.js`, `app.js` and the ₹ text in `index.html`. Redeploy the functions. |
| **Rename a collection** | The entry in `app.js`, the matching title in `payments.js`, and the server `PACKAGES` entry. |
| **Add or remove a collection** | The list in `app.js`, the collection map and filter chips in `index.html`, `payments.js`, `PACKAGES` and `DRIVE_FOLDER_IDS` in `_shared/razorpay.ts`, and the package-id checks in the SQL (add a new migration rather than editing an old one). |
| **Change colours** | The CSS variables in `:root` at the top of `styles.css` (dark mode has its own set under `[data-theme="dark"]`). |
| **Change fonts** | Replace the files in `fonts/` and the `@font-face` rules in `styles.css`. |
| **Replace a cover image** | The image URL in the matching entry in `app.js` (the hero slides and the History stack are also in `app.js`). |
| **Change the hero text** | The `slides` list in `app.js`, and the static copy in `index.html`. |

---

## Security

- **No secrets in the browser.** `auth-config.js` holds only the public anon key. Razorpay secrets and the Supabase service-role key exist only as Edge Function secrets.
- **Prices are enforced on the server.** The browser sends a package id, never an amount.
- **Payments are verified on the server** (signature, order id, amount, currency and status) before access is recorded, and access is granted only for captured payments.
- **Retries are safe.** Each checkout carries an idempotency key, so a repeated request does not create duplicate orders.
- **Row-level security** is on for the user tables, so each signed-in user reads only their own rows.
- **The functions check the user themselves.** They are deployed with `verify_jwt = false` so browsers' CORS preflight requests can reach them, and each handler validates the session token in code. The admin function additionally requires an admin role stored in trusted `app_metadata`.
- **Webhooks** are accepted only with a valid HMAC signature.
- **Developer files are not served** when the Apache template is installed, and `robots.txt` asks crawlers to skip `/supabase/`, `/docs/` and `/tools/`.

If a secret was ever committed or pasted somewhere public, rotate it in Razorpay or Supabase.

---

## Troubleshooting

| Problem | Things to check |
|---|---|
| Cover images are blank | They load from other websites. Check your connection and that the image URL in `app.js` still works. |
| The Log in button does nothing | `auth.js` imports Supabase from `esm.sh`. Make sure that address is reachable, the page is served over `http(s)://` (not opened as a file), and `auth-config.js` has a valid URL and anon key. |
| No confirmation or reset email | Check Supabase's email settings and templates, SMTP setup and the spam folder. |
| Payment popup does not open | You must be signed in. Check that the functions are deployed, the secrets are set, your site address is in `PAYMENT_ALLOWED_ORIGINS`, and read the browser console and Network tab. |
| "Failed to fetch" or CORS error | The website's exact origin (including `https://` and `www`) must appear in `PAYMENT_ALLOWED_ORIGINS`. |
| Paid but nothing appears in My Library | Confirm all three migrations ran, the payment status is `captured`, and look at the `razorpay-verify-payment` logs in Supabase. |
| Apache rules have no effect | The file must be named `.htaccess`, not `htaccess-apache.txt`. |
| The `.ps1` scripts do not run | They need Windows PowerShell. Their `$root` line points to the original library folder on the author's computer and must be edited for yours. |

---

## Known limitations

- **eBook files are not part of this project.** A successful test payment records access and returns a Google Drive folder link from a server-side list, but nothing here secures or delivers the PDFs themselves. A protected download system would be needed before selling real products.
- **Test Mode only**, by design (see [Going live](#going-live)).
- **`og-image.jpg` is missing.** `index.html` points social-media previews at `https://divylibrary.in/og-image.jpg`, but no such file is in the project, so link previews will have no image until you add one.
- **Cover art depends on third-party websites**, and the Supabase client depends on the `esm.sh` CDN. If either is down or blocked, those parts degrade.
- **The collection list is duplicated** in several files (see [Customizing](#customizing)). There is no single data file yet.
- **No automated tests** and no build pipeline are included.

---

## Glossary

| Term | Meaning |
|---|---|
| **Edge Function** | A small server program that Supabase hosts and runs on demand. |
| **Anon key** | A public Supabase key meant for browsers. It is safe to publish because database rules limit what it can do. |
| **Service-role key** | A powerful Supabase key that bypasses those rules. Keep it on the server only. |
| **Row-level security (RLS)** | Database rules that decide which rows each user may read or change. |
| **Migration** | A versioned SQL file that creates or changes database tables. |
| **CORS** | A browser rule that controls which websites may call a server. |
| **Idempotency key** | A unique id that lets a server recognise a retried request as the same one. |
| **Webhook** | A message Razorpay sends to your server when something happens, such as a payment. |
| **HMAC signature** | A cryptographic fingerprint that proves a message really came from Razorpay. |
| **Paise** | One hundredth of a rupee. Razorpay amounts are in paise, so ₹9 is `900`. |
| **Test Mode** | Razorpay's practice environment. Payments there use fake money. |
| **ES module** | A JavaScript file that uses `import` and is loaded with `type="module"`. |
| **CDN** | A network of servers that deliver files such as scripts and images quickly. |
