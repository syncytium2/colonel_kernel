# ADR-0058: Numbered releases, archived on Zenodo for a DOI

## Status

Accepted (Tony, 2026-12-14: "start numbering"). Supersedes the README's "not versioned for
release". First release: v0.1.0. Not murderboarded.

## Context

The tool is to be citable, including from a manuscript. A Zenodo DOI is minted per GitHub
release, so a DOI means numbered releases; until now the README said there were none and the
citation asked for a commit ([handoff](../handoff-from-no_peak_2026-08-27.md)).

## Decision

- Releases are tagged `vMAJOR.MINOR.PATCH`, starting at `v0.1.0`. `0.x` claims neither
  stability nor peer review; the README still says "Not peer reviewed".
- Each release is archived through the existing Zenodo account linked to `syncytium2`.
- `CITATION.cff` is the single citation-metadata file: one author, Richard Anthony DeFazio,
  with ORCID 0000-0001-7302-7528 (the name his ORCID profile carries). A `.zenodo.json` is
  added only if Zenodo turns out not to take the ORCID from `CITATION.cff`.
- The abstract records the history: a JavaScript port and teaching version of the author's
  MATLAB pipeline, built on MATLAB's `deconvreg`, with the JavaScript written by Claude Code
  under the author's direction. The README authorship note says the same.
- `docs/img/roi1_trace.png` stays in the tree and so in the archives. It is from a slice with
  no treatment that will not be used (Tony, 2026-12-14: "I don't care what happens to it").

How a release is cut: [docs/release.md](../release.md).

## Consequences

The version lives in four places (`package.json`, `package-lock.json`, `CITATION.cff`, the
Methods page); the release checklist names all four. Zenodo records cannot be withdrawn, so
anything in the tree at a tag is archived for good.

## Outcome

2026-12-14: v0.1.0 minted. Concept DOI 10.5281/zenodo.25203603; v0.1.0 DOI
10.5281/zenodo.25203604. Zenodo took the author and ORCID from `CITATION.cff`, so no
`.zenodo.json` was added. The README and the Methods page acknowledge Peter Rupprecht for
pointing to `deconvreg` (Tony, 2026-12-14).
