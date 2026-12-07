<script>
  // DEV-ONLY (ADR-0053). Reached only through LabReview. Interactive offset removal and a live
  // fit of the MLspike response shape to recovered kernels (Tony, 2026-11-23). It acts on the
  // recovered kernel, or on a recovery from a y-centered trace when asked. Nothing is saved.
  //
  // Every extraction can be shown and fitted; each row of the table is what is on the plot.
  // The parameters sit under the equation, in the order the equation uses them.
  import Plot from '../Plot.svelte';
  import BusyOverlay from './BusyOverlay.svelte';
  import { kernelFor, METHODS } from './colors.js';
  import { kernelLags, anchorOffset, fitKernel, responseFractionAt } from './kernelfit.js';

  // `selected`: the extraction ids ticked on the page. The panel follows them whenever they change
  // (Tony, 2026-12-02: ticking soma on the page did not reach this panel); its own ticks below
  // still narrow or widen what it shows until the page's ticks change again.
  let { sliceId, variants, selected = [], recoverCentered, initialMethod, colors, shortNames, dark = false, onClose } = $props();
  // uPlot draws to a canvas, which cannot read CSS variables in a series colour.
  const rawInk = $derived(dark ? '#9a9a9a' : '#777777');
  const fitInk = $derived(dark ? '#ffffff' : '#000000');

  let method = $state(initialMethod);
  const fromPage = () => {
    const ids = selected.filter((id) => variants.some((v) => v.id === id));
    if (!ids.length) ids.push(variants.some((v) => v.id === 'file-dff') ? 'file-dff' : variants[0].id);
    return Object.fromEntries(ids.map((id) => [id, true]));
  };
  let shown = $state({});
  $effect.pre(() => {
    shown = fromPage();
  });
  let showRaw = $state(true);
  let showCleaned = $state(true);
  let showFit = $state(true);
  let showAnchors = $state(true);

  // Y-axis centering of the trace before recovery. Recovered once, on first use, off the click.
  let center = $state(false);
  let centeredVariants = $state.raw(null);
  let centerBusy = $state(false);
  let centerError = $state('');
  $effect(() => {
    if (!center || centeredVariants || centerError) return;
    centerBusy = true;
    // After the busy overlay has painted (requestAnimationFrame, then a timeout), not before.
    let id;
    const raf = requestAnimationFrame(() => (id = setTimeout(() => {
      try {
        centeredVariants = recoverCentered();
      } catch (e) {
        centerError = String(e?.message ?? e);
      }
      centerBusy = false;
    }, 0)));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(id);
    };
  });
  const activeVariants = $derived(center && centeredVariants ? centeredVariants : variants);
  const isCentered = $derived(center && !!centeredVariants);

  let mode = $state('fitted'); // fitted | anchors | manual | none
  let usePre = $state(true);
  let useLate = $state(true);
  let preStart = $state(-0.5);
  let preEnd = $state(-0.3);
  let lateStart = $state(3.9);
  let lateEnd = $state(4.1);
  let manualPct = $state(0);
  let fitStart = $state(-1);
  let fitEnd = $state(4.5);

  const VIEW = [-2, 5];
  const OFFSET_SOURCE = { fitted: 'fitted', anchors: 'from anchors', manual: 'typed', none: 'none' };
  const lags = $derived(kernelLags(kernelFor(activeVariants[0], method)));
  const dt = $derived(kernelFor(activeVariants[0], method).dt);
  const spans = $derived.by(() => {
    const s = [];
    if (usePre) s.push([Math.min(preStart, preEnd), Math.max(preStart, preEnd)]);
    if (useLate) s.push([Math.min(lateStart, lateEnd), Math.max(lateStart, lateEnd)]);
    return s;
  });

  // One fit per extraction that is switched on.
  const rows = $derived(
    activeVariants.map((v) => {
      if (!shown[v.id]) return { v, on: false };
      const kernel = kernelFor(v, method);
      const anchored = mode === 'anchors' && spans.length ? anchorOffset(lags, kernel.samples, spans) : null;
      const start = mode === 'anchors' ? (anchored && Number.isFinite(anchored.offset) ? anchored.offset : 0) : mode === 'manual' ? Number(manualPct) / 100 : 0;
      const fit = fitKernel(lags, kernel.samples, {
        offset: start,
        fitOffset: mode === 'fitted',
        fitStart: Number(fitStart),
        fitEnd: Number(fitEnd),
        onsetMin: Math.max(-1, Number(fitStart)),
      });
      const removed = fit ? fit.offset : start;
      const lateFraction = mode === 'anchors' && useLate && fit ? responseFractionAt(fit, (Number(lateStart) + Number(lateEnd)) / 2, dt) : 0;
      return { v, on: true, kernel, fit, removed, cleaned: Array.from(kernel.samples, (x) => x - removed), lateFraction };
    }),
  );
  const onRows = $derived(rows.filter((r) => r.on));

  // One fixed y range for the extractions on the plot, so a curve is seen to move with the offset.
  const yRange = $derived.by(() => {
    let lo = 0, hi = 0;
    for (const r of onRows) {
      for (let i = 0; i < lags.length; i++) {
        if (lags[i] < VIEW[0] || lags[i] > VIEW[1] || !Number.isFinite(r.kernel.samples[i])) continue;
        lo = Math.min(lo, r.kernel.samples[i]);
        hi = Math.max(hi, r.kernel.samples[i]);
      }
    }
    const span = hi - lo || 1;
    return [lo - 0.4 * span, hi + 0.1 * span];
  });
  const inSpans = (l) => spans.some(([a, b]) => l >= a - 1e-9 && l <= b + 1e-9);
  const anchorsDrawn = $derived(showAnchors && mode === 'anchors');
  const series = $derived.by(() => {
    const out = [];
    const single = onRows.length === 1;
    for (const r of onRows) {
      const c = colors[r.v.id];
      if (showRaw) out.push({ ys: Array.from(r.kernel.samples), stroke: single ? rawInk : c, width: 1, dash: [4, 4] });
      if (showCleaned) out.push({ ys: r.cleaned, stroke: c, width: 2 });
      if (showFit) out.push({ ys: r.fit ? r.fit.model : lags.map(() => null), stroke: single ? fitInk : c, width: single ? 2 : 1.5, dash: single ? undefined : [7, 3] });
      if (anchorsDrawn) out.push({ ys: r.cleaned.map((y, i) => (inSpans(lags[i]) ? y : null)), stroke: '#c8102e', width: 6 });
    }
    return out;
  });
  const plotKey = $derived(`${onRows.map((r) => r.v.id).join()}|${method}|${dark}|${isCentered}|${showRaw}${showCleaned}${showFit}${anchorsDrawn}|${yRange[0]}|${yRange[1]}`);

  const setAll = (on) => (shown = on ? Object.fromEntries(activeVariants.map((v) => [v.id, true])) : {});
  const only = (id) => (shown = { [id]: true });
  const pct = (x, d = 3) => (Number.isFinite(x) ? (x * 100).toFixed(d) : '—');
  const num = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const BOUND_NAMES = { a: 'a', tau: 'τ decay', onset: 't₀' };
  const nameOf = (v) => shortNames[v.id] ?? v.id;
</script>

<section class="bench">
  <div class="head">
    <strong>{sliceId}: clean and fit</strong>
    <label>recovery
      <select bind:value={method}>{#each METHODS as m (m.id)}<option value={m.id}>{m.label}</option>{/each}</select>
    </label>
    <span class="fitting">fitting: {onRows.length ? onRows.map((r) => nameOf(r.v)).join(', ') : 'nothing selected'}</span>
    <button onclick={onClose}>close</button>
  </div>

  <div class="body">
    <div class="plot">
      {#if series.length}
        {#key plotKey}
          <Plot axisColor="var(--text-h)" gridColor="var(--border)" xs={lags} seriesList={series} xRange={VIEW} {yRange} yAxisSize={60} padRight={12}
            cursorPoints={false} zeroLine yZeroLine zeroLineColor="var(--text)" grid={false} xTickStep={1} yTickSpace={16} xLabel="lag (s)" yLabel="dF/F₀ per AP" height={300} />
        {/key}
      {:else}
        <p class="empty">Nothing is switched on.</p>
      {/if}
      <div class="curves">
        <span>draw</span>
        <label><input type="checkbox" bind:checked={showRaw} /> as recovered (thin dashes)</label>
        <label><input type="checkbox" bind:checked={showCleaned} /> offset removed (solid)</label>
        <label><input type="checkbox" bind:checked={showFit} /> fit{onRows.length > 1 ? ' (long dashes)' : ' (black or white)'}</label>
        {#if mode === 'anchors'}<label><input type="checkbox" bind:checked={showAnchors} /> anchor samples (red)</label>{/if}
      </div>
    </div>

    <div class="controls">
      <label title="Subtracts one constant from the trace before recovery. No frame, AP or lag moves."><input type="checkbox" bind:checked={center} /> center trace (y-axis only)</label>
      {#if centerBusy}<p class="status">recovering the centered kernels…</p><BusyOverlay text={`recovering the centered kernels, ${sliceId}`} />{/if}
      {#if centerError}<p class="warn">{centerError}</p>{/if}
      <label>offset b
        <select bind:value={mode}>
          <option value="fitted">fitted with the response</option>
          <option value="anchors">anchor samples</option>
          <option value="manual">typed</option>
          <option value="none">none</option>
        </select>
      </label>
      {#if mode === 'anchors'}
        <label><input type="checkbox" bind:checked={usePre} /> before the rise</label>
        <label class="pair">from <input type="number" step="0.1" bind:value={preStart} /> to <input type="number" step="0.1" bind:value={preEnd} /> s</label>
        <label><input type="checkbox" bind:checked={useLate} /> late in the kernel</label>
        <label class="pair">from <input type="number" step="0.1" bind:value={lateStart} /> to <input type="number" step="0.1" bind:value={lateEnd} /> s</label>
      {:else if mode === 'manual'}
        <label>b (%) <input type="range" min="-1" max="1" step="0.005" bind:value={manualPct} /> <input type="number" step="0.01" bind:value={manualPct} /></label>
      {/if}
      <label class="pair">fit from <input type="number" step="0.1" min="-2" max="4" bind:value={fitStart} /> to <input type="number" step="0.1" min="0" max="5" bind:value={fitEnd} /> s</label>
    </div>
  </div>

  <div class="equation">
    <div><i>k</i>(<i>t</i>) = <b>b</b> + <b>a</b> · <i>p</i>(<i>t</i> − <b>t₀</b>)</div>
    <div><i>p</i>[<i>n</i>] = <i>c</i>[<i>n</i>] + (<i>p</i>[<i>n</i>−1] − <i>c</i>[<i>n</i>]) · exp(−Δ<i>t</i> / <b>τ on</b>), &nbsp; <i>c</i>[<i>n</i>] = exp(−<i>n</i> Δ<i>t</i> / <b>τ decay</b>)</div>
    <div class="fine"><i>p</i> = 0 before <b>t₀</b>. <b>τ on</b> = 0 gives <i>p</i> = <i>c</i>.</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="left">extraction
          <button class="link" onclick={() => setAll(true)}>all</button>
          <button class="link" onclick={() => setAll(false)}>none</button>
        </th>
        <th title="offset, {OFFSET_SOURCE[mode]}">b (%)</th>
        <th>a (%)</th>
        <th title="onset, relative to the AP frame">t₀ (s)</th>
        <th>τ on (s)</th>
        <th>τ decay (s)</th>
        <th class="gap" title="not a model parameter: how far the fit is from the kernel">RMS residual (%)</th>
        {#if isCentered}<th class="gap" title="constant subtracted from the trace before recovery">trace mean removed (%)</th>{/if}
      </tr>
    </thead>
    <tbody>
      {#each rows as r (r.v.id)}
        <tr class:off={!r.on}>
          <td class="left">
            <label>
              <input type="checkbox" checked={!!shown[r.v.id]} onchange={(e) => (shown = { ...shown, [r.v.id]: e.currentTarget.checked })} />
              <span class="swatch" style:--c={colors[r.v.id]}></span>{nameOf(r.v)}
            </label>
            <button class="link" onclick={() => only(r.v.id)}>only</button>
          </td>
          <td>{r.fit ? pct(r.fit.offset) : ''}</td>
          <td>{r.fit ? pct(r.fit.a) : ''}</td>
          <td>{r.fit ? num(r.fit.t0, 1) : ''}</td>
          <td>{r.fit ? num(r.fit.ton) : ''}</td>
          <td>{r.fit ? num(r.fit.tau) : ''}</td>
          <td class="gap">{r.fit ? pct(r.fit.rms) : ''}</td>
          {#if isCentered}<td class="gap">{r.on ? pct(r.v.centeredBy) : ''}</td>{/if}
        </tr>
      {/each}
    </tbody>
  </table>

  {#each onRows as r (r.v.id)}
    {#if !r.fit}
      <p class="warn">{nameOf(r.v)}: the fit range is too short, or holds no onset.</p>
    {:else}
      {#if r.fit.atBound.length}<p class="warn">{nameOf(r.v)}: at the search limit for {r.fit.atBound.map((b) => BOUND_NAMES[b]).join(', ')}. That value is not determined by this fit.</p>{/if}
      {#if r.lateFraction > 0.05}<p class="warn">{nameOf(r.v)}: the late anchor assumes the kernel is back to baseline, but this fit is still at {(r.lateFraction * 100).toFixed(0)}% of a there. τ decay is likely biased short.</p>{/if}
    {/if}
  {/each}
</section>

<style>
  .bench { grid-column: 1 / -1; border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
  .head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 13px; }
  .head label { display: flex; align-items: center; gap: 5px; }
  .fitting { font-weight: 600; }
  .head > button { margin-left: auto; font: inherit; color: var(--text-h); background: transparent; border: 1px solid var(--border); border-radius: 4px; padding: 1px 8px; cursor: pointer; }
  .body { display: flex; gap: 16px; align-items: flex-start; }
  .plot { flex: 1 1 auto; min-width: 0; }
  .empty { height: 300px; margin: 0; display: flex; align-items: center; justify-content: center; color: var(--text); }
  .curves { display: flex; flex-wrap: wrap; gap: 3px 14px; font-size: 12px; margin-top: 2px; }
  .curves span { font-weight: 600; }
  .curves label { display: flex; align-items: center; gap: 4px; }
  .controls { flex: none; width: 300px; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; }
  .controls label { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
  select, input[type='number'] { font: inherit; color: var(--text-h); background: var(--bg); border: 1px solid var(--border); border-radius: 4px; }
  input[type='number'] { width: 62px; }
  .equation { border-top: 1px solid var(--border); padding-top: 6px; font-size: 14px; line-height: 1.5; }
  .equation b { font-weight: 700; }
  .equation .fine { font-size: 12px; color: var(--text); }
  table { border-collapse: collapse; font-size: 12.5px; font-variant-numeric: tabular-nums; align-self: flex-start; }
  th { font-size: 12px; font-weight: 600; text-align: right; padding: 1px 0 3px 18px; border-bottom: 1px solid var(--border); white-space: nowrap; }
  td { text-align: right; padding: 2px 0 2px 18px; white-space: nowrap; }
  th.left, td.left { text-align: left; padding-left: 0; }
  td.left { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 215px; }
  td.left label { display: flex; align-items: center; gap: 5px; }
  th.gap, td.gap { padding-left: 34px; }
  tr.off td:not(.left) { color: var(--text); }
  tr.off .left label { opacity: 0.65; }
  .swatch { display: inline-block; flex: none; width: 18px; height: 0; border-top: 3px solid var(--c); }
  .link { font: 11.5px inherit; color: var(--text-h); background: transparent; border: 1px solid var(--border); border-radius: 3px; padding: 0 5px; margin-left: 4px; cursor: pointer; }
  .status { margin: 0; color: var(--text); }
  .warn { margin: 0; color: #b00020; font-size: 12.5px; }
  @media (prefers-color-scheme: dark) { .warn { color: #ff8a8a; } }
  @media (max-width: 1000px) { .body { flex-direction: column; align-items: stretch; } .controls { width: auto; } }
</style>
