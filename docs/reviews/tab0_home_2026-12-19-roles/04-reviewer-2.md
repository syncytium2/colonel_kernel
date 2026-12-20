GRANT 4 MISMATCH — missing Grep, Glob (no dedicated tools; used grep/find through Bash); holds Edit, Write, NotebookEdit (deferred), Agent, MCP tools (none of these used)

**Role 4, Reviewer 2: Tab 0 "Start here".** This ran as a fallback spawn. Nothing in the snapshot was modified; scratch files are only under `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch/role-4/`.

**Headline:** the page's two central inferential claims fail on its own figure. I ran the app's recovery code on the exact trace Tab 0 plots, with and without the three no-spike events. The snapshot has no `node_modules`, so I ran a scratch copy of its `core/` against the main checkout's `node_modules`.

| Trace | Free-vector: peak lag / amp / decay τ / R² | Parametric | Shaped | STA: lag / amp |
|---|---|---|---|---|
| Spike-linked only | 0.70 s / 0.019 / 2.79 s / 0.918 | 0.54 / 0.019 / 3.02 / 0.949 | 0.50 / 0.019 / 3.16 / 0.922 | 0.90 / 0.021 |
| As plotted (+3 events) | 0.70 s / 0.018 / 2.07 s / **0.243** | 0.49 / 0.019 / 3.20 / **0.271** | 0.50 / 0.020 / 3.29 / **0.277** | 0.90 / 0.020 |

Planted truth: peak 0.60 s, amplitude 0.019, decay 2.7 s. I repeated this on 8 other seeds:
- Parametric, shaped and STA barely move in any of them.
- Free-vector distortion varies from mild (τ 2.76 to 2.53 s) to large (τ 2.61 to 1.00 s, amplitude 0.019 to 0.011).
- R² collapses in every seed and every method that reports it.

## Findings

**1. BLOCKING · "The idea in one picture", body text, and the figure's bottom line ("If a real kernel exists, all four roughly AGREE. Disagreement is the diagnostic.")**
- **Issue:** this alarm does not ring for the failure the page opens with. On the plotted trace, peak lag and amplitude agree across the four methods about as well with the three events as without them. Only free-vector decay moves. The check that responds is reconstruction R² (about 0.92–0.95 down to 0.24–0.28), and this page never mentions it.
- The converse also fails. FOUNDATIONS §3 and Methods §7 say STA/deconvolution disagreement is *benign* at high spike rates, so disagreement is not "itself the finding" without the spike rate.
- **Fix:** "If a real kernel exists, the methods should roughly agree. Agreement alone is not enough: also check how much of the trace the kernel explains, and read disagreement alongside the spike rate, because the spike-triggered average blurs when spikes crowd." Change the SVG's bottom line to match.
- **Verified:** yes (run above; FOUNDATIONS §3 checks 2 and 4; `public/methods.html` §7–8).

**2. BLOCKING · "What is this?": "it will also tell you honestly when there isn't one clean shape that fits"; also "showing you when no single shape does"**
- **Issue:** the tool is designed not to do this. Methods §8 says it "never pronounces … 'there is no kernel.' That verdict is the human's." Tab 2's source says "NO rollup verdict", and its rendered panel lists numbers marked "reported, not gated". The page linked for citation contradicts the home page.
- **Fix:** "It also reports the evidence you need to judge whether one clean shape fits: kernel shape, reconstruction error, stability, and agreement between methods. The verdict is yours." Soften "showing you when" to "giving you the checks to see when".
- **Verified:** yes (`public/methods.html` §8; `src/lib/Tab2.svelte` lines 9–17; Tab 2 rendered live).

**3. MAJOR · "it will happily return a kernel — one distorted by events the spikes never caused"**
- **Issue:** stated as a certainty about "that trace", but three of four methods return nearly the planted kernel. Only free-vector distorts, by an amount that depends on the seed. The robust harm is different: a plausible kernel comes back while most of the trace goes unexplained. That is a stronger argument for the tool.
- **Fix:** "…it will happily return a kernel, possibly a distorted one, and nothing in the kernel itself will tell you that most of the trace is unexplained."
- **Verified:** yes (table and 8 seeds).

**4. MAJOR · "that is the tell: whatever produced them, it was not an action potential"**
- **Issue:** a non sequitur. Shape mismatch shows only that *this linear kernel* does not explain the event. It is true here because the simulation was written that way. Trainees will carry the rule to real data, where indicator nonlinearity, anomalous gain, missed spikes, or a neighboring cell or neuropil are live alternatives. FOUNDATIONS on the reference episode: which reading is right "is the human's call". It also warns that departure from the linear shape "is not by itself evidence of decoupling".
- **Fix:** "that is the tell: the spikes in this record, through this kernel, cannot account for them. In this simulation we know why, because we put them there. In a real recording, the cause could be spike-independent calcium, an unusual response to a spike, a missed spike, or a neighboring cell."
- **Verified:** yes (FOUNDATIONS §2 parametric-foil caveat 1; §3 "What the episode does not settle").

**5. MAJOR · "Real recordings do this."**
- **Issue:** the page's only empirical claim has no citation, count or frequency, and the figure beside it is simulated. In the sources I read, the support is one ROI in one unpublished recording, whose cause FOUNDATIONS calls unsettled. "What actually turns up in one" makes the same claim.
- **Fix:** scope it: "We have seen events like these in a real recording; how common they are is an open question." Or cite published paired-recording evidence. Do not imply prevalence.
- **Verified:** partly. The internal basis is confirmed (FOUNDATIONS §3, `docs/img/README.txt`, `ap-independent.js` header). I did not search the literature.

**6. MAJOR · "That is the whole assumption this tool exists to test — and mostly it holds."**
- **Issue:** "mostly it holds" reads as a result about neurons. In the figure it holds by construction: 46 of 46 bursts are generated by that rule. By variance it does not mostly hold either, since R² is about 0.25. The word "simulated" appears in the caption but nowhere in this section's prose, which says "what actually turns up in one".
- **Fix:** "In this simulated trace, every burst obeys it by construction. But three of the calcium events…" Also open the section with "Here is a simulated recording:".
- **Verified:** yes (`premise-sim.js`; run above).

**7. MAJOR · Tab 2 card: "scores how much to trust it"**
- **Issue:** there is no trust score. Tab 2 shows four groups of separate numbers and deliberately no rollup. The wording promises a single confidence figure.
- **Fix:** "and reports four checks to help you judge whether to trust it."
- **Verified:** yes (Tab 2 render; `Tab2.svelte` line 9).

**8. MAJOR · "There are several ways to ask…" / "Four ways to ask"**
- **Issue:** agreement is presented as corroboration with no caveat that all four methods use the same spike times and the same trace. Three of them also fit the same linear model. A timing offset or contamination in the shared data can move them together. The figure also calls STA "assumption-free", though it needs isolated spikes: on this page's own bursting trace it accepts **5 of 139**.
- **Fix:** add "They share the same data, so agreement is a consistency check, not independent proof." Change "assumption-free" to "assumes no kernel shape; needs isolated spikes".
- **Verified:** yes (`region-recovery.js`, `sta.js`; run above).

**9. MINOR · "knowing them is what makes the recovered kernel a measurement rather than a guess"**
- **Issue:** overreach. Known spikes are necessary, not sufficient, and "any source you trust" admits spikes inferred from the same calcium trace, which would be circular.
- **Fix:** "from paired ephys, or another source independent of the calcium trace", and "is what makes a measurement possible".
- **Verified:** yes for the text; the circularity point is reasoning.

**10. MINOR · Figure and caption: unexplained constants**
- **Issue:** a reader cannot learn the planted kernel (peak 0.60 s, decay 2.7 s, 0.019 dF/F₀ per spike), the noise (σ 0.0035), or why the events are the size they are. Nor are they told that events were deliberately placed in the widest spike-free gaps, which is why the raster looks so clean beneath them. The shading runs from 3 s before to 9 s after each event's nominal time, not the whole event, yet the caption says "the shaded events".
- **Fix:** add one line, with a Methods link: "Each spike adds 0.019 dF/F₀, peaking at 0.6 s and decaying over 2.7 s. The three events were placed by hand-set size in spike-free gaps; shading marks their onset."
- **Verified:** yes (`premise-sim.js`, `PremiseFigure.svelte`).

**11. MINOR · "Jump to: brief event 1", against "Neither looks like the spike-driven transients around them"**
- **Issue:** the picture does not show the comparison. This view (104–144 s) contains no complete spike-driven transient; one is cut off mid-rise at the right edge. "Brief event 2" and "slow event" do show one.
- **Fix:** extend the brief-event window from +26 s to about +40 s.
- **Verified:** yes (rendered all three; `PremiseFigure.svelte` `jumps`).

**12. MINOR · "the tallest is bigger than anything the spikes produced"**
- **Issue:** true (0.26 against a spike-linked maximum of 0.12), but it rests on one extreme. The third event (0.11) is *smaller* than the largest spike-driven peak, so size does not identify these events.
- **Fix:** add "but size alone is not the giveaway: the smallest of the three is no taller than some spike-driven peaks."
- **Verified:** yes.

**13. MINOR · "Colonel Kernel makes no network requests at all" (twice) and "There is no server"**
- **Issue:** literally false, and a skeptical reader can disprove it in DevTools. Loading the page made five same-origin requests (HTML, JS, CSS, two SVGs). The defensible claim is narrower.
- **Fix:** "After the page loads, your data is never sent anywhere; the only requests are for the app's own files."
- **Verified:** yes for the local build (request log for load, figure buttons and opening Tab 2; I did not test file loading or the live host).

## Checked, no finding
- Counts match the simulation: 10,800 samples, 139 spikes, 46 bursts of 1–5, 3 events.
- "About five times": isolated five-spike bursts peak at roughly 4.3–4.7 single-spike units, which is fair for "about".
- "Most of a minute to fall" is acceptable: 11% of peak at +30 s, 5% at +40 s.
- No spikes fall within 18 s of any event's nominal time, and spike-linked calcium there is essentially zero.
- Tab 2 does open on the Tab 1 signal, as the first-run steps say.

**Tests that passed without catching this:** the premise tests in `core.test.mjs` (lines 900–990) check the simulation's construction. From their names, none runs recovery on the trace, so nothing guards findings 1 and 3. No existing assertion needs flipping. If the copy keeps any claim about what recovery does to this trace, add a test for it.

**Counts:** 2 blocking, 6 major, 5 minor.

**Limits:** I viewed desktop dark (first screen), desktop light (full) and phone light (first screen), plus my own renders of the three zooms and Tab 2. I did not open the laptop, phone-dark or full-page phone screenshots.
