# Tab 0 "Start here" — rendered page, as shipped

Rendered from the built bundle of commit 353c163 (live as `assets/index-DVy-0gIK.js`), served by
`vite preview`, in Chrome. Text is the page's `innerText` in **visual** order: the header row, then
the premise figure (which CSS orders first), then the rest of the page in DOM order. The figure's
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
Drag either band to zoom · double-click to reset
Jump to:
brief event 1
slow event
brief event 2
Simulated, not a recording — the model the tool assumes, plus three violations of it. The shaded events have no action potentials beneath them. The dF/F₀ axis stays fixed as you zoom, so amplitudes remain comparable.
10,800 samples · 139 spikes in 46 bursts · 3 unexplained events

A simulated recording: 139 action potentials in 46 bursts of one to five, shown as ticks in a band beneath the calcium trace. Each burst produces a transient roughly proportional to the number of spikes in it. Three further calcium events have no action potentials beneath them at all — one tall, brief and symmetric, one rising slowly and decaying for most of a minute, and a third brief one. Neither shape matches the spike-driven transients. Open the rendered figure ↗
```

### Rest of the page

```
A friendly tool for a single idea: a burst of neural spikes gets turned into a smooth calcium signal, and we want to see the shape that links the two.

Born June 21, 2026
·
Last updated December 19, 2026

The problem, in one trace

Here is what a well-behaved recording would look like, and what actually turns up in one. The ticks along the bottom are action potentials, arriving in bursts of one to five; the trace above them is the calcium signal.

Every burst stamps down the same shape once per spike, so a five-spike burst makes a transient about five times a single spike's. That is the whole assumption this tool exists to test — and mostly it holds. But three of the calcium events here have no action potentials underneath them at all, and the tallest is bigger than anything the spikes produced.

Zoom in on one — drag across the trace, or use the jump buttons — and look at its shape. One is tall, brief and symmetric, up and down at the same rate. Another rises more slowly and then takes most of a minute to fall, with a later burst riding on its decaying tail. Neither looks like the spike-driven transients around them, and that is the tell: whatever produced them, it was not an action potential.

Real recordings do this. Hand that trace to a tool that assumes every calcium event came from a spike, and it will happily return a kernel — one distorted by events the spikes never caused.

That is the problem this tool exists for. Colonel Kernel measures the relationship between spikes and calcium — recovering the shape that links them, or showing you when no single shape does — rather than assuming the two are coupled.

FOR SCIENTISTS & CITATION
Methods & Mathematical Reference
The full mathematics, algorithms, validation rules, and a suggested citation — a standalone, printable document you can reference in your work.
↗
What is this?

When a neuron fires, a calcium indicator lights up and then fades — a quick rise and a slow decay. Fire several times close together and those little glows pile up into one wavy trace. The single glow-shape that gets stamped down for every spike is called the kernel.

Colonel Kernel lets you work with that relationship in both directions: build a trace from spikes and a kernel, or — the main event — take a real recording where the spikes are already known and recover the kernel. Crucially, it will also tell you honestly when there isn’t one clean shape that fits — which is often the scientifically interesting answer.

The idea in one picture

There are several ways to ask “is there a kernel here?” — and the honest trick is to try them all at once. If a real kernel exists, they roughly agree; when they disagree, that disagreement is itself the finding.

The four recovery methods, side by side.
Open full size ↗
The three tabs
TAB 1
Convolution
Start here to build intuition. Place some spikes, pick a kernel shape, and watch the calcium trace appear. This is the gentle warm-up.
Open Tab 1 →
TAB 2 · FLAGSHIP
Kernel recovery
The real tool. Load a recording with known spikes and a measured trace, and Colonel Kernel works backwards to find the kernel — and scores how much to trust it.
Open Tab 2 →
TAB 3
Spike inference
An honest demonstration of the hard reverse problem — guessing spikes from a trace — shown so you can see why specialized tools exist for it. (In progress.)

Already have a recording of your own? See what the file needs to look like ↓

Your first run in 30 seconds
Open Tab 1 and hit ↻ random 0.1 Hz to scatter some spikes.
Try different kernel shapes and sliders — see the output trace update live.
Nudge Measurement noise up to make it look like real data.
Jump to Tab 2 to recover the kernel from that signal.
Ready for real data? Take the template below, drop it into Tab 2 to watch the loop work, then paste your own recording over it.
Bring your own recording

Colonel Kernel needs two things from you: a calcium trace and the spike times you already know — from paired ephys, or any source you trust. It does not find the spikes for you; knowing them is what makes the recovered kernel a measurement rather than a guess.

Download the template workbook
.xlsx · recommended · supports regions
Download the CSV version
.csv · no spreadsheet needed · single region

The template is not an empty skeleton — it is a small working recording (1200 frames at 10 Hz, 2 ROIs, 2 regions). Download it and drop it straight into Tab 2: a kernel comes out, and you have seen the whole loop work before you risk your own data on a format you have never watched succeed. Then paste your columns over the example rows.

What the file has to contain

Nothing you load is uploaded, and neither is anything you download — the template is built inside your browser. Colonel Kernel makes no network requests at all.

🔒
Your data never leaves your computer

Everything runs inside your browser. There is no server, no upload, and no tracking — Colonel Kernel makes no network requests at all, so unpublished recordings stay entirely on your machine.

Want the rigorous version — equations, algorithms, and interpretation rules you can cite? Read the Methods & Mathematical Reference.
```
