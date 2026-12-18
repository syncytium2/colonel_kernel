// Kernel report, step 2 of 3: the pre-AP excursion of each BASELINE kernel in kernels.json against two
// shifted-spike nulls. Unchanged in what it computes from darkroom figure_scripts/pre_ap_null.mjs (2026-12-02).
//   excursion = mean kernel over [-1, -0.3) s  minus  mean over [-5, -2) s, two-sided.
//   Null A: whole AP train circularly shifted by 20 s .. T-20 s (500 shifts): alignment destroyed entirely.
//   Null B: shifted by +/-10 .. +/-40 s (200 shifts): keeps co-variation slower than ~10-40 s, breaks AP-level timing.
// The null recovers with the closed-form FFT (core/deconvolve.js), masked frames set to 0, for the real
// train and every shifted one alike; `excursionPage` is the page's own kernel (kernels.json's estimator) for comparison.
//
// usage: node scripts/kernel-report/pre_ap_null.mjs <kernels.json> <out null.json> [--only-accepted]
//   Default: every analyzable baseline kernel. --only-accepted: only those whose verdict is 'accept'.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseLabRecording } from '../../src/lib/lab/recording.js';
import { analyzeVariants } from '../../src/lib/lab/compare.js';
import { oneRoi } from '../../src/lib/lab/oneRoi.js';
import { recoverKernel, nextPow2 } from '../../src/lib/core/deconvolve.js';
import { rasterize } from '../../src/lib/core/rasterize.js';
import { gridFromTimeColumn } from '../../src/lib/core/timebase.js';

const args = process.argv.slice(2);
const onlyAccepted = args.includes('--only-accepted');
const [KJ, OUT] = args.filter((a) => !a.startsWith('--'));
if (!OUT) {
  console.error('usage: node pre_ap_null.mjs <kernels.json> <out null.json> [--only-accepted]');
  process.exit(2);
}
const kj = JSON.parse(readFileSync(KJ, 'utf8'));
const PARAMS = { near: [-1, -0.3], far: [-5, -2], nA: 500, shiftA: '20 s .. T-20 s', nB: 200, shiftB: '+/-10 .. +/-40 s', lambda: kj.settings.lambda, extraction: kj.settings.variant, window: `first window of kernels.json (${kj.settings.windows ?? 'periods'})`, cells: onlyAccepted ? 'verdict accept' : 'every analyzable baseline kernel' };
const cells = kj.cells.filter((c) => c.windows[0]?.analyzable && (!onlyAccepted || c.verdict.kernel === 'accept'));

const avg = (k, a, b) => {
  let s = 0;
  let n = 0;
  k.samples.forEach((v, i) => {
    const t = (i - k.zeroIndex) * k.dt;
    if (t >= a - 1e-9 && t < b - 1e-9 && Number.isFinite(v)) {
      s += v;
      n++;
    }
  });
  return s / n;
};
const exc = (k) => avg(k, ...PARAMS.near) - avg(k, ...PARAMS.far);
const q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))];
const test = (real, nul) => {
  const s = [...nul].sort((x, y) => x - y);
  const med = q(s, 0.5);
  const ext = nul.filter((x) => Math.abs(x - med) >= Math.abs(real - med)).length;
  return { median: med, lo95: q(s, 0.025), hi95: q(s, 0.975), p: (ext + 1) / (nul.length + 1) };
};
const f = (x) => (x * 1e3).toFixed(2).padStart(6);
const results = {};
for (const c of cells) {
  const rec = await parseLabRecording(readFileSync(path.join(kj.klabFolder, c.file), 'utf8'));
  const one = oneRoi(rec, rec.targetIndex ?? 0);
  // The baseline window kernels.json was recovered on (its first window: the reviewed baseline, e.g.
  // "baseline pairs20"), not the file's first period: the two differ wherever baseline is longer than
  // the reviewed window (2026-12-18).
  const w = c.windows[0];
  const r = analyzeVariants(one, { roiIndex: 0, startS: w.startS, endS: w.endS, lambda: PARAMS.lambda, fvMode: kj.settings.fvMode });
  const v = r.variants.find((x) => x.id === PARAMS.extraction);
  const n = r.times.length;
  const N = nextPow2(n);
  const tp = new Float64Array(N);
  for (let i = 0; i < n; i++) tp[i] = Number.isFinite(v.samples[i]) ? v.samples[i] : 0;
  const grid = gridFromTimeColumn(r.times);
  grid.dt = rec.dt;
  grid.sampleRate = 1 / rec.dt;
  const t0 = r.times[0];
  const T = r.times[n - 1] - t0;
  const rk = (sp) => {
    const sd = new Float64Array(N);
    sd.set(rasterize(sp, grid, { amplitudeMode: 'binned-count', preFirstBin: 'keep' }).samples);
    return recoverKernel(tp, sd, { windowSamples: Math.round(5 / rec.dt), dt: rec.dt, lambda: PARAMS.lambda });
  };
  const shift = (sh) => Array.from(r.spikeTimes, (t) => t0 + ((((t - t0 + sh) % T) + T) % T)).sort((a, b) => a - b);
  const page = exc(v.fv.kernel);
  const real = exc(rk(Array.from(r.spikeTimes)));
  const A = [];
  for (let m = 0; m < PARAMS.nA; m++) A.push(exc(rk(shift(20 + ((T - 40) * m) / (PARAMS.nA - 1)))));
  const B = [];
  for (let m = 0; m < PARAMS.nB / 2; m++) {
    const s = 10 + (30 * m) / (PARAMS.nB / 2 - 1);
    B.push(exc(rk(shift(s))));
    B.push(exc(rk(shift(-s))));
  }
  const a = test(real, A);
  const b = test(real, B);
  results[c.id] = { nSpikes: r.spikeTimes.length, T, masked: r.masked.nFrames, excursionPage: page, excursion: real, A: a, B: b };
  console.log(`${c.id} APs ${String(r.spikeTimes.length).padStart(4)} T ${T.toFixed(0)}s masked ${r.masked.nFrames} | exc page ${f(page)} rebuilt ${f(real)} | A med ${f(a.median)} 95% [${f(a.lo95)},${f(a.hi95)}] p ${a.p.toFixed(3)} | B med ${f(b.median)} 95% [${f(b.lo95)},${f(b.hi95)}] p ${b.p.toFixed(3)}`);
}
writeFileSync(OUT, JSON.stringify({ params: PARAMS, kernels: path.resolve(KJ), results }, null, 1));
console.log('wrote', OUT);
