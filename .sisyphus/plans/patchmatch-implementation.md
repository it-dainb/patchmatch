# PatchMatch Implementation (ARCHITECTURE.md Binding)

## TL;DR

> **Quick Summary**: Implement PatchMatch as a deterministic DAG+FSM orchestrator with bounded agents, MCP tool integration, deterministic recovery, and auditable replay — exactly per `ARCHITECTURE.md` — using TypeScript/Node 20, npm, vitest TDD, Ink TUI, and Unix‑socket JSON‑RPC daemon + CLI.
>
> **Deliverables**:
> - `/src` TypeScript implementation of all 10 subsystems with explicit contracts and Zod schemas
> - Unix‑socket daemon + CLI + Ink TUI (status/logs/recovery) with `--json` output
> - MCP tool integration layer using official TS SDK (pinned latest at implementation)
> - Deterministic recovery engine + replay system with event logs/snapshots in `.patchmatch/`
> - Full TDD test suite (vitest) including all 8 failure class demos
>
> **Estimated Effort**: Large
> **Parallel Execution**: YES – 4 waves
> **Critical Path**: Contracts → DAG/FSM/Orchestrator → Tool/Agent Boundaries → Recovery + Verification → Persistence + Replay → CLI/TUI

---

## Context

### Original Request
Implement PatchMatch strictly according to `ARCHITECTURE.md` (binding). Enforce deterministic DAG/FSM control, bounded agents, deterministic recovery, MCP tool integration, verification gates, observability/persistence, CLI/TUI inspection + recovery. Integrate existing tools (beads, ast‑grep, MCP) and avoid prompt‑driven sequencing or architectural reinterpretation.

### Interview Summary
**Key Decisions**:
- Language/runtime: TypeScript/Node 20 LTS; npm tooling; source in `/src`.
- Tests: TDD with vitest (set up new test infra).
- Packaging: daemon + CLI.
- IPC: Unix socket JSON‑RPC 2.0.
- MCP: official TypeScript MCP SDK (pin latest at implementation).
- Determinism: capture timestamps for replay.
- Persistence: `.patchmatch/`.
- TUI: Ink; CLI supports `--json`.
- Recovery demos: all 8 failure classes.

**Research Findings**:
- No existing PatchMatch implementation; only references under `/references`.
- MCP protocol requirements: JSON‑RPC 2.0, initialize/capabilities, JSON Schema 2020‑12, cancellation, structured tool results.
- Bubbletea/ast‑grep references exist for TUI loop patterns and AST tool integration.

### Metis Review
**Identified Gaps (addressed)**:
- Explicitly lock guardrails (no prompt sequencing, bounded agents, deterministic recovery).
- Contract‑first ordering required.
- Acceptance criteria must be agent‑executable.

### Architecture Decisions (Explicit)
- **Daemon ↔ CLI/TUI**: Internal JSON‑RPC 2.0 over Unix socket with newline‑delimited JSON framing.
- **MCP layering**: Daemon is MCP **client**; tool servers are MCP **servers** (stdio or HTTP transport). MCP protocol is not reused for CLI/daemon IPC.
- **ClaimWork atomicity**: Enforced via SQLite transactional compare‑and‑swap on node state (single writer) + in‑process mutex for scheduling loop.
- **CLI JSON schema**: Define explicit schemas for status/logs/recovery outputs in `/src/contracts/cli/*` and validate before emitting.
- **Ink testing**: Use `ink-testing-library` to assert deterministic rendered output in tests.
- **SQLite driver (Node)**: Use `better-sqlite3` for synchronous, deterministic transactions (ref: `references/mcp-typescript-sdk/examples/shared/src/auth.ts`).
- **MCP SDK package (chosen)**: `@modelcontextprotocol/sdk@1.25.3` (v1.x) with `zod@4.3.6` peer. Pin exact versions in `package.json` and lockfile; record in `.patchmatch/meta/versions.json`.
- **MCP SDK reference (local)**: `references/mcp-sdk-v1-export-map.md` (authoritative v1 entrypoints); v2 repo docs are not used.
- **MCP SDK v1 usage skeleton**:
  ```ts
  import { Client } from '@modelcontextprotocol/sdk/client';
  import { Server } from '@modelcontextprotocol/sdk/server';
  ```
- **MCP v1 usage (minimal)**:
  ```ts
  const client = new Client({ name: 'patchmatch', version: '0.1.0' }, { capabilities: {} });
  await client.connect(transport);
  const tools = await client.listTools();
  const result = await client.callTool({ name: 'tool', arguments: {} });
  ```
- **MCP protocol semantics**: Use `references/analysis/mcp-protocol-tooling.md` (local) for initialize/capabilities/cancellation/JSON‑RPC rules.
- **MCP initialize protocolVersion**: use `"2025-11-25"` in initialize request; reject mismatched response.
- **Zod pin**: `zod@4.3.6` (dist‑tags.latest).
- **better‑sqlite3 pin**: `better-sqlite3@12.6.2` (dist‑tags.latest).
- **Build output**: Use `tsc` to emit `dist/` with `dist/cli.js` and `dist/daemon.js`. Build command: `npm run build`.
- **Module system**: ESM (`"type": "module"`), TS `module` = `NodeNext`, `moduleResolution` = `NodeNext`, emit `.js` extensions.
- **Tool integration path**: Use CLI adapters for ast‑grep and beads (no MCP server required for these tools in v1). MCP used for other tool servers only.
- **CLI JSON validation**: Use Zod `safeParse` on output schemas before printing; on failure, emit CLI error envelope `{ error: { code: -32602, message, data } }`.
- **Verification strict mode**: `.patchmatch/config.json` includes `verification.strict` (default `true`).
- **daemon.logs cursor**: Cursor is `eventId` string; ordering is append‑only by eventId insertion order. Invalid cursor → JSON‑RPC error.
- **Entrypoints**: `src/cli.ts` → `dist/cli.js`; `src/daemon.ts` → `dist/daemon.js`. Package `bin` maps `patchmatch` → `dist/cli.js`.
- **Intent ingestion**: CLI `patchmatch run --intent <path>` calls daemon JSON‑RPC `daemon.submitIntent` to create a run; daemon validates Intent schema, persists DAG version, then starts orchestrator loop.
- **Daemon startup**: `patchmatch daemon start` launches background process and writes socket at `.patchmatch/pm.sock`.
- **Planning integration**: `BuildDAG(intent)` runs in daemon before orchestrator loop; DAG version persisted to `.patchmatch/state.db` and snapshot in `.patchmatch/snapshots/` before execution.
- **Retention config**: `.patchmatch/config.json` with `retentionRuns` default `20` and `logPageSize` default `200` (schema in `/src/contracts/config.schema.ts`).

### Contract Artifacts (Explicit Schemas)
**Storage Layout (`.patchmatch/`)**:
```
.patchmatch/
  config.json                    # retention + daemon config
  state.db                      # SQLite state store
  logs/
    run-<runId>.jsonl           # append-only event log
  snapshots/
    run-<runId>/
      dag-<dagVersion>.json     # full DAG snapshot
      node-<nodeId>-<state>.json
  sync/
    sync_base.jsonl             # last synced base (3-way merge)
    sync_lock                   # merge lock file
  meta/
    versions.json               # tool + dependency versions
```

**Config Schema (/.patchmatch/config.json)**:
```json
{
  "retentionRuns": 20,
  "logPageSize": 200,
  "verification": { "strict": true },
  "sync": { "enabled": true, "basePath": ".patchmatch/sync/sync_base.jsonl" },
  "mcpServers": [
    { "id": "server-id", "transport": "stdio|http", "command": "...", "args": [], "timeoutMs": 60000 }
  ]
}
```
Transport selection: use `transport` per server entry; default to `stdio` if omitted. Discovery is explicit config only (no auto‑scan).

**SQLite schema (minimum tables)**:
- `runs(run_id, started_at, ended_at, status, dag_version)`
- `dag_versions(dag_version, parent_version, created_at, spec_hash)`
- `nodes(node_id, dag_version, state, type, created_at, updated_at)`
- `transitions(id, node_id, from_state, to_state, ts, trigger)`
- `recovery_attempts(id, node_id, error_class, action, attempt, ts)`
- `tool_calls(id, node_id, tool_id, input_hash, output_hash, ts, status)`
- `agent_calls(id, node_id, agent_id, contract_hash, output_hash, ts, status)`
- `contexts(id, session_id, source, priority, ts, payload_hash)`

**SQLite schema (explicit DDL)**:
```sql
CREATE TABLE runs(
  run_id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  status TEXT NOT NULL,
  dag_version TEXT NOT NULL
);
CREATE TABLE dag_versions(
  dag_version TEXT PRIMARY KEY,
  parent_version TEXT,
  created_at TEXT NOT NULL,
  spec_hash TEXT NOT NULL
);
CREATE TABLE nodes(
  node_id TEXT PRIMARY KEY,
  dag_version TEXT NOT NULL,
  state TEXT NOT NULL,
  type TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_nodes_state ON nodes(state);
CREATE TABLE transitions(
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  from_state TEXT,
  to_state TEXT,
  ts TEXT NOT NULL,
  trigger TEXT
);
CREATE TABLE recovery_attempts(
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  error_class TEXT NOT NULL,
  action TEXT NOT NULL,
  attempt INTEGER NOT NULL,
  ts TEXT NOT NULL
);
CREATE TABLE tool_calls(
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  tool_id TEXT NOT NULL,
  input_hash TEXT,
  output_hash TEXT,
  ts TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE agent_calls(
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  contract_hash TEXT,
  output_hash TEXT,
  ts TEXT NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE contexts(
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  source TEXT NOT NULL,
  priority INTEGER NOT NULL,
  ts TEXT NOT NULL,
  payload_hash TEXT
);
```

**Event Log JSONL schema (per line)**:
```json
{
  "eventId": "uuid",
  "ts": "ISO8601",
  "runId": "run-uuid",
  "nodeId": "node-uuid",
  "eventType": "state_transition|tool_call|tool_result|agent_call|agent_result|error|recovery|snapshot",
  "payload": { },
  "capturedInputs": { "clock": "ISO8601", "seed": 0, "toolVersion": "..." },
  "version": "v1"
}
```

**Snapshot schema examples**:
```json
// dag-<dagVersion>.json
{ "dagVersion": "v1", "nodes": [{"nodeId":"...","state":"READY","type":"patch"}], "edges": [{"from":"a","to":"b"}] }
// node-<nodeId>-<state>.json
{ "nodeId": "...", "state": "RUNNING", "contextHash": "...", "updatedAt": "ISO8601" }
```

**Merge strategy mapping (PatchMatch entities)**:
| Entity | Merge strategy |
|--------|----------------|
| runs, dag_versions, nodes (scalar fields) | LWW (by updated_at) |
| transitions, recovery_attempts, tool_calls, agent_calls, event log | Append + dedup by id |
| contexts | Union by source+id |

**Daemon↔CLI JSON‑RPC API (over Unix socket)**:
- `daemon.ping` → `{ ok, daemonVersion }`
- `daemon.status` → `{ runId, dagVersion, nodes: [...], summary }`
- `daemon.logs` → `{ runId, events: [...] }` (paged via `cursor` + `limit`)
- `daemon.recover` (intent) → `{ ok, action, nodeId }`
- `daemon.replay` → `{ ok, runId, deterministic: true|false }`
- `daemon.shutdown` → `{ ok }`
- `daemon.submitIntent` → `{ ok, runId, dagVersion }`
**Errors**: JSON‑RPC error codes with `code`, `message`, `data` fields; map to failure taxonomy when applicable.
**Framing**: Each JSON‑RPC request/response is a single line of JSON (newline-delimited). No batching. Partial frames are buffered until newline.
**Example request**:
```json
{"jsonrpc":"2.0","id":"1","method":"daemon.status","params":{}}
```
**Example response**:
```json
{"jsonrpc":"2.0","id":"1","result":{...}}
```
**Method parameter schemas**:
```ts
daemon.status({ runId? })
daemon.logs({ runId, cursor?, limit? })
daemon.recover({ runId, nodeId?, action, reason? })
daemon.submitIntent({ intent })
```

**Recovery intent schema** (`/src/contracts/recovery.intent.schema.ts`):
```ts
RecoveryIntent = {
  runId: string,
  nodeId?: string,
  action: 'resume'|'retry'|'replan'|'rollback'|'abort',
  reason?: string
}
```

**CLI JSON Output Schemas**:
- `/src/contracts/cli/status.schema.ts`
- `/src/contracts/cli/logs.schema.ts`
- `/src/contracts/cli/recovery.schema.ts`

**CLI JSON schema shapes (explicit)**:
```ts
StatusJSON = {
  version: "v1",
  runId: string,
  dagVersion: string,
  summary: { ready: number; running: number; blocked: number; completed: number; error: number },
  nodes: Array<{ nodeId: string; state: string; type: string; updatedAt: string }>
}
LogsJSON = {
  version: "v1",
  runId: string,
  cursor: string | null,
  events: Array<{ eventId: string; ts: string; type: string; nodeId?: string; payload: object }>
}
RecoveryJSON = {
  version: "v1",
  ok: boolean,
  action: string,
  nodeId?: string,
  error?: { code: number; message: string; data?: object }
}
```

**Core contract schemas (explicit)**:
```ts
DAG = { version: string, nodes: Node[], edges: { from: string, to: string }[] }
Node = { nodeId: string, type: 'patch'|'analysis', state: State, deps: string[], payload: object }
State = 'BLOCKED'|'READY'|'CLAIMED'|'RUNNING'|'PENDING_REVIEW'|'COMPLETED'|'ERROR'
```
**Tool Adapter Contract (normalized output)**:
```ts
ToolRequest = { toolId, args, ctx, timeoutMs, abortSignalId }
ToolResult = {
  toolId,
  ok,
  data, // normalized data
  content, // serialized text
  structuredContent?, // structured output for MCP tools
  stdout,
  stderr,
  durationMs,
  artifacts,
  errorClass?
}
```
Adapters (with concrete invocation refs):
- `ast-grep`: CLI `run`/`scan` with `--json` (refs: `references/analysis/ast-grep-structural-search.md`, `references/ast-grep/README.md`).
- `beads`: CLI `bd info --json`, `bd ready --json` (ref: `references/beads/docs/CLI_REFERENCE.md`).
Prerequisites: ast‑grep and beads CLIs must be installed and discoverable in PATH; missing binary triggers Failure Class 4 (Unsupported Environment).

**ToolResult normalization rules**:
- CLI tools: `data` = parsed JSON output; `content` = JSON.stringify(data); `structuredContent` = undefined.
- MCP tools: `data` = structuredContent; `content` = serialized text block; `structuredContent` = structuredContent.

**Failure Injection Harness (deterministic triggers)**:
- F1 Network/RPC Timeout → mock MCP transport delay > timeout
- F2 Resource Contention → SQLite BUSY via locked transaction
- F3 Schema/Validation → inject invalid tool output (missing field)
- F4 Unsupported Environment → force missing binary or unsupported platform flag
- F5 State Sync Divergence → simulate conflicting JSONL snapshot
- F6 Runaway Loop → repeat identical tool call >3 times
- F7 Permission Blocked → deny permission gate
- F8 Missing Critical Info → remove required file path
Harness location: `/src/testing/failure-harness.ts` with explicit helpers per class.

**CLI JSON error envelope**:
```json
{ "error": { "code": -32602, "message": "Invalid output", "data": { "issues": [] } } }
```

**Failure class ↔ JSON‑RPC error mapping**:
| Failure Class | JSON‑RPC code | data.class |
|---------------|--------------|-----------|
| 1 Network/RPC Timeout | -32001 | "network_timeout" |
| 2 Resource Contention | -32002 | "resource_contention" |
| 3 Schema/Validation | -32602 | "schema_validation" |
| 4 Unsupported Environment | -32004 | "unsupported_env" |
| 5 State Sync Divergence | -32005 | "state_sync" |
| 6 Runaway Loop | -32006 | "runaway_loop" |
| 7 Permission Blocked | -32007 | "permission_blocked" |
| 8 Missing Critical Info | -32008 | "missing_info" |

### Appendix: Dependency Pin Evidence (local snapshot)

**MCP SDK export map (registry snapshot)**:
```
@modelcontextprotocol/sdk@1.25.3 exports:
  ./client → ./dist/esm/client/index.js
  ./server → ./dist/esm/server/index.js
```

**versions.json schema**:
```json
{ "mcpSdk": "1.25.3", "zod": "4.3.6", "betterSqlite3": "12.6.2", "inkTestingLibrary": "4.0.0" }
```

**Pinned versions (registry snapshot at plan time)**:
- @modelcontextprotocol/sdk: 1.25.3
- zod: 4.3.6
- better-sqlite3: 12.6.2
- ink-testing-library: 4.0.0

**External Tool Adapter Test Strategy**:
- If binaries present: run CLI in integration tests.
- If missing: use fixture JSON in `/src/testing/fixtures/` and assert parsing; mark integration tests as skipped with explicit message.

**Fixtures**:
- `/src/testing/fixtures/intent.sample.json` used for `patchmatch run --intent` tests.

**Intent file handling rules**:
- Format: JSON only (UTF‑8).
- Path resolution: relative to repo root (cwd), reject `..` traversal.
- Errors: missing/invalid file → JSON‑RPC error `-32602` with `data.class="missing_info"`.

**Intent Schema (Planning input)**:
```ts
Intent = {
  requestId: string,
  goal: string,
  constraints: string[],
  subsystems: string[],
  acceptance: string[]
}
```
Mapping rules: each subsystem becomes a DAG node; dependencies follow explicit ordering (Orchestrator → Context → Planning → Execution → Tool Integration → Verification → Recovery → Observability → Persistence → CLI/TUI) defined here for determinism. Patch‑producing nodes are those that mutate repo files (`node.type === "patch"`) — i.e., any task that writes to `/src/**`, `/package.json`, or `.patchmatch/**` is tagged `patch`. Read‑only tasks tagged `analysis`.
Patch node classification (deterministic):
- `patch` nodes = { orchestrator, planning, execution, tool_integration, persistence, cli_tui }
- `analysis` nodes = { context, verification, observability, recovery }
Intent parsing rules:
- Unknown subsystem → reject with JSON‑RPC error `-32602`
- Missing subsystems → auto‑insert all mandatory subsystems in canonical order
- Duplicates → de‑duplicate preserving first occurrence
Canonical subsystem node IDs:
- `orchestrator`, `context`, `planning`, `execution`, `tool_integration`, `verification`, `recovery`, `observability`, `persistence`, `cli_tui`
Dependency edges:
- `orchestrator -> context -> planning -> execution -> tool_integration -> verification -> recovery -> observability -> persistence -> cli_tui`

**Verification Gates (PatchMatch)**:
- **Structural**: Zod schema validation of outputs/contracts
- **Business**: Required invariants from ARCHITECTURE.md §2.2 (serial patch production, DAG immutability, tool contract enforcement)
- **Semantic**: Cross‑section conflicts (e.g., tool output schema mismatches, DAG state inconsistencies)
Severity taxonomy:
- Errors: structural violations, invariant breaches, semantic conflicts
- Warnings: informational checks (unused context entries, non-critical latency)
- Strict mode: treat warnings as errors
Business rules implementation stub: `/src/verification/rules.ts` exports named checks:
- `enforceSerialPatchNodes()`
- `enforceDagImmutability()`
- `enforceToolContract()`
Severity taxonomy:
- Errors: structural violations, invariant breaches, semantic conflicts
- Warnings: informational checks (unused context entries, non-critical latency)
- Strict mode: treat warnings as errors

**Tool Adapter Mappings (deterministic)**:
- **ast-grep**: toolId=`ast-grep.run`
  - Command: prefer `sg` if present, else `ast-grep` (deterministic detection order)
  - Args: `run --json --pattern <PATTERN> --lang <LANG> <PATH>`
  - ToolRequest args → CLI flags: `{ pattern, lang, paths[] }`
  - Output: JSON parsed from stdout; errors map to Failure Class 3 (Schema) or 4 (Unsupported env)
- **beads**:
  - toolId=`beads.info` → `bd info --json`
  - toolId=`beads.ready` → `bd ready --json`
  - Output: JSON parsed from stdout; missing binary → Failure Class 4

**Daemon lifecycle semantics**:
- `patchmatch daemon start` spawns background process, writes PID to `.patchmatch/daemon.pid`, and binds `.patchmatch/pm.sock`.
- `patchmatch daemon stop` sends `daemon.shutdown` and removes socket/pid.
- Tests assert socket creation and `daemon.ping` response.
 - Stale socket/PID: if PID not running or socket unresponsive, cleanup and restart.
Implementation algorithm (Node):
- Use `child_process.spawn(process.execPath, ["dist/daemon.js"], { detached: true, stdio: "ignore" })`; `unref()` to background.
- Write PID file; on start, if PID exists and process alive → exit with error; if stale → cleanup and restart.
- On shutdown, send JSON‑RPC `daemon.shutdown` and wait for socket close; then delete PID/socket.

**TUI View Minimal Spec**:
- Status view: render runId, dagVersion, counts (ready/running/blocked/completed/error)
- Logs view: render last N eventIds + type
- Recovery view: render current error + available intents

**Ink usage guidance (minimal)**:
- Use React state + polling from daemon via CLI RPC client
- Render with `<Text>` and `<Box>`; tests assert `lastFrame()` contains fields above

---

## Work Objectives

### Core Objective
Deliver a runnable PatchMatch system whose code structure mirrors `ARCHITECTURE.md`, enforcing deterministic orchestration, bounded agents, deterministic recovery, and auditable replay with CLI/TUI inspection and recovery controls.

### Concrete Deliverables
- `/src` modules for each subsystem: Orchestrator, Context Assembly, Planning, Execution (incl. Agent Boundary), Tool Integration, Verification, Recovery, Observability, Persistence, CLI/TUI.
- Contract schemas (Zod) for DAG/FSM, agent boundary, tool calls/results, event log, recovery actions.
- Daemon (Unix socket JSON‑RPC) + CLI + Ink TUI with JSON output.
- `.patchmatch/` storage layout (SQLite + JSONL + snapshots) aligned with architecture.
- Test suite (vitest) covering DAG/FSM determinism and all 8 recovery classes.

### Definition of Done
- [ ] All subsystem interfaces in `ARCHITECTURE.md` are implemented and mapped to code modules.
- [ ] All verification gates pass (tests, schema validation, structural checks).
- [ ] Recovery demos for all 8 failure classes pass deterministically.
- [ ] Replay reproduces state transitions from logs with captured timestamps.
- [ ] CLI/TUI supports status, logs, recovery, and `--json` outputs.

### Must Have
- Deterministic DAG/FSM control (no prompt sequencing)
- Bounded agent/tool contracts with schema validation
- Deterministic recovery mappings
- Auditable event log + replay

### Must NOT Have (Guardrails)
- No prompt‑driven sequencing
- No agent‑driven recovery decisions
- No tool calls without schema validation
- No DAG mutation during execution (must version on replan)
- No implicit CLI/TUI schema (must be versioned + validated)

---

## Verification Strategy (MANDATORY)

### Test Decision
- **Infrastructure exists**: NO
- **User wants tests**: YES (TDD)
- **Framework**: vitest

### TDD Structure (applies to every TODO)
1. **RED**: Write failing tests first
2. **GREEN**: Implement minimum code to pass
3. **REFACTOR**: Maintain green while improving

### Test Setup Task (mandatory)
- Install vitest + tsconfig + test scripts + eslint
- Verify `npm test` passes on a sample test

### Automated Verification Only
All acceptance criteria must be executable via CLI or test commands. No manual checks.

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately):
├── Task 1: Project scaffolding + contracts
└── Task 2: Core DAG/FSM engine

Wave 2 (After Wave 1):
├── Task 2b: Planning subsystem
├── Task 3: Orchestrator + scheduling
└── Task 4: Context assembly

Wave 3 (After Wave 2):
├── Task 5: Agent boundary layer
├── Task 6: Tool integration (MCP + adapters)
└── Task 7: Recovery engine

Wave 4 (After Wave 3):
├── Task 8: Verification gates
├── Task 9: Observability + Persistence + Replay
├── Task 10: Daemon + CLI + Ink TUI
└── Task 11: Failure class demos + end‑to‑end tests
```

### Dependency Matrix

| Task | Depends On | Blocks | Can Parallelize With |
|------|------------|--------|----------------------|
| 1 | None | 2–11 | 2 |
| 2 | 1 | 2b–11 | 4 |
| 2b | 2 | 3–11 | 4 |
| 3 | 2b | 6–11 | 4,5 |
| 4 | 2b | 5–11 | 3 |
| 5 | 4 | 6–11 | 3 |
| 6 | 3,5 | 8–11 | 7,9 |
| 7 | 3 | 11 | 6,8,9 |
| 8 | 3,6 | 11 | 7,9 |
| 9 | 3 | 11 | 6,7,8 |
| 10 | 3,9 | 11 | 6,7,8 |
| 11 | 6–10 | None | None |

---

## TODOs

> Implementation + Test = ONE Task. Every task includes references and agent profile.

### 1) Project scaffolding + core contracts

**What to do**:
- Initialize `/src` TS project (npm, tsconfig, build scripts via `tsc`, vitest)
- Define core contracts (Zod schemas): DAG, Node, FSM states, Agent contract, Tool contract, Event log, Recovery mapping
- Create folder layout for subsystems:
  - `/src/orchestrator/`
  - `/src/context/`
  - `/src/planning/`
  - `/src/execution/`
  - `/src/verification/`
  - `/src/recovery/`
  - `/src/observability/`
  - `/src/persistence/`
  - `/src/cli/` (commands) + `/src/cli.ts` entrypoint
  - `/src/tui/` (Ink components) + `/src/tui/index.ts`
  - `/src/contracts/cli/status.schema.ts` exports `StatusSchema`
  - `/src/contracts/cli/logs.schema.ts` exports `LogsSchema`
  - `/src/contracts/cli/recovery.schema.ts` exports `RecoverySchema`

**Must NOT do**:
- No subsystem logic yet (contracts only)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
  - Reason: foundational architecture + type/schema work
- **Skills**: `Python Pro` (omit), `coding-patterns`
  - `coding-patterns`: enforce clean contract-first structure

**Parallelization**:
- **Can Run In Parallel**: YES (with Task 2 after scaffolding)
- **Parallel Group**: Wave 1
- **Blocks**: Tasks 2–11
- **Blocked By**: None

**References**:
- `ARCHITECTURE.md` (Sections 3–7, 8, 10–11): canonical contracts and invariants
- `references/analysis/mcp-protocol-tooling.md`: MCP schema/validation requirements

**Acceptance Criteria**:
- [ ] `package.json` with `build`, `test`, `lint` scripts
- [ ] `npm test` runs vitest (sample test passes)
- [ ] Zod schemas for DAG, FSM, Agent contract, Tool contract, Event log exist in `/src/contracts`
 - [ ] `package.json` pins `@modelcontextprotocol/sdk@1.25.3`, `zod@4.3.6`, `better-sqlite3@12.6.2`, `ink-testing-library@4.0.0`

---

### 2) DAG + FSM engine (deterministic)

**What to do**:
- Implement deterministic DAG model with topological sort (Kahn + sorted roots)
- Enforce DAG immutability + versioning
- Implement FSM states + allowed transitions per spec
- Provide validation (cycle detection, missing deps)
- Provide validation (cycle detection, missing deps)
- Cycle detection: if visitedCount < nodeCount after Kahn loop → error

**Must NOT do**:
- No orchestration or agent dispatch yet

**References**:
- `ARCHITECTURE.md` §3.1–3.3 (DAG + FSM)
- `references/OpenSpec/src/core/artifact-graph/graph.ts` (topological ordering)

**Acceptance Criteria (TDD)**:
- [ ] Tests: DAG order deterministic across runs
- [ ] Tests: cycle detection fails deterministically
- [ ] Tests: invalid FSM transitions rejected
- [ ] `npm test` passes
 - [ ] Tests: missing dependency IDs throw error `MISSING_DEP`

---

### 2b) Planning subsystem (BuildDAG/ValidateDAG/DecomposeTask/ExtendDAG)

**What to do**:
- Implement Planning interfaces per `ARCHITECTURE.md` §4.4
- Translate user intent → DAG nodes + dependencies
- Validate DAG (cycles, missing deps) and persist DAG version prior to execution
- Use `Intent` schema (Contract Artifacts) for mapping rules

**References**:
- `ARCHITECTURE.md` §4.4 (Planning interfaces)
- `ARCHITECTURE.md` §3.1 (DAG properties + versioning)

**Acceptance Criteria**:
- [ ] Tests: BuildDAG produces deterministic node ordering
- [ ] Tests: ValidateDAG fails on cycles
- [ ] Tests: ExtendDAG creates new version with parent link
 - [ ] Tests: patch nodes tagged `type=patch`

### 3) Orchestrator + scheduler

**What to do**:
- Implement orchestrator interfaces: `ClaimWork`, `TransitionState`, `Replan`, `GetDAGStatus`
- Enforce serial patch‑producing node execution
- Integrate FSM transitions with guards
- Implement atomic ClaimWork via SQLite transaction (CAS on READY→CLAIMED)

**ClaimWork CAS SQL (explicit)**:
```
BEGIN IMMEDIATE;
UPDATE nodes
SET state='CLAIMED', updated_at=:ts
WHERE node_id=:id AND state='READY';
SELECT changes();
COMMIT;
```
Acceptance: changes()==1 is winner; 0 means already claimed.

**References**:
- `ARCHITECTURE.md` §4.2, §3.3 (orchestrator interfaces + FSM transitions)
- `ARCHITECTURE.md` §2.2 (serial patch production invariant)
- `references/mcp-typescript-sdk/examples/shared/src/auth.ts` (better-sqlite3 usage)

**Acceptance Criteria**:
- [ ] Tests: ClaimWork is atomic; only one patch node RUNNING at a time
- [ ] Tests: TransitionState respects FSM table
- [ ] Tests: Replan creates new DAG version (immutability)
 - [ ] Tests: parallel ClaimWork calls on same READY node produce single winner
 - [ ] Tests: non‑patch nodes may run in parallel; patch nodes serialize

---

### 4) Context Assembly subsystem

**What to do**:
- Implement context registry (priority + timestamp ordering)
- Enforce token caps and truncation logic
- Support push baseline + pull on demand

**References**:
- `ARCHITECTURE.md` §4.3, §6
- `references/analysis/ohmyopencode-context-recovery.md`

**Acceptance Criteria**:
- [ ] Tests: priority ordering stable and deterministic
- [ ] Tests: overflow triggers truncation and records event

---

### 5) Agent boundary + invocation layer

**What to do**:
- Implement agent contract validation (authority scope, context isolation)
- Add timeout + AbortSignal support
- Prevent direct tool calls (agents go through Execution layer)

**References**:
- `ARCHITECTURE.md` §5
- `references/analysis/superpowers-sdd-review-loops.md`

**Acceptance Criteria**:
- [ ] Tests: invalid agent contract rejected
- [ ] Tests: timeout transitions node to ERROR

---

### 5b) Execution subsystem (DispatchAgent/ExecuteTool/CollectResult/AbortExecution)

**What to do**:
- Implement Execution interfaces per `ARCHITECTURE.md` §4.5
- Bind agent contracts to dispatch; collect results; enforce AbortSignal
- Execute tools through Tool Integration layer only

**References**:
- `ARCHITECTURE.md` §4.5 (Execution interfaces)
- `references/analysis/opencode-session-runtime.md` (tool execution flow + AbortSignal)

**Acceptance Criteria**:
- [ ] Tests: DispatchAgent uses bounded context only
- [ ] Tests: AbortExecution cancels running tool via AbortSignal

### 6) Tool integration (MCP + adapters)

**What to do**:
- Integrate MCP TS SDK (pinned latest)
- Implement capability negotiation + schema validation
- Create adapters for ast‑grep + beads (via MCP or CLI) and normalize tool results
- Define MCP transport(s): stdio for local tool servers; optional HTTP if configured
- Load MCP server definitions from `.patchmatch/config.json` (Contract Artifacts)
 - Use CLI adapters for ast‑grep/beads (no MCP servers required for those tools)

**References**:
- MCP spec (official) + `references/analysis/mcp-protocol-tooling.md`
- `ARCHITECTURE.md` §7
- `references/analysis/ast-grep-structural-search.md` (run/scan flows, --json)
- `references/ast-grep/README.md` (CLI usage)
- `references/beads/docs/CLI_REFERENCE.md` (beads CLI JSON usage)

**Acceptance Criteria**:
- [ ] Tests: MCP initialize handshake enforced
- [ ] Tests: MCP SDK packages pinned to v1.x per README
- [ ] Tests: tool result normalized into structuredContent + serialized text
- [ ] Tests: invalid schema input rejected
 - [ ] Tests: cancellation propagates to MCP tool via AbortSignal
 - [ ] Tests: ast-grep adapter returns ToolResult with JSON output parsed
- [ ] Tests: beads adapter returns ToolResult with CLI `--json` output
- [ ] Tests: MCP initialize request/response follows negotiated capabilities

---

### 7) Recovery engine (deterministic)

**What to do**:
- Implement classification into 8 failure classes
- Implement deterministic recovery mapping (retry/backoff/replan/escalate/abort)
- Record attempts and escalation paths

**References**:
- `ARCHITECTURE.md` §8
- `references/analysis/failure-taxonomy.md`

**Acceptance Criteria**:
- [ ] Tests: each failure class maps to correct action
- [ ] Tests: retry/backoff bounded per spec

---

### 8) Verification subsystem

**What to do**:
- Implement gates: structural (Zod), business rules, semantic checks
- Ensure gating before irreversible transitions
- Business rules source: ARCHITECTURE.md §2.2 invariants

**References**:
- `ARCHITECTURE.md` §4.6
- `references/analysis/openspec-verify-validation.md`

**Acceptance Criteria**:
- [ ] Tests: failing gate transitions node → ERROR
- [ ] Tests: strict mode treats warnings as errors
- [ ] Tests: business gate fails if patch node parallelism detected

---

### 9) Observability + Persistence + Replay

**What to do**:
- Implement event log + snapshot schema in `.patchmatch/`
- Capture timestamps deterministically (injectable clock + recorded values)
- SQLite + JSONL storage model, sync hooks
- Replay engine that replays logs to reconstruct state
- Define log retention/rotation (default: keep last N runs; configurable)
- Record dependency versions in `.patchmatch/meta/versions.json`
- Implement config loader reading `.patchmatch/config.json` (retentionRuns, logPageSize)
- Create DB initialization/migration routine on daemon startup (create tables if missing)
- Persistence sync flow: write‑through to SQLite; append JSONL event log on every transition.
- Replay algorithm: rehydrate state from snapshots + event log only (no tool re‑execution). Divergence detected via state hash comparison between replayed state and logged hashes.
- Snapshots captured at: DAG version creation; each state transition (before/after); tool invocation input/output; verification gate passage; error occurrence; recovery action (per ARCHITECTURE.md §11.3).
- Merge/sync: single‑node mode uses JSONL as source of truth; if sync enabled, use 3‑way merge for JSONL (per `references/analysis/beads-conflict-repair.md` §4). Apply LWW for scalars, union for sets, append for comments.

**References**:
- `ARCHITECTURE.md` §4.8–4.9, §11
- `references/analysis/beads-data-sync.md`

**Acceptance Criteria**:
- [ ] Tests: state transitions logged to JSONL
- [ ] Tests: replay produces identical state history
- [ ] Tests: timestamps captured and replayed
 - [ ] Tests: rotation retains configured number of runs
- [ ] Tests: versions.json contains MCP SDK + zod + sqlite driver versions
- [ ] Tests: retention uses default 20 when config absent
- [ ] Tests: daemon startup creates required tables in `.patchmatch/state.db`

---

### 10) Daemon + CLI + Ink TUI

**What to do**:
- Implement Unix‑socket JSON‑RPC daemon
- CLI commands: status, logs, recovery intents
- CLI command: `run --intent <path>` (submits intent via `daemon.submitIntent`)
- Ink TUI: status/logs/recovery views (inspection + recovery only)
- `--json` output for CLI
- Define JSON schemas for CLI outputs and validate before print
- Provide recovery intent schema: resume/retry/replan/rollback/abort
- Implement log pagination with eventId cursor

**References**:
- `ARCHITECTURE.md` §4.10
- Ink testing utilities: https://github.com/vadimdemedes/ink-testing-library (pin `ink-testing-library@4.0.0`)
  - Minimal usage:
    ```ts
    import {render} from 'ink-testing-library';
    const {lastFrame} = render(<App/>);
    expect(lastFrame()).toContain('status');
    ```

**Acceptance Criteria**:
- [ ] `node dist/cli.js status --json` returns JSON schema
- [ ] TUI view tests render deterministic output via Ink testing tools
- [ ] `node dist/cli.js logs --json` validates against `/src/contracts/cli/logs.schema.ts`
- [ ] `node dist/cli.js recovery --json` validates against `/src/contracts/cli/recovery.schema.ts`
- [ ] Invalid CLI schema emits JSON‑RPC error `-32602`
- [ ] `daemon.logs` respects cursor ordering (eventId)
 - [ ] `node dist/cli.js run --intent src/testing/fixtures/intent.sample.json` triggers daemon.submitIntent and run creation

---

### 11) Failure demos + end‑to‑end tests (all 8 classes)

**What to do**:
- Add deterministic failure injection harness
- Write tests for all 8 failure classes:
  1. Network/RPC Timeout
  2. Resource Contention
  3. Schema/Validation
  4. Unsupported Environment
  5. State Sync Divergence
  6. Runaway Loop
  7. Permission Blocked
  8. Missing Critical Info
- Ensure recovery action + state transitions logged

**Acceptance Criteria**:
- [ ] `npm test` passes all failure class demos
- [ ] Replay log verifies determinism for demo runs

---

## Commit Strategy

| After Task | Message | Files | Verification |
|------------|---------|-------|--------------|
| 1 | `chore(setup): scaffold patchmatch core` | `/src/**`, `package.json` | `npm test` |
| 2–4 | `feat(core): dag fsm context` | `/src/core/**` | `npm test` |
| 5–7 | `feat(runtime): orchestrator agent tools recovery` | `/src/**` | `npm test` |
| 8–11 | `feat(cli): verification persistence replay tui` | `/src/**` | `npm test` |

---

## Success Criteria

### Verification Commands
```bash
npm test  # Expected: all tests pass
```

### Final Checklist
- [ ] All subsystems implemented with explicit interfaces
- [ ] Deterministic replay verified
- [ ] Recovery demos for all 8 failure classes pass
- [ ] CLI/TUI inspection + recovery features working with `--json`

---

## Plan Notes (Guardrails Applied)
- No prompt‑driven sequencing; orchestration strictly by DAG/FSM.
- Agents bounded by contract; tool calls only via orchestrator.
- Deterministic recovery; no model judgment.
- Event log + snapshots as source of replay truth.
- JSON‑RPC 2.0 over Unix socket for daemon control.
