// Checks for the lab-only modules (ADR-0053). Pure JS, no test framework, same style as
// core.test.mjs. Run with:  npm run test:lab
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { barF, minBarF, dFoverF0, prctFilt, f0Samples, buildVariants, bridgeGapsForF0 } from './extraction.js';
import { parseLabRecording, encodeArray, roiColumn, LAB_FORMAT } from './recording.js';
import { simulateRaw, simulatedLabRecording, producerBridge } from './simulate.js';
import { analyzeVariants, analysisWindows, windowIndices, producerSpans, GAP_GUARD_S } from './compare.js';
import { recoverRegion } from '../core/region-recovery.js';
import { nextPow2, finiteSupportMasked, deconvolveCircular, extractSymmetric } from '../core/deconvolve.js';
import { gridFromTimeColumn } from '../core/timebase.js';
import { verdictLine, parseVerdicts, currentVerdict, verdictKey, isStale, VERDICT_HEADER } from './verdicts.js';
import { riseCrossingLag, indexAtLag } from './timing.js';
import { studyOf, regionNamesFromTail, STUDIES, keyedRecording, apsInKeys } from './studies.js';
import { anchorOffset, fitKernel, responseFractionAt } from './kernelfit.js';

let passed = 0;
let failed = 0;
function ok(cond, name, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`);
  }
}
async function refuses(fn, pattern, name) {
  try {
    await fn();
    ok(false, name, 'accepted');
  } catch (e) {
    ok(pattern.test(String(e.message)), name, String(e.message));
  }
}

const here = path.dirname(fileURLToPath(import.meta.url));
const V = JSON.parse(readFileSync(path.join(here, 'fixtures/f0-parity.json'), 'utf8'));

// ---- F0 parity with the validated Python port ---------------------------------------
{
  const { half, n4 } = f0Samples(V.dt);
  ok(half === V.half && n4 === V.n4, `seconds to samples at dt ${V.dt}: half ${half}, n4 ${n4}`);
  const raw = Float32Array.from(V.raw);
  const b = barF(raw, half);
  let bad = 0;
  for (let i = 0; i < b.length; i++) if (b[i] !== Math.fround(V.barF[i])) bad++;
  ok(bad === 0, `barF equals the reference on all ${b.length} samples, bit for bit`, `${bad} differ`);
  const m = minBarF(b, n4);
  bad = 0;
  for (let i = 0; i < m.length; i++) if (m[i] !== Math.fround(V.f0[i])) bad++;
  ok(bad === 0, 'F0 (running minimum with slope fill) equals the reference, bit for bit', `${bad} differ`);
  let sloped = 0;
  for (let i = 1; i < m.length; i++) if (m[i] !== m[i - 1]) sloped++;
  ok(sloped > 100, `the reference exercises the slope-fill branch (${sloped} changing samples)`);
  const d = dFoverF0(raw, m);
  bad = 0;
  for (let i = 0; i < d.length; i++) if (d[i] !== Math.fround(V.dff[i])) bad++;
  ok(bad === 0, 'dF/F0 equals the reference, bit for bit', `${bad} differ`);

  for (const c of V.prct) {
    const base = prctFilt(Float64Array.from(V.dff), c.p, c.window, c.shift);
    let worst = 0;
    for (let i = 0; i < base.length; i++) worst = Math.max(worst, Math.abs(base[i] - c.baseline[i]));
    ok(worst < 1e-12, `percentile baseline p=${c.p} window=${c.window} shift=${c.shift} matches the reference`, `worst ${worst}`);
  }
}

// ---- hand-checkable cases -------------------------------------------------------------
{
  const flat = new Float32Array(500).fill(7);
  const f0 = minBarF(barF(flat, 5), 200);
  ok(f0.every((v) => v === 7), 'a constant trace has F0 equal to the constant');
  ok(dFoverF0(flat, f0).every((v) => v === 0), 'and dF/F0 of zero');
  const base = prctFilt(new Float64Array(300).fill(2.5), 10, 50, 1);
  ok(base.every((v) => v === 2.5), 'the percentile baseline of a constant is the constant');
}

// ---- the file: round trip and refusals --------------------------------------------------
const file = await simulatedLabRecording();
{
  const rec = await parseLabRecording(JSON.stringify(file));
  const sim = simulateRaw();
  ok(rec.nFrames === sim.n && rec.nRoi === 4 && rec.targetIndex === 0, 'simulated file reads back with its shape and target');
  const col = roiColumn(rec.traces.raw_soma, rec.nFrames, 2);
  let same = true;
  for (let i = 0; i < sim.n; i++) if (col[i] !== sim.soma[2 * sim.n + i]) same = false;
  ok(same, 'ROI 3 raw soma reads back bit for bit (column-major)');
  ok(rec.spikeTimes.length === sim.spikes.length && rec.spikeTimes[5] === sim.spikes[5], 'spike times read back exactly');
  ok(rec.regions.length === 3 && rec.truth && rec.warnings.some((w) => /SIMULATED/.test(w)), 'regions, planted kernel and the simulated warning are carried');
  ok(rec.warnings.some((w) => /not reviewed/.test(w)), 'unreviewed spikes are warned about');

  const clone = () => JSON.parse(JSON.stringify(file));
  await refuses(() => { const j = clone(); j.version = 1; return parseLabRecording(j); }, /version/, 'refuses version 1 (raw plus exclusions, cleaned by the reader)');
  await refuses(() => { const j = clone(); j.version = 2; return parseLabRecording(j); }, /version/, 'refuses version 2 (blanks shipped bridged)');
  await refuses(() => { const j = clone(); delete j.provenance.export_run; return parseLabRecording(j); }, /export_run/, 'refuses a file that does not name its export run');
  await refuses(() => { const j = clone(); j.format = 'x'; return parseLabRecording(j); }, /not a lab recording/, 'refuses another format');
  await refuses(async () => {
    const j = clone();
    const t = new Float32Array(sim.soma);
    t[1234] += 1;
    j.traces.raw_soma.b64 = (await encodeArray(t)).b64;
    return parseLabRecording(j);
  }, /sha256/, 'refuses a trace with one value altered');
  await refuses(() => { const j = clone(); j.traces.raw_soma.shape = [sim.n, 3]; return parseLabRecording(j); }, /bytes|shape/, 'refuses a shape that disagrees with the bytes');
  await refuses(() => { const j = clone(); j.traces.raw_soma.order = 'row-major'; return parseLabRecording(j); }, /column-major/, 'refuses row-major traces');
  await refuses(() => { const j = clone(); j.spikes.clock = 'patchmaster'; return parseLabRecording(j); }, /imaging/, 'refuses spikes that are not on the imaging clock');
  await refuses(() => { const j = clone(); j.spikes.n += 1; return parseLabRecording(j); }, /spikes\.n/, 'refuses a spike count that disagrees with the array');
  await refuses(() => { const j = clone(); j.target_roi = 9; return parseLabRecording(j); }, /target_roi/, 'refuses a target outside the ROI list');
  await refuses(() => { const j = clone(); j.regions[1].start_s = 500; return parseLabRecording(j); }, /overlap/, 'refuses overlapping regions');
  await refuses(() => { const j = clone(); j.dt_nominal_s = 0.2; return parseLabRecording(j); }, /dt_nominal_s/, 'refuses a declared dt that the time column contradicts');
  ok(file.format === LAB_FORMAT, 'format name is stable');

  // regimes (optional): the producer's windows, each inside a period, never named as one.
  ok(JSON.stringify(rec.regimes) === '{}', 'a file without regimes reads with regimes {}');
  const withRegimes = () => {
    const j = clone();
    const p = j.regions[1];
    j.regimes = { pairs20: [{ name: 'treat1 pairs20', period: p.name, start_s: p.start_s + 1, end_s: p.end_s, first_frame: 1, last_frame: 2, meets_floor: true, too_short: false, flag: '' }] };
    return j;
  };
  const rr = await parseLabRecording(withRegimes());
  ok(rr.regimes.pairs20?.[0]?.name === 'treat1 pairs20' && rr.regimes.pairs20[0].period === file.regions[1].name && rr.regimes.pairs20[0].meetsFloor === true, 'regimes are read with name, period and floor');
  ok(rr.regions.length === rec.regions.length, 'regimes leave the periods as they are');
  await refuses(() => { const j = withRegimes(); j.regimes.pairs20[0].name = j.regions[0].name; return parseLabRecording(j); }, /period's name/, 'refuses a window named as a period (verdicts are keyed by name)');
  await refuses(() => { const j = withRegimes(); j.regimes.pairs20[0].period = 'nowhere'; return parseLabRecording(j); }, /not one of the file's regions/, 'refuses a window in no period');
  await refuses(() => { const j = withRegimes(); j.regimes.pairs20[0].end_s = j.regions[1].end_s + 5; return parseLabRecording(j); }, /not inside its period/, 'refuses a window outside its period');
  await refuses(() => { const j = withRegimes(); j.regimes.pairs20.push({ ...j.regimes.pairs20[0] }); return parseLabRecording(j); }, /twice/, 'refuses one window name twice in a regime');
}

// ---- the comparison, on the planted kernel -------------------------------------------------
{
  const rec = await parseLabRecording(file);
  const wins = analysisWindows(rec);
  ok(wins.length === 4 && wins[0].name === 'whole recording', 'windows: whole recording plus the three regions');
  const { i0, i1 } = windowIndices(rec.time, 600, 1200);
  ok(rec.time[i0] === 600 && rec.time[i1 - 1] === 1200, 'window indices bracket the region inclusively');

  const w = wins[1];
  const a = analyzeVariants(rec, { roiIndex: 0, startS: w.startS, endS: w.endS });
  const ids = a.variants.map((v) => v.id).join(' ');
  ok(ids === 'frozen dff frozen-pensub dff-pensub dff-prct', `five variants in order (${ids})`);
  const by = Object.fromEntries(a.variants.map((v) => [v.id, v]));
  for (const v of a.variants) {
    ok(v.analyzable && Math.abs(v.truth.shaped.dPeakLagS) <= 0.2, `${v.id}: shaped kernel peaks within 0.2 s of the planted peak`, `${v.truth?.shaped.dPeakLagS}`);
  }
  // The soma signal carries neuropil, so its F0 is too high and the kernel comes out small;
  // subtracting the penumbra brings the amplitude back toward the planted value.
  const rSoma = by.frozen.truth.shaped.ampRatio;
  const rSub = by['frozen-pensub'].truth.shaped.ampRatio;
  ok(rSoma < 0.85 && Math.abs(rSub - 1) < Math.abs(rSoma - 1), `neuropil dilutes the amplitude (${rSoma.toFixed(2)}); penumbra subtraction restores it (${rSub.toFixed(2)})`);
  // The percentile filter removes slow signal by construction; the kernel's tail goes with it.
  ok(by['dff-prct'].truth.shaped.shapeRms > by.dff.truth.shaped.shapeRms, 'the percentile-filtered variant is further from the planted shape than plain dF/F0');

  const other = analyzeVariants(rec, { roiIndex: 1, startS: w.startS, endS: w.endS });
  ok(other.variants[0].shaped.peakAmp < 0.3 * by.frozen.shaped.peakAmp, 'an uncoupled ROI gives a far smaller kernel than the target');

  // Trace centering is one constant on the y-axis, and off unless asked for.
  const centered = analyzeVariants(rec, { roiIndex: 0, startS: w.startS, endS: w.endS, centerTrace: true });
  ok(a.variants.every((v) => v.centeredBy === 0), 'centering is off by default');
  ok(centered.spikeTimes.length === a.spikeTimes.length && centered.spikeTimes.every((t, i) => t === a.spikeTimes[i]) && centered.times === undefined === (a.times === undefined), 'centering moves no spike');
  ok(centered.variants.every((v, c) => {
    let m = 0, n = 0, same = true;
    v.samples.forEach((x, i) => {
      if (!Number.isFinite(x)) return;
      m += x;
      n++;
      if (Math.abs(x + v.centeredBy - a.variants[c].samples[i]) > 1e-9) same = false;
    });
    return same && Math.abs(m / n) < 1e-9;
  }), 'each centered trace is the original minus one constant, with mean zero');

  const bv = buildVariants({ soma: roiColumn(rec.traces.raw_soma, rec.nFrames, 0), pen: null, dt: rec.dt, i0: 0, i1: 100 });
  ok(bv.map((v) => v.id).join(' ') === 'frozen dff dff-prct', 'without a penumbra trace the penumbra variants are absent');
}

// ---- contract v3: blanks are gaps, the page reads the manifest (Tony, 2026-12-06) ----------
{
  // The modelled producer bridge (a8d8: for F0 only; the page never calls it).
  const x = Float64Array.from([0, 1, 2, 99, 99, 99, 6, 7, 8, 9]);
  const b = producerBridge(x, [{ first: 3, last: 5 }]);
  ok(b[3] === 3 && b[4] === 4 && b[5] === 5 && x[3] === 99, 'producer bridge: an interior run becomes a straight line; input untouched');
  const e = producerBridge(x, [{ first: 0, last: 1 }, { first: 9, last: 9 }]);
  ok(e[0] === 2 && e[1] === 2 && e[9] === 8, 'producer bridge: a run at either end is held at its one good neighbour');
  const g = bridgeGapsForF0(Float64Array.from([NaN, NaN, 2, 3, NaN, NaN, NaN, 7, NaN]));
  ok(g[0] === 2 && g[1] === 2 && g[4] === 4 && g[6] === 6 && g[8] === 7, "the page's F0 bridge over NaN is the producer's bridge");

  const sim = simulateRaw();
  const clone = () => JSON.parse(JSON.stringify(file));
  const span = (method, o) => ({ method, reason: 'r', rule: '', called_by: 'test', rois: 'ALL', ...o });
  // Frames are 1-based: time[i] = (i-1)*0.1 s in the simulation, so 700 s is frame 7001.
  const at = (s) => Math.round(s * 10) + 1;
  // A version-3 file with the given `blank` entries applied: NaN in raw_soma and raw_pen.
  const withBlanks = async (entries, soma = sim.soma, extra = []) => {
    const j = clone();
    const s = new Float32Array(soma);
    const p = new Float32Array(sim.pen);
    for (const en of entries) {
      const cols = en.rois === 'ALL' ? [0, 1, 2, 3] : en.rois.map((l) => Number(l.slice(3)) - 1);
      for (const c of cols) for (let f = en.first_frame - 1; f <= en.last_frame - 1; f++) { s[c * sim.n + f] = NaN; p[c * sim.n + f] = NaN; }
    }
    j.traces.raw_soma = { ...(await encodeArray(s, [sim.n, 4])), order: 'column-major' };
    j.traces.raw_pen = { ...(await encodeArray(p, [sim.n, 4])), order: 'column-major' };
    j.cleaning = [...entries, ...extra];
    return j;
  };
  const blankA = span('blank', { start_s: 700, end_s: 720, first_frame: at(700), last_frame: at(720) });
  const blankB = span('blank', { start_s: 900, end_s: 910, first_frame: at(900), last_frame: at(910), rois: ['roi2'] });
  const onset = span('onset-only', { start_s: 1000, end_s: 1004, first_frame: at(1000), last_frame: at(1004) });
  const dropped = { method: 'roi-dropped', rois: ['roi7'], reason: 'duplicate pick', rule: '', called_by: 'test', start_s: null, end_s: null, first_frame: null, last_frame: null };
  const scopedFile = await withBlanks([blankA, blankB], sim.soma, [onset, dropped]);
  const rs = await parseLabRecording(scopedFile);
  ok(rs.blanked.length === 2 && rs.blanked[0].rois === null && rs.blanked[1].rois.has(1) && rs.blanked[0].firstFrame === 7000, 'cleaning: ALL is null, ["roi2"] is column 1, frames read 0-based');
  ok(rs.onsetOnly.length === 1 && rs.dropped.length === 1 && rs.dropped[0].labels[0] === 'roi7', 'onset-only and roi-dropped entries are carried');
  ok(producerSpans(rs, 0).length === 2 && producerSpans(rs, 1).length === 3, 'a blank naming roi2 applies to roi2 and not to roi1');
  const a0 = analyzeVariants(rs, { roiIndex: 0, startS: 600, endS: 1200 });
  const a1 = analyzeVariants(rs, { roiIndex: 1, startS: 600, endS: 1200 });
  ok(a0.masked.nFrames === 201 + 41 && a1.masked.nFrames === 201 + 101 + 41, `blank and onset-only frames are left out by exact frame (${a0.masked.nFrames}, ${a1.masked.nFrames})`);
  let inWin = 0;
  for (const t of sim.spikes) if (t >= 600 && t <= 1200) inWin++;
  ok(a0.spikeTimes.length === inWin, `every spike in the window is kept, masked or not (${a0.spikeTimes.length} of ${inWin})`);
  ok(a0.variants.every((v) => [...v.samples].every((s, i) => Number.isFinite(s) === Boolean(a0.variants[0].samples[i] === a0.variants[0].samples[i]))), 'every variant is NaN on the same frames');

  // Loose-patch gaps: widened by the kernel's reach on each side.
  const gapped = clone();
  gapped.spikes.gaps = [{ start_s: 800, end_s: 810 }];
  const ag = analyzeVariants(await parseLabRecording(gapped), { roiIndex: 0, startS: 600, endS: 1200 });
  ok(ag.masked.nFrames === Math.round((10 + 2 * GAP_GUARD_S) / 0.1) + 1, `a loose-patch gap is masked with ${GAP_GUARD_S} s on each side (${ag.masked.nFrames} frames)`);

  const v3 = (o) => async () => parseLabRecording(await withBlanks([blankA], sim.soma, o));
  await refuses(async () => { const j = await withBlanks([blankA]); j.exclusions = []; return parseLabRecording(j); }, /version-1 field/, 'refuses a file carrying exclusions');
  await refuses(() => { const j = clone(); delete j.cleaning; return parseLabRecording(j); }, /cleaning missing/, 'refuses a file with no cleaning manifest');
  await refuses(async () => { const j = await withBlanks([blankA]); j.cleaning.push(span('linear-bridge', { start_s: 1, end_s: 2, first_frame: 11, last_frame: 21 })); return parseLabRecording(j); }, /version-2 method/, 'refuses a linear-bridge entry');
  await refuses(v3([span('onset-only', { start_s: 700, end_s: 720, first_frame: at(700), last_frame: at(720), rois: ['roi9'] })]), /does not have/, 'refuses a span naming a ROI the file does not have');
  await refuses(v3([span('onset-only', { start_s: 700, end_s: 720, first_frame: 5001, last_frame: 5201 })]), /not inside/, 'refuses frames that disagree with the seconds');
  await refuses(v3([{ method: 'roi-dropped', rois: ['roi1'], reason: 'x' }]), /dropped but is in the file/, 'refuses a dropped ROI that is still in the file');
  await refuses(v3([span('nan-fill', { start_s: 1, end_s: 2, first_frame: 11, last_frame: 21 })]), /method/, 'refuses an unknown cleaning method');
  await refuses(async () => { const j = await withBlanks([blankA]); j.cleaning = []; return parseLabRecording(j); }, /outside every blank/, 'refuses NaN that no blank accounts for');
  await refuses(async () => { const j = await withBlanks([]); j.cleaning = [blankA]; return parseLabRecording(j); }, /inside a blank but is not NaN/, 'refuses a blank whose frames are not NaN');
  await refuses(async () => { const j = await withBlanks([blankA]); j.rois[1].label = 'roi1'; return parseLabRecording(j); }, /appears twice/, 'refuses duplicate ROI labels');

  // F0 over a gap is F0 over the producer's bridge (a8d8), whatever the gap hid.
  const dipped = new Float32Array(sim.soma);
  for (let i = 7000; i <= 7200; i++) dipped[i] *= 0.3; // roi1, 700-720 s
  const bridgedRef = new Float32Array(sim.soma);
  bridgedRef.set(producerBridge(Float64Array.from(sim.soma.subarray(0, sim.n)), [{ first: 7000, last: 7200 }]), 0);
  const o = { roiIndex: 0, startS: 600, endS: 1200 };
  const fA = analyzeVariants(await parseLabRecording(await withBlanks([blankA], dipped)), o).variants.find((v) => v.id === 'dff').f0;
  const refFile = clone();
  refFile.traces.raw_soma = { ...(await encodeArray(bridgedRef, [sim.n, 4])), order: 'column-major' };
  const fB = analyzeVariants(await parseLabRecording(refFile), o).variants.find((v) => v.id === 'dff').f0;
  let worst = 0;
  for (let i = 0; i < fA.length; i++) worst = Math.max(worst, Math.abs(fA[i] - fB[i]) / fB[i]);
  ok(worst < 1e-6, `F0 over a blank equals F0 over the producer's bridge, whatever the blank hid (${worst.toExponential(1)})`);
}

// ---- masked recovery: an action potential in or beside a blank (Tony, 2026-12-06) ----------
{
  // A blank laid over a cluster of action potentials, with a large artifact underneath it.
  // Masked recovery keeps every spike and leaves the blanked frames out; it should land close
  // to the recovery from the same data with no blank at all, and closer than the version-2
  // handling (spikes in the blank dropped, the blank filled with 0).
  const sim = simulateRaw();
  const W = { a: 0, b: 600 };
  const s0 = [...sim.spikes].find((t) => t > 150 && t < 500);
  const bS = Math.round((s0 - 1) * 10) / 10;
  const bE = Math.round((s0 + 4) * 10) / 10;
  const f1 = Math.round(bS * 10) + 1;
  const f2 = Math.round(bE * 10) + 1;
  const soma = new Float32Array(sim.soma);
  const pen = new Float32Array(sim.pen);
  for (let f = f1 - 1; f <= f2 - 1; f++) for (let c = 0; c < 4; c++) { soma[c * sim.n + f] = NaN; pen[c * sim.n + f] = NaN; }
  const j = JSON.parse(JSON.stringify(file));
  j.traces.raw_soma = { ...(await encodeArray(soma, [sim.n, 4])), order: 'column-major' };
  j.traces.raw_pen = { ...(await encodeArray(pen, [sim.n, 4])), order: 'column-major' };
  j.cleaning = [{ method: 'blank', rois: 'ALL', start_s: bS, end_s: bE, first_frame: f1, last_frame: f2, reason: 'test', rule: '', called_by: 'test' }];
  const blankRec = await parseLabRecording(j);
  const cleanRec = await parseLabRecording(file);
  const opt = { roiIndex: 0, startS: W.a, endS: W.b };
  const mA = analyzeVariants(blankRec, opt);
  const cA = analyzeVariants(cleanRec, opt);
  ok(mA.masked.nSpikes >= 1, `the blank covers ${mA.masked.nSpikes} action potential(s), all kept`);

  const rel = (k, ref) => {
    let e = 0, t = 0;
    for (let i = 0; i < ref.samples.length; i++) { e += (k.samples[i] - ref.samples[i]) ** 2; t += ref.samples[i] ** 2; }
    return Math.sqrt(e / t);
  };
  const vm = mA.variants.find((v) => v.id === 'dff');
  const vc = cA.variants.find((v) => v.id === 'dff');

  // The version-2 handling, rebuilt from the same view: spikes in the blank dropped, no mask.
  const keep = [...mA.spikeTimes].filter((t) => t < bS || t > bE);
  const grid = gridFromTimeColumn(mA.times);
  grid.dt = blankRec.dt;
  grid.sampleRate = 1 / blankRec.dt;
  const old = recoverRegion({ name: 'v2', grid, spikeTimes: Float64Array.from(keep), rois: [{ samples: vm.samples }] }, { col: 0, stability: false });
  const fvOld = rel(old.fv.kernel, vc.fv.kernel);
  const pmMasked = rel(vm.pm.kernel, vc.pm.kernel);
  const pmOld = rel(old.pm.kernel, vc.pm.kernel);
  const shMasked = rel(vm.shaped.kernel, vc.shaped.kernel);
  ok(pmMasked < pmOld, `parametric: masked is closer to the no-blank kernel than the v2 handling (${pmMasked.toFixed(3)} vs ${pmOld.toFixed(3)})`);
  ok(shMasked < 0.1, `shaped: masked stays within 10% of the no-blank kernel (${shMasked.toFixed(3)})`);

  // The free-vector under a mask: three modes, all kept for now (Tony, 2026-12-06).
  ok(vc.fv.mode === 'unmasked' && !vc.fv.hidden && !vc.fv.flagged, 'free-vector with nothing masked is the closed form, whatever the mode');
  // finite (the default): a different estimator from the full-latent free-vector, so its
  // reference is the same finite-support fit on the data with no blank.
  ok(vm.fv.mode === 'finite' && vm.fv.kernel.samples.every(Number.isFinite), 'free-vector, finite support: the default under a mask, every tap finite');
  const ws = vm.fv.kernel.zeroIndex;
  const n = cA.times.length;
  const N = nextPow2(n);
  const pad = (a) => { const o = new Float64Array(N); for (let k = 0; k < a.length; k++) o[k] = Number.isFinite(a[k]) ? a[k] : 0; return o; };
  const finiteClean = finiteSupportMasked(pad(vc.samples), pad(cA.spikeCounts), ws, new Float64Array(N).fill(1))(0.002);
  const fvFinite = rel(vm.fv.kernel, { samples: finiteClean });
  ok(fvFinite < fvOld, `free-vector, finite support: masked is closer to the no-blank finite-support kernel (${fvFinite.toFixed(3)}) than the v2 handling is to the no-blank free-vector (${fvOld.toFixed(3)})`);
  ok(Number.isNaN(vm.fv.r2Full), 'free-vector, finite support: no full latent, so no full-latent R²');
  // hide: nothing drawn, nothing reported.
  const hA = analyzeVariants(blankRec, { ...opt, fvMode: 'hide' }).variants.find((v) => v.id === 'dff');
  ok(hA.fv.hidden && hA.fv.kernel.samples.every(Number.isNaN) && Number.isNaN(hA.fv.peakLagS) && Number.isNaN(hA.fv.r2),
    'free-vector, hide it: every tap and every number is NaN');
  ok(hA.truth === null || hA.truth.fv === null, 'free-vector, hide it: no comparison with the truth');
  ok(Math.abs(hA.pm.peakLagS - vm.pm.peakLagS) < 1e-12, 'free-vector, hide it: the other methods are untouched');
  // fft-flagged: the old closed form on the zero-filled trace, and says so.
  const fA = analyzeVariants(blankRec, { ...opt, fvMode: 'fft-flagged' }).variants.find((v) => v.id === 'dff');
  const fftRef = extractSymmetric(deconvolveCircular(pad(vm.samples), pad(mA.spikeCounts), 0.002), ws, blankRec.dt);
  ok(fA.fv.flagged && rel(fA.fv.kernel, fftRef) < 1e-12, 'free-vector, keep it flagged: the closed form on the zero-filled trace, marked flagged');
  let threw = false;
  try { analyzeVariants(blankRec, { ...opt, fvMode: 'full-latent' }); } catch { threw = true; }
  ok(threw, 'an unknown free-vector mode is refused');
}

// ---- the review log ---------------------------------------------------------------------
{
  const base = { time_utc: '2026-11-16T12:00:00.000Z', slice_id: 'S1', roi: 'roi1', window: 'baseline', start_s: 0, end_s: 600, spike_cell: 'c1', spike_revision: 2, spike_sha256: 'aa', verdict: 'accept', note: 'clean\trise\nok' };
  const l1 = verdictLine(base);
  ok(l1.split('\t').length === 11 && !/[\r\n]/.test(l1), 'a note with a tab and a newline still makes one 11-field line');
  const l2 = verdictLine({ ...base, time_utc: '2026-11-16T13:00:00.000Z', verdict: 'reject', note: '' });
  const l3 = verdictLine({ ...base, roi: 'roi2', verdict: 'unsure' });
  const rows = parseVerdicts([VERDICT_HEADER, l1, l3, l2].join('\n') + '\n');
  ok(rows.length === 3 && rows[0].note === 'clean rise ok', 'the log parses back, note flattened to one line');
  ok(currentVerdict(rows, verdictKey(base)).verdict === 'reject', 'the last line for a kernel is the verdict in force');
  ok(currentVerdict(rows, verdictKey({ ...base, roi: 'roi2' })).verdict === 'unsure', 'another ROI keeps its own verdict');
  ok(currentVerdict(rows, verdictKey({ ...base, window: 'whole recording' })) === null, 'another window has none');
  ok(!isStale(rows[2], { cell: 'c1', revision: 2, sha256: 'aa' }), 'same spike file: not stale');
  ok(isStale(rows[2], { cell: 'c1', revision: 3, sha256: 'bb' }), 'a new spike revision makes the verdict stale');
  ok(isStale({ ...rows[2], spike_sha256: '' }, { cell: 'c1', revision: 3 }), 'without hashes, cell and revision decide');
  ok(parseVerdicts('').length === 0, 'an empty log is no verdicts');
  await refuses(() => verdictLine({ ...base, verdict: 'maybe' }), /verdict must be/, 'refuses a verdict outside accept, reject, unsure');
  await refuses(() => verdictLine({ ...base, slice_id: '' }), /slice_id/, 'refuses a verdict with no slice');
  await refuses(() => parseVerdicts('a\tb\n' + l1 + '\n'), /header/, 'refuses a log with another header');
}

// ---- t50 rise ---------------------------------------------------------------------------
{
  const times = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4];
  const ys = [0, 0, 0, 0, 0.2, 0.6, 1.0, 0.8];
  const t = riseCrossingLag(ys, times, 6);
  ok(Math.abs(t - 0.175) < 1e-12, `the half-height crossing is interpolated between samples (${t})`);
  ok(Math.abs(riseCrossingLag(ys, times, 6, 0.1) - 0.05) < 1e-12, 'another fraction crosses where it should');
  // A wiggle above half far before the rise must not be taken for it: walk back from the peak.
  const wig = [0.9, 0, 0, 0, 0.2, 0.6, 1.0, 0.8];
  ok(Math.abs(riseCrossingLag(wig, times, 6) - 0.175) < 1e-12, 'an earlier excursion above half is not the rise');
  // A rise that crosses half before the spike gives a negative lag.
  const early = [0, 0.2, 0.8, 1.0, 0.7, 0.4, 0.2, 0.1];
  ok(Math.abs(riseCrossingLag(early, times, 3) - (-0.15)) < 1e-12, 'a crossing before the spike is a negative lag');
  ok(Number.isNaN(riseCrossingLag([0.6, 0.8, 1.0], [0, 0.1, 0.2], 2)), 'never below half inside the window: no answer');
  ok(Number.isNaN(riseCrossingLag([0, -0.5, -1], [0, 0.1, 0.2], 2)), 'a peak at or below zero: no answer');
  ok(Number.isNaN(riseCrossingLag([0, NaN, 0.8, 1.0], [0, 0.1, 0.2, 0.3], 3)), 'a missing sample before the crossing: no answer');
  ok(indexAtLag(times, 0.21) === 5 && indexAtLag(times, NaN) === -1, 'indexAtLag finds the nearest sample');
}

console.log('kernel clean and fit');
{
  const dt = 0.1;
  const lags = Array.from({ length: 101 }, (_, i) => (i - 50) * dt);
  const planted = (a, tau, ton, t0, level) => {
    let p = 0;
    return lags.map((l) => {
      if (l < t0 - 1e-9) return level;
      const k = Math.round((l - t0) / dt);
      const c = Math.exp(-(k * dt) / tau);
      p = ton > 0 ? c + (p - c) * Math.exp(-dt / ton) : c;
      return level + a * p;
    });
  };
  const y = planted(0.01, 1.5, 0.2, -0.2, 0.003);
  const f = fitKernel(lags, y, { fitOffset: true });
  ok(Math.abs(f.a / 0.01 - 1) < 0.02 && Math.abs(f.tau / 1.5 - 1) < 0.02 && Math.abs(f.ton - 0.2) < 0.02, 'a free offset recovers a, tau and ton', JSON.stringify([f.a, f.tau, f.ton]));
  ok(Math.abs(f.t0 + 0.2) < 1e-9 && Math.abs(f.offset - 0.003) < 1e-4, 'and the onset and the offset', JSON.stringify([f.t0, f.offset]));
  const an = anchorOffset(lags, lags.map((l) => (l < 0 ? 2 : 4)), [[-0.5, -0.3], [3.9, 4.1]]);
  ok(an.n === 6 && Math.abs(an.offset - 3) < 1e-12, 'the anchor offset is the mean of the anchor samples');
  const slow = planted(0.01, 3, 0, 0, 0);
  const z = anchorOffset(lags, slow, [[-0.5, -0.3], [3.9, 4.1]]).offset;
  const biased = fitKernel(lags, slow, { offset: z });
  ok(biased.tau < 2.55, 'a late anchor shortens a slow planted tau, as the page warns', String(biased.tau));
  ok(responseFractionAt(biased, 4, dt) > 0.05, 'the warning quantity is above its threshold there');
  const lim = fitKernel(lags, lags.map((l) => (l >= 0 ? 0.01 : 0)), { fitOffset: false });
  ok(lim.atBound.includes('tau'), 'a flat response is reported at the tau limit');
}

// ---- studies (studies.js): the study is the first treatment after baseline ----
{
  ok(studyOf(['baseline', 'senktide', 'high K+']) === 'senk', 'senktide second -> senk');
  ok(studyOf(['baseline', 'TTX', 'senktide']) === 'ttx', 'senktide on top of TTX is a TTX file');
  ok(studyOf(['baseline', 'TTX', 'wash', 'high K+']) === 'ttx', 'TTX second -> ttx');
  ok(studyOf(['baseline', 'APV+CNQX', 'gabazine', 'high K+']) === 'apv-cnqx-gz', 'APV+CNQX second -> apv-cnqx-gz');
  ok(studyOf(['baseline']) === 'other' && studyOf([]) === 'other', 'no treatment -> other');
  ok(STUDIES.map((x) => x.id).join() === 'senk,ttx,apv-cnqx-gz,other', 'picker order: senk, ttx, apv-cnqx-gz');
  const tail = String.raw`AAAA"],"regions":[{"name":"baseline","start_s":0,"end_s":1740},{"name":"high K+ \"x\"","start_s":1740}],"cleaning":[{"name":"not a region"}]}`;
  ok(JSON.stringify(regionNamesFromTail(tail)) === JSON.stringify(['baseline', 'high K+ "x"']), 'region names read from a file tail, escapes decoded', JSON.stringify(regionNamesFromTail(tail)));
  ok(regionNamesFromTail('"spikes":[1,2]') === null, 'no regions in the tail -> null');
  const R = (...n) => ({ regions: n.map((name, i) => ({ name, startS: i * 10, endS: i * 10 + 10 })) });
  const k1 = keyedRecording(R('baseline', 'TTX', 'wash', 'high K+'));
  ok(k1.keyed && k1.regions.map((r) => r.name).join() === 'baseline,TTX', 'TTX file: baseline and treat1 only');
  const k2 = keyedRecording(R('baseline', 'senktide', 'high K+'));
  ok(k2.keyed && k2.regions.map((r) => r.name).join() === 'baseline,senktide', 'senk file: baseline and treat1 only');
  const k3 = keyedRecording(R('baseline', 'APV+CNQX', 'gabazine', 'high K+'));
  ok(k3.keyed && k3.regions.map((r) => r.name).join() === 'baseline,APV+CNQX,gabazine', 'APV+CNQX file: baseline, treat1, treat2 = gabazine');
  const k4 = keyedRecording(R('baseline', 'APV+CNQX'));
  ok(k4.keyed && k4.regions.map((r) => r.name).join() === 'baseline,APV+CNQX', 'APV+CNQX file without gabazine: baseline and treat1');
  const k5 = keyedRecording(R('baseline', 'TTX', 'senktide', 'high K+'));
  ok(k5.keyed && k5.regions.map((r) => r.name).join() === 'baseline,TTX', 'senktide on top of TTX is not a treat2');
  const odd = R('baseline', 'wash');
  ok(keyedRecording(odd) === odd && !odd.keyed, 'a file in no study is unchanged and not keyed');
  ok(k1.timing === null && k1.periods.length === 2, 'no regimes: keyed on the periods, timing null');
  // With the producer's windows (pairs20, Tony 2026-12-18): the keyed periods' windows, in key order.
  const W = (name, period, s, e) => ({ name, period, startS: s, endS: e });
  const gz = {
    ...R('baseline', 'APV+CNQX', 'gabazine', 'high K+'),
    regimes: {
      pairs5: [W('baseline pairs5', 'baseline', 5, 10)],
      pairs20: [W('treat2 pairs20', 'gabazine', 22, 30), W('baseline pairs20', 'baseline', 0, 10), W('treat1 pairs20', 'APV+CNQX', 12, 20), W('x pairs20', 'high K+', 31, 40)],
    },
  };
  const kg = keyedRecording(gz);
  ok(kg.timing === 'pairs20' && kg.regions.map((r) => r.name).join() === 'baseline pairs20,treat1 pairs20,treat2 pairs20', 'pairs20 windows in key order; high K+ window left out', kg.regions.map((r) => r.name).join());
  ok(kg.regions[1].startS === 12 && kg.regions[1].period === 'APV+CNQX', 'a window keeps its own bounds and names its period');
  ok(kg.periods.map((r) => r.name).join() === 'baseline,APV+CNQX,gabazine', 'the keyed periods are kept beside the windows');
  ok(apsInKeys({ ...kg, spikeTimes: Float64Array.from([11, 13, 21]) }) === 1, 'APs counted in the windows, not the periods (11 and 21 fall in the solution delay)');
  const only5 = keyedRecording({ ...gz, regimes: { pairs5: gz.regimes.pairs5 } });
  ok(only5.timing === null && only5.regions.map((r) => r.name).join() === 'baseline,APV+CNQX,gabazine', 'a file with no pairs20 or 20min is on its periods, timing null');
  const di = keyedRecording({ ...gz, regimes: { '20min': [W('baseline 20min', 'baseline', 0, 10), W('treat1 20min', 'APV+CNQX', 12, 20)] } });
  ok(di.timing === '20min' && di.regions.map((r) => r.name).join() === 'baseline 20min,treat1 20min', 'DI+male: the 20min regime is its pairs20');
  const withSpikes = (rec, t) => ({ ...rec, spikeTimes: Float64Array.from(t) });
  ok(apsInKeys(withSpikes(k1, [5, 15, 25, 35])) === 2, 'APs counted in the keys only (baseline 5, TTX 15; wash and high K+ not)');
  ok(apsInKeys(withSpikes(k1, [25, 35])) === 0, 'APs only outside the keys -> 0');
  ok(apsInKeys({ ...k1, spikeTimes: null }) === 0, 'no spike file -> 0');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
