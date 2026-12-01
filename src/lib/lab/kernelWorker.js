// LAB-ONLY (ADR-0053). analyzeVariants off the page's thread, so the page stays responsive and can
// draw a progress bar while a kernel is computed. No recovery code here: it calls the same function.
import { analyzeVariants } from './compare.js';

self.onmessage = ({ data: { id, rec, args } }) => {
  try {
    const result = analyzeVariants(rec, { ...args, onProgress: (done, total) => self.postMessage({ id, done, total }) });
    self.postMessage({ id, result });
  } catch (e) {
    self.postMessage({ id, error: String(e?.message ?? e) });
  }
};
