# PatchMatch Daemon, CLI, and TUI

This implementation provides the daemon, CLI, and TUI subsystems for PatchMatch.

## Architecture

### 1. Daemon (`src/daemon.ts`)
- **Background process** listening on `.patchmatch/pm.sock`
- **JSON-RPC 2.0** server with newline-delimited protocol
- **Lifecycle management**: PID file at `.patchmatch/daemon.pid`
- **Graceful shutdown**: Handles SIGTERM/SIGINT

### 2. RPC Methods

All methods follow JSON-RPC 2.0 spec:

```typescript
// Request format
{
  "jsonrpc": "2.0",
  "id": "1",
  "method": "daemon.ping",
  "params": {}
}

// Response format
{
  "jsonrpc": "2.0",
  "id": "1",
  "result": { "ok": true, "daemonVersion": "0.1.0" }
}
```

**Available methods:**
- `daemon.ping` → `{ ok: true, daemonVersion: string }`
- `daemon.status` → `StatusJSON` (from contracts)
- `daemon.logs` → `LogsJSON` (paged with cursor)
- `daemon.recover` → `RecoveryJSON`
- `daemon.submitIntent` → `{ ok, runId, dagVersion }`
- `daemon.shutdown` → `{ ok: true }`

### 3. CLI (`src/cli.ts`)

Command-line interface with the following commands:

```bash
# Daemon management
patchmatch daemon start          # Start daemon in background
patchmatch daemon stop           # Send shutdown and cleanup

# Status and logs
patchmatch status [--json]       # Show current status
patchmatch logs [--json] [--cursor X] [--limit N]

# Recovery
patchmatch recovery <action> [--node-id X] [--reason Y] [--json]

# Run intent
patchmatch run --intent <path>
```

**JSON validation:**
- All `--json` output is validated against Zod schemas
- Invalid output emits error envelope: `{ error: { code, message, data } }`

### 4. RPC Client (`src/cli/rpc-client.ts`)

JSON-RPC client for CLI→daemon communication:

```typescript
const client = new RPCClient();
await client.connect('.patchmatch/pm.sock');
const result = await client.call('daemon.status', {});
client.disconnect();
```

**Features:**
- Newline-delimited JSON protocol
- Request/response matching by ID
- Automatic request ID incrementing
- Timeout support
- Connection management

### 5. TUI Components (`src/tui/`)

React components using Ink for terminal UIs:

**StatusView.tsx**: Displays run status
- Run ID, DAG version
- Summary counts (ready/running/blocked/completed/error)
- Node list with states

**LogsView.tsx**: Displays event logs
- Event ID, timestamp, type
- Node ID if present
- Cursor info

**RecoveryView.tsx**: Displays recovery status
- Action, node ID
- Success/failure status
- Error details

**App.tsx**: Main TUI router
- Switches between views based on `view` prop
- Passes data to appropriate view component

## Testing

All components have comprehensive test coverage:

- **RPC Client**: 13 tests covering connection, call, disconnect, error handling
- **Daemon Server**: 14 tests covering all RPC methods, malformed JSON, partial messages
- **CLI Commands**: 14 tests covering all commands with JSON validation
- **TUI Views**: 9 tests covering StatusView, LogsView, RecoveryView
- **TUI App**: 4 tests covering view routing

Run tests:
```bash
npm test                    # All tests
npm test -- src/cli/        # CLI tests only
npm test -- src/daemon/     # Daemon tests only
npm test -- src/tui/        # TUI tests only
```

## Implementation Details

### JSON-RPC Framing
- Each request/response is **single line** terminated with `\n`
- Client/server buffer partial messages across data events
- Multiple responses can arrive in single data event

### Daemon Lifecycle
1. **Start**: `daemon start` spawns detached process, writes PID
2. **Stale detection**: Checks if PID is running, cleans up stale socket/PID
3. **Shutdown**: `daemon stop` sends RPC shutdown, waits, cleans up

### CLI JSON Output Validation
- Uses `safeParse()` on Zod schemas
- On validation failure: `{ error: { code: -32602, message, data: { issues } } }`
- Human-readable output for non-JSON mode

### Error Codes
- `-32700`: Parse error (malformed JSON)
- `-32601`: Method not found
- `-32602`: Invalid params / validation error
- `-32603`: Internal error

## File Structure

```
src/
  cli.ts                    # CLI entrypoint
  daemon.ts                 # Daemon entrypoint
  cli/
    rpc-client.ts           # JSON-RPC client
    rpc-client.test.ts
    cli-commands.ts         # CLI command implementations
    cli-commands.test.ts
    index.ts
  daemon/
    daemon-server.ts        # JSON-RPC server
    daemon-server.test.ts
    index.ts
  tui/
    StatusView.tsx          # Status display component
    LogsView.tsx            # Logs display component
    RecoveryView.tsx        # Recovery display component
    App.tsx                 # Main TUI router
    views.test.tsx          # View component tests
    App.test.tsx            # App router tests
    index.ts
```

## Dependencies

- **net**: Unix socket server/client
- **child_process**: Daemon spawning
- **fs**: PID/socket file management
- **zod**: CLI output validation
- **ink**: TUI components (React for terminal)
- **react**: TUI component framework

## Example Usage

```bash
# Start daemon
patchmatch daemon start
# => Daemon started (PID: 12345)

# Check status
patchmatch status
# => Run ID: run-1234567890
# => DAG Version: v1.0
# => Summary:
# =>   Ready: 2
# =>   Running: 1
# =>   Completed: 5

# Get JSON output
patchmatch status --json
# => {"version":"v1","runId":"run-123",...}

# View logs
patchmatch logs --limit 5
# => [2024-01-30T12:00:00Z] evt-1 - node.started (node-1)
# => [2024-01-30T12:00:01Z] evt-2 - node.completed (node-1)

# Trigger recovery
patchmatch recovery skip --node-id node-1 --reason "Test"
# => Recovery action: skip
# => Node: node-1
# => Status: Success

# Stop daemon
patchmatch daemon stop
# => Daemon stopped
```

## Integration Points

The daemon is a stub implementation that returns mock data. To integrate with the real orchestrator:

1. Import `Scheduler`, `DAG`, and `EventStore` in `daemon-server.ts`
2. Initialize orchestrator state in `DaemonServer` constructor
3. Implement `handleStatus()` to query actual DAG state
4. Implement `handleLogs()` to query actual event store
5. Implement `handleRecover()` to trigger recovery executor
6. Implement `handleSubmitIntent()` to submit intent to orchestrator

## Next Steps

- [ ] Integrate with orchestrator (scheduler, DAG, events)
- [ ] Add authentication/authorization
- [ ] Add rate limiting
- [ ] Add metrics/observability
- [ ] Add log rotation for daemon output
- [ ] Add daemon health checks
- [ ] Add TUI live updates (polling/WebSocket)
