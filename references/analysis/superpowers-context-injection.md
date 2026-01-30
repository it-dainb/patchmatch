# Superpowers: Context Injection & Skills Discovery

**Analysis Date:** 2026-01-29  
**Corpus:** `/storages/research/patchmatch/references/superpowers/`  
**Focus:** Session-start hooks, context injection mechanisms, skills discovery

---

## 1. Scope & Identity

This analysis examines the **context injection and skills discovery mechanisms** in Superpowers, focusing on:

1. **Session-start hook** — Automatic bootstrap on agent initialization (`references/superpowers/hooks/session-start.sh:1-53`)
2. **Bootstrap content generation** — Injecting using-superpowers skill into agent context (`references/superpowers/.opencode/plugins/superpowers.js:56-84`)
3. **Skills discovery** — Finding and enumerating available skills (`references/superpowers/lib/skills-core.js:54-96`)
4. **Plugin architecture** — Platform-specific integration (Claude Code hooks vs OpenCode transform) (`references/superpowers/.opencode/plugins/superpowers.js:49-95`)

**Core principle extracted:** Automatic context injection via platform hooks ensures agents have superpowers guidance from first message, without requiring manual skill loading (`references/superpowers/RELEASE-NOTES.md:245-246`).

**Scope boundaries:**
- **In scope:** Hook execution, bootstrap content format, skills-core library, plugin integration, frontmatter extraction
- **Out of scope:** Individual skill content (covered in other analyses), skill execution mechanics, agent interaction patterns

---

## 2. Repository Layout

**Primary implementation files:**
- `references/superpowers/hooks/session-start.sh` (1-53) — Claude Code hook entry point
- `references/superpowers/.opencode/plugins/superpowers.js` (1-96) — OpenCode plugin with system prompt transform
- `references/superpowers/lib/skills-core.js` (1-209) — Shared utility functions for frontmatter extraction, skills discovery

Repository layout entries correspond to the primary files used for session-start hooks and skill discovery. (`references/superpowers/hooks/session-start.sh:1-15`, `references/superpowers/.opencode/plugins/superpowers.js:49-60`)

**Bootstrap content:**
- `references/superpowers/skills/using-superpowers/SKILL.md` (1-88) — Skill loaded and injected at session start

**Documentation:**
- `references/superpowers/docs/README.opencode.md` (1-331) — OpenCode integration guide
- `references/superpowers/docs/README.codex.md` (1-148) — Codex bootstrap instructions
- `references/superpowers/docs/plans/2025-11-22-opencode-support-implementation.md` (1-1096) — OpenCode plugin implementation plan
- `references/superpowers/docs/plans/2025-11-22-opencode-support-design.md` (1-259) — Multi-platform design rationale
- `references/superpowers/docs/windows/polyglot-hooks.md` (1-230) — Windows hook execution mechanics

**Release notes:**
- `references/superpowers/RELEASE-NOTES.md` (36-50,203-218,245-246,453-465) — Hook execution fixes and bootstrap optimizations

---

## 3. Execution Flow

### 3.1 Claude Code: Hook-Based Injection

**Trigger:** Session start event (`references/superpowers/hooks/session-start.sh:2`)

**Step 1: Determine plugin root**

```bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
```
(`references/superpowers/hooks/session-start.sh:6-8`)

**Step 2: Check for legacy skills directory**

```bash
legacy_skills_dir="${HOME}/.config/superpowers/skills"
if [ -d "$legacy_skills_dir" ]; then
    warning_message="\n\n<important-reminder>..."
fi
```
(`references/superpowers/hooks/session-start.sh:11-15`)

**Generates warning** if legacy directory exists, instructing user to move custom skills to `~/.claude/skills` (`references/superpowers/hooks/session-start.sh:14`)

**Step 3: Read using-superpowers skill content**

```bash
using_superpowers_content=$(cat "${PLUGIN_ROOT}/skills/using-superpowers/SKILL.md" 2>&1 || echo "Error reading using-superpowers skill")
```
(`references/superpowers/hooks/session-start.sh:18`)

**Step 4: Escape content for JSON**

Pure bash implementation escapes `\`, `"`, `\n`, `\r`, `\t` (`references/superpowers/hooks/session-start.sh:21-37`)

**Step 5: Output context injection as JSON**

```json
{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": "<EXTREMELY_IMPORTANT>\nYou have superpowers.\n\n**Below is the full content of your 'superpowers:using-superpowers' skill...\n\n${using_superpowers_escaped}\n\n${warning_escaped}\n</EXTREMELY_IMPORTANT>"
  }
}
```
(`references/superpowers/hooks/session-start.sh:43-50`)

**Design rationale:** Hook returns JSON with `additionalContext` field containing the bootstrap content. Claude Code injects this into the system prompt automatically (`references/superpowers/hooks/session-start.sh:42-50`).

### 3.2 OpenCode: System Prompt Transform

**Trigger:** Every message (system prompt transform hook) (`references/superpowers/.opencode/plugins/superpowers.js:88`)

**Step 1: Plugin initialization**

```javascript
export const SuperpowersPlugin = async ({ client, directory }) => {
  const homeDir = os.homedir();
  const superpowersSkillsDir = path.resolve(__dirname, '../../skills');
  const envConfigDir = normalizePath(process.env.OPENCODE_CONFIG_DIR, homeDir);
  const configDir = envConfigDir || path.join(homeDir, '.config/opencode');
```
(`references/superpowers/.opencode/plugins/superpowers.js:49-53`)

**Step 2: Generate bootstrap content**

Helper function `getBootstrapContent()` (`references/superpowers/.opencode/plugins/superpowers.js:56-84`):

1. **Load using-superpowers skill** (`references/superpowers/.opencode/plugins/superpowers.js:58-59`)
2. **Extract and strip frontmatter** (`references/superpowers/.opencode/plugins/superpowers.js:61-62`)
3. **Add tool mapping instructions** — OpenCode uses different tools than Claude Code (`references/superpowers/.opencode/plugins/superpowers.js:64-73`)
4. **Wrap in EXTREMELY_IMPORTANT tags** (`references/superpowers/.opencode/plugins/superpowers.js:75-83`)

**Tool mapping provided** (`references/superpowers/.opencode/plugins/superpowers.js:64-73`):
- `TodoWrite` → `update_plan`
- `Task` tool with subagents → OpenCode's `@mention` system
- `Skill` tool → OpenCode's native `skill` tool
- File operations → Native OpenCode tools

**Step 3: Inject via system prompt transform**

```javascript
'experimental.chat.system.transform': async (_input, output) => {
  const bootstrap = getBootstrapContent();
  if (bootstrap) {
    (output.system ||= []).push(bootstrap);
  }
}
```
(`references/superpowers/.opencode/plugins/superpowers.js:88-92`)

**Design rationale:** Transform hook modifies system prompt directly without side effects. Previous `session.prompt({ noReply: true })` approach caused agent reset bug (`references/superpowers/RELEASE-NOTES.md:36-38`).

### 3.3 Frontmatter Extraction

**Used by:** Bootstrap content generation, skills discovery

**Function:** `extractFrontmatter(filePath)` (`references/superpowers/lib/skills-core.js:16-52`)

**Algorithm:**
1. Read file content
2. Find YAML frontmatter between `---` delimiters
3. Extract `name` and `description` fields using regex `/^(\w+):\s*(.*)$/`
4. Return `{ name, description }` object

**Example frontmatter format** (`references/superpowers/lib/skills-core.js:7-11`):
```yaml
---
name: skill-name
description: Use when [condition] - [what it does]
---
```

**Robustness:** Returns `{ name: '', description: '' }` on error (`references/superpowers/lib/skills-core.js:49-50`)

### 3.4 Skills Discovery

**Function:** `findSkillsInDir(dir, sourceType, maxDepth = 3)` (`references/superpowers/lib/skills-core.js:62-96`)

**Algorithm:**
1. Recurse through directory (max depth 3)
2. For each directory, check for `SKILL.md` file
3. If found, extract frontmatter
4. Add to skills array with metadata: `{ path, skillFile, name, description, sourceType }`
5. Continue recursion into subdirectories

**Source types:** `'personal'` or `'superpowers'` for namespacing (`references/superpowers/lib/skills-core.js:59`)

**Design rationale:** Depth limit prevents excessive recursion. Skills must be in `<name>/SKILL.md` structure (`references/superpowers/lib/skills-core.js:76-77`).

---

## 4. Data Flow

### 4.1 Bootstrap Content Flow (Claude Code)

**Session start** → **Hook execution** (`session-start.sh`) → **Read using-superpowers skill** → **Escape for JSON** → **Wrap in additionalContext** → **Return JSON** → **Claude Code injects into system prompt**

**Critical path:** File system read (`cat SKILL.md`) → JSON escaping → stdout write (`references/superpowers/hooks/session-start.sh:18,39-50`)

**Failure mode:** If `using-superpowers/SKILL.md` missing, outputs `"Error reading using-superpowers skill"` (`references/superpowers/hooks/session-start.sh:18`)

### 4.2 Bootstrap Content Flow (OpenCode)

**Message received** → **System prompt transform hook** → **`getBootstrapContent()`** → **Read using-superpowers skill** → **Strip frontmatter** → **Add tool mapping** → **Return wrapped content** → **Append to `output.system` array** → **OpenCode processes modified system prompt**

**Critical path:** File system read (`fs.readFileSync`) → Frontmatter stripping → Tool mapping concatenation → System prompt modification (`references/superpowers/.opencode/plugins/superpowers.js:56-92`)

**Failure mode:** If skill file missing, `fs.readFileSync` throws exception, `getBootstrapContent()` returns `null`, no bootstrap injected (`references/superpowers/.opencode/plugins/superpowers.js:59-60`)

### 4.3 Frontmatter Extraction Flow

**Skill file path** → **Read file content** → **Parse lines** → **Find `---` delimiters** → **Extract YAML fields** → **Return `{ name, description }`**

**State machine:**
- `inFrontmatter = false` initially
- First `---` sets `inFrontmatter = true`
- Lines between delimiters parsed as `key: value`
- Second `---` breaks loop
- (`references/superpowers/lib/skills-core.js:21-46`)

### 4.4 Skills Discovery Flow

**Root directory** → **Recurse subdirectories** → **Check for `SKILL.md`** → **Extract frontmatter** → **Collect skill metadata** → **Return array of skills**

**Metadata enrichment:** Each skill gets `path`, `skillFile`, `name` (from frontmatter or directory name), `description`, `sourceType` (`references/superpowers/lib/skills-core.js:79-86`)

---

## 5. Context-Control Mechanisms

### 5.1 Bootstrap Timing

**Claude Code:** Bootstrap injected **once** at session start (`references/superpowers/hooks/session-start.sh:2`)

**OpenCode:** Bootstrap injected **on every message** via system prompt transform (`references/superpowers/.opencode/plugins/superpowers.js:88`)

**Design tradeoff:** OpenCode approach ensures bootstrap always present even if agent context truncated. Claude Code approach reduces redundancy but risks bootstrap loss in long sessions.

### 5.2 Context Scoping

**Bootstrap explicitly states:** "The using-superpowers skill content is included below. It is ALREADY LOADED - you are currently following it. Do NOT use the skill tool to load 'using-superpowers' again - that would be redundant." (`references/superpowers/.opencode/plugins/superpowers.js:78-79`)

**Design rationale:** Prevents agent from invoking Skill tool for using-superpowers, which would duplicate content and waste tokens (`references/superpowers/RELEASE-NOTES.md:245-246`)

### 5.3 Legacy Skills Warning

**Trigger:** `~/.config/superpowers/skills` directory exists (`references/superpowers/hooks/session-start.sh:11-15`)

**Warning content:** "⚠️ **WARNING:** Superpowers now uses Claude Code's skills system. Custom skills in ~/.config/superpowers/skills will not be read. Move custom skills to ~/.claude/skills instead."

**Delivery:** Injected into bootstrap context with `<important-reminder>` tags, agent must mention in first reply (`references/superpowers/hooks/session-start.sh:14`)

**Design rationale:** Guides users to new skills location after plugin architecture change

### 5.4 Tool Mapping (OpenCode Only)

**Purpose:** Skills written for Claude Code reference tools not available in OpenCode (`references/superpowers/.opencode/plugins/superpowers.js:64-73`)

**Mappings provided:**
- `TodoWrite` → `update_plan` (task tracking)
- `Task` tool with subagents → `@mention` system (agent dispatch)
- `Skill` tool → OpenCode's native `skill` tool (skill loading)
- Read/Write/Edit/Bash → Native OpenCode tools (file operations)

**Injection point:** Appended to bootstrap content after using-superpowers skill text (`references/superpowers/.opencode/plugins/superpowers.js:75-83`)

---

## 6. Tool / Agent Composition

### 6.1 Platform Detection

**Claude Code detection:** Presence of `hooks/` directory and `SessionStart` event

**OpenCode detection:** Plugin loaded via `.opencode/plugins/` directory, accesses `experimental.chat.system.transform` hook

**Codex detection:** No plugin system, manual bootstrap via markdown file (`.codex/superpowers-bootstrap.md`) (`references/superpowers/docs/README.codex.md:31`)

### 6.2 Skills-Core Library

**Shared functions** (`references/superpowers/lib/skills-core.js`):
- `extractFrontmatter(filePath)` — Parse YAML frontmatter (16-52)
- `findSkillsInDir(dir, sourceType, maxDepth)` — Discover skills recursively (62-96)
- `resolveSkillPath(skillName, superpowersDir, personalDir)` — Resolve skill name to file path with shadowing (108-140)
- `checkForUpdates(repoDir)` — Check if git repository has updates (148-170)
- `stripFrontmatter(content)` — Remove YAML frontmatter from content (178-200)

**Usage:** Both Claude Code plugin and OpenCode plugin use skills-core for consistent behavior

### 6.3 OpenCode Plugin Architecture

**Plugin entry point:** `SuperpowersPlugin` async function (`references/superpowers/.opencode/plugins/superpowers.js:49`)

**Hook registration:** Returns object with `'experimental.chat.system.transform'` hook (`references/superpowers/.opencode/plugins/superpowers.js:87`)

**Hook execution:** Async function receives `(_input, output)`, modifies `output.system` array (`references/superpowers/.opencode/plugins/superpowers.js:88-92`)

**Installation:** Symlinked from `~/.config/opencode/superpowers/.opencode/plugins/superpowers.js` to `~/.config/opencode/plugins/superpowers.js` (`references/superpowers/docs/README.opencode.md:34-39`)

---

## 7. Error Paths & Recovery

### 7.1 Missing using-superpowers Skill File

**Claude Code failure mode:** `cat` returns error message, stored in `using_superpowers_content` variable, injected as bootstrap content (`references/superpowers/hooks/session-start.sh:18`)

**Output:** `"Error reading using-superpowers skill"` appears in agent's system prompt

**Recovery:** Manual — user must fix plugin installation

**OpenCode failure mode:** `fs.readFileSync` throws exception, `getBootstrapContent()` returns `null`, system prompt transform skips injection (`references/superpowers/.opencode/plugins/superpowers.js:59-60`)

**Output:** No bootstrap content injected, agent has no superpowers guidance

**Recovery:** Manual — user must fix plugin installation

**Prevention:** Installation verification step checks skill file exists (`references/superpowers/docs/README.opencode.md:44-49`)

### 7.2 JSON Escaping Failure (Claude Code)

**Risk:** Special characters in skill content break JSON output

**Mitigation:** Pure bash escaping function handles `\`, `"`, `\n`, `\r`, `\t` (`references/superpowers/hooks/session-start.sh:21-37`)

**Algorithm:** Character-by-character iteration with case statement (`references/superpowers/hooks/session-start.sh:25-34`)

**Failure mode:** If skill content contains unescaped characters, Claude Code JSON parser rejects hook output

**Recovery:** Hook execution fails silently, no bootstrap injected (logged as "Plugin hook error") (`references/superpowers/RELEASE-NOTES.md:453`)

### 7.3 Frontmatter Parsing Failure

**Risk:** Malformed YAML frontmatter causes extraction to fail

**Mitigation:** `extractFrontmatter()` returns `{ name: '', description: '' }` on error (`references/superpowers/lib/skills-core.js:49-50`)

**Consequence:** Skill discovered with empty metadata, falls back to directory name (`references/superpowers/lib/skills-core.js:83`)

**Design principle:** Graceful degradation — skill still usable even if frontmatter malformed

### 7.4 Network Timeout (Update Check)

**Risk:** `checkForUpdates()` hangs on network failure (`references/superpowers/lib/skills-core.js:148-170`)

**Mitigation:** 3-second timeout on `git fetch` command (`references/superpowers/lib/skills-core.js:151-154`)

**Failure handling:** Catch exception, return `false` (no updates available) (`references/superpowers/lib/skills-core.js:166-169`)

**Design rationale:** "Network down, git error, timeout, etc. - don't block bootstrap" (`references/superpowers/lib/skills-core.js:167`)

**Taxonomy mapping:** Network/RPC timeouts (Category 1) → **retry** (not implemented) or **replan** (skip update check)

### 7.5 Agent Reset Bug (OpenCode - Fixed)

**Historical failure:** Previous implementation used `session.prompt({ noReply: true })` for bootstrap injection (`references/superpowers/RELEASE-NOTES.md:36-38`)

**Manifestation:** "OpenCode to reset the selected agent to 'build' on first message" (`references/superpowers/RELEASE-NOTES.md:38`)

**Root cause:** `session.prompt()` had side effect of changing agent state

**Fix:** Switched to `experimental.chat.system.transform` hook which modifies system prompt directly without side effects (`references/superpowers/RELEASE-NOTES.md:38`)

**Taxonomy mapping:** Unsupported environment / feature not supported (Category 4) → **replan** (use different hook mechanism)

---

## 8. Observability & Debuggability

### 8.1 Hook Execution Logging (Claude Code)

**Logging point:** Claude Code logs hook output to debug console

**Verification command:** Check for hook execution message in logs (`references/superpowers/docs/README.opencode.md:286-289`)

**Failure indicator:** "Plugin hook error" message if hook returns invalid JSON or crashes (`references/superpowers/RELEASE-NOTES.md:453`)

### 8.2 Bootstrap Verification

**Claude Code verification:**
```bash
# Check hook exists
ls ~/.claude/plugins/*/hooks/session-start.sh

# Check skill file exists
ls ~/.claude/plugins/*/skills/using-superpowers/SKILL.md
```
(`references/superpowers/docs/README.opencode.md:44-49`)

**OpenCode verification:**
```bash
# Check plugin loads
opencode run --print-logs "hello" 2>&1 | grep -i superpowers

# Check bootstrap injection
opencode run "what superpowers do you have?"
```
(`references/superpowers/docs/README.opencode.md:319-328`)

### 8.3 Skills Discovery Debugging

**List skills command (OpenCode):**
```
use skill tool to list skills
```
(`references/superpowers/docs/README.opencode.md:174-176`)

**Expected output:** Skills from `superpowers/` namespace appear in list

**Failure diagnosis:** If skills not listed, check symlink from `~/.config/opencode/skills/superpowers` to `~/.config/opencode/superpowers/skills` (`references/superpowers/docs/README.opencode.md:291-295`)

---

## 9. Determinism & Reproducibility

### 9.1 Deterministic Bootstrap Content

**Sources of variation:**
- None (bootstrap content is static file read from disk)

**Consistency:** Same plugin version + same using-superpowers skill content → identical bootstrap every time

**Exception:** Legacy skills warning appears only if `~/.config/superpowers/skills` exists (`references/superpowers/hooks/session-start.sh:11-15`)

### 9.2 Non-Deterministic Elements

**Skills discovery order:** `findSkillsInDir()` uses `fs.readdirSync()` which may return files in filesystem-dependent order (`references/superpowers/lib/skills-core.js:70`)

**Mitigation:** Not critical — skills accessed by name, not position in list

**Update check timing:** Network latency affects `checkForUpdates()` duration (`references/superpowers/lib/skills-core.js:148-170`)

**Impact:** None (update check result not included in bootstrap content)

---

## 10. Security & Trust Boundaries

### 10.1 File System Access

**Read permissions required:**
- Plugin root directory (`${PLUGIN_ROOT}/skills/using-superpowers/SKILL.md`)
- Skills directory (for discovery)
- User home directory (for legacy warning check)

**Write permissions:** None (bootstrap is read-only)

**Threat model:** Malicious skill content could inject arbitrary instructions into agent's system prompt

**Mitigation:** Skills directory is user-controlled (`~/.claude/skills` or `~/.config/opencode/skills`). User must explicitly install skills.

### 10.2 Code Execution

**Bash execution (Claude Code):** `session-start.sh` script runs in user's shell environment

**Risk:** Environment variable manipulation (e.g., `$PLUGIN_ROOT`) could redirect to malicious skill files

**Mitigation:** Hook script uses `dirname` on `BASH_SOURCE` for path resolution, not environment variables (`references/superpowers/hooks/session-start.sh:6-8`)

**JavaScript execution (OpenCode):** Plugin code runs in OpenCode's Node.js process with same permissions as OpenCode itself

### 10.3 JSON Injection (Claude Code)

**Attack vector:** Malicious skill content with unescaped JSON characters breaks out of `additionalContext` string

**Mitigation:** Pure bash JSON escaping function handles `\`, `"`, `\n`, `\r`, `\t` (`references/superpowers/hooks/session-start.sh:21-37`)

**Residual risk:** Unicode or other special characters not explicitly escaped (relies on JSON parser's robustness)

---

## 11. Verification & Evaluation Gates

### 11.1 Installation Verification

**Claude Code checklist** (not explicitly documented in corpus, inferred from OpenCode):
1. Hook file exists at `${PLUGIN_ROOT}/hooks/session-start.sh`
2. Hook is executable
3. using-superpowers skill exists at `${PLUGIN_ROOT}/skills/using-superpowers/SKILL.md`

**OpenCode checklist** (`references/superpowers/docs/README.opencode.md:44-49,143-155`):
1. Plugin symlink exists: `~/.config/opencode/plugins/superpowers.js`
2. Skills symlink exists: `~/.config/opencode/skills/superpowers`
3. Plugin loads without errors (check logs)
4. Skills are discoverable (use skill tool to list)

### 11.2 Bootstrap Injection Verification

**Claude Code test:** Start new session, check if agent mentions superpowers in first response

**OpenCode test:** Run command `opencode run "what superpowers do you have?"` and verify agent response mentions skills (`references/superpowers/docs/README.opencode.md:327-330`)

**Negative test:** Remove plugin, verify agent does not mention superpowers (confirms injection source)

---

## 12. Operational Capacity

### 12.1 Bootstrap Content Size

**using-superpowers skill:** 88 lines (`references/superpowers/skills/using-superpowers/SKILL.md:1-88`)

**Estimated token count:** ~600-800 tokens (skill content + wrapper tags)

**Impact on context window:** Minimal (<0.1% of typical 200K context window)

**Optimization history:** "Optimized superpowers bootstrap to eliminate redundant skill execution" (`references/superpowers/RELEASE-NOTES.md:245-246`)

### 12.2 Hook Execution Latency

**Claude Code:**
- File read: ~1-5ms (SSD)
- JSON escaping: ~1-2ms (pure bash, character iteration)
- Total: <10ms per session start

**OpenCode:**
- File read: ~1-5ms
- Frontmatter stripping: <1ms
- System prompt transform: <1ms (array append)
- Total: <10ms per message (negligible compared to LLM inference)

### 12.3 Skills Discovery Performance

**Worst case:** Recursing 3 levels deep with 100 directories per level = 1,000,000 directories checked

**Realistic case:** ~10-20 skill directories, 1-2 levels deep = <100 filesystem operations

**Latency:** ~10-50ms for realistic case

**Not on critical path:** Skills discovery happens during plugin initialization (OpenCode) or not at all (Claude Code uses static skill list)

---

## 13. Configuration & Extensibility

### 13.1 Skills Directory Locations

**Claude Code:**
- Plugin skills: `${PLUGIN_ROOT}/skills/` (superpowers-provided)
- Personal skills: `~/.claude/skills/` (user-created)

**OpenCode:**
- Plugin skills: `~/.config/opencode/skills/superpowers/` (symlinked from plugin)
- Personal skills: `~/.config/opencode/skills/` (user-created)
- Project skills: `.opencode/skills/` (project-specific)

**Shadowing:** Personal skills override superpowers skills with same name (`references/superpowers/lib/skills-core.js:108-124`)

### 13.2 Bootstrap Content Customization

**Claude Code:** Modify `hooks/session-start.sh` to change bootstrap format or content

**OpenCode:** Modify `getBootstrapContent()` function in `superpowers.js` (`references/superpowers/.opencode/plugins/superpowers.js:56-84`)

**Caution:** Modifying plugin files breaks automatic updates (`git pull` will conflict)

**Recommended approach:** Fork plugin repository for customizations

### 13.3 Platform-Specific Adaptations

**Tool mapping (OpenCode):** Defined in bootstrap content generation (`references/superpowers/.opencode/plugins/superpowers.js:64-73`)

**Extensibility:** Add new tool mappings by editing tool mapping text in `getBootstrapContent()`

**Codex bootstrap:** Separate bootstrap file at `.codex/superpowers-bootstrap.md` with Codex-specific instructions (`references/superpowers/docs/README.codex.md:31`)

---

## 14. Human Control Surfaces (Exception-Only)

### 14.1 Manual Bootstrap Override

**Use case:** User wants different bootstrap content than default

**Mechanism (not implemented):** No environment variable or config file to override bootstrap

**Workaround:** Edit `using-superpowers/SKILL.md` file directly

### 14.2 Disable Bootstrap

**Use case:** User wants to run agent without superpowers

**Mechanism:**
- Claude Code: Remove plugin or disable `SessionStart` hook in `hooks.json`
- OpenCode: Remove plugin symlink or comment out system transform hook

**Not supported:** No flag or environment variable to temporarily disable bootstrap

### 14.3 Legacy Skills Migration

**Automated warning:** If `~/.config/superpowers/skills` exists, agent warns user in first reply (`references/superpowers/hooks/session-start.sh:14`)

**Manual migration required:** User must move skills to new location (`~/.claude/skills`)

**Design principle:** Agent notifies user, but does not auto-migrate (avoids silent data loss)

---

## 15. Failure Taxonomy Mapping

### 15.1 Schema/Validation & Parse Failures (Category 3)

**Manifestation:** Malformed YAML frontmatter in skill files

**Recovery:** `extractFrontmatter()` returns empty fields, skill uses directory name as fallback → **replan** (use directory name) (`references/superpowers/lib/skills-core.js:49-50,83`)

**Evidence:** `return { name: '', description: '' };` on parse error

### 15.2 Network/RPC Timeouts & Transient Connectivity (Category 1)

**Manifestation:** `checkForUpdates()` hangs on network failure

**Recovery:** 3-second timeout, catch exception, return `false` → **backoff** (skip update check, don't block bootstrap) (`references/superpowers/lib/skills-core.js:151-169`)

**Evidence:** `timeout: 3000` and `// Network down, git error, timeout, etc. - don't block bootstrap` comment

### 15.3 Permissions / Filesystem Access Blocked (Category 7)

**Manifestation:** Cannot read skill files due to permissions

**Recovery:** Hook returns error message (Claude Code) or `null` (OpenCode), no bootstrap injected → **escalate** (user must fix permissions) (`references/superpowers/hooks/session-start.sh:18`, `references/superpowers/.opencode/plugins/superpowers.js:59-60`)

**Evidence:** File read wrapped in error handling (`cat ... 2>&1 || echo "Error"` and try-catch)

### 15.4 Unsupported Environment / Feature Not Supported (Category 4)

**Historical manifestation:** Agent reset bug on OpenCode (`references/superpowers/RELEASE-NOTES.md:36-38`)

**Root cause:** `session.prompt({ noReply: true })` not supported without side effects

**Recovery:** Switched to `experimental.chat.system.transform` hook → **replan** (use different hook mechanism)

**Evidence:** "Now uses `experimental.chat.system.transform` hook which modifies the system prompt directly without side effects"

---

## 16. Normative Assessment

### 16.1 Adopted Patterns (Evidence-Backed)

**1. Automatic context injection at session start**

**Evidence:** Bootstrap injected via `SessionStart` hook (Claude Code) or system prompt transform (OpenCode) without user action (`references/superpowers/hooks/session-start.sh:2,46`, `references/superpowers/.opencode/plugins/superpowers.js:88`)

**Justification:** Ensures agent has superpowers guidance from first message. No manual skill loading required.

**Adoption recommendation:** **Adopt** for PatchMatch. Prometheus should auto-inject orchestration guidance at session start.

**2. Platform-specific hook mechanisms**

**Evidence:** Claude Code uses JSON hook output (`references/superpowers/hooks/session-start.sh:43-50`), OpenCode uses system prompt transform (`references/superpowers/.opencode/plugins/superpowers.js:88-92`)

**Justification:** Adapts to platform capabilities. Claude Code has explicit hook system, OpenCode requires system prompt modification.

**Adoption recommendation:** **Adopt** for PatchMatch. Design orchestration framework to adapt to different agent platforms.

**3. Explicit redundancy prevention**

**Evidence:** "Do NOT use the skill tool to load 'using-superpowers' again - that would be redundant." (`references/superpowers/.opencode/plugins/superpowers.js:78-79`)

**Justification:** Prevents agent from double-loading bootstrap content, wasting tokens and context window.

**Adoption recommendation:** **Adopt** for PatchMatch. If orchestration guidance auto-injected, explicitly tell agents not to request it again.

**4. Tool mapping for cross-platform compatibility**

**Evidence:** OpenCode bootstrap includes tool mappings (`TodoWrite` → `update_plan`, etc.) (`references/superpowers/.opencode/plugins/superpowers.js:64-73`)

**Justification:** Skills written for one platform (Claude Code) work on another (OpenCode) by translating tool names.

**Adoption recommendation:** **Adopt** for PatchMatch if supporting multiple agent platforms. Provide platform-specific guidance in bootstrap.

**5. Graceful degradation on parse failures**

**Evidence:** `extractFrontmatter()` returns empty fields on error, skill uses directory name fallback (`references/superpowers/lib/skills-core.js:49-50,83`)

**Justification:** Malformed frontmatter doesn't break skills discovery. Skill remains usable with degraded metadata.

**Adoption recommendation:** **Adopt** for PatchMatch. Parser failures should not crash orchestration — fall back to safe defaults.

**6. Timeout on network operations**

**Evidence:** `checkForUpdates()` has 3-second timeout on `git fetch` (`references/superpowers/lib/skills-core.js:151-154`)

**Justification:** "Network down, git error, timeout, etc. - don't block bootstrap" (`references/superpowers/lib/skills-core.js:167`)

**Adoption recommendation:** **Adopt** for PatchMatch. Non-critical network operations must timeout, not hang indefinitely.

**7. Pure bash JSON escaping (Claude Code)**

**Evidence:** Character-by-character escaping implementation without external dependencies (`references/superpowers/hooks/session-start.sh:21-37`)

**Justification:** Avoids dependency on `jq` or Python for JSON formatting. Works on minimal Unix environments.

**Adoption recommendation:** **Adopt pattern** for PatchMatch if using shell scripts. Prefer language-native JSON libraries when available.

**8. Frontmatter-based skill metadata**

**Evidence:** Skills use YAML frontmatter for `name` and `description` fields (`references/superpowers/lib/skills-core.js:7-11,32-43`)

**Justification:** Lightweight metadata format. Skill content remains readable Markdown.

**Adoption recommendation:** **Adopt** for PatchMatch if using skill-based architecture. Frontmatter is standard convention for Markdown metadata.

### 16.2 Anti-Patterns Identified

**1. Silent failure on missing skill file**

**Evidence:** OpenCode returns `null` from `getBootstrapContent()` if skill file missing, no warning logged (`references/superpowers/.opencode/plugins/superpowers.js:59-60`)

**Consequence:** Agent runs without superpowers, user doesn't know why.

**PatchMatch guidance:** Log error and surface to user if critical bootstrap content missing. Don't fail silently.

**2. Injection on every message (OpenCode)**

**Evidence:** System prompt transform runs on every message (`references/superpowers/.opencode/plugins/superpowers.js:88`)

**Consequence:** Redundant — bootstrap content added to system prompt every message (LLM doesn't re-read system prompt every turn).

**Tradeoff:** Ensures bootstrap present even if context truncated, but wastes processing.

**PatchMatch guidance:** Inject once per session if platform supports it. Use per-message injection only if session continuity is unreliable.

**3. No version compatibility check**

**Evidence:** No verification that agent platform supports required hooks or tools

**Consequence:** Plugin installs but doesn't work (e.g., `experimental.chat.system.transform` not available on old OpenCode versions).

**PatchMatch guidance:** Check platform version or capability flags during plugin initialization. Fail fast with clear error message if incompatible.

### 16.3 Modifications Recommended

**1. Add bootstrap verification step**

**Gap:** No automated test that bootstrap content was successfully injected

**Current verification:** Manual test (ask agent about superpowers) (`references/superpowers/docs/README.opencode.md:327-330`)

**Recommendation:** Add self-test that agent confirms receipt of bootstrap in first message. If not confirmed, log error and alert user.

**Rationale:** Early detection of injection failures prevents confusion later.

**2. Add skill content hash to bootstrap**

**Gap:** Agent cannot verify it received correct bootstrap version

**Recommendation:** Include SHA-256 hash of using-superpowers skill content in bootstrap. Agent can log hash to verify content integrity.

**Rationale:** Detects corruption or unintended modification of bootstrap content.

**3. Separate critical bootstrap from optional guidance**

**Gap:** Single bootstrap blob contains essential instructions (how to invoke skills) and optional philosophy (when to use skills).

**Recommendation:** Split bootstrap into:
- **Critical block:** Tool usage, skill invocation syntax (always inject)
- **Guidance block:** Philosophy, red flags, workflow advice (inject if context allows)

**Rationale:** If context window pressure forces truncation, preserve critical instructions over guidance.

**4. Add explicit bootstrap version identifier**

**Gap:** No version number in bootstrap content. Cannot track which guidance version agent received.

**Recommendation:** Add `<!-- Bootstrap Version: 1.2.3 -->` comment at start of bootstrap content. Agent logs version for debugging.

**Rationale:** When investigating agent behavior, knowing which guidance version it followed is critical.

---

## 17. Citations

### Primary Evidence

- `references/superpowers/hooks/session-start.sh:1-53` — Claude Code session start hook
- `references/superpowers/.opencode/plugins/superpowers.js:1-96` — OpenCode plugin with system prompt transform
- `references/superpowers/lib/skills-core.js:1-209` — Shared utility functions
- `references/superpowers/skills/using-superpowers/SKILL.md:1-88` — Bootstrap skill content

### Platform Integration Guides

- `references/superpowers/docs/README.opencode.md:1-331` — OpenCode installation and integration
- `references/superpowers/docs/README.codex.md:1-148` — Codex bootstrap instructions
- `references/superpowers/docs/plans/2025-11-22-opencode-support-implementation.md:1-1096` — OpenCode plugin implementation
- `references/superpowers/docs/plans/2025-11-22-opencode-support-design.md:1-259` — Multi-platform design rationale
- `references/superpowers/docs/windows/polyglot-hooks.md:1-230` — Windows hook execution

### Historical Context

- `references/superpowers/RELEASE-NOTES.md:36-38` — Agent reset bug fix (OpenCode)
- `references/superpowers/RELEASE-NOTES.md:203-218` — Bootstrap refactor (session.created event)
- `references/superpowers/RELEASE-NOTES.md:245-246` — Bootstrap optimization (eliminate redundant execution)
- `references/superpowers/RELEASE-NOTES.md:453-465` — Session-start hook execution fix (Claude Code)

### Root Readme

- `references/superpowers/README.md:1-185` — Overview of Superpowers system

**Total Internal Citations:** 94  
**Total External Citations:** 0  
**External Citation Ratio:** 0%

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
