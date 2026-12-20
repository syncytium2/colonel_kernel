# Role 0, follow-up verifier: Tab 0 after the round 3 repairs (snapshot 44b26e4, page at 6d07e22)

**Verdict: not clean yet. No blocking problems. One new major, 5 new minors, and one older Tab 2 bug.**
- All five round 3 majors on the page are fixed.
- The sixth, the Rupprecht attribution, is fixed in `methods.html`; its FOUNDATIONS half is open.
- **The major is a false statement added by a repair.** The fit figure's caption calls the small rise before the second burst "noise". It is leakage from the spike-free events.

I recomputed from a scratch copy of the snapshot's `core/` (tests: 283 passed, 0 failed) and drove localhost:4322 in Chrome. The served SVGs, PNG and `methods.html` are byte-identical to the snapshot. There were no off-origin requests and no console errors.

## 1. Round 3 findings

| Role-# | Finding | Status | Evidence |
|---|---|---|---|
| 1-1 | Workbook gives two kernels, checks hidden | fixed | New text says so; confirmed live (claim h) |
| 1-2 | Negative R² unexplained | fixed | Step 5 text; live R² below zero |
| 1-3 | Cause list differs from FOUNDATIONS | partly fixed | Page adds neuropil. FOUNDATIONS is not in the diff and lacks the missed spike and movement |
| 2-1 | Rupprecht 2021 not credited (major) | partly fixed | In Methods §14. FOUNDATIONS §9 "The gap is real" unchanged (owner's edit) |
| 2-2 | Spike-inference tools unnamed | fixed | Tab 3 card names CASCADE, MLspike, OASIS |
| 2-3 | `deconvreg` description incomplete | partly fixed | Reworded, but the new contrast is also wrong (claim j) |
| 3-1 | "Four times" has no basis | fixed | "the transient from a single spike", page and README |
| 3-2 | Trace color differs in the explainer | fixed | Now teal #2a9d8f, both layouts |
| 3-3 | Cause list vs FOUNDATIONS | partly fixed | Same as 1-3 |
| 3-4 | "Above the tabs"; slider vs dial | partly fixed | No "above the tabs" left in `src`. The app still says "dial", the page "slider" |
| 3-5 | Two revision dates in Methods | fixed | December 19, 2026 in header, footer and JSON-LD |
| 4-1 | Kernel nearly right, lesson unstated (major) | fixed | "even close to the true one. The mistake would be…" |
| 4-2 | Negative R² on the step 5 path (major) | fixed | As 1-2 |
| 4-3 | Slider also fades spike-driven calcium | fixed | "It swaps…" |
| 4-4 | Only the fit catches the violation | fixed | New sentence about the STA |
| 4-5 | "Harmless" too strong | fixed | "not the kernel's fault" |
| 4-6 | Favorable draw | fixed | "With other spike times…" |
| 4-7 | "Most of this trace" | fixed | "Most of the transients" |
| 4-8 | Neuropil and motion missing | fixed | Both added |
| 5-1 | "That outline" (major) | fixed | Sentence rewritten |
| 5-2 | "That average"; methods unnamed (major) | fixed | Named and defined |
| 5-3 | Same point repeated (major) | fixed, by the alternative offered | Caption sentence kept; paragraph 3 now adds to it |
| 5-4 | Imperative joined to a result | fixed | Rewritten |
| 5-5 | "Shows you both"; flourish | fixed | Rewritten |
| 5-6 | Mixed list | fixed | Now parallel |
| 5-7 | Tabs described twice | not fixed | Both descriptions remain |
| 5-8 | 50-word sentence | fixed | Split |
| 5-9 | Text repeats the figure's bottom line | partly fixed | "Also check" cut; "should roughly agree" still in both |
| 5-10 | Step 5 syntax; AP undefined | fixed | Both |
| 5-11 | "Two things from you", ephys, em dash | fixed | Upload sentence kept, as allowed |
| 5-12 | Privacy said four ways | not fixed | Text unchanged |
| 5-13 | "Rules that will bite you"; blanks repeated | partly fixed | Retitled and reworded; the blank-cell rule is still in both places |
| 6-1 | Negative R² | fixed | As 1-2 |
| 6-2 | STA window ±1 s | partly fixed | Stated, but overgeneral (claim d); the figure still draws the STA from −2 to 5 s |
| 6-3 | STA default undocumented | partly fixed | In Methods §7. FOUNDATIONS line 863 still says `STAwin = 2 s` |
| 7-1 | Protocol minutes typed by hand | not fixed | Still literals in `BringYourData.svelte` |
| 7-2 | Tab 2 readout duplicates `recoverRegion` | not fixed | No change; predates the page |
| 7-3 | Fit window hard-coded | fixed | Assertion added |
| 7-4 | "Computes nothing" comment | fixed | Reworded |
| 7-5 | Kernel formula repeated in the explainer | not fixed | `ca` still has 1.5 and 0.25 inline |
| 8-F1 | Bands read as a stimulus (major) | fixed | "no spikes" on each band at 1440 and 375, and in panel B |
| 8-F2 | "Adding" is wrong | fixed | "swaps" |
| 8-F3 | Default method unnamed | fixed | "(free-vector)" |
| 8-F4 | "True" has no referent | fixed | Caption, A |
| 8-F5 | Rise before the burst unexplained | **not fixed; now explained wrongly** | Claim e |
| 8-F6 | Each tick is a whole burst | not fixed | No caption change |
| 8-F7 | Kernel undefined in the caption | fixed | Gloss added |
| 8-F8 | AP not expanded | fixed | Step 5 |
| 8-F9 | "That outline" | fixed | As 5-1 |
| 8-F10 | "Beat the Colonel" tab unmentioned | not fixed | Still appears on Tab 2 |
| 9-1 | No measure of fit in the figure | fixed | Panel C |
| 9-2 | Three outlines side by side | not fixed | Optional |
| 9-3 | "What it does" has no picture | not fixed | Optional |
| 9-4 | No picture of the file layout | not fixed | Optional |
| 10-1 | Width button does nothing on Tab 0 | fixed | Absent on Tab 0, present on Tabs 1 to 3 |
| 10-2 | Phone legend touches the band | fixed | Handles now clear it |
| 10-3 | Phone "Shaped" text near the axis label | fixed | Shortened to "penalties can bias it" |
| 10-4 | Trace contrast over the bands | partly fixed | By calculation, 2.33 → 2.75 dark and 2.53 → 2.72 light; still under 3:1 |
| 10-5 | Phone tabs hidden | not fixed | At 375, Tab 2 is off screen |
| 10-6 | File table narrow at 375 | not fixed | No layout change in the diff |
| 10-7 | No panel letters | fixed | A, B, C |
| 10-8 | Trace color | fixed | As 3-2 |
| 10-9 | Still image: missing y label, letters | partly fixed | dF/F₀ added; no letters |
| 11-1 | Cost step missing (major) | fixed | "The mistake would be to conclude…" |
| 11-2 | Kernel undefined in the caption | fixed | As 8-F7 |
| 11-3 | Pitch interrupts the problem | fixed | "the simulated trace above" |
| 11-4 | Tab description split | not fixed | Order unchanged |
| 11-5 | Heading misstates the section | fixed | "Four estimates that should agree" |

## 2. New claims

| Claim | Verdict | What I ran |
|---|---|---|
| a. Kernel "even close to the true one" | **holds** | Peak 0.0205 vs 0.019; lag 0.5 vs 0.6 s; decay 2.1 vs 2.7 s. RMS error over 0–5 s is 13% of the true kernel (7% without the events) |
| b. Other spike times can distort the kernel | **holds** | 300 seeds: median error 20% with the events, 7% without. Error above 50% in 30 of 300 with, 0 of 300 without |
| c. STA nearly the same; the fit shows the problem | **holds** | ±1 s: peak at 0.9 s both ways, 0.0203 vs 0.0210, largest difference 0.0007. Also nearly the same at ±2 and ±3 s. R² 0.24 vs 0.92. The STA rests on 5 of 139 spikes |
| d. Default STA is ±1 s; "checks the rise and the peak, not the decay" | **window correct; conclusion overgeneral** | On this trace the STA ends at 87% of its peak. On the page's own template (CSV) it has fallen to 16% by 1 s, so it does cover much of the decay |
| e. Rise before the second burst "is noise" | **FALSE** | See problem 1 |
| f. 24%, 76%, 92% | **holds** | 0.2371, 0.7558, 0.9163 |
| g. "Swaps"; R² often below zero | **holds** | Code: `(1 − mix) · AP-linked + events`. Four live draws: 0.89–0.92 at 0; all negative at 0.5 and 1.0; minimum −1.29. R² = 1 − SSres/SStot, so the gloss is right |
| h. Double-clicking a region shows fit and checks | **holds** | Desktop baseline R² 0.9876 and high K⁺ 0.8955, with prediction and checks. Double-tap at 393 px also brought up the R² readout |
| i. Rupprecht 2021 sentence; 0.25 to 3 s | **holds** | Nature caption: "regularized linear deconvolution of calcium traces based on spike times… tested with the variability of the kernel across the recording". Slider min 0.25, max 3, default 1. I read the caption, not the paper's Methods |
| j. `deconvreg` "searches for it from a noise-power setting and a range" | **true by default, false as a contrast** | MathWorks (Wayback copy): if `lrange` is a scalar, "the algorithm assumes that lagra is equal to lrange". So `deconvreg` can also set the strength directly |

The brief calls (j) the last sentence of the `deconvreg` description. In the file the last sentence is the Rupprecht one, so I checked both.

## 3. New problems

**1. MAJOR. Fit figure caption, B (`Help.svelte`): "the small rise in the prediction before the second burst is noise in the part of the kernel that precedes the spike."**
The location (pre-spike part of the kernel) is right; the cause is wrong. Mean predicted rise, 431.5–436.4 s:

| Trace | Mean rise (dF/F₀) |
|---|---|
| As shown | 0.0041 |
| Events, no measurement noise | 0.0042 |
| Noise, no events | −0.0002 |
| Slow event only, no noise | 0.0053 |
| 200 noise redraws, with events | 0.0042 ± 0.0004 (minimum 0.0029) |
| 200 noise redraws, without events | −0.0001 ± 0.0004 |

Only the jaggedness is noise. The rise is the recovery assigning event calcium, mostly the slow event's, to later spikes. It is the problem this page teaches, so calling it noise tells readers to dismiss real evidence of it.
*Fix:* "…the small rise in the prediction before the second burst is calcium from the spike-free events, mostly the slow one, that leaked into the part of the kernel before the spike." Panel A starts at −2 s, so most of that part is not drawn; consider starting it at −5 s.

**2. Minor. "So it checks the rise and the peak, not the decay" (`Help.svelte`; same claim in Methods §7).**
This depends on the indicator. It is wrong for the template the reader is told to load.
*Fix:* "…so with a slow indicator, as in the trace above, it checks the rise and the peak but little of the decay." Change Methods to match.

**3. Minor. Methods §14, item 2, the `deconvreg` contrast.**
*Fix:* "The tool sets the regularization strength directly with a slider; by default `deconvreg` searches for it within a range, given a noise power, though it also accepts a fixed value."

**4. Minor. FOUNDATIONS.md now disagrees in three places.** These are owner's edits, since it is canonical.
- Line 863: `STAwin = 2 s`, against a stated default of 1 s.
- §3 cause list: lacks the missed spike and movement.
- §9 "The gap is real": does not name Rupprecht 2021.

**5. Minor. Band labels at 375 px.** "no spikes" for the first two events sit about 4–5 px apart and read as one phrase, "no spikes no spikes". Nothing overlaps at 375. I did not test narrower screens.
*Fix:* a smaller label font on phones.

**6. Minor. "Dial" vs "slider".** The round edited the Tab 2 tooltip and the Tab 3 note but kept "dial"; step 5 says "slider".
*Fix:* use "slider" in both.

**7. Minor, older bug, not caused by this round. Tab 2's region names are not drawn after a workbook loads.**
`Plot.svelte` attaches the label hook only if regions exist when the plot is built, and Tab 2's plots are built on the Tab 1 signal first. I logged canvas text: no labels after loading or after toggling width. "baseline" and "high K+" appeared only after a light/dark switch forced a rebuild. The shading and the sidebar key still identify the regions.
*Fix:* always attach the hook; it already returns early when there are no regions.

## Regression checks that passed
- **Label alignment change.** When Tab 2's labels do draw, they are left-aligned just inside their region. Only Tab 2 and the premise figure pass `regions` to `Plot`, so Tabs 1 and 3 are unaffected.
- **Centering.** Tab 0 labels are centered on their bands in the whole-trace view and the slow-event zoom.
- **Width button.** Hidden on Tab 0 only.
- **Overflow.** No page-level horizontal overflow at 375 or 393.
- **README.** Agrees with the page on the new claims.

## Not checked
- The figure generators were not re-run. I compared panel C's numbers and the served files, not a fresh export.
- Real iOS Safari, the deployed site, the 430 px phone, and laptop or tablet widths in the live build.
- The premise labels in dark mode, beyond the supplied desktop and phone screenshots.
- The expanded "What the file has to contain" section was read in source only.
- For findings marked not fixed on layout (10-5, 10-6), I relied on the diff plus one 375 px capture.
- The Rupprecht paper's Methods section.

Scripts and captures are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r4/role-0/`: `t.mjs` (claims a–f), `e.mjs` (noise test), `d.mjs` (template STA, contrast), `live.mjs`, `live2.mjs`, `live3.mjs` (browser). In `live.out`, the "after dblclick undefined" lines are my script clicking the wrong plot; `live2.mjs` is the valid test. No project file was changed.
