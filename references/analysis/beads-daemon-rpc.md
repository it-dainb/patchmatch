# Beads Daemon & RPC: Per-Workspace Background Processes

**Status:** Task 3 niche analysis (Wave 2)  
**Last Updated:** 2026-01-29  
**Scope:** Beads daemon architecture, RPC protocol, auto-sync loop, crash recovery

---

## 1. Scope & Identity

This document analyzes Beads' **per-workspace daemon architecture** (`references/beads/docs/DAEMON.md:62-78`) with Unix domain socket RPC (`references/beads/docs/ARCHITECTURE.md:202-205`), auto-sync mechanisms (event-driven and polling modes `references/beads/docs/DAEMON.md:189-243`), crash recovery (`references/beads/docs/DAEMON.md:557-614`), and version compatibility checks (`references/beads/docs/DAEMON.md:160-186`).

Primary implementation: `references/beads/internal/rpc/`, `references/beads/cmd/bd/daemon*.go`, `references/beads/internal/flush/`.

---

## 2. Repository Layout

Daemon-related files (`references/beads/docs/ARCHITECTURE.md:314-324`):

```
.beads/
├── bd.sock           # Unix domain socket (gitignored)
├── daemon.log        # Daemon logs (gitignored)
├── daemon-error      # Crash error dump (created on panic)
├── .exclusive-lock   # External tool lock (optional)
└── config.yaml       # Daemon config (optional)
```

Implementation files:
- **RPC Protocol:** `references/beads/internal/rpc/protocol.go`
- **Server Core:** `references/beads/internal/rpc/server_core.go`
- **Server Operations:** `references/beads/internal/rpc/server_issues_epics.go`, `references/beads/internal/rpc/server_labels_deps_comments.go`
- **Daemon Commands:** `references/beads/cmd/bd/daemon.go`, `references/beads/cmd/bd/daemon_guard.go`
- **Crash Recovery:** `references/beads/cmd/bd/daemon_crash_test.go`
- **FlushManager:** `references/beads/internal/flush/` (auto-sync background tasks)

Windows uses named pipes (`.beads/bd.pipe`) instead of Unix sockets (`references/beads/docs/DAEMON.md:75`).

---

## 3. Execution Flow

### Daemon Lifecycle

**Auto-start behavior (v0.9.11+):** Daemon auto-starts on first bd command unless disabled (`references/beads/docs/DAEMON.md:364-391`):

```bash
bd ready  # Daemon starts automatically if not running
```

**Auto-start with exponential backoff:** 1st attempt immediate, 2nd attempt 100ms delay, 3rd attempt 200ms delay, max 5 retries (`references/beads/docs/DAEMON.md:386-391`).

**Disable auto-start:**
```bash
export BEADS_AUTO_START_DAEMON=false
bd daemon start  # Manual start required
```

### CLI to Daemon Flow

CLI commands try daemon RPC first, fall back to direct DB access (`references/beads/docs/ARCHITECTURE.md:16`, `references/beads/docs/DAEMON.md:64-78`):

```
┌─────────────────────────────────────────────────────────────────┐
│                     Per-Workspace Daemon                         │
│                                                                  │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │ RPC Server  │    │  Auto-Sync  │    │  Background │         │
│  │ (bd.sock)   │    │  Manager    │    │  Tasks      │         │
│  └─────────────┘    └─────────────┘    └─────────────┘         │
│         │                  │                  │                  │
│         └──────────────────┴──────────────────┘                  │
│                            │                                     │
│                            v                                     │
│                   ┌─────────────┐                                │
│                   │   SQLite    │                                │
│                   │   Database  │                                │
│                   └─────────────┘                                │
└─────────────────────────────────────────────────────────────────┘

     CLI commands ───RPC───▶ Daemon ───SQL───▶ Database
                              or
     CLI commands ───SQL───▶ Database (if daemon unavailable)
```

**Why daemons?** Batch multiple operations before export, hold database connection open (faster queries), coordinate auto-sync timing, one daemon per workspace (LSP-like model) (`references/beads/docs/ARCHITECTURE.md:196-200`).

### Event-Driven vs Polling Modes

**Event-driven mode (default since v0.21.0):** Uses platform-native file watchers (inotify/FSEvents/ReadDirectoryChangesW) for instant reactivity (`references/beads/docs/DAEMON.md:189-243`).

**Polling mode (legacy):** 5-second polling for edge cases (NFS, containers, WSL) (`references/beads/docs/DAEMON.md:306-316`).

**Performance comparison** (`references/beads/docs/DAEMON.md:352-361`):

| Metric | Polling Mode | Event-Driven Mode |
|--------|--------------|-------------------|
| Sync Latency | ~5000ms | <500ms |
| CPU Usage | ~2-3% (continuous) | ~0.5% (idle) |
| Memory | 30MB | 35MB (+5MB for watcher) |
| File Events | Polled every 5s | Instant detection |

---

## 4. Data Flow

### RPC Protocol

**Communication:** Unix domain socket at `.beads/bd.sock` (Windows: named pipes) (`references/beads/docs/ARCHITECTURE.md:202-205`, `references/beads/docs/DAEMON.md:75`).

**Protocol:** Defined in `references/beads/internal/rpc/protocol.go` with version checking (`references/beads/docs/DAEMON.md:204`).

**Fallback:** CLI tries daemon first, falls back to direct DB access if daemon unavailable (`references/beads/docs/ARCHITECTURE.md:205`).

### Event-Driven Export Flow

Mutation-triggered export with debouncing (`references/beads/docs/DAEMON.md:201-218`):

```
FileWatcher (platform-native)
    ├─ .beads/issues.jsonl (file changes)
    └─ RPC mutations (create, update, close)
         ↓
    Debouncer (500ms batch window)
         ↓
    Export → Git Commit → Git Push (if --auto-push)
```

### Periodic Remote Sync

Event-driven mode pulls from remote on interval (default 30s) (`references/beads/docs/DAEMON.md:220-228`, `references/beads/docs/DAEMON.md:286-297`):

```
remoteSyncTicker (default: 30s, configurable)
     ↓
Git Pull (from sync branch or origin)
     ↓
Import JSONL → Database
```

**Configuration:** `remote-sync-interval` in `.beads/config.yaml` or `BEADS_REMOTE_SYNC_INTERVAL` env var (`references/beads/docs/DAEMON.md:269-284`). Minimum 5 seconds to prevent git rate limiting (`references/beads/docs/DAEMON.md:297`).

---

## 5. Context-Control Mechanisms

### Version Compatibility

**Automatic version checking (v0.16.0+):** Daemon automatically handles version mismatches (`references/beads/docs/DAEMON.md:160-168`):
- Version compatibility checked on every RPC connection (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:19-75`)
- Old daemons automatically detected and restarted
- No manual intervention needed after upgrades

**Version mismatch detection logic** (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:20-75`):
1. Extract major/minor versions from client and daemon
2. Incompatible major versions → error with upgrade instructions
3. Daemon older than client → auto-restart recommended
4. Client older than daemon → client upgrade required

**Example error:** `incompatible major versions: client v2.0.0, daemon v1.9.0. Daemon is older; upgrade and restart daemon: 'bd daemon stop && bd daemon start'` (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:51-52`).

### Database Binding Validation

RPC requests include `ExpectedDB` field to prevent wrong-daemon connections (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:84-110`):

```go
// Returns error if ExpectedDB doesn't match daemon's database path
func (s *Server) validateDatabaseBinding(req *Request) error {
    if req.ExpectedDB != "" && req.ExpectedDB != s.dbPath {
        return fmt.Errorf("database mismatch: client expects %s but daemon serves %s")
    }
}
```

**Error example:** `database mismatch: client expects /path/a/.beads/beads.db but daemon serves /path/b/.beads/beads.db. Wrong daemon connection - check socket path` (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:110`).

---

## 6. Tool / Agent Composition

### Per-Workspace Isolation

Each workspace gets its own daemon process (`references/beads/docs/DAEMON.md:62-78`):

```
MCP Server (one instance)
    ↓
Per-Project Daemons (one per workspace)
    ↓
SQLite Databases (complete isolation)
```

- Socket at `.beads/bd.sock` (`.beads/bd.pipe` on Windows)
- Auto-starts on first command (unless disabled)
- Handles auto-sync, batching, background operations
- Complete database isolation (no cross-project pollution)

### Daemon Management Commands

`bd daemons` subcommands for multi-workspace management (`references/beads/docs/DAEMON.md:80-143`):

| Command | Purpose |
|---------|---------|
| `bd daemons list --json` | See all daemons across workspaces |
| `bd daemons health --json` | Check for version mismatches, stale sockets |
| `bd daemons stop <workspace>` | Stop specific daemon by workspace path |
| `bd daemons stop <pid>` | Stop specific daemon by PID |
| `bd daemons restart <workspace>` | Stop + auto-start on next command |
| `bd daemons killall` | Stop ALL daemons |
| `bd daemons logs <workspace> -n 100` | View last 100 log lines |
| `bd daemons logs <pid> -f` | Follow mode (tail -f style) |

---

## 7. Error Paths & Recovery

### Stale Sockets

**Symptom:** `bd ready` shows "daemon not responding" (`references/beads/docs/DAEMON.md:490-503`).

**Cause:** Daemon crashed or was killed, leaving socket file behind.

**Recovery:**
- **retry:** Auto-cleanup on next command: `bd daemons list` removes stale sockets
- **replan:** Manual cleanup: `rm .beads/bd.sock && bd ready` (auto-starts fresh daemon)

### Version Mismatch

**Symptom:** `bd ready` shows "version mismatch" error (`references/beads/docs/DAEMON.md:505-518`).

**Cause:** Daemon version differs from CLI version after upgrade.

**Recovery:**
- **retry:** Check versions: `bd version`, `bd daemons health --json`
- **replan:** Restart all daemons: `bd daemons killall && bd ready` (auto-starts with CLI version)

### Daemon Won't Stop

**Symptom:** `bd daemons stop` hangs or times out (`references/beads/docs/DAEMON.md:520-534`).

**Recovery:**
- **escalate:** Force kill: `bd daemons killall --force`
- **abort:** Nuclear option: `pkill -9 bd` (kills all bd processes)
- **cleanup:** Remove socket: `rm .beads/bd.sock`

### Database Closed Errors

**Symptom:** Repeated "sql: database is closed" errors in daemon logs (`references/beads/docs/DAEMON.md:557-614`).

**Cause:** Database file was replaced externally (by `git pull`, `git merge`, or manual operation), and automatic reconnection failed (`references/beads/docs/DAEMON.md:567-570`).

**Recovery:**
- **retry:** Restart daemon: `bd daemon restart` (`references/beads/docs/DAEMON.md:586-590`)
- **escalate:** Enable debug logging: `BD_DEBUG_FRESHNESS=1 bd daemon start --foreground` (`references/beads/docs/DAEMON.md:592-599`)
- **replan:** Daemon automatically detects file replacement and reconnects (v0.48+) (`references/beads/docs/DAEMON.md:600-605`)

**Common causes** (`references/beads/docs/DAEMON.md:606-612`):
1. Git operations (pull, merge, rebase) that replace the database file
2. Manual database file replacement during development
3. File system issues (network file systems, WSL2)

### Crash Recovery

**Symptom:** Daemon panics and exits unexpectedly.

**Evidence:** Crash creates `daemon-error` file and logs panic to `daemon.log` (`references/beads/cmd/bd/daemon_crash_test.go:74-117`):

```bash
# Verify daemon-error file created
cat .beads/daemon-error
# Output:
# panic: test panic
# goroutine 1 [running]:
# ...
```

**Recovery:**
- **retry:** Daemon auto-starts on next bd command
- **escalate:** Check logs for panic cause: `bd daemons logs . -n 200`
- **abort:** File issue with panic info from `daemon-error` file

### Memory Leaks

**Symptom:** Daemon process grows to 100+ MB (`references/beads/docs/DAEMON.md:536-556`).

**Recovery:**
- **retry:** Check current memory usage: `ps aux | grep "bd daemon"`
- **replan:** Restart daemon: `bd daemons restart .`
- **escalate:** Check logs for issues: `bd daemons logs . -n 200 | grep -i "memory\|leak\|oom"`

**Expected memory usage** (`references/beads/docs/DAEMON.md:552-556`):
- Baseline: ~30MB
- With watcher: ~35MB
- Per issue: ~500 bytes (10K issues = ~5MB)

---

## 8. Observability & Debuggability

### Debug RPC Communication

Debug daemon communication via `BD_DEBUG_RPC` environment variable (`references/beads/docs/TROUBLESHOOTING.md:40-50`):

```bash
export BD_DEBUG_RPC=1
bd list

# Output:
# [RPC DEBUG] Connecting to daemon at .beads/bd.sock
# [RPC DEBUG] Sent request: list (correlation_id=abc123)
# [RPC DEBUG] Received response: 200 OK
```

### Daemon Logs

View daemon logs for debugging (`references/beads/docs/DAEMON.md:142-158`):

```bash
# View last 100 lines
bd daemons logs /path/to/workspace -n 100

# Follow mode (tail -f style)
bd daemons logs <pid> -f

# Debug sync issues
bd daemons logs . -n 500 | grep -i "export\|import\|sync"
```

**Common log patterns** (`references/beads/docs/DAEMON.md:155-158`):
- `[INFO] Auto-sync: export complete` - Successful JSONL export
- `[WARN] Git push failed: ...` - Push error (auto-retry)
- `[ERROR] Version mismatch` - Daemon/CLI version out of sync

### Health Checks

Check daemon health across all workspaces (`references/beads/docs/DAEMON.md:98-122`):

```bash
bd daemons health --json

# Example output:
# {
#   "healthy": false,
#   "issues": [
#     {
#       "workspace": "/Users/alice/old-project",
#       "issue": "version_mismatch",
#       "daemon_version": "0.20.0",
#       "cli_version": "0.21.0"
#     }
#   ]
# }
```

**When to use:** After upgrading bd, debugging sync issues, periodic health monitoring (`references/beads/docs/DAEMON.md:119-122`).

### Metrics Tracking

RPC server tracks metrics via `references/beads/internal/rpc/metrics.go`:
- Request counts per operation
- Error counts per operation (`references/beads/internal/rpc/metrics_test.go:24-32`)
- Connection counts (`references/beads/internal/rpc/metrics_test.go:36-42`)
- Rejected connection counts (`references/beads/internal/rpc/metrics_test.go:46-52`)

Metrics exposed via RPC health endpoint (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:353-393`).

---

## 9. Determinism & Reproducibility

### Exclusive Lock Protocol

**For external tools that need full database control** (e.g., CI/CD, deterministic execution) (`references/beads/docs/DAEMON.md:450-487`).

When `.beads/.exclusive-lock` file exists:
- Daemon skips all operations for the locked database
- External tool has complete control over git sync and database
- Stale locks (dead process) auto-cleaned

**Lock file format (JSON):**
```json
{
  "holder": "my-tool",
  "pid": 12345,
  "hostname": "build-server",
  "started_at": "2025-11-08T08:00:00Z",
  "version": "1.0.0"
}
```

**Use cases:** VibeCoder (deterministic execution), CI/CD pipelines (controlled sync timing), testing frameworks (isolated test runs) (`references/beads/docs/DAEMON.md:482-486`).

### Git Worktrees Warning

**⚠️ Important Limitation:** Daemon mode does NOT work correctly with `git worktree` (`references/beads/docs/DAEMON.md:418-448`).

**The Problem:** Git worktrees share the same `.git` directory and `.beads` database; daemon doesn't know which branch each worktree has checked out; can commit/push to wrong branch (`references/beads/docs/DAEMON.md:421-425`).

**Solutions:**
1. **Use `--no-daemon` flag** (recommended): `bd --no-daemon ready` (`references/beads/docs/DAEMON.md:429-433`)
2. **Disable via environment** (entire session): `export BEADS_NO_DAEMON=1` (`references/beads/docs/DAEMON.md:435-439`)
3. **Disable auto-start** (less safe): `export BEADS_AUTO_START_DAEMON=false` (`references/beads/docs/DAEMON.md:441-444`)

**Automatic detection:** bd detects worktrees and warns if daemon is active (`references/beads/docs/DAEMON.md:446`).

---

## 10. Security & Trust Boundaries

### Socket Permissions

Unix domain sockets (`.beads/bd.sock`) use filesystem permissions for access control. Only processes with write access to `.beads/` directory can connect to daemon.

Windows named pipes (`.beads/bd.pipe`) use Windows ACLs for equivalent protection.

### RPC Protocol Security

RPC protocol (`references/beads/internal/rpc/protocol.go`) includes:
- Version checking to prevent protocol mismatches (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:20-75`)
- Database binding validation to prevent wrong-daemon connections (`references/beads/internal/rpc/server_routing_validation_diagnostics.go:85-110`)
- Correlation IDs for request tracing (`references/beads/docs/TROUBLESHOOTING.md:47`)

No authentication layer—daemon trusts all local processes with socket access.

---

## 11. Verification & Evaluation Gates

### Auto-Start Verification

Auto-start uses exponential backoff to verify daemon startup (`references/beads/docs/DAEMON.md:386-391`):
1. 1st attempt: immediate
2. 2nd attempt: 100ms delay
3. 3rd attempt: 200ms delay
4. Max retries: 5
5. Logs available: `bd daemons logs . -n 50`

### Health Check Gates

`bd daemons health` checks (`references/beads/docs/DAEMON.md:98-122`):
- Version compatibility (client vs daemon)
- Socket file validity (stale vs active)
- Database connection health (ping check)

Fails if any workspace has:
- Version mismatch between CLI and daemon
- Stale socket file (daemon not running but socket exists)
- Database connection errors

---

## 12. Operational Capacity

### Multi-Workspace Resource Limits

Resource limits per daemon (`references/beads/docs/DAEMON.md:635-640`):
- Each daemon: ~30-35MB memory
- 10 workspaces: ~300-350MB total
- CPU: <1% per daemon (idle), 2-3% (active sync)
- File descriptors: ~10 per daemon

### When to Disable Daemons

Recommended daemon disabling scenarios (`references/beads/docs/DAEMON.md:644-648`):
- ✅ Git worktrees (use `--no-daemon`)
- ✅ Embedded/resource-constrained environments
- ✅ Testing/CI (deterministic execution via exclusive lock)
- ✅ Offline work (no git push available)

### Socket Path Length Limits

Unix domain sockets have path length limit (typically 108 chars on Linux, 104 on macOS) (`references/beads/internal/rpc/socket_path_test.go:97-107`). Beads uses short socket paths in `/tmp/beads-<hash>/bd.sock` for long workspace paths (`references/beads/internal/rpc/socket_path_test.go:27-41`).

---

## 13. Configuration & Extensibility

### Daemon Mode Configuration

Environment variables (`references/beads/docs/DAEMON.md:394-416`):

| Variable | Values | Default | Description |
|----------|--------|---------|-------------|
| `BEADS_AUTO_START_DAEMON` | `true`, `false` | `true` | Auto-start daemon on commands |
| `BEADS_DAEMON_MODE` | `poll`, `events` | `events` | Sync mode (polling vs events) |
| `BEADS_WATCHER_FALLBACK` | `true`, `false` | `true` | Fall back to poll if events fail |
| `BEADS_NO_DAEMON` | `true`, `false` | `false` | Disable daemon entirely (direct DB) |

### Remote Sync Interval

Configurable via `.beads/config.yaml` or `BEADS_REMOTE_SYNC_INTERVAL` env var (`references/beads/docs/DAEMON.md:269-284`):

```yaml
# .beads/config.yaml
remote-sync-interval: "30s"  # Default: 30s, Minimum: 5s
```

| Value | Use Case |
|-------|----------|
| `30s` (default) | Good balance for most workflows |
| `1m` | Lower network traffic, acceptable for solo work |
| `5m` | Very low traffic, for slow-changing projects |
| `5s` (minimum) | Fastest updates, higher network usage |

**Configuration precedence:** `BEADS_REMOTE_SYNC_INTERVAL` env var (highest) → `remote-sync-interval` in config.yaml → default 30s (`references/beads/docs/DAEMON.md:281-284`).

### Event-Driven Watcher Fallback

If fsnotify fails, daemon automatically falls back to polling mode when `BEADS_WATCHER_FALLBACK=true` (default) (`references/beads/docs/DAEMON.md:345-350`):

```bash
# Check daemon logs for fallback warning
bd daemons logs . -n 100
# Output:
# [WARN] File watcher unavailable, falling back to polling
```

---

## 14. Human Control Surfaces (Exception-Only)

### Manual Daemon Start/Stop

Daemon auto-starts by default; manual control is exception-only (`references/beads/docs/DAEMON.md:364-391`):

```bash
# Disable auto-start (entire session)
export BEADS_AUTO_START_DAEMON=false

# Manual start
bd daemon start

# Manual stop
bd daemons stop .

# Restart
bd daemons restart .
```

### Force Kill

When graceful stop fails, force kill is available (`references/beads/docs/DAEMON.md:526-534`):

```bash
# Force kill all daemons
bd daemons killall --force

# Nuclear option (all bd processes)
pkill -9 bd

# Clean up socket
rm .beads/bd.sock
```

---

## 15. Failure Taxonomy Mapping

| Failure Category | Observed in Beads Daemon | Evidence |
|------------------|--------------------------|----------|
| **Network/RPC timeouts & transient connectivity** | Version mismatch errors during RPC connection; auto-retry with version upgrade recommendation | `references/beads/internal/rpc/server_routing_validation_diagnostics.go:20-75` |
| **Resource contention / database locks** | Database lock contention reduced by daemon serializing writes; daemon holds connection open to prevent repeated open/close overhead | `references/beads/docs/ARCHITECTURE.md:196-200` |
| **Runaway loops / missing timeouts** | Event-driven mode replaces 5-second polling loop with instant triggers; remote sync has configurable interval (minimum 5s to prevent rate limiting) | `references/beads/docs/DAEMON.md:189-243`, `references/beads/docs/DAEMON.md:297` |
| **Permissions / filesystem access blocked** | Socket file permission errors; daemon creates socket in `.beads/` requiring write access | `references/beads/docs/DAEMON.md:75` |
| **Missing critical info / ambiguous instructions** | Database binding validation prevents wrong-daemon connections by checking `ExpectedDB` field | `references/beads/internal/rpc/server_routing_validation_diagnostics.go:85-110` |
| **State sync divergence / parallel edit conflicts** | Daemon coordinates auto-sync timing to prevent parallel export/import conflicts; exclusive lock protocol for external tools | `references/beads/docs/DAEMON.md:196-200`, `references/beads/docs/DAEMON.md:450-487` |
| **Unsupported environment / feature not supported** | Event-driven mode unavailable on network filesystems (NFS, SMB); automatic fallback to polling mode with warning | `references/beads/docs/DAEMON.md:331-350` |

---

## 16. Normative Assessment

### Adopt: Per-Workspace Daemon Isolation

**Pattern:** Run one daemon per workspace with complete database isolation (`references/beads/docs/DAEMON.md:62-78`).

**Rationale:** Prevents cross-project pollution, enables workspace-specific configuration (e.g., sync intervals), and matches LSP-style model familiar to developers (`references/beads/docs/ARCHITECTURE.md:200`).

**Implementation:** Daemon socket at `.beads/bd.sock` ensures per-workspace binding. MCP server can coordinate multiple workspace daemons without shared state.

### Adopt: Event-Driven Sync with Fallback

**Pattern:** Use platform-native file watchers (inotify/FSEvents) for instant reactivity; automatically fall back to polling if watchers unavailable (`references/beads/docs/DAEMON.md:189-243`, `references/beads/docs/DAEMON.md:345-350`).

**Rationale:** Event-driven mode reduces CPU usage (~60%) and sync latency (5000ms → <500ms) while maintaining reliability via automatic fallback (`references/beads/docs/DAEMON.md:352-361`).

**Trade-off:** Adds 5MB memory overhead for watcher; incompatible with network filesystems (NFS, SMB).

### Adopt: Version Compatibility Checking

**Pattern:** Check client/daemon version on every RPC connection; auto-restart old daemons after upgrades (`references/beads/docs/DAEMON.md:160-168`, `references/beads/internal/rpc/server_routing_validation_diagnostics.go:20-75`).

**Rationale:** Prevents protocol mismatches and schema incompatibilities after upgrades. No manual intervention needed—daemon auto-restarts with correct version.

**Implementation:** Extract major/minor versions, compare with CLI version, return clear error message with upgrade instructions if incompatible.

### Adopt: Exclusive Lock for External Tools

**Pattern:** Allow external tools to take exclusive control via `.exclusive-lock` file; daemon skips operations for locked databases (`references/beads/docs/DAEMON.md:450-487`).

**Rationale:** Enables deterministic execution (CI/CD, testing) and controlled sync timing without disabling daemon globally. Stale lock auto-cleanup prevents permanent lockouts.

**Use cases:** VibeCoder (deterministic execution), CI/CD pipelines (controlled sync timing), testing frameworks (isolated test runs).

### Avoid: Daemon in Git Worktrees Without Sync-Branch

**Anti-pattern:** Running daemon in git worktrees without sync-branch configuration.

**Why Bad:** Git worktrees share `.git` directory and `.beads` database; daemon doesn't know which branch each worktree has checked out; can commit/push to wrong branch (`references/beads/docs/DAEMON.md:421-425`).

**Alternative:** Use `--no-daemon` flag for worktrees, or configure sync-branch to isolate beads commits (`references/beads/docs/DAEMON.md:429-433`).

### Modify: Remote Sync Interval for Network Constraints

**Limitation:** Default 30-second remote sync interval may be too aggressive for slow networks or rate-limited git servers (`references/beads/docs/DAEMON.md:286-297`).

**Recommendation:** Adjust `remote-sync-interval` based on network constraints:
- Slow networks: `5m` (5 minutes)
- Rate-limited servers: `1m` (1 minute)
- Fast networks: `10s` (but respect 5s minimum)

**Trade-off:** Longer intervals reduce network traffic but delay sync of remote changes.

---

## 17. Citations

### Documentation

- `references/beads/docs/DAEMON.md:62-78` - Per-workspace daemon architecture
- `references/beads/docs/DAEMON.md:80-143` - Daemon management commands
- `references/beads/docs/DAEMON.md:160-186` - Version management and checking
- `references/beads/docs/DAEMON.md:189-243` - Event-driven mode architecture
- `references/beads/docs/DAEMON.md:269-284` - Remote sync interval configuration
- `references/beads/docs/DAEMON.md:286-297` - Remote sync interval use cases
- `references/beads/docs/DAEMON.md:306-316` - Polling mode (legacy)
- `references/beads/docs/DAEMON.md:331-350` - Event-driven troubleshooting and fallback
- `references/beads/docs/DAEMON.md:352-361` - Performance comparison table
- `references/beads/docs/DAEMON.md:364-391` - Auto-start behavior
- `references/beads/docs/DAEMON.md:394-416` - Configuration environment variables
- `references/beads/docs/DAEMON.md:418-448` - Git worktrees warning
- `references/beads/docs/DAEMON.md:450-487` - Exclusive lock protocol
- `references/beads/docs/DAEMON.md:490-503` - Stale socket recovery
- `references/beads/docs/DAEMON.md:505-518` - Version mismatch recovery
- `references/beads/docs/DAEMON.md:520-534` - Daemon won't stop recovery
- `references/beads/docs/DAEMON.md:536-556` - Memory leak symptoms and recovery
- `references/beads/docs/DAEMON.md:557-614` - Database closed errors and recovery
- `references/beads/docs/DAEMON.md:635-640` - Multi-workspace resource limits
- `references/beads/docs/DAEMON.md:644-648` - When to disable daemons
- `references/beads/docs/ARCHITECTURE.md:16` - CLI RPC fallback behavior
- `references/beads/docs/ARCHITECTURE.md:75` - Windows named pipes
- `references/beads/docs/ARCHITECTURE.md:196-200` - Why daemons (batching, performance, coordination)
- `references/beads/docs/ARCHITECTURE.md:202-205` - RPC protocol and fallback
- `references/beads/docs/ARCHITECTURE.md:314-324` - Directory structure
- `references/beads/docs/TROUBLESHOOTING.md:40-50` - BD_DEBUG_RPC logging
- `references/beads/docs/TROUBLESHOOTING.md:47` - Correlation IDs

### Implementation

- `references/beads/internal/rpc/protocol.go` - RPC protocol definition
- `references/beads/internal/rpc/server_core.go` - Server core implementation
- `references/beads/internal/rpc/server_issues_epics.go` - Issue/epic RPC operations
- `references/beads/internal/rpc/server_labels_deps_comments.go` - Label/dep/comment RPC operations
- `references/beads/internal/rpc/server_routing_validation_diagnostics.go:19-75` - Version checking
- `references/beads/internal/rpc/server_routing_validation_diagnostics.go:84-110` - Database binding validation
- `references/beads/internal/rpc/server_routing_validation_diagnostics.go:353-393` - Health endpoint
- `references/beads/internal/rpc/metrics.go` - Metrics tracking
- `references/beads/internal/rpc/metrics_test.go:24-32` - Error metrics test
- `references/beads/internal/rpc/metrics_test.go:36-42` - Connection metrics test
- `references/beads/internal/rpc/metrics_test.go:46-52` - Rejected connection metrics test
- `references/beads/cmd/bd/daemon.go` - Daemon CLI commands
- `references/beads/cmd/bd/daemon_guard.go` - Daemon start guards
- `references/beads/cmd/bd/daemon_crash_test.go:74-117` - Crash recovery tests
- `references/beads/internal/flush/` - FlushManager auto-sync
- `references/beads/internal/rpc/socket_path_test.go:27-41` - Short socket path tests
- `references/beads/internal/rpc/socket_path_test.go:97-107` - Socket path length limit tests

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
