# Tab 0 "Start here" — rendered page, as repaired

Rendered from the built bundle of commit 11db8a9 (not deployed), served by
`vite preview`, in Chrome. Text is the page's `innerText` in **visual** order: the header row, then
the premise figure (which CSS orders first), then the rest of the page in DOM order. The figure card's last paragraph ("A simulated recording: …") is visually hidden and read only by screen readers. The figure's
plots are canvas and carry no text; see the screenshots.

Generators: `src/App.svelte` (header), `src/lib/Help.svelte` (page), `src/lib/PremiseFigure.svelte`
(figure, caption, text equivalent), `src/lib/core/premise-sim.js` (the simulation the figure plots),
`src/lib/assets/methods_explainer.svg` (the "idea in one picture" figure).

## Screenshots

First screen, desktop 1440×900, dark: ![desktop dark](desktop-dark-first-screen.png)

First screen, desktop 1440×900, light: ![desktop light](desktop-light-first-screen.png)

First screen, laptop 1090×960, dark: ![laptop dark](laptop-dark-first-screen.png)

First screen, phone 393×659, dark: ![phone dark](phone-dark-first-screen.png)

First screen, phone 393×659, light: ![phone light](phone-light-first-screen.png)

Full page, desktop dark: ![desktop dark full](desktop-dark-full.png)

Full page, desktop light: ![desktop light full](desktop-light-full.png)

Full page, laptop dark: ![laptop dark full](laptop-dark-full.png)

Full page, phone dark: ![phone dark full](phone-dark-full.png)

Full page, phone light: ![phone light full](phone-light-full.png)

## Rendered text, in visual order

### Header row

```
← tonydefazio.com
Colonel Kernel
0 · Start here
1 · Convolution
2 · Kernel recovery
3 · Spike inference
```

### Premise figure (first on the page)

```
Drag across the plot to zoom · double-click to reset
Jump to:
brief event 1
slow event
brief event 2
whole trace

A simulated recording: 139 action potentials in 46 bursts of one to five, shown as ticks in a band beneath the calcium trace. Each burst produces a transient roughly proportional to the number of spikes in it. 3 more calcium events start with no action potentials beneath them. In time order: a brief, symmetric one; a slow one, the tallest in the trace, which decays for most of a minute while later spikes arrive on its tail; and a second brief one. None of them matches the shape and time course of the spike-driven transients.

Simulated, not a recording.  Shading marks where three calcium events start with no spikes (action potentials) beneath them; every other transient comes from a burst of one to five spikes. A method that assumes every event came from a spike can still return a believable kernel (the calcium one spike adds) from this trace. Open a still version ↗
10,800 samples · 139 spikes in 46 bursts · 3 spike-free events
```

### Rest of the page

```
Give Colonel Kernel a calcium recording and the spike times you already know. It recovers the kernel, the calcium shape that one spike adds, and shows how much of the recording that shape explains.

The problem, in one trace

After one spike, a calcium indicator brightens quickly, then fades. Most of the transients in the simulated trace above follow one rule: every spike adds that same shape, so a burst of five adds five of them together. That rule is the assumption Colonel Kernel lets you test.

Three calcium events break it. Each starts with no spikes beneath it, and none matches the spike-driven transients. Zoom in on one, or use the jump buttons. The two brief events are symmetric, where a spike-driven transient rises quickly and fades slowly. The slow event also rises faster than it fades, but each takes over four times as long as in the transient from a single spike. It is the tallest thing in the trace, and later spikes ride on its tail.

Recover a kernel from this trace and its spike times, and it looks believable. Here it is even close to the true one. The mistake would be to conclude that spikes account for the calcium: that kernel explains only about a quarter of the trace's variance. Without the three events, the recovered kernel explains more than 90%. Most of the difference is the slow event. With other spike times, the same events can distort the kernel as well.

What Tab 2's default method (free-vector) returns for the trace above. A: the dashed kernel is the one the trace was built from. B: shading marks where the slow event starts; the small rise in the prediction before the second burst is calcium from the spike-free events that leaked into the part of the kernel before the spike. C: how much of the trace's variance the recovered kernel explains.

A low fit does not say why; noise alone can cause one. Tab 2 draws the prediction over the trace, so look at where they part ways.

Here we know what the three events are, because we put them there. We have seen events like these in a real recording (unpublished), where the cause is harder to settle. It could be calcium that rose without a spike, an unusually large, slow response to an earlier spike, a spike the recording missed, signal from a neighboring cell or neuropil, or movement.

What it does

Tab 1 runs the rule forward: place spikes, choose a kernel, and add up one kernel per spike to build a trace. That adding up is called convolution. Tab 2 runs it backward: from a recording whose spikes you already know, it recovers the kernel. Four checks help you judge the result: the kernel's shape, how much of the trace it explains, how stable it is, and whether a simple average of the calcium around spikes agrees with it.

Four estimates that should agree

Colonel Kernel looks for the kernel in four ways: three recovery methods (free-vector, parametric, shaped) and the spike-triggered average (STA), the average calcium around each isolated spike. If one kernel links spikes to calcium, they should roughly agree. If they do not, find out why. One cause is not the kernel's fault: when spikes crowd together, the STA blurs and has few isolated spikes left to average. By default the STA covers 1 s on each side of the spike, so with a slow indicator, as in the trace above, it checks the rise and the peak but little of the decay.

Agreement is a consistency check, not proof. All four start from the same recording, so they can be wrong together. In the trace at the top of this page, the STA is nearly the same with and without the three events; it is the fit that shows the problem.

Three recovery methods and the STA compared. Illustrative curves, not data. Open full size ↗
The three tabs
TAB 1
Convolution
Build intuition: place some spikes, pick a kernel shape, and watch the calcium trace appear.
Open Tab 1 →
TAB 2 · START HERE WITH DATA
Kernel recovery
Load a recording whose spikes you know. Get the kernel, and four checks to help you judge how far to trust it.
Open Tab 2 →
TAB 3 · IN PROGRESS
Spike inference
Harder still: guessing the spikes from the trace alone. A demonstration of why specialized tools (CASCADE, MLspike, OASIS) exist for it.
Open Tab 3 →

Already have a recording? See what the file needs ↓

Your first run
Open Tab 1 and hit ↻ random 0.1 Hz to draw a fresh set of spikes.
Try different kernel shapes and sliders, and see the output trace update live.
Slide Measurement noise up and down to see what it does to the trace.
Jump to Tab 2 to recover the kernel from that signal.
Now break the rule: raise AP-independent calcium (AP: action potential), the slider under the tabs. It swaps spike-driven calcium for calcium that no spike caused, like the three events at the top of this page. Watch recording reconstruction R², how much of the trace the kernel explains. It collapses, often below zero, which means the prediction does worse than a flat line at the trace's mean.
Bring your own recording

You need two things: a calcium trace and the spike times you already know, from paired electrophysiology or another source independent of the calcium trace. Tab 2 does not find the spikes for you; knowing them is what makes measuring the kernel possible. Your recording is never uploaded.

Download the template workbook
.xlsx · recommended · several time regions
Download the CSV version
.csv · no spreadsheet needed · one time region

The template is a small simulated recording (1,200 frames at 10 Hz, 2 ROIs; the workbook also marks 2 time regions, baseline and high K⁺). Download it and drop it straight into Tab 2: a kernel comes out for each time region. With the workbook, double-click a shaded region to see its fit and checks. Once that works, paste your own columns over the example rows.

What the file has to contain
🔒
Your recordings never leave your computer

Everything runs inside your browser. There is no upload, no tracking, and no server that receives your data. The only requests this page makes are for the app's own files.

TO CHECK OR CITE THE METHOD
Methods & Mathematical Reference
The full mathematics, algorithms, validation rules, and a suggested citation, in one printable document.
↗

Born June 21, 2026
Last updated December 19, 2026
```
