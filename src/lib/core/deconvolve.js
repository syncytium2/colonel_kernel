// Regularized kernel recovery (ADR-0004), the flagship Tab 2 math, reimplemented
// from the lab `deconvreg` pipeline (docs/reference/matlab-deconv-pipeline.md).
//
// The commutativity trick (reference §3.1): the calcium TRACE is the "image" and
// the binned spike density is the "PSF", so the deconvolved "input" that comes
// back IS the kernel. Recovery is regularized least squares (Tikhonov) with a
// Laplacian smoothness prior — the `deconvreg` family — but with the
// regularization strength EXPLICIT (λ), not silently defaulted (ADR-0004, §3.2).
//
// Convention: frequency-domain (circular) deconvolution, matching `deconvreg`.
// Zero-lag lands at index 0 of the circular result; the symmetric ±window kernel
// (ADR-0009: length 2·window+1, zeroIndex = window) is extracted by wrapping the
// negative lags from the high end of the array. Retaining the negative-lag half is
// deliberate — it encodes coupling direction (ADR-0004, FOUNDATIONS §4).

import FFT from 'fft.js';

/** Smallest power of two ≥ n. */
export function nextPow2(n) {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

// --- minimal complex-spectrum helpers over fft.js ---------------------------
// fft.js stores complex arrays interleaved [re,im,re,im,…] of length 2N, and its
// inverseTransform is already 1/N-normalized.

function forwardFFT(fft, real) {
  const input = fft.toComplexArray(real); // imag = 0
  const out = fft.createComplexArray();
  fft.transform(out, input);
  return out;
}

function inverseFFTReal(fft, complex) {
  const out = fft.createComplexArray();
  fft.inverseTransform(out, complex);
  const N = fft.size;
  const re = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = out[2 * i];
  return re;
}

/**
 * Circular convolution of two length-N real signals via FFT (pointwise product).
 * Used to forward-generate synthetic traces in the machinery check — the exact
 * inverse of the circular deconvolution below, so a noise-free recovery is exact
 * up to regularization bias.
 * @param {ArrayLike<number>} a length N (power of two)
 * @param {ArrayLike<number>} b length N (power of two)
 * @returns {Float64Array} length N
 */
export function circularConvolve(a, b) {
  const N = a.length;
  if (b.length !== N) throw new Error('circularConvolve: length mismatch');
  if ((N & (N - 1)) !== 0) throw new Error('circularConvolve: length must be a power of two');
  const fft = new FFT(N);
  const A = forwardFFT(fft, a);
  const B = forwardFFT(fft, b);
  const C = fft.createComplexArray();
  for (let i = 0; i < N; i++) {
    const ar = A[2 * i], ai = A[2 * i + 1];
    const br = B[2 * i], bi = B[2 * i + 1];
    C[2 * i] = ar * br - ai * bi;
    C[2 * i + 1] = ar * bi + ai * br;
  }
  return inverseFFTReal(fft, C);
}

/**
 * Recover the kernel from a trace and a spike density by regularized least
 * squares (ADR-0004). Both inputs are length N (power of two); the result is the
 * full circular latent signal — zero-lag at index 0.
 *
 *   H[k] = conj(S[k])·Y[k] / ( |S[k]|² + λ·|Lap[k]|² )
 *
 * |Lap[k]|² = (2 − 2cos(2πk/N))² is the DFT power of the discrete second
 * difference [1,−2,1] — the Laplacian smoothness prior. λ = 0 is the naive inverse
 * (noise-amplifying; ADR-0004 keeps it only as a teaching "watch it fail").
 *
 * @param {ArrayLike<number>} trace length N
 * @param {ArrayLike<number>} spikeDensity length N
 * @param {number} lambda regularization strength (≥ 0), explicit (ADR-0004)
 * @returns {Float64Array} recovered latent signal, length N, zero-lag at index 0
 */
export function deconvolveCircular(trace, spikeDensity, lambda) {
  const N = trace.length;
  if (spikeDensity.length !== N) throw new Error('deconvolveCircular: length mismatch');
  if ((N & (N - 1)) !== 0) throw new Error('deconvolveCircular: length must be a power of two');
  const fft = new FFT(N);
  const Y = forwardFFT(fft, trace);
  const S = forwardFFT(fft, spikeDensity);
  const H = fft.createComplexArray();
  for (let k = 0; k < N; k++) {
    const sr = S[2 * k], si = S[2 * k + 1];
    const yr = Y[2 * k], yi = Y[2 * k + 1];
    // Laplacian power at this bin.
    const c = Math.cos((2 * Math.PI * k) / N);
    const lap = (2 - 2 * c) ** 2;
    const denom = sr * sr + si * si + lambda * lap + 1e-12;
    // conj(S)·Y = (sr − i·si)(yr + i·yi)
    const numRe = sr * yr + si * yi;
    const numIm = sr * yi - si * yr;
    H[2 * k] = numRe / denom;
    H[2 * k + 1] = numIm / denom;
  }
  return inverseFFTReal(fft, H);
}

/**
 * Extract the symmetric ±window kernel (ADR-0009 contract) from a circular latent
 * signal whose zero-lag is at index 0. Negative lags are taken by wrapping from
 * the high end of the array.
 * @param {ArrayLike<number>} latent length N, zero-lag at index 0
 * @param {number} windowSamples half-window in samples
 * @param {number} dt sample interval (seconds)
 * @returns {{ samples: Float64Array, zeroIndex: number, dt: number, times: Float64Array }}
 */
export function extractSymmetric(latent, windowSamples, dt) {
  const N = latent.length;
  const len = 2 * windowSamples + 1;
  const samples = new Float64Array(len);
  const times = new Float64Array(len);
  for (let j = -windowSamples; j <= windowSamples; j++) {
    samples[windowSamples + j] = latent[((j % N) + N) % N];
    times[windowSamples + j] = j * dt;
  }
  return { samples, zeroIndex: windowSamples, dt, times };
}

/** True when a mask is given and leaves out at least one frame. */
export function maskLeavesOut(mask) {
  if (!mask) return false;
  for (let i = 0; i < mask.length; i++) if (!mask[i]) return true;
  return false;
}

/**
 * MASKED deconvolution: the same regularized least-squares problem as
 * `deconvolveCircular`, with the frames the mask leaves out removed from the comparison
 * between trace and model. Every spike stays in the model, so a spike inside or beside a
 * stretch with no data still explains the calcium it leaves in the frames that do count, and
 * the missing frames are never treated as an observed value (Tony, 2026-12-06; contract v3).
 *
 *   minimize  ‖ m ⊙ (s ⊛ h − y) ‖² + λ‖L h‖² + 1e-12‖h‖²
 *
 * With m all ones this is exactly the problem `deconvolveCircular` solves in closed form. With
 * frames left out it is no longer diagonal in frequency, so it is solved by preconditioned
 * conjugate gradients on the normal equations, every operator applied by FFT, preconditioned by
 * that closed-form inverse. With nothing left out the preconditioner is the exact inverse and the
 * first iterate is the closed-form answer.
 *
 * @param {ArrayLike<number>} trace length N; values at left-out frames are ignored
 * @param {ArrayLike<number>} spikeDensity length N
 * @param {number} lambda ≥ 0
 * @param {ArrayLike<number>} mask length N; 1 = the frame is data, 0 = leave it out
 * @param {{ tol?: number, maxIter?: number }} [opts]
 * @returns {{ latent: Float64Array, iterations: number, converged: boolean, relResidual: number }}
 */
export function deconvolveMasked(trace, spikeDensity, lambda, mask, { tol = 1e-10, maxIter = 1000 } = {}) {
  const N = trace.length;
  if (spikeDensity.length !== N || mask.length !== N) throw new Error('deconvolveMasked: length mismatch');
  if ((N & (N - 1)) !== 0) throw new Error('deconvolveMasked: length must be a power of two');
  const fft = new FFT(N);
  const S = forwardFFT(fft, spikeDensity);
  const reg = new Float64Array(N); // λ|Lap|² + 1e-12, per bin
  const den = new Float64Array(N); // |S|² + reg: the unmasked operator, diagonal in frequency
  for (let k = 0; k < N; k++) {
    const c = Math.cos((2 * Math.PI * k) / N);
    reg[k] = lambda * (2 - 2 * c) ** 2 + 1e-12;
    den[k] = S[2 * k] ** 2 + S[2 * k + 1] ** 2 + reg[k];
  }
  const m = Float64Array.from(mask, (v) => (v ? 1 : 0));

  // Sᵀ(m ⊙ r) for a real r given in time, returned in frequency.
  const corrMasked = (r) => {
    const x = new Float64Array(N);
    for (let i = 0; i < N; i++) x[i] = m[i] ? r[i] : 0;
    const R = forwardFFT(fft, x);
    const out = fft.createComplexArray();
    for (let k = 0; k < N; k++) {
      const sr = S[2 * k], si = S[2 * k + 1];
      out[2 * k] = sr * R[2 * k] + si * R[2 * k + 1];
      out[2 * k + 1] = sr * R[2 * k + 1] - si * R[2 * k];
    }
    return out;
  };
  // A h = Sᵀ m S h + reg h.
  const applyA = (h) => {
    const H = forwardFFT(fft, h);
    const SH = fft.createComplexArray();
    for (let k = 0; k < N; k++) {
      const sr = S[2 * k], si = S[2 * k + 1];
      SH[2 * k] = sr * H[2 * k] - si * H[2 * k + 1];
      SH[2 * k + 1] = sr * H[2 * k + 1] + si * H[2 * k];
    }
    const out = corrMasked(inverseFFTReal(fft, SH));
    for (let k = 0; k < N; k++) {
      out[2 * k] += reg[k] * H[2 * k];
      out[2 * k + 1] += reg[k] * H[2 * k + 1];
    }
    return inverseFFTReal(fft, out);
  };
  const precond = (r) => {
    const R = forwardFFT(fft, r);
    for (let k = 0; k < N; k++) {
      R[2 * k] /= den[k];
      R[2 * k + 1] /= den[k];
    }
    return inverseFFTReal(fft, R);
  };
  const dot = (a, b) => {
    let s = 0;
    for (let i = 0; i < N; i++) s += a[i] * b[i];
    return s;
  };

  const b = inverseFFTReal(fft, corrMasked(trace));
  const bNorm = Math.sqrt(dot(b, b));
  if (!(bNorm > 0)) return { latent: new Float64Array(N), iterations: 0, converged: true, relResidual: 0 };

  const x = precond(b);
  const Ax = applyA(x);
  const r = new Float64Array(N);
  for (let i = 0; i < N; i++) r[i] = b[i] - Ax[i];
  let z = precond(r);
  const p = Float64Array.from(z);
  let rz = dot(r, z);
  let rel = Math.sqrt(dot(r, r)) / bNorm;
  let it = 0;
  while (rel > tol && it < maxIter) {
    const Ap = applyA(p);
    const alpha = rz / dot(p, Ap);
    for (let i = 0; i < N; i++) {
      x[i] += alpha * p[i];
      r[i] -= alpha * Ap[i];
    }
    it++;
    rel = Math.sqrt(dot(r, r)) / bNorm;
    if (rel <= tol) break;
    z = precond(r);
    const rzNew = dot(r, z);
    const beta = rzNew / rz;
    rz = rzNew;
    for (let i = 0; i < N; i++) p[i] = z[i] + beta * p[i];
  }
  return { latent: x, iterations: it, converged: rel <= tol, relResidual: rel };
}

/**
 * Full recovery: trace + spike density → symmetric recovered kernel.
 * With a `mask` that leaves frames out, the masked problem is solved instead
 * (`deconvolveMasked`) and the result carries `solver`; without one, or with a mask that
 * leaves nothing out, the closed form runs exactly as before.
 * @param {ArrayLike<number>} trace length N (power of two)
 * @param {ArrayLike<number>} spikeDensity length N
 * @param {{ windowSamples: number, dt: number, lambda?: number, mask?: ArrayLike<number> }} opts
 * @returns {{ samples: Float64Array, zeroIndex: number, dt: number, times: Float64Array, solver?: object }}
 */
export function recoverKernel(trace, spikeDensity, { windowSamples, dt, lambda = 0, mask = null }) {
  if (maskLeavesOut(mask)) {
    const { latent, ...solver } = deconvolveMasked(trace, spikeDensity, lambda, mask);
    return { ...extractSymmetric(latent, windowSamples, dt), solver };
  }
  const latent = deconvolveCircular(trace, spikeDensity, lambda);
  return extractSymmetric(latent, windowSamples, dt);
}
