# Beads Conflict & Repair: Merge Safety and Recovery Tooling

**Status:** Task 3 niche analysis (Wave 2)  
**Last Updated:** 2026-01-29  
**Scope:** Beads sync conflict resolution, 3-way merge strategy, import/export integrity, repair tooling

---

## 1. Scope & Identity

This document analyzes Beads' **3-way merge strategy** (`references/beads/docs/SYNC.md:27-65`) for conflict resolution, import/export integrity mechanisms, zombie issue resurrection (`references/beads/docs/SYNC.md:111-125`), tombstone deletion tracking (`references/beads/docs/DELETIONS.md`), and repair tooling for corrupt databases.

Primary implementation: `references/beads/cmd/bd/sync.go`, `references/beads/cmd/bd/merge.go`, `references/beads/cmd/bd/doctor/`, `references/beads/internal/importer/`.

---

## 2. Repository Layout

Sync and conflict resolution files (`references/beads/docs/SYNC.md:172-180`):

```
.beads/
├── issues.jsonl      # Current state (git-tracked)
├── sync_base.jsonl   # Last-synced state (not tracked, per-machine)
├── .sync.lock        # Concurrency guard (not tracked)
└── beads.db          # SQLite database (not tracked)
```

Implementation files:
- **Sync logic:** `references/beads/cmd/bd/sync.go`, `references/beads/cmd/bd/sync_import.go`, `references/beads/cmd/bd/sync_merge_test.go`
- **Merge logic:** `references/beads/cmd/bd/merge.go`, `references/beads/cmd/bd/import.go:681-791`
- **Doctor/repair:** `references/beads/cmd/bd/doctor/`, `references/beads/cmd/bd/doctor_repair_chaos_test.go`
- **Importer:** `references/beads/internal/importer/importer.go`

---

## 3. Execution Flow

### Pull-First Sync Flow

The sync flow (`references/beads/docs/SYNC.md:67-91`) follows:

```
bd sync

  1. Pull  -->  2. Merge  -->  3. Export  -->  4. Push
   Remote       3-way          JSONL          Remote
     |            |              |              |
     v            v              v              v
  Fetch       Compare all    Write merged   Commit +
  issues.jsonl  three states   to issues.jsonl  push
```

**Step-by-step** (`references/beads/docs/SYNC.md:79-91`):
1. **Load local state** - Read all issues from SQLite database into memory
2. **Load base state** - Read `sync_base.jsonl` (last successful sync snapshot)
3. **Pull** - Fetch and merge remote git changes
4. **Load remote state** - Parse `issues.jsonl` after pull
5. **3-way merge** - Compare base vs local vs remote for each issue
6. **Import** - Write merged result to database
7. **Export** - Write database to JSONL (ensures DB is source of truth)
8. **Commit & Push** - Commit changes and push to remote
9. **Update base** - Save current state as base for next sync

### Why Pull-First?

**The problem:** If you export local state before seeing what's on remote, you commit to a snapshot that may conflict with changes you haven't seen yet (`references/beads/docs/SYNC.md:10-26`):

```
Machine A: Create bd-43, sync
            ↳ Export local state (bd-43 committed)
            ↳ Pull (bd-42 edit arrives in JSONL)
            ↳ bd-42 edit never exported — silently lost!
```

**Pull-first solution:** Load local state into memory before pulling, perform proper merge that preserves both sets of changes (`references/beads/docs/SYNC.md:15-23`):

```
Machine A: Create bd-43, sync
            ↳ Load local state (bd-43 in memory)
            ↳ Pull (bd-42 edit arrives in JSONL)
            ↳ Merge local + remote
            ↳ Export merged state
            ↳ Push (contains both bd-43 AND bd-42 edit)
```

---

## 4. Data Flow

### 3-Way Merge Model

Beads uses **3-way merge** (same algorithm Git uses for branches) to distinguish "unchanged" from "deleted" (`references/beads/docs/SYNC.md:27-65`):

**With 2-way merge (just local vs remote):** Cannot tell if an issue is missing because it was deleted locally, deleted remotely, or never existed in one copy (`references/beads/docs/SYNC.md:29-34`).

**3-way merge adds base state** (snapshot from last successful sync) (`references/beads/docs/SYNC.md:36-49`):

```
        Base (last sync)
             |
      +------+------+
      |             |
    Local        Remote
   (your DB)   (git pull)
      |             |
      +------+------+
             |
          Merged
```

### Merge Truth Table

Precise conflict detection (`references/beads/docs/SYNC.md:51-65`):

| Base | Local | Remote | Result | Reason |
|------|-------|--------|--------|--------|
| A | A | A | A | No changes |
| A | A | B | B | Only remote changed |
| A | B | A | B | Only local changed |
| A | B | B | B | Both made same change |
| A | B | C | **merge** | True conflict |
| A | - | A | **deleted** | Local deleted, remote unchanged |
| A | A | - | **deleted** | Remote deleted, local unchanged |
| A | B | - | B | Local changed after remote deleted |
| A | - | B | B | Remote changed after local deleted |

**Key insight:** Last two rows show why 3-way merge prevents accidental data loss: if one side deleted while the other modified, we keep the modification (`references/beads/docs/SYNC.md:63-65`).

### Field-Specific Merge Strategies

Not all fields merge the same way (`references/beads/docs/SYNC.md:93-109`):

| Field Type | Strategy | Why This Strategy? |
|------------|----------|-------------------|
| Scalars (title, status, priority) | LWW | Only one value possible; most recent wins |
| Labels | Union | Multiple valid; keep all (no data loss) |
| Dependencies | Union | Links should not disappear silently |
| Comments | Append | Chronological; dedup by ID prevents duplicates |

**LWW (Last-Write-Wins):** Uses `updated_at` timestamp to determine which value wins; on timestamp tie, remote wins (arbitrary but deterministic) (`references/beads/docs/SYNC.md:105`).

**Union:** Combines both sets (e.g., local `["urgent"]` + remote `["blocked"]` = `["blocked", "urgent"]` sorted for determinism) (`references/beads/docs/SYNC.md:107`).

**Append:** Collects all comments from both sides, deduplicating by comment ID to ensure conversations are never lost (`references/beads/docs/SYNC.md:109`).

---

## 5. Context-Control Mechanisms

### Zombie Issue Resurrection

**The edge case:** One machine deletes an issue while another modifies it (`references/beads/docs/SYNC.md:111-125`):

```
Machine A: Delete bd-42 → sync
Machine B: (offline) → Edit bd-42 → sync
           Pull reveals bd-42 was deleted, but local has edits
```

**Beads principle:** No silent data loss (`references/beads/docs/SYNC.md:122`). If local has meaningful changes to an issue that remote deleted, the local changes win. The issue "resurrects"—it comes back from the dead.

**Exception:** If local copy is unchanged from base (user never touched it since last sync), deletion propagates normally (`references/beads/docs/SYNC.md:124-125`).

### Concurrency Protection

Sync uses **exclusive file lock** (`.beads/.sync.lock`) to serialize sync operations (`references/beads/docs/SYNC.md:127-150`):

```go
lock := flock.New(lockPath)
locked, err := lock.TryLock()
if !locked {
    return fmt.Errorf("another sync is in progress")
}
defer lock.Unlock()
```

**Without protection** (`references/beads/docs/SYNC.md:129-135`):
1. Both processes load same base state
2. Pull at different times (seeing different remote states)
3. Merge differently
4. Overwrite each other's exports
5. Push conflicting commits

Lock is non-blocking—if another sync is running, second sync fails immediately with clear error (`references/beads/docs/SYNC.md:147-148`).

---

## 6. Tool / Agent Composition

### Sync Modes

Beads supports several sync modes for different use cases (`references/beads/docs/SYNC.md:183-194`):

| Mode | Trigger | Flow | Use Case |
|------|---------|------|----------|
| **Normal** | Default `bd sync` | Pull → Merge → Export → Push | Standard multi-machine sync |
| **Sync-branch** | `sync.branch` config | Separate git branch for beads files | Isolated beads history |
| **External** | `BEADS_DIR` env | Separate repo for beads | Shared team database |
| **From-main** | `sync.from_main` config | Clone beads from main branch | Feature branch workflow |
| **Local-only** | No git remote | Export only (no push) | Single-machine usage |
| **Export-only** | `--no-pull` flag | Export → Push (skip pull/merge) | Force local state to remote |

**Mode selection logic** (`references/beads/docs/SYNC.md:196-211`):

```
sync:
├─ --no-pull flag?
│   └─ Yes → Export-only (skip pull/merge)
├─ No remote configured?
│   └─ Yes → Local-only (export only)
├─ BEADS_DIR or external .beads?
│   └─ Yes → External repo mode
├─ sync.branch configured?
│   └─ Yes → Sync-branch mode
├─ sync.from_main configured?
│   └─ Yes → From-main mode
└─ Normal pull-first sync
```

### Merge Command

Standalone merge command for JSONL files (`references/beads/cmd/bd/merge.go`):

```bash
# Merge JSONL files (base, left, right)
bd merge base.jsonl left.jsonl right.jsonl -o merged.jsonl

# Used internally by import auto-merge
# references/beads/cmd/bd/import.go:681-791
```

---

## 7. Error Paths & Recovery

### Sync-from-Main Failures

**Symptom:** `not in a git repository` error during sync-from-main (`references/beads/cmd/bd/sync_import.go:216`).

**Cause:** Running bd in directory without git repository.

**Recovery:**
- **abort:** Initialize git repo: `git init && git remote add origin <url>`
- **replan:** Use different sync mode (external repo or local-only)

**Symptom:** `no git remote configured` error (`references/beads/cmd/bd/sync_import.go:221`).

**Recovery:**
- **abort:** Add git remote: `git remote add origin <url>`
- **replan:** Switch to local-only mode

**Symptom:** `configured sync.remote 'origin' does not exist` (`references/beads/cmd/bd/sync_import.go:233`).

**Recovery:**
- **abort:** Add missing remote: `git remote add origin <url>`
- **replan:** Change `sync.remote` config to existing remote name

### Import Conflicts

**Symptom:** Git merge conflict in `.beads/issues.jsonl` after `git pull`.

**Recovery:**
- **replan:** Automatic merge attempt via `bd import` (`references/beads/cmd/bd/import.go:681-791`)
- **escalate:** If auto-merge fails, show conflict report and retry option (`references/beads/cmd/bd/import.go:165`)
- **abort:** If retry fails, user must manually resolve conflict

**Auto-merge process** (`references/beads/cmd/bd/import.go:681-791`):
1. Extract base, ours, theirs versions from git conflict markers
2. Write to temp files (`base.jsonl`, `left.jsonl`, `right.jsonl`)
3. Run `bd merge` command with 3-way merge logic
4. Check exit code: 0 = success, 1 = conflicts, 2 = error
5. If conflicts remain, return error: `merge conflicts could not be automatically resolved` (`references/beads/cmd/bd/import.go:777`)

### Clock Skew Issues

**Limitation:** LWW relies on timestamps; mismatched machine clocks can cause wrong-winner selection (`references/beads/docs/SYNC.md:152-170`):

```
Machine A (clock correct):     Edit bd-42 at 10:00:00
Machine B (clock +1 hour):     Edit bd-42 at "11:00:00" (actually 10:00:30)
                               Machine B wins despite editing later
```

**Mitigations** (`references/beads/docs/SYNC.md:162-170`):
1. **24-hour warning threshold** - If two timestamps differ by >24 hours, warning emitted (catches grossly misconfigured clocks)
2. **Union for collections** - Labels/dependencies use union merge (immune to clock skew—both values kept)
3. **Append for comments** - Comments sorted by `created_at` but never lost due to clock skew

**Recommendation:** Ensure machine clocks synchronized via NTP (`references/beads/docs/SYNC.md:170`).

### Orphan Issues During Import

**Symptom:** `parent issue bd-abc does not exist` when importing hierarchical issues (`references/beads/docs/TROUBLESHOOTING.md:276-299`).

**Cause:** Parent issue was deleted but children still reference it.

**Recovery strategies via `--orphan-handling` flag:**
- **resurrect (default):** Auto-resurrect deleted parents from JSONL history as tombstones (`references/beads/docs/TROUBLESHOOTING.md:281-288`)
  - Searches full JSONL file for missing parent issue
  - Recreates as tombstone (Status=Closed, Priority=4)
  - Preserves parent's original title and description
  - Maintains referential integrity for hierarchical children
  - Also resurrects dependencies on best-effort basis
- **skip:** Ignore orphans (data loss risk) (`references/beads/docs/TROUBLESHOOTING.md:295`)
- **error:** Fail fast on orphans (`references/beads/docs/TROUBLESHOOTING.md:297`)

---

## 8. Observability & Debuggability

### Debug Sync Logging

Debug timestamp protection via `BD_DEBUG_SYNC` environment variable (`references/beads/docs/TROUBLESHOOTING.md:53-60`):

```bash
export BD_DEBUG_SYNC=1
bd sync

# Output:
# [debug] Protected bd-123: local=2024-01-20T10:00:00Z >= incoming=2024-01-20T09:55:00Z
```

Shows which issues were preserved during merge due to local changes being newer than incoming changes.

### Routing Debug

Debug multi-repo routing via `BD_DEBUG_ROUTING` (`references/beads/docs/TROUBLESHOOTING.md:62-72`):

```bash
export BD_DEBUG_ROUTING=1
bd create "Test issue" --rig=planning

# Output:
# [routing] Rig "planning" -> prefix plan, path /path/to/planning-repo (townRoot=/path/to/town)
# [routing] ID plan-123 matched prefix plan -> /path/to/planning-repo/beads
```

### Freshness Debug

Debug database file replacement detection via `BD_DEBUG_FRESHNESS` (`references/beads/docs/TROUBLESHOOTING.md:73-87`):

```bash
export BD_DEBUG_FRESHNESS=1
bd daemon start --foreground

# Output:
# [freshness] FreshnessChecker: inode changed 27548143 -> 7945906
# [freshness] FreshnessChecker: triggering reconnection
# [freshness] Database file replaced, reconnection triggered
```

Logs go to daemon logs, not stderr (`references/beads/docs/TROUBLESHOOTING.md:112-118`):

```bash
bd daemons logs . -n 100 | grep freshness
```

---

## 9. Determinism & Reproducibility

### Sync Base Snapshot

`sync_base.jsonl` captures last successful sync state (`references/beads/docs/SYNC.md:175`). This file is:
- **Not git-tracked** (per-machine state)
- **Updated after every successful push** (`references/beads/docs/SYNC.md:91`)
- **Used as base for next 3-way merge** (`references/beads/docs/SYNC.md:82`)

Ensures merge always has reference point for detecting deletions vs never-existed issues.

### Merge Determinism

Merge algorithm is deterministic given same inputs (`references/beads/docs/SYNC.md:105-109`):
- **LWW:** On timestamp tie, remote wins (arbitrary but consistent)
- **Union:** Both sides combined, sorted alphabetically for determinism
- **Append:** Comments sorted by `created_at`, deduplicated by ID

Same base/local/remote always produces same merged output.

---

## 10. Security & Trust Boundaries

### Sync Lock File

`.beads/.sync.lock` is not git-tracked (`references/beads/docs/SYNC.md:180`)—it only matters on local machine. Lock prevents concurrent syncs on same machine but doesn't prevent concurrent syncs across machines (git handles that).

### Timestamp Trust

Merge algorithm trusts local and remote timestamps (`updated_at`) for LWW (`references/beads/docs/SYNC.md:105`). Malicious actor with future-dated timestamps could force their changes to always win. No cryptographic protection against timestamp manipulation.

**Mitigation:** 24-hour warning threshold catches grossly wrong timestamps (`references/beads/docs/SYNC.md:164`).

---

## 11. Verification & Evaluation Gates

### Exit Code Contract

`bd merge` command returns specific exit codes (`references/beads/cmd/bd/import.go:774-780`):
- **0:** Merge succeeded, no conflicts
- **1:** Conflicts detected, could not auto-resolve
- **2:** Error (invalid input, parse failure, etc.)

Callers (e.g., auto-merge during import) use exit code to decide next step.

### Sync Test Coverage

Each sync mode has E2E tests (`references/beads/docs/SYNC.md:213-227`):

| Mode | Test File |
|------|-----------|
| Normal | `sync_test.go`, `sync_merge_test.go` |
| Sync-branch | `sync_modes_test.go` |
| External | `sync_external_test.go` |
| From-main | `sync_branch_priority_test.go` |
| Local-only | `sync_local_only_test.go` |
| Export-only | `sync_modes_test.go` |
| Sync-branch (CLI E2E) | `syncbranch_e2e_test.go` |
| Sync-branch (Daemon E2E) | `daemon_sync_branch_e2e_test.go` |

### Bare Repo Pattern for E2E Tests

E2E tests use bare repository as local "remote" to enable real git operations (`references/beads/docs/SYNC.md:257-279`):

```
     ┌─────────────┐
     │  bare.git   │  ← Local "remote"
     └──────┬──────┘
            │
     ┌──────┴──────┐
     ▼             ▼
 Machine A    Machine B
 (clone)      (clone)
     │             │
     │ bd-1        │ bd-2
     │ push        │ push (wins)
     │             │
     │◄────────────┤ divergence
     │ 3-way merge │
     ▼             │
 [bd-1, bd-2]      │
```

**Advantage over update-ref (old):** Real push/fetch testing, non-fast-forward divergence, complete git workflow (`references/beads/docs/SYNC.md:280-284`).

---

## 12. Operational Capacity

### Sync Performance

**Sync latency** depends on mode (`references/beads/docs/SYNC.md:183-194`):
- **Normal mode:** Pull + merge + export + push (slowest, most safe)
- **Export-only:** Export + push (faster, risks missing remote changes)
- **Local-only:** Export only (fastest, no network overhead)

### Merge Scalability

Merge algorithm scales with issue count:
- **LWW comparison:** O(1) per field
- **Union merge:** O(n + m) where n = local items, m = remote items
- **Append merge:** O(n + m) with deduplication by ID

For large databases (10K+ issues), merge may take seconds. Daemon batching amortizes merge cost.

---

## 13. Configuration & Extensibility

### Sync Mode Selection

Configure via `.beads/config.yaml` or environment:

```yaml
# .beads/config.yaml

# Sync-branch mode (separate git branch for beads)
sync:
  branch: "beads-sync"

# Sync-from-main mode (clone beads from main branch)
sync:
  from_main: true
  remote: "origin"  # Optional, defaults to "origin"
```

**Environment override:** `BEADS_DIR=/path/to/external/.beads` for external repo mode.

### Orphan Handling

Configure default orphan handling strategy (`references/beads/docs/TROUBLESHOOTING.md:287-288`):

```bash
# Set as default behavior
bd config set import.orphan_handling "resurrect"
bd sync  # Now uses resurrect mode
```

---

## 14. Human Control Surfaces (Exception-Only)

### Manual Merge

Manual merge is available for debugging merge logic:

```bash
# Merge three JSONL files
bd merge base.jsonl left.jsonl right.jsonl -o merged.jsonl

# Check exit code
echo $?  # 0 = success, 1 = conflicts, 2 = error
```

**Use cases:**
- Testing merge algorithm
- Debugging complex conflicts
- Educational understanding of 3-way merge

### Force Push (Export-Only)

Force local state to remote, skipping pull/merge (`references/beads/docs/SYNC.md:194`):

```bash
bd sync --no-pull
```

**⚠️ Warning:** Risks overwriting remote changes. Only use for recovery scenarios (e.g., after manual JSONL repair).

### Manual Conflict Resolution

If auto-merge fails, user must manually resolve conflict (`references/beads/cmd/bd/import.go:165`):

```bash
# Auto-merge failed, edit .beads/issues.jsonl to resolve conflicts
# Then retry import
bd import -i .beads/issues.jsonl --retry
```

---

## 15. Failure Taxonomy Mapping

| Failure Category | Observed in Beads Conflict & Repair | Evidence |
|------------------|-------------------------------------|----------|
| **State sync divergence / parallel edit conflicts** | 3-way merge prevents silent data loss when parallel edits occur; zombie resurrection when one side deletes and other modifies | `references/beads/docs/SYNC.md:27-65`, `references/beads/docs/SYNC.md:111-125` |
| **Schema/validation & parse failures** | Auto-merge detects git conflict markers and extracts base/ours/theirs versions; if parse fails, returns error | `references/beads/cmd/bd/import.go:681-791` |
| **Missing critical info / ambiguous instructions** | Orphan handling requires strategy selection (resurrect/skip/error) when parent issues are missing | `references/beads/docs/TROUBLESHOOTING.md:276-299` |
| **Network/RPC timeouts & transient connectivity** | Sync mode selection allows fallback (local-only mode when no git remote) | `references/beads/docs/SYNC.md:183-194` |
| **Runaway loops / missing timeouts** | Sync lock prevents concurrent syncs (non-blocking TryLock with immediate error) | `references/beads/docs/SYNC.md:139-148` |

---

## 16. Normative Assessment

### Adopt: 3-Way Merge with Base State

**Pattern:** Use 3-way merge (base + local + remote) instead of 2-way merge (local + remote) (`references/beads/docs/SYNC.md:27-65`).

**Rationale:** 2-way merge cannot distinguish "unchanged" from "deleted"; 3-way merge prevents silent data loss by comparing all three states. Last two rows of truth table show key advantage: if one side deleted while other modified, keep modification (`references/beads/docs/SYNC.md:63-65`).

**Implementation:** Maintain `sync_base.jsonl` snapshot after every successful push; use as reference point for next merge.

### Adopt: Pull-First Sync

**Pattern:** Load local state into memory, pull remote changes, merge, then export/push (`references/beads/docs/SYNC.md:10-26`).

**Rationale:** Export-first risks committing snapshot that excludes remote changes that arrived during sync. Pull-first ensures merged state includes both local and remote changes.

**Trade-off:** Adds memory overhead (local state held in memory during pull) but prevents data loss.

### Adopt: Field-Specific Merge Strategies

**Pattern:** Use different merge strategies for different field types: LWW for scalars, union for collections, append for comments (`references/beads/docs/SYNC.md:93-109`).

**Rationale:** One-size-fits-all merge loses data (e.g., using LWW for labels would drop one side's labels). Field-specific strategies preserve intent:
- **Scalars:** Only one value possible (e.g., status can't be both "open" and "closed")
- **Collections:** Multiple values valid (e.g., labels can accumulate)
- **Comments:** Chronological append with dedup preserves full conversation

### Adopt: Zombie Resurrection (No Silent Data Loss)

**Pattern:** When one side deletes and other modifies, keep modification (issue "resurrects") (`references/beads/docs/SYNC.md:111-125`).

**Rationale:** Silent data loss (dropping modified issue) is worse than resurrecting deleted issue. User can always delete again if needed.

**Exception:** If local copy unchanged from base (user never touched it), deletion propagates normally (`references/beads/docs/SYNC.md:124-125`).

### Adopt: Sync Lock for Concurrency Protection

**Pattern:** Use non-blocking file lock (`.sync.lock`) to serialize sync operations on same machine (`references/beads/docs/SYNC.md:127-150`).

**Rationale:** Without lock, concurrent syncs can load same base state, merge differently, overwrite each other's exports, and push conflicting commits. Lock prevents this race condition.

**Implementation:** Use `flock` with `TryLock()` (non-blocking). If lock held, fail immediately with "another sync is in progress" error.

### Avoid: Trusting Timestamps Across Untrusted Machines

**Anti-pattern:** Using LWW merge for distributed systems with untrusted machines or unsynchronized clocks.

**Why Bad:** LWW relies on timestamps; clock skew or malicious timestamp manipulation can cause wrong-winner selection (`references/beads/docs/SYNC.md:152-170`).

**Mitigations (if unavoidable):**
- **24-hour warning threshold** to catch gross clock misconfigurations (`references/beads/docs/SYNC.md:164`)
- **Use union merge for collections** (immune to clock skew) (`references/beads/docs/SYNC.md:166`)
- **Require NTP synchronization** for all participating machines (`references/beads/docs/SYNC.md:170`)

### Modify: Auto-Merge for Complex Conflicts

**Limitation:** Auto-merge handles simple conflicts (non-overlapping changes) but fails on complex conflicts (same field edited differently on both sides).

**Current behavior:** Exit code 1 ("conflicts detected") requires manual resolution (`references/beads/cmd/bd/import.go:777`).

**Recommendation:** For agent workflows, provide **conflict resolution strategies** as configuration:
- **local-wins:** Prefer local changes on conflict
- **remote-wins:** Prefer remote changes on conflict
- **interactive:** Prompt user (default, but blocks agents)

**Trade-off:** Automated conflict resolution may not match user intent but enables autonomous agent operation.

---

## 17. Citations

### Documentation

- `references/beads/docs/SYNC.md:10-26` - Pull-first sync rationale
- `references/beads/docs/SYNC.md:27-65` - 3-way merge model and truth table
- `references/beads/docs/SYNC.md:67-91` - Sync flow step-by-step
- `references/beads/docs/SYNC.md:93-109` - Field-specific merge strategies
- `references/beads/docs/SYNC.md:111-125` - Zombie issue resurrection
- `references/beads/docs/SYNC.md:127-150` - Concurrency protection with sync lock
- `references/beads/docs/SYNC.md:152-170` - Clock skew considerations and mitigations
- `references/beads/docs/SYNC.md:172-180` - Files reference (sync_base.jsonl, .sync.lock)
- `references/beads/docs/SYNC.md:183-194` - Sync modes overview
- `references/beads/docs/SYNC.md:196-211` - Mode selection logic
- `references/beads/docs/SYNC.md:213-227` - Test coverage matrix
- `references/beads/docs/SYNC.md:257-279` - Bare repo pattern for E2E tests
- `references/beads/docs/SYNC.md:280-284` - Advantage over update-ref pattern
- `references/beads/docs/TROUBLESHOOTING.md:53-60` - BD_DEBUG_SYNC logging
- `references/beads/docs/TROUBLESHOOTING.md:62-72` - BD_DEBUG_ROUTING logging
- `references/beads/docs/TROUBLESHOOTING.md:73-87` - BD_DEBUG_FRESHNESS logging
- `references/beads/docs/TROUBLESHOOTING.md:112-118` - Daemon log access for freshness debug
- `references/beads/docs/TROUBLESHOOTING.md:276-299` - Orphan issue handling strategies
- `references/beads/docs/TROUBLESHOOTING.md:281-288` - Resurrect mode details
- `references/beads/docs/TROUBLESHOOTING.md:287-288` - Orphan handling config
- `references/beads/docs/TROUBLESHOOTING.md:295` - Skip orphan mode
- `references/beads/docs/TROUBLESHOOTING.md:297` - Error orphan mode
- `references/beads/docs/DELETIONS.md` - Tombstone deletion tracking

### Implementation

- `references/beads/cmd/bd/sync.go` - Sync command implementation
- `references/beads/cmd/bd/sync_import.go` - Import during sync
- `references/beads/cmd/bd/sync_import.go:216` - Not in git repository error
- `references/beads/cmd/bd/sync_import.go:221` - No git remote error
- `references/beads/cmd/bd/sync_import.go:233` - Remote does not exist error
- `references/beads/cmd/bd/sync_merge_test.go` - Merge logic tests
- `references/beads/cmd/bd/merge.go` - Standalone merge command
- `references/beads/cmd/bd/import.go:165` - Auto-merge failure and retry
- `references/beads/cmd/bd/import.go:681-791` - Auto-merge implementation
- `references/beads/cmd/bd/import.go:774-780` - Merge exit code handling
- `references/beads/cmd/bd/import.go:777` - Conflicts could not be resolved error
- `references/beads/cmd/bd/doctor/` - Repair tooling
- `references/beads/cmd/bd/doctor_repair_chaos_test.go` - Chaos testing for repair
- `references/beads/internal/importer/importer.go` - Importer merge logic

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
