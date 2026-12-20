GRANT 1 MISMATCH — missing Grep, Glob; holds Edit, Write, Agent (plus Skill, ToolSearch, MCP tools; NotebookEdit reachable via ToolSearch)

I used only Read and Bash. Scratch files went only under `mb-scratch/role-1/`. Nothing in the snapshot was modified.

# Role 1, Prove It: Tab 0 home page

**Result:** 0 blocking, 5 major, 7 minor. Every count in the figure and the template copy recomputes correctly. The failures are in "X does Y" statements. M1 is an app bug that the page's own instructions lead the reader into.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified? |
|---|---|---|---|---|---|
| M1 | "Bring your own recording" ("drop it straight into Tab 2: a kernel comes out, and you have seen the whole loop work"); also "If a real kernel exists, they roughly agree" | On the recommended .xlsx template, Tab 2's "all kernels + STA" plot draws the STA 1.0 s too late. The plotted STA peak is at about 1.3 s and the kernel peak at 0.30 s. The checks panel on the same screen reports both at 0.30 s (Δ lag 0.00). The first real file a reader loads therefore appears to show the methods disagreeing, which the page says "is itself the finding". **Cause:** in `src/lib/Tab2.svelte`, `regionOverlays` calls `recoverRegion(v, { col, lambda, stability: false })` without `staWin`. The core then uses its ±2 s default, but `staOntoKernel` aligns the result using the UI's `staWinS` = 1. `win` is also not passed, so by reading the code, changing the kernel window should misalign this plot too (not tested). | major | Fix the app: pass `win: winS, staWin: staWinS` (and the STA baseline) in that call, and add a test. The page sentence can then stand. | yes: reproduced in the live render and traced in code |
| M2 | Privacy box and the line under "Bring your own recording": "makes no network requests at all" (twice); "There is no server" | Literally false. Loading the page makes 5 requests. Clicking "Download the template workbook" then fetches 3 more files (`make-template-xlsx-*.js`, `make-template-*.js`, `xlsx-*.js`). All are same-origin and none carries user data. FOUNDATIONS §6 and `methods.html` claim only "same-origin requests". A reader who checks DevTools will see the claim fail. README.md line 123 ("no network requests once the page has loaded") is false for the same reason. | major | "Your recording is never sent anywhere. The page loads its own code from this site, contacts no third party, and has no server that receives data." Correct the README too. | yes: request log, shipped CSP, FOUNDATIONS §6 |
| M3 | Problem section: "that is the tell: whatever produced them, it was not an action potential", then "Real recordings do this" | True of the simulation by construction, but the page presents odd shape as proof and then carries it over to real data. **Conflicts with FOUNDATIONS §3** ("What the episode does not settle"). There, the real episode may be evoked by the last AP with anomalous gain and kinetics, may be AP-independent, or may come from a neighboring cell or neuropil. `ap-independent.js` carries the same disclaimer. | major | "In this simulation we know no action potential produced them. In a real recording, a mismatched shape tells you the kernel does not explain the event, not what caused it." | yes |
| M4 | Tab 2 card: "scores how much to trust it"; "What is this?": "it will also tell you honestly when there isn't one clean shape" | Tab 2 gives no trust score and no verdict. It shows four groups of numbers labeled "numbers; figures are the instrument" and "reported, not gated". FOUNDATIONS §3 leaves the judgment to the human. | major | "…and shows four checks to help you judge how far to trust it"; "it gives you the evidence to see when there isn't one clean shape". | yes: live Tab 2 text, FOUNDATIONS §3 |
| M5 | "The idea in one picture": "when they disagree, that disagreement is itself the finding" (the SVG footer repeats it: "Disagreement is the diagnostic") | Contradicts FOUNDATIONS §3 and the linked `methods.html`. Both say STA/deconvolution disagreement is **benign** at high spike rates and must be read alongside spike rate. `methods.html` adds that a late STA peak is "often expected behavior, not disagreement". | major | "…when they disagree, that is a clue worth chasing. One exception: the spike-triggered average is expected to drift when spikes crowd together." | yes |
| m1 | "Your first run", steps 1 and 3 | Tab 1 opens with 33 spikes already placed and Measurement noise already at 3.0×, where the app defines 1× as "cohort-typical". Raising it moves away from typical data, not toward "real data". Step 1's button replaces existing spikes (33 became 37 in my run). | minor | Step 3: "Move **Measurement noise** up and down; 1× is typical of real recordings." Step 1: "…to draw a fresh set of spikes." | yes: live Tab 1 |
| m2 | "Open the rendered figure ↗" (`premise_sim.png`), offered as the static equivalent | In its slow-event panel the shading runs about 416–452 s and covers 6 spikes (436.48–437.49 and 446.69 s). That contradicts the caption "The shaded events have no action potentials beneath them". The live figure shades only −3 to +9 s, and its source comment says this is to avoid exactly that misreading. | minor | In `scripts/dataset-summary/premise_figure.py` line 140, shade onset −3 to +9 s, then regenerate both PNG copies. | yes |
| m3 | "**no action potentials underneath them at all**" (body and text equivalent) | Overstated for the slow event. A 5-spike burst arrives at 436.48 s while that event is still at 0.079 dF/F₀, 30% of its peak. The next paragraph says so itself. | minor | "…begin with no action potentials underneath them". | yes |
| m4 | "the honest trick is to try them all at once" | Tab 2 displays one of free-vector / parametric / shaped at a time, plus STA. The code comment reads "one method at a time — no multi-trace overlay". | minor | "…to try several and compare". | yes |
| m5 | "The **four recovery methods**" (caption) | FOUNDATIONS §2 names three recovery methods, with STA as an independent validation partner. | minor | "Three recovery methods and an independent check (STA), side by side." | yes |
| m6 | "what actually turns up in one"; "mostly it holds"; "Real recordings do this" | The first describes a simulated trace as what "actually" turns up. "Mostly it holds" has no source that I found. "Real recordings" (plural) rests, in the sources I read, on one anatomized recording (`_80`, ROI 1), and the page gives no citation. | minor | "…and the kind of thing that can turn up in one". Drop or source "mostly it holds". Say "We have seen this in a real recording", or cite. | partly: the `_80` episode yes; prevalence no |
| m7 | "it will happily return a kernel — one distorted by events the spikes never caused" | True, but the effect depends on the method. I recovered this trace with and without the three events (table below). The free-vector decay shortens and the fit collapses; the peak and the parametric kernel barely move. | minor | Optional: "…a kernel that fits the trace badly and can be distorted by…". | yes |

**Recovery with and without the three events (m7)**

| Quantity | With events | Without events |
|---|---|---|
| Free-vector decay τ (true value 2.7 s) | 2.07 s | 2.79 s |
| Free-vector R² | 0.24 | 0.92 |
| Free-vector peak lag | 0.70 s | 0.70 s |
| Free-vector peak amplitude, vs baseline | 0.0189 | 0.0191 |
| Parametric decay τ | 3.20 s | 3.02 s |

## Claim ledger

| Quoted value | Source | Recomputed | Result |
|---|---|---|---|
| 10,800 samples | `premise-sim.js` | 10,800 at 10 Hz | match |
| 139 spikes in 46 bursts | same | 139 / 46; burst sizes sum to 139 | match |
| bursts of one to five | same | sizes 1–5: 6, 14, 10, 5, 11 bursts | match |
| 3 unexplained events; none with spikes in the shading | same | onsets 117.89, 418.45, 770.27 s; 0 spikes in each live band | match (static PNG: m2) |
| five-spike burst "about five times" one spike | same | mostly 4.3–4.7×; 5.6× and 6.3× where bursts overlap | match, as "about" |
| tallest is bigger than anything the spikes produced | same | 0.260 vs 0.1195 dF/F₀ | match |
| "tall, brief and symmetric, up and down at the same rate" | `ap-independent.js` | Gaussian, peak 0.14; 1.9 s up, 2.0 s down (10% level) | match |
| slow event "rises more slowly" | same | peak 2.7 s after onset vs about 0.6 s for the AP kernel | match |
| "most of a minute to fall" | same | 28.7 s to 10% of peak; 52.8 s to the noise σ | match, by the noise-floor measure |
| later burst riding on the tail | same | 5 spikes from 436.48 s | match |
| dF/F₀ axis fixed on zoom | `PremiseFigure.svelte` | y-range pinned to the whole recording | match |
| drag either band, double-click reset, jump button | live render | both bands zoom and reset; slow-event jump works | match |
| phone hint: pinch, swipe, double-tap | phone screenshot | hint text shown; gestures not exercised | unverified |
| Born June 21, 2026 | git root commit | 2026-06-21 | match |
| Last updated December 19, 2026 | commit 353c163 | 2026-12-19 | match |
| 1200 frames, 10 Hz, 2 ROIs, 2 regions | downloaded .xlsx | 1200 rows, dt 0.1 s, roi1/roi2, baseline / high K+ | match |
| CSV is single region | downloaded .csv in Tab 2 | loads as "whole recording" | match |
| template yields a kernel | `template-acceptance.mjs` (run from a scratch copy) and live Tab 2 | all checks pass; peak lag 0.30 s | match (display bug: M1) |
| template is built in the browser | request log | generated client-side after fetching code | match |
| no tracking, no third party | live requests, CSP, source search | one origin only; `connect-src 'none'`; no browser storage in the public app | match |
| Methods page: math and suggested citation | `methods.html` §13 | citation section present | match |
| "printable" | `methods.html` | no print-specific text found; not test-printed | unverified |
| "↻ random 0.1 Hz", "Measurement noise", Tab 1 signal flows to Tab 2 | live app | all present and working | match |
| Tab 3 "(In progress)" | live app, `Tab3.svelte` | the tab runs; no source found saying what is unfinished | unverified |
| "30 seconds" | none | not timed | unverified |
| collapsed file spec: 20 min / 2 min / 12 min rules, adjustable | `load-xlsx.js`, `Tab2.svelte` | 1200 s, 120 s, 720 s; all three adjustable | match |

**Design record:** the figure is simulated, so no experimental group membership applies. The relevant record for real data is FOUNDATIONS §3, which I checked; it produced M3 and M5.
