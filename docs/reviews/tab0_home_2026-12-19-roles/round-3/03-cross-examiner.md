GRANT 3 MISMATCH — missing Grep, Glob; holds Edit, Write, NotebookEdit, Agent, Bash, Skill, MCP tools (fallback spawn). I used only Read and read-only shell commands (cat, sed, grep, ls). I changed nothing and ran no tests.

# Cross-Examiner (role 3): findings

No blocking or major findings. Five minor ones: 1 to 3 concern the page and its figures, 4 and 5 concern companion text.

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | Help.svelte, "The problem, in one trace", paragraph 2: "The slow event has that outline but takes over four times as long to rise and to fall." The same sentence is in README.md, "Why this tool exists". | **The text and the figure use different bases.** The factor of four holds against the *one-spike* kernel: time to peak is about 2.7 s vs 0.6 s, and decay constant is 12 s vs 2.7 s. But the sentence compares against "a spike-driven transient", and the ones beside the slow event are multi-spike bursts, whose rise is stretched by the burst. In `premise_fit.svg` and the `premise_sim.png` close-up, the slow event rises in about 2.5 s. The bursts at about 399 s and 437 s rise in about 1.5 s, so a reader who zooms in as told sees a rise under twice as long. The fall comparison holds. | minor | Name the basis: "…but takes over four times as long to rise and to fall as the transient from a single spike." Change the README to match. | Yes: `premise-sim.js` (tauRise 0.22, tauDecay 2.7, apSpacingS 0.15–0.45) and `ap-independent.js` (slow: 1.0 / 12). Burst rise times were read by eye from the figures. |
| 2 | "The idea in one picture" (`methods_explainer.svg` and the phone version) vs the premise figure, `premise_fit.svg` and Tab 2 | **The same quantity changes color down the page.** The calcium trace is teal in the first two figures and blue in the third. That blue is also the Free-vector method's color, so the measured signal and one method's result look linked. The free-vector kernel is red in `premise_fit.svg` and blue here. ADR-0041 sets one color per quantity, with teal for the trace and red for machine output. | minor | Draw the explainer's calcium signal in the trace teal `#2a9d8f`. Per-method hues can stay, since they encode which method. | Yes: `methods_explainer.py` lines 21, 98 and 122; `premise_fit_figure.py`; `app.css` lines 27–31; ADR-0041 |
| 3 | Help.svelte, last paragraph of "The problem": causes of such events in a real recording | **The list differs from the canonical one.** FOUNDATIONS §3 names AP-independent calcium, an AP-evoked event with anomalous gain and kinetics, and "a neighbouring cell or neuropil inside the ROI". The page drops neuropil, a contaminant this audience will expect to see, and adds "a spike the recording missed", which FOUNDATIONS does not list. | minor | Write "…or a neighboring cell or neuropil." Keep the missed-spike cause if the owner wants it, and add it to FOUNDATIONS §3 so the two agree. | Yes: FOUNDATIONS §3, "What the episode does not settle" |
| 4 | First-run step 5 ("the slider under the tabs") vs the app's own text | **The page is right and the app contradicts it.** The strip renders directly below the tab row (App.svelte, FOUNDATIONS, ADR-0050). Tab 3's visible note says "dial above the tabs", and so does the tooltip on Tab 2's "AP-independent mix" warning. The step 5 reader is on Tab 2 and can meet that tooltip. The control is also a "slider" on the page and a "dial" in the app. | minor | Leave the page alone. Change "above the tabs" to "under the tabs" at Tab3.svelte:129 and Tab2.svelte:1365, and the code comments at Tab2.svelte:66 and 1204 and Tab3.svelte:113. Pick one noun. | Yes: App.svelte render order; ApIndependentBar.svelte:65; ADR-0050 line 36 |
| 5 | `public/methods.html`, the page's "To check or cite the method" target | **The linked document gives two revision dates.** Visible text says "Revised 2026-12-14" (header and footer); the JSON-LD `dateModified` says 2026-07-12. The visible dates are also ISO, where the house style and this page use Month D, YYYY. | minor (companion document) | Set `dateModified` to 2026-12-14 and print "December 14, 2026". | Yes: `methods.html` |

## Checked and consistent

**Counts**
- **Bursts:** I counted 46 tick groups in the desktop screenshot, matching "46 bursts" in the caption, the hidden text, the still PNG title and the README.
- **Spikes:** 139 agrees across those same four places. I did not recount individual spikes or re-run the simulation.
- **Samples:** 10,800 = 10 Hz × 1,080 s.
- **Spike-free events:** three are shaded in both bands, with three jump buttons. The order (brief, slow, brief) matches the simulation, the hidden text and the plot.
- **Methods:** "three recovery methods and the STA" matches the four panels, the "Four ways" title and "All four" in the prose, on desktop and phone.
- **Checks:** the four named under "What it does" match FOUNDATIONS §3, Methods §8 and Tab 2's numbered readout. The Tab 2 card also says four.
- **Template:** 1,200 frames, 10 Hz, 2 ROIs and 2 regions match `template-facts.js`.

**Fit claims**
- "About a quarter" and "more than 90%" agree with the README and with the bounds asserted in `core.test.mjs` (0.2–0.3 and >0.9). "Most of the difference is the slow event" also has an assertion there. I read the tests but did not run them.

**Figure and text**
- The slow event is the tallest, and later spikes ride on its tail.
- The shading is the onset only, with the same span in both figures.
- The prediction misses the slow event, and the recovered kernel sits near the true one.
- "Tab 2's default method" is free-vector at λ = 0.002, in both Tab 2 and the recovery code.

**Labels and cross-references**
- Tab names, "↻ random 0.1 Hz", "Measurement noise", "AP-independent calcium" and "reconstruction R²" match the app's controls. The "recording" prefix in step 5 is the region name Tab 2 uses when a recording has no region table.
- The method names Free-vector, Parametric and Shaped match Tab 2's buttons. Methods §6 uses the longer "Constrained-parametric" and "Shape-regularized", which map plainly.

**Terminology**
- "Spikes (action potentials)" is glossed in the caption. "Spike-free event" and "AP-independent calcium" are tied together in step 5. I found no project glossary file, so I checked terms against FOUNDATIONS and Methods.

**Input rules**
- The 2, 12 and 20 minute rules agree with Methods §9. The README's "Regions under 12 minutes are flagged" is looser than the page, which correctly limits it to baseline and wash-in windows.

**Privacy**
- The wording agrees with FOUNDATIONS and Methods §1.

**Not checked:** the live render's zoomed states, the dark screenshots, and the laptop and phone first-screen captures. I opened the desktop-light first screen, the desktop-light and phone-light full pages, and the still PNG.
