// Dump the simulated premise recording to JSON for the figure renderer.
//
//   node scripts/dataset-summary/emit_premise_sim.mjs [out.json]
//
// The MODEL lives in src/lib/core/premise-sim.js and is written in JS on purpose: it is
// built from the same rasterize/buildKernel/convolve/addAWGN primitives the app itself
// uses, so the simulation cannot drift from the tool it illustrates. This script
// adds no math of its own: the recoveries in `fit` are the app's recoverRegion().
//
// Output is synthetic and carries no recorded data, so unlike the real-trace export it is
// safe anywhere. Default target is darkroom/ purely because it is a build intermediate.

import { writeFileSync } from 'node:fs';
import { simulatePremise, SHADE_S } from '../../src/lib/core/premise-sim.js';
import { apIndependentTrace } from '../../src/lib/core/ap-independent.js';
import { recoverRegion } from '../../src/lib/core/region-recovery.js';
import { buildKernel } from '../../src/lib/core/kernels.js';
import { makeGrid } from '../../src/lib/core/timebase.js';

const out = process.argv[2] || 'darkroom/premise_sim.json';
const s = simulatePremise();

const round = (v, dp) => {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
};

// What Tab 2's default method (free-vector, its default settings) returns on this trace, for
// premise_fit_figure.py. The recovery is the app's own.
const grid = makeGrid({ sampleRate: s.params.rateHz, duration: s.params.durationS });
const recover = (samples) =>
  recoverRegion({ name: 'premise', grid, rois: [{ samples }], spikeTimes: s.spikes }, { stability: false }).fv;
const fv = recover(s.calcium);
const trueK = buildKernel('calcium', { tauRise: s.params.tauRise, tauDecay: s.params.tauDecay }, s.dt, s.params.apAmp);
const lag = Array.from(fv.kernel.times, (v) => round(v, 3));
const fit = {
  lag,
  kernel: Array.from(fv.kernel.samples, (v) => round(v, 6)),
  trueKernel: lag.map((_, i) => round(trueK.samples[i - fv.kernel.zeroIndex + trueK.zeroIndex] ?? 0, 6)),
  recon: fv.reconTrace.map((v) => round(v, 5)),
  r2: fv.r2,
  r2NoSlow: (() => {
    const slow = apIndependentTrace(grid, s.independentEvents.filter((e) => e.shape === 'slow'));
    return recover(s.calcium.map((v, i) => v - slow[i])).r2;
  })(),
  r2Clean: recover(s.calcium.map((v, i) => v - s.apIndependent[i])).r2,
};

writeFileSync(
  out,
  JSON.stringify({
    synthetic: true,
    note: 'Simulated recording — no real data. See src/lib/core/premise-sim.js.',
    t0: round(s.times[0], 4),
    dt: round(s.dt, 6),
    n: s.calcium.length,
    calcium: Array.from(s.calcium, (v) => round(v, 5)),
    apLinked: Array.from(s.apLinked, (v) => round(v, 5)),
    apIndependent: Array.from(s.apIndependent, (v) => round(v, 5)),
    spikes: s.spikes,
    clusters: s.clusters,
    independentEvents: s.independentEvents,
    shadeS: SHADE_S,
    fit,
    params: {
      tauRise: s.params.tauRise,
      tauDecay: s.params.tauDecay,
      apAmp: s.params.apAmp,
      sigma: s.params.sigma,
      rateHz: s.params.rateHz,
    },
  }),
);

const nAps = s.spikes.length;
const sizes = s.clusters.reduce((m, c) => ((m[c.nAps] = (m[c.nAps] || 0) + 1), m), {});
console.log(
  `${out}  (${s.calcium.length} samples @ ${s.params.rateHz} Hz, ` +
    `${nAps} APs in ${s.clusters.length} clusters ${JSON.stringify(sizes)}, ` +
    `${s.independentEvents.length} AP-independent events)`,
);
