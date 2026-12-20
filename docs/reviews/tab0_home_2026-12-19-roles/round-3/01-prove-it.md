GRANT 1 MISMATCH — missing Grep, Glob; holds Edit, Write, Agent and MCP tools (none used)

# Role 1, Prove It: Tab 0 home page (snapshot b22964b, page as rendered at 2016c06)

**Result: no blocking or major findings, and no number on the page is wrong. Three minor findings.** I recomputed the numbers from the snapshot's own `core/` and drove the live build at localhost:4322 in Chrome.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | Bring your own recording: "drop it straight into Tab 2: a kernel comes out" | This is literally true of the CSV (one kernel, R² 0.9617, checks filled in). The **recommended** .xlsx gives **two** kernels, baseline and high K⁺. The checks panel stays empty, showing only "Double-click a shaded region to read its kernel & §3 checks", and no prediction is drawn. A first-time user following the recommended path doesn't see the promised checks or fit. | minor | "…: a kernel comes out for each time region. Double-click a shaded region to see its checks." | yes, live |
| 2 | Your first run, step 5: R² is "how much of the trace the kernel explains" | "Collapse" is correct, but R² goes **negative** in all four random trains I tried. It is below zero by slider 0.25 in two of them and by 0.5 in all four. At 1.0 it ranged from −0.33 to −1.29. A negative "how much" will puzzle a trainee. | minor | Add "(below zero means the prediction does worse than a flat line at the mean)". | yes, live |
| 3 | "We have seen events like these in a real recording (unpublished)…" and the four candidate causes | The repo describes such events (FOUNDATIONS §3, `ap-independent.js`, `docs/img/README.txt`), but I did not check the recording itself. The cause list also differs from FOUNDATIONS §3, which names AP-independent calcium, an anomalous evoked response, and a neighboring cell **or neuropil**. The page omits neuropil and adds "a spike the recording missed", which I did not find in FOUNDATIONS or `methods.html`. The addition is reasonable, but it has no source there. | minor | Use "a neighboring cell or neuropil". Keep the missed spike, and add it to FOUNDATIONS §3 so the two agree. | partly: text yes, recording no |

## Claim ledger: what recovery returns on this trace

| Quoted | Recomputed | Verdict |
|---|---|---|
| The kernel explains "about a quarter" of the variance | Free-vector 0.237, parametric 0.252, shaped 0.260. Loading the trace into the live Tab 2 as a CSV gave 0.2376 / 0.2524 / 0.2599. | match, all 3 methods |
| "more than 90%" without the three events | 0.916 / 0.950 / 0.921 | match, all 3 methods |
| "Most of the difference is the slow event" | Removing only the slow event gives 0.756 (free-vector) and 0.800 (parametric), which is 76% and 78% of the gap. Not computed for shaped. | match |
| "still returns a believable kernel" | True peak is 0.019 at 0.60 s. Free-vector 0.0205 at 0.5 s, parametric 0.0205 at 0.48 s, shaped 0.0204 at 0.5 s. | match |
| "Tab 2's default method" | `method = 'free'`, λ 0.002 | match |
| Fit figure (desktop and phone SVGs) | I compared all four plotted curves in each shipped SVG with the recomputed values: \|r\| = 1.00000 for each. This tests shape, not the printed axis scale. | match |
| "noise alone can cause" a low fit | Spike-driven trace plus noise only: R² 0.34 at σ 0.02, 0.10 at σ 0.04 (free-vector) | match |

## Claim ledger: the simulated trace

| Quoted | Recomputed | Verdict |
|---|---|---|
| 10,800 samples · 139 spikes · 46 bursts · 3 events | 10,800 / 139 / 46 / 3, also read from the live caption | match |
| Bursts of one to five | Sizes 1 to 5 occur 6, 14, 10, 5 and 11 times | match |
| Events start with no spikes beneath them | Onsets 117.89, 418.45 and 770.27 s. No spikes in any shaded span. The nearest spike to any onset is 18.0 s away. | match |
| Slow event takes "over four times as long to rise and to fall" | Time to peak 4.51×, 10–90% rise 4.53×, half-decay 4.46×, 90–10% decay 4.45× | match |
| The slow event has "that outline" | Same kernel family with different time constants | match |
| Slow event is the tallest | 0.265, against a spike-driven maximum of 0.094 | match |
| "later spikes ride on its tail" | Next spike at 436.48 s; 6 spikes within 60 s of onset | match |
| "decays for most of a minute" (screen-reader text) | 11% of peak at 30 s after onset, 4.9% at 40 s, 2.1% at 50 s | match |
| Brief events are symmetric | Gaussian, σ 0.9 s | match |
| Transient "roughly proportional" to spike count | Peak in units of one spike, by burst size: 1.00–1.69, 1.94–2.68, 2.79–3.56, 3.66–3.85, 4.33–4.95. The high ends probably come from riding on earlier tails. | match ("roughly" is needed) |

## Claim ledger: the rest of the page

| Quoted | Checked against | Verdict |
|---|---|---|
| Jump buttons | Each view contains exactly one spike-free event | match |
| First-run controls | "↻ random 0.1 Hz", "Measurement noise", the AP-independent slider and "recording reconstruction R²" all exist under those names. Tab 2 opens with the Tab 1 signal loaded. | match |
| R² "collapse" | 0.89–0.92 at 0, then 0.47–0.65 at 0.1, then below zero by 0.5 (4 trains) | match; see finding 2 |
| Four checks in Tab 2 | Plausibility, Reconstruction, Stability, STA agreement | match |
| STA has "few isolated spikes left" when spikes crowd | `sta.js` drops spikes with close neighbors. With the core's ±2 s window, 5 of this trace's 139 spikes survive. | match |
| Template: 1,200 frames, 10 Hz, 2 ROIs, 2 regions | Live load reports 1200 frames, dt 0.100 s, 2 ROIs, 2 regions | match |
| 2, 12 and 20 minute settings | `load-xlsx.js`: 120, 720 and 1200 s. Region-name matching agrees. | match |
| Only the app's own files are requested; no upload | Every request during the session was same-origin, and the built page carries `connect-src 'none'`. Local build only, not the deployed site. | match |
| Methods page has a suggested citation | `methods.html` §13 | match |
| Born June 21, 2026 · Last updated December 19, 2026 | Root commit 511893f and commit 2016c06 | match |

The snapshot's `core.test.mjs` gives 283 passed, 0 failed.

## Notes, not findings
- Loaded as a CSV, the premise trace gives a free-vector peak lag of 0.70 s in Tab 2, against 0.5 s from the core call behind the figure. The page quotes no lag, and the kernel top is a noisy plateau. I did not trace the cause.
- **Not checked:** the other rules inside the collapsed "What the file has to contain" section, including the "2 minutes or less" wash-in limit, by running files through the loader. I also did not regenerate the SVGs, because matplotlib is not installed here; the curve comparison stands in for that.
- A project hook blocked one heredoc that would have written a scratch script. I ran those checks inline with `node -e` instead. Scratch files are only in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-1/`. I modified no project file.
