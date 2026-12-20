GRANT 3 MISMATCH — missing Grep, Glob; holds Edit, Write, Bash, Agent, Skill and MCP tools (forbidden)

I used only Read and modified nothing. Without Grep or Glob, I checked terms by reading files, not by exhaustive search.

# Role 3, Cross-Examiner: findings

**0 blocking, 5 major, 8 minor.** Paths are relative to the snapshot root.

## Major

| # | Location | Issue | Suggested fix | Verified against a source? |
|---|---|---|---|---|
| 1 | Prose "no action potentials underneath them at all"; text equivalent "no action potentials beneath them at all"; caption "The shaded events have no action potentials beneath them" | The page contradicts itself. The next paragraph says the slow event has "a later burst riding on its decaying tail". The figure shows ticks under that tail at about 437 s and 447 s. The linked static figure (`src/lib/assets/premise_sim.png`, lower right) is worse: its shading runs from about 416 to 452 s and covers those ticks. The `PremiseFigure.svelte` comment says the live figure shades only the onset to avoid exactly this reading. | Limit the claim to the onset: "three of the calcium events start with no action potentials beneath them". Say "shading marks each onset". Re-render the PNG with onset-only shading. | Yes: both figures, `PremiseFigure.svelte` lines 59–71 |
| 2 | "The four recovery methods, side by side." (explainer caption) | The companion docs count three recovery methods plus STA. Methods §6 is titled "Three parallel recovery methods", and §7 calls STA the "validation partner". FOUNDATIONS §2 and §3 say the same. The figure's own title, "Four ways to ask if there is a calcium kernel", is compatible; the caption is not. | "Four ways to ask, side by side: three recovery methods and the spike-triggered average (STA) that checks them." | Yes |
| 3 | "it will also tell you honestly when there isn't one clean shape that fits"; also "showing you when no single shape does" and, on the Tab 2 card, "scores how much to trust it" | This conflicts with canon. FOUNDATIONS §3 (ADR-0025) and Methods §8 say the tool "never pronounces … 'there is no kernel'"; the verdict is the human's. No trust score is described: there are four checks and a reported fit. Methods is itself loose here: its lede says "reporting honestly when none does". | "it gives you the evidence to judge when there isn't one clean shape"; on the card, "and reports four checks so you can judge how far to trust it". | Yes for the docs. I did not open `Tab2.svelte` to check its readout. |
| 4 | "If a real kernel exists, they roughly agree; when they disagree, that disagreement is itself the finding." The same claim is in the SVG footer and the image alt text. | Methods §7 and FOUNDATIONS §3 say STA/deconvolution disagreement is benign at high spike rates and must be read alongside spike rate. The figure's STA panel also warns "blurs when spikes crowd". The page drops that condition. | Add: "unless spikes are crowded, when the STA is expected to blur". | Yes |
| 5 | "Neither looks like the spike-driven transients… that is the tell: whatever produced them, it was not an action potential", followed by "Real recordings do this." | This is true of the simulation by construction, but the page offers it as a rule and then extends it to real data. FOUNDATIONS §3 ("What the episode does not settle") leaves open an AP-evoked event with anomalous gain and kinetics, or a neighboring cell or neuropil. | "…that is the tell: this cell's spikes do not account for them. (In this simulation we know, because we put them there.)" | Yes |

## Minor

| # | Location | Issue | Suggested fix | Verified against a source? |
|---|---|---|---|---|
| 6 | "the tallest is bigger than anything the spikes produced", then "One is tall, brief and symmetric" | "Tall" points to the wrong event. The tallest is the slow one (amplitude 0.26, plotted peak about 0.265). The brief ones are 0.14 and 0.11. Brief event 2 (about 0.114) is slightly below a spike-driven peak near 690 s (about 0.119). | "the tallest, the slow one, is…"; describe the other as "brief and symmetric". | Yes: `premise-sim.js` lines 83–87; peaks read by eye from the figure |
| 7 | Caption "Simulated, not a recording"; text equivalent "A simulated recording"; prose "what actually turns up in one" | One object is described three ways. The prose never says the trace is simulated. | Use "simulated trace" throughout, and say so in the first prose sentence. | Yes |
| 8 | "3 unexplained events" (full view), "N shaded" (zoomed), "violations", "no-AP event" (static PNG) | One set of three events has four names. None is "AP-independent", the term on the dial the reader meets on Tabs 1–3. | Pick one label for both counter states, and introduce "AP-independent" once. | Yes: `PremiseFigure.svelte` lines 166–169, `App.svelte`, `Tab3.svelte` |
| 9 | "Colonel Kernel makes no network requests at all" (twice) | Methods §1 says "no third-party network requests" and tells readers to expect "only same-origin requests" in DevTools. The template buttons also load code chunks on click. A reader who runs the audit will see requests. | "sends your data nowhere and makes no third-party requests". | Yes: `methods.html` §1, `template-download.js` |
| 10 | Step 3: "Nudge Measurement noise up to make it look like real data" | Noise is already on. Tab 1 opens at 3×, which FOUNDATIONS §11.2 calls "visibly grainy". | "Slide Measurement noise up or down to see what it does to the trace." | Yes: `App.svelte` line 117 |
| 11 | "drag across the trace" in the prose, on phones | The touch hint says "Pinch to zoom · swipe to pan". In `Plot.svelte`, a one-finger drag pans and does not zoom. | "zoom in on the trace, or use the jump buttons". | Yes: `Plot.svelte` lines 453–519 |
| 12 | "The template … (1200 frames at 10 Hz, 2 ROIs, 2 regions)" | Two templates are offered, and the CSV button says "single region". The "2 regions" fits only the workbook. | "2 ROIs; the workbook also has 2 regions". | Yes: `template-facts.js`, `BringYourData.svelte` |
| 13 | Tab 3 card: "(In progress.)", with no open link | The header tab opens, and `Tab3.svelte` is a working page with its own challenge mode. The other two cards have links. | Add "Open Tab 3 →", or say what is unfinished. | Yes for the code; whether it counts as "in progress" is the author's call |

## Checked and consistent
- **Figure counts:** 10,800 samples (1080 s × 10 Hz), 46 bursts and 3 events match the simulation settings. "139" agrees across the caption, text equivalent and static PNG; I did not run the simulation or count ticks.
- **Event order:** brief, slow, brief in the buttons, the code and the figure.
- **Slow decay:** "most of a minute" fits the 12 s decay constant.
- **Names:** tab names match between header, cards and app. "↻ random 0.1 Hz" and "Measurement noise" match the Tab 1 controls.
- **Step 4:** the Tab 2 link does carry the Tab 1 signal over.
- **Template:** 1200 frames, 10 Hz, 2 ROIs and 2 regions match `template-facts.js`.
- **Region rules in the collapsed section:** 2, 12 and 20 minutes and the name matching agree with FOUNDATIONS §5, Methods §9 and `load-xlsx.js`.
- **Methods link:** the title matches, and the promised citation section exists.

**Not checked:** the "Born" date against git, individual ADR files, README.md, and the laptop, phone-light and phone first-screen screenshots.

## Outside this artifact
- `public/methods.html` §11 places the spike-free transient "near 780 s". FOUNDATIONS §3 corrected that to 786.7–800 s, cresting at 792.71 s.
- `public/methods.html` has `dateModified` 2026-07-12 in its metadata but shows "Revised 2026-12-14".
