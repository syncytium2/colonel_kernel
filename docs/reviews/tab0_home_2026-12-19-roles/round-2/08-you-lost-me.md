GRANT 8 MISMATCH — missing Grep, Glob (shell grep/find used instead); holds Edit, Write, Agent, NotebookEdit and MCP tools (fallback spawn; none of those used). Bash was also used, for image crops, Playwright captures and one Node check. Only scratch files in role-8/ were written.

# Role 8, "You Lost Me"

**Verdict: no blocking findings; 3 major, 10 minor.** I read the first-screen images cold, then the full pages, then the live zoom states, and opened source last.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | "The problem, in one trace", para 2: "None of the three has the quick rise and slower decay of the spike-driven transients." | **The figure contradicts this for the slow event.** The text tells me to zoom in and look at the shape. Pressing "slow event" shows a rise over about 2 s and a decay over tens of seconds: a quick rise and a slower decay. A trainee concludes they have misread the figure, at the exact step the argument depends on. The slow event's difference is scale, not kind: it uses the same curve family as the spike kernel (rise/decay 1.0/12 s against 0.22/2.7 s). | major | "The slow event rises and falls several times more slowly than a spike-driven transient. The two brief events are symmetric, up and down at the same rate, where a spike-driven transient rises quickly and decays slowly." Delete the "None of the three…" sentence. The screen-reader text ("None of them matches the shape") is fine. | yes: live zoom; `ap-independent.js`, `premise-sim.js` |
| 2 | Opening sentence, "Colonel Kernel recovers the kernel…" | **The entry requirement is missing: you must already know the spike times.** Most people doing calcium imaging have no spike record, and the header shows a "Spike inference" tab. Such a reader can take this for a spike-inference tool until the second paragraph of "What it does". The plain statement ("It does not find the spikes for you") is near the bottom. | major | "Give Colonel Kernel a calcium recording and the spike times you already know. It recovers the **kernel**, the calcium shape that one spike adds, and shows how much of the recording that shape explains." | yes: page text |
| 3 | "The idea in one picture", figure subtitle "(dashed gray = the true kernel)" | **The key promises a curve I can find in only one of four panels.** The dashed line shows in PARAMETRIC. In FREE-VECTOR, SHAPED and STA I could not see it at page size. The generator draws it in every panel at the back, so it is covered. The reader hunts for it, or thinks only the parametric method has a truth to compare with. The picture's purpose, comparing each method with the truth, fails in three panels. | major | Draw the dashed true kernel on top of the recovered curve in all four panels, in a contrasting dark color, and label it once in a panel. Fix both the desktop and phone SVGs. | yes: `methods_explainer.py` (zorder=1) and renders |
| 4 | Premise figure, amber bands | **False friend.** A full-height shaded band over a calcium trace usually means a stimulus or drug epoch. Covering the caption, I read three stimulus presentations, each evoking a response. The caption corrects it, but on the phone it sits below the plot and buttons. Zoomed, each band starts 3 s before its event's reference time and ends 9 s after. For the slow event it stops mid-decay, which looks like the event's end. | minor, because the caption does resolve it | Label the bands on the plot ("no spikes"), or use a bracket or arrowhead over each event. | yes: `PremiseFigure.svelte` 69–70 |
| 5 | Caption and body: "every other transient comes from a burst of spikes"; "46 bursts" | To an electrophysiologist a burst is several spikes. Six of the 46 are single spikes. Told to "count the spikes in a burst", I can land on one tick. Only the screen-reader text says "one to 5". | minor | "…comes from a burst of one to five spikes." | yes: simulation run |
| 6 | "a later burst rides on its tail" | The slow-event view shows two later groups on the tail: five spikes at 436 s and one at 447 s. | minor | "later spikes ride on its tail", here and in the screen-reader text. | yes: simulation run and zoom |
| 7 | "Give this trace to a method that assumes every calcium event came from a spike…" | (a) It reads as someone else's method. The reader may infer that Colonel Kernel's own methods avoid the assumption. They do not; the tool adds the fit check. (b) It reads as something to try, but I found no way in `src/` to load this trace into Tab 2. | minor | "Every recovery method here assumes that calcium comes from spikes. On this trace they still return a believable kernel." First confirm the quarter/90% figures hold for whichever methods that names. | partly: (b) by search of `src/`; (a) is a reading |
| 8 | First-run step 5 "Ready for real data? Take the template below…", and "The template is a small working recording" | The template is synthetic, built from a known kernel, and the page never says so. Next to "real data", "ROIs" and "high K⁺", a reader will take it for a real recording. The premise figure is careful to say "simulated"; this is not. | minor | "The template is a small simulated recording (…)". Step 5: "Want to use your own data? Try the simulated template first…" | yes: `template-facts.js` (TRUE_KERNEL, SEED) |
| 9 | "watch the loop work"; "Once you have seen the loop work" | "The loop" is never introduced. | minor | "to see a kernel come out"; "Once that works, paste…" | yes |
| 10 | Tab name "Convolution"; ⊛ in the second figure | The page never says in words what convolution is. "What it does" describes it without naming it. The desktop figure labels ⊛ "convolve"; the phone figure has a bare ⊛. | minor | Add to "What it does": "Adding up one kernel per spike this way is called convolution." Label ⊛ on the phone figure. | yes: both renders |
| 11 | Second figure, title and footer | "Four ways to ask if there is a calcium kernel" does not match the page, where the methods *recover* one. "A real kernel should make all four roughly AGREE" drops the STA exception stated just above it. Someone saving the figure takes away the stronger claim. | minor | Title: "Four ways to look for the calcium kernel". Footer: "If one kernel fits, all four should roughly agree (the STA blurs when spikes crowd)." | yes |
| 12 | Second figure, capitals | MEASURE, ONE, KERNEL, ANY, AND, AGREE and the all-caps method names shout beside a calm, sentence-case page. | minor | Sentence case; bold for emphasis. | yes |
| 13 | "What the file has to contain" (collapsed) | "Targeted cell" (targeted by what?) and "drug wash-in" are undefined. "Regions under 12 minutes are flagged" is unexplained, and the template's own regions are 1 minute each. A first-time user may take a flag as a failure. | minor | "the targeted cell (the one whose spikes you recorded)"; add "the template's short regions will be flagged; that is expected". | yes for the text and durations; I did not load the template to see the flag |

## Per-section verdict

| Section | Terms first used | Defined there? | Cold reader follows? |
|---|---|---|---|
| Header | Convolution, Kernel recovery, Spike inference | No; explained further down | yes, as navigation |
| Premise figure | dF/F₀, transient, burst, spike-free event | Field vocabulary except "burst" (#5) | yes, after reading the caption (#4) |
| Opening sentence | kernel | Yes | yes, but the requirement is missing (#2) |
| The problem, in one trace | variance explained | Adequate for this reader | **no at one sentence** (#1); otherwise yes |
| What it does | four checks | Listed in plain words | yes |
| The idea in one picture | STA, free-vector, parametric, shaped, ⊛ | All but ⊛ on phone | yes, except the dashed line (#3) |
| Methods card | none | n/a | yes |
| The three tabs | flagship | Plain English | yes |
| Your first run | the loop | No | yes, steps 1–4; step 5 misleads (#8) |
| Bring your own recording | paired ephys, ROI, time region, high K⁺ | Field vocabulary; "region" only in the collapsed part | yes |
| File specification | targeted cell, drug wash-in | No (#13) | mostly |
| Privacy, footer | none | n/a | yes |

No section reaches the threshold of three undefined terms.

## What a cold reader sees, panel by panel
- **Premise trace:** a noisy green line with many small sharp peaks and three much-noticed ones inside amber bands, the middle one towering.
- **Spike strip:** a barcode of ticks under the peaks, with none inside the bands. It is a true raster, so the idiom is honest.
- **Equation row:** ticks, combined with an unknown bump, give a wavy blue trace.
- **Free-vector:** a noisy bump starting at zero.
- **Parametric:** a smooth green bump slightly wider than a dashed one.
- **Shaped:** a nearly smooth orange bump.
- **STA:** a smooth gray bump over a pale cloud of snippets.

All panels are readable. The only one whose key fails is in #3.

## Checked and clean
- "Simulated, not a recording" leads the caption.
- "We have seen events like these in a real recording" claims no cause and lists the alternatives.
- "Agreement is a consistency check, not proof" is clear.
- No foreign settings: US spelling, dates and SI units throughout.
- The privacy statement reads as intended.

## Outside this artifact
First-run step 4 sends a newcomer to Tab 2, where the promised "four checks" appear as "§3 checks", with "full-latent R²", "acausal ratio", "reported, not gated" and "§3 decoupling". The § numbers refer to an internal document. The home page's plain names for the checks do not carry over, so a reader who followed this page well is likely to get lost there.
