# NEXT_SESSION

**Working state as of 2026-12-07 (Ann Arbor time).** Read [`FOUNDATIONS.md`](FOUNDATIONS.md)
first (canonical), then this.

> **Rule for this file:** one dated state block, one next action, and a list of genuinely open
> items. When it stops matching `git log`, fix it or archive it. Superseded history lives in
> [`docs/archive/`](docs/archive/), newest
> [`NEXT_SESSION-history-2026-12-07.md`](docs/archive/NEXT_SESSION-history-2026-12-07.md)
> (state of 2026-08-10 plus the lab-page notes of November) — background, **not** current state.
> Results from unpublished recordings never go in this file: it is in a public repo. Point to the
> darkroom folder instead.

## Where things stand

- **The public app** is unchanged since the last deploy (`6290364`, 2026-10-19; see
  [DEPLOYED.md](DEPLOYED.md)). Everything merged since is dev-server-only, and `npm run lab-check`
  proves none of it reaches `dist/`.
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

## ▶ Next action

Tony's decisions below. Before reviewing on the lab viewer, point `CK_LAB_RAW_DIR` at the
export-r5 folder (it was started on r4).

## Open items

**Kernel work, Tony's call:**
- **Which masked estimator counts.** The r4 run shows `finite` piling up at the +5 s edge on
  heavy-firing masked windows, where `fft-flagged` does not (detail in the run's README). The
  page default is `finite`.
- **No null yet** for an amplitude ratio or shape difference between windows; the pre-AP null
  has not been run on the r4 kernels.
- **Verdicts are the 12-01 ones** (baseline only, stale inputs, and stale by spike revision for
  one cell). Re-review on the page after r5?
- **Spike-file agreement obligations, not started** (cerebro `docs/spike-file.md`): refuse a
  klab whose spike sha256 is not current; record spike cell/revision/sha256, db4 and tables
  revisions and the interface2 commit in every output. The r4 klabs already carry
  `spikes.source` and `provenance`; the page does not yet check them.
- **db4 sha256 (+ mtime) and the tables revision in the klab?** Asked by jsMLspike via interface2
  (2026-12-07). A contract change; interface2 waits for agreed field names.
- **Contract v3 reader questions still open:** F0 for the page's own extraction variants over
  NaN gaps; whether `onset-only` frames are masked (today: yes); `spikes.gaps` handling.
- Offered, not asked: a klab for slice 186 (TTX); the senktide/TTX cohort is separate and
  follows when its spike detection is finished.

**Held (Tony, 2026-12-07: "hold for now").** The app items listed in the archive under
"▶ Next action" and "Open items": scored rounds that can be rewritten after scoring, the plot
bands collapsing below 900 px, a challenge toggle reloading Tab 2, the `#tab2` deep link, the
Method 2 fit failures, and the rest. Do not start them without Tony.

**Housekeeping:**
- Worktree `lab-review-progress` holds uncommitted edits that are an earlier draft of work now
  on `main` (checked line by line 2026-12-07). Safe to discard; not discarded without Tony.
- Worktrees `lab-exclusions`, `review-labels-pin`, `adr-local-facts` are merged and can be removed.

## Conventions that bite

- **Canon → `main`.** FOUNDATIONS, ADRs, the ADR index, and this file live on `main` only.
  Code goes to a short-lived feature branch, merged back `--no-ff`.
- **ADR numbers collide across parallel branches.** Check `git ls-remote` branches for the
  next free number before taking one.
- **Deploy only via `npm run deploy`**, from a full clone on `main`.
- **Repo hygiene:** `git ls-files data/ darkroom/` must be empty before any push.
- **Lab pages are dev-only**, and `npm run lab-check` must pass after any change to them.
- **Never write a literal `style="…"` in a component** (the CSP blocks it in production only).
