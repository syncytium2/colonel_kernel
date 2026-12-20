GRANT 6 MISMATCH — missing Grep, Glob (no dedicated tools; I used grep/find through Bash), and WebSearch/WebFetch were only deferred (loadable, never loaded); holds Edit, Write, Agent, Skill, NotebookEdit (deferred), MCP tools (claude-artifacts, Claude Docs, others). I used none of the forbidden tools and modified no file. My only scratch writes are under /private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch/role-6/: check.mjs, rec.mjs, a copy of the snapshot's src/lib/core/, and a node_modules symlink to the main repo's node_modules, because the snapshot has no fft.js.

**unreached: 0.** The page cites no external literature. I grounded the method in the project's own sources: public/methods.html §7 (STA), src/lib/core/{premise-sim, ap-independent, kernels, rasterize, deconvolve, sta, region-recovery}.js, and core.test.mjs. I checked every code-level claim by running the snapshot's own code in node.

## Findings

**1. Caption state line ("139 spikes in 46 bursts"), body ("arriving in bursts of one to five"), text equivalent ("46 bursts of one to five")**
- **Issue:** The simulation sets `jitterSlots: 1.7`, which lets cluster onsets cross, so clusters overlap in time. In the rendered trace the reader sees 43 bursts (spikes less than 1 s apart merged), not 46. Three of those bursts break the stated 1–5 rule:
  - 143.26–144.12 s: 6 spikes
  - 554.55–555.42 s: 6 spikes
  - 687.32–689.48 s: 8 spikes in 2.2 s

  The page invites the reader to zoom in, and a reader who zooms near 688 s sees eight ticks under one transient.
- **Severity:** major
- **Fix:** Enforce a minimum gap between clusters in premise-sim.js. Either keep `jitterSlots` below 1, or reject a draw that lands within about 2τ (around 5 s) of a neighbouring cluster. Then re-check the counts. Alternatively, count and describe bursts as they are drawn.
- **Verified against a source:** yes. I ran simulatePremise() and merged spikes less than 1 s apart.

**2. Body: "Every burst stamps down the same shape once per spike"; the "139 spikes" count — generator premise-sim.js, `rasterize(..., { amplitudeMode: 'unit' })`**
- **Issue:** This is a misused library call. Unit mode clamps two spikes that fall in the same bin to weight 1; this is by design, and core.test.mjs line 89 tests it. Two spike pairs collide at 10 Hz:
  - 143.68 and 143.69 s
  - 555.36 and 555.42 s

  So the calcium trace is built from 137 kernels while the raster draws 139 ticks, and "once per spike" is false in the figure as shown. It also means the forward model differs from the tool's own inverse model: recovery rasterizes with `binned-count` (region-recovery.js line 176).
- **Severity:** minor. The amplitude error is one AP in each of two bursts, but it breaks the invariant the page states.
- **Fix:** Use `amplitudeMode: 'binned-count'` (or a summing mode) in premise-sim.js so that every spike stamps a kernel.
- **Verified against a source:** yes. `rasterize()` reports `collisions: 2`, and I found the colliding bins.

**3. "The idea in one picture": "If a real kernel exists, they roughly agree; when they disagree, that disagreement is itself the finding."**
- **Issue:** This leaves out the qualifier the method itself requires. methods.html §7 says STA degrades at high spike rates, that a late STA peak is "often expected behavior", and that disagreement must be read "alongside the spike rate". It lists "STA/deconvolution disagreement that the spike rate does not explain" as the real diagnostic. So a reader with bursty data could take an expected STA lag as evidence that no kernel exists.
- **Severity:** minor
- **Fix:** Change the sentence to something like "…when they disagree in a way the spike rate doesn't explain, that disagreement is itself the finding."
- **Verified against a source:** yes (methods.html §7 and sta.js header).

**4. Body: "Hand that trace to a tool that assumes every calcium event came from a spike, and it will happily return a kernel — one distorted by events the spikes never caused."**
- **Issue:** The claim holds, but for this particular trace the distortion is modest, not dramatic. I ran it at the shipped settings: closed-form free-vector recovery, λ = 0.002, ±5 s window, binned-count spike density. The true kernel peaks at 0.0190 at 0.6 s.

  | Input | Peak | Time to peak | k(+5 s) | RMSE vs truth |
  |---|---|---|---|---|
  | Full trace (with the 3 events) | 0.0181 | 0.7 s | 0.0025 (truth 0.0041) | 0.0017 |
  | Same noise, events removed | 0.0189 | 0.7 s | 0.0041 | 0.0009 |

  The events about double the error and bias mainly the tail. A reader who expects a grossly wrong kernel from "distorted" would not get one from this trace.
- **Severity:** minor
- **Fix:** Use wording that matches the size of the effect ("one quietly biased by…"). Or, if the page wants a striking demonstration, scale the events up; the real _80 ratio is about 6.7×, per ap-independent.js.
- **Verified against a source:** yes. I ran recoverKernel on the snapshot code.

**5. Generator comment only (not page text), premise-sim.js header**
- **Issue:** The comment calls the AP-independent events "kernel-shaped transients", but the narrow events are Gaussian, not the AP kernel shape (ap-independent.js).
- **Severity:** minor (internal docs only)
- **Fix:** Update the comment.
- **Verified against a source:** yes.

## Checked and found correct
- **AP kernel:** τrise 0.22 s and τdecay 2.7 s give a peak at ln(τd/τr)/(1/τr − 1/τd) = 0.600 s, which matches the comment.
- **"Tallest … bigger than anything the spikes produced":** the slow event peaks at 0.260, against a maximum AP-linked peak of 0.1195. Brief event 1 (0.14) also exceeds it.
- **"About five times":** 5-AP clusters average 4.56× the single-AP peak, which "about" and "roughly proportional" cover.
- **Brief events ("tall, brief and symmetric, up and down at the same rate"):** these are Gaussian (σ 0.9 s), so the description is exact.
- **Slow event ("rises more slowly … most of a minute to fall", "a later burst riding on its decaying tail"):** 10%-to-peak rise is 2.7 s, against about 0.6 s for the AP kernel. It falls to 1/e about 13 s after the peak, to 10% at about 29 s, and into the noise floor (σ/peak ≈ 1.3%) at about 50 s. A 5-AP burst at 436.5 s sits on its tail.
- **Shading and placement:** no spike lies under any shaded onset. The nearest spikes are 26–38 s before the events and 18–25 s after them.
- **"Four recovery methods":** free-vector, parametric, shaped and STA map one-to-one onto deconvolve.js, deconvolve-parametric.js, deconvolve-shaped.js and sta.js.
- **Counts:** 10,800 samples (1080 s at 10 Hz) and 3 unexplained events match the code.
