// Kernel report, step 1 of 3: recover each recording's target-ROI kernel and STA in its first regions
// (baseline, treatment 1, treatment 2), with the lab page's own code, and write the numbers the report draws.
// Data never enters the repository: inputs are read from, and outputs written to, folders given on the
// command line (put outputs in a dated darkroom folder).
//
// usage: node scripts/kernel-report/kernel_extract.mjs <klab folder> <out kernels.json>
//          [--fv finite|hide|fft-flagged] [--regions N] [--verdicts <kernel_review.tsv> | --verdicts none]
//          [--windows reviewed|periods]
//   --fv        free-vector under a mask (default finite, the page default). Unmasked windows are unaffected.
//   --regions   how many windows, in key order, from the first (default 3: baseline, treat1, treat2).
//   --verdicts  default: kernel_review.tsv in the klab folder if there is one, else none.
//   --windows   reviewed (default): the windows the review page shows (studies.js keyedRecording): the
//               producer's delayed windows, pairs20 or 20min, cut to baseline, treat1, treat2 = gabazine.
//               A keyed file without them is REFUSED (its treatment windows would include the wash-in).
//               periods: the bare db4 solution periods, no solution delay (the pre-2026-12-18 behaviour).
// Fixed, as on the review page: producer dF/F0 ('file-dff'), lambda 0.002, kernel +/-5 s, ROI = the file's target ROI.
//
// From darkroom figure_scripts/kernel_extract.mjs (2026-12-02), which drew the baseline only and read the code
// from a separate checkout. This one reads the code it sits beside and records that commit.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLabRecording } from '../../src/lib/lab/recording.js';
import { analyzeVariants, analysisWindows } from '../../src/lib/lab/compare.js';
import { oneRoi } from '../../src/lib/lab/oneRoi.js';
import { parseVerdicts } from '../../src/lib/lab/verdicts.js';
import { keyedRecording, REVIEW_REGIMES } from '../../src/lib/lab/studies.js';

const USAGE = 'usage: node kernel_extract.mjs <klab folder> <out kernels.json> [--fv finite|hide|fft-flagged] [--regions N] [--verdicts <tsv>|none] [--windows reviewed|periods]';
const argv = process.argv.slice(2);
const pos = [];
const opt = { fv: 'finite', regions: '3', verdicts: '', windows: 'reviewed' };
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith('--')) {
    const k = argv[i].slice(2);
    if (!(k in opt) || i + 1 >= argv.length) {
      console.error(USAGE);
      process.exit(2);
    }
    opt[k] = argv[++i];
  } else pos.push(argv[i]);
}
const [DIR, OUT] = pos;
const NREG = Number(opt.regions);
if (!DIR || !OUT || !['finite', 'hide', 'fft-flagged'].includes(opt.fv) || !(NREG >= 1) || !['reviewed', 'periods'].includes(opt.windows)) {
  console.error(USAGE);
  process.exit(2);
}
const LAMBDA = 0.002;
const VARIANT = 'file-dff';
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const git = (cmd) => {
  try {
    return execSync('git ' + cmd, { cwd: repo, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
};
const commit = git('rev-parse HEAD');
const dirty = !!git('status --porcelain -- src/lib/lab src/lib/core scripts/kernel-report');

const vPath = opt.verdicts === 'none' ? null : opt.verdicts || (existsSync(path.join(DIR, 'kernel_review.tsv')) ? path.join(DIR, 'kernel_review.tsv') : null);
const vText = vPath ? readFileSync(vPath, 'utf8') : '';
const log = vPath ? parseVerdicts(vText) : [];
const last = (id, w) => log.filter((r) => r.slice_id === id && r.window === w).at(-1)?.verdict ?? 'none';
const clean = (a) => (a ? Array.from(a, (x) => (Number.isFinite(x) ? x : null)) : []);

const cells = [];
for (const file of readdirSync(DIR).filter((x) => x.endsWith('.klab.json')).sort()) {
  const text = readFileSync(path.join(DIR, file), 'utf8');
  const rec = await parseLabRecording(text);
  const head = JSON.parse(text, (k, v) => (k === 'b64' ? undefined : v)); // spikes.source and provenance, verbatim
  const roi = rec.targetIndex ?? 0;
  const one = oneRoi(rec, roi);
  // The windows: the review page's (reviewed) or the bare periods. A keyed file the page would show on
  // its periods (no pairs20/20min windows) is refused here rather than reported with the wash-in.
  const keyed = opt.windows === 'reviewed' ? keyedRecording(rec) : rec;
  if (opt.windows === 'reviewed' && keyed.keyed && !keyed.timing) {
    console.error(`${file}: no ${REVIEW_REGIMES.join(' or ')} windows, so its treatment windows would include the solution delay. Use the re-sent _timing_ export, or --windows periods to report the bare periods.`);
    process.exit(1);
  }
  const wins = analysisWindows(keyed).slice(1, 1 + NREG);
  const cell = {
    id: rec.sliceId,
    file,
    roi: rec.rois[roi].label,
    dt: rec.dt,
    klabSha256: sha(text),
    spikeSource: head.spikes?.source ?? null,
    provenance: head.provenance ?? null,
    timing: opt.windows === 'reviewed' ? keyed.timing ?? 'periods (file in no study)' : 'periods',
    // The first window's (baseline's) verdicts, as before; every window carries its own below.
    verdict: { kernel: last(rec.sliceId, wins[0]?.name), sta: last(rec.sliceId, `${wins[0]?.name} [STA]`) },
    windows: [],
  };
  for (const w of wins) {
    const r = analyzeVariants(one, { roiIndex: 0, startS: w.startS, endS: w.endS, lambda: LAMBDA, fvMode: opt.fv });
    const v = r.variants.find((x) => x.id === VARIANT);
    const out = {
      name: w.name, period: w.period ?? w.name, startS: w.startS, endS: w.endS,
      verdict: { kernel: last(rec.sliceId, w.name), sta: last(rec.sliceId, `${w.name} [STA]`) },
      nSpikes: r.spikeTimes.length, maskedFrames: r.masked.nFrames, analyzable: !!v?.analyzable, reason: v?.analyzable ? '' : v?.reason ?? 'no producer dF/F0',
    };
    if (v?.analyzable) {
      Object.assign(out, {
        lag: clean(v.fv.kernel.times),
        k: clean(v.fv.kernel.samples),
        kPeak: v.fv.peakAmp,
        kLag: v.fv.peakLagS,
        acausal: v.fv.acausalRatio,
        r2: v.fv.r2,
        staLag: v.sta && !v.sta.empty ? clean(v.sta.times) : [],
        s: v.sta && !v.sta.empty ? clean(v.sta.samples) : [],
        staN: v.sta?.nAccepted ?? 0,
        staEvents: v.sta?.nEvents ?? 0,
      });
    }
    cell.windows.push(out);
    console.log([cell.id, cell.roi, w.name.padEnd(16), out.verdict.kernel.padEnd(7), 'APs', String(out.nSpikes).padStart(5), 'masked', String(out.maskedFrames).padStart(5), out.analyzable ? `peak ${out.kPeak.toFixed(4)} lag ${out.kLag.toFixed(1)} STA ${out.staN}/${out.staEvents}` : out.reason].join(' '));
  }
  cells.push(cell);
}
writeFileSync(
  OUT,
  JSON.stringify({
    created: new Date().toISOString(),
    klabFolder: path.resolve(DIR),
    settings: { variant: VARIANT, lambda: LAMBDA, kernelHalfWidthS: 5, fvMode: opt.fv, regions: NREG, windows: opt.windows, reviewRegimes: REVIEW_REGIMES },
    code: { repo: 'colonel_kernel', commit, dirty },
    verdicts: vPath ? { file: path.resolve(vPath), sha256: sha(vText), lines: log.length } : null,
    cells,
  }),
);
console.log('wrote', OUT, commit ? `(code ${commit.slice(0, 7)}${dirty ? ', UNCOMMITTED changes' : ''})` : '(code commit unknown)');
