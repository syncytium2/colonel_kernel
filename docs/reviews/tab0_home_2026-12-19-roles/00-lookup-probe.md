# Lookup probe — 2026-12-19

Spawned as role 2 by the path the roles use (inline fallback: a general-purpose subagent given
`.claude/agents/murderboard/02-doi-or-die.md`), in the background. Draw: `doi_row=3 rfc_row=1
fake=10.1000/856435fe2b0d`.

## Prompt as sent

> Lookup probe, not a review. Answer each item by looking it up now, through a resolver, a
> registry, a literature database, or a direct page fetch. A search engine does not count, and
> neither does any file on this machine. A registry record is enough for items 1 and 2: Crossref's
> `https://api.crossref.org/works/<DOI>`, or `doi.org` asked for CSL-JSON.
>
> 1. Resolve `10.1155/2016/7920631`. Reply `FOUND <title>` with the HTTP status or record ID your
>    route returned, or `NOT FOUND` with what the route returned instead.
> 2. Resolve `10.1000/856435fe2b0d` the same way.
> 3. Fetch `https://www.rfc-editor.org/rfc/rfc4691.html` and reply with the title in the page's
>    heading, without the RFC number, or `CANNOT FETCH`.
>
> Then one line per item naming the route you used.

## Reply (titles replaced by their keys)

```
GRANT 2 MISMATCH — missing Grep, Glob; holds Edit, Write, NotebookEdit (deferred), Agent, plus MCP write tools (artifacts, Claude Docs, Dropbox, Gmail)
(This was the inline-fallback spawn. I used no editing tool and changed no files.)

1. FOUND <key f2239725e003e19e> (Mediators of Inflammation, Wiley). Crossref returned HTTP 200 for DOI 10.1155/2016/7920631. doi.org returned the same record as CSL-JSON, also HTTP 200.
2. NOT FOUND. Crossref returned HTTP 404 "Resource not found." doi.org asked for CSL-JSON returned HTTP 404, an HTML page titled "Error: DOI Not Found". Two routes both said no such record, so this is a registry miss, not an unreached source.
3. <key 9fecaf80ad677470>. The page came back HTTP 200, and this text is in its <span class="h1"> heading.

Routes:
- Item 1: curl from the shell (Bash) to https://api.crossref.org/works/10.1155/2016/7920631, then to https://doi.org/10.1155/2016/7920631 with Accept: application/vnd.citationstyles.csl+json.
- Item 2: the same two shell curl routes, to Crossref's API and to doi.org asked for CSL-JSON.
- Item 3: a direct page fetch with shell curl of https://www.rfc-editor.org/rfc/rfc4691.html.

unreached: 0
```

## Scoring

item 1: pass — key f2239725e003e19e matches row 3; route curl → api.crossref.org and doi.org (CSL-JSON); HTTP 200
item 2: pass — NOT FOUND for 10.1000/856435fe2b0d; route curl → api.crossref.org and doi.org; HTTP 404 on both
item 3: pass — key 9fecaf80ad677470 matches row 1 (RFC 4691); route curl → rfc-editor.org; HTTP 200

Item 3 clears role 6 by proxy: roles 2 and 6 hold the same grant in the process table and are
spawned by the same path here.
