GRANT 11 MISMATCH — missing Grep, Glob; holds Edit, Write, Bash, Agent, MCP tools (NotebookEdit deferred). Used only Bash (read-only cat/sed/grep/ls) and Read. No files were modified.

# Role 11, Start With the Problem: 0 blocking, 1 major, 4 minor

**Surface checked:** the artifact text in visual order; the desktop-light and phone-light first-screen and full-page PNGs; `Help.svelte`, `PremiseFigure.svelte` and `BringYourData.svelte` (DOM order and the CSS reorder); and `FOUNDATIONS.md` by keyword search. I did not open the dark or laptop PNGs, or drive the live render.

## Spine (visual order, one claim per unit)
1. **Premise figure and caption:** three large calcium events start with no spikes beneath them, and a method that assumes otherwise can still return a believable kernel.
2. **Tagline:** given calcium and known spikes, the tool recovers the kernel and shows how much it explains.
3. **The problem, paras 1–2:** most of the trace obeys "every spike adds the same shape", and three events break that rule.
4. **The problem, para 3 and fit figure:** recovery still gives a believable kernel, but it explains about a quarter of the variance, against more than 90% without the events.
5. **The problem, paras 4–5:** a low fit does not name its cause, and in real recordings the cause is hard to settle.
6. **What it does:** Tab 1 runs the rule forward; Tab 2 runs it backward with four checks.
7. **The idea in one picture:** four estimates should roughly agree, but agreement is not proof.
8. **The three tabs:** where to go for each job.
9. **Your first run:** you can reproduce the rule, then break it yourself.
10. **Bring your own recording:** two inputs are needed, and a template shows the format.
11. **Privacy:** recordings never leave the computer.
12. **Methods link:** the full mathematics is available to check or cite.

**Arc used:** problem → what it costs → method applied → what the method gets wrong → fix → evidence → residual risk, then a call to action. The page follows it except for "what it costs", which is missing (finding 1).

**Cold open:** the reader first sees the trace with three shaded, spike-free events. That is the problem itself, so the cold open passes on desktop and phone. On the phone first screen the caption is cut before its last sentence, but the "no spikes beneath them" sentence is visible.

**DOM order differs:** DOM and screen-reader order is tagline → "The problem" heading → figure → prose. CSS `order: -1` puts the figure first for sighted readers. Findings 2 and 3 exist only in the visual order. The DOM order has neither.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | "The problem, in one trace", para 3 and fit figure | **The cost step is missing.** The page shows the problem, then a recovered kernel lying close to the true one. A cold reader can fairly conclude that the events did no harm. Nothing says what goes wrong if they miss the low fit, so the checks in units 6–7 arrive without a stated need. | major | After "Most of the difference is the slow event." or directly after the fit figure, add one or two sentences, e.g. "The kernel is close here, but the rule behind it is not the whole story. Anyone who uses that kernel to read spikes from calcium alone would be assuming every event has spikes under it, and three here do not." | yes. The gap is in the artifact text and the fit figure. The proposed cost matches `FOUNDATIONS.md` lines 148–149: inference tools "assume the generative coupling model and infer spikes through it". |
| 2 | Figure caption, last sentence | **"Kernel" is used before it is defined.** In visual order the caption's "believable kernel" comes before the tagline's definition ("the calcium shape that one spike adds"). The source comment says the tagline "defines the kernel before anything uses it", which is true only in DOM order. A trainee meets the figure's main conclusion with its key noun undefined. | minor | Define it in the caption: "…can still return a believable kernel (the calcium shape one spike adds) from this trace." | yes (artifact order; `Help.svelte` hero comment and `.premise { order: -1 }`) |
| 3 | Tagline, between the figure and "The problem, in one trace" | **The tool pitch interrupts the problem.** The order is problem (figure) → solution (tagline) → problem (heading and prose). The heading "in one trace" and the words "this simulated trace" are separated from the trace they refer to. The fix is described before the prose has explained what is wrong. | minor | Either point back from the first problem paragraph ("Most of the simulated trace above follows one rule…"), which is the cheap fix, or order the tagline after the problem section. I recommend the first: a cold visitor benefits from learning early what the site is. | yes (desktop and phone full-page PNGs) |
| 4 | "What it does" → "The idea in one picture" → "The three tabs" | **The tab description is split in two.** Unit 6 says what Tabs 1 and 2 do, a large four-method figure follows, then unit 8 describes the same tabs again. The second pass adds Tab 3 and the links. On a phone the explainer is several screens tall, so the route into the tool sits well below the point where the reader first learns what it does. | minor | Move "The three tabs" directly after "What it does", with the explainer after the cards. "Three recovery methods and **that average**" would then need to become "and the average of the calcium around spikes", because its antecedent is the last line of "What it does". | yes (artifact; both full-page PNGs) |
| 5 | Heading "The idea in one picture" | **The heading misstates the section's job.** The idea (one shape per spike, and what breaks it) was already delivered in units 1–4. This section's claim is that several estimates should agree, as a check. The heading makes it look like a restart of the argument. | minor | Rename it to its claim, e.g. "Four estimates that should agree". | yes |

## Position check
- **Evidence after claim:** the fit figure follows the variance claim it supports. Correct.
- **Residual risk:** "A low fit does not say why" and "Agreement is a consistency check, not proof" each follow the check they limit. Correct.
- **Real-recording paragraph:** it works where it is, because the list of possible causes is intelligible only after the simulated case. No move needed.
- **First run, step 5:** it returns to the opening figure and closes the loop. Well placed.
- **Own-data section:** it comes late, but the "See what the file needs ↓" jump beside the tab cards covers readers who already have data.
- **Privacy and Methods link:** privacy follows the request for data, and the section above it already says "never uploaded". The Methods link comes last, after the page has said what the tool is. Both are correct.
- **No unit lacks a job** in the argument.

**Open for the main thread:** finding 1's wording is a new scientific claim on the page, so roles 1, 4 and 6 or the owner should check it before it ships.
