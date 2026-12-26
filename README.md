# Flightdeck

[![Release](https://img.shields.io/github/v/release/scasella/claude-flightdeck)](https://github.com/scasella/claude-flightdeck/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code 2.1.289+](https://img.shields.io/badge/Claude%20Code-2.1.289%2B%20mod-d97757.svg)](https://claude.com/blog/claude-code-mods)
[![Listed on statuslin.es](https://img.shields.io/badge/listed%20on-statuslin.es-c96442)](https://statuslin.es/mods/flightdeck)

**A Claude Code mod that puts a live agent dashboard in your terminal**: context and cost, an advisor timeline, every permission check, and your subagents as cards or swimlanes. Every number comes from a real session event, and nothing leaves your machine.

<p align="center">
  <img src="docs/media/demo.gif" alt="Flightdeck during a live session: five audit subagents fan out as cards, switch to swimlanes and finish, while the permission gate fills with checks" width="520">
</p>

<p align="center">
  <a href="#install">Install</a> · <a href="#what-you-see">What you see</a> · <a href="#what-it-can-reach">What it can reach</a> · <a href="#configure">Configure</a> · <a href="#troubleshooting">Troubleshooting</a> · <a href="CHANGELOG.md">What's new</a>
</p>

## Install

Inside Claude Code (2.1.289 or later):

```
/plugin marketplace add scasella/claude-flightdeck
/plugin install flightdeck@claude-flightdeck
/reload-plugins
/flightdeck
```

<details>
<summary><strong>From the terminal, or from a clone</strong></summary>

```sh
claude plugin marketplace add scasella/claude-flightdeck
claude plugin install flightdeck@claude-flightdeck
```

Or load it straight from a clone, for one session:

```sh
git clone https://github.com/scasella/claude-flightdeck
claude --plugin-dir ./claude-flightdeck
```

</details>

The installer may say config options aren't set; the defaults are fine, and [`/config`](#configure) changes them.

Mods are an early-access Claude Code feature and their API can change between releases. If something breaks, see [Troubleshooting](#troubleshooting).

## What you see

https://github.com/user-attachments/assets/9ad0fcc3-c81c-427a-a743-f7b6c49f5885

<p align="center">
  <img src="docs/media/docked-session.png" alt="Claude Code in fullscreen with the Flightdeck pane docked beside the transcript" width="820">
</p>

| Docked beside the transcript | Inline above the prompt |
| --- | --- |
| <img src="docs/media/docked-pane.png" alt="The docked pane: main model vitals, architect timeline, permission gate, five agents as swimlanes, last-turn receipt and session log" width="380"> | <img src="docs/media/inline-mini.png" alt="The inline mini layout: the model, context gauge, session cost and architect consults; the permission gate strip and totals; the last turn's duration, agents, edits, errors and cost" width="420"><br><br>On the main screen, without fullscreen, the pane is a compressed summary of at most 8 rows: header with the doing task, vitals, `agy` feed meters, plan strip, up to 4 flattened work rows (live first), and the turn receipt. |

| Panel | Shows | From |
| --- | --- | --- |
| **main** | `ctx` with its gauge, percent, tokens and effort on one row; the `5h` and `7d` rate-limit windows with the time to each reset (↻) and session spend on the next; the permission mode only when it is not the default (`bypass`). Then `plan <done>/<total>` and one row per mesh task with its title: glyph, id, title, the doing task's elapsed and `→ sub-main` when a sub-main's brief names the task. Too few rows keep the doing task and the next to-do ones, then `+N done`. Without mesh tasks the feed's `task` is one `task` row. No `cwd`, `ttft` or request count | `turn.step`, `session.measure`, `session.compact`, `$.session.usage()` (at each main-loop request, and its local `summary` breakdown, once per model, for the compaction window); the permission mode from `classic.UserPromptSubmit` and `agent.spawn`; the mesh task cache |
| **work** | only live, waiting and recently ended work, in one `running <N> · waiting <M>` box. A sub-main is a header row (`◐ sub-main · t4 tests`) with its workers as a `├ └` tree and one `N steps left: …` row; main's loose workers follow, then a live consult (`◎ consult · 7 engines · 4/7`) and ended rows (`done 30s ago`, `failed 30s ago` in red). Colour is the status — running blue, done green, stopped/partial amber, failed red, to-do faint — and the role is plain text (`sub-main`, `farmer`, `helper`, `consult`). Ended rows leave after 60 s; failed rows stay until the next `turn.start`; a running card with no event for 10 minutes, or a job whose pid is gone, draws `⊘ stale` and leaves after 60 s. Nothing live, waiting or recent: no box | `jobsDir` (farmer jobs), the agy conversation store, `consultDir` and the run file, `agent.spawn` and `tool.call` (who issued what), mesh tasks, and each Claude subagent's checkpoint file |
| **architect** | consults on a timeline, whether one is running, how long the last took; optionally the moment of each consult; the first line of a subagent architect's advice | a spawn of a matching agent type, or a matching server tool in the assistant's rows |
| **consult** | external multi-engine consults and debates in a ring around `MAIN`: one continuous 8-connected spoke from each engine label to its arrowhead, side engines on the hub's middle row, and one dim model row under each label (`engines[].model`, or the part after `:` in `agy:gemini-4-argon-high`). Live spinners and travelling packets; a locked engine in red with a faint broken spoke ending in `⊘`, and no clock or lock text; the question's first sentence only when it fits whole; the status legend only when the box has 3 spare rows; an ended summary `✓ 8/9 answered · ⊘ codex` | `~/.claude/state/consult-runs/` (or `consultDir`) and `~/.claude/state/consult-locks.json` |
| **gate** | one cell per permission check: green allowed without asking, blue decided by the auto-mode classifier or you and then run, amber pending, red ✗ denied, dim if made inside a subagent. Totals, and a drill-down per tool family with credentials masked | `tool.check`, settled by the `tool.call` around it |
| **agents** | cards side by side while they fit: the task, type, live context and output tokens, steps, a running clock, `max_tokens` in red. Beyond that, swimlanes on one time axis. Farmer jobs and agy-job calls live in the `work` tree | `agent.spawn`, `turn.step`, `tool.call`, `turn.complete` |
| **loops** | model loops that match no card: workflow agents, compactions, memory forks | `turn.step` ids no card claims |
| **receipt** | the running turn, or the last one: duration, agents, edits, errors, cost added | `turn.start`, `turn.complete` |
| **messages** | the main loop's sitreps, newest first: the time and first two rows of each message that ended a turn with 200 cells of text or more (about 100 CJK characters; handoff and compact lines do not count), or that starts with 📌 (the model's own mark for an important result, also in the middle of a turn). Press `all` in the header to list every message it wrote, `sitreps` to go back. Press a row to scroll the conversation to that message; press the header to fold the panel. Sitreps have a `▪` mark; the newest other messages, dim, fill the rows that the sitreps leave free. The panel fills the pane under the other panels and gives rows back when a consult or more jobs need them (two messages at least), with `older` / `newer` for the rest (the last 400). A jump the host refuses (a message rewound away, a host that cannot scroll) shows a toast with the reason | `session.append`; on a resume, `$.session.messages()` and the times in the transcript file |
| **log** | prompts, spawns, completions, consults, edits, errors and denials; filtered to one agent while you view its transcript | all of the above |

Connectors animate only while work flows: a turn is running, an agent is running, or a consult is open. Panels with nothing to show take no room, so a session with no agents, no plan and no workers shows just the main box.

## Use

| Command | Does |
| --- | --- |
| `/flightdeck` | open the pane |
| `/flightdeck close` | close it |
| `/flightdeck reset` | clear agents, checks, consults, log and the turn (cost, rate limits and compactions stay) |
| `/flightdeck layout auto\|compact\|wide\|mini` | override the layout for this session |

Focus the pane with `ctrl+x tab`, then:

| Key | Does |
| --- | --- |
| `1`, `2`, … | expand an agent card or lane: its full task, last 3 tool calls, start of its answer |
| `f` `s` `o` | open the gate's file / shell / other drill-down: the last 5 checks and their verdicts |

`/clear` resets the pane along with the conversation.

## Where it runs

- **Fullscreen terminal:** docked beside the transcript; two columns from 110 columns wide.
- **Main-screen terminal:** inline above the prompt, as the 8-row summary.
- **Desktop app, VS Code, mobile:** the same panels, plus the agents drawn as an SVG time axis. VS Code and mobile can't animate, so connectors and clocks are static there. (The VS Code extension may show no pane at all yet: see [Troubleshooting](#troubleshooting).)

With `openOnStart`, the pane opens by itself when a session starts, in terminals at least 144 columns wide; below that, `/flightdeck` opens it. Colours come from your Claude Code theme, so light, dark and colour-blind themes all read.

## What it can reach

Flightdeck only watches. Every hook passes its event on unchanged: it never denies, rewrites or delays a tool call, a prompt or a subagent.

| It sees | Through |
| --- | --- |
| every tool call's name and input, and whether it failed | `tool.call` |
| every permission verdict | `tool.check` |
| subagent spawns, their model requests and token usage, and their final answers | `agent.spawn`, `turn.step`, `turn.complete` |
| your prompts' first 70 characters, for the log | `turn.start` |
| the first two lines (up to 200 characters each) of each message the main loop writes, progress notes that the engine files as short `thinking` text included, for the messages panel; only while that panel is shown | `session.append`, `$.session.messages()` |
| context, cost and rate-limit readings | `session.measure`, `$.session.usage()` |
| the context breakdown `/context` shows (its categories, memory-file paths, MCP tools, agents and skills), estimated locally once per model; it keeps only the compaction window from it | `$.session.usage({ breakdown: 'summary' })` |
| advisor tool calls in the assistant's responses (their content is encrypted) | `session.append` |

What it keeps: short summaries (a tool name plus a path or command, with credentials masked) in session state, which ends with the session. It makes **no** network requests and calls no model. Its only processes are local read-only python probes: they read the consult run files and locks, the farmer job dirs and handoffs, the agy conversation store, and (for the times of a resumed session's messages) the session's own transcript file, and write nothing. It writes one file, `<config dir>/state/flightdeck/<session id>.json`: the model, effort, context tokens, cache time and running flag of this session (no text, no paths), for other local programs such as agent-mesh. The file goes away when the session ends. It stores nothing else outside the session. `claude plugin validate .` prints exactly what it hooks and calls.

## What is inferred, not measured

- **Architect moments.** "Before a plan" means no edits yet this turn, "error repeats" means 2+ main-loop errors in a row, "before done" means edits were made. They are labelled `(inferred)`; turn them off with `moments: false`.
- **Compactions under the built-in guard.** Where Claude Code's guard keeps `session.compact` from Flightdeck (see [Troubleshooting](#troubleshooting)), the count is estimated. Claude Code reports no context fill until the first response after a new session, a `/clear` or a compaction. So a main-loop request that finds no fill after a response came back counts as a compaction. The main box shows `↺~1`, with `(estimated)` when there's room, and the log says `context compacted (estimated)`. A rewind to your first prompt reads the same way, so it counts too. Wherever `session.compact` runs, its count replaces the estimate.
- **Server-side advice is encrypted.** For a server tool such as Claude Code's `advisor`, the pane counts and times the consult but cannot show what it said.
- **Per-agent context is the latest request's whole input** (uncached + cache read + cache write). It is labelled `ctx`, not cost: the API has no per-agent cost.
- **Other loops** can't tell a workflow agent from a compaction fork; both are model loops no card claims.
- **A background agent's first step** can arrive before its card exists, so its usage may show one step late.
- **Context against the compaction window.** When the session compacts in a smaller window than the model's, the gauge, `tokens/window` and the status line's `ctx N%` measure against that window, so they read higher than Claude Code's own status-line percentage (and claude-hud's), which measure against the model's window. Auto-compaction runs a little before 100%, at its threshold inside that window.
- **Time to first token.** `ttft` is timed at Flightdeck's own `turn.step` hook, so it includes everything beneath it: other plugins' hooks, the engine, the network and any retry. When the model's thinking isn't streamed, the first piece arrives after it, so `ttft` includes the thinking. Measured, not inferred, but not the API's own figure. There is no output rate: the reported tokens include thinking, so a rate over the visible stream isn't a real speed.

## Configure

In `/config`, or under `pluginConfigs[<id>].options` in your user `settings.json`, where `<id>` is how Claude Code loaded the plugin: `flightdeck@claude-flightdeck` when installed from the marketplace, `flightdeck` (or `flightdeck@inline`) with `--plugin-dir`. An entry under another key, or in project settings (`.claude/settings.json`), is ignored without a warning. From a terminal, `claude plugin configure flightdeck@claude-flightdeck` lists the options and which are unset, and saves them with `--values-stdin`.

| Option | Default | Meaning |
| --- | --- | --- |
| `architectPattern` | `advisor\|architect` | case-insensitive regex for agent types and server tools that count as the architect |
| `matchDescriptions` | `false` | also match agent descriptions, not just type names |
| `architectLabel` | `ARCHITECT` | the architect's name in the pane |
| `gateLabel` | `GATE` | the permission panel's name |
| `panels` | `main,work,consult,architect,loops,receipt,messages` | which panels show, in order; `agents`, `gate` and `log` are still valid names |
| `layout` | `auto` | `mini`, `compact`, `wide`, or `auto` (mini inline, wide from 110 columns docked) |
| `maxCards` | `3` | cards side by side before swimlanes (1–6); fewer if the pane is too narrow |
| `paneColumns` | `66` | columns the docked pane asks for, 40 or more. Claude Code caps the dock at 45% of the terminal, and a width you dragged it to, in this session or an earlier one, wins. The wide layout starts at 110, so it needs a terminal of about 245 columns, or `layout: wide` |
| `motion` | `while-active` | `off` keeps connectors still |
| `moments` | `true` | show the inferred consult moments |
| `palette` | `theme` | `pastel` uses fixed colours tuned for dark terminals |
| `openOnStart` | `true` | ask to open the pane when a session starts |
| `statusLine` | `true` | context, running agents, consults and denials in the status line |
| `consultDir` | `""` | directory holding external consult run JSON files (`""` uses `~/.claude/state/consult-runs`) |
| `jobsDir` | `""` | directory holding one folder per farmer job (`""` uses `~/.claude/state/ds-jobs`) |

## External feed

Set `feedCommand` to a JSON string array (e.g. `["node", "/path/to/feed.mjs"]`) to poll a local command at session start and every 30 seconds (`""` leaves it off).

Flightdeck writes JSON to the command's `stdin`:

```json
{ "session_id": "...", "cwd": "...", "model": { "display_name": "Opus 5.5" } }
```

The command writes JSON to `stdout` (every field optional; unknown fields ignored):

```json
{
  "task": "step 2/4 build feed",
  "cwd": "~/Claude",
  "branch": "yu*",
  "ds_cny": 57.7,
  "gem": [
    { "label": "gem pro", "pct": 38, "resets_at": "2026-11-15T20:00:00Z" }
  ]
}
```

## Consult ring

The `consult` panel polls `consultDir` (default `~/.claude/state/consult-runs`) every 2 s while a run is live and every 15 s otherwise, hiding when there is no run or 10 minutes after the newest run ends. Below 40 columns or above 10 engines it collapses to a compact list.

Every spoke is one continuous 8-connected stroke from the engine label to an arrowhead pointing directly into an 8-adjacent cell of `MAIN`; when more side engines need the hub's left or right wall than fit without 4-neighbouring arrowheads, the box grows taller (for example a 5-row box with `MAIN` on the middle row) so each side engine ends on its own wall row with a straight horizontal spoke. Queued engines also end in a faint arrowhead, never in a gap. Each engine label has one dim model row under it, centred and cut to the label's width + 4: the run file's `engines[].model`, or the part after the first `:` in a name like `agy:gemini-4-argon-high`. A locked or skipped engine is drawn in red with a faint broken spoke (`·  ·  ·`) that ends in `⊘` at the hub; it has no clock and no lock text. This is a real render at 60 columns (an ended consult, round 1):

```
╭────────────────────────────────────────────────────────────╮
│ CONSULT · consult · R1/1                        8/9 · 2:36 │
│                       ● copilot 18s                        │
│                            auto                            │
│         ● gemini 37s··      ·        ·⊘ codex              │
│       gemini-4-hydrog…··↘   ↓    ⊘·                        │
│                          ╭──────╮                          │
│                          │      │                          │
│    ● azure 2m28s········→│ MAIN │←········● deepseek 4s    │
│     gpt-6.1-sol          │      │                          │
│    ● opencode 34s·······→╰──────╯←·······● agy 1m44s       │
│       beam-free          ↑      ↑                          │
│                         ·        ·                         │
│        ● openrouter 37s·          ·● nim 30s               │
│         ernie-5.5-flash                                    │
│ ✓ 8/9 answered · ⊘ codex                                   │
╰────────────────────────────────────────────────────────────╯
```

Debate (round 2+, answers circulate clockwise around the ring):

```
╭──────────────────────────────────────────────────────────────╮
│ CONSULT · debate · R2/3                           2/6 · 0:14 │
│                        ● copilot 8s                          │
│                       ··············                         │
│                  ····↗              ↘····                    │
│   ◐ claude 14s ··                        ·· ◐ gemini 14s     │
│               ·         ╭────────╮         ·                 │
│              ↑          │  MAIN  │          ↓                │
│               ·         │ ⟳ R2/3 │         ·                 │
│      ● qwen 9s ··       ╰────────╯       ·· ○ codex          │
│                  ·····              ·····                    │
│                       ·······←······                         │
│                       ✗ deepseek 4s                          │
│                answers pass round the ring                   │
│ “Which approach fits best?”                                  │
│ ● done  ◐ running  ○ queued  ✗ failed  ⊘ locked              │
╰──────────────────────────────────────────────────────────────╯
```

The question line is the first sentence up to `:`, `.`, `?` or a newline, and it is drawn only when the whole sentence fits. The glyph legend is left out when the box has under 3 spare rows. An ended run never shows its raw summary text: it draws one line that fits, `✓ 8/9 answered · ⊘ codex`, shortening the list of names but never the counts.

## Work tree

The `work` panel shows only live work, waiting work and work that ended under a minute ago. It is one `running <N> · waiting <M>` box: a sub-main is a header row (`◐ sub-main · t4 tests`) with its workers as a `├ └` tree and its remaining plan steps folded into one `└ ○ 3 steps left: …` row; main's loose workers follow, then a live consult as one `◎ consult · 7 engines · 4/7` row, and ended rows read `done 30s ago` (`failed 30s ago` in red). This is a real render at 60 columns:

```
╭ running 3 · waiting 3 ───────────────────────────────────╮
│ ◐ sub-main · t4 tests                              8m11s │
│ ├ ◐ farmer fd-tidy ▸ Helium xhigh                6m02s │
│ ├ ◐ helper grep refs                               1m40s │
│ └ ○ 3 steps left: snapshots · docs · review              │
│ ◎ consult · 7 engines · 4/7                        2m18s │
│ ✓ farmer-smoke ▸ Helium high              done 30s ago │
╰──────────────────────────────────────────────────────────╯
```

A worker row is its glyph, role, name, `▸ model` when a farmer model is known, and its elapsed clock at the right edge. Colour is the status everywhere — running blue (`agent`), done green (`gate`), stopped and partial amber, failed and a dead runner red (`warn`), to-do and queued faint — and the role is plain text (`sub-main`, `farmer`, `helper`, `consult`), never a colour. Ended rows fade in place and leave 60 s after their end; a failed row stays until the next `turn.start`. A running card with no event for 10 minutes, or a job whose runner pid is gone, draws `⊘ stale` and leaves after 60 s like an ended row. Nothing live, waiting or recent and the box is not drawn.

The `main` card carries the plan above it: `plan <done>/<total>` and one row per mesh task with its title (`✓ t1 scaffold pane`, `◐ t3 polish pane   12m04s`, `○ t4 tests   → sub-main`). When the pane has too few rows for every task, the doing task and the next to-do rows stay and the rest folds into one `+N done` line. A real render at 60 columns:

```
╭ main ────────────────────────────────────────────────────╮
│ ctx  ▰▰▰▰▰▰▱▱▱▱ 57% 170k/300k     effort medium          │
│ 5h ▰▱▱▱▱ 10% ↻4h37m   7d ▰▰▰▰▱ 74% ↻1d21h   $14.42       │
│ plan 2/4                                                 │
│ ✓ t1 scaffold pane                                       │
│ ✓ t2 worker tree                                         │
│ ◐ t3 polish pane                                  12m04s │
│ ○ t4 tests                                    → sub-main │
╰──────────────────────────────────────────────────────────╯
```

Without mesh tasks the plan block is absent and the external feed's `task` text is one `task` row; `cwd`, `last ttft` and the request count are never drawn. The permission mode appears only when it is not the default, in its short form (`bypass`).

Who issued what comes from the events, not a guess: `agent.spawn`'s `parentAgentId`; a Bash call running `ds-job.py run|batch`, `agy-job.py run` or `consult-cli.js` binds its job or consult run to the agent whose call it was, and the result's `jobid:` line binds the job dir. A job the probe sees but nothing bound belongs to main. Main's direct workers hang under the mesh task that was `doing` when they were issued; a sub-main's under its brief's `task:` line.

The pane is the hard limit. On every render the box takes the rows the other shown panels leave (`e.props.scroll.bodyRows`) and drops ended rows, then whole sub-main boxes, then waiting rows until it fits. Below 40 columns a sub-main is one header line and its children are left out; main's loose workers still draw. Nothing wraps.

Claude subagents (`sub-main`, `builder`, `builder-lite`) already write a checkpoint after every step. The tree finds the file from the brief (`report:` / `handoff:`, a `.handoffs/<name>.md` token, or `.handoffs/<agent name>.md` for a builder), or from an ended agent's `HANDOFF:` / `REPORT:` line, and reads its last 8 KB with a local python probe every 10 s: the last step, the `next` command, the `open:` bullets (the `N steps left` row), `status:` and `tests:`. Select a leaf with its glyph to expand its `last`, `next`, `status` and `tests` rows. A file over 256 KB is left alone.

## Farmer jobs

A farmer job (`ds-job.py run`, `agy-job.py run`) is not a Claude subagent, so the agent cards never saw it. Flightdeck reads `jobsDir` (default `~/.claude/state/ds-jobs`) with a local python probe every 3 s while a job is live and every 20 s otherwise: live jobs, and jobs that ended in the last 30 minutes, newest first, at most 8. A live job whose recorded pid is gone is marked `⊘`. Each job is a line in the [work tree](#work-tree):

```
◐ farmer ring-panel ▸ Helium xhigh           2m04s
✓ farmer receipt ▸ sol free              done 45s ago
◐ farmer ◇verify ▸ agy Sonnet high     41s  verify pending
```

`◇` marks an agy-job: it runs on your real repo, with no scrubbed copy. `verify pending` shows while `~/.claude/state/agy-verify-pending/<job>.json` exists, and its thought is never read: those jobs are private.

No model is called. For an agy worker the pane opens that conversation's SQLite store read-only and reads the latest tool call (`edit hooks/register.tsx`, `run npm test`), the edited files and the step count; a locked, missing or unreadable store leaves those rows out. Other workers fall back to the newest file in the job's work tree against `<jobdir>/base`. The turn receipt counts a job the turn started (`2 jobs`) and gives each one a row with its worker, duration, tokens from the handoff `ds:` line and cost, or `free`.

## Troubleshooting

**The pane doesn't appear.**
- Check `claude --version` is 2.1.289 or later, then run `/reload-plugins` and `/flightdeck`. On an older version the transcript says `flightdeck: hooks module did not load: …`.
- Below 144 columns, Claude Code won't seat a pane nobody asked for; `/flightdeck` opens it at any width.
- Look in the transcript for a dim line starting `flightdeck:`. It names the hook that failed or the reason the pane was refused. Please [open an issue](https://github.com/scasella/claude-flightdeck/issues) with it.
- If the pane shows only `draw failed (…)`, its drawing hook threw; include that line in the issue too.

**Nothing shows in the VS Code extension.** In one report its 2.1.296 build ran Flightdeck's hooks but showed no pane, and none for another mod either ([#5](https://github.com/scasella/claude-flightdeck/issues/5)). Run `claude` in VS Code's integrated terminal instead, then `/flightdeck`: an integrated terminal is usually narrower than the 144 columns the pane needs to open by itself.

**Under a Team or Enterprise login, the permission mode is missing or stale, and compactions are estimated.** On a machine with managed settings, or in a session on a Team or Enterprise `/login`, Claude Code loads a built-in guard, `cc-plugin-sec-default`, that never runs a user-installed plugin's hooks on `classic.*` events or `session.compact` (see "Know which hooks of a user's mod don't run" in [Manage mods for your organization](https://code.claude.com/docs/en/plugins/mods/admin)). No other event a user's plugin can hook carries the permission mode except a subagent's start. So the main box shows no mode until a subagent starts, and then the mode as it was at that start. Until then, in auto mode the gate credits the calls the classifier cleared to `you`. Compactions are counted from the context Claude Code reports at each request instead, so the main box marks them `↺~` and the log says `context compacted (estimated)` (see [What is inferred, not measured](#what-is-inferred-not-measured)). On 2.1.299 or later, `/plugin` shows a note naming those two hooks. The rest of the pane works. An administrator can let the hooks run by installing Flightdeck as one of the organization's own mods ([#23](https://github.com/scasella/claude-flightdeck/issues/23)).

**Options seem ignored.** Check the key in your user `settings.json`: `pluginConfigs["flightdeck@claude-flightdeck"]` when installed, `pluginConfigs["flightdeck"]` with `--plugin-dir`. See [Configure](#configure).

**Colours look wrong.** Set `palette` to `pastel` in `/config`.

**It's too much motion.** Set `motion` to `off`.

**Counters look stale after an update.** Run `/flightdeck reset`.

## How it works

| File | Holds |
| --- | --- |
| [`hooks/register.tsx`](hooks/register.tsx) | the event hooks, state access, and one function per panel |
| [`hooks/core.ts`](hooks/core.ts) | every reducer, formatter and layout rule as pure functions, so behaviour is testable directly |
| [`hooks/rail.tsx`](hooks/rail.tsx), [`hooks/elapsed.tsx`](hooks/elapsed.tsx) | surface modules: animated connectors and live clocks that redraw only themselves, on the surface's own frame clock |
| [`types/index.d.ts`](types/index.d.ts) | the state contract |
| [`tests/`](tests) | 121 tests: pure behaviour, plus drawings mounted on every surface at 24–120 columns, with every width from 24 to 40 checked for anything that spills past its box |

State lives in `$.state` atoms. Every read is merged over defaults, so a missing or older field never breaks the pane; an update that changes the state's shape may still reset its counters once. New to mods? Start with [Claude Code mods](https://claude.com/blog/claude-code-mods) and [Getting started with Claude Code mods](https://claude.dev/blog/getting-started-with-claude-code-mods/).

## Related projects

Flightdeck works alongside these, and owes ideas to them:

- [claude-hud](https://github.com/jarrodwatts/claude-hud): context, limits, tools and agents in your status line. Use both: that's the status line, this is the pane.
- [zoetrope](https://github.com/furkankly/zoetrope): a Claude Code or Codex session as a live flow graph.
- [ccusage](https://github.com/ccusage/ccusage): cost reports from your session logs.
- [awesome-claude-code-mods](https://github.com/karanb192/awesome-claude-code-mods): the index of Claude Code mods.

## Develop

```sh
claude --plugin-dir .            # load it; edits hot-reload
claude plugin validate .
claude plugin test .
npx -p typescript tsc -p .       # after the first load, which writes .claude-plugin/types/
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
