GRANT 9 MISMATCH — missing Grep, Glob (dedicated tools absent; I used grep through Bash); holds Edit, Write, NotebookEdit (deferred), Agent, Skill, ToolSearch, and MCP tools (claude-artifacts, Claude Docs, Gmail, Dropbox and others). I used none of the forbidden tools and modified no file. Scratch scripts are only under /private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch/role-9/.

# Role 9: Show, Don't Tell. Tab 0 "Start here" at 353c163

**Method.** I read the role file and the artifact `tab0_home.md`, and opened the desktop-dark first-screen, desktop-dark full, phone-dark first-screen and phone-dark full PNGs. I measured the live render at http://localhost:4322/ with Playwright (Chrome channel) at 1920×1080, 1440×900, 1090×960 and 393×659 (mobile, touch), using rendered `getBoundingClientRect` boxes. I cross-checked against `src/lib/Help.svelte`, `src/lib/PremiseFigure.svelte`, `src/lib/BringYourData.svelte` and `src/lib/assets/methods_explainer.svg`.

**Unit.** One unit is one page section: a direct child of the `.help` content root. The `section.problem` uses `display: contents` and CSS moves its figure to the top of the page, so I split it into the figure card and the problem prose.

**Thresholds.** I used the process-file conventions, which are not researched optima:
- more than 40 words in a unit;
- any single block over 60 words;
- a results or methods unit with no figure;
- two or more prose-only units in a row;
- a figure under about 50% of its canvas;
- more than 20% empty margin on both sides while the text above runs full width.

The 40-word limit is a slide convention. On a scrolling page it flags almost every section, so for each flagged section I state whether prose is the right form there.

## Count table (desktop 1440×900; phone 393×659 where it differs)

| # | Unit | Total words | Largest block | Figure? | Figure share |
|---|---|---|---|---|---|
| 1 | Premise figure card (hint, jump buttons, caption, state line, visible text equivalent) | 148 | **81** (`p.alt`, the text equivalent) | y | Canvases 830×636 = 69% of the card and **41% of the 1440×900 viewport**. **26% of the 1920×1080 viewport.** Phone: 343×437 = 58% of the viewport. |
| 2 | Hero standfirst and dates | 40 | 30 | n | n/a |
| 3 | "The problem, in one trace" prose (5 paragraphs: 39/63/77/35/40) | **254** | **77** | n (its figure sits about 150 px above it, with the hero in between) | n/a. The prose is 518 px tall on desktop and about 880 px on phone. |
| 4 | Methods CTA card | 30 | 30 | n | n/a |
| 5 | "What is this?" | **114** | **62** | n | n/a |
| 6 | "The idea in one picture" | **56** | 40 | y | SVG 860×560 = 74% of the section and 37% of the 1440×900 viewport. Phone: SVG 361×240 = 50% of a 481 px section. |
| 7 | "The three tabs" | **121** | 32 | n | n/a |
| 8 | "Your first run in 30 seconds" | **79** | 25 | n | n/a |
| 9 | "Bring your own recording" (spec `<details>` closed) | **173** | **66** | n | n/a |
| 10 | Privacy reassurance card | 38 | 31 | n | n/a |
| 11 | Footnote link | 19 | 19 | n | n/a |

**Page total:** about 1,070 visible words and two figures.

**Prose-only runs:**
- Units 2→5: four in a row between the two figures.
- Units 7→11: five in a row to the end of the page, about 430 words.

## Findings

Columns: location · issue · severity · suggested fix · verified against a source?

**F1. Problem prose, paragraphs 1–3 (units 1 and 3)**
- **Issue:** The same figure is described three times: in the caption (36 words), in the visible text equivalent (81 words), and in the problem prose (254 words).
  - Paragraph 1 (39 words) repeats the caption ("The ticks along the bottom are action potentials…").
  - Paragraph 3 (77 words) describes the three violating event shapes in words ("tall, brief and symmetric… rises more slowly and then takes most of a minute to fall…"). It then asks the reader to zoom in to see them, so the actual evidence sits behind an interaction.
  - Paragraph 2 (63 words) states the linear-summation assumption in words.
- **Severity:** major.
- **Fix: name the figure.**
  - (a) Below the main trace, add a static row of small multiples: three zoomed insets (brief event 1, slow event, brief event 2), each on the shared, fixed dF/F₀ scale, each with a typical spike-driven transient drawn dashed over it. These are the "Jump to" views rendered in advance, so the shape mismatch is visible without a drag.
  - (b) Add a small inset showing a 1-spike and a 5-spike transient overlaid, marked "≈5×", to replace paragraph 2's description of linear summation.
  - Paragraph 3 then shrinks to a one-line caption for the insets. Paragraph 1 is dropped because the caption already says it.
  - Paragraphs 4–5 stay: they carry the claim ("a tool that assumes coupling returns a distorted kernel"; "this tool measures the coupling").
  - **Move, don't cut:** keep the hedges "mostly it holds", "whatever produced them", and "the tallest is bigger than anything the spikes produced" as inset captions.
- **Verified:** yes (rendered text and measured blocks).

**F2. `p.alt` in the premise figure card (`PremiseFigure.svelte` line 176)**
- **Issue:** The source comment marks the 81-word text equivalent as accessibility content for the canvas plots. It is rendered visibly to every reader, directly under the caption. It is the largest single text block on the page, over the 60-word limit, and it mostly repeats the caption and paragraph 3.
- **Severity:** moderate.
- **Fix: move, don't delete.**
  - Keep the full text for screen readers: visually-hidden class, or reference it with `aria-describedby` from the figure.
  - Move the "Open the rendered figure ↗" link onto the caption's state line, so sighted readers keep the static fallback.
  - The caption (36 words plus the 12-word state line) already says what is shown and why it matters, and can stay.
- **Verified:** yes (source and render, y=843–953 on desktop).

**F3. Premise figure width on desktop**
- **Issue:** The figure is capped by the 860 px prose column, while the header row runs the full viewport width (1400 px at 1440; 1880 px at 1920).
  - At 1440×900: empty margin is 290 px on each side (20.1%), and the plot canvases fill 41% of the viewport.
  - At 1920×1080: margins are 530 px each side (27.6%), and the canvases fill 26% of the viewport.
  - The header's "Full width" toggle does not change Tab 0; I measured the figure at the same 860 px before and after clicking it.
  - This is the page's central piece of evidence, and on wide screens it is given about a quarter of the screen.
- **Severity:** moderate.
- **Fix: reflow, not crop.**
  - Let `figure.premise` break out of the 66ch/860 px prose column, to about `min(100vw − 64px, 1400px)`. The prose stays at its reading width.
  - Alternatively, move the hint, the jump buttons and the caption into a narrow right-hand rail beside the plot, so the trace gets the full column height.
  - Boundary: agent 10 owns margins as a geometry bug; this finding is the layout-policy judgment.
- **Verified:** yes (measured at 1440 and 1920, with the toggle tested).

**F4. "What is this?" (unit 5)**
- **Issue:** The section is prose-only: 114 words, including a 62-word block. Its first paragraph explains the mechanism in words: a spike stamps down a glow shape, glows pile up into a trace, and that shape is the kernel. The explainer SVG's top row (action potentials ⊛ "the KERNEL — unknown" = calcium signal) draws exactly this, two sections further down. This section is also the last of four prose-only units in a row (units 2–5).
- **Severity:** moderate.
- **Fix:**
  - Lift the SVG's equation strip into "What is this?", either as a separate crop/asset or by moving the explainer section up.
  - Reduce paragraph 1 to a caption: "every spike stamps down the same shape, the kernel; the shapes add."
  - Keep paragraph 2 (both directions, plus "it will tell you when there isn't one clean shape") as the assertion.
- **Verified:** yes.

**F5. "The idea in one picture" on phone (unit 6)**
- **Issue:** The 1080 pt-wide (1440 px) four-method landscape SVG renders at 361×240 px. That is 0.25× its authored size, and the panel body text and method labels cannot be read in the phone screenshot. The figure takes only half of its own section.
- **Severity:** moderate.
- **Fix: reflow.**
  - Serve a portrait variant for narrow viewports (`<picture><source media="(max-width:640px)">`).
  - In it, stack the equation row and then the four method panels (free-vector, parametric, shaped, STA) in a single column, each full width.
  - Keep "Open full size ↗" as the escape hatch.
  - Boundary: agent 10 owns the legibility measurement; this finding is the layout prescription.
- **Verified:** yes (rendered box measured; legibility judged from the screenshot, glyph sizes not measured).

**F6. "Bring your own recording" (unit 9)**
- **Issue:** 173 words; one block of 66 words ("The template is not an empty skeleton…"). That block narrates a sequence: download, drop into Tab 2, a kernel comes out, paste your columns over the example rows. Separately, the closing sentence "Nothing you load is uploaded… makes no network requests at all" restates the privacy card directly below it.
- **Severity:** minor.
- **Fix:**
  - Replace the 66-word block with a four-step horizontal strip: template → Tab 2 → kernel → your data.
  - Add a small static preview of the template's `trace` sheet (header plus 3 rows: time, roi1, roi2) beside the download buttons, so the file format can be seen without opening the details.
  - Move the "why a working template" reasoning into the strip's caption.
  - Fold the repeated privacy sentence into the reassurance card. Keep the template-specific fact there ("the template is built inside your browser").
- **Verified:** yes.

**F7. "The three tabs" (unit 7)**
- **Issue:** 121 words of prose-only cards that each describe what a tab looks like. It starts a run of five prose-only units to the end of the page.
- **Severity:** minor.
- **Fix:** Put a small thumbnail of each tab's defining plot in its card: a Tab 1 slide-and-multiply frame, a Tab 2 recovered kernel with its trust score, a Tab 3 inferred-versus-true spike raster. The card text then shrinks to the one-line role.
  - Prose alone is acceptable here, because these are navigation cards. This is an improvement, not a defect.
- **Verified:** yes.

## Where prose is the right form

- **Hero, 40 words:** a one-sentence standfirst.
- **Methods CTA card:** a link.
- **"Your first run in 30 seconds":** a procedural ordered list, already in the right form; a screenshot would go stale.
- **Privacy card:** an assertion with no data to plot.
- **Footnote:** a link. It does repeat the Methods CTA, which is a line-editor matter.
- **Spec `<details>`:** already a table, and collapsed by default.

## Counts

| Severity | Count |
|---|---|
| major | 1 (F1) |
| moderate | 4 (F2, F3, F4, F5) |
| minor | 2 (F6, F7) |
| **total** | **7** |
