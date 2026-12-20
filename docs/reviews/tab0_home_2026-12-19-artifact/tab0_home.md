# Tab 0 "Start here" — rendered page, as repaired

Rendered from the built bundle of commit 67f8ebe (not deployed), served by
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
▤ Full width
```

### Premise figure (first on the page)

```
Drag across the plot to zoom · double-click to reset
Jump to:
brief event 1
slow event
brief event 2
whole trace

A simulated recording: 139 action potentials in 46 bursts of one to 5, shown as ticks in a band beneath the calcium trace. Each burst produces a transient roughly proportional to the number of spikes in it. 3 more calcium events start with no action potentials beneath them. In time order: a brief, symmetric one; a slow one, the tallest in the trace, which decays for most of a minute while a later burst arrives on its tail; and a second brief one. None of them matches the shape of the spike-driven transients.

Simulated, not a recording.  Shading marks where three calcium events start with no action potentials beneath them; every other transient comes from a burst of spikes. Zoom in to count the spikes in a burst. The dF/F₀ axis stays fixed as you zoom. Open as an image ↗
10,800 samples · 139 spikes in 46 bursts · 3 spike-free events
```

### Rest of the page

```
Colonel Kernel recovers the kernel, the calcium shape that one spike adds, and shows you how much of the recording that shape explains.

The problem, in one trace

Most of this simulated trace follows one rule: every spike adds the same calcium shape, so a five-spike burst makes a transient about five times a single spike's. That rule is the assumption Colonel Kernel lets you test.

Three calcium events break it. Each starts with no action potentials beneath it. Zoom in on one, or use the jump buttons, and look at its shape. The slow event is the tallest thing in the trace; it takes most of a minute to fall, and a later burst rides on its tail. The two brief events are symmetric, up and down at the same rate. None of the three has the quick rise and slower decay of the spike-driven transients.

Give this trace to a method that assumes every calcium event came from a spike, and it still returns a believable kernel. What gives the problem away is the fit: that kernel explains about a quarter of the trace's variance, against more than 90% once the three events are removed. So Colonel Kernel reports the kernel and the evidence for it side by side, and the judgment is yours.

Here we know what the three events are, because we put them there. We have seen events like these in a real recording, where the cause is harder to settle: calcium that no spike triggered, an unusual response to a spike, a spike the recording missed, or a neighboring cell.

What it does

A calcium indicator brightens quickly after a spike, then fades. That is the kernel, and when spikes come close together their kernels add up into the trace you record.

Tab 1 runs this forward: build a trace from spikes and a kernel. Tab 2 runs it backward: take a recording whose spikes you already know and recover the kernel, with four checks on it: the kernel's shape, how much of the trace it explains, how stable it is, and whether the methods agree.

The idea in one picture

Three recovery methods and the spike-triggered average (STA) each look for a kernel in their own way. If one kernel links spikes to calcium, they should roughly agree. If they do not, find out why, with one exception: the STA is expected to blur when spikes crowd together.

Agreement is a consistency check, not proof. All four use the same spikes and the same trace, so also check how much of the trace the kernel explains.

Three recovery methods and the STA, side by side. Illustrative curves, not data. Open full size ↗
TO CHECK OR CITE THE METHOD
Methods & Mathematical Reference
The full mathematics, algorithms, validation rules, and a suggested citation — a standalone, printable document you can reference in your work.
↗
The three tabs
TAB 1
Convolution
Build intuition: place some spikes, pick a kernel shape, and watch the calcium trace appear.
Open Tab 1 →
TAB 2 · FLAGSHIP
Kernel recovery
The real tool. Load a recording with known spikes and a measured trace, and Colonel Kernel works backward to the kernel and reports four checks to help you judge how far to trust it.
Open Tab 2 →
TAB 3 · IN PROGRESS
Spike inference
The hard reverse problem: guessing spikes from a trace. A demonstration of why specialized tools exist for it.
Open Tab 3 →

Already have a recording of your own? Bring your own recording ↓

Your first run in 30 seconds
Open Tab 1 and hit ↻ random 0.1 Hz to draw a fresh set of spikes.
Try different kernel shapes and sliders, and see the output trace update live.
Slide Measurement noise up and down to see what it does to the trace.
Jump to Tab 2 to recover the kernel from that signal.
Ready for real data? Take the template below, drop it into Tab 2 to watch the loop work, then paste your own recording over it.
Bring your own recording

Colonel Kernel needs two things from you: a calcium trace and the spike times you already know — from paired ephys, or another source independent of the calcium trace. It does not find the spikes for you; knowing them is what makes measuring the kernel possible. Your recording is never uploaded: the file is read, and the template is built, inside your browser.

Download the template workbook
.xlsx · recommended · several time regions
Download the CSV version
.csv · no spreadsheet needed · one time region

The template is a small working recording (1,200 frames at 10 Hz, 2 ROIs; the workbook also marks 2 time regions, baseline and high K⁺). Download it and drop it straight into Tab 2: a kernel comes out. Once you have seen the loop work, paste your own columns over the example rows.

What the file has to contain
🔒
Your recordings never leave your computer

Everything runs inside your browser. There is no upload, no tracking, and no server that receives your data. The only requests this page makes are for the app's own files.

Methods & Mathematical Reference ↗

Born June 21, 2026
Last updated December 19, 2026
```
