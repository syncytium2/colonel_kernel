GRANT 7 MISMATCH — missing none; holds Edit, Write, NotebookEdit, Agent, and MCP tools (claude-artifacts, Claude Docs, etc.) that no reviewer may have. This was a fallback spawn. I used none of the forbidden tools and modified no files. Only Read and Bash were used, plus one read-only `node -e` run.

**Overall:** the page's figure mostly reuses the project's tested code. premise-sim.js builds the trace from makeGrid (timebase.js), rasterize (rasterize.js), buildKernel (kernels.js), convolveOnGrid (convolve.js), addAWGN/mulberry32 (noise.js) and AP_INDEPENDENT_SHAPES (ap-independent.js). Plot.svelte's touch zoom uses pinchView and isFull from zoom.js. The template numbers on the page ("1200 frames at 10 Hz, 2 ROIs, 2 regions") come from TEMPLATE_FACTS in template-facts.js, not retyped. Five duplications remain:

**Findings**

1. **src/lib/core/premise-sim.js:166–178 (the AP-independent stamp loop)**
   - Issue: this loop is a hand copy of `apIndependentTrace(grid, events, opts)` in src/lib/core/ap-independent.js:231–255. That function is exported, used by the tabs' AP-independent slider, and tested in core.test.mjs:1140 and 1154. The copy even keeps the same comment ("zeroIndex differs by family…") and nearly the same error message. I checked whether they match:
     - They do today. At default timescale 1, `scaleShape` (ap-independent.js:110) passes the shapes through unchanged.
     - I ran `apIndependentTrace({t0,dt,n}, sim.independentEvents)` against `sim.apIndependent`: max |diff| = 0. They are bit-identical.
     - Why it matters anyway: the copy skips the timescale and weight handling and builds a kernel per event, not per shape. The module header claims the figure and the slider "cannot drift apart". That holds for the shape table but not for the stamping code. A later change to apIndependentTrace (for example a support or edge rule) would quietly change the slider but not the figure.
   - Severity: minor
   - Suggested fix: replace lines 166–178 with `const apIndependent = apIndependentTrace(grid, independentEvents);`. The output stays byte-identical (verified), so the seeded figure does not change.
   - Verified against source: yes

2. **src/lib/core/premise-sim.js:198–226 (`placeInQuietGaps`) vs src/lib/core/ap-independent.js:132 (`candidateOnsets`)**
   - Issue: there are two separate ways to place "spike-free" events, with different guard values:
     - The figure waits 4·τdecay (10.8 s) after the last spike and needs 10 s clear before onset. It picks the widest gaps between spikes only.
     - The slider waits 3 s, needs 5 s clear, and also considers the recording's edges, both scaled by `timescale`.
     - The comment on `candidateOnsets` says it derives times "as Tab 0's premise figure derives its three", which suggests one shared rule. There are two.
     - `placeInQuietGaps` also has a silent fallback: when `latest <= earliest` it uses the gap midpoint, which breaks its own clearance rule. Only the test at core.test.mjs:939 would catch that, not the code.
   - Severity: minor. The figure's stricter numbers are defensible for an 18-minute teaching figure, but nothing says the two rules are meant to differ.
   - Suggested fix: either (a) have premise-sim call `candidateOnsets` with its own stricter settings (`settleAfterSpikeS: 4*tauDecay, clearBeforeSpikeS: 10`) and take the n best, or (b) keep both and change the `candidateOnsets` comment to say the rules differ on purpose and why. Make the fallback throw, not quietly break the clearance rule.
   - Verified against source: yes

3. **scripts/dataset-summary/premise_figure.py, which renders src/lib/assets/premise_sim.png (the page's "Open the rendered figure ↗" link and the static fallback)**
   - Issue: this Python script redraws the live figure in Python with its own settings instead of reusing PremiseFigure.svelte's:
     - Shading spans differ. The PNG's top panel shades atS−6 to atS+14 s; the live figure shades atS−3 to atS+9 s.
     - The PNG's zoom panels shade from atS−2 out to atS+0.75·pad, about +34 s for the slow event at the default pad. PremiseFigure.svelte:58–64 explicitly rejects this: shading the slow event's decay "swallowed a later spike burst … the opposite of the claim."
     - The y padding and the tick-band layout differ too.
     - So the fallback a screen-reader user or a no-canvas reader is sent to repeats a presentation choice the live figure dropped on purpose.
     - Also, emit_premise_sim.mjs exports `params.independentTauDecay`. That field no longer exists in `SIM` because the shapes moved to ap-independent.js, so the value is always undefined and gets dropped. It is a stale leftover from that move.
     - The PNG was last regenerated at commit 2a3c95b. Commit 8459771 (kernel support cutoff) has since changed the code the simulation runs on.
   - Severity: minor (it only shows up behind a secondary link)
   - Suggested fix: in premise_figure.py, shade the onset only, with the same −3/+9 s span as PremiseFigure.svelte. Ideally emit that span from one shared constant in the JSON, so the two renderers cannot diverge. Drop `independentTauDecay` from the emitter. Regenerate the PNG.
   - Verified against source: yes (code read). I did not re-render the PNG to diff it.

4. **src/lib/PremiseFigure.svelte:83–86 (the jump buttons' `range`) and the `zoom = j.range` handler**
   - Issue: the jump-to ranges are set directly, without `clampView(v, full, minSpan)` from src/lib/core/zoom.js:9. Plot.svelte's own pinch path does clamp, through pinchView.
     - Today all three ranges fall inside [0, 1079.9] s. The events are at 117.89, 418.45 and 770.27 s; I checked.
     - But event times are derived from the seed and spike train. A slow event placed within about 52 s of the end, after a seed or parameter change, would push the view past the data, and the caption would print an out-of-range "a–b s".
   - Severity: minor (it only becomes a problem after a future change)
   - Suggested fix: `range: clampView([e.atS - 14, e.atS + …], full, 1)`, reusing zoom.js.
   - Verified against source: yes

5. **src/lib/Help.svelte:205 ("hit ↻ random 0.1 Hz") and src/App.svelte:412 (the button label)**
   - Issue: App.svelte:62 defines `SPIKE_RATE_HZ = 0.1`, but the button label hardcodes "0.1 Hz" and the Tab 0 copy hardcodes it again. That is two retypes of one constant, the drift pattern template-facts.js was created to stop ("anything Tab 0 states … must be read from here, never retyped").
   - Related: PremiseFigure.svelte's alternative text fills in the spike and burst counts but hardcodes "one to five" and "Three further" instead of reading `sim.params.maxApsPerCluster` and `sim.independentEvents.length`.
   - Severity: minor
   - Suggested fix: export the rate from a dependency-free module (like template-facts.js) and use it in both labels. Build the alt text's "one to five" and "Three" from `sim`.
   - Verified against source: yes

**What else I checked, with nothing found:**
- **Plot.svelte touch zoom:** uses zoom.js through `pinchView`/`isFull`, not a re-derivation.
- **yFixed min/max helper in PremiseFigure.svelte:** there is no shared range or extent helper in src/ to reuse, so it is not a duplicate.
- **AP kernel:** uses `buildKernel('calcium', {tauRise, tauDecay}, dt, apAmp)` with the same argument order as kernels.js:80.
- **Raster:** uses `rasterize(..., {amplitudeMode:'unit'})`.
- **Convolution:** uses `convolveOnGrid`, sliced to grid.n.
- **Noise:** uses `addAWGN` with a seeded `mulberry32`.
- **Shape table:** imported from ap-independent.js, not redefined.
- **Template facts on the page:** come from TEMPLATE_FACTS (via BringYourData.svelte).
- **display-watch.js:** not reviewed for reuse; nothing on the page pointed to a duplicate there.
