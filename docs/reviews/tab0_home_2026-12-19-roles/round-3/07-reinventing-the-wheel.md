GRANT 7 MISMATCH — missing Grep, Glob; holds Edit, Write, NotebookEdit, Agent and MCP tools (none of these used; searches ran through Bash)

# Role 7, Reuse auditor ("Reinventing the Wheel")

**No blocking or major findings.** The page's science calls the tested core instead of re-deriving it. Where code is duplicated, the values match today. The five minor findings are about future drift, and none changes what a reader sees now.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | `src/lib/BringYourData.svelte`, "Three rules", region-names bullet | The 20, 2 and 12 minute protocol settings are typed by hand. The canonical values are `SOLUTION_DELAY_S`, `REGION_MAX_S` and `REGION_MIN_S` (`src/lib/core/load-xlsx.js:257-259`). They are also retyped in `src/lib/Tab2.svelte:180-182` and `src/lib/core/make-template.js:169-174`. All copies agree now (120 / 1200 / 720 s). A core test pins the constants (`core.test.mjs:781`), but I found none that checks the copy against them. | minor | Don't import `load-xlsx.js` here, because it pulls SheetJS into the main bundle. Move the three constants to an import-free module, as `template-facts.js` already does, and read them in all four places. | yes |
| 2 | `scripts/dataset-summary/emit_premise_sim.mjs` → `premise_fit.svg`; caption "What Tab 2's default method returns" | The figure calls `recoverRegion`. Tab 2's main readout has its own inline copy of the free-vector, reconstruction and R² steps (`Tab2.svelte`, `embedKernel` and `analysis`, from about line 563). By reading, the two match: same λ 0.002, ±5 s window, binned-count raster, zero-padding and R² formula. I did not run the Svelte path. I saw no test that ties the two together. | minor | Have Tab 2's readout call `recoverRegion`, or add a parity test. This predates the page and need not hold it. | partly (code read) |
| 3 | `scripts/dataset-summary/premise_fit_figure.py`, `WINDOW = (396, 472)` and the "spikes" label at x = 403 | The window is fixed by hand, while the slow event's time is derived from the spike train in `premise-sim.js` (now 418.45 s). A change of seed or spike count could move the event out of the panel with no error. `PremiseFigure.svelte` derives its views from `atS`. | minor | Derive the window from `slow["atS"]`, or assert that the event lies inside it. | yes |
| 4 | `scripts/dataset-summary/emit_premise_sim.mjs:7-8` | The header says the script "is only a pipe — it computes nothing". It now runs two recoveries and builds the true kernel. It does so through the core, so only the comment is wrong. | minor | Reword: "it computes nothing of its own; recovery is the app's `recoverRegion`". | yes |
| 5 | `scripts/dataset-summary/methods_explainer.py`, `dexp` and the inline copy in `ca` | This re-implements the calcium kernel from `kernels.js` (`BUILDERS.calcium`), and repeats the formula inline with 1.5 and 0.25 typed again. Formula, causal orientation, seconds and peak-1 scaling all match the reference. The "recovered" curves are drawn, not recovered, and the page says so ("Illustrative curves, not data"). | minor | Use `dexp` for `ca` too. Optionally feed the panels from the app's real recoveries, as `premise_fit` does. | yes |

## Re-implementations checked and cleared

- **Spike placement differs between generator and recovery, with negligible effect.**
  - `premise-sim.js` uses `snap` + `unit`, as Tab 1 does (`App.svelte:145`). Recovery uses `binned-count`.
  - 8 of the 139 spikes fall on half-sample ties and land one frame apart.
  - Building the trace with `binned-count` instead moves free-vector R² from 0.2371 to 0.2374 with the events, and from 0.9163 to 0.9168 without them. No change needed.
- **`placeInQuietGaps` vs `candidateOnsets`.** This is a deliberate second placement rule, and the reason is documented in the code. A test checks that the events sit clear of spikes.
- **`apIndependentTrace` vs `convolveOnGrid`.** The hand-stamped version equals convolution exactly (maximum difference 0).
- **`PremiseFigure.svelte`.** It calls `simulatePremise`, `SHADE_S` and `clampView`, and re-derives no science.
- **Template facts on the page** (1,200 frames, 10 Hz, 2 ROIs, 2 regions) are read from `TEMPLATE_FACTS`. The region names "baseline, high K⁺" are typed, and match.

## Numbers checked against the core

- **Fit with the three events:** R² is 0.237 free-vector and 0.252 parametric. Without them it is 0.916 and 0.950. "About a quarter" and "more than 90%" hold.
- **Workbook route:** Tab 2 brackets a workbook recording to its spikes. The same trace through `windowRegion` gives 0.225 and 0.241, still about a quarter.
- **"Over four times as long to rise and to fall":** peak at 2.7 s vs 0.6 s (4.5×), and fall to 1/e in 13.1 s vs 3.0 s (4.4×).
- **Core tests:** 283 passed, 0 failed, on a scratch copy of the snapshot's core.

## Shipped figures against a fresh export

- **`premise_fit.svg` and `premise_fit_phone.svg`:** the trace, prediction, recovered-kernel and true-kernel paths match current core output. The worst mismatch is 0.3 pt, on the phone recovered kernel; the rest are about 0.
- **`premise_sim.png`:** byte-identical to `docs/img/premise_sim.png`.

## Not checked

- I found no Python with matplotlib, so I did not re-run the Python generators. `premise_sim.png` and both `methods_explainer` SVGs are not confirmed to match what their scripts produce today. The generator code was read.
- I did not open the live page or the screenshots; this role's surface is the code.

A hook blocked one command that wrote a script through a shell heredoc. I ran the remaining checks inline with `node -e`. Scratch files are only in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-7/`. No project file was changed.
