GRANT 10 MISMATCH — missing Grep, Glob; holds Edit, Write, Agent, Skill, ToolSearch, MCP tools

This was a fallback spawn. I used only Read and Bash, modified no snapshot or project file, and wrote only to the scratch folder below. The run was interrupted once by a session restart and then resumed.

**Verdict: 0 blocking, 5 major, 8 minor.** The build is current, nothing overlaps or runs off the page, and every element the source implies is present.

**Renders.** All are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch/role-10/` (abbreviated `R/`), taken in Chrome from http://localhost:4322/. They cover 6 viewports (1440×900, 1090×960, 800×900, 375×553, 393×659, 430×740), each in dark and light. For every one I captured the first screen, the full page, the figure and the 3 jump-zooms, plus a drag-zoom on the three non-phone sizes. I generated all of these and measured their geometry by script. I opened the subset named in the table.

Capture caveat: my 3× phone full-page images exceed 16,384 px and wrap at the bottom. That is a capture artifact, not a page defect. I checked the page bottom from 1× `end-*` renders and the snapshot's `phone-dark-full.png`, which is intact.

## Table

| # | Panel / section / viewport | Render checked | Rendered box (CSS px, % of viewport width) | Result |
|---|---|---|---|---|
| 0 | Build currency | Served page, DEPLOYED.md, git | n/a | PASS. The served bundle `index-DVy-0gIK.js` is the one recorded for 353c163. `src/` and `index.html` are identical between 353c163 and the snapshot HEAD. `premise_sim.png` (Jul 31) predates the last edit to `premise-sim.js` (Aug 18), but its counts (139/46/3) and peaks match the current simulation. |
| 1 | First screen, desktop 1440×900 | `R/desktop-dark-first.png`; light in `R/S_desk_first.png` | Card 860×894 (60%); trace canvas 830×500; raster 830×136 | Plot, jump buttons and caption all fit. F1, F5, F8, F9 |
| 2 | First screen, laptop 1090×960 | `R/S_desk_first.png` (dark) | Card 860×914 (79%); trace 830×520; raster 830×136 | Fits. Same flags as row 1 |
| 3 | First screen, 800×900 | `R/S_desk_first.png` (dark) | Card 752×891 (94%); trace 722×500; raster 722×136 | Figure fits. Tab 3 is clipped and "Full width" is off-screen inside the scrolling nav. F10 |
| 4 | First screen, phone 375×553 | `R/S_phone_first.png` (dark) | Card 343×786 (91%); trace 325×203; raster 325×128 | Jump buttons end at y=459 of 553. F1, F10 |
| 5 | First screen, phone 393×659 | `R/p393-light-first.png` | Card 361×872 (92%); trace 343×309; raster 343×128 | Jump buttons end at y=565 of 659. F1, F10 |
| 6 | First screen, phone 430×740 | `R/S_phone_first.png` (dark) | Card 398×913 (93%); trace 380×390; raster 380×128 | Jump buttons end at y=646 of 740. F1, F10 |
| 7 | Calcium band | `R/desktop-dark-first.png` and zooms | As above | Axis named "dF/F₀" (dimensionless). Y range is identical in every zoom, as the caption says. F1 |
| 8 | Spike band | Same | As above | Shared x-axis "time (s)". Plot areas align with the calcium band. F8 |
| 9 | Zoom: brief event 1 | `R/desktop-light-zoom-brief_event_1.png`; `R/S_phone_zoom.png` (375) | Unchanged | Event shaded, no ticks under the shading; readout "104–144 s · 5 spikes · 1 shaded". The comparison transient is cut off at the right edge. F4, F7 |
| 10 | Zoom: slow event | `R/desktop-dark-zoom-slow_event.png`; `R/S_phone_zoom.png` (393); `R/S_desk_zoom.png` (800) | Unchanged | Shading covers the onset only; the later burst sits outside it. Readout "404–470 s · 6 spikes · 1 shaded" |
| 11 | Zoom: brief event 2 | `R/S_desk_zoom.png`; `R/S_phone_zoom.png` (430) | Unchanged | Clean; a full spike-driven transient is in frame |
| 12 | Drag zoom, double-click reset | `R/S_desk_zoom.png`; script readout | Unchanged | Both work |
| 13 | Touch: pinch, swipe, double-tap | Script readout at 375, 393, 430 (simulated touch; screenshots not opened) | Unchanged | All three work as the hint says. The body text does not match. F3 |
| 14 | Linked "rendered figure" | `src/lib/assets/premise_sim.png`, opened directly | 1320×740 px native | Axes labeled and y shared across panels. F2, F6, F9 |
| 15 | Hero, "The problem, in one trace" | `R/S_full_desktop-light.png`, `-desktop-dark`, `-p393-dark`, `-p375-light` | Column 860 | No overlap. F11, F12 |
| 16 | Methods card, "What is this?" | Same four | 860 wide on desktop | No overlap. F11, F5 |
| 17 | "The idea in one picture" | `R/svg.png`; in page in row 15's renders | 860×560 at 1440 (60%); 752×491 at 800; 343×229, 361×240 and 398×264 on phones | No clipping. F6, F9, F13 |
| 18 | "The three tabs", "Your first run" | Row 15's renders | 3 columns on desktop, 1 on phone | All cards present. F5 (light only) |
| 19 | "Bring your own recording", details open | `R/end-dark-393.png`, `R/end-light-1440.png` | 860 desktop, 361 phone | No horizontal overflow at 375, 393, 430 or 1440. F5 |
| 20 | Privacy box, closing link | Same two | 860 / 361 | Present and unclipped. F12 |
| 21 | Links, console, network | Script | n/a | All 5 links return 200. No console errors. All requests same-origin. |
| 22 | Document properties | Served HTML, PNG and SVG metadata | n/a | Page title and description name this tool. The PNG and SVG carry only Matplotlib's software stamp, and the SVG date (2026-07-08) is its own. No template residue. |

## Findings

All are verifiable: yes.

**Major**

- **F1 · Premise figure, all viewports, worst on light phones · The shading has no on-figure label or color key.**
  - The only explanation is "The shaded events" in gray caption text, with no color named and no swatch.
  - In light mode the shading is 1.13:1 against the page (1.85:1 in dark). At 393 px each band is about 3 px wide, and the traces nearly hide it.
  - Fix: add an amber swatch with "no action potentials" beside the plot, or label the three bands directly. Strengthen `--shade-event` in light mode and give the band a minimum pixel width.
- **F2 · `premise_sim.png`, slow-event panel · The shading contradicts the page's caption.**
  - The panel shades about 416–452 s, and red ticks sit inside that span (a burst near 437 s and one spike near 447 s).
  - The page says "The shaded events have no action potentials beneath them." A comment in `PremiseFigure.svelte` rejects exactly this shading because it reads as "the opposite of the claim."
  - Fix: regenerate the PNG with onset-only shading (−3 to +9 s), matching the live figure.
- **F3 · "The problem, in one trace", touch devices · The instruction is wrong on phones.**
  - The text says "drag across the trace" to zoom. On touch a one-finger drag pans, and zoom is a pinch, as the figure's own hint says.
  - Fix: use wording that suits both ("zoom in on the trace, or use the jump buttons"), or switch it with the same media query as the hint.
- **F4 · Jump buttons, 1440 px · The buttons move under the pointer after a click.**
  - "Whole trace" appears and shifts the row 96 px left. After clicking "brief event 1", the pointer rests on "slow event", which takes the hover outline and looks selected while brief event 1 is shown.
  - A second click at the same point jumped to the slow event (readout 404–470 s). Phones do not shift, because the new button wraps to its own row.
  - No button has a selected state (`aria-pressed` is absent).
  - Fix: always reserve the space for "whole trace", and mark the active jump visibly and with `aria-pressed`.
- **F5 · Template download button and accent text · Low contrast.**
  - Dark mode: "Download the template workbook" is 2.64:1 and its subline 2.32:1 (white on light purple). This is the section's primary action.
  - Light mode: the same subline is 3.57:1, and "optional" in the file table is 2.81:1 (3.50:1 in dark).
  - Light-mode purple text is 4.39:1 on white and 3.83:1 on the lilac cards, just under the 4.5:1 guideline for small text.
  - Fix: use dark text on the dark-mode button, remove the subline's transparency, and darken the light-mode accent slightly.

**Minor**

- **F6 · Both static figures · Some marks are unidentified or collide.** In the SVG's PARAMETRIC panel the dashed gray curve has no label, and "rise" is overprinted by the curves. In the STA panel the pale traces and bold line are not keyed. The four recovered-kernel panels have no y-axis label. Fix: label the dashed curve and STA traces, move "rise", and add a y label or "arbitrary units".
- **F7 · Zoom on brief event 1 · The comparison transient is cut off.** The window ends at about 144 s, partway up the next spike-driven rise, so the shape comparison the text asks for is not visible. Brief event 2 shows a whole one. Fix: extend this window by about 10 s.
- **F8 · Spike band · The y-axis shows 0 and 1, which carry no information for a raster.** In the full view, bursts of one and five also look nearly alike. Fix: hide the tick values and keep the "spikes" label.
- **F9 · Panels are unlettered and described by position.** This applies to the live bands ("ticks along the bottom", "the trace above them"), the PNG's three panels and the SVG's panels. Fix: letter them A/B and refer to the letters. For the two live bands, naming them "spikes" and "dF/F₀" would also do.
- **F10 · Header, phones and 800 px · Tabs are off-screen with a weak cue.** At 375 px, tabs 2 and 3 are fully hidden and the cut falls at the edge of "Convolution", so nothing suggests more tabs. The nav does scroll, and the Tab 2 card lower down also opens it. Fix: add an edge fade or shorter phone labels.
- **F11 · Body paragraphs, all viewports · No space between paragraphs.** Computed margin is 0 in "The problem, in one trace" and "What is this?", so five paragraphs read as one block. The Methods card sits only 4 px below the last one. Fix: add about 0.8em between paragraphs and 20 px or more above the card.
- **F12 · Small layout slips.** In light mode, "Open the rendered figure", "Open full size" and the closing Methods link use the browser's default blue, not the site's purple. "Open full size" wraps to its own line with a stray indent, even on desktop. On phones the "Born" line ends with a dangling "·". Fix: style the links, drop the left margin, and hide the separator when the line wraps.
- **F13 · "The idea in one picture", phones · The text is unreadable in place.** The figure is drawn 1440 px wide and shown at 343–398 px, about a quarter scale, so I estimate body text at about 4 px and tick labels smaller. "Open full size" is the only remedy offered. Fix: supply a stacked phone version.
