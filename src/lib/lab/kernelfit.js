// LAB-ONLY (ADR-0053). Remove a y-offset from a recovered kernel and fit the MLspike response
// shape to it, fast enough to run on every slider movement.
//
// This works on a kernel that has already been recovered. It does not touch the trace or
// core/ recovery (ADR-0017), and nothing here is written anywhere.
//
// Model, in frames k from the onset: c = exp(-k dt / tau); p[k] = c + (p[k-1] - c) exp(-dt / ton),
// p[-1] = 0; ton = 0 gives p = c. kernel(lag) = offset + a * p for lags at or after the onset,
// and offset before it.

export const FIT_BOUNDS = Object.freeze({ aMin: 0.0005, aMax: 0.1, tauMin: 0.1, tauMax: 8, tonMin: 0.01 });

/** Lag of every sample of a kernel. */
export const kernelLags = (k) => (k.times ? Array.from(k.times) : Array.from(k.samples, (_, i) => (i - k.zeroIndex) * k.dt));

function unit(tau, ton, dt, n) {
  const u = new Float64Array(n);
  let p = 0;
  for (let k = 0; k < n; k++) {
    const c = Math.exp(-(k * dt) / tau);
    p = ton > 0 ? c + (p - c) * Math.exp(-dt / ton) : c;
    u[k] = p;
  }
  return u;
}

/**
 * The offset that minimizes the squared kernel over the anchor samples, which is their mean.
 * @param {number[]} lags @param {ArrayLike<number>} samples
 * @param {Array<[number, number]>} spans lag ranges (s), inclusive
 * @returns {{offset:number, n:number}} offset NaN when no sample falls in a span
 */
export function anchorOffset(lags, samples, spans) {
  let s = 0;
  let n = 0;
  for (let i = 0; i < lags.length; i++) {
    if (!Number.isFinite(samples[i])) continue;
    if (spans.some(([a, b]) => lags[i] >= a - 1e-9 && lags[i] <= b + 1e-9)) {
      s += samples[i];
      n++;
    }
  }
  return { offset: n ? s / n : NaN, n };
}

const gridCache = new Map();
function gridFor(dt, n) {
  const key = `${dt}|${n}`;
  if (gridCache.has(key)) return gridCache.get(key);
  const out = [];
  const tons = [0];
  for (let x = Math.log(FIT_BOUNDS.tonMin); x <= Math.log(FIT_BOUNDS.tauMax) + 1e-9; x += 0.16) tons.push(Math.exp(x));
  for (let x = Math.log(FIT_BOUNDS.tauMin); x <= Math.log(FIT_BOUNDS.tauMax) + 1e-9; x += 0.08) {
    const tau = Math.exp(x);
    for (const ton of tons) if (ton <= tau) out.push({ tau, ton, u: unit(tau, ton, dt, n) });
  }
  gridCache.set(key, out);
  return out;
}

const clampA = (a) => Math.min(FIT_BOUNDS.aMax, Math.max(FIT_BOUNDS.aMin, a));

// y and w cover the fit range; the onset is index `st` of that range.
function score(y, w, u, st, free) {
  let sw = 0, su = 0, suu = 0, suy = 0, sy = 0;
  for (let j = 0; j < y.length; j++) {
    if (!w[j]) continue;
    sw++;
    sy += y[j];
    if (j >= st) {
      const x = u[j - st];
      su += x;
      suu += x * x;
      suy += x * y[j];
    }
  }
  let a, b = 0;
  if (free) {
    const det = sw * suu - su * su;
    a = clampA(det > 0 ? (sw * suy - su * sy) / det : 0);
    b = (sy - a * su) / sw;
  } else {
    a = clampA(suu > 0 ? suy / suu : 0);
  }
  let sse = 0;
  for (let j = 0; j < y.length; j++) {
    if (!w[j]) continue;
    const m = b + (j >= st ? a * u[j - st] : 0);
    sse += (y[j] - m) ** 2;
  }
  return { sse, a, b };
}

/**
 * Fit a, tau, ton and the onset to a kernel, after subtracting `offset`.
 * @param {number[]} lags @param {ArrayLike<number>} samples
 * @param {object} o
 * @param {number} [o.offset] subtracted before the fit
 * @param {boolean} [o.fitOffset] also fit a constant with the response
 * @param {number} [o.fitStart] @param {number} [o.fitEnd] lag range of the fit (s)
 * @param {number} [o.onsetMin] @param {number} [o.onsetMax] lag range searched for the onset (s)
 * @returns {object|null} { a, tau, ton, t0, offset (total removed), rms, model, atBound:[...] }
 */
export function fitKernel(lags, samples, o = {}) {
  const { offset = 0, fitOffset = false, fitStart = -1, fitEnd = 4.5, onsetMin = -1, onsetMax = 0.3 } = o;
  const idx = [];
  for (let i = 0; i < lags.length; i++) if (lags[i] >= fitStart - 1e-9 && lags[i] <= fitEnd + 1e-9) idx.push(i);
  if (idx.length < 6) return null;
  const dt = lags[1] - lags[0];
  const n = idx.length;
  const y = new Float64Array(n);
  const w = new Uint8Array(n);
  for (let j = 0; j < n; j++) {
    const v = samples[idx[j]] - offset;
    if (Number.isFinite(v)) {
      y[j] = v;
      w[j] = 1;
    }
  }
  const starts = [];
  for (let j = 0; j < n - 3; j++) {
    const l = lags[idx[j]];
    if (l >= onsetMin - 1e-9 && l <= onsetMax + 1e-9) starts.push(j);
  }
  if (!starts.length) return null;

  let best = { sse: Infinity };
  for (const g of gridFor(dt, n)) {
    for (const st of starts) {
      const r = score(y, w, g.u, st, fitOffset);
      if (r.sse < best.sse) best = { ...r, tau: g.tau, ton: g.ton, st };
    }
  }
  let stepTau = 0.08, stepTon = 0.16;
  for (let it = 0; it < 5; it++) {
    const c = { ...best };
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const tau = Math.min(FIT_BOUNDS.tauMax, Math.max(FIT_BOUNDS.tauMin, c.tau * Math.exp((i * stepTau) / 2)));
        const ton = c.ton === 0 && j <= 0 ? 0 : (c.ton || FIT_BOUNDS.tonMin) * Math.exp((j * stepTon) / 2);
        if (ton > tau) continue;
        const r = score(y, w, unit(tau, ton, dt, n), c.st, fitOffset);
        if (r.sse < best.sse) best = { ...r, tau, ton, st: c.st };
      }
    }
    stepTau /= 2;
    stepTon /= 2;
  }

  const u = unit(best.tau, best.ton, dt, n);
  const total = offset + best.b;
  const model = new Array(lags.length).fill(null);
  let nw = 0;
  for (let j = 0; j < n; j++) {
    model[idx[j]] = j >= best.st ? best.a * u[j - best.st] : 0;
    if (w[j]) nw++;
  }
  const atBound = [];
  if (best.a <= FIT_BOUNDS.aMin * 1.001 || best.a >= FIT_BOUNDS.aMax * 0.999) atBound.push('a');
  if (best.tau <= FIT_BOUNDS.tauMin * 1.01 || best.tau >= FIT_BOUNDS.tauMax * 0.99) atBound.push('tau');
  if (best.st === starts[0] || best.st === starts[starts.length - 1]) atBound.push('onset');
  return {
    a: best.a,
    tau: best.tau,
    ton: best.ton,
    t0: lags[idx[best.st]],
    offset: total,
    rms: Math.sqrt(best.sse / nw),
    model,
    atBound,
  };
}

/** The fitted response at a lag, as a fraction of a. Zero means the response has returned to baseline there. */
export function responseFractionAt(fit, lag, dt) {
  if (!fit || lag < fit.t0) return 0;
  const k = Math.round((lag - fit.t0) / dt);
  const u = unit(fit.tau, fit.ton, dt, k + 1);
  return u[k];
}
