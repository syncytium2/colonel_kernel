<script>
  // DEV-ONLY (ADR-0053). Reached exclusively through the dynamic import behind
  // `import.meta.env.DEV` in App.svelte; `npm run lab-check` asserts no trace of it reaches
  // dist/. Do not import this file statically anywhere.
  //
  // Every recording in the folder at once (Tony, 2026-11-17: "a review page where the results
  // for each can be reviewed simultaneously on the same scale. a column for kernels and a
  // column for STA"). One row per recording; the left column is the recovered kernel, the
  // right the spike-triggered average. EVERY panel shares one lag axis and one amplitude
  // axis, so a height read anywhere on the page is the same height everywhere. The numbers
  // come from the same analyzeVariants the single-recording page uses; nothing is recomputed
  // differently here.
  import Plot from '../Plot.svelte';
  import { normalizeUnitPeak } from '../core/readout.js';
  import { parseLabRecording } from './recording.js';
  import { analyzeVariants, analysisWindows } from './compare.js';
  import { PENSUB_K } from './extraction.js';
  import { VARIANT_COLORS_LIGHT, VARIANT_COLORS_DARK, METHODS, kernelFor } from './colors.js';
  import { parseVerdicts, currentVerdict, verdictKey, isStale } from './verdicts.js';
  import { riseCrossingLag, indexAtLag } from './timing.js';
  import KernelFit from './KernelFit.svelte';
  import BusyOverlay from './BusyOverlay.svelte';
  import { STUDIES, KEY_NAMES, REVIEW_REGIMES, keyedRecording, apsInKeys } from './studies.js';
  import { getSaved, putSaved, countSaved, clearSaved, sha256Hex, resultKey } from './resultStore.js';

  const scheme = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let dark = $state(!!scheme?.matches);
  $effect(() => {
    if (!scheme) return;
    const on = (e) => (dark = e.matches);
    scheme.addEventListener('change', on);
    return () => scheme.removeEventListener('change', on);
  });
  const COLORS = $derived(dark ? VARIANT_COLORS_DARK : VARIANT_COLORS_LIGHT);
  // The producer's dF/F0 is the primary source (Tony, 2026-12-01): listed first, drawn last (on top),
  // and alone in setting the amplitude range. While it is shown the others are thin, faint ghosts.
  const PRIMARY = 'file-dff';
  const primaryFirst = (a, b) => (b === PRIMARY) - (a === PRIMARY);
  const VARIANT_IDS = Object.keys(VARIANT_COLORS_LIGHT).sort(primaryFirst);
  // Lag axis shown (Tony, 2026-11-20: "reset the x-axis -2s to 5 sec. one tick every sec").
  // Kernels are still recovered over ±5 s; only the view and the amplitude scale use this.
  const LAG_RANGE = [-2, 5];
  const inView = (t) => t >= LAG_RANGE[0] && t <= LAG_RANGE[1];
  // Short names for the table rows and the legend; the full description is the legend's
  // second line and its tooltip.
  const SHORT = {
    frozen: 'soma, F0 fixed',
    dff: 'soma dF/F0',
    'frozen-pensub': 'soma−pen, F0 fixed',
    'dff-pensub': 'soma−pen dF/F0',
    'dff-prct': 'soma dF/F0 − p10',
    'file-dff': 'producer dF/F0',
  };
  const T50_HELP = 'lag where the curve last crosses half its peak height (from zero) on the way up to the peak; — when it never falls below half inside the window';
  let showSettings = $state(true);
  let showLegend = $state(true);
  let fitOpen = $state(''); // file name of the row whose clean-and-fit panel is open
  let focusRow = $state(''); // file name of the one recording shown; '' = all (Tony, 2026-11-23)
  // Off until ticked: every extraction but the producer's (Tony, 2026-12-01). `hidden` holds only the
  // reviewer's own ticks. A row without the producer's trace shows all it has.
  const hid = (id, has = true) => hidden[id] ?? (has && id !== PRIMARY);
  // Legend "only": show one extraction; pressed again, show them all.
  const onlyVariant = (id) => {
    const isOnly = !hid(id) && VARIANT_IDS.every((x) => x === id || hid(x));
    hidden = Object.fromEntries(VARIANT_IDS.map((x) => [x, !isOnly && x !== id]));
  };

  // Parsed recordings are large; they live outside reactive state.
  const recs = new Map();
  // Saved results (resultStore.js): keyed on the file's sha256 and the analysis code's hash.
  // Without either (the hash endpoint failed), nothing is saved or reused.
  const fileSha = new Map();
  let codeHash = $state('');
  let savedCount = $state(0); // results saved on this computer, all settings
  let reusedCount = $state(0); // rows of the current view taken from saved results
  let saveFailed = $state(false);
  async function forgetSaved() {
    await clearSaved();
    savedCount = await countSaved();
  }
  let rows = $state([]); // { name, sliceId, rois:[label], targetIndex, roiIndex, loadError }
  let dirLabel = $state('');
  // One study at a time (Tony, 2026-12-15: "select by study senk, ttx, apv-cnqx then gz"; studies.js).
  // Only the chosen study's files are read, so picking one does not load every export.
  let listing = $state.raw(null); // { files, studies, duplicates }
  let study = $state('');
  // Only the three studies are reviewed (Tony, 2026-12-18: "the only treat1s should be the three
  // cohorts"); a file whose treat1 is none of them is named in a note, not listed.
  const studyChoices = $derived(
    listing ? STUDIES.filter((s) => s.id !== 'other').map((s) => ({ ...s, n: listing.files.filter((f) => listing.studies[f] === s.id).length })).filter((s) => s.n) : [],
  );
  const otherFiles = $derived(listing ? listing.files.filter((f) => !STUDIES.some((s) => s.id !== 'other' && s.id === listing.studies[f])) : []);
  // Recordings of the chosen study with no AP in baseline, treat1 or treat2: read, then left out
  // of the rows (nothing to give a kernel from), and named so none goes missing unseen.
  let noApFiles = $state([]);
  let loadToken = 0;
  let listError = $state(null);
  let loading = $state('');

  // Superimposed windows (Tony, 2026-12-07: "superimpose baseline, treat1, treat2 if
  // available"): a file's first three regions in file order, each recovered on its own, one
  // curve per region, one extraction only (the top one ticked in the legend). A file with fewer
  // regions draws what it has. Colours by position, as in the darkroom figures: first region
  // in the text colour, second orange, third blue.
  const OVERLAY = 'regions 1–3 superimposed';
  const OVERLAY_N = 3;
  const REGION_COLORS_LIGHT = ['var(--text-h)', '#d55e00', '#0072b2'];
  const REGION_COLORS_DARK = ['var(--text-h)', '#e69f00', '#56b4e9'];
  const RCOL = $derived(dark ? REGION_COLORS_DARK : REGION_COLORS_LIGHT);
  const overlayWindows = (rec) => analysisWindows(rec).slice(1, 1 + OVERLAY_N);

  let windowName = $state('baseline');
  let method = $state('fv');
  let unitPeak = $state(false);
  let lambda = $state(0.002);
  // The free-vector when frames are masked (region-recovery FV_MODES). All three kept for now
  // (Tony, 2026-12-06); finite support first, as the only one that both draws and is well-posed.
  let fvMode = $state('finite');
  const FV_MODE_LABELS = { finite: 'finite support (±5 s)', hide: 'hide it', 'fft-flagged': 'keep it, flagged (zeros)' };
  let pensubK = $state(PENSUB_K);
  let hidden = $state({});
  let plotHeight = $state(180);

  let results = $state.raw({}); // name -> { result } | { error }
  // Finished results by (file, ROI, window, λ, k), so a file arriving or one row's ROI
  // changing does not recompute the other rows.
  const cache = new Map();
  let computing = $state('');
  let progress = $state(null); // { done, total } of the step under way, for the busy overlay

  let verdictRows = $state.raw([]);
  async function loadVerdicts() {
    try {
      verdictRows = parseVerdicts(await (await fetch('/__lab/raw-verdicts')).text());
    } catch {
      verdictRows = [];
    }
  }

  async function loadAll() {
    listError = null;
    codeHash = await fetch('/__lab/code-hash').then((r) => (r.ok ? r.text() : ''), () => '');
    savedCount = await countSaved();
    try {
      const j = await (await fetch('/__lab/raw-recordings')).json();
      dirLabel = j.dir;
      if (j.missing) throw new Error(`no recordings folder (${j.dir || 'CK_LAB_RAW_DIR not set'})`);
      listing = { files: j.files, studies: j.studies ?? {}, duplicates: j.duplicates ?? [] };
    } catch (e) {
      listError = String(e?.message ?? e);
      return;
    }
    // A folder holding one study opens on it; with more, nothing is read until one is picked.
    if (studyChoices.length === 1) await loadStudy(studyChoices[0].id);
  }

  async function loadStudy(id) {
    const token = ++loadToken;
    study = id;
    windowName = 'baseline'; // treat1 is named after the study, so a window from another study may not exist here
    focusRow = '';
    fitOpen = '';
    if (scaleFrom !== OWN && scaleFrom !== '') scaleFrom = OWN;
    const names = listing.files.filter((f) => listing.studies[f] === id);
    // Parsed recordings are large: keep only this study's.
    for (const n of [...recs.keys()]) if (!names.includes(n)) recs.delete(n);
    noApFiles = [];
    rows = names.map((name) => ({ name, sliceId: name.replace(/\.klab\.json$/i, ''), rois: [], targetIndex: null, roiIndex: 0, loadError: null, loaded: false }));
    for (let k = 0; k < rows.length; k++) {
      if (token !== loadToken) return; // another study was picked
      const name = rows[k].name;
      if (recs.has(name)) {
        const rec = recs.get(name);
        rows[k] = { ...rows[k], sliceId: rec.sliceId, rois: rec.rois.map((x) => x.label), targetIndex: rec.targetIndex, roiIndex: rec.targetIndex ?? 0, loaded: true };
        continue;
      }
      loading = `reading ${rows[k].sliceId}`;
      progress = { done: k, total: rows.length };
      try {
        const r = await fetch('/__lab/raw-file?name=' + encodeURIComponent(name));
        if (!r.ok) throw new Error(await r.text());
        const text = await r.text();
        fileSha.set(name, await sha256Hex(text));
        const rec = keyedRecording(await parseLabRecording(text));
        if (token !== loadToken) return;
        recs.set(name, rec);
        rows[k] = { ...rows[k], sliceId: rec.sliceId, rois: rec.rois.map((x) => x.label), targetIndex: rec.targetIndex, roiIndex: rec.targetIndex ?? 0, loaded: true };
      } catch (e) {
        if (token !== loadToken) return;
        rows[k] = { ...rows[k], loadError: String(e?.message ?? e), loaded: true };
      }
    }
    if (token !== loadToken) return;
    const silent = new Set(rows.filter((r) => !r.loadError && recs.has(r.name) && apsInKeys(recs.get(r.name)) === 0).map((r) => r.name));
    noApFiles = rows.filter((r) => silent.has(r.name)).map((r) => r.sliceId);
    if (silent.size) {
      rows = rows.filter((r) => !silent.has(r.name));
      for (const n of silent) recs.delete(n);
    }
    // Window names differ by timing ("baseline" on a period, "baseline pairs20" on a window).
    if (!windowNames.includes(windowName)) windowName = windowNames[0] ?? 'baseline';
    loading = '';
    progress = null;
  }
  loadVerdicts();
  loadAll();

  // Window choices: the whole recording, then every region name any file carries. A file
  // without the chosen region says so in its row; nothing is substituted for it.
  const windowNames = $derived.by(() => {
    const names = ['whole recording'];
    let keyed = true;
    for (const r of rows) {
      const rec = r.loaded && !r.loadError ? recs.get(r.name) : null;
      if (!rec) continue;
      keyed &&= !!rec.keyed;
      for (const g of rec.regions) if (!names.includes(g.name)) names.push(g.name);
    }
    // Keyed files (studies.js): baseline, treat1, treat2 (gabazine) only; no whole-recording window.
    if (keyed && names.length > 1) names.shift();
    if (names.length > (keyed ? 1 : 2)) names.push(OVERLAY);
    return names;
  });
  // Which loaded files are on the producer's windows (studies.js REVIEW_REGIMES), and which are on
  // the bare solution periods because the file carries none; and each window's period.
  const loadedRecs = $derived(rows.filter((r) => r.loaded && !r.loadError && recs.has(r.name)).map((r) => recs.get(r.name)));
  const timingOf = $derived(new Set(loadedRecs.filter((x) => x.keyed && x.timing).map((x) => x.timing)));
  const periodFiles = $derived(loadedRecs.filter((x) => x.keyed && !x.timing).map((x) => x.sliceId));
  const periodOf = $derived(Object.fromEntries(loadedRecs.flatMap((x) => x.regions.filter((g) => g.period).map((g) => [g.name, g.period]))));
  // In a keyed study the picker says which key each region is: "treat1: APV+CNQX", or for a
  // producer's window, which period it sits in: "treat1 pairs20 (in senktide)".
  const windowLabel = (n, i) => {
    if (windowNames.includes('whole recording')) return n;
    const keys = windowNames.filter((x) => x !== OVERLAY).length;
    if (n === OVERLAY) return KEY_NAMES.slice(0, keys).join(' + ') + ' superimposed';
    if (periodOf[n]) return `${n} (in ${periodOf[n]})`;
    return i === 0 ? n : `${KEY_NAMES[i] ?? 'region ' + (i + 1)}: ${n}`;
  };
  const windowOf = (rec) => analysisWindows(rec).find((w, i) => (windowName === 'whole recording' ? i === 0 : i > 0 && w.name.trim().toLowerCase() === windowName.trim().toLowerCase())) ?? null;

  // Recompute every loaded row, one at a time off the main click, whenever an input changes.
  $effect(() => {
    const wanted = rows.filter((r) => r.loaded && !r.loadError).map((r) => ({ name: r.name, roiIndex: r.roiIndex }));
    const args = { lambda: Number(lambda), pensubK: Number(pensubK), fvMode };
    const wn = windowName;
    if (!(args.lambda >= 0) || !Number.isFinite(args.pensubK)) return;
    let cancelled = false;
    const out = {};
    let k = 0;
    const keyOf = (name, roiIndex) => JSON.stringify([name, roiIndex, wn, args.lambda, args.pensubK, args.fvMode]);
    let id;
    let raf;
    const next = () => {
      if (cancelled) return;
      if (k >= wanted.length) {
        computing = '';
        progress = null;
        return;
      }
      const { name, roiIndex } = wanted[k++];
      const key = keyOf(name, roiIndex);
      if (cache.has(key)) {
        out[name] = cache.get(key);
        results = { ...out };
        next();
        return;
      }
      const rec = recs.get(name);
      progress = { done: k - 1, total: wanted.length };
      const pkey = codeHash && fileSha.has(name) ? resultKey({ codeHash, fileSha256: fileSha.get(name), roiIndex, window: wn, ...args }) : null;
      const compute = () => {
        computing = `computing ${rec.sliceId}${wn === OVERLAY ? ', three regions' : ''}`;
        // Let the busy overlay paint BEFORE the main thread freezes in recovery: requestAnimationFrame
        // runs just before the next paint, and a timeout set there runs after it.
        raf = requestAnimationFrame(() => (id = setTimeout(() => step(name, roiIndex, rec, key, pkey), 0)));
      };
      if (!pkey) return compute();
      computing = `looking for a saved result, ${rec.sliceId}`;
      getSaved(pkey).then((saved) => {
        if (cancelled) return;
        if (!saved) return compute();
        out[name] = saved;
        cache.set(key, saved);
        results = { ...out };
        reusedCount++;
        next();
      });
    };
    const step = (name, roiIndex, rec, key, pkey) => {
      if (cancelled) return;
      try {
        if (wn === OVERLAY) {
          // Each region recovered on its own. `result`/`window` stay the first region that
          // recovered, so the verdict, the row's header and clean + fit read it as before.
          const parts = overlayWindows(rec).map((w) => {
            try {
              return { window: w, result: analyzeVariants(rec, { roiIndex, startS: w.startS, endS: w.endS, ...args }) };
            } catch (e) {
              return { window: w, error: String(e?.message ?? e) };
            }
          });
          const first = parts.find((p) => p.result);
          out[name] = first ? { result: first.result, window: first.window, overlay: parts } : { error: parts[0]?.error ?? 'no regions in this file' };
        } else {
          const w = windowOf(rec);
          out[name] = w ? { result: analyzeVariants(rec, { roiIndex, startS: w.startS, endS: w.endS, ...args }), window: w } : { error: `no region named "${wn}"` };
        }
      } catch (e) {
        out[name] = { error: String(e?.message ?? e) };
      }
      cache.set(key, out[name]);
      results = { ...out };
      if (pkey) {
        putSaved(pkey, out[name]).then(async (ok) => {
          if (!ok) saveFailed = true;
          savedCount = await countSaved();
        });
      }
      next();
    };
    reusedCount = 0;
    id = setTimeout(next, 20);
    return () => {
      cancelled = true;
      clearTimeout(id);
      cancelAnimationFrame(raf);
    };
  });

  // Vertical offset: each curve less its own mean over lags −1 to −0.3 s, kernel and STA alike
  // (Tony, 2026-12-02: "appropriate for now"; the darkroom grids' rule). On by default; the
  // peak and t50 in the tables are read from the zeroed curve. τ decay and acausal are not.
  const ZERO_WIN = [-1, -0.3];
  let zeroPre = $state(true);
  const offsetOf = (ys, lag) => {
    if (!zeroPre) return 0;
    let s = 0;
    let n = 0;
    for (let i = 0; i < ys.length; i++) {
      if (lag[i] >= ZERO_WIN[0] && lag[i] < ZERO_WIN[1] && Number.isFinite(ys[i])) {
        s += ys[i];
        n++;
      }
    }
    return n ? s / n : 0;
  };
  const zeroed = (ys, lag) => {
    const o = offsetOf(ys, lag);
    return o ? Array.from(ys, (v) => v - o) : ys;
  };
  const lagOf = (k) => k.times ?? Array.from(k.samples, (_, i) => (i - k.zeroIndex) * k.dt);
  const kernelYs = (v) => {
    const k = kernelFor(v, method);
    return zeroed(k.samples, lagOf(k));
  };
  const staYs = (v) => zeroed(v.sta.samples, v.sta.times);

  // NaN (a hidden free-vector) becomes null, which the plot draws as nothing.
  const scale = (ys) => (unitPeak ? normalizeUnitPeak(ys) : Array.from(ys, (v) => (Number.isFinite(v) ? v : null)));
  const shownOf = (res) => {
    const all = res?.result ? res.result.variants.filter((v) => v.analyzable) : [];
    const has = all.some((v) => v.id === PRIMARY);
    return all.filter((v) => !hid(v.id, has)).sort((a, b) => primaryFirst(a.id, b.id));
  };
  // In the order drawn: ghosts first, so the primary is on top. No primary shown, no ghosts.
  const penned = (shown) => {
    const has = shown.some((v) => v.id === PRIMARY);
    return [...shown].reverse().map((v) => ({ v, pen: has && v.id !== PRIMARY ? { stroke: COLORS[v.id] + '40', width: 1, ghost: true } : { stroke: COLORS[v.id], width: 2 } }));
  };

  // Superimposed: per region, the one extraction drawn (the top one shown), with its colour.
  const overlayParts = (res) => {
    const vid = shownOf(res)[0]?.id;
    return (res?.overlay ?? []).map((p, i) => ({
      ...p,
      color: RCOL[i],
      v: vid ? p.result?.variants.find((x) => x.id === vid && x.analyzable) : null,
    }));
  };
  // The rows of the numbers tables: one per extraction, or one per region when superimposed.
  const tableRows = (res) => {
    if (res?.overlay) {
      return overlayParts(res).filter((p) => p.v).map((p) => ({ key: p.window.name, label: `${p.window.name} (${p.result.spikeTimes.length})`, color: p.color, v: p.v, ghost: false }));
    }
    const shown = shownOf(res);
    return shown.map((v) => ({ key: v.id, label: SHORT[v.id] ?? v.id, color: COLORS[v.id], v, ghost: v.id !== PRIMARY && shown[0]?.id === PRIMARY }));
  };

  // Per row: the kernel band and the STA band, as the single-recording page builds them.
  const bands = $derived.by(() => {
    const out = {};
    for (const r of rows) {
      const res = results[r.name];
      if (res?.overlay) {
        const parts = overlayParts(res).filter((p) => p.v);
        if (!parts.length) continue;
        const k0 = kernelFor(parts[0].v, method);
        const lag = Array.from(k0.times ?? k0.samples.map((_, i) => (i - k0.zeroIndex) * k0.dt));
        // Later regions drawn first, so the first region (baseline) is on top.
        const kernel = { lag, series: [...parts].reverse().map((p) => ({ ys: scale(kernelYs(p.v)), stroke: p.color, width: 2 })) };
        const ok = parts.filter((p) => p.v.sta && !p.v.sta.empty);
        const sta = ok.length ? { lag: Array.from(ok[0].v.sta.times), series: [...ok].reverse().map((p) => ({ ys: scale(staYs(p.v)), stroke: p.color, width: 2 })) } : null;
        out[r.name] = { kernel, sta };
        continue;
      }
      const shown = shownOf(res);
      if (!shown.length) continue;
      const k0 = kernelFor(shown[0], method);
      const lag = Array.from(k0.times ?? k0.samples.map((_, i) => (i - k0.zeroIndex) * k0.dt));
      const kernel = { lag, series: penned(shown).map(({ v, pen }) => ({ ys: scale(kernelYs(v)), ...pen })) };
      const ok = shown.filter((v) => v.sta && !v.sta.empty);
      const sta = ok.length ? { lag: Array.from(ok[0].sta.times), series: penned(ok).map(({ v, pen }) => ({ ys: scale(staYs(v)), ...pen })) } : null;
      out[r.name] = { kernel, sta };
    }
    return out;
  });

  // ONE amplitude range for every panel on the page, kernel and STA alike. Automatic: the
  // largest and smallest value drawn anywhere (ghosts excepted). A row with few spikes can swing far enough to
  // flatten every other row, so the range can also be typed; it is still ONE range for all.
  let yMinIn = $state('');
  let yMaxIn = $state('');
  const yManual = $derived.by(() => {
    const lo = Number(yMinIn);
    const hi = Number(yMaxIn);
    return yMinIn !== '' && yMaxIn !== '' && Number.isFinite(lo) && Number.isFinite(hi) && hi > lo ? [lo, hi] : null;
  });
  // Or the range can come from ONE chosen recording's curves (Tony, 2026-11-20: "418 has no
  // kernel relevant to our work. so it should not set the scale"). The reviewer picks the row;
  // nothing is excluded by rule. Every row is still drawn on that one range.
  // Starts with each row on its own axis (Tony, 2026-12-01), since a row with few spikes can flatten the
  // rest on a shared one; the heading says so, and 'every row' brings the one shared axis back.
  const OWN = 'own';
  let scaleFrom = $state(OWN); // OWN, '' = every row, or a row's file name
  const rangeOf = (from) => {
    let lo = 0;
    let hi = 0;
    for (const b of from) {
      for (const band of [b.kernel, b.sta]) {
        for (const sr of band?.series ?? []) {
          if (sr.ghost) continue;
          for (let i = 0; i < sr.ys.length; i++) {
            const v = sr.ys[i];
            if (v == null || !Number.isFinite(v) || !inView(band.lag[i])) continue;
            if (v < lo) lo = v;
            if (v > hi) hi = v;
          }
        }
      }
    }
    if (hi === lo) return null;
    const pad = 0.06 * (hi - lo);
    return [lo - pad, hi + pad];
  };
  const yAuto = $derived.by(() => {
    // A focused recording scales to itself unless a scale row was chosen.
    const pick = scaleFrom && bands[scaleFrom] ? scaleFrom : focusRow && bands[focusRow] ? focusRow : '';
    return rangeOf(pick ? [bands[pick]] : Object.values(bands));
  });
  const yShared = $derived(yManual ?? yAuto);
  const yFor = (b) => (!yManual && scaleFrom === OWN && b ? rangeOf([b]) : yShared);
  // The range is set by something other than every row: typed, or one chosen row.
  const yRestricted = $derived(!!yManual || (!!scaleFrom && !!bands[scaleFrom]));
  // Where the curves cross a restricted range, say so in the row: a clipped curve is not hidden data.
  const clippedIn = (b) => {
    if (!yRestricted || !yShared || !b) return false;
    for (const band of [b.kernel, b.sta]) {
      for (const sr of band?.series ?? []) {
        if (sr.ghost) continue;
        for (let i = 0; i < sr.ys.length; i++) {
          const v = sr.ys[i];
          if (Number.isFinite(v) && inView(band.lag[i]) && (v < yShared[0] || v > yShared[1])) return true;
        }
      }
    }
    return false;
  };
  const scaleRow = $derived(rows.find((r) => r.name === scaleFrom));
  const keyOf = (y) => (y ? `${y[0].toPrecision(6)}:${y[1].toPrecision(6)}` : 'auto');

  const fmt = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const mOf = (v) => (method === 'fv' ? v.fv : method === 'pm' ? v.pm : v.shaped);
  // t50 rise (timing.js): the lag where the curve last crosses half its reported peak on the
  // way up to it. Shown in place of the peak lag (Tony, 2026-11-20).
  // All read from the curve as drawn (zeroed when zeroing is on). A constant shift does not move
  // the peak, so the peak lag is the reported one; the peak height and t50 are re-read.
  const kernelRead = (v) => {
    const k = kernelFor(v, method);
    const lag = lagOf(k);
    const off = offsetOf(k.samples, lag);
    const zs = off ? Array.from(k.samples, (y) => y - off) : k.samples;
    const i = indexAtLag(lag, mOf(v).peakLagS);
    return { off, peak: zs[i], t50: riseCrossingLag(zs, lag, i) };
  };
  const staRead = (v) => {
    if (!v.sta || v.sta.empty) return { off: NaN, peak: NaN, t50: NaN };
    const off = offsetOf(v.sta.samples, v.sta.times);
    const zs = off ? Array.from(v.sta.samples, (y) => y - off) : v.sta.samples;
    const i = indexAtLag(v.sta.times, v.agreement.staPeakLagS);
    return { off, peak: zs[i], t50: riseCrossingLag(zs, v.sta.times, i) };
  };
  const ZERO_HELP = 'offset subtracted: the curve\'s own mean over lags −1 to −0.3 s (Tony 2026-12-02). Peak and t50 are read from the zeroed curve; τ decay and acausal are from the recovery, not zeroed.';
  // Shaded on every panel while zeroing is on, so a zeroed curve is never mistaken for a raw one.
  const zeroBand = $derived(zeroPre ? [{ x0: ZERO_WIN[0], x1: ZERO_WIN[1], color: dark ? 'rgba(255,107,107,0.16)' : 'rgba(200,16,46,0.10)', label: 'zeroed', labelColor: dark ? '#ff6b6b' : '#c8102e' }] : null);
  const verdictFor = (r, res) => {
    const rec = recs.get(r.name);
    if (!rec || !res?.window) return null;
    const v = currentVerdict(verdictRows, verdictKey({ slice_id: rec.sliceId, roi: rec.rois[r.roiIndex].label, window: res.window.name }));
    return v ? { ...v, stale: isStale(v, rec.spikes?.source) } : null;
  };
  const setRoi = (k, i) => (rows[k] = { ...rows[k], roiIndex: Number(i) });
</script>

<div class="review">
  <header class="bar">
    <div class="titlerow">
      <h2>Kernel review</h2>
      {#if studyChoices.length > 1}
        <label class="study">study
          <select value={study} onchange={(e) => loadStudy(e.currentTarget.value)}>
            {#if !study}<option value="">pick a study…</option>{/if}
            {#each studyChoices as s (s.id)}<option value={s.id}>{s.label} ({s.n})</option>{/each}
          </select>
        </label>
      {/if}
      {#if reusedCount && !loading}<span class="savednote">{reusedCount} row{reusedCount === 1 ? '' : 's'} from saved results</span>{/if}
      {#if loading || computing}<span class="busy">{loading || computing}…</span><BusyOverlay text={loading || computing} done={progress?.done} total={progress?.total} />{/if}
      {#if focusRow}
        <span class="focusnote">focused on {rows.find((r) => r.name === focusRow)?.sliceId}</span>
        <button class="fold" onclick={() => (focusRow = '')}>show all recordings</button>
      {/if}
      <!-- Fold controls on the right, where the tabs' fold is (Tony, 2026-11-20). -->
      <button class="fold" class:on={showSettings} style="margin-left: auto" onclick={() => (showSettings = !showSettings)}>{showSettings ? '▾' : '▸'} settings</button>
      <button class="fold" class:on={showLegend} onclick={() => (showLegend = !showLegend)}>{showLegend ? '▾' : '▸'} legend</button>
    </div>
    {#if showSettings}
    <div class="settings">
    <label>window
      <select bind:value={windowName}>{#each windowNames as n, i (n)}<option value={n}>{windowLabel(n, i)}</option>{/each}</select>
    </label>
    <label>method
      <select bind:value={method}>{#each METHODS as m (m.id)}<option value={m.id}>{m.label}</option>{/each}</select>
    </label>
    <label>λ <input type="number" min="0" step="0.001" bind:value={lambda} /></label>
    <label title="What the free-vector does where frames are masked (blanks, onset-only windows, loose-patch gaps ±5 s). Unmasked windows are unaffected.">free-vector when masked
      <select bind:value={fvMode}>{#each Object.entries(FV_MODE_LABELS) as [id, label] (id)}<option value={id}>{label}</option>{/each}</select>
    </label>
    <label>k <input type="number" step="0.05" bind:value={pensubK} /></label>
    <label>row height <input type="range" min="110" max="360" step="10" bind:value={plotHeight} /></label>
    <label title="Blank both for automatic: the range of everything drawn">amplitude axis
      <input type="number" step="0.005" placeholder="auto" bind:value={yMinIn} /> to
      <input type="number" step="0.005" placeholder="auto" bind:value={yMaxIn} />
    </label>
    <label title="With the amplitude boxes blank, the axis is fitted to this recording's curves and every row is drawn on it; or each row gets its own. Faint curves never set an axis and may run off it.">scale from
      <select bind:value={scaleFrom} disabled={!!yManual}>
        <option value="">every row</option>
        <option value={OWN}>each row its own</option>
        {#each rows as r (r.name)}<option value={r.name} disabled={!bands[r.name]}>{r.sliceId}</option>{/each}
      </select>
    </label>
    <label class="check" title={ZERO_HELP}><input type="checkbox" bind:checked={zeroPre} /> zero on −1 to −0.3 s</label>
    <label class="check"><input type="checkbox" bind:checked={unitPeak} /> unit peak (shape only)</label>
    {#if dirLabel}<span class="where">{dirLabel}</span>{/if}
    <span class="saved" title="Finished results are saved in this browser on this computer and reused when the recording file, the settings and the analysis code are all unchanged. Nothing leaves the machine.">
      {codeHash ? `${savedCount} result${savedCount === 1 ? '' : 's'} saved on this computer` : 'saving off: no code hash from the dev server'}
      {#if saveFailed}<span class="err"> · a save failed (storage full?)</span>{/if}
      <button class="fold" disabled={!savedCount || !!computing} onclick={forgetSaved}>clear saved</button>
    </span>
    </div>
    {/if}
    {#if showLegend}
    <div class="legend">
      {#each VARIANT_IDS as id (id)}
        {@const label = Object.values(results).find((x) => x.result)?.result.variants.find((v) => v.id === id)?.label ?? id}
        <span class="legenditem">
          <label class="check" title={label}>
            <input type="checkbox" checked={!hid(id)} onchange={(e) => (hidden = { ...hidden, [id]: !e.currentTarget.checked })} />
            <span class="swatch" style:--c={COLORS[id]}></span><b>{SHORT[id] ?? id}</b><span class="full">{label}</span>
          </label>
          <button class="only" title="Show only this extraction; press again to show all" onclick={() => onlyVariant(id)}>only</button>
        </span>
      {/each}
    </div>
    {/if}
  </header>
  {#if listError}<p class="err">{listError}</p>{/if}
  {#if listing?.duplicates.length}<p class="err">same file name in two folders, first one used: {listing.duplicates.join('; ')}</p>{/if}
  {#if listing && !study && studyChoices.length > 1}<p class="empty">Pick a study. Only its recordings are read.</p>{/if}
  {#if otherFiles.length}<p class="note">Not reviewed, treat1 is not senktide, TTX or APV+CNQX: {otherFiles.map((f) => f.replace(/\.klab\.json$/i, '')).join(', ')}</p>{/if}
  {#if noApFiles.length && !loading}<p class="note">Not listed, no AP in baseline, treat1 or treat2{timingOf.size ? ` (${[...timingOf].join(', ')} windows)` : ''}: {noApFiles.join(', ')}</p>{/if}
  {#if periodFiles.length && !loading}<p class="err">On the solution periods, NO solution delay (the file carries no {REVIEW_REGIMES.join(' or ')} windows): {periodFiles.join(', ')}</p>{/if}

  <div class="grid">
    <div class="colhead">Recovered kernel, {METHODS.find((m) => m.id === method).label}<span class="zflag" title={ZERO_HELP}>{zeroPre ? 'ZEROED: −1 to −0.3 s mean subtracted' : 'RAW: not zeroed'}</span>{windowName === OVERLAY ? '; regions superimposed, one extraction (the top one ticked), spikes per region in the table' : ''}{scaleFrom === OWN && !yManual ? '; amplitude axes DIFFER between rows' : ''}</div>
    <div class="colhead">Spike-triggered average<span class="zflag" title={ZERO_HELP}>{zeroPre ? 'ZEROED: −1 to −0.3 s mean subtracted' : 'RAW: not zeroed'}</span></div>
    {#each rows as r, k (r.name)}
      {#if !focusRow || focusRow === r.name}
      {@const res = results[r.name]}
      {@const b = bands[r.name]}
      {@const yRange = yFor(b)}
      {@const yKey = keyOf(yRange)}
      {@const vd = verdictFor(r, res)}
      <div class="rowhead">
        <strong>{r.sliceId}</strong>
        {#if r.rois.length}
          <select value={r.roiIndex} onchange={(e) => setRoi(k, e.currentTarget.value)}>
            {#each r.rois as lab, i (i)}<option value={i}>{lab}{i === r.targetIndex ? ' (loose-patch)' : ''}</option>{/each}
          </select>
        {:else}
          <span></span>
        {/if}
        {#if r.loadError}
          <span class="err">{r.loadError}</span>
        {:else if !r.loaded}
          <span class="busy">waiting to read</span>
        {:else if res?.error}
          <span class="err">{res.error}</span>
        {:else if res?.result}
          {@const rr = res.result}
          {@const a = rr.variants.find((v) => v.analyzable)?.agreement}
          <!-- Fixed slots, so the verdict sits in the same column on every row (Tony, 2026-11-20). -->
          <span class="verdict">verdict: {vd ? `${vd.verdict}${vd.stale ? ' (stale)' : ''}` : 'none'}</span>
          {#if res.overlay}
            {@const ps = overlayParts(res)}
            {@const anyMasked = ps.some((p) => p.result?.masked.nFrames)}
            <span title={ps.map((p) => `${p.window.name} ${fmt(p.window.startS, 0)}–${fmt(p.window.endS, 0)} s`).join('\n')}>{#each ps as p, i (i)}{#if i} · {/if}<span class="rname" style:--c={p.color}>{p.window.name}</span>{/each}</span>
            <span class="num" title="spikes per region, in the order named">{ps.map((p) => p.result?.spikeTimes.length ?? '—').join(' / ')} spikes</span>
            <span class="num" title={anyMasked && method === 'fv' ? `frames masked per region; free-vector: ${FV_MODE_LABELS[fvMode]}` : 'frames masked per region'}>{anyMasked ? `${ps.map((p) => p.result?.masked.nFrames ?? '—').join(' / ')} masked` : ''}{#if anyMasked && method === 'fv' && fvMode !== 'finite'}<span class="err">{fvMode === 'hide' ? ' · free-vector hidden' : ' · free-vector flagged'}</span>{/if}{#each ps.filter((p) => p.error) as p (p.window.name)}<span class="err"> · {p.window.name}: {p.error}</span>{/each}</span>
          {:else}
          <span>{res.window.name} {fmt(rr.window.startS, 0)}–{fmt(rr.window.endS, 0)} s</span>
          <span class="num">{rr.spikeTimes.length} spikes</span>
          <span class="num" title={rr.masked.nFrames && method === 'fv' ? `free-vector: ${FV_MODE_LABELS[fvMode]}` : ''}>{rr.masked.nFrames ? `${rr.masked.nFrames} frames masked` : ''}{#if rr.masked.nFrames && method === 'fv' && fvMode !== 'finite'}<span class="err">{fvMode === 'hide' ? ' · free-vector hidden' : ' · free-vector flagged: masked frames fitted as 0'}</span>{/if}</span>
          {/if}
          <span class="num">{a ? `STA events ${a.nAccepted} of ${a.nEvents}` : ''}</span>
          <span class="extra">
            <button class="fold" class:on={focusRow === r.name} title="Show only this recording; press again to show all" onclick={() => (focusRow = focusRow === r.name ? '' : r.name)}>focus</button>
            {#if rr.variants.some((v) => v.analyzable)}<button class="fold" class:on={fitOpen === r.name} onclick={() => (fitOpen = fitOpen === r.name ? '' : r.name)}>clean + fit</button>{/if}
            {#if clippedIn(b)}<span class="err">clipped by the {yManual ? 'typed amplitude axis' : `axis set from ${scaleRow?.sliceId}`}</span>{/if}
            {#if !rr.variants.some((v) => v.analyzable)}<span class="err">{rr.variants[0]?.reason}</span>{/if}
          </span>
        {:else}
          <span class="busy">queued</span>
        {/if}
      </div>
      <div class="cell">
        {#if b}
          <div class="plotbox">
          {#key `${b.kernel.series.length}-${method}-${dark}-${plotHeight}-${yKey}-${unitPeak}-${zeroPre}`}
            <Plot axisColor="var(--text-h)" gridColor="var(--border)" xs={b.kernel.lag} seriesList={b.kernel.series} xRange={LAG_RANGE} {yRange} yAxisSize={60} padRight={12} regions={zeroBand}
              cursorPoints={false} zeroLine yZeroLine zeroLineColor="var(--text)" grid={false} xTickStep={1} yTickSpace={16} xLabel="lag (s)" yLabel={unitPeak ? 'peak = 1' : 'dF/F₀ per spike'} height={plotHeight} />
          {/key}
          </div>
          <table class="mini">
            <thead>
              <tr><th></th><th title={T50_HELP}>t50 (s)</th><th title="causal-lobe maximum, lag ≥ 0, of the curve as drawn">peak (dF/F₀)</th>{#if zeroPre}<th class="zcol" title={ZERO_HELP}>offset</th>{/if}<th title="exponential fit to the tail after the peak">τ decay (s)</th><th title="negative-lag energy ÷ causal energy">acausal</th></tr>
            </thead>
            <tbody>
              {#each tableRows(res) as t (t.key)}
                {@const m = mOf(t.v)}
                {@const kr = kernelRead(t.v)}
                <tr class:ghost={t.ghost}><td class="name"><span class="swatch" style:--c={t.color}></span>{t.label}</td><td>{fmt(kr.t50, 2)}</td><td>{fmt(kr.peak, 4)}</td>{#if zeroPre}<td class="zcol">{fmt(kr.off, 4)}</td>{/if}<td>{fmt(m.tauDecayS)}</td><td>{fmt(m.acausalRatio, 2)}</td></tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </div>
      <div class="cell">
        {#if b?.sta}
          <div class="plotbox">
          {#key `${b.sta.series.length}-${dark}-${plotHeight}-${yKey}-${unitPeak}-${zeroPre}`}
            <Plot axisColor="var(--text-h)" gridColor="var(--border)" xs={b.sta.lag} seriesList={b.sta.series} xRange={LAG_RANGE} {yRange} yAxisSize={60} padRight={12} regions={zeroBand}
              cursorPoints={false} zeroLine yZeroLine zeroLineColor="var(--text)" grid={false} xTickStep={1} yTickSpace={16} xLabel="lag (s)" yLabel={unitPeak ? 'peak = 1' : 'dF/F₀'} height={plotHeight} />
          {/key}
          </div>
          <table class="mini">
            <thead>
              <tr><th></th><th title={T50_HELP}>t50 (s)</th><th title="maximum over ±2 s, of the curve as drawn">peak (dF/F₀)</th>{#if zeroPre}<th class="zcol" title={ZERO_HELP}>offset</th>{/if}</tr>
            </thead>
            <tbody>
              {#each tableRows(res) as t (t.key)}
                {@const sr = staRead(t.v)}
                <tr class:ghost={t.ghost}><td class="name"><span class="swatch" style:--c={t.color}></span>{t.label}</td><td>{fmt(sr.t50, 2)}</td><td>{fmt(sr.peak, 4)}</td>{#if zeroPre}<td class="zcol">{fmt(sr.off, 4)}</td>{/if}</tr>
              {/each}
            </tbody>
          </table>
        {:else if b}
          <p class="note">no spike passed the STA's overlap rule in this window</p>
        {/if}
      </div>
      {#if fitOpen === r.name && res?.result}
        {#key `${r.name}-${r.roiIndex}-${windowName}-${lambda}-${pensubK}-${fvMode}`}
          <KernelFit sliceId={r.sliceId} variants={res.result.variants.filter((v) => v.analyzable)} selected={shownOf(res).map((v) => v.id)}
            recoverCentered={() => analyzeVariants(recs.get(r.name), { roiIndex: r.roiIndex, startS: res.window.startS, endS: res.window.endS, lambda: Number(lambda), pensubK: Number(pensubK), fvMode, centerTrace: true }).variants.filter((v) => v.analyzable)}
            initialMethod={method} colors={COLORS} shortNames={SHORT} {dark} onClose={() => (fitOpen = '')} />
        {/key}
      {/if}
      {/if}
    {/each}
  </div>
</div>

<style>
  .review { flex: 1; min-height: 0; overflow: auto; font-size: 14px; color: var(--text-h); display: flex; flex-direction: column; gap: 6px; }
  .bar { display: flex; flex-direction: column; gap: 6px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 8px; position: sticky; top: 0; z-index: 2; background: var(--bg); }
  .titlerow { display: flex; align-items: center; gap: 10px; }
  .settings { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
  .bar label { display: flex; align-items: center; gap: 5px; font-size: 12.5px; }
  .bar select, .bar input[type='number'] { font: inherit; color: var(--text-h); background: var(--bg); border: 1px solid var(--border); border-radius: 4px; }
  .bar input[type='number'] { width: 70px; }
  .fold { font: 12.5px inherit; color: var(--text-h); background: transparent; border: 1px solid var(--border); border-radius: 4px; padding: 1px 8px; cursor: pointer; }
  .fold.on { background: var(--border); }
  h2 { margin: 0; font-size: 16px; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 18px; }
  .legend b { font-weight: 600; }
  .legend .full { color: var(--text); font-size: 11.5px; margin-left: 4px; }
  .legenditem { display: inline-flex; align-items: center; gap: 5px; }
  .only { font: 11px inherit; color: var(--text-h); background: transparent; border: 1px solid var(--border); border-radius: 3px; padding: 0 5px; cursor: pointer; }
  .focusnote { font-weight: 600; font-size: 12.5px; }
  .check { display: flex; align-items: center; gap: 5px; font-size: 12.5px; }
  .swatch { display: inline-block; flex: none; width: 18px; height: 0; border-top: 3px solid var(--c); vertical-align: middle; }
  .busy { font-style: italic; font-size: 12.5px; }
  .where { font: 11px var(--mono); color: var(--text); }
  .study { font-size: 13px; display: inline-flex; gap: 6px; align-items: center; }
  .empty { margin: 12px 0; }
  .note { font-size: 12.5px; margin: 2px 0; }
  .err { color: #b00020; margin: 0; }
  @media (prefers-color-scheme: dark) { .err { color: #ff8a8a; } }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; }
  .colhead { font-weight: 600; font-size: 13px; border-bottom: 1px solid var(--border); padding-bottom: 2px; }
  /* Fixed slots: recording, ROI, verdict, window, spikes, masked, STA events, then notes.
     The verdict is the third slot on every row, so verdicts line up down the page. */
  .rowhead { grid-column: 1 / -1; display: grid; grid-template-columns: 115px 165px 150px 150px 110px 150px 170px 1fr; align-items: baseline; column-gap: 12px; margin-top: 10px; padding-top: 6px; border-top: 2px solid var(--border); font-size: 13px; }
  .rowhead > .err, .rowhead > .busy { grid-column: 3 / -1; }
  /* No slot may run into the next (Tony, 2026-12-07: "lots of collisions even at full screen"):
     each clips with an ellipsis, and the full text is in its tooltip. */
  .rowhead > span:not(.extra) { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Superimposed regions carry three names and three counts per slot: wider slots. */
  .rowhead:has(.rname) { grid-template-columns: 115px 165px 150px 245px 165px 210px 170px 1fr; }
  .rowhead .extra { display: flex; flex-wrap: wrap; gap: 4px 12px; }
  .rowhead select { font: inherit; color: var(--text-h); background: var(--bg); border: 1px solid var(--border); border-radius: 4px; }
  /* Verdicts should pop (Tony, 2026-11-20): red and bold. */
  .verdict { color: #c8102e; font-weight: 700; font-size: 14px; }
  .saved, .savednote { font-size: 12px; display: inline-flex; align-items: center; gap: 6px; }
  .rname { color: var(--c); font-weight: 600; margin: 0 4px; }
  /* The vertical-offset flag: never silent (Tony, 2026-12-07). */
  .zflag { margin-left: 10px; padding: 0 6px; border: 1.5px solid #c8102e; border-radius: 4px; color: #c8102e; font-size: 11.5px; font-weight: 700; cursor: help; }
  .mini .zcol { color: #c8102e; }
  @media (prefers-color-scheme: dark) { .zflag { border-color: #ff6b6b; color: #ff6b6b; } .mini .zcol { color: #ff6b6b; } }
  .rname:first-child { margin-left: 0; }
  @media (prefers-color-scheme: dark) { .verdict { color: #ff6b6b; } }
  /* Each plot's numbers sit beside it, not under it (Tony, 2026-11-20): stacked, the tables
     made every row about twice the plot's height. Below 1300 px two columns of plot + table
     get too narrow, so the table drops back under its plot. */
  .cell { min-width: 0; display: flex; align-items: flex-start; gap: 10px; }
  .plotbox { flex: 1 1 auto; min-width: 0; }
  .cell .mini { flex: none; margin-top: 4px; }
  @media (max-width: 1300px) { .cell { flex-direction: column; align-items: stretch; } }
  .mini { border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
  .mini th { font-weight: 600; font-size: 11px; text-align: right; padding: 0 0 2px 12px; border-bottom: 1px solid var(--border); white-space: nowrap; cursor: help; }
  .mini td { text-align: right; padding: 1px 0 1px 12px; line-height: 1.25; white-space: nowrap; }
  /* One width for both tables, so the kernel plot and the STA plot are the same width. */
  .cell .mini { width: 350px; }
  .cell .mini th:first-child { width: 100%; }
  .mini tr.ghost { opacity: 0.55; }
  .mini td.name { text-align: left; padding-left: 0; }
  .mini td.name .swatch { margin-right: 6px; }
  .mini tbody tr + tr td { border-top: 1px solid color-mix(in srgb, var(--border) 50%, transparent); }
</style>
