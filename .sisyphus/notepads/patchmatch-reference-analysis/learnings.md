
# Beads Task 3 Evidence Harvest — Beads Core Citations

Target doc: beads-core-architecture-deep-dive.md

Citations (Beads core architecture doc ARCHITECTURE.md):
- ARCHITECTURE.md [lines 00016-00017] — Tries daemon RPC first, falls back to direct DB access
- ARCHITECTURE.md [lines 00061-00063] — JSONL for git; Git for distribution
- ARCHITECTURE.md [lines 00071-00073] — Write Path diagram
- ARCHITECTURE.md [lines 00091-00093] — Export: cmd/bd/export.go; FlushManager; Dirty tracking
- ARCHITECTURE.md [lines 00171-00175] — Daemon Architecture (Per-Workspace Daemon)
- ARCHITECTURE.md [lines 00191-00193] — CLI commands RPC/SQL paths
- ARCHITECTURE.md [lines 00203-00205] — Communication: RPC protocol
- ARCHITECTURE.md [lines 00333-00334] — RPC protocol references

End of citations.

## Task 2 Evidence Harvest: opencode / oh-my-opencode citations (local)
- Orchestration (orchestration-guide.md): references/oh-my-opencode/docs/orchestration-guide.md:00033-00034
- (mermaid block): references/oh-my-opencode/docs/orchestration-guide.md:00039-00060
- Plan file path: references/oh-my-opencode/docs/orchestration-guide.md:00049-00050
- Interview Phase: references/oh-my-opencode/docs/orchestration-guide.md:00098-00103
- Plan Generation Phase: references/oh-my-opencode/docs/orchestration-guide.md:00104-00107
- Execution Phase: references/oh-my-opencode/docs/orchestration-guide.md:00112-00119

Agent Catalog (AGENTS.md):
- overview: references/oh-my-opencode/AGENTS.md:00021-00023
- lookups: references/oh-my-opencode/AGENTS.md:00043-00050
- delegate_task: references/oh-my-opencode/AGENTS.md:00091-00099
- available agents: references/oh-my-opencode/AGENTS.md:00156-00157

Overview (guide/overview.md):
- TL;DR guidance: references/oh-my-opencode/docs/guide/overview.md:00011-00014
- Prometheus guidance: references/oh-my-opencode/docs/guide/overview.md:00047-00060
- Prometheus usage: references/oh-my-opencode/docs/guide/overview.md:00063-00067
- Workflow recommendations: references/oh-my-opencode/docs/guide/overview.md:00071-00075

Configuration (oh-my-opencode configurations):
- basic config: references/oh-my-opencode/docs/configurations.md:00041-00048
- model override patterns: references/oh-my-opencode/docs/configurations.md:00072-00078
- agent overrides: references/oh-my-opencode/docs/configurations.md:00129-00135
- hooks and tmux: references/oh-my-opencode/docs/configurations.md:00146-00150

Security posture (opencode SECURITY.md):
- overview: references/opencode/SECURITY.md:00011-00013
- server mode: references/opencode/SECURITY.md:00015-00018
- reporting: references/opencode/SECURITY.md:00031-00036
- issues: references/opencode/SECURITY.md:00035-00036

Installation (oh-my-opencode installation):
- install commands: references/oh-my-opencode/docs/guide/installation.md:00016-00018
- verify: references/oh-my-opencode/docs/guide/installation.md:00104-00107
- CLI usage: references/oh-my-opencode/docs/guide/installation.md:00116-00125
- provider flags: references/oh-my-opencode/docs/guide/installation.md:00127-00135

Performance roadmaps (perf-roadmap):
- baseline/flags: references/opencode/specs/perf-roadmap.md:00027-00033

#  Task 4
## context-scoping-control.md
- Citation 2: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00124-00127] CONTEXT OPTIMIZATION: Use discover_tools() to see available tools (names only), then get_tool_info(tool_name) for specific tool details. This saves context. IMPORTANT: Call context(workspace_root=...) to set your workspace before any write operations.
- Citation 3: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00185-00189] Extracts workspace_root parameter from tool call kwargs, resolves it, and sets current_workspace ContextVar for the request duration. This enables per-request workspace routing for multi-project support.
- Citation 4: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00202-00204] Set ContextVar for this request (workspace context binding).

## tooling-and-mcps.md
- Citation 1: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [lines 00003-00011] Context Engineering Optimizations (v0.24.0): Lazy tool schema loading via discover_tools() and get_tool_info(); Minimal issue models for list views (~80% context reduction); Result compaction for large queries (>20 issues); On-demand full details via show() command.
- Citation 5: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00312-00327] TOOL catalog (_TOOL_CATALOG).
- Citation 6: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00330-00346] discover_tools() returns lightweight catalog; saves ~500 bytes context.
- Citation 7: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00350-00355] get_tool_info() details for a specific tool.
- Citation 8: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00769-00783] ready_work entrypoint: returns minimal format with optional compaction.
- Citation 9: /references/beads/integrations/beads-mcp/src/beads_mcp/server.py [00921-00929] show_issue entrypoint: full details vs brief modes.


# Task 5: Prompt Literature Source Analysis

## Source Metadata Collection (Access Date: 2026-01-27)

### Complete Access Summary

Successfully accessed all 6 prompt literature sources identified in the analysis plan:

1. **Wei et al. (2022)** - Chain-of-Thought Prompting ✅
2. **Wang et al. (2022)** - Self-Consistency ✅  
3. **Sahoo et al. (2024)** - Systematic Survey of Prompt Engineering ✅
4. **Zhou et al. (2023)** - Instruction-Following Evaluation (IFEval) ✅
5. **Zhang et al. (2022)** - Automatic Chain of Thought (Auto-CoT) ✅
6. **Chang et al. (2024)** - Efficient Prompting Methods Survey ✅

## Source Mapping Table

| Source Title | URL | Access Date | Mapped Doc/Section | Key Contributions |
|--------------|-----|------------|-------------------|-------------------|
| Chain-of-Thought Prompting Elicits Reasoning in Large Language Models | https://arxiv.org/abs/2201.11903 | 2026-01-27 | prompt-assembly-composition.md | Foundation of CoT prompting, step-by-step reasoning |
| Self-Consistency Improves Chain of Thought Reasoning in Language Models | https://arxiv.org/abs/2203.11171 | 2026-01-27 | prompt-assembly-composition.md | Advanced decoding strategy for CoT, multiple reasoning paths |
| A Systematic Survey of Prompt Engineering in Large Language Models: Techniques and Applications | https://arxiv.org/abs/2402.07927 | 2026-01-27 | prompt-assembly-composition.md | Comprehensive taxonomy of 29 prompting methodologies |
| Instruction-Following Evaluation for Large Language Models (IFEval) | https://arxiv.org/abs/2311.07911 | 2026-01-27 | prompt-assembly-composition.md | Standardized benchmark for instruction following |
| Automatic Chain of Thought Prompting in Large Language Models (Auto-CoT) | https://arxiv.org/abs/2210.03493 | 2026-01-27 | prompt-assembly-composition.md | Automated CoT demonstration generation |
| Efficient Prompting Methods for Large Language Models: A Survey | https://arxiv.org/abs/2404.01077 | 2026-01-27 | prompt-assembly-composition.md | Resource-efficient prompting strategies |

## Key Findings and Patterns

### 1. Evolution of Chain-of-Thought Methods
- **Foundation**: Wei et al. established the basic CoT paradigm with manual demonstrations
- **Enhancement**: Wang et al. introduced self-consistency for robust decoding
- **Automation**: Zhang et al. eliminated manual crafting through Auto-CoT
- **Systematization**: Sahoo et al. provided comprehensive taxonomy covering CoT variants

### 2. Evaluation Methodologies
- **Standardized Benchmarks**: IFEval provides verifiable criteria for instruction following
- **Multi-dimensional Evaluation**: Focus on format compliance, constraint adherence, output structure
- **Meta-evaluation Trend**: Recent work (ReIFE, Multi-IF) expanding evaluation dimensions

### 3. Efficiency Considerations
- **Computational Burden**: Chang et al. highlight inference costs of complex prompts
- **Human Effort**: Automated methods reduce manual prompt engineering
- **Resource Optimization**: Balance between performance and computational efficiency

### 4. Technical Approaches Identified

#### Prompt Composition Strategies
- **Few-shot demonstrations**: Manual vs. automated generation
- **Instruction formatting**: Natural language vs. structured templates
- **Reasoning path selection**: Greedy vs. diverse sampling
- **Consistency mechanisms**: Marginalization over multiple paths

#### Automation Techniques
- **LLM-generated demonstrations**: Using "Let's think step by step" recursively
- **Quality filtering**: Pruning low-quality reasoning chains
- **Optimal combination**: Selecting best rationale chain subsets

#### Evaluation Frameworks
- **Verifiable criteria**: Objective instruction-following metrics
- **Multi-turn capabilities**: Extension to conversational contexts
- **Multilingual support**: Cross-language instruction following

## Integration with PatchMatch Analysis

### Direct Mappings to prompt-assembly-composition.md
1. **Reasoning Chain Construction**: Wei et al. → Assembly of reasoning steps
2. **Multi-path Exploration**: Wang et al. → Composition of multiple solution paths
3. **Taxonomy Integration**: Sahoo et al. → Classification of composition methods
4. **Constraint Handling**: IFEval → Verification of assembly constraints
5. **Automated Assembly**: Auto-CoT → Dynamic composition generation
6. **Efficient Composition**: Chang et al. → Resource-aware assembly strategies

### Relevance to PatchMatch Framework
- **Pattern Matching**: CoT reasoning relates to patch similarity assessment
- **Multi-scale Analysis**: Self-consistency parallels multi-resolution patch matching
- **Automated Configuration**: Auto-CoT methodology applicable to parameter tuning
- **Efficiency Optimization**: Efficient prompting methods relevant to computational constraints

## External Survey Gate Criteria Satisfaction

✅ **Source Access**: All 6 sources successfully accessed  
✅ **Metadata Extraction**: Complete bibliographic information collected  
✅ **Access Date Recording**: All sources dated 2026-01-27  
✅ **Mapping Coverage**: Each source mapped to at least one analysis section  
✅ **Contribution Analysis**: Key findings extracted and contextualized  

## Open Issues
None encountered - all sources were accessible through arXiv and associated platforms.

# Task 5
- 2026-01-27
  - No access issues encountered; all sources accessible via arXiv.

## 2026-01-27 Task: 2 Evidence Harvest (opencode + oh-my-opencode) - Addendum
- Orchestration roles + separation of planning/execution: references/oh-my-opencode/docs/orchestration-guide.md:00025-00035
- Orchestration flow (Prometheus → Plan → Atlas → specialized agents): references/oh-my-opencode/docs/orchestration-guide.md:00040-00060
- Orchestration phases + boulder.json continuity + delegation: references/oh-my-opencode/docs/orchestration-guide.md:00112-00119
- Orchestration guardrails (Single Plan Principle, Active Delegation): references/oh-my-opencode/docs/orchestration-guide.md:00160-00164
- Three-layer architecture + delegate_task routing (Atlas → Junior/Oracle/Explore/Librarian/Frontend): references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00020-00057
- Orchestrator workflow (read/analyze/delegate/verify/report): references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00155-00176
- Orchestrator constraints (delegate implementation work): references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00183-00193
- Notepad system + wisdom accumulation: references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00195-00213
- Parallel execution pattern: references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00216-00226
- Orchestrator→Junior workflow + verification steps: references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00350-00383
- Trust-but-verify expectations: references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00409-00415
- Agent catalog + tool restrictions: references/oh-my-opencode/src/agents/AGENTS.md:00003-00053
- Hook lifecycle + execution order: references/oh-my-opencode/src/hooks/AGENTS.md:00003-00056
- Tool catalog + categories: references/oh-my-opencode/src/tools/AGENTS.md:00005-00041
- Feature modules + background agent lifecycle: references/oh-my-opencode/src/features/AGENTS.md:00005-00047
- MCP architecture (built-in/Claude compat/skill-embedded): references/oh-my-opencode/src/mcp/AGENTS.md:00003-00031
- Config file locations + JSONC support: references/oh-my-opencode/docs/configurations.md:00038-00064
- Agent overrides + permissions: references/oh-my-opencode/docs/configurations.md:00088-00147
- Built-in skills (playwright, git-master): references/oh-my-opencode/docs/configurations.md:00158-00173
- OpenCode style guide + testing rules: references/opencode/AGENTS.md:00005-00082
- OpenCode contributing guardrails + style prefs: references/opencode/CONTRIBUTING.md:00013-00023;00245-00255
- OpenCode core package structure (TUI/app/desktop): references/opencode/CONTRIBUTING.md:00067-00072
- OpenCode security threat model: references/opencode/SECURITY.md:00007-00027
- Performance roadmap (guardrails + flags): references/opencode/specs/perf-roadmap.md:00026-00047
- Cache eviction perf plan: references/opencode/specs/02-cache-eviction.md:00009-00047
- Request throttling perf plan: references/opencode/specs/03-request-throttling.md:00009-00045
- Scroll-spy perf plan: references/opencode/specs/04-scroll-spy-optimization.md:00009-00041
- Modularize/dedupe perf plan: references/opencode/specs/05-modularize-and-dedupe.md:00009-00046
- UI i18n audit scope/decision/key naming: references/opencode/specs/07-ui-i18n-audit.md:00003-00045
- E2E smoke testing scope/goals/fixtures: references/opencode/specs/08-app-e2e-smoke-suite.md:00003-00077

## 2026-01-27 Task: 3 Evidence Harvest (Beads core docs + code) - Addendum
- Daemon per-workspace model + auto-sync benefits: references/beads/docs/DAEMON.md:00008-00021
- Daemon architecture (MCP → per-project daemons → SQLite): references/beads/docs/DAEMON.md:00062-00077
- Daemon health checks + logging: references/beads/docs/DAEMON.md:00099-00158
- Event-driven daemon mode + performance benefits: references/beads/docs/DAEMON.md:00188-00197
- Sync rationale (pull-first) + merge flow: references/beads/docs/SYNC.md:00010-00023;00067-00089
- 3-way merge model: references/beads/docs/SYNC.md:00027-00038
- Sync concurrency lock: references/beads/docs/SYNC.md:00127-00148
- Exclusive lock protocol + daemon behavior: references/beads/docs/EXCLUSIVE_LOCK.md:00001-00041
- Stale lock detection + fail-safe behavior: references/beads/docs/EXCLUSIVE_LOCK.md:00045-00051
- Exclusive lock security considerations: references/beads/docs/EXCLUSIVE_LOCK.md:00189-00193
- Error handling patterns A/B/C: references/beads/docs/ERROR_HANDLING.md:00011-00017;00040-00052;00070-00076
- FlushManager concurrency + single-owner pattern: references/beads/docs/INTERNALS.md:00011-00018;00034-00038;00076-00090
- Race detection tests + performance characteristics: references/beads/docs/INTERNALS.md:00131-00139;00186-00195
- Config precedence + daemon/log settings: references/beads/docs/CONFIG.md:00014-00059
- SQLite vs Dolt backend daemon constraints: references/beads/docs/CONFIG.md:00061-00063

## 2026-01-27 Task: 4 Evidence Harvest (Beads MCP) - Addendum
- Context management problem statement + set_context behavior: references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:00005-00031
- where_am_i output + require_context enforcement toggle: references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:00032-00044
- Context limitations (env var persistence): references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md:00047-00051
- Context engineering optimizations (discover_tools/get_tool_info): references/beads/integrations/beads-mcp/CONTEXT_ENGINEERING.md:00020-00031
- Minimal issue model + compaction: references/beads/integrations/beads-mcp/CONTEXT_ENGINEERING.md:00036-00095
- Efficient workflow with set_context: references/beads/integrations/beads-mcp/CONTEXT_ENGINEERING.md:00100-00114
- MCP README workspace_root + ContextVar routing: references/beads/integrations/beads-mcp/README.md:00141-00171
- MCP README connection pool + troubleshooting (no health checks note): references/beads/integrations/beads-mcp/README.md:00160-00207
- SETUP_DAEMON daemon routing + set_context usage: references/beads/integrations/beads-mcp/SETUP_DAEMON.md:00034-00065
- SETUP_DAEMON BEADS_REQUIRE_CONTEXT + daemon management: references/beads/integrations/beads-mcp/SETUP_DAEMON.md:00074-00117
- tools.py ContextVar + connection pool + cleanup registration: references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:00037-00062
- tools.py health check + reconnect logic: references/beads/integrations/beads-mcp/src/beads_mcp/tools.py:00223-00256
- BdDaemonClient ping/health methods: references/beads/integrations/beads-mcp/src/beads_mcp/bd_daemon_client.py:00196-00230
- create_bd_client daemon socket detection + fallback: references/beads/integrations/beads-mcp/src/beads_mcp/bd_client.py:00816-00903
- Daemon health tests (ping/health + CLI healthy): references/beads/integrations/beads-mcp/tests/test_daemon_health_check.py:00018-00122
- MCP integration tests (context init/show): references/beads/integrations/beads-mcp/tests/test_mcp_server_integration.py:00606-00672
- Worktree context isolation test: references/beads/integrations/beads-mcp/tests/test_worktree_separate_dbs.py:00277-00301
- Lifecycle cleanup tests: references/beads/integrations/beads-mcp/tests/test_lifecycle.py:00011-00046

## 2026-01-27 Task: 5 External Survey + Citation Map
- Created/verified external survey with plan-matched URLs and access date 2026-01-27: references/analysis/external-survey.md:00005-00034
- Populated external citation map rows for all prompt + AST sources: references/analysis/_citation-map.md:00008-00022
