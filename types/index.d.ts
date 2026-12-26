export type Moment = 'before a plan' | 'error repeats' | 'before done'

export type Bucket = 'file' | 'shell' | 'other'

/** rule: settings allowed it. ask: put to the decider, outcome pending. cleared: asked, then ran. deny: refused. */
export type Verdict = 'rule' | 'ask' | 'cleared' | 'deny'

export type Main = {
  model: string
  effort: string
  /** `effort` is only the settings' value: no request or /effort has shown the session's own yet. */
  isEffortSeed?: boolean
  mode: string
  steps: number
  isRunning: boolean
  /** The main loop's last answered request: time to its first piece of response. Null until one is
   *  measured, absent in older state; a `tokPerS` kept by 0.5.0 and earlier is ignored. */
  speed?: { ttftMs: number } | null
}

export type Usage = {
  pct: number | null
  tokens: number | null
  /** `tokens` is the local estimate read when a resumed session started, not a response's count; absent in older state. */
  isFillEstimate?: boolean
  window: number
  /** The compaction window (`autoCompactWindow`, or the host's own) the host measures context against, when auto-compaction
   *  is on and the window is smaller than the model's; null when none is set or none could be read. */
  compactWindow: number | null
  /** The model window `compactWindow` was read for, so a model switch reads it again; 0 = not read yet. */
  compactFor: number
  /** Reads for this model window that came back with no breakdown or failed; it stops asking at 3. */
  compactMisses: number
  costUsd: number | null
  /** `resetsAt`: when the window resets, in ms since the epoch; null when the API gave no time,
   *  absent in state saved before it was kept. */
  limits: { kind: string; pct: number; resetsAt?: number | null }[]
  compactions: number
  lastCompactAt: number | null
  /** `compactions` counts main-loop requests that found the context emptied (afterFillRead), not
   *  session.compact calls, which Claude Code's built-in guard keeps from user plugins. */
  isCompactEstimate: boolean
  /** session.compact has reached Flightdeck: from then on the count is that hook's alone. */
  isCompactHooked: boolean
  /** A main-loop response has come back since the context last started over (a new session, a /clear,
   *  a compaction), so `$.session.usage()` reports a fill until the next compaction. */
  hasFill: boolean
  /** When the main loop last sent a request that was answered: its prompt cache lives `cacheTtl` ms from then.
   *  Null (or absent in older state) = unknown: no label. */
  cacheAt?: number | null
  /** The prompt cache's lifetime in ms, from the kind of cache the responses wrote (5 minutes or 1 hour). */
  cacheTtl?: number | null
  /** The label the pane drew last, so the timer writes (and redraws) only when it changes. */
  cacheText?: string
}

/** The main loop's live values as another local program reads them: `<config dir>/state/flightdeck/<session id>.json`. */
export type LiveState = {
  v: 1
  session_id: string
  /** When it was written; rewritten at least every 30 s while the session lives, so an old one means a dead session. */
  at: number
  model: string
  effort: string
  /** The context as a response counted it; null when unknown or only estimated. After a compaction it can be the
   *  old count until the next response: `cache_at` is then older than the compaction, or null. */
  tokens: number | null
  window: number
  /** Start of the last answered main-loop request (ms), and the prompt cache's lifetime in SECONDS. */
  cache_at: number | null
  cache_ttl: number | null
  running: boolean
}

export type Consult = { id: string; at: number; endAt: number | null; moment: Moment; via: string }

export type Architect = { consults: Consult[]; ids: string[]; seen: string[]; lastAdvice: string }

export type Check = {
  id: string
  tool: string
  bucket: Bucket
  verdict: Verdict
  inSubagent: boolean
  detail: string
  at: number
}

export type Tally = { rule: number; ask: number; cleared: number; deny: number }

export type Gate = { recent: Check[]; totals: Record<Bucket, Tally> }

export type ToolNote = { tool: string; text: string; isError: boolean }

/** One step line of a Claude subagent's checkpoint: `step 3 wire probe (exit 0)`. */
export type CheckpointStep = { text: string; ok: boolean }

/** The tail of a Claude subagent's checkpoint file, read only (rule 8). */
export type CheckpointTail = {
  /** The last step line, marked `✔` / `✗`. */
  last: string
  /** Its `next:` command. */
  next: string
  /** Its `open:` bullets, at most 4. */
  open: string[]
  /** Its `status:` value. */
  status: string
  /** Its `tests:` value. */
  tests: string
  /** Step lines in the tail, oldest first, for a sub-main's expanded rows. */
  steps: CheckpointStep[]
}

export type AgentCard = {
  id: string
  type: string
  model: string
  description: string
  status: string
  spawnedAt: number
  endedAt: number | null
  /** The agent that spawned this one (`agent.spawn` `parentAgentId`); '' when main did. */
  parentId: string
  /** The mesh task a sub-main's brief names (`task: t4`); '' when the brief has none. */
  task: string
  /** The agent's context now: input + cache read + cache write of its latest step. */
  ctx: number
  /** Output tokens summed over its steps. */
  out: number
  steps: number
  lastStop: string | null
  tools: ToolNote[]
  answer: string
  /** The model doing the agent's work for it, as a job runner names it (`agy:gemini-helium-high`); '' when it does the work itself. */
  worker: string
  /** The job directory whose `trying` / `state.json` names that model while the job runs; '' when none was seen. */
  jobdir: string
  /** What that model's job cost in USD (0 = free or a subscription quota); null until the job's report says. */
  workerCost: number | null
  /** The agent's checkpoint file (rule 8): a `report:` / `handoff:` path from its brief, or `.handoffs/<name>.md` for a builder. */
  checkpoint: string
  /** The checkpoint's tail, as the last probe read it; null until one reads. */
  check: CheckpointTail | null
  /** When an event last touched the card, in ms since the epoch: a running card with none for 10
   *  minutes draws `⊘ stale`. 0 in state saved before it was kept. */
  lastAt?: number
}

/** A model loop whose id matches no card: a workflow agent, a compaction or a memory fork. */
export type Loop = { id: string; steps: number; firstAt: number; lastAt: number; isDone: boolean }

export type LogLine = {
  at: number
  who: string
  text: string
  agentId: string | null
  kind: 'info' | 'error' | 'consult' | 'done'
}

export type Turn = {
  edits: number
  errorStreak: number
  errors: number
  isReviewing: boolean
  startedAt: number
  costAtStart: number | null
}

export type Receipt = {
  durationMs: number
  agents: number
  /** Farmer jobs started inside the turn window. */
  jobs: number
  /** External consult panel runs started inside the turn window. */
  panels: number
  edits: number
  errors: number
  costDelta: number | null
  reason: string
  /** When the turn started: the cards spawned since then add their workers' cost to the receipt. */
  since: number
}

export type Layout = 'auto' | 'compact' | 'wide' | 'mini'

export type View = {
  expanded: string | null
  gateOpen: Bucket | null
  layout: Layout | null
  /** The messages panel is folded to its header row; absent = open. */
  messagesFolded?: boolean
  /** The messages panel lists every message, not only the sitreps; absent = sitreps. */
  messagesAll?: boolean
  /** Which page of the messages panel shows, 0 (or absent) = the newest. */
  messagesPage?: number
}

/** One text the main loop wrote: a row of the messages panel. */
export type Said = {
  /** The transcript row's uuid, which is also the `requestId` `$.ui.scroll` takes. */
  id: string
  /** When it was written, ms; 0 = unknown. */
  at: number
  /** Its first line, without markdown marks. */
  text: string
  /** It ended a turn and is long enough to be a report. */
  isSitrep?: boolean
}

export type Roster = { architectTypes: string[] }

export type GemLimit = {
  label: string
  pct: number
  resetsAt: number | null
}

export type Feed = {
  task: string
  cwd: string
  branch: string
  dsCny: number | null
  gem: GemLimit[]
  at: number
}

export type ConsultEngineState = 'queued' | 'running' | 'ok' | 'failed' | 'skipped'

export type ConsultEngine = {
  name: string
  state: ConsultEngineState
  startedAt: number | null
  endedAt: number | null
  reason: string | null
  note: string | null
  /** The model the engine runs, drawn in one dim row under its label; absent = no model row. */
  model?: string
}

export type ConsultRun = {
  v: number
  id: string
  pid: number
  kind: string
  startedAt: number
  endedAt: number | null
  question: string
  round: number
  rounds: number
  engines: ConsultEngine[]
  summary: string | null
  stale?: boolean
}

export type ConsultLock = {
  until: string
  untilMs: number | null
  reason: string
  at: string
}

export type ConsultState = {
  run: ConsultRun | null
  locks: Record<string, ConsultLock>
}

/** A job runner's token counts, from the handoff's `ds:` line. */
export type JobTokens = { in: number; cache: number; out: number; think: number }

/** One row of a job directory's `state.json`, with what the probe read beside it. */
export type Job = {
  jobid: string
  /** The `--job` name the runner was given. */
  job: string
  /** `running` `parked` `need_tool` `done` `partial` `failed` `refused` `dry`, as the runner wrote it. */
  status: string
  /** Epoch seconds the job started. */
  ts: number
  pid: number | null
  backend: string
  tier: string
  profile: string
  phase: string
  rc: number | null
  /** The job directory. */
  dir: string
  /** The work tree the job runs in. */
  tree: string
  /** A live status (running, parked, need_tool) whose pid is gone. */
  stale: boolean
  /** The mtime of `state.json` in ms: an ended job's end. */
  endedAt: number | null
  /** The backend now being tried (the `trying` file). */
  trying: string
  /** copy / toolbox / model / apply / check / handoff, from `job.log` and `state.json`. */
  stage: string
  /** Backends tried so far: a switch draws `model ×2`. */
  attempts: number
  /** Live: the latest tool call. */
  now: string
  /** Live: edited files, steps and commands. */
  work: string
  /** Live: the latest model text, first line. */
  think: string
  /** Ended: the handoff's `backend:`. */
  handoffBackend: string
  /** Ended: tokens from the handoff's `ds:` line. */
  tokens: JobTokens | null
  /** Ended: cost in USD from the handoff's `ds:` line (0 = free). */
  cost: number | null
  /** Ended: wall seconds from `ds:`. */
  wall: number | null
  filesChanged: number
  notVerified: string
  /** The agy conversation db the live rows came from, '' when none. */
  db: string
}

export type IssuedKind = 'job' | 'agy' | 'consult'

/** A Bash call that started a job runner or a consult, and what it was bound to. */
export type Issued = {
  callId: string
  /** The agent whose Bash call it was; '' when main's. */
  agentId: string
  kind: IssuedKind
  /** `--job` (job and agy). */
  name: string
  /** `--repo` (agy). */
  repo: string
  /** `--model` (agy). */
  model: string
  /** `--effort` (agy). */
  effort: string
  /** `--handoff` path (agy). */
  handoff: string
  /** When the call started, ms. */
  at: number
  /** The mesh task it serves: a sub-main's `task:` line, or main's `doing` item at issue time. */
  task: string
  /** The job id the result's `jobid:` line named. */
  jobid: string
  /** The consult run a run file started after the call was bound to. */
  runId: string
  /** When the call returned, ms; null while it runs. */
  endedAt: number | null
  /** The call failed, when the engine says. */
  ok: boolean | null
  /** The worker the result or handoff named (`backend:`). */
  worker: string
  /** Live agy rows. */
  now: string
  work: string
  /** A `~/.claude/state/agy-verify-pending/<job>.json` file exists. */
  verifyPending: boolean
}

/** A mesh task item, as the work panel's strip and issue-time attribution read it. */
export type MeshTask = { id: string; status: string; subject?: string }

declare module 'claude-code' {
  interface PluginState {
    'flightdeck': {
      meta: { schemaVersion: number }
      main: Main
      usage: Usage
      architect: Architect
      consult: ConsultState | null
      gate: Gate
      agents: AgentCard[]
      jobs: Job[]
      issued: Issued[]
      mesh: MeshTask[]
      loops: Loop[]
      log: LogLine[]
      said: Said[]
      turn: Turn
      receipt: Receipt | null
      view: View
      roster: Roster
      feed: Feed | null
    }
  }
}
