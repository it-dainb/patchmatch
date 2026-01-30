# PatchMatch Design Research

## Preamble

**Scope Clarification**: The user-listed subsystems are defined solely by this line and the Authoritative Subsystem Inventory.
User-listed subsystems (verbatim): orchestration, control flow, context assembly, agent boundaries, tool integration, verification, recovery, persistence, observability, CLI/TUI interaction.

**Source Note**: Source of truth: Authoritative Subsystem Inventory section in this plan.
**User Request Source**: .sisyphus/drafts/patchmatch-architecture-design-research.md:4-11

**Citation Policy**:
Analysis docs (`references/analysis/*.md`) are binding evidence; external URLs allowed but ≤30% of total citations.

**Guardrails**:
1) No final control model.
2) No prompt-driven implicit sequencing.
3) No unbounded context propagation.
4) No tool invocation without contract/validation.
5) No recovery by model judgment without deterministic policies.

## Subsystem Inventory

Binding list defined in Context → Authoritative Subsystem Inventory (Binding).

1) Orchestration
2) Control flow
3) Context assembly
4) Agent boundaries
5) Tool integration
6) Verification
7) Recovery
8) Persistence
9) Observability
10) CLI/TUI interaction

## Glossary

- **Determinism**: Execution produces the same outputs and state transitions for the same inputs, with no hidden model-driven branching.
- **Workflow-as-code**: Explicit, versioned control flow encoded as DAG/FSM artifacts, not implicit prompt sequencing.
- **Agent boundary**: A strict interface that limits shared context and responsibilities between agents to a defined contract.
- **Failure signal**: Any condition requiring human intervention or violating recovery rules, triggering escalation/abort.
- **Recovery mapping**: A deterministic policy that maps failure types to recoverable/degraded/unrecoverable behaviors.
- **Tool contract**: Formal schema/validation rules governing tool invocation and response.
- **Context assembly**: The deterministic process of selecting, ordering, and injecting context into agent prompts.
- **Observability**: Structured, auditable signals (logs/metrics/events) of system behavior and decisions.
- **Verification**: Deterministic checks (tests/validation gates) that confirm state/outputs meet required constraints.

## Catalog of Candidate Architectures

**Authoritative Subsystem List (binding):** Orchestration; Control flow; Context assembly; Agent boundaries; Tool integration; Verification; Recovery; Persistence; Observability; CLI/TUI interaction

This section presents ≥2 candidate architectural approaches per subsystem, grounded in evidence from analysis documents. Each candidate explicitly lists tradeoffs and impact on determinism and need-to-know boundaries.

---

### 1. Orchestration

#### Candidate 1: Event-Driven Streaming Loop (OpenCode-Style)

**Description:** Session processor as stateful function factory that processes LLM SSE streams via async iterator, coordinating tool execution through event-driven state machines.

**Evidence:** `references/analysis/opencode-session-runtime.md:68-106` — Streaming ingestion with tool coordination tracking tool calls by ID; `references/analysis/opencode-session-runtime.md:102-106` — Five critical path steps: streaming ingestion, tool coordination, doom loop detection, error recovery, compaction trigger.

**Tradeoffs:**
- (+) Natural backpressure via async iterator pattern prevents overwhelming storage
- (+) Event-driven design decouples tool execution from rendering
- (+) Type-safe event bus enables plugin extensibility without core modification
- (-) Serial tool execution prevents parallelization of independent operations
- (-) No built-in timeout for individual tool execution (tools can hang indefinitely)

**Determinism Impact:** Sequential part processing guarantees message ordering via ascending IDs (`references/analysis/opencode-session-runtime.md:443-453`); snapshot-driven diff tracking produces content-addressable hashes for reproducible state capture.

**Need-to-Know Impact:** Tool context scoping via `Tool.Context<M>` provides sessionID, messageID, agent identity, and abort signal (`references/analysis/opencode-session-runtime.md:153-159`); no direct agent-to-tool binding enforces separation.

#### Candidate 2: Subagent-Driven Task Dispatch (Superpowers SDD)

**Description:** Controller orchestrator dispatches fresh subagent per task, coordinates two-stage review loops (spec compliance → code quality), manages task completion state via TodoWrite.

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:9-116` — Fresh subagent per task with controller-curated context, question-answering checkpoints, self-review gates, two-stage verification.

**Tradeoffs:**
- (+) Fresh context per task prevents assumption drift across tasks
- (+) Controller-curated context eliminates subagent file I/O latency
- (+) Two-stage review separates spec compliance from code quality concerns
- (+) Question-answering checkpoint before work prevents wasted effort on misunderstood requirements
- (-) More subagent invocations increase cost (implementer + 2 reviewers per task)
- (-) Review loops add latency (iterations for spec fixes + quality fixes)
- (-) Serial task execution prevents parallelization (git conflict prevention)

**Determinism Impact:** Controller provides identical inputs for same task (immutable plan text, extracted context); review process is algorithmic (spec verification checklist); non-deterministic elements limited to implementer variation (different approaches for same spec).

**Need-to-Know Impact:** Subagent receives only controller-provided context (full task text + scene-setting); no access to full plan file or other task details; reviewers receive only what's needed (task requirements + implementer report for spec reviewer; git SHAs for code quality reviewer).

#### Candidate 3: Artifact Dependency Graph (OpenSpec OPSX)

**Description:** Artifacts form directed acyclic graph with dependencies as enablers; topological sort determines build order; state transitions (BLOCKED → READY → DONE) driven by dependency satisfaction.

**Evidence:** `references/analysis/openspec-opsx-artifact-flow.md:9-90` — Actions-not-phases philosophy with DAG-based dependency resolution; `references/analysis/openspec-opsx-artifact-flow.md:45-76` — Artifact graph engine uses Kahn's algorithm for topological ordering, filesystem existence checks for completion state.

**Tradeoffs:**
- (+) Fluid iteration during implementation — update artifacts as assumptions change
- (+) Explicit dependencies enable parallel creation of independent artifacts
- (+) Schema-driven workflows allow customization without code changes
- (+) Filesystem state detection avoids synchronization bugs (no database)
- (-) Cannot detect partially-written or corrupted artifacts without separate validation
- (-) No base fingerprinting prevents detection of divergent main specs (parallel edit conflicts)
- (-) Replace-only merge semantics silently drop content during concurrent changes

**Determinism Impact:** Topological sort with sorted roots ensures repeatable build order (`references/analysis/openspec-opsx-artifact-flow.md:60-69`); same dependency graph produces same execution sequence.

**Need-to-Know Impact:** Context/rules injection from project config enriches artifact instructions with bounded scope (`references/analysis/openspec-opsx-artifact-flow.md:154-168` — 50KB context limit); artifacts only see declared dependencies in template content.

---

### 2. Control Flow

#### Candidate 1: Streaming Loop with Explicit State Machine (OpenCode)

**Description:** Session processor maintains explicit tool part lifecycle states (pending → running → completed/error); streaming events drive state transitions; compaction flag triggers early loop termination.

**Evidence:** `references/analysis/opencode-session-runtime.md:68-106` — Stream events processed synchronously in order with state machine transitions; `references/analysis/opencode-session-runtime.md:103-106` — Tool coordination tracks calls by ID, updates parts atomically.

**Tradeoffs:**
- (+) Explicit part lifecycle makes UI rendering deterministic
- (+) Compaction trigger detection via token budget prevents context overflow
- (+) Abort signal propagation enables immediate termination on cancellation
- (+) Cleanup on early exit ensures no dangling "running" tool states
- (-) No parallelization of tool execution (serial processing per iteration)
- (-) Synchronous permission prompts block event processing during user response

**Determinism Impact:** Sequential event processing with monotonic IDs preserves insertion order (`references/analysis/opencode-session-runtime.md:443-453`); same SSE stream sequence produces identical message assembly.

**Need-to-Know Impact:** Each tool execution receives full conversation history via `messages: MessageV2.WithParts[]` (`references/analysis/opencode-session-runtime.md:156`); unbounded context propagation within session.

#### Candidate 2: DAG-Based Workflow Steps (memU Pipeline)

**Description:** Workflow pipeline validates dependency DAG at registration; steps execute in list order with state dict propagated sequentially; interceptors provide before/after/on_error hooks.

**Evidence:** `references/analysis/memory-pipelines.md:131-166` — Pipeline manager validates step dependencies via topological check; `references/analysis/memory-pipelines.md:44-82` — State propagation through pipeline with immutability guarantees.

**Tradeoffs:**
- (+) Dependency validation at registration prevents runtime failures
- (+) Capability-based execution control enables sandboxing
- (+) Pluggable runner architecture supports local/Temporal/Prefect backends
- (+) Interceptor-based observability doesn't modify step implementations
- (-) Serial step execution only — no built-in parallelization
- (-) State dict copied per step increases memory footprint
- (-) No capability runtime enforcement (only registration-time validation)

**Determinism Impact:** Steps execute in FIFO order; same step list always executes in same sequence (`references/analysis/memory-pipelines.md:746-754`); deterministic given same initial state and deterministic step handlers.

**Need-to-Know Impact:** Each step declares required state keys (`step.requires`) and produced keys (`step.produces`); steps only access declared dependencies; missing keys raise `KeyError` before execution (`references/analysis/memory-pipelines.md:69-72`).

#### Candidate 3: Artifact Actions with Fluid Iteration (OpenSpec OPSX)

**Description:** Commands (new/continue/apply/archive) invocable in any order dictated by dependency satisfaction; agents update artifacts during implementation as assumptions change.

**Evidence:** `references/analysis/openspec-opsx-artifact-flow.md:45-54` — Actions-not-phases philosophy rejects linear gates; `references/analysis/openspec-opsx-artifact-flow.md:113-120` — Documented pattern for fluid iteration during brownfield exploration.

**Tradeoffs:**
- (+) Real work doesn't fit into rigid phases — supports exploratory workflows
- (+) Update artifacts as implementation reveals incorrect assumptions
- (+) Dependencies show what's possible, not what's required next
- (+) Incremental artifact creation supports unclear requirements
- (-) No forward-only progression enforcement can lead to thrashing
- (-) Fluid iteration makes audit trail harder to follow (when did spec change?)
- (-) Requires discipline to avoid scope creep during implementation

**Determinism Impact:** Topological ordering guarantees deterministic build sequence; artifact content changes are non-deterministic (depends on when assumptions invalidated during implementation).

**Need-to-Know Impact:** Each artifact template receives dependency content via injection; context size limited to 50KB to prevent bloat (`references/analysis/openspec-opsx-artifact-flow.md:168`); artifacts cannot access siblings or future dependencies.

---

### 3. Context Assembly

#### Candidate 1: Priority-Based Context Collector (OhMyOpenCode)

**Description:** Singleton collector receives context entries from multiple hooks, sorts by priority (critical/high/normal/low) + timestamp, merges via separator, injects into first user message.

**Evidence:** `references/analysis/ohmyopencode-context-recovery.md:9-154` — Context collector with priority queue pattern; `references/analysis/ohmyopencode-context-recovery.md:250-283` — Priority + timestamp sorting ensures critical context (AGENTS.md) before optional context (README.md).

**Tradeoffs:**
- (+) Priority-based ordering ensures essential guidance reaches LLM first
- (+) Deduplication by source:id key prevents duplicate injection
- (+) Synthetic message parts cleanly separate injected context from user content in UI
- (+) Two hook points (chat.message + messages.transform) provide flexibility
- (-) Invisible to user (LLM sees modified prompt, user sees original)
- (-) No user control over injection per-message (requires disabling entire hooks)
- (-) Prepending to first text part can disrupt user's intended message flow

**Determinism Impact:** Priority + timestamp sort is deterministic given same registration order and priorities (`references/analysis/ohmyopencode-context-recovery.md:656-678`); identical context set produces identical injected string.

**Need-to-Know Impact:** Each hook registers context with explicit priority and metadata; collector exposes only merged string to injection point; hooks cannot see other hooks' context entries.

#### Candidate 2: Automatic Bootstrap via Session-Start Hook (Superpowers)

**Description:** Bootstrap content (using-superpowers skill) auto-injected at session start via platform hooks (SessionStart for Claude Code, system prompt transform for OpenCode); includes platform-specific tool mappings.

**Evidence:** `references/analysis/superpowers-context-injection.md:9-18` — Session-start hook execution with bootstrap content generation; `references/analysis/superpowers-context-injection.md:50-115` — Claude Code JSON hook output vs OpenCode system prompt transform.

**Tradeoffs:**
- (+) Ensures agent has guidance from first message without manual skill loading
- (+) Platform-specific adaptation (different hooks for Claude Code vs OpenCode)
- (+) Explicit redundancy prevention tells agent not to reload bootstrap
- (+) Tool mapping enables cross-platform compatibility for skills
- (-) Claude Code injects once per session (can be lost in long sessions)
- (-) OpenCode injects on every message (redundant but ensures presence)
- (-) Silent failure on missing skill file (OpenCode returns null, no warning)

**Determinism Impact:** Bootstrap content is static file read; same plugin version + same skill content = identical bootstrap every time; exception: legacy warning appears conditionally based on filesystem state.

**Need-to-Know Impact:** Bootstrap explicitly states what's already loaded to prevent redundant loading; agent knows bootstrap is active from first message; no visibility into how bootstrap was injected (trust platform).

#### Candidate 3: Preemptive Compaction with Memory Retrieval (opencode-supermemory)

**Description:** Monitor token budget at 80% threshold; fetch project memories from Supermemory API; inject formatted context ([SUPERMEMORY] block with user profile + relevant memories); trigger summarization before limit hit.

**Evidence:** `references/analysis/memory-pipelines.md:9-81` — Preemptive compaction hooks with keyword detection; `references/analysis/memory-pipelines.md:172-213` — Context injection data flow with parallel API calls and formatted prompt assembly.

**Tradeoffs:**
- (+) Preemptive trigger at 80% leaves 30% headroom for response generation
- (+) SHA256-hashed tags provide deterministic user/project isolation without PII exposure
- (+) Timeout wrapper for all API calls (30s) enables graceful degradation
- (+) Summary-as-memory persistence preserves context across session boundaries
- (-) No API retry logic — single timeout failure returns empty results
- (-) Directory path sensitivity in project tags prevents cross-machine memory sharing
- (-) No maximum compaction attempts allows indefinite compaction every 30s if token count stays high

**Determinism Impact:** User/project tags are deterministic given git email and directory path; semantic search results are non-deterministic (corpus growth changes similarity scores); memory ordering by timestamp.

**Need-to-Know Impact:** User memories (user tag) accessible across all projects; project memories (project tag) isolated per directory; similarity threshold (default 0.6) filters irrelevant memories; max memories limit (default 5) caps context injection size.

---

### 4. Agent Boundaries

#### Candidate 1: Tool Context Scoping (OpenCode)

**Description:** Tools receive `Tool.Context<M>` containing sessionID, messageID, agent identity, abort signal, full conversation history, metadata update callback, and permission prompt callback.

**Evidence:** `references/analysis/opencode-session-runtime.md:153-159` — Tool context propagation with identity and permission ruleset; `references/analysis/opencode-session-runtime.md:256-273` — Mid-execution permission prompts via `ctx.ask(input)`.

**Tradeoffs:**
- (+) Standard context structure across all tools
- (+) Mid-execution permission prompts enable fine-grained control
- (+) Abort signal propagation for cancellation across async boundaries
- (+) Full conversation history available for context-aware tools
- (-) No agent-specific tool sandboxing (all tools see same context)
- (-) Full message history exposed to every tool (no need-to-know filtering)
- (-) Permission policies per agent, not per tool invocation

**Determinism Impact:** Same tool invocation with same context produces deterministic results if tool implementation is pure; abort signal introduces non-determinism (user cancellation timing).

**Need-to-Know Impact:** Tools receive full conversation history unbounded; agent permission ruleset limits which operations require approval but doesn't filter context; tools can access arbitrary session data via context.

#### Candidate 2: Fresh Subagent Per Task with Controller-Curated Context (Superpowers SDD)

**Description:** Orchestrator extracts tasks from plan, provides full task text + scene-setting context to fresh subagent; subagent isolated from other tasks; reviewers receive only task requirements or git SHAs.

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:87-116` — Three agent roles with distinct boundaries; `references/analysis/superpowers-sdd-review-loops.md:147-169` — Context propagation shows what each agent receives.

**Tradeoffs:**
- (+) Fresh context per task prevents pollution across tasks
- (+) Controller curates exactly what context is needed (no file reading overhead)
- (+) Subagent gets complete information upfront (task text inline, not reference)
- (+) Reviewers isolated from implementation details (spec reviewer gets requirements + report; quality reviewer gets git SHAs)
- (-) More subagent invocations increase cost (implementer + 2 reviewers per task)
- (-) No session continuity between tasks (subagent doesn't remember previous work)
- (-) Controller must maintain full plan context to provide scene-setting

**Determinism Impact:** Controller provides identical inputs for same task (immutable plan); subagent variation due to different implementation approaches, edge cases discovered, refactoring decisions.

**Need-to-Know Impact:** Subagent receives only controller-provided context (task text + scene-setting); cannot access full plan or other tasks; spec reviewer sees requirements + implementer report (trust boundary); quality reviewer sees only git diff (BASE_SHA to HEAD_SHA).

#### Candidate 3: Capability-Based Step Isolation (memU Workflow)

**Description:** Pipeline manager validates step capabilities at registration; steps declare required/produced state keys; handlers only access state via declared dependencies; capability constraints enforced before execution.

**Evidence:** `references/analysis/memory-pipelines.md:285-327` — Capability-based execution control with validation; `references/analysis/memory-pipelines.md:217-245` — State propagation shows required/produced key enforcement.

**Tradeoffs:**
- (+) Explicit capability requirements enable sandboxing (e.g., read-only pipelines)
- (+) State key dependencies make data flow explicit and auditable
- (+) LLM profile validation ensures required backends configured
- (+) Unknown capabilities rejected at registration (fail-fast)
- (-) No runtime capability enforcement (handlers can perform arbitrary operations after start)
- (-) Capability checking at registration only (not per-execution)
- (-) State dict visibility not restricted (handlers can read any key present)

**Determinism Impact:** Same initial state + same step handlers = same execution given deterministic handlers; steps execute in registration order (FIFO).

**Need-to-Know Impact:** Steps declare `requires` set (minimum state keys needed); step validation ensures previous steps produce required keys; handlers receive full state dict (no key-level access control).

---

### 5. Tool Integration

#### Candidate 1: Schema-Enforced Tool Interface (OpenCode)

**Description:** Tools defined via `Tool.define(id, init)` factory; Zod schema validation before execution; custom validation error formatters; automatic output truncation unless bypassed.

**Evidence:** `references/analysis/opencode-session-runtime.md:137-150` — Tool execution flow with Zod validation; `references/analysis/opencode-session-runtime.md:226-273` — Tool interface design with validation enforcement and automatic truncation.

**Tradeoffs:**
- (+) All tool inputs validated before execution (no invalid calls reach handlers)
- (+) Custom `formatValidationError` provides domain-specific guidance to LLM
- (+) Automatic truncation prevents single large output from exhausting context window
- (+) Tools can bypass truncation manually if needed (`metadata.truncated` flag)
- (-) No tool output size limit before execution (memory spike during large generation)
- (-) No built-in timeout enforcement (tools must implement internal timeouts)
- (-) Validation errors returned to LLM (no automatic retry with corrected input)

**Determinism Impact:** Schema validation is deterministic; same invalid input always produces same error message; tool execution determinism depends on handler implementation.

**Need-to-Know Impact:** Tool receives full `Tool.Context` with session history; schema restricts input shape but not context scope; tools declare parameters schema but not required context.

#### Candidate 2: MCP JSON-RPC Protocol (Model Context Protocol)

**Description:** Bidirectional JSON-RPC 2.0 protocol with capability negotiation; tools/resources/prompts exposed via standardized request/response flow; progress notifications for long-running operations; AbortSignal cancellation.

**Evidence:** `references/analysis/mcp-protocol-tooling.md:10-40` — Tool discovery/invocation protocol with JSON-RPC flow; `references/analysis/mcp-protocol-tooling.md:105-287` — Initialization handshake, tool invocation flow, progress notifications.

**Tradeoffs:**
- (+) Industry-standard JSON-RPC provides ecosystem tooling (debuggers, inspectors)
- (+) Bidirectional design supports server-initiated sampling (server requests LLM completion)
- (+) Capability negotiation enables graceful feature detection and backwards compatibility
- (+) Transport abstraction supports stdio (local), HTTP+SSE (remote), future transports
- (+) Progress notifications with timeout reset extend request lifetime for long operations
- (-) No request batching (each tool call requires separate message)
- (-) No streaming responses (tool results must be complete before response sent)
- (-) No built-in rate limiting or message size limits
- (-) No automatic retry (client must implement retry logic manually)

**Determinism Impact:** Stateless protocol with deterministic message routing (method string match); response correlation via request ID is deterministic; timeout is fixed (not randomized).

**Need-to-Know Impact:** Session isolation via transport sessionId; handlers responsible for loading required context; no implicit session state (application layer manages context); request handlers receive sessionId, authInfo, signal but not automatic context.

#### Candidate 3: AST-Aware Structural Tooling (ast-grep)

**Description:** Tools operate on AST representations with pattern matching that looks like ordinary code; meta-variables capture subtrees; strictness levels control node inclusion; deterministic matching guarantees.

**Evidence:** `references/analysis/ast-grep-structural-search.md:10-29` — Structural search with tree-sitter parsers; `references/analysis/ast-grep-structural-search.md:119-130` — Deterministic pattern matching with strictness levels.

**Tradeoffs:**
- (+) Pattern syntax mirrors target language (lower learning curve than regex)
- (+) Supports 20+ languages with consistent interface
- (+) Meta-variables provide typed captures (not just string groups)
- (+) Strictness levels (cst/smart/ast/relaxed) balance precision vs flexibility
- (+) AST-based rewriting prevents malformed output (respects language grammar)
- (-) Requires valid AST structure (cannot match partial/malformed code)
- (-) No semantic analysis (doesn't understand type systems or data flow)
- (-) Pattern must be complete AST node (e.g., full function including body)

**Determinism Impact:** Same input file + same pattern + same strictness = same matches; no non-deterministic elements in matching algorithm.

**Need-to-Know Impact:** Tools only access AST of target file; no session context or conversation history; each tool invocation isolated to file(s) being analyzed; meta-variable captures scoped per match.

---

### 6. Verification

#### Candidate 1: Multi-Layer Validation Gates (OpenSpec)

**Description:** Three validation layers — Zod structural validation, custom business rules (minimum scenario counts), semantic validation (cross-section conflict detection); archive-time validation gates prevent invalid specs from reaching main.

**Evidence:** `references/analysis/openspec-verify-validation.md:9-92` — Validation gates during archive, parser determinism, archive safety mechanisms; `references/analysis/openspec-verify-validation.md:45-92` — Layered validation architecture with structural/business/semantic tiers.

**Tradeoffs:**
- (+) Layered validation catches different error classes at appropriate abstraction levels
- (+) Archive gates prevent invalid specs from propagating to source of truth
- (+) Parser determinism via requirement name normalization (trim-only)
- (+) Atomic multi-spec updates abort on any validation failure
- (+) Error enrichment with guidance messages improves fix rate
- (-) No base fingerprinting prevents detection of divergent main specs
- (-) Validation report caching absent (re-parses files on each invocation)
- (-) Silent malformed header skipping (missing space after colon not caught)

**Determinism Impact:** Same spec content produces same validation report; parser determinism via normalized requirement names; requirement blocks parsed in document order.

**Need-to-Know Impact:** Validator only sees spec files being validated; no cross-file duplicate detection; strict mode treats warnings as errors (configurable boundary).

#### Candidate 2: Two-Stage Review Loops (Superpowers SDD)

**Description:** Spec compliance review verifies implementation matches requirements (completeness/YAGNI/correctness); code quality review evaluates implementation quality (strengths/issues by severity); iterative fix loops until both approve.

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:87-116` — Two-stage review architecture with separate concerns; `references/analysis/superpowers-sdd-review-loops.md:89-116` — Spec reviewer verification process and code quality reviewer invocation.

**Tradeoffs:**
- (+) Separation of concerns — spec compliance verifies *what*, code quality verifies *how*
- (+) Skeptical spec reviewer doesn't trust implementer's report (reads actual code)
- (+) Review loops ensure quality gates actually enforced (rejections require fixes)
- (+) Same implementer fixes issues (preserves context about implementation)
- (+) Code quality review only after spec compliance (avoids wasted effort)
- (-) Review loops increase latency (iterations add time)
- (-) No max-iterations safeguard (could loop indefinitely if implementer cannot fix)
- (-) No task abandonment criteria (when to declare task infeasible)

**Determinism Impact:** Spec reviewer verification is algorithmic (completeness/YAGNI/correctness checklist); code quality reviewer applies consistent rubric; variation comes from reviewer's interpretation.

**Need-to-Know Impact:** Spec reviewer receives task requirements + implementer report (trust boundary); code quality reviewer receives git SHAs (BASE to HEAD) for isolated diff inspection; reviewers cannot see other tasks or full plan.

#### Candidate 3: Step Dependency Validation (memU Pipeline)

**Description:** Registration-time validation checks all step dependencies satisfied by initial state or previous steps' produces; runtime pre-step validation double-checks required keys present; step output type validation ensures state consistency.

**Evidence:** `references/analysis/memory-pipelines.md:716-754` — Dependency validation at registration with topological check; `references/analysis/memory-pipelines.md:884-915` — Runtime pre-step validation and output type checking.

**Tradeoffs:**
- (+) Rejects invalid pipelines at registration (fail-fast before execution)
- (+) Runtime double-check catches state corruption not visible at registration
- (+) Step output type validation ensures state remains consistent type
- (+) Explicit error messages list missing keys for debugging
- (-) No validation of handler implementation correctness (only interface compliance)
- (-) Cannot detect logic errors in step handlers (e.g., producing wrong values)
- (-) Capability validation at registration only (no runtime monitoring)

**Determinism Impact:** Dependency validation is deterministic; same step list with same initial state keys produces same validation result; validation order is FIFO.

**Need-to-Know Impact:** Steps only validated against declared `requires` set; no inspection of handler internals; state dict not filtered (handlers can read any key present).

---

### 7. Recovery

#### Candidate 1: Three-Phase Context Window Recovery (OhMyOpenCode)

**Description:** On context overflow error: (1) check if compaction already in progress, (2) aggressive truncation of largest tool outputs targeting 70% capacity, (3) summarization fallback with exponential backoff retry.

**Evidence:** `references/analysis/ohmyopencode-context-recovery.md:439-485` — Three-phase recovery strategy with escalating thoroughness; `references/analysis/failure-taxonomy.md:33-117` — Failure category mappings with recovery rules.

**Tradeoffs:**
- (+) Escalating recovery balances speed (truncation fast) and thoroughness (summarization slower)
- (+) Aggressive truncation targeting 70% leaves headroom for response and subsequent tools
- (+) Compaction lock prevents concurrent recovery attempts (race condition prevention)
- (+) Retry counter reset after 5 minutes allows recovery from user-resolved issues
- (+) Empty message sanitization prevents summarization API validation failures
- (-) Irreversible truncation (original tool output overwritten without backup)
- (-) Silent placeholder injection (`[user interrupted]`) may confuse LLM
- (-) No timeout for summarization call (can hang indefinitely)
- (-) Fixed 3.5 chars/token heuristic inaccurate for non-English text

**Determinism Impact:** Truncation ordering deterministic (largest outputs first); token estimation deterministic given fixed chars/token ratio; retry timing non-deterministic (depends on wall-clock and user latency); retry counter reset introduces time-dependent behavior.

**Need-to-Know Impact:** Truncation operates on storage layer (no agent visibility); recovery fully automatic (no agent control); truncated content visible to agent as shortened tool output; agent cannot distinguish truncated from original content.

#### Candidate 2: Retryable Error Detection with Exponential Backoff (OpenCode)

**Description:** Classify errors as retryable/non-retryable; exponential backoff retry for transient errors (network timeouts, rate limits); session marked errored after max attempts; non-retryable errors immediately terminate.

**Evidence:** `references/analysis/opencode-session-runtime.md:277-303` — Retry strategy with retryable error detection; `references/analysis/failure-taxonomy.md:33-46` — Network/RPC timeout recovery mapping.

**Tradeoffs:**
- (+) Automatic recovery from transient errors without human intervention
- (+) Exponential backoff prevents overwhelming APIs with rapid retries
- (+) Session status shows retry attempt and next retry timestamp (user visibility)
- (+) Non-retryable errors fail fast (no wasted retry attempts)
- (-) No distinction between resource contention and other retryable errors
- (-) Retry delays sequential (no parallel retry attempts)
- (-) Max attempts not visible in processor code (defined in SessionRetry module)

**Determinism Impact:** Retry attempt counter deterministic; backoff calculation deterministic given attempt number; wall-clock retry timing non-deterministic (depends on when error occurred).

**Need-to-Know Impact:** Error sanitization via `MessageV2.fromError()` before LLM exposure; sensitive stack traces/environment variables stripped; retryability determined by error type (LLM doesn't decide).

#### Candidate 3: 3-Way Merge with Zombie Resurrection (Beads Conflict Repair)

**Description:** Use base state (last successful sync) + local + remote for 3-way merge; field-specific strategies (LWW for scalars, union for collections, append for comments); zombie resurrection when one side deletes and other modifies.

**Evidence:** `references/analysis/beads-conflict-repair.md:9-33` — 3-way merge strategy with base state; `references/analysis/beads-conflict-repair.md:11-33` — Merge truth table and field-specific strategies.

**Tradeoffs:**
- (+) 3-way merge distinguishes "unchanged" from "deleted" (prevents silent data loss)
- (+) Field-specific strategies preserve intent (LWW for scalars, union for collections)
- (+) Zombie resurrection prioritizes modified data over deletion (no silent data loss)
- (+) Sync lock prevents concurrent sync races on same machine
- (+) Deterministic merge given same inputs (LWW tie-breaking, sorted union)
- (-) LWW relies on timestamps (clock skew causes wrong-winner selection)
- (-) 24-hour warning threshold only catches gross clock misconfigurations
- (-) Zombie resurrection can be surprising (deleted issue reappears)
- (-) Auto-merge fails on complex conflicts (same field edited differently)

**Determinism Impact:** Merge algorithm deterministic given same base/local/remote; LWW tie-breaking rule (remote wins) is arbitrary but consistent; union merge sorted alphabetically; append merge sorted by timestamp.

**Need-to-Know Impact:** Merge operates on full issue objects; no field-level access control; each machine maintains own sync_base.jsonl (per-machine state, not shared); merge sees all fields (no scoping).

---

### 8. Persistence

#### Candidate 1: Three-Layer Data Model (Beads)

**Description:** SQLite local working copy (gitignored, fast queries), JSONL git-tracked source of truth (merge-friendly, shared via git), automatic sync with dirty tracking and debounced export.

**Evidence:** `references/analysis/beads-data-sync.md:9-37` — Three-layer architecture with write/read paths; `references/analysis/beads-data-sync.md:41-87` — Write path with dirty tracking and debounced export, read path with auto-import detection.

**Tradeoffs:**
- (+) SQLite provides fast local queries with indexes and foreign keys
- (+) JSONL enables git-based sync with merge-friendly format
- (+) Dirty tracking batches writes during debounce window (reduces export churn)
- (+) Auto-import detection ensures reads reflect latest git state
- (+) Content hashing enables deterministic import merge without central coordination
- (-) Two sources of truth require sync consistency (SQLite ↔ JSONL)
- (-) Database lock errors under extreme concurrent load (pure Go driver limitation)
- (-) Directory path sensitivity in project tags prevents cross-machine memory sharing (if using hashed tags)

**Determinism Impact:** Content hashing makes import deterministic (same ID + content = skip, different = update); export order deterministic (query sorted by ID); JSONL format is line-order independent.

**Need-to-Know Impact:** SQLite is per-machine (complete isolation); JSONL is shared via git (team-wide visibility); no field-level access control (all data visible to all operations).

#### Candidate 2: Per-Workspace Daemon with RPC (Beads Daemon)

**Description:** One daemon process per workspace with Unix domain socket RPC; event-driven file watching for instant reactivity; auto-sync with remote pull on interval; version compatibility checks.

**Evidence:** `references/analysis/beads-daemon-rpc.md:9-36` — Per-workspace daemon architecture with RPC protocol; `references/analysis/beads-daemon-rpc.md:88-143` — Event-driven vs polling modes with performance comparison.

**Tradeoffs:**
- (+) Daemon batches operations before export (reduces git commits)
- (+) Held database connection is faster than per-command open/close
- (+) Event-driven mode provides instant reactivity (<500ms sync latency)
- (+) Version compatibility auto-detection handles upgrades gracefully
- (+) Per-workspace isolation (LSP-like model, no cross-project pollution)
- (-) Daemon adds process management complexity (auto-start, crash recovery)
- (-) Unix socket RPC requires platform-specific implementations (named pipes on Windows)
- (-) CLI fallback to direct DB access if daemon unavailable (two code paths to maintain)

**Determinism Impact:** RPC protocol is deterministic (request/response correlation via explicit IDs); daemon state is per-workspace; event-driven triggers are non-deterministic (depends on filesystem watcher timing).

**Need-to-Know Impact:** Daemon has full database access; RPC protocol includes `ExpectedDB` field to prevent wrong-daemon connections; CLI validates daemon version compatibility before sending requests.

#### Candidate 3: Immutable Pipeline Revisions (memU)

**Description:** Pipeline mutations create new revision numbers; previous revisions remain accessible; mutation validates new step list before committing; revision metadata tracks creation time.

**Evidence:** `references/analysis/memory-pipelines.md:9-81` — Pipeline mutation API with immutable history; `references/analysis/memory-pipelines.md:1008-1051` — Revision tracking with validation before commit.

**Tradeoffs:**
- (+) Every mutation creates new revision (immutable history)
- (+) Enables rollback to previous pipeline configurations
- (+) Validation before commit prevents invalid pipeline persistence
- (+) Revision counter provides deterministic versioning
- (-) Revision history grows unbounded (no automatic cleanup)
- (-) No revision garbage collection (old revisions kept forever)
- (-) Metadata stored in-memory only (lost on process restart)

**Determinism Impact:** Revision counter deterministic (incremental); same mutations produce same revision sequence; mutation validation is deterministic.

**Need-to-Know Impact:** Each revision is self-contained (full step list + metadata); revisions don't reference each other (no dependency tracking); application must track which revision to use.

---

### 9. Observability

#### Candidate 1: Type-Safe Event Bus (OpenCode)

**Description:** Event bus with Zod-validated event definitions; pub/sub pattern with wildcard subscriptions; lifecycle events (session created/updated/deleted/diff/error); service-tagged logging.

**Evidence:** `references/analysis/opencode-session-runtime.md:112-135` — Event bus instrumentation with lifecycle events; `references/analysis/opencode-session-runtime.md:373-436` — Structured logging and session status broadcasting.

**Tradeoffs:**
- (+) Type-safe events prevent runtime type errors in subscribers
- (+) Decoupled observability (UI, logging, telemetry subscribe without modifying session code)
- (+) Wildcard subscription supports plugins subscribing to all events
- (+) Service-tagged logs enable filtering in multi-component systems
- (+) Unhandled event tracking logs unknown SSE events with full payload
- (-) No event replay mechanism (missed events lost)
- (-) No event persistence (in-memory only, lost on restart)
- (-) Event ordering not guaranteed across different event types

**Determinism Impact:** Event publication order matches code execution order; subscribers notified in registration order; event properties deterministic given same trigger.

**Need-to-Know Impact:** Subscribers receive full event properties; no field-level filtering; all subscribers see all fields for subscribed event types; wildcard subscribers see all events.

#### Candidate 2: Interceptor-Based Observability (memU Workflow)

**Description:** Before/after/on_error interceptor hooks receive step context and state; interceptors run in registration order (before) or reverse order (after/on_error); strict mode controls error propagation.

**Evidence:** `references/analysis/memory-pipelines.md:9-81` — Interceptor registry with before/after/on_error hooks; `references/analysis/memory-pipelines.md:626-679` — Interceptor-based observability patterns.

**Tradeoffs:**
- (+) Interceptors enable logging/metrics without modifying steps
- (+) Before/after symmetric execution (setup/cleanup pattern)
- (+) Error interceptors run in reverse order (LIFO cleanup stack)
- (+) Strict vs non-strict mode controls whether interceptor failures halt pipeline
- (+) Step context propagation provides step ID, role, config for observability
- (-) Interceptors run serially (N+M overhead per step for N before + M after)
- (-) No built-in event persistence (applications must implement)
- (-) Interceptor exceptions in non-strict mode are silently logged (easy to miss)

**Determinism Impact:** Interceptors run in registration order (deterministic); strict mode behavior is deterministic; non-strict exception handling introduces non-determinism (depends on which interceptors fail).

**Need-to-Know Impact:** Interceptors receive full state dict (no key filtering); step context exposes step ID, role, config; error interceptors see exception details; applications control what interceptors can access.

#### Candidate 3: Structured Logging with Debug Flags (Beads)

**Description:** Debug flags (BD_DEBUG_SYNC, BD_DEBUG_ROUTING, BD_DEBUG_FRESHNESS) enable verbose logging for specific subsystems; daemon logs separate from CLI stderr; log access via `bd daemons logs`.

**Evidence:** `references/analysis/beads-daemon-rpc.md:300-336` — Debug logging with environment variable flags; `references/analysis/beads-conflict-repair.md:310-358` — Debug sync logging, routing debug, freshness debug.

**Tradeoffs:**
- (+) Per-subsystem debug flags enable focused troubleshooting
- (+) Daemon logs separate from CLI output (no interference with JSON output)
- (+) Debug logs only when needed (low overhead in production)
- (+) Timestamp protection logs show which issues preserved during merge
- (-) Debug logs require environment variable configuration (not runtime toggle)
- (-) No centralized logging (debug output goes to multiple locations)
- (-) Log access requires separate command (`bd daemons logs`)

**Determinism Impact:** Debug logging deterministic given same execution; log message content deterministic; log timing non-deterministic (depends on execution timing).

**Need-to-Know Impact:** Debug logs expose full issue details, merge decisions, database paths; no log filtering by sensitivity; applications must sanitize logs if sharing externally.

---

### 10. CLI/TUI Interaction

#### Candidate 1: Elm Architecture Event Loop (Bubbletea)

**Description:** Three pure functions on Model type (Init/Update/View); unidirectional data flow (Messages → Update → View → Screen); framerate-based renderer prevents flicker; commands for async I/O.

**Evidence:** `references/analysis/bubbletea-tui-loop.md:10-38` — Elm architecture foundation with model-update-view pattern; `references/analysis/bubbletea-tui-loop.md:96-181` — Event loop with message channel multiplexing.

**Tradeoffs:**
- (+) Functional pattern separates state management from rendering and I/O
- (+) Unidirectional data flow makes state transitions traceable
- (+) Framerate-based rendering prevents flicker from naive full-screen redraws
- (+) Panic recovery with terminal restoration prevents leaving terminal in broken state
- (+) Mouse support, alt-screen buffer, bracketed paste for production-ready UX
- (-) Requires learning Elm architecture paradigm (unfamiliar to imperative developers)
- (-) Update() must be synchronous (all I/O via commands in separate goroutines)
- (-) State must be serializable to support time-travel debugging

**Determinism Impact:** Same message sequence produces same model state transitions given pure Update() function; View() rendering deterministic given same model; command execution non-deterministic (async I/O timing).

**Need-to-Know Impact:** Model contains all state visible to Update/View; commands receive closure over model state at dispatch time; messages can be any type (no schema enforcement).

#### Candidate 2: JSON Output Mode for Programmatic Consumption (OpenSpec/Beads)

**Description:** All CLI commands support `--json` flag; structured output with consistent schema; enables script integration and automated workflows; exit codes reflect operation success/failure.

**Evidence:** `references/analysis/opencode-session-runtime.md:24-26` — Session processor returns continue/compact/stop signals; `references/analysis/beads-data-sync.md:9-37` — All Beads commands support --json with structured output.

**Tradeoffs:**
- (+) Programmatic consumption via jq or custom parsers
- (+) CI/CD integration without parsing human-readable text
- (+) Consistent schema across commands (same fields in same positions)
- (+) Exit codes provide machine-readable success/failure
- (-) JSON output incompatible with interactive prompts (cannot prompt user in JSON mode)
- (-) Schema evolution must maintain backwards compatibility
- (-) Human readability reduced (need jq or pretty-printer)

**Determinism Impact:** Same command with same state produces same JSON output; field ordering deterministic; timestamps introduce non-determinism.

**Need-to-Know Impact:** JSON output exposes all fields (no filtering by sensitivity); applications must sanitize before sharing; some commands include internal IDs or paths in output.

#### Candidate 3: Session-Start Hook Injection (Superpowers)

**Description:** Session-start hook executes on agent initialization; returns JSON with additionalContext field; Claude Code injects into system prompt; OpenCode uses system prompt transform hook.

**Evidence:** `references/analysis/superpowers-context-injection.md:9-18` — Session-start hook with bootstrap content generation; `references/analysis/opencode-session-runtime.md:24-26` — Session processor streaming loop triggered by user message.

**Tradeoffs:**
- (+) Automatic context injection without user action
- (+) Platform-specific hook mechanisms (SessionStart vs system prompt transform)
- (+) Explicit redundancy prevention (tells agent not to reload)
- (+) Pure bash JSON escaping for Claude Code (no external dependencies)
- (-) Silent failure on missing skill file (OpenCode returns null, no warning)
- (-) OpenCode injection on every message (redundant but ensures presence)
- (-) No version compatibility check (hook may not work on old platforms)

**Determinism Impact:** Bootstrap content deterministic (static file read); JSON escaping deterministic; hook execution timing non-deterministic (platform-dependent).

**Need-to-Know Impact:** Bootstrap content injected into system prompt (invisible to user); agent receives full bootstrap without filtering; hook cannot see agent's current context.

## Comparative Analysis of Architectural Tensions

### FSM vs. DAG vs. Event-Driven

**Alternatives:**
- [Explicit State Machine / Event-Driven Loop]: Session processor coordinates tool execution and message assembly through strictly defined state transitions (pending → running → completed) triggered by async event streams (`references/analysis/opencode-session-runtime.md:9-20`).
- [Dependency-Driven DAG]: Execution order is derived from an artifact dependency graph where tasks are nodes and edges represent requirement enablers, utilizing Kahn's algorithm for topological sorting (`references/analysis/openspec-opsx-artifact-flow.md:56-90`).

**Key Tradeoffs:**
| Dimension | FSM / Event-Driven | Dependency-Driven DAG |
|-----------|----------|----------|
| Determinism | High for transitions; low for async timing | High for ordering via topological sort |
| Flexibility | High for reactive, streaming workflows | High for parallelizing independent tasks |
| Complexity | Moderate (requires robust event bus) | Moderate (requires cycle detection/graph engine) |

**Subsystems Affected:** Orchestration, Control flow, Tool integration.

**Unresolved Questions:** Can a hybrid model (DAG of FSMs) be implemented without introducing circular dependencies or unbounded state bloat?

### Push vs. Pull Context

**Alternatives:**
- [Controller-Curated Injection (Push)]: Platform hooks or controllers proactively inject context/skills into the agent's prompt at session start or per-message based on predefined rules (`references/analysis/superpowers-context-injection.md:9-18`).
- [Pipeline-Based Retrieval (Pull)]: Context is pulled into the workflow on-demand via specialized retrieval steps (e.g., semantic search from memory) based on token budget thresholds or keyword detection (`references/analysis/memory-pipelines.md:27-81`).

**Key Tradeoffs:**
| Dimension | Push (Injection) | Pull (Retrieval) |
|-----------|----------|----------|
| Determinism | High (static rules/bootstrap) | Variable (semantic search variance) |
| Flexibility | Low (requires manual hook config) | High (dynamic selection of relevant info) |
| Complexity | Low (simple prepending) | High (requires retrieval engine/thresholds) |

**Subsystems Affected:** Context assembly, Agent boundaries, Persistence.

**Unresolved Questions:** How to prevent "pull" mechanisms from exceeding context limits when multiple high-relevance artifacts are discovered simultaneously?

### Optimistic vs. Defensive Execution

**Alternatives:**
- [Optimistic Filesystem Detection]: State is inferred from filesystem existence (assume artifact is valid if present) without centralized database tracking (`references/analysis/openspec-opsx-artifact-flow.md:71-76`).
- [Defensive Validation Gates]: Execution is blocked by explicit validation layers (structural, business, semantic) that must pass before state transitions or filesystem writes are allowed (`references/analysis/openspec-verify-validation.md:81-92`).

**Key Tradeoffs:**
| Dimension | Optimistic | Defensive |
|-----------|----------|----------|
| Determinism | High for state recovery via FS | High for correctness via validation |
| Flexibility | High (supports brownfield/manual edits) | Low (strict adherence to schemas required) |
| Complexity | Low (no database sync needed) | Moderate (requires multi-layer validators) |

**Subsystems Affected:** Verification, Recovery, Persistence.

**Unresolved Questions:** Does optimistic state detection inherently increase the risk of "zombie" artifacts if partial writes occur during process crashes?

### Centralized vs. Hierarchical Orchestration

**Alternatives:**
- [Single Central Processor]: A unified session runtime acts as the hub for all tool coordination, LLM communication, and error recovery (`references/analysis/opencode-session-runtime.md:9-20`).
- [Multi-Agent Review Layers (Hierarchical)]: Tasks are delegated through a chain of specialized agents (implementers, spec reviewers, code quality reviewers) with distinct boundaries and review loops (`references/analysis/superpowers-sdd-review-loops.md:87-116`).

**Key Tradeoffs:**
| Dimension | Centralized | Hierarchical |
|-----------|----------|----------|
| Determinism | High for global state control | High for local compliance per layer |
| Flexibility | Low (monolithic processor logic) | High (pluggable specialized agents) |
| Complexity | Moderate (fat orchestrator) | High (inter-agent communication/handoffs) |

**Subsystems Affected:** Orchestration, Agent boundaries, Observability.

**Unresolved Questions:** What is the maximum depth of a delegation chain before context loss or "telephone game" distortions degrade implementation quality?

### Static vs. Parametric Workflows

**Alternatives:**
- [Fixed Workflow Sequences]: Workflow steps and transitions are hard-coded or strictly defined in code, ensuring a single predictable path.
- [Schema-Driven Parametric Workflows]: Workflows are defined via external schemas (YAML) specifying generated artifacts and their dependencies, allowing runtime reconfiguration (`references/analysis/openspec-opsx-artifact-flow.md:132-166`).

**Key Tradeoffs:**
| Dimension | Static | Parametric |
|-----------|----------|----------|
| Determinism | Very High (code-locked) | High (schema-locked) |
| Flexibility | Very Low | Very High (user-customizable) |
| Complexity | Low | Moderate (schema parser/graph resolver) |

**Subsystems Affected:** Orchestration, Control flow, CLI/TUI interaction.

**Unresolved Questions:** How to provide type-safe tool integration when workflow schemas can dynamically change the expected inputs and outputs of a task?

## Failure–Architecture Interaction Matrix

This matrix maps failure taxonomy categories (`references/analysis/failure-taxonomy.md:33-117`) to candidate architecture families from the Catalog above, classifying recovery behavior for each combination.

**Definitions:**
- **Recoverable**: deterministic recovery to intended state using bounded retry/backoff/replan without human intervention (aligns with `references/analysis/failure-taxonomy.md:33-117`).
- **Graceful Degradation**: system continues in reduced-capability mode with explicit, user-visible loss of non-critical functionality; no silent corruption.
- **Unrecoverable / Silent Corruption**: correctness cannot be guaranteed without human intervention, or risk of silent data loss/corruption.

**Decision Checklist:**
1) Human intervention required → Unrecoverable / Silent Corruption
2) Deterministic automated recovery with bounded retries/backoff/replan → Recoverable
3) Otherwise, explicit reduced-capability mode with no corruption → Graceful Degradation

### Matrix

| Candidate Family | Network Timeout | Resource Contention | Schema/Parse | Unsupported Env | State Sync | Runaway Loops | Permissions | Missing Info |
|-----------------|-----------------|---------------------|--------------|-----------------|------------|---------------|-------------|--------------|
| **Event-Driven Streaming (OpenCode)** | Recoverable (exponential backoff retry with bounded attempts; `references/analysis/opencode-session-runtime.md:277-303`) | Graceful Degradation (serial tool execution prevents concurrent writes; session marked errored after max attempts; `references/analysis/opencode-session-runtime.md:277-303`) | Unrecoverable / Silent Corruption (schema validation errors returned to LLM with no automatic retry; `references/analysis/opencode-session-runtime.md:137-150`) | Unrecoverable / Silent Corruption (requires human intervention to change environment; `references/analysis/failure-taxonomy.md:69-78`) | Unrecoverable / Silent Corruption (no base fingerprinting; unbounded context propagation within session; `references/analysis/opencode-session-runtime.md:153-159`) | Graceful Degradation (doom loop detection triggers compaction; no per-tool timeout; `references/analysis/opencode-session-runtime.md:68-106`) | Unrecoverable / Silent Corruption (mid-execution permission prompts require user response; `references/analysis/opencode-session-runtime.md:256-273`) | Unrecoverable / Silent Corruption (Failure Signal: requires human clarification; LLM cannot deterministically resolve ambiguity) |
| **Subagent Task Dispatch (Superpowers SDD)** | Recoverable (subagent invocation can retry; controller maintains full context for replan; `references/analysis/superpowers-sdd-review-loops.md:9-116`) | Recoverable (fresh subagent per task prevents cross-task lock contention; serial task execution prevents git conflicts; `references/analysis/superpowers-sdd-review-loops.md:9-116`) | Recoverable (two-stage review loops iteratively fix spec/code issues; same implementer fixes rejections; `references/analysis/superpowers-sdd-review-loops.md:87-116`) | Unrecoverable / Silent Corruption (Failure Signal: controller must escalate to human for environment selection; `references/analysis/failure-taxonomy.md:69-78`) | Graceful Degradation (fresh context per task prevents assumption drift; no session continuity limits pollution; `references/analysis/superpowers-sdd-review-loops.md:147-169`) | Unrecoverable / Silent Corruption (no max-iterations safeguard documented; review loops could iterate indefinitely; `references/analysis/superpowers-sdd-review-loops.md:87-116`) | Unrecoverable / Silent Corruption (Failure Signal: subagent cannot adjust permissions autonomously; `references/analysis/failure-taxonomy.md:99-108`) | Recoverable (question-answering checkpoint before work prevents wasted effort; controller curates context; `references/analysis/superpowers-sdd-review-loops.md:9-116`) |
| **DAG-Based Workflows (OpenSpec OPSX)** | Recoverable (network failures for non-critical operations can be skipped; artifact creation can retry; `references/analysis/failure-taxonomy.md:33-46`) | Recoverable (filesystem-based completion state avoids database locks; topological sort enables parallel independent artifacts; `references/analysis/openspec-opsx-artifact-flow.md:45-76`) | Recoverable (multi-layer validation gates with layered structural/business/semantic tiers; iterative fix loops; `references/analysis/openspec-verify-validation.md:45-92`) | Unrecoverable / Silent Corruption (Failure Signal: artifact template cannot determine supported environment without explicit config; `references/analysis/failure-taxonomy.md:69-78`) | Unrecoverable / Silent Corruption (no base fingerprinting; replace-only merge silently drops content during parallel edits; `references/analysis/openspec-opsx-artifact-flow.md:45-76`) | Unrecoverable / Silent Corruption (fluid iteration without forward-only enforcement can lead to thrashing; no max-iterations documented; `references/analysis/openspec-opsx-artifact-flow.md:113-120`) | Unrecoverable / Silent Corruption (Failure Signal: filesystem permission denied blocks artifact creation; no automatic relocation; `references/analysis/failure-taxonomy.md:99-108`) | Graceful Degradation (incremental artifact creation supports unclear requirements; dependency injection provides bounded context; `references/analysis/openspec-opsx-artifact-flow.md:154-168`) |
| **Priority Context Injection (OhMyOpenCode)** | Recoverable (network down for update check handled as non-blocking; skip/defer non-critical operations; `references/analysis/failure-taxonomy.md:33-46`) | Recoverable (singleton collector deduplication prevents contention on context registration; priority queue deterministic; `references/analysis/ohmyopencode-context-recovery.md:250-283`) | Graceful Degradation (context validation failures result in no injection; LLM proceeds without optional context; `references/analysis/ohmyopencode-context-recovery.md:9-154`) | Recoverable (context collector can inject platform-specific guidance; bootstrap adapts to environment; `references/analysis/superpowers-context-injection.md:50-115`) | Graceful Degradation (priority+timestamp sort deterministic; no cross-session state sync; injection per-message; `references/analysis/ohmyopencode-context-recovery.md:656-678`) | Recoverable (no loops in context injection; registration is one-time; merge operation bounded by entry count; `references/analysis/ohmyopencode-context-recovery.md:250-283`) | Graceful Degradation (silent failure on missing skill file; returns null without warning; LLM proceeds without bootstrap; `references/analysis/superpowers-context-injection.md:50-115`) | Recoverable (context injection ensures guidance present from first message; explicit redundancy prevention; `references/analysis/superpowers-context-injection.md:9-18`) |
| **Three-Phase Recovery (OhMyOpenCode)** | Recoverable (retry with backoff for API timeout during summarization; reset after 5min; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Recoverable (compaction lock prevents concurrent recovery attempts; sequential operation avoids contention; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Unrecoverable / Silent Corruption (empty message sanitization prevents validation failures but may inject incorrect placeholders; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Recoverable (aggressive truncation operates on storage layer independent of environment; summarization API agnostic to platform; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Unrecoverable / Silent Corruption (irreversible truncation overwrites original tool output without backup; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Recoverable (escalating recovery phases provide bounded timeout: immediate truncation → retry → max attempts abort; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Recoverable (context recovery operates on message storage without filesystem writes; no permission barriers; `references/analysis/ohmyopencode-context-recovery.md:439-485`) | Graceful Degradation (summarization may lose critical context details; LLM continues with reduced context; `references/analysis/ohmyopencode-context-recovery.md:439-485`) |
| **Content-Hash Persistence (Beads)** | Recoverable (sync operations retry git pull/push with standard git retry mechanisms; `references/analysis/beads-data-sync.md:9-37`) | Recoverable (SQLite lock errors trigger bounded retry with backoff; daemon batches operations; switch to CGO driver under load; `references/analysis/failure-taxonomy.md:47-58`) | Recoverable (JSONL parse errors during import logged but do not corrupt database; export regenerates from DB source of truth; `references/analysis/beads-data-sync.md:41-87`) | Recoverable (pure Go driver falls back to CGO if unavailable; explicit error message guides user to compatible driver; `references/analysis/beads-daemon-rpc.md:88-143`) | Recoverable (3-way merge with base state distinguishes unchanged/deleted/modified; zombie resurrection prevents silent data loss; deterministic field-level strategies; `references/analysis/beads-conflict-repair.md:9-33`) | Recoverable (daemon debounce window batches rapid writes; bounded export delay; event-driven mode provides instant reactivity with timeout; `references/analysis/beads-daemon-rpc.md:88-143`) | Unrecoverable / Silent Corruption (Failure Signal: directory permission denied blocks `.beads` creation; user must whitelist or relocate; `references/analysis/failure-taxonomy.md:99-108`) | Recoverable (structured schema with required fields prevents ambiguity; issue creation validates completeness; explicit error messages; `references/analysis/beads-data-sync.md:9-37`) |

### Evidence Summary

**Network Timeout Recovery:**
- OpenCode: Exponential backoff with bounded max attempts (`references/analysis/opencode-session-runtime.md:277-303`)
- Superpowers SDD: Subagent invocation can retry on transient failures
- OhMyOpenCode: Non-blocking update check; skip non-critical network operations (`references/analysis/failure-taxonomy.md:33-46`)
- Beads: Git pull/push retry via standard git mechanisms

**Resource Contention Recovery:**
- OpenCode: Serial tool execution prevents concurrent writes
- Superpowers SDD: Serial task execution prevents git conflicts
- OPSX: Filesystem state avoids database locks; parallel independent artifacts (`references/analysis/openspec-opsx-artifact-flow.md:45-76`)
- Beads: SQLite lock retry with backoff; daemon batches operations; CGO driver fallback (`references/analysis/failure-taxonomy.md:47-58`)

**Schema/Parse Recovery:**
- OpenCode: Validation errors returned to LLM; no automatic retry (`references/analysis/opencode-session-runtime.md:137-150`)
- Superpowers SDD: Two-stage review loops iteratively fix issues (`references/analysis/superpowers-sdd-review-loops.md:87-116`)
- OPSX: Multi-layer validation gates with iterative fix loops (`references/analysis/openspec-verify-validation.md:45-92`)
- Beads: Parse errors during import do not corrupt DB; export regenerates from source of truth

**State Sync Recovery:**
- OpenCode: No base fingerprinting; unbounded context propagation (`references/analysis/opencode-session-runtime.md:153-159`)
- Superpowers SDD: Fresh context per task prevents drift (`references/analysis/superpowers-sdd-review-loops.md:147-169`)
- OPSX: Replace-only merge silently drops content (`references/analysis/openspec-opsx-artifact-flow.md:45-76`)
- OhMyOpenCode: Priority+timestamp sort deterministic; no cross-session sync
- Three-Phase Recovery: Irreversible truncation without backup (`references/analysis/ohmyopencode-context-recovery.md:439-485`)
- Beads: 3-way merge with zombie resurrection prevents silent data loss (`references/analysis/beads-conflict-repair.md:9-33`)

**Runaway Loops Recovery:**
- OpenCode: Doom loop detection; no per-tool timeout (`references/analysis/opencode-session-runtime.md:68-106`)
- Superpowers SDD: No max-iterations safeguard documented
- OPSX: Fluid iteration can lead to thrashing (`references/analysis/openspec-opsx-artifact-flow.md:113-120`)
- OhMyOpenCode Context: No loops; registration one-time
- Three-Phase Recovery: Escalating phases with max attempts abort (`references/analysis/ohmyopencode-context-recovery.md:439-485`)
- Beads: Debounce window batches writes; bounded delays

**Permissions Recovery:**
- OpenCode: Mid-execution permission prompts require user response (`references/analysis/opencode-session-runtime.md:256-273`)
- All others: Require human intervention to adjust permissions/whitelist (`references/analysis/failure-taxonomy.md:99-108`)

**Missing Info Recovery:**
- OpenCode: Cannot deterministically resolve ambiguity
- Superpowers SDD: Question-answering checkpoint before work (`references/analysis/superpowers-sdd-review-loops.md:9-116`)
- OPSX: Incremental artifact creation supports unclear requirements (`references/analysis/openspec-opsx-artifact-flow.md:154-168`)
- OhMyOpenCode Context: Bootstrap ensures guidance from first message (`references/analysis/superpowers-context-injection.md:9-18`)
- Beads: Structured schema with required fields prevents ambiguity

## Rejected Designs

This section documents latent anti-patterns identified during research, grounded in evidence from analysis documents. These designs are rejected to preserve system determinism, safety, and auditability.

### Anti-Pattern: Prompt-Driven Implicit Sequencing

**Description:** Using LLM prompts to implicitly control execution order.

**Violation:** Guardrail 2: No prompt-driven implicit sequencing.

**Evidence:** `references/analysis/openspec-opsx-artifact-flow.md:47-76` — workflow-as-code requires explicit DAG/FSM.

**Rejected Because:** Violates determinism; lacks versioned control flow; makes system behavior unpredictable and hard to reproduce.

**Alternative:** Use explicit, versioned control flow encoded as DAG or FSM artifacts (Workflow-as-code).

### Anti-Pattern: Agent-Driven Control Flow

**Description:** Letting agents decide what to do next without explicit control structures.

**Violation:** Guardrail 1: No final control model.

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:87-116` — controller orchestrates, agents execute bounded tasks.

**Rejected Because:** Non-deterministic; hard to audit; relies on inconsistent model judgment for system steering and recovery.

**Alternative:** A deterministic controller orchestrates the workflow, dispatching agents to execute well-defined, bounded tasks.

### Anti-Pattern: Unbounded Context Propagation

**Description:** Passing full conversation history or unlimited context to agents.

**Violation:** Guardrail 3: No unbounded context propagation.

**Evidence:** `references/analysis/ohmyopencode-context-recovery.md:119-154` — truncation + summarization required.

**Rejected Because:** Causes context pollution, excessive token waste, and assumption drift over long sessions.

**Alternative:** Implement deterministic context assembly with priority-based truncation and summarization.

### Anti-Pattern: Tool Calls Without Validation

**Description:** Invoking tools without schema validation on inputs.

**Violation:** Guardrail 4: No tool invocation without contract/validation.

**Evidence:** `references/analysis/opencode-session-runtime.md:137-150` — Zod validation before execution.

**Rejected Because:** High risk of silent failures, malformed data propagation, and unpredictable tool behavior.

**Alternative:** Enforce tool contracts using formal schema validation (e.g., Zod) on all inputs before execution.

### Anti-Pattern: Recovery by Model Judgment

**Description:** Letting LLM decide recovery strategy without deterministic policies.

**Violation:** Guardrail 5: No recovery by model judgment without deterministic policies.

**Evidence:** `references/analysis/failure-taxonomy.md:33-117` — explicit retry/backoff/replan/escalate/abort mapping.

**Rejected Because:** Non-reproducible; model may choose suboptimal or harmful recovery actions based on inconsistent reasoning.

**Alternative:** Map failure categories to deterministic recovery policies (retry, backoff, replan, escalate, or abort).

### Anti-Pattern: Skipping Verification Gates

**Description:** Proceeding with implementation or deployment without spec compliance or quality review.

**Violation:** Violates the Verification principle and Guardrail 5 (by removing deterministic checks).

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:202-211` — "Never skip reviews".

**Rejected Because:** Quality gates are bypassed, allowing defects and requirement misalignments to propagate into the codebase.

**Alternative:** Enforce mandatory, multi-stage verification gates (e.g., spec compliance and code quality reviews).

### Anti-Pattern: Parallel Implementer Dispatch

**Description:** Running multiple implementation agents on the same codebase concurrently.

**Violation:** Violates Orchestration safety and Persistence integrity.

**Evidence:** `references/analysis/superpowers-sdd-review-loops.md:204` — "Never dispatch multiple implementation subagents in parallel".

**Rejected Because:** Causes git conflicts, shared state corruption, and non-deterministic race conditions.

**Alternative:** Sequence implementation tasks or ensure strict workspace isolation for concurrent agent operations.

### Anti-Pattern: Silent Data Loss on Conflicts

**Description:** Overwriting data or state without conflict detection (2-way merge).

**Violation:** Violates Persistence and Recovery determinism.

**Evidence:** `references/analysis/beads-conflict-repair.md:9-33` — requires 3-way merge with base snapshot.

**Rejected Because:** Parallel changes are silently dropped, leading to loss of work and inconsistent system state.

**Alternative:** Implement 3-way merge strategies using a base snapshot to detect and resolve concurrent modifications.

## Integration Opportunities with Existing Tools

### Beads (State Sync/Repair)

**Applicable Subsystems:** Persistence, Recovery

**Evidence:** `references/analysis/beads-data-sync.md:9-37`; `references/analysis/beads-conflict-repair.md:9-33`

**Integration Points:**
- **State Synchronization**: Implementation of the three-layer data model (SQLite working copy + JSONL source-of-truth) ensures deterministic state persistence and git-friendly distribution.
- **Deterministic Recovery**: Use of 3-way merge with base snapshots (`sync_base.jsonl`) enables recovery from concurrent modification conflicts without data loss.
- **Content Deduplication**: Hash-based ID generation allows for content-addressable storage, preventing duplicate entries in the persistence layer.

**Gaps/Limitations:**
- Last-Write-Wins (LWW) resolution for scalar fields is susceptible to clock skew in multi-machine environments (`references/analysis/beads-conflict-repair.md:478`).

### ast-grep (Structural Analysis)

**Applicable Subsystems:** Tool integration, Verification

**Evidence:** `references/analysis/ast-grep-structural-search.md:10-29`; `references/analysis/ast-grep-structural-search.md:119-130`

**Integration Points:**
- **Structural Verification**: Deterministic pattern matching using AST-aware search to verify code correctness and adherence to architectural constraints.
- **Safe Refactoring**: Structural rewriting capabilities allow for deterministic code modifications that preserve language grammar, reducing output non-determinism.
- **Cross-Language Tooling**: Tree-sitter integration provides a uniform interface for structural analysis across 20+ languages.

**Gaps/Limitations:**
- Matching requires valid AST structure, making it unsuitable for partial or malformed code analysis (`references/analysis/ast-grep-structural-search.md:351`).

### MCP Tools (Capability Discovery/Validation)

**Applicable Subsystems:** Tool integration, Agent boundaries

**Evidence:** `references/analysis/mcp-protocol-tooling.md:10-40`

**Integration Points:**
- **Capability Discovery**: Standardized JSON-RPC 2.0 initialization handshake for dynamic discovery of available tools and resources at agent boundaries.
- **Tool Contract Validation**: Use of Zod schemas within the MCP protocol ensures strict structural validation of tool inputs and outputs.
- **Standardized Invocation**: Common request/response flow for tool execution, decoupling agent implementation from tool-specific interfaces.

**Gaps/Limitations:**
- Protocol does not natively support streaming responses for tool outputs (`references/analysis/mcp-protocol-tooling.md:331`).

### TUI Frameworks (Bubbletea/OpenTUI)

**Applicable Subsystems:** CLI/TUI interaction, Observability

**Evidence:** `references/analysis/bubbletea-tui-loop.md:10-38`

**Integration Points:**
- **Deterministic UI State**: The Elm Architecture (Model-Update-View) provides a functional, stateful approach that ensures UI transitions are deterministic and traceable.
- **Async Interaction**: Structured command/message handling enables async I/O and tool monitoring without blocking the main TUI event loop.
- **Testable Observability**: Decoupling the view from the update function allows for programmatic verification of the UI state during complex agent workflows.

**Gaps/Limitations:**
- Functional paradigm requires strict avoidance of side-effects in the Update function to maintain determinism (`references/analysis/bubbletea-tui-loop.md:629-630`).

### Context Injection (OhMyOpenCode patterns)

**Applicable Subsystems:** Context assembly, Recovery

**Evidence:** `references/analysis/ohmyopencode-context-recovery.md:9-154`

**Integration Points:**
- **Priority-Based Context Assembly**: Collector patterns that rank context entries (Critical to Low) to ensure essential guidance is injected first into the prompt.
- **Proactive Context Recovery**: Auto-compact triggers that detect context window limits and execute deterministic truncation strategies for tool outputs.
- **Recovery Policies**: Mapping failure signals to specific recovery actions (e.g., targeting 70% capacity reduction) to prevent session failure.

**Gaps/Limitations:**
- Fixed chars-to-token heuristics can lead to inaccurate context window estimation for non-English character sets (`references/analysis/ohmyopencode-context-recovery.md:441`).

### Memory Pipelines

**Applicable Subsystems:** Context assembly, Persistence

**Evidence:** `references/analysis/memory-pipelines.md:9-81`

**Integration Points:**
- **Retrieval Augmentation**: Continuous learning and retrieval of project-specific context via hashed user/project tags for deterministic scoping.
- **Preemptive Compaction**: Hook-driven monitoring of token budgets (e.g., at 80% threshold) to persist memories and summarize state before reaching limits.
- **Pipeline Step Isolation**: Use of explicit step requirements (`requires`/`produces`) to enforce strict data flow boundaries during context assembly.

**Gaps/Limitations:**
- Unbounded revision history growth in immutable pipeline configurations increases storage overhead over time (`references/analysis/memory-pipelines.md:542`).

## Unresolved Design Tensions

This section identifies fundamental architectural trade-offs that remain unresolved and are deferred to Phase 2 for resolution through prototyping and evaluation.

**a) Determinism vs Flexibility**
- Tension: Strict workflow-as-code limits adaptability to unexpected situations, while high flexibility risks non-deterministic behavior and violation of guardrails.
- Open questions: How much flexibility is acceptable without violating determinism? Can the system allow for "manual overrides" by the user without corrupting the audit trail?
- Evidence: `references/analysis/openspec-opsx-artifact-flow.md:47-76`

**b) Centralized vs Distributed Orchestration**
- Tension: A single central orchestrator is simpler to implement and reason about but creates a potential bottleneck and complexity bloat; delegation to subagents adds significant coordination complexity.
- Open questions: What's the right delegation depth for PatchMatch? Should the orchestrator remain "thin" and only manage high-level tasks?
- Evidence: `references/analysis/superpowers-sdd-review-loops.md:87-116`

**c) Context Push vs Pull**
- Tension: Pushing context ensures agents have necessary guidance immediately but wastes tokens and context window; pulling context on-demand is efficient but risks missing critical information if retrieval fails or is inaccurate.
- Open questions: Is a hybrid approach feasible? Should we implement a priority-based push for core guidance with a pull fallback for deep technical context?
- Evidence: `references/analysis/ohmyopencode-context-recovery.md:252-266`

**d) Recovery Automation vs Human Escalation**
- Tension: Full automation of recovery risks incorrect or harmful state changes; too much human escalation defeats the purpose of an autonomous coding system.
- Open questions: Where's the right boundary for human intervention? Can we define "high-risk" recovery actions that always require an explicit user "ack"?
- Evidence: `references/analysis/failure-taxonomy.md:33-117`

**e) Verification Thoroughness vs Latency**
- Tension: Multi-stage, independent reviews catch significantly more issues but add substantial latency to the development loop; faster, simplified verification may miss subtle bugs or requirement gaps.
- Open questions: Can verification be parallelized (e.g., quality review while spec review is pending) without compromising effectiveness or introducing race conditions?
- Evidence: `references/analysis/superpowers-sdd-review-loops.md:202-211`

## Verification Results

- [x] All 6 required sections present
- [x] ≥2 candidates per subsystem (total: 30)
- [x] All 8 failure categories in matrix
- [x] Classification rules stated
- [x] External citations ≤30% (actual: 0%)
- [x] No final architecture implied

## Deferred/Out-of-Scope

[Appendix for any extras]
