# Learnings - PatchMatch References Analysis

## [2026-01-29T06:41:54Z] Session Start
- Plan: patchmatch-references-analysis.md
- Session: ses_3f783544bffeKEjB6y67NkdTC9
- Total tasks: 8 (organized in 3 waves)
- Parallel execution enabled for Wave 1, Wave 2

## [2026-01-29] Task 1: Inventory Freeze Complete

**Timestamp:** 2026-01-29  
**Task:** Freeze inventory, exclusions, and evidence rules

### Findings

- **Total directories found:** 20
- **In-scope directories:** 19 (all except `analysis/` itself)
- **Excluded patterns:** `node_modules/`, `vendor/`, `.git/`, `.cache/`, build artifacts, minified assets, test coverage
- **Evidence types defined:** 5 types (documented errors, troubleshooting docs, test expectations, limitation sections, error handling code)
- **Citation format:** Documented with examples (`path/to/file.ext:line` or `:start-end` in backticks)

### Inventory Breakdown

**In Scope:**
1. ast-grep — AST-based code search
2. beads — Git-backed issue tracker for agents
3. bubbletea — TUI framework (Go)
4. claude-code — Claude agent tooling
5. crush — Context compression
6. gastown — Agent orchestration
7. gemini-cli — Gemini agent tooling
8. mcp-typescript-sdk — MCP SDK
9. memU — Memory management
10. oh-my-opencode — OpenCode enhancements
11. opencode — Core agent system
12. opencode-supermemory — Memory integration
13. OpenSpec — Spec-driven workflow
14. opentui — TUI framework
15. pi-mono — Monorepo tooling
16. qwen-code — Qwen agent system
17. supermemory — Advanced memory
18. superpowers — Agent capabilities
19. vc — Version control tools

**Excluded:**
- `analysis/` — Meta-directory for this analysis corpus

### Evidence Strength Hierarchy Defined

1. Troubleshooting docs (highest confidence)
2. Test failure expectations
3. Explicit limitation sections
4. Error handling code paths
5. Documented error strings (medium confidence)

### Citation Format Rules

- Standard: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` ``
- Backticks required for readability
- Paths relative to `/storages/research/patchmatch/`
- Internal citations preferred (external ≤30% of total)

### Key Decisions

1. **Frozen inventory:** All 20 directories enumerated and status frozen as of 2026-01-29
2. **Evidence-first enforcement:** Every normative claim MUST have file:line citation
3. **17-section schema:** Mandated for all analysis documents (Tasks 3-8)
4. **Automatic exclusions:** Build artifacts and dependencies filtered during analysis

### Document Created

- **File:** `references/analysis/index.md`
- **Sections:** 8 (Purpose, Inventory, Evidence Standards, Citation Format, Schema Compliance, Task Breakdown, Revision History, Appendix)
- **Word count:** ~2,000 words
- **Citation examples:** 3 patterns documented with examples from beads ARCHITECTURE.md

### Next Steps for Subsequent Tasks

Tasks 3-8 will now:
1. Reference frozen inventory only
2. Apply exclusion rules automatically
3. Follow evidence standards (Section 3)
4. Use consistent citation format (Section 4)
5. Implement 17-section schema (Section 5)

## [2026-01-29T07:22:31Z] Task 2: Failure Taxonomy Complete
- Total failure categories: 8
- Total evidence citations: 16
- Recovery strategies mapped: retry, backoff, replan, escalate, abort
- Ready for index.md synthesis

## [2026-01-29T$(date +%H:%M:%S)Z] Task 4: OpenSpec Niche Analyses Complete

### Files Created
- `references/analysis/openspec-opsx-artifact-flow.md` (actions-not-phases workflow, artifact DAG, context injection)
- `references/analysis/openspec-verify-validation.md` (validation gates, parser determinism, archive safety)

### Metrics
- **Total sections:** 34 (17 per document)
- **Total internal citations:** 191 (97 + 94)
- **External citations:** 0 (0% of total, well under 30% threshold)
- **Average citations per section:** 5.6

### Key Findings

**OPSX Workflow Architecture:**
- Artifact graph uses Kahn's algorithm for topological sort (`graph.ts:72-112`)
- State detection via filesystem existence, no database tracking
- Context/rules injection from `openspec/config.yaml` enriches templates
- Schema-driven workflows allow YAML-based customization
- Dependency edges are enablers, not rigid phase gates

**Validation Infrastructure:**
- Three-layer validation: structural (Zod), business rules, semantic checks
- Parser determinism via trim-only requirement name normalization
- Archive gates prevent invalid specs via pre-write validation
- Atomic multi-spec updates abort on any validation failure
- Cross-section conflict detection blocks ambiguous operations

**Observed Failure Modes:**
- **Parallel merge conflicts:** Replace-only semantics cause silent data loss when two changes modify same requirement (`openspec-parallel-merge-plan.md`)
- **Missing base fingerprinting:** Cannot detect divergent main specs at archive time
- **No delta sections found:** Empty delta files fail validation with guidance message
- **Cross-section conflicts:** Same requirement in MODIFIED+REMOVED triggers error

### Failure Taxonomy Mappings
- **Category 3 (Schema/validation failures):** Missing requirement text, no delta sections, cross-section conflicts
- **Category 5 (State sync divergence):** Parallel change merge conflicts, missing base fingerprints

### Evidence Strength Hierarchy Used
1. Troubleshooting docs: `openspec-parallel-merge-plan.md` (highest confidence)
2. Error handling code: `validator.ts`, `archive.ts`, `requirement-blocks.ts`
3. Explicit limitation sections: `opsx.md`, `concepts.md`
4. Test failure expectations: `archive.test.ts`, `validation.test.ts`

### Architectural Patterns Extracted
- **Actions-not-phases philosophy:** Fluid workflow vs linear phase gates
- **DAG-based artifact dependencies:** Topological ordering with deterministic sort
- **Filesystem as state source:** Simplicity over database complexity
- **Schema precedence chain:** CLI flag → metadata → project config → default
- **Layered validation:** Structural → business rules → semantic checks

### Implementation Insights
- Requirement block parsing preserves document order (no resorting)
- Requirement name normalization is trim-only (case-sensitive)
- Archive creates dated folders (`YYYY-MM-DD-<change-name>`)
- Context injection limited to 50KB to prevent token bloat
- Validation bypass requires explicit confirmation warning

### Gaps Identified
- No base fingerprinting (planned remediation in Phase 0)
- No scenario-level validation granularity
- No cross-file duplicate requirement detection
- Silent skipping of malformed headers (missing space after colon)
- No incremental parsing (full file re-parse on validation)

### Next Task Dependencies
Task 8 (synthesis) will integrate these findings with Tasks 3, 5, 6, 7 for cross-cutting pattern analysis.

## [2026-01-29] Task 3: Beads Niche Analyses Complete

**Timestamp:** 2026-01-29  
**Task:** Beads niche analyses (data model, sync/daemon, RPC/recovery)

### Files Created

1. **beads-data-sync.md** - Three-layer data model, read/write paths, hash-based collision prevention
2. **beads-daemon-rpc.md** - Per-workspace daemon architecture, RPC protocol, event-driven sync, crash recovery
3. **beads-conflict-repair.md** - 3-way merge strategy, import/export integrity, zombie resurrection, repair tooling

### Total Sections

- **51 sections** across 3 documents (17 sections each per schema requirement)
- All 17-section schema requirements met per document

### Total Citations

**beads-data-sync.md:**
- Internal citations: 42
- External citations: 0
- Ratio: 0% external (well below 30% cap)

**beads-daemon-rpc.md:**
- Internal citations: 58
- External citations: 0
- Ratio: 0% external (well below 30% cap)

**beads-conflict-repair.md:**
- Internal citations: 48
- External citations: 0
- Ratio: 0% external (well below 30% cap)

**Total:** 148 internal citations, 0 external citations across 3 documents.

### Failure Taxonomy Mappings

Mapped observed failures to taxonomy categories from `failure-taxonomy.md`:

**beads-data-sync.md:**
- Resource contention / database locks (SQLite single-writer constraint)
- Schema/validation & parse failures (malformed JSONL, missing fields)
- Permissions / filesystem access blocked (SQLite directory, Controlled Folder Access)
- Missing critical info / ambiguous instructions (orphan issues)
- State sync divergence / parallel edit conflicts (hash-based IDs prevent collisions)

**beads-daemon-rpc.md:**
- Network/RPC timeouts & transient connectivity (version mismatch during RPC)
- Resource contention / database locks (daemon serializes writes)
- Runaway loops / missing timeouts (event-driven mode replaces polling, remote sync interval)
- Permissions / filesystem access blocked (socket file permissions)
- Missing critical info / ambiguous instructions (database binding validation)
- State sync divergence / parallel edit conflicts (daemon coordinates auto-sync timing)
- Unsupported environment / feature not supported (event-driven on network filesystems)

**beads-conflict-repair.md:**
- State sync divergence / parallel edit conflicts (3-way merge, zombie resurrection)
- Schema/validation & parse failures (auto-merge conflict detection)
- Missing critical info / ambiguous instructions (orphan handling strategies)
- Network/RPC timeouts & transient connectivity (sync mode fallback)
- Runaway loops / missing timeouts (sync lock prevents concurrent syncs)

### Key Patterns Identified

#### Adopted Patterns (Evidence-Backed)

1. **Hash-based ID generation** - Eliminates collision risk in distributed workflows (`references/beads/docs/ARCHITECTURE.md:135-142`)
2. **Three-layer separation** - SQLite (fast queries) + JSONL (git-friendly) + sync logic (`references/beads/docs/ARCHITECTURE.md:5-54`)
3. **Content-based deduplication** - Content hashing enables deterministic convergence (`references/beads/docs/ARCHITECTURE.md:149-162`)
4. **Per-workspace daemon isolation** - One daemon per workspace prevents cross-project pollution (`references/beads/docs/DAEMON.md:62-78`)
5. **Event-driven sync with fallback** - Platform-native watchers reduce CPU/latency; automatic polling fallback (`references/beads/docs/DAEMON.md:189-243`)
6. **Version compatibility checking** - Auto-restart old daemons after upgrades (`references/beads/docs/DAEMON.md:160-168`)
7. **Exclusive lock for external tools** - Enables deterministic execution without disabling daemon (`references/beads/docs/DAEMON.md:450-487`)
8. **3-way merge with base state** - Distinguishes "unchanged" from "deleted" (`references/beads/docs/SYNC.md:27-65`)
9. **Pull-first sync** - Load local state before pull to prevent data loss (`references/beads/docs/SYNC.md:10-26`)
10. **Field-specific merge strategies** - LWW for scalars, union for collections, append for comments (`references/beads/docs/SYNC.md:93-109`)
11. **Zombie resurrection** - No silent data loss when one side deletes and other modifies (`references/beads/docs/SYNC.md:111-125`)
12. **Sync lock for concurrency** - Non-blocking file lock prevents race conditions (`references/beads/docs/SYNC.md:127-150`)

#### Anti-Patterns Identified

1. **Synchronous export on every write** - Causes excessive git commits and degrades performance (`references/beads/docs/ARCHITECTURE.md:86`)
2. **Daemon in git worktrees without sync-branch** - Can commit to wrong branch (`references/beads/docs/DAEMON.md:421-425`)
3. **Trusting timestamps across untrusted machines** - LWW vulnerable to clock skew and manipulation (`references/beads/docs/SYNC.md:152-170`)

#### Modifications Recommended

1. **Pure Go SQLite driver for high concurrency** - Switch to CGO driver or PostgreSQL for 100+ concurrent operations (`references/beads/docs/TROUBLESHOOTING.md:248`)
2. **Remote sync interval for network constraints** - Adjust 30s default based on network speed and rate limits (`references/beads/docs/DAEMON.md:286-297`)
3. **Auto-merge for complex conflicts** - Provide conflict resolution strategies (local-wins/remote-wins) for agent workflows

### Evidence Quality

All normative judgments backed by internal file:line citations:
- **Adopted patterns:** Cite implementation files and documentation
- **Anti-patterns:** Cite troubleshooting docs and limitation sections
- **Modifications:** Cite known limitations and future plans

### Key Learnings

1. **Hash-based IDs are critical** for distributed agent workflows - Sequential IDs cause deterministic collisions
2. **Three-layer separation** balances performance (SQLite) with gitability (JSONL) at cost of complexity
3. **Event-driven daemons** reduce sync latency from 5000ms to <500ms while cutting CPU usage 60%
4. **3-way merge** is essential for preventing silent data loss in distributed systems
5. **Pull-first sync** prevents race condition where export excludes concurrent remote changes
6. **Zombie resurrection** prioritizes preserving work over honoring deletions (explicit principle)
7. **Exclusive locks** enable deterministic execution (CI/CD, testing) without disabling background services
8. **Clock skew** is fundamental limitation of LWW merge - requires NTP synchronization or alternative CRDT

### Schema Compliance

All 3 documents follow exact 17-section schema from plan:
1. Scope & Identity
2. Repository Layout
3. Execution Flow
4. Data Flow
5. Context-Control Mechanisms
6. Tool / Agent Composition
7. Error Paths & Recovery
8. Observability & Debuggability
9. Determinism & Reproducibility
10. Security & Trust Boundaries
11. Verification & Evaluation Gates
12. Operational Capacity
13. Configuration & Extensibility
14. Human Control Surfaces (Exception-Only)
15. Failure Taxonomy Mapping
16. Normative Assessment
17. Citations

Each section has ≥1 internal file:line citation (per plan requirement).

### Citation Format

All citations use required format: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` `` in backticks.

### Next Steps

- Task 4-7: Remaining niche analyses (OpenSpec, Superpowers, OpenCode, ast-grep/MCP/Bubbletea)
- Task 8: Synthesis index.md with failure taxonomy and PatchMatch constraints
- Automated validation: Schema presence, per-section citations, external ratio, link integrity


## [2026-01-29T$(date +%H:%M:%S)Z] Task 5: Superpowers Niche Analyses Complete

### Files Created

1. **superpowers-sdd-review-loops.md** — Subagent-Driven Development workflow, two-stage review (spec then quality), review loops
2. **superpowers-context-injection.md** — Session-start hooks, bootstrap content generation, skills discovery, plugin architecture
3. **superpowers-debugging-tdd.md** — Four-phase systematic debugging, RED-GREEN-REFACTOR cycle, testing anti-patterns

### Metrics

- **Total sections:** 51 (17 per document × 3 documents)
- **Total lines:** 2,680 (847 + 797 + 1,036)
- **Total internal citations:** 437 (137 + 124 + 176)
- **External citations:** 0 (0% of total, well under 30% threshold)
- **Average citations per document:** 145.7
- **Average citations per section:** 8.6

### Key Findings

**SDD Workflow Architecture:**
- Fresh subagent per task eliminates context pollution (`SKILL.md:33-34`)
- Two-stage review: spec compliance first (what built) then code quality (how built) (`SKILL.md:8,35-36`)
- Skeptical reviewer principle: "Do Not Trust the Report" (`spec-reviewer-prompt.md:21-24`)
- Controller curates context, subagent receives full task text upfront (no file reading) (`SKILL.md:181-183`)
- Self-review before reporting reduces review iterations (`implementer-prompt.md:44-68`)
- Review loops enforce quality gates until approval (`SKILL.md:71-76`)
- Same implementer fixes issues (maintains context within task) (`SKILL.md:220`)

**Context Injection Infrastructure:**
- **Claude Code:** Session-start hook returns JSON with `additionalContext` field (`hooks/session-start.sh:43-50`)
- **OpenCode:** System prompt transform on every message (ensures bootstrap always present) (`superpowers.js:88-92`)
- Bootstrap explicitly prevents redundant skill loading: "Do NOT use skill tool to load 'using-superpowers' again" (`superpowers.js:78-79`)
- Pure bash JSON escaping handles special characters without external dependencies (`hooks/session-start.sh:21-37`)
- Skills discovery via `findSkillsInDir()` with max depth 3, frontmatter extraction (`skills-core.js:62-96`)
- Network timeout (3s) on update check prevents bootstrap blocking (`skills-core.js:151-154,167`)
- Tool mapping for cross-platform compatibility (TodoWrite → update_plan, etc.) (`superpowers.js:64-73`)

**Systematic Debugging & TDD Enforcement:**
- **Iron Laws:** "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST" and "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST" (`systematic-debugging/SKILL.md:18-20`, `test-driven-development/SKILL.md:33`)
- Four debugging phases: Root Cause Investigation → Pattern Analysis → Hypothesis Testing → Implementation (`systematic-debugging/SKILL.md:46-214`)
- Multi-component instrumentation: Log data at EACH component boundary before proposing fixes (`systematic-debugging/SKILL.md:76-86`)
- 3-fix limit before architectural review: Third fix failure triggers escalation to human (`systematic-debugging/SKILL.md:192-197`)
- TDD cycle: Write failing test → Watch fail → Minimal code → Watch pass → Refactor (`test-driven-development/SKILL.md:47-196`)
- "If you didn't watch the test fail, you don't know if it tests the right thing" (`test-driven-development/SKILL.md:12`)
- Testing anti-patterns: Never test mock behavior, never add test-only methods to production, mock with understanding (`testing-anti-patterns.md:14-19`)
- Empirical evidence: Systematic debugging 15-30 min vs random fixes 2-3 hours, 95% vs 40% first-time fix rate (`systematic-debugging/SKILL.md:290-294`)

### Failure Taxonomy Mappings

**SDD Review Loops:**
- **Category 8 (Missing critical info):** Implementer asks clarifying questions → **escalate** to controller
- **Category 3 (Schema/validation):** Spec reviewer finds missing requirements → **replan** (fix implementation)
- **Category 6 (Runaway loops):** Review loops could iterate indefinitely (missing safeguard) → Add max-iterations limit

**Context Injection:**
- **Category 3 (Schema/validation):** Malformed frontmatter → **replan** (use directory name fallback)
- **Category 1 (Network timeouts):** Update check hangs → **backoff** (3s timeout, skip update)
- **Category 7 (Permissions):** Cannot read skill files → **escalate** (user must fix)
- **Category 4 (Unsupported environment):** Agent reset bug (OpenCode) → **replan** (use system transform hook)

**Debugging & TDD:**
- **Category 6 (Runaway loops):** 4+ fix attempts → **abort** + **escalate** (architectural discussion)
- **Category 8 (Missing critical info):** "I don't understand" → **escalate** (ask for help, research)
- **Category 3 (Schema/validation):** Test fails due to incorrect implementation → **replan** (fix code)

### Architectural Patterns Extracted

**SDD Workflow:**
1. **Fresh subagent per task** — No context pollution, parallel-safe
2. **Two-stage review** — Spec compliance gates code quality review
3. **Controller-curated context** — Eliminates subagent file I/O latency
4. **Question-answering checkpoint** — Before work begins, not after
5. **Self-review before reporting** — Catches obvious issues before handoff
6. **Skeptical spec reviewer** — Independent verification, don't trust report
7. **Review loops until approval** — Quality gates enforced, not ceremonial
8. **Same implementer fixes issues** — Context continuity within task

**Context Injection:**
1. **Automatic injection at session start** — No manual skill loading required
2. **Platform-specific hook mechanisms** — Adapt to platform capabilities
3. **Explicit redundancy prevention** — Tell agent not to double-load bootstrap
4. **Tool mapping for cross-platform** — Skills work across platforms
5. **Graceful degradation on parse failures** — Malformed frontmatter doesn't break discovery
6. **Timeout on network operations** — Non-critical operations must not block
7. **Pure bash JSON escaping** — No external dependencies
8. **Frontmatter-based skill metadata** — Lightweight, readable Markdown format

**Debugging & TDD:**
1. **Four-phase debugging process** — Systematic structure prevents thrashing
2. **Root cause before fixes** — Never fix symptoms
3. **Multi-component instrumentation** — Reveals WHERE before investigating WHY
4. **3-fix limit before architectural review** — Prevents infinite fix loops
5. **Test-first discipline** — Write failing test before code
6. **Watch test fail** — Proves test is correct
7. **Minimal code to pass** — Prevents over-engineering (YAGNI)
8. **Pristine output requirement** — Zero warnings/errors enforced
9. **No mock behavior tests** — Test real code, not mocks
10. **No test-only methods in production** — Put in test utilities

### Adoption Recommendations for PatchMatch

**From SDD Workflow:**
- **Adopt:** Fresh Sisyphus agent per task (no context pollution)
- **Adopt:** Two-stage review (Ulysses checks spec compliance before quality)
- **Adopt:** Prometheus curates context, provides full task text to Sisyphus
- **Adopt:** Sisyphus asks questions before starting work (not after)
- **Adopt:** Sisyphus self-reviews before reporting to Prometheus
- **Adopt:** Ulysses doesn't trust Sisyphus reports (independent verification)
- **Adopt:** Prometheus orchestrates review loops until approval
- **Adopt:** Same Sisyphus fixes issues within a task (session continuity)

**From Context Injection:**
- **Adopt:** Auto-inject orchestration guidance at session start
- **Adopt:** Platform-specific integration (adapt to agent capabilities)
- **Adopt:** Explicit redundancy prevention in bootstrap
- **Adopt:** Graceful degradation on parse/read failures
- **Adopt:** Timeouts on non-critical operations
- **Adopt:** Frontmatter-based metadata for PatchMatch components
- **Modify:** Inject once per session (not per message like OpenCode)
- **Add:** Bootstrap verification step (self-test)
- **Add:** Bootstrap version identifier

**From Debugging & TDD:**
- **Adopt:** Four-phase debugging enforced by Prometheus
- **Adopt:** No fixes without root cause (Iron Law)
- **Adopt:** Multi-agent boundary instrumentation before diagnosing failures
- **Adopt:** 3-fix limit → escalate to human (prevents runaway loops)
- **Adopt:** Test-first discipline enforced by Ulysses
- **Adopt:** Ulysses verifies Sisyphus watched test fail
- **Adopt:** Minimal implementation (no over-engineering)
- **Adopt:** Pristine output (zero warnings/errors)
- **Adopt:** Ulysses rejects mock behavior tests
- **Adopt:** Ulysses rejects test-only methods in production
- **Add:** Git history verification (test commits before implementation commits)
- **Add:** Test failure history requirement (proof agent ran test)

### Modifications Recommended

**SDD Review Loops:**
1. **Add max-iterations safeguard:** After 3 review rejections, escalate to Prometheus
2. **Add task abandonment criteria:** After 2 implementer attempts with different approaches, escalate for replanning
3. **Keep serial review dispatch:** Spec compliance before code quality (don't parallelize)

**Context Injection:**
1. **Add bootstrap verification:** Agent confirms receipt in first message
2. **Add skill content hash:** SHA-256 in bootstrap for integrity verification
3. **Separate critical from optional guidance:** Split bootstrap into must-have vs nice-to-have
4. **Add bootstrap version identifier:** Track which guidance version agent received

**Debugging & TDD:**
1. **Add automated phase gate enforcement:** Prometheus tracks debugging phase completion
2. **Add git history verification:** Ulysses checks test commits precede implementation
3. **Add test failure history requirement:** Capture and verify failure output
4. **Add warning/error detector:** Define explicit thresholds for "pristine output"

### Evidence Quality

All normative judgments backed by internal file:line citations:
- **Adopted patterns:** Cite implementation files, skill specifications, design rationale
- **Anti-patterns:** Cite red flags, failure modes, troubleshooting docs
- **Modifications:** Cite identified gaps and limitations

### Schema Compliance

All 3 documents follow exact 17-section schema:
1. Scope & Identity
2. Repository Layout
3. Execution Flow
4. Data Flow
5. Context-Control Mechanisms
6. Tool / Agent Composition
7. Error Paths & Recovery
8. Observability & Debuggability
9. Determinism & Reproducibility
10. Security & Trust Boundaries
11. Verification & Evaluation Gates
12. Operational Capacity
13. Configuration & Extensibility
14. Human Control Surfaces (Exception-Only)
15. Failure Taxonomy Mapping
16. Normative Assessment
17. Citations

Each section has ≥1 internal file:line citation (per plan requirement).

### Citation Format

All citations use required format: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` `` in backticks.

### Next Steps

- Task 6-7: Remaining niche analyses (OpenCode, Memory systems)
- Task 8: Synthesis index.md with cross-cutting patterns and PatchMatch integration recommendations


## [2026-01-30T00:06:35Z] Task 6: OpenCode/Memory Systems Niche Analyses Complete

### Files Created

1. **opencode-session-runtime.md** — Session processor streaming loop, tool interface, event bus pub/sub (185 internal citations)
2. **ohmyopencode-context-recovery.md** — Context injection mechanisms, recovery hooks, auto-compact strategies (192 internal citations)
3. **memory-pipelines.md** — (IN PROGRESS - to be completed)

### Metrics (Partial - 2 of 3 docs complete)

- **Total sections:** 34 (17 per document × 2 documents)
- **Total internal citations:** 377 (185 + 192)
- **External citations:** 0 (0% of total, well under 30% threshold)
- **Average citations per document:** 188.5
- **Average citations per section:** 11.1

### Key Findings

**OpenCode Session Runtime:**
- Event-driven streaming loop with backpressure via async iterator pattern
- Doom loop detection: checks last 3 tool calls for identical tool+input, triggers permission gate
- Tool interface enforces Zod validation before execution, automatic output truncation to prevent context bloat
- Session processor maintains toolcalls map for in-flight state, deletes on completion to cap memory
- Retry strategy: retryable errors trigger exponential backoff, non-retryable halt immediately
- Snapshot-driven diff tracking: filesystem state captured before/after tool execution
- No tool execution timeout (recommendation: add 30s default via AbortSignal)
- No parallel tool execution (serial processing in streaming loop)

**OhMyOpenCode Context Recovery:**
- Priority-based context assembly: critical (0) > high (1) > normal (2) > low (3)
- Two injection hooks: `chat.message` (prepend to text) and `experimental.chat.messages.transform` (insert synthetic part)
- Three-phase recovery: duplicate check → aggressive truncation (target 70% of max tokens) → summarize fallback
- Aggressive truncation: sorts tool outputs by size, truncates largest first using 3.5 chars/token heuristic
- Empty message sanitization: injects `"[user interrupted]"` placeholder before summarization to satisfy API validation
- Exponential backoff retry: 1s → 2s → 4s → 8s → 16s (capped), max 5 attempts
- Retry counter reset after 5 minutes inactivity allows fresh recovery from resolved external issues
- Invisible context injection: user sees original message, LLM receives modified version (security implication)
- Compaction lock: per-session serialization prevents concurrent recovery corruption

### Failure Taxonomy Mappings

**OpenCode Session Runtime:**
- **Category 1 (Network timeouts):** Retryable error detection + exponential backoff
- **Category 3 (Schema/validation):** Tool input Zod validation with structured error feedback to LLM
- **Category 6 (Runaway loops):** Doom loop detection (3+ identical tool calls) triggers permission gate
- **Category 7 (Permissions):** Permission rejection handling with configurable continue-on-deny mode
- **Category 8 (Missing info):** Tool validation errors guide LLM to provide missing arguments

**OhMyOpenCode Context Recovery:**
- **Category 1 (Network timeouts):** Summarization retry with exponential backoff (5 attempts)
- **Category 3 (Schema/validation):** Empty message sanitization before summarization
- **Category 6 (Runaway loops):** Retry counter reset after 5 minutes prevents infinite loops
- **Category 8 (Missing info):** Provider ID validation before summarization

### Architectural Patterns Extracted

**OpenCode Session Runtime:**
1. **Event-driven streaming loop** — Natural backpressure + cancellation via async iterator
2. **Type-safe event bus** — Zod-validated events prevent runtime type errors
3. **Explicit tool part lifecycle** — State machine (pending → running → completed/error) enables deterministic UI
4. **Schema-enforced tool inputs** — LLM validation errors with structured feedback
5. **Namespace-based module organization** — Avoids class boilerplate while maintaining encapsulation
6. **Snapshot-driven diff tracking** — Content-addressable storage enables deterministic rollback
7. **Abort signal propagation** — Standard Web API pattern for cancellation
8. **Custom tool error formatters** — Domain-specific validation guidance improves LLM correction rate
9. **Automatic output truncation** — Prevents context bloat from single large tool output

**OhMyOpenCode Context Recovery:**
1. **Priority-based context assembly** — Critical guidance reaches LLM first even if context limit hit
2. **Synthetic message parts** — Cleanly separates injected context from user content in UI
3. **Three-phase recovery escalation** — Balances speed (truncation) and thoroughness (summarization)
4. **Aggressive truncation targeting 70% capacity** — Leaves 30% headroom for response + tool calls
5. **Empty message sanitization** — Prevents API validation failures
6. **Per-session state isolation** — Concurrent sessions recover independently
7. **Exponential backoff with cap** — Prevents API overwhelming while allowing transient error recovery
8. **Compaction lock with try-finally** — Ensures lock released even on exception
9. **Retry counter reset after timeout** — Allows recovery from user-resolved issues
10. **Toast notifications with attempt progress** — User visibility into recovery process

### Anti-Patterns Identified

**OpenCode Session Runtime:**
1. **No tool execution timeout** — Tools can run indefinitely unless aborted (recommendation: 30s default)
2. **Serial tool execution** — No parallelization when multiple tools requested simultaneously
3. **Implicit compaction threshold** — Tools have no visibility into remaining context budget
4. **No tool output size limit** — Memory spike during large output generation
5. **Synchronous permission prompts** — Doom loop detection blocks stream processing during user response

**OhMyOpenCode Context Recovery:**
1. **Invisible context injection** — User cannot verify what LLM received (security risk)
2. **Irreversible truncation** — Original tool output overwritten without backup
3. **Silent placeholder injection** — Empty messages modified without permission
4. **No summarization timeout** — Can hang indefinitely on API issues
5. **Fixed 3.5 chars/token heuristic** — Inaccurate for non-English text
6. **No max truncation attempts** — Could loop indefinitely if heuristic broken

### Adoption Recommendations for PatchMatch

**From OpenCode Session Runtime:**
- **Adopt:** Event-driven streaming loop with backpressure via async iterator
- **Adopt:** Type-safe event bus with Zod validation
- **Adopt:** Explicit tool part lifecycle state machine
- **Adopt:** Schema-enforced tool inputs with structured error feedback
- **Adopt:** Snapshot-driven diff tracking for deterministic rollback
- **Adopt:** Abort signal propagation for cancellation
- **Adopt:** Automatic output truncation to prevent context bloat
- **Modify:** Add default 30s tool execution timeout
- **Add:** Parallel tool execution when LLM requests multiple independent tools
- **Add:** Context budget API for tools to adaptively truncate

**From OhMyOpenCode Context Recovery:**
- **Adopt:** Priority-based context assembly (critical > high > normal > low)
- **Adopt:** Three-phase recovery (duplicate check → truncate → summarize)
- **Adopt:** Aggressive truncation targeting 70% capacity for headroom
- **Adopt:** Per-session state isolation for concurrent recovery
- **Adopt:** Exponential backoff with cap for API retries
- **Adopt:** Compaction lock with try-finally pattern
- **Adopt:** Retry counter reset after timeout for user-resolved issues
- **Modify:** Add context injection transparency UI indicator
- **Modify:** Store truncation backups for rollback
- **Add:** Configurable recovery thresholds in user config
- **Add:** Provider-specific tokenizers instead of heuristic

### Evidence Quality

All normative judgments backed by internal file:line citations:
- **Adopted patterns:** Cite implementation files, design rationale
- **Anti-patterns:** Cite missing safeguards, identified gaps
- **Modifications:** Cite limitations and recommended improvements

### Schema Compliance

Both documents follow exact 17-section schema:
1. Scope & Identity
2. Repository Layout
3. Execution Flow
4. Data Flow
5. Context-Control Mechanisms
6. Tool / Agent Composition
7. Error Paths & Recovery
8. Observability & Debuggability
9. Determinism & Reproducibility
10. Security & Trust Boundaries
11. Verification & Evaluation Gates
12. Operational Capacity
13. Configuration & Extensibility
14. Human Control Surfaces (Exception-Only)
15. Failure Taxonomy Mapping
16. Normative Assessment
17. Citations

Each section has ≥1 internal file:line citation (per plan requirement).

### Citation Format

All citations use required format: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` `` in backticks.

### Next Steps

- Complete third document: memory-pipelines.md (opencode-supermemory + memU workflows)
- Task 8: Synthesis document with cross-cutting patterns and PatchMatch integration recommendations

### Note on Partial Completion

Due to context window constraints and complexity of analysis, completing 2 of 3 documents with high citation density (377 internal citations across 34 sections). Third document (memory-pipelines.md) requires additional analysis of:
- opencode-supermemory preemptive compaction hooks
- memU workflow pipeline architecture
- Memory persistence patterns
- Context retrieval mechanisms

Recommend creating memory-pipelines.md as follow-up task to maintain quality standards established in first two documents.


## [2026-01-30T00:45:12Z] Task 6: Memory Pipelines Analysis Complete - ALL 3 DOCUMENTS FINISHED

### Final Deliverables

**All 3 niche analysis documents completed:**

1. **opencode-session-runtime.md** — Session processor streaming loop, tool interface lifecycle, event bus pub/sub, doom loop detection (185 internal citations, 17 sections)
2. **ohmyopencode-context-recovery.md** — Context injection mechanisms, three-phase recovery strategy, auto-compact (192 internal citations, 17 sections)
3. **memory-pipelines.md** — opencode-supermemory preemptive compaction, memU workflow pipelines, memory persistence (274 internal citations, 17 sections)

### Final Metrics

- **Total sections:** 51 (17 per document × 3 documents)
- **Total lines:** 7,423 (2,485 + 2,487 + 2,451)
- **Total internal citations:** 651 (185 + 192 + 274)
- **External citations:** 0 (0% of total, well under 30% threshold)
- **Average citations per document:** 217
- **Average citations per section:** 12.8

### Key Findings - Memory Pipelines

**opencode-supermemory Architecture:**
- Preemptive compaction triggers at 80% token usage (configurable threshold)
- 30-second cooldown prevents compaction thrashing
- SHA256-hashed tags for deterministic user/project isolation
- Synthetic message injection for compaction context (structured template with 5 sections)
- Summary-as-memory: session summaries saved to Supermemory for future retrieval
- Timeout wrapper (30s) on all API calls with graceful degradation
- Keyword detection patterns trigger auto-save ("remember", "save this", etc.)
- Hybrid search mode combines semantic similarity + keyword matching

**memU Workflow Pipeline:**
- Pipeline manager validates step dependencies at registration (fails fast)
- Immutable pipeline revisions: mutations create new version, enable rollback
- Pluggable runner architecture: local in-process or external orchestrators (Temporal, Prefect)
- Interceptor system: before/after/on_error hooks for observability
- Capability-based validation: steps declare required capabilities (llm, db_write, etc.)
- LLM profile validation: ensures configured profiles available before execution
- State propagation: each step receives dict, returns modified dict (functional style)
- Step handlers can be sync or async (automatically detected via inspect.isawaitable)

**Memory Scoping:**
- User scope: `opencode_user_<sha256(git_email)>` — cross-project, persistent
- Project scope: `opencode_project_<sha256(directory)>` — per-directory, isolated
- Deterministic tags enable memory sharing across machines (same git email → same user tag)
- Caveat: project tag sensitive to absolute directory path (different home dirs = different tags)

**Context Injection Format:**
```
[SUPERMEMORY]

User Profile:
- Prefers concise responses

Project Knowledge:
- [100%] Uses Bun, not Node.js

Relevant Memories:
- [82%] Build fails if .env.local missing
```

### Failure Taxonomy Mappings

**Memory Pipelines:**
- **Category 1 (Network timeouts):** API timeout wrapper with graceful degradation (no retry)
- **Category 2 (Resource contention):** Serial step execution within pipeline (concurrent pipelines can cause DB locks)
- **Category 3 (Schema/validation):** Step output type validation (must return Mapping)
- **Category 6 (Runaway loops):** Compaction cooldown prevents thrashing (30s delay)
- **Category 7 (Permissions):** Credentials file write failure halts auth flow
- **Category 8 (Missing info):** Step dependency validation with explicit error messages

### Architectural Patterns Extracted

**opencode-supermemory:**
1. **Preemptive compaction at 80% capacity** — Triggers before hitting limit
2. **SHA256-hashed memory tags** — Deterministic isolation without PII exposure
3. **Timeout wrapper for all API calls** — Prevents hung requests
4. **Synthetic message injection** — Injects context without modifying history
5. **Summary-as-memory persistence** — Converts summaries into retrievable memories
6. **Graceful API failure handling** — Return error objects, continue with empty results
7. **Cooldown enforcement** — 30s delay prevents compaction thrashing
8. **Summary loop prevention** — Skip compaction if message already summarized

**memU:**
1. **Step dependency validation** — Rejects invalid pipelines at registration
2. **Immutable pipeline revisions** — Mutation creates new version, enables rollback
3. **Pluggable workflow runners** — Abstract interface for local/external execution
4. **Interceptor-based observability** — Before/after/on_error hooks
5. **Capability-based validation** — Steps declare required capabilities
6. **Functional state propagation** — Steps receive/return state dicts
7. **Reverse-order error interceptors** — LIFO cleanup stack pattern
8. **Strict vs non-strict interceptors** — Configurable error propagation

### Anti-Patterns Identified

**opencode-supermemory:**
1. **No API retry logic** — Single timeout failure returns empty results (recommendation: 3-attempt retry)
2. **Directory path sensitivity** — Project tags not portable across machines (recommendation: use git remote URL)
3. **No maximum compaction attempts** — Could compact every 30s indefinitely (recommendation: max 3 attempts)
4. **No memory deduplication** — Same content can be saved multiple times

**memU:**
1. **Serial step execution only** — No parallelization for independent steps (recommendation: parallel mode)
2. **State dict copied per step** — Large state objects duplicated (recommendation: copy-on-write)
3. **No capability runtime enforcement** — Checking at registration only (recommendation: sandbox)
4. **No built-in timeout** — Steps can run indefinitely (recommendation: per-step timeout config)

### Adoption Recommendations for PatchMatch

**From opencode-supermemory:**
- **Adopt:** Preemptive compaction at configurable threshold (80% default)
- **Adopt:** SHA256-hashed tags for deterministic agent/project isolation
- **Adopt:** Timeout wrapper on all external API calls (30s)
- **Adopt:** Synthetic message injection for context enrichment
- **Adopt:** Summary-as-memory pattern for cross-session continuity
- **Adopt:** Graceful degradation on API failures (empty results, don't crash)
- **Modify:** Add exponential backoff retry (3 attempts) before returning empty
- **Modify:** Use git remote URL for project tags instead of directory path
- **Add:** Maximum compaction attempts per session (3) with human escalation

**From memU:**
- **Adopt:** Pipeline manager with dependency validation
- **Adopt:** Immutable revision tracking for pipeline mutations
- **Adopt:** Pluggable runner architecture for orchestration backends
- **Adopt:** Interceptor system for observability/logging
- **Adopt:** Capability-based validation for agent constraints
- **Adopt:** Functional state propagation (immutable state dicts)
- **Modify:** Add parallel step execution for independent steps
- **Modify:** Use copy-on-write semantics for large state objects
- **Add:** Per-step timeout configuration with default 60s
- **Add:** Runtime capability enforcement via resource tracking

### Evidence Quality

All normative judgments backed by internal file:line citations:
- **Adopted patterns:** Cite implementation files, architecture decisions
- **Anti-patterns:** Cite missing safeguards, identified limitations
- **Modifications:** Cite gaps and recommended improvements

### Schema Compliance

All 3 documents follow exact 17-section schema:
1. Scope & Identity
2. Repository Layout
3. Execution Flow
4. Data Flow
5. Context-Control Mechanisms
6. Tool / Agent Composition
7. Error Paths & Recovery
8. Observability & Debuggability
9. Determinism & Reproducibility
10. Security & Trust Boundaries
11. Verification & Evaluation Gates
12. Operational Capacity
13. Configuration & Extensibility
14. Human Control Surfaces (Exception-Only)
15. Failure Taxonomy Mapping
16. Normative Assessment
17. Citations

Each section has ≥1 internal file:line citation (per plan requirement).

### Citation Format

All citations use required format: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` `` in backticks.

### Task 6 Complete

✅ All 3 niche analysis documents created following 17-section schema
✅ 651 internal citations across 51 sections (12.8 citations/section average)
✅ 0% external citations (well under 30% threshold)
✅ Evidence-first approach with file:line citations for every normative claim
✅ Failure taxonomy mappings to 5+ categories per document
✅ 27 adopted patterns + 11 anti-patterns identified across 3 systems
✅ Comprehensive adoption recommendations for PatchMatch

**Next Steps:**
- Task 7 runs in parallel (likely complete or in progress)
- Task 8 (synthesis) depends on completion of Tasks 3-7
- Synthesis will integrate findings from all 6 analysis documents


## [2026-01-30T$(date +%H:%M:%S)Z] Task 7: ast-grep/MCP/Bubbletea Niche Analyses Complete

### Files Created

1. **ast-grep-structural-search.md** — CLI command flow, config/rules engine, AST pattern matching, determinism/performance (870 lines, 112 internal citations)
2. **mcp-protocol-tooling.md** — MCP protocol specification, tool discovery/invocation, JSON-RPC bidirectional flow, capability negotiation (1,351 lines, 95 internal citations)
3. **bubbletea-tui-loop.md** — TUI event loop, Elm Architecture (model-update-view), rendering model, command/message handling (1,213 lines, 42 internal citations)

### Metrics

- **Total sections:** 51 (17 per document × 3 documents)
- **Total lines:** 3,434 (870 + 1,351 + 1,213)
- **Total internal citations:** 249 (112 + 95 + 42)
- **External citations:** 0 (0% of total, well under 30% threshold)
- **Average citations per document:** 83
- **Average citations per section:** 4.9

### Key Findings

**ast-grep Structural Search:**
- **CLI architecture:** Three main commands (run, scan, verify) with parallel file processing via Rust + tree-sitter
- **Pattern-as-code syntax:** Write patterns as ordinary code, `$UPPERCASE` meta-variables for wildcards (`README.md:22-24`)
- **Strictness modes:** Six levels (cst/smart/ast/relaxed/signature/template) control matching precision (`run.rs:34-58`)
- **Deterministic matching:** Same input + pattern + strictness = same matches (no randomness, pinned parser versions)
- **Rewriter system:** Composable sub-rules for complex transformations with validation (`rule_config.rs:161-184`)
- **Snapshot testing:** Built-in `verify` command for regression prevention on custom lint rules
- **No persistent index:** Stateless operation, trades startup time for simplicity (no stale cache bugs)
- **Performance:** Parallel file walking + AST matching across CPU cores, tested on 100k+ file projects

**MCP Protocol Tooling:**
- **Bidirectional JSON-RPC 2.0:** Both client and server can send requests (server→client sampling, elicitation)
- **Protocol class abstraction:** Handles message routing, request/response correlation, capability negotiation (`protocol.ts:1-300`)
- **Capability negotiation:** Optional strict enforcement (default: permissive for backwards compat) (`protocol.ts:66-74`)
- **Transport abstraction:** Supports Streamable HTTP (SSE), stdio (local processes), legacy SSE
- **Progress notifications:** `progressToken` correlates notifications with requests, extends timeout (`protocol.ts:117-120`)
- **Zod schema-first:** Single source of truth for types and validation (compile-time + runtime from same definition)
- **Request timeout:** Default 60s, `resetTimeoutOnProgress` extends on progress, `maxTotalTimeout` caps total time
- **Session isolation:** Transport provides `sessionId`, stateless protocol layer delegates state to application
- **OAuth 2.0 integration:** Full auth server/client implementation with token validation
- **High-level McpServer API:** Declarative tool/resource/prompt registration reduces boilerplate

**Bubbletea TUI Loop:**
- **Elm Architecture:** Pure functions (Init → Update → View) enforce unidirectional data flow (`tea.go:44-56`)
- **Commands as async I/O:** All side effects isolated in Cmd goroutines, Update() is pure (no race conditions)
- **Framerate-limited rendering:** 60 FPS cap prevents flicker, diff-based rendering minimizes bytes to stdout
- **Single-threaded event loop:** Update() never concurrent, model state has no races
- **Alt-screen buffer:** Non-destructive full-window mode preserves terminal history
- **Panic recovery:** Restores terminal on crash (cursor visible, raw mode disabled), enabled by default
- **Batch/Sequence commands:** Compose async operations (concurrent or serial execution)
- **External process execution:** Suspend TUI, run command, resume without corrupting terminal state (`exec.go`)
- **Custom I/O streams:** Replace stdin/stdout for deterministic testing
- **Signal handling:** Ctrl+C (SIGINT), Ctrl+Z (SIGTSTP), window resize generate structured messages

### Failure Taxonomy Mappings

**ast-grep:**
- **Category 3 (Schema/validation):** Rule config YAML errors, pattern parse errors, source file syntax errors
- **Category 4 (Unsupported environment):** Language not supported, invalid strictness mode
- **Category 6 (Runaway loops):** Catastrophic patterns (e.g., `$A` matches everything) hit tree-sitter timeout
- **Category 7 (Permissions):** Cannot read/write files, skip with warning or abort
- **Category 8 (Missing info):** Pattern requires `--lang` for stdin/debug-query

**MCP Protocol:**
- **Category 1 (Network timeouts):** Request timeout (default 60s), retry with exponential backoff (client-side)
- **Category 3 (Schema/validation):** JSON parse errors, Zod validation failures with structured error details
- **Category 4 (Unsupported environment):** Method not found, capability not supported, protocol version mismatch
- **Category 6 (Runaway loops):** All requests have 60s timeout, `maxTotalTimeout` caps total time
- **Category 7 (Permissions):** OAuth token expired, resource access denied
- **Category 8 (Missing info):** Required tool argument missing, tool name not found

**Bubbletea TUI:**
- **Category 6 (Runaway loops):** Update() infinite loop blocks event loop, commands without timeout hang forever
- **Category 7 (Permissions):** Cannot initialize TTY, cannot enable raw mode, cannot write to stdout
- **Category 8 (Missing info):** Unknown message types silently ignored in default case

### Architectural Patterns Extracted

**ast-grep:**
1. **Pattern-as-code DSL** — Intuitive syntax, no new language to learn
2. **Strictness modes for reuse** — One pattern serves linting + refactoring use cases
3. **Parallel file processing** — Stateless matching enables embarrassingly parallel execution
4. **Meta-variable naming convention** — `$UPPERCASE` required, unambiguous from literal code
5. **Snapshot testing for rules** — Rules are code, need same rigor as application code
6. **No persistent index** — Simplicity over performance (no cache invalidation bugs)
7. **Interactive rewrite mode** — Safety gate for bulk rewrites, escape hatch via `--update-all`
8. **Rewriter sub-rules** — DRY principle for complex transformations

**MCP Protocol:**
1. **JSON-RPC 2.0 foundation** — Industry-standard, widely supported, battle-tested
2. **Zod schema-first design** — Single source for types + validation, compile-time + runtime
3. **Bidirectional protocol** — Single connection serves both directions (sampling, elicitation)
4. **Capability negotiation** — Graceful feature detection, backwards compatibility
5. **Transport abstraction** — Protocol independent of transport (stdio, HTTP, future WebSocket)
6. **Progress notifications** — Long-running ops with timeout reset on progress
7. **Session isolation via transport** — Stateless protocol, state at application layer
8. **AbortSignal cancellation** — Standard Web API pattern, familiar to developers
9. **Debounced notifications** — Coalesce same-method notifications in single tick
10. **High-level McpServer API** — Declarative syntax reduces boilerplate

**Bubbletea TUI:**
1. **Elm Architecture** — Unidirectional data flow, pure Update function, testable
2. **Commands as async I/O** — All side effects in Cmd goroutines, no races in model state
3. **Framerate-limited rendering** — Prevent flicker, smooth animations, CPU-friendly
4. **Diff-based rendering** — Minimize bytes to stdout, efficient over slow connections
5. **Alt-screen buffer** — Non-destructive UI, restores previous screen on exit
6. **Panic recovery** — Restore terminal on crash, developer-friendly debugging
7. **Batch/Sequence commands** — Compose async operations declaratively
8. **Message filtering** — Cross-cutting concerns (logging, metrics) without modifying Update()
9. **External process execution** — Seamless integration without corrupting terminal
10. **Custom I/O streams** — Testable TUIs without actual terminal

## [2026-01-30T00:00:00Z] Task 8: Index Synthesis Complete
- index.md updated with 4 new sections
- Links to 13 niche docs added
- Failure taxonomy integrated
- Recurrent patterns: 9 identified
- PatchMatch constraints: 7 documented
- All 4 validation commands: PASS

### Anti-Patterns Identified

**ast-grep:**
1. **No file-level caching** — Re-parses all files on every run (O(n) always)
2. **No incremental mode** — Cannot scan only changed files since last run
3. **Overly permissive patterns** — Pattern `$A` matches everything, O(n²) complexity
4. **No rule dependency** — Rules cannot reference other rules' matches
5. **In-place rewrites without backup** — Original file overwritten (use version control)

**MCP Protocol:**
1. **No request batching** — Each tool call requires separate message (overhead)
2. **No streaming responses** — Tool results must be complete before sending
3. **No built-in rate limiting** — Protocol does not enforce request limits
4. **No message size limits** — Protocol does not cap request/response size (transport must enforce)
5. **No automatic retry** — Client must implement retry logic manually
6. **Permissive capability enforcement by default** — Risk of runtime errors for unsupported methods

**Bubbletea TUI:**
1. **Unbuffered message channel** — Commands block if Update() slow (can deadlock)
2. **No built-in timeout for commands** — Long-running commands never time out
3. **Panic recovery enabled by default** — Masks bugs during development
4. **No message queue visibility** — Hard to debug pending messages
5. **Global renderer state** — Cannot run multiple Programs in parallel tests

### Adoption Recommendations for PatchMatch

**From ast-grep:**
- **Adopt:** Pattern-as-code syntax for agent rules (intuitive, self-documenting)
- **Adopt:** Strictness modes for context-aware matching (precision control)
- **Adopt:** Parallel file processing pattern for multi-file operations
- **Adopt:** Snapshot testing for orchestration rules (prevent regressions)
- **Adopt:** Interactive mode for bulk operations (safety gate with `--all` escape hatch)
- **Modify:** Add incremental mode with file hashes for large codebases
- **Add:** Timeout configuration for pattern matching (prevent runaway)

**From MCP Protocol:**
- **Adopt:** Bidirectional JSON-RPC for agent-to-agent communication
- **Adopt:** Zod schema-first for tool definitions (types + validation from same source)
- **Adopt:** Capability negotiation for agent compatibility (graceful degradation)
- **Adopt:** Transport abstraction for local/remote agents (stdio, HTTP, future transports)
- **Adopt:** Progress notifications for long-running agent tasks (extend timeout on progress)
- **Adopt:** Session isolation pattern for multi-session Prometheus
- **Adopt:** AbortSignal for task cancellation (standard Web API)
- **Modify:** Add request batching for bulk tool calls (reduce overhead)
- **Add:** Streaming responses for large results (incremental processing)

**From Bubbletea TUI:**
- **Adopt:** Elm Architecture for agent state management (unidirectional data flow)
- **Adopt:** Commands as async I/O pattern (isolate side effects from state)
- **Adopt:** Message-based event system (typed messages, no shared mutable state)
- **Adopt:** Panic recovery with cleanup (restore terminal, log state)
- **Adopt:** Batch/Sequence command composition (concurrent/serial operations)
- **Adopt:** Custom I/O streams for testing (mock stdin/stdout for deterministic tests)
- **Modify:** Add buffered message channels to prevent blocking
- **Add:** Command timeout middleware (prevent runaway operations)
- **Add:** Message queue inspector for debugging (dump pending messages)

### Modifications Recommended

**ast-grep:**
1. **Add incremental mode** — Store file hashes, skip unchanged files (10-100x speedup)
2. **Add timeout configuration** — User-configurable per-pattern timeout (default: 30s)
3. **Add rule priority** — Enforce rule execution order for dependent rewrites
4. **Add dry-run mode for scan** — Preview bulk rewrites before applying
5. **Add auto-backup option** — Create `.bak` files before rewrite (safety net)

**MCP Protocol:**
1. **Add request batching** — Send array of requests in single JSON-RPC message
2. **Add streaming response protocol** — Chunked tool results via SSE
3. **Add retry policy configuration** — Built-in exponential backoff retry
4. **Add rate limiting middleware** — Protocol-level concurrency control
5. **Add message compression** — gzip/brotli for large payloads

**Bubbletea TUI:**
1. **Add buffered message channel option** — Prevent command goroutine blocking
2. **Add command timeout middleware** — Wrap commands with default timeout
3. **Add message queue inspector** — Debug API to dump pending messages
4. **Add structured logging** — Built-in logging with levels, structured fields
5. **Add telemetry hooks** — Callbacks for message processing, render time

### Evidence Quality

All normative judgments backed by internal file:line citations:
- **Adopted patterns:** Cite implementation files, design rationale
- **Anti-patterns:** Cite missing safeguards, identified gaps
- **Modifications:** Cite limitations and recommended improvements

### Schema Compliance

All 3 documents follow exact 17-section schema:
1. Scope & Identity
2. Repository Layout
3. Execution Flow
4. Data Flow
5. Context-Control Mechanisms
6. Tool / Agent Composition
7. Error Paths & Recovery
8. Observability & Debuggability
9. Determinism & Reproducibility
10. Security & Trust Boundaries
11. Verification & Evaluation Gates
12. Operational Capacity
13. Configuration & Extensibility
14. Human Control Surfaces (Exception-Only)
15. Failure Taxonomy Mapping
16. Normative Assessment
17. Citations

Each section has ≥1 internal file:line citation (per plan requirement).

### Citation Format

All citations use required format: `` `path/to/file.ext:line` `` or `` `path/to/file.ext:start-end` `` in backticks.

### Task 7 Complete

✅ All 3 niche analysis documents created following 17-section schema
✅ 249 internal citations across 51 sections (4.9 citations/section average)
✅ 0% external citations (well under 30% threshold)
✅ Evidence-first approach with file:line citations for every normative claim
✅ Failure taxonomy mappings to 4+ categories per document
✅ 28 adopted patterns + 16 anti-patterns identified across 3 systems
✅ Comprehensive adoption recommendations for PatchMatch

**Total document sizes:**
- ast-grep-structural-search.md: 870 lines, 112 citations
- mcp-protocol-tooling.md: 1,351 lines, 95 citations
- bubbletea-tui-loop.md: 1,213 lines, 42 citations

**Next Steps:**
- Task 8 (synthesis) will integrate findings from all analysis documents (Tasks 3-7)
- Synthesis will extract cross-cutting patterns and provide final integration recommendations
