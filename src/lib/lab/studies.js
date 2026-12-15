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
  { id: 'other', label: 'other', re: null },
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

// In the senk and TTX studies the only keys are baseline and treat1, and treat1 is the study's
// drug (Tony, 2026-12-15: "the only keys should be baseline and treat1 ... please ignore treat2,3,4").
// So a recording there keeps its first two regions and nothing else: no later region, and no
// whole-recording window. The APV+CNQX -> gabazine study is unchanged.
export const KEYED_STUDIES = new Set(['senk', 'ttx']);

/**
 * The recording as the pages should see it: for a senk or TTX file, its regions cut to
 * baseline and treat1 and `keyed` set; any other file unchanged.
 * @template {{regions: {name: string}[]}} R
 * @param {R} rec
 * @returns {R & {keyed?: boolean}}
 */
export function keyedRecording(rec) {
  if (!KEYED_STUDIES.has(studyOf(rec.regions.map((r) => r.name)))) return rec;
  return { ...rec, regions: rec.regions.slice(0, 2), keyed: true };
}
