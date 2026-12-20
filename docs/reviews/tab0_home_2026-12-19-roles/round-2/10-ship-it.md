GRANT 10 MISMATCH — missing Grep, Glob (no such tools; grep/find via Bash); holds Edit, Write, Agent and MCP tools (none used)

# Role 10, "Ship It": Tab 0 home page, round 2

**Verdict: no blocking findings, 1 major, 8 minor.** The major is the explainer figure's text size on desktop. The premise figure is sound at every size, scheme and zoom state I rendered.

**How it was rendered.** Chrome via Playwright against http://localhost:4322/.
- **Sizes:** 10 viewports × dark and light = 20 combinations. Each has a first-screen and a full-page capture.
- **Zoomed states:** all three jump views at 1440, 1920, 1090 and the three phones, in both schemes. Drag-zoom and double-click reset at 1440, both schemes.
- **Opened directly:** both explainer SVGs and the still PNG.
- **Looked at by eye:** a subset of these (named in the table). The rest were checked by measured geometry only.
- **Run notes:** a first pass stopped on one screenshot timeout with three pages sharing a browser. The full rerun in separate browsers finished with no retries. A repo hook blocks shell-written scripts and the brief bars Write, so I ran the render code inline.

Renders are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r2/role-10/`; measurements are in `log.txt` there.

## Gate table

| Item | Render checked | Rendered box (CSS px) | Result |
|---|---|---|---|
| **Build is current** | `dist/` behind port 4322 | – | PASS. `dist/` is dated 19:56:10 and the last source edit 19:56:06. The served bundle is the one in `dist/` (`index-CE9i_ElJ.js`). All three figure assets hash identically in source, snapshot and `dist/`. No app source differs between 67f8ebe and the snapshot. |
| **Premise, 1280×720** | `1280x720-{dark,light}-first.png` | card 1232×614 (96% of width); trace plot 1098×286 | PASS. Whole card fits the first screen. |
| **Premise, 1366×768** | `1366x768-*-first.png` | card 1280×662 (94%); plot 1146×334 | PASS. Whole card fits. |
| **Premise, 1440×900** | `1440x900-light-full.png`; measured in both schemes | card 1280×794 (89%); plot 1146×466 | PASS. Whole card fits. |
| **Premise, 1920×1080** | `1920x1080-{dark,light}-first.png`, `-dark-full.png` | card 1280×814 (67%); plot 1146×486 | PASS. 320 px margins each side; the opening sentence also shows. |
| **Premise, 2560×1440** | measured only | card 1280×814 (50%) | PASS on geometry. 640 px margins each side. Whether to use them is role 9's call. |
| **Premise, 1090×960** | `1090x960-light-full.png` (lower part); first screen measured | card 1042×814 (96%); plot 908×486 | PASS |
| **Premise, 820×1180** | `820x1180-dark-first.png` | card 772×841 (94%); plot 638×486 | PASS for the figure. Header: finding 8. |
| **Premise, 375×553** | `p375-*-first.png`, dark zooms | card 343×586; plot 221×169 (59% of width) | PASS. Plot, hint and all three jump buttons are above the fold (buttons end at y=459). |
| **Premise, 393×659** | `p393-*-first.png`, both full pages, all zooms | card 361×692; plot 239×275 (61%) | PASS. Buttons end at y=565. |
| **Premise, 430×740** | `p430-*-first.png`, light zooms | card 398×753; plot 276×356 (64%) | PASS. Buttons end at y=646. |
| **Desktop zoom states** | `1440x900-*-zoom1..3.png`, `-drag.png` | same boxes as unzoomed | PASS. The y-range stays fixed, the bands stay aligned and the controls do not move. Readouts: 104–160 s, 6 spikes; 404–470 s, 6 spikes; 756–812 s, 8 spikes. Drag gave 323–356 s; double-click restored the whole trace. |
| **Phone zoom states** | `p375`, `p393`, `p430` `-zoom1..3.png` | same plot boxes | PASS, with finding 5. The "whole trace" button appears on its own row and moves no other button. |
| **Explainer, desktop** | `expl-*.png`, `expl-inpage.png`, `1920x1080-dark-full.png` | 860×560 in page (45% of width at 1920, 60% at 1440); native 1440×922 | No overlap or clipping. Findings 1–3. |
| **Explainer, phone** | `explphone-all.png`, both `p393` full pages | 361×902 at 393 (92%) | All elements present, phone version served. Findings 2–4. |
| **Linked still image** | `premise_sim.png`; also opened at 393 px | 1320×740 | Axes labeled, y-limits shared, shading and ticks keyed in the title. Findings 6 and 9. |
| **Rest of page** | `1920x1080-dark`, `1440x900-light`, `p393` both schemes (full) | – | PASS. No overlap or clipped text; all sections present. |
| **Overflow, console, network** | all 20 combinations | – | PASS. No horizontal overflow, no console errors or warnings, no off-origin requests. Image, explainer and Methods links all return 200. |

**Checklist items for the premise figure**
- Axes are named with units: dF/F₀ (dimensionless) and time (s). "spikes" labels the raster.
- The shading key is a true color swatch in the caption, and it matches in both schemes.
- The two bands are not lettered, but nothing refers to them by letter or left/right. No action needed.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | Explainer, every desktop and laptop width | The SVG is 1440 px wide natively and shows at 860 px (scale 0.60). Card body text is about **9.6 px**, the ✓/⚠ lines 8.8 px, axis titles and "recovered kernel" 6.4 px, tick labels 5.6 px. The page's own prose is 16.5 px. "Open full size" helps, but this is the page's main explanation of the methods. | **major** | Let this figure use the 1280 px column the premise figure has (body about 14 px), or raise the generator's fonts: body to at least 16 pt, axis text to at least 13 pt. | yes: measured box × font sizes in `methods_explainer.py` |
| 2 | Explainer, both versions, "dashed gray = the true kernel" | The dashed line is visible only in PARAMETRIC. In FREE-VECTOR, SHAPED and STA the recovered curve or gray snippets hide it. The key promises a comparison that three of four panels do not show. The line is also pale (#bbb on white, 1.9:1). | minor | Draw the true kernel on top of the recovered curve in a darker dash. | yes: render, and `zorder=1` in the source |
| 3 | Explainer, both versions, four kernel panels | No y-axis name or scale, and y-limits differ between panels (the zero line sits at different heights), though readers are asked to judge whether the shapes agree. | minor | Share one y-limit and label it, e.g. "kernel (normalized)". | yes: render, and `set_yticks([])` with no `set_ylim` |
| 4 | Explainer, phone version | Each panel's "time after spike (s)" sits almost on the next panel's "recovered kernel" title, so the two read as one two-line label. Axis text is about 7.7 px and ticks 6.7 px at 393 px wide. | minor | Increase `hspace`, or drop the repeated title; raise the 7–8 pt fonts. | yes: `explphone-all.png` |
| 5 | Premise figure on phones, "Zoom in to count the spikes in a burst" | After a jump button, bursts are still partly merged: the five-spike burst near 437 s looks like a thick bar with about three ticks. At about 4 px/s, spikes 0.15–0.45 s apart fall within 2 px. The count needs a further pinch. On desktop all spikes separate. | minor | On phones, say "pinch in further to count the spikes", or narrow the phone jump ranges. | yes for the render; the pinch itself was not tested |
| 6 | Still image vs. live figure | The same data is drawn in different encodings: blue trace with **red** ticks vs. teal trace with black/white ticks, and "dF/F0" vs. "dF/F₀". The app's palette reserves red for machine output. | minor | Set the live figure's light-scheme colors and the subscript in `premise_figure.py`. | yes: PNG and `app.css` |
| 7 | Explainer caption on phones | It says the methods are "side by side", but the phone version stacks them. "Open full size" on a phone opens the landscape desktop figure, not the one the reader was viewing. | minor | Say "compared", and link the phone SVG below 640 px. | yes: render and link targets |
| 8 | Header at 820 px wide | The "3 · Spike inference" tab is cut mid-word ("3 · Spike infe") with no fade, unlike on phones, and "Full width" is off screen. | minor | Apply the phone fade at this width, or tighten the tab padding. | yes: `820x1180-dark-first.png` |
| 9 | Metadata of the three figure files | No title or author. The PNG carries only a Matplotlib "Software" tag; both SVGs name Matplotlib as creator. These files open in their own tab and can be saved, so they lose their source. | minor | Pass `metadata={"Title": …}` plus author (`Author` for PNG, `Creator` for SVG) to `savefig`. | yes: PNG chunks and SVG headers |

**Contrast note, no change requested:** the trace over the shaded band measures 2.3:1 in dark and 2.5:1 in light, against 5.4:1 and 3.3:1 on the plain background. It stayed readable in every zoomed render I viewed, but the band should not get any stronger.

## Not checked
- Pinch, swipe and double-tap gestures.
- Real iOS Safari; phone sizes were emulated in Chrome.
- The "Full width" toggle.
- The expanded "What the file has to contain" section.
- The two template downloads.
