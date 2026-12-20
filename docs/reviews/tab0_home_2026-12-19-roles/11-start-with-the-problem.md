GRANT 11 MISMATCH — missing Grep, Glob (no dedicated tools for them); holds Bash, Edit, Write, Agent, Skill, ToolSearch, MCP tools (claude-artifacts publish/edit, Claude Docs batch/update). Fallback spawn. I used only Read, plus one read-only Bash grep of FOUNDATIONS.md in place of Grep. I edited nothing.

## Spine: one claim per section, in visual order (from tab0_home.md, desktop-dark-full.png and the first-screen PNGs)

1. **Header.** This is Colonel Kernel, and it has four tabs.
2. **Premise figure (CSS puts it first).** In a simulated trace, spike bursts produce proportional calcium transients, but three shaded calcium events have no spikes under them. The caption says this is "the model the tool assumes, plus three violations of it."
3. **Tagline.** A friendly tool for one idea: spikes become a smooth calcium signal, and we want to see the shape that links them.
4. **Born / Last updated dates.** No claim.
5. **"The problem, in one trace."** The tool's assumption is that every spike stamps down the same shape. Three events break that assumption, and their shapes show they did not come from spikes. A tool that assumes coupling returns a distorted kernel, so this tool measures the coupling instead of assuming it.
6. **Methods & Mathematical Reference card.** A rigorous, citable reference exists.
7. **"What is this?"** Defines the kernel as the shape stamped down per spike. The tool works in both directions, needs known spikes, and says when no single shape fits.
8. **"The idea in one picture."** Run four recovery methods at once. If they agree, a kernel exists. If they disagree, that disagreement is the finding.
9. **"The three tabs."** Tab 1 builds intuition, Tab 2 is the real tool, Tab 3 shows the hard reverse problem.
10. **"Your first run in 30 seconds."** A five-step walkthrough from Tab 1 to Tab 2.
11. **"Bring your own recording."** You need a trace plus known spike times. The template is a working recording, so try it first and then paste your own data over it.
12. **Privacy block.** Your data never leaves your computer.
13. **Closing line.** A second link to the Methods reference.

**Arc used.** The default analysis arc is: problem → what it costs → method → what it gets wrong → fix → evidence → residual risk. For a landing page I adapted it to: problem (2, 5) → what it costs (5) → what the tool is (7) → the fix, i.e. methods that should agree (8) → where to go (9) → how to start (10, 11) → trust and preconditions (12) → reference (13). The page follows this arc closely. Its deviations are listed below.

**Cold open.** The first thing a reader sees on desktop and phone is the problem itself: the trace with three unexplained shaded events, plus the "Simulated…violations" caption. This is correct and is the lesson this role exists to enforce. The page does not open on history, definitions or a summary.

## Findings

1. **Location:** sections 3–4 (tagline and dates), sitting between the figure (2) and the problem text (5).
   **Issue:** The figure shows the problem, and section 5 explains it, but the tool's pitch and two dates sit between them. Section 5 opens with "Here is what a well-behaved recording would look like…", where "Here" points back past the tagline to the figure. On desktop the heading "The problem, in one trace" is off the first screen. On phone the figure is several screens above it. The tagline also frames the tool as "see the shape". That is not the claim section 5 builds to ("measures … rather than assuming the two are coupled"), so the problem is interrupted by a pitch that does not match its conclusion.
   **Severity:** major.
   **Suggested fix:** Put the problem text directly after the figure. Move the tagline and dates either above the figure, as a one-line title, or below section 5. At minimum, place the "The problem, in one trace" heading right under the figure card.
   **Verified against a source:** yes (tab0_home.md order; desktop-dark-full.png; phone-dark-first-screen.png).

2. **Location:** section 5 (uses "kernel") vs section 7 (defines it).
   **Issue:** The definition comes after its first use. Section 5 says a spike-assuming tool "will happily return a kernel — one distorted by…", and the reader first learns what a kernel is in section 7. "Kernel" is also the product's name and the main term on every tab, and section 5's punchline depends on it.
   **Severity:** major.
   **Suggested fix:** Name the term where section 5 first introduces the idea. For example: "Every burst stamps down the same shape once per spike — that shape is the *kernel* — …". Section 7 can then expand on it instead of introducing it.
   **Verified against a source:** yes (tab0_home.md lines 75, 79, 89).

3. **Location:** section 6 (Methods card), between the problem (5) and "What is this?" (7).
   **Issue:** This is an appendix-level item placed in the middle of the case. It offers the rigorous reference before the reader knows what the tool does, and it breaks the step from "that is the problem this tool exists for" to "What is this?". It is repeated as section 13, which is where it does its job.
   **Severity:** minor.
   **Suggested fix:** Move the card to the end of the page, merging it with section 13, or put it after section 8. If it must stay above the fold for citing scientists, keep it, but say so as a deliberate choice.
   **Verified against a source:** yes (desktop-dark-full.png; tab0_home.md lines 83–86 and 140).

4. **Location:** section 12 (privacy) vs section 11 (bring your own recording).
   **Issue:** The trust precondition arrives after the instruction it governs. The intended reader holds unpublished data. Section 11 tells them to paste their recording in, and the full assurance ("no server, no upload, no tracking") only comes in the next block. Section 11 does contain one small grey line about uploads, so the gap is partly covered.
   **Severity:** minor.
   **Suggested fix:** Put the privacy block before or at the top of "Bring your own recording", or promote that one line to the start of section 11.
   **Verified against a source:** yes (tab0_home.md lines 120–138; desktop-dark-full.png).

5. **Location:** the arc as a whole, after section 8.
   **Issue:** The page states the fix ("methods that disagree reveal the problem") but shows no evidence that the fix catches the problem it opened with. Nothing connects the four methods back to the three shaded events in the premise figure. This is a reasonable deviation for a landing page, but the page does not say so, and that leaves the opening problem unresolved.
   **Severity:** minor.
   **Suggested fix:** Add one sentence after section 8, such as "Load this trace in Tab 2 and watch the methods disagree around the shaded events", ideally as a link. Otherwise, record in the review that evidence is deliberately left to Tab 2 and the Methods reference.
   **Verified against a source:** partly. The order is verified in the artifact. Whether Tab 2 can load the premise trace was not checked.

6. **Location:** section 4 (Born / Last updated).
   **Issue:** These dates have no job in the argument and sit in its main path (see finding 1).
   **Severity:** minor. It is folded into finding 1's fix.
   **Suggested fix:** Move them to a footer or under the title.
   **Verified against a source:** yes.

The rest of the order holds. Section 7 comes before 8, so the definition precedes the method. Section 8 comes before 9, so the method precedes where to use it. Sections 9 → 10 → 11 go from orientation to a walkthrough to the reader's own data. The precondition "needs spikes you already know" first appears in section 7, early enough to judge everything after it. No section lacks a job except 4 and the placement of 6.
