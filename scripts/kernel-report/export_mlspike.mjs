// Kernel report, export for jsMLspike: every REVIEWED window kernel in one or more kernels.json files (from
// kernel_extract.mjs), in the input shape of jsMLspike's Stage 1 (tools/ground_truth/stage1_fit.py: cells[] with
// kernels.dff.fv {times, samples}), so each can be translated into MLspike's a, tau, ton and a setting judged against it.
//
// One cell per recording x window, not per recording: a cell carries `window` (e.g. "treat1 pairs20"), the solution
// `period` it sits in, its bounds, and the human verdicts on its kernel and STA from kernel_review.tsv. Every reviewed
// kernel is exported with its verdict, rejected and unsure included (Tony, 2026-12-18: "all reviewed, verdict on each");
// the reader filters. A window with no kernel verdict, or no kernel (fewer than 2 APs), is not exported; the
// `left_out` list names each one and why, so nothing goes missing unseen.
//
// Kernels only: no traces, spike times or per-sample dumps of the recording (FOUNDATIONS §6; CLAUDE.md data hygiene).
// Write to a dated darkroom folder, never into this repository.
//
// usage: node scripts/kernel-report/export_mlspike.mjs <out.json> <kernels.json> [<kernels.json> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { studyOf } from '../../src/lib/lab/studies.js';

const [OUT, ...INS] = process.argv.slice(2);
if (!OUT || !INS.length) {
  console.error('usage: node export_mlspike.mjs <out.json> <kernels.json> [<kernels.json> ...]');
  process.exit(2);
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const cells = [];
const leftOut = [];
const sources = [];
for (const f of INS) {
  const text = readFileSync(f, 'utf8');
  const kj = JSON.parse(text);
  if (kj.settings?.windows !== 'reviewed') {
    console.error(`${f}: not made on the reviewed windows (settings.windows ${kj.settings?.windows ?? 'missing'}); re-run kernel_extract.mjs`);
    process.exit(1);
  }
  if (kj.code?.dirty) console.error(`warning: ${f} was made from UNCOMMITTED code`);
  sources.push({ file: path.basename(f), sha256: sha(text), created: kj.created, klabFolder: kj.klabFolder, code: kj.code, settings: kj.settings, verdicts: kj.verdicts });
  for (const c of kj.cells) {
    const study = studyOf([c.windows[0]?.period, c.windows[1]?.period]);
    for (const w of c.windows) {
      const v = w.verdict ?? { kernel: 'none', sta: 'none' };
      const base = { slice_id: c.id, window: w.name, period: w.period };
      if (v.kernel === 'none') { leftOut.push({ ...base, why: w.analyzable ? 'no kernel verdict' : `no kernel: ${w.reason}` }); continue; }
      if (!w.analyzable) { leftOut.push({ ...base, why: `verdict ${v.kernel} but no kernel: ${w.reason}` }); continue; }
      cells.push({
        slice_id: c.id,
        study,
        window: w.name,
        period: w.period,
        timing: c.timing,
        window_s: [w.startS, w.endS],
        roi: c.roi,
        dt: c.dt,
        n_aps: w.nSpikes,
        masked_frames: w.maskedFrames,
        verdict: v.kernel,
        verdict_sta: v.sta,
        accepted: v.kernel === 'accept',
        kernel_peak: w.kPeak,
        kernel_peak_lag_s: w.kLag,
        acausal_ratio: w.acausal,
        klab_sha256: c.klabSha256,
        spike_source: c.spikeSource,
        kernels: { dff: { fv: { times: w.lag, samples: w.k } } },
      });
    }
  }
}
const count = (k) => Object.entries(cells.reduce((a, c) => ((a[c[k]] = (a[c[k]] ?? 0) + 1), a), {})).map(([x, n]) => `${x} ${n}`).join(', ');
writeFileSync(
  OUT,
  JSON.stringify({
    what: "colonel_kernel's reviewed ROI-1 kernels per recording and window, for jsMLspike's settings check (Stage 1 input shape: cells[].kernels.dff.fv)",
    created: new Date().toISOString(),
    windows: 'the producer\'s delayed windows (pairs20; 20min for DI+male): baseline its last 20 min; treat1 and treat2 (gabazine) the first 20 min from period start + 120 s',
    kernel: 'free-vector (method 1), producer dF/F0, lambda 0.002, +/-5 s, masked frames left out; NOT zeroed (zero it yourself, e.g. --zero)',
    one_cell_per: 'recording x window (not per recording as in the 2026-11-20 files)',
    verdicts: 'Tony\'s, from kernel_review.tsv; every reviewed kernel is here with its verdict (accept, reject, unsure); filter on `accepted` or `verdict`',
    sources,
    cells,
    left_out: leftOut,
  }),
);
console.log(`wrote ${OUT}: ${cells.length} kernels (${count('verdict')}); by window: ${count('window')}; left out ${leftOut.length}`);
