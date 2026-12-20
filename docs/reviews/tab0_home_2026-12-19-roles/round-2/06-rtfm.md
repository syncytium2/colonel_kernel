GRANT 6 MISMATCH — missing none (WebSearch and WebFetch are deferred, not used); holds Edit, Write, NotebookEdit, Agent and MCP tools (none used)

# Role 6, RTFM: findings on Tab 0

No blocking findings. The central quantitative claim holds at the shipped settings. One sentence about the slow event's shape is wrong, and the explainer's STA panel misdescribes the STA the app runs.

## On the page

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | "The problem, in one trace", paragraph 2: "None of the three has the quick rise and slower decay of the spike-driven transients." | **False for the slow event.** It is the same double-exponential family as the spike kernel (`ap-independent.js:67`, τrise 1.0 s, τdecay 12 s). It rises to peak in 2.7 s and falls to 10% in 28.7 s, about 1:11. A single-spike transient rises in 0.5 s and falls to 10% in 6.5 s, about 1:13. The event is asymmetric in the same way, only several times slower. The reader is told to zoom in and look at the shape, and will see a fast rise and slow decay. | major | "None of the three matches the spike-driven transients: the brief events are symmetric, and the slow one rises and falls several times more slowly." The hidden text equivalent ("None of them matches the shape…") is already correct. | yes: simulation run and source |
| 2 | "The idea in one picture", STA panel (desktop and phone SVG; text at `scripts/dataset-summary/methods_explainer.py:109`): "snip the calcium around every spike (pale), average." | **The app's STA does not use every spike.** `sta.js` drops the first and last events and any spike with a neighbor within half the STA window. On this page's own simulated trace it keeps **5 of 139** spikes, at both the Tab 2 default window (±1 s) and the core default (±2 s). The Methods page the reader is sent to says "each isolated spike". | major | "snip the calcium around each isolated spike (pale), average." Regenerate both SVGs. | yes: code, run, `methods.html` §7 |
| 3 | Same panel, "blurs when spikes crowd"; and the body text, "the STA is expected to blur when spikes crowd together" | Incomplete for this implementation. Crowding also leaves few spikes to average, so the STA can become noisy or empty. Blur still occurs, because the exclusion radius (0.5 s at the Tab 2 default) is much shorter than the kernel's decay. | minor | Body text: "the STA is expected to blur, or to have few spikes left to average, when spikes crowd together." | yes: code and run |
| 4 | Paragraph 2 and the hidden text equivalent: "a later burst rides on its tail" / "a later burst arrives on its tail" | Two bursts do: at 436.5 s (5 spikes) and 446.7 s (1 spike). The slow event peaks at 421.2 s and is still near 10% of peak at the second. The second bump is visible in the screenshots. | minor | "later bursts ride on its tail" in both places. | yes: run and screenshot |

## In the linked Methods page (outside the artifact, but the page sends readers there "to check or cite the method")

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 5 | `public/methods.html` §5 (the same "hidden default" point recurs in §14) | It says MATLAB's `deconvreg` applies its Laplacian prior "with no exposed parameter". MathWorks documents `deconvreg(I,psf,np,lrange,regop)`: noise power, Lagrange-multiplier search range and regularization operator are all inputs, and the multiplier is returned as `lagra`. | major for that document | "`deconvreg` chooses the strength automatically unless you set the noise power or multiplier range; Colonel Kernel makes λ an explicit control." | yes: MathWorks page read |
| 6 | `public/methods.html` eq. (4) | The penalty is written λ²‖Lk‖². The code uses λ‖Lk‖² (`deconvolve.js`: denominator `\|S\|² + λ·\|Lap\|²`). Someone reproducing the reported λ = 0.002–3 from the equation would use the wrong strength. | major for that document | Write λ‖Lk‖². | yes: code |

## Checked and correct

**The fit claim: "about a quarter of the trace's variance, against more than 90% once the three events are removed".** I ran the shipped code at the Tab 2 defaults (λ = 0.002, kernel window ±5 s, binned counts).

| Method | R² with events | R² without events |
|---|---|---|
| Free-vector | 0.237 | 0.916 |
| Parametric | 0.252 | 0.950 |
| Shaped (own fixed dials) | 0.260 | 0.921 |

- Free-vector R² barely moves at λ = 0.1 and 3 (0.238 with events, 0.917–0.918 without).
- "Removed" here means the simulated events were subtracted from the trace, not that frames were masked out.
- This is the retained-kernel R². Tab 2 also shows a "full-latent R²" near 1.0, which is a machinery check and not the number this page means.

**"Still returns a believable kernel".** With the events present, all three methods peak at about 0.5 s, with height about 0.020–0.021. The simulation's true kernel peaks at about 0.6 s with height 0.019.

**"About five times a single spike's".** Isolated five-spike bursts peak at 4.3–4.7 times a single spike, because the spikes are spread over time. "About" covers it.

**Other claims:**
- 139 spikes, 46 bursts of one to five, and three events with no spikes at onset.
- The brief events are symmetric: 1.1 s to half height on each side.
- "Most of a minute to fall" is defensible: 37 s to 5% of peak, 56 s to 1%.
- "Agreement is a consistency check, not proof" is right, and this simulation shows why: the three recovery methods agree while explaining only a quarter of the variance.
- The four checks named on the page match Tab 2 and Methods §8.
- The requirement that spike times be independent of the calcium trace is correct.

**First-run steps and template, in the live build:**
- Tab 1's "↻ random 0.1 Hz" gave 37 spikes. Tab 2 picked up the signal and recovered a kernel (R² 0.916, STA 31 of 37 spikes).
- The downloaded workbook loaded as 1,200 frames, 2 ROIs and 2 regions, and plotted kernels for both regions. The four checks stay blank until a region is double-clicked, which Tab 2 says on screen.

**Not checked:** I did not run the CSV template or the full test suite. I read the MLspike abstract only (PMC4960309), as background; no finding depends on it. One eLife page I tried as optional background returned no usable text, and I did not pursue it. Nothing on this page cites it.

unreached: 0

Scratch scripts: `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r2/role-6/` (`a.mjs`, `b.mjs`, `c.mjs`, `live.mjs`). No project files were modified.
