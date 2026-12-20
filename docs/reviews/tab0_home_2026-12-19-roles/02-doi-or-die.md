GRANT 2 MISMATCH — missing Grep, Glob (as dedicated tools; I used `grep` via Bash in their place), and WebSearch, WebFetch until fetched (deferred, never loaded; all lookups went through shell `curl`); holds Edit, Write, Agent, Skill, ToolSearch and MCP tools (artifacts, Claude Docs, among others). None of the forbidden tools was used, and no file was written or changed.

**Role 2 (DOI or Die): Tab 0 "Start here" home page at commit 353c163**

**What I checked**
- The rendered text in `tab0_home.md` and the generators `Help.svelte`, `PremiseFigure.svelte`, `App.svelte` and `premise-sim.js`. I grepped them for URLs, DOIs and author-year patterns. The only external link on the page is `https://tonydefazio.com/`.
- The glyph comments in `methods_explainer.svg`, which hold all of its text. The only method name in it is "STA", a standard term that doesn't need attribution. "FREE-VECTOR", "PARAMETRIC" and "SHAPED" are the tool's own labels.
- **The page itself carries no bibliographic references and names no paper or author.** Its only citation-bearing promise is the Methods card's "a suggested citation", so I followed that one link into `public/methods.html` §13 (How to cite) and §14 (References), and into `CITATION.cff`.

**Lookups (all answered live)**
- `doi.org` CSL-JSON, `10.5281/zenodo.25203603` (concept DOI): resolves. Software record, DeFazio, Richard Anthony, v0.1.0, issued December 14, 2026. Redirects with HTTP 200 to zenodo.org/records/25203604.
- `doi.org` CSL-JSON, `10.5281/zenodo.25203604` (version DOI): resolves. Same record, v0.1.0.
- `api.crossref.org`, `10.1117/1.NPh.7.1.011402` and `10.7554/eLife.51675`: both resolve. I looked these up only as candidate sources for finding 1. Existence and metadata are confirmed. I have **not** read their content.

**Findings**

1. **Location:** "The problem, in one trace", paragraph 4: "Real recordings do this." (`Help.svelte:102`).
   - **Issue:** This is the page's one claim about the real world, and the whole premise of the tool rests on it: recorded calcium events with no action potentials beneath them. It has no source on the page, and none in the Methods references it links to. §14 there covers spike inference, deconvolution, demonstrators and the ADRs, but nothing on spike-free calcium events. The only support anywhere in the chain is the author's own unpublished recording (FOUNDATIONS ~l.285–335, ROI 1 of file 80), which a reader can't see. A cold neuroscientist reader is exactly the person who will ask "says who?"
   - **Severity:** major.
   - **Suggested fix:** Cite published evidence for calcium events without somatic spikes, either on the page or as a Methods reference the sentence points to. Two candidates that exist (metadata verified, **content not read, so they must be read before citing**):
     - Ali & Kwan, "Interpreting in vivo calcium signals from neuronal cell bodies, axons, and dendrites: a review", *Neurophotonics* 7(1):011402, doi:10.1117/1.NPh.7.1.011402. Crossref gives the issued date as 2019-07-30.
     - Huang et al., "Relationship between simultaneously recorded spiking activity and fluorescence signal in GCaMP6 transgenic mice", *eLife* 2021, doi:10.7554/eLife.51675.

     Alternatively, soften the sentence to the author's own observation ("we see this in our own paired recordings").
   - **Verified against a source:** yes for the absence of a citation. No for whether either candidate supports the claim, since I did not read them.

2. **Location:** The Methods card ("…and a suggested citation") leads to `public/methods.html` §13, the plain-text cite box.
   - **Issue:** The plain-text citation's title doesn't match the registered metadata. It reads "Colonel Kernel: **a client-side instrument for ground-truth** calcium-indicator kernel recovery". The title registered at Zenodo/DataCite for both DOIs, and used in `CITATION.cff` and in the BibTeX box directly below, is "Colonel Kernel: client-side calcium-indicator kernel recovery". A reader who copies the plain-text form cites a title that the DOI doesn't carry. Authors, year, version, publisher and DOI in both boxes do match the registry.
   - **Severity:** minor. It sits in a companion document, but it is reached directly from this page's promise.
   - **Suggested fix:** Change the plain-text title to the registered title.
   - **Verified against a source:** yes (doi.org CSL-JSON).

3. **Location:** Tab 3 card: "…shown so you can see why specialized tools exist for it."
   - **Issue:** The page points to "specialized tools" without naming or linking any. Methods §14 does name them (CASCADE, MLspike, OASIS) but links only their GitHub repositories, with "Rupprecht et al., Helmchen lab", "Deneux et al." and "Friedrich et al." and no paper references. A reader who wants the tools gets no direct route from this page. This is an omission, not a wrong attribution.
   - **Severity:** minor.
   - **Suggested fix:** Either name the three tools on the Tab 3 card with a link to Methods §14, or leave it as is. If they are cited by paper anywhere, resolve those DOIs then. I did not resolve them here because the page itself names none of them.
   - **Verified against a source:** yes (methods.html §14 read).

**Scope notes and residuals**
- **No novelty claim:** the page never claims a method is new or "ours". "The honest trick is to try them all at once" presents the four-method comparison as a framing, so no prior-art search was triggered and I report no unsearched-field residual.
- **Forward trace:** not applicable, because the page wraps no named third-party tool.
- **Correspondence:** not applicable for the same reason. Methods acknowledges Peter Rupprecht for pointing to `deconvreg`, which is a companion-doc matter outside this artifact.

unreached: 0
