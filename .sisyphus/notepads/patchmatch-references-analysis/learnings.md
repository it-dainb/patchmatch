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

