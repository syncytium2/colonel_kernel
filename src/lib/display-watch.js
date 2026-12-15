// Watch the two display facts a canvas bakes in at draw time and CSS cannot update for it:
//   - the colour scheme (light / dark), which flips when the OS does (macOS "Auto" at sunset,
//     or a manual switch) with the page left open;
//   - the device pixel ratio, which changes when the window is dragged between a Retina panel
//     and an external monitor.
// CSS handles both by itself for the DOM. A canvas resolves its colours and font sizes once,
// so it needs telling. `onDisplayChange(cb)` calls cb on either change and returns an unsubscribe.

export function onDisplayChange(cb) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  scheme.addEventListener('change', cb);

  // A resolution query matches only the CURRENT ratio, so it has to be re-armed at the new
  // ratio every time it fires.
  let res = null;
  const onRes = () => {
    arm();
    cb();
  };
  function arm() {
    res?.removeEventListener('change', onRes);
    res = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    res.addEventListener('change', onRes);
  }
  arm();

  return () => {
    scheme.removeEventListener('change', cb);
    res?.removeEventListener('change', onRes);
  };
}
