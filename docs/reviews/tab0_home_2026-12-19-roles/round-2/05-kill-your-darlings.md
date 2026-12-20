GRANT 5 MISMATCH — missing Grep, Glob (searches done with grep through Bash); holds forbidden tools Bash, Edit, Write, NotebookEdit, Agent, Skill and MCP tools. Only Bash and Read were used; nothing was modified.

# Role 5, "Kill Your Darlings": Tab 0 home page

**Summary:** no blocking findings, 2 major, 13 minor. The sentences are mostly clean. The main cost to the reader is repetition: the tabs, the template workflow and the privacy promise are each told twice. One sentence carrying the page's key numbers can be misread.

## Findings

Line numbers are those of `tab0_home.md`.

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | L75, "that kernel explains about a quarter of the trace's variance, against more than 90% once the three events are removed" | This reads as one kernel scored on two traces. The test behind it compares two separate fits (`dirty.fv/pm` and `clean.fv/pm`), each scored on its own trace. "Removed" also sounds like something the app does to a recording. | major | "That kernel explains about a quarter of the trace's variance. Simulate the same trace without the three events, recover the kernel again, and it explains more than 90%." | yes, `core.test.mjs` L956–962 |
| 2 | L83 and L96–108 | The tabs are described twice. L83's Tab 1 and Tab 2 sentences return as the cards, and "four checks" appears in both. L83 names the checks; the card only counts them. | major | Keep L83, which has the content. Cut the Tab 2 card to "Load a recording whose spikes you know. Get the kernel, and four checks on how far to trust it." | yes, `Help.svelte` |
| 3 | L117 (step 5) and L127 | The template instructions (download, drop into Tab 2, paste your own over it) appear twice, about 10 lines apart. Step 5 is also not part of a "first run in 30 seconds". | minor | Delete step 5. The next section opens with the same instruction. | yes |
| 4 | L120 last sentence and L131–133 | The privacy promise is made twice in adjacent boxes. Within L131–133, the heading, "Everything runs inside your browser" and "no upload" overlap again. | minor | Cut L120's last sentence, or reduce it to "Your recording is never uploaded." Keep the L133 box. | yes |
| 5 | L117, L127, "watch the loop work", "seen the loop work" | "The loop" is never defined. It is the developers' word (see the comment in `BringYourData.svelte`). A neuroscientist may look for a loop in the app. | minor | "Once you have seen it work, paste your own columns over the example rows." | yes |
| 6 | L73 | The payload is the last sentence: none of the three has the spike-driven shape. It arrives after five sentences of description. "Symmetric, up and down at the same rate" says one thing twice. | minor | "Three calcium events break it. Each starts with no action potentials beneath it, and none has the quick rise and slower decay of the spike-driven transients. Zoom in on one, or use the jump buttons. The slow event is the tallest thing in the trace; it takes most of a minute to fall, and a later burst rides on its tail. The two brief events rise and fall at the same rate." | yes, `ap-independent.js` shapes |
| 7 | L87, "If they do not, find out why, with one exception: the STA is expected to blur…" | The exception is attached to an instruction, so it reads as "do not find out why". The meaning is that STA disagreement has a known benign cause. | minor | "If they do not, find out why. One cause is harmless: the STA blurs when spikes crowd together." | yes, FOUNDATIONS four checks and spike-rate paragraph |
| 8 | L77, "events like these … an unusual response to a spike" | L73 defines these events as having no spike beneath them, then L77 offers a response to a spike as a cause. The link is missing. In the real case the event began just after a spike. | minor | "…an unusually large, slow response to a spike just before it…" | yes, FOUNDATIONS L327–333 (onset +0.46 s after the last AP) |
| 9 | L81, "That is the kernel" | "That" points to the indicator's general behavior, not to the response to one spike. It also re-defines a term L67 already defined, in different words. | minor | "After one spike, a calcium indicator brightens quickly, then fades. That shape is the kernel. When spikes come close together, their kernels add up into the trace you record." | yes |
| 10 | L83 "runs it backward", L103 "works backward", L107 "The *hard* reverse problem" | Two different inversions share one metaphor. Tab 2 finds the kernel from known spikes; Tab 3 finds spikes from a trace. The reader has to work out which reverse is meant. | minor | Tab 3 card: "Harder still: guessing the spikes from the trace alone. A demonstration of why specialized tools exist for it." | yes |
| 11 | L120, "It does not find the spikes for you" | The subject is Colonel Kernel, but Tab 3, one section up, guesses spikes. | minor | "Tab 2 does not find the spikes for you; …" | yes, Tab 3 card |
| 12 | L58, L60, L61, L71, L73 | The same thing is called "action potentials" and "spikes", sometimes in one sentence (L60), and never equated. Researchers will cope; trainees should not have to check. "Burst" also covers single spikes ("bursts of one to 5"), while the caption says every other transient "comes from a burst of spikes". | minor | Use "spikes" throughout, with "spikes (action potentials)" at first use in the caption. Caption: "every other transient comes from one to five spikes." | yes, `premise-sim.js` clusters of 1–5 |
| 13 | L92–94, Methods card | "To check or cite the method", "a suggested citation" and "you can reference in your work" say the same thing three times. | minor | "The full mathematics, algorithms, validation rules and a suggested citation, in one printable document." | yes |
| 14 | L101–103, "FLAGSHIP" and "The real tool." | Both are self-description, and neither tells the reader what Tab 2 does. "The real tool" also implies Tab 1 is not one. | minor | Cut "The real tool." Replace the badge with "Tab 2 · start here with data", or plain "Tab 2". | judgment |
| 15 | Collapsed panel under L129 (`BringYourData.svelte`) | Two unclear sentences. "It does not have to match the frame count, and must never be padded to" has a dangling "to". "All three numbers are adjustable" follows four stated durations: last 20 min, first 2 min, up to 20 min, under 12 min. | minor | "It can be shorter than the trace; leave the rest blank, do not pad it." Then name the adjustable settings instead of counting them. | wording yes; which settings adjust in Tab 2 not checked |

**Smallest trims, optional:** L110 says "recording of your own? Bring your own recording". Use "Already have a recording? See what the file needs ↓".

## Tool output, pasted

```
/Users/syncytium/Developer/colonel_kernel-worktrees/mb-snapshot-r2/docs/reviews/tab0_home_2026-12-19-artifact/tab0_home.md
  line   construction                       kind   context
  — no banned construction found

  blocks (word counts are mechanical; WHICH sentence is the payload is role 5's call)
  1         10 words    1 sentences
  3         74 words    4 sentences
  8         23 words    1 sentences
  12         2 words    1 sentences
  14         7 words    1 sentences
  16         7 words    1 sentences
  18         7 words    1 sentences
  20         7 words    1 sentences
  22         7 words    1 sentences
  24         7 words    1 sentences
  26         7 words    1 sentences
  28         7 words    1 sentences
  30         7 words    1 sentences
  32         7 words    1 sentences
  34         6 words    1 sentences
  36         3 words    1 sentences
  38        23 words    1 sentences
  48         7 words    1 sentences
  50        23 words    1 sentences
  58        93 words    5 sentences
  60        61 words    4 sentences
  64         5 words    1 sentences
  66        24 words    1 sentences
  69         5 words    1 sentences
  71        38 words    2 sentences
  73        81 words    6 sentences
  75        69 words    3 sentences
  77        50 words    2 sentences
  79         3 words    1 sentences
  81        29 words    2 sentences
  83        54 words    2 sentences
  85         5 words    1 sentences
  87        48 words    3 sentences
  89        28 words    2 sentences
  91       147 words    8 sentences   << over 120
  110       12 words    1 sentences
  112       89 words    6 sentences
  120       63 words    3 sentences
  122       24 words    1 sentences
  127       53 words    3 sentences
  129       13 words    1 sentences
  133       30 words    3 sentences
  135        5 words    1 sentences
  137       10 words    1 sentences
  1 block(s) over 120 words — for each, name its payload sentence and where it sits
```

## Passage test: the columns the tool cannot fill

L1–34 are the artifact's wrapper, not page copy. Headings, buttons and other short labels are omitted.

| Block | Payload | Where it sits | What the other words buy |
|---|---|---|---|
| L58 (screen-reader text) | Three events start with no spikes and do not match the spike-driven shape | split between sentence 3 and the last | The description a listener needs in place of the plot. Keep. |
| L60 | Shading marks calcium that starts without spikes | sentence 2 | Simulation notice, zoom tip, fixed-axis note. All earn their place. |
| L67 | What the tool does, and what a kernel is | the only sentence | Nothing to cut. |
| L71 | Every spike adds the same shape, and that is the assumption under test | both sentences | The five-spike example is concrete. Keep. |
| L73 | None of the three has the spike-driven shape | **last** | Description a viewer can check against the plot. Promote the payload (finding 6). |
| L75 | A believable kernel can come with a poor fit | sentences 1–2 | The numbers are evidence a skeptic would want. Fix their wording (finding 1). |
| L77 | In a real recording, the cause is hard to settle | sentence 2 | The four candidate causes. Keep. |
| L81 | The trace is kernels added up | sentence 2 | A second definition of the kernel (finding 9). |
| L83 | Tab 2 recovers the kernel, with four checks | sentence 2 | The list of checks is the only place they are named. Keep here, trim the card. |
| L87 | The methods should roughly agree if one kernel links spikes to calcium | sentence 2 | The STA exception is needed but badly joined (finding 7). |
| L89 | Agreement is not proof | **first** | The reason. Good block. |
| L91–108, over 120 | None: this is not a passage. The tool merged a figure caption, the Methods card, a heading and three tab cards. | n/a | No single element on the page is over-long. The excess is duplication with L83 (finding 2). |
| L112–117 | Draw spikes, change the kernel, recover it | steps 1–4 | Step 5 belongs to the next section (finding 3). |
| L120 | You must supply a trace and known spike times | **first** | The last sentence repeats L133 (finding 4). |
| L127 | Drop the template into Tab 2 and a kernel comes out | sentence 2 | The template's size and contents are useful. |
| L133 | Nothing is uploaded | heading and sentence 2 | Mild restatement. The last sentence is specific and checkable. Keep it. |

## Checked and clean

- **Banned list:** the process document's default list, run by the script. No hits, and none found on a read-through, including the rhetorical forms.
- **"Data" as plural:** no singular use in the rendered text.
- **US English:** "judgment", "neighboring" and "analyzed" are consistent. A grep of `Help.svelte`, `BringYourData.svelte` and `public/methods.html` for "judgement", "neighbour", "colour" and "analyse" found nothing. Dates are Month D, YYYY.
- **Control names:** "↻ random 0.1 Hz" matches the Tab 1 button, and "Measurement noise" appears in `App.svelte`.
- **Images opened:** desktop dark full page and phone dark first screen. I did not open the other eight or the live render.
