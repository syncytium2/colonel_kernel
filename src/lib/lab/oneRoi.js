// LAB-ONLY (ADR-0053). One ROI's part of a recording, small enough to send to the worker. The ROI
// becomes column 0; producer-bridged stretches that name other ROIs only are left behind, and the
// rest apply to this one column (rois null), which is what analyzeVariants would have selected.
export function oneRoi(rec, roiIndex) {
  const n = rec.nFrames;
  const traces = {};
  for (const [k, m] of Object.entries(rec.traces)) traces[k] = m.slice(roiIndex * n, (roiIndex + 1) * n);
  return {
    sliceId: rec.sliceId, dt: rec.dt, nFrames: n, nRoi: 1, time: rec.time, traces,
    spikeTimes: rec.spikeTimes, spikes: { gaps: (rec.spikes?.gaps ?? []).map((g) => ({ start_s: g.start_s, end_s: g.end_s })) },
    bridged: rec.bridged.filter((e) => e.rois == null || e.rois.has(roiIndex)).map((e) => ({ ...e, rois: null })),
    regions: rec.regions, truth: rec.truth,
  };
}
