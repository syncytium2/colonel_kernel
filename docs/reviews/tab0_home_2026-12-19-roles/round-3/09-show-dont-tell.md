GRANT 9 MISMATCH — missing Grep, Glob; holds Edit, Write, NotebookEdit (deferred), Agent, MCP tools

I used only Bash, Read and this hand-back tool. No project file was touched. My measuring script and captures are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r3/role-9/`.

# Role 9, "Show, Don't Tell": 4 findings, all minor

**Verdict.** The page leads with its figures. The opening plot gets more than half of the first screen at all five sizes I measured. Nothing is blocking or major. Two claims in the problem section are still told when they could be shown, and two prose blocks further down have an obvious picture.

## Method
- I measured rendered boxes in the live build at 1440×900, 1090×960, 375×553, 393×659 and 430×740.
- For the full-height measurements, `.appmain` height was set to auto and `.help` overflow to visible, with the browser's CSP bypassed for measurement only.
- Thresholds are the role file's conventions:
  - more than 40 words per unit
  - a single block over 60 words
  - a figure under 50% of its unit
  - two or more prose-only units in a row
- These are slide thresholds. On a scrolling page the 40-word limit trips on almost every section, so I used it to decide where to look, not as a defect in itself.
- The opening figure's share is of the first screen. For other sections it is figure area ÷ (section height × the section's own box width).

## Count table

| Section | Words | Largest block | Figure | Share, desktop 1440 | Share, phone 393 |
|---|---|---|---|---|---|
| Premise figure (first screen) | 66 in caption, incl. link and readout | about 48 | yes | 61% (plot canvases) | 58% |
| Tagline | 34 | 34 | no | – | – |
| The problem, in one trace | about 300 incl. heading and caption | **75**, then **63** | yes | **about 33%** | **about 31%** |
| What it does | 80 | **77** | **no** | 0 | 0 |
| The idea in one picture | 106 | 56 | yes | 80% | 71% |
| The three tabs | 99 | 22 (card body) | no (cards) | – | – |
| Your first run | 101 | 44 (step 5) | no | – | – |
| Bring your own recording (details closed) | 135 | 52 | **no** | 0 | 0 |
| Privacy | 37 | 30 | no | – | – |
| Methods link | 25 | 14 | no | – | – |

- **Opening plot at the other sizes:** laptop 63%, 375-wide phone 52%, 430-wide phone 62%.
- **Side margins:** the problem figure has 20% of the window empty on each side at 1440, but it fills the same 860 px column as its section. The empty-margin flag (figure narrow, text running full width) does not apply.

## Findings

**1. "The problem, in one trace", paragraph 3 and the fit figure · minor · verified: yes**
- **Issue:** The text says "What gives the problem away is the fit". It then gives the evidence only as prose: about a quarter of the variance, more than 90% without the three events, and most of the difference due to the slow event. The figure directly below shows the kernel and the missed event, but no measure of fit. A reader who only looks at the pictures sees "The kernel looks believable" without the number that contradicts it. This is also the section where the figure has only about a third of the area.
- **Replacement figure:** Add a third panel to `premise_fit.svg` and `premise_fit_phone.svg`: three horizontal bars of variance explained (R²), for the trace as shown, without the slow event, and without all three events.
- **Layout:** On desktop, put it as a slim strip under the two panels so they keep their width. On the phone, stack it last. That also raises the figure's share of the section.
- **Text:** Paragraph 3 can then shrink to the claim, with the values on the bars.
- **Source:** `src/lib/core/core.test.mjs` (about lines 944–966) already computes all three cases. `scripts/dataset-summary/emit_premise_sim.mjs` exports `r2` and `r2Clean`, so only the "without the slow event" value needs adding. I read these tests but did not run them.

**2. "The problem, in one trace", paragraph 2 (75 words, the longest visible body paragraph in the section) · minor · verified: yes**
- **Issue:** The paragraph describes shapes in words: symmetric against fast-rise and slow-fade, and "over four times as long to rise and to fall". At the default full-trace view each event is a spike a few pixels wide, so none of this is visible until the reader zooms. The jump buttons do show it well: I clicked "brief event 1" and "slow event", and both views are clear. But they show one event at a time, so the three shapes are never side by side.
- **Replacement figure:** A small static strip of three outlines on one shared time axis, aligned at onset and scaled to equal peak: spike-driven transient, brief event, slow event. `premise-sim.js` already generates all three.
- **Text:** Keep the first two sentences and the zoom instruction. The shape comparison becomes the strip's labels.
- **If only one figure change is made, do finding 1.** The jump buttons already partly cover this one.

**3. "What it does" (one 77-word block, no figure) · minor · verified: yes**
- **Issue:** This paragraph describes a mechanism and its inverse, then lists four checks in a sentence. It is the only explanatory section without a picture. The tab cards further down repeat its content in shorter form.
- **Replacement figure:** A two-row schematic:
  - Tab 1: spikes + kernel → trace
  - Tab 2: spikes + trace → kernel, with the four checks as labels on the output
- **Cheaper option:** The top row of "Four ways to look for the calcium kernel" already draws the forward equation. Move this section's text next to that figure and set the four checks as a short list.
- **Keep** the definition of convolution and all four checks. Relocate them, don't cut them.

**4. "Bring your own recording" (135 words, no figure) · minor · verified: yes**
- **Issue:** The reader's question here is what the file should look like. The visible text names the two ingredients but not the layout. The layout sits inside the closed "What the file has to contain" section, where it is also prose in table cells. On a 393-wide phone that table is 957 px tall when open.
- **Replacement figure:** A miniature of the template, as an HTML table or SVG, with three or four rows:
  - `trace` sheet: `time | ROI 1 | ROI 2`
  - `spikes` sheet: one shorter column
  - `metadata` sheet (optional): `region | start_s | end_s`
- **Placement:** Between the first paragraph and the download buttons, or at minimum at the top of the closed section.
- **Keep** the rules about blanks, clocks and region names where they are.

## Where prose is right
- **"Your first run":** numbered actions that point to live controls. The app is the picture.
- **The last two problem paragraphs** (a low fit does not say why; possible causes in a real recording): these are caveats and competing explanations. Keep them as text.
- **"The idea in one picture" lead-in** (86 words): the figure has 80% of the section on desktop. The "consistency check, not proof" caveat belongs beside it.
- **Cards, privacy and methods link:** navigation and assurance. From "The three tabs" to the end is a prose-only run of five units, which trips the consecutive-units flag. Finding 4 breaks it at the one place where a picture would help.
- **Captions:** all three say what their figure shows. The premise caption's last sentence previews the argument, but it is the figure's "why it matters", so I would keep it.

## Not checked
- I did not check figure geometry, label sizes or the truth of the numbers, which belong to other roles.
- I looked closely at the figures in the dark theme, plus the two zoomed views in light. I did not open the light-theme full-page captures.
