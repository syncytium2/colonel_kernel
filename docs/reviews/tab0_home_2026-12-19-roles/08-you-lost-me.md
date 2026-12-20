GRANT 8 MISMATCH — missing Grep, Glob (a Grep call returned "No such tool available"); holds Bash, Edit, Write, Agent, Skill, ToolSearch, and MCP tools (claude-artifacts publish/edit, Claude Docs batch/update). I used only Read and did not modify any file. Because Grep was missing, I read the source files whole.

**Role 8 — You Lost Me. Artifact:** docs/reviews/tab0_home_2026-12-19-artifact/tab0_home.md (commit 353c163). I read the rendered text and opened desktop-dark-first-screen.png, phone-light-first-screen.png and desktop-dark-full.png. I also read src/lib/Help.svelte, src/lib/BringYourData.svelte (lines 1–140) and src/lib/core/premise-sim.js.

## Findings
Columns: location · issue · severity · suggested fix · verified against a source

1. **"The problem" ¶2–3 ("…and the tallest is bigger than anything the spikes produced." then "One is tall, brief and symmetric…")** · **The reader is led to a false conclusion.** The two sentences sit next to each other, so a reader takes "the tallest" to be the "tall, brief and symmetric" event. It is actually the slow event. premise-sim.js `independentEvents` gives the amplitudes as narrow 0.14, slow 0.26, narrow 0.11, and the render shows the tallest peak (~0.26 at ~420 s) in the middle band, which the jump button labels "slow event". On the whole-trace view that peak also looks sharp, because the slow rise is compressed. So a reader looks at the tallest spike, reads "tall, brief, symmetric", and concludes that the brief event is the giant and that its shape is what the text says. The text equivalent says "one tall, brief and symmetric, one rising slowly…" and keeps the same ambiguity. · **high** · Attach the size claim to the right event: "…and the slow one is the tallest thing in the trace." Describe the brief events as "sharp, brief and symmetric" rather than "tall", or name them by their jump-button labels ("brief event 1 … the slow event …"). · yes (premise-sim.js lines 83–87; the screenshot)

2. **Bring your own recording: "(1200 frames at 10 Hz, 2 ROIs, 2 regions)" and the buttons ".xlsx · supports regions" / ".csv · single region"** · **The reader is led to a false conclusion.** A calcium imager reads "region" as a spatial region, the same thing as an ROI. Here a region is a time window (`region, start_s, end_s` in the metadata sheet), and that definition sits only inside the collapsed "What the file has to contain" block. A reader will think the CSV can't hold more than one cell, or that "2 ROIs, 2 regions" counts the same thing twice. · **medium** · On first use say "time regions" or "2 time windows (regions)", and on the CSV button say "one time window". · yes (BringYourData.svelte lines 70–85, 126–129)

3. **Spike band under the trace (y axis "spikes" 0–1, every tick full height)** · Not readable as the text describes it. The page says the ticks arrive "in bursts of one to five" and that "a five-spike burst makes a transient about five times a single spike's". At the default zoom, every burst draws as one full-height tick, so a reader can't see burst size and can't check the core assumption against the figure. The 0/1 axis also suggests one spike per tick. · **medium** · Either draw ticks so burst size is visible at full view (for example, height or stacked dots proportional to spike count), or say in the caption "zoom in to see individual spikes within a burst". · yes (screenshot; premise-sim.js `maxApsPerCluster: 5`)

4. **Figure first, then the hero, then "The problem, in one trace" / "Here is what a well-behaved recording…"** · Unclear referent. CSS moves the figure above the tagline and the H2 (Help.svelte lines 413–430). As a result, "Here is…" and "The ticks along the bottom" point back to a figure that on desktop is about 1,400 px above them, with the hero and dates in between. The H2 that names the figure sits under it. On the first screen, the only words that explain the figure are the caption's "the model the tool assumes": which model, and which tool? The reader has been told neither. (The ordering itself is role 11's question. I flag only the broken referent.) · **medium** · Give the figure its own title or heading above the plot (for example, "Spikes and calcium agree, until they don't (simulated)"). Change "Here is" to "The trace above shows…". In the caption, name the model ("every spike adds the same calcium shape"). · yes (Help.svelte; screenshot)

5. **"Here is what a well-behaved recording would look like, and what actually turns up in one."** · The reader is mildly misled. The sentence suggests two things are shown, an ideal and a real one, and a reader will look for two traces or panels. There is one simulated trace containing both. · **low** · "Here is one simulated trace: mostly well-behaved, with three events that real recordings also show." · yes

6. **"The problem" ¶4: "it will happily return a kernel"** · Term used before it is defined. "Kernel" is first defined two sections later, in "What is this?". The tagline only says "the shape that links the two". · **low–medium** · Gloss it on first use: "a kernel (the calcium shape one spike produces)". · yes

7. **Shaded bands in the trace (narrow, onset only)** · Before reading the caption, a neuroscientist's habit is to read vertical shaded bands as stimulus or epoch markers. Each band is also only ~10 s wide, while the slow event's tail runs about a minute, so the shading doesn't mark the whole event and spikes appear under its tail. Nothing says the bands mark onsets. · **low** · In the caption, say "shading marks the onset of each spike-free event". Consider shading the whole extent of the slow event. · yes (premise-sim.js `independentClearS: 10`; screenshot)

8. **Methods explainer SVG panel labels "FREE-VECTOR", "SHAPED", "STA"** · Labels are not defined in the visible figure. "Free-vector" is project jargon. "STA" is expanded only in the img alt text. Each has a one-line gloss in the figure, so a reader can mostly follow. · **low** · Spell out "STA (spike-triggered average)" in the panel header. · yes (Help.svelte line 152)

9. **Tone: CSS-uppercased kickers ("FOR SCIENTISTS & CITATION", "TAB 2 · FLAGSHIP") and all-caps method labels in the SVG** · The source text is sentence case and only the styling capitalizes it. These are label styling, not emphasis in prose. · **low / note** · Leave as is unless the house style forbids it. · yes

10. **Phone first screen (393 px)** · A visitor on a phone sees a chart and "Colonel Kernel" with no sentence saying what the site is. The "← tonydefazio.com" text shrinks to a bare arrow, and the tabs for 2 and 3 are cut off at the right edge. The truncation itself is role 10's to verify; here it matters because a cold reader can't tell the site has a Tab 2. · **low–medium** · Put a one-line description of the tool above the figure, or in the figure's title as suggested in finding 4. · yes (screenshot)

## Checks with no finding
- **Settings nobody asked for:** none. The rendered text uses US spelling ("analyzed", "specialized"), dates in Month D, YYYY form ("June 21, 2026"), SI units (s, Hz), and refers to no foreign institutions. The British spellings in source comments ("neighbours") are not rendered.
- **Standing versus work done:** no misleading credit. "Born" is mildly odd, but it is understood as the tool's creation date.
- **False-friend chart idioms:** none. The spike row is a genuine raster, with time on x, and the calcium trace is a standard dF/F₀-versus-time plot.
- **Internal code identifiers:** none in prose. The `trace` / `spikes` / `start_s` names appear only inside the file-spec block, where they are the actual required column names.

## Verdict per section
Columns: section · terms first used here · defined here? · can a cold reader follow?

| Section | Terms first used here | Defined here? | Cold reader can follow? |
|---|---|---|---|
| Header row | Convolution, Kernel recovery, Spike inference, Full width | no (explained by the tab cards later) | yes |
| Premise figure and caption (first screen) | dF/F₀, "the model the tool assumes", violations, unexplained events, bursts | dF/F₀ is standard in the field; "the model" is not defined | partly. The figure is readable, but "the model" has no referent and burst size is invisible (findings 3 and 4) |
| Text equivalent | (same terms) | yes | yes, but it repeats the tall/brief ambiguity (finding 1) |
| Hero (tagline, dates) | shape, Born | yes | yes |
| The problem, in one trace | transient, kernel, AP-linked (implied) | "kernel" no | **misleading** (finding 1); "kernel" is undefined (finding 6) |
| Methods CTA | — | — | yes |
| What is this? | kernel, calcium indicator | yes | yes |
| The idea in one picture | free-vector, parametric, shaped, STA, convolve (⊛) | glossed but not expanded (2 terms) | yes, not blocking |
| The three tabs | flagship, reverse problem | yes | yes |
| Your first run in 30 seconds | ↻ random 0.1 Hz, Measurement noise (UI labels) | the labels match the UI | yes |
| Bring your own recording | ROI, regions, paired ephys, frames | "regions" only inside a collapsed block | **misleading** ("regions", finding 2) |
| Privacy box and footnote | — | — | yes |

No section introduces three or more undefined terms, so no row is blocking. The two misleading rows are "The problem" (finding 1, high) and "Bring your own recording" (finding 2, medium).
