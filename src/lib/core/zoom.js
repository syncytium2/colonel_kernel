// Horizontal zoom for touch: pinch to zoom, one finger to pan, double-tap to reset.
// Pure arithmetic on the visible x-range, so it is tested without a DOM (core.test.mjs).
//
// Ported from HHhero (src/ui/zoom.ts), where the same problem was solved first: on a phone a
// plot that only listens to mouse events hands every gesture to the page, which scrolls or
// page-zooms under the finger instead of zooming the plot.

/** Keep a view inside the full range, no narrower than minSpan, no wider than the full range. */
export function clampView(v, full, minSpan) {
  const fullSpan = full[1] - full[0];
  const span = Math.max(minSpan, Math.min(fullSpan, v[1] - v[0]));
  let a = v[0];
  if (a < full[0]) a = full[0];
  if (a + span > full[1]) a = full[1] - span;
  return [a, a + span];
}

/**
 * The view after a pinch (or a one-finger pan, with ratio 1). The data point that was under
 * the fingers' midpoint at fraction f0 of the plot's width stays under the midpoint, now at
 * fraction f1; the span shrinks by `ratio` (the fingers' distance now over their distance at
 * the start).
 */
export function pinchView(view0, full, f0, f1, ratio, minSpan) {
  const span0 = view0[1] - view0[0];
  const anchor = view0[0] + f0 * span0;
  const span = span0 / Math.max(ratio, 1e-6);
  const a = anchor - f1 * span;
  return clampView([a, a + span], full, minSpan);
}

/** True when the view is (to rounding) the whole range. */
export function isFull(v, full) {
  const tol = 1e-9 * Math.max(1, full[1] - full[0]);
  return Math.abs(v[0] - full[0]) < tol && Math.abs(v[1] - full[1]) < tol;
}
