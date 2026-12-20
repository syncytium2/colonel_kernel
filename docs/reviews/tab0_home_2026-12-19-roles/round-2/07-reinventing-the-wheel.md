GRANT 7 MISMATCH — missing Grep, Glob (used grep/find through Bash); holds Edit, Write, Agent, MCP tools, plus deferred NotebookEdit. None of those were used. Scratch files are only in the role-7 folder. No project file was modified.

# Role 7, Reinventing the Wheel: findings

**Verdict:** no blocking findings. The simulation and its static image reuse the tested core. One sentence on the page contradicts what the production STA does (finding 1, major). The other five are minor.

| # | Location | Issue | Severity | Suggested fix | Verified? |
|---|---|---|---|---|---|
| 1 | `src/lib/Help.svelte:127` ("All four use the same spikes and the same trace"); also the STA card in `scripts/dataset-summary/methods_explainer.py` and both SVGs ("snip the calcium around every spike (pale), average") | **This does not match the production STA.** `src/lib/core/sta.js` drops any spike with a neighbor within 0.5 × window (1 s by default), and always skips the first and last events. Its header says the STA and deconvolution "use a different effective spike set". `public/methods.html:353-355` says the same, so the page contradicts the reference it links to. On the page's own simulated trace, `recoverRegion` at its defaults **accepts 5 of 139 spikes** (132 blocked). The STA peaks at 0.9 s, against 0.5 s for the free-vector. A reader comparing the four in Tab 2 would be misled about why the STA differs. | **major** | Page: "All four start from the same recording, so they can be wrong together; the STA also drops spikes that have a close neighbor. Also check how much of the trace the kernel explains." Figure card: "snip the calcium around each well-separated spike (pale), average." Then regenerate both SVGs. | yes: `sta.js`, `methods.html`, and a run |
| 2 | `methods_explainer.py`, `d_sta` and the other card curves | The illustrative curves re-implement the methods instead of calling them. The double exponential matches the core's calcium formula (peak normalized). The STA "blur" is a symmetric 0.5 s boxcar smoothing of the true kernel. The real STA's distortion comes from neighboring transients and per-event baseline subtraction. The caption does say "Illustrative curves, not data", so this is not false. | minor | Either leave it as is, or have a small node script emit the four curves from `recoverRegion` and `recoverKernelShaped`, as `emit_premise_sim.mjs` already does for the other figure. | yes (code read; I did not plot a core-generated version) |
| 3 | `premise-sim.js`, `placeInQuietGaps` vs `ap-independent.js`, `candidateOnsets` | Two routines do the same job: finding spike-free onsets. They are **not equivalent**. The premise version uses gaps between spikes only, with 10.8 s and 10 s margins. The core version includes the head and tail of the recording, with 3 s and 5 s margins, and ranks by clearance. Swapping it in would move events: its top choices are in the empty tail, at 1034–1074 s. | minor | Do not swap. Add a comment in `placeInQuietGaps` naming `candidateOnsets` and why it differs (events must sit between bursts, not in the empty tail). | yes: ran both |
| 4 | `PremiseFigure.svelte:69-70` and `premise_figure.py:40-42` | The shading window (−3 s, +9 s) is typed separately in each file. The Python comment cites "PremiseFigure.svelte SHADE_S", **which does not exist**. The values agree today. | minor | Export `SHADE_S` from `premise-sim.js`, use it in the component, and pass it through the emitted JSON. | yes |
| 5 | `BringYourData.svelte`, template paragraph | The frame, rate, ROI and region counts come from `TEMPLATE_FACTS`, but "baseline and high K⁺" is retyped. `template-facts.js` says such facts must never be retyped. The names currently agree. | minor | Render `TEMPLATE_FACTS.regions`, or accept the typographic "K⁺" and say so in a comment. | yes |
| 6 | `premise-sim.js`, header comment | It says the AP-independent events "also decay more slowly than the AP-linked events". That is true only of the slow one. The two brief events are Gaussians with σ 0.9 s. Not visible to the page's reader. | minor | "One of them decays far more slowly; the other two are brief and symmetric." | yes: `AP_INDEPENDENT_SHAPES` |

## Checked and clean

- **Simulation reuse.** `premise-sim.js` calls the core's `makeGrid`, `rasterize`, `buildKernel`, `convolveOnGrid`, `addAWGN`, `mulberry32` and `apIndependentTrace`. Event shapes are imported, not copied.
- **Rasterization differs from recovery, harmlessly.** The simulation uses `unit` and recovery uses `binned-count`. On this train there are no collisions and no dropped spikes. Eight of 139 spikes land one 0.1 s frame apart, because they sit on a bin midpoint. The quoted percentages already include this.
- **"About a quarter" and "more than 90%".** These hold through the production recovery path for all three methods, although the project test covers only the first two:

| Method | R² with the three events | R² without them |
|---|---|---|
| Free-vector | 0.237 | 0.916 |
| Parametric | 0.252 | 0.950 |
| Shaped (R² includes its drift term) | 0.260 | 0.921 |

- **Core tests.** 282 passed, 0 failed, on a scratch copy of the snapshot's core.
- **Shipped images are current.** I regenerated them with matplotlib 3.11.2. `premise_sim.png` (both the app and `docs/img` copies), `methods_explainer.svg` and `methods_explainer_phone.svg` are **byte-identical** to the generator output.
- **`emit_premise_sim.mjs`** computes nothing beyond rounding. `premise_figure.py` only draws.
- **`PremiseFigure.svelte`** reuses `Plot` and the tested `clampView`. Its counts come from the simulation object.
- **`BringYourData.svelte`.** The collapsed spec agrees with `load-xlsx.js` on sheet-name matching, the `spikes` header, region-name rules, and the 2, 12 and 20 minute values. Downloads go through the shared `template-download.js`.
- **`Help.svelte`.** The "↻ random 0.1 Hz" label matches the Tab 1 button and `SPIKE_RATE_HZ` in `App.svelte`.

**Not checked:** I did not exercise the live page or download and reload the template file.
