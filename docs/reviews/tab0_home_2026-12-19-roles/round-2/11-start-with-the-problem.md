GRANT 11 MISMATCH — missing Grep, Glob (searched with Bash instead); holds Edit, Write, NotebookEdit, Agent, Bash and MCP tools (none of the editing, Agent or MCP tools used). Fallback path: the run record should say so.

# Role 11, Argument order: "Start With the Problem"

**Verdict:** the order works. The problem comes first and the tool is described after it. No blocking findings; 1 major, 4 minor. The major one is that the page opens on a problem its own "first run" never shows the reader.

## Spine, in visual order (one claim each)

1. **Premise figure and caption:** in this simulated trace, three calcium events start with no spikes beneath them.
2. **Tagline:** Colonel Kernel recovers the calcium shape one spike adds, and shows how much of the recording that shape explains.
3. **The problem, in one trace**
   - 3a. One rule (same shape per spike) accounts for most of the trace.
   - 3b. Three events break the rule.
   - 3c. A method that assumes the rule still returns a believable kernel; the poor fit is what exposes it (about a quarter of the variance, against more than 90% with the events removed).
   - 3d. In real recordings the cause of such events is harder to settle.
4. **What it does:** Tab 1 runs the rule forward; Tab 2 runs it backward from known spikes, with four checks.
5. **The idea in one picture:** four estimates should roughly agree, but agreement is not proof, so check the fit too.
6. **Methods link:** the full mathematics is available to check or cite.
7. **The three tabs:** here is where each job is done.
8. **First run:** you can make a signal and recover its kernel in a few steps.
9. **Bring your own recording:** you need a trace plus known spike times; the template shows the format.
10. **Privacy:** your recordings stay on your computer.

**Arc used:** problem → what it costs → what the naive method gets wrong → the fix → how to judge the fix → residual risk → try it. The page follows it, with the residual risk in 3d and 5. The tagline (2) falls between the figure and its explanation. That is a defensible deviation: it is one sentence, and it defines "kernel" before 3a–3c need it.

**Cold open:** the reader first sees the problem itself, the shaded events over an empty spike row. This passes. On the 1440×900 and 393×659 first screens nothing but the figure card and header is visible; on the 1090×960 laptop the tagline just begins.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | "Your first run in 30 seconds", steps 1–5 | **The argument never closes.** The page opens on spike-free events that leave a believable kernel with a poor fit. The first run then builds a signal that obeys the rule, adds only measurement noise, and recovers the kernel. The reader sees the case where the assumption holds, never the one the page is about. The app already has the missing step: the global "AP-independent calcium" dial, shown on every tab except Tab 0, which this page never mentions. | **major** | Add a step after step 4, for example: "Now raise **AP-independent calcium**, the slider under the tabs, and watch how much of the trace the kernel explains. These are events like the three at the top of this page." Run it in Tab 2 before shipping, and describe only what is seen. | Yes for the dial and the omission: `src/lib/ApIndependentBar.svelte` (header comment and TIP), `src/App.svelte` `buildHandoffCsv` comment (Tab 2 applies the dial to what it loads), `Help.svelte` steps. I did not run the proposed step. |
| 2 | "The problem", paragraph 3 ("Give this trace to a method…") | **The evidence arrives before the reader knows the method is given the spike times.** The text says only "this trace". Known spikes first appear two paragraphs later, in "What it does". A calcium-imaging reader may picture spike inference from the trace alone, and then cannot tell what "explains a quarter of the variance" was computed from. | minor | "Give this trace **and its spike times** to a method that assumes…" This also brings the tool's main entry requirement forward. | Yes: rendered text and `Help.svelte` |
| 3 | "What it does", paragraph 1 | **The background comes after the argument that uses it.** "A calcium indicator brightens quickly after a spike, then fades… their kernels add up" is the basis for 3a (a five-spike burst is about five times one spike) and 3b ("quick rise and slower decay"), but it follows both. By this point it tells the reader what they have already had to work out. | minor | Move it to the start of "The problem", paragraph 1, and trim the overlap with the tagline. "What it does" then opens on "Tab 1 runs this forward", with "this" reworded to name the rule. | Yes: rendered order |
| 4 | Methods & Mathematical Reference card, between the picture and "The three tabs" | **A side exit interrupts the move from understanding to trying.** The large accented card sends readers to a new tab just before they learn where to start. Its job, check or cite, matters most after someone has decided to use the tool. It also separates "What it does" from the tab cards that repeat it, so the tabs are introduced twice with two sections between. | minor | Move the card below "Bring your own recording", beside the privacy note. The footer link to the same document then becomes redundant. If it must stay high for scientific readers, reduce it to a one-line link under the picture. | Yes: `desktop-light-full.png`, `phone-light-full.png`, `Help.svelte` |
| 5 | Figure caption (first screen) | **The first screen shows the anomaly but not why it matters.** The cost (a believable but poorly supported kernel) first appears in "The problem", paragraph 3, well below the fold on desktop and phone. The caption meanwhile spends a sentence on "The dF/F₀ axis stays fixed as you zoom." The figure-first rule is settled, so the caption is the only place to fix this. | minor | Replace the axis sentence with the stake, for example: "A method that assumes every event came from a spike still returns a believable kernel from this trace." Keep the caption no longer than it is now. | Yes: first-screen PNGs |

## Does each section earn its place?

- **1, 2, 3, 5, 7, 8, 9:** yes. Each has a distinct job and is intelligible where it stands, apart from the points above.
- **4:** paragraph 2 earns its place by introducing known spikes and the four checks. Paragraph 1 should move (finding 3).
- **6:** a reference, not a step in the argument (finding 4).
- **10:** acceptable this late, because the no-upload promise is already made in section 9 before the download buttons.

**DOM order against visual order:** the DOM runs tagline → "The problem" heading → figure → argument; CSS `order: -1` lifts only the figure. Both orders make sense. Screen-reader users get the definition and heading before the figure's text equivalent, and no visible sentence depends on the figure being above or below it. No finding.

**Checked:** the rendered text; five of the ten screenshots (desktop dark, laptop dark and phone dark first screens; desktop light and phone light full pages); `Help.svelte` markup and ordering CSS; the markup of `PremiseFigure.svelte` and `BringYourData.svelte`; `ApIndependentBar.svelte`; and the Tab 1 to Tab 2 handoff in `App.svelte`. I did not open the live render or check the variance figures, which belong to role 1.
