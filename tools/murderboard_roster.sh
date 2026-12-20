#!/usr/bin/env bash
# vendored from https://github.com/syncytium2/murderboard @ 7433650 — do NOT edit here; update by re-copying.
# murderboard_roster.sh — derive the review-team roster FROM the process file, and check
# that a review report actually accounts for every role.
#
# THE GAP THIS CLOSES. `doc_review_process.md` says "every role runs on every deliverable"
# and "a role with genuinely nothing to check returns 'no findings, and here is what I
# checked'". Both are prose addressed to the reviewer. Nothing reads the finished report
# and asks whether all of them are actually in it — so a run that fired 7 of 11 roles and a
# run that fired all 11 cleanly produce reports that are indistinguishable to the reader.
#
# That is the same defect the process itself names as a rule ("can the alarm ring?"): a
# claim of absence resting on an instrument that could not have registered the presence.
# "No findings from role 9" is worthless if role 9 was never spawned.
#
# Two jobs, both cheap:
#   list   — parse the roles out of the process file. The roster is DERIVED, never recalled,
#            so adding role 12 upstream propagates to every consumer's check for free.
#   check  — verify a review report names every role in the roster. Exit 1 if any is missing.
#
# USAGE
#   murderboard_roster.sh list                  print "N<TAB>title" for each role
#   murderboard_roster.sh count                 print how many roles the process defines
#   murderboard_roster.sh check REPORT.md       every role accounted for? (0 yes / 1 no)
#   murderboard_roster.sh check --require-mode REPORT.md
#                                               ...and the report must declare its Mode:
#   murderboard_roster.sh check --require-execution REPORT.md
#                                               ...and the report must declare its Execution:
#   murderboard_roster.sh check --require-reports REPORT.md
#                                               ...and its role reports must be on disk
#   murderboard_roster.sh check --require-lookup REPORT.md
#                                               ...and the report must declare its Lookup:
#   murderboard_roster.sh check --require-manifest REPORT.md
#                                               ...and every round must record its manifest
#   murderboard_roster.sh manifest ARTIFACT [--dep FILE]... [--digest]
#                                               fingerprint the artifact AND what it embeds
#   murderboard_roster.sh --process PATH ...    use this process file (default: autodetect)
#   murderboard_roster.sh --selftest            prove every branch can still fire
#
# EXIT CODES   0 = ok   1 = roles missing, a mode/execution/lookup line is missing or
#                         incoherent, Lookup: is `unavailable`, the declared
#                         role-report archive is absent, incomplete, or empty, a
#                         `live` archive lacks 00-lookup-probe.md with the line's
#                         probe DOI, role 2 or 6 counts `unreached:` sources, or a
#                         round's manifest changed between its spawn and its close
#              2 = could not determine
#
# Project-neutral: no hardcoded consumer paths.

set -u
LC_ALL=C; export LC_ALL

PROCESS=
REQUIRE_MODE=0
REQUIRE_EXECUTION=0
REQUIRE_REPORTS=0
REQUIRE_LOOKUP=0
REQUIRE_MANIFEST=0
MANIFEST_DEPS=
MANIFEST_DIGEST_ONLY=0

# Where the process file lives in a consumer, relative to the repo root. First hit wins.
PROCESS_CANDIDATES="
docs/doc_review_process.md
doc_review_process.md
.claude/skills/murderboard/doc_review_process.md
"

if [ -t 1 ]; then RED=$'\033[31m'; GRN=$'\033[32m'; RST=$'\033[0m'
else RED=; GRN=; RST=; fi

die() { printf '%s\n' "$*" >&2; exit 2; }

repo_root() {
  git rev-parse --show-toplevel 2>/dev/null || pwd
}

resolve_process() {
  [ -n "$PROCESS" ] && { [ -r "$PROCESS" ] || die "murderboard_roster: cannot read $PROCESS"; return; }
  local root f
  root=$(repo_root)
  for f in $PROCESS_CANDIDATES; do
    if [ -r "$root/$f" ]; then PROCESS="$root/$f"; return; fi
  done
  die "murderboard_roster: no doc_review_process.md found under $root (use --process PATH)"
}

# Print "N<TAB>title" for every numbered role.
#
# SCOPED ON PURPOSE. The file has other top-level numbered bold lists — the 5 process
# steps ("1. **Draft** the document.") and the 3 literature rules ("1. **Check the library
# FIRST.**"). An unscoped grep counts 19 "roles" and the check then demands rows that do
# not exist. So: only lines between "## The review team" and the next "## " heading, and
# only at column 0 (sub-bullets are indented).
roster() {
  awk '
    /^## The review team/ { inteam = 1; next }
    inteam && /^## /      { inteam = 0 }
    inteam && /^[0-9]+\. \*\*/ {
      line = $0
      num  = line; sub(/\..*$/, "", num)
      ttl  = line
      sub(/^[0-9]+\. \*\*/, "", ttl)
      sub(/\*\*.*$/, "", ttl)
      printf "%s\t%s\n", num, ttl
    }
  ' "$PROCESS"
}

cmd_list()  { resolve_process; roster; }
cmd_count() { resolve_process; roster | grep -c . ; }

# Does the report account for every role? A role counts as present if the report contains
# its number in a leading/table position OR its nickname. Deliberately generous about
# FORMAT and strict about PRESENCE: the point is to catch a silently dropped role, not to
# dictate markdown.
# THE MODE LINE. An eleven-of-eleven ledger says every role ran; it does not say the
# LOOP finished. A run against a published or submitted artifact cannot repair and cannot
# re-review, so it stops after round 1 -- and produces a report indistinguishable from a
# complete one, because the thing that was lost is not counted anywhere. Observed: a full
# 11-role run against a published paper, correct in every role, stopping silently at round
# 1 of 3.
#
# Reported, never assumed. Absent a declaration the answer is UNDECLARED, not "standard" --
# the discipline the freshness gate already uses, where the one verdict it may never produce
# is a false "current". Undeclared exits 0 so every report written before this existed keeps
# passing; --require-mode is how a project opts into enforcement.
report_mode() {
  local report="$1"
  if grep -qiE '^[[:space:]]*[*_|>[:space:]]*Mode:[[:space:]]*retrospective' "$report" 2>/dev/null; then
    printf 'retrospective\n'
  elif grep -qiE '^[[:space:]]*[*_|>[:space:]]*Mode:[[:space:]]*standard' "$report" 2>/dev/null; then
    printf 'standard\n'
  else
    printf 'undeclared\n'
  fi
}

# Generous about wording, strict about presence -- same posture as the role check. A
# retrospective run that does not say WHY it stopped is the failure this is here to catch:
# it reads as a complete run to everyone downstream.
has_stopping_reason() {
  grep -qiE 'round[[:space:]]+[0-9]+[[:space:]]+of[[:space:]]+[0-9]+|stopping reason|repair (and re-review )?(is |are )?unavailable|cannot be (changed|repaired)|already (published|submitted)' \
       "$1" 2>/dev/null
}

# THE EXECUTION LINE. The mode line above records whether the LOOP finished. This one
# records whether there was ever more than one reviewer, which the ledger also cannot show.
#
# The process runs a substantial deliverable as parallel subagents and permits a single-pass
# self-review for a small one. Between those two sentences is a hole: when the Agent tool is
# unavailable -- denied by a permission rule, withheld by a launch flag, forbidden by an
# instruction, or absent because the session is already inside a subagent -- a run FALLS BACK
# into the mode the process already sanctions. Eleven roles still appear, each with real
# findings; this gate and the grants gate both still pass. What is lost is the independence,
# and nothing counts independence.
#
# Observed here: docs/reviews/plugin_adoption_docs_murderboard_2026-08-26.md, a full 11-role
# run in which one reviewer played all eleven parts. It says so only because its author chose
# to write a "Stated deviation" section. A disclosure that depends on being volunteered is
# the prose this repo keeps converting into gates.
#
# Same posture as the mode line, for the same reason: undeclared exits 0 so every report
# written before this existed keeps passing, and --require-execution is how a project opts in.
execution_line() {
  grep -iE '^[[:space:]]*[*_|>[:space:]]*Execution:' "$1" 2>/dev/null | head -1
}

# A CONTROLLED TOKEN, AND THE PROSE IS LEFT ALONE. The grammar is:
#
#     Execution: subagents
#     Execution: subagents — 11 spawned, role 4 could not reach the web
#     Execution: single-pass (forced) — the Agent tool was unavailable
#     Execution: single-pass (chosen) — a one-line caption
#
# Everything before the separator is parsed and must be a token exactly. Everything after
# it is never parsed at all.
#
# TWO PARSERS DIED TO GET HERE, and both died the same way -- inferring a verdict the author
# could simply have stated. The first matched substrings with no regard for negation, so
# "subagents unavailable" counted as evidence OF subagents. The second added a negation
# predicate bounded to one clause by `[^.;]{0,40}`, on the reasoning that "parallel
# subagents; role 4 could not reach the web" is a role's failure and not the fan-out's.
#
# That bound was defeated four ways in review, and the first case is the one that settles it:
#
#     "parallel subagents; role 4 could not reach the web"   -> subagents
#     "parallel subagents, role 4 could not reach the web"   -> single-pass
#
# The same sentence, one character apart, classified opposite ways. And:
#
#     "spawned the eleven. Every one of them failed to start"   a full stop blocks the denial
#     "subagents were, after three attempts and a timeout, unavailable"   44 chars: too long
#     "parallel fan-out; nothing came back"    no vocabulary word at all, and no bound on
#                                              how many such phrasings exist
#
# The second is the one worth staring at: it defeats the bound BY BEING MORE DETAILED, so a
# terser and less honest line passes where a fuller one fails. That is a gate rewarding the
# wrong behavior, not a threshold needing a tweak.
#
# THE DIAGNOSIS, which is why no setting of the bound would have worked: proximity is
# standing in for GRAMMATICAL ATTACHMENT -- does the denial attach to the fan-out or to one
# role? -- and those two are not distinguishable by distance.
#
#     "parallel subagents could not start"           the fan-out
#     "parallel subagents, role 4 could not start"   a role
#
# Nearly the same span, opposite meanings. Widen the bound and false positives rise; narrow
# it and real denials are missed. A cheap measurable quantity standing in for the property
# that actually matters is the defect this repo names everywhere else; it had been built
# into a gate here.
#
# So: stop parsing the sentence. An unbounded natural-language problem becomes a bounded
# one, every case above becomes unambiguous, and the author states the verdict instead of
# the gate guessing at it. A line that does not fit is `unrecognized` -- refused, with the
# grammar printed -- which is a failure that TEACHES rather than one that misclassifies.
#
# The window for imposing a format is open exactly now: `Execution:` is new as of
# 2026-09-04 and no report anywhere carries one, so this costs no consumer anything. It
# closes the moment the first one does. Diagnosis and design from murderboard-b1.

# Everything up to the first separator, lowercased and squeezed. Separators are authoring
# marks a writer puts in deliberately: an em/en dash, a double hyphen, a spaced hyphen, or
# a second colon. NOT a comma or a semicolon -- "subagents, none of which started" would
# hand back "subagents", which is the misread this design exists to end.
execution_head() {
  token_head "$(execution_line "$1")"
}

# Cut a declaration's value at its first separator. The ONE copy of the separator rules,
# used by token_head and execution_tail alike, so a head and a tail can never be split in
# different places.
token_cut() {
  local raw="$1"
  raw=${raw%%—*}; raw=${raw%%–*}; raw=${raw%%--*}; raw=${raw%% - *}; raw=${raw%%:*}
  printf '%s' "$raw"
}

# The head of any `Label: token — prose` declaration line. Shared by Execution: and Lookup:
# so the two cannot drift into separator rules that disagree.
token_head() {
  local raw="$1"
  [ -n "$raw" ] || return 1
  raw=${raw#*:}
  raw=$(token_cut "$raw")
  # Strip markdown decoration left over on the far side of the label. `**Execution:**
  # subagents` keeps its closing `**` after the colon is cut, and the head would be
  # `** subagents` -- a token match away from being refused for its formatting rather
  # than its content, which is the thing the mode line is careful not to do. The same goes
  # for a token in backticks or bold on its own (`**Lookup: live** — x`, ``Lookup: `live` ``):
  # decoration at either end is stripped, and the token inside is what is read.
  printf '%s' "$raw" | tr 'A-Z' 'a-z' | tr -s '[:space:]' ' ' \
    | sed -e 's/^[]['"'"'*_|>#`[:space:]]*//' -e 's/[*`|[:space:]]*$//'
}

# Everything AFTER the separator. Read for exactly one purpose -- see report_execution.
execution_tail() {
  local raw head
  raw=$(execution_line "$1"); raw=${raw#*:}
  head=$(token_cut "$raw")
  [ "$head" = "$raw" ] && return 1
  printf '%s' "${raw#"$head"}" | tr 'A-Z' 'a-z'
}

report_execution() {
  local head mode
  head=$(execution_head "$1") || { printf 'undeclared\n'; return; }
  mode=${head%%(*}                       # drop a "(forced)" / "(chosen)" qualifier
  mode=$(printf '%s' "$mode" | sed -e 's/ *$//')
  case "$mode" in
    subagents|parallel\ subagents|parallel-subagents) mode=subagents ;;
    single-pass|single\ pass)                          mode=single-pass ;;
    *) printf 'unrecognized\n'; return ;;
  esac

  # ONE DIRECTION ONLY, and the asymmetry is deliberate. A `subagents` head whose prose
  # says the run went inline is a visible self-contradiction worth refusing. A
  # `single-pass` head whose prose mentions a fan-out is almost always saying the fan-out
  # did NOT happen -- "no parallel fan-out" -- and checking it would resurrect the
  # negation problem this design exists to retire.
  #
  # MODE WORDS ONLY, which is what keeps attachment out of this check. "inline", "by hand",
  # "single-pass" can only describe how the RUN went. "could not", "failed", "unavailable"
  # describe a run OR a role, and that ambiguity is the whole attachment problem.
  #
  # ⚠ WHAT THIS GATE THEREFORE DOES NOT CATCH, stated because understating a gate is the
  # same defect as overstating one. A `subagents` head whose prose denies the fan-out in
  # NON-MODE words passes unchecked:
  #
  #     Execution: subagents — spawned the eleven. Every one failed to start
  #     Execution: subagents — parallel fan-out; nothing came back
  #
  # Both record as a full run. A mislabelled head buys exactly that, and this gate cannot
  # take it back: it reads a declaration, and a declaration that is simply false is not
  # something a report-reading check can detect -- the same limit murderboard_agents.py
  # states about a role that types its granted tools back without holding them.
  #
  # DO NOT "FIX" IT BY ADDING DENIAL VOCABULARY TO THE TAIL. The fixture two lines below --
  # "subagents — 11 spawned, role 4 could not reach the web" -- is a role-level failure in
  # a genuinely full run, and it false-positives on precisely that vocabulary. That is the
  # attachment problem again, one layer in, and the argument that killed the proximity
  # bound kills this too: it would trade a stated limit for an unstated false positive.
  # The reasoning is in doc_review_process.md so the next person does not rediscover it.
  # (Boundary identified by murderboard-b1, 2026-09-04, who also argued against fixing it.)
  if [ "$mode" = subagents ] && execution_tail "$1" 2>/dev/null \
     | grep -qE 'single-?pass|single pass|self-review|one-?pass|inline|by hand|myself'; then
    printf 'contradictory\n'; return
  fi
  printf '%s\n' "$mode"
}

# A single-pass run must say WHICH KIND it was, because the two are not the same event:
# CHOSEN is the process working as designed on a one-line deliverable, and FORCED is an
# environment defect that will silently recur on every run until somebody fixes it. A report
# that says only "single-pass" leaves the reader to assume the first, which is the assumption
# that costs nothing to make and everything to be wrong about.
#
# A TOKEN, in the head's parenthetical, for the same reason and after the same failure.
#
# The first version searched the whole report and would have passed on any document
# containing the word "chosen" in ordinary finding prose. The second scoped to the
# declaration line and read the two sides as symmetrical, which they are not: `forced` was
# a list of idioms while `chosen` held `small`, `short`, `caption`, `one-liner` -- words
# describing the DELIVERABLE. A forced run also has a short deliverable, so any forced run
# phrased outside the idiom list that mentioned its own brevity was filed as a deliberate
# judgment call. Four of five constructed forced runs classified as `chosen`, including
# "Task tool errored out, small deliverable" -- a recurring environment defect recorded as
# a choice, which is the single outcome this field exists to prevent.
#
# Both failures were the gate inferring an answer only the author has. So it is stated:
# `single-pass (forced)` or `single-pass (chosen)`, and the prose after the separator says
# forced by WHAT or chosen WHY without being parsed for it.
execution_cause() {
  local head
  head=$(execution_head "$1") || { printf 'unstated\n'; return; }
  case "$head" in
    *\(forced\)*) printf 'forced\n' ;;
    *\(chosen\)*) printf 'chosen\n' ;;
    *)            printf 'unstated\n' ;;
  esac
}

# THE LOOKUP LINE. Execution: records whether there was more than one reviewer. This one
# records whether the two roles whose sources live OUTSIDE the repository -- 2 (DOI or Die)
# and 6 (RTFM) -- could actually reach them. The ledger cannot show it and neither can the
# grants gate: a role missing WebFetch declares `GRANT 2 MISMATCH`, which is honest and
# deliberately not fatal (a fallback run is a real run), and then returns prose about
# citations it could not resolve. Observed 2026-10-14 (issue #74): the project's settings
# denied WebFetch, curl and wget; role 2 matched each DOI against the paper's own saved text
# instead of resolving it, and this gate and the grants gate both passed.
#
# What stops the run is the PROBE in the skill, before the fan-out. This line is the record
# of that probe, and the gate holds the record to it:
#
#     Lookup: live — curl to doi.org and rfc-editor.org; roles 2 and 6; probe 10.1000/7652153ccbdc
#     Lookup: live — PubMed connector granted to role 2; role 2 only; probe 10.1000/0b9e44c1d2a7
#     Lookup: not needed — the deliverable cites nothing and rests on no outside method
#
# `live` names no tool on purpose: any route that passes the probe is a route, and a gate
# demanding WebFetch would fail a role 2 granted a working connector. The tool's name is not
# the capability. What `live` must have, when the record names its archive, is evidence the
# gate can read: `00-lookup-probe.md` holding the fake DOI the Lookup: line names (so a reply
# copied from an older run does not count), and no report from role 2 or role 6 declaring
# sources that no route reached (`unreached: N` with N above zero), which is #74 recurring
# after a probe that passed.
#
# `unavailable` FAILS, always, flag or no flag. A run that could not look anything up did
# not do role 2's job, and the probe exists so that it stops there; a finished record that
# says `unavailable` is a record of the stop being skipped.
#
# Same token parser as Execution: -- token stated, prose after the separator never read -- for
# the reasons written at execution_head. The LINE match is wider, because here a missed line
# is a missed failure: a list bullet (`- Lookup:`), a numbered item, a heading mark and a
# bolded key (`**Lookup**:`) all count. And ANY Lookup: line saying `unavailable` decides it,
# wherever it sits, so a quoted `live` earlier in the report cannot mask a real `unavailable`.
# Two lines declaring different tokens are CONTRADICTORY and fail, as the grants gate fails a
# role declaring two verdicts: `not needed` above `live` must not quietly drop the evidence
# `live` requires. Every failure prints the line it read. Undeclared exits 0 so older records
# keep passing, and --require-lookup is how a project opts in.
lookup_grammar() {
  printf '%s  The token is parsed; everything after the dash is yours and never read:\n' "$RED" >&2
  printf '      Lookup: live — <route>; roles 2 and 6; probe 10.1000/<its hex>\n' >&2
  printf '      Lookup: live — PubMed connector; role 2 only; probe 10.1000/<its hex>\n' >&2
  printf '      Lookup: not needed — no references, attribution or outside method%s\n' "$RST" >&2
}

# A file's lines outside fenced code. A record quoting the grammar -- or this gate's own
# examples -- in a ``` block is citing it, not declaring it, and that is the one way to quote
# a Lookup: or unreached: line. FAIL-SAFE: if a fence is left open at the end of the file,
# every line is returned, because a stray fence must not hide a real verdict below it.
unfenced() {
  awk '{ line[NR] = $0
         if ($0 ~ /^[[:space:]]*(```|~~~)/) { fence = !fence; inside[NR] = 1; next }
         inside[NR] = fence }
       END { for (i = 1; i <= NR; i++) if (fence || !inside[i]) print line[i] }' "$1" 2>/dev/null
}

# A two-column table row, `| Lookup | live |` or `| unreached | 3 |`, read as `Key: value`.
table_rows_as_lines() {
  sed -E 's/^[[:space:]]*\|[[:space:]]*[*_`]*([A-Za-z][A-Za-z ()]*[A-Za-z)])[*_`]*[[:space:]]*\|[[:space:]]*/\1: /'
}

# The same line prefixes for both declarations: indentation, list bullets (`-`, `+`, `*`),
# numbered items (`1.` or `1)`), headings, blockquotes, table pipes, and decoration.
LINE_PREFIX='^[[:space:]]*([-+*_|>#`[:space:]]|[0-9]+[.)])*'

lookup_lines() {
  unfenced "$1" | table_rows_as_lines | grep -iE "${LINE_PREFIX}Lookup[*_]*[[:space:]]*:"
}

# The largest `unreached:` count in a role report, "?" for one that is not a number, or
# nothing when the report has no such line. Decoration around the key or the value is
# ignored (`**unreached:** 3` is 3), as are the prefixes a Lookup: line may carry, a
# "sources" or "(no route)" beside the key, and `=` as a separator; `none` reads as 0. A
# missed count is a missed failure.
#
# THE COUNT MAY BE FOLLOWED BY A SENTENCE, and until 2026-12-12 it could not be. A real role
# 6 report wrote `unreached: 0. Staude, Rotter & Grün 2010 … was not needed`, the first field
# came out as `0.`, the numeric test refused it, and the gate reported `unreached: ?` — an
# honest zero read as unparsable. It failed closed, so nothing passed that should not have,
# and that is the whole of the good news. The author's recourse was worse than the bug: a
# clean `unreached: 0` line appended below does NOT rescue the report, because any
# unparsable line sets `bad` and a maximum of 0 cannot clear it, so the only way out was to
# edit the reviewer's own words until the gate liked them. A gate that makes you rewrite
# evidence to satisfy it is doing the opposite of its job. Reported by bugarach, from a run.
#
# So trailing punctuation on the value is dropped — and only trailing, which is the whole
# point: `0.5` keeps its interior dot, stays unparsable, and still reads as `?`. A count is a
# whole number of sources, so a fraction means the field was not the count and the gate must
# not quietly take its integer part. `none` is normalized here rather than in sed, where
# `^none\b` matched under GNU and not under BSD: `unreached: none at all` read as 0 on the
# Linux leg of CI and as `?` on the macOS leg, and the selftest only ever tried a bare
# `none`, so the split was invisible on both.
#
# ⚠ THE FIRST FIELD WINS, and that is a residual, not a fix: `unreached: 0 reachable, 3
# unreached` reads 0. This predates the change above and applies to every value — asserted
# in the selftest so it cannot move unnoticed, not defended. A role that buries a real count
# behind a leading zero is caught by the main thread reading the report, not here.
unreached_count() {
  unfenced "$1" | table_rows_as_lines | sed 's/[*_`]//g' | tr 'A-Z' 'a-z' \
    | grep -E "${LINE_PREFIX}(sources )?unreached( sources)?( \\([^)]*\\))?[[:space:]]*(:|=|—|–|-)" \
    | sed -E "s/${LINE_PREFIX}(sources )?unreached( sources)?( \\([^)]*\\))?[[:space:]]*(:|=|—|–|-)+[[:space:]]*//" \
    | awk 'BEGIN { m = "" }
           { v = $1; sub(/[.,;:]+$/, "", v); if (v == "none") v = "0"
             if (v ~ /^[0-9]+$/) { if (m == "" || (v + 0) > (m + 0)) m = v } else bad = 1 }
           END { if (bad && (m == "" || m == 0)) print "?"; else if (m != "") print m }'
}

lookup_canon() {
  case "$1" in
    live)                    printf 'live' ;;
    unavailable)             printf 'unavailable' ;;
    not\ needed|not-needed)  printf 'not needed' ;;
    *)                       printf 'unrecognized' ;;
  esac
}

report_lookup() {
  local line head canon seen=
  while IFS= read -r line; do
    [ -n "$line" ] || continue
    head=$(token_head "$line") || continue
    canon=$(lookup_canon "$head")
    [ "$canon" = unavailable ] && { printf 'unavailable\n'; return; }
    if [ -z "$seen" ]; then seen=$canon
    elif [ "$seen" != "$canon" ]; then printf 'contradictory\n'; return
    fi
  done <<EOF
$(lookup_lines "$1")
EOF
  printf '%s\n' "${seen:-undeclared}"
}

# The line a lookup verdict was read from, for the failure messages: the `unavailable` one
# if there is one, otherwise the first.
lookup_read_line() {
  local all
  all=$(lookup_lines "$1")
  printf '%s\n' "$all" | while IFS= read -r l; do
    [ "$(lookup_canon "$(token_head "$l")")" = unavailable ] && { printf '%s\n' "$l"; exit 0; }
  done | head -1 | grep . || printf '%s\n' "$all" | head -1
}

# THE REPORTS LINE. The ledger says a role ran. The record's prose says what the review
# concluded. Neither is what the role actually returned, and until this existed there was
# nowhere in a run record for that difference to show up -- so a review that archived all
# eleven role reports and a review that archived none produced records a reader could not
# tell apart. Observed 2026-09 (appendix): three murderboards in one thread summarized their
# role reports into the record and kept none, one round is gone for good, and for one run the
# harness DID write a file per agent and every one of them was 0 bytes. An archive that exists
# and an archive with content in it are different facts.
#
# Same posture as the mode line, with one deliberate asymmetry:
#   undeclared            -> reported as undeclared, exits 0 (every older report keeps passing)
#   not preserved         -> warned about, exits 0; --require-reports makes it a failure
#   a path that resolves  -> every role must have a non-empty file, ALWAYS
#   a path that does not  -> FAILURE, always, flag or no flag
# The last one is the "cited but missing" case: a record pointing at an archive that is not
# there is worse than one admitting it has none, because it reads as the complete run.
#
# The KEY and the VALUE are cleaned differently, on purpose. Stripping `_` lets `_reports:_`
# (italic markdown) count as the key; doing the same to the value deleted every underscore in
# the path, so the skill's own archive name `<stem>_<date>-roles/` became `<stem><date>-roles/`
# and resolved to nothing -- the gate then failed the record as "cited but missing" for
# following the skill exactly. Observed 2026-10-14 (issue #74): the consumer renamed its
# archive with a hyphen to get past it. The value keeps its underscores; only an italic
# closer glued to the key (`_reports:_ dir/`) is dropped, so a path that genuinely begins with
# `_` still survives when written the ordinary way, `reports: _dir/`.
reports_decl() {
  awk '{
    key = $0
    gsub(/[*`_|>]/, "", key)
    sub(/^[ \t]+/, "", key)
    sub(/^-[ \t]+/, "", key)
    if (tolower(substr(key, 1, 8)) == "reports:") {
      val = $0
      gsub(/[*`|>]/, "", val)
      v = substr(val, index(tolower(val), "reports:") + 8)
      sub(/^_+/, "", v)
      sub(/^[ \t]+/, "", v); sub(/[ \t]+$/, "", v)
      print v
      exit
    }
  }' "$1" 2>/dev/null
}

# The archive directory, resolved the way a reader would: beside the report first, then from
# the repo root. A record names its archive relative to whichever of those it was written from.
resolve_reports_dir() {
  local decl="$1" report="$2" base root
  case "$decl" in
    /*) [ -d "$decl" ] && { printf '%s\n' "$decl"; return 0; } ;;
  esac
  base=$(dirname "$report")
  [ -d "$base/$decl" ] && { printf '%s\n' "$base/$decl"; return 0; }
  root=$(repo_root)
  [ -d "$root/$decl" ] && { printf '%s\n' "$root/$decl"; return 0; }
  [ -d "$decl" ] && { printf '%s\n' "$decl"; return 0; }
  return 1
}

# Match a file to a role by its LEADING NUMBER -- "01-prove-it.md", "1-prove-it.md", "11_x.md".
# By number and not by nickname on purpose: the nickname already appears inside every role's
# report (each one quotes its own checklist), so a name match would pair role 3's file with
# role 4 as readily as with role 3.
role_report_file() {
  local dir="$1" num="$2" f base n
  for f in "$dir"/*; do
    [ -f "$f" ] || continue
    base=${f##*/}
    case "$base" in [0-9]*) ;; *) continue ;; esac
    n=${base%%[!0-9]*}
    [ -n "$n" ] || continue
    if [ "$((10#$n))" = "$num" ]; then printf '%s\n' "$f"; return 0; fi
  done
  return 1
}

# 0 = every role has a non-empty file, 1 = one does not.
check_reports_dir() {
  local dir="$1" missing=0 empty=0 total=0 num ttl f
  while IFS=$'\t' read -r num ttl; do
    [ -n "$num" ] || continue
    total=$((total + 1))
    if f=$(role_report_file "$dir" "$num"); then
      if [ ! -s "$f" ]; then
        printf '%s  EMPTY role %s — %s is 0 bytes%s\n' "$RED" "$num" "$f" "$RST" >&2
        empty=$((empty + 1))
      fi
    else
      printf '%s  NO REPORT for role %s — %s (nothing in %s starts with %s)%s\n' \
             "$RED" "$num" "$ttl" "$dir" "$num" "$RST" >&2
      missing=$((missing + 1))
    fi
  done <<EOF
$(roster)
EOF
  [ "$total" -gt 0 ] || return 1
  if [ "$((missing + empty))" -gt 0 ]; then
    printf '%smurderboard: %s of %s role reports usable in %s — %s missing, %s empty%s\n' \
           "$RED" "$((total - missing - empty))" "$total" "$dir" "$missing" "$empty" "$RST" >&2
    printf '%s  a summarized report is not an archived one, and a 0-byte file is not a report%s\n' \
           "$RED" "$RST" >&2
    return 1
  fi
  return 0
}

# --- the round manifest ------------------------------------------------------
# THE FREEZE. A blind round reviews one fixed artifact, and nothing used to check that it
# stayed fixed. Observed 2026-10-29 (issue #82): round 3 of a dissertation-chapter run was
# still out when the orchestrator, the session running the review, started fixing figures. The
# chapter's markdown never changed, so the one fingerprint the run kept (`git hash-object
# chapter.md`) was identical before and after, while three of its embedded PNGs and two of
# their generator scripts changed under the reviewers. Role 10 caught it by comparing
# timestamps, which is not its job. Both gates passed.
#
# So the fingerprint covers the CLOSURE, not the file: the artifact, every local file it embeds
# or links to, and every generator the run names with --dep. The record carries one line per
# round, with the digest taken at the first spawn and again after the last report is banked:
#
#   - round 3 manifest: 1f0e9c2a at spawn, 1f0e9c2a at close
#
#   differing digests      -> FAILURE, always, flag or no flag: the round reviewed a moving target
#   fewer than two digests -> FAILURE: an unfilled template is not a recorded round
#   a gap (rounds 1 and 3) -> FAILURE: a missing line is the silent version of a differing one
#   "void" after the digests -> an honestly voided round, accepted ONLY if the same round number
#                            also appears un-voided with matching digests: the rerun
#   no lines at all        -> reported as undeclared, exits 0; --require-manifest makes it fail
#
# ⚠ This reads digests a person typed. It cannot tell that they were computed, or computed at
# the moments claimed -- the limit every declaration gate here states. What it buys is that the
# honest record of a moved artifact can no longer pass, and that the check is a command the run
# executes rather than a habit one role happens to have.

# Local references a document makes: markdown links and images (inline and reference-style),
# HTML src/href, LaTeX \includegraphics / \input / \include. One level deep, by design: the
# question is what this artifact puts in front of a reader, and --dep names anything further.
manifest_refs() {
  {
    grep -oE '\]\([^)]*\)' "$1" | sed 's/^](//; s/)$//'
    grep -oE '^[[:space:]]*\[[^]]+\]:[[:space:]]*[^[:space:]]+' "$1" | sed 's/^[^]]*\]:[[:space:]]*//'
    grep -oE "(src|href)=[\"'][^\"']*[\"']" "$1" | sed 's/^[a-z]*=.//; s/.$//'
    grep -oE '\\(includegraphics|input|include)(\[[^]]*\])?\{[^}]*\}' "$1" | sed 's/^.*{//; s/}$//'
  } 2>/dev/null | while IFS= read -r r; do
    r=${r#<}; r=${r%%>*}; r=${r%%[[:space:]]*}; r=${r%%#*}; r=${r%%\?*}
    case "$r" in ''|*://*|mailto:*|data:*|tel:*) continue ;; esac
    printf '%s\n' "$r"
  done
}

# Physical path, then relative to the root of the repo that holds it, so a file names itself
# the same way from whatever directory the command runs in -- otherwise the two ends of a round
# disagree about nothing.
manifest_path() {
  local f="$1" d root
  d=$(cd "$(dirname "$f")" 2>/dev/null && pwd -P) || { printf '%s\n' "$f"; return; }
  f="$d/${f##*/}"
  # the repo that holds the FILE, not the one the shell is in; outside any repo, absolute
  root=$(git -C "$d" rev-parse --show-toplevel 2>/dev/null) && root=$(cd "$root" && pwd -P) \
    && case "$f" in "$root"/*) f=${f#"$root"/} ;; esac
  printf '%s\n' "$f"
}

manifest_hash() { # manifest_hash FILE, or manifest_hash with no argument to hash stdin
  if command -v git >/dev/null 2>&1; then
    if [ $# -gt 0 ]; then git hash-object -- "$1"; else git hash-object --stdin; fi
  elif command -v sha256sum >/dev/null 2>&1; then sha256sum ${1+"$1"} | awk '{print $1}'
  else shasum -a 256 ${1+"$1"} | awk '{print $1}'; fi
}

# Print "<hash>  <path>" per file, or "MISSING  <path>" for a reference that resolves to
# nothing -- a file that APPEARS mid-round must move the digest too -- then "manifest: <digest>".
cmd_manifest() {
  local art="$1" dir r f ext list digest
  [ -f "$art" ] || die "murderboard_roster: cannot read artifact $art"
  dir=$(dirname "$art")
  list=$(
    printf '%s\n' "$art"
    manifest_refs "$art" | while IFS= read -r r; do
      # Every case pattern in this block carries a leading `(`. macOS's bash 3.2 mis-parses an
      # unparenthesized pattern inside $( ): the arm's `)` closes the substitution early and the
      # first `;;` is a syntax error at PARSE time, so the whole file fails to load and every
      # subcommand dies, not just this one. The `(` is POSIX and bash 5 does not care.
      case "$r" in (/*) f="$r" ;; (*) f="$dir/$r" ;; esac
      # LaTeX may omit the extension: \includegraphics{fig1} means fig1.pdf or fig1.png
      if [ ! -e "$f" ]; then
        case "${r##*/}" in
          (*.*) ;;
          (*) for ext in pdf png jpg jpeg eps svg tex; do
                [ -f "$f.$ext" ] && { f="$f.$ext"; break; }
              done ;;
        esac
      fi
      [ -d "$f" ] && continue
      printf '%s\n' "$f"
    done
    printf '%s' "$MANIFEST_DEPS"
  )
  list=$(printf '%s\n' "$list" | while IFS= read -r f; do
    [ -n "$f" ] || continue
    if [ -f "$f" ]; then printf '%s  %s\n' "$(manifest_hash "$f")" "$(manifest_path "$f")"
    else printf 'MISSING  %s\n' "$(manifest_path "$f")"; fi
  done | sort -k2 -u)
  digest=$(printf '%s\n' "$list" | manifest_hash)
  [ -n "$digest" ] || die "murderboard_roster: could not hash the manifest"
  if [ "$MANIFEST_DIGEST_ONLY" = 1 ]; then
    printf '%s\n' "$digest"
  else
    printf '%s\n' "$list"
    printf 'manifest: %s\n' "$digest"
  fi
}

# "id<TAB>spawn<TAB>close<TAB>void" per round line; spawn and close are empty unless the line
# carries two digests.
round_manifests() {
  awk '{
    key = $0
    gsub(/[*`_|>]/, "", key)
    sub(/^[ \t]+/, "", key); sub(/^-[ \t]+/, "", key)
    low = tolower(key)
    if (low !~ /^round[ \t]+[0-9]+[a-z]?[ \t]+manifest:/) next
    id = low; sub(/^round[ \t]+/, "", id); sub(/[ \t].*$/, "", id)
    rest = substr(low, index(low, "manifest:") + 9)
    n = 0; d1 = ""; d2 = ""
    while (n < 2 && match(rest, /[0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f][0-9a-f]+/)) {
      n++
      if (n == 1) d1 = substr(rest, RSTART, RLENGTH); else d2 = substr(rest, RSTART, RLENGTH)
      rest = substr(rest, RSTART + RLENGTH)
    }
    if (n < 2) { d1 = ""; d2 = "" }
    v = (rest ~ /(^|[^a-z])void/) ? 1 : 0
    printf "%s\t%s\t%s\t%s\n", id, d1, d2, v
  }' "$1" 2>/dev/null
}

# Does any un-voided line for round number $2 carry two matching digests?
round_rerun_ok() {
  printf '%s\n' "$1" | awk -F'\t' -v n="$2" '
    { m = $1; sub(/[a-z]$/, "", m) }
    m == n && $4 == 0 && $2 != "" && $2 == $3 { f = 1 }
    END { exit !f }'
}

# 0 = every declared round held still (or none declared and none required), 1 = not.
check_manifests() {
  local report="$1" lines id a b v bad=0 max=0 k num
  lines=$(round_manifests "$report")
  if [ -z "$lines" ]; then
    MANIFEST_VERDICT=undeclared
    if [ "$REQUIRE_MANIFEST" = 1 ]; then
      printf '%smurderboard: report records no round manifest (--require-manifest)%s\n' "$RED" "$RST" >&2
      printf '%s  add "- round N manifest: <digest> at spawn, <digest> at close" for every round,\n' "$RED" >&2
      printf '  from `murderboard_roster.sh manifest ARTIFACT --digest` at both ends. Without it\n' >&2
      printf '  nothing shows that the reviewers all read the same artifact%s\n' "$RST" >&2
      return 1
    fi
    return 0
  fi
  while IFS=$'\t' read -r id a b v; do
    [ -n "$id" ] || continue
    num=${id%%[!0-9]*}
    [ "$num" -gt "$max" ] && max=$num
    if [ -z "$a" ]; then
      printf '%s  round %s: the manifest line does not carry two digests (spawn and close)%s\n' \
             "$RED" "$id" "$RST" >&2
      bad=1; continue
    fi
    [ "$a" = "$b" ] && continue
    if [ "$v" = 1 ]; then
      round_rerun_ok "$lines" "$num" && continue
      printf '%s  round %s was voided and never rerun on the new tree%s\n' "$RED" "$id" "$RST" >&2
      bad=1; continue
    fi
    printf '%s  round %s: the artifact CHANGED while its reviewers were reading it (%s at spawn, %s at close)%s\n' \
           "$RED" "$id" "$a" "$b" "$RST" >&2
    bad=1
  done <<EOF
$lines
EOF
  k=1
  while [ "$k" -le "$max" ]; do
    if ! printf '%s\n' "$lines" | awk -F'\t' -v n="$k" '{ m = $1; sub(/[a-z]$/, "", m) } m == n { f = 1 } END { exit !f }'; then
      printf '%s  round %s has no manifest line, though round %s does%s\n' "$RED" "$k" "$max" "$RST" >&2
      bad=1
    fi
    k=$((k + 1))
  done
  if [ "$bad" = 1 ]; then
    printf '%smurderboard: a round did not review a frozen artifact — void it and rerun it%s\n' "$RED" "$RST" >&2
    printf '%s  nobody, the orchestrator included, may modify the artifact or anything it embeds\n' "$RED" >&2
    printf '  from the first spawn of a round until its last report is banked%s\n' "$RST" >&2
    return 1
  fi
  MANIFEST_VERDICT="$max rounds frozen"
  return 0
}

cmd_check() {
  local report="$1" missing=0 total=0 num ttl nick mode execution cause lookup
  local decl dir reports
  resolve_process
  [ -r "$report" ] || die "murderboard_roster: cannot read report $report"

  while IFS=$'\t' read -r num ttl; do
    [ -n "$num" ] || continue
    total=$((total + 1))
    # nickname = the quoted name inside the title, if present
    nick=$(printf '%s' "$ttl" | sed -n 's/.*"\(.*\)\.".*/\1/p')
    if [ -n "$nick" ] && grep -qiF "$nick" "$report" 2>/dev/null; then continue; fi
    # fall back to the role NUMBER used as a ROW LABEL: "| 3 |", "3. ", "role 3 |".
    # ANCHORED at line start on purpose. An unanchored number match is a vacuous pass:
    # a report saying "11 findings" would satisfy role 11 without ever running it.
    if grep -qiE "^\|?[[:space:]]*(role|agent)?[[:space:]]*$num[[:space:]]*[|.):]" "$report" 2>/dev/null; then continue; fi
    printf '%s  MISSING role %s — %s%s\n' "$RED" "$num" "$ttl" "$RST" >&2
    missing=$((missing + 1))
  done <<EOF
$(roster)
EOF

  [ "$total" -gt 0 ] || die "murderboard_roster: parsed 0 roles from $PROCESS — refusing to pass vacuously"

  if [ "$missing" -gt 0 ]; then
    printf '%smurderboard: report accounts for %s of %s roles — %s MISSING%s\n' \
           "$RED" "$((total - missing))" "$total" "$missing" "$RST" >&2
    return 1
  fi

  mode=$(report_mode "$report")
  case "$mode" in
    retrospective)
      if ! has_stopping_reason "$report"; then
        printf '%smurderboard: mode is retrospective but the report states no stopping reason%s\n' \
               "$RED" "$RST" >&2
        printf '%s  say which round it stopped at and why repair was unavailable — otherwise\n' "$RED" >&2
        printf '  a truncated run is indistinguishable from a complete one%s\n' "$RST" >&2
        return 1
      fi
      ;;
    undeclared)
      if [ "$REQUIRE_MODE" = 1 ]; then
        printf '%smurderboard: report declares no Mode: line (--require-mode)%s\n' "$RED" "$RST" >&2
        printf '%s  add "Mode: standard" or "Mode: retrospective"; all %s roles ran, but nothing\n' "$RED" "$total" >&2
        printf '  in the report says whether the LOOP finished%s\n' "$RST" >&2
        return 1
      fi
      ;;
  esac

  execution=$(report_execution "$report")
  case "$execution" in
    single-pass)
      cause=$(execution_cause "$report")
      if [ "$cause" = unstated ]; then
        printf '%smurderboard: execution is single-pass but does not say which kind%s\n' \
               "$RED" "$RST" >&2
        printf '%s  write "single-pass (forced)" if subagents were unavailable — an\n' "$RED" >&2
        printf '  environment defect that will recur on every run until it is fixed — or\n' >&2
        printf '  "single-pass (chosen)" if the deliverable did not warrant a fan-out.\n' >&2
        printf '  Unqualified it reads as chosen, which is the assumption that costs\n' >&2
        printf '  nothing to make and everything to be wrong about%s\n' "$RST" >&2
        return 1
      fi
      execution="single-pass ($cause)"
      ;;
    contradictory)
      printf '%smurderboard: the Execution: line declares subagents and then describes a%s\n' "$RED" "$RST" >&2
      printf '%s  single pass. Reported, never resolved: picking one is how the wrong one\n' "$RED" >&2
      printf '  reaches the record. State the mode the ELEVEN ROLES ran in — a triage pass,\n' >&2
      printf '  or one role re-reading its own work, does not change it%s\n' "$RST" >&2
      return 1
      ;;
    unrecognized)
      printf '%smurderboard: the Execution: line does not start with a known token%s\n' "$RED" "$RST" >&2
      printf '%s  The token is parsed; everything after the dash is yours and is never read:\n' "$RED" >&2
      printf '      Execution: subagents — 11 spawned, role 4 could not reach the web\n' >&2
      printf '      Execution: single-pass (forced) — the Agent tool was unavailable\n' >&2
      printf '      Execution: single-pass (chosen) — a one-line caption\n' >&2
      printf '  Earlier versions inferred this from the prose and got it wrong in both\n' >&2
      printf '  directions, so the verdict is stated rather than guessed at%s\n' "$RST" >&2
      return 1
      ;;
    undeclared)
      if [ "$REQUIRE_EXECUTION" = 1 ]; then
        printf '%smurderboard: report declares no Execution: line (--require-execution)%s\n' "$RED" "$RST" >&2
        printf '%s  all %s roles ran, but nothing says whether there was ever more than one\n' "$RED" "$total" >&2
        printf '  reviewer. Eleven roles played by one agent is a real review and a weaker\n' >&2
        printf '  adversary, and the report cannot currently tell them apart%s\n' "$RST" >&2
        return 1
      fi
      ;;
  esac

  lookup=$(report_lookup "$report")
  case "$lookup" in
    unavailable)
      # ALWAYS, flag or no flag -- see lookup_lines.
      printf '%smurderboard: a Lookup: line says unavailable — this always fails%s\n' "$RED" "$RST" >&2
      printf '%s  read: %s\n' "$RED" "$(lookup_read_line "$report")" >&2
      printf '  Roles 2 and 6 could not reach any source outside the repository, so their\n' >&2
      printf '  checks did not happen; a reference never looked up is not a checked one.\n' >&2
      printf '  (Roles 2 and 6 are the citation and methods reviewers.) To fix it:\n' >&2
      printf '    1. murderboard_subagents.sh --lookup --explain  (looks for a blocking rule)\n' >&2
      printf '    2. give roles 2 and 6 a working route: web access, or a literature\n' >&2
      printf '       connector added to their grant (doc_review_process.md, "A connector\n' >&2
      printf '       reaches a role only through its grant")\n' >&2
      printf '    3. run the lookup probe again (the skill'\''s step 4a), then the whole review\n' >&2
      printf '  "Lookup: not needed" is for a deliverable that never needed a lookup: no\n' >&2
      printf '  references, attribution, or outside method or tool. It is not a way out\n' >&2
      printf '  of a probe that ran and failed.%s\n' "$RST" >&2
      return 1
      ;;
    contradictory)
      printf '%smurderboard: Lookup: lines in this report declare different tokens%s\n' "$RED" "$RST" >&2
      lookup_lines "$report" | sed "s/^/  read: /" >&2
      printf '%s  The gate will not pick one. Keep the line that is true; to quote another,\n' "$RED" >&2
      printf '  put it in a fenced code block, which the gate skips.%s\n' "$RST" >&2
      return 1
      ;;
    unrecognized)
      printf '%smurderboard: the Lookup: line does not start with a known token%s\n' "$RED" "$RST" >&2
      printf '%s  read: %s%s\n' "$RED" "$(lookup_read_line "$report")" "$RST" >&2
      lookup_grammar
      return 1
      ;;
    undeclared)
      if [ "$REQUIRE_LOOKUP" = 1 ]; then
        printf '%smurderboard: report declares no Lookup: line (--require-lookup)%s\n' "$RED" "$RST" >&2
        printf '%s  Roles 2 and 6 ran, but nothing says whether they could reach a source\n' "$RED" >&2
        printf '  outside the repository; a role that could not still writes about one.%s\n' "$RST" >&2
        lookup_grammar
        return 1
      fi
      ;;
  esac

  # --- the role reports -----------------------------------------------------
  decl=$(reports_decl "$report")
  if [ -z "$decl" ]; then
    reports=undeclared
    if [ "$REQUIRE_REPORTS" = 1 ]; then
      printf '%smurderboard: report declares no reports: line (--require-reports)%s\n' "$RED" "$RST" >&2
      printf '%s  add "reports: <dir>/" or "reports: not preserved"; all %s roles are in the\n' "$RED" "$total" >&2
      printf '  ledger, but nothing says whether what they SAID still exists%s\n' "$RST" >&2
      return 1
    fi
  elif printf '%s' "$decl" | grep -qiE '^(not[ -]?(preserved|archived|kept)|none|unpreserved|lost)'; then
    reports='not preserved'
    printf '%smurderboard: role reports declared NOT PRESERVED — the record is the only copy%s\n' \
           "$RED" "$RST" >&2
    if [ "$REQUIRE_REPORTS" = 1 ]; then return 1; fi
  else
    decl=$(printf '%s' "$decl" | awk '{print $1}')
    if ! dir=$(resolve_reports_dir "$decl" "$report"); then
      # ALWAYS a failure, flag or no flag: a record pointing at an archive that is not
      # there reads as the complete run, which is worse than one admitting it kept none.
      printf '%smurderboard: report names a role-report archive that does not exist: %s%s\n' \
             "$RED" "$decl" "$RST" >&2
      return 1
    fi
    check_reports_dir "$dir" || return 1
    reports="$dir"
    # `live` claims the probe ran and passed. The file is the evidence, filed beside the role
    # reports under exactly this name: it must carry the fake DOI this record's Lookup: line
    # names (which ties it to this run, and only that), and the main thread's scoring lines,
    # `item N: pass|fail`, with items 1 and 2 scored and none failed -- a live record over a
    # probe that failed is #74 with extra steps. (It shows what the probe was asked and how it
    # was scored; it cannot show the answers were honest, and no report-reading gate can.)
    if [ "$lookup" = live ]; then
      local probe="$dir/00-lookup-probe.md" fake scores
      if [ ! -s "$probe" ]; then
        printf '%smurderboard: Lookup: live, but %s holds no 00-lookup-probe.md%s\n' "$RED" "$dir" "$RST" >&2
        printf '%s  Save the probe'\''s prompt, scoring and reply there, if you kept them. If\n' "$RED" >&2
        printf '  not, run the probe again and then the whole review, with the new fake DOI\n' >&2
        printf '  on the Lookup: line; never reconstruct a reply.%s\n' "$RST" >&2
        return 1
      fi
      scores=$(sed 's/[*_`]//g' "$probe" | tr 'A-Z' 'a-z' \
               | grep -oE '^[[:space:]>-]*item [123]:[[:space:]]*(pass|fail)' | sed -E 's/^[[:space:]>-]*//')
      if printf '%s\n' "$scores" | grep -q 'fail$' \
         || ! printf '%s\n' "$scores" | grep -q '^item 1:.*pass$' \
         || ! printf '%s\n' "$scores" | grep -q '^item 2:.*pass$'; then
        printf '%smurderboard: Lookup: live, but 00-lookup-probe.md does not score items 1 and 2\n' "$RED" >&2
        printf '  as passed (lines "item N: pass", none "fail")%s\n' "$RST" >&2
        printf '%s  A failed probe stops the run before the reviewers; it is not a live one.%s\n' "$RED" "$RST" >&2
        return 1
      fi
      fake=$(lookup_lines "$report" | grep -oE '10\.1000/[0-9a-fA-F]{12}([^0-9a-fA-F]|$)' \
             | cut -c1-20 | tail -1)
      if [ -z "$fake" ]; then
        printf '%smurderboard: Lookup: live names no probe DOI (10.1000/ + 12 hex)%s\n' "$RED" "$RST" >&2
        printf '%s  End the line with "probe <the fake DOI this run used>" so the archived\n' "$RED" >&2
        printf '  reply can be tied to this run.%s\n' "$RST" >&2
        return 1
      fi
      if ! grep -qiF "$fake" "$probe"; then
        printf '%smurderboard: 00-lookup-probe.md does not contain %s%s\n' "$RED" "$fake" "$RST" >&2
        printf '%s  The reply on file is not from the probe this record names.%s\n' "$RED" "$RST" >&2
        return 1
      fi
    fi
    # Under ANY token: role 2 or 6 counting sources no route reached is #74 itself, whether
    # the record calls the run live, not needed, or nothing. Writing `not needed` must not buy
    # a pass the honest `unavailable` cannot.
    local r f n
    for r in 2 6; do
      f=$(role_report_file "$dir" "$r" 2>/dev/null) || continue
      n=$(unreached_count "$f")
      if [ -n "$n" ] && [ "$n" != 0 ]; then
        printf '%smurderboard: role %s reports unreached: %s%s\n' "$RED" "$r" "$n" "$RST" >&2
        printf '%s  Sources no route reached are checks that did not happen. Fix the route,\n' "$RED" >&2
        printf '  then run the lookup probe and the whole review again.%s\n' "$RST" >&2
        return 1
      fi
    done
  fi

  # `live` is the word a reader of this line is likeliest to over-read: say what it certifies.
  # --- the round manifests --------------------------------------------------
  MANIFEST_VERDICT=undeclared
  check_manifests "$report" || return 1

  [ "$lookup" = live ] && lookup='live (the route, not the references)'
  printf '%smurderboard: all %s roles accounted for in %s (mode: %s, execution: %s, lookup: %s, reports: %s, manifest: %s)%s\n' \
         "$GRN" "$total" "$report" "$mode" "$execution" "$lookup" "$reports" "$MANIFEST_VERDICT" "$RST"
  return 0
}

# --- selftest ----------------------------------------------------------------
# Every branch must be able to FIRE. A check that cannot fail is worse than no check.
cmd_selftest() {
  local pass=0 fail=0
  # NOT `local`: the EXIT trap runs after this function's scope is gone, and under
  # `set -u` a local would make the trap itself die with "tmp: unbound variable".
  MB_TMP=$(mktemp -d) || die "selftest: mktemp failed"
  local tmp="$MB_TMP"
  trap 'rm -rf "$MB_TMP"' EXIT

  t() { # t <name> <expected-exit> <command...>
    local name="$1" want="$2"; shift 2
    local got=0
    # SUBSHELL, not a bare call: die() exits, and a bare call would take the whole
    # selftest with it — the "unreadable report" case killed the run at test 5 of 7
    # and the summary line never printed. A harness that dies mid-suite reports a
    # PASS for every test it never reached.
    ( "$@" ) >/dev/null 2>&1 || got=$?
    if [ "$got" = "$want" ]; then pass=$((pass+1)); printf '  ok   %s\n' "$name"
    else fail=$((fail+1)); printf '  %sFAIL%s %s (want exit %s, got %s)\n' "$RED" "$RST" "$name" "$want" "$got"; fi
  }

  # a miniature process file with 3 roles, plus the decoys that broke the naive grep
  cat > "$tmp/doc_review_process.md" <<'MB'
# process
## The process
1. **Draft** the document.
2. **Review** — run the team.
## The review team
1. **Claim & data verifier — "Prove It."** blah
2. **Citation validator — "DOI or Die."** blah
   1. **Not a role** — indented sub-item
3. **Line editor — "Kill Your Darlings."** blah
## Literature handling
1. **Check the library FIRST.** blah
MB

  PROCESS="$tmp/doc_review_process.md"
  local n; n=$(roster | grep -c .)
  if [ "$n" = 3 ]; then pass=$((pass+1)); printf '  ok   roster parses 3 roles, ignores decoys\n'
  else fail=$((fail+1)); printf '  %sFAIL%s roster parsed %s roles, want 3\n' "$RED" "$RST" "$n"; fi

  printf 'Prove It / DOI or Die / Kill Your Darlings — all clean\n' > "$tmp/full.md"
  t 'complete report passes'            0 cmd_check "$tmp/full.md"

  printf 'Prove It / DOI or Die — clean\n' > "$tmp/short.md"
  t 'report missing a role FAILS'       1 cmd_check "$tmp/short.md"

  printf '| 1 | ok |\n| 2 | ok |\n| 3 | ok |\n' > "$tmp/numeric.md"
  t 'numeric table form passes'         0 cmd_check "$tmp/numeric.md"

  printf 'nothing to see here\n' > "$tmp/empty.md"
  t 'empty report FAILS'                1 cmd_check "$tmp/empty.md"

  t 'unreadable report -> exit 2'       2 cmd_check "$tmp/nope.md"

  # --- the mode line ---------------------------------------------------------
  # BACKWARD COMPATIBILITY IS THE FIRST TEST. This gate is vendored; every report
  # written before the mode line existed must keep passing, or the change lands as
  # a wall of red in projects that did nothing wrong.
  t 'undeclared mode still passes'      0 cmd_check "$tmp/full.md"

  printf 'Prove It / DOI or Die / Kill Your Darlings — all clean\nMode: standard\n' > "$tmp/std.md"
  t 'Mode: standard passes'             0 cmd_check "$tmp/std.md"

  # Retrospective WITHOUT a stopping reason is the exact failure this exists to catch:
  # a truncated run that reads as a complete one.
  printf 'Prove It / DOI or Die / Kill Your Darlings — all clean\nMode: retrospective\n' > "$tmp/retro_bad.md"
  t 'retrospective without a reason FAILS' 1 cmd_check "$tmp/retro_bad.md"

  printf 'Prove It / DOI or Die / Kill Your Darlings — all clean\nMode: retrospective\nStopped at round 1 of 3; the artifact is published.\n' > "$tmp/retro_ok.md"
  t 'retrospective with a reason passes' 0 cmd_check "$tmp/retro_ok.md"

  # Formatting is generous on purpose -- bold, table cell, blockquote all count --
  # because a gate that only accepts one markdown dialect gets satisfied by
  # reformatting rather than by declaring.
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n**Mode:** standard\n' > "$tmp/bold.md"
  t 'bolded mode line is recognized'    0 cmd_check "$tmp/bold.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n> Mode: standard\n' > "$tmp/quoted.md"
  t 'blockquoted mode line recognized'  0 cmd_check "$tmp/quoted.md"

  REQUIRE_MODE=1
  t '--require-mode: undeclared FAILS'  1 cmd_check "$tmp/full.md"
  t '--require-mode: standard passes'   0 cmd_check "$tmp/std.md"
  t '--require-mode: retrospective ok'  0 cmd_check "$tmp/retro_ok.md"
  REQUIRE_MODE=0

  # --- the execution line ----------------------------------------------------
  # Backward compatibility first, for the same reason as the mode line: this file is
  # vendored, and a change that reddens every existing report in a consumer that did
  # nothing wrong gets the gate removed rather than the reports fixed.
  t 'undeclared execution still passes' 0 cmd_check "$tmp/full.md"

  local roles='Prove It / DOI or Die / Kill Your Darlings — all clean'
  printf '%s\nExecution: subagents — one per role, all eleven spawned\n' "$roles" > "$tmp/exec_sub.md"
  t 'Execution: subagents passes'       0 cmd_check "$tmp/exec_sub.md"

  # A bare "single-pass" is the failure this exists to catch: it reads as the chosen
  # case, and the forced case is the one that will happen again tomorrow.
  printf '%s\nExecution: single-pass\n' "$roles" > "$tmp/exec_bare.md"
  t 'single-pass with no cause FAILS'   1 cmd_check "$tmp/exec_bare.md"

  printf '%s\nExecution: single-pass (forced) — the Agent tool was unavailable\n' "$roles" > "$tmp/exec_forced.md"
  t 'single-pass (forced) passes'       0 cmd_check "$tmp/exec_forced.md"

  printf '%s\nExecution: single-pass (chosen) — the deliverable is a one-liner\n' "$roles" > "$tmp/exec_chosen.md"
  t 'single-pass (chosen) passes'       0 cmd_check "$tmp/exec_chosen.md"

  # A line that exists and says nothing checkable is worse than no line: it looks like
  # a declaration. It fails WITHOUT --require-execution, unlike a missing line.
  printf '%s\nExecution: yes\n' "$roles" > "$tmp/exec_junk.md"
  t 'unrecognized execution FAILS'      1 cmd_check "$tmp/exec_junk.md"

  printf '%s\n**Execution:** subagents\n' "$roles" > "$tmp/exec_bold.md"
  t 'bolded execution line recognized'  0 cmd_check "$tmp/exec_bold.md"

  # --- constructed inputs, from murderboard-b1's review, 2026-09-04 ------------
  # A peer defeated two successive matchers with lines nobody on this branch had thought
  # to write. They are fixtures because the way this function fails is by looking correct
  # against the phrasings its author happened to imagine.
  #
  # e() asserts on the CLASSIFICATION rather than the exit code: the exit code collapses
  # "read it wrong" and "refused to guess" into the same 1, and the difference between
  # those is the entire design.
  e() { # e <name> <expected-mode> <expected-cause> <line>
    local name="$1" wm="$2" wc="$3" ln="$4" gm gc
    printf '%s\nExecution: %s\n' "$roles" "$ln" > "$tmp/e.md"
    gm=$(report_execution "$tmp/e.md"); gc=$(execution_cause "$tmp/e.md")
    if [ "$gm" = "$wm" ] && [ "$gc" = "$wc" ]; then
      pass=$((pass+1)); printf '  ok   %s\n' "$name"
    else
      fail=$((fail+1)); printf '  %sFAIL%s %s (want %s/%s, got %s/%s)\n' \
        "$RED" "$RST" "$name" "$wm" "$wc" "$gm" "$gc"
    fi
  }

  # THE PAIR THAT SETTLED THE DESIGN. One character apart, classified opposite ways by
  # the proximity parser. Under the token grammar the first is read from its token and
  # the second is refused for having no token -- neither is guessed at.
  e 'semicolon form reads its token'  subagents unstated 'subagents — 11 spawned; role 4 could not reach the web'
  e 'comma form is refused, not read' unrecognized unstated 'parallel subagents, role 4 could not reach the web'

  # Three degraded runs that the proximity parser read as FULL -- the direction that
  # costs the most. A full stop blocked the denial in the first; the second defeated the
  # 40-character bound BY BEING MORE DETAILED, so a terser and less honest line passed
  # where a fuller one failed; the third used a phrasing in no vocabulary at all, and
  # there is no bound on how many such phrasings exist.
  e 'denial in a second sentence'   unrecognized unstated 'spawned the eleven. Every one of them failed to start'
  e 'denial past the length bound'  unrecognized unstated 'subagents were, after three separate attempts and a timeout, unavailable'
  e 'denial in no vocabulary'       unrecognized unstated 'parallel fan-out; nothing came back'

  # The five forced runs that classified as CHOSEN when `chosen` held words describing
  # the DELIVERABLE -- a forced run also has a short deliverable. The cause is a token
  # now, so the artifact prose cannot reach it.
  e 'forced token, prose mentions brevity' single-pass forced 'single-pass (forced) — the Agent tool was unavailable; deliverable was short anyway'
  e 'forced token, "errored out"'          single-pass forced 'single-pass (forced) — Task tool errored out, small deliverable'
  e 'forced token, "concurrency limit"'    single-pass forced 'single-pass (forced) — spawning hit the concurrency limit; a short caption'
  e 'chosen token, prose mentions failure'  single-pass chosen 'single-pass (chosen) — a caption; the fan-out would have worked fine'
  e 'no token -> cause is unstated'         single-pass unstated 'single-pass — subagents were unavailable'

  # THE PROSE IS NOT READ, and that is the whole point. A `subagents` token followed by
  # any description of role-level trouble stays `subagents`.
  e 'prose about a role never demotes the token' subagents unstated 'subagents — every one of them was slow and role 4 could not reach the web'

  # ONE DIRECTION OF CONTRADICTION. A subagents token whose prose says the run went
  # inline is a visible self-contradiction and is refused, never resolved.
  e 'token says subagents, prose says inline' contradictory unstated 'subagents — fell back to inline after the first failure'

  # THE DOCUMENTED LIMIT, PINNED. These three are NOT bugs and must not be "fixed": a
  # mislabelled head whose prose denies the fan-out in non-mode words records as a full
  # run, because catching it needs denial vocabulary in the tail and the fourth case here
  # is a role-level failure in a genuinely full run that false-positives on exactly that.
  # If someone later makes any of these `contradictory`, the fourth will go red and say so
  # -- which is the point of asserting a limit rather than only writing it down.
  e 'LIMIT: total failure under a subagents head'  subagents unstated 'subagents — spawned the eleven. Every one failed to start'
  e 'LIMIT: denial past the head'                  subagents unstated 'subagents — were, after three attempts and a timeout, unavailable'
  e 'LIMIT: denial in no vocabulary'               subagents unstated 'subagents — parallel fan-out; nothing came back'
  e 'and why it cannot be fixed in the tail'       subagents unstated 'subagents — 11 spawned, role 4 could not reach the web'
  # ...and the reverse is NOT a contradiction: a single-pass line mentioning a fan-out is
  # almost always saying the fan-out did not happen.
  e 'single-pass may mention the fan-out'  single-pass forced 'single-pass (forced) — no parallel fan-out was available'

  # The cause must come from the DECLARATION, not from anywhere in the report. Searching
  # the whole file for "chosen" passes on ordinary finding prose, and a bare declaration
  # then buys a pass off a word it never said.
  printf '%s\nExecution: single-pass\n\nF1: the wording chosen here overstates the result.\n' "$roles" > "$tmp/exec_leak.md"
  t 'a bare declaration cannot borrow a cause from the body' 1 cmd_check "$tmp/exec_leak.md"

  REQUIRE_EXECUTION=1
  t '--require-execution: undeclared FAILS' 1 cmd_check "$tmp/full.md"
  t '--require-execution: subagents ok'     0 cmd_check "$tmp/exec_sub.md"
  t '--require-execution: forced ok'        0 cmd_check "$tmp/exec_forced.md"
  REQUIRE_EXECUTION=0

  # Neither declaration may rescue a missing role, and the two must not rescue each
  # other: coverage is checked first, then mode, then execution, independently.
  printf 'Prove It / DOI or Die — clean\nExecution: subagents\n' > "$tmp/short_exec.md"
  t 'declared execution does NOT excuse a missing role' 1 cmd_check "$tmp/short_exec.md"
  printf '%s\nMode: retrospective\nExecution: subagents\n' "$roles" > "$tmp/retro_exec.md"
  t 'a good execution line does NOT excuse a missing stopping reason' 1 cmd_check "$tmp/retro_exec.md"

  # The mode must never rescue a missing role: coverage is checked first and
  # independently, or "Mode: standard" becomes a way to buy a pass.
  printf 'Prove It / DOI or Die — clean\nMode: standard\n' > "$tmp/short_std.md"
  t 'declared mode does NOT excuse a missing role' 1 cmd_check "$tmp/short_std.md"

  # --- the reports line ------------------------------------------------------
  # BACKWARD COMPATIBILITY FIRST, for the same reason the mode line tests it first:
  # this gate is vendored, and every record written before an archive was asked for
  # must keep passing or the change lands as red in projects that did nothing wrong.
  t 'undeclared reports still passes'   0 cmd_check "$tmp/full.md"

  mkdir -p "$tmp/roles"
  printf 'role 1 said things\n' > "$tmp/roles/01-prove-it.md"
  printf 'role 2 said things\n' > "$tmp/roles/02-doi-or-die.md"
  printf 'role 3 said things\n' > "$tmp/roles/03-kill-your-darlings.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: roles/\n' > "$tmp/rep_ok.md"
  t 'reports: a full archive passes'    0 cmd_check "$tmp/rep_ok.md"

  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n**reports:** roles/\n' > "$tmp/rep_bold.md"
  t 'bolded reports line is recognized' 0 cmd_check "$tmp/rep_bold.md"

  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: roles/ (3 files)\n' > "$tmp/rep_count.md"
  t 'trailing count after the path is ignored' 0 cmd_check "$tmp/rep_count.md"

  # THE SKILL'S OWN NAME. SKILL.md tells the run to archive into `<stem>_<date>-roles/`, and
  # the parser used to strip every `_` from the value, so the one name the process prescribes
  # could never resolve (issue #74). Each line below is a form a real record uses.
  mkdir -p "$tmp/kndy_2026-10-14-roles" "$tmp/_lead"
  cp "$tmp/roles/"*.md "$tmp/kndy_2026-10-14-roles/"
  cp "$tmp/roles/"*.md "$tmp/_lead/"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: kndy_2026-10-14-roles/\n' > "$tmp/rep_us.md"
  t 'an underscore in the archive path survives' 0 cmd_check "$tmp/rep_us.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n- reports:   kndy_2026-10-14-roles/ | not preserved   # from step 4b\n' > "$tmp/rep_us_tmpl.md"
  t 'the skill template line, filled in, resolves' 0 cmd_check "$tmp/rep_us_tmpl.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n**reports:** `kndy_2026-10-14-roles/`\n' > "$tmp/rep_us_md.md"
  t 'bold key + backticked underscore path'  0 cmd_check "$tmp/rep_us_md.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\n_reports:_ kndy_2026-10-14-roles/\n' > "$tmp/rep_us_it.md"
  t 'italic key + underscore path'           0 cmd_check "$tmp/rep_us_it.md"
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: _lead/\n' > "$tmp/rep_us_lead.md"
  t 'a path that begins with _ survives'     0 cmd_check "$tmp/rep_us_lead.md"
  # And the strip must not have been doing a job: the name with its underscore REMOVED is a
  # different directory, and naming that one still fails as cited-but-missing.
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: kndy2026-10-14-roles/\n' > "$tmp/rep_us_gone.md"
  t 'the underscore-less name is still absent' 1 cmd_check "$tmp/rep_us_gone.md"

  # THE HEADLINE CASE. The harness wrote a file per agent and every one was 0 bytes.
  # A check that only asks whether the file exists passes that run.
  : > "$tmp/roles/02-doi-or-die.md"
  t 'a 0-byte role report FAILS'        1 cmd_check "$tmp/rep_ok.md"
  printf 'role 2 said things\n' > "$tmp/roles/02-doi-or-die.md"

  mv "$tmp/roles/03-kill-your-darlings.md" "$tmp/roles/.hidden-away"
  t 'a role with no report at all FAILS' 1 cmd_check "$tmp/rep_ok.md"
  mv "$tmp/roles/.hidden-away" "$tmp/roles/03-kill-your-darlings.md"

  # "Cited but missing" -- a record naming an archive that is not there. This fails
  # WITHOUT the flag, unlike every other reports verdict, because it reads to a reader
  # as the complete run: worse than a record admitting it kept nothing.
  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: nowhere-at-all/\n' > "$tmp/rep_gone.md"
  t 'archive named but absent FAILS without the flag' 1 cmd_check "$tmp/rep_gone.md"

  printf 'Prove It / DOI or Die / Kill Your Darlings — clean\nreports: not preserved\n' > "$tmp/rep_none.md"
  t 'reports: not preserved passes (declared)' 0 cmd_check "$tmp/rep_none.md"

  # A declared archive must never rescue a missing role, for the same reason the mode
  # line must not: otherwise the declaration becomes a way to buy a pass.
  printf 'Prove It / DOI or Die — clean\nreports: roles/\n' > "$tmp/rep_short.md"
  t 'declared reports do NOT excuse a missing role' 1 cmd_check "$tmp/rep_short.md"

  REQUIRE_REPORTS=1
  t '--require-reports: undeclared FAILS'    1 cmd_check "$tmp/full.md"
  t '--require-reports: not preserved FAILS' 1 cmd_check "$tmp/rep_none.md"
  t '--require-reports: full archive passes' 0 cmd_check "$tmp/rep_ok.md"
  REQUIRE_REPORTS=0

  # --- the lookup line -------------------------------------------------------
  # Backward compatibility first, as for every other declaration line.
  t 'undeclared lookup still passes'    0 cmd_check "$tmp/full.md"

  L='Prove It / DOI or Die / Kill Your Darlings — clean\n'
  printf '%b' "${L}Lookup: live — curl to doi.org and Crossref; probe answers right\n" > "$tmp/lk_live.md"
  t 'Lookup: live passes'               0 cmd_check "$tmp/lk_live.md"
  # THE ROUTE IS NOT THE TOOL. A role 2 granted a working connector, with no WebFetch, is a
  # live lookup; a gate demanding WebFetch would fail it.
  printf '%b' "${L}Lookup: live — PubMed connector granted to role 2; WebFetch denied\n" > "$tmp/lk_mcp.md"
  t 'live through a connector passes'   0 cmd_check "$tmp/lk_mcp.md"
  printf '%b' "${L}**Lookup:** live — WebFetch\n" > "$tmp/lk_bold.md"
  t 'bolded lookup line recognized'     0 cmd_check "$tmp/lk_bold.md"
  printf '%b' "${L}Lookup: not needed — no references, attribution or outside method\n" > "$tmp/lk_nn.md"
  t 'Lookup: not needed passes'         0 cmd_check "$tmp/lk_nn.md"

  # THE HEADLINE CASE (issue #74): the run continued past a role that could not reach a
  # source, and every gate stayed green. `unavailable` fails WITHOUT the flag -- in every
  # form a record actually writes it, since a missed line here is a missed failure. The #74
  # record wrote its declaration lines as list bullets.
  printf '%b' "${L}Lookup: unavailable — no WebFetch, curl denied\n" > "$tmp/lk_un.md"
  t 'Lookup: unavailable FAILS without the flag' 1 cmd_check "$tmp/lk_un.md"
  printf '%b' "${L}- Lookup: unavailable — no WebFetch\n" > "$tmp/lk_un_li.md"
  t 'a bulleted unavailable FAILS'      1 cmd_check "$tmp/lk_un_li.md"
  printf '%b' "${L}- **Lookup**: unavailable\n" > "$tmp/lk_un_bk.md"
  t 'a bold-key bulleted unavailable FAILS' 1 cmd_check "$tmp/lk_un_bk.md"
  printf '%b' "${L}3. Lookup: unavailable\n" > "$tmp/lk_un_no.md"
  t 'a numbered unavailable FAILS'      1 cmd_check "$tmp/lk_un_no.md"
  printf '%b' "${L}## Lookup: unavailable\n" > "$tmp/lk_un_h.md"
  t 'a heading unavailable FAILS'       1 cmd_check "$tmp/lk_un_h.md"
  # A quoted `live` earlier in the report must not mask the real `unavailable` below it.
  printf '%b' "${L}\`\`\`\nLookup: live — an example\n\`\`\`\nLookup: unavailable — the real one\n" > "$tmp/lk_mask.md"
  t 'a quoted live cannot mask a real unavailable' 1 cmd_check "$tmp/lk_mask.md"
  # A quoted example in a fence is a citation, not a declaration: an honest record that
  # quotes the grammar must not fail for it.
  printf '%b' "${L}\`\`\`\nLookup: unavailable — always fails\n\`\`\`\nLookup: live — curl\n" > "$tmp/lk_fq.md"
  t 'a fenced unavailable is a quote, not a verdict' 0 cmd_check "$tmp/lk_fq.md"
  # RECOGNITION tests run under the flag: without it, a missed line reads as undeclared and
  # also exits 0, so a pass would prove nothing.
  REQUIRE_LOOKUP=1
  printf '%b' "${L}- Lookup: live — WebFetch\n" > "$tmp/lk_li.md"
  t 'a bulleted live is recognized'     0 cmd_check "$tmp/lk_li.md"
  t 'bolded lookup line recognized (flag)' 0 cmd_check "$tmp/lk_bold.md"
  printf '%b' "${L}| **Lookup** | live |\n" > "$tmp/lk_tbl.md"
  t 'a two-column table row is read'     0 cmd_check "$tmp/lk_tbl.md"
  printf '%b' "${L}| Lookup: live — curl |\n" > "$tmp/lk_tcell.md"
  t 'a one-cell table row is read'       0 cmd_check "$tmp/lk_tcell.md"
  REQUIRE_LOOKUP=0
  # Forms a missed line would turn into a missed failure.
  printf '%b' "${L}1) Lookup: unavailable\n" > "$tmp/lk_paren.md"
  t 'a 1) numbered unavailable FAILS'    1 cmd_check "$tmp/lk_paren.md"
  printf '%b' "${L}Lookup : unavailable\n" > "$tmp/lk_spc.md"
  t 'a space before the colon is read'   1 cmd_check "$tmp/lk_spc.md"
  printf '%b' "${L}| Lookup | unavailable |\n" > "$tmp/lk_tun.md"
  t 'a table-row unavailable FAILS'      1 cmd_check "$tmp/lk_tun.md"
  # A fence left open must not hide the real line beneath it.
  printf '%b' "${L}\`\`\`\nnotes\nLookup: unavailable\n" > "$tmp/lk_open.md"
  t 'an unclosed fence hides nothing'    1 cmd_check "$tmp/lk_open.md"

  # `live` with an archive must carry the probe's reply: the claim and its evidence.
  mkdir -p "$tmp/lkroles"
  cp "$tmp/roles/"*.md "$tmp/lkroles/"
  printf '%b' "${L}Lookup: live — curl; roles 2 and 6; probe 10.1000/0123456789ab\nreports: lkroles/\n" > "$tmp/lk_arch.md"
  t 'live + archive without 00-lookup-probe FAILS' 1 cmd_check "$tmp/lk_arch.md"
  # The NAME is the contract: any other file numbered 0 is not the probe's reply.
  printf 'notes\n' > "$tmp/lkroles/0-notes.md"
  t 'a different file numbered 0 does not count' 1 cmd_check "$tmp/lk_arch.md"
  rm -f "$tmp/lkroles/0-notes.md"
  : > "$tmp/lkroles/00-lookup-probe.md"
  t 'live + an EMPTY 00-lookup-probe FAILS' 1 cmd_check "$tmp/lk_arch.md"
  # An older run's reply, copied in, names a different fake DOI.
  printf 'item 1: pass\nitem 2: pass\n2. 10.1000/ffffffffffff NOT FOUND\n' > "$tmp/lkroles/00-lookup-probe.md"
  t 'a reply from another probe FAILS'  1 cmd_check "$tmp/lk_arch.md"
  # The DOI ties the file to the run and nothing more: the SCORING is what says it passed.
  # A probe whose every item failed, saved faithfully, must not stand behind `live`.
  printf '2. 10.1000/0123456789ab\nitem 1: fail — no route\nitem 2: fail\nitem 3: fail\n' > "$tmp/lkroles/00-lookup-probe.md"
  t 'live over a probe scored as failed FAILS' 1 cmd_check "$tmp/lk_arch.md"
  printf '1. FOUND [key 8158b24485a47382]\n2. 10.1000/0123456789ab NOT FOUND\n' > "$tmp/lkroles/00-lookup-probe.md"
  t 'live over an unscored probe FAILS' 1 cmd_check "$tmp/lk_arch.md"
  printf '1. FOUND [key 8158b24485a47382]\n2. 10.1000/0123456789ab NOT FOUND\n- item 1: pass — curl to doi.org, 302\n- **item 2: pass** — 404\n' > "$tmp/lkroles/00-lookup-probe.md"
  t 'live + this run'\''s scored probe passes' 0 cmd_check "$tmp/lk_arch.md"
  # A 13-hex DOI on the line is not the 12-hex one in the file.
  printf '%b' "${L}Lookup: live — curl; probe 10.1000/0123456789abc\nreports: lkroles/\n" > "$tmp/lk_13.md"
  t 'a longer DOI is not a prefix match' 1 cmd_check "$tmp/lk_13.md"
  printf '%b' "${L}Lookup: live — curl\nreports: lkroles/\n" > "$tmp/lk_nofake.md"
  t 'live + archive, no probe DOI on the line FAILS' 1 cmd_check "$tmp/lk_nofake.md"
  # #74 again, after a probe that passed: role 2 says no route reached three sources.
  cp "$tmp/lkroles/02-doi-or-die.md" "$tmp/02.bak"
  printf 'role 2 said things\nunreached: 3\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'role 2 unreached: 3 under live FAILS' 1 cmd_check "$tmp/lk_arch.md"
  printf 'role 2 said things\n**unreached:** 3\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'a bolded unreached: 3 FAILS'       1 cmd_check "$tmp/lk_arch.md"
  printf 'role 2 said things\nunreached: several\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'an unreached count that is not a number FAILS' 1 cmd_check "$tmp/lk_arch.md"
  # Writing `not needed` must not buy the pass `unavailable` cannot: the count is read
  # under every token.
  printf 'role 2 said things\nunreached: 12\n' > "$tmp/lkroles/02-doi-or-die.md"
  printf '%b' "${L}Lookup: not needed — nothing cited\nreports: lkroles/\n" > "$tmp/lk_nn_un.md"
  t 'not needed + role 2 unreached: 12 FAILS' 1 cmd_check "$tmp/lk_nn_un.md"
  for form in '1. unreached: 12' '+ unreached: 12' '### unreached: 12' '| unreached | 12 |' \
              'Sources unreached: 12' 'unreached = 12' 'Unreached (no route): 12'; do
    printf 'role 2 said things\n%s\n' "$form" > "$tmp/lkroles/02-doi-or-die.md"
    t "unreached form '$form' FAILS" 1 cmd_check "$tmp/lk_arch.md"
  done
  printf 'role 2 said things\nunreached: none\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'unreached: none reads as 0'         0 cmd_check "$tmp/lk_arch.md"
  # A COUNT FOLLOWED BY A SENTENCE. The first of these is the line a real role 6 wrote, which
  # the gate read as `unreached: ?` and refused -- an honest zero called unparsable, and the
  # author's only way out was editing the reviewer's words. `none` forms go through the same
  # path, which is also where a GNU/BSD sed split used to live: `none at all` read as 0 on the
  # Linux leg and `?` on the macOS leg, and nothing here tried it.
  for form in 'unreached: 0. Staude, Rotter & Grün 2010 was not needed' 'unreached: 0.' \
              'unreached: 0;' 'unreached: none.' 'unreached: none. all reached' \
              'unreached: none at all'; do
    printf 'role 2 said things\n%s\n' "$form" > "$tmp/lkroles/02-doi-or-die.md"
    t "honest zero '$form' passes" 0 cmd_check "$tmp/lk_arch.md"
  done
  # A real count keeps failing when a sentence follows it, and the message now names the
  # number the role actually wrote instead of `?`.
  printf 'role 2 said things\nunreached: 3. Smith 2019 was behind a paywall\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'unreached: 3 + a sentence still FAILS' 1 cmd_check "$tmp/lk_arch.md"
  # ONLY TRAILING punctuation is dropped. A fraction is not a count of sources, so it stays
  # unparsable rather than being taken for the 0 in front of the dot.
  printf 'role 2 said things\nunreached: 0.5\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'unreached: 0.5 is not a count and FAILS' 1 cmd_check "$tmp/lk_arch.md"
  # ⚠ STATED RESIDUAL, asserted so it cannot move unnoticed: THE FIRST FIELD WINS, under every
  # value and not only a punctuated one. `unreached: 0 (all reached)` has always passed, so a
  # zero with prose after it cannot be refused as a class; the cost is that a count buried
  # behind a leading zero passes too. Dropping trailing punctuation widened this slightly --
  # before, `0,` happened to fail for its comma rather than for its content, which is not a
  # check, it is a coincidence. A role that writes one number and means another is caught by
  # the main thread reading the report before synthesis, not by a field parser.
  printf 'role 2 said things\nunreached: 0, but 4 were paywalled\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'RESIDUAL: a count behind a leading zero passes' 0 cmd_check "$tmp/lk_arch.md"
  # A role report quoting the grammar in a fence is citing it, not counting.
  printf 'role 2 said things\nunreached: 0\n```\nunreached: N\n```\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'a fenced unreached: N quote is skipped' 0 cmd_check "$tmp/lk_arch.md"
  printf 'role 2 said things\nunreached: 0\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'role 2 unreached: 0 under live passes' 0 cmd_check "$tmp/lk_arch.md"
  # ⚠ STATED RESIDUAL, asserted so that it cannot change unnoticed: a role 2 report that never
  # writes an `unreached:` line passes. The checklist requires the line; this gate reads it
  # when it is there and cannot make a role write it. A role that says "could not resolve any
  # DOI" in prose only is caught by the main thread's read before synthesis, not here.
  printf 'role 2 said things; could not resolve any DOI\n' > "$tmp/lkroles/02-doi-or-die.md"
  t 'RESIDUAL: no unreached: line passes' 0 cmd_check "$tmp/lk_arch.md"
  mv "$tmp/02.bak" "$tmp/lkroles/02-doi-or-die.md"
  # A fenced example DOI above the real line does not stand in for the real one.
  printf '%b' "${L}\`\`\`\nLookup: live — x; probe 10.1000/7652153ccbdc\n\`\`\`\nLookup: live — curl; probe 10.1000/0123456789ab\nreports: lkroles/\n" > "$tmp/lk_exdoi.md"
  t 'a fenced example DOI is not the probe DOI' 0 cmd_check "$tmp/lk_exdoi.md"
  # Two tokens is a contradiction, never a choice.
  printf '%b' "${L}Lookup: not needed — example\nLookup: live — curl; probe 10.1000/0123456789ab\nreports: lkroles/\n" > "$tmp/lk_two.md"
  t 'not needed above live is contradictory' 1 cmd_check "$tmp/lk_two.md"
  # Decoration around the token itself is formatting, not content (checked under the flag).
  REQUIRE_LOOKUP=1
  printf '%b' "${L}**Lookup: live** — curl\n" > "$tmp/lk_boldall.md"
  t 'a fully bolded line is read'        0 cmd_check "$tmp/lk_boldall.md"
  printf '%b' "${L}Lookup: \`live\` — curl\n" > "$tmp/lk_tick.md"
  t 'a backticked token is read'         0 cmd_check "$tmp/lk_tick.md"
  REQUIRE_LOOKUP=0
  # not needed claims no probe, so it needs no reply on file.
  printf '%b' "${L}Lookup: not needed — nothing cited\nreports: roles/\n" > "$tmp/lk_nn_arch.md"
  t 'not needed + archive needs no probe reply' 0 cmd_check "$tmp/lk_nn_arch.md"
  # Prose after the separator is never read, in either direction: "unavailable" in the tail
  # of a `live` line is a role-level remark, not a verdict, and does not fail it.
  printf "%b" "${L}Lookup: live — PubMed connector; WebFetch unavailable\n" > "$tmp/lk_tail.md"
  t 'unavailable in the prose does not override live' 0 cmd_check "$tmp/lk_tail.md"
  # A token the gate does not know is refused, never guessed at.
  printf "${L}Lookup: offline matching against saved full text\n" > "$tmp/lk_junk.md"
  t 'unrecognized lookup FAILS'         1 cmd_check "$tmp/lk_junk.md"
  printf "${L}Lookup: partially — some DOIs resolved\n" > "$tmp/lk_part.md"
  t 'a hedge is not a token'            1 cmd_check "$tmp/lk_part.md"

  REQUIRE_LOOKUP=1
  t '--require-lookup: undeclared FAILS'  1 cmd_check "$tmp/full.md"
  t '--require-lookup: live passes'       0 cmd_check "$tmp/lk_live.md"
  t '--require-lookup: not needed passes' 0 cmd_check "$tmp/lk_nn.md"
  REQUIRE_LOOKUP=0

  # A declared lookup must never rescue a missing role.
  printf 'Prove It / DOI or Die — clean\nLookup: live — WebFetch\n' > "$tmp/lk_short.md"
  t 'declared lookup does NOT excuse a missing role' 1 cmd_check "$tmp/lk_short.md"

  # --- the round manifest ----------------------------------------------------
  # THE HEADLINE CASE, issue #82: a figure changes and the markdown does not. A fingerprint of
  # the markdown alone passes it, so the first thing proved is that the manifest does not.
  mkdir -p "$tmp/art/fig"
  printf '# Chapter\n![Fig 1](fig/one.png)\n![Fig 2](fig/two.png "caption")\n[gen]: gen.py\nSee [web](https://example.org) and [here](#top).\n' > "$tmp/art/ch.md"
  printf 'png-one\n' > "$tmp/art/fig/one.png"
  printf 'png-two\n' > "$tmp/art/fig/two.png"
  printf 'print(1)\n' > "$tmp/art/gen.py"
  printf 'x\n' > "$tmp/art/make_figs.py"
  local m0 m1 m2 m3 h0 h1
  m0=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  h0=$(manifest_hash "$tmp/art/ch.md")
  printf 'png-two, regenerated\n' > "$tmp/art/fig/two.png"
  m1=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  h1=$(manifest_hash "$tmp/art/ch.md")
  if [ "$h0" = "$h1" ] && [ -n "$m0" ] && [ "$m0" != "$m1" ]; then
    pass=$((pass+1)); printf '  ok   a changed figure moves the manifest, not the markdown hash\n'
  else fail=$((fail+1)); printf '  %sFAIL%s a changed figure did not move the manifest\n' "$RED" "$RST"; fi
  # a named generator is in the closure too: aim1_figure.py changed without a PNG following it
  MANIFEST_DEPS="$tmp/art/make_figs.py
"
  m2=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  printf 'y\n' > "$tmp/art/make_figs.py"
  m3=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  MANIFEST_DEPS=
  if [ "$m2" != "$m3" ]; then pass=$((pass+1)); printf '  ok   a changed --dep generator moves the manifest\n'
  else fail=$((fail+1)); printf '  %sFAIL%s a changed --dep generator did not move the manifest\n' "$RED" "$RST"; fi
  # and the negative control: nothing changed, nothing moves -- or every round would void
  m2=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  m3=$(cd "$tmp/art" && cmd_manifest ch.md | tail -1)
  if [ "$m1" = "$m2" ] && [ "$m2" = "$m3" ]; then pass=$((pass+1)); printf '  ok   an unchanged closure is stable, from any directory\n'
  else fail=$((fail+1)); printf '  %sFAIL%s an unchanged closure gave two digests\n' "$RED" "$RST"; fi
  if cmd_manifest "$tmp/art/ch.md" | grep -q 'gen\.py$' && ! cmd_manifest "$tmp/art/ch.md" | grep -q 'example'; then
    pass=$((pass+1)); printf '  ok   reference-style links are in, web links are out\n'
  else fail=$((fail+1)); printf '  %sFAIL%s the closure picked up the wrong references\n' "$RED" "$RST"; fi
  # a referenced file that appears mid-round must move the digest as well
  printf '![Fig 3](fig/three.png)\n' >> "$tmp/art/ch.md"
  m2=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  printf 'png-three\n' > "$tmp/art/fig/three.png"
  m3=$(cmd_manifest "$tmp/art/ch.md" | tail -1)
  if [ "$m2" != "$m3" ]; then pass=$((pass+1)); printf '  ok   a referenced file that appears moves the manifest\n'
  else fail=$((fail+1)); printf '  %sFAIL%s a referenced file appearing was invisible\n' "$RED" "$RST"; fi

  t 'undeclared manifest still passes'    0 cmd_check "$tmp/full.md"
  printf '%s\n- round 1 manifest: aaaaaaa1 at spawn, aaaaaaa1 at close\n- round 2 manifest: `bbbbbbb2` at spawn, `bbbbbbb2` at close\n' "$roles" > "$tmp/man_ok.md"
  t 'frozen rounds pass'                  0 cmd_check "$tmp/man_ok.md"
  printf '%s\n- round 1 manifest: aaaaaaa1 at spawn, aaaaaaa1 at close\n- round 2 manifest: bbbbbbb2 at spawn, ccccccc3 at close\n' "$roles" > "$tmp/man_moved.md"
  t 'a round whose closure moved FAILS without the flag' 1 cmd_check "$tmp/man_moved.md"
  printf '%s\n- round 1 manifest: <digest> at spawn, <digest> at close\n' "$roles" > "$tmp/man_tmpl.md"
  t 'an unfilled template FAILS'          1 cmd_check "$tmp/man_tmpl.md"
  printf '%s\n- round 1 manifest: aaaaaaa1 at spawn, aaaaaaa1 at close\n- round 3 manifest: ddddddd4 at spawn, ddddddd4 at close\n' "$roles" > "$tmp/man_gap.md"
  t 'a round with no line FAILS'          1 cmd_check "$tmp/man_gap.md"
  printf '%s\n- round 1 manifest: aaaaaaa1 at spawn, aaaaaaa1 at close\n- round 2 manifest: bbbbbbb2 at spawn, ccccccc3 at close — VOID, figures edited mid-round\n' "$roles" > "$tmp/man_void.md"
  t 'a voided round never rerun FAILS'    1 cmd_check "$tmp/man_void.md"
  printf -- '- round 2b manifest: ccccccc3 at spawn, ccccccc3 at close — rerun of round 2\n' >> "$tmp/man_void.md"
  t 'a voided round, rerun frozen, passes' 0 cmd_check "$tmp/man_void.md"
  # The mode must never rescue a missing role, and neither may a frozen manifest.
  printf 'Prove It / DOI or Die — clean\n- round 1 manifest: aaaaaaa1 at spawn, aaaaaaa1 at close\n' > "$tmp/man_short.md"
  t 'a frozen manifest does NOT excuse a missing role' 1 cmd_check "$tmp/man_short.md"
  REQUIRE_MANIFEST=1
  t '--require-manifest: undeclared FAILS' 1 cmd_check "$tmp/full.md"
  t '--require-manifest: frozen rounds pass' 0 cmd_check "$tmp/man_ok.md"
  REQUIRE_MANIFEST=0

  # a process file with no team section must NOT pass vacuously
  printf '# nothing\n' > "$tmp/noteam.md"
  PROCESS="$tmp/noteam.md"
  t 'zero parsed roles -> exit 2'       2 cmd_check "$tmp/full.md"

  printf '\n%s passed, %s failed\n' "$pass" "$fail"
  [ "$fail" = 0 ]
}

# --- args --------------------------------------------------------------------
CMD=
while [ $# -gt 0 ]; do
  case "$1" in
    --process) PROCESS="${2:-}"; shift 2 ;;
    --selftest) CMD=selftest; shift ;;
    list|count) CMD="$1"; shift ;;
    --require-mode) REQUIRE_MODE=1; shift ;;
    --require-execution) REQUIRE_EXECUTION=1; shift ;;
    --require-reports) REQUIRE_REPORTS=1; shift ;;
    --require-lookup) REQUIRE_LOOKUP=1; shift ;;
    --require-manifest) REQUIRE_MANIFEST=1; shift ;;
    manifest)
      CMD=manifest; shift
      ARTIFACT=
      while [ $# -gt 0 ]; do
        case "$1" in
          --dep) [ -n "${2:-}" ] || die "murderboard_roster: --dep needs a file"
                 MANIFEST_DEPS="$MANIFEST_DEPS$2
"; shift 2 ;;
          --digest) MANIFEST_DIGEST_ONLY=1; shift ;;
          *) [ -z "$ARTIFACT" ] || die "murderboard_roster: manifest takes one artifact (name the rest with --dep)"
             ARTIFACT="$1"; shift ;;
        esac
      done
      [ -n "$ARTIFACT" ] || die "usage: murderboard_roster.sh manifest ARTIFACT [--dep FILE]... [--digest]" ;;
    check)
      CMD=check; shift
      # The flag may sit either side of `check`, because both read naturally and a
      # gate that rejects the order someone typed teaches them to stop running it.
      while [ $# -gt 0 ]; do
        case "$1" in
          --require-mode) REQUIRE_MODE=1; shift ;;
          --require-execution) REQUIRE_EXECUTION=1; shift ;;
          --require-reports) REQUIRE_REPORTS=1; shift ;;
          --require-lookup) REQUIRE_LOOKUP=1; shift ;;
          --require-manifest) REQUIRE_MANIFEST=1; shift ;;
          *) break ;;
        esac
      done
      REPORT="${1:-}"
      [ -n "${REPORT:-}" ] || die "usage: murderboard_roster.sh check [--require-mode] [--require-execution] [--require-reports] [--require-lookup] [--require-manifest] REPORT.md"
      shift ;;
    -h|--help) sed -n '2,/^# Project-neutral/p' "$0"; exit 0 ;;
    *) die "murderboard_roster: unknown argument '$1'" ;;
  esac
done

case "${CMD:-}" in
  list)     cmd_list ;;
  count)    cmd_count ;;
  check)    cmd_check "$REPORT" ;;
  manifest) cmd_manifest "$ARTIFACT" ;;
  selftest) cmd_selftest ;;
  *)        sed -n '2,/^# Project-neutral/p' "$0"; exit 2 ;;
esac
