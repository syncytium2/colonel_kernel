GRANT 10 MISMATCH — missing Grep, Glob; holds Edit, Write, Agent, Skill, ToolSearch, MCP tools (fallback spawn). I used only Read and Bash. No project file was modified.

# Role 10, "Ship It": build and craft gate

**Result: no blocking or major findings, 9 minor.** Nothing runs off the page at any of the 8 viewports, and no plotted element is missing.

Renders are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-10/`, from http://localhost:4322/ in Chrome. Measurements are in `m.json` there. "Zoom 1/2/3" = brief event 1 / slow event / brief event 2.

## Build currency

| Check | Result |
|---|---|
| Served figures vs snapshot source | Byte-identical: both fit SVGs, both explainer SVGs, `premise_sim.png` |
| Figures vs their input | The SVGs, the PNG and `premise-sim.js` were last changed in the same commit, 2016c06. I did not re-run the generators. |
| Snapshot HEAD | b22964b. By its message it adds only the round 2 reports and renders on top of 2016c06. I did not diff it. |
| Artifact screenshots vs my renders | 4 phone PNGs: 0.000% of pixels differ. 6 desktop/laptop PNGs: same page dimensions, 0.3–1.3% differ. They are 2x captures against my 1x, so I read that as resampling. I compared these ten by script and did not open them. |
| JS bundle | Not rebuilt. The rendered text agrees with the source I read. |
| Document properties | SVG title and creator, and PNG Title and Author, name this project. SVGs carry no date. The page title is correct. |
| Requests and console | No off-origin requests. Console is clean on a plain load. The one CSP message in `m.json` came from my own style injection. |

## Viewport table (CSS px; % = share of viewport width)

No page-level horizontal overflow in any row, in either scheme.

| Viewport | Premise card | Trace plot area | Spike plot area | Fit figure | Explainer | Result |
|---|---|---|---|---|---|---|
| 1920×1080 | 1280×835 (67%) | 1146×486 | 1146×39 | 860×322 (45%) | 1120×799 (58%) | Pass; finding 1 |
| 1440×900 | 1280×815 (89%) | 1146×466 | 1146×39 | 860×322 (60%) | 1120×799 (78%) | Pass |
| 1090×960 | 1042×835 (96%) | 908×486 | 908×39 | 860×322 (79%) | 1042×744 (96%) | Pass |
| 1024×768 | 976×680 (95%) | 842×334 | 842×39 | 860×322 (84%) | 976×697 (95%) | Pass |
| 768×1024 | 720×861 (94%) | 586×486 | 586×39 | 720×272 (94%) | 720×516 (94%) | Finding 5 |
| 375×553 | 343×606 (91%) | 221×169 | 221×31 | 343×477 (91%) | 343×1001 (91%) | Findings 2, 3, 5, 6 |
| 393×659 | 361×712 (92%) | 239×275 | 239×31 | 361×503 (92%) | 361×1057 (92%) | Findings 2, 3, 5 |
| 430×740 | 398×773 (93%) | 276×356 | 276×31 | 398×555 (93%) | 398×1171 (93%) | Findings 2, 3, 5 |

On every first screen, the plot, the spike row and the jump buttons are visible without scrolling.

## Panel table

| Panel | Render checked | Axes | Identification and scale | Result |
|---|---|---|---|---|
| Premise, whole trace | `*-first.png`, all 8 sizes, both schemes | dF/F₀; spikes; time (s) | Shading has a swatch in the caption. 3 bands in both rows. | Pass; finding 4 |
| Premise, zoom 1/2/3 | `*-zoomN.png`: all three zooms, both schemes, at 1440 and the three phones. At 1920, 1090, 1024 and 768, zoom 2 in one scheme. | Same | Y range fixed across zooms. The spike row is empty at each onset. Active button is marked. | Pass; finding 4 |
| Drag zoom, double-click reset | Scripted at the 5 non-phone sizes, both schemes | – | The readout changes on drag and returns to the whole trace | Pass |
| Fit figure, desktop | `svg-premise_fit-light.png`, plus page renders | dF/F₀; time after spike (s); time (s) | Legends in color; spikes labeled; shading explained in caption | Finding 7 |
| Fit figure, phone | `svg-premise_fit_phone-dark.png`, `fit375x3.png` | Same | Same | Findings 2, 7 |
| Explainer, desktop | `1440x900-dark-img2.png`, plus page renders | kernel (normalized); time after spike (s) | Shared limits on all four. Dashed line and pale lines are explained. | Finding 8 |
| Explainer, phone | `393x659-dark-img2.png`, plus page renders | Same | Same | Findings 3, 8 |
| Linked still image | `premise_sim.png` opened; link returns 200 | dF/F₀ missing on one panel | Ticks and shading explained in its title; shared y-limits | Finding 9 |
| Rest of page | Full-page captures: 1440 light, 1920 dark, 1090 dark, 768 light, 375 light, 393 dark, 430 light | – | No overlap or clipping | Pass |
| "What the file has to contain", expanded | `byd-1440.png`, `byd-375.png` | – | No overflow | Finding 6 |

## Findings (all minor; all verified against a render: yes)

1. **Header, "Full width" button on Tab 0.** At 1920×1080, clicking it changes its label to "Fit width", but the premise card stays 1280 px wide with 320 px margins (`fullwidth.png`). A visitor's first click on it appears broken. *Fix:* hide it on Tab 0, or let it widen the figure.
2. **Fit figure, phone, second panel.** The left ends of both legend lines sit on the edge of the amber band. The red one floats beside the falling trace and can be read as data (`fit375x3.png`). *Fix:* shorten the handles, or move the legend right or above the axes.
3. **Explainer, phone, "Shaped" panel.** "penalties can bias the shape" ends about 2 CSS px from the rotated "kernel (normalized)" label, so the two nearly touch. *Fix:* wrap the line or shorten it.
4. **Premise figure, trace over shading.** The teal line has 2.33:1 contrast against the band in dark mode and 2.53:1 in light, versus 5.38:1 and 3.32:1 off the band. The line is weakest at the events the figure is about. It is still traceable in every zoom render. *Fix:* lower the band's opacity, mainly in dark mode (`--shade-event`, `src/app.css` lines 39 and 85).
5. **Header tabs at 768 px and below.** The tab row scrolls sideways. At 375 and 393, Tab 2, the main tool, is not visible. At 430 only "2 · K" shows, and at 768 Tab 3 is cut. All tabs are reachable by scrolling, the edge fades, and the cards lower down also link to them. *Fix:* use short labels on narrow screens so all four fit.
6. **"What the file has to contain" table at 375 px.** The Contents column is about 110 CSS px wide, so one cell runs to 19 lines while the Sheet and Required columns sit mostly empty. *Fix:* stack each row on phones.
7. **Fit figure panels have no A/B letters.** The caption describes both panels ("the kernel, and the trace it predicts") without pointing to either. The panel titles partly make up for this. *Fix:* add A and B and cite them in the caption.
8. **Calcium trace color differs between figures.** It is teal in the premise and fit figures but blue in the explainer, where the same blue also marks the Free-vector method. That could suggest a link between the two. *Fix:* draw the explainer's calcium signal in teal.
9. **Linked still image, slow-event panel.** It has no y-axis label; the other two panels do. The three panels are also unlettered. *Fix:* add "dF/F₀" and letters in `premise_figure.py`.

## Not checked

- Pinch, swipe and double-tap on a touch device. The phone renders used the jump buttons only.
- Real iOS Safari, including its floating toolbar. All renders are Chrome emulation.
- These full-page captures were made but not opened: 1440 dark, 1920 light, 1090 light, 1024 both, 768 dark, 375 dark, 393 light, 430 dark. Their layout measurements match the opened scheme at the same size, except 1024, where neither full page was opened.
