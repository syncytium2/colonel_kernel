GRANT 9 MISMATCH — missing dedicated Grep, Glob (used grep/find through Bash); holds Edit, Write, NotebookEdit (deferred), Agent, and MCP tools (none of these used)

# Role 9: Show, Don't Tell

**Verdict:** no blocking findings, 2 major, 6 minor. The opening figure gets the space it deserves. The weak stretch is what follows it: the page's central result (a believable kernel with a collapsed fit) is told only in prose, inside a long run with no picture.

**Method.** I measured the live page at localhost:4322 (Chrome, light mode) with `getBoundingClientRect` at 1440×900, 1090×960, 375×553, 393×659 and 430×740. I also opened 5 of the 10 supplied PNGs (desktop dark full, desktop light first screen, phone dark full and first screen) and my own captures of the two zoomed event views and the methods figure.

**Thresholds (the role file's defaults).**
- Over 40 words per slide. This is a slide number, so I report it but don't treat it as a defect on a scrolling page.
- Any text block over 60 words.
- Two or more consecutive prose-only units.
- A figure under about 50% of its canvas.
- More than 20% empty margin on both sides.

## Count table (desktop 1440×900)

Words include headings and button labels. They exclude the screen-reader text and the closed "What the file has to contain" panel.

| Section | Words | Largest block | Figure? | Figure share |
|---|---|---|---|---|
| Premise figure card (first screen) | 47 caption + 10 status line, plus controls | 47 | yes | card 1280×794 = **78%** of the first screen; the two plot bands 1250×636 = **61%**; data area inside the axes about 45% |
| Tagline | 23 | 23 | no | – |
| The problem, in one trace (text) | 243 | **81** (also **69**) | refers to the figure above | – |
| What it does | 86 | 54 | **no** | 0 |
| The idea in one picture | 97 | 48 | yes | 860×560 = **68%** of the section box (860×820); 60% of viewport width; 20.1% margin each side |
| Methods link card | 29 | 20 | no | – |
| The three tabs | 104 | 34 | no | – |
| Your first run in 30 seconds | 84 | 25 | no | – |
| Bring your own recording | 139 | **62** | no | – |
| Privacy box | 36 | 30 | no | – |
| Footer | 12 | 9 | no | – |

**Premise figure by screen size**

| Viewport | Plot bands, share of screen | Data area (both bands), share of screen | Trace data area |
|---|---|---|---|
| 1440×900 | 61% | 45% | 1146×466 px |
| 1090×960 | 63% | 46% | 908×486 px |
| 393×659 | 58% | 28% | 239×275 px |
| 375×553 | 52% | 21% | 221×169 px |
| 430×740 | 62% | 34% | 276×356 px |

**Scroll distance between the premise figure and the next picture**
- Desktop: y 888 to 2029, about 1,140 px (**1.3 screens**).
- 393×659 phone: y 765 to 2565, about 1,800 px (**2.7 screens**).
- 375×553 phone: about 1,825 px (**3.3 screens**).

## Findings

**1. MAJOR. The central result has no picture.**
- **Location:** "The problem, in one trace", paragraph 3 (69 words, "Give this trace to a method…").
- **Issue:** "It still returns a believable kernel" and "about a quarter of the trace's variance, against more than 90%" are the reason the tool exists. The reader is asked to take both on trust. The figure above shows the events, but not the kernel or the failed fit.
- **Replacement figure:** a small two-part static panel after this paragraph.
  - Left: the recovered kernel drawn over the true one, to show "believable".
  - Right: a stretch of trace around the slow event with the kernel's predicted trace on top. The prediction follows the bursts and misses the event. Label it with variance explained, with and without the three events.
- **Feasibility:** the test suite already computes both fits from this same simulation, so no new data is needed.
- **Relocate:** paragraph 3 can then shrink to the assertion, with the detail in the panel's caption. Keep "the judgment is yours".
- **Verified against a source:** yes. `core.test.mjs` lines 946–962 assert R² of 0.2–0.3 with the events, above 0.9 without them, and a kernel peak near the true time and height. I read the tests but did not run them.

**2. MAJOR. An 81-word paragraph describes shapes the reader should be looking at.**
- **Location:** same section, paragraph 2 ("Three calcium events break it…").
- **Issue:** this is the page's longest block, and it is a verbal shape comparison (symmetric, slow fall, quick rise and slower decay). At full-trace scale those shapes are only a few pixels wide. The jump buttons do show them well: "brief event 1" puts the symmetric event beside two spike-driven transients. But the paragraph sends the reader back up for that. On a 393 px phone the buttons are at y 507 and the paragraph starts at y 1077, so they can't be used while reading it.
- **Replacement figure:** small multiples on one shared time and dF/F₀ scale, aligned at onset: a spike burst, a brief event, the slow event, each with its spike ticks beneath. On phones, stack them or use three narrow columns.
- **Cheaper partial fix:** repeat the three jump controls inline in the paragraph, and have them scroll back to the figure.
- **Relocate:** "a later burst rides on its tail" becomes a label on the slow-event panel.
- **Verified:** yes (measured, and both zoomed views opened).

**3. MINOR. "What it does" explains a mechanism in prose, and the picture of it sits a section too late.**
- **Location:** "What it does" (86 words), part of the picture-free run measured above.
- **Issue:** spikes ⊛ kernel = calcium is already drawn, as the top row of the methods figure. The reader gets 86 words here and another 76 in the next section before reaching it.
- **Replacement figure:** split that top row out as its own strip and place it here, marked "Tab 1: forward →" and "← Tab 2: backward". The methods figure below keeps only the four method cards. This also breaks up the picture-free run.
- **Verified:** yes.

**4. MINOR. The methods figure is too small for its own labels on desktop.**
- **Location:** "The idea in one picture", 860×560 px at 1440 wide.
- **Issue:** the source is 15 in wide, so it renders at about 57 px per inch. Its 8 pt labels ("recovered kernel", "time after spike (s)", "rise", "decay") come out near 6.4 px, and the 7 pt tick labels near 5.6 px. Side margins are 290 px each (20.1%), just over the threshold, while the premise figure on the same page runs to 1280 px.
- **Reflow:** let this figure break out to the premise figure's 1280 px width, leaving the text column as it is. Labels would reach about 9.5 px. Also raise the 7–9 pt text in the generator to at least 11 pt, because the breakout does little at 1090 px wide.
- **Mitigation already present:** the "Open full size" link.
- **Verified:** yes (measured box plus font sizes in the generator).

**5. MINOR. The methods figure names a comparison it mostly doesn't show.**
- **Location:** the figure's subtitle, "dashed gray = the true kernel".
- **Issue:** the dashed curve is visible only in the Parametric card. The generator draws it in every card at the lowest layer, and the colored curve covers it in the others. The STA curve is also rescaled to its own peak (`blur/blur.max()`), so the warning "blurs when spikes crowd" isn't visible in the picture.
- **Fix in the figure:** draw the true kernel on top, as a thin dark dashed line, in all four cards. Draw the STA visibly wider than the true kernel.
- **Verified:** yes (render and generator).

**6. MINOR. On phones, the trace loses a large share of its width to gutters.**
- **Location:** premise figure, 375–430 px wide.
- **Issue:** at 375 px the data area is 221 px wide, **59%** of the screen, with 101 px lost on the left and 53 px on the right. The trace is 169 px tall there. The full card is 586 px tall on a 553 px screen, so the caption runs off the first screen. The same happens at 393 (692 px card on a 659 px screen).
- **Reflow:** on phones, replace the rotated "dF/F₀" and "spikes" labels with small labels above each band, narrow the left gutter to the tick labels, and cut the right padding to about 8 px. I estimate 50–70 px more trace width.
- **Verified:** measurements yes; the gain is an estimate.

**7. MINOR. The file layout is described but not shown.**
- **Location:** "Bring your own recording", paragraph 1 (62 words), and the closed "What the file has to contain" panel.
- **Issue:** "a calcium trace and the spike times" is a spreadsheet layout, which readers recognize by sight. The only specification is a prose table inside a closed panel.
- **Replacement figure:** a small mock-up of the two required sheets: `trace` (time, ROI columns, three rows) beside a shorter `spikes` column. It should be visible without opening the panel.
- **Relocate:** the "never uploaded" sentence repeats the privacy box directly below. Keep the full statement there and a short clause here. Leave the detailed rules in the panel.
- **Verified:** yes.

**8. MINOR. The premise caption mixes instructions with description.**
- **Location:** premise figure caption (47 words).
- **Issue:** "Zoom in to count the spikes in a burst" and "The dF/F₀ axis stays fixed as you zoom" are operating notes. The caption never says why the figure matters, and on the first screen nothing else does either: the tagline starts at y 888 of 900 on desktop and is off-screen on phones.
- **Fix:** move the two notes to the control hint line. Use the space for the point, for example: "A method that assumes every event came from a spike will misread these three." Keep "Simulated, not a recording" first.
- **Verified:** yes.

## Where prose is right
- **Tagline, methods link card, privacy box, footer:** short statements or links; a picture adds nothing.
- **The three tabs:** navigation cards of 15–34 words. Thumbnails would be optional polish.
- **Your first run:** an ordered action list, each step 25 words or fewer.
- **Problem, paragraph 4 (possible causes in real recordings, 50 words):** a caveat that can't be drawn honestly. Keep it on the page.
- **"Agreement is a consistency check, not proof":** keep it beside the methods figure. Don't cut it to save words.

## Priority
Finding 1 first. Findings 1 and 2 could share one figure, and with finding 3 they would remove the picture-free run. None of these needs anything placed above the premise figure, so the owner's settled decision stands.

Not checked: full-width mode, and the methods.html page.
