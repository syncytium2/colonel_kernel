GRANT 5 MISMATCH — missing Grep, Glob; holds Bash, Edit, Write, Agent, Skill, ToolSearch, SubagentHandback and MCP tools (claude-artifacts, Claude Docs). Of these I used only Read. I made no edits, ran no shell commands and spawned nothing.

# Role 5 of 11: Line editor ("Kill Your Darlings"). Tab 0 "Start here" at commit 353c163

## Findings about the run (not about the artifact)

- **R1. No prose-tool output to paste.** The file `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch/role-5/prose-tool-output.txt` does not exist (Read returned "File does not exist"). Under my checklist, a tool that was not run is a failure, not a clean result. I did not run `murderboard_prose.sh` myself because the caller ruled out a shell for this role. The banned-construction and "the data is" results below come from reading the rendered text by hand (`tab0_home.md`, lines 50–141) against the process doc's list. They are not tool output. **The main thread must run `bash tools/murderboard_prose.sh` on the artifact and archive its output with this report**, or the record will show this check as unrun. The block word and sentence counts are also missing for the same reason.
- **R2. My grant did not match.** See the GRANT line. The run record's `roles:` line must say this role took the fallback path.

Banned list used: the house list in `.claude/agents/murderboard/05-kill-your-darlings.md`, lines 92–98 (generated from `doc_review_process.md`).

## Findings about the artifact

Columns: location · issue · severity · suggested fix · verifiable against a source?

1. **Figure text equivalent (`tab0_home.md` l.59; `PremiseFigure.svelte` text-equivalent paragraph).** The paragraph lists **three** events ("one tall, brief and symmetric, one rising slowly…, and a third brief one"), then says "**Neither** shape matches the spike-driven transients." "Neither" refers to two things, so the sentence miscounts its own list. This is the screen-reader version of the figure. · **major** · Replace with "None of the three matches the spike-driven transients." · yes (the list in the same paragraph)

2. **"The problem" para 3 (l.77; `Help.svelte` l.94–99).** It says "Zoom in on one", describes "One…" and "Another…", then says "Neither looks like…". The figure's jump buttons and caption name three events. The third brief event goes unmentioned, and "Neither" implicitly says there are two. · **major** · Either cover the third event ("The third is brief too.") and write "None of them looks like…", or scope it: "Two of them show it clearly: …". · yes (l.53–57 jump buttons and count)

3. **"The problem" para 1 (l.73; `Help.svelte` l.81–83): opener out of order, and it misdescribes the figure.** "Here is what a well-behaved recording would look like, and what actually turns up in one" was written to introduce the figure. CSS now places the figure first (`Help.svelte` l.413–430), so this sentence follows the thing it announces. "What actually turns up in one" also suggests a real recording, yet the caption says "Simulated, not a recording." This is throat-clearing. The payload is the second sentence (ticks are action potentials, the trace is calcium), and the caption already says it. · **major** · Cut the first sentence. Open the block with "The ticks along the bottom are action potentials…", or drop the block, since the figure caption covers it. · yes (caption l.56; CSS order rule)

4. **"What is this?" para 2 (l.91; `Help.svelte` l.138): banned word.** "**Crucially**, it will also tell you honestly…" is a "crucial" hit. "Honestly" is filler on top of it. · **minor** · Rewrite as "It also tells you when no single shape fits — often the scientifically interesting answer." · yes (banned list)

5. **Same sentence (l.91): em-dash pivot into an uplifting close.** "…when there isn't one clean shape that fits — **which is often the scientifically interesting answer**." This sentence also repeats l.81 ("or showing you when no single shape does"). · **minor** · Cut the sentence. l.81 already makes this claim in the right place. If it stays, state the reason concretely ("a mismatch means something other than spikes drives the calcium"). · yes (l.81)

6. **Bring your own recording, template paragraph (l.129; `BringYourData.svelte` l.83): banned form.** "The template is **not an empty skeleton — it is** a small working recording" is an instance of the *it's not A, it's B* construction. · **minor** · Rewrite as "The template is a small working recording (1200 frames at 10 Hz, 2 ROIs, 2 regions)." · yes (banned list)

7. **Same paragraph (l.129): the payload is buried and the sentence is padded.** "…and you have seen the whole loop work before you risk your own data on a format you have never watched succeed" says one idea twice ("seen work" and "never watched succeed"). · **minor** · Rewrite as "Drop it into Tab 2 and a kernel comes out, so you see the loop work before trying your own data. Then paste your columns over the example rows." · n/a (judgment)

8. **House rule: "data" is plural (l.136; `Help.svelte` l.220).** "Your data never **leaves** your computer" matches the "the data is" form: a determiner, then *data*, then a singular verb. · **minor** · Use "Your data never leave your computer", or sidestep it with "Nothing leaves your computer" or "Your recordings never leave your computer". · yes (house rule)

9. **Privacy claim stated twice back to back (l.133 and l.138).** "Colonel Kernel makes no network requests at all" closes the Bring-your-own block (`BringYourData.svelte` l.165–168). The next block (the lock card) says it again word for word. Also, "neither is anything you download [uploaded]" says nothing: downloads are not uploads. · **major** (the reader meets an identical sentence twice within about 40 words) · In `BringYourData`, keep only the claim specific to that block: "The template is built inside your browser; nothing you load is uploaded." Leave "no network requests" to the lock card. · yes (both sentences in the rendered text)

10. **Methods link appears twice (l.83–86 CTA and l.140 footnote).** The two describe the document in near-identical lists: "The full mathematics, algorithms, validation rules, and a suggested citation" and "equations, algorithms, and interpretation rules you can cite." · **minor** · Keep both links if the author wants an exit at the bottom, but cut the footnote to "Methods & Mathematical Reference ↗" with no second list. · yes

11. **Three-item rhythm lists.** l.138 "no server, no upload, and no tracking" and l.140 "equations, algorithms, and interpretation rules". The first earns its place: these are three distinct claims and each is true. The second is a rhythm list that repeats item 10. · **minor** (l.140 only) · Covered by the fix for item 10. · n/a

12. **Em-dash asides and pivots, l.75 and l.95.** l.75: "That is the whole assumption this tool exists to test — and mostly it holds." l.95: "There are several ways to ask… — and the honest trick is to try them all at once." In l.95, "the honest trick" is decoration, and "several" is vaguer than the caption's "four" two lines later. · **minor** · l.95: "Four methods ask 'is there a kernel here?' in different ways. If a real kernel exists, they roughly agree; when they disagree, the disagreement is the finding." l.75: keep "and mostly it holds" (it is true and it matters) but drop the dash. · yes (caption l.97, alt text `Help.svelte` l.152)

13. **"Honest" used three times as a darling (l.91 "honestly", l.95 "the honest trick", l.110 "An honest demonstration").** None of the three changes the meaning. · **minor** · Cut all three. Tab 3 becomes "A demonstration of the hard reverse problem…". · n/a

14. **Tagline (l.65; `Help.svelte` l.64–66) contradicts the page's argument.** "A friendly tool for a single idea: a burst of neural spikes **gets turned into** a smooth calcium signal" states the coupling as fact. Four paragraphs later the page says the tool works "rather than assuming the two are coupled" (l.81). "Friendly" is decoration, and the tagline's "we" appears nowhere else on the page. · **major** (the hero sentence is the first prose a reader meets, and it asserts the opposite of the premise) · Example: "Colonel Kernel recovers the shape that links spikes to calcium — and shows you when no single shape does." · yes (l.81, FOUNDATIONS premise per `Help.svelte` l.17–19)

15. **Block l.81: throat-clearing opener.** "That is the problem this tool exists for." repeats l.75's "the whole assumption this tool exists to test". The payload is the second sentence. · **minor** · Cut the first sentence. · yes

16. **"What is this?" section (l.89–91): passage test.** Payload: "The single glow-shape stamped down for every spike is called the kernel." The rest restates l.75–81 in a lower register ("little glows", "wavy trace", "the main event") for a reader who images calcium for a living. What it buys is the kernel's first explicit definition, and that is worth keeping. · **minor** · Cut to two sentences: the kernel definition, then "Build a trace from spikes and a kernel (Tab 1), or recover the kernel from a recording whose spikes you know (Tab 2)." · n/a (judgment; overlap with role 8 on register)

17. **Tab 1 card (l.102): redundant closing sentence, and an ambiguous "Start here".** "This is the gentle warm-up" repeats "Start here to build intuition". "Start here" also collides with Tab 0's own name, "0 · Start here" (l.41). · **minor** · Rewrite as "Build intuition: place some spikes, pick a kernel shape, and watch the calcium trace appear." · yes (header l.41)

18. **Ambiguous control hint (l.51): "Drag either band to zoom".** "Band" is defined only in the text equivalent (l.59, "ticks in a band beneath the calcium trace"), and l.77 says "drag across the trace". A cold reader cannot tell what the two "bands" are. · **minor** · Rewrite as "Drag across the trace or the spike row to zoom · double-click to reset". · yes

19. **Three names for one thing.** The same events are called "violations" (l.56), "shaded events" (l.56), "unexplained events" (l.57) and "brief event / slow event" (l.53–55). l.56 also uses "violations" and "shaded events" back to back. · **minor** (role 3 owns the consistency question; flagged here as a clarity cost) · Pick one name, e.g. "events with no spikes beneath them", and use it in the caption and the count line. · yes

20. **Number style is mixed.** "10,800 samples" (l.57) uses a thousands comma; "1200 frames" (l.129) does not. · **minor** · Write "1,200 frames" (or drop the comma from both); for US style, use the comma. · yes

21. **Heading and link text don't match.** The link reads "See what the file needs to look like ↓" (l.112); the heading it jumps to is "Bring your own recording" (l.120), and the spec sits under "What the file has to contain" (l.131). · **minor** · Make the link text match its target, e.g. "Bring your own recording ↓". · yes

## Checked, no finding

- US spelling throughout: "specialized", "analyzed", "behaviour" appears only in code comments, not rendered.
- Dates are in Month D, YYYY form: "June 21, 2026" and "December 19, 2026".
- SI units are spaced correctly: "10 Hz", "0.1 Hz".
- No hits for: *delve, leverage, robust, seamless, landscape, tapestry*, *it's worth noting*, *not just X but Y*, or an *In today's ___* opener. This is from a manual read only; see R1.
- l.77 "tall, brief and symmetric" is a real three-property description, not a rhythm list.
- l.122 is tight and its payload ("knowing them is what makes the recovered kernel a measurement rather than a guess") sits at the end, where it belongs.

## Passage-test summary (payload, and what the other words buy)

- **l.73:** payload is sentence 2; sentence 1 buys nothing (finding 3).
- **l.75:** payload is the last sentence (three events with no spikes); the rest is the assumption, which earns its place.
- **l.77:** payload is the last sentence ("not an action potential"); the shape descriptions are evidence and earn their place.
- **l.79:** payload is the last clause (a distorted kernel); this one is tight.
- **l.81:** payload is sentence 2; sentence 1 is throat-clearing (finding 15).
- **l.89–91:** payload is the kernel definition; the rest repeats l.81 (findings 5 and 16).
- **l.95:** payload is sentence 2; sentence 1 is decoration (finding 12).
- **l.129:** payload is "drop it into Tab 2 and a kernel comes out"; it is buried behind the banned form (findings 6 and 7).
- **l.133 / l.138:** the same payload appears twice (finding 9).
