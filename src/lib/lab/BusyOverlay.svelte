<script>
  // DEV-ONLY (ADR-0053): imported only by lab pages.
  //
  // A slow step must be impossible to miss (Tony, 2026-12-07: "make any slow step/delay due to
  // processing obvious to the user so they don't start clicking things"). While shown, it covers
  // the page and takes every click, so nothing can be changed mid-computation. Recovery runs on
  // the main thread, which freezes between updates; clicks made during a freeze land here once
  // the overlay is painted, not on the controls beneath. The card fades in after a short delay so
  // a step that finishes at once does not flash, but clicks are blocked from the first moment.
  let { text = 'working', done = null, total = null } = $props();
  const t0 = Date.now();
  let now = $state(Date.now());
  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });
  const frac = $derived(Number.isFinite(done) && total > 0 ? Math.min(1, done / total) : null);
</script>

<div class="veil" role="alertdialog" aria-busy="true" aria-live="polite" aria-label="Working, please wait">
  <div class="card">
    <div class="head"><span class="spin" aria-hidden="true"></span>Working — please wait</div>
    <div class="what">{text}</div>
    {#if frac !== null}
      <div class="bar"><div class="fill" style:width={`${(frac * 100).toFixed(1)}%`}></div></div>
      <div class="count">{done} of {total}</div>
    {/if}
    <div class="time">{((now - t0) / 1000).toFixed(0)} s · the page may freeze between updates; clicks are held until done</div>
  </div>
</div>

<style>
  .veil { position: fixed; inset: 0; z-index: 1000; cursor: wait; display: flex; align-items: center; justify-content: center;
    background: color-mix(in srgb, var(--bg) 55%, transparent); animation: show 0.15s ease-out 0.12s both; }
  .card { min-width: 380px; max-width: 70vw; padding: 18px 24px; border: 3px solid #c8102e; border-radius: 10px; background: var(--bg);
    color: var(--text-h); box-shadow: 0 8px 30px rgb(0 0 0 / 0.35); display: flex; flex-direction: column; gap: 8px; }
  .head { display: flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 700; color: #c8102e; }
  .what { font-size: 15px; font-weight: 600; }
  .bar { height: 10px; border-radius: 5px; background: var(--border); overflow: hidden; }
  .fill { height: 100%; background: #c8102e; transition: width 0.2s; }
  .count, .time { font-size: 12.5px; font-variant-numeric: tabular-nums; }
  .spin { width: 18px; height: 18px; border: 3px solid currentColor; border-right-color: transparent; border-radius: 50%; animation: turn 0.8s linear infinite; }
  @media (prefers-color-scheme: dark) { .head { color: #ff6b6b; } .card { border-color: #ff6b6b; } .fill { background: #ff6b6b; } }
  @keyframes show { from { opacity: 0; } to { opacity: 1; } }
  @keyframes turn { to { transform: rotate(360deg); } }
</style>
