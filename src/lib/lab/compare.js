// LAB-ONLY (ADR-0053). Recover a kernel from every extraction variant of one ROI over one
// analysis window, with the SAME recovery code Tab 2 uses, so that the only thing that
// differs between two rows of the result is the extraction.
//
// Kernel recovery goes through core/ and nowhere else (haruspex and FOUNDATIONS both hold
// that line): free-vector and parametric and the STA via recoverRegion, shaped via
// recoverKernelShaped. Nothing here re-implements a recovery.

import { gridFromTimeColumn } from '../core/timebase.js';
import { rasterize } from '../core/rasterize.js';
import { nextPow2 } from '../core/deconvolve.js';
import { recoverRegion } from '../core/region-recovery.js';
import { recoverKernelShaped } from '../core/deconvolve-shaped.js';
import { kernelDiagnostics } from '../core/kernel-diagnostics.js';
import { buildVariants } from './extraction.js';
import { roiColumn } from './recording.js';

const WIN_S = 5; // kernel half-window, as region-recovery.js
/** How far a loose-patch gap is widened on each side: the kernel's reach (±WIN_S). */
export const GAP_GUARD_S = WIN_S;

/** Frame indices [i0, i1) covering [startS, endS]. */
export function windowIndices(time, startS, endS) {
  const n = time.length;
  let i0 = 0;
  while (i0 < n && time[i0] < startS) i0++;
  let i1 = n;
  while (i1 > i0 && time[i1 - 1] > endS) i1--;
  return { i0, i1 };
}

/** The windows a recording offers: the whole recording, then each region as marked. */
export function analysisWindows(rec) {
  const t = rec.time;
  const out = [{ name: 'whole recording', startS: t[0], endS: t[t.length - 1] }];
  // A producer's window (studies.js keyedRecording) carries the period it sits in.
  for (const r of rec.regions) out.push({ name: r.name, startS: r.startS, endS: r.endS, ...(r.period ? { period: r.period } : {}) });
  return out;
}

/**
 * The producer's spans for one ROI (contract v3, `cleaning`; `rois` null = every ROI), by exact
 * frame: `blank` (the frames are NaN, a gap) and `onset-only` (the trace is untouched, but the
 * producer does not trust onsets there). This page never bridges or drops anything (interface2
 * ADR-0031; Tony, 2026-11-17).
 * @param {import('./recording.js').LabRecording} rec
 * @param {number} roiIndex 0-based
 */
export function producerSpans(rec, roiIndex) {
  const pick = (list, kind) =>
    list
      .filter((e) => e.rois == null || e.rois.has(roiIndex))
      .map((e) => ({ startS: e.startS, endS: e.endS, firstFrame: e.firstFrame, lastFrame: e.lastFrame, kind, why: e.reason || kind }));
  return [...pick(rec.blanked ?? [], 'blank'), ...pick(rec.onsetOnly ?? [], 'onset-only')];
}

/**
 * Frames left out of kernel recovery for one ROI. Spikes are never removed: masked recovery
 * keeps every spike in the model, so a spike inside or beside a masked stretch still accounts
 * for the calcium it leaves in the frames that count (Tony, 2026-12-06).
 *
 * - `blank`: no data there.
 * - `onset-only`: left out as well; the producer does not trust what starts there.
 * - `spikes.gaps` (the loose patch was not recording): spikes there are unknown, not absent,
 *   so their calcium cannot be modelled. The gap is widened by the kernel's reach on both
 *   sides (±GAP_GUARD_S), since an unknown spike in the gap reaches that far in either
 *   direction on the ±5 s kernel.
 * @param {import('./recording.js').LabRecording} rec
 * @param {number} roiIndex 0-based
 */
export function maskedSpans(rec, roiIndex) {
  const out = producerSpans(rec, roiIndex);
  for (const g of rec.spikes?.gaps ?? []) {
    if (Number.isFinite(g.start_s) && Number.isFinite(g.end_s)) {
      out.push({
        startS: g.start_s - GAP_GUARD_S,
        endS: g.end_s + GAP_GUARD_S,
        kind: 'spike-gap',
        why: `no loose-patch recording ${g.start_s}-${g.end_s} s, widened by ${GAP_GUARD_S} s each side`,
      });
    }
  }
  return out;
}

/** Is frame i (0-based, whole recording) inside a span? Producer spans by exact frame, gaps by time. */
function frameInAny(spans, i, t) {
  for (const s of spans) {
    if (s.firstFrame != null ? i >= s.firstFrame && i <= s.lastFrame : t >= s.startS && t <= s.endS) return true;
  }
  return false;
}

/** RMS difference between two kernels after each is scaled to unit peak, over lags 0..+win. */
function shapeError(kernel, truth) {
  const peak = (k) => {
    let m = 0;
    for (let i = k.zeroIndex; i < k.samples.length; i++) m = Math.max(m, Math.abs(k.samples[i]));
    return m;
  };
  const pk = peak(kernel);
  const pt = peak(truth);
  if (!(pk > 0) || !(pt > 0) || Math.abs(kernel.dt - truth.dt) > 1e-9) return NaN;
  const len = Math.min(kernel.samples.length - kernel.zeroIndex, truth.samples.length - truth.zeroIndex);
  let ss = 0;
  for (let j = 0; j < len; j++) {
    const d = kernel.samples[kernel.zeroIndex + j] / pk - truth.samples[truth.zeroIndex + j] / pt;
    ss += d * d;
  }
  return Math.sqrt(ss / len);
}

function againstTruth(kernel, truth) {
  if (!truth) return null;
  const d = kernelDiagnostics(kernel);
  const t = kernelDiagnostics(truth.kernel);
  return {
    dPeakLagS: d.peakLagS - t.peakLagS,
    ampRatio: d.peakAmp / t.peakAmp,
    dTauDecayS: d.tauDecayS - t.tauDecayS,
    shapeRms: shapeError(kernel, truth.kernel),
  };
}

/**
 * @param {import('./recording.js').LabRecording} rec
 * @param {Object} o
 * @param {number} o.roiIndex 0-based ROI column
 * @param {number} o.startS @param {number} o.endS analysis window (s, imaging clock)
 * @param {number} [o.lambda] free-vector regularization
 * @param {number} [o.pensubK]
 * @param {boolean} [o.parametric] also keep the parametric fit (it is always computed)
 * @param {boolean} [o.centerTrace] subtract from each trace one constant, its mean over the
 *   unmasked frames of the window, before recovery. Y-axis only: no frame, spike or lag moves.
 *   Lab-only and off by default (Tony, 2026-11-23); core/ recovery and ADR-0017 are unchanged.
 * @param {'finite'|'hide'|'fft-flagged'} [o.fvMode] the free-vector when frames are masked
 *   (region-recovery FV_MODES); default 'finite'.
 * @returns {object} { window, times, spikeTimes, masked, variants:[...] }
 */
export function analyzeVariants(rec, o) {
  const { roiIndex, startS, endS, lambda = 0.002, pensubK, centerTrace = false, fvMode = 'finite' } = o;
  const { i0, i1 } = windowIndices(rec.time, startS, endS);
  if (i1 - i0 < 2 * Math.round(WIN_S / rec.dt) + 2) {
    throw new Error(`window ${startS}-${endS} s holds ${i1 - i0} frames: too short for a +/-${WIN_S} s kernel`);
  }
  // The traces arrive cleaned by the producer (contract v3, blanks as NaN); used as they are.
  const soma = roiColumn(rec.traces.raw_soma, rec.nFrames, roiIndex);
  const pen = rec.traces.raw_pen ? roiColumn(rec.traces.raw_pen, rec.nFrames, roiIndex) : null;
  const fileDff = rec.traces.dff_production ? roiColumn(rec.traces.dff_production, rec.nFrames, roiIndex) : null;

  const variants = buildVariants({ soma, pen, dt: rec.dt, i0, i1, pensubK, fileDff });

  const times = rec.time.subarray(i0, i1);
  const grid = gridFromTimeColumn(times);
  // The declared dt, not mean(diff(time)), is what the kernel lag axis is built on.
  grid.dt = rec.dt;
  grid.sampleRate = 1 / rec.dt;

  const spans = maskedSpans(rec, roiIndex);
  const tA = times[0];
  const tB = times[times.length - 1];
  // Every spike in the window stays, including those inside a masked stretch (masked recovery).
  const spikeTimes = [];
  for (const t of rec.spikeTimes ?? []) {
    if (t >= tA && t <= tB) spikeTimes.push(t);
  }
  // One mask for every variant, so variants stay comparable: the spans, plus any frame where
  // some variant is not finite (a blank always is; anything else would be a reader bug).
  const mask = new Uint8Array(times.length).fill(1);
  for (let i = 0; i < times.length; i++) {
    if (spans.length && frameInAny(spans, i0 + i, times[i])) mask[i] = 0;
    else for (const v of variants) if (!Number.isFinite(v.samples[i])) { mask[i] = 0; break; }
  }
  const maskIdx = [];
  for (let i = 0; i < mask.length; i++) if (!mask[i]) maskIdx.push(i);
  const nMasked = maskIdx.length;
  let nSpikesInMasked = 0;
  for (const t of spikeTimes) {
    const k = Math.min(times.length - 1, Math.max(0, Math.round((t - tA) / rec.dt)));
    if (!mask[k]) nSpikesInMasked++;
  }

  const n = grid.n;
  const N = nextPow2(n);
  const ws = Math.round(WIN_S / rec.dt);
  const sd = rasterize(spikeTimes, grid, { amplitudeMode: 'binned-count', preFirstBin: 'keep' });
  const sdPad = new Float64Array(N);
  sdPad.set(sd.samples);

  const view = {
    name: `${rec.sliceId} ${startS.toFixed(0)}-${endS.toFixed(0)} s`,
    analyzable: spikeTimes.length >= 2,
    reason: spikeTimes.length >= 2 ? null : `${spikeTimes.length} spike(s) in the window: a kernel needs at least 2`,
    grid,
    spikeTimes: Float64Array.from(spikeTimes),
    rois: variants.map((v) => {
      const samples = Float64Array.from(v.samples);
      for (const i of maskIdx) samples[i] = NaN;
      let centeredBy = 0;
      if (centerTrace) {
        let sum = 0;
        let count = 0;
        for (let i = 0; i < samples.length; i++) {
          if (Number.isFinite(samples[i])) {
            sum += samples[i];
            count++;
          }
        }
        if (count) centeredBy = sum / count;
        for (let i = 0; i < samples.length; i++) samples[i] -= centeredBy;
      }
      return { id: v.id, samples, centeredBy };
    }),
  };

  const results = variants.map((v, col) => {
    if (!view.analyzable) return { ...v, analyzable: false, reason: view.reason };
    o.onProgress?.(col, variants.length);
    const r = recoverRegion(view, { col, lambda, win: WIN_S, stability: false, mask: nMasked ? mask : null, fvMode });
    const tracePad = new Float64Array(N);
    const s = view.rois[col].samples;
    for (let k = 0; k < n; k++) tracePad[k] = Number.isFinite(s[k]) ? s[k] : 0;
    const shaped = recoverKernelShaped(tracePad, sdPad, { windowSamples: ws, dt: rec.dt, fitLength: n, mask: nMasked ? mask : null });
    const shDiag = kernelDiagnostics(shaped);
    return {
      ...v,
      samples: view.rois[col].samples,
      centeredBy: view.rois[col].centeredBy,
      analyzable: true,
      reason: null,
      fv: r.fv,
      pm: r.pm,
      sta: r.sta,
      agreement: r.agreement,
      shaped: {
        kernel: { samples: shaped.samples, zeroIndex: shaped.zeroIndex, dt: shaped.dt, times: shaped.times },
        drift: shaped.fit.drift,
        r2: shaped.fit.r2,
        peakLagS: shDiag.peakLagS,
        peakAmp: shDiag.peakAmp,
        tauDecayS: shDiag.tauDecayS,
        acausalRatio: shDiag.acausalRatio,
      },
      truth: rec.truth
        ? {
            fv: r.fv.hidden ? null : againstTruth(r.fv.kernel, rec.truth),
            shaped: againstTruth(shaped, rec.truth),
            pm: againstTruth(r.pm.kernel, rec.truth),
          }
        : null,
    };
  });

  return {
    window: { i0, i1, startS: tA, endS: tB },
    dt: rec.dt,
    times,
    spikeTimes: view.spikeTimes,
    spikeCounts: sd.samples,
    masked: { spans, nFrames: nMasked, nSpikes: nSpikesInMasked },
    variants: results,
  };
}
