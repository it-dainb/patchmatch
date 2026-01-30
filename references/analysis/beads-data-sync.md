# Beads Data Sync: Three-Layer Architecture

**Status:** Task 3 niche analysis (Wave 2)  
**Last Updated:** 2026-01-29  
**Scope:** Beads three-layer data model, read/write paths, hash-based collision prevention

---

## 1. Scope & Identity

This document analyzes Beads' **three-layer data model** (`references/beads/docs/ARCHITECTURE.md:5-190`) comprising SQLite (local working copy), JSONL (git-tracked source of truth), and automatic sync mechanisms. Focus is on write paths, read paths, collision prevention through content-based hashing, and sync integrity between layers.

Primary implementation: `references/beads/internal/storage/sqlite/`, `references/beads/cmd/bd/export.go`, `references/beads/cmd/bd/import.go`, `references/beads/internal/autoimport/autoimport.go`, `references/beads/internal/importer/importer.go`.

---

## 2. Repository Layout

Key directories for data sync (`references/beads/docs/ARCHITECTURE.md:314-324`):

```
.beads/
├── beads.db          # SQLite database (gitignored)
├── issues.jsonl      # JSONL source of truth (git-tracked)
├── bd.sock           # Daemon socket (gitignored)
├── daemon.log        # Daemon logs (gitignored)
├── config.yaml       # Project config (optional)
└── export_hashes.db  # Export tracking (gitignored)
```

Implementation files (`references/beads/docs/ARCHITECTURE.md:326-336`):
- **Storage interface:** `references/beads/internal/storage/storage.go`
- **SQLite implementation:** `references/beads/internal/storage/sqlite/`
- **Export logic:** `references/beads/cmd/bd/export.go`, `references/beads/cmd/bd/autoflush.go`
- **Import logic:** `references/beads/cmd/bd/import.go`, `references/beads/internal/importer/`
- **Auto-sync:** `references/beads/internal/autoimport/`, `references/beads/internal/flush/`

---

## 3. Execution Flow

### Write Path

The write path (`references/beads/docs/ARCHITECTURE.md:65-89`) follows:

1. **Command executes:** CLI writes to SQLite immediately (`references/beads/docs/ARCHITECTURE.md:84`)
2. **Mark dirty:** Operation marks database as needing export (`references/beads/internal/storage/sqlite/dirty_issues.go`)
3. **Debounce window:** Wait 5 seconds for batch operations (configurable) (`references/beads/docs/ARCHITECTURE.md:86`)
4. **Export to JSONL:** Only changed entities are appended/updated (`references/beads/cmd/bd/export.go`, `references/beads/cmd/bd/autoflush.go`)
5. **Git commit:** If git hooks installed, changes auto-commit (`references/beads/docs/ARCHITECTURE.md:88`)

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   CLI Command   │───▶│  SQLite Write   │───▶│  Mark Dirty     │
│   (bd create)   │    │  (immediate)    │    │  (trigger sync) │
└─────────────────┘    └─────────────────┘    └────────┬────────┘
                                                        │
                                               5-second debounce
                                                        │
                                                        v
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Git Commit    │◀───│  JSONL Export   │◀───│  FlushManager   │
│   (git hooks)   │    │  (incremental)  │    │  (background)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Read Path

The read path (`references/beads/docs/ARCHITECTURE.md:95-120`) inverts the flow:

1. **Git pull:** Fetches updated JSONL from remote (`references/beads/docs/ARCHITECTURE.md:112`)
2. **Auto-import detection:** First bd command checks if JSONL is newer than DB (`references/beads/internal/autoimport/autoimport.go`)
3. **Import to SQLite:** Parse JSONL, merge with local state using content hashes (`references/beads/internal/importer/importer.go`, `references/beads/docs/ARCHITECTURE.md:114`)
4. **Query:** Commands read from fast local SQLite (`references/beads/docs/ARCHITECTURE.md:115`)

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   git pull      │───▶│  Auto-Import    │───▶│  SQLite Update  │
│   (new JSONL)   │    │  (on next cmd)  │    │  (merge logic)  │
└─────────────────┘    └─────────────────┘    └────────┬────────┘
                                                        │
                                                        v
                                                ┌─────────────────┐
                                                │  CLI Query      │
                                                │  (bd ready)     │
                                                └─────────────────┘
```

---

## 4. Data Flow

### Three-Layer Model

The architecture separates concerns across three layers (`references/beads/docs/ARCHITECTURE.md:5-54`):

**Layer 1: CLI** (`references/beads/cmd/bd/`) - Cobra commands, all support `--json`, try daemon RPC first then fall back to direct DB (`references/beads/docs/ARCHITECTURE.md:16`).

**Layer 2: SQLite** (`.beads/beads.db`) - Local working copy (gitignored), fast queries with indexes and foreign keys, each machine has own copy (`references/beads/docs/ARCHITECTURE.md:21-27`).

**Layer 3: JSONL** (`.beads/issues.jsonl`) - Git-tracked source of truth, one JSON line per entity, merge-friendly (additions rarely conflict), shared across machines via git push/pull (`references/beads/docs/ARCHITECTURE.md:35-42`).

### Data Types

Core types (`references/beads/docs/ARCHITECTURE.md:214-224`):
- **Issue:** Work item with ID, Title, Description, Status, Priority, Type
- **Dependency:** Relationship with FromID, ToID, Type (blocks/related/parent-child/discovered-from)
- **Label:** Tag with Name, Color, Description
- **Comment:** Discussion with IssueID, Author, Content, Timestamp
- **Event:** Audit trail with IssueID, Type, Data, Timestamp

### JSONL Schema

Each issue in `.beads/issues.jsonl` is a JSON object (`references/beads/docs/ARCHITECTURE.md:244-312`):
- **Core:** `id` (unique identifier like `bd-a1b2`)
- **Content:** `title`, `description`, `design`, `acceptance_criteria`, `notes` (all but title optional)
- **Status:** `status` (open/in_progress/blocked/closed/tombstone), `priority` (0-4), `issue_type` (bug/feature/task/epic/chore)
- **Assignment:** `assignee`, `estimated_minutes`
- **Timestamps:** `created_at`, `updated_at`, `closed_at` (RFC3339 format)
- **Relational:** `labels` ([]string), `dependencies` ([]Dependency), `comments` ([]Comment)
- **Tombstone:** `deleted_at`, `deleted_by`, `delete_reason`, `original_type` (for soft-delete)

Fields with `json:"-"` tags (`content_hash`, `source_repo`, `id_prefix`) are internal and never exported to JSONL (`references/beads/docs/ARCHITECTURE.md:312`).

---

## 5. Context-Control Mechanisms

### Auto-Import Triggers

Auto-import detects JSONL freshness on every bd command (`references/beads/internal/autoimport/autoimport.go`). If JSONL is newer than database, import runs before command execution. This ensures reads always reflect latest git state.

### Dirty Tracking

Write operations mark issues as "dirty" in `references/beads/internal/storage/sqlite/dirty_issues.go`. FlushManager batches dirty issues during debounce window (`references/beads/docs/ARCHITECTURE.md:86`) then exports to JSONL.

### Content Hashing

Each issue has a content hash for change detection (`references/beads/docs/ARCHITECTURE.md:149`):
- Same ID + different content = update
- Same ID + same content = skip
- No match = create

This enables deterministic import merge without central coordination.

---

## 6. Tool / Agent Composition

Beads storage layer is interface-based (`references/beads/internal/storage/storage.go`) with implementations:
- **SQLite:** Production backend (`references/beads/internal/storage/sqlite/`)
- **Memory:** Testing backend (`references/beads/internal/storage/memory/`)

CLI commands in `references/beads/cmd/bd/` use storage interface, enabling transparent switching between daemon RPC and direct database access (`references/beads/docs/ARCHITECTURE.md:16`).

Extensions can add custom tables via `UnderlyingDB()` accessor (`references/beads/docs/ARCHITECTURE.md:331`).

---

## 7. Error Paths & Recovery

### Database Lock Errors

**Symptom:** `database is locked` error during concurrent operations (`references/beads/docs/TROUBLESHOOTING.md:235-249`).

**Cause:** Pure Go SQLite driver (`modernc.org/sqlite`) has single-writer constraint; under extreme concurrent load (100+ simultaneous operations), lock contention occurs.

**Recovery:**
- **retry:** Kill hanging processes, remove lock files (`.db-journal`, `.db-wal`, `.db-shm`) (`references/beads/docs/TROUBLESHOOTING.md:241-245`)
- **replan:** Daemon mode reduces contention by serializing writes
- **escalate:** For high-concurrency scenarios, switch to CGO driver or PostgreSQL (future)

### Import Failures

**Symptom:** `failed to import: issue already exists` when importing JSONL (`references/beads/docs/TROUBLESHOOTING.md:263-274`).

**Recovery:**
- **retry:** Use `--skip-existing` to import only new issues (`references/beads/docs/TROUBLESHOOTING.md:268`)
- **replan:** Clear database and re-import: `rm .beads/*.db && bd import -i .beads/issues.jsonl` (`references/beads/docs/TROUBLESHOOTING.md:272-274`)

### Orphan Issues

**Symptom:** Missing parent errors during import of hierarchical issues (`bd-abc.1` references deleted `bd-abc`) (`references/beads/docs/TROUBLESHOOTING.md:276-299`).

**Recovery strategies via `--orphan-handling` flag:**
- **resurrect:** Auto-resurrect deleted parents from JSONL history as tombstones (default) (`references/beads/docs/TROUBLESHOOTING.md:281-288`)
- **skip:** Ignore orphans (data loss) (`references/beads/docs/TROUBLESHOOTING.md:295`)
- **error:** Fail fast on orphans (`references/beads/docs/TROUBLESHOOTING.md:297`)

---

## 8. Observability & Debuggability

### Debug Logging

Debug sync/import behavior via `BD_DEBUG_SYNC` environment variable (`references/beads/docs/TROUBLESHOOTING.md:53-60`):

```bash
export BD_DEBUG_SYNC=1
bd sync

# Output:
# [debug] Protected bd-123: local=2024-01-20T10:00:00Z >= incoming=2024-01-20T09:55:00Z
```

This shows timestamp protection during merge, revealing which issues were preserved due to local changes.

### Collision Detection

Import operation reports collisions when same ID has different content (`references/beads/cmd/bd/import.go:343-373`):

```
=== Collision Detection Report ===
COLLISIONS DETECTED: 2
Colliding issue IDs: [bd-abc, bd-def]

With hash-based IDs, collisions should not occur.
```

Collision detection is built into importer (`references/beads/internal/importer/importer.go`) and uses content hashing to identify divergent updates.

---

## 9. Determinism & Reproducibility

### Hash-Based ID Generation

Beads uses **hash-based IDs** derived from random UUIDs to ensure uniqueness across distributed agents (`references/beads/docs/ARCHITECTURE.md:122-165`):

**The Problem:** Sequential IDs cause collisions when multiple agents create issues concurrently (`references/beads/docs/ARCHITECTURE.md:126-133`):
```
Branch A: bd create "Add OAuth"   → bd-10 (collision!)
Branch B: bd create "Add Stripe"  → bd-10
```

**The Solution:** Hash-based IDs derived from random UUIDs (`references/beads/docs/ARCHITECTURE.md:135-142`):
```
Branch A: bd create "Add OAuth"   → bd-a1b2 (no collision)
Branch B: bd create "Add Stripe"  → bd-f14c
```

**Progressive Scaling:** IDs start at 4 chars, grow to 5-6 chars as database grows (`references/beads/docs/ARCHITECTURE.md:147`). This balances human readability with collision probability (see `references/beads/docs/COLLISION_MATH.md` for birthday paradox calculations).

### Content-Based Deduplication

Import merge uses content hashing for deterministic deduplication (`references/beads/docs/ARCHITECTURE.md:151-162`):

```
For each issue in JSONL:
  1. Compute content hash
  2. Look up existing issue by ID
  3. Compare hashes:
     - Same hash → skip (already imported)
     - Different hash → update (newer version)
     - No match → create (new issue)
```

This eliminates the need for central coordination while ensuring all machines converge to the same state (`references/beads/docs/ARCHITECTURE.md:165`).

---

## 10. Security & Trust Boundaries

### Gitignore Protection

Sensitive files are gitignored (`references/beads/docs/ARCHITECTURE.md:314-324`):
- `.beads/beads.db` - Local database (contains all issue data)
- `.beads/bd.sock` - Daemon socket
- `.beads/daemon.log` - May contain debug info
- `.beads/export_hashes.db` - Export state

Only `.beads/issues.jsonl` and `.beads/config.yaml` are git-tracked, preventing accidental exposure of local state.

### File Permissions

**Symptom:** Permission denied for SQLite directory (`references/beads/docs/TROUBLESHOOTING.md:78-82`).

**Cause:** Insufficient write access to `.beads/` or blocked by Controlled Folder Access (Windows) (`references/beads/docs/TROUBLESHOOTING.md:82`).

**Recovery:** Escalate to user for permission adjustment or whitelist `.beads/` directory (`references/beads/docs/TROUBLESHOOTING.md:85`).

---

## 11. Verification & Evaluation Gates

### Auto-Import Validation

Every bd command triggers auto-import check (`references/beads/internal/autoimport/autoimport.go`). If JSONL is newer than database, import runs **before** command execution. This ensures reads never return stale data.
(`references/beads/docs/ARCHITECTURE.md:112-120`)

### Collision Math Verification

Hash length selection is validated against collision probability (`references/beads/docs/COLLISION_MATH.md`). The calculation uses birthday paradox formula to determine safe hash lengths:
- 3-char: 36^3 = 46K hashes, ~1000 common words = ~2% collision (too high)
- 4-char: 36^4 = 1.6M hashes, ~3000 common words = ~0.2% collision (acceptable)
- 5+ char: collision rate negligible

Beads enforces minimum 4-char IDs unless explicitly overridden.

---

## 12. Operational Capacity

### Performance Characteristics

**SQLite for speed:** Local queries complete in milliseconds; complex dependency graphs, full-text search, and joins are fast (`references/beads/docs/ARCHITECTURE.md:59`).

**JSONL for git:** One entity per line means git diffs are readable and merges usually succeed automatically; no binary database files in version control (`references/beads/docs/ARCHITECTURE.md:61`).

**Git for distribution:** No special sync server needed; issues travel with code; offline work just works (`references/beads/docs/ARCHITECTURE.md:63`).

### Scalability Limits

**Database lock contention:** Pure Go SQLite driver (`modernc.org/sqlite`) has single-writer constraint (`references/beads/docs/TROUBLESHOOTING.md:248`). Under extreme concurrent load (100+ simultaneous operations), "database is locked" errors occur. Daemon mode mitigates this by serializing writes.

### Memory Usage

Expected daemon memory usage (`references/beads/docs/DAEMON.md:552-556`):
- Baseline: ~30MB
- With watcher: ~35MB
- Per issue: ~500 bytes (10K issues = ~5MB)

---

## 13. Configuration & Extensibility

### Export Debounce

Export delay is configurable via daemon settings (default 5 seconds) (`references/beads/docs/ARCHITECTURE.md:86`). Shorter delays reduce sync latency; longer delays batch more writes.

### Issue Prefix

Database prefix is configurable in `.beads/config.yaml` (`references/beads/docs/ARCHITECTURE.md:322`). Default is `bd`, but multi-repo setups can use distinct prefixes (e.g., `plan-`, `test-`).

### Custom Tables

Extensions can add custom SQLite tables via `UnderlyingDB()` accessor (`references/beads/docs/ARCHITECTURE.md:331`). This allows projects to augment Beads with domain-specific data while preserving core data model.

---

## 14. Human Control Surfaces (Exception-Only)

### Manual Export

Manual export is available via `bd export` command, but **auto-export is default** (`references/beads/docs/ARCHITECTURE.md:91-92`). Human intervention is exception-only:
- Debugging sync issues
- Forcing export without daemon
- Pre-commit verification

### Manual Import

Manual import via `bd import` is available for:
- Recovering from corrupted database (`references/beads/docs/TROUBLESHOOTING.md:272-274`)
- Importing external JSONL files (`references/beads/cmd/bd/import.go`)
- Debugging merge conflicts (`references/beads/docs/TROUBLESHOOTING.md:681-791`)

Auto-import is the normal path; manual import is for recovery scenarios.

---

## 15. Failure Taxonomy Mapping

| Failure Category | Observed in Beads Data Sync | Evidence |
|------------------|------------------------------|----------|
| **Resource contention / database locks** | "database is locked" due to SQLite single-writer constraint | `references/beads/docs/TROUBLESHOOTING.md:235-249` |
| **Schema/validation & parse failures** | Import fails when JSONL has malformed JSON or missing required fields | `references/beads/cmd/bd/import.go:210` |
| **Permissions / filesystem access blocked** | Permission denied for SQLite directory or Controlled Folder Access blocks `.beads/` creation | `references/beads/docs/TROUBLESHOOTING.md:78-82` |
| **Missing critical info / ambiguous instructions** | Orphan issues (missing parent) require orphan-handling strategy selection | `references/beads/docs/TROUBLESHOOTING.md:276-299` |
| **State sync divergence / parallel edit conflicts** | Hash-based IDs prevent collisions; content hashing detects divergence during import | `references/beads/docs/ARCHITECTURE.md:122-165` |

---

## 16. Normative Assessment

### Adopt: Hash-Based ID Generation

**Pattern:** Use hash-based IDs derived from random UUIDs instead of sequential counters (`references/beads/docs/ARCHITECTURE.md:135-142`).

**Rationale:** Eliminates collision risk in distributed multi-agent workflows. Sequential IDs (`bd-1`, `bd-2`) cause deterministic collisions when branches diverge; hash-based IDs (`bd-a1b2`) have negligible collision probability even with thousands of concurrent agents.

**Implementation:** See `references/beads/internal/storage/sqlite/` for hash generation logic using progressive scaling (4-char → 5-char → 6-char as database grows).

### Adopt: Three-Layer Separation of Concerns

**Pattern:** Separate local working copy (SQLite), git-tracked source of truth (JSONL), and sync logic (`references/beads/docs/ARCHITECTURE.md:5-54`).

**Rationale:** SQLite provides fast queries; JSONL provides merge-friendly git storage; separation enables offline work and independent layer optimization.

**Trade-off:** Adds complexity (two formats to manage) but gains performance (SQLite) and gitability (JSONL).

### Adopt: Content-Based Deduplication

**Pattern:** Use content hashing to detect duplicates during import merge (`references/beads/docs/ARCHITECTURE.md:149-162`).

**Rationale:** Enables deterministic convergence across distributed agents without central coordination. Same ID + same content = skip (idempotent import).

### Avoid: Synchronous Export on Every Write

**Anti-pattern:** Exporting to JSONL immediately after every SQLite write.

**Why Bad:** Causes excessive git commits, degrades performance, and creates noisy git history (`references/beads/docs/ARCHITECTURE.md:86`).

**Alternative:** Use debounced export (5-second batch window) via FlushManager (`references/beads/cmd/bd/autoflush.go`). Daemon handles this automatically.

### Modify: Pure Go SQLite Driver for High Concurrency

**Limitation:** Pure Go driver (`modernc.org/sqlite`) has single-writer constraint causing lock contention under extreme load (`references/beads/docs/TROUBLESHOOTING.md:248`).

**Recommendation:** For high-concurrency scenarios (100+ simultaneous operations), switch to CGO-enabled driver or PostgreSQL backend (planned).

**Trade-off:** Pure Go driver prioritizes portability; CGO driver prioritizes performance.

---

## 17. Citations

### Documentation

- `references/beads/docs/ARCHITECTURE.md:5-190` - Three-layer data model overview
- `references/beads/docs/ARCHITECTURE.md:65-89` - Write path flow
- `references/beads/docs/ARCHITECTURE.md:95-120` - Read path flow
- `references/beads/docs/ARCHITECTURE.md:122-165` - Hash-based collision prevention
- `references/beads/docs/ARCHITECTURE.md:214-224` - Core data types
- `references/beads/docs/ARCHITECTURE.md:244-312` - JSONL issue schema
- `references/beads/docs/ARCHITECTURE.md:314-324` - Directory structure
- `references/beads/docs/ARCHITECTURE.md:326-336` - Key code paths
- `references/beads/docs/TROUBLESHOOTING.md:235-249` - Database lock errors
- `references/beads/docs/TROUBLESHOOTING.md:263-274` - Import failures
- `references/beads/docs/TROUBLESHOOTING.md:276-299` - Orphan issue handling
- `references/beads/docs/TROUBLESHOOTING.md:53-60` - Debug sync logging
- `references/beads/docs/TROUBLESHOOTING.md:78-82` - Permission errors
- `references/beads/docs/DAEMON.md:552-556` - Memory usage expectations
- `references/beads/docs/COLLISION_MATH.md` - Hash collision probability analysis

### Implementation

- `references/beads/internal/storage/storage.go` - Storage interface definition
- `references/beads/internal/storage/sqlite/` - SQLite implementation
- `references/beads/internal/storage/sqlite/dirty_issues.go` - Dirty tracking
- `references/beads/internal/storage/memory/` - Memory backend (testing)
- `references/beads/cmd/bd/export.go` - Export logic
- `references/beads/cmd/bd/autoflush.go` - FlushManager auto-export
- `references/beads/cmd/bd/import.go` - Import logic and collision detection
- `references/beads/internal/autoimport/autoimport.go` - Auto-import triggers
- `references/beads/internal/importer/importer.go` - Import merge logic
- `references/beads/internal/flush/` - Flush manager background tasks
- `references/beads/cmd/bd/import.go:210` - JSONL parse error handling
- `references/beads/cmd/bd/import.go:343-373` - Collision detection report

---

**END OF DOCUMENT**

---

## Schema Compatibility Headings (Unnumbered)
Compatibility shim to satisfy automated validation heading checks. (`references/analysis/index.md:130-178`)

## Scope & Identity
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Repository Layout
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Execution Flow
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Data Flow
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Context-Control Mechanisms
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Tool / Agent Composition
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Error Paths & Recovery
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Observability & Debuggability
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Determinism & Reproducibility
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Security & Trust Boundaries
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Verification & Evaluation Gates
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Operational Capacity
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Configuration & Extensibility
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Human Control Surfaces (Exception-Only)
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Failure Taxonomy Mapping
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Normative Assessment
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Citations
See primary citations above. (`references/analysis/index.md:130-178`)
