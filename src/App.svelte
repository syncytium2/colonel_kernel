<script>
  import Plot from './lib/Plot.svelte';
  import Tab2 from './lib/Tab2.svelte';
  import BeatTheColonel from './lib/BeatTheColonel.svelte';
  import StampTheKernel from './lib/StampTheKernel.svelte';
  import GuessTheSpikes from './lib/GuessTheSpikes.svelte';
  import Shell from './lib/Shell.svelte';
  import Help from './lib/Help.svelte';
  import Tab3 from './lib/Tab3.svelte';
  import ApIndependentBar from './lib/ApIndependentBar.svelte';
  import BringYourData from './lib/BringYourData.svelte';
  import BlinkFlag from './lib/BlinkFlag.svelte';
  import {
    makeGrid,
    rasterize,
    buildKernel,
    defaultParams,
    convolveOnGrid,
    KERNEL_LIBRARY,
    NOISE_LEVEL_MAX,
    sigmaForLevel,
    addAWGN,
    mulberry32,
    mixApIndependent,
  } from './lib/core/index.js';

  // --- tab selection ---
  // First-time landing is Tab 0 (Start here) — the accessible on-ramp for naive
  // users. Direct/screenshot links still work: #tab1 / #tab2 / #tab3 (and #tab0/#help)
  // pick their tab explicitly.
  const LAB_TAB = 9;
  const LAB_REVIEW_TAB = 10;
  const REVIEW_TAB = 11;
  function initialTab() {
    if (typeof location === 'undefined') return 0;
    const h = location.hash.replace('#', '');
    if (h === 'lab' && import.meta.env.DEV) return LAB_TAB;
    if (h === 'lab-review' && import.meta.env.DEV) return LAB_REVIEW_TAB;
    if (h === 'review' && import.meta.env.DEV) return REVIEW_TAB;
    if (h === 'tab4' || h === 'data') return 4;
    if (h === 'tab3' || h === 'tab3-play') return 3;
    if (h === 'tab2' || h === 'tab2-play') return 2;
    if (h === 'tab1' || h === 'tab1-play') return 1;
    if (h === 'tab0' || h === 'help' || h === 'start') return 0;
    return 0;
  }
  let tab = $state(initialTab());

  // DEV-ONLY lab page (ADR-0053): kernels compared across extractions of RAW fluorescence.
  // Same arrangement as Tab 2's LabPicker (ADR-0048): the ONLY reference to the component is
  // this dynamic import behind `import.meta.env.DEV`, which Vite substitutes to `false` in a
  // build, so no chunk is emitted and `npm run lab-check` proves it. Never import it statically.
  let LabExtraction = $state(null);
  if (import.meta.env.DEV) import('./lib/lab/LabExtraction.svelte').then((m) => (LabExtraction = m.default));
  // The review page (every recording, one scale): the same arrangement, the same rule.
  let LabReview = $state(null);
  if (import.meta.env.DEV) import('./lib/lab/LabReview.svelte').then((m) => (LabReview = m.default));
  // DEV-ONLY review page (ADR-0054): jsMLspike's inferred events, reviewed blind. Same gating as #lab.
  let ReviewPage = $state(null);
  if (import.meta.env.DEV) import('./lib/review/ReviewPage.svelte').then((m) => (ReviewPage = m.default));

  // --- controls (FOUNDATIONS §11) ---
  // Surfaced by default: place spikes, shape the kernel, see the output.
  // Advanced (collapsed): the global timebase.
  const SPIKE_RATE_HZ = 0.1; // default input: a random Poisson spike train at 0.1 Hz
  const DEFAULT_DURATION = 300; // s — a realistic recording-length window
  const DEFAULT_RATE = 10; // Hz — a typical calcium-imaging frame rate

  // Random Poisson spike train (exponential inter-spike intervals, mean 1/rate),
  // formatted for the spikes text box. Seeded so the default is reproducible and the
  // "randomize" button draws a fresh-but-stable train (same idiom as the noise reseed).
  function randomSpikeText(rateHz, durationS, seed) {
    const rand = mulberry32(seed);
    const out = [];
    let t = 0;
    for (let guard = 0; guard < 100000; guard++) {
      t += -Math.log(1 - rand()) / rateHz;
      if (t >= durationS) break;
      out.push(t.toFixed(1));
    }
    return out.join(', ');
  }

  let spikeSeed = $state(7);
  let spikesText = $state(randomSpikeText(SPIKE_RATE_HZ, DEFAULT_DURATION, 7));
  let sampleRate = $state(DEFAULT_RATE);
  let duration = $state(DEFAULT_DURATION);

  function randomizeSpikes() {
    spikeSeed = (spikeSeed + 1) | 0;
    spikesText = randomSpikeText(SPIKE_RATE_HZ, duration, spikeSeed);
  }
  let kernelId = $state('calcium');
  let params = $state(defaultParams('calcium'));
  // Shared width preference for the plot shell (both tabs). false = capped (1600px),
  // true = full-bleed. A view pref only; lives here so Tab 1 and Tab 2 obey one toggle.
  let wide = $state(false);
  // Per-tab game ("Play") modes. Tab-local; Learn mode is unchanged. Switched from the top of
  // each tab's own sidebar (ModeSwitch via Shell), not from the nav. #tab1-play etc. open one.
  const playHash = typeof location === 'undefined' ? '' : location.hash.replace('#', '');
  let challenge1 = $state(playHash === 'tab1-play'); // Tab 1 · Stamp the kernel
  let challenge2 = $state(playHash === 'tab2-play'); // Tab 2 · Beat the Colonel
  let challenge3 = $state(playHash === 'tab3-play'); // Tab 3 · Guess the spikes
  // Build provenance for the header (vite.config define; '' when built outside git).
  const BUILD_BORN = typeof __BUILD_BORN__ !== 'undefined' ? __BUILD_BORN__ : '';
  const BUILD_UPDATED = typeof __BUILD_UPDATED__ !== 'undefined' ? __BUILD_UPDATED__ : '';
  const BUILD_COMMIT = typeof __BUILD_COMMIT__ !== 'undefined' ? __BUILD_COMMIT__ : '';
  const BUILD_LINE = [
    BUILD_BORN && `born ${BUILD_BORN}`,
    BUILD_UPDATED && `updated ${BUILD_UPDATED}`,
    BUILD_COMMIT && `v${BUILD_COMMIT}`,
  ].filter(Boolean).join(' · ');
  const mode1 = $derived({ play: challenge1, label: 'Stamp the kernel', onchange: (v) => (challenge1 = v) });
  const mode2 = $derived({ play: challenge2, label: 'Beat the Colonel', onchange: (v) => (challenge2 = v) });
  const mode3 = $derived({ play: challenge3, label: 'Guess the spikes', onchange: (v) => (challenge3 = v) });
  // Kernel peak height in dF/F₀ (ADR-0031 follow-up). Builders emit a peak-1
  // shape; this scales it to a realistic transient height so the imported
  // measurement noise (σ ≈ 0.0024 dF/F₀, ADR-0015) actually bites. Universal to
  // all shapes, so it lives here — not per-kernel — and survives a shape switch.
  let kernelAmp = $state(1);
  // Kernel display half-window (s). FIXED at ±40 s so the axes never move under a drag: the
  // kernel visibly grows and shrinks against a still frame. Was a ±1–10 s slider (default 5);
  // before that, derived from the kernel's own support. Zero-padded past the kernel's support.
  // Also sets the extent of the source-kernel overlay carried into Tab 2 (ADR-0034).
  const kernelWinS = 40;

  // Measurement-noise tool (ADR-0031): AWGN injected on the convolution OUTPUT
  // (measurement noise on the synthesized dF/F₀ trace), calibrated in cohort-typical
  // σ units per ADR-0015. Opens at 3× cohort σ — SNR ≈ 14 at the default 0.1 dF/F₀ peak, so
  // the trace is visibly grainy while every transient still reads. A clean default made the
  // forward model look noiseless, which is the deceptive-easiness FOUNDATIONS §7 exists to
  // avoid, and it carried a noiseless signal into Tab 2's default recovery. Sliding to 0
  // still gives the clean case (ADR-0042 amends the §11.2 default-off point).
  let noiseLevel = $state(3); // 0 … NOISE_LEVEL_MAX, cohort-typical σ multiples
  let noiseSeed = $state(1); // reseed → new realization; stable across unrelated re-renders

  // AP-independent calcium (FOUNDATIONS §3, modeled on _80 ROI 1). The forward model above
  // is the tool's NULL HYPOTHESIS — every calcium event is this kernel stamped once per
  // spike — and this dial is how far it fails: 0 = all of it is kernel-explained, 1 = none
  // of it is (slow humps and big symmetric events with no spike underneath).
  //
  // GLOBAL (ADR-0050), and owned here because its control is app chrome, not any tab's rail:
  // one number, one place, on every tab that carries a signal. It is applied ONCE, wherever
  // the signal is — Tab 1 mixes it into its synthesis, Tab 2 into whatever it has loaded —
  // which is why the Tab 2 handoff below deliberately carries the UNCONTAMINATED trace.
  // Defaults to 0: the clean identity is still the first thing a learner sees.
  let apIndepMix = $state(0); // 0 … 1

  function selectKernel(id) {
    kernelId = id;
    params = defaultParams(id); // reset params to the new shape's defaults
  }

  // --- derived pipeline (all live) ---
  const spikeTimes = $derived(
    spikesText
      .split(/[\s,]+/)
      .map(Number)
      .filter((t) => Number.isFinite(t)),
  );
  const grid = $derived(makeGrid({ sampleRate, duration }));
  const raster = $derived(rasterize(spikeTimes, grid)); // snap + unit
  const kernel = $derived(buildKernel(kernelId, params, grid.dt, kernelAmp));
  const output = $derived(convolveOnGrid(raster.samples, grid, kernel));

  // The measured signal = the convolution PLUS whatever AP-independent calcium the dial
  // asks for. The plot, the SNR readout, the noise realization and Tab 3's inference all
  // read this rather than `output` — a kernel that only ever meets kernel-shaped data
  // teaches the wrong lesson (FOUNDATIONS §7).
  //
  // The span is the OUTPUT's, not the grid's: the convolution tail runs past the window and
  // the handoff CSV carries that tail, so placing events against the grid alone would put
  // Tab 1's last event somewhere Tab 2's copy of the same signal would not.
  const outGrid = $derived({ t0: grid.t0, dt: grid.dt, n: output.samples.length });
  const contaminated = $derived(mixApIndependent(output.samples, outGrid, spikeTimes, apIndepMix));

  const kernelEntry = $derived(KERNEL_LIBRARY.find((k) => k.id === kernelId));
  const gridTimes = $derived(Array.from(grid.times));
  const rasterSamples = $derived(Array.from(raster.samples));
  const outTimes = $derived(Array.from(output.times));
  const outValues = $derived(Array.from(contaminated.samples));

  // --- measurement noise (ADR-0031) ---
  const sigma = $derived(sigmaForLevel(noiseLevel));

  // Noisy realization of the OUTPUT. Null when off, so the overlay disappears at
  // level 0 and the output band is byte-for-byte what it is today. Seeded, so moving
  // an unrelated control never reshuffles the noise — only a reseed or level change
  // draws a new realization. Recomputes on output.samples / noiseLevel / noiseSeed.
  const noisyOut = $derived.by(() =>
    sigma > 0 ? Array.from(addAWGN(contaminated.samples, sigma, mulberry32(noiseSeed))) : null,
  );

  // The SAME noise realization on the UNCONTAMINATED trace — the fluorescence Tab 2 is
  // handed. The dial is global and applied exactly once: Tab 2 mixes AP-independent calcium
  // into whatever it has loaded, so shipping it already-contaminated would place every event
  // twice. Same seed ⇒ the two traces differ only by the events, never by the noise.
  const noisyClean = $derived.by(() =>
    sigma > 0 ? Array.from(addAWGN(output.samples, sigma, mulberry32(noiseSeed))) : null,
  );

  // SNR = peak of the CLEAN output / σ. Loop over samples (don't spread a big array
  // into Math.max). Honest & teachable: a taller kernel raises the peak → raises SNR.
  const signalPeak = $derived.by(() => {
    let m = 0;
    for (const v of contaminated.samples) {
      const a = Math.abs(v);
      if (a > m) m = a;
    }
    return m;
  });
  const snr = $derived(sigma > 0 && signalPeak > 0 ? signalPeak / sigma : Infinity);

  // --- Tab 1 → Tab 2 handoff (FOUNDATIONS §11.3: one signal flowing through the tabs) ---
  // The whole reason this is a "ground-truth kernel-verification instrument": author a known
  // kernel + spikes here, hand the synthesized fluorescence (noisy if noise is on) + the known
  // spike times to Tab 2, and see whether recovery gets the kernel back. We build a CSV in
  // memory and feed Tab 2's *existing* loadCsv path — identical to a real file load, no new
  // ingestion code. output.times (not grid.times) carries the fluorescence: the convolution
  // tail can extend past the window, and time + trace must share one length.
  let handoff = $state(null);
  function buildHandoffCsv() {
    const t = outTimes;
    // Measurement fluorescence = the noisy realization when noise is on — but WITHOUT the
    // AP-independent events. The dial is global and Tab 2 applies it to whatever it loads
    // (ADR-0050), so the events are placed there, from the same spike train on the same
    // span, rather than shipped and then placed a second time.
    const y = noisyClean ?? Array.from(output.samples);
    const sp = spikeTimes;
    const rows = ['time,spikes,dFF0'];
    for (let i = 0; i < t.length; i++) {
      rows.push(`${t[i]},${i < sp.length ? sp[i] : ''},${y[i]}`);
    }
    return rows.join('\n');
  }
  // Entering Tab 2 loads the CURRENT Tab 1 signal by default (FOUNDATIONS §11.3): rebuild the
  // synthetic recording and switch. Each entry carries a fresh monotonic id so Tab 2 reliably
  // reloads it exactly once; a file dropped in Tab 2 overrides it until Tab 2 is re-entered.
  // The known (ground-truth) kernel rides along on its lag axis for the source-vs-recovered
  // overlay (ADR-0034).
  let handoffSeq = 0;
  function goToTab2() {
    handoff = {
      id: ++handoffSeq,
      csv: buildHandoffCsv(),
      label: 'Tab 1 (synthetic)',
      noisy: noiseLevel > 0,
      sourceKernel: { lag: kernelDisplay.t, samples: kernelDisplay.v },
    };
    tab = 2;
  }
  // Tab 0 "Open Tab N" buttons. Tab 2 must go through goToTab2() so it loads the
  // current Tab 1 signal (the handoff); any other tab is a plain switch.
  function navFromHelp(n) {
    if (n === 2) goToTab2();
    else tab = n;
  }

  // --- presentation transforms (core untouched) ---

  // View-only x-zoom (ADR-0030), mirroring Tab 2's coupled zoom. A drag on EITHER
  // recording-time band emits onZoom(min,max); the parent holds ONE shared window and
  // feeds it back to BOTH bands so they zoom together. uPlot's per-plot native zoom is
  // disabled (Plot.svelte) — it would zoom only the dragged band and shear the pair.
  // Double-click restores full view. Zoom never recomputes anything; it only reframes x.
  let zoomRange = $state(null); // [min,max] recording-time s, or null = full
  function handleZoom(min, max) {
    zoomRange = min == null ? null : [min, max];
  }

  // Equal right-edge padding on BOTH recording-time bands. uPlot only auto-reserves
  // right-edge space when an x-axis is shown (for the last tick label); the spike band
  // hides its x-axis and the output band shows it, so without this their plot areas
  // shear and a spike no longer drops straight onto its response. Pinning an identical
  // padRight forces identical right edges (same co-registration Tab 2 uses, ADR-0026).
  const PLOT_PAD_R = 32;

  // Spike train and output share ONE recording-time x-axis so the eye drops
  // straight down from a spike to where its response begins. Use the union of
  // both ranges so the kernel tail past the window isn't clipped.
  const leftXRange = $derived.by(() => {
    const min = Math.min(gridTimes[0] ?? 0, outTimes[0] ?? 0);
    const max = Math.max(gridTimes[gridTimes.length - 1] ?? 1, outTimes[outTimes.length - 1] ?? 1);
    return [min, max];
  });
  // Effective x-window fed to both bands: the zoom window when set, else the full union.
  const xView = $derived(zoomRange ?? leftXRange);

  // The kernel is an operator on LAG, not a signal on the recording timebase.
  // Display it on its own symmetric ±win axis centered on lag 0, matching how
  // Tab 2 shows recovered kernels (ADR-0004). Causal kernels fill the positive
  // half and sit flat at zero on the negative side — that teaches causality, so
  // pad with zeros rather than cropping to causal-only.
  const kernelDisplay = $derived.by(() => {
    const L = kernel.samples.length;
    const origin = kernel.zeroIndex;
    const win = Math.max(1, Math.round(kernelWinS / grid.dt)); // half-window in samples (fixed ±40 s)
    const len = 2 * win + 1;
    const t = new Array(len);
    const v = new Array(len);
    for (let oi = 0; oi < len; oi++) {
      const lagSamp = oi - win;
      const ki = origin + lagSamp;
      t[oi] = lagSamp * grid.dt;
      v[oi] = ki >= 0 && ki < L ? kernel.samples[ki] : 0;
    }
    return { t, v, winSeconds: win * grid.dt };
  });
  const kernelXRange = $derived([-kernelDisplay.winSeconds, kernelDisplay.winSeconds]);

  // Direct manipulation of the kernel plot: drag up/down = peak height, left/right = stretch
  // the kernel in time (every time constant scaled by one factor). The drag drives the SAME
  // parameters the sliders bind, so the kernel stays inside the parameterized library
  // (ADR-0003, no freehand kernels) and the sliders follow the hand.
  //
  // Both axes are FIXED (±40 s above, 0–3 dF/F₀ here) for this to read as stretching: an
  // autoscaled axis rescales to the new kernel and the curve looks unchanged. The peak's slider
  // and drag stop at the top of the axis, so the kernel can never leave the plot.
  const AMP_MAX = 3; // peak (dF/F₀) — deliberately far past physiology; Tab 1 is a playground
  const kernelYRange = [-0.06, AMP_MAX];
  let kernelDrag = $state(null); // { x0, y0, w, h, amp0, params0 } while dragging

  const snap = (v, p) => {
    const c = Math.min(p.max, Math.max(p.min, v));
    return Number((Math.round(c / p.step) * p.step).toFixed(4));
  };
  function kernelDragStart(e) {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    kernelDrag = {
      x0: e.clientX, y0: e.clientY, w: r.width, h: r.height,
      amp0: kernelAmp, params0: { ...params },
    };
  }
  function kernelDragMove(e) {
    if (!kernelDrag) return;
    const d = kernelDrag;
    // Multiplicative in both directions, so the same hand movement means the same proportional
    // change at any size: the plot's full height is ×16 on the peak, its full width ×32 on
    // every time constant.
    const ampFactor = Math.pow(2, (4 * (d.y0 - e.clientY)) / d.h);
    const timeFactor = Math.pow(2, (5 * (e.clientX - d.x0)) / d.w);
    kernelAmp = snap(d.amp0 * ampFactor, { min: 0.01, max: AMP_MAX, step: 0.01 });
    const next = {};
    for (const p of kernelEntry.params) next[p.key] = snap(d.params0[p.key] * timeFactor, p);
    params = next;
  }
  function kernelDragEnd() {
    kernelDrag = null;
  }

  // Lab pages only: the nav can fold. Never true in a production build (the lab tabs are
  // unreachable there), so the public app's nav is unchanged.
  const onLabPage = $derived(import.meta.env.DEV && (tab === LAB_TAB || tab === LAB_REVIEW_TAB || tab === REVIEW_TAB));
  let navFolded = $state(false);
</script>

<main class="appmain">
  <!-- The way back to the parent site, the same on every tonydefazio.com destination. -->
  <!-- Lab pages only (dev server only): the nav folds away to give the plots the screen
       (Tony, 2026-11-20). The public tabs never show the fold and never lose the nav. -->
  {#if onLabPage && navFolded}
    <button class="navunfold" onclick={() => (navFolded = false)} title="Show the tabs">▾ tabs</button>
  {:else}
  <!-- One row: the way back, the title, the tabs (Tony, 2026-12-19). The title is the page's
       h1 on every tab; Tab 0's hero no longer repeats it. -->
  <header class="topbar">
  <a class="home" href="https://tonydefazio.com/" aria-label="Back to tonydefazio.com">&larr;<span class="home-text">&nbsp;tonydefazio.com</span></a>
  <!-- Title with the build's provenance under it, on every tab: born (root commit), updated
       (the built commit's date) and version (that commit's short hash — the id DEPLOYED.md
       records). Baked in at build time; the CSP forbids asking for any of it at runtime. -->
  <div class="titleblock">
    <h1 class="apptitle">Colonel Kernel</h1>
    {#if BUILD_LINE}
      <span class="buildinfo">
        {BUILD_LINE}
      </span>
    {/if}
  </div>
  <nav class="tabs">
    <button class:active={tab === 0} onclick={() => (tab = 0)} title="What this tool is + the mathematical reference">0 · Start here</button>
    <button class:active={tab === 1} onclick={() => (tab = 1)}>1 · Convolution</button>
    <button class:active={tab === 2} onclick={goToTab2} title="loads the current Tab 1 signal for recovery">2 · Kernel recovery</button>
    <button class:active={tab === 3} onclick={() => (tab = 3)} title="naive spike inference — honest illustration (in development)">3 · Spike inference</button>
    <button class:active={tab === 4} onclick={() => (tab = 4)} title="Download a working template and get your own recording into Tab 2">4 · Your data</button>
    {#if LabExtraction}
      <button class="labbtn" class:active={tab === LAB_TAB} onclick={() => (tab = LAB_TAB)} title="Lab only, dev server only: kernels from raw fluorescence">LAB · Kernel extraction</button>
    {/if}
    {#if LabReview}
      <button class="labbtn" class:active={tab === LAB_REVIEW_TAB} onclick={() => (tab = LAB_REVIEW_TAB)} title="Lab only, dev server only: every recording's kernel and STA on one scale">LAB · Kernel review</button>
    {/if}
    {#if ReviewPage}
      <button class="labbtn" class:active={tab === REVIEW_TAB} onclick={() => (tab = REVIEW_TAB)} title="Lab only, dev server only: review jsMLspike's inferred events, blind">LAB · jsMLspike review</button>
    {/if}
    <!-- Shared plot-width preference — both tabs obey it (2026-07-03 layout unification). -->
    <button class="widthbtn" onclick={() => (wide = !wide)} title="Toggle plot width">
      {wide ? '▥ Fit width' : '▤ Full width'}
    </button>
    {#if onLabPage}
      <button class="navfoldbtn" onclick={() => (navFolded = true)} title="Fold the tabs away">▴ hide tabs</button>
    {/if}
  </nav>
  </header>
  {/if}

  <!-- The AP-independent dial: app chrome, not a rail control, so it is in the SAME place on
       every tab that carries a signal and never behind a fold. The premise it breaks
       (`calcium = spikes ⊗ kernel`) is assumed by all three of them, so the means of
       breaking it should not have to be hunted for on any of them. Hidden on Tab 0, whose
       premise figure is a composed argument rather than a signal this governs. -->
  {#if tab !== 0 && tab !== 4 && tab !== LAB_TAB && tab !== LAB_REVIEW_TAB && tab !== REVIEW_TAB}
    <ApIndependentBar bind:mix={apIndepMix} {tab} />
  {/if}

  {#if tab === 0}
    <Help onNavigate={navFromHelp} />
  {:else if tab === 4}
    <!-- Tab 4 — getting a recording in. Was a section near the foot of Tab 0, ~80% down a long
         page; a tab of its own puts it where a reader who already has data looks for it. -->
    <div class="datapage"><BringYourData onNavigate={navFromHelp} /></div>
  {:else if tab === LAB_TAB}
    {#if LabExtraction}<LabExtraction />{/if}
  {:else if tab === LAB_REVIEW_TAB}
    {#if LabReview}<LabReview />{/if}
  {:else if tab === REVIEW_TAB}
    {#if ReviewPage}<ReviewPage />{/if}
  {:else if tab === 2}
    {#if challenge2}
      <BeatTheColonel {wide} {apIndepMix} mode={mode2} />
    {:else}
      <Tab2 {wide} {handoff} {apIndepMix} mode={mode2} />
    {/if}
  {:else if tab === 3}
    {#if challenge3}
      <GuessTheSpikes {wide} {apIndepMix} mode={mode3} />
    {:else}
      <!-- Tab 3 deconvolves the very signal Tab 1 synthesized (§11.3), so it takes the
           contaminated trace and the dial's numbers read-only — the one control that sets
           them is the strip above, on every tab. -->
      <Tab3
        {wide}
        {grid}
        {kernel}
        {kernelDisplay}
        {kernelXRange}
        traceTimes={outTimes}
        traceValues={noisyOut ?? outValues}
        {gridTimes}
        {rasterSamples}
        spikeCount={raster.placed}
        {apIndepMix}
        apIndepEvents={contaminated.events.length}
        apIndepShare={contaminated.share}
        mode={mode3}
      />
    {/if}
  {:else if tab === 1 && challenge1}
    <StampTheKernel {wide} {apIndepMix} mode={mode1} />
  {:else}
    <Shell {wide} mode={mode1}>
      <!-- LEFT RAIL — tools (was the top controls card; folded into the 20% rail). -->
      {#snippet rail()}
        <div class="rail-title">
          <strong>Tab 1 · Forward convolution</strong>
          <span>output = input ⊗ kernel</span>
        </div>

        <div class="field">
          <div class="field-h">
            <label for="spikes">Spike times (seconds)</label>
            <button type="button" class="minibtn" onclick={randomizeSpikes}>↻ random 0.1 Hz</button>
          </div>
          <input id="spikes" type="text" bind:value={spikesText} spellcheck="false" />
          <p class="hint">
            {raster.placed} placed{#if raster.dropped}, {raster.dropped} outside window{/if}{#if raster.collisions}, {raster.collisions}
              collision{raster.collisions > 1 ? 's' : ''} clamped (unit amplitude){/if}
          </p>
        </div>

        <div class="field">
          <label for="kernel">Kernel</label>
          <select id="kernel" value={kernelId} onchange={(e) => selectKernel(e.currentTarget.value)}>
            {#each KERNEL_LIBRARY as k}
              <option value={k.id}>{k.label}</option>
            {/each}
          </select>
          <div class="params">
            {#each kernelEntry.params as p}
              <label class="slider">
                <span>{p.label}</span>
                <input type="range" min={p.min} max={p.max} step={p.step} bind:value={params[p.key]} />
                <output>{params[p.key]}</output>
              </label>
            {/each}
            <label class="slider">
              <span>peak (dF/F₀)</span>
              <input type="range" min="0.01" max={AMP_MAX} step="0.01" bind:value={kernelAmp} />
              <output>{kernelAmp.toFixed(2)}</output>
            </label>
          </div>
        </div>

        <div class="field">
          <label for="noise">Measurement noise</label>
          <div class="params">
            <label class="slider">
              <span>Level</span>
              <input id="noise" type="range" min="0" max={NOISE_LEVEL_MAX} step="0.1" bind:value={noiseLevel} />
              <output>{noiseLevel.toFixed(1)}×</output>
            </label>
          </div>
          <div class="noise-readout">
            <button
              type="button"
              class="reseed"
              onclick={() => (noiseSeed = (noiseSeed + 1) | 0)}
              disabled={noiseLevel === 0}
            >
              Reseed
            </button>
          </div>
          <p class="hint">
            1× = cohort-typical baseline σ ≈ 0.0024 dF/F₀, measured across 39 recordings
            (ADR-0015). Faint trace = one noise realization added to the output; teal = clean
            input ⊗ kernel.
          </p>
        </div>


        <details class="advanced">
          <summary>Advanced — timebase (global)</summary>
          <div class="adv-grid">
            <label>
              <span>Sample rate (Hz)</span>
              <input type="number" min="1" max="2000" step="1" bind:value={sampleRate} />
            </label>
            <label>
              <span>Window length (s)</span>
              <input type="number" min="0.1" max="60" step="0.1" bind:value={duration} />
            </label>
          </div>
          <p class="hint">
            grid: {grid.n} samples · dt = {grid.dt.toFixed(4)} s · {grid.duration.toFixed(2)} s window
          </p>
        </details>
      {/snippet}

      <!-- SUMMARY — readouts beside the kernel (a time band here would break ADR-0030). -->
      {#snippet summary()}
        <div class="sum-eq">
          output = input ⊗ kernel{#if apIndepMix > 0}&nbsp;+ AP-independent calcium{/if}
        </div>
        <div class="sum-sub">
          Synthesized dF/F₀ trace{#if noiseLevel > 0}&nbsp;with measurement noise (ADR-0031){/if}{#if apIndepMix > 0}, {contaminated.events.length}
            event{contaminated.events.length === 1 ? '' : 's'} the kernel cannot account for{/if}.
        </div>
        <div class="readouts">
          <div class="ro"><div class="k">Kernel peak</div><div class="v">{kernelAmp.toFixed(2)} <small>dF/F₀</small></div></div>
          <div class="ro"><div class="k">Noise σ</div><div class="v">{sigma.toFixed(4)} <small>dF/F₀</small></div></div>
          <div class="ro"><div class="k">SNR</div><div class="v">{noiseLevel === 0 ? 'clean' : Number.isFinite(snr) ? '≈ ' + Math.round(snr) : '—'}</div></div>
          <div class="ro"><div class="k">Spikes</div><div class="v">{raster.placed}</div></div>
          <!-- The share of the trace's variance no kernel fit can reach, however good the
               kernel. Variance, not peak: it is the number Tab 2's R² is about to lose. It
               runs well ahead of the dial — a couple of minute-long humps outweigh thirty
               one-second transients — and that gap is itself the point. -->
          <div class="ro" title="Share of the trace's variance carried by AP-independent events — the part no kernel fit can reach, however good the kernel">
            <div class="k">AP-indep.</div>
            <div class="v">{apIndepMix === 0 ? 'none' : Math.round(contaminated.share * 100) + '%'}</div>
          </div>
        </div>
        <!-- FOUNDATIONS §11.3: this synthesized signal is what Tab 2 recovers by default (the
             ground-truth loop — the kernel is known, so recovery can be scored against it). -->
        <p class="sum-foot">Open <strong>Tab 2</strong> to recover this signal's kernel.</p>
      {/snippet}

      <!-- SQUARE KERNEL — the operator on its own ±lag axis (ADR-0004/0009). -->
      {#snippet kernelPanel()}
        <BlinkFlag text="change the kernel!" />
        <div class="sq-label">Kernel — lag (s) <span class="sq-hint">drag to stretch ↕ ↔</span></div>
        <!-- The drag layer sits over the plot; the sliders remain the keyboard path. -->
        <div
          class="sq-body kernel-drag"
          class:dragging={kernelDrag}
          role="presentation"
          title="Drag up/down to change the peak, left/right to stretch the kernel in time"
          onpointerdown={kernelDragStart}
          onpointermove={kernelDragMove}
          onpointerup={kernelDragEnd}
          onpointercancel={kernelDragEnd}
        >
          <Plot
            fill
            xs={kernelDisplay.t}
            ys={kernelDisplay.v}
            color="var(--series-you)"
            xRange={kernelXRange}
            yRange={kernelYRange}
            xLabel="lag (s)"
            zeroLine
          />
        </div>
      {/snippet}

      <!-- FULL-WIDTH TIME-COURSE BANDS — output + spike train, co-registered (ADR-0030).
           The OUTPUT sits on top: the calcium trace is the object of interest (it is what a
           real experiment measures), and the spike train reads as the input feeding it. This
           also matches the Tab 1 challenge view (StampTheKernel), which stacks them this
           way. The x-axis lives on the lower band only; padRight and yAxisSize are equal on
           both, which is what actually holds the pixel-for-pixel co-registration (ADR-0030),
           so which band carries the axis is free.

           Proportions and y-labels follow Tab 0's premise figure: the trace takes the
           available height and the raster is a fixed short strip beneath it, each band named
           on its y-axis rather than by its header alone. -->
      {#snippet bands()}
        <div class="band">
          <div class="band-head">
            <!-- The label must not still say "input ⊗ kernel" once part of the trace is
                 calcium no spike caused — that is the one claim this band cannot make. -->
            <span class="plot-label">Output — input ⊗ kernel{#if apIndepMix > 0}&nbsp;+ {contaminated.events.length}
                AP-independent event{contaminated.events.length === 1 ? '' : 's'}{/if}</span>
            {#if noiseLevel > 0}<span class="caption">teal = clean · faint = noisy ({noiseLevel.toFixed(1)}× σ)</span>{/if}
          </div>
          <!-- uPlot fixes its series count at init (Plot.svelte): remount via {#key} only when
               the noisy overlay toggles across level 0. Reseeds / in-range level changes flow
               through setData. Co-registration with the spike band is prop-driven → survives the
               remount (ADR-0030). -->
          <div class="band-body">
            {#key noisyOut != null}
              <Plot
                fill
                xs={outTimes}
                ys={outValues}
                ys2={noisyOut}
                color="var(--series-trace)"
                color2="var(--noise-trace)"
                xRange={xView}
                yAxisSize={54}
                yLabel="dF/F₀"
                padRight={PLOT_PAD_R}
                syncKey="tab1-rec-x"
                cursorPoints={true}
                zoomable
                onZoom={handleZoom}
                dblClickReset
                showXAxis={false}
              />
            {/key}
          </div>
        </div>

        <div class="band raster">
          <div class="band-head"><span class="plot-label">Input — spike train</span></div>
          <div class="band-body">
            <Plot
              fill
              xs={gridTimes}
              ys={rasterSamples}
              kind="stems"
              color="var(--series-spikes)"
              xRange={xView}
              yAxisSize={54}
              yLabel="spikes"
              padRight={PLOT_PAD_R}
              syncKey="tab1-rec-x"
              cursorPoints={true}
              zoomable
              onZoom={handleZoom}
              dblClickReset
              xLabel="time (s)"
            />
          </div>
        </div>
      {/snippet}
    </Shell>
  {/if}
</main>

<style>
  .appmain {
    height: 100vh;
    /* iOS Safari counts its own toolbar inside 100vh, so a 100vh page hides its bottom under
       it. dvh is the visible height; browsers without it keep the line above. */
    height: 100dvh;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
    text-align: left;
  }

  /* One row: back link, title, tabs. The tabs take the rest of the row and scroll sideways
     when it runs out, rather than wrapping each label onto three lines. */
  .topbar {
    display: flex;
    align-items: center;
    gap: 16px;
    flex: none;
    min-width: 0;
  }
  .home {
    flex: none;
    font-size: 13px;
    color: var(--accent);
    text-decoration: none;
    white-space: nowrap;
  }
  .home:hover { text-decoration: underline; }
  .titleblock { flex: none; display: flex; flex-direction: column; }
  .buildinfo { font-family: var(--mono); font-size: 10.5px; color: var(--text); white-space: nowrap; }
  .apptitle {
    flex: none;
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.2;
    color: var(--text-h);
    white-space: nowrap;
  }

  /* tab nav + width toggle */
  .tabs {
    display: flex;
    gap: 6px;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tabs::-webkit-scrollbar { display: none; }
  .tabs button {
    flex: none;
    white-space: nowrap;
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    padding: 7px 14px;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--bg);
    color: var(--text);
    cursor: pointer;
  }
  .tabs button.active {
    border-color: var(--accent);
    color: var(--text-h);
    background: color-mix(in srgb, var(--accent) 10%, var(--bg));
  }
  /* Dashed like the lab picker (ADR-0048): this button does not exist in the shipped app. */
  .tabs button.labbtn {
    border: 1px dashed var(--muted, #888);
  }
  /* Tab 4 scrolls like Tab 0 and matches its reading width. */
  .datapage {
    max-width: 860px; width: 100%; margin: 0 auto; padding: 16px 4px 60px;
    overflow-y: auto; flex: 1; min-height: 0;
  }
  .widthbtn {
    margin-left: auto; /* push the width toggle to the right edge of the nav */
    font-family: var(--mono) !important;
    font-size: 13px !important;
  }
  /* Lab pages only: fold and unfold the nav. */
  .navfoldbtn {
    font-family: var(--mono) !important;
    font-size: 13px !important;
  }
  /* Phone: the same single row, tightened. The back link shrinks to its arrow (the label is
     kept for screen readers by aria-label), the title to 15px, and the tabs scroll sideways
     in what is left. The width toggle goes: there is no width to choose on a phone. */
  @media (max-width: 640px) {
    .appmain {
      padding: 10px 12px;
      gap: 8px;
    }
    .topbar { gap: 10px; }
    .home { font-size: 18px; line-height: 1; }
    .home-text { display: none; }
    .apptitle { font-size: 15px; }
    .buildinfo { display: none; } /* no room on a phone; Tab 0 still says born / updated */
    .tabs { gap: 5px; }
    .tabs button {
      font-size: 13px;
      padding: 5px 10px;
    }
    .widthbtn { display: none; }
  }
  .navunfold {
    align-self: flex-end; /* on the right, with the other fold controls */
    font: 12px var(--mono);
    color: var(--text-h);
    background: transparent;
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 1px 8px;
    cursor: pointer;
  }

  /* --- rail (tools) --- */
  .rail-title {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--border);
  }
  .rail-title strong { font-size: 15px; color: var(--text-h); }
  .rail-title span { font-size: 11px; color: var(--text); font-family: var(--mono); }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .field-h {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .minibtn {
    font: inherit;
    font-size: 12px;
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-weight: 500;
    cursor: pointer;
  }
  .minibtn:hover { text-decoration: underline; }
  label {
    font-size: 14px;
    color: var(--text-h);
    font-weight: 500;
  }
  input[type='text'],
  input[type='number'],
  select {
    font: inherit;
    font-size: 15px;
    padding: 7px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text-h);
    width: 100%;
  }
  .hint { font-size: 13px; color: var(--text); }
  .params { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
  .slider {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-areas: 'lab out' 'rng rng';
    gap: 4px 8px;
    align-items: center;
    font-weight: 400;
  }
  .slider > span { grid-area: lab; font-size: 12.5px; }
  .slider > output { grid-area: out; font-family: var(--mono); font-size: 12px; text-align: right; }
  .slider > input { grid-area: rng; width: 100%; }
  .noise-readout { display: flex; align-items: center; gap: 12px; margin-top: 2px; }
  .reseed {
    font: inherit;
    font-size: 13px;
    padding: 4px 10px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--bg);
    color: var(--text-h);
    cursor: pointer;
  }
  .reseed:disabled { opacity: 0.45; cursor: default; }
  .advanced summary { cursor: pointer; font-size: 14px; color: var(--text-h); }
  .adv-grid { display: flex; gap: 16px; margin: 12px 0 6px; flex-wrap: wrap; }
  .adv-grid label { display: flex; flex-direction: column; gap: 4px; font-weight: 400; }

  /* --- summary panel (beside the square kernel) --- */
  .sum-eq { font-family: var(--mono); font-size: 15px; color: var(--text-h); }
  .sum-sub { font-size: 12.5px; color: var(--text); margin-top: 3px; }
  .readouts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 10px;
    margin-top: 14px;
  }
  .ro { border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; }
  .ro .k { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text); }
  .ro .v {
    font-family: var(--mono);
    font-size: 19px;
    color: var(--text-h);
    margin-top: 3px;
    font-variant-numeric: tabular-nums;
  }
  .ro .v small { font-size: 11px; color: var(--text); }
  .sum-foot { margin-top: 14px; font-size: 12.5px; color: var(--text); }
  .sum-foot strong { color: var(--text-h); }

  /* --- square kernel inner --- */
  .sq-label { font-size: 12px; font-weight: 500; color: var(--text-h); margin-bottom: 4px; flex: none; }
  .sq-body { flex: 1; min-height: 0; }
  .sq-hint { font-weight: 400; color: var(--text); opacity: 0.7; margin-left: 6px; }
  /* touch-action: none so a finger drag deforms the kernel instead of scrolling the page. */
  .kernel-drag { cursor: grab; touch-action: none; user-select: none; }
  .kernel-drag.dragging { cursor: grabbing; }

  /* --- time-course bands --- */
  .band {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 8px 12px;
    background: var(--bg);
  }
  .band-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    flex: none;
  }
  .plot-label { font-size: 12px; font-weight: 500; color: var(--text-h); }
  .caption { font-weight: 400; color: var(--text); font-size: 11px; }
  .band-body { flex: 1; min-height: 0; display: flex; flex-direction: column; margin-top: 4px; }
  /* Tab 0's premise-figure proportions: the calcium trace takes the available height, the
     spike raster is a short strip beneath it (~136px of band BODY, as on Tab 0). The raster
     carries one bit per sample, so height beyond legibility buys nothing, and the trace is
     what the tab is about. Deliberately unlike Tab 2, where ADR-0026 makes the raster
     co-equal because there it is the recovery INPUT, not an illustration.

     A CAP, not a fixed height. Tab 0's figure sits in document flow where the trace always
     has room; these bands divide a viewport, so a fixed raster height would hold its 136px
     while the trace shrank underneath it — inverting the priority at ~1100px and starving the
     trace to nothing below the 900px breakpoint. Capping instead lets both shrink together,
     so the intended proportion holds where there is room and degrades evenly where there
     is not.

     The cap counts the AXIS too. This band is the one drawing the x-axis and its label, so
     ~31px of the cap is uPlot chrome, not plot: at 172px the raster's plot measured 45px,
     against the ~76px Tab 0 gives its own raster once you subtract the same chrome. 203px
     restores that. Measure `.u-over`, never the container (ADR-0043). */
  .band.raster { max-height: 203px; }
</style>
