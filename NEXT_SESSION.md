# NEXT_SESSION

**Working state as of 2026-12-22 (Ann Arbor time).** Read [`FOUNDATIONS.md`](FOUNDATIONS.md)
first (canonical), then this.

> **Rule for this file:** one dated state block, one next action, and a list of genuinely open
> items. When it stops matching `git log`, fix it or archive it. Superseded history lives in
> [`docs/archive/`](docs/archive/), newest
> [`NEXT_SESSION-history-2026-12-07.md`](docs/archive/NEXT_SESSION-history-2026-12-07.md)
> (state of 2026-08-10 plus the lab-page notes of November) — background, **not** current state.
> Results from unpublished recordings never go in this file: it is in a public repo. Point to the
> darkroom folder instead.

## Where things stand

- **The public app was deployed 2026-12-22 at `b304eb0`** (see [DEPLOYED.md](DEPLOYED.md)), with
  PRs #31 and #32: the AP-independent dial now moves Tab 2's all-regions kernels; the Tab 1 kernel
  stretches by dragging (±40 s axis, peak 1 and calcium τ decay 10 s by default, wider ranges);
  game mode left the nav for a Learn | Play switch in each tab's sidebar (`#tabN-play`) with a
  blinking "do this here" flag in every game; an STA checkbox in Tab 2's kernel box; Tab 2's
  window fits a handed-off kernel and its slider now moves the axis; Tab 3 deconvolves the full
  trace (no right-edge hook); "Bring your own recording" is its own Tab 4; born / updated /
  commit under the title.
- **All four branches are merged to `main`** (2026-12-07): `lab-exclusions` and
  `lab-contract-v3` (the kernel-extraction and kernel-review lab pages, the contract-v3 reader
  with masked recovery), `claude/review-page-jsmlspike` (the jsMLspike review page), and
  `adr-local-facts`. Its ADR-0054 was **renumbered [ADR-0056](docs/adr/0056-session-knowledge-lives-in-the-repo.md)**:
  0054 (jsMLspike review page) and 0055 (describing MLspike output) were already taken.
  The jsMLspike review page's lab-page changes from its fork point were superseded and dropped.
  Lab tabs: 9 `#lab` Kernel extraction, 10 `#lab-review` Kernel review, 11 `#review` jsMLspike review.
  Tests: core 265, lab 103, review 84; build clean; lab-check clean.
  Then merged `lab-review-overlay` (2026-12-07): Kernel review's window choice "regions 1–3
  superimposed" (baseline, treatment 1, treatment 2 per row, one extraction), and a blocking
  busy overlay (`BusyOverlay.svelte`) over every slow step on that page and in clean + fit.
- **The lab recording contract is version 3** ([docs/lab-recording-contract.md](docs/lab-recording-contract.md)):
  blanked windows arrive as NaN, and kernel recovery leaves them out of the fit (masked recovery).
  The free-vector under a mask has three modes (`finite` default, `hide`, `fft-flagged`), and
  Tony kept all three (2026-12-06).
- **Darkroom cleaned (2026-12-18, Tony: "so no one gets confused").** Every kernel output made
  before 2026-12-18, including each darkroom folder named in this section, was moved unchanged
  into `<Dropbox>/darkroom/colonel_kernel/_superseded_before_20261218/` (README says why). The
  only current kernel output is `kernel_reviewed_for_jsmlspike_20261218/`. interface2's two
  `_timing_20261218_test` data folders were deleted.
- **Kernels, APV+CNQX then gabazine cohort, on export-r4 (PROVISIONAL, 2026-12-07):** ROI-1
  kernels per treatment region and per jsMLspike 5-min window, both masked estimators, both
  zeroing rules. Folder and README:
  `<Dropbox>/darkroom/colonel_kernel/kernel_r4_by_treatment_20261207/`. Shared with the jsMLspike
  lane. Everything before it (the 12-01/12-02 kernels, null and grid) was built on stale inputs
  and is history.
- **r5 landed and was run (2026-12-07):** `<Dropbox>/data/rawF_kernel_test/export-r5_20261207/`;
  kernels in `<Dropbox>/darkroom/colonel_kernel/kernel_r5_by_treatment_20261207/` (supersedes r4;
  sent to the jsMLspike lane). Only slice 431 changed (one window now blank); the other 13 are
  identical to r4 in every number. Whether r5 is the last version has not been said.
- **ROI size: L 0.5 for this manuscript draft** (Tony, 2026-12-18). The L 0.7 re-export
  (`export-r5-l70_20261211_v2`) is reserved for later analysis; both are from reviewed data, only
  the ROI size differs. The L 0.5 vs L 0.7 kernel comparison is in darkroom
  `kernel_r5_l05_vs_l70_20261214/`.
- **senk/TTX final export (2026-12-15, L 0.5, approved as final):**
  `<Dropbox>/data/rawF_kernel_test/senk-ttx_final_20261215/`, only slices with APs; kernels, null
  and report pages in darkroom `kernel_senk-ttx_final_20261215/`.
- **Merged `lab-studies` (2026-12-18):** the lab viewer takes several folders in `CK_LAB_RAW_DIR`
  (`;`-separated) and picks by study (senktide, TTX, APV+CNQX → gabazine, from each file's second
  region). Kernel review keys are baseline, treat1, and treat2 only when it is gabazine (Tony,
  2026-12-18); recordings with no AP in those keys are named, not listed.
- **Solution delay (2026-12-18).** interface2's lab files had shipped the db4 solution periods
  only, so every treatment window included the wash-in (Tony ruled it an export failure).
  Re-sent with a `regimes` field beside the unchanged periods:
  `senk-ttx_final_20261215_timing_20261218/` (regime `pairs20`) and
  `export-r5_20261207_timing_20261218/` (L 0.5, regime `20min`, which is DI+male's pairs20).
  Treatment windows start at period + 120 s; baseline is its last 20 min. Merged `lab-regimes`:
  the lab pages review keyed files on those windows (Tony: "kernel needs only pairs20") and say
  in red when a file has none. **Superseded, do not review from:** `senk-ttx_final_20261215/`,
  `export-r5_20261207/`.
- **Verdicts.** The new folders' logs start clean of treat1/treat2 decisions (Tony: "clear all
  human decisions on treat1 and treat2"). 9 senk/TTX baseline verdicts were carried over, marked
  as such, only where the pairs20 baseline window equals the baseline period (same frames, same
  data). The 12-18 morning log stays in `senk-ttx_final_20261215/` as the record.
- **Kernel review finished (Tony, 2026-12-18)** on both folders. Every reviewed window kernel,
  with its verdict, exported for jsMLspike's settings check (`export_mlspike.mjs`, Stage 1 input
  shape): darkroom `kernel_reviewed_for_jsmlspike_20261218/`. Rebuilt in place after interface2
  re-sent `_151` without ROI 3.
- **Unitary-event test (2026-12-20)**, asked for by the jsMLspike lane: darkroom
  `unitary_event_test_20261220/` (README inside).
- **Kernel figure, LAYOUT DRAFT (2026-12-21/22):** darkroom `kernel_figure_layout_20261221/`.
  Current is the `_v2` files (A: 2x2 baselines by group; B: a row per group x 7 windows, one
  colour per group, "n = a of N" per panel); v1 moved to `_superseded_v1/`. Not murderboarded.

## ▶ Next action

Kernel review is done. Next is jsMLspike's settings check against the exported kernels (their
lane). To look at a kernel again, start the viewer with the two re-sent folders only and the
pinned jsMLspike checkout (without it a Vite error overlay covers the page):

```powershell
$env:CK_LAB_RAW_DIR = "<Dropbox>\data\rawF_kernel_test\export-r5_20261207_timing_20261218;<Dropbox>\data\rawF_kernel_test\senk-ttx_final_20261215_timing_20261218"
$env:CK_JSMLSPIKE_DIR = "C:\Users\defazio\Developer\jsMLspike-worktrees\pin-42c01ac"
npm run lab-dev
```

## Open items

**Kernel work, Tony's call:**
- **Kernel figure:** detrend line fitted to the pre-AP stretch only (−5 to −0.5 s, current) or
  to both ends; then settle the layout and run `/murderboard` on it before it counts as done.
- **Which masked estimator counts.** The r4 run shows `finite` piling up at the +5 s edge on
  heavy-firing masked windows, where `fft-flagged` does not (detail in the run's README). The
  page default is `finite`.
- **No null yet** for an amplitude ratio or shape difference between windows; the pre-AP null
  has not been run on the r5 kernels (it has on senk/TTX baseline).
- **Every darkroom kernel run and report PDF before 2026-12-18** (r4, r5, L 0.5 vs L 0.7,
  senk/TTX final) was made on the bare periods, so its treatment kernels include the wash-in.
  Fixed in `report-regimes` (merged 2026-12-18): `kernel_extract.mjs` recovers on the reviewed
  windows by default and refuses a file without them; `pre_ap_null.mjs` tests the baseline window
  the kernels were made on. Those older outputs are not redrawn (now in darkroom
  `_superseded_before_20261218/`); regenerate before using any.
- **senk/TTX report pages carry a placeholder groups label**; rename when the groups are given.
- **Spike-file agreement obligations, not started** (cerebro `docs/spike-file.md`): refuse a
  klab whose spike sha256 is not current; record spike cell/revision/sha256, db4 and tables
  revisions and the interface2 commit in every output. The r4 klabs already carry
  `spikes.source` and `provenance`; the page does not yet check them.
- **db4 sha256 (+ mtime) and the tables revision in the klab?** Asked by jsMLspike via interface2
  (2026-12-07). A contract change; interface2 waits for agreed field names.
- **Contract v3 reader questions still open:** F0 for the page's own extraction variants over
  NaN gaps; whether `onset-only` frames are masked (today: yes); `spikes.gaps` handling.

**App, from 2026-12-22 (offered, not started):**
- **`lambda-explainer` is not merged** (the primary checkout's branch: Tab 0 explains λ). It will
  conflict with `main` in `src/lib/Help.svelte`, where #32 moved "Bring your own recording" to
  Tab 4 and repointed Tab 0's links to it.
- **The dev server shows a Vite error overlay** unless `CK_JSMLSPIKE_DIR` is set: `App.svelte`
  imports the review page whenever `import.meta.env.DEV`, contradicting the comment in
  `vite.config.js`. `vite preview` of a build avoids it.
- With peak 1 as the default, Tab 1's noise is invisible at its current level.
- Tab 0 has no card for Tab 4; Stamp the kernel's spike row is cramped; the wider ranges reach
  unphysiological kernels with no warning.

**Held (Tony, 2026-12-07: "hold for now").** The app items listed in the archive under
"▶ Next action" and "Open items": scored rounds that can be rewritten after scoring, the plot
bands collapsing below 900 px, a challenge toggle reloading Tab 2, the `#tab2` deep link, the
Method 2 fit failures, and the rest. Do not start them without Tony.

**Housekeeping:**
- Every worktree was removed 2026-12-18 (Tony: "clean up the worktrees"), and the local branches
  merged into `main` were deleted. Left: the unmerged local branch `lab-review-progress` (an
  earlier draft of work now on `main`, also on origin) and every remote branch. End of 2026-12-18:
  `lab-regimes` and `report-regimes` merged, their worktree removed and branches deleted; no
  worktree left, viewer stopped. interface2's `_test` export folders deleted (Tony, 2026-12-18).
  Still present, not asked about: `rawF_kernel_test/_provisional/` (the 12-14 senk/TTX
  provisional exports).
- **Untracked `shots/` in the repo root** (2026-12-16: `review-senk.png`, `review-ttx.png`,
  screenshots of the review pages). They show unpublished data: never commit them. Move to the
  darkroom or delete, Tony's call.

## Conventions that bite

- **Canon → `main`.** FOUNDATIONS, ADRs, the ADR index, and this file live on `main` only.
  Code goes to a short-lived feature branch, merged back `--no-ff`.
- **ADR numbers collide across parallel branches.** Check `git ls-remote` branches for the
  next free number before taking one.
- **Deploy only via `npm run deploy`**, from a full clone on `main`.
- **Repo hygiene:** `git ls-files data/ darkroom/` must be empty before any push.
- **Lab pages are dev-only**, and `npm run lab-check` must pass after any change to them.
- **Never write a literal `style="…"` in a component** (the CSP blocks it in production only).
