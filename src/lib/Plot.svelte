<script>
  import { onMount } from 'svelte';
  import uPlot from 'uplot';
  import 'uplot/dist/uPlot.min.css';
  import { onDisplayChange } from './display-watch.js';
  import { pinchView, isFull } from './core/zoom.js';

  // Min pointer travel (px) that counts as a zoom-drag rather than a click. Shared
  // by uPlot's drag.dist (when a select begins) and the click-vs-drag split on
  // release, so a drag never triggers the single-click reset (ADR-0026).
  const ZOOM_DRAG_MIN = 6;

  // Max gap (ms) between two clicks to count as a double-click (ADR-0027). A single click
  // is held this long before it acts (reset), so it is NOT mistaken for the first half of a
  // double-click; a second click inside the window cancels the pending single. PROVISIONAL.
  const DBLCLICK_MS = 280;

  // A thin reactive uPlot wrapper. `kind` selects stems (input spike train)
  // vs. a continuous line (kernel, output). Data is passed as parallel
  // xs / ys arrays and pushed to the chart whenever it changes.
  //
  // Alignment props let two stacked plots share an x-axis exactly:
  //   xRange    — pin the x scale to [min, max] (else autorange)
  //   yAxisSize — fix the left y-gutter in px so plot areas left-align
  //   showXAxis — hide the x-axis on the upper of a stacked pair
  let {
    xs = [],
    ys = [],
    color = 'var(--accent)',
    kind = 'line',
    height = 150,
    zeroLine = false,
    xRange = null,
    yRange = null,
    yAxisSize = null,
    showXAxis = true,
    xLabel = '',
    // Vertical y-axis title (uPlot draws it rotated along the left gutter). Static per
    // panel — carries the QUANTITY (e.g. "dF/F₀", "spikes / bin"); live qualifiers stay
    // in reactive notes outside the canvas so the label never needs a re-init.
    yLabel = '',
    // Optional overlaid second line series, sharing xs (the kernel/STA overlay:
    // STA is pre-aligned onto the kernel lag grid, NaN outside its ±window).
    ys2 = null,
    color2 = 'var(--accent)',
    // Render the ys2 overlay as BARS (default is a line). Used for the spike
    // comparison (your spikes up, true spikes down) — high-contrast, one plot.
    ys2Bars = false,
    // ADR-0026: fill the parent's height (co-equal flex plot bands) instead of a
    // fixed pixel height; measured from the container and kept in sync on resize.
    fill = false,
    // Bar sizing for kind='stems' — [widthFactor, maxPx]. The raster needs wider
    // bars than the line default so sparse, low-count cells read (ADR-0026).
    barSize = [0.35, 4],
    // Pin the right-edge padding (px) of the plot AREA. uPlot auto-reserves space
    // on the right only when an x-axis is shown (for the last tick label), so a
    // stacked pair where one plot hides its x-axis ends up with mismatched right
    // edges and the shared-x lock shears. Setting an equal padRight on both forces
    // identical right edges regardless of x-axis presence (ADR-0026 co-registration).
    padRight = null,
    // Opt-in cursor link (ADR-0026): plots sharing a syncKey link their cursor on
    // the x scale by DATA value (not pixel), so the crosshair tracks the same
    // recording-time across stacked bands even if gutters/widths ever diverge.
    // Off by default — Tab 1 and the lag-axis kernel band pass nothing.
    syncKey = undefined,
    // Cursor value-dots (ADR-0026): per-series points snapped to the actual data
    // value at the cursor index — the dashed line shows WHERE in time, the dot
    // shows the VALUE there. Tri-state: undefined = uPlot default (Tab 1 untouched);
    // true = show styled dots (recon/raster); false = explicitly off (kernel band).
    cursorPoints = undefined,
    // VIEW-ONLY x-zoom (ADR-0026). When zoomable, drag-select a recording-time range
    // and onZoom(min,max) is called; double-click calls onZoom(null) to reset. The
    // PARENT owns the resulting range and feeds it back as xRange to BOTH synced
    // bands, so they stay co-registered at every zoom level. Zoom changes only the
    // visible slice — it never recomputes recovery (the data arrays are whole-recording).
    // Off by default — Tab 1 and the kernel band pass nothing.
    zoomable = false,
    onZoom = null,
    // ADR-0030: reset gesture for a zoomable plot with NO regions (Tab 1). When true,
    // DOUBLE-click restores full view (onZoom(null)) and a single click does nothing —
    // matching the familiar drag-zoom / double-click-restore idiom. Default false keeps
    // Tab 2's single-click reset (ADR-0026) untouched.
    dblClickReset = false,
    // ADR-0027: metadata-region background shading on the recording-time bands. Array of
    // { x0, x1, color } in DATA-x (recording-time s); `color` is a low-alpha rgba in the
    // region's Okabe-Ito hue. Drawn BEHIND the data (drawClear hook). Off by default — Tab 1
    // and the lag-axis kernel band pass nothing. The kernel band carries region identity in
    // its line colors instead (it shares no recording-time x).
    regions = null,
    // ADR-0027: double-click-to-region. When provided (i.e. metadata regions exist), a
    // double-click calls onRegionDblClick(dataX) — the parent zooms to the region under the
    // cursor. ARMED ONLY when this is set: without it, a click is the immediate single-click
    // zoom reset (no double handling). Off by default — Tab 1 / kernel band pass nothing.
    onRegionDblClick = null,
    // ADR-0027 kernel-band overlay: render an arbitrary list of line series sharing `xs`
    // (the lag grid), each { ys, stroke, width, dash }. Used for the all-regions kernel+STA
    // overlay (≤4 regions → ≤8 lines), each in its region's Okabe-Ito hue, STA dashed.
    // When set it REPLACES the ys/ys2 path. The series COUNT is fixed at init, so the parent
    // remounts (via {#key}) when the count changes. Off by default — only the kernel band uses it.
    seriesList = null,
    // Axis ink and grid colour (tick labels, axis titles, tick marks; grid lines). Null means
    // the theme's --axis-ink / --axis-grid (app.css), which match uPlot's black-on-faint-black
    // in light mode and switch to light-on-dark with the system scheme. uPlot's own defaults
    // are black in BOTH schemes, which left every public tab's axes near-invisible in dark
    // mode (2026-12-14). The lab page (ADR-0053) passes its own theme variables.
    axisColor = null,
    gridColor = null,
    // Lab review page (Tony, 2026-11-20: "keep the zero line for x and y, but kill the rest").
    // Every one is opt-in; the defaults leave every existing plot unchanged.
    //   grid       false hides the grid lines on both axes (tick marks stay)
    //   yZeroLine  a horizontal line at y = 0 (zeroLine is the vertical one at x = 0)
    //   zeroLineColor  colour for both zero lines (thin, dashed); null keeps --border
    //   xTickStep  one x tick every this many units (e.g. 1 s), no skipping
    //   yTickSpace minimum px between y ticks (uPlot's default is 30); smaller = denser
    grid = true,
    yZeroLine = false,
    zeroLineColor = null,
    xTickStep = null,
    yTickSpace = null,
    // Long-time x axis (seconds): tick steps chosen from TIME_INCRS and labelled with their
    // unit, seconds up to 120 s steps and minutes from 5-minute steps (Tony, 2026-11-16).
    // False keeps uPlot's plain numeric ticks: every existing plot passes nothing.
    timeTicks = false,
    // Vertical grid lines (the x-axis grid). On by default: every existing plot is unchanged. The lab
    // review page turns them off on its time rows, where a vertical line reads as an inferred spike.
    xGrid = true,
    // Whole-number y ticks only (counts). Off by default: every existing plot is unchanged.
    yIntegers = false,
    // A bare y-axis: no tick labels, tick marks or horizontal grid, but the gutter keeps its width so
    // stacked plots stay aligned. Off by default: every existing plot is unchanged.
    yBare = false,
    // EDIT mode (challenge tabs): click empty space to ADD a spike, shift-click the
    // nearest to REMOVE it, drag one to MOVE it. Emits data-time (snapped to
    // editSnapDt when given). Disables zoom while on. Off by default — every existing
    // plot passes nothing, so behavior is unchanged.
    editable = false,
    onSpikeAdd = null,
    onSpikeRemove = null,
    onSpikeMove = null,
    spikeTimesForEdit = [],
    editSnapDt = null,
    editHitPx = 14,
  } = $props();

  let wrap;
  let plot;
  let lastWidth = 0;
  let lastHeight = 0;

  function resolveColor(c) {
    if (!c.startsWith('var(')) return c;
    const name = c.slice(4, -1).trim();
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
  }

  // Current pixel height: the container's measured height in fill mode (falling
  // back to the `height` prop before layout settles), else the fixed prop.
  function curHeight() {
    if (!fill) return height;
    const h = wrap?.clientHeight || 0;
    return h > 1 ? h : height;
  }

  // Tick steps for timeTicks, in seconds: fine steps when zoomed in, then 10/20/30/60/120 s,
  // then whole minutes.
  const TIME_INCRS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600, 7200];
  function timeAxis() {
    if (!timeTicks) return {};
    const trim = (v) => String(+v.toFixed(3));
    return {
      incrs: TIME_INCRS,
      space: 70,
      values: (u, splits, axisIdx, space, incr) =>
        incr >= 300 ? splits.map((v) => `${trim(v / 60)} min`) : splits.map((v) => `${trim(v)} s`),
    };
  }

  function axisInk() {
    const lines = resolveColor(gridColor ?? 'var(--axis-grid)');
    const ink = {
      stroke: resolveColor(axisColor ?? 'var(--axis-ink)'),
      ticks: { stroke: lines },
      grid: { stroke: lines },
    };
    if (!grid) ink.grid = { show: false };
    return ink;
  }

  function makeOpts(width, h) {
    const stroke = resolveColor(color);
    const series =
      kind === 'stems'
        ? { stroke, fill: stroke, paths: uPlot.paths.bars({ size: barSize, align: 0 }) }
        : { stroke, width: 2 };
    // second overlaid line series (kernel/STA share one x and one y scale).
    const series2 =
      ys2 != null
        ? ys2Bars
          ? { points: { show: false }, stroke: resolveColor(color2), fill: resolveColor(color2), paths: uPlot.paths.bars({ size: barSize, align: 0 }) }
          : { points: { show: false }, stroke: resolveColor(color2), width: 2 }
        : null;
    const hooks = {};
    const drawClear = [];
    // ADR-0027: region background shading, drawn first so it sits BEHIND the data. Reads the
    // live `regions` prop each draw (refreshed by the $effect on view-mode switch).
    drawClear.push((u) => {
      if (!regions || !regions.length) return;
      const { ctx } = u;
      ctx.save();
      for (const r of regions) {
        const xa = u.valToPos(r.x0, 'x', true);
        const xb = u.valToPos(r.x1, 'x', true);
        const left = Math.max(u.bbox.left, Math.min(xa, xb));
        const right = Math.min(u.bbox.left + u.bbox.width, Math.max(xa, xb));
        if (right <= left) continue;
        ctx.fillStyle = resolveColor(r.color);
        ctx.fillRect(left, u.bbox.top, right - left, u.bbox.height);
      }
      ctx.restore();
    });
    if (zeroLine) {
      // mark the lag-0 (spike-aligned) line — central to the kernel panel.
      drawClear.push((u) => {
        const cx = u.valToPos(0, 'x', true);
        if (cx < u.bbox.left || cx > u.bbox.left + u.bbox.width) return;
        const { ctx } = u;
        ctx.save();
        ctx.strokeStyle = resolveColor(zeroLineColor ?? 'var(--border)');
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, u.bbox.top);
        ctx.lineTo(cx, u.bbox.top + u.bbox.height);
        ctx.stroke();
        ctx.restore();
      });
    }
    if (yZeroLine) {
      drawClear.push((u) => {
        const cy = u.valToPos(0, 'y', true);
        if (cy < u.bbox.top || cy > u.bbox.top + u.bbox.height) return;
        const { ctx } = u;
        ctx.save();
        ctx.strokeStyle = resolveColor(zeroLineColor ?? 'var(--border)');
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(u.bbox.left, cy);
        ctx.lineTo(u.bbox.left + u.bbox.width, cy);
        ctx.stroke();
        ctx.restore();
      });
    }
    hooks.drawClear = drawClear;
    // ADR-0028: in-band region LABELS, drawn on TOP of the data (the `draw` hook fires after
    // series) so each treatment epoch is named on the plot itself, in its region hue. Anchored
    // at the region start, clamped into view so a region scrolled off the left keeps its label.
    // Always attached: a plot can be built before its regions arrive (Tab 2, loading a workbook).
    {
      const sans = getComputedStyle(document.documentElement).getPropertyValue('--sans') || 'sans-serif';
      // uPlot's draw hook ctx is in DEVICE pixels (bbox/valToPos are device px and the ctx is
      // not pre-scaled), so a CSS-px font size must be multiplied by the device pixel ratio —
      // otherwise "12px" renders at ~6 CSS px on a 2× display (the unreadable-labels bug). 12px
      // CSS matches the band axis-label scale (legibility is the point — ADR-0028).
      const pr = uPlot.pxRatio || (typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1;
      const fontPx = Math.round(12 * pr);
      const padX = Math.round(4 * pr);
      const padY = Math.round(4 * pr);
      hooks.draw = [
        (u) => {
          if (!regions) return;
          const { ctx } = u;
          const L = u.bbox.left;
          const R = u.bbox.left + u.bbox.width;
          ctx.save();
          ctx.font = '600 ' + fontPx + 'px ' + sans;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left'; // uPlot leaves its axes' alignment set, which put labels left of their region
          let free = L; // right edge of the last centered label, so neighbors never touch
          for (const r of regions) {
            if (!r.label) continue;
            const xa = u.valToPos(r.x0, 'x', true);
            const xb = u.valToPos(r.x1, 'x', true);
            if (xb < L || xa > R) continue; // region entirely off-screen
            const reserve = ctx.measureText(r.label).width + padX;
            // `labelCenter`: for a region narrower than its label. Centered on the visible part,
            // then nudged right if the label before it is in the way (a phone's whole-trace view).
            const x0 = r.labelCenter
              ? Math.max(free, (Math.max(xa, L) + Math.min(xb, R) - reserve + padX) / 2)
              : xa + padX;
            const edge = r.labelCenter ? ctx.canvas.width : R; // a centered label may use the right margin
            const x = Math.max(L + padX, Math.min(x0, edge - reserve));
            if (r.labelCenter) free = x + reserve + padX / 2;
            ctx.fillStyle = r.labelColor || resolveColor('var(--text-h)');
            ctx.fillText(r.label, x, u.bbox.top + padY);
          }
          ctx.restore();
        },
      ];
    }
    if (zoomable && onZoom) {
      // a completed drag-select carries a recording-time range; lift it to the
      // parent (which re-pins BOTH bands via xRange) then clear the selection. The
      // `false` suppresses re-firing this hook, so no recursion. Tiny drags (<6px,
      // i.e. a click) are ignored so a stray click doesn't zoom.
      hooks.setSelect = [
        (u) => {
          const { left, width } = u.select;
          if (width > ZOOM_DRAG_MIN) {
            const min = u.posToVal(left, 'x');
            const max = u.posToVal(left + width, 'x');
            if (max > min) onZoom(min, max);
          }
          u.setSelect({ left: 0, top: 0, width: 0, height: 0 }, false);
        },
      ];
    }
    return {
      width,
      height: h,
      cursor: {
        y: false,
        // value-dots snapped to each series' datum at the cursor index. uPlot's
        // cursor.points.show is a FACTORY that must return the point element, so we
        // keep the default factory and only size it up to show dots; show:()=>false
        // (a falsy-returning factory) hides them. Tri-state: an unset prop leaves
        // uPlot's default untouched (Tab 1) (ADR-0026).
        ...(cursorPoints === true
          ? { points: { size: 9, width: 2 } }
          : cursorPoints === false
            ? { points: { show: () => false } }
            : {}),
        // VIEW-ONLY x-zoom: drag selects an x range (y untouched) but does NOT
        // rescale here (setScale:false) — the parent owns the range. `dist` is the
        // min px to count as a drag, so anything below it is a click (→ reset, wired
        // below); uPlot only fires setSelect past `dist`, so a zoom-drag's release
        // never resets. Disable uPlot's own dblclick so it can't autorange behind the
        // parent (ADR-0026).
        ...(editable
          // EDIT mode: no uPlot drag/select or mousedown handling — our own listeners
          // (added in onMount) own the pointer for add/remove/move.
          ? { drag: { x: false, y: false }, bind: { mousedown: () => null, dblclick: () => null } }
          : zoomable
          ? { drag: { x: true, y: false, setScale: false, dist: ZOOM_DRAG_MIN }, bind: { dblclick: () => null } }
          // Non-zoomable plots are parent-scale-controlled: kill uPlot's native drag-zoom
          // and dblclick-autorange so an interaction can't knock the pinned range loose and
          // desync co-registered bands (ADR-0030 — the Tab 1 uncoupling bug).
          : { drag: { x: false, y: false }, bind: { dblclick: () => null } }),
        // link the cursor by DATA-x across same-syncKey plots (scales: ['x', null]
        // syncs only the x scale, by value); match on the x-scale key so only the
        // recording-time bands link (ADR-0026).
        ...(syncKey
          ? {
              sync: {
                key: syncKey,
                setSeries: false,
                scales: ['x', null],
                match: [(own, ext) => own === ext, (own, ext) => own === ext],
              },
            }
          : {}),
      },
      legend: { show: false },
      scales: { x: { time: false } },
      // pin only the right padding (others stay auto) so stacked plots share an
      // identical right edge even when one hides its x-axis (ADR-0026).
      ...(padRight != null ? { padding: [null, padRight, null, null] } : {}),
      hooks,
      axes: [
        { show: showXAxis, label: xLabel || undefined, ...axisInk(), ...timeAxis(), ...(xTickStep ? { incrs: [xTickStep], space: 1 } : {}), ...(xGrid ? {} : { grid: { show: false } }) },
        {
          ...axisInk(),
          ...(yTickSpace != null ? { space: yTickSpace } : {}),
          ...(yAxisSize != null ? { size: yAxisSize } : {}),
          ...(yIntegers ? { incrs: [1, 2, 5, 10, 20, 50, 100] } : {}),
          ...(yBare ? { values: () => [], ticks: { show: false }, grid: { show: false } } : {}),
          ...(yLabel ? { label: yLabel, labelSize: 22, labelFont: '12px ' + getComputedStyle(document.documentElement).getPropertyValue('--sans') } : {}),
        },
      ],
      series: seriesList
        ? [
            {},
            ...seriesList.map((s) =>
              // s.dots (px): points only, no line (the lab review page's stacked spike dots). Absent on
              // every other caller, which keeps the line series exactly as before.
              s.dots
                ? { stroke: resolveColor(s.stroke), fill: resolveColor(s.stroke), width: 0, paths: () => null,
                    points: { show: true, size: s.dots, width: 0, fill: resolveColor(s.stroke), stroke: resolveColor(s.stroke) } }
                : {
                    points: { show: false },
                    stroke: resolveColor(s.stroke),
                    width: s.width ?? 2,
                    ...(s.dash ? { dash: s.dash } : {}),
                  }),
          ]
        : [
            {},
            { points: { show: false }, ...series },
            ...(series2 ? [series2] : []),
          ],
    };
  }

  /** Data array for uPlot — multi-series list, or the ys (+ optional ys2) pair. */
  function plotData() {
    if (seriesList) return [xs, ...seriesList.map((s) => s.ys)];
    return ys2 != null ? [xs, ys, ys2] : [xs, ys];
  }

  onMount(() => {
    lastWidth = wrap.clientWidth || 600;
    lastHeight = curHeight();
    plot = new uPlot(makeOpts(lastWidth, lastHeight), plotData(), wrap);
    pinScale();
    const ro = new ResizeObserver(() => {
      const w = wrap.clientWidth || 600;
      const h = curHeight();
      if ((w !== lastWidth || h !== lastHeight) && plot) {
        lastWidth = w;
        lastHeight = h;
        plot.setSize({ width: w, height: h });
      }
    });
    ro.observe(wrap);
    // SINGLE-CLICK on a zoomed band resets to full (ADR-0026). A click is a
    // mousedown→mouseup with travel below ZOOM_DRAG_MIN; a zoom-drag exceeds it and
    // must NOT reset. We measure pointer travel on the gesture that STARTED on this
    // band (mousedown on wrap, mouseup on window so a drag ending off-band still
    // resolves). onZoom(null) is a no-op at full range, so a click there does nothing.
    let onDown = null, onUp = null, clickTimer = null;
    if (zoomable && onZoom) {
      let dx0 = 0, dy0 = 0, armed = false;
      onDown = (e) => { dx0 = e.clientX; dy0 = e.clientY; armed = true; };
      onUp = (e) => {
        if (!armed) return;
        armed = false;
        if (Math.hypot(e.clientX - dx0, e.clientY - dy0) >= ZOOM_DRAG_MIN) return; // a drag, not a click
        // ADR-0030 (Tab 1): DOUBLE-click restores full view; a lone click does nothing (no regions
        // to select). Coupled drag-zoom still flows through setSelect → onZoom → parent xRange.
        if (dblClickReset) {
          if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; onZoom(null); }
          else { clickTimer = setTimeout(() => { clickTimer = null; }, DBLCLICK_MS); }
          return;
        }
        // No double-click-to-region armed (no regions): immediate single-click reset (ADR-0026).
        if (!onRegionDblClick) { onZoom(null); return; }
        // Discriminate single vs double by DBLCLICK_MS (ADR-0027): a second click inside the
        // window cancels the pending single and zooms to the region under the cursor; a lone
        // click resets after the delay. The first click's data-x is what a double zooms to.
        const dataX = clickDataX(e);
        if (clickTimer) {
          clearTimeout(clickTimer);
          clickTimer = null;
          onRegionDblClick(dataX);
        } else {
          clickTimer = setTimeout(() => { clickTimer = null; onZoom(null); }, DBLCLICK_MS);
        }
      };
      wrap.addEventListener('mousedown', onDown);
      window.addEventListener('mouseup', onUp);
    }

    // TOUCH zoom (2026-12-15; the approach and arithmetic are HHhero's, core/zoom.js). uPlot
    // listens only to the mouse, so on a phone every gesture fell through to the page. Here two
    // fingers pinch the x-range about their midpoint, one finger pans it once zoomed, and a
    // double-tap returns to the whole range. Everything is emitted through onZoom, exactly
    // like a mouse drag, so co-registered bands follow through the parent's xRange.
    //
    // touch-action: pan-y, not none: a vertical swipe still scrolls the PAGE. On a phone the
    // figure fills the first screen, and with `none` there would be nowhere left to put a
    // finger to scroll past it. Horizontal drags and pinches are the plot's; the browser's own
    // pinch-zoom and double-tap-zoom are off over the plot.
    let tDown = null, tMove = null, tUp = null;
    if (zoomable && onZoom && !editable) {
      wrap.style.touchAction = 'pan-y';
      const pts = new Map(); // pointerId → clientX
      let g = null; // { view0, f0, d0 }
      let tap = null, lastTap = 0;
      const fullRange = () => [xs[0], xs[xs.length - 1]];
      // ~20 samples or a thousandth of the record, whichever is wider: never a blank window.
      const minSpan = () => {
        const f = fullRange(), dt = xs.length > 1 ? (f[1] - f[0]) / (xs.length - 1) : 1;
        return Math.max(20 * dt, (f[1] - f[0]) / 1000);
      };
      const viewNow = () => (plot && plot.scales.x.min != null ? [plot.scales.x.min, plot.scales.x.max] : fullRange());
      const frac = (cx) => {
        const r = plot.over.getBoundingClientRect();
        return r.width ? (cx - r.left) / r.width : 0.5;
      };
      const start = () => {
        const v = [...pts.values()];
        const mid = v.reduce((s, x) => s + x, 0) / v.length;
        g = { view0: viewNow(), f0: frac(mid), d0: v.length > 1 ? Math.abs(v[0] - v[1]) || 1 : 1 };
      };
      const emit = (v) => (isFull(v, fullRange()) ? onZoom(null) : onZoom(v[0], v[1]));
      tDown = (e) => {
        if (e.pointerType === 'mouse') return; // the mouse keeps uPlot's drag-select
        pts.set(e.pointerId, e.clientX);
        tap = pts.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; // 2 fingers: not a tap
        start();
      };
      tMove = (e) => {
        if (!pts.has(e.pointerId) || !g) return;
        pts.set(e.pointerId, e.clientX);
        const v = [...pts.values()];
        const mid = v.reduce((s, x) => s + x, 0) / v.length;
        const ratio = v.length > 1 ? (Math.abs(v[0] - v[1]) || 1) / g.d0 : 1;
        emit(pinchView(g.view0, fullRange(), g.f0, frac(mid), ratio, minSpan()));
      };
      tUp = (e) => {
        if (!pts.has(e.pointerId)) return;
        pts.delete(e.pointerId);
        if (pts.size) { start(); return; } // one finger lifted from a pinch: carry on as a pan
        g = null;
        // A tap barely moves and is short; two within DBLCLICK_MS reset to the whole range.
        if (e.type === 'pointerup' && tap && e.timeStamp - tap.t < 300 &&
            Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10) {
          if (lastTap && e.timeStamp - lastTap < DBLCLICK_MS) { lastTap = 0; onZoom(null); }
          else lastTap = e.timeStamp;
        }
        tap = null;
      };
      // On the wrapper, not plot.over: the plot is rebuilt on a scheme or monitor change and
      // listeners on the wrapper survive that.
      wrap.addEventListener('pointerdown', tDown);
      wrap.addEventListener('pointermove', tMove);
      wrap.addEventListener('pointerup', tUp);
      wrap.addEventListener('pointercancel', tUp); // the browser took the gesture (a vertical scroll)
    }

    // EDIT mode: own the pointer for spike add/remove/move. Click empty → add;
    // shift-click the nearest within editHitPx → remove; drag one → move. All emit
    // DATA-time (snapped to editSnapDt). Reads the live spikeTimesForEdit each event.
    let editDown = null, editMove = null, editUp = null;
    if (editable) {
      // Gestures: mousedown near a spike GRABS it; if the pointer then moves at all
      // (>= MOVE_MIN) it's a DRAG that moves that spike. A release with no such move is
      // a CLICK: shift removes the grabbed spike, a plain click ADDS one (never blocked
      // by a nearby spike, so you can still place spikes right next to each other).
      // Empty-space presses never grab, so their release always adds — even if the
      // pointer jittered. This keeps "place close" and "drag to adjust" both reliable.
      const MOVE_MIN = 2; // px travel (with a spike grabbed) that counts as a drag
      let grab = -1, pressed = false, movedGrab = false, dx0 = 0, dy0 = 0;
      const overX = (e) => e.clientX - plot.over.getBoundingClientRect().left;
      const snap = (x) => (editSnapDt ? Math.round(x / editSnapDt) * editSnapDt : x);
      const dataX = (e) => snap(plot.posToVal(overX(e), 'x'));
      const nearest = (e) => {
        const px = overX(e);
        let best = -1, bestD = editHitPx;
        for (let i = 0; i < spikeTimesForEdit.length; i++) {
          const d = Math.abs(plot.valToPos(spikeTimesForEdit[i], 'x') - px);
          if (d < bestD) { bestD = d; best = i; }
        }
        return best;
      };
      editDown = (e) => {
        pressed = true;
        movedGrab = false;
        dx0 = e.clientX;
        dy0 = e.clientY;
        grab = nearest(e); // a spike within reach → candidate to drag
      };
      editMove = (e) => {
        if (!pressed || grab < 0) return; // only a grabbed spike drags
        if (!movedGrab && Math.hypot(e.clientX - dx0, e.clientY - dy0) >= MOVE_MIN) movedGrab = true;
        if (movedGrab && onSpikeMove) onSpikeMove(grab, dataX(e));
      };
      editUp = (e) => {
        if (!pressed) return;
        pressed = false;
        if (movedGrab) { grab = -1; return; } // dragged a spike — the move is applied
        if (e.shiftKey) { if (grab >= 0 && onSpikeRemove) onSpikeRemove(grab); }
        else if (onSpikeAdd) onSpikeAdd(dataX(e));
        grab = -1;
      };
      plot.over.style.cursor = 'crosshair';
      plot.over.addEventListener('mousedown', editDown);
      window.addEventListener('mousemove', editMove);
      window.addEventListener('mouseup', editUp);
    }

    // Colours and canvas font sizes are resolved once, in makeOpts. When the OS flips light/dark
    // or the window moves to a monitor with a different pixel ratio, rebuild so the plot follows.
    // A zoom the parent does not own (no xRange) is carried across rather than snapping to full.
    const rebuild = () => {
      if (!plot) return;
      const x = plot.scales?.x;
      const keepX = !xRange && x && x.min != null ? { min: x.min, max: x.max } : null;
      if (editDown) plot.over.removeEventListener('mousedown', editDown);
      plot.destroy();
      plot = new uPlot(makeOpts(lastWidth, lastHeight), plotData(), wrap);
      pinScale();
      if (keepX) plot.setScale('x', keepX);
      if (editDown) {
        plot.over.style.cursor = 'crosshair';
        plot.over.addEventListener('mousedown', editDown);
      }
    };
    const stopWatch = onDisplayChange(rebuild);

    return () => {
      stopWatch();
      ro.disconnect();
      if (clickTimer) clearTimeout(clickTimer);
      if (onDown) wrap.removeEventListener('mousedown', onDown);
      if (onUp) window.removeEventListener('mouseup', onUp);
      if (tDown) {
        wrap.removeEventListener('pointerdown', tDown);
        wrap.removeEventListener('pointermove', tMove);
        wrap.removeEventListener('pointerup', tUp);
        wrap.removeEventListener('pointercancel', tUp);
      }
      if (editDown) plot.over.removeEventListener('mousedown', editDown);
      if (editMove) window.removeEventListener('mousemove', editMove);
      if (editUp) window.removeEventListener('mouseup', editUp);
      plot?.destroy();
    };
  });

  /** Recording-time (data-x) under a mouse event, via the plot's over-layer origin. */
  function clickDataX(e) {
    if (!plot || !plot.over) return null;
    const rect = plot.over.getBoundingClientRect();
    return plot.posToVal(e.clientX - rect.left, 'x');
  }

  function pinScale() {
    if (!plot) return;
    // xRange pins a shared recording-time / lag axis; yRange pins a shared
    // amplitude axis so kernels (and STAs) are comparable across columns by
    // construction. Either may be null (uPlot autoscales that axis).
    if (xRange) plot.setScale('x', { min: xRange[0], max: xRange[1] });
    if (yRange) plot.setScale('y', { min: yRange[0], max: yRange[1] });
  }

  // Live update: re-feed data and re-pin the ranges whenever inputs change.
  $effect(() => {
    const data = plotData();
    const _ = xRange; // track for reactivity
    const __ = yRange;
    const ___ = ys2;
    const ____ = regions; // track so region shading refreshes on view-mode switch
    const _____ = seriesList; // track so overlay series values refresh (count changes remount via {#key})
    if (!plot) return;
    plot.setData(data); // redraws → the drawClear hook reads the current `regions`
    pinScale();
  });
</script>

<div class="plot" class:fill bind:this={wrap}></div>

<style>
  .plot {
    width: 100%;
  }
  /* fill mode: take the parent flex band's full height (ADR-0026 co-equal bands) */
  .plot.fill {
    height: 100%;
  }
</style>
