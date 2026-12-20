GRANT 8 MISMATCH — missing Grep, Glob; holds Edit, Write, NotebookEdit (deferred), Bash, Agent, Skill, SubagentHandback and MCP tools (forbidden or beyond grant). I used only Read, Bash and the hand-back call. I changed no project file; scratch files are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-8/`.

# Role 8, "You Lost Me": findings

**Result: no blocking findings, 1 major, 9 minor.** No section introduces three or more undefined terms. A calcium-imaging reader can follow the page from top to bottom. The main risk is a wrong first reading of the shaded bands.

**How I read it:** first-screen images first (desktop dark, laptop dark, phone light), then the rest of the page as rendered. I then clicked two of the jump buttons, opened "What the file has to contain", and ran most of the "Your first run" steps live at 1440×900 and 393×659. I opened source only to check specific findings.

## Verdict per section

| # | Section | Terms first used here | Defined here? | Cold reader follows? |
|---|---|---|---|---|
| 1 | Premise figure and caption | dF/F₀, spikes, burst, transient, kernel | spikes yes; burst yes ("one to five"); **kernel no**; dF/F₀ and transient are standard for this reader | Yes, but the bands invite a misreading (F1) |
| 2 | Lead sentence | kernel | yes | Yes |
| 3 | The problem, in one trace | variance explained, recovery method | yes, in context | Yes |
| 4 | Two-panel fit figure | "true", "default method" | neither | Yes, with small gaps (F3, F4) |
| 5 | What it does | convolution, four checks | yes | Yes |
| 6 | The idea in one picture | STA, free-vector, parametric, shaped, penalties | STA, parametric and shaped yes; free-vector by description only; penalties no | Yes |
| 7 | The three tabs | none | n/a | Yes |
| 8 | Your first run | AP-independent, R² | R² yes; **AP no** | Yes through step 4; step 5 misdescribes the slider (F2) |
| 9 | Bring your own recording, including the expanded file details | paired ephys, ROI, time region, high K⁺, wash-in | regions explained in the expanded part; the rest is standard for this reader | Yes |
| 10 | Privacy, Methods card, dates | none | n/a | Yes |

## What a cold reader sees in each panel

- **Premise, top:** a noisy teal trace with many small sharp peaks, one very tall one, and three amber vertical bands, each with a peak in it.
- **Premise, spike row:** a one-row raster with gaps at the amber bands. It is a true raster with time on x, so that idiom is safe.
- **Fit figure, left:** a jagged red curve close to a smooth dashed one, rising fast and fading slowly.
- **Fit figure, right:** a teal trace with a large hump the red line ignores, then two later peaks the red line partly follows.
- **Four-method figure:** spikes combined with a kernel give a trace, then four small plots each compare a colored curve with the same dashed one. All are readable.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified? |
|---|---|---|---|---|---|
| F1 | Premise figure, amber bands (all sizes; repeated in the right panel of the fit figure) | **False friend.** In calcium-imaging figures, a full-height shaded bar over a trace usually means a stimulus or drug epoch. Here each band begins 3 s before the event starts, so every event looks evoked by its band. That is the opposite of the point, which is that nothing in the spike record accounts for these events. The caption corrects this, but it sits below the plot and is read after the idiom is recognized. | **major** | Label the bands on the plot itself, e.g. "no spikes" at the top of each or in the empty gap in the spike row. Alternatively, replace the bands with a marker at each event. | Yes: renders, and `SHADE_S = [-3, 9]` in `src/lib/core/premise-sim.js`. That readers will take it as a stimulus bar is my judgment. |
| F2 | Your first run, step 5 | "You are **adding** calcium that no spike caused." The control is a mix: its accessible label says "0 is all kernel-explained, 1 is all AP-independent", and at 1.00 the app says "the spike train explains none of this trace". A reader who slides it fully watches the spike-driven transients disappear, which "adding" does not predict. R² also went to −0.33, which makes no sense as "how much of the trace the kernel explains". | minor | "You are replacing spike-driven calcium with calcium no spike caused, like the three events at the top of this page." Optionally add: "Below zero means the prediction is worse than a flat line." | Yes: run live at both sizes; R² 0.92 → −0.33 |
| F3 | Fit figure, caption | "Tab 2's default method" is not named. The next figure introduces three methods, and the reader cannot tell which one made this curve. | minor | "What Tab 2's default method (free-vector, described below) returns…" | Yes: free-vector is the selected method when Tab 2 opens |
| F4 | Fit figure, left legend | "true" has no referent. A researcher may wonder how anyone knows the true kernel. | minor | Add to the caption: "Dashed: the kernel we built the trace from." | Yes: render |
| F5 | Fit figure, right panel, about 432–436 s | The red "predicted from the spikes" line lifts off zero several seconds **before** the burst at about 437 s. A careful reader asks how spikes predict calcium that precedes them, and nothing on the page answers. | minor | One caption clause: "The small rise before the burst is noise in the part of the kernel before the spike." | Partly: the bump is in the render, and Tab 2's default kernel window is ±5 s, which fits its timing. I did not recompute the fit. |
| F6 | Premise figure, whole-trace view | Each burst collapses into what looks like one tick, so the reader sees about 46 ticks under peaks of very different heights. Taken as single spikes, that contradicts "every spike adds that same shape". The count line "139 spikes in 46 bursts" resolves it only for someone who stops to work it out. | minor | Add to the caption: "At this zoom each tick is a whole burst; zoom in to see its spikes." | Yes: whole-trace and zoomed renders |
| F7 | Premise caption, last sentence | "Kernel" is used before it is defined; the definition comes in the lead below the card. On the desktop first screen this is the only sentence saying why the figure matters, and a trainee may not know the word. | minor | "…can still return a believable kernel (the calcium one spike adds) from this trace." | Yes: render |
| F8 | Your first run, step 5 | "AP" is never expanded on the page. The caption gives "spikes (action potentials)" but not the abbreviation. | minor | "**AP-independent calcium** (AP: action potential)", or put "(action potentials, APs)" in the caption. | Yes: page text |
| F9 | The problem, paragraph 2 | "The slow event has **that outline**": the paragraph has just described two outlines, symmetric and fast-rise/slow-fade, so the reader must stop to choose. | minor | "The slow event rises faster than it fades, as a spike-driven transient does, but takes over four times as long to do both." | Yes for the ambiguity; I did not check "four times" |
| F10 | "The three tabs" | Once the reader leaves this page, a further tab, "🎯 Beat the Colonel", appears in the header. This page says there are three tabs and never mentions it. | minor | Add one line under the cards, or show the tab from the start. | Yes on desktop; not checked on phone |

## Checked, with nothing to report

- **Sentences taken to mean more than they say:** "Simulated, not a recording" leads the caption, "(unpublished)" is stated plainly, and "Agreement is a consistency check, not proof" heads off the obvious over-reading. I found no borrowed standing or credit.
- **Settings nobody asked for:** none. US spelling, Month D, YYYY dates, seconds and Hz throughout.
- **Code identifiers in page text:** none, apart from the file column and sheet names the reader has to type.
- **First-run path:** the Tab 1 link and "↻ random 0.1 Hz" exist as named, and Tab 2 opens on the Tab 1 signal. The slider is directly under the tabs, and the R² readout is on screen with it at both sizes. I did not move the Measurement noise slider or the kernel controls.
- **Tone:** sentence case throughout. The small all-caps card labels are a consistent style, not emphasis.

**Not covered:** I did not load the template file into Tab 2, open "brief event 2", or open the Methods page.
