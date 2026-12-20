GRANT 2 MISMATCH — missing none; holds Edit, Write, NotebookEdit, Agent and MCP tools (fallback spawn). None of those were used. Lookups were shell `curl` only.

# Role 2, DOI or Die: Tab 0 "Start here"

**Verdict:** no fabricated, broken or misattributed reference on the page, and nothing blocking. There is one major finding about missing prior art and two minor ones.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | "What it does" (Tab 2 runs it backward) and the "To check or cite the method" card. Root cause is in `public/methods.html` §14, item 2. | **The closest published precedent for Tab 2 is not credited for it.** Rupprecht et al. 2021 (CASCADE), Extended Data Fig. 1, is titled "Linear kernels extracted from all ground truth datasets". Its kernels are optimized so that ground-truth spike times convolved with the kernel approximate the recorded ΔF/F, "using regularized linear deconvolution of calcium traces based on spike times". Kernel area is shown only where "the kernel could be reliably determined, as tested with the variability of the kernel across the recording". That is Tab 2's core operation plus a check close to its "how stable it is" check. The Methods page cites the paper only as a spike-inference tool "in the opposite direction". Its regularized-deconvolution entry cites only MATLAB's `deconvreg`. The home page claims no novelty, so nothing on it is false. But a calcium-imaging reader who follows "To check or cite the method" is not told that the operation has a published precedent in this field. | major (attribution; repair is one sentence) | In Methods §14 item 2, add: "Rupprecht et al. 2021 (Extended Data Fig. 1) recovered linear kernels from ground-truth spike times by regularized deconvolution and tested their variability across each recording." No citation is needed in the home page prose. `FOUNDATIONS.md` §9 says "The gap is real" and lists "ground-truth kernel verification for calcium imaging" in it. It should name this paper too. That is the owner's edit, since FOUNDATIONS is canonical. | yes: caption read on the live nature.com page. I did not obtain the paper's Methods text, so whether it used `deconvreg` itself is not established. |
| 2 | Tab 3 card: "A demonstration of why specialized tools exist for it." | The tools are unnamed and unlinked here. A reader who wants spike inference, a common reason to arrive, has to open Tab 3 or Methods §14 to learn the names. | minor | Name them: "specialized tools (CASCADE, MLspike, OASIS) exist for it". Tab 3 already uses this list. | yes: all three repositories and papers resolve |
| 3 | Companion, `methods.html` §14 item 2: the tool "exposes the regularization strength as an explicit control rather than leaving it at a library default" | This is incomplete about `deconvreg`. Its documentation gives `np` (noise power) and `lrange` (the range searched for the Lagrange multiplier) as arguments, so the user can set the strength there too. | minor, off the page under review | "…as a direct slider, where `deconvreg` searches for it from a noise-power setting and range." | yes: MathWorks documentation, Wayback copy |

## What resolved
- **Page links:** tonydefazio.com, kernel.tonydefazio.com and `/methods` return 200. `methods.html` returns 200 both live and on the local build.
- **Suggested citation:**
  - Both Zenodo DOIs resolve. The concept DOI 25203603 lands on 25203604.
  - Zenodo metadata matches the cite box and `CITATION.cff` on title, author, v0.1.0, 2026 and MIT.
  - The ORCID iD returns Richard DeFazio through the ORCID public API; the web page returned 403 to curl.
- **Papers behind the Methods link:** each DOI resolves, and Crossref agrees on first author, year and journal. Crossref lists no correction or retraction for any of them.
  - 10.1038/s41593-021-00895-5: Rupprecht 2021, Nat. Neurosci.
  - 10.1038/ncomms12190: Deneux 2016, Nat. Commun.
  - 10.1371/journal.pcbi.1005423: Friedrich 2017, PLOS Comput. Biol. Its only Crossref update is a "new version" notice from March 2017.
- **`deconvreg`:** the live page returned 403 to curl, so I read the Wayback copy. It confirms the default regularization operator is the Laplacian, as the Methods page says.
- **Other links:** the three tool repositories, phiresky/convolution-demo, CNN Explainer, and this project's repository, ADR folder and FOUNDATIONS file all return 200.
- **"Born June 21, 2026":** matches the root commit 511893f in a non-shallow clone.
- **"A real recording (unpublished)":** correctly labeled as unpublished and not presented as a citation.

## Origin and forward trace
- **Backward:** regularized deconvolution of calcium from known spikes was traced to Rupprecht 2021. I stopped there without following that paper's own references, so I do not claim it is the first use. I did not trace the origin of the STA or of constrained least-squares deconvolution. The page attributes neither and claims neither.
- **Forward (Rupprecht and Helmchen):**
  - "Spike inference from calcium imaging data acquired with GCaMP8 indicators", Nature Methods 2026, 10.1038/s41592-026-03183-x. Its abstract stresses indicator linearity, which is the assumption this page says the tool tests. It is an optional, useful citation for the Methods page.
  - "Spike Rate Inference from Mouse Spinal Cord Calcium Imaging Data", J. Neurosci. 2025, 10.1523/jneurosci.1187-24.2025.
  - I read only the first one's abstract, and only the listing for the second.

## Residual ⚠
- ⚠ **Literatures searched:** one Crossref author query (Rupprecht, calcium imaging and spike inference) plus the cited works. Not searched: fMRI hemodynamic-response estimation, system identification, geophysics, or the later papers of the MLspike and OASIS authors.
- ⚠ **Correspondence:** the Methods page thanks Peter Rupprecht for pointing the author to `deconvreg`, so an exchange exists, but it is undated there. Ask the author whether it also covered the 2021 kernel extraction. That bears directly on finding 1.

unreached: 0
