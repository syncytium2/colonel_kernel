# The lab recording file: raw fluorescence and spike times for one recording

> **DRAFT, version 3, decided 2026-12-06 (Tony). Not murderboarded. Provisional until first
> contact:** the first r4 files this page reads may still change it, and nothing here is final
> before then.
>
> **What changed from version 2.** A blanked window now arrives as a **gap** (NaN), not as a
> linear bridge, and a new `onset-only` entry records windows whose trace is kept. This follows
> interface2 ADR 2026-12-03-1889 (accepted by Tony 2026-12-03): F0 is still computed over a bridged
> copy (ADR 2026-12-02-a8d8), but everything after F0 reads a blanked window as a gap, because a
> noiseless bridge produced spurious events just after windows ended. `dff_production` and
> `production` are now required, and `provenance.export_run` names the producer's run.
> **Added within version 3 (2026-12-08, Tony):** the optional `provenance.db4`; the version stays 3.
>
> **History.** Version 1 (2026-11-16) shipped raw traces plus an `exclusions` list and left the
> cleaning to this page. Version 2 (2026-11-17) moved all cleaning to the producer (interface2
> ADR-0031; Tony, 2026-11-17: interface2 makes every export decision, consumers only run checks)
> and shipped blanks bridged. The reader will accept version 3 only. Decision record:
> [ADR-0053](adr/0053-lab-only-raw-fluorescence-page.md); the version 3 decisions are listed at
> the end of this file.

One JSON file per imaging recording, named `<slice_id>.klab.json`. It is read by the lab-only
page in this repository (`#lab`, dev server only) and by nothing in the public app.

It exists because the public input contract ([ADR-0019](adr/0019-tab2-input-contract-workbook-per-recording.md))
carries dF/F0 only, and the question the lab page asks needs what came before dF/F0: the raw
soma and penumbra fluorescence of each ROI.

**This is not the `team_colonel_kernel` workbook and does not change it.** Lab recordings must
not be written into `team_colonel_kernel/`: interface2's `docs/handoffs/haruspex.md` records
that the bus protocol does not allow raw traces there. Where the files do go is a decision for
Tony and the producer (see "Open points").

## Who supplies what

| Content | Source | How it reaches the file |
|---|---|---|
| Raw soma and penumbra fluorescence, frame times, ROI list, target ROI, regions | interface2 | read from its archive and db4 by the exporter |
| Production dF/F0 | interface2 | computed by the exporter, F0 over a bridged copy (a8d8) |
| Spike times | cerebro, `data/spikes/<cell>.r<N>.spikes.json` | through interface2's `if2_spikes(slice_id)`, which checks the file and shifts the times to the imaging clock |
| Kernel recovery | this repository, `src/lib/core/` | never precomputed; the file carries no kernel |

## What a reader can rely on

1. **Numbers are exact.** Every numeric array is base64 of its little-endian bytes, never
   decimal text. A reader gets back the bits the producer held.
2. **The file can prove it.** Each array may carry `sha256`, the SHA-256 of those bytes as
   lower-case hex. A reader recomputes it and refuses the file on a mismatch. A producer
   should always write it; the reader warns when it is absent.
3. **Fluorescence is raw, and blanked windows are gaps.** `raw_soma` and `raw_pen` are the mean
   fluorescence inside the ROI mask and inside its penumbra ring, in camera units, from the
   motion-corrected stack. No F0, no dF/F0, no penumbra subtraction, no filtering, no
   normalization. The one change from the archive: every frame inside a `cleaning` entry with
   method `blank` is NaN, in every trace, for the ROIs the entry names. Nothing is bridged in
   the file. NaN appears nowhere else.
4. **dF/F0 is the producer's.** `dff_production` is computed the way the producer's own
   pipeline does it: F0 over a copy with every blanked window bridged, plus the rows of
   interface2's `docs/f0_bridge_windows.tsv` (a8d8), then dF/F0 with the blanked frames set to
   NaN, exactly where `raw_soma` has NaN. Onset-only windows reach F0 only through that tsv
   (in export-r4: all of 423's and 452's, and only 902.51–903.41 s of 431's). The tsv is not
   in the file, so a reader cannot yet reproduce `dff_production` on those slices; asked of
   interface2 on 2026-12-06.
5. **Spike `t = 0` is imaging `t = 0`.** Spike times are in seconds on the same clock as
   `time`. The producer has already applied the offset between the loose-patch series and the
   imaging start; `spikes.source.offset_s` records what was applied. It is the start of the
   triggered series on the spike file's own time axis: spike-file time − `offset_s` = seconds
   from the imaging start, the clock of `time` (interface2, `if2_spikes.m`; the same sign
   cerebro uses).
6. **No spike file is not the same as no spikes.** `"spikes": null` means no spike file was
   paired. A paired cell with no events has `spikes` present with `n` 0.
7. **Nothing is trimmed.** Traces cover the whole recording. Regions are markers, not cuts.
8. **The reader never cleans.** It does not bridge, drop or filter anything for quality. It
   reads `cleaning` to know which frames are not data (`blank`) and where onsets are not to be
   trusted (`onset-only`). Every spike stays in `spikes.times`: the ephys is unaffected by any
   imaging window. How kernel recovery treats those frames is this page's business, not the
   producer's (see "Version 3 decisions").

## Fields

| Field | Required | Meaning |
|---|---|---|
| `format` | yes | `"colonel-lab-recording"` |
| `version` | yes | `3`. A reader refuses any other value, including `1` and `2`. |
| `slice_id` | yes | interface2's canonical id, e.g. `20260917_411`. |
| `cohort` | no | Free text, shown to the reader. |
| `dt_nominal_s` | yes | The declared frame interval in seconds (`0.1` for the 10 Hz corpus). Parameters given in seconds are converted to samples with this number, never with `mean(diff(time))`. |
| `n_frames`, `n_roi` | yes | Whole numbers. |
| `time` | yes | Array object, `float64`, shape `[n_frames]`: frame times in seconds, strictly increasing, all finite. `time[0]` need not be 0. Copied unchanged from the archive's per-frame timing vector; whether a stamp marks the start, middle or end of the exposure is **unconfirmed**, so a viewer draws frame i as a step from `time[i]` to `time[i+1]`. Every recording in the study is a 20 ms exposure every 100 ms (Tony, 2026-12-06; Hamamatsu ORCA-Flash4.0 under cellSens), so a frame collects light for a fifth of its interval. The cellSens stamps start at 10.801 ms and step by exactly 100 ms. Where the stamp sits in the exposure does not block anything: it is a fixed offset, to be applied later once known (Tony, 2026-12-07). A 2021 lamp test put the light in the ~1.8 ms before each stamp on the ephys clock, but at a ~1.7 ms exposure, so it does not say which part of a 20 ms exposure the stamp marks. Its mean interval must be within 1% of `dt_nominal_s`. |
| `rois` | yes | List of `n_roi` objects in column order, each with `label` (e.g. `"roi1"`). Labels are unique and keep the archive's ROI numbers: a ROI the producer dropped (duplicate, dead) is absent, and the ROIs after it keep their labels (`roi27` stays `roi27`). Review verdicts are keyed on the label. |
| `target_roi` | yes | 1-based COLUMN position in `rois` of the loose-patch cell, or `null` when not known. Stated, never implied by position. If the producer would drop the target ROI, it refuses to write the file. |
| `traces.raw_soma` | yes | Array object, shape `[n_frames, n_roi]`, `order: "column-major"`. NaN on `blank` frames only. |
| `traces.raw_pen` | no | Same shape, same NaN frames. Without it the penumbra variants are not offered. |
| `traces.dff_production` | yes | The producer's production dF/F0, computed from `raw_soma` (and `raw_pen`) with the production F0 and penumbra settings in `production`, F0 taken over a bridged copy (a8d8); same shape, NaN on exactly the frames `raw_soma` has NaN. It is not the archive's stored `ROIdata.dFoF0.ROI`; `provenance.dff_production` says how it was made. |
| `production` | yes | What the producer's pipeline used: `f0: {t1_s, t2_s, t4_s}` (`t2_s: null` for no limit), `pensub_k`, and `f0_bridge` (`"a8d8"`: the windows bridged for F0 only). |
| `spikes` | yes | `null`, or the object below. |
| `spikes.units` | yes | `"s"` |
| `spikes.clock` | yes | `"imaging"`. A reader refuses any other value. |
| `spikes.times` | yes | Array object, `float64`, shape `[n]`, ascending, all finite. Every spike the reviewed cerebro file keeps, including those inside imaging windows. |
| `spikes.n` | yes | Count; must equal the array length. |
| `spikes.gaps` | no | List of `{start_s, end_s}` on the imaging clock: stretches when the loose-patch recording was not running. |
| `spikes.source` | yes | `cell`, `revision`, `file`, `sha256` (of the cerebro file's own `times`), `reviewed` (`true`, `false` or `null`, copied from cerebro's `review.reviewed`), `offset_s`, `triggered_series`. |
| `regions` | no | List of `{name, start_s, end_s}` in seconds on the imaging clock, from db4. They must not overlap. An open-ended region ends at the last frame time. These are the true solution **periods**, with no solution delay: a treatment period starts at the solution switch. |
| `regimes` | no | Added 2026-12-18 (Tony): optional in version 3. The producer's **analysis windows**, kept apart from the periods. An object keyed by regime (`pairs20` for senk/TTX, `20min` for DI+male), each a list of windows `{name, window_id, period, period_start_s, period_end_s, start_s, end_s, first_frame, last_frame, meets_floor, too_short, flag}`. Frames are 1-based and inclusive: the frames whose time is in `[start_s, end_s)`. A treatment window starts at its period's start + 120 s (the solution delay). `meets_floor` false is a flag, not a drop. A reader refuses a window whose `name` is a period's name (verdicts are keyed by window name), a `period` that is not a region, a window outside its period, and one name twice in a regime. The pages review keyed files on the first of `pairs20`, `20min` the file carries (`studies.js` `REVIEW_REGIMES`), else on the periods, and say so. `regimes_provenance` (no) names the tool, commit and source file. |
| `cleaning` | yes | The producer's manifest of what it applied: a record, not instructions. A list, written even when empty (`[]`). Each entry: `method` (`"blank"`, `"onset-only"` or `"roi-dropped"`), `rois` (`"ALL"` or a list of labels, e.g. `["roi1","roi2"]`), `reason`, `rule`, `called_by`; and for `blank` and `onset-only` also `start_s`, `end_s`, `first_frame`, `last_frame` (1-based, inclusive). **`blank`:** those frames are NaN in every trace for the ROIs named. **`onset-only`:** the trace is untouched; the producer's detection ignores event onsets inside the span (Tony's r4 list, e.g. 423 229.8-233.7 s, 452 80-83 s). **`roi-dropped`:** `rois` names the dropped ROIs and the four span fields are `null`. `linear-bridge` is a version-2 method and is refused. A `rois` label the file does not have (other than a dropped one) is refused, and so are a `blank` whose frames are not all NaN, and NaN outside every `blank`. |
| `exclusions` | never | The version-1 field. A file carrying it is refused, so nothing is ever cleaned twice. |
| `provenance` | yes | `tool`, the producer's `commit`, `created` (UTC), the archive variant read, `export_run` (the producer's run name, e.g. `"export-r4"`), and `dff_production` (a sentence saying how it was computed, with which code). |
| `provenance.db4` | no | Added 2026-12-08 (Tony): optional in version 3, written from interface2's next export on (r5 and earlier files lack it and are not re-exported). `{path, sha256, mtime}`: the db4 file on disk at export time. `path` is the path the producer read (string); `sha256` is lowercase hex of the **whole file's bytes**; `mtime` is the file's modification time, ISO 8601 local time with offset (e.g. `"2026-12-08T10:15:00-05:00"`). **Provenance only, not a staleness check:** db4 may gain columns without any cell this export used changing, which changes the whole-file hash, so a reader never compares it with the current db4. A reader copies it into its outputs. There is no `tables_revision` field: the producer does not read cerebro's `data/tables`; if it starts to, that field arrives in jsMLspike's shape (`revision_present`, `read_by_export`). |
| `truth` | never from a producer | Simulated files only: the planted kernel. |

**Array object:** `{"dtype": "float32" | "float64", "shape": [..], "b64": "...", "sha256": "..."}`.
Bytes are little-endian. A 2-D array is stored column-major, which is MATLAB's own memory
order: all frames of ROI 1, then all frames of ROI 2.

Traces should be `float32`, which is what the archive holds. `time` and `spikes.times` must be
`float64`.

## Writing one from MATLAB

The array object is three calls:

```matlab
bytes = typecast(single(X(:)), 'uint8');            % X is nFrames-by-nROI; (:) is column-major
obj.dtype = 'float32';  obj.shape = size(X);
obj.b64   = matlab.net.base64encode(bytes);
md = java.security.MessageDigest.getInstance('SHA-256');
obj.sha256 = lower(reshape(dec2hex(typecast(md.digest(bytes), 'uint8'))', 1, []));
```

Four things to check on the first real file, because each fails quietly:

- A blanked frame must arrive as an IEEE NaN in the bytes. `typecast` keeps it; check one
  blanked frame after writing, and check that no NaN in `jsonencode`'s path became `null`.
- `jsonencode` writes a 1-by-1 `shape` as a scalar, not a list. `shape` must be a JSON list
  even for one ROI or one spike.
- An empty spike train must still produce `"shape": [0]`, `"b64": ""` and `"n": 0`.
- `typecast` gives the machine's byte order. Windows and Apple Silicon are both
  little-endian, so no swap is needed there.

## Checking a file

```bash
npm run lab-validate -- /path/to/folder-or-file.klab.json
```

It uses the same reader as the page, prints the shape, the target ROI, the spike count, how
many spikes fall outside the imaging time span, the regions and every warning, and exits 1 if
any file is refused. A simulated file to compare against: `npm run lab-fixture`.

`lab-validate` reads version 3 on branch `lab-contract-v3` (not yet on `main`, where it
still refuses version 3).

## What has been checked

- **Version 2 reader round trip (`npm run test:lab`, 51 checks):** a simulated file reads back
  bit for bit; a file with one trace value altered, a wrong version, a wrong shape, row-major
  traces, spikes on another clock, a wrong spike count, an out-of-range target, overlapping
  regions and a contradicted `dt_nominal_s` are each refused.
- **Version 2 on real files:** the eight files in `rawF_kernel_test/` were read with 0 refused.
- **Version 3 on real files (2026-12-06):** the 14 files of `export-r4_20261206` were read
  with 0 refused, including the check that NaN sits exactly on blanked frames. dF/F0
  recomputed from `raw_soma` differs from `dff_production` on 423 and 452, explained by the
  F0 bridge windows above.

## Open points

1. **Where the files live.** A folder in the lab Dropbox under the data root, outside
   `team_colonel_kernel/` (Tony, 2026-11-16): `rawF_kernel_test` (interface2
   `if2_paths().rawF_kernel_test`). The dev server reads the folder named by `CK_LAB_RAW_DIR`,
   and the review log `kernel_review.tsv` is written there too. **Each export run goes to its
   own new subfolder**, never over an earlier run's files (version 3 decisions, point 4).
2. **The file name.** `<slice_id>.klab.json` is a placeholder. interface2's rule is that
   output names come from the lab-wide naming scheme, which does not cover export data files
   yet; the name should follow that scheme once it does.
3. **Which ROIs to export: every ROI** for the DI and male cohorts (Tony, 2026-11-16). The
   contract takes any subset; the question reopens with the folder's size before senktide/TTX.
4. **Relation to the haruspex export contract.** haruspex `docs/contract/export_contract_v0.md`
   specifies the same content as one HDF5 file per recording, and that exporter exists on an
   interface2 branch but has not been run. This file is JSON because the page runs in a
   browser with no HDF5 reader. If both are wanted, one exporter should feed both.

## Version 3 decisions (Tony, 2026-12-06)

1. **Blanks are gaps.** A blanked window is NaN in the file, not a bridge. This agrees with
   interface2 ADR 2026-12-03-1889. F0 keeps its bridge (a8d8), on the producer's side only.
2. **Kernel recovery on this page becomes masked deconvolution.** Under the version 2 handling,
   an action potential during a blank, or within a kernel's reach of one (±5 s), contaminates
   the kernel in three ways. Spikes inside a blank were dropped while their calcium continued
   past it. Spikes beside a blank stayed while their calcium fell inside it. And the FFT
   deconvolutions filled the blank with 0, a fake observation. The fix is the same regularized
   least-squares problem with the blanked frames removed from the comparison and every spike
   kept, solved directly rather than by FFT (about 100 unknowns). Not a guard zone: that
   discards observed data, including the event after 263 s on 423 that Tony judged real. This
   is reader work in `src/lib/core/` and does not change the file.
3. **Re-export everything, including the eight version 2 files** (418, 423, 427, 431, 439, 452,
   455, 458): r4 changes their traces and F0. This overrides the 2026-11-20 request's "do not
   re-export".
4. **A new folder per run**, never over the old files. `kernel_review.tsv` keys a verdict by
   slice, ROI and window, and marks one stale only when the spike file changes, so overwriting
   a trace in place would leave old verdicts looking current.
5. **r4 is not final until first contact.** The run is exported and read here; whatever the
   first read turns up may still change this contract.

**Still open, for the reader work rather than the producer:**

- The page's own extraction variants (soma, penumbra) compute F0 from the raw traces, which now
  hold NaN. Either F0 skips the gaps (and so differs from a8d8), or the page bridges a copy for
  F0 only, as the producer does.
- `onset-only` frames in recovery: treated like a blank, or kept.
- `spikes.gaps` (loose patch not recording) is a different case from a blank: spikes there are
  unknown rather than absent, so masked deconvolution cannot keep them, and their calcium
  continues past the gap.
