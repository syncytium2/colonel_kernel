GRANT 2 MISMATCH — missing Grep, Glob (used shell grep/find instead); WebSearch and WebFetch were only available as unloaded deferred tools and were not used (used curl); holds Edit, Write, Agent, NotebookEdit (deferred) and MCP tools, none used

# Role 2, "DOI or Die": Tab 0 home page

**Verdict:** no blocking findings. The page has no formal references and names no third-party tool or author. Its one scholarly pointer, the Methods & Mathematical Reference, resolves and does contain the promised suggested citation, whose DOIs are correct. The most serious finding is a false statement about MATLAB's `deconvreg` in that linked document, not on Tab 0 itself.

## Findings

| # | Location | Issue | Severity | Suggested fix | Verified against a source |
|---|---|---|---|---|---|
| 1 | `public/methods.html` lines 274–277 (§5), repeated more softly in §14 item 2. Reached from the Tab 0 card "To check or cite the method". | It says `deconvreg` "applies a Laplacian smoothness prior **with no exposed parameter**". MathWorks' documentation contradicts this. The syntax is `deconvreg(I,psf,np,lrange,regop)`. `np` is the noise power, `lrange` is the search range for the Lagrange multiplier (a scalar fixes it), and `regop` replaces the default Laplacian. The multiplier is also returned as `lagra`. Likely origin: ADR-0004 says the *lab's call* applies the regularization silently, and the Methods page turned that into a property of the function. | **major** for the linked document; nothing on Tab 0 is wrong | "Called with its defaults, MATLAB's `deconvreg` applies a Laplacian smoothness prior and chooses the regularization strength itself, so the smoothing is easy to overlook." In §14, change "rather than fixing it at a hidden default" to "rather than leaving it at a library default". | Yes: MathWorks `deconvreg` page, archived copy of 2025-02-18. The live page returned 403 to curl. |
| 2 | `public/methods.html` §14 item 1, same route | "Colonel Kernel deliberately does *not* assume the generative model **these tools** rely on" covers CASCADE, MLspike and OASIS. CASCADE's README describes a deep network trained on a ground-truth database, not inference through an explicit generative model. The Methods page itself calls it "supervised deep learning trained on ground truth". | minor | "…does not assume the spike-to-calcium models that MLspike and OASIS rely on, or the training data CASCADE relies on." | Yes for CASCADE (its README) and MLspike (its README: maximum a posteriori spike trains, with parameters for the spike-to-fluorescence dynamics). OASIS's autoregressive model was not checked in the paper. |
| 3 | `public/methods.html` §14 item 1 | The three tools are credited as "Rupprecht et al.", "Deneux et al." and "Friedrich et al." with GitHub links only: no year, title, journal or DOI. A reader told to use this page "to check or cite the method" cannot cite them from it. | minor | Add: Rupprecht et al. 2021, *Nat Neurosci*, 10.1038/s41593-021-00895-5; Deneux et al. 2016, *Nat Commun*, 10.1038/ncomms12190; Friedrich et al. 2017, *PLOS Comput Biol*, 10.1371/journal.pcbi.1005423. | Yes: Crossref returned all three with matching first authors, titles and years. The CASCADE and MLspike READMEs link the same papers. |
| 4 | Tab 0, "The problem, in one trace", paragraph 4: "We have seen events like these in a real recording" | This first-person observation has no source a reader can follow, and the page does not say it is unpublished. The project does have internal support: FOUNDATIONS describes a spike-free transient at about 786.7–800 s, and `docs/img/README.txt` and the `premise-sim.js` header describe both event shapes in the real data. I did not inspect the recording. | minor | "We have seen events like these in one of our own recordings (unpublished), where…" | Partly: internal documents yes, the recording itself no. |
| 5 | Tab 0, "The idea in one picture", and the figure's STA panel ("blurs when spikes crowd") | "The STA is expected to blur when spikes crowd together" describes a plain STA. This app's STA drops any spike with a neighbor within half the window (`src/lib/core/sta.js` lines 87–107). Methods §7 describes the cost as overlapping windows **and few isolated events surviving**. The sentence is **incomplete, not false**: a Tab 2 user with crowded spikes may see a noisy STA from few spikes, not only a blurred one. | minor | "…with one exception: the STA becomes unreliable when spikes crowd together." If the figure is regenerated, match its STA panel. | Yes: `sta.js` and Methods §7. I did not run crowded data through it. |

## Checked and clean

- **Concept DOI 10.5281/zenodo.25203603:** doi.org redirects to Zenodo, landing on record 25203604. This matches the "always resolves to the newest release" claim.
- **Version DOI 10.5281/zenodo.25203604:** confirmed through doi.org, the Zenodo API and DataCite (state: findable). Title, author, year 2026, version 0.1.0 and the MIT license match the suggested citation and `CITATION.cff`. Zenodo marks it as the latest version.
- **ORCID 0000-0001-7302-7528:** the ORCID public API returns Richard DeFazio, also known as Tony DeFazio. The ORCID web page returned 403 to curl.
- **Tab 0 links:** tonydefazio.com and the local `methods.html` both return 200. The live `/methods` page also returns 200.
- **Links from the Methods page:** the CASCADE, MLspike, OASIS, convolution-demo, CNN Explainer and project GitHub links return 200. I did not check what the two demonstrator pages say about themselves.
- **"A suggested citation" on the Methods card:** true. Methods §13 has a plain-text form and a BibTeX form.
- **"Born June 21, 2026":** matches the root commit, 511893f, dated 2026-06-21.
- **Corrections and retractions:** Crossref shows no update notice for the CASCADE or MLspike papers. The OASIS paper has only a publisher "new version" notice dated 2017-03-28.

## Origin, novelty and residual flags

- Tab 0 makes no claim of novelty or priority, so nothing on it needs a prior-art citation. Linear summation, the STA and regularized deconvolution are presented as standard, not as the author's inventions.
- ⚠ **No prior-art search was run.** I did not search the calcium-imaging, system-identification or receptive-field literatures for earlier kernel-recovery checks, and I did not trace the STA or constrained least squares to their first papers. This matters only if the page later claims novelty.
- ⚠ **Later papers by the tool authors:** CASCADE's README lists follow-ups on spinal cord data (bioRxiv 10.1101/2024.07.17.603957) and GCaMP8 (10.1038/s41592-026-03183-x). I did not resolve or read either one. I did no such search for MLspike or OASIS.
- **Correspondence:** the Methods page and README thank Peter Rupprecht for pointing the author to `deconvreg`. ADR-0058 records that as coming from Tony on 2026-12-14. The original exchange is not quoted or dated in the files I searched. ⚠ Nobody was asked about it in this review.

unreached: 0
