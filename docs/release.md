# Cutting a release

Releases exist so the tool can be cited (ADR-0058). Each GitHub release is archived by Zenodo,
which mints a DOI for that version; the concept DOI resolves to the newest release.

Versions are `vMAJOR.MINOR.PATCH`. `0.x` makes no stability or peer-review claim.

## Every release

1. On a branch, set the version in **all four** places, then merge to `main`:
   - `package.json` and `package-lock.json`: `npm version X.Y.Z --no-git-tag-version`
   - `CITATION.cff`: `version:`
   - `public/methods.html`: the header's "Version" and the footer, and the version in the
     How-to-cite forms
2. `npm run deploy` from `main`, so the live Methods page shows the version being released.
3. On GitHub, create a release from `main` with tag `vX.Y.Z`. Zenodo archives it on the
   release webhook; no workflow file is involved.
4. Open the new Zenodo record and check: title, version, the author name, and that the
   **ORCID** shows. Zenodo takes these from `CITATION.cff` (confirmed on v0.1.0), so there is
   no `.zenodo.json`.
5. On a branch, put the new **version** DOI in both How-to-cite forms in `public/methods.html`
   and in the README's citing section; merge and `npm run deploy`. The concept DOI in
   `CITATION.cff` and the README badge never changes.

## First release only (v0.1.0) — done 2026-12-14

Before step 3, the repository owner enables `syncytium2/colonel_kernel` in the existing Zenodo
account's GitHub settings (the account that minted `murderboard`'s DOI; do not create a second
account). After the record exists, on a branch:

- add `doi:` (the **concept** DOI) to `CITATION.cff`;
- add the Zenodo DOI badge and the concept DOI to the README's "Status, citing, and getting in
  touch";
- add the DOI to both How-to-cite forms in `public/methods.html`;

then merge and `npm run deploy` again. These are not a new version.
