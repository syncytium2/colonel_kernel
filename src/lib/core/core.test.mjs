// Hand-verifiable self-checks for the Tab 1 non-visual core.
// Pure JS, no deps — run with:  node src/lib/core/core.test.mjs
//
// These assert the trivial cases a human can confirm on paper, so the
// foundation is proven before any UI or animation depends on it.

import { makeGrid, gridFromTimeColumn } from './timebase.js';
import { rasterize } from './rasterize.js';
import { buildKernel, defaultParams } from './kernels.js';
import { convolveLinear, convolveOnGrid } from './convolve.js';
import {
  nextPow2,
  circularConvolve,
  deconvolveCircular,
  extractSymmetric,
  recoverKernel,
} from './deconvolve.js';
import {
  doubleExpCausal,
  doubleExpCausalFull,
  forwardConvolveCausal,
  reconstructParametric,
  recoverKernelParametric,
  PARAM_BOUNDS,
} from './deconvolve-parametric.js';
import {
  recoverKernelShaped,
  makeDriftBasis,
  SHAPED_DIALS,
  DRIFT_BASIS_DEGREE,
} from './deconvolve-shaped.js';
import { tauRailed, peakAtBoundary, normalizeUnitPeak, rebinCounts } from './readout.js';
import { kernelDiagnostics, compareKernels } from './kernel-diagnostics.js';
import { sigmaForLevel, addAWGN, mulberry32, SIGMA_COHORT_TYPICAL } from './noise.js';
import { loadCsv } from './load-csv.js';
import { spikeTriggeredAverage, staOntoKernel } from './sta.js';
import * as XLSX from 'xlsx';
import { simulatePremise, SIM, EVENT_SHAPES } from './premise-sim.js';
import {
  AP_INDEPENDENT_SHAPES,
  AP_INDEPENDENT_DEFAULTS,
  candidateOnsets,
  apIndependentEvents,
  apIndependentTrace,
  referenceAmplitude,
  mixApIndependent,
} from './ap-independent.js';
import { loadWorkbook, windowRegion, regionsOf, regionViewToLoadedRegion, regionType, regionAnalysisWindow, SOLUTION_DELAY_S, REGION_MIN_S, REGION_MAX_S } from './load-xlsx.js';
import { recoverRegion, spikeSufficiency } from './region-recovery.js';

let passed = 0;
let failed = 0;

function ok(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.error(`FAIL  ${name}${detail ? ' — ' + detail : ''}`);
  }
}
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
function throws(fn) {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
}

// --- timebase ---------------------------------------------------------------
const grid = makeGrid({ sampleRate: 100, duration: 2 });
ok('grid n', grid.n === 200, `n=${grid.n}`);
ok('grid dt', approx(grid.dt, 0.01), `dt=${grid.dt}`);
ok('grid times[50]', approx(grid.times[50], 0.5), `t=${grid.times[50]}`);
ok('grid mode authored', grid.mode === 'authored');

// --- rasterize: snap + unit -------------------------------------------------
const r1 = rasterize([0.5], grid, { method: 'snap', amplitudeMode: 'unit' });
ok('snap places at nearest sample', r1.samples[50] === 1 && r1.placed === 1);
ok('snap leaves other bins empty', r1.samples[49] === 0 && r1.samples[51] === 0);

const r2 = rasterize([0.5, 2.5], grid); // 2.5s is past the 2s window
ok('out-of-range spike dropped', r2.placed === 1 && r2.dropped === 1);

const r3 = rasterize([0.5, 0.504], grid); // both round to index 50
ok('unit clamps collision to weight 1', r3.samples[50] === 1);
ok('collision is logged', r3.collisions === 1, `collisions=${r3.collisions}`);

// --- convolveLinear: textbook case -----------------------------------------
// [0,1,0] ⊗ [1,2,3] = [0,1,2,3,0]
const cl = convolveLinear([0, 1, 0], [1, 2, 3]);
ok('linear conv length n+m-1', cl.length === 5);
ok('linear conv values', [0, 1, 2, 3, 0].every((v, i) => approx(cl[i], v)), `[${cl}]`);

// --- convolveLinear IS the definition, not an approximation of it (ADR-0044) ---
// convolve.js accumulates by SCATTER (walk input i, add x[i]·h[j] into out[i+j]);
// the textbook form is a GATHER (walk output n, sum x[k]·h[n−k]). Same products,
// same partition by i+j, so they must agree. The example above pins one hand-checked
// case; this pins the general property against a reference written straight from the
// definition, so a future "optimization" that quietly changes the math fails loudly.
// Dense random inputs on purpose: no zeros, so convolve.js's sparse skip never fires
// and floating-point ordering is maximally exposed.
const gatherRef = (x, h) => {
  const out = new Float64Array(x.length + h.length - 1);
  for (let n = 0; n < out.length; n++) {
    let s = 0;
    for (let k = 0; k < x.length; k++) {
      const j = n - k;
      if (j >= 0 && j < h.length) s += x[k] * h[j];
    }
    out[n] = s;
  }
  return out;
};
{
  const rnd = mulberry32(20260805);
  let worstRel = 0;
  let allBitIdentical = true;
  for (const [nx, nh] of [
    [1, 1], [1, 17], [17, 1], [2, 3], [64, 9], [9, 64], [257, 33], [500, 120],
  ]) {
    const x = Float64Array.from({ length: nx }, () => rnd() * 2 - 1);
    const h = Float64Array.from({ length: nh }, () => rnd() * 2 - 1);
    const got = convolveLinear(x, h);
    const want = gatherRef(x, h);
    if (got.length !== want.length) { worstRel = Infinity; break; }
    for (let i = 0; i < want.length; i++) {
      if (got[i] !== want[i]) allBitIdentical = false;
      const den = Math.max(Math.abs(got[i]), Math.abs(want[i]));
      if (den > 0) worstRel = Math.max(worstRel, Math.abs(got[i] - want[i]) / den);
    }
  }
  // The mathematical claim is agreement to rounding; bit-identity is what the current
  // accumulation order happens to give, reported but deliberately NOT asserted — a
  // legitimate reordering may cost the last ulp without being wrong.
  ok('scatter convolution matches the gather definition', worstRel <= 1e-12, `worst rel ${worstRel}`);
  ok('linear conv output length is nx+nh-1 for every shape', worstRel !== Infinity);
  console.log(`  note  scatter vs gather currently ${allBitIdentical ? 'bit-identical' : 'differs within tolerance'}`);
}

// A zero input sample contributes nothing, so convolve.js skipping it is exact —
// the one place the implementation departs from a literal transcription (ADR-0044).
{
  const h = [0.5, -1.25, 2];
  const withZeros = convolveLinear([0, 3, 0, 0, -2, 0], h);
  const ref = gatherRef(Float64Array.from([0, 3, 0, 0, -2, 0]), Float64Array.from(h));
  ok('sparse zero-skip changes nothing', withZeros.every((v, i) => v === ref[i]), `[${withZeros}]`);
}

// --- the headline hand-verify: spike ⊗ boxcar reproduces the boxcar ---------
const box = buildKernel('boxcar', { length: 0.3 }, grid.dt); // 30 samples of 1
const out = convolveOnGrid(r1.samples, grid, box);
ok('boxcar kernel length', box.samples.length === 30, `len=${box.samples.length}`);
let boxFlat = true;
for (let i = 50; i < 80; i++) if (!approx(out.samples[i], 1)) boxFlat = false;
ok('output = 1 across the boxcar span at the spike', boxFlat);
ok('output zero before the spike', out.samples[49] === 0);
ok('output zero after the boxcar', out.samples[80] === 0);
ok('boxcar output starts at the spike time', approx(out.times[50], 0.5), `t=${out.times[50]}`);

// --- centered Gaussian sits ON the spike (origin alignment) -----------------
const g = buildKernel('gaussian', { sigma: 0.1 }, grid.dt);
const gout = convolveOnGrid(r1.samples, grid, g);
let peakIdx = 0;
for (let i = 1; i < gout.samples.length; i++) if (gout.samples[i] > gout.samples[peakIdx]) peakIdx = i;
ok('gaussian peak ~1', approx(gout.samples[peakIdx], 1, 1e-6));
ok('gaussian peak centered on spike time', approx(gout.times[peakIdx], 0.5), `t=${gout.times[peakIdx]}`);

// --- calcium kernel: causal rise from 0, normalized peak 1 ------------------
const ca = buildKernel('calcium', defaultParams('calcium'), grid.dt);
ok('calcium starts at 0 (causal rise)', approx(ca.samples[0], 0));
let caPeak = 0;
for (const v of ca.samples) if (v > caPeak) caPeak = v;
ok('calcium normalized to peak 1', approx(caPeak, 1, 1e-12));
ok('calcium origin causal', ca.zeroIndex === 0);

// --- every kernel's tail is cut where it is negligible, not at a fixed σ/τ ---
// The array ends by going to zero, so whatever the last sample holds is a step
// discontinuity — broadband in frequency, and so a ringing source in the Tab 2
// FFT deconvolution. It must be ≤ TAIL_EPS (1e-3) of the peak for ANY params.
// The old fixed ±3σ / 5τ rules left 1.1% / 0.7%, and calcium left up to ~9%
// when τrise approached τdecay. Supports round outward to a whole sample, so
// the bound is the threshold itself (float slack only, not a rounding budget).
const TAIL_BOUND = 1e-3 + 1e-9;
const tailStep = (k) => {
  let peak = 0;
  for (const v of k.samples) if (Math.abs(v) > peak) peak = Math.abs(v);
  return Math.abs(k.samples[k.samples.length - 1]) / peak; // leading edge at t=0 is the intended onset
};
ok('calcium tail negligible at defaults', tailStep(ca) <= TAIL_BOUND, `step=${tailStep(ca)}`);
let worstTail = 0;
let worstAt = '';
for (let tr = 0.01; tr <= 0.3001; tr += 0.01) {
  for (let td = 0.05; td <= 2.0001; td += 0.05) {
    const s = tailStep(buildKernel('calcium', { tauRise: tr, tauDecay: td }, grid.dt));
    if (s > worstTail) { worstTail = s; worstAt = `tauRise=${tr.toFixed(2)} tauDecay=${td.toFixed(2)}`; }
  }
}
// τrise → τdecay is the slow-tail worst case a fixed 5τ cutoff got wrong.
ok('calcium tail negligible across the whole slider range', worstTail <= TAIL_BOUND, `worst=${worstTail} at ${worstAt}`);
let gaussTail = 0;
for (let s = 0.01; s <= 0.5001; s += 0.01) gaussTail = Math.max(gaussTail, tailStep(buildKernel('gaussian', { sigma: s }, grid.dt)));
ok('gaussian tail negligible across the slider range', gaussTail <= TAIL_BOUND, `worst=${gaussTail}`);
let expTail = 0;
for (let t = 0.02; t <= 1.0001; t += 0.01) expTail = Math.max(expTail, tailStep(buildKernel('exponential', { tau: t }, grid.dt)));
ok('exponential tail negligible across the slider range', expTail <= TAIL_BOUND, `worst=${expTail}`);

// --- binned-count: reproduce MATLAB hist(spikes, timing) EXACTLY (ADR-0001/§13) ---
// Integer-exact centers so the midpoint tie-break is float-safe.
// centers [0,1,2,3] -> edges 0.5, 1.5, 2.5; max=3 (pre-filter `< 3`).
//   bin0 [-inf,0.5) bin1 [0.5,1.5) bin2 [1.5,2.5) bin3 [2.5,3)
// spikes: -0.2 below-first->bin0; 0.5 ON edge->upper bin1; 0.7->bin1; 1.5 ON
//   edge->upper bin2; 2.9->bin3; 3.0 ==max->dropped; 3.5 above->dropped.
const bcGrid = gridFromTimeColumn([0, 1, 2, 3]);
const bc = rasterize([-0.2, 0.5, 0.7, 1.5, 2.9, 3.0, 3.5], bcGrid, { amplitudeMode: 'binned-count' });
ok('binned-count exact count vector [1,2,1,1]', [1, 2, 1, 1].every((v, i) => bc.samples[i] === v), `[${bc.samples}]`);
ok('binned-count placed=5 dropped=2', bc.placed === 5 && bc.dropped === 2, `placed=${bc.placed} dropped=${bc.dropped}`);
ok('midpoint tie -> UPPER bin (0.5->bin1, 1.5->bin2)', bc.samples[1] === 2 && bc.samples[2] === 1);
ok('below-first-center counted in bin 0', bc.samples[0] === 1);
ok('spike == max(timing) is dropped (strict pre-filter)', bc.placed === 5);

// Float-safe 0.1-spaced centers, spikes deliberately OFF the edges.
// centers [0.1..0.4] -> edges ~0.15,0.25,0.35; spikes 0.12,0.18,0.22,0.31,0.39.
const bc2 = rasterize([0.12, 0.18, 0.22, 0.31, 0.39], gridFromTimeColumn([0.1, 0.2, 0.3, 0.4]), {
  amplitudeMode: 'binned-count',
});
ok('binned-count 0.1-spaced counts [1,2,1,1]', [1, 2, 1, 1].every((v, i) => bc2.samples[i] === v), `[${bc2.samples}]`);

// Jittery (non-uniform) centers: bins follow the REAL centers, not a uniform dt.
// centers [0,0.1,0.2,1.0] -> last edge midpoint(0.2,1.0)=0.6. spike 0.62 > 0.6
// -> last bin (3); a uniform-dt grid (dt=0.333) would misplace it to bin 2.
const bc3 = rasterize([0.04, 0.62], gridFromTimeColumn([0, 0.1, 0.2, 1.0]), { amplitudeMode: 'binned-count' });
ok('binned bins follow real centers (0.62->bin3, not bin2)', bc3.samples[3] === 1 && bc3.samples[2] === 0, `[${bc3.samples}]`);
ok('jittery below-first in bin 0', bc3.samples[0] === 1);

// --- preFirstBin: keep (default) vs drop (ADR-0013) --------------------------
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

// Explicit 'keep' must equal the default — locks default == keep.
const bcKeepExplicit = rasterize([-0.2, 0.5, 0.7, 1.5, 2.9, 3.0, 3.5], bcGrid, {
  amplitudeMode: 'binned-count',
  preFirstBin: 'keep',
});
ok('explicit keep == default output', eq(bcKeepExplicit.samples, bc.samples) && bcKeepExplicit.dropped === bc.dropped);

// Fixture with a pre-first-bin spike (-0.2) and NO upper-out-of-range spikes.
// centers [0,1,2,3]: -0.2 pre-first; 0.7->bin1; 1.7->bin2; 2.9->bin3.
const pfSpikes = [-0.2, 0.7, 1.7, 2.9];
const pfKeep = rasterize(pfSpikes, bcGrid, { amplitudeMode: 'binned-count', preFirstBin: 'keep' });
const pfDrop = rasterize(pfSpikes, bcGrid, { amplitudeMode: 'binned-count', preFirstBin: 'drop' });
ok('keep: pre-first-bin spike lands in bin 0', pfKeep.samples[0] === 1);
ok('keep: dropped === 0 (nothing removed)', pfKeep.dropped === 0, `dropped=${pfKeep.dropped}`);
ok('drop: pre-first-bin spike absent everywhere', pfDrop.samples[0] === 0 && pfDrop.placed === 3);
ok('drop: dropped === count of pre-first-bin spikes (1)', pfDrop.dropped === 1, `dropped=${pfDrop.dropped}`);
ok(
  'drop: in-range bins bit-identical to keep (only bin 0 differs)',
  eq([...pfDrop.samples.slice(1)], [...pfKeep.samples.slice(1)]),
  `keep=[${pfKeep.samples}] drop=[${pfDrop.samples}]`,
);

// Fixture with NO pre-first-bin spike (0.0 == first center is NOT pre-first):
// the option is a no-op — identical output and dropped===0 under both.
const noPf = [0, 0.7, 1.7, 2.9];
const npKeep = rasterize(noPf, bcGrid, { amplitudeMode: 'binned-count', preFirstBin: 'keep' });
const npDrop = rasterize(noPf, bcGrid, { amplitudeMode: 'binned-count', preFirstBin: 'drop' });
ok(
  'no pre-first-bin: keep == drop, both dropped 0',
  eq([...npKeep.samples], [...npDrop.samples]) && npKeep.dropped === 0 && npDrop.dropped === 0,
);

// Invalid value throws.
ok(
  'unknown preFirstBin throws',
  throws(() => rasterize([0.5], bcGrid, { amplitudeMode: 'binned-count', preFirstBin: 'bogus' })),
);

// --- stubs throw behind the shared interface (ADR-0001) ---------------------
ok('antialias stub throws', throws(() => rasterize([0.5], grid, { method: 'antialias' })));

// --- noise model (ADR-0015) -------------------------------------------------
ok('nextPow2', nextPow2(8000) === 8192 && nextPow2(8192) === 8192 && nextPow2(5) === 8);
ok('sigmaForLevel 1x == cohort-typical', approx(sigmaForLevel(1), SIGMA_COHORT_TYPICAL));
ok('sigmaForLevel 0 == 0, clamps >10', sigmaForLevel(0) === 0 && approx(sigmaForLevel(99), 10 * SIGMA_COHORT_TYPICAL));
const clean = new Float64Array([1, 1, 1, 1]);
ok('addAWGN sigma=0 is a faithful copy', addAWGN(clean, 0).every((v) => v === 1));
// seeded AWGN: empirical std of a large draw lands near sigma
const big = new Float64Array(20000);
const noisy = addAWGN(big, 0.01, mulberry32(7));
let mean = 0;
for (const v of noisy) mean += v;
mean /= noisy.length;
let varr = 0;
for (const v of noisy) varr += (v - mean) ** 2;
const std = Math.sqrt(varr / noisy.length);
ok('addAWGN std ≈ sigma (seeded)', Math.abs(std - 0.01) < 0.0005, `std=${std}`);

// --- deconvolution round-trip (ADR-0004) ------------------------------------
// circularConvolve then deconvolveCircular(λ=0) recovers the planted signal.
const Ntest = 64;
const sDens = new Float64Array(Ntest); // a few unit spikes
sDens[3] = 1; sDens[10] = 1; sDens[10] += 1; sDens[40] = 1; // bin 10 has count 2
const plant = new Float64Array(Ntest);
// short causal bump at lag 0 (indices 0..3)
plant[0] = 0.1; plant[1] = 0.24; plant[2] = 0.12; plant[3] = 0.04;
const conv = circularConvolve(sDens, plant);
const latent = deconvolveCircular(conv, sDens, 0); // λ=0 exact inverse
ok('deconv λ=0 inverts circular conv', plant.every((v, i) => approx(latent[i], v, 1e-6)), `latent0=${latent[0]}`);

// extractSymmetric: zero-lag at window, negatives wrap from the high end.
const sym = extractSymmetric(latent, 5, 0.1);
ok('extractSymmetric length & zeroIndex', sym.samples.length === 11 && sym.zeroIndex === 5);
ok('extractSymmetric zero-lag = latent[0]', approx(sym.samples[5], latent[0], 1e-9));
ok('extractSymmetric +1 lag = latent[1]', approx(sym.samples[6], latent[1], 1e-9));
ok('extractSymmetric −1 lag wraps to latent[N-1]', approx(sym.samples[4], latent[Ntest - 1], 1e-9));
ok('extractSymmetric times centered', approx(sym.times[5], 0) && approx(sym.times[6], 0.1) && approx(sym.times[4], -0.1));

// --- kernel diagnostics (ADR-0014) ------------------------------------------
// Known causal kernel: peak at lag +0.2 s, clean exponential decay τ.
const dt2 = 0.1;
const kd = { zeroIndex: 3, dt: dt2, samples: new Float64Array(13) };
// negative-lag (indices 0..2) left at 0; peak at index 5 (lag +0.2)
kd.samples[3] = 0.0; kd.samples[4] = 0.5; kd.samples[5] = 1.0;
for (let i = 6; i < 13; i++) kd.samples[i] = Math.exp(-((i - 5) * dt2) / 0.4); // τ=0.4 from peak
const dg = kernelDiagnostics(kd);
ok('diagnostics peak lag +0.2 s', approx(dg.peakLagS, 0.2, 1e-9), `peakLag=${dg.peakLagS}`);
ok('diagnostics peak amp 1.0', approx(dg.peakAmp, 1.0));
ok('diagnostics τ ≈ 0.4 s', Math.abs(dg.tauDecayS - 0.4) < 0.02, `τ=${dg.tauDecayS}`);
ok('diagnostics acausal ≈ 0 (causal kernel)', dg.acausalRatio < 1e-9, `ratio=${dg.acausalRatio}`);
const cmp = compareKernels(dg, dg);
ok('compareKernels self → zero deltas, ampRatio 1', approx(cmp.dPeakLagS, 0) && approx(cmp.ampRatio, 1));

// --- end-to-end: recover a planted calcium kernel at σ=0 (oracle in miniature)
const gridN = makeGrid({ sampleRate: 10, duration: nextPow2(1024) / 10, t0: 0 });
const Nk = gridN.n;
const sd = rasterize([20, 35, 35, 60, 80], gridN, { amplitudeMode: 'binned-count' }).samples;
const caK = buildKernel('calcium', { tauRise: 0.22, tauDecay: 2.7 }, 0.1);
const plantedFull = new Float64Array(Nk);
for (let i = 0; i < caK.samples.length && i < Nk; i++) plantedFull[i] = caK.samples[i] * 0.24;
const trace0 = circularConvolve(sd, plantedFull);
const rec = recoverKernel(trace0, sd, { windowSamples: 50, dt: 0.1, lambda: 2e-3 });
const recDg = kernelDiagnostics(rec);
const plDg = kernelDiagnostics(extractSymmetric(plantedFull, 50, 0.1));
ok('oracle(mini): peak lag recovered within ½ sample', Math.abs(recDg.peakLagS - plDg.peakLagS) <= 0.05 + 1e-9, `rec=${recDg.peakLagS} pl=${plDg.peakLagS}`);
ok('oracle(mini): peak amp within 5%', Math.abs(recDg.peakAmp / plDg.peakAmp - 1) <= 0.05, `ratio=${recDg.peakAmp / plDg.peakAmp}`);
ok('oracle(mini): acausal ratio < 0.02', recDg.acausalRatio < 0.02, `ratio=${recDg.acausalRatio}`);

// --- constrained-parametric recovery (ADR-0021 method 2) --------------------
// doubleExpCausal: anchored t=0 (lag-0 value is exactly 0), rises then decays.
const decK = doubleExpCausal({ tauRise: 0.1, tauDecay: 1.0, amp: 1 }, 50, 0.1);
ok('doubleExp k[0]=0 (zero baseline, anchored t=0)', decK[0] === 0);
ok('doubleExp rises off zero then is positive', decK[1] > 0 && decK[5] > 0);
{
  // analytic peak lag t* = ln(τd/τr)·(τr·τd)/(τd−τr) ≈ 0.2558 s for (0.1, 1.0)
  let bi = 0;
  for (let i = 1; i < decK.length; i++) if (decK[i] > decK[bi]) bi = i;
  ok('doubleExp peak near analytic t* (~0.26 s)', Math.abs(bi * 0.1 - 0.2558) <= 0.1, `peak=${bi * 0.1}`);
}

// forwardConvolveCausal: a single unit spike stamps the kernel at the spike index.
{
  const d = new Float64Array(8); d[2] = 1;
  const kk = Float64Array.from([0, 0.5, 0.25]);
  const y = forwardConvolveCausal(d, kk, 8);
  ok('forwardConvolveCausal stamps causal kernel at spike',
    y[2] === 0 && y[3] === 0.5 && y[4] === 0.25 && y[0] === 0,
    `[${Array.from(y)}]`);
}

// Recover a KNOWN planted double-exponential from a synthetic trace. Plant θ,
// forward-convolve a binned-count density with it, then fit and confirm θ + the
// kernel contract come back within tolerance.
{
  const dtP = 0.1;
  const wsP = 50;                       // ±5 s window → kernel length 101
  const Mp = 1024;
  const gP = makeGrid({ sampleRate: 10, duration: Mp / 10, t0: 0 });
  const densP = rasterize([12, 12, 27, 41, 63, 78, 95], gP, { amplitudeMode: 'binned-count' }).samples;
  const truth = { tauRise: 0.18, tauDecay: 1.4, amp: 0.22 };
  const truthK = doubleExpCausal(truth, wsP, dtP);
  const tracePlanted = forwardConvolveCausal(densP, truthK, Mp);
  const fitRes = recoverKernelParametric(tracePlanted, densP, { windowSamples: wsP, dt: dtP });

  // (1) ADR-0009 contract shape.
  ok('parametric: contract length 2·ws+1', fitRes.samples.length === 2 * wsP + 1);
  ok('parametric: zeroIndex = ws, dt carried', fitRes.zeroIndex === wsP && approx(fitRes.dt, dtP));
  ok('parametric: times centered at zeroIndex', approx(fitRes.times[wsP], 0) && approx(fitRes.times[wsP + 1], dtP) && approx(fitRes.times[wsP - 1], -dtP));
  // (2) zero baseline by construction (lag-0 sample is exactly 0).
  ok('parametric: zero baseline at lag 0', fitRes.samples[wsP] === 0);
  // (3) causal — every negative-lag sample is identically zero.
  let negAllZero = true;
  for (let i = 0; i < wsP; i++) if (fitRes.samples[i] !== 0) negAllZero = false;
  ok('parametric: causal (negative lags all zero)', negAllZero);
  const pDg = kernelDiagnostics(fitRes);
  ok('parametric: acausalRatio exactly 0 (causal by construction)', pDg.acausalRatio === 0, `ratio=${pDg.acausalRatio}`);
  // (4) recovers the planted θ within tolerance.
  ok('parametric: recovers τ_rise within 10%', Math.abs(fitRes.fit.theta.tauRise / truth.tauRise - 1) <= 0.1, `τr=${fitRes.fit.theta.tauRise}`);
  ok('parametric: recovers τ_decay within 10%', Math.abs(fitRes.fit.theta.tauDecay / truth.tauDecay - 1) <= 0.1, `τd=${fitRes.fit.theta.tauDecay}`);
  ok('parametric: recovers amp within 10%', Math.abs(fitRes.fit.theta.amp / truth.amp - 1) <= 0.1, `amp=${fitRes.fit.theta.amp}`);
  ok('parametric: τ_decay reported as a real number (no n/a tilt)', Number.isFinite(fitRes.fit.theta.tauDecay));
  ok('parametric: near-perfect reconstruction on noise-free plant (R²>0.99)', fitRes.fit.r2 > 0.99, `r2=${fitRes.fit.r2}`);
  // peak lag matches the planted transient's analytic peak.
  const tStar = (Math.log(truth.tauDecay / truth.tauRise) * (truth.tauRise * truth.tauDecay)) / (truth.tauDecay - truth.tauRise);
  ok('parametric: peak lag matches planted (within ½ sample)', Math.abs(fitRes.fit.peakLagS - tStar) <= dtP / 2 + 1e-9, `peak=${fitRes.fit.peakLagS} t*=${tStar}`);
}

// --- Option B: full-analytic-kernel reconstruction (no ±window tail clipping) ---
// When τ_decay is LONG relative to the display window, the ±ws slice clips the
// decay tail. The reconstruction must use the FULL analytic kernel (~5·τdecay), not
// the truncated array, so the residual is honest — not decoupling-plus-clipping.
{
  const dtB = 0.1;
  const wsB = 10;                      // display window ±1.0 s — DELIBERATELY short
  const Mb = 512;
  const gB = makeGrid({ sampleRate: 10, duration: Mb / 10, t0: 0 });
  const densB = rasterize([8, 8, 19, 33, 47], gB, { amplitudeMode: 'binned-count' }).samples;
  const thetaB = { tauRise: 0.15, tauDecay: 1.0, amp: 0.3 }; // 5·τ = 5.0 s = 50 samples ≫ ws

  // doubleExpCausalFull extends well past the display window; the floor keeps it ≥ ws.
  const full = doubleExpCausalFull(thetaB, dtB, wsB);
  ok('doubleExpCausalFull extends past the ±window (tail not clipped)', full.length > wsB + 1, `len=${full.length}`);
  ok('doubleExpCausalFull reaches ~5·τdecay', Math.abs(full.length - 1 - Math.ceil(5 * thetaB.tauDecay / dtB)) <= 1, `len=${full.length}`);
  ok('doubleExpCausalFull floor honored (≥ minSamples)', doubleExpCausalFull({ ...thetaB, tauDecay: 0.05 }, dtB, wsB).length === wsB + 1);

  // Truth trace generated with the FULL kernel (real tails present).
  const truthFull = doubleExpCausalFull(thetaB, dtB, wsB);
  const truth = forwardConvolveCausal(densB, truthFull, Mb);

  // Truncated reconstruction (±ws kernel) CLIPS the tail; full reconstruction is exact.
  const reconTrunc = forwardConvolveCausal(densB, doubleExpCausal(thetaB, wsB, dtB), Mb);
  const reconFull = reconstructParametric(densB, thetaB, dtB, Mb, wsB);
  let maxTrunc = 0, maxFull = 0;
  for (let i = 0; i < Mb; i++) {
    maxTrunc = Math.max(maxTrunc, Math.abs(truth[i] - reconTrunc[i]));
    maxFull = Math.max(maxFull, Math.abs(truth[i] - reconFull[i]));
  }
  ok('Option B: full reconstruction matches the full-kernel truth (exact)', maxFull < 1e-12, `maxFull=${maxFull}`);
  ok('Option B: truncated reconstruction visibly clips the tail', maxTrunc > 1e-3, `maxTrunc=${maxTrunc}`);
  ok('Option B: full reconstruction is strictly better than truncated', maxFull < maxTrunc);

  // recoverKernelParametric reports the FULL-kernel R² (not the clipped one). With the
  // truth made from the full kernel, the reported R² is near-perfect.
  const recB = recoverKernelParametric(truth, densB, { windowSamples: wsB, dt: dtB });
  ok('Option B: recoverKernelParametric reports full-kernel R² (>0.99 on full-kernel truth)', recB.fit.r2 > 0.99, `r2=${recB.fit.r2}`);
  // The returned display contract is still the ±ws slice (unchanged ADR-0009 object).
  ok('Option B: returned contract is still the ±ws slice', recB.samples.length === 2 * wsB + 1 && recB.zeroIndex === wsB);
}

// --- ADR-0021 method 3: shape-regularized recovery + joint drift basis ------
// Plant a KNOWN calcium kernel AND a KNOWN low-order drift, forward-convolve a
// binned-count density (circular, as method 1), add the drift, then recover and
// confirm: the ADR-0009 contract, the kernel stays causal/physiological under the
// flatness+acausal penalties, and — the headline (ADR-0023) — τ_decay comes back
// near planted, i.e. the drift basis does NOT steal decay.
{
  const dtS = 0.1, wsS = 50;           // ±5 s → kernel length 101
  const Ns = 2048;                     // power of two (circular forward model)
  const gS = makeGrid({ sampleRate: 10, duration: Ns / 10, t0: 0 });
  const plantP = { tauRise: 0.2, tauDecay: 1.5 };
  const pk = buildKernel('calcium', plantP, dtS);
  const plantedFull = new Float64Array(Ns);
  for (let i = 0; i < pk.samples.length && i < Ns; i++) plantedFull[i] = pk.samples[i] * 0.2;
  const plantedDiag = kernelDiagnostics(extractSymmetric(plantedFull, wsS, dtS));
  // Dense spiking (~80 events) — the regime the method is for (real recordings, the
  // oracle's 328-spike plant): the data term dominates the flatness penalty, so τ is
  // preserved. (A SPARSE plant lets the far-lag flatness penalty over-crush the tail.)
  const spikesS = [];
  for (let k = 0; k < 80; k++) spikesS.push(10 + k * 2.3);
  const densS = rasterize(spikesS, gS, { amplitudeMode: 'binned-count' }).samples;
  const conv = circularConvolve(densS, plantedFull);
  // planted drift in the SAME low-order family as the nuisance basis (degree 2).
  const { cols: pb } = makeDriftBasis(Ns, 2, Ns);
  const traceS = new Float64Array(Ns);
  for (let i = 0; i < Ns; i++) traceS[i] = conv[i] + (0.03 * pb[0][i] + 0.015 * pb[1][i]);

  const rec = recoverKernelShaped(traceS, densS, { windowSamples: wsS, dt: dtS });
  const dg = kernelDiagnostics(rec);

  // (1) ADR-0009 contract shape (same as methods 1 & 2).
  ok('shaped: contract length 2·ws+1', rec.samples.length === 2 * wsS + 1);
  ok('shaped: zeroIndex = ws, dt carried', rec.zeroIndex === wsS && approx(rec.dt, dtS));
  ok('shaped: times centered at zeroIndex',
    approx(rec.times[wsS], 0) && approx(rec.times[wsS + 1], dtS) && approx(rec.times[wsS - 1], -dtS));
  // (2) negative-lag content is RETAINED (free-vector taps, unlike causal method 2) but
  // the acausal-energy penalty keeps it small on a clean causal plant.
  ok('shaped: acausal energy small under the acausal penalty', dg.acausalRatio < 0.05, `ratio=${dg.acausalRatio}`);
  // (3) peak lag matches the planted transient within ½ sample.
  ok('shaped: peak lag matches planted (within 1 sample)',
    Math.abs(dg.peakLagS - plantedDiag.peakLagS) <= dtS + 1e-9, `peak=${dg.peakLagS} planted=${plantedDiag.peakLagS}`);
  // (4) THE headline (ADR-0023): τ_decay is a real number near planted — the basis does
  // NOT steal decay (the oracle showed a slight smoothing-induced LENGTHENING, not theft).
  ok('shaped: τ_decay is finite (no n/a tilt)', Number.isFinite(dg.tauDecayS), `τ=${dg.tauDecayS}`);
  ok('shaped: τ_decay near planted (within 30%, basis does not steal decay)',
    Math.abs(dg.tauDecayS / plantedDiag.tauDecayS - 1) <= 0.3, `τ=${dg.tauDecayS} planted=${plantedDiag.tauDecayS}`);
  // (5) the combined model (kernel + drift) explains the noise-free plant well.
  ok('shaped: high reconstruction R² on the noise-free combined plant', rec.fit.r2 > 0.9, `r2=${rec.fit.r2}`);

  // (6) the fit object carries the recovered drift + dials (FOUNDATIONS §7 visibility).
  ok('shaped: drift recovered over the real region', rec.fit.drift.length === Ns);
  ok('shaped: driftCoeffs has DRIFT_BASIS_DEGREE entries', rec.fit.driftCoeffs.length === DRIFT_BASIS_DEGREE);
  ok('shaped: fit reports the oracle-validated dials',
    rec.fit.lambdas.lambdaSmooth === SHAPED_DIALS.lambdaSmooth &&
    rec.fit.lambdas.lambdaFlat === SHAPED_DIALS.lambdaFlat &&
    rec.fit.lambdas.lambdaAcausal === SHAPED_DIALS.lambdaAcausal);

  // (7) deterministic (no RNG): identical inputs → identical taps.
  const rec2 = recoverKernelShaped(traceS, densS, { windowSamples: wsS, dt: dtS });
  ok('shaped: deterministic', rec2.samples[wsS + 6] === rec.samples[wsS + 6]);

  // (8) input guards.
  ok('shaped: throws on length mismatch',
    throws(() => recoverKernelShaped(traceS, densS.slice(0, Ns - 1), { windowSamples: wsS, dt: dtS })));
  ok('shaped: throws on non-positive windowSamples',
    throws(() => recoverKernelShaped(traceS, densS, { windowSamples: 0, dt: dtS })));

  // makeDriftBasis: degree-2 columns, mean-zero over the real region, zero in padding.
  const mb = makeDriftBasis(100, 2, 128);
  let m0 = 0, m1 = 0;
  for (let i = 0; i < 100; i++) { m0 += mb.cols[0][i]; m1 += mb.cols[1][i]; }
  ok('makeDriftBasis: degree columns', mb.cols.length === 2 && mb.labels.length === 2);
  ok('makeDriftBasis: columns mean-zero over the real region', Math.abs(m0) < 1e-9 && Math.abs(m1) < 1e-9);
  ok('makeDriftBasis: zero in the padded tail', mb.cols[0][120] === 0 && mb.cols[1][127] === 0);
}

// --- readout display helpers: ADR-0025 facts + ADR-0024 normalization -------
{
  // tauRailed — interior θ is NOT railed; θ pinned to a bound IS (neutral fact).
  ok('tauRailed: interior θ not railed', tauRailed({ tauRise: 0.227, tauDecay: 2.89 }).railed === false);
  const rMin = tauRailed({ tauRise: PARAM_BOUNDS.tauRiseMin, tauDecay: 12 });
  ok('tauRailed: τ_rise at min flagged', rMin.railed === true && rMin.which.includes('τ_rise at min'));
  const rMax = tauRailed({ tauRise: PARAM_BOUNDS.tauRiseMax, tauDecay: 5 });
  ok('tauRailed: τ_rise at max flagged', rMax.railed === true && rMax.which.includes('τ_rise at max'));
  const dMax = tauRailed({ tauRise: 0.05, tauDecay: PARAM_BOUNDS.tauDecayMax });
  ok('tauRailed: τ_decay at max flagged', dMax.railed === true && dMax.which.includes('τ_decay at max'));

  // peakAtBoundary — interior transient is NOT at boundary; an edge-rising bowl IS.
  // ws=10 → +lag half = 10 samples. Peak at lag 6 (interior) vs lag 10 (right edge).
  const interior = { samples: new Float64Array(21), zeroIndex: 10 };
  interior.samples[16] = 1; // lag +6 of +10
  ok('peakAtBoundary: interior peak not flagged', peakAtBoundary(interior).atBoundary === false);
  const bowl = { samples: new Float64Array(21), zeroIndex: 10 };
  for (let i = 10; i <= 20; i++) bowl.samples[i] = (i - 10); // monotonic rise to the +edge
  const pab = peakAtBoundary(bowl);
  ok('peakAtBoundary: edge-rising bowl flagged at +lag boundary', pab.atBoundary === true && pab.lagSamples === 10);

  // normalizeUnitPeak — scales to unit peak, preserves null/NaN, never mutates input.
  const src = [0, 0.5, -1, 2, null, NaN];
  const nrm = normalizeUnitPeak(src);
  ok('normalizeUnitPeak: peak magnitude → 1', Math.max(...nrm.filter((v) => v != null).map(Math.abs)) === 1);
  ok('normalizeUnitPeak: scales proportionally (2→1, -1→-0.5)', nrm[3] === 1 && nrm[2] === -0.5);
  ok('normalizeUnitPeak: null/NaN preserved as null', nrm[4] === null && nrm[5] === null);
  ok('normalizeUnitPeak: input not mutated', src[3] === 2);
  ok('normalizeUnitPeak: all-zero input returned unscaled (no divide-by-zero)', normalizeUnitPeak([0, 0, 0]).every((v) => v === 0));

  // rebinCounts — display-only spike re-binning. The hard constraint (display re-bin must
  // not touch recovery) shows up here as PURITY: a fresh array, input never mutated, and
  // the finest window reproduces the recovery input exactly.
  const frameCounts = [0, 1, 2, 0, 1, 0, 0, 3, 0, 1];
  const fine = rebinCounts(frameCounts, 0.1, 0.1); // group 1 → IS the §13 recovery input
  ok('rebinCounts: at windowS=dt reproduces the frame counts exactly', eq(fine.values, frameCounts) && fine.group === 1, `[${fine.values}]`);
  ok('rebinCounts: windowS snapped to dt at the finest setting', Math.abs(fine.windowS - 0.1) < 1e-12);
  ok('rebinCounts: returns a FRESH array (not the input — cannot alias the density)', fine.values !== frameCounts);
  ok('rebinCounts: does NOT mutate the input counts', eq(frameCounts, [0, 1, 2, 0, 1, 0, 0, 3, 0, 1]));
  const wide = rebinCounts(frameCounts, 0.1, 0.3); // group 3 → sums consecutive frames
  ok('rebinCounts: 0.3 s window sums groups of 3 frames', eq(wide.values, [3, 1, 3, 1]) && wide.group === 3, `[${wide.values}]`);
  ok('rebinCounts: effective window = group·dt', Math.abs(wide.windowS - 0.3) < 1e-12);
  ok('rebinCounts: total count is conserved across windows', wide.values.reduce((a, b) => a + b, 0) === frameCounts.reduce((a, b) => a + b, 0));
}

// --- CSV loader (ADR-0016) --------------------------------------------------
// Canonical small region: dense time + roi1/roi2, ragged spikes (blank below the
// last spike), one NaN trace sample. Headers carry stray whitespace to prove the
// role detection trims.
const csvText = [
  'time, spikes , roi1,roi2',
  '0.0,0.05,0.1,0.5',
  '0.1,0.15,0.2,0.6',
  '0.2,,0.3,NaN',
  '0.3,,0.4,0.8',
].join('\n');
const L = loadCsv(csvText, { source: 'unit.csv' });
ok('loadCsv grid is loaded-mode, n & dt from time column', L.grid.mode === 'loaded' && L.grid.n === 4 && approx(L.grid.dt, 0.1));
ok('loadCsv detects 2 roi columns (trimmed ids, file order)', L.rois.length === 2 && L.rois[0].id === 'roi1' && L.rois[1].id === 'roi2');
ok('loadCsv roi1 dense samples', [0.1, 0.2, 0.3, 0.4].every((v, i) => approx(L.rois[0].samples[i], v)), `[${L.rois[0].samples}]`);
ok('loadCsv preserves NaN trace sample', Number.isNaN(L.rois[1].samples[2]));
ok('loadCsv ragged spikes: only the 2 finite values, ascending', L.spikeTimes.length === 2 && approx(L.spikeTimes[0], 0.05) && approx(L.spikeTimes[1], 0.15));
ok('loadCsv meta counts', L.meta.nFrames === 4 && L.meta.nROIs === 2 && L.meta.nSpikes === 2);
ok('loadCsv warns about the NaN roi column', L.warnings.some((w) => w.includes('non-finite')));
// end-to-end: loaded spikes rasterize on the loaded grid (binned-count path)
const ld = rasterize(L.spikeTimes, L.grid, { amplitudeMode: 'binned-count' });
ok('loadCsv → binned-count places both spikes', ld.placed === 2, `placed=${ld.placed}`);
// machinery gates (hard errors)
ok('loadCsv throws on missing time column', throws(() => loadCsv('spikes,roi1\n0,0.1\n1,0.2')));
ok('loadCsv throws with no roi columns', throws(() => loadCsv('time,spikes\n0,0.1\n0.1,0.2')));
ok('loadCsv throws on non-increasing time', throws(() => loadCsv('time,roi1\n0,0.1\n0,0.2')));
ok('loadCsv throws on < 2 data rows', throws(() => loadCsv('time,roi1\n0,0.1')));
// out-of-window spike → warning, not an error
const Lw = loadCsv('time,spikes,roi1\n0,0.05,0.1\n0.1,9.9,0.2\n0.2,,0.3');
ok('loadCsv warns on out-of-window spike', Lw.warnings.some((w) => w.includes('outside the time window')));

// --- STA (ADR-0005, spikeTriggeredAverage.m) --------------------------------
// Helper: dense uniform timebase + a trace built by stamping one causal "kernel"
// shape at each spike sample. STA must average those windows back to the shape.
const staDt = 0.1;
const staN = 600; // 60 s at 10 Hz
const staTimes = new Float64Array(staN);
for (let i = 0; i < staN; i++) staTimes[i] = i * staDt;
// Causal shape: 0 at the spike, ramp to a peak at +0.2 s (m=2), exp(−t/0.4) decay.
const KSH = new Float64Array(21);
KSH[0] = 0.0; KSH[1] = 0.5;
for (let m = 2; m < 21; m++) KSH[m] = Math.exp(-((m - 2) * staDt) / 0.4); // KSH[2]=1.0 peak
function stampTrace(spikeSamples, dc = 0) {
  const tr = new Float64Array(staN).fill(dc);
  for (const s0 of spikeSamples) for (let m = 0; m < KSH.length && s0 + m < staN; m++) tr[s0 + m] += KSH[m];
  return tr;
}
// These tests place spikes exactly on grid points and use tolerance 0.05 (< dt) so
// each spike matches its own frame deterministically. With the default 0.1 s
// tolerance a grid-aligned spike also falls within 0.1 s of the PREVIOUS frame, so
// find(...,1) would match that lower neighbor — faithful to the lab code, but it
// would shift the window a sample and is not what these averaging assertions probe.
// Spikes 6 s apart at exact sample times → exact tindex; first/last skipped, 7 interior accepted.
const staSpikes = [6, 12, 18, 24, 30, 36, 42, 48, 54];
const trA = stampTrace(staSpikes.map((t) => Math.round(t / staDt)));
const staA = spikeTriggeredAverage(staSpikes, trA, staTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
ok('STA length 2·windowSamples+1', staA.samples.length === 41 && staA.windowSamples === 20, `len=${staA.samples.length}`);
ok('STA zeroIndex = windowSamples (t=0 at center)', staA.zeroIndex === 20 && approx(staA.times[20], 0));
ok('STA times symmetric ±window', approx(staA.times[40], 2) && approx(staA.times[0], -2) && approx(staA.times[22], 0.2));
ok('STA endpoints skipped → 7 of 9 accepted, none blocked', staA.nAccepted === 7 && staA.nBlocked === 0, `acc=${staA.nAccepted} blk=${staA.nBlocked}`);
ok('STA recovers the stamped peak at lag +0.2 s', approx(staA.samples[22], 1.0, 1e-9), `peak=${staA.samples[22]}`);
ok('STA pre-spike samples ≈ 0 (causal shape)', approx(staA.samples[20], 0, 1e-9) && approx(staA.samples[19], 0, 1e-9));

// Baseline zeroing: same shape on a constant DC pedestal → STA subtracts it away.
const trDC = stampTrace(staSpikes.map((t) => Math.round(t / staDt)), 3.0);
const staDC = spikeTriggeredAverage(staSpikes, trDC, staTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
ok('STA per-event baseline removes the DC pedestal', approx(staDC.samples[22], 1.0, 1e-9) && approx(staDC.samples[19], 0, 1e-9), `peak=${staDC.samples[22]}`);

// Overlap rejection: a neighbor within block = 0.5·window = 1 s blocks both.
const ovSpikes = [6, 30, 30.4, 54];
const ovTrace = stampTrace(ovSpikes.map((t) => Math.round(t / staDt)));
const staOv = spikeTriggeredAverage(ovSpikes, ovTrace, staTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
ok('STA blocks overlapping events (both 30 & 30.4) → empty', staOv.empty && staOv.nAccepted === 0 && staOv.nBlocked === 2, `acc=${staOv.nAccepted} blk=${staOv.nBlocked}`);
ok('STA empty result still carries lag geometry', staOv.samples.length === 0 && staOv.zeroIndex === 20 && staOv.times.length === 41);

// First/last structurally skipped: with 3 spikes only the middle is eligible.
const triSpikes = [6, 30, 54];
const staTri = spikeTriggeredAverage(triSpikes, stampTrace(triSpikes.map((t) => Math.round(t / staDt))), staTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
ok('STA skips first & last event (1 of 3 used)', staTri.nAccepted === 1, `acc=${staTri.nAccepted}`);

// omitnan: a NaN inside one event's averaging window drops only that lag's sample,
// not the whole STA — the surviving identical windows still average to the shape.
const trNaN = stampTrace(staSpikes.map((t) => Math.round(t / staDt)));
trNaN[Math.round(12 / staDt) + 2] = NaN; // peak sample of the first accepted event (spike 12)
const staNaN = spikeTriggeredAverage(staSpikes, trNaN, staTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
ok('STA omitnan: peak still recovered from the other events', approx(staNaN.samples[22], 1.0, 1e-9) && Number.isFinite(staNaN.samples[22]));

// machinery gate: malformed inputs are hard errors (fit is never gated here).
ok('STA throws on signal/time length mismatch', throws(() => spikeTriggeredAverage([10], new Float64Array(5), new Float64Array(4), { window: 1, baseline: 0.2 })));
ok('STA throws on window ≤ 0', throws(() => spikeTriggeredAverage([10], trA, staTimes, { window: 0, baseline: 0.2 })));

// --- cross-method agreement (FOUNDATIONS §3 check 4) ------------------------
// Plant the calcium kernel, stamp it at far-apart spikes, and confirm the STA
// waveform's diagnostics agree with the planted kernel — the leg the deconv
// machinery check does not exercise (the reason STA exists, ADR-0005).
const caKsta = buildKernel('calcium', { tauRise: 0.22, tauDecay: 2.7 }, staDt);
const PEAK_AMP = 0.24;
const caBig = new Float64Array(2000); // 200 s at 10 Hz
const caTimes = new Float64Array(2000);
for (let i = 0; i < 2000; i++) caTimes[i] = i * staDt;
const caSpikes = [20, 60, 100, 140, 180]; // 40 s apart → tails fully decayed between events
for (const t of caSpikes) {
  const s0 = Math.round(t / staDt);
  for (let m = 0; m < caKsta.samples.length && s0 + m < 2000; m++) caBig[s0 + m] += caKsta.samples[m] * PEAK_AMP;
}
const caSTA = spikeTriggeredAverage(caSpikes, caBig, caTimes, { window: 2, baseline: 0.5, tolerance: 0.05 });
const caSTAdg = kernelDiagnostics(caSTA);
// planted peak lag = argmax of the causal calcium shape × dt
let pkArg = 0;
for (let m = 1; m < caKsta.samples.length; m++) if (caKsta.samples[m] > caKsta.samples[pkArg]) pkArg = m;
const plantedPeakLag = pkArg * staDt;
ok('STA cross-method: 3 interior events accepted', caSTA.nAccepted === 3, `acc=${caSTA.nAccepted}`);
ok('STA cross-method: peak lag agrees with planted kernel (≤ ½ sample)', Math.abs(caSTAdg.peakLagS - plantedPeakLag) <= staDt / 2 + 1e-9, `sta=${caSTAdg.peakLagS} planted=${plantedPeakLag}`);
ok('STA cross-method: peak amp within 5 % of planted', Math.abs(caSTAdg.peakAmp / (caKsta.samples[pkArg] * PEAK_AMP) - 1) <= 0.05, `ratio=${caSTAdg.peakAmp / (caKsta.samples[pkArg] * PEAK_AMP)}`);
ok('STA cross-method: causal shape, acausal energy small', caSTAdg.acausalRatio < 0.05, `ratio=${caSTAdg.acausalRatio}`);

// --- xlsx ingest spine (ADR-0019) -------------------------------------------
// Synthetic, data-safe workbooks built in-memory (the real goldens are
// unpublished-data-derived and stay out of the repo, §6 — they are exercised by
// the separate `npm run xlsx-acceptance` script).
function makeXlsx({ trace, spikes, metadata, names = {} }) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(trace), names.trace ?? 'trace');
  if (spikes !== undefined) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(spikes), names.spikes ?? 'spikes');
  if (metadata !== undefined) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(metadata), names.metadata ?? 'metadata');
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
}
// a 0..5.0 s @ dt=0.1 recording (51 frames), 2 roi cols (roi2 carries one NaN)
const xtTrace = [['time', 'cellA', 'cellB']];
for (let i = 0; i < 51; i++) xtTrace.push([i * 0.1, i, i === 3 ? '' : 100 + i]);
const xtSpikes = [['spikes'], [2.0], [1.0], [3.0]]; // unsorted on purpose
const xtMeta = [
  ['region', 'start_s', 'end_s'],
  ['A', 0, 2.5],
  ['B', 2.6, 10], // end_s 10 > tEnd 5.0 (ADR-0020 overhang)
];
const wbBuf = makeXlsx({ trace: xtTrace, spikes: xtSpikes, metadata: xtMeta });
const REC = loadWorkbook(wbBuf, { source: 'synthetic.xlsx' });

ok('xlsx: dt derived from time column (ADR-0012)', approx(REC.meta.dt, 0.1), `dt=${REC.meta.dt}`);
ok('xlsx: nFrames / nROIs / nSpikes', REC.meta.nFrames === 51 && REC.meta.nROIs === 2 && REC.meta.nSpikes === 3);
ok('xlsx: t0 / tEnd', approx(REC.meta.t0, 0) && approx(REC.meta.tEnd, 5.0));
ok('xlsx: first roi column positionally = targeted (header name kept)', REC.rois[0].id === 'cellA' && REC.rois[1].id === 'cellB');
ok('xlsx: spikes nan-stripped + sorted ascending', REC.spikeTimes.length === 3 && approx(REC.spikeTimes[0], 1.0) && approx(REC.spikeTimes[2], 3.0));
ok('xlsx: NaN roi cell preserved as non-finite', !Number.isFinite(REC.rois[1].samples[3]));
ok('xlsx: NaN roi warning present', REC.warnings.some((w) => w.includes('non-finite')));
ok('xlsx: 2 metadata regions, sorted', REC.regions.length === 2 && REC.regions[0].name === 'A' && REC.regions[1].name === 'B');
ok('xlsx: end_s > tEnd read RAW, not clamped (ADR-0020)', REC.regions[1].endS === 10);

// windowing — region A [0,2.5] selects spikes 1.0,2.0; default buffer 1.0 s → 10 samples
const wA = windowRegion(REC, REC.regions[0]);
ok('xlsx win A: analyzable', wA.analyzable === true);
ok('xlsx win A: spikeCount 2', wA.spikeCount === 2);
ok('xlsx win A: bufferSamples = round(1.0/dt) = 10', wA.window.bufferSamples === 10);
ok('xlsx win A: bracket [firstIdx-10, lastIdx+10] = [0,30]', wA.window.startIdx === 0 && wA.window.endIdx === 30, `[${wA.window.startIdx},${wA.window.endIdx}]`);
ok('xlsx win A: windowed grid length 31, rois sliced to match', wA.grid.n === 31 && wA.rois[0].samples.length === 31);
ok('xlsx win A: start clamp warned (firstIdx-10 = 0 boundary, no clamp)', wA.warnings.length === 0, `[${wA.warnings}]`);

// region B [2.6,10] selects only spike 3.0 → single-spike degenerate (ADR-0019 §7)
const wB = windowRegion(REC, REC.regions[1]);
ok('xlsx win B: single spike → non-analyzable, no throw', wB.analyzable === false && wB.spikeCount === 1);
ok('xlsx win B: reason distinguishes 1 spike', wB.reason.includes('(1 spike)'));
ok('xlsx win B: non-analyzable carries null grid/rois', wB.grid === null && wB.rois === null);

// buffer_s override + non-clamped interior window
const wbBuf2 = makeXlsx({
  trace: xtTrace,
  spikes: [['spikes'], [1.0], [2.0]],
  metadata: [['region', 'start_s', 'end_s', 'buffer_s'], ['C', 0, 5, 0.2]],
});
const REC2 = loadWorkbook(wbBuf2);
const wC = windowRegion(REC2, REC2.regions[0]);
ok('xlsx: buffer_s override honored (0.2 s → 2 samples)', wC.window.bufferSamples === 2);
ok('xlsx win C: interior bracket [10-2, 20+2] = [8,22]', wC.window.startIdx === 8 && wC.window.endIdx === 22, `[${wC.window.startIdx},${wC.window.endIdx}]`);

// no metadata → one default region over the full trace, bracketed to all spikes
const wbBuf3 = makeXlsx({ trace: xtTrace, spikes: [['spikes'], [1.0], [3.0]] });
const REC3 = loadWorkbook(wbBuf3);
const regs3 = regionsOf(REC3);
ok('xlsx: no metadata → 1 default region spanning full trace', regs3.length === 1 && approx(regs3[0].startS, 0) && approx(regs3[0].endS, 5.0));
ok('xlsx: no-metadata warning present', REC3.warnings.some((w) => w.includes('default region')));
const wD = windowRegion(REC3, regs3[0]);
ok('xlsx: default region brackets to spikes (analyzable)', wD.analyzable === true && wD.spikeCount === 2);

// empty-spikes whole recording → reads fine; every region non-analyzable, no throw
const wbEmpty = makeXlsx({ trace: xtTrace, spikes: [['spikes']], metadata: xtMeta });
const RECe = loadWorkbook(wbEmpty);
ok('xlsx: empty spikes sheet → nSpikes 0, no throw', RECe.meta.nSpikes === 0);
const wEmpty = windowRegion(RECe, RECe.regions[0]);
ok('xlsx: empty-spikes region → non-analyzable, reason distinguishes 0', wEmpty.analyzable === false && wEmpty.reason.includes('(0 spikes)'));

// sheet-name match is case-insensitive (ADR-0019)
const wbCase = makeXlsx({ trace: xtTrace, spikes: xtSpikes, names: { trace: 'TRACE', spikes: 'Spikes' } });
ok('xlsx: sheet names matched case-insensitively', loadWorkbook(wbCase).meta.nROIs === 2);

// adapter: RegionView → loadCsv shape (so the xlsx path feeds the existing readout)
const adapted = regionViewToLoadedRegion(wA, { source: 'syn — A' });
ok('xlsx adapter: loadCsv-shaped (grid/spikeTimes/rois/meta/warnings)', !!adapted.grid && !!adapted.spikeTimes && !!adapted.rois && !!adapted.meta);
ok('xlsx adapter: meta.t0/tEnd from windowed grid edges', approx(adapted.meta.t0, wA.grid.times[0]) && approx(adapted.meta.tEnd, wA.grid.times[wA.grid.n - 1]));
ok('xlsx adapter: meta counts + dt match the window', adapted.meta.nFrames === wA.grid.n && adapted.meta.nROIs === wA.rois.length && approx(adapted.meta.dt, wA.grid.dt));
ok('xlsx adapter: rois[0] preserved as targeted', adapted.rois[0].id === wA.rois[0].id);
ok('xlsx adapter: throws on a non-analyzable region', throws(() => regionViewToLoadedRegion(wB)));

// ── ADR-0035 region protocol windowing ────────────────────────────────────────
// classification by name (baseline / treatment / hiK / full)
ok('proto type: baseline by name', regionType('baseline') === 'baseline' && regionType('  Baseline ') === 'baseline');
ok('proto type: hiK variants (HiK / high K / high K+)', regionType('HiK') === 'hik' && regionType('high K') === 'hik' && regionType('high K+') === 'hik' && regionType('highK') === 'hik');
ok('proto type: treatments (SB222200 / wash) → treatment', regionType('SB222200') === 'treatment' && regionType('wash') === 'treatment');
ok('proto type: synthetic full/whole → full (bypasses windowing)', regionType('(full recording)') === 'full' && regionType('whole') === 'full');
ok('proto constants: defaults 120 / 720 / 1200 s', SOLUTION_DELAY_S === 120 && REGION_MIN_S === 720 && REGION_MAX_S === 1200);

// baseline: last REGION_MAX anchored at END; a long baseline is trimmed from the front
const pbLong = regionAnalysisWindow({ name: 'baseline', startS: 0, endS: 1800 }); // 30 min
ok('proto baseline: takes the last 20 min (anchored at end)', pbLong.winStart === 600 && pbLong.winEnd === 1800 && pbLong.flags.length === 0);
const pbShort = regionAnalysisWindow({ name: 'baseline', startS: 0, endS: 600 }); // 10 min < 12
ok('proto baseline: <12 min flagged but kept (winStart at raw start)', pbShort.winStart === 0 && pbShort.winEnd === 600 && pbShort.analyzable === true && pbShort.flags.length === 1);

// treatment: +2 min delay, then up to 20 min from the delayed start
const ptLong = regionAnalysisWindow({ name: 'SB222200', startS: 1000, endS: 3000 });
ok('proto treatment: delayed start +120, capped at delayed+1200', ptLong.winStart === 1120 && ptLong.winEnd === 2320 && ptLong.flags.length === 0);
const ptShortEnd = regionAnalysisWindow({ name: 'SB222200', startS: 1000, endS: 1500 }); // 500 s window after delay = 380 s < 720
ok('proto treatment: post-delay <12 min flagged, end not extended past raw end', ptShortEnd.winStart === 1120 && ptShortEnd.winEnd === 1500 && ptShortEnd.flags.length === 1);
const ptTooShort = regionAnalysisWindow({ name: 'wash', startS: 1000, endS: 1100 }); // 100 s < 120 s delay
ok('proto treatment: region shorter than the delay → non-analyzable', ptTooShort.analyzable === false && ptTooShort.reason.includes('solution delay'));

// hiK + full: entire period, raw (no delay/cap)
const phik = regionAnalysisWindow({ name: 'high K', startS: 2000, endS: 5000 });
ok('proto hiK: entire period raw (no delay, no cap)', phik.winStart === 2000 && phik.winEnd === 5000 && phik.flags.length === 0);
const pfull = regionAnalysisWindow({ name: '(full recording)', startS: 0, endS: 9999 });
ok('proto full: raw passthrough', pfull.winStart === 0 && pfull.winEnd === 9999);

// user-adjustable overrides flow through
const pOv = regionAnalysisWindow({ name: 'SB222200', startS: 0, endS: 3000 }, { solutionDelayS: 60, regionMaxS: 600 });
ok('proto: custom delay/max honored', pOv.winStart === 60 && pOv.winEnd === 660);

// windowRegion integration: protocol OFF (default) = raw markers, unchanged behavior
const wRaw = windowRegion(REC, { name: 'treatment-ish', startS: 0, endS: 2.5 });
ok('proto integration: windowRegion default (protocol off) uses raw markers', wRaw.analyzable === true && wRaw.spikeCount === 2);
// protocol ON classifies the same synthetic name as a treatment → +delay empties the tiny window
const wProto = windowRegion(REC, { name: 'treatment-ish', startS: 0, endS: 2.5 }, { protocol: true });
ok('proto integration: protocol on delays past the 2.5 s synthetic region → non-analyzable', wProto.analyzable === false && wProto.reason.includes('solution delay'));

// machinery gates — hard errors
ok('xlsx: missing trace sheet throws', throws(() => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(xtSpikes), 'spikes');
  loadWorkbook(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}));
ok('xlsx: missing spikes sheet throws', throws(() => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(xtTrace), 'trace');
  loadWorkbook(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}));
ok('xlsx: non-increasing time throws', throws(() => loadWorkbook(makeXlsx({
  trace: [['time', 'r1'], [0, 1], [0, 2], [0.2, 3]],
  spikes: [['spikes'], [0.1]],
}))));
ok('xlsx: overlapping regions throw', throws(() => loadWorkbook(makeXlsx({
  trace: xtTrace,
  spikes: xtSpikes,
  metadata: [['region', 'start_s', 'end_s'], ['A', 0, 2.5], ['B', 2.0, 4]],
}))));
ok('xlsx: metadata missing required column throws', throws(() => loadWorkbook(makeXlsx({
  trace: xtTrace,
  spikes: xtSpikes,
  metadata: [['region', 'start_s'], ['A', 0]],
}))));

// --- windowed (sub-window) recovery: recoverRegion (ADR-0027) ----------------
// Synthetic recording with TWO disjoint epochs over one shared spike train: epoch
// A is COUPLED (calcium = density ⊗ a known causal kernel), epoch B is DECOUPLED
// (spikes present, trace flat). The whole-recording kernel is then the contaminated
// AVERAGE of the two — exactly the ADR-0027 §2 setup. dt=0.1, 0..120 s (1201 frames).
const RR_DT = 0.1, RR_NF = 1201;
const rrTrace = [['time', 'cell']];
const rrK = (t) => (t >= 0 ? Math.exp(-t / 1.0) - Math.exp(-t / 0.1) : 0); // peak ≈ 0.256 s
const aSpikes = []; for (let t = 11; t < 49; t += 1.3) aSpikes.push(Number(t.toFixed(3))); // ~30 in [10,50]
const bSpikes = []; for (let t = 71; t < 109; t += 1.3) bSpikes.push(Number(t.toFixed(3))); // ~30 in [70,110]
const rrSamp = new Float64Array(RR_NF);
for (const ts of aSpikes) {
  for (let i = 0; i < RR_NF; i++) { const lag = i * RR_DT - ts; if (lag >= 0 && lag < 8) rrSamp[i] += 0.3 * rrK(lag); }
} // epoch B contributes NO calcium (decoupled)
for (let i = 0; i < RR_NF; i++) rrTrace.push([Number((i * RR_DT).toFixed(4)), rrSamp[i]]);
const rrSpikesAoA = [['spikes'], ...[...aSpikes, ...bSpikes].map((t) => [t])];
const rrMeta = [['region', 'start_s', 'end_s'], ['A', 10, 50], ['B', 70, 110]];
const RR = loadWorkbook(makeXlsx({ trace: rrTrace, spikes: rrSpikesAoA, metadata: rrMeta }), { source: 'rr.xlsx' });

const rrWA = windowRegion(RR, RR.regions[0]);
const rrWB = windowRegion(RR, RR.regions[1]);
const recA = recoverRegion(rrWA, { col: 0 });
const recB = recoverRegion(rrWB, { col: 0 });
const recWhole = recoverRegion(windowRegion(RR, { name: 'whole', startS: 0, endS: 120 }), { col: 0 });

// bracketing / subset correctness (the windowRegion §4 bracket, seen through recoverRegion)
ok('recoverRegion: epoch A selects exactly its spikes (subset)', rrWA.spikeCount === aSpikes.length, `got ${rrWA.spikeCount} vs ${aSpikes.length}`);
ok('recoverRegion: ws = round(WIN/dt) = 50', recA.ws === 50, `ws=${recA.ws}`);
ok('recoverRegion: n = window slice length (endIdx-startIdx+1)', recA.n === recA.window.endIdx - recA.window.startIdx + 1);
ok('recoverRegion: buffer = round(1.0/dt) = 10 samples (ADR-0019 §4)', recA.window.bufferSamples === 10);

// recovery returns valid ADR-0009 contracts for BOTH methods
ok('recoverRegion: free-vector kernel is symmetric 2·ws+1, zeroIndex=ws', recA.fv.kernel.samples.length === 2 * recA.ws + 1 && recA.fv.kernel.zeroIndex === recA.ws);
ok('recoverRegion: parametric kernel is symmetric 2·ws+1, zeroIndex=ws', recA.pm.kernel.samples.length === 2 * recA.ws + 1 && recA.pm.kernel.zeroIndex === recA.ws);
ok('recoverRegion: parametric negative-lag half is identically zero (causal)', recA.pm.kernel.samples.slice(0, recA.ws).every((v) => v === 0));

// the four §3 numbers are present and finite on the coupled epoch
ok('recoverRegion §3-1 plausibility: fv peak lag + amp finite', Number.isFinite(recA.fv.peakLagS) && Number.isFinite(recA.fv.peakAmpAdj));
ok('recoverRegion §3-2 reconstruction: fv R² + full-latent R² finite', Number.isFinite(recA.fv.r2) && Number.isFinite(recA.fv.r2Full));
ok('recoverRegion §3-2: full-latent R² ≈ 1 (forward path inverts — machinery sane)', Math.abs(recA.fv.r2Full - 1) < 1e-3, `r2Full=${recA.fv.r2Full}`);
ok('recoverRegion §3-3 stability: λ-sweep present (13 points)', recA.stability && recA.stability.sweep.length === 13);
ok('recoverRegion §3-4 agreement: STA peak + Δlag fields present', 'staPeakLagS' in recA.agreement && 'dLagFvS' in recA.agreement);

// the COUPLED epoch recovers the planted transient; the DECOUPLED one does not
ok('recoverRegion: coupled epoch A parametric peak lag ≈ planted 0.256 s', Math.abs(recA.pm.peakLagS - 0.256) < 0.3, `pmPeak=${recA.pm.peakLagS}`);
ok('recoverRegion: coupled A amplitude ≫ decoupled B (region-local distinct)', recA.fv.peakAmpAdj > 4 * Math.abs(recB.fv.peakAmpAdj), `A=${recA.fv.peakAmpAdj} B=${recB.fv.peakAmpAdj}`);
// ADR-0027 §2: the whole-recording kernel is the CONTAMINATED AVERAGE — its amplitude
// sits below the clean-window A kernel (B's spikes dilute the average). The GAP is signal.
ok('recoverRegion: clean-window A amplitude > whole-recording average (ADR-0027 §2 contamination)', recA.fv.peakAmpAdj > recWhole.fv.peakAmpAdj, `A=${recA.fv.peakAmpAdj} whole=${recWhole.fv.peakAmpAdj}`);

// spike sufficiency is REPORTED, never gated (ADR-0027 §4)
ok('recoverRegion: ~30-spike epoch reported sufficient (default min 20)', recA.sufficiency.sufficient === true && recA.sufficiency.count === aSpikes.length);
ok('recoverRegion: sufficiency flag is advisory (high minSpikes → not sufficient, still recovered)', recoverRegion(rrWA, { minSpikes: 1000 }).sufficiency.sufficient === false);
ok('recoverRegion: a 0-spike span is reported non-analyzable, NOT thrown (ADR-0027 §4)', (() => {
  const r = recoverRegion(windowRegion(RR, { name: 'gap', startS: 55, endS: 58 }), {});
  return r.analyzable === false && r.sufficiency.count === 0 && r.reason.includes('0 spikes');
})());
ok('spikeSufficiency: below floor → not sufficient', spikeSufficiency(5, 0.1, 20).sufficient === false);
ok('spikeSufficiency: at/above floor → sufficient', spikeSufficiency(25, 0.2, 20).sufficient === true);

// --- premise simulation (Tab 0 figure) --------------------------------------
// The model behind the public premise figure. Guarded because the figure makes a
// scientific claim: AP-linked calcium sums linearly from clusters, and the
// AP-independent events must sit where NO spike can explain them. If either stops
// being true the figure quietly starts arguing something else.
{
  const sim = simulatePremise();
  const max = (a) => a.reduce((m, v) => (v > m ? v : m), -Infinity);

  ok('premise-sim: grid matches the declared rate and duration',
    sim.calcium.length === SIM.rateHz * SIM.durationS);
  ok('premise-sim: every cluster holds 1..max APs',
    sim.clusters.every((c) => c.nAps >= 1 && c.nAps <= SIM.maxApsPerCluster));
  ok('premise-sim: spike count equals the sum of cluster sizes',
    sim.spikes.length === sim.clusters.reduce((n, c) => n + c.nAps, 0));
  ok('premise-sim: spikes are sorted ascending',
    sim.spikes.every((t, i) => i === 0 || t >= sim.spikes[i - 1]));

  // Linear summation is the hypothesis the whole tool tests — a k-AP cluster must
  // produce ~k times a single-AP transient, with no special-casing anywhere.
  const peakNear = (arr, atS, winS) => {
    const i0 = Math.max(0, Math.round(atS / sim.dt));
    const i1 = Math.min(arr.length, i0 + Math.round(winS / sim.dt));
    let m = -Infinity;
    for (let i = i0; i < i1; i++) if (arr[i] > m) m = arr[i];
    return m;
  };
  const one = sim.clusters.find((c) => c.nAps === 1);
  const five = sim.clusters.find((c) => c.nAps === 5);
  const p1 = peakNear(sim.apLinked, one.atS, 8);
  const p5 = peakNear(sim.apLinked, five.atS, 10);
  ok('premise-sim: a 1-AP cluster peaks at the per-AP amplitude',
    Math.abs(p1 - SIM.apAmp) < SIM.apAmp * 0.05, `got ${p1.toFixed(4)}`);
  ok('premise-sim: a 5-AP cluster sums well above a 1-AP one',
    p5 > p1 * 3.5 && p5 < p1 * 5.2, `1AP ${p1.toFixed(4)}, 5AP ${p5.toFixed(4)}`);

  // The page says "bursts of one to five" and "once per spike": both must hold for what is DRAWN.
  const seen = [];
  for (const t of sim.spikes) {
    const b = seen[seen.length - 1];
    if (b && t - b[b.length - 1] < 1) b.push(t);
    else seen.push([t]);
  }
  ok('premise-sim: bursts stay separate, so the reader sees as many as the caption counts',
    seen.length === sim.clusters.length && seen.every((b) => b.length <= SIM.maxApsPerCluster),
    `${seen.length} seen, ${sim.clusters.length} declared`);
  ok('premise-sim: every spike lands in its own sample, so each one adds a kernel',
    rasterize(sim.spikes, makeGrid({ sampleRate: SIM.rateHz, duration: SIM.durationS }), { amplitudeMode: 'unit' }).collisions === 0);

  // What Tab 0 says recovery does with this trace: a believable kernel, and a collapsed fit.
  {
    const grid = makeGrid({ sampleRate: SIM.rateHz, duration: SIM.durationS });
    const run = (samples) => recoverRegion({ name: 'premise', grid, rois: [{ samples }], spikeTimes: sim.spikes }, { stability: false });
    const dirty = run(sim.calcium);
    const clean = run(sim.calcium.map((v, i) => v - sim.apIndependent[i]));
    const r2s = `with: fv ${dirty.fv.r2.toFixed(3)}, pm ${dirty.pm.r2.toFixed(3)}; without: fv ${clean.fv.r2.toFixed(3)}, pm ${clean.pm.r2.toFixed(3)}`;
    ok('premise-sim: with the three events, the kernel explains about a quarter of the variance',
      [dirty.fv.r2, dirty.pm.r2].every((r) => r > 0.2 && r < 0.3), r2s);
    ok('premise-sim: without them, it explains more than 90%',
      [clean.fv.r2, clean.pm.r2].every((r) => r > 0.9), r2s);
    // "Most of the difference is the slow event": take out that one alone.
    const g = sim.independentEvents.filter((e) => e.shape === 'slow');
    const slowOnly = apIndependentTrace(grid, g);
    const noSlow = run(sim.calcium.map((v, i) => v - slowOnly[i]));
    ok('premise-sim: the slow event alone accounts for most of the lost variance',
      ['fv', 'pm'].every((m) => noSlow[m].r2 - dirty[m].r2 > 0.6 * (clean[m].r2 - dirty[m].r2)),
      `without the slow one: fv ${noSlow.fv.r2.toFixed(3)}, pm ${noSlow.pm.r2.toFixed(3)}`);
    ok('premise-sim: the kernel itself still peaks near the true time and height',
      [dirty.fv, dirty.pm].every((m) => Math.abs(m.peakLagS - 0.6) <= 0.25 && Math.abs(m.peakAmp / SIM.apAmp - 1) < 0.2),
      `fv ${dirty.fv.peakLagS}/${dirty.fv.peakAmp}, pm ${dirty.pm.peakLagS}/${dirty.pm.peakAmp}`);
  }

  // The figure's entire argument: these events have no spike under them.
  const clear = sim.independentEvents.every((e) =>
    sim.spikes.every((t) => Math.abs(t - e.atS) > 4 * SIM.tauDecay));
  ok('premise-sim: every AP-independent event sits clear of all spikes', clear);
  ok('premise-sim: the AP-independent peak exceeds any AP-linked one',
    max(sim.apIndependent) > max(sim.apLinked),
    `indep ${max(sim.apIndependent).toFixed(4)} vs linked ${max(sim.apLinked).toFixed(4)}`);
  ok('premise-sim: calcium is the sum of both sources plus noise',
    sim.calcium.every((v, i) =>
      Math.abs(v - (sim.apLinked[i] + sim.apIndependent[i])) < SIM.sigma * 8));

  // Byte-stability: the figure is regenerated from this, so a drifting seed would
  // silently change a published image.
  const again = simulatePremise();
  ok('premise-sim: seeded output is reproducible',
    again.spikes.join(',') === sim.spikes.join(',') &&
    again.calcium.every((v, i) => v === sim.calcium[i]));
}

{
  const sim = simulatePremise();
  // Two DISTINCT morphologies, neither matching the AP-linked transient. The figure's
  // claim is that these are not the same process, so shape is load-bearing: if the
  // narrow one stopped being symmetric or the slow one stopped trailing, the figure
  // would quietly start arguing something weaker.
  {
    const halfWidths = (atS) => {
      const i0 = Math.round(atS / sim.dt);
      let pk = -Infinity, ipk = i0;
      for (let i = Math.max(0, i0 - 200); i < Math.min(sim.apIndependent.length, i0 + 600); i++) {
        if (sim.apIndependent[i] > pk) { pk = sim.apIndependent[i]; ipk = i; }
      }
      let up = 0, dn = 0;
      for (let i = ipk; i >= 0; i--) if (sim.apIndependent[i] < pk / 2) { up = (ipk - i) * sim.dt; break; }
      for (let i = ipk; i < sim.apIndependent.length; i++) if (sim.apIndependent[i] < pk / 2) { dn = (i - ipk) * sim.dt; break; }
      return { up, dn };
    };
    ok('premise-sim: every event names a defined shape',
      sim.independentEvents.every((e) => EVENT_SHAPES[e.shape] !== undefined));

    const narrow = sim.independentEvents.find((e) => e.shape === 'narrow');
    const slow = sim.independentEvents.find((e) => e.shape === 'slow');
    ok('premise-sim: both morphologies are present', narrow !== undefined && slow !== undefined);

    const hn = halfWidths(narrow.atS);
    const hs = halfWidths(slow.atS);
    ok('premise-sim: the narrow event is near-symmetric',
      hn.dn / hn.up < 1.35 && hn.dn / hn.up > 0.75, `up ${hn.up}s / down ${hn.dn}s`);
    ok('premise-sim: the narrow event is brief',
      hn.up + hn.dn < 4, `full width at half max ${(hn.up + hn.dn).toFixed(1)}s`);
    ok('premise-sim: the slow event decays far longer than it rises',
      hs.dn / hs.up > 3, `up ${hs.up}s / down ${hs.dn}s`);
    ok('premise-sim: the slow event outlasts the narrow one several times over',
      hs.dn > hn.dn * 4, `slow ${hs.dn}s vs narrow ${hn.dn}s`);
  }
}

// --- AP-independent mixing (the per-tab slider's model) ---------------------
// The slider claims something specific at each end — 0: every sample is calcium a
// kernel explains; 1: none of it is — and something specific in between: events
// ACCUMULATE where no spike can account for them. Each of those is a testable
// property, and each is load-bearing: an event that lands on a spike is not a
// demonstration of AP-independent calcium, it is a demonstration of a big response.
{
  const grid = makeGrid({ sampleRate: 10, duration: 300 });
  const spikes = [];
  for (let t = 12; t < 295; t += 9.7) spikes.push(round2(t)); // regular-ish 0.1 Hz train
  const raster = rasterize(spikes, grid);
  const apKernel = buildKernel('calcium', { tauRise: 0.2, tauDecay: 0.4 }, grid.dt, 0.1);
  const apLinked = convolveOnGrid(raster.samples, grid, apKernel).samples.slice(0, grid.n);
  const mixed = (m, opts) => mixApIndependent(apLinked, grid, spikes, m, opts);

  // --- the two ends of the slider ---
  const at0 = mixed(0);
  ok('ap-independent: mix 0 leaves the trace untouched',
    at0.samples === apLinked && at0.events.length === 0 && at0.share === 0);

  const at1 = mixed(1);
  let apLeft = 0;
  for (let i = 0; i < grid.n; i++) apLeft += Math.abs(at1.samples[i] - at1.apIndependent[i]);
  ok('ap-independent: mix 1 leaves NO AP-linked calcium — the spikes explain nothing',
    apLeft === 0 && at1.share === 1);

  // --- events accumulate, and only accumulate ---
  const counts = [0, 0.1, 0.25, 0.5, 0.75, 1].map((m) => mixed(m).events.length);
  ok('ap-independent: event count is non-decreasing in mix',
    counts.every((c, i) => i === 0 || c >= counts[i - 1]), counts.join(' → '));
  ok('ap-independent: mix 1 places the declared density',
    counts[counts.length - 1] === Math.round((AP_INDEPENDENT_DEFAULTS.ratePerMin * 300) / 60),
    `${counts[counts.length - 1]} events in 5 min`);

  // Dragging the slider must never RESHUFFLE what is already on screen — an event that
  // jumped or changed height as a later one arrived would read as the slider editing the
  // past. Times and amplitudes are keyed to rank, so the earlier set is a prefix.
  const early = mixed(0.5).events;
  const later = mixed(1).events;
  const stable = early.every((e) =>
    later.some((f) => f.atS === e.atS && approx(f.amp, e.amp, 1e-12) && f.shape === e.shape));
  ok('ap-independent: raising the mix only ADDS events — it never moves the existing ones', stable);

  // --- the newest event fades in, so the slider is continuous, not a staircase ---
  const fractional = mixed(0.55).events.filter((e) => e.weight > 0 && e.weight < 1);
  ok('ap-independent: at most one event is mid-fade at any slider position',
    fractional.length <= 1, `${fractional.length} fractional`);
  {
    const a = mixed(0.30).samples, b = mixed(0.31).samples;
    let worst = 0;
    for (let i = 0; i < grid.n; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
    ok('ap-independent: a 0.01 slider step never jumps the trace by a whole event',
      worst < 0.05, `worst step ${worst.toFixed(4)} dF/F₀`);
  }

  // --- placement: no spike may be able to explain an event ---
  {
    const p = AP_INDEPENDENT_DEFAULTS;
    const worst = Math.min(
      ...at1.events.map((e) => Math.min(...spikes.map((t) => Math.abs(t - e.atS)))),
    );
    ok('ap-independent: every event onset sits in a spike-free stretch',
      worst >= Math.min(p.settleAfterSpikeS, p.clearBeforeSpikeS), `nearest spike ${worst.toFixed(2)}s`);
    // Best-first: the FIRST event the slider brings in is the least ambiguous one there is.
    const ranked = candidateOnsets(spikes, { t0: 0, tEnd: 300 }, p);
    ok('ap-independent: candidate onsets are ranked by clearance, best first',
      ranked.every((c, i) => i === 0 || c.clearanceS <= ranked[i - 1].clearanceS));
    ok('ap-independent: a spike-free window is one long stretch, not zero',
      candidateOnsets([], { t0: 0, tEnd: 300 }, p).length > 1);
  }

  // --- modeled on _80: big, and the wrong shape ---
  {
    const ref = referenceAmplitude(apLinked);
    const [lo, hi] = AP_INDEPENDENT_DEFAULTS.ampRange;
    ok('ap-independent: events are _80-scaled — every one taller than the AP-linked events',
      at1.events.every((e) => e.amp >= lo * ref && e.amp <= hi * ref) && lo > 1,
      `ref ${ref.toFixed(3)} dF/F₀`);
    ok('ap-independent: both _80 morphologies are in play by the second event',
      new Set(mixed(0.25).events.map((e) => e.shape)).size === 2);
    ok('ap-independent: every event names a defined shape',
      at1.events.every((e) => AP_INDEPENDENT_SHAPES[e.shape] !== undefined));
  }

  // --- what the slider is FOR: the spike train stops explaining the trace ---
  {
    const corr = (a, b) => {
      let ma = 0, mb = 0;
      for (let i = 0; i < grid.n; i++) { ma += a[i]; mb += b[i]; }
      ma /= grid.n; mb /= grid.n;
      let num = 0, va = 0, vb = 0;
      for (let i = 0; i < grid.n; i++) {
        const x = a[i] - ma, y = b[i] - mb;
        num += x * y; va += x * x; vb += y * y;
      }
      return num / Math.sqrt(va * vb);
    };
    const rs = [0, 0.25, 0.5, 0.75, 1].map((m) => corr(apLinked, mixed(m).samples));
    ok('ap-independent: correlation with the AP-linked truth falls monotonically',
      rs.every((r, i) => i === 0 || r < rs[i - 1]), rs.map((r) => r.toFixed(2)).join(' → '));
    ok('ap-independent: at mix 1 the truth is uncorrelated with what is measured',
      Math.abs(rs[rs.length - 1]) < 0.2, rs[rs.length - 1].toFixed(3));
  }

  // --- reproducibility + the loaded-data path ---
  ok('ap-independent: seeded output is reproducible',
    mixed(0.4).samples.every((v, i) => v === mixed(0.4).samples[i]));
  ok('ap-independent: a different seed places different events',
    mixed(0.4, { seed: 99 }).events[0].amp !== mixed(0.4).events[0].amp);
  {
    // A loaded ROI column carries NaN gaps and an arbitrary baseline; both must survive.
    const withGaps = Float64Array.from(apLinked);
    withGaps[100] = NaN;
    const r = mixApIndependent(withGaps, grid, spikes, 0.5);
    ok('ap-independent: NaN gaps in a loaded column stay gaps', Number.isNaN(r.samples[100]));

    const spiky = Float64Array.from(apLinked);
    spiky[7] = 50; // one artifact sample
    ok('ap-independent: the reference amplitude ignores a single outlier',
      approx(referenceAmplitude(spiky), referenceAmplitude(apLinked), 1e-9));
  }

  // --- timescale: the same model in a 30-second game round ---
  // The challenge rounds run 30–60 s with sub-second kernels. At timescale 1 the model is
  // unusable there — nothing gets PLACED (a 5 s pre-onset clearance rejects every gap a
  // fast round has) and what would be placed is not an EVENT but a baseline shift (the slow
  // morphology trails for ~86 s). Both failures are silent, so both are pinned.
  {
    const fast = makeGrid({ sampleRate: 10, duration: 30 });
    const fastSpikes = [2, 5, 5.3, 9, 14, 14.25, 14.5, 20, 26];
    const fastLinked = convolveOnGrid(
      rasterize(fastSpikes, fast).samples,
      fast,
      buildKernel('calcium', { tauRise: 0.1, tauDecay: 0.4 }, fast.dt, 0.1),
    ).samples.slice(0, fast.n);
    const opts = { timescale: 0.4 / 2.7, ratePerMin: 5 };

    ok('ap-independent: at timescale 1 a 30 s round can place nothing',
      mixApIndependent(fastLinked, fast, fastSpikes, 1).events.length === 0);
    const scaled = mixApIndependent(fastLinked, fast, fastSpikes, 1, opts);
    ok('ap-independent: a scaled timescale places events in that same round',
      scaled.events.length > 0, `${scaled.events.length} events`);
    ok('ap-independent: scaled events still sit clear of every spike',
      scaled.events.every((e) => Math.min(...fastSpikes.map((t) => Math.abs(t - e.atS))) >=
        AP_INDEPENDENT_DEFAULTS.settleAfterSpikeS * opts.timescale - 1e-9));

    // The slow morphology has to still BE an event: bounded, and over well inside the round.
    const slowOnly = apIndependentTrace(fast, [{ atS: 10, amp: 0.2, shape: 'slow' }], opts);
    let last = 0;
    for (let i = 0; i < slowOnly.length; i++) if (slowOnly[i] > 0.2 * 0.05) last = i;
    ok('ap-independent: a scaled slow event ends inside the round, not past it',
      last * fast.dt < 25, `still elevated at ${(last * fast.dt).toFixed(1)}s of 30s`);
    ok('ap-independent: an explicit clearance overrides timescale rather than scaling twice',
      apIndependentEvents({ t0: 0, tEnd: 30 }, fastSpikes, 1, 0.1,
        { ...opts, clearBeforeSpikeS: 9 }).length <
      apIndependentEvents({ t0: 0, tEnd: 30 }, fastSpikes, 1, 0.1, opts).length);
  }

  // Stamping is convolution with an impulse: one event at t reproduces its own shape.
  {
    const e = [{ atS: 50, amp: 0.2, shape: 'narrow' }];
    const trace = apIndependentTrace(grid, e);
    let pk = 0, ipk = 0;
    for (let i = 0; i < trace.length; i++) if (trace[i] > pk) { pk = trace[i]; ipk = i; }
    ok('ap-independent: an event peaks at its stated amplitude, at its stated time',
      approx(pk, 0.2, 1e-9) && approx(grid.times[ipk], 50, grid.dt));
  }
}

function round2(v) {
  return Math.round(v * 100) / 100;
}

// --- touch zoom arithmetic (zoom.js, ported from HHhero) ---------------------
{
  const { clampView, pinchView, isFull } = await import('./zoom.js');
  const full = [0, 100];
  const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  ok('zoom: clamp keeps a view inside the full range', near(clampView([-10, 20], full, 1), [0, 30]));
  ok('zoom: clamp never wider than the full range', near(clampView([-50, 150], full, 1), [0, 100]));
  ok('zoom: clamp never narrower than minSpan', near(clampView([40, 40.1], full, 2), [40, 42]));
  ok('zoom: pinch 2x about the middle halves the span around it',
    near(pinchView(full, full, 0.5, 0.5, 2, 1), [25, 75]));
  ok('zoom: pinch keeps the point under the fingers under them',
    near(pinchView(full, full, 0.2, 0.2, 4, 1), [15, 40]));
  ok('zoom: one-finger pan (ratio 1) shifts the view by the finger travel',
    near(pinchView([20, 40], full, 0.5, 0.25, 1, 1), [25, 45]));
  ok('zoom: a pan at full range goes nowhere', near(pinchView(full, full, 0.2, 0.8, 1, 1), full));
  ok('zoom: pinching out past full stops at full', isFull(pinchView([20, 40], full, 0.5, 0.5, 0.01, 1), full));
}

// --- STA on the kernel's lag grid (Tab 2's overlays) ------------------------
// The STA must land at its own lag whatever window it was computed with: Tab 2 drew a ±2 s STA
// as if it were ±1 s, one second late, on every multi-region recording.
{
  const dt = 0.1, ws = 50;
  for (const w of [1, 2, 3]) {
    const n = Math.round(w / dt);
    const samples = new Array(2 * n + 1).fill(0);
    samples[n + 3] = 1; // a peak at +0.3 s
    const on = staOntoKernel({ samples }, 2 * ws + 1, ws);
    ok(`sta: a ±${w} s STA peaking at +0.3 s is drawn at +0.3 s`, on.indexOf(1) === ws + 3, `index ${on.indexOf(1) - ws}`);
  }
  ok('sta: an empty STA draws nothing', staOntoKernel({ empty: true }, 11, 5).every((v) => v === null));
}

// --- summary ----------------------------------------------------------------
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
