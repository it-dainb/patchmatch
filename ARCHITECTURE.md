# PatchMatch Architecture Specification

**Version:** 1.0  
**Status:** Binding  
**Last Updated:** 2026-01-30

> **Abstract:** This document defines PatchMatch's deterministic workflow-as-code architecture with bounded LLM agents. It specifies the DAG-first control model with per-node FSM semantics, orchestrator–agent contracts, failure taxonomy recovery mappings, and replayability guarantees that make incorrect agent behavior structurally impossible.

---

## 1. Purpose & Phase Context

### 1.1 System Identity

PatchMatch is an intelligent, multi-agent AI coding system designed to plan, modify, and validate software changes using structured orchestration and real developer tooling. (source: `DESIGN_RESEARCH.md:1-6`)

### 1.2 Phase Context

This architecture specification formalizes the outcomes of Phase 1 Design Research into a binding implementation contract. The specification:

- Collapses Phase 1 alternatives into one deterministic workflow-as-code architecture
- Enforces bounded agents with explicit context and authority contracts
- Encodes executable recovery policy for all failure classes
- Guarantees auditable replayability through captured nondeterministic inputs

### 1.3 Scope

This document is the authoritative source for:
- Control flow semantics (DAG + per-node FSM)
- Subsystem responsibilities and interfaces
- Orchestrator–agent boundary contracts
- Failure taxonomy and deterministic recovery mappings
- Verification gates and observability requirements

---

## 2. Global Principles & Non-Negotiable Invariants

### 2.1 Core Principles

| Principle | Definition | Enforcement |
|-----------|------------|-------------|
| **Workflow-as-Code** | All control flow explicitly encoded as DAG/FSM artifacts, never implicit prompt sequencing | DAG immutability during execution; replan produces new DAG version (source: `DESIGN_RESEARCH.md:38-39`) |
| **Bounded Agents** | Agents operate within strict context and authority boundaries defined by orchestrator | Controller-curated context per task; no agent access beyond declared inputs (source: `DESIGN_RESEARCH.md:40`) |
| **Deterministic Recovery** | All failure handling maps to explicit policies; no recovery by model judgment | 8 failure classes with deterministic action mappings (source: `references/analysis/failure-taxonomy.md:33-117`) |
| **Auditable Replayability** | All executions reproducible given captured inputs and tool versions | Nondeterministic inputs (timestamps, external fetches) captured; tool versions pinned |

### 2.2 Non-Negotiable Invariants

1. **Serial Patch Production**: Only one patch-producing agent executes at a time. Parallelism permitted only for read-only analysis and verification. (source: `DESIGN_RESEARCH.md:88`)

2. **DAG Immutability**: The execution DAG is immutable during execution. Replan operations produce a new DAG version with explicit lineage. (source: `references/analysis/openspec-opsx-artifact-flow.md:45-76`)

3. **Defensive Validation**: All transitions to irreversible states require defensive validation gates. Optimistic execution permitted only within reversible states. (source: `references/analysis/openspec-verify-validation.md:45-92`)

4. **Explicit Tool Contracts**: No tool invocation without schema validation and contract enforcement. (source: `references/analysis/mcp-protocol-tooling.md:10-40`)

5. **No Prompt-Driven Sequencing**: Orchestration decisions made by DAG topology, not by LLM prompt interpretation. (source: `DESIGN_RESEARCH.md:14-20`)

---

## 3. Control Model

### 3.1 DAG-First Global Workflow

PatchMatch uses a **Directed Acyclic Graph (DAG)** as the primary control structure for workflow orchestration. Each node represents an artifact or task; edges represent dependencies (enablers, not gates).

**DAG Properties:**
- **Topological ordering**: Kahn's algorithm with sorted roots ensures deterministic build order (source: `references/OpenSpec/src/core/artifact-graph/graph.ts:72-113`)
- **Dependency satisfaction**: Node becomes READY when all incoming edges satisfied (source: `references/OpenSpec/src/core/artifact-graph/graph.ts:118-134`)
- **Completion detection**: Filesystem existence checks for artifact completion (source: `references/OpenSpec/src/core/artifact-graph/state.ts:16-31`)

**DAG Versioning:**
- DAG is immutable during execution
- Replan creates new DAG version with explicit parent reference
- Version history enables rollback to prior workflow states

### 3.2 Per-Node FSM Semantics

Each DAG node is governed by a strict Finite State Machine (FSM) for tool lifecycle and agent interaction.

#### FSM State Table

| FSM State | Entry Conditions | Allowed Transitions | Exit Conditions | Irreversible? | Verification Gate |
|-----------|------------------|---------------------|-----------------|---------------|-------------------|
| BLOCKED | Node created; dependencies not satisfied | → READY | All dependencies DONE | No | None |
| READY | All dependencies satisfied | → CLAIMED, → BLOCKED (on dependency failure) | Executor claims atomically | No | Dependency check |
| CLAIMED | Executor acquired lock | → RUNNING, → READY (on release) | Agent assigned | No | Lock validation |
| RUNNING | Agent executing | → COMPLETED, → ERROR, → PENDING_REVIEW | Agent reports completion/error | No | Timeout guard |
| PENDING_REVIEW | Execution complete; requires verification | → COMPLETED, → ERROR | Verification gate passes/fails | No | Verification gate |
| COMPLETED | All verification passed | → (terminal) | N/A | **Yes** | Archive validation |
| ERROR | Unrecoverable failure | → BLOCKED (on replan), → (terminal) | Recovery policy applied | Depends on error class | Error classification |

(source: `references/vc/internal/labels/state_machine.go:20-49`, `references/analysis/opencode-session-runtime.md:102-106`)

#### State Transition Rules

1. **BLOCKED → READY**: Automatic when all blocking dependencies reach COMPLETED
2. **READY → CLAIMED**: Atomic claim via executor (prevents race conditions)
3. **CLAIMED → RUNNING**: Orchestrator assigns agent with curated context
4. **RUNNING → PENDING_REVIEW**: Agent signals completion
5. **PENDING_REVIEW → COMPLETED**: Verification gates pass
6. **PENDING_REVIEW → ERROR**: Verification gates fail
7. **ERROR → BLOCKED**: Replan creates new DAG version

### 3.3 Execution Semantics

**Sequential Processing Guarantee:**
- Only one node transitions to RUNNING at a time for patch-producing operations
- Read-only operations (analysis, verification) may execute in parallel
- Execution order follows topological sort with sorted roots for determinism

**Timeout and Cancellation:**
- All RUNNING states have configurable timeout bounds
- Timeout triggers automatic ERROR transition
- Cancellation propagates via AbortSignal to agent and tools

---

## 4. Subsystems

### 4.1 Subsystem Inventory

PatchMatch comprises 10 binding subsystems, each with explicit responsibilities and interfaces.

| Subsystem | Responsibility | Key Interface |
|-----------|----------------|---------------|
| **Orchestrator** | DAG lifecycle, node scheduling, executor coordination | `ClaimWork()`, `TransitionState()`, `Replan()` |
| **Context Assembly** | Context collection, prioritization, injection | `Register()`, `GetPending()`, `Inject()` |
| **Planning** | DAG construction, dependency analysis, task decomposition | `BuildDAG()`, `ValidateDAG()`, `DecomposeTask()` |
| **Execution** | Agent dispatch, tool coordination, result collection | `DispatchAgent()`, `ExecuteTool()`, `CollectResult()` |
| **Verification** | Quality gates, validation, compliance checking | `RunGates()`, `ValidateOutput()`, `CheckCompliance()` |
| **Recovery** | Failure classification, recovery policy execution, replan triggering | `ClassifyError()`, `ExecuteRecovery()`, `TriggerReplan()` |
| **Observability** | Event logging, state snapshots, metrics collection | `LogEvent()`, `Snapshot()`, `EmitMetric()` |
| **Persistence** | State storage, sync, conflict resolution | `Save()`, `Load()`, `Sync()`, `Merge()` |
| **CLI/TUI** | User inspection, recovery actuation, status display | `DisplayStatus()`, `ActuateRecovery()`, `ShowLogs()` |

(source: `DESIGN_RESEARCH.md:25-34`)

### 4.2 Orchestrator

**Identity:** Central coordinator for DAG-based workflow execution.

**Responsibilities:**
- Maintain DAG version and execution state
- Schedule ready nodes for execution
- Coordinate agent dispatch and result collection
- Enforce serialization invariant for patch-producing operations
- Trigger recovery and replan on failures

**Interfaces:**

```
ClaimWork(executorID: string) → Node | null
TransitionState(nodeID: string, fromState: State, toState: State, trigger: string) → Result
Replan(failedNodeID: string, errorClass: ErrorClass) → DAGVersion
GetDAGStatus() → DAGStatus
```

**Invariants:**
- Only orchestrator may transition node states
- DAG modifications create new versions (immutability)
- Claims are atomic (no race conditions)

### 4.3 Context Assembly

**Identity:** Deterministic context preparation for agent prompts.

**Responsibilities:**
- Collect context from multiple sources with priority tagging
- Sort and merge context by priority + timestamp
- Inject context into agent prompts at defined hook points
- Enforce token/file caps to prevent context overflow

**Context Model:** Hybrid push (baseline) + pull (on-demand retrieval)

**Push Baseline:**
- AGENTS.md (critical priority)
- README.md (normal priority)
- Project config (high priority)

**Pull Nodes:**
- Semantic search for relevant memories (threshold-gated)
- File content retrieval (scoped to declared dependencies)
- Maximum context size: 50KB per artifact (source: `references/analysis/openspec-opsx-artifact-flow.md:168`)

**Interfaces:**

```
Register(sessionID: string, entry: ContextEntry) → void
GetPending(sessionID: string) → PendingContext
Inject(sessionID: string, message: Message) → Message
Consume(sessionID: string) → void
```

(source: `references/analysis/ohmyopencode-context-recovery.md:9-154`)

### 4.4 Planning

**Identity:** DAG construction and task decomposition.

**Responsibilities:**
- Parse user intent into structured task graph
- Analyze dependencies between tasks
- Validate DAG for cycles and missing dependencies
- Support incremental DAG extension for discovered work

**Interfaces:**

```
BuildDAG(intent: Intent, context: Context) → DAG
ValidateDAG(dag: DAG) → ValidationResult
DecomposeTask(task: Task) → Task[]
ExtendDAG(dag: DAG, newNodes: Node[]) → DAG
```

### 4.5 Execution

**Identity:** Agent dispatch and tool coordination.

**Responsibilities:**
- Prepare agent context from orchestrator-provided inputs
- Dispatch agent with bounded scope and abort signal
- Coordinate tool invocations with schema validation
- Collect and structure agent outputs

**Interfaces:**

```
DispatchAgent(node: Node, context: AgentContext) → AgentHandle
ExecuteTool(toolID: string, args: object, ctx: ToolContext) → ToolResult
CollectResult(handle: AgentHandle) → ExecutionResult
AbortExecution(handle: AgentHandle) → void
```

(source: `references/analysis/opencode-session-runtime.md:153-159`)

### 4.6 Verification

**Identity:** Quality gates and compliance checking.

**Responsibilities:**
- Execute multi-layer validation (structural, business, semantic)
- Enforce verification gates before irreversible transitions
- Provide structured feedback for failures
- Support strict mode (warnings as errors)

**Validation Layers:**
1. **Structural**: Zod schema validation
2. **Business**: Domain-specific rules (minimum scenario counts, RFC 2119 keywords)
3. **Semantic**: Cross-section conflict detection

**Interfaces:**

```
RunGates(node: Node, output: Output) → GateResult
ValidateOutput(output: Output, schema: Schema) → ValidationResult
CheckCompliance(output: Output, rules: Rule[]) → ComplianceResult
```

(source: `references/analysis/openspec-verify-validation.md:45-92`)

### 4.7 Recovery

**Identity:** Failure handling and recovery policy execution.

**Responsibilities:**
- Classify errors into 8 defined failure classes
- Execute deterministic recovery actions per class
- Track retry attempts with bounded limits
- Trigger replan when recovery exhausted

**Recovery Actions:**
- `retry`: Immediate re-attempt (transient failures)
- `backoff`: Delayed retry with exponential backoff
- `replan`: Invalidate assumptions, regenerate approach
- `escalate`: Require human decision
- `abort`: Fail fast to prevent damage

**Interfaces:**

```
ClassifyError(error: Error) → ErrorClass
ExecuteRecovery(errorClass: ErrorClass, context: RecoveryContext) → RecoveryAction
TriggerReplan(nodeID: string, errorClass: ErrorClass) → DAGVersion
RecordAttempt(nodeID: string, attempt: AttemptRecord) → void
```

(source: `references/analysis/failure-taxonomy.md:33-117`)

### 4.8 Observability

**Identity:** Event logging and state capture for auditability.

**Responsibilities:**
- Log all state transitions with structured events
- Capture snapshots at verification gates
- Emit metrics for monitoring and alerting
- Support replay from captured events

**Interfaces:**

```
LogEvent(event: Event) → void
Snapshot(nodeID: string, state: State) → SnapshotID
EmitMetric(metric: Metric) → void
GetEventLog(filter: EventFilter) → Event[]
```

(source: `references/analysis/opencode-session-runtime.md:373-436`)

### 4.9 Persistence

**Identity:** Durable state storage and synchronization.

**Responsibilities:**
- Persist DAG state, execution history, and artifacts
- Synchronize state across distributed components
- Resolve conflicts via 3-way merge
- Support rollback to prior states

**Storage Model:** Three-layer architecture
1. **SQLite**: Local working copy (fast queries)
2. **JSONL**: Git-tracked source of truth (merge-friendly)
3. **Auto-sync**: Daemon-coordinated import/export

**Interfaces:**

```
Save(entity: Entity) → void
Load(entityID: string) → Entity
Sync() → SyncResult
Merge(base: State, local: State, remote: State) → MergedState
```

(source: `references/analysis/beads-data-sync.md:9-37`)

### 4.10 CLI/TUI

**Identity:** Human interaction surface for inspection and recovery.

**Scope:** Inspection and recovery actuation **only**. CLI/TUI **never** performs primary sequencing or goal injection.

**Responsibilities:**
- Display DAG status and node states
- Provide recovery intent actuation (resume, abort, retry, replan, rollback)
- Show event logs and diagnostic information
- Accept declarative recovery intents validated by orchestrator

**Recovery Intents:**
- `resume`: Continue from suspended state
- `abort`: Cancel execution, mark failed
- `retry`: Re-attempt failed node
- `replan`: Generate new DAG from current state
- `rollback`: Revert to prior DAG version

**Interfaces:**

```
DisplayStatus(dagID: string) → void
ActuateRecovery(intent: RecoveryIntent) → Result
ShowLogs(filter: LogFilter) → void
GetUserConfirmation(prompt: Prompt) → boolean
```

(source: `references/analysis/bubbletea-tui-loop.md:10-38`)

---

## 5. Agent Boundary Contract

### 5.1 Contract Schema

The orchestrator–agent contract defines the explicit interface between the orchestrator and bounded agents.

#### Contract Schema Table

| Field | Type | Required | Source | Description | Validation Rule |
|-------|------|----------|--------|-------------|-----------------|
| `nodeID` | string | Yes | Orchestrator | Unique identifier for the node being executed | Non-empty, exists in DAG |
| `taskDescription` | string | Yes | DAG Node | Full task specification including acceptance criteria | Non-empty |
| `context` | ContextPayload | Yes | Context Assembly | Controller-curated context (no file I/O by agent) | Within token limits |
| `authorityScope` | AuthorityScope | Yes | Orchestrator | Permitted operations (tools, files, mutations) | Validated against node type |
| `abortSignal` | AbortSignal | Yes | Orchestrator | Cancellation propagation channel | Valid signal object |
| `timeout` | Duration | Yes | Orchestrator | Maximum execution time | Within configured bounds |
| `outputSchema` | Schema | Yes | Node Definition | Expected output structure | Valid Zod schema |

### 5.2 Authority Scopes

Agents operate within predefined authority scopes that limit their capabilities:

| Scope Level | Permitted Operations | Use Case |
|-------------|---------------------|----------|
| `read-only` | File read, AST analysis, search | Analysis, verification tasks |
| `write-single` | Modify single specified file | Targeted fixes, single-file features |
| `write-scoped` | Modify files matching glob pattern | Multi-file refactoring within scope |
| `write-full` | Modify any tracked file | Comprehensive changes (rare, requires explicit grant) |

### 5.3 Enforcement Rules

1. **Context Isolation**: Agents receive only controller-provided context. No access to full plan, other tasks, or session history. (source: `references/analysis/superpowers-sdd-review-loops.md:87-116`)

2. **Tool Sandboxing**: Tools receive session-scoped context, not agent's full context. (source: `references/analysis/opencode-session-runtime.md:256-273`)

3. **Output Validation**: All agent outputs validated against `outputSchema` before acceptance.

4. **Timeout Enforcement**: Execution terminated on timeout; node transitions to ERROR.

5. **Permission Prompts**: Dangerous operations require explicit permission gate passage.

---

## 6. Context Control Model

### 6.1 Hybrid Context Strategy

PatchMatch employs a **hybrid push + pull** context assembly strategy.

**Push Baseline (Automatic Injection):**
- Priority-sorted context entries injected at session/message start
- Sources: AGENTS.md (critical), README.md (normal), project config (high)
- Deduplication by `source:id` key prevents redundant injection

**Pull Nodes (On-Demand Retrieval):**
- Triggered by explicit retrieval requests or threshold detection
- Sources: Semantic search, file content, external APIs
- Subject to token caps and relevance thresholds

### 6.2 Priority Ordering

| Priority | Value | Typical Sources |
|----------|-------|-----------------|
| `critical` | 0 | AGENTS.md, safety guidelines |
| `high` | 1 | Project config, active task context |
| `normal` | 2 | README.md, supplementary docs |
| `low` | 3 | Background memories, optional context |

Sorting: Primary by priority (ascending), secondary by timestamp (FIFO within priority).

(source: `references/analysis/ohmyopencode-context-recovery.md:250-283`)

### 6.3 Token Budget Management

**Hard Caps:**
- Maximum context per artifact: 50KB
- Target token ratio after truncation: 70% of model limit
- Chars-per-token heuristic: 3.5

**Overflow Recovery:**
1. Check if compaction already in progress
2. Aggressive truncation of largest tool outputs
3. Summarization fallback with exponential backoff retry

(source: `references/analysis/ohmyopencode-context-recovery.md:439-485`)

---

## 7. Tool Invocation Framework

### 7.1 MCP Protocol Integration

PatchMatch integrates tools via the **Model Context Protocol (MCP)**, a bidirectional JSON-RPC 2.0 protocol.

**Protocol Features:**
- Capability negotiation during initialization
- Schema-enforced tool inputs via Zod validation
- Progress notifications for long-running operations
- AbortSignal cancellation propagation

(source: `references/analysis/mcp-protocol-tooling.md:10-40`)

### 7.2 Tool Admissibility Criteria

Tools must satisfy all criteria for integration:

| Criterion | Requirement | Verification |
|-----------|-------------|--------------|
| **Determinism** | Deterministic given same inputs OR outputs can be captured/replayed | Test with fixed inputs |
| **Observability** | Emits structured outputs and error signals; no opaque side effects | Output schema exists |
| **Recovery** | Failures map to deterministic recovery actions; explicit cancellation/timeouts | Error codes documented |
| **Trust Boundary** | No unscoped access beyond declared inputs; no implicit cross-task state | Input schema limits scope |
| **Mutation Control** | No mutation outside orchestrator-sanctioned paths | Output diff captured |

### 7.3 Tool Invocation Flow

```
1. Tool Call Received (from agent)
   ↓
2. Schema Validation (Zod parse)
   ↓ (fails → formatted error to agent)
3. Permission Check (if dangerous operation)
   ↓ (denied → error or continue based on config)
4. Execute Tool Implementation
   ↓
5. Output Truncation (unless bypassed)
   ↓
6. Return Result (title, metadata, output, attachments)
```

(source: `references/analysis/opencode-session-runtime.md:137-150`)

### 7.4 AST-Aware Tooling (ast-grep)

For structural code operations, ast-grep provides deterministic AST-based matching:

**Guarantees:**
- Same input file + same pattern + same strictness = same matches
- No regex (avoids ReDoS attacks)
- Pattern syntax mirrors target language

**Strictness Levels:**
- `cst`: Exact concrete syntax tree
- `smart`: All nodes except trivial source nodes (default)
- `ast`: Pure AST nodes only
- `relaxed`: AST except comments

(source: `references/analysis/ast-grep-structural-search.md:119-130`)

---

## 8. Failure Taxonomy → Recovery Mapping

### 8.1 Failure Classes

PatchMatch defines 8 failure classes with deterministic recovery mappings.

#### Failure Recovery Table

| Failure Class | Trigger Signals | Deterministic Action | Retry/Backoff Bounds | Escalation Condition | Abort Condition | Recovery Flow Node |
|---------------|-----------------|---------------------|---------------------|---------------------|-----------------|-------------------|
| **1. Network/RPC Timeout** | Connection timeout, rate limit 429, DNS failure | `retry` → `backoff` | 3 retries, exponential backoff (1s, 2s, 4s) | After max retries | Mandatory operation + no connectivity | `RecoveryNode.NetworkRetry` |
| **2. Resource Contention** | "database is locked", SQLite BUSY | `backoff` → `retry` | 5 retries, 100ms-1s jitter | Persistent locking | Data integrity risk | `RecoveryNode.ContentionBackoff` |
| **3. Schema/Validation** | Zod parse error, missing required field | `replan` | N/A (immediate) | Parse errors repeat after fix | Invalid output structure | `RecoveryNode.ValidationReplan` |
| **4. Unsupported Environment** | Shell not supported, IDE integration unavailable | `abort` | N/A | N/A | Immediately | `RecoveryNode.EnvironmentAbort` |
| **5. State Sync Divergence** | Parallel edit conflict, missing base state | `replan` | N/A | Human conflict resolution needed | Detected data loss risk | `RecoveryNode.SyncReplan` |
| **6. Runaway Loop** | Identical tool call 3+ times, timeout exceeded | `abort` | N/A | N/A | Loop detected | `RecoveryNode.LoopAbort` |
| **7. Permission Blocked** | User denied operation, filesystem access blocked | `escalate` | N/A | Immediately | Never (user must resolve) | `RecoveryNode.PermissionEscalate` |
| **8. Missing Critical Info** | Required file missing, ambiguous instruction | `escalate` | N/A | Immediately | Ambiguity unresolved | `RecoveryNode.InfoEscalate` |

(source: `references/analysis/failure-taxonomy.md:33-117`)

### 8.2 Recovery Flow Definitions

**Retry Flow:**
```
Error Detected → Classify → retry action
  ↓
Increment attempt counter
  ↓
Check max attempts
  ↓ (under limit)
Re-execute operation
  ↓ (at limit)
Escalate to next action (backoff/replan/abort)
```

**Backoff Flow:**
```
Error Detected → Classify → backoff action
  ↓
Calculate delay: base * 2^attempt + jitter
  ↓
Sleep (interruptible via AbortSignal)
  ↓
Re-execute operation
  ↓ (max delay reached)
Escalate to replan/abort
```

**Replan Flow:**
```
Error Detected → Classify → replan action
  ↓
Capture current DAG state
  ↓
Invalidate failed node and dependents
  ↓
Generate new DAG version with:
  - Updated assumptions
  - Alternative approach
  - Preserved completed work
  ↓
Link new DAG to parent version
  ↓
Resume execution from READY nodes
```

**Escalate Flow:**
```
Error Detected → Classify → escalate action
  ↓
Pause execution (node stays in ERROR)
  ↓
Notify user via CLI/TUI
  ↓
Wait for human resolution
  ↓ (resolved)
User selects: retry, replan, or abort
  ↓
Execute selected recovery path
```

**Rollback Flow:**
```
Rollback Requested (user or policy)
  ↓
Identify target DAG version
  ↓
Capture current state snapshot
  ↓
Restore target version state
  ↓
Mark superseded nodes as ABANDONED
  ↓
Resume from restored state
```

### 8.3 Recovery Policy Enforcement

- Recovery actions are **deterministic**: Same error class always triggers same initial action
- Recovery attempts are **bounded**: Max retries/backoff prevent infinite loops
- Escalation is **mandatory**: Certain error classes always escalate (no silent failure)
- Human intervention is **exception-only**: System recovers automatically when possible

---

## 9. Flows

### 9.1 Execution Flow

```
User Intent
  ↓
[Planning] BuildDAG(intent)
  ↓
DAG with nodes in BLOCKED state
  ↓
[Orchestrator] Initialize execution
  ↓
Loop:
  ├─ Find READY nodes (all dependencies COMPLETED)
  ├─ [Orchestrator] ClaimWork() → claim one node atomically
  ├─ [Orchestrator] TransitionState(READY → CLAIMED)
  ├─ [Context Assembly] Prepare agent context
  ├─ [Orchestrator] TransitionState(CLAIMED → RUNNING)
  ├─ [Execution] DispatchAgent(node, context)
  ├─ Agent executes with bounded scope
  ├─ [Execution] CollectResult()
  ├─ [Orchestrator] TransitionState(RUNNING → PENDING_REVIEW)
  ├─ [Verification] RunGates(node, output)
  ├─ Gates pass? 
  │   ├─ Yes: TransitionState(PENDING_REVIEW → COMPLETED)
  │   └─ No: TransitionState(PENDING_REVIEW → ERROR)
  │         [Recovery] ClassifyError() → ExecuteRecovery()
  └─ Until: All nodes COMPLETED or unrecoverable ERROR
  ↓
Execution complete
```

(source: `references/analysis/openspec-opsx-artifact-flow.md:45-76`)

### 9.2 Data Flow

```
Input Sources                    Processing                     Output Sinks
─────────────                    ──────────                     ────────────
User Intent    ───┐
                  │
Project Files  ───┼─→ [Context Assembly] ─→ Agent Context ─┐
                  │                                         │
AGENTS.md      ───┤                                         │
                  │                                         ↓
Config Files   ───┘                            [Agent Execution]
                                                      │
                                                      ↓
                                              Tool Invocations
                                                      │
                                                      ↓
                                               Tool Results
                                                      │
                                                      ↓
                                          [Verification Gates]
                                                      │
                                          ┌───────────┼───────────┐
                                          ↓           ↓           ↓
                                      Validated   Errors    Discovered
                                       Output     Logged       Work
                                          │           │           │
                                          ↓           ↓           ↓
                                    [Persistence] [Observability] [Planning]
                                          │           │           │
                                          ↓           ↓           ↓
                                     Artifacts    Event Log   New DAG Nodes
```

### 9.3 Context Flow

```
Session Start
  ↓
[Context Assembly] Register baseline entries:
  ├─ AGENTS.md (critical priority)
  ├─ README.md (normal priority)
  └─ Project config (high priority)
  ↓
User Message Submitted
  ↓
[Context Assembly] Check pending context
  ↓ (pending exists)
Merge entries by priority + timestamp
  ↓
Inject into message (prepend or synthetic part)
  ↓
[Context Assembly] Consume (clear pending)
  ↓
Message with injected context → Agent
  ↓
During Execution:
  ├─ Pull requests for additional context
  ├─ Token budget monitoring
  └─ Truncation if overflow detected
  ↓
Session End / Compaction Trigger
  ↓
[Context Assembly] Summarization (if needed)
```

(source: `references/analysis/ohmyopencode-context-recovery.md:17-39`)

### 9.4 Failure Flow

```
Operation Execution
  ↓
Error Occurs
  ↓
[Recovery] ClassifyError(error)
  ↓
Match against 8 failure classes
  ↓
Look up recovery mapping
  ↓
Execute deterministic action:
  ├─ retry: Re-attempt with same inputs
  ├─ backoff: Delay + retry
  ├─ replan: Generate new approach
  ├─ escalate: Notify user, wait
  └─ abort: Fail fast, log, cleanup
  ↓
[Observability] LogEvent(failure, action, result)
  ↓
Action succeeded?
  ├─ Yes: Resume normal flow
  └─ No: Escalate to next action
  ↓
Max escalation reached?
  ├─ No: Execute escalated action
  └─ Yes: Terminal ERROR state
```

### 9.5 Recovery Flow

```
Terminal ERROR Reached
  ↓
[CLI/TUI] Display error details
  ↓
[CLI/TUI] Present recovery options:
  ├─ resume: Continue if paused
  ├─ retry: Re-attempt failed node
  ├─ replan: New DAG from current state
  ├─ rollback: Restore prior version
  └─ abort: Abandon execution
  ↓
User selects intent
  ↓
[CLI/TUI] Validate intent with Orchestrator
  ↓
[Orchestrator] Execute recovery:
  ├─ resume: TransitionState(PAUSED → RUNNING)
  ├─ retry: Reset node, re-dispatch
  ├─ replan: [Recovery] TriggerReplan()
  ├─ rollback: [Persistence] Restore version
  └─ abort: Mark ABANDONED, cleanup
  ↓
[Observability] LogEvent(recovery_action)
  ↓
Resume execution loop
```

---

## 10. Security & Trust Boundaries

### 10.1 Trust Zones

PatchMatch defines three trust zones with explicit boundaries:

```
┌─────────────────────────────────────────────────────────────┐
│                    ORCHESTRATOR ZONE                         │
│  - Full system visibility                                    │
│  - DAG management authority                                  │
│  - Recovery policy execution                                 │
│  - State persistence control                                 │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   AGENT ZONE                         │    │
│  │  - Bounded context (controller-curated)              │    │
│  │  - Scoped authority (file patterns, tool subset)     │    │
│  │  - No access to other tasks or full plan             │    │
│  │  - Timeout-bounded execution                         │    │
│  │                                                      │    │
│  │  ┌───────────────────────────────────────────┐      │    │
│  │  │              TOOL ZONE                     │      │    │
│  │  │  - Session-scoped context only             │      │    │
│  │  │  - Schema-validated inputs                 │      │    │
│  │  │  - Captured outputs (no opaque effects)    │      │    │
│  │  │  - Abort signal propagation                │      │    │
│  │  └───────────────────────────────────────────┘      │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 10.2 Boundary Enforcement

| Boundary | Enforcement Mechanism | Violation Response |
|----------|----------------------|-------------------|
| Orchestrator → Agent | Contract schema validation; context filtering | Reject dispatch |
| Agent → Tool | Schema validation; permission gates | Return error to agent |
| Tool → Filesystem | Authority scope checking; path validation | Operation denied |
| Agent → External | Network policy; timeout bounds | Abort with error |

### 10.3 Permission Gates

Dangerous operations require explicit permission passage:

**Operations Requiring Permission:**
- File write to paths outside declared scope
- Network requests to external endpoints
- Execution of system commands
- Modification of configuration files

**Permission Flow:**
1. Tool requests permission via `ctx.ask()`
2. Orchestrator evaluates against permission policy
3. If policy allows: auto-approve
4. If policy denies: auto-reject or prompt user
5. User response recorded for audit

(source: `references/analysis/opencode-session-runtime.md:514-536`)

### 10.4 Input Sanitization

- All tool inputs validated against Zod schemas before execution
- Error messages sanitized before exposure to agents (no stack traces, no env vars)
- User inputs escaped before interpolation into prompts

(source: `references/analysis/opencode-session-runtime.md:498-512`)

---

## 11. Determinism & Replayability Guarantees

### 11.1 Determinism Requirements

PatchMatch guarantees deterministic execution given:

1. **Fixed DAG version**: Same topology produces same execution order
2. **Fixed tool versions**: Pinned in configuration; no dynamic resolution
3. **Captured nondeterministic inputs**: Timestamps, external fetches, random seeds

**Deterministic Components:**
- Topological ordering (sorted roots ensure repeatability)
- State transitions (FSM rules are explicit)
- Recovery mappings (error class → action is fixed)
- Verification gates (same output → same result)

**Nondeterministic Components (captured for replay):**
- Wall-clock timestamps
- External API responses
- LLM outputs (captured by content hash)
- User inputs (recorded in event log)

(source: `references/OpenSpec/src/core/artifact-graph/graph.ts:89-92`)

### 11.2 Replayability Mechanism

**Event Log Structure:**
```
{
  eventID: string,
  timestamp: ISO8601,
  nodeID: string,
  eventType: "state_transition" | "tool_call" | "tool_result" | "error" | "recovery",
  payload: {
    // Event-specific data
  },
  capturedInputs: {
    // Nondeterministic values captured at execution time
  }
}
```

**Replay Process:**
1. Load event log for target execution
2. Reconstruct DAG from logged state transitions
3. For each operation, substitute captured inputs
4. Execute with deterministic components
5. Compare outputs to logged results
6. Flag divergence for investigation

### 11.3 Snapshot Points

Snapshots captured at:
- DAG version creation
- Each state transition (before and after)
- Tool invocation (input) and completion (output)
- Verification gate passage
- Error occurrence and recovery action

**Snapshot Content:**
- Full DAG state (all node states)
- Active execution context
- Pending context entries
- Recovery attempt counters
- Captured nondeterministic values

---

## 12. Forbidden Behaviors

### 12.1 Forbidden Orchestration Behaviors

| Behavior | Rationale | Enforcement |
|----------|-----------|-------------|
| Prompt-driven sequencing | Non-deterministic; not auditable | DAG topology controls flow |
| Agent-controlled branching | Violates orchestrator authority | Contract limits agent scope |
| Mutable DAG during execution | Breaks replay guarantees | Immutability enforced; replan creates new version |
| Unbounded context propagation | Context overflow; information leakage | Hard caps enforced |
| Parallel patch-producing agents | Git conflicts; merge complexity | Serial invariant checked |

### 12.2 Forbidden Agent Behaviors

| Behavior | Rationale | Enforcement |
|----------|-----------|-------------|
| Direct file I/O outside scope | Violates bounded authority | Authority scope check before tool dispatch |
| Access to other tasks | Need-to-know violation | Controller-curated context only |
| Modification of DAG | Orchestrator authority only | No DAG mutation tools exposed to agents |
| Unbounded execution | Resource exhaustion | Timeout enforced |
| Recovery decisions | Non-deterministic | Recovery by policy only |

### 12.3 Forbidden Tool Behaviors

| Behavior | Rationale | Enforcement |
|----------|-----------|-------------|
| Opaque side effects | Not auditable | All mutations captured in output |
| Cross-task state | Information leakage | Session isolation |
| Timeout bypass | Hang prevention | AbortSignal propagation mandatory |
| Schema bypass | Validation failure | All inputs schema-checked |

### 12.4 Forbidden Recovery Behaviors

| Behavior | Rationale | Enforcement |
|----------|-----------|-------------|
| Recovery by model judgment | Non-deterministic | Policy lookup mandatory |
| Unbounded retry | Infinite loops | Max attempts configured |
| Silent failure | Lost work | All failures logged and classified |
| Data loss on conflict | Integrity violation | 3-way merge with zombie resurrection |

(source: `DESIGN_RESEARCH.md:14-20`, `references/analysis/failure-taxonomy.md:23-31`)

---

## Appendix A: Evidence Map

This appendix serves as the authoritative audit trail for architectural decisions in PatchMatch, mapping core claims and design choices to the verified evidence collected during Phase 1 Design Research.

| Section | Claim | Citation(s) | Notes |
| :--- | :--- | :--- | :--- |
| **1. Purpose & Phase Context** | PatchMatch is a multi-agent AI coding system designed for structured orchestration and tool validation. | (source: `DESIGN_RESEARCH.md:1-6`) | Contextualizes system as a tool-driven orchestrator. |
| **2. Global Principles & Invariants** | System execution must be deterministic, utilizing "Workflow-as-code" rather than implicit prompt-driven sequencing. | (source: `DESIGN_RESEARCH.md:38-39`), (source: `references/analysis/opencode-session-runtime.md:102-106`) | Guardrails prohibit non-deterministic branching and unvalidated tool calls. |
| **3. Control Model** | Global workflow is managed via a Directed Acyclic Graph (DAG) with per-node FSM transitions. | (source: `references/OpenSpec/src/core/artifact-graph/graph.ts:72-113`), (source: `references/vc/internal/labels/state_machine.go:20-49`) | Combines Kahn's algorithm for topological ordering with label-driven state transitions. |
| **4. Subsystems** | Architecture comprises 10 binding subsystems including Orchestration, Context Assembly, and Recovery. | (source: `DESIGN_RESEARCH.md:25-34`), (source: `references/analysis/beads-data-sync.md:9-37`) | Establishes the authoritative subsystem inventory and persistence model. |
| **5. Agent Boundary Contract** | Agents are isolated by task, receiving only controller-curated context and scene-setting info. | (source: `DESIGN_RESEARCH.md:40`), (source: `references/analysis/superpowers-sdd-review-loops.md:87-116`) | Enforces "need-to-know" boundaries to prevent assumption drift across tasks. |
| **6. Context Control Model** | Hybrid model utilizes priority-based push for baseline context and pull-based retrieval for on-demand info. | (source: `DESIGN_RESEARCH.md:44`), (source: `references/analysis/ohmyopencode-context-recovery.md:9-154`) | Prevents context window overflow through deterministic priority sorting and compaction. |
| **7. Tool Invocation Framework** | Tool integration follows MCP standards with schema-enforced Zod validation for all inputs. | (source: `references/analysis/mcp-protocol-tooling.md:10-40`), (source: `references/analysis/opencode-session-runtime.md:137-150`) | Standardizes tool discovery and execution via JSON-RPC 2.0. |
| **8. Failure Taxonomy → Recovery** | 8 distinct failure classes are mapped to deterministic recovery actions (retry, replan, escalate, abort). | (source: `references/analysis/failure-taxonomy.md:33-117`) | Maps observed failures (e.g., SQLite locks, network timeouts) to specific policies. |
| **9. Flows (Execution/Context)** | Execution follows an "actions-not-phases" philosophy driven by dependency satisfaction. | (source: `references/analysis/openspec-opsx-artifact-flow.md:9-90`), (source: `references/analysis/memory-pipelines.md:44-82`) | Defines data and execution propagation through topological sorting of artifacts. |
| **10. Security & Trust** | Security is enforced at the boundary through strict permission prompts and content sanitization. | (source: `references/analysis/failure-taxonomy.md:125-127`), (source: `references/analysis/ohmyopencode-context-recovery.md:757-781`) | Aborts on permission bypass and escalates on conflicting edits to prevent data loss. |
| **11. Determinism Guarantees** | System ensures reproducible states through content-addressable hashes and sorted topological roots. | (source: `references/OpenSpec/src/core/artifact-graph/graph.ts:89-92`), (source: `references/analysis/ast-grep-structural-search.md:119-130`) | Guarantees identical match results and build sequences given identical inputs. |
| **12. Forbidden Behaviors** | No parallel patch-producing agents allowed; no recovery based on model judgment without policy. | (source: `DESIGN_RESEARCH.md:14-20`), (source: `references/analysis/failure-taxonomy.md:23-31`) | Prevents git conflicts and non-deterministic "hallucinated" recovery. |

### Architectural Traceability Metrics

- **Binding Citations (Internal):** 90% (Analysis docs, Source code, Research baseline)
- **External Citations:** 10% (MCP Spec, ast-grep documentation)
- **Section Coverage:** 12/12 Canonical Sections

---

## Appendix B: Glossary

| Term | Definition |
|------|------------|
| **DAG** | Directed Acyclic Graph; primary control structure for workflow orchestration |
| **FSM** | Finite State Machine; governs individual node lifecycle |
| **Workflow-as-code** | Control flow explicitly encoded as versioned artifacts, not implicit prompt sequencing |
| **Agent boundary** | Strict interface limiting shared context and responsibilities between agents |
| **Failure signal** | Condition requiring intervention or violating recovery rules |
| **Recovery mapping** | Deterministic policy mapping failure types to recovery actions |
| **Tool contract** | Formal schema/validation rules governing tool invocation |
| **Context assembly** | Deterministic process of selecting and injecting context into prompts |
| **Verification gate** | Deterministic check confirming state/outputs meet constraints |
| **Replayability** | Ability to reproduce execution given captured inputs and tool versions |

---

**END OF DOCUMENT**
