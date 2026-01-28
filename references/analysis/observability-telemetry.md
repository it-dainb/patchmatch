# Observability / Telemetry Analysis

## Purpose
Document telemetry captured by the Beads daemon metrics collector and the observability plan for request throttling feature flags/metrics in OpenCode specs. `references/beads/internal/rpc/metrics.go:12-38` `references/opencode/specs/03-request-throttling.md:96-101`

## Flow
The daemon records per-operation request counts and latency samples via `RecordRequest`, and records failed requests via `RecordError`; connection totals and rejected connections are tracked via `RecordConnection` and `RecordRejectedConnection`. `references/beads/internal/rpc/metrics.go:41-75`
Snapshots are produced by copying the request maps, computing uptime, building per-operation stats (including success counts), calculating latency percentiles when samples exist, sorting operations by count, and adding connection/memory/goroutine data to the snapshot struct. `references/beads/internal/rpc/metrics.go:76-175`

## Data
Telemetry inputs include per-operation request counts, error counts, bounded latency sample slices (max 1000), connection totals/rejections, and a start time for uptime calculation. `references/beads/internal/rpc/metrics.go:16-38`
Snapshot outputs include timestamp, uptime seconds, per-operation counts/errors/success, latency percentiles, total/active/rejected connections, memory allocation/system MB, and goroutine count. `references/beads/internal/rpc/metrics.go:152-175` `references/beads/internal/rpc/metrics.go:165-235`
OpenCode’s request throttling spec calls for feature flags and simple dev-only counters (“requests started / aborted / applied”). `references/opencode/specs/03-request-throttling.md:96-101`

## Style / UI
### Not observed
- No UI presentation or formatting rules are defined in the telemetry collector or request-throttling spec. `references/beads/internal/rpc/metrics.go:12-175` `references/opencode/specs/03-request-throttling.md:96-101`

## Class / Function Structure
`Metrics` encapsulates telemetry state and exposes `NewMetrics`, `RecordRequest`, `RecordError`, `RecordConnection`, `RecordRejectedConnection`, and `Snapshot` for collection and snapshotting. `references/beads/internal/rpc/metrics.go:12-163`
`MetricsSnapshot`, `OperationMetrics`, and `LatencyStats` define the snapshot data structures, with `calculateLatencyStats` computing percentile metrics from samples. `references/beads/internal/rpc/metrics.go:165-235`

## File Structure
Telemetry collection and snapshot logic lives in `references/beads/internal/rpc/metrics.go`, while request throttling observability flags/counters are specified in `references/opencode/specs/03-request-throttling.md`. `references/beads/internal/rpc/metrics.go:12-175` `references/opencode/specs/03-request-throttling.md:96-101`

## Strengths
Latency sampling is bounded (last 1000 samples per operation), limiting unbounded growth while still enabling percentile calculations. `references/beads/internal/rpc/metrics.go:19-55`
Snapshots aggregate per-operation counts/errors/success metrics and include system-level visibility (memory, goroutines, uptime, connections), providing broad observability coverage. `references/beads/internal/rpc/metrics.go:76-175`
The throttling spec includes feature flags and dev-only counters to monitor request behavior during rollout. `references/opencode/specs/03-request-throttling.md:96-101`

## Weaknesses
### Not observed
- No explicit weaknesses or gaps are documented in the telemetry collector or request-throttling spec. `references/beads/internal/rpc/metrics.go:12-175` `references/opencode/specs/03-request-throttling.md:96-101`

## Capacity
Latency sample retention is capped at 1000 samples per operation, establishing a fixed upper bound per operation’s stored latency history. `references/beads/internal/rpc/metrics.go:19-55`

## References
- None.
