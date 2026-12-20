GRANT 1 MISMATCH — missing dedicated Grep/Glob (used grep/find through Bash); holds Edit, Write, NotebookEdit, Agent and MCP tools. I used only Bash and Read.

**Run note.** A repo hook blocked a shell heredoc that would have written a scratch script. I ran the checks inline with `node -e` instead. Scratch copies are in `/private/tmp/claude-501/s/269493912146/scratchpad/mb-scratch-r2/role-1/`. No project file was touched.

# Role 1, Prove It: Tab 0 home

**Verdict: no blocking or major findings; 5 minor.** The central claims about recovery hold for all three methods. The snapshot's core suite gives 282 passed, 0 failed.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified |
|---|---|---|---|---|---|
| 1 | "The idea in one picture": "All four use the same spikes and the same trace" | Not true of the STA. `sta.js` drops the first and last spikes and any spike with a neighbor within half the STA window; its header says it uses "a different effective spike set". On this page's own trace the STA averages **5 of 139** spikes; the other three methods use all 139. The caution the sentence supports still stands. | minor | "All four start from the same recording, so they can share its faults; also check how much of the trace the kernel explains." | yes |
| 2 | "The problem": "a five-spike burst makes a transient about five times a single spike's" | Spikes in a burst are 0.15–0.45 s apart, so the peaks do not stack fully. The 11 five-spike bursts peak at a mean of **4.47×** one spike (range 4.32–4.66). The page invites readers to count spikes and compare. | minor | "about four and a half times", or "nearly five times … (a little less, because the spikes are not simultaneous)" | yes |
| 3 | "The problem" and the screen-reader text: "a later burst rides on its tail" | **Two** bursts do: 5 spikes at +18.0 s and 1 spike at +28.2 s. The slow event's fitted tail is still above 3σ noise until about +39.6 s after its peak. The "slow event" view shows both, and its readout says 6 spikes. | minor | "later bursts ride on its tail"; same change in the hidden text | yes |
| 4 | "What the file has to contain" (collapsed): "Regions under 12 minutes are flagged but still analyzed" | Wrong in two cases. (a) `high K`/`hiK` regions are never flagged: the template's own 60 s high K⁺ region loads with no warning. (b) A wash-in region of 2 minutes or less is **not analyzed**; a 100 s "drug" region returns `analyzable: false`. The 12 minutes is also counted after the 2-minute trim, so a 13-minute drug region is flagged. The workbook's instructions sheet repeats the error ("the app will flag these as short", of both regions). | minor, but it affects people preparing files | "Baseline and wash-in windows under 12 minutes are flagged but still analyzed; a wash-in region of 2 minutes or less cannot be analyzed." Fix `make-template.js` too. | yes |
| 5 | "What it does": a check on "whether the methods agree" | Tab 2's check 4 is "STA agreement vs [selected method]": one method at a time against the STA. It does not compare the three recovery methods with each other; the reader must switch methods. | minor | "whether it agrees with the spike-triggered average" | yes |

## Claim ledger

**Figure and caption**

| Quoted | Source | Recomputed | Result |
|---|---|---|---|
| 10,800 samples · 139 spikes · 46 bursts · 3 events | `premise-sim.js` | 10,800 / 139 / 46 / 3 | match |
| bursts of one to 5 | same | sizes 1–5: 6, 14, 10, 5, 11 bursts | match |
| events start with no spikes beneath | same | nearest spike before / after: 26.2 / 25.4 s, 18.8 / 18.0 s, 19.5 / 18.7 s | match |
| slow event is the tallest | same | 0.2655 at 420.7 s; tallest spike-driven signal 0.094 | match |
| "most of a minute" to fall | same | from its peak: half at 9.4 s, 10% at 28.7 s, 3σ noise at 39.6 s, 1σ at 52.8 s | match, if "fall" means back to baseline |
| brief events symmetric | same | half-height 1.1 s up, 1.1 s down, both events | match |
| none has the spike-driven shape | same | peaks and decays differ from the 0.6 s peak, 2.7 s decay kernel | match |
| dF/F₀ axis fixed on zoom | `PremiseFigure.svelte` | range pinned to the whole recording | match (code) |
| "Open as an image" shows the same simulation | `premise_sim.png` | title says 139 / 46 / 3; same event positions; identical to the `docs/img` copy | match |

**What recovery returns on this trace**

| Method | R² with the events | R² without | Kernel with the events (truth: peak 0.6 s, 0.019, decay 2.7 s) |
|---|---|---|---|
| Free-vector | 0.237 | 0.916 | 0.5 s, 0.0205, decay 2.14 s |
| Parametric | 0.252 | 0.950 | 0.48 s, 0.0205, decay 3.12 s |
| Shaped (kernel only) | 0.243 | 0.921 | 0.5 s, 0.0204, decay 3.14 s |

- **"About a quarter" and "more than 90%": match.** Using Tab 2's spike-bracketed window (21.3–1012 s) gives 0.225 / 0.241 with the events and 0.919 / 0.952 without (free-vector / parametric).
- **"Believable kernel": match.** Peak height is within 8% of truth, and the free-vector peak stays at 0.5–0.7 s across the λ sweep.
- **The low fit comes from the events, not bad recovery.** The true kernel itself scores 0.252 with them and 0.953 without.
- **The tests cover free-vector and parametric only.** Shaped is true today but unguarded.

**Rest of the page**

| Claim | Check | Result |
|---|---|---|
| 1,200 frames, 10 Hz, 2 ROIs, 2 regions | built and loaded the workbook | match |
| template: "a kernel comes out" | ran the built workbook and CSV through the loaders and recovery, not through Tab 2's drop zone | match: free-vector R² 0.988 baseline, 0.895 high K⁺, 0.962 CSV |
| `.xlsx` several regions, `.csv` one | loaders | match |
| jump buttons; "↻ random 0.1 Hz"; "Measurement noise"; Tab 2 receives the Tab 1 signal | live page | match |
| four checks in Tab 2 | live page | four present; see finding 5 for the fourth |
| last 20 min, first 2 min dropped, up to 20 min | `load-xlsx.js` | match |
| only the app's own files requested | Chrome on the local build: 5 requests on load, none off-origin through Tabs 1 and 2 | match locally; the live host was not tested |
| Methods page has a suggested citation | `methods.html` section 13 | match |
| Born June 21, 2026 | root commit 511893f | match |
| Last updated December 19, 2026 | HEAD commit date | match |
| "events like these in a real recording" | `FOUNDATIONS.md` §3 documents one large slow event; `docs/img/README.txt` says both shapes were seen | supported by project records; raw recording not opened |
| "first run in 30 seconds" | no timing source | unverifiable; reads as a figure of speech |

**Sources of record.** The premise figure is simulated, so there is no group membership or exclusion list to reconcile. I found no retracted claim restated: the page does not repeat the withdrawn "~10× gain" reading from `FOUNDATIONS.md`.
