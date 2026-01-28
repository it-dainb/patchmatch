# Context Scoping & Control

## Purpose
Document how beads-mcp scopes requests to the correct workspace, including `set_context`, per-request `workspace_root`, and enforcement mechanisms that prevent cross-repo writes. This serves contributors and operators who need to reason about multi-repo routing and safety controls. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:18-43] [references/beads/integrations/beads-mcp/README.md:137-191]

### Not observed
- No explicit end-user UI guidance or UX goals are described for context scoping; the docs focus on server routing and configuration. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:1-115]

## Flow
1. A request provides context via `workspace_root` (preferred) or defaults to a previously set context using `set_context`. [references/beads/integrations/beads-mcp/README.md:141-191]
2. The server stores per-request workspace in a `ContextVar`, enabling isolation across concurrent calls. [references/beads/integrations/beads-mcp/README.md:168-171] [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:37-38]
3. Client resolution follows a search order: `ContextVar` → `BEADS_WORKING_DIR` → auto-detect by walking up for `.beads/*.db`. [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:284-320]
4. For daemon routing, the MCP server passes the workspace context to the daemon, which uses the request cwd to find the correct database. [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:57-65]

### Not observed
- No explicit sequence diagram or lifecycle timing (e.g., retries, backoff flow) is described in the context scoping docs. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:1-115]

## Data
- Inputs: `workspace_root` parameter, `BEADS_WORKING_DIR`, and the filesystem `.beads/*.db` layout for auto-discovery. [references/beads/integrations/beads-mcp/README.md:141-177] [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:284-320]
- Internal state: per-request `ContextVar` for workspace, plus canonicalized paths to deduplicate workspace routing. [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:37-38] [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:197-220]
- Outputs: `set_context` confirms resolved workspace root and database path, with environment variables updated for the session. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:18-31]

### Not observed
- No explicit schema for a “context object” beyond workspace_root and environment variables is documented. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:18-51]

## Style / UI
Context scoping is configured through environment variables and MCP tool parameters; no UI styling or presentation rules are described. [references/beads/integrations/beads-mcp/README.md:62-69] [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:72-90]

### Not observed
- No CLI output formatting or UI conventions specific to context scoping appear in the referenced docs. [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:1-203]

## Class / Function Structure
- `set_context` tool: sets workspace root, resolves git root, walks for `.beads/*.db`, and sets `BEADS_WORKING_DIR`, `BEADS_DB`, and `BEADS_CONTEXT_SET`. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:18-31]
- `current_workspace` `ContextVar`: holds request-scoped workspace to route calls safely. [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:37-38]
- `_get_client`: determines workspace in priority order and errors if none is found, ensuring explicit context or auto-detection before operations proceed. [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:284-320]

### Not observed
- No class diagram or explicit class-level API for context scoping is documented; the references describe functions and behavior only. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:1-115]

## File Structure
- Context-scoping behavior is described in the documentation files under `references/beads/integrations/beads-mcp/` and implemented in `src/beads_mcp/tools.py`. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:1-115] [references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:37-320]
- Daemon routing expectations reference `.beads/bd.sock` and per-project daemon setup. [references/beads/integrations/beads-mcp/README.md:88-100]

### Not observed
- No repo-wide module map beyond the beads-mcp integration path is provided. [references/beads/integrations/beads-mcp/README.md:1-110]

## Strengths
- Explicit `workspace_root` routing with `ContextVar` isolation prevents cross-project contamination during concurrent requests. [references/beads/integrations/beads-mcp/README.md:168-171]
- `set_context` provides a clear fallback for clients that cannot send `workspace_root`, with git-root resolution and `.beads` discovery. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:18-31]
- Optional enforcement of context for writes via `BEADS_REQUIRE_CONTEXT` reduces multi-repo misrouting risk. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:38-43] [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:82-93]

### Not observed
- No explicit metrics or benchmarks for context-routing latency are provided. [references/beads/integrations/beads-mcp/README.md:137-208]

## Weaknesses
- Environment variables set by `set_context` may not persist across tool calls due to FastMCP architecture, requiring re-establishing context. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:47-51]
- `BEADS_REQUIRE_CONTEXT` enforcement is opt-in, so misrouting risks remain if not enabled. [references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:38-43] [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:82-93]

### Not observed
- No documented automated recovery flow when context is missing beyond user guidance. [references/beads/integrations/beads-mcp/SETUP_DAEMON.md:136-156]

## Capacity
- Context routing can keep multiple workspace connections open without eviction for the session, implying memory growth proportional to unique workspaces. [references/beads/integrations/beads-mcp/README.md:162-167]
- Concurrency is limited by the need to avoid spawning background tasks that lose `ContextVar` propagation. [references/beads/integrations/beads-mcp/README.md:192-198]

### Not observed
- No explicit hard limits or performance thresholds are specified for maximum workspaces or connection pool size. [references/beads/integrations/beads-mcp/README.md:162-167]

## References
- No external references.
