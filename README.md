# Skills

My collection of agent skills — small, composable instruction files that coding agents load on demand. Structure and conventions follow [Matt Pocock's skills repo](https://github.com/mattpocock/skills).

## Install

Symlink every skill into your agent's local skill directories:

```bash
./scripts/link-skills.sh
```

This links each skill into `~/.claude/skills` (Claude Code) and `~/.agents/skills` (Agent-Skills-standard harnesses). A `git pull` then keeps installed skills current.

## Prerequisites

Skills that depend on other skills carry them in-repo, so the link script installs everything they need (see [ADR-0001](./docs/adr/0001-vendor-external-skill-dependencies.md)). What cannot be vendored is the **environment**:

| skill | needs |
|---|---|
| [pull-spiderman](./skills/engineering/pull-spiderman/SKILL.md) | the [`gh`](https://cli.github.com) CLI, authenticated against the repo; when the PR is a layer of a stack, also a clone of the repo (the sweep reads other layers' refs), git **worktree** support (the fix is built off the tip, never in your working copy), and a `docs/agents/issue-tracker.md` in the target repo for the review ticket |
| [pull-spiderman-with-visuals](./skills/engineering/pull-spiderman-with-visuals/SKILL.md) | everything pull-spiderman and grill-with-visuals need |
| [stack-sweep](./skills/engineering/stack-sweep/SKILL.md) | `gh`, authenticated against the repo, run from inside a clone so it can `fetch` and read other layers' trees |
| [code-review](./skills/engineering/code-review/SKILL.md) | a `docs/agents/issue-tracker.md` in the target repo, so it can fetch the originating issue |
| [code-review-in-stack](./skills/engineering/code-review-in-stack/SKILL.md) | `gh`, authenticated against the repo; a `docs/agents/issue-tracker.md` in the target repo; git **worktree** support, so the head is proved green outside your working copy |
| [implement-spec-in-workflow](./skills/engineering/implement-spec-in-workflow/SKILL.md) | `gh`; git **worktree** support; a **runner** for a script of `agent()` calls — a workflow primitive such as Claude Code's `Workflow` tool (the Workflow runner), or the **session runner** (ADR-0011, ADR-0017) — the [`crew`](https://github.com/javrasya/crew) package with Node, on crew, the default session host, or on Orca; and the **`gh-stack` extension** for native stack registration — gated at arm time, never auto-installed; the run degrades to a plain `--base` chain (operator's choice) where the repo's stacks API is unavailable |
| [orca-runs](./skills/engineering/orca-runs/SKILL.md) | Node, a session inside an Orca terminal, the [`crew`](https://github.com/javrasya/crew) package installed (the view is its code), and npm with the network on the view's first start, to install terminal-kit |
| [implement-next](./skills/engineering/implement-next/SKILL.md) | `gh`, and a `docs/agents/frontier.md` in the target repo — the shared definition of *takeable* ([copy this one](./docs/agents/frontier.md)) |
| [implement-all](./skills/engineering/implement-all/SKILL.md) | all of the above — `gh`, worktrees, a workflow primitive, `docs/agents/frontier.md` — plus a **CI pipeline** on the target repo (the gate is a green build) and a `Monitor`-style long-poll primitive |
| [preflight](./skills/engineering/preflight/SKILL.md) | `gh`, authenticated against the repo; a `docs/agents/frontier.md` and `docs/agents/issue-tracker.md` in the target repo |
| [ralph-goal](./skills/productivity/ralph-goal/SKILL.md) | an agent CLI runnable headlessly in a shell loop |
| [grill-with-visuals](./skills/productivity/grill-with-visuals/SKILL.md) | the `grilling` and `domain-modeling` skills installed (Matt Pocock's; not vendored here), Node 18+ for the glossary and screenshot helpers, Chrome or Chromium for the screenshot check, and, for checked statecharts, pstack's `statechart` skill (TLC via mise; without it, charts are marked reasoned, and `scripts/chartcheck.mjs` names what is missing under each chart) |
| [wayfinder-with-visuals](./skills/productivity/wayfinder-with-visuals/SKILL.md) | Matt Pocock's `wayfinder` skill installed (not vendored here) in `~/.claude/skills` or `~/.agents/skills`, plus everything grill-with-visuals needs |

For grill-with-visuals' checked statecharts, install pstack's `statechart` skill and `mise`:

```bash
npx skills add https://github.com/cursor/plugins/tree/main/pstack -g -s statechart
brew install mise
```

The first chart's run uses `mise` to fetch TLC and the Java it runs on, so it needs the network; you install no JDK yourself.

## Reference

These split on one axis — who can invoke them. **User-invoked** skills are reachable only when you type them (e.g. `/pull-spiderman`); their job is to orchestrate. **Model-invoked** skills can be invoked by you _or_ reached for automatically by the agent when the task fits; they hold the reusable discipline. A user-invoked skill may invoke model-invoked skills, but never another user-invoked one.

### Engineering

**User-invoked**

- **[pull-spiderman](./skills/engineering/pull-spiderman/SKILL.md)** — Triage and answer the review comments on a PR (left by any reviewer — agent or human). Double-challenges each comment adversarially, drafts a short reply, and gates every reply/resolve/fix behind per-comment human approval. When the PR is a **layer of a stack**, it sweeps the layers above before judging any comment, never edits the layer, and lands every agreed fix as **one PR on the tip** tracked by one ticket (ADR-0010).
- **[pull-spiderman-with-visuals](./skills/engineering/pull-spiderman-with-visuals/SKILL.md)** — `pull-spiderman` with its questions asked as `grill-with-visuals` rounds: a card per comment on a local HTML page, where plain pull-spiderman asks one prompt per comment. A verdict that owes work is asked first, with a view per option, before any ticket is drafted or fix loop run; then the ticket, then each reply gate with its fix diff. Approval is the answer to a card. Reads grill-with-visuals' file directly, since it is not reachable through the Skill tool.
- **[implement-spec-in-workflow](./skills/engineering/implement-spec-in-workflow/SKILL.md)** — Implement a whole spec issue and its tickets as a **stack of PRs** — one per ticket, registered as a native GitHub stack the operator merges atomically from the top — driven by a dynamic workflow of subagents. Schedules against the ticket graph's frontier, gives each ticket its own worktree, reviews every ticket before it is published, and serialises the publishes — while the orchestrating agent reads nothing but the summary.
- **[orca-runs](./skills/engineering/orca-runs/SKILL.md)** — Open the Orca run view standalone, in a new Orca tab: every Orca-hosted `implement-spec-in-workflow` run on the session runner (crew-hosted ones are `crew ls` and `crew view`), finished, paused or dead, grouped by project, with its outcome, whether its runner lives, what it keeps and its age. Opens a run into its live tree, reclaims a run's agents under the reclaim rules, and resumes a run whose runner died.
- **[implement-next](./skills/engineering/implement-next/SKILL.md)** — Take the next pickable ticket under a spec and implement it, with a human present. Resolves the frontier, refuses to re-rank the operator's order, asks before running anything labelled `ready-for-human`, and names *which* of the five facts an empty frontier is.
- **[code-review-in-stack](./skills/engineering/code-review-in-stack/SKILL.md)** — Review one PR of a stack against its own ticket's acceptance criteria: one verdict per criterion with named evidence, a sweep of the later layers before any work is recommended, and a **disposition** per gap (fix here when the PR is not stacked, fix in a PR on the tip when it is, hand forward as a ticket, no work). Reports to a screen: met criteria collapse to one line, only gaps get a block, drafts are offered rather than dumped. Edits no code and files nothing without approval.
- **[implement-all](./skills/engineering/implement-all/SKILL.md)** — Chew through a spec's tickets one at a time, unattended, until the frontier stops it. Each ticket becomes one green, **stacked** PR through a five-stage workflow; the loop never merges and never touches `main` — the operator does that by hand. Dies on any of fourteen named pause conditions and is re-armed with the same one-line command.

- **[preflight](./skills/engineering/preflight/SKILL.md)** — Preflight a spec before an unattended run: five parallel audits (ticket order, spec coverage, open decisions, external dependencies, elevation prompts, end to end), drills that prove each environment claim, a grilling for every decision, then a rewrite of the tickets — edges, order, new prerequisite tickets. It writes no validation into the tickets: the run picks each ticket's checks itself.

**Model-invoked**

- **[code-review](./skills/engineering/code-review/SKILL.md)** — Review a diff since a fixed point on two axes — standards and spec — in parallel subagents, reported side by side. _Vendored from Matt Pocock's repo._
- **[stack-sweep](./skills/engineering/stack-sweep/SKILL.md)** — Pin one PR's place in its stack (parents, children, siblings, tip, registered Stack or plain chain), then say for each construct — a gap's behaviour or a review comment's ask — whether a later layer **addresses** it, leaves it **unchanged through the tip**, or **changes it without addressing it**. Read-only; the shared query behind `code-review-in-stack` and stack-mode `pull-spiderman`.

### Productivity

**User-invoked**

- **[handover](./skills/productivity/handover/SKILL.md)** — Fully delegate a task to a subagent: the main agent only provides context (via a handoff doc) and reports results; the subagent does all the work.
- **[handover-loop](./skills/productivity/handover-loop/SKILL.md)** — `handover` wrapped in an adversarial review loop: each round a fresh subagent does the work, the main agent reviews the real diff, looping until the review is clean.
- **[handoff](./skills/productivity/handoff/SKILL.md)** — Compact the current conversation into a handoff document so another agent can continue the work. _Vendored from Matt Pocock's repo._
- **[learn](./skills/productivity/learn/SKILL.md)** — Problem-first, fail-forward lesson on a system, concept, or codebase: five phases (orient, confront, reveal, practice, own it), leaving C4 diagrams and ADRs in the repo.
- **[q](./skills/productivity/q/SKILL.md)** — Ask a quick question, get just the answer: `Yes.`/`No.` (plus one sentence at most when it helps) for yes/no questions, the bare answer otherwise.
- **[grill-with-visuals](./skills/productivity/grill-with-visuals/SKILL.md)** — A grilling whose every round is a local HTML page: one card per question laid out as grilling posts it in chat (❓ question, its options as a list, the ➡️ recommendation), then a view per option (git-style diffs, diagrams, UI mockups, animations, statecharts), a settled-so-far strip that grows each round, glossary terms that show their definition on hover and open their own visual explainer page, and answers picked on the page (a choice plus a note box per card) that a floating copy button gathers into one block to paste in the chat. Composes `grilling` and `domain-modeling`, which own the questions; it owns only the page.
- **[wayfinder-with-visuals](./skills/productivity/wayfinder-with-visuals/SKILL.md)** — `wayfinder` with one swap: a `wayfinder:grilling` ticket is worked through `grill-with-visuals`, so each round is a local HTML page. Every other ticket type, and charting a new map, runs as plain wayfinder. Reads both skills' files directly, since neither is reachable through the Skill tool.

**Model-invoked**

- **[challenge](./skills/productivity/challenge/SKILL.md)** — Critically reassess a statement instead of reflexively agreeing. Pressure-tests a claim or line of reasoning.
- **[caveman](./skills/productivity/caveman/SKILL.md)** — Ultra-compressed communication mode: drops filler, articles, and pleasantries while keeping full technical accuracy.

## How these skills relate

`pull-spiderman` orchestrates the others: it delegates via `handover`, proves each review claim with a `tdd`-style test before judging it, hardens fixes via `handover-loop`, runs its adversarial passes with `challenge`, and writes PR replies in the `caveman` voice. `handover-loop` builds on `handover`, which (like the subagents it spawns) uses `handoff` to pass context. When the PR it is given is a layer of a stack, it also reaches for `stack-sweep` before judging any comment, and its fixes stop going into the PR: a published layer is immutable, so every agreed fix of one run becomes one PR on the tip, tracked by one ticket, and the reply says where the answer went (ADR-0010).

`implement-spec-in-workflow` is the other orchestrator, and it delegates to a script rather than to itself: every subagent it spawns lives inside one workflow run, and `code-review` is what its reviewers invoke — once per ticket before that ticket is published as a PR, then once over the whole stack. Where `handover-loop` reviews **after** the work lands and re-delegates the whole task each round, its gate reviews **before** each publish and re-fixes only the finding.

`code-review-in-stack` is what reads a stack back: where `code-review` judges a diff on standards and spec, this one judges a slice against the criteria of the ticket it claims, and it looks at the layers *above* the PR before recommending a fix — a gap already addressed at layer 15 is not work. It reaches for `code-review` when the standards axis is wanted too, reports the axes side by side, and hands anything needing a decision to a ticket rather than into the PR under review. It never writes code, which is the line between it and `pull-spiderman`: that one answers a reviewer and may fix; this one *is* the reviewer.

`stack-sweep` is the one query both of them share, and the only piece deliberately factored out: pin the stack, then for each construct return one of three outcomes with per-layer evidence. `code-review-in-stack` hands it a gap's behaviour; `pull-spiderman` hands it a comment's ask. Neither restates the query, because a second copy is how two skills come to mean different things by "addressed downstream".

`implement-next` and `implement-all` are the other two ways to work the same ticket graph, and the three differ in **what they hand back**:

| | Attended? | How the stack is built | Who merges |
|---|---|---|---|
| `implement-next` | yes — asks on `ready-for-human` | one ticket, no stack | you, however you like |
| `implement-all` | no — skips instead of asking | serially, one green PR per tick, prose loop | you, bottom-up, by hand |
| `implement-spec-in-workflow` | no | in parallel, one scripted run per spec, native GitHub stack | you, once, atomically from the top PR |

All three read the definition of *takeable* from one place — `docs/agents/frontier.md` in the target repo — rather than each carrying a copy, because a second copy of the query is how two skills come to mean different things by the same word. `implement-all` does **not** call `implement-next`: it needs the frontier before claiming, skips where that one asks, and replaces the implement step with a five-stage `Workflow`. The shared definition is all they have in common, and that is deliberate.

See [`CONTEXT.md`](./CONTEXT.md) for the shared vocabulary and [`docs/adr/`](./docs/adr/) for design decisions.

## Attribution

`handoff`, `caveman` and `code-review` are vendored from [Matt Pocock's skills repo](https://github.com/mattpocock/skills) so this repo stays self-contained — see [docs/adr/0001](./docs/adr/0001-vendor-external-skill-dependencies.md).

A vendored copy drifts as upstream moves. [`vendor.tsv`](./vendor.tsv) records where each vendored file came from and the upstream sha we last reviewed; the check reports when upstream has moved past it:

```bash
./scripts/check-vendored.sh          # report
./scripts/check-vendored.sh --diff   # show what changed upstream
./scripts/check-vendored.sh --update # pull it in and re-pin
```

The pin tracks **upstream**, not our copy — a vendored file is expected to differ locally (attribution headers, genericization), so what matters is whether upstream changed since we last looked. `--update` overwrites those local edits, so read the diff and restore the attribution header before committing. `caveman` has no discoverable upstream in that repo and is not tracked.
