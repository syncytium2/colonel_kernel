# ADR-0057: Lab-only pages may save derived results on this computer

## Status

Accepted (Tony, 2026-12-07: *"casual users dont need it. we do"*). Amends FOUNDATIONS §6, "No
persistent storage of user data", **for the lab-only pages only** (FOUNDATIONS carries a dated
pointer). The public app is unchanged: it stores nothing, and `npm run lab-check` asserts that
none of the code below reaches `dist/`. Extends [ADR-0048](0048-dev-only-lab-mode.md) and
[ADR-0053](0053-lab-only-raw-fluorescence-page.md). Implemented in `e8cbfc1`.

Not murderboarded.

## Context

The Kernel review page (`#lab-review`) recovers kernels for every recording in a folder. With
regions 1–3 superimposed that took about 5 minutes for the 14 recordings of the APV+CNQX → gabazine
cohort, on the main thread, and every reload of the page threw it all away and started again.
The page is a working tool for the lab, used for long sittings on the same folder. Recomputing
the same numbers on every reload wastes time and invites clicking during the freeze.

FOUNDATIONS §6 forbids persistent storage of user data beyond explicit file open and download. That
rule exists for the public app, where a visitor's unpublished recording must leave no trace. The
lab pages are not the public app: they run only on the dev server of a lab member's own machine,
read the lab's own exports from local disk, and are proved absent from the shipped artifact.

## Decision

Lab-only pages may save results **derived** from recordings in the browser's IndexedDB, on the
machine where the dev server runs, so a reload can reuse them. For the Kernel review page
(`src/lib/lab/resultStore.js`, database `ck-lab-results`):

- **A saved result is reused only for identical inputs.** The key holds the recording file's
  SHA-256, the ROI, the window, λ, k, the free-vector mode, and a hash of the analysis code
  (every `.js` under `src/lib/lab` and `src/lib/core`, plus the dependency list, served by the
  dev-only endpoint `/__lab/code-hash`). Any change misses and recomputes. An old result is never
  shown for new inputs.
- **Values are stored exactly** (structured clone keeps typed arrays and NaN).
- **The page says so:** how many results are saved, how many rows of the current view came from
  saved results, and a "clear saved" button.
- **Nothing leaves the machine.** No new request goes anywhere but the local dev server.

## Consequences

- A reload of the review page costs reading the files, not recomputing them.
- Derived results from unpublished recordings now persist in the browser profile on lab
  machines until cleared. They are as private as the darkroom folder on the same machine, and
  less visible; the "clear saved" button and the browser's site-data controls remove them.
- The public app's posture is untouched: no storage, and `lab-check` now also checks for the
  store's name, the code-hash endpoint and the key's version string in `dist/`.
- A future lab page that saves anything follows the same rule: keyed on every input including
  the code, shown on the page, clearable.
