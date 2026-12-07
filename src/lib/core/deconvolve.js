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
 * MASKED free-vector recovery on FINITE SUPPORT: the kernel is the 2·ws+1 taps from −ws to
 * +ws and nothing else, fitted to the frames the mask keeps. Every spike stays in the model,
 * so a spike inside or beside a stretch with no data still explains the calcium it leaves in
 * the frames that do count, and the missing frames are never treated as an observed value
 * (Tony, 2026-12-06; contract v3).
 *
 *   minimize  ‖ m ⊙ (s ⊛ h − y) ‖² + λ‖D₂ h‖² + 1e-12‖h‖²,   h zero outside ±ws
 *
 * D₂ is the second difference on the taps, the same Laplacian `deconvolveCircular` applies to
 * the whole latent. Why finite support: the unmasked free-vector solves for a latent as long as
 * the trace (N unknowns). Masking frames out of that problem leaves it ill-posed — the latent
 * simply absorbs the missing frames — so the masked full-latent answer is not the free-vector
 * answer with fewer data. Restricting the unknowns to the window keeps the masked problem
 * well-posed. It is a different estimator from Tab 2's free-vector: it cannot put signal
 * beyond ±ws, so on heavy firers what lies beyond piles up at the +ws edge.
 *
 * The 101×101 (at 10 Hz, ±5 s) Gram matrix is built once from the spike autocorrelation (by
 * FFT), minus the rows the mask leaves out; each λ then costs one small solve. Returns a
 * function of λ so a λ sweep reuses the Gram.
 *
 * @param {ArrayLike<number>} trace length N; values at left-out frames are ignored
 * @param {ArrayLike<number>} spikeDensity length N
 * @param {number} ws half-window in samples
 * @param {ArrayLike<number>} mask length N; 1 = the frame is data, 0 = leave it out
 * @returns {(lambda: number) => Float64Array} the taps, index ws = zero lag
 */
export function finiteSupportMasked(trace, spikeDensity, ws, mask) {
  const N = trace.length;
  if (spikeDensity.length !== N || mask.length !== N) throw new Error('finiteSupportMasked: length mismatch');
  if ((N & (N - 1)) !== 0) throw new Error('finiteSupportMasked: length must be a power of two');
  const L = 2 * ws + 1;
  if (L > N) throw new Error('finiteSupportMasked: window longer than the trace');
  const fft = new FFT(N);
  const S = forwardFFT(fft, spikeDensity);
  const P = fft.createComplexArray();
  for (let k = 0; k < N; k++) P[2 * k] = S[2 * k] ** 2 + S[2 * k + 1] ** 2;
  const ac = inverseFFTReal(fft, P); // spike autocorrelation, circular
  const ym = new Float64Array(N);
  for (let i = 0; i < N; i++) ym[i] = mask[i] ? trace[i] : 0;
  const Y = forwardFFT(fft, ym);
  const C = fft.createComplexArray();
  for (let k = 0; k < N; k++) {
    const sr = S[2 * k], si = S[2 * k + 1], yr = Y[2 * k], yi = Y[2 * k + 1];
    C[2 * k] = sr * yr + si * yi;
    C[2 * k + 1] = sr * yi - si * yr;
  }
  const xc = inverseFFTReal(fft, C); // Sᵀ(m ⊙ y), circular
  const w = (i) => ((i % N) + N) % N;
  const G = Array.from({ length: L }, () => new Float64Array(L));
  const rhs = new Float64Array(L);
  for (let a = 0; a < L; a++) {
    rhs[a] = xc[w(a - ws)];
    for (let b = 0; b < L; b++) G[a][b] = ac[w(a - b)];
  }
  // Take out the rows the mask leaves out: row i of the convolution matrix is s[i − lag].
  const row = new Float64Array(L);
  for (let i = 0; i < N; i++) {
    if (mask[i]) continue;
    let any = false;
    for (let a = 0; a < L; a++) {
      row[a] = spikeDensity[w(i - (a - ws))];
      if (row[a]) any = true;
    }
    if (!any) continue;
    for (let a = 0; a < L; a++) {
      if (!row[a]) continue;
      for (let b = 0; b < L; b++) G[a][b] -= row[a] * row[b];
    }
  }
  return (lambda) => {
    const A = G.map((r, i) => {
      const o = new Float64Array(L + 1);
      o.set(r);
      o[L] = rhs[i];
      return o;
    });
    for (let r = 0; r + 2 < L; r++) {
      const idx = [r, r + 1, r + 2];
      const d = [1, -2, 1];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[idx[a]][idx[b]] += lambda * d[a] * d[b];
    }
    for (let a = 0; a < L; a++) A[a][a] += 1e-12;
    // Gaussian elimination with partial pivoting (L is ~100).
    for (let c = 0; c < L; c++) {
      let p = c;
      for (let r = c + 1; r < L; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = c + 1; r < L; r++) {
        const f = A[r][c] / A[c][c];
        if (!f) continue;
        for (let q = c; q <= L; q++) A[r][q] -= f * A[c][q];
      }
    }
    const x = new Float64Array(L);
    for (let r = L - 1; r >= 0; r--) {
      let s = A[r][L];
      for (let q = r + 1; q < L; q++) s -= A[r][q] * x[q];
      x[r] = s / A[r][r];
    }
    return x;
  };
}

/**
 * Full recovery: trace + spike density → symmetric recovered kernel.
 * With a `mask` that leaves frames out, the finite-support masked problem is solved instead
 * (`finiteSupportMasked`) and the result carries `finiteSupport: true`; without one, or with a
 * mask that leaves nothing out, the closed form runs exactly as before.
 * @param {ArrayLike<number>} trace length N (power of two)
 * @param {ArrayLike<number>} spikeDensity length N
 * @param {{ windowSamples: number, dt: number, lambda?: number, mask?: ArrayLike<number> }} opts
 * @returns {{ samples: Float64Array, zeroIndex: number, dt: number, times: Float64Array, finiteSupport?: boolean }}
 */
export function recoverKernel(trace, spikeDensity, { windowSamples, dt, lambda = 0, mask = null }) {
  if (maskLeavesOut(mask)) {
    const samples = finiteSupportMasked(trace, spikeDensity, windowSamples, mask)(lambda);
    const times = new Float64Array(samples.length);
    for (let j = -windowSamples; j <= windowSamples; j++) times[windowSamples + j] = j * dt;
    return { samples, zeroIndex: windowSamples, dt, times, finiteSupport: true };
  }
  const latent = deconvolveCircular(trace, spikeDensity, lambda);
  return extractSymmetric(latent, windowSamples, dt);
}
