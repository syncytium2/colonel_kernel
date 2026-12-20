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
  import fitSvg from './assets/premise_fit.svg?url'; // what recovery returns on the premise trace
  import fitPhoneSvg from './assets/premise_fit_phone.svg?url';
  import methodsPhoneSvg from './assets/methods_explainer_phone.svg?url'; // same figure, stacked

  // Relative link (not root-absolute) so it resolves correctly under any base
  // path, and opens in a new tab so the reader keeps their place in the app.
  const METHODS_URL = 'methods.html';

  // "Open full size" opens the layout the reader is looking at.
  const PHONE = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches;
  const explainerUrl = PHONE ? methodsPhoneSvg : methodsSvg;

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
      Give Colonel Kernel a calcium recording and the spike times you already know. It recovers
      the <strong>kernel</strong>, the calcium shape that one spike adds, and shows how much of
      the recording that shape explains.
    </p>
  </header>

  <!-- The problem, before any explanation of the tool. -->
  <section class="problem">
    <h2>The problem, in one trace</h2>
    <PremiseFigure />
    <p class="plain">
      After one spike, a calcium indicator brightens quickly, then fades. Most of the
      transients in the simulated trace above follow one rule: every spike adds that same shape, so a burst of five adds five of
      them together. That rule is the assumption Colonel Kernel lets you test.
    </p>
    <p class="plain">
      <strong>Three</strong> calcium events break it. Each starts with no spikes beneath it, and
      none matches the spike-driven transients. <strong>Zoom in on one</strong>, or use the jump
      buttons. The two brief events are symmetric, where a spike-driven transient rises quickly
      and fades slowly. The slow event also rises faster than it fades, but each takes over four
      times as long as in the transient from a single spike. It is the tallest thing in the trace,
      and later spikes ride on its tail.
    </p>
    <!-- Every number here is tested: core.test.mjs, "premise-sim: … of the variance". -->
    <p class="plain">
      Recover a kernel from this trace and its spike times, and it looks believable. Here it is
      even close to the true one. The mistake would be to conclude that spikes account for the
      calcium: that kernel explains only about a quarter of the trace's variance. Without the
      three events, the recovered kernel explains more than 90%. Most of the difference is the
      slow event. With other spike times, the same events can distort the kernel as well.
    </p>
    <figure class="fig">
      <picture>
        <source media="(max-width: 640px)" srcset={fitPhoneSvg} />
        <img src={fitSvg} alt="Three panels. A: the kernel recovered from the simulated trace lies close to the true one. B: the trace predicted from the spikes and that kernel follows the spike-driven transients and stays near zero under the slow event. C: the share of variance explained: about a quarter for the trace as shown, about three quarters without the slow event, and more than 90% without all three events." />
      </picture>
      <figcaption>
        What Tab 2's default method (free-vector) returns for the trace above. A: the dashed
        kernel is the one the trace was built from. B: shading marks where the slow event starts;
        the small rise in the prediction before the second burst is calcium from the spike-free
        events that leaked into the part of the kernel before the spike. C: how much of the trace's variance the recovered kernel explains.
      </figcaption>
    </figure>
    <p class="plain">
      A low fit does not say why; noise alone can cause one. Tab 2 draws the prediction over the
      trace, so look at where they part ways.
    </p>
    <p class="plain">
      Here we know what the three events are, because we put them there. We have seen events like
      these in a real recording (unpublished), where the cause is harder to settle. It could be
      calcium that rose without a spike, an unusually large, slow response to an earlier spike, a
      spike the recording missed, signal from a neighboring cell or neuropil, or movement.
    </p>
  </section>

  <section class="plain">
    <h2>What it does</h2>
    <p>
      Tab 1 runs the rule forward: place spikes, choose a kernel, and add up one kernel per spike
      to build a trace. That adding up is called convolution. Tab 2 runs it backward: from a
      recording whose spikes you already know, it <strong>recovers the kernel</strong>. Four
      checks help you judge the result: the kernel's shape, how much of the trace it explains, how
      stable it is, and whether a simple average of the calcium around spikes agrees with it.
    </p>
  </section>

  <section class="explainer">
    <h2>Four estimates that should agree</h2>
    <p class="plain">
      Colonel Kernel looks for the kernel in four ways: three recovery methods (free-vector,
      parametric, shaped) and the spike-triggered average (STA), the average calcium around each
      isolated spike. If one kernel links spikes to calcium, they should roughly agree. If they do
      not, find out why. One cause is not the kernel's fault: when spikes crowd together, the STA
      blurs and has few isolated spikes left to average. By default the STA covers 1 s on each
      side of the spike, so with a slow indicator, as in the trace above, it checks the rise and
      the peak but little of the decay.
    </p>
    <p class="plain">
      Agreement is a consistency check, not proof. All four start from the same recording, so
      they can be wrong together. In the trace at the top of this page, the STA is nearly the same
      with and without the three events; it is the fit that shows the problem.
    </p>
    <figure class="fig">
      <a href={explainerUrl} target="_blank" rel="noopener" title="Open full size in a new tab">
        <picture>
          <source media="(max-width: 640px)" srcset={methodsPhoneSvg} />
          <img src={methodsSvg} alt="Spikes convolved with an unknown kernel give the calcium signal. Four ways to look for that kernel: free-vector, parametric, shaped, and the spike-triggered average (STA), each shown with the kernel it recovers against the true one." />
        </picture>
      </a>
      <figcaption>
        Three recovery methods and the STA compared. Illustrative curves, not data.
        <a href={explainerUrl} target="_blank" rel="noopener">Open full size ↗</a>
      </figcaption>
    </figure>
  </section>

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
        <span class="badge">Tab 2 · start here with data</span>
        <span class="c-title">Kernel recovery</span>
        <span class="c-body">
          Load a recording whose spikes you know. Get the kernel, and four checks to help you
          judge how far to trust it.
        </span>
        <span class="c-go">Open Tab 2 →</span>
      </button>

      <button class="card" onclick={() => onNavigate?.(3)}>
        <span class="badge">Tab 3 · in progress</span>
        <span class="c-title">Spike inference</span>
        <span class="c-body">
          Harder still: guessing the spikes from the trace alone. A demonstration of why
          specialized tools (CASCADE, MLspike, OASIS) exist for it.
        </span>
        <span class="c-go">Open Tab 3 →</span>
      </button>
    </div>
    <p class="jump">
      Already have a recording?
      <button class="inline-link" onclick={jumpToOwnData}>See what the file needs ↓</button>
    </p>
  </section>

  <section class="plain steps">
    <h2>Your first run</h2>
    <ol>
      <li>Open <button class="inline-link" onclick={() => onNavigate?.(1)}>Tab 1</button>
        and hit <strong>↻ random 0.1 Hz</strong> to draw a fresh set of spikes.</li>
      <li>Try different <strong>kernel</strong> shapes and sliders, and see the output trace update live.</li>
      <li>Slide <strong>Measurement noise</strong> up and down to see what it does to the trace.</li>
      <li>Jump to <button class="inline-link" onclick={() => onNavigate?.(2)}>Tab 2</button>
        to recover the kernel from that signal.</li>
      <li>Now break the rule: raise <strong>AP-independent calcium</strong> (AP: action
        potential), the slider under the tabs. It swaps spike-driven calcium for calcium that no
        spike caused, like the three events at the top of this page. Watch
        <strong>recording reconstruction R²</strong>, how much of the trace the kernel explains. It
        collapses, often below zero, which means the prediction does worse than a flat line at the
        trace's mean.</li>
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

  <!-- The path to the serious document, once the page has said what the tool is. -->
  <a class="methods-cta" href={METHODS_URL} target="_blank" rel="noopener">
    <span class="mc-left">
      <span class="mc-kicker">To check or cite the method</span>
      <span class="mc-title">Methods &amp; Mathematical Reference</span>
      <span class="mc-sub">
        The full mathematics, algorithms, validation rules, and a suggested citation, in one
        printable document.
      </span>
    </span>
    <span class="mc-arrow" aria-hidden="true">↗</span>
  </a>

  {#if bornISO || updatedISO}
    <footer class="footnote">
      <p class="born">
        {#if bornISO}<span>Born {prettyDate(bornISO)}</span>{/if}
        {#if updatedISO}<span>Last updated {prettyDate(updatedISO)}</span>{/if}
      </p>
    </footer>
  {/if}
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
  .problem > .fig { margin: 18px 0; }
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
  .fig figcaption a { color: var(--accent-ink); }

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
  /* the explainer's labels need the width too; its prose stays a centered 860px column */
  .help > .explainer { max-width: 1120px; }
  .explainer > h2, .explainer > p.plain { max-width: 860px; margin-left: auto; margin-right: auto; }
  .explainer > p.plain { padding-right: calc(860px - 66ch); box-sizing: border-box; }
  @media (max-width: 640px) {
    .tagline { font-size: 17px; }
    .problem > p, .explainer > p.plain { padding-right: 0; }
  }
</style>
