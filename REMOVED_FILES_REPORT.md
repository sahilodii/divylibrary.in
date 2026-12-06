# Removed Files Report — Phase 6 Cleanup

**Date:** 2026-12-06
**Rule applied:** deletions only after dependency analysis; every removal must be provably
reversible (all files remain in git history at `94b0a02` and earlier).

---

## Summary

| # | File | Action | Lines removed | Reversible via |
|---|---|---|---:|---|
| 1 | `AUTH-SETUP.md` (root) | REMOVE | 30 | `git show 94b0a02:AUTH-SETUP.md` |
| 2 | `RAZORPAY-SANDBOX-SETUP.md` (root) | REMOVE | 73 | `git show 94b0a02:RAZORPAY-SANDBOX-SETUP.md` |
| 3 | `categorize-library.ps1` (root) | REMOVE | 61 | `git show 94b0a02:categorize-library.ps1` |
| 4 | `hash-library-duplicates.ps1` (root) | REMOVE | 32 | `git show 94b0a02:hash-library-duplicates.ps1` |
| 5 | `reclassify-library-from-guide.ps1` (root) | REMOVE | 84 | `git show 94b0a02:reclassify-library-from-guide.ps1` |
| | **Total** | | **280** | |

No source file, test, configuration or deployed asset was deleted.

---

## 1–2. Duplicate documentation (MERGE)

The two root-level `.md` files were removed because **byte-identical copies already exist
under `docs/`**, which `README.md` L112–114 designates as the canonical location.

**Proof of identity — git blob hashes match exactly:**

```
AUTH-SETUP.md
  root blob = 092fbaceed5a05c063cbbfa8425ca84873c7901c
  docs blob = 092fbaceed5a05c063cbbfa8425ca84873c7901c   IDENTICAL = True

RAZORPAY-SANDBOX-SETUP.md
  root blob = 60c9928c45594856f0f965950f64e22e98580457
  docs blob = 60c9928c45594856f0f965950f64e22e98580457   IDENTICAL = True
```

Byte counts also match exactly (2,595 = 2,595 and 6,358 = 6,358). This was verified with
git's blob hashes rather than a text diff, because PowerShell mangles the UTF-8 arrows (`→`)
used throughout both documents and produces false differences.

**Content was not lost** — it remains at `docs/AUTH-SETUP.md` and
`docs/RAZORPAY-SANDBOX-SETUP.md`.

---

## 3–5. Stale root-level PowerShell scripts (REMOVE)

`README.md` L73 and L116 designate `tools/library-catalog/` as the canonical location for
offline PowerShell tooling ("Offline PowerShell scripts and generated catalogue reports
(not deployed)"). Each deleted root script has a live counterpart there:

| Deleted (root) | Live counterpart in `tools/library-catalog/` |
|---|---|
| `categorize-library.ps1` | ✅ present |
| `hash-library-duplicates.ps1` | ✅ present |
| `reclassify-library-from-guide.ps1` | ✅ present |

These were stale duplicates at the repo root — the same class of problem as the two docs
above, and the reason `tools/library-catalog/` was introduced.

---

## Dependency analysis performed before deleting

| Check | Result |
|---|---|
| Any `.md`/`.js`/`.html`/`.json` referencing the deleted paths? | Only `FILE_AUDIT_REPORT.md` (the audit record itself, which lists the deletion) and `README.md` |
| Are `README.md`'s references correct? | ✅ L113–114 sit **under** `├── docs/` in the project tree; L200 and L215 link explicitly to `docs/AUTH-SETUP.md` and `docs/RAZORPAY-SANDBOX-SETUP.md`. **No dangling links.** |
| Any build/test/CI referencing them? | ❌ none — repo has no build system, no `package.json`, no CI config |
| Any deploy config referencing them? | ❌ none — only `htaccess-apache.txt` is deployed |

---

## Verification after removal

| Check | Result |
|---|---|
| Test suite | ✅ **18/18 passing** |
| JavaScript syntax (`node --check` ×5) | ✅ all OK |
| Local HTML references resolve | ✅ 9/9, 0 missing |
| Browser load | ✅ 16 sections, 12 packs, 0 broken images, 0 console errors |
| `styles.css` ≡ `styles.src.css` (R2.3) | ✅ identical |

---

## Related cleanup in the same batch

| Item | Action | Why |
|---|---|---|
| `styles.src.css` | **re-synced** from `styles.css` | PROJECT_RULES **R2.3** requires the two files to be identical. Editing `styles.css` for the accessibility fixes had diverged them; `styles.src.css` was restored to a byte-identical copy (hashes match). |

---

## Reversal instructions

Should any deletion turn out to be wrong:

```bash
git checkout 94b0a02 -- AUTH-SETUP.md RAZORPAY-SANDBOX-SETUP.md \
  categorize-library.ps1 hash-library-duplicates.ps1 reclassify-library-from-guide.ps1
```

All five files are still present in the pushed commit `94b0a02` on `origin/main`.
