<script>
  // Tab 0 — "Start here". The friendly on-ramp for first-time / non-specialist
  // users: what the tool is, what each tab does, and how to take a first run,
  // in plain language. It intentionally does NOT teach the mathematics — that
  // lives in the serious, citable Methods & Mathematical Reference
  // (public/methods.html), linked prominently below for scientific users.
  //
  // `onNavigate(tabNumber)` switches the parent's active tab so the "try it"
  // buttons drop the reader straight into Tab 1 / Tab 2.
  let { onNavigate } = $props();

  // "Bring your own recording" — the input contract, the template download, and the
  // quick start. Its own component because it owns real behaviour (a code-split
  // SheetJS import and two blob downloads), and Help.svelte is otherwise pure prose.
  import BringYourData from './BringYourData.svelte';

  // The premise figure — live and x-zoomable. It opens Tab 0 because the problem should
  // be the first thing a visitor meets: spikes and calcium correspond only SOMETIMES, and
  // FOUNDATIONS §3–4 treats that discrepancy as the project's core premise, not an artifact.
  //
  // Its own component because it owns real behaviour (two co-registered zoomable bands).
  // The trace is SIMULATED and generated in the browser, so no data ships — which is what
  // makes an interactive version possible at all; see src/lib/core/premise-sim.js.
  import PremiseFigure from './PremiseFigure.svelte';

  // That section reads best late — after the problem, the tabs and the first run — but
  // measured at 1000px wide it starts ~80% down a 3365px page, which is a long scroll for
  // the most actionable thing here. This jump sits with the tab cards, where a reader who
  // already has data is deciding where to go.
  function jumpToOwnData() {
    const el = document.getElementById('bring-your-own');
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // The "help document" — the four-methods explainer figure. Same asset the
  // Tab 2 "?" modal uses (src/lib/assets/methods_explainer.svg), surfaced here
  // on Tab 0 so naive users meet it up front instead of hunting for it behind a
  // modal. Imported as a bundled, same-origin URL (CSP-safe, no egress).
  import methodsSvg from './assets/methods_explainer.svg?url';
  import methodsPhoneSvg from './assets/methods_explainer_phone.svg?url'; // same figure, stacked

  // Relative link (not root-absolute) so it resolves correctly under any base
  // path, and opens in a new tab so the reader keeps their place in the app.
  const METHODS_URL = 'methods.html';

  // Born-on / last-updated, baked in at build time from git (vite.config define).
  // The CSP forbids a runtime GitHub call, so these are fixed when the bundle is built.
  const bornISO = typeof __BUILD_BORN__ !== 'undefined' ? __BUILD_BORN__ : '';
  const updatedISO = typeof __BUILD_UPDATED__ !== 'undefined' ? __BUILD_UPDATED__ : '';
  const prettyDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime())
      ? iso
      : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };
</script>

<div class="help">
  <header class="hero">
    <!-- The title is the app header's h1. This line defines the kernel before anything uses it;
         the build dates are in the footer. -->
    <p class="tagline">
      Colonel Kernel recovers the <strong>kernel</strong>, the calcium shape that one spike
      adds, and shows you how much of the recording that shape explains.
    </p>
  </header>

  <!-- The problem, before any explanation of the tool. -->
  <section class="problem">
    <h2>The problem, in one trace</h2>
    <PremiseFigure />
    <p class="plain">
      Most of this simulated trace follows one rule: every spike adds the same calcium shape,
      so a five-spike burst makes a transient about five times a single spike's. That rule is
      the assumption Colonel Kernel lets you test.
    </p>
    <p class="plain">
      <strong>Three</strong> calcium events break it. Each starts with no action potentials
      beneath it. <strong>Zoom in on one</strong>, or use the jump buttons, and look at its
      shape. The slow event is the tallest thing in the trace; it takes most of a minute to
      fall, and a later burst rides on its tail. The two brief events are symmetric, up and
      down at the same rate. None of the three has the quick rise and slower decay of the
      spike-driven transients.
    </p>
    <!-- The two percentages are tested: core.test.mjs, "premise-sim: … of the variance". -->
    <p class="plain">
      Give this trace to a method that assumes every calcium event came from a spike, and it
      still returns a believable kernel. What gives the problem away is the fit: that kernel
      explains about a quarter of the trace's variance, against more than 90% once the three
      events are removed. So Colonel Kernel reports the kernel and the evidence for it side by
      side, and the judgment is yours.
    </p>
    <p class="plain">
      Here we know what the three events are, because we put them there. We have seen events
      like these in a real recording, where the cause is harder to settle: calcium that no
      spike triggered, an unusual response to a spike, a spike the recording missed, or a
      neighboring cell.
    </p>
  </section>

  <section class="plain">
    <h2>What it does</h2>
    <p>
      A calcium indicator brightens quickly after a spike, then fades. That is the kernel, and
      when spikes come close together their kernels add up into the trace you record.
    </p>
    <p>
      Tab 1 runs this forward: build a trace from spikes and a kernel. Tab 2 runs it backward:
      take a recording whose spikes you already know and <strong>recover the kernel</strong>,
      with four checks on it: the kernel's shape, how much of the trace it explains, how
      stable it is, and whether the methods agree.
    </p>
  </section>

  <section class="explainer">
    <h2>The idea in one picture</h2>
    <p class="plain">
      Three recovery methods and the spike-triggered average (STA) each look for a kernel in
      their own way. If one kernel links spikes to calcium, they should roughly agree. If they
      do not, find out why, with one exception: the STA is expected to blur when spikes crowd
      together.
    </p>
    <p class="plain">
      Agreement is a consistency check, not proof. All four use the same spikes and the same
      trace, so also check how much of the trace the kernel explains.
    </p>
    <figure class="fig">
      <a href={methodsSvg} target="_blank" rel="noopener" title="Open full size in a new tab">
        <picture>
          <source media="(max-width: 640px)" srcset={methodsPhoneSvg} />
          <img src={methodsSvg} alt="Spikes convolved with an unknown kernel give the calcium signal. Four ways to look for that kernel: free-vector, parametric, shaped, and the spike-triggered average (STA), each shown with the kernel it recovers against the true one." />
        </picture>
      </a>
      <figcaption>
        Three recovery methods and the STA, side by side. Illustrative curves, not data.
        <a href={methodsSvg} target="_blank" rel="noopener">Open full size ↗</a>
      </figcaption>
    </figure>
  </section>

  <!-- The path to the serious document, once the page has said what the tool is. -->
  <a class="methods-cta" href={METHODS_URL} target="_blank" rel="noopener">
    <span class="mc-left">
      <span class="mc-kicker">To check or cite the method</span>
      <span class="mc-title">Methods &amp; Mathematical Reference</span>
      <span class="mc-sub">
        The full mathematics, algorithms, validation rules, and a suggested citation —
        a standalone, printable document you can reference in your work.
      </span>
    </span>
    <span class="mc-arrow" aria-hidden="true">↗</span>
  </a>

  <section class="cards">
    <h2>The three tabs</h2>
    <div class="grid">
      <button class="card" onclick={() => onNavigate?.(1)}>
        <span class="badge">Tab 1</span>
        <span class="c-title">Convolution</span>
        <span class="c-body">
          Build intuition: place some spikes, pick a kernel shape, and watch the calcium
          trace appear.
        </span>
        <span class="c-go">Open Tab 1 →</span>
      </button>

      <button class="card featured" onclick={() => onNavigate?.(2)}>
        <span class="badge">Tab 2 · flagship</span>
        <span class="c-title">Kernel recovery</span>
        <span class="c-body">
          The real tool. Load a recording with known spikes and a measured trace, and
          Colonel Kernel works backward to the kernel and reports four checks to help you
          judge how far to trust it.
        </span>
        <span class="c-go">Open Tab 2 →</span>
      </button>

      <button class="card" onclick={() => onNavigate?.(3)}>
        <span class="badge">Tab 3 · in progress</span>
        <span class="c-title">Spike inference</span>
        <span class="c-body">
          The <em>hard</em> reverse problem: guessing spikes from a trace. A demonstration of
          why specialized tools exist for it.
        </span>
        <span class="c-go">Open Tab 3 →</span>
      </button>
    </div>
    <p class="jump">
      Already have a recording of your own?
      <button class="inline-link" onclick={jumpToOwnData}>Bring your own recording ↓</button>
    </p>
  </section>

  <section class="plain steps">
    <h2>Your first run in 30 seconds</h2>
    <ol>
      <li>Open <button class="inline-link" onclick={() => onNavigate?.(1)}>Tab 1</button>
        and hit <strong>↻ random 0.1 Hz</strong> to draw a fresh set of spikes.</li>
      <li>Try different <strong>kernel</strong> shapes and sliders, and see the output trace update live.</li>
      <li>Slide <strong>Measurement noise</strong> up and down to see what it does to the trace.</li>
      <li>Jump to <button class="inline-link" onclick={() => onNavigate?.(2)}>Tab 2</button>
        to recover the kernel from that signal.</li>
      <li>Ready for real data? Take the template below, drop it into Tab 2 to watch the
        loop work, then paste your own recording over it.</li>
    </ol>
  </section>

  <BringYourData {onNavigate} />

  <section class="reassure">
    <div class="r-icon" aria-hidden="true">🔒</div>
    <div>
      <h3>Your recordings never leave your computer</h3>
      <p>
        Everything runs inside your browser. There is no upload, no tracking, and no server
        that receives your data. The only requests this page makes are for the app's own files.
      </p>
    </div>
  </section>

  <footer class="footnote">
    <a href={METHODS_URL} target="_blank" rel="noopener">Methods &amp; Mathematical Reference ↗</a>
    {#if bornISO || updatedISO}
      <p class="born">
        {#if bornISO}<span>Born {prettyDate(bornISO)}</span>{/if}
        {#if updatedISO}<span>Last updated {prettyDate(updatedISO)}</span>{/if}
      </p>
    {/if}
  </footer>
</div>

<style>
  .help {
    padding: 8px 4px 60px;
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }

  .hero { margin: 4px 0 0; }
  .tagline {
    font-size: 19px;
    line-height: 1.5;
    color: var(--text);
    margin: 0;
    max-width: 60ch;
  }
  .born {
    margin: 10px 0 0;
    font-size: 13px;
    color: var(--text-muted, var(--text));
    font-family: var(--mono);
    display: flex;
    flex-wrap: wrap;
    gap: 4px 20px;
  }

  /* --- prominent CTA to the serious document --- */
  .methods-cta {
    display: flex;
    align-items: center;
    gap: 18px;
    margin: 12px 0 8px;
    padding: 20px 24px;
    box-sizing: border-box;
    border: 1px solid var(--accent-border);
    border-left: 4px solid var(--accent);
    border-radius: 12px;
    background: var(--accent-bg);
    text-decoration: none;
    color: var(--text-h);
    transition: transform 0.08s ease, box-shadow 0.12s ease;
  }
  .methods-cta:hover {
    transform: translateY(-1px);
    box-shadow: var(--shadow);
  }
  .mc-left { display: flex; flex-direction: column; gap: 4px; }
  .mc-kicker {
    font-size: 11px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 700;
    color: var(--accent-ink);
  }
  .mc-title { font-size: 20px; font-weight: 650; color: var(--text-h); }
  .mc-sub { font-size: 14.5px; color: var(--text); line-height: 1.5; }
  .mc-arrow { margin-left: auto; font-size: 30px; color: var(--accent-ink); flex: none; }

  section { margin: 30px 0; }
  h2 { font-size: 21px; color: var(--text-h); margin: 0 0 12px; }
  .plain p, p.plain { font-size: 16.5px; line-height: 1.62; color: var(--text); max-width: 66ch; margin: 0; }
  .plain p + p, p.plain + p.plain { margin-top: 0.8em; }

  /* --- explainer figure (the "help document") --- */
  .fig { margin: 16px 0 0; }
  .fig > a { display: block; }
  .fig img {
    display: block;
    width: 100%;
    height: auto;
    /* the figure is drawn on white with dark text — keep it light in either
       theme (same choice as the Tab 2 modal) rather than inverting it */
    background: #fff;
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 12px;
    box-sizing: border-box;
  }
  .fig a:hover img { border-color: var(--accent-border); }
  /* Normal flow, NOT flex. This was `display: flex; gap: 12px`, which was fine while a
     caption was just "sentence + link" — two flex items — but it makes every inline child
     its own item, so any <strong>/<em> gets a 12px gap inserted before the punctuation
     after it ("Simulated , not a recording"). The link keeps its separation via a margin
     instead, which does not depend on the caption having exactly two children. */
  figcaption {
    margin-top: 8px;
    font-size: 13.5px;
    color: var(--text-muted, var(--text));
  }
  figcaption a { display: inline; font-weight: 600; margin-left: 6px; white-space: nowrap; }
  .fig figcaption a, .footnote a { color: var(--accent-ink); }

  /* --- three-tab cards --- */
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
  }
  .card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    text-align: left;
    padding: 18px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--bg);
    font: inherit;
    color: var(--text);
    cursor: pointer;
  }
  button.card:hover {
    border-color: var(--accent-border);
    box-shadow: var(--shadow);
  }
  .card.featured { border-color: var(--accent-border); background: var(--accent-bg); }
  .badge {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent-ink);
  }
  .c-title { font-size: 18px; font-weight: 650; color: var(--text-h); }
  .c-body { font-size: 14.5px; line-height: 1.5; color: var(--text); }
  .c-go { margin-top: auto; font-size: 14px; font-weight: 600; color: var(--accent-ink); }

  .jump {
    margin: 14px 0 0;
    font-size: 15px;
    color: var(--text);
  }

  /* --- steps --- */
  .steps ol { margin: 0; padding-left: 22px; }
  .steps li { font-size: 16px; line-height: 1.55; color: var(--text); margin: 8px 0; }
  .inline-link {
    font: inherit;
    background: none;
    border: none;
    padding: 0;
    color: var(--accent-ink);
    font-weight: 600;
    cursor: pointer;
  }
  .inline-link:hover { text-decoration: underline; }

  /* --- privacy reassurance --- */
  .reassure {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    padding: 18px 20px;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--bg-soft, var(--code-bg));
    box-sizing: border-box;
  }
  .r-icon { font-size: 26px; flex: none; line-height: 1.2; }
  .reassure h3 { margin: 0 0 6px; font-size: 16px; color: var(--text-h); }
  .reassure p { margin: 0; font-size: 15px; line-height: 1.55; color: var(--text); max-width: 62ch; }

  .footnote {
    margin: 30px 0 0;
    font-size: 15px;
    color: var(--text-muted, var(--text));
  }

  @media (max-width: 620px) {
    .methods-cta { flex-direction: column; align-items: flex-start; gap: 10px; }
    .mc-arrow { margin-left: 0; }
  }

  /* Lead with the figure, at every width (Tony: phone 2026-12-15, desktop 2026-12-19, "the
     figure must go at the top. there's too much text above it"). It opens the page; the hero
     and every word of the argument follow it. Done by visual order only, so the DOM (and a
     screen reader) still reads hero → problem → figure → argument: the figure is canvas, and
     its text equivalent belongs after the sentence that introduces it. `display: contents`
     lifts the problem section's children into the column so the figure can be ordered ahead
     of the hero, which sits outside that section. */
  .help {
    display: flex;
    flex-direction: column;
    padding-top: 0;
  }
  /* .help scrolls, the full width of the window; its items never squeeze, and each is a centered
     860px column, except the premise figure, which may use a wide monitor. */
  .help { align-items: center; }
  .help > :global(*), .problem > :global(*) {
    flex-shrink: 0;
    box-sizing: border-box;
    width: 100%;
    max-width: 860px;
  }
  .problem { display: contents; }
  .problem > h2 { margin-top: 26px; }
  .problem > p { padding-right: calc(860px - 66ch); max-width: 860px; }
  .help :global(.premise) {
    order: -1;
    max-width: 1280px;
    margin-top: 0;
  }
  @media (max-width: 640px) {
    .tagline { font-size: 17px; }
    .problem > p { padding-right: 0; }
  }
</style>
