GRANT 6 MISMATCH — missing Grep, Glob (searched with shell grep instead); holds Edit, Write, NotebookEdit (deferred), Agent and MCP tools (forbidden; none used)

# Role 6, "RTFM": methods review of Tab 0 (snapshot r3)

**Result: 0 blocking, 0 major, 3 minor.** The page describes the method correctly. Its headline numbers reproduce at the shipped settings, both in the core code and in the live Tab 2. All three findings are places where a reader following the page meets something in the tool that the page did not prepare them for.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | "Your first run", step 5: "watch **recording reconstruction R²**, how much of the trace the kernel explains, collapse" | **R² goes below zero here, and the gloss cannot account for that.** I ran steps 1, 4 and 5 live on five random spike draws. R² started at 0.89–0.92. At slider 0.25 it was −0.26 to 0.15, at 0.5 it was −0.76 to −0.15, and at 1.0 it was −1.29 to −0.33. "How much of the trace is explained" cannot be negative, so a trainee may think the tool broke. Cause: Tab 2 scores the kernel cut to ±5 s, with no offset term, as 1 − SSres/SStot. That score has no floor at 0. | minor | Add one clause: "…collapse, often below zero, which means the prediction fits worse than a flat line at the trace's average." | yes: live run; `region-recovery.js` CHECK 2 |
| 2 | "What it does" ("whether a simple average of the calcium around spikes agrees with it") and the STA panel of the explainer figure | **At Tab 2's default, the STA covers only ±1 s around the spike, so it checks the rise and peak, not the decay.** The explainer draws the STA across the full −2 to 5 s axis, so a reader expects the fade to be compared too. On the premise trace, the default STA stops at 87% of its peak. At ±3 s, the slider's maximum, it is still at 40%. | minor | Page: "…agrees with it around the peak", or note that the STA window is adjustable. Alternatively, end the STA curve in the figure where the tool's does. | yes: `Tab2.svelte` line 78 (`staWinS = $state(1)`); live screenshot; STA run at 1, 2 and 3 s |
| 3 | Companion documents, not the page: `FOUNDATIONS.md` line 863 and ADR-0005 give `STAwin = 2 s`; `region-recovery.js` also defaults to 2 s | **The documented STA window is 2 s but the Tab 2 default is 1 s.** The code comment dates the change to 2026-07-03. Methods gives the overlap rule as `block = 0.5·window` but never states the default window. A reader reproducing an STA from the linked Methods page cannot tell that the rejection radius is 0.5 s by default. | minor | State the Tab 2 default (±1 s, adjustable 0.25–3 s) in Methods §7, and reconcile FOUNDATIONS. | yes |

**Observation, no page change needed.** For the Shaped method, R² includes the fitted drift term as well as the kernel, so "how much of the trace the kernel explains" is slightly generous there. The page's numbers use the default free-vector method, where the phrase is right. Tab 2 already labels the Shaped score as "kernel + drift basis".

## What I checked and found correct

**Premise numbers.** I ran the snapshot's own `core/` at default settings (λ = 0.002, ±5 s).

| Trace | Free-vector R² | Parametric R² | Shaped R² |
|---|---|---|---|
| With the three events | 0.237 | 0.252 | 0.260 |
| Without them | 0.916 | 0.950 | 0.921 |
| Without the slow event only | 0.756 | 0.800 | 0.775 |

- "About a quarter", "more than 90%" and "most of the difference is the slow event" hold for all three methods, not only the default.
- I also exported the premise trace as a CSV and loaded it through the live Tab 2. It gave R² 0.2376, so the claim holds for the shipped tool as well as the figure script.
- **"Believable kernel":** the true kernel peaks at 0.60 s with height 0.019. Free-vector recovery from the core gives 0.50 s and 0.021; the live Tab 2 gives 0.70 s and 0.020. The top is flat and noisy, so that spread is expected. Peak lag stays within 0.50–0.70 s across the λ sweep.
- **"What Tab 2's default method returns":** Tab 2 opens on free-vector, and the figure's data script calls the same recovery code at default settings.
- **"Noise alone can cause one":** with no events and 10× the noise, free-vector R² falls to 0.13.

**Event shapes.**
- The slow event peaks at 2.71 s against 0.60 s (4.5×) and decays at 12 s against 2.7 s (4.4×). "Over four times as long to rise and to fall" is right.
- The brief events are Gaussian, so "symmetric" is exact.
- The slow event is the tallest thing in the trace (0.26 against a spike-driven maximum of 0.094).

**Method descriptions against the code.**
- Convolution as one kernel added per spike: correct.
- Free-vector assumes no shape: correct (regularized least squares with a Laplacian smoothness penalty).
- Parametric fits a few numbers: correct (three: rise, decay, amplitude).
- Shaped adds smoothness and baseline penalties that can bias the shape: correct.
- The STA uses isolated spikes and degrades when they crowd: correct. On the premise trace it accepts 5 of 139 spikes.
- "All four start from the same recording, so they can be wrong together": correct, and an important caveat to keep.
- The four checks named on the page match the four Tab 2 reports.

**Template.** Both downloads load straight into Tab 2 and a kernel appears. The CSV gives R² 0.96. The workbook shows both regions' kernels at once; its four checks appear only after double-clicking a region, and Tab 2 says so on screen.

**Method sources read.**
- MathWorks `deconvreg` page (read through WebFetch; curl got a 403). It confirms the default Laplacian operator and the PSF as second input, consistent with Methods §5.
- OASIS paper (Friedrich et al. 2017, PLOS Comput. Biol.), abstract, introduction and model passages only. It confirms the generative model of spikes convolved with a response, plus noise and an offset.
- Crossref titles and journals for MLspike, OASIS and CASCADE match Methods §14. I did not read the MLspike or CASCADE papers, because the page makes no claim that rests on them.

**Not checked.** I did not compare `sta.js` with the original lab MATLAB script. I relied on the port's comments and ADR-0005. I did not run step 3 of the first run (the Measurement noise slider).

No project file was modified. Scratch scripts and captures are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-6/`.

unreached: 0
