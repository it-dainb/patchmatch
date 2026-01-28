# Tooling and MCPs Analysis

## Purpose
Document how tooling is organized and how MCPs are structured so contributors can add, configure, and use them consistently. (references/oh-my-opencode/src/tools/AGENTS.md:3-49, references/oh-my-opencode/src/mcp/AGENTS.md:3-58)

### Not observed
- No explicit statement of target audience or use cases beyond tool/MCP description. (references/oh-my-opencode/src/tools/AGENTS.md:3-78, references/oh-my-opencode/src/mcp/AGENTS.md:3-64)

## Flow
Tool flow: create a tool directory with standard files, define tool via `tool()`, export from `src/tools/index.ts`, and separate static vs factory tools. (references/oh-my-opencode/src/tools/AGENTS.md:9-49)
MCP flow: create a new MCP file, register it in `index.ts`, and add the name to `types.ts`; built-in MCPs can be enabled/disabled via `createBuiltinMcps`. (references/oh-my-opencode/src/mcp/AGENTS.md:7-58)

### Not observed
- No step-by-step runtime invocation sequence for tools or MCP calls beyond configuration/registration. (references/oh-my-opencode/src/tools/AGENTS.md:43-78, references/oh-my-opencode/src/mcp/AGENTS.md:45-58)

## Data
Tool taxonomy lists categories and tools (LSP, Search, Session, Agent, Background, System, Skill) with direct/factory/mixed patterns. (references/oh-my-opencode/src/tools/AGENTS.md:31-41)
Tool definitions use a `ToolDefinition` with schema args and execute function; factory tools are context-dependent. (references/oh-my-opencode/src/tools/AGENTS.md:50-66)
MCP servers are remote HTTP/SSE endpoints with names, purposes, and auth requirements. (references/oh-my-opencode/src/mcp/AGENTS.md:19-25, references/oh-my-opencode/src/mcp/AGENTS.md:60-64)
MCP configuration uses a remote config object with url, enabled, oauth, and optional headers. (references/oh-my-opencode/src/mcp/AGENTS.md:33-42)

### Not observed
- No explicit data schemas for tool inputs/outputs beyond the generic `ToolDefinition` pattern. (references/oh-my-opencode/src/tools/AGENTS.md:50-66)

## Style / UI

### Not observed
- No UI/UX or presentation conventions described for tooling or MCPs. (references/oh-my-opencode/src/tools/AGENTS.md:3-78, references/oh-my-opencode/src/mcp/AGENTS.md:3-64)

## Class / Function Structure
Tool directories include `index.ts`, `tools.ts`, `types.ts`, and `constants.ts`, indicating a modular structure per tool. (references/oh-my-opencode/src/tools/AGENTS.md:9-15)
Factory tools are defined via functions like `createDelegateTask` that return a `ToolDefinition`. (references/oh-my-opencode/src/tools/AGENTS.md:61-66)
MCPs expose a `createBuiltinMcps()` factory for building MCP configs. (references/oh-my-opencode/src/mcp/AGENTS.md:11-12, references/oh-my-opencode/src/mcp/AGENTS.md:45-52)

### Not observed
- No class-based implementations described for tools or MCPs. (references/oh-my-opencode/src/tools/AGENTS.md:50-66, references/oh-my-opencode/src/mcp/AGENTS.md:33-52)

## File Structure
Tools live under `src/tools/` with per-tool folders plus shared tool categories like `lsp`, `ast-grep`, `delegate-task`, and `session-manager`. (references/oh-my-opencode/src/tools/AGENTS.md:9-28)
MCPs live under `src/mcp/` with index, per-server files, types, and tests. (references/oh-my-opencode/src/mcp/AGENTS.md:7-16)

### Not observed
- No repo-wide file layout outside tools/MCP directories described here. (references/oh-my-opencode/src/tools/AGENTS.md:9-28, references/oh-my-opencode/src/mcp/AGENTS.md:7-16)

## Strengths
Clear tool taxonomy and naming conventions standardize how tools are categorized and referenced. (references/oh-my-opencode/src/tools/AGENTS.md:31-41, references/oh-my-opencode/src/tools/AGENTS.md:68-72)
Three-tier MCP architecture clarifies integration points (built-in, Claude Code compat, skill-embedded). (references/oh-my-opencode/AGENTS.md:138-143, references/oh-my-opencode/src/mcp/AGENTS.md:27-31)
Explicit MCP server list and config pattern make remote MCP setup auditable and repeatable. (references/oh-my-opencode/src/mcp/AGENTS.md:19-42)

### Not observed
- No explicit claims about reliability, performance, or security posture. (references/oh-my-opencode/src/tools/AGENTS.md:3-78, references/oh-my-opencode/src/mcp/AGENTS.md:3-64)

## Weaknesses

### Not observed
- No documented limitations or trade-offs specific to tools or MCPs in these sources. (references/oh-my-opencode/src/tools/AGENTS.md:3-78, references/oh-my-opencode/src/mcp/AGENTS.md:3-64)

## Capacity

### Not observed
- No scalability or performance limits described for tool execution or MCP throughput. (references/oh-my-opencode/src/tools/AGENTS.md:3-78, references/oh-my-opencode/src/mcp/AGENTS.md:3-64)

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
