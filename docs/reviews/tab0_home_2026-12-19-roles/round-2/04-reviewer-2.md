GRANT 4 MISMATCH — missing Grep, Glob as dedicated tools (used grep/find in Bash); holds Edit, Write, Agent, Skill and MCP tools (none used)

**Role 4 of 11, Reviewer 2.** 0 blocking, 2 major, 5 minor.

I imported the snapshot's `core/` from a scratch copy and ran recovery on the exact premise trace. I also clicked the three jump buttons in the live build and looked at the zoomed pictures. No project file was changed. Scripts and captures are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r2/role-4/`.

## Findings

**1. MAJOR · "The problem, in one trace", paragraph 2, last sentence · the figure contradicts the text**
- **Text:** "None of the three has the quick rise and slower decay of the spike-driven transients."
- **Picture:** Click "slow event". It shows a steep rise over about 2–3 s, then a long decay, which is a quick rise and slower decay.
- **Numbers:** It is built from the same double-exponential family as the spike kernel, stretched about 4.5×.

| | time to peak | half-height rise | half-height fall | fall ÷ rise |
|---|---|---|---|---|
| spike kernel | 0.60 s | 0.48 s | 2.11 s | 4.4 |
| slow event | 2.71 s | 2.18 s | 9.37 s | 4.3 |

- **Cost:** The reader is told to zoom in and look at the shape. The tallest event then refutes the sentence, and it is the one that carries the argument. What differs is its time scale and size, not its asymmetry.
- **Fix:** Replace the sentence with: "Neither kind matches the spike-driven transients: the brief events lack their slower decay, and the slow event has a similar outline but takes over four times as long to rise and to fall."
- **Also:** The hidden text equivalent says "None of them matches the shape of the spike-driven transients". Change it to "shape and time course".
- **Tests:** The suite checks that the slow event "decays far longer than it rises" (>3×). That is the property the page denies, so a passing suite gives this sentence no support.
- **Verified:** yes (code and rendered zoom).

**2. MAJOR · same section, paragraph 3 · "What gives the problem away is the fit" overstates what a low fit shows**
- **The numbers are right.** Variance explained by each method:

| trace | free-vector | parametric | shaped |
|---|---|---|---|
| with the three events | 0.237 | 0.252 | 0.260 |
| events removed | 0.916 | 0.950 | 0.921 |

- **The inference is not specific.** A low R² says something is unexplained, not that spike-free calcium is present. With no spike-free events at all, raising only the measurement noise from σ 0.0035 to 0.027 gives R² of 0.226 (free-vector) and 0.251 (parametric), the same "about a quarter".
- **Cost:** A researcher with a noisy but fully coupled cell would read a low fit as these events. The page never gives this caveat.
- **Fix:** Add after the percentages: "A low fit does not say why: noise alone can produce one. Look at where the trace and the prediction part ways." Tab 2 already draws that actual-versus-predicted overlay.
- **Verified:** yes (run).

**3. MINOR · same paragraph · "once the three events are removed" hides that one event does nearly all of it**
- Removing only the slow event raises R² from 0.237 to 0.756 (free-vector) and from 0.252 to 0.800 (parametric).
- Removing only one brief event leaves it at 0.247–0.253 (free-vector).
- The headline contrast therefore rests on a single extreme event, and the reader is led to credit all three.
- **Fix:** Add "most of that loss comes from the slow event alone".
- **Verified:** yes (run).

**4. MINOR · same paragraph · "it still returns a believable kernel" is one draw, stated like a rule**
- On this trace it is true. Peak height is 0.0205 against a true 0.019, and peak lag is 0.5 s against 0.6 s.
- I redrew the simulation with 200 other seeds and applied the test suite's own criterion (lag within 0.25 s, height within 20%). The parametric kernel passed 200 of 200. The free-vector, Tab 2's default method, passed 136 of 200.
- **Fix:** Say "here it still returns a believable kernel", or "it can still return". Do not generalize beyond this trace.
- **Verified:** yes (run).

**5. MINOR · same section, paragraph 1 · "about five times a single spike's"**
- The rule is exact per spike, but the peak the reader will measure is lower because spikes in a burst are spread over time. Of the 11 five-spike bursts, the 8 starting from a near-zero baseline peak at 4.3–4.7×. Overlap with an earlier transient lifts one to 4.95×.
- **Fix:** "a little under five times as tall", or "adds five of them together".
- **Verified:** yes (run).

**6. MINOR · same section, paragraph 4 · "We have seen events like these in a real recording" gives no frequency or pointer**
- It does honestly say one recording, and it lists alternative causes. But the reader cannot tell whether this is one event in one cell or common, and nothing is linked.
- FOUNDATIONS §3 documents one such episode in detail: crest 0.247 dF/F₀, a six-second rise, no spikes beneath it. The Methods page describes the same recording under "Positive control (real data)".
- **Fix:** Say "in one real recording", and link that Methods passage.
- **Verified:** yes for the sources. I did not check the recording itself.

**7. MINOR · "Your first run in 30 seconds" · the first run never shows the problem the page opens with**
- The steps use a trace where every calcium event is spike-driven, so Tab 2 reports a good fit (R² 0.916 in my run).
- Tab 2 has an "AP-independent calcium" slider that makes the fit fail, and the page never mentions it.
- **Fix:** Add a step: "In Tab 2, raise **AP-independent calcium** and watch how much of the trace the kernel explains."
- **Verified:** yes (live build).

## Checked, no finding
- **Counts:** 139 spikes, 46 bursts of 1–5 and 10,800 samples all match the simulation.
- **"No action potentials beneath":** The nearest spike before any of the three onsets is 18.8 s away, and the nearest after is 18.0 s. The raster is visibly empty under all three shaded bands.
- **"Most of a minute to fall":** The slow event reaches 10% of peak after 29 s and the noise level after about 53 s. The "later burst on its tail" is visible at about 437 s.
- **Brief events symmetric:** They are Gaussian by construction and look symmetric when zoomed.
- **Agreement is "a consistency check, not proof":** Correctly caveated, including the shared spikes and trace. The premise trace bears it out: the three recovery methods still agree (peaks at 0.48–0.50 s) while R² is about 0.25. The figure's bottom line carries the same caution.
- **STA exception:** It holds here. The STA peaks at 0.9 s even with the events removed.
- **Explainer figure:** Labeled "Illustrative curves, not data", so it does not pose as validation.
- **Privacy claim:** Loading the page and visiting Tabs 1 and 2 produced same-origin requests only. I did not test a file load or the deployed site.
- **Core tests:** 282 passed, 0 failed.
