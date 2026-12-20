GRANT 10 MISMATCH — missing Grep, Glob; holds Edit, Write, Agent, MCP tools (forbidden; none used. No project file modified; scratch only in role-10/)

# Role 10, "Ship It": Tab 0, round 4

**Verdict:** no blocking findings, one major, six minor. At the three specified phone sizes and all six desktop widths, in both schemes, nothing overlaps or is clipped in the page or the figures. The major finding is at phone widths of 360 px and below, where the new "no spikes" labels collide.

**Renders.** I used the live build at localhost:4322 in Chrome. Files are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r4/role-10/shots/`.
- `dWWW-scheme-*` is desktop and `pWWW-scheme-*` is phone. Suffixes: `first`, `full`, `z-full` (whole trace), `z0`/`z1`/`z2` (jump buttons 1–3), `drag-wide`.
- `S-*` are contact sheets and figure renders, `E-*` are edge zooms, `N-*` are extra-narrow phones, `B-*` are page bottoms.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | Premise figure, whole-trace view, phones ≤ 360 px wide | The first two "no spikes" labels collide. Gap between labels 1 and 2: **−16.5 px at 320, −7.2 at 344, −0.9 at 360**, +2.2 at 368, +4.9 at 375. At 360 it reads "no spikesno spikes"; at 320 the words overprint. This is the first thing on the page, and 360 is a common Android width. Measured with this Mac's system font; Android's font will shift the numbers slightly. | major | In the `Plot.svelte` label hook, measure all visible labels first. If neighbors are closer than about 6 px, use a smaller font, drop to a second row, or skip labels in the whole-trace view (the caption key still explains the shading). Re-test at 320, 344 and 360. | yes: `N-320.png`, `N-360.png`, intercepted `fillText` coordinates |
| 2 | Premise figure, 375×553, whole trace and "slow event" | The slow event's peak touches the underside of its "no spikes" label. Text stays legible. Labels 1 and 2 are only 4.9 px apart, so they nearly read as one phrase. Clear at 393 and 430. | minor | Set headroom in pixels rather than as a fraction: `yFixed` adds `2 * pad` (12% of range), which is too little on a 203 px band. Reserve about 22 px. | yes: `S-crop375.png` |
| 3 | Premise figure, zoomed inside a shaded region (about 417–421 s) | The label is centered on the whole region, not its visible part, so it sits about three quarters of the way across a fully shaded plot. Not clipped. | minor | In the `labelCenter` branch, clamp `xa`/`xb` to `L`/`R` before averaging. | yes: `E-light-3.png`, `E-dark-3.png` |
| 4 | Fit figure, `alt` text, `Help.svelte` line 106 | Alt says "Two panels" and "Bars below". The figure has three lettered panels, and the caption uses A, B, C. | minor | "Three panels. A: the kernel… B: the trace predicted… C: the share of variance explained…" | yes: source against `S-fig-fit.png` |
| 5 | Still image `premise_sim.png` | Its three panels have no letters. "No spikes" appears only in the title wording, not on the shading, unlike the live figure. The second brief event has no zoom panel. Axes are named with units, and the two zooms share y-limits with the top panel. | minor | Add A/B/C and the on-shading label in `premise_figure.py`. | yes: opened PNG |
| 6 | Explainer, phone version, at 375 px | Smallest text (axis titles and ticks, 10 pt source) renders at about **8.5 px**; the fit figure's ticks at about 8.9 px. Sharp but small. Pinch zoom works. "Open full size" opens the *desktop* SVG per the 1440-wide markup; I did not check its target on a phone. | minor | Raise `small` from 10 to about 11.5 in the phone `card()` call, if the layout allows. | yes: 317 px content width / 499 px natural width × source size |
| 7 | "What the file has to contain" table, opened, at 375 px | The Contents column is squeezed to about 80–85 px, so each cell is a tall ribbon of 2–3 words per line. Nothing overflows. | minor | Below 640 px, stack each row: sheet name and required tag on one line, contents beneath. | yes: `S-bottom.png` |

## Per-panel table

Boxes are CSS px; % is of viewport width.

| Item | Render checked | Rendered box | Overlap / clipping | Axes, keys, letters | Result |
|---|---|---|---|---|---|
| Header row, desktop | `d*-first` | one row at all six widths | none | n/a | pass |
| Header row, phone | `p*-first` | one row; tabs scroll sideways with a fade | later tabs run past the edge by design | n/a | pass |
| Premise, 900 | `S-d900-dark`, `-light` | card 852×712 (95%), trace 822×400 | none in whole, 3 jumps, drag | dF/F₀, spikes, time (s); swatch in caption | pass |
| Premise, 1090 | `S-d1090-*` | 1042×834 (96%), trace 1012×520 | none | same | pass |
| Premise, 1280×720 | `S-d1280-*` | 1232×634 (96%), trace 1202×320 | none; all text visible, card's bottom edge at the fold | same | pass |
| Premise, 1440 | `S-d1440-*` | 1280×814 (89%), trace 1250×500 | none | same | pass |
| Premise, 1920×1080 | `S-d1920-*` | 1280×834 (**67%**), trace 1250×520 | none | same | pass; 320 px empty each side |
| Premise, 2560 | `S-d2560-*` | 1280×834 (**50%**) | none | same | pass; 640 px empty each side (role 9's call) |
| Premise, 375×553 | `S-phone-*`, `S-crop375` | 343×626 (91%), trace 325×203 | peak touches label | same | finding 2 |
| Premise, 393×659 | `S-phone-*` | 361×712 (92%), trace 343×309 | none | same | pass |
| Premise, 430×740 | `S-phone-*` | 398×773 (93%), trace 380×390 | none | same | pass |
| Premise, 320 / 360 (extra) | `N-320`, `N-360`, light only | not measured | labels collide | same | **finding 1** |
| Label at plot edges | `S-edge` (1440, both schemes) | n/a | clamped inside the plot, never cut | n/a | pass; finding 3 |
| Fit figure, desktop | `S-fig-fit`, `d*-full` | image 860×451: 79% at 1090, 67% at 1280, 60% at 1440, 45% at 1920; 852×447 (95%) at 900 | none | A/B/C lettered; A and B axes named with units; C bars labeled directly; legends in color | pass; finding 4 (alt) |
| Fit figure, phone | `S-fig-fitp`, `S-p*` | 343×587, 361×619, 398×684 (91–93%) | none; "no spikes" just fits its shading | same | pass; finding 6 |
| Explainer, desktop | `S-fig-exp`, `d*-full` | 1120×799: 88% at 1280, 78% at 1440, 58% at 1920; 1042×744 at 1090; 852×610 at 900 | none | axes labeled; dashed and pale lines both explained; panels named by title, and the text uses those names | pass |
| Explainer, phone | `S-fig-expp`, `S-p*` | 343×1001, 361×1057, 398×1171 | none | same | finding 6 |
| Still image | `premise_sim.png` | 1320×740 px file | none | unlettered | finding 5 |
| Rest of page, desktop | `S-fd`, `S-fl`, `S-bottom-desk` | text column, cards | none | n/a | pass |
| Rest of page, phone | `S-p*`, `S-bottom` (details opened) | no horizontal overflow | none | n/a | finding 7 |

**Y-axis consistency.** Every zoom state keeps the same y-range. Fit panels A and B differ (kernel versus trace), and each has its own labeled axis.

## Build and properties

- **Current:** `dist` was built at 20:15:24. All five embedded figures served live are byte-identical to the snapshot's copies. There are no source changes between 6d07e22 and the snapshot HEAD. My 1440 full-page renders match the packaged dark and light screenshots almost exactly. I could not confirm "newer than every input" from file times, because the snapshot's were all reset to 20:16:04.
- **Requests:** at 1440 dark I read the full request list, and all were same-origin. No console errors or warnings at any of the 18 size/scheme combinations.
- **Properties:** SVG titles name these figures. The PNG carries the correct title and author. The fit SVG deliberately has no date. The page shows "Last updated December 19, 2026".
- **Everything present:** three labels, three shaded bands in both rows, spike ticks, jump buttons, reset, caption key, all three fit panels, all four explainer cards, footer.

## Limits

- Phones were emulated in desktop Chrome, not real iOS or Android.
- I tested the jump buttons on phones, but not pinch or swipe gestures.
- My phone `*-full.png` files repeat the page top near the end. That is a capture limit at 3× scale, not a page defect; I re-rendered the page bottoms separately (375 dark, 393 light, 430 dark). The packaged phone-light screenshot ends correctly; I did not check the end of the phone-dark one.
- I viewed the 1090, 1440 and 2560 zoom states, plus 900 light and 1280 dark, only as reduced contact sheets. I checked label positions there from the measured coordinates (dark scheme).
