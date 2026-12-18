# Kernel report

A one-page PDF of every recording's target-ROI kernel and spike-triggered average (STA), one row per
recording, regions superimposed (baseline, treatment 1, treatment 2). The layout is Tony's
(2026-12-02): zero aligned, column 1 normalized kernel, column 2 raw kernel, column 3 STA, columns 2
and 3 sharing one y scale. Moved here from the darkroom `figure_scripts/` folder on 2026-12-07 (Tony:
"it should be saved in the repo").

**No data lives here.** The scripts read `.klab.json` files from a folder you name and write to a
folder you name. Outputs go to a new dated darkroom folder, never into this repository.

## Run (PowerShell, from the repository root)

```powershell
$K   = "<folder of .klab.json files>"
$OUT = "<a NEW dated darkroom folder>"
$NAM = "<armory>\tools\naming\artifact_name.py"
node scripts/kernel-report/kernel_extract.mjs $K "$OUT\kernels_finite.json" --fv finite
node scripts/kernel-report/pre_ap_null.mjs "$OUT\kernels_finite.json" "$OUT\null_finite.json"
Rscript scripts/kernel-report/kernel_sta_grid.R "$OUT\kernels_finite.json" "$OUT\null_finite.json" $OUT $NAM 20261207 1 apv-cnqx-gz di-male
```

Repeat with `--fv fft-flagged` (and another version number) for the other masked estimator.

## The three steps

1. **`kernel_extract.mjs`**: recovers each file's kernel and STA in the windows the review page
   shows (`--windows reviewed`, the default since 2026-12-18): the producer's delayed windows
   (`pairs20`, or `20min` for DI+male), treatments from period start + 2 min, cut to baseline,
   treat1 and treat2 = gabazine. A keyed file without them is **refused**: before 2026-12-18 every
   run used the bare db4 periods, so every treatment kernel included the wash-in.
   `--windows periods` still gives that, deliberately. Same code as the page (`src/lib/lab`):
   producer dF/F0 (`file-dff`), the target ROI, λ 0.002, kernel ±5 s, masked frames handled by
   `--fv` (default `finite`, the page default). Records the code commit, each file's SHA-256, its
   `spikes.source` and `provenance`, and every window's kernel and STA verdicts from
   `kernel_review.tsv`.
2. **`pre_ap_null.mjs`**: for each baseline kernel (the first window of kernels.json), the pre-AP excursion (mean over −1 to −0.3 s
   minus mean over −5 to −2 s) against two shifted-spike nulls: A, the whole train shifted 20 s to
   T−20 s (500 shifts); B, shifted ±10 to ±40 s (200 shifts). Two-sided. It recovers with the
   closed-form FFT, masked frames set to 0. `--only-accepted` limits it to accepted kernels.
3. **`kernel_sta_grid.R`**: draws the page. Kernel and STA are zeroed on their mean over −1 to
   −0.3 s (Tony 2026-12-02: "appropriate for now"). Only curves from at least `min_aps` APs
   (default 30) set the y scales; every analyzable curve is still drawn, and a panel where one runs
   off the scale says "clipped". The star marks both null p values below 0.05 / (number of kernels
   tested). The file name comes from the armory naming tool (the darkroom rejects other names).

## Export for jsMLspike

```powershell
node scripts/kernel-report/export_mlspike.mjs "$OUT\<name>.json" "$OUT\kernels_senk-ttx.json" "$OUT\kernels_apv-cnqx-gz.json"
```

**`export_mlspike.mjs`** writes every *reviewed* window kernel (accepted, rejected and unsure, each
with its verdict) in the input shape of jsMLspike's Stage 1 (`tools/ground_truth/stage1_fit.py`:
`cells[].kernels.dff.fv {times, samples}`), one cell per recording × window. It refuses a
kernels.json not made on the reviewed windows, and lists every window it leaves out and why
(`left_out`). Kernels only: no traces or spike times.

Needs Node with this repository's `node_modules`, and R with `jsonlite`.
