<script>
  // Tab 0's premise figure, live and x-zoomable.
  //
  // The whole argument is that spikes and calcium correspond only SOMETIMES, and at 10,800
  // samples across 18 minutes a static render cannot show the evidence — the shape of an
  // AP-independent event is a couple of pixels wide until you can zoom into it. That is why
  // this is interactive.
  //
  // It ships NO DATA. The trace is generated in the browser by simulatePremise() — 1 ms for
  // the whole recording — so the payload is a few kB of code rather than a recording, and
  // the consent question that blocked an earlier interactive version does not arise. See
  // src/lib/core/premise-sim.js and docs/img/README.txt for how that came about.
  //
  // Two co-registered bands (ADR-0030): calcium on top, a thin spike raster beneath, sharing
  // one x-range and one cursor, so the eye drops from a tick straight up into the transient
  // it caused. uPlot draws bars from the y=0 baseline, so a tick band inside a single axes
  // is not available — and the stacked pair is what Tabs 1 and 2 already use.

  import Plot from './Plot.svelte';
  import { clampView } from './core/zoom.js';
  import { simulatePremise, SHADE_S } from './core/premise-sim.js';
  import premisePng from './assets/premise_sim.png?url';

  // Synchronous on purpose. The generator costs ~1 ms and its core dependencies
  // (rasterize / buildKernel / convolveOnGrid / addAWGN) are already in the entry bundle
  // because Tab 1 imports them, so there is nothing to defer and no skeleton to flash.
  const sim = simulatePremise();

  // Phone: the figure leads the page and must fit the first screen (Help.svelte), so the
  // raster gives up some of its fixed height. Read once at mount; it is a layout choice.
  const PHONE = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches;
  const RASTER_H = PHONE ? 128 : 136; // below ~128 the x-axis eats the strip and the ticks vanish

  const xs = Array.from(sim.times);
  const ys = Array.from(sim.calcium);
  const spikeXs = sim.spikes;
  const spikeYs = sim.spikes.map(() => 1);
  const full = [sim.times[0], sim.times[sim.times.length - 1]];

  // Y is PINNED to the whole-recording range, never autoscaled per zoom. Letting it rescale
  // made an earlier version actively misleading: zooming into a stretch redrew small events
  // on a tight axis and made them look like healthy signal. Amplitude is the argument here —
  // a five-spike burst is five times a one-spike burst, and the no-AP events are larger than
  // either — and ADR-0024/0029 already reject display scaling that misleads about magnitude.
  // Zooming changes WHICH samples you see, never how big they look.
  const yFixed = (() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of ys) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    const pad = (hi - lo) * 0.06;
    return [lo - pad, hi + (PHONE ? 3 : 2) * pad]; // headroom for the band labels
  })();

  let zoom = $state.raw(null); // [min,max], or null = full view
  const xView = $derived(zoom ?? full);

  // Shade each event's ONSET on both bands, so it stays findable at any zoom and the raster
  // underneath is visibly empty there.
  //
  // Deliberately the onset only, not the whole event. Shading the slow one across its full
  // 30 s decay swallowed a later spike burst that rides on that tail, which read as if those
  // spikes belonged to the unexplained event — the opposite of the claim. The narrow band
  // marks where it STARTS, which is where "no spike caused this" is actually shown.
  const SHADE = 'var(--shade-event)'; // app.css; resolved per draw, so it follows the scheme
  const regions = sim.independentEvents.map((e) => ({
    x0: e.atS + SHADE_S[0],
    x1: e.atS + SHADE_S[1],
    color: SHADE,
  }));
  // Named on the plot: a shaded bar over a calcium trace usually means a stimulus, and these mean
  // the opposite. Only the trace band carries the label; the raster below is visibly empty.
  const labeled = regions.map((r) => ({ ...r, label: 'no spikes', labelCenter: true }));

  // Equal right-edge padding on both bands. uPlot only reserves right-edge space when an
  // x-axis is shown, and only the lower band shows one — without this the plot areas shear
  // and a tick no longer sits under its transient (ADR-0030).
  const PAD_R = 28;

  function onZoom(min, max) {
    zoom = min == null ? null : [min, max];
  }

  // Dragging is discoverable only if you already suspect there is something to find. These
  // put the payoff one click away — which matters because the events are a few pixels wide
  // in the full view, and a reader who never zooms never sees the point of the figure.
  const jumps = sim.independentEvents.map((e, i) => ({
    label: e.shape === 'slow' ? 'slow event' : `brief event ${i === 0 ? '1' : '2'}`,
    // Long enough that each view also holds a whole spike-driven transient to compare with.
    range: clampView([e.atS - 14, e.atS + (e.shape === 'slow' ? 52 : 42)], full, 1),
  }));

  const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;
  const fmt = (v) => (Number.isFinite(v) ? v.toFixed(0) : '—');
  const spikesInView = $derived(
    sim.spikes.filter((s) => s >= xView[0] && s <= xView[1]).length,
  );
  const eventsInView = $derived(
    sim.independentEvents.filter((e) => e.atS >= xView[0] && e.atS <= xView[1]).length,
  );
</script>

<figure class="premise">
  <div class="band trace">
    <Plot
      fill
      {xs}
      {ys}
      color="var(--series-trace)"
      xRange={xView}
      yRange={yFixed}
      yAxisSize={54}
      padRight={PAD_R}
      yLabel="dF/F₀"
      regions={labeled}
      syncKey="premise-x"
      cursorPoints={true}
      zoomable
      {onZoom}
      dblClickReset
      showXAxis={false}
    />
  </div>

  <div class="band raster">
    <Plot
      height={RASTER_H}
      xs={spikeXs}
      ys={spikeYs}
      kind="stems"
      color="var(--series-spikes)"
      xRange={xView}
      yRange={[0, 1]}
      yAxisSize={54}
      padRight={PAD_R}
      barSize={[0.35, 2]}
      yLabel="spikes"
      yBare
      {regions}
      syncKey="premise-x"
      cursorPoints={false}
      zoomable
      {onZoom}
      dblClickReset
      xLabel="time (s)"
    />
  </div>

  <div class="controls">
    <span class="hint mouse">Drag across the plot to zoom · double-click to reset</span>
    <span class="hint touch">Pinch to zoom · swipe to pan · double-tap to reset</span>
    <span class="jump">
      <span class="jump-label">Jump to:</span>
      {#each jumps as j}
        <button type="button" aria-pressed={zoom === j.range} onclick={() => (zoom = j.range)}>{j.label}</button>
      {/each}
      <!-- always present, so the row never shifts under the pointer -->
      <button type="button" class="reset" disabled={!zoom} onclick={() => (zoom = null)}>whole trace</button>
    </span>
  </div>

  <!-- The bands are canvas: no text for a screen reader, no keyboard path to the zoom. This is
       the accessible equivalent; sighted readers have the caption, the prose and the link. -->
  <p class="alt">
    A simulated recording: {sim.spikes.length} action potentials in {sim.clusters.length}
    bursts of one to five, shown as ticks in a band beneath the calcium
    trace. Each burst produces a transient roughly proportional to the number of spikes in it.
    {sim.independentEvents.length} more calcium events start with no action potentials beneath
    them. In time order: a brief, symmetric one; a slow one, the tallest in the trace, which
    decays for most of a minute while later spikes arrive on its tail; and a second brief one.
    None of them matches the shape and time course of the spike-driven transients.
  </p>

  <figcaption>
    <span class="cap-text">
      <strong>Simulated</strong>, not a recording. <span class="key" aria-hidden="true"></span>
      Shading marks where three calcium events start with no spikes (action potentials) beneath
      them; every other transient comes from a burst of one to five spikes. A method that assumes
      every event came from a spike can still return a believable kernel (the calcium one spike adds)
      from this trace.
      <a href={premisePng} target="_blank" rel="noopener">Open a still version ↗</a>
    </span>
    <span class="state">
      {#if zoom}
        {fmt(xView[0])}–{fmt(xView[1])} s · {count(spikesInView, 'spike')} ·
        {count(eventsInView, 'spike-free event')}
      {:else}
        {sim.calcium.length.toLocaleString('en-US')} samples · {sim.spikes.length} spikes in
        {sim.clusters.length} bursts · {count(sim.independentEvents.length, 'spike-free event')}
      {/if}
    </span>
  </figcaption>
</figure>

<style>
  .premise {
    position: relative; /* holds the hidden text equivalent inside the scroller */
    margin: 16px 0 20px;
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 12px 14px 10px;
    background: var(--bg);
  }
  .band { min-height: 0; }
  /* The figure opens Tab 0 (Help.svelte), so the trace takes what the first screen leaves
     after the nav (~140px), the raster, the controls and a first line of caption (~260px). */
  .trace { height: clamp(220px, calc(100dvh - 400px), 520px); }
  /* The raster takes an EXPLICIT Plot height rather than `fill`: it owns the shared x-axis,
     and uPlot reserves ~50px for ticks plus the title, so inside a short fill container it
     spent the whole box on the axis and left the plot area 0px tall — the stems rendered
     into nothing and there was no surface to drag on. Tab 2 pins its band heights likewise. */
  .raster { margin-top: 2px; }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px 14px;
    margin-top: 8px;
    font-size: 12.5px;
    color: var(--text);
  }
  .hint { font-weight: 500; }
  /* The hint names the gestures this device has: mouse vocabulary where there is a fine
     pointer that can hover, touch vocabulary everywhere else (HHhero does the same). */
  .hint.touch { display: none; }
  @media not ((hover: hover) and (pointer: fine)) {
    .hint.mouse { display: none; }
    .hint.touch { display: inline; }
  }
  .jump { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
  .jump button {
    font: inherit;
    font-size: 12.5px;
    padding: 2px 9px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--bg);
    color: var(--accent-ink);
    font-weight: 600;
    cursor: pointer;
  }
  .jump button:hover { border-color: var(--accent-border); }
  .jump button[aria-pressed='true'] { background: var(--accent-ink); border-color: var(--accent-ink); color: var(--on-accent); }
  .jump button.reset { color: var(--text); font-weight: 500; }
  .jump button:disabled { opacity: 0.45; cursor: default; }

  /* NOT display:flex — the shared figcaption rule in Help.svelte is a flex row, which turns
     every inline child into a flex item and inserts a gap before punctuation ("Simulated ,
     not a recording"). This caption carries inline emphasis, so it must be normal flow. */
  figcaption {
    display: block;
    margin-top: 10px;
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-muted, var(--text));
  }
  .cap-text { display: block; max-width: 84ch; }
  .cap-text a { color: var(--accent-ink); font-weight: 600; margin-left: 4px; white-space: nowrap; }
  .key {
    display: inline-block;
    width: 1.1em;
    height: 0.8em;
    margin: 0 2px 0 4px;
    border-radius: 2px;
    background: var(--shade-event);
    outline: 1px solid var(--border);
    vertical-align: -0.05em;
  }
  .state {
    display: block;
    margin-top: 4px;
    font-family: var(--mono);
    font-size: 11.5px;
  }

  /* visually hidden, still read aloud */
  .alt {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Phone: the figure opens the page, so plot + jump buttons must fit the first screen with
     no scrolling. The trace takes what the viewport leaves after the nav (~85px), the card
     chrome, the raster and one row of jump buttons (~175px together), and ~100px more: iOS
     Safari's toolbar floats OVER the bottom of the page rather than shrinking the viewport.
     The caption follows below the fold. The hint gets a centred line of its own (on touch it
     reads pinch / swipe / double-tap, above), and dropping the "Jump to:" label keeps the three
     buttons on one row. */
  @media (max-width: 640px) {
    .premise { padding: 8px 8px 8px; margin-bottom: 16px; }
    /* 350 = the one-row header (~55px), card, raster, touch hint, jump row, and ~100px for
       Safari's floating toolbar. */
    .trace { height: clamp(170px, calc(100dvh - 350px), 460px); }
    .jump-label { display: none; }
    .jump { justify-content: center; }
    /* it wraps to a row of its own here, so showing it only when useful moves no other button */
    .jump button.reset:disabled { display: none; }
    .hint { width: 100%; text-align: center; font-size: 12px; }
    .controls { margin-top: 6px; justify-content: center; }
  }
</style>
