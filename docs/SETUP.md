# Divy Library — Setup

How to run, test, build and deploy the site. The site itself has **no
dependencies and no build step**; Node is only used by the local server, the
public-build script and the test suite.

## 1. Requirements

* **Node.js 20+** (verified on v24) — for `tools/serve.js`, `tools/build-public.ps1`
  and the tests. There is no `package.json` and nothing to `npm install`.
* A modern browser with ES modules and `IntersectionObserver` (all current
  Chrome, Edge, Firefox and Safari).
* Optional: the Supabase CLI (v2) if you deploy the backend, and PowerShell 5.1+
  for the build script on Windows.

## 2. Run locally

From the repository root:

```powershell
node tools/serve.js
# Serving C:\xampp\htdocs\divylibrary.in -> http://localhost:8000
```

Open <http://localhost:8000>. The server serves the repository root, gzips text
responses, sends `ETag` + `Cache-Control` matching production, and blocks paths
outside the project folder.

The site must be served over HTTP. Opening `index.html` as a `file://` URL fails
because browsers refuse module imports from `file://`.

### XAMPP / Apache

The repository root is the web root, so `C:\xampp\htdocs\divylibrary.in` already
works at <http://localhost/divylibrary.in/> with no configuration.

### Preview the public build

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-public.ps1
node tools/serve.js 8001 dist
```

Open <http://localhost:8001>. This is exactly what gets uploaded: no
`supabase/`, `tests/`, `tools/` or `docs/`.

## 3. Configuration

`js/config/auth-config.js` is a classic script loaded in `<head>` before the
modules. It holds the Supabase project URL and the **publishable/anon** key.

```js
window.DIVY_AUTH_CONFIG = {
  url: "https://<project-ref>.supabase.co",
  anonKey: "sb_publishable_..."
};
```

* The publishable key is public by design; row-level security protects the data.
  **Never** put a `service_role` key or a database password in this file.
* If `url` or `anonKey` is missing the site still loads: the account dialog shows
  a "ready to connect" note instead of the forms.
* `window.DIVY_STORAGE_KEYS` in the same file is frozen. Renaming a key would
  orphan data that existing visitors already have in `localStorage`, so do not
  change it.

## 4. Tests

```powershell
node --test "tests/**/*.test.js"
```

Expected: **18 passing, 0 failing** (about 0.2–0.3 s). The suite covers the
Supabase Edge Function helpers — request validation, signature checks and
sanitising — not the browser UI. There is no Playwright, Jest or CI in this
repository; UI checks are manual (see §8).

## 5. Public build

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-public.ps1
# Public build: 41 files, ~330 KB -> dist
```

The script:

1. reads `tools/public-manifest.txt` (the list of files/folders the site needs);
2. deletes and recreates `dist/`;
3. copies only those entries;
4. copies `htaccess-apache.txt` to `dist/.htaccess`;
5. prints the file count and total size.

`dist/` is gitignored. To publish somewhere else:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-public.ps1 -Destination out
```

If you add a new public file or folder (for example `assets/images/`), add it to
`tools/public-manifest.txt`, otherwise it will not be deployed.

## 6. Deploy

Deploy the **contents of `dist/`**, never the repository root. The root contains
`supabase/` (functions + migrations), `tests/`, `tools/` and `docs/`, which must
not be reachable from the web.

### Netlify / Vercel / Cloudflare Pages

* Build command: none (or the PowerShell script if the runner supports it).
* Publish directory: `dist`.
* Upload the folder produced locally if the host cannot run PowerShell.

### GitHub Pages

GitHub Pages serves every file in the deployed branch/folder and **ignores
`.htaccess`**, so publishing the repository root would expose the backend. Publish
`dist/` instead:

* **Actions:** run `tools/build-public.ps1` (or copy the manifest entries), then
  upload `dist/` with `actions/upload-pages-artifact` and deploy it; or
* commit the `dist/` contents to a `gh-pages` branch and point Pages at that
  branch. Keep the generated files out of `main`.

### Apache / cPanel

Upload the contents of `dist/` (including the generated `.htaccess`) into the
document root. `htaccess-apache.txt` provides:

* gzip for HTML/CSS/JS/JSON/SVG;
* `Cache-Control: no-cache` for HTML/CSS/JS (there are no hashed filenames, so a
  long max-age would serve stale modules after a deploy);
* 30-day caching for fonts and images;
* `X-Content-Type-Options` and `Referrer-Policy`;
* 404s for `/supabase`, `/docs`, `/tests`, `/tools`, `.md`, `.sql`, `.ps1`, etc.

If you use Nginx instead, mirror those headers in the server block — the
`.htaccess` file does nothing there.

## 7. Supabase backend (optional for frontend work)

Project ref: `kupggdxtgkgxahnuypsc`. Everything lives in `supabase/`.

```powershell
supabase link --project-ref kupggdxtgkgxahnuypsc
supabase db push                                   # migrations
supabase functions deploy razorpay-create-order
supabase functions deploy razorpay-verify-payment
supabase functions deploy razorpay-cancel-checkout
supabase functions deploy razorpay-record-failure
supabase functions deploy razorpay-payment-history
supabase functions deploy razorpay-admin
supabase functions deploy razorpay-webhook
```

Migrations:

* `202611250001_member_library.sql` — saved packs and purchases;
* `202611250002_razorpay_sandbox.sql` — sandbox orders, transactions, access;
* `20261125173000_sandbox_access_deduplication.sql` — de-duplicates access rows.

Function secrets (see `.env.example`):

```
PAYMENT_MODE=test
RAZORPAY_TEST_KEY_ID=
RAZORPAY_TEST_KEY_SECRET=
RAZORPAY_TEST_WEBHOOK_SECRET=
ENABLE_LIVE_PAYMENTS=false
PAYMENT_ALLOWED_ORIGINS=https://divylibrary.in,https://www.divylibrary.in
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided
by the Supabase runtime. Set secrets with
`supabase secrets set NAME=value --project-ref kupggdxtgkgxahnuypsc`.

**Owner step that is still open:** register the webhook endpoint
`https://<project-ref>.supabase.co/functions/v1/razorpay-webhook` in the Razorpay
dashboard (Test Mode) and copy its signing secret into
`RAZORPAY_TEST_WEBHOOK_SECRET`. Until then payments are verified on the client
return path, and the webhook is a backup confirmation only.

## 8. Editing content

| What | Where |
| --- | --- |
| Pack title, topics, cover, price | `js/data/packs.js` — one tuple per pack: `[id, title, label, topics, coverTitle, coverImage, price, listPrice]` |
| Hero slides | `js/data/slides.js` |
| Prices / package names | `js/data/package-catalog.js` **and** the server-side validation in `supabase/functions/_shared/razorpay.ts` |
| Section copy, FAQ, footer | `index.html` |
| Colours, spacing, typography | `css/styles.css` (design tokens at the top) |
| Account/profile styling | `css/auth.css` |

After editing JS or CSS, hard-reload (`Ctrl+F5`) or use
`tools/serve.js`, which sends `no-cache` so a normal reload picks the change up.

### Manual UI checklist

Run through this after a change (it is what the refactor was verified against):

1. 12 pack cards render; the header counter shows 0.
2. Search: `history` → 1 card; `  HINDI  ` → Hindi card; clearing → 12.
3. Category chip and `[data-jump]` collection cards filter; keyboard Enter/Space
   on a collection card activates it.
4. Sort A–Z reorders; "Featured" restores the original order.
5. Save / unsave updates the button, counter and toast; "Saved" filter shows only
   saved packs.
6. Carousel arrows, dots, swipe and (after 12 s) autoplay; it pauses on hover.
7. Theme toggle persists across reloads.
8. Account: sign in → profile rows load, menu opens, edit name works, logout is
   instant and a reload stays signed out.
9. `#buy` opens the ₹29 Complete Library dialog; `VIEW PACK` opens the pack price.
10. No console errors and no failed requests (DevTools → Network).

## 9. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Blank page after a deploy | A stale `auth-config.js` or JS module was cached. Hard-reload; confirm the host sends `Cache-Control: no-cache` for HTML/CSS/JS. |
| `Failed to resolve module specifier` | The page was opened via `file://`. Serve it over HTTP. |
| `404` on fonts | `css/styles.css` uses `../assets/fonts/...`; keep `assets/fonts/` next to `css/`. |
| Account dialog says "ready to connect" | `js/config/auth-config.js` is missing the URL or key, or failed to load. |
| Profile says the library data could not load | Check the browser console. The message only mentions the migration when the error really is a missing table (`PGRST205`/`42P01`); otherwise it is auth or network. |
| Payment dialog says the service is not configured | `DIVY_AUTH_CONFIG` is missing; the Edge Functions also need their secrets. |
| Checkout opens then says the order is unexpected | The server returned a non-`rzp_test_` key, wrong amount or wrong package. Check `RAZORPAY_TEST_KEY_ID` and `package-catalog.js`. |
| Logout works but the user comes back after reload | Should not happen since the session is cleared synchronously; if it does, check for another tab still holding a session. |

## 10. Pre-deploy checklist

- [ ] `node --test "tests/**/*.test.js"` → 18/18.
- [ ] Manual checklist in §8 passes with no console errors.
- [ ] `tools/public-manifest.txt` includes every new public file.
- [ ] `powershell -File tools/build-public.ps1` succeeds.
- [ ] `node tools/serve.js 8001 dist` → site works from the build.
- [ ] `/supabase/`, `/tests/`, `/tools/`, `/docs/` return 404 on the host.
- [ ] Supabase webhook URL registered (owner step).
- [ ] Upload the **contents of `dist/`**, not the repository root.
