GRANT 5 MISMATCH — missing Grep, Glob as dedicated tools (used shell grep instead); holds Bash, Edit, Write, NotebookEdit, Agent and MCP tools. Edit, Write, NotebookEdit, Agent and MCP were not used, and no file was modified.

# Role 5, "Kill Your Darlings": Tab 0 home page

**Verdict:** no blocking findings, 3 major, 10 minor. The prose is close to house voice. The main cost to the reader is the same point made several times, plus three sentences a cold reader can misread.

**Surface checked:** all rendered text in `tab0_home.md`; `Help.svelte`, `PremiseFigure.svelte` and `BringYourData.svelte`, including the collapsed "What the file has to contain" text, the touch hint and the alt text; two full-page screenshots (desktop light, phone light).

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | "The problem", para 2 (md line 73) | "The slow event has **that outline** but takes over four times as long…" The antecedent is ambiguous. The last subject was the symmetric brief events; "that outline" means the spike-driven one. Misread, it says the slow event is symmetric, which the figure contradicts. | major | "The slow event also rises faster than it fades, but each phase takes over four times as long as in a spike-driven transient." | Ambiguity: yes, from the text and figure. "Four times" not checked (role 1). |
| 2 | "The idea in one picture", para 1 (line 89) | "Three recovery methods and **that average**…" points back across a section heading to the last clause of "What it does". A reader who enters at this heading has no antecedent. The three methods are also unnamed in the prose, though the figure names them. | major | "Colonel Kernel looks for the kernel in four ways: three recovery methods (free-vector, parametric, shaped) and the spike-triggered average (STA), the average calcium around each spike." | yes |
| 3 | Caption (60), para 2 (73), para 3 (75), final para (81), alt text (58) | "Three events start with no spikes" appears in the caption and again in para 2. "Still returns a believable kernel" appears in the caption, para 3 and the fit figure's panel title. The caption sits directly above the prose, so a reader gets the conclusion, then gets it again as news. | major | Keep the caption to what is drawn: "**Simulated**, not a recording. Shading marks where three calcium events start with no spikes (action potentials) beneath them; every other transient comes from a burst of one to five spikes." Cut its last sentence; para 3 makes the point with its evidence. If the owner wants the stakes on the first screen, keep the caption sentence and open para 3 at the fit result. | yes |
| 4 | Para 3 (75) | "Give this trace and its spike times to a recovery method, and **here it still returns**…" is an imperative joined to a result, with a stray "here". The payload (the fit exposes the problem) is the second sentence. | minor | "A recovery method run on this trace still returns a believable kernel. The fit gives the problem away: that kernel explains about a quarter of the trace's variance. Without the three events, it explains more than 90%. Most of the difference is the slow event." If the kernel is re-recovered for the 90% figure, keep "the kernel recovered without them". | no; numbers are role 1's |
| 5 | Para 4 (79) | "Colonel Kernel shows you **both**" could mean trace and prediction, or the low fit and its cause. "The judgment is yours" is a flourish; the Tab 2 card says the same thing usefully. | minor | "A low fit does not say why; noise alone can cause one. Tab 2 draws the prediction over the trace, so look at where they part ways." | yes: the Tab 2 legend has "actual dF/F₀" and "predicted" |
| 6 | Para 5 (81) | The list mixes kinds. Three items are causes; "a neighboring cell" is a thing. The first item, "calcium that no spike triggered", also restates the observation unless it is read as a cell-intrinsic source. | minor | "…the cause is harder to settle: calcium released without a spike, an unusually large, slow response to an earlier spike, a spike the recording missed, or signal from a neighboring cell." Check "released" with role 6; "calcium that rose without a spike" is safer. | no |
| 7 | "What it does" (85) and "The three tabs" (94–106) | Tabs 1 and 2 are described twice. "Place spikes, choose a kernel… build a trace" is nearly the Tab 1 card; "recording whose spikes you know… four checks" is nearly the Tab 2 card. | minor | Keep the section for what the cards lack: the word *convolution* and the names of the four checks. Let the cards say what you do there. | yes |
| 8 | "What it does" (85) | The last sentence runs about 50 words with two colons: "…with four checks on it: the kernel's shape…". | minor | Split: "Tab 2 runs it backward: from a recording whose spikes you know, it recovers the kernel. Four checks help you judge the result: its shape, how much of the trace it explains, how stable it is, and whether a simple average of the calcium around spikes agrees with it." | yes |
| 9 | Explainer, para 2 (91) and the figure's bottom line | "Also check how much of the trace the kernel explains" is repeated nearly word for word in the figure just below. "They should roughly agree" is also in both. | minor | Cut the last sentence of para 2. "Agreement is a consistency check, not proof… they can be wrong together" earns its place and is not in the figure. | yes |
| 10 | "Your first run", step 5 (115) | "watch recording reconstruction R², how much of the trace the kernel explains, collapse" strands the verb after an interrupting gloss. | minor | "Now break the rule: raise **AP-independent calcium**, the slider under the tabs. Watch **recording reconstruction R²** collapse; it measures how much of the trace the kernel explains. …" Also gloss AP here: the page says "spike" everywhere else visible, and "AP" is never expanded. | Slider label: yes. R² label: partly. Tab 2 builds it as "{region name} reconstruction R²"; I did not confirm the name reads "recording" for a Tab 1 signal. |
| 11 | "Bring your own recording" (118) | "Colonel Kernel needs two things from you" repeats the tagline. "Your recording is never uploaded" is said again in full by the privacy box just below. "ephys" is lab shorthand, and the em dash is the only one in the visible prose. | minor | "You need two things: a **calcium trace** and the **spike times**, from paired electrophysiology or another source independent of the calcium trace. Tab 2 does not find the spikes for you." Keep the upload sentence only if the owner wants it beside the buttons. | yes |
| 12 | Privacy box (131) | Four statements of one fact: runs in your browser; no upload; no server that receives your data; only requests are for the app's files. | minor | "Everything runs inside your browser. There is no upload and no tracking. The only requests this page makes are for the app's own files." | yes (redundancy) |
| 13 | Collapsed file spec, `BringYourData.svelte` | "Three rules that will bite you" is decoration, and the third item describes behavior, not a rule. "Leave the rest blank rather than padding it" appears twice (workbook table and CSV section). The em-dash pile-up here differs from the rest of the page. | minor | Retitle "Three things to check". In the CSV section: "The spike column can be shorter than the others; leave the remaining cells blank." | yes |

## Mechanical search: tool output, pasted

`murderboard_prose.sh`, house banned list as shipped in the process doc. Run by the main thread, not by me:

```
/Users/syncytium/Developer/colonel_kernel-worktrees/mb-snapshot-r3/docs/reviews/tab0_home_2026-12-19-artifact/tab0_home.md
  line   construction                       kind   context
  — no banned construction found

  blocks (word counts are mechanical; WHICH sentence is the payload is role 5's call)
  1         10 words    1 sentences
  3         74 words    4 sentences
  8         23 words    1 sentences
  12         2 words    1 sentences
  14         7 words    1 sentences
  16         7 words    1 sentences
  18         7 words    1 sentences
  20         7 words    1 sentences
  22         7 words    1 sentences
  24         7 words    1 sentences
  26         7 words    1 sentences
  28         7 words    1 sentences
  30         7 words    1 sentences
  32         7 words    1 sentences
  34         6 words    1 sentences
  36         3 words    1 sentences
  38        23 words    1 sentences
  48         7 words    1 sentences
  50        23 words    1 sentences
  58        95 words    5 sentences
  60        67 words    3 sentences
  64         5 words    1 sentences
  66        35 words    2 sentences
  69         5 words    1 sentences
  71        44 words    3 sentences
  73        75 words    6 sentences
  75        63 words    4 sentences
  77        27 words    2 sentences
  79        32 words    3 sentences
  81        54 words    2 sentences
  83         3 words    1 sentences
  85        77 words    3 sentences
  87         5 words    1 sentences
  89        56 words    4 sentences
  91        30 words    3 sentences
  93       104 words    7 sentences
  108       10 words    1 sentences
  110      105 words    6 sentences
  118       52 words    3 sentences
  120       24 words    1 sentences
  125       49 words    3 sentences
  127       13 words    1 sentences
  131       30 words    3 sentences
  133       25 words    1 sentences
  138       10 words    1 sentences
```

The tool ran on the rendered text only, so it did not see the collapsed file spec. I read that by eye and found no banned construction. Lines 1–38 are the wrapper around the artifact, not page text.

## Passage test: the columns the tool cannot fill

| Block | Words | Payload sentence | Where it sits | What the other words buy |
|---|---|---|---|---|
| 58 alt text | 95 | Three events start with no action potentials beneath them. | middle | The figure for a screen reader; earned. |
| 60 caption | 67 | Shading marks events with no spikes beneath them. | 2nd sentence | Last sentence duplicates para 3 (finding 3). |
| 67 tagline | 35 | It recovers the kernel and shows how much it explains. | end | Defines *kernel*; earned. |
| 71 | 44 | Every spike adds the same shape, and that assumption is testable. | end | Sets up the rule; earned. |
| 73 | 75 | Three events break the rule. | start | Evidence, plus one ambiguous sentence (finding 1). |
| 75 | 63 | The fit, not the kernel, gives the problem away. | 2nd sentence | The numbers a skeptic would want; earned. |
| 77 fit caption | 27 | What Tab 2 returns for this trace. | start | Earned. |
| 79 | 32 | Look at where trace and prediction part ways. | middle | Last clause is a flourish (finding 5). |
| 81 | 54 | In real data the cause is hard to settle. | middle | Names the alternatives; earned. |
| 85 | 77 | Tab 2 recovers the kernel, with four checks. | end | First half repeats the Tab 1 card (findings 7, 8). |
| 89 | 56 | If one kernel fits, the methods should roughly agree. | 2nd sentence | The STA caveat is earned. |
| 91 | 30 | Agreement is not proof. | start | Last sentence repeats the figure (finding 9). |
| 93–106 cards | 104 | One line per tab. | — | Earned as navigation. |
| 110–115 first run | 105 | Break the rule and watch R² fall. | end, correctly | Steps; earned. |
| 118 | 52 | You need a trace and known spike times. | start | Repeats the tagline and privacy box (finding 11). |
| 125 | 49 | Drop the template into Tab 2 and a kernel comes out. | middle | Template facts; acceptable. |
| 131 | 30 | Nothing is uploaded. | start | Says it four times (finding 12). |

## Checked and clean

- **Spelling:** US throughout the rendered text (*neighboring*, *judgment*, *analyzed*). British forms (*behaviour*, *centred*) occur only in code comments.
- **Dates and numbers:** Month D, YYYY; thousands separators are consistent; SI units.
- **"Data" as plural:** no singular use found. "Illustrative curves, not data" is fine.
- **Banned constructions:** none. "Simulated, not a recording" and "a consistency check, not proof" are plain contrasts, not the *not just X, but Y* form.
- **Lists:** the three- and four-item lists count real things.
- **Jargon:** *kernel*, *convolution*, *STA* and *spikes (action potentials)* are each glossed at or near first visible use. *AP* and *ephys* are not (findings 10, 11). *ROI* is also unexpanded, which is acceptable for calcium imagers.
- **Quoted UI labels:** "↻ random 0.1 Hz", "Measurement noise" and "AP-independent calcium" match the app source.
