# Divy Library — frontend redesign notes

Changed: index.html, styles.css / styles.src.css (identical, rewritten), app.js, payments.js (display text + upsell hook only),
auth.js (one hook that tells the cards which collections are owned; modal visual polish lives in styles.css), fonts/ (new, self-hosted).
Unchanged: Razorpay flow, package IDs, server-side pricing, verification, Supabase auth/functions/migrations, extras.js.

Run: serve this folder with any static server (e.g. `python3 -m http.server`) and open http://localhost:8000.
Fonts are self-hosted (fonts/). Cover images still load from the original remote hosts.

Intentional behaviour changes
- The 15-minute "intro offer" countdown (reset on every page load) was removed; the offer popup is now a dismissible, once-per-session card.
- The checkout sheet no longer shows the crossed-out price (e.g. "380") as a "book count"; no per-collection book counts exist in the project data.
- Collection cards show Locked / In your library states from the account's real access rows (purchases + sandbox access). Guests see Locked.
