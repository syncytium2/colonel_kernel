// Which study a lab recording belongs to (Tony, 2026-12-15: "select by study senk, ttx,
// apv-cnqx then gz"). Read from the file's own regions: the study is the first treatment after
// baseline, i.e. the second region's name. A senk/TTX file that puts senktide on top of TTX
// (regions baseline | TTX | senktide) is therefore a TTX file. Nothing else in the file is used,
// so a study never depends on which folder a file was exported to.
//
// Plain JS with no browser or Node dependency: the dev server (vite.config.js) imports it to
// label its listing, and the pages import STUDIES for the picker's order and names.

/** Picker order and names. `other` collects files whose second region matches no study. */
export const STUDIES = [
  { id: 'senk', label: 'senktide', re: /senk/i },
  { id: 'ttx', label: 'TTX', re: /\bttx\b/i },
  { id: 'apv-cnqx-gz', label: 'APV+CNQX → gabazine', re: /apv|cnqx/i },
  { id: 'other', label: 'other (not reviewed)', re: null },
];

/** @param {string[]} regionNames the file's regions, in file order */
export function studyOf(regionNames) {
  const first = String(regionNames?.[1] ?? '');
  return STUDIES.find((s) => s.re && s.re.test(first))?.id ?? 'other';
}

/**
 * Region names out of the END of a .klab.json text (where interface2's exporter writes
 * `regions`), for listing a folder without parsing 20–60 MB files. Returns null when the
 * tail holds no regions array; the caller then reads the whole file.
 * @param {string} tail
 */
export function regionNamesFromTail(tail) {
  const i = tail.lastIndexOf('"regions":[');
  if (i < 0) return null;
  const end = tail.indexOf(']', i);
  if (end < 0) return null;
  return [...tail.slice(i, end).matchAll(/"name":"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
}

// The keys are baseline, treat1 and treat2 (Tony, 2026-12-18: "select baseline, treat1, and
// treat2 if available. the only treat1s should be the three cohorts. the only treat2 that is
// relevant is gz"). treat1 is the second region and names the study (senktide, TTX, APV+CNQX);
// treat2 is the third region and is kept only when it is gabazine. Nothing else is a key: no
// wash, no high K+, no senktide on top of TTX, and no whole-recording window. This widens the
// 2026-12-15 rule for senk and TTX ("the only keys should be baseline and treat1"), which still
// holds there because neither study has gabazine as its third region.
export const KEYED_STUDIES = new Set(['senk', 'ttx', 'apv-cnqx-gz']);
export const TREAT2_RE = /gabazine|\bgz\b/i;

/** 'baseline', 'treat1', 'treat2' for a keyed region's position. */
export const KEY_NAMES = ['baseline', 'treat1', 'treat2'];

/**
 * The recording as the pages should see it: for a file in one of the three studies, its
 * regions cut to baseline, treat1, and treat2 when that is gabazine, with `keyed` set. A file
 * in no study ('other') is returned unchanged; the review page does not list it.
 * @template {{regions: {name: string}[]}} R
 * @param {R} rec
 * @returns {R & {keyed?: boolean}}
 */
export function keyedRecording(rec) {
  if (!KEYED_STUDIES.has(studyOf(rec.regions.map((r) => r.name)))) return rec;
  const third = rec.regions[2];
  const regions = rec.regions.slice(0, 2).concat(third && TREAT2_RE.test(third.name) ? [third] : []);
  return { ...rec, regions, keyed: true };
}

/**
 * APs inside the keyed regions of a keyed recording (spike times on the imaging clock, s).
 * A recording with none has nothing to give a kernel from.
 * @param {{regions: {startS: number, endS: number}[], spikeTimes?: ArrayLike<number> | null}} rec
 */
export function apsInKeys(rec) {
  const t = rec.spikeTimes ?? [];
  let n = 0;
  for (const r of rec.regions) for (let i = 0; i < t.length; i++) if (t[i] >= r.startS && t[i] < r.endS) n++;
  return n;
}
