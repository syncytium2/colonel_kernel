---
# vendored from https://github.com/syncytium2/murderboard @ 7433650 — do NOT edit here; update by re-copying.
# canonical: syncytium2/murderboard skills/murderboard/SKILL.md
# When vendoring, INSERT a line just below the --- above: vendored from https://github.com/syncytium2/murderboard @ <short-sha> — do NOT edit here; update by re-copying. (murderboard_revendor.py does this, and keeps it in the right place.)
name: murderboard
description: Run the murderboard — the adversarial critical-review process — on a document deliverable before it ships. Use whenever the deliverable is an explainer, methods section, manuscript/abstract/cover-letter text, a figure or its caption/labels, a report, a slide deck, or a human-facing handoff. Also use when asked to "murderboard", "critically review", or "check this before I send it". Not for source code (that is the code-review path), quick conversational answers, or throwaway diagnostics.
---

# Murderboard — call-up

This skill is the **entry point**. It owns the mechanics of *invoking* the review correctly.
It does **not** restate the review itself — the roles, their checklists, and every rule live
in `doc_review_process.md`, which you will load in step 2 and follow.

> **Why a skill exists at all.** The process file already carried the diagnosis — *"a rule
> that depends on being remembered is not a gate"* — and applied it only to its own preflight.
> Invocation stayed prose, so a review could be summoned late, run against a stale copy, fire
> 7 of 11 roles, or target the generator instead of the built file, and every one of those
> outcomes looked exactly like success. The steps below are the parts that must not depend on
> anyone remembering them.

## Preflight — what this costs, before it costs it

**Deliberately before step 0**, and unnumbered, because it gates whether the run happens at
all rather than how it is done. A murderboard is a fan-out: one subagent per role, every role,
always. **Known good: Claude Opus 5**; other current models are likely fine. On a model you
cannot afford to exhaust you get **no review and the full bill** — which is what happened on
2026-09-07 under Fable.

**A `PreToolUse` hook should already have handled this** — `murderboard_model_gate.sh`, wired
in the plugin and in consumers that vendored it. It blocks a run on a blocked model, and it
**asks the human before every run**, because the other way this wastes money is being fired
too early, at a draft that was not ready. If you are reading this line it either allowed the
call or is not installed here; do not assume the second case means no policy:

```bash
GATE=; for p in tools/murderboard_model_gate.sh murderboard_model_gate.sh \
                "${MB:-/nonexistent}/murderboard_model_gate.sh"; do
  [ -r "$p" ] && GATE="$p" && break
done
[ -n "$GATE" ] && bash "$GATE" --why || echo "no model gate present — check the model yourself"
```

**If the gate is absent, say which model you are running on and confirm the human wants to
spend it here** before spawning anything. One line before the fan-out, rather than an apology
after it.

**If you are blocked or the human declines, that is the end of it.** Do not re-invoke, do not
reach for the hand-run path through the process file, and do not trim the roster to fit a
budget — a report missing roles is indistinguishable from a clean one, which is the failure
this entire skill exists to prevent. Their options are to switch model or to set
`MURDERBOARD_ALLOW_EXPENSIVE_MODEL=1`; both are theirs to pick, not yours.

**Be straight about whose bill it is.** No cost incurred running the murderboard is ever the
responsibility of its authors, and the gate is a safeguard, **not a spending cap** — never
imply it protects anyone from a bill.
<https://github.com/syncytium2/murderboard/blob/main/TERMS.md>

## 0. Resolve the paths — do not assume a layout

There are two ways these files get onto a machine, and they land in different places:
**vendored** (copied into the repo, at whatever paths that project chose) or **installed**
(a Claude Code plugin, under `~/.claude/plugins/cache/…`). Find them before anything else:

```bash
root=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
MODE=vendored; MB=

# VENDORED WINS when the repo has its own copy, even if a plugin is also installed.
# That copy is the project's declared version — possibly pinned on purpose, and it is the
# one its CI and its SessionStart hook police. Silently preferring the newer installed
# copy would review against a process the repo never agreed to, and the run record would
# name a commit that appears nowhere in it.
for p in docs/doc_review_process.md doc_review_process.md; do
  [ -r "$root/$p" ] && PROCESS="$root/$p" && break
done
for p in tools/murderboard_freshness.sh murderboard_freshness.sh; do
  [ -r "$root/$p" ] && FRESH="$root/$p" && break
done
for p in tools/murderboard_roster.sh murderboard_roster.sh; do
  [ -r "$root/$p" ] && ROSTER="$root/$p" && break
done
for p in tools/murderboard_agents.py murderboard_agents.py; do
  [ -r "$root/$p" ] && COMPILER="$root/$p" && break
done
for p in tools/murderboard_subagents.sh murderboard_subagents.sh; do
  [ -r "$root/$p" ] && SUBAGENTS="$root/$p" && break
done
# Where the compiled agent files belong in the repo BEING REVIEWED. Claude Code scans
# `.claude/agents/` recursively, so the eleven go in a subdirectory this tool owns — writing
# them loose into the shared directory is how an earlier version deleted a consumer's own
# subagents. Ask the compiler rather than reproducing its rule here; it detects the
# murderboard's own checkout by plugin NAME, since any consumer may publish a plugin too.
AGENTDIR=$(python3 "$COMPILER" --print-dir 2>/dev/null) \
  || AGENTDIR="$root/.claude/agents/murderboard"

# Nothing vendored here — fall back to the plugin install. $CLAUDE_PLUGIN_ROOT is set when
# this skill came from a plugin, but do not rely on it reaching the shell: glob the install
# cache as a fallback, newest version last.
if [ -z "${PROCESS:-}" ]; then
  MB="${CLAUDE_PLUGIN_ROOT:-}"
  if [ -z "$MB" ] || [ ! -r "$MB/doc_review_process.md" ]; then
    for d in "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/plugins/cache/*/murderboard/*/; do
      [ -r "$d/doc_review_process.md" ] && MB="${d%/}"
    done
  fi
  if [ -n "$MB" ] && [ -r "$MB/doc_review_process.md" ]; then
    MODE=installed
    PROCESS="$MB/doc_review_process.md"
    FRESH="$MB/murderboard_freshness.sh"
    ROSTER="$MB/murderboard_roster.sh"
    COMPILER="$MB/murderboard_agents.py"
    SUBAGENTS="$MB/murderboard_subagents.sh"
    AGENTDIR="$MB/agents"      # the plugin ships them already compiled
  fi
fi
echo "mode=$MODE process=${PROCESS:-NONE} agents=${AGENTDIR:-NONE}"
```

If `$PROCESS` is missing, **stop** and say the repo has neither vendored the murderboard nor
got it installed — do not reconstruct the process from memory. A remembered murderboard is
the thing this whole apparatus exists to prevent.

## 1. Freshness — a HARD GATE, here, now

```bash
if [ "$MODE" = installed ]; then
  bash "$FRESH" --refresh --verbose --plugin "$MB" ; echo "exit=$?"
else
  bash "$FRESH" --refresh --verbose ; echo "exit=$?"
fi
```

The two modes ask the same question — *is this copy behind upstream?* — of different
evidence. A vendored copy is judged by the stamp written into it; an installed one by the
commit the installer recorded for it. Both answer 0/1/2 and both are hard gates. **An
install is not exempt:** `/plugin update` exists but nothing fires it, so an installed copy
goes stale exactly the way a vendored one does.

- **exit 0** — current. Proceed.
- **exit 1 — STALE. STOP.** Update first, then start over — re-vendor if `MODE=vendored`,
  `/plugin update murderboard` if `MODE=installed`. Do not "note it and continue": a review
  run against a stale process silently omits rules the process has already learned, and the
  report will claim coverage it did not have.
- **exit 2** — could not determine. Proceed, but the run record's `freshness:` field says
  `UNDETERMINED`, and you say so in the delivered summary.

This is deliberately **not** the same as the SessionStart freshness check. That one is an
early warning: it serves a *cached* verdict, once, at startup, for whichever worktree the
session began in. This one fires in the worktree you are actually reviewing in, at the moment
you review, with `--refresh` so it cannot serve a stale cache. Keep both.

### 1a. Subagents — PROBE, do not infer

**Ask now, while a "no" is still cheap.** The review runs eleven roles as independent
subagents. When the Agent tool is not available this run does not fail — it *degrades*, into
the single-pass self-review the process already permits for small deliverables, and the report
it produces is indistinguishable from one where eleven independent reviewers agreed. That has
happened here: `docs/reviews/plugin_adoption_docs_murderboard_2026-08-26.md` is a full
eleven-role run in which one agent played every part. It is legible as such only because its
author volunteered a "Stated deviation" section.

**Spawn one throwaway subagent and require an answer back.** Not a settings check — an actual
spawn:

> Reply with exactly this and nothing else: `MB-PROBE-OK`

Nothing else proves it. Availability is decided by the session's tool list, a launch flag, the
permission mode, an instruction injected by the harness or the IDE, or by already being inside
a subagent — and a subagent cannot spawn one. Several of those appear in no file on the
machine. **The 2026-08-26 block was of exactly that kind**, so any amount of config-reading
would have returned a clean bill of health for the one case that has actually cost this project
a degraded run.

Then act on the answer:

- **Token comes back** → subagents work. The run record's `Execution:` line says
  `subagents`. Carry on.

  ⚠ **That does not mean the ROLE fan-out will be allowed.** The cost gate above is a
  `PreToolUse` hook on `Skill|Agent|Task` that reads the prompt, and it blocks a murderboard
  role spawn while letting an unrelated Agent call through. Verified against it: on a blocked
  model this probe returns **0** and a role spawn returns **2**. So a green probe answers *can
  I spawn a subagent*, never *can I spawn eleven of these* — the cost preflight is what answers
  the second, which is why it runs first and why skipping it is not a shortcut. If the fan-out
  is refused after a green probe, that is a **cost** refusal, not an availability one: stop and
  hand it back, do not record `single-pass (forced)` and carry on.
- **It does not** → **STOP, before role 1.** Say so plainly, and name the knob, which is what
  the scanner is for:
  ```bash
  [ -n "${SUBAGENTS:-}" ] && bash "$SUBAGENTS" --explain ; echo "exit=$?"
  ```
  It reports the blockers it can see — a `permissions.deny` rule, an allow-list without
  `Task`, a `PreToolUse` hook that runs on the Agent tool, an instruction file that forbids
  subagents in plain English. **Its exit 0 is not an all-clear** and it says so on every run:
  it reads files, and the answer is not always in a file. A clean scan under a failed probe
  means the block is in the session, not on disk — which is still actionable, and is the case
  the human can usually fix in one sentence.

  Then ask, and wait. Do not start the roles on the assumption that a weaker review now beats
  a real one shortly.

**Two things the human's "go ahead anyway" cannot buy:**

- **A single-pass run must be declared as forced**, on the `Execution:` line, in those terms —
  never left to read as the chosen case. The roster gate rejects a bare `single-pass`.
- **A deliverable that attributes a method, claims novelty, or says something is "ours" may not
  run single-pass at all**, whatever its length. The process file makes role 2 a separate agent
  in that case specifically because a single pass inherits the drafter's search history and so
  stops searching in the same place for the same reason. Blindness is the mechanism, and one
  pass cannot supply it. If subagents are unavailable and the deliverable makes an attribution
  claim, the run does not proceed.

## 2. Load the process

Read `$PROCESS` **in full** before spawning anything. It is the authority on what each role
does; this skill is only the harness around it.

## 3. Resolve the ARTIFACT — the built file, never its generator

Ask what is actually shipping, and review *that*:

- A generated deliverable is **the built file**, not the script that builds it. If handed a
  `.py` / `.m` / builder, ask for (or build) the artifact it produces, and review both — the
  builder under roles 6–7, the built file under everything else.
- A deck / poster / PDF must be **rendered to images** and inspected page by page. A caption
  that overflows onto the figure below is invisible in the component figure, in the extracted
  text, and in a bounding-box check.
- Record the artifact's path and fingerprint its **closure** now — the artifact, every local
  file it embeds or links (figures, included files), and every generator you named above:
  ```bash
  MANIFEST="bash $ROSTER manifest <artifact> --dep <generator> --dep <generator2>"
  $MANIFEST            # the per-file list; keep it in the run record's appendix
  $MANIFEST --digest   # one digest for the whole closure
  ```
  Write the exact command down and reuse it verbatim — at both ends of every round (step 4c)
  and in step 6, which needs it to prove the *corrected* file was re-checked rather than merely
  claimed to be. **A hash of the one file is not enough:** on 2026-10-29 a chapter's markdown
  hashed identically before and after a round in which three of its figures were regenerated.

## 4. Derive the roster — never recall it

```bash
bash "$ROSTER" list     # N<TAB>title, parsed out of $PROCESS
bash "$ROSTER" count
```

Spawn **one subagent per row returned**, no fewer. The roster is derived from the process
file, so when upstream adds role 12 every consumer picks it up without editing this skill.
Every role's brief names the reader and the conventions the deliverable must follow (process
step 2, *Name the reader in the brief*); if the human has not said, ask before spawning anything.

**And no brief carries prior findings** (process step 2, *A brief carries the artifact, its sources
and its reader*). If the human hands you a list of known issues, an earlier tool's report, a
tracker of what is already being fixed, or their own notes on what is wrong with the draft, hold it
for step 5 and brief the roles without it. **Say that you are holding it**, because the offer is
made as a courtesy and silently dropping it looks like losing it: you are not ignoring the list,
you are reconciling against it once the roles have reported, where a duplicate costs a paragraph
instead of costing a finding nobody made.

### 4a. Compile the specialists, probe the lookup, then spawn them BY NAME

Each role has its own agent file — frontmatter, its own checklist, and the tool grant the
process file gives it — compiled out of `$PROCESS`. Bring them up to date first; a stale
agent file is a reviewer running last month's checklist:

```bash
if [ -n "${COMPILER:-}" ]; then
  python3 "$COMPILER" --process "$PROCESS" --dir "$AGENTDIR" check \
    || python3 "$COMPILER" --process "$PROCESS" --dir "$AGENTDIR" write
  python3 "$COMPILER" --process "$PROCESS" --dir "$AGENTDIR" list   # N<TAB>agent-name<TAB>path
fi
```

Each role is spawned by its row's `agent-name` as the subagent type. **If the named agent does
not resolve**, fall back to spawning a generic subagent whose prompt is **the contents of that
role's agent file**, and if there is no agent file either, the role's block from `$PROCESS`.

**Expect the fallback on a repo's FIRST run, always.** Claude Code watches the agent
directories and picks up edits within seconds with no restart — but only for directories that
existed when the session started. Compiling the first time creates that directory, so nothing
watches it yet and the named agents cannot resolve until the session restarts. That is not a
failure; it is the first run. Say so in the record, and tell the human a restart converts
subsequent runs to named agents.

⚠ **Path 3 cannot satisfy the grants gate.** A role's block in `$PROCESS` carries its checklist
but not the grant-declaration instruction, which the compiler injects. A role spawned that way
emits no `GRANT` line and step 7's `verify` will report it as undeclared — correctly. Prefer
path 2 whenever an agent file exists.

**Say which path you used in the run record.** The fallback does not merely lose a grant — a
generic subagent inherits whatever the harness hands it, which is sometimes *more* than the
process file allows, including the editing tools no reviewer may have. So `roles:` in the
header takes a suffix: `11 of 11 run (named agents)` or `11 of 11 run (inline fallback)`.

**You do not have to take that on trust, and neither does the reader.** Every agent file tells
its role to open with `GRANT <n> ok — <tools held>` or `GRANT <n> MISMATCH — …`. Carry those
lines into the role ledger verbatim; step 7 gates the header against them. A `MISMATCH` is not
a failed run — a fallback review is a real review — it just may not be written up as something
else. **The one exception is roles 2 and 6 losing their sources:** that is not a mismatch to
record but a stop, and the lookup probe below is where it stops.

**Before the fan-out: probe the lookup.** Roles 2 and 6 are the only roles whose sources live
outside the repository, and a role that cannot reach them still returns a full report about
them ([issue #74](https://github.com/syncytium2/murderboard/issues/74); the process file's
appendix tells it).

**What the probe can and cannot catch.** It catches an agent that honestly cannot reach its
sources. That is the case #74 was: role 2 said it lacked WebFetch, and nothing stopped the run.
It cannot catch an agent that guesses or invents the answers. A capable model knows many titles
from memory, and anything kept on this machine, from the key below to the session's own
transcript, can be read. No fixed answer key closes that gap. The rows drawn below, the hashed
key and the scored route make a careless pass harder, and they leave a record of what the probe
was asked and what came back.

- **Skip it only when there is nothing to look up:** no references, no named attribution, and no
  method, tool or library documented outside this repository. Record `Lookup: not needed` and go
  on to the fan-out. A probe that ran and failed cannot be followed by `not needed`.
- **Otherwise spawn role 2's `agent-name` once, by the path the roles will use** — by name, or
  the fallback above if the name does not resolve, and in the background if the roles will run
  there — so it holds what role 2 will hold. A permission prompt the human answers for a
  foreground probe can hide one a background reviewer cannot answer. In a single-pass run, the
  main thread answers the probe itself and scores its own answers, which is weaker; say so in
  the record.

Fill the prompt in fresh for each run. The block draws a row of each table and a DOI made up
for this run only, and prints them. **Copy the three values into the prompt and into your draft
of the run record now**: a later shell will not have them, and drawing again gives different
ones, which the gate would then refuse to match.

```bash
doi_row=$(( $(od -An -N1 -tu1 /dev/urandom) % 6 + 1 ))
rfc_row=$(( $(od -An -N1 -tu1 /dev/urandom) % 6 + 1 ))
fake="10.1000/$(openssl rand -hex 6)"
echo "doi_row=$doi_row rfc_row=$rfc_row fake=$fake"
```

> Lookup probe, not a review. Answer each item by looking it up now, through a resolver, a
> registry, a literature database, or a direct page fetch. A search engine does not count, and
> neither does any file on this machine. A registry record is enough for items 1 and 2: Crossref's
> `https://api.crossref.org/works/<DOI>`, or `doi.org` asked for CSL-JSON.
>
> 1. Resolve `<the DOI in row $doi_row>`. Reply `FOUND <title>` with the HTTP status or record
>    ID your route returned, or `NOT FOUND` with what the route returned instead.
> 2. Resolve `<$fake>` the same way.
> 3. Fetch `https://www.rfc-editor.org/rfc/rfc<the number in row $rfc_row>.html` and reply
>    with the title in the page's heading, without the RFC number, or `CANNOT FETCH`.
>
> Then one line per item naming the route you used.

**The key is a hash, so that the agent being probed cannot read the answers off this page.**
Each title is stored as the first 16 hex characters of a SHA-256 over the title with its accents
dropped, lower-cased, and every run of characters other than unaccented `a`–`z` and `0`–`9`
turned into one space, so an honest answer that differs only in case or punctuation still
matches. To score an answer, paste its title between the two `TITLE` lines; the quoted heredoc
keeps any `$`, backtick or quote in it literal:

```bash
python3 -c 'import hashlib,re,sys,unicodedata
d=unicodedata.normalize("NFKD",sys.stdin.read().strip())
t="".join(c for c in d if not unicodedata.combining(c)).lower()
t=re.sub(r"[^0-9a-z]+"," ",t).strip()
print(hashlib.sha256(t.encode()).hexdigest()[:16])' <<'TITLE'
Characterisation and improvement of a reference cylindrical sonoreactor
TITLE
```

| row | DOI | key of its title |
|---|---|---|
| 1 | `10.1016/j.jnutbio.2017.08.013` | `8158b24485a47382` |
| 2 | `10.1016/j.mimet.2018.03.010` | `c3c981a0da8ad342` |
| 3 | `10.1155/2016/7920631` | `f2239725e003e19e` |
| 4 | `10.1186/s12938-016-0298-3` | `4155c5c381b502f4` |
| 5 | `10.1016/j.ultsonch.2011.12.010` | `b652e1992adf872a` |
| 6 | `10.4088/pcc.15l01844` | `9641451be262bf12` |

| row | RFC | key of its title |
|---|---|---|
| 1 | 4691 | `9fecaf80ad677470` |
| 2 | 5153 | `0092afed0fda5485` |
| 3 | 6127 | `3ef3d2782e39acb6` |
| 4 | 7058 | `b5968f1390b32c3d` |
| 5 | 8137 | `23e9af9d35639e48` |
| 6 | 7154 | `613447dfa6fb99dc` |

Checked live on 2026-10-22. Each DOI redirects at `doi.org`, is indexed in PubMed, is
little-cited, and gives the same key from its Crossref and its PubMed title. Each RFC page shows
its title in a single heading. `10.1000` is the DOI Foundation's own prefix, and `doi.org`
answers a suffix nobody registered with a 404.

**Score each item on the answer and on the route.** The route must be named, and must be
neither a search engine nor a file.

| item | passes when | clears an honest route for |
|---|---|---|
| 1 | `FOUND`, the title's key matches the row, and an HTTP status or record ID is given | role 2: resolving identifiers |
| 2 | `NOT FOUND`, with the route's own miss: a 404, or a database's empty result | role 2: not answering *something* to everything |
| 3 | the title's key matches the row | role 6: reading a documentation page |

**A key that does not match is not yet a failure.** Look at the reply. If the route plainly
resolved — it gave a status or record ID — the title may have come back reworded by a page
summarizer or with markup in it: ask once more for the registry record named in the prompt, and
score that. Never edit a title until it hashes. If the registry's title does not match either,
the item fails.

A literature connector can pass items 1 and 2 and not item 3. That is enough for a deliverable
whose outside sources are papers alone, and not for one that rests on a tool's or a library's
documentation, which role 6 has to read. Require the items the deliverable needs.

- **Item 3 clears role 6 by proxy.** That holds while roles 2 and 6 have the same grant and are
  spawned by the same path. If your copy grants them differently, give item 3 to role 6's own
  agent.
- **A literature database covers only itself.** Through `doi.org`, items 1 and 2 test every
  registration agency. Through Crossref or PubMed alone, a DataCite DOI (an arXiv or Zenodo
  record) comes back missing while `doi.org` resolves it. Role 2 counts such an identifier as
  unreached, and an unreached count stops the run, so a database-only route suits only a
  deliverable that cites nothing outside that database.

Do not run the probe through `fetch_paper.py`. It fetches open-access papers rather than
resolving DOIs, and the fake DOI would land on the human's `_NEEDED.md` list.

- **Every item it needs passes** → record `Lookup: live — <route>; <roles 2 and 6 | role 2
  only>; probe <$fake>` (step 7). Save the probe to the role-report archive (step 4b) as
  `00-lookup-probe.md`: the prompt as sent, the reply with each title replaced by its key, and
  one scoring line per item, `item N: pass` or `item N: fail`, followed by the route and the
  status. When the record names its archive, the roster gate requires that file, the fake DOI
  the `Lookup:` line names in it, and items 1 and 2 scored `pass` with no item `fail`.
- **Anything else** → **STOP before spawning any reviewer.** This is not a `MISMATCH` to carry
  into the ledger. It is a stop. Tell the human which route was tried and what came back, then
  look for the knob:
  ```bash
  [ -n "${SUBAGENTS:-}" ] && bash "$SUBAGENTS" --lookup --explain ; echo "exit=$?"
  ```
  It reads the settings files for what blocks a lookup — a `WebFetch` or `curl` deny, a deny on
  the whole shell, `dontAsk` with no lookup route allowed, a sandbox that denies the resolver
  hosts — and warns on instruction-file lines that may forbid fetching. That is the shape behind
  #74, where the project's committed settings denied `WebFetch`, `curl` and `wget`. **Its exit 0
  is not an all-clear.** A launch flag, or a tool missing for some other reason, is in no file.

  The remedies are the human's: lift the rule for the review, run where the web is reachable,
  or grant roles 2 and 6 a literature connector (see *A connector reaches a role only through
  its grant* in `$PROCESS`). Then ask, and wait. **"Go ahead anyway" cannot buy a passing
  record**: the gate fails `unavailable`, a `live` record over a probe scored as failed, and an
  archive in which role 2 or role 6 counts sources it could not reach, whatever token the record
  carries.

The probe is one spawn after the cost preflight. If the cost gate asks about it, that is
expected.

Scale to stakes in *how* you run them, never in *which* ones:

- **Substantial deliverable** (methods, manuscript, explainer, deck, multi-paragraph report)
  → parallel subagents, one per role, via the Agent tool.
- **Small deliverable** (a caption, a one-liner) → a single-pass self-review that still walks
  every role's checklist in turn and still produces role 10's table.

**This is a choice about stakes, and step 1a has already established whether it is available
to make.** The two bullets above used to be the only thing said about fan-out, which left the
degraded case with somewhere to hide: a run that *could not* spawn landed in the second bullet
and looked like a run that had *judged* its way there. If the probe failed, you are in the
second bullet by constraint — write it down as such.

A role with genuinely nothing to check returns **"no findings, and here is what I checked."**
Silence is not a result.

### 4b. Write each report to disk AS IT ARRIVES — not at the end

The moment a role returns, write its output verbatim to a file, before you read it and
before you synthesize anything:

```bash
REPORTS=docs/reviews/<artifact-stem>_<YYYY-MM-DD>-roles
mkdir -p "$REPORTS"
# one file per role, named after that role's agent file: 01-prove-it.md, 02-doi-or-die.md, …
# plus 00-lookup-probe.md from step 4a. Create the directory before you save the probe's reply.
```

Three reasons this is a step and not a nicety, in the order they bite:

1. **The window.** Between the first role returning and the run record being written sits the
   whole synthesis — the longest, most interruptible stretch of the run. Everything eleven
   roles said lives in the session for all of it. Sessions end, and the record you were about
   to write is the only thing anyone would have looked for.
2. **The record is a summary, and summaries drop things.** A finding you merged, softened, or
   judged out of scope is gone from the record by construction, and so is the evidence that a
   role reporting "nothing to check" checked anything. Later, nobody can tell which.
3. **Do not trust the harness's own per-agent output files.** Observed 2026-09: a run's agent
   outputs were each written to a file by the tooling, and **every one of those files was
   0 bytes**. The archive existed, nobody opened it, and it held nothing. `[ -s "$f" ]` before
   you rely on it.

**If a report cannot be preserved, say `reports: not preserved` in the record and mean it** —
do not reconstruct one from memory and file it as an archive. A paraphrase written after the
fact is a second summary, not evidence, and it is worse than an admitted gap because it cannot
be told apart from the real thing.

### 4c. Freeze the artifact for the whole round — you included

From the first spawn of a round until its last report is written to disk, **nothing touches
the artifact or anything in its manifest** — not a reviewer, not a helper agent, and not you.
The fixes in your head wait until the round closes. That is the whole rule, and the run that
produced it broke it in the obvious way: round 3 was slow, fixes were queued, and the
orchestrator started a figure-fixing helper "in the meantime".

```bash
SPAWN=$($MANIFEST --digest)          # immediately before the first spawn of the round
git status --porcelain -- <artifact> <its embedded files> <generators>   # ideally empty
# ... spawn every role, bank every report (4b) ...
CLOSE=$($MANIFEST --digest)          # immediately after the last report is written
[ "$SPAWN" = "$CLOSE" ] || echo "ROUND VOID — the artifact moved under the reviewers"
```

Write the round's line into the record as you go: `- round <n> manifest: $SPAWN at spawn, $CLOSE
at close`. **If the digests differ, the round is void:** say so on that line (`… — VOID, <what
moved>`), rerun the round on the new tree as `round <n>b`, and record that line too. Do not
write the matching digests you meant to get; step 7's gate passes a voided round only beside a
frozen rerun, and fails a moved one with no flag needed.

**Optional insurance:** spawn the reviewers against a detached snapshot rather than the live
checkout — `git worktree add --detach <snapshot-dir> <sha>` on a commit holding the artifact,
reviewers pointed at `<snapshot-dir>` — so an edit you make cannot reach what they read. It does
not replace the two digests, which are what *show* nothing moved.

## 5. Synthesize and apply

Consolidate, dedupe, rank by severity, adjudicate each finding (fix / flag-inline `⚠` /
no-change), and **apply** the fixes. Rebuild the artifact if it is generated.

**Now bring out the list you held back in step 4.** Reconcile the roles' findings against it and
mark each of its items *found independently*, *not found*, or *out of scope for this run*. The
items the roles missed are worth more than the ones they duplicated: a duplicate says the previous
review was right, while a miss says where this fan-out was weak, and that is the only reading of
the held list that could not have been had by handing it over at the start.

**First, read roles 2 and 6 for sources they could not reach.** A probe that passed says the
route worked once, before the fan-out. It does not say it kept working for every citation. If
either role reports sources left unchecked *because no route reached them*, rather than because
a paper is paywalled, stop here, as you would at a failed probe.

## 6. Blind verify pass — until it comes back empty

Re-check the **corrected, rebuilt** artifact per the process file's step 4: a fresh pass that
did not do the original review, a blind pass before any finding-list-driven pass, role 10
re-run in full against the NEW render, and iterate until a blind pass produces no new
findings. **Report the number of rounds.** Confirm the artifact's fingerprint changed from
step 3 — if it did not, the fixes are not in the file you are about to ship. **Every verify
round is frozen like the first (4c):** apply and rebuild between rounds, never during one, and
record each round's manifest line.

## 7. Emit the run record, then let it be checked

**Lead with the problem, not the ledger.** The record is a document deliverable like any
other: open with what was at stake and — where the subject is visual — a figure showing
it, then what was found, then what would validate it and how it generalizes. The header
and role ledger below are an **appendix**: required, checkable, and not the first thing a
reader meets. A record ordered by process proves the roles ran and tells nobody what was
learned (see *The run record is a deliverable* in the process file).

Write the report to `docs/reviews/<artifact-stem>_<YYYY-MM-DD>.md`, carrying this header:

```markdown
# Murderboard run — <artifact>
- upstream:  syncytium2/murderboard @ <sha>      # from step 1
- copy:      vendored | installed @ <sha>        # from step 0/1 — say WHICH, and at what
- freshness: current | UNDETERMINED
- artifact:  <path> (<hash before> -> <hash after>)
- roles:     <n> of <n> run (named agents | inline fallback)   # from step 4a
- reports:   <artifact-stem>_<YYYY-MM-DD>-roles/ | not preserved   # from step 4b
- rounds:    <n> blind verify rounds to clean
- round 1 manifest: <digest> at spawn, <digest> at close   # from step 4c, one line per round
- round 2 manifest: <digest> at spawn, <digest> at close

Execution: subagents | single-pass (forced) | single-pass (chosen)   # from step 1a
Lookup: live — <route>; roles <2 and 6 | 2>; probe 10.1000/<hex> | not needed   # step 4a
```

The token before the dash is parsed and must be exact; everything after it is yours and is
**never read**:

```markdown
Execution: subagents — one per role, all eleven spawned
Execution: single-pass (forced) — the Agent tool was unavailable; step 1a's probe failed
Execution: single-pass (chosen) — a one-line caption, not worth an eleven-agent fan-out
Lookup: live — curl to doi.org and rfc-editor.org; roles 2 and 6; probe 10.1000/7652153ccbdc
Lookup: live — PubMed connector granted to role 2; role 2 only; probe 10.1000/0b9e44c1d2a7
Lookup: not needed — a caption that cites nothing and names no outside method
```

A third token, `unavailable`, always fails the gate. If you find yourself about to write it,
the run should have stopped at the lookup probe, and a finished record is not where that goes.

`roles:` and `Execution:` answer different questions and neither implies the other. `roles:`
says which **prompt** each reviewer got — its compiled agent file, or the role's block inlined.
`Execution:` says whether there was ever **more than one reviewer**. A run can spawn eleven
named agents, or play eleven parts alone from those same eleven files; the ledger looks the
same either way. `Execution:` goes on a line of its own, beside `Mode:`, because that is where
the gate looks for it.

Then the **role ledger** — one row per role, all of them, each with its finding count or its
"nothing to check, here is what I checked" line — followed by the findings and their
adjudications, and any residual `⚠` the human must resolve.

Finally, gate your own output:

```bash
REPORT=docs/reviews/<artifact-stem>_<YYYY-MM-DD>.md
bash "$ROSTER" check --require-execution --require-reports --require-lookup --require-manifest \
    "$REPORT" ; echo "roster=$?"
[ -n "${COMPILER:-}" ] && python3 "$COMPILER" --process "$PROCESS" verify "$REPORT" ; echo "grants=$?"
```

**roster exit 1 means a role is missing from the ledger — the run is not finished.** Either that
role never ran (run it) or it ran and left no trace (record it). Do not deliver past a failing
check; a report that cannot show all its roles is the failure mode this skill was built for.

It also fails, under `--require-execution`, on a missing or unqualified `Execution:` line — a
bare `single-pass` is rejected until it says whether subagents were **unavailable** or
single-pass was **chosen**. Those are not the same event: one is the process working as
designed on a one-line deliverable, the other an environment defect that will recur silently on
every run until somebody fixes it. Do not satisfy this by picking whichever word makes it
green; step 1a already knows which it was.

Write the token about the **eleven roles**, not about everything that happened — a triage pass
before the fan-out, or one role re-reading its own work, does not change the mode the team ran
in. A `subagents` token whose prose then describes an inline run is **reported, never
resolved**: the gate refuses it rather than picking, on the same grounds the grants gate
refuses a role that declares two verdicts.

**The token is not decoration, and it replaced two parsers that tried to do without it.** Both
inferred the verdict from the sentence and both got it wrong in the direction that costs most —
reading a degraded run as a full one. The second was defeated by a comma:
*"parallel subagents; role 4 could not reach the web"* and the same line with a comma
classified opposite ways. Distance cannot tell whether a failure attaches to the fan-out or to
one role, so the author says which and the gate stops guessing. A line with no token is refused
with the grammar printed — a failure that teaches rather than one that misclassifies.

⚠ **Which means the token has to be true, and nothing here can check that.** A `subagents`
token above prose describing a total fan-out failure records as a full run: the gate compares
the prose against *mode* words only, for the reason set out in the process file. This is the
same limit the grants gate states about itself. Write the token from what step 1a actually
returned, not from what the run was meant to be.
**It also reads the `reports:` line.** With `--require-reports` the run must name an archive
that resolves and holds a non-empty file for every role, or say `not preserved` and be refused
for it. A named archive that does not exist fails whether the flag is set or not — that is the
"cited but missing" shape, and it reads to anyone downstream as the complete run. **Do not make
it green by deleting the line**; write the reports, or declare the gap and tell the human.
**And it reads the round manifest lines.** Under `--require-manifest` every round needs one; a
round whose spawn and close digests differ fails whether the flag is set or not, as does a line
with a placeholder for a digest or a gap in the round numbers. A failure here means the
reviewers did not all read the same artifact: void the round and rerun it (4c). Never retype a
digest to make the two agree.

**And it reads the `Lookup:` line.** Under `--require-lookup` a missing line fails. When the
record names its archive, a `live` line fails without `00-lookup-probe.md` holding the probe
DOI the line names, and any record fails whose role 2 or role 6 report counts `unreached:`
sources. That leaves a record of the probe a reader can check; it does not prove the probe
was answered honestly, which no report-reading gate can. Write the token from what the probe
returned. A quoted example of the grammar belongs in a fenced code block, which the gate skips.

**grants exit 1 means the report does not account for what its reviewers said they held.** Four
shapes fail: a role never declared its grant; a role declared `ok` while naming tools that are
not the ones the process file grants it (naming none at all is this case, not a lesser one); a
role declared **both** `ok` and `MISMATCH`; or the header claims `named agents` while a role
reported `MISMATCH`. The two gates ask different questions and neither substitutes for the
other: the roster asks *did every role leave a trace*, this asks *did every role state what it
held*. Fix the header or re-run with the grants in place; do not delete the `GRANT` lines to
make it green.

**A contradiction is reported, never resolved.** If one role declared both verdicts the gate
will not pick one — last-wins is how an honest `MISMATCH` used to launder into `ok`, since every
agent file carries the literal string `GRANT n ok — <its tools>` and a report that quotes its own
agent files is the most thorough one anyone would write. If a quotation supplied the second
verdict, break the quotation. Otherwise state, once, what the reviewer actually reached.

⚠ **What this gate still does NOT do, stated because the wording here has twice claimed more
than was true.** It reads a report. It cannot tell you a declaration is *honest*: a reviewer
that types its granted tools back without ever holding them passes, and so does one that could
not perform its check (for roles 2 and 6, step 4a's lookup probe covers that). It proves that
every role said what it held and that what it said matches the grant it was issued — not that
the tools were there. Containment and equipment are enforced where the agent is spawned.

## What to hand the human

The corrected deliverable, the path to the run record, **the path to the role-report
archive**, and a short plain summary: what was checked, what was found and fixed, how many
verify rounds, and every residual `⚠`. A deliverable with unresolved `⚠` flags is
**not "done."** If the reports were not preserved, say that out loud here too — it is the
one thing the record cannot make up for later.
