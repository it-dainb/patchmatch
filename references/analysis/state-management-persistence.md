## Purpose
Document how Beads manages internal state for persistence, how audit events are recorded, and how the RPC protocol structures persisted request/response data for daemon interactions, based on internal implementation details. citations: references/beads/docs/INTERNALS.md:3-126, references/beads/internal/audit/audit.go:16-125, references/beads/internal/rpc/protocol.go:57-115

### Not observed
- No additional purpose statements beyond the internals and protocol definitions were observed in the provided sources. citations: references/beads/docs/INTERNALS.md:1-126, references/beads/internal/audit/audit.go:1-125, references/beads/internal/rpc/protocol.go:1-115

## Flow
- Flush state is managed by a single-owner FlushManager goroutine; external callers signal via channels, and the run loop owns mutable flush state (isDirty, needsFullExport, debounceTimer). citations: references/beads/docs/INTERNALS.md:32-90
- Debounced flushes are triggered by MarkDirty events and timer notifications, while FlushNow bypasses debounce for immediate flush; shutdown performs a final flush if dirty and exits cleanly. citations: references/beads/docs/INTERNALS.md:96-113
- Audit events are appended: EnsureFile locates/creates .beads/interactions.jsonl and Append writes one JSON object per line in append-only fashion. citations: references/beads/internal/audit/audit.go:51-125

### Not observed
- The sources do not describe any explicit replay or recovery workflow for audit logs beyond append-only writes. citations: references/beads/internal/audit/audit.go:82-125

## Data
- FlushManager state includes isDirty, needsFullExport, and debounceTimer, with channel buffers for markDirty, timerFired, flushNow, and shutdown events. citations: references/beads/docs/INTERNALS.md:51-94, references/beads/docs/INTERNALS.md:188-193
- Audit log entries are JSON objects containing identifiers, kind, timestamps, optional metadata (actor, issue_id), LLM/tool fields, labels, and arbitrary Extra map data. citations: references/beads/internal/audit/audit.go:22-48
- RPC persistence structures include Request (operation, args, actor, request_id, cwd, client_version, expected_db) and Response (success, data, error). citations: references/beads/internal/rpc/protocol.go:57-73
- RPC command arguments for export/import include JSONLPath fields, indicating persistence endpoints for JSONL file operations. citations: references/beads/internal/rpc/protocol.go:502-510

### Not observed
- No explicit data retention or rotation policy for interactions.jsonl is described in the sources. citations: references/beads/internal/audit/audit.go:16-125

## Style / UI
### Not observed
- UI/UX presentation rules are not covered in the internals, audit, or RPC protocol source files. citations: references/beads/docs/INTERNALS.md:1-360, references/beads/internal/audit/audit.go:1-135, references/beads/internal/rpc/protocol.go:1-641

## Class / Function Structure
- FlushManager responsibilities are described as owning flush state and orchestrating flush operations via channels and a run loop; wrapper functions delegate to it when available. citations: references/beads/docs/INTERNALS.md:74-126
- audit.Path locates the .beads directory; EnsureFile creates .beads/interactions.jsonl if missing; Append validates entries, ensures timestamps and IDs, and appends JSONL records. citations: references/beads/internal/audit/audit.go:51-125
- RPC protocol defines Request/Response structs and argument structs for operations, establishing a typed payload contract for daemon calls. citations: references/beads/internal/rpc/protocol.go:57-115

### Not observed
- The sources do not document concrete class types beyond structs and functions; no interface-based abstractions are described. citations: references/beads/internal/audit/audit.go:22-125, references/beads/internal/rpc/protocol.go:57-115

## File Structure
- Internals documentation for FlushManager and persistence flow is in references/beads/docs/INTERNALS.md. citations: references/beads/docs/INTERNALS.md:1-186
- Audit logging implementation lives in references/beads/internal/audit/audit.go with the JSONL filename interactions.jsonl under .beads/. citations: references/beads/internal/audit/audit.go:16-83
- RPC protocol types and operation constants are defined in references/beads/internal/rpc/protocol.go. citations: references/beads/internal/rpc/protocol.go:1-115

### Not observed
- No additional directory layout or module boundary documentation beyond these files is provided in the sources. citations: references/beads/docs/INTERNALS.md:1-186, references/beads/internal/audit/audit.go:1-125, references/beads/internal/rpc/protocol.go:1-115

## Strengths
- The flush system centralizes mutable state in a single goroutine and uses channel-based communication, reducing race conditions without widespread locking. citations: references/beads/docs/INTERNALS.md:32-94
- Audit logging is append-only and writes one JSON object per line, supporting immutable event history. citations: references/beads/internal/audit/audit.go:82-125

### Not observed
- No explicit security hardening or access control claims are made for persistence beyond filesystem creation and file permissions. citations: references/beads/internal/audit/audit.go:59-109

## Weaknesses
- The sources describe append-only audit logging but do not include retention, pruning, or rotation mechanisms, implying potential unbounded growth. citations: references/beads/internal/audit/audit.go:82-125

### Not observed
- No explicit weaknesses are listed for RPC protocol persistence in the provided code; only structures are defined. citations: references/beads/internal/rpc/protocol.go:57-115

## Capacity
- Debounce duration is configurable (default 5s), and channel buffer sizes are small and bounded, indicating controlled in-memory buffering for flush requests. citations: references/beads/docs/INTERNALS.md:188-193
- Flush latency is described as debounce duration plus JSONL write time (typically <100ms for incremental), providing a performance expectation for persistence operations. citations: references/beads/docs/INTERNALS.md:195-195

### Not observed
- No throughput limits or sizing guidance for audit log growth are specified. citations: references/beads/internal/audit/audit.go:82-125

## References
- No external references used.
