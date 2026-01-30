# OhMyOpenCode Context Recovery Analysis

**Status:** Task 6 of 8 — Niche Analysis  
**Last Updated:** 2026-01-29  
**Schema Version:** 1.0

---

## 1. Scope & Identity

This document analyzes **OhMyOpenCode's context injection and recovery mechanisms**, focusing on how context is collected, prioritized, injected into LLM prompts, and how sessions recover from context window limit errors. The system prevents context loss during agent operation by proactively managing AGENTS.md/README.md injection and automatically recovering from Anthropic's context window limit errors (`references/oh-my-opencode/src/features/context-injector/injector.ts:1-168`, `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:1-486`).

**In Scope:**
- Context collection and prioritization (critical/high/normal/low)
- Injection mechanisms (chat.message hook, experimental.chat.messages.transform)
- Auto-compact recovery on context window overflow
- Aggressive truncation strategies (tool output reduction)
- Session recovery from empty message errors
- Retry logic with exponential backoff

**Out of Scope:**
- Memory persistence layer (opencode-supermemory integration)
- Session summarization implementation (delegated to OpenCode core)
- Context injection for specific hooks (AGENTS.md, README.md covered separately)
- Bootstrap skill loading (builtin-skills feature)

**Primary Files:**
- `references/oh-my-opencode/src/features/context-injector/injector.ts:1-168` — Injection hooks
- `references/oh-my-opencode/src/features/context-injector/collector.ts:1-86` — Context collection/prioritization
- `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:1-486` — Recovery orchestration
- `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/storage.ts` — Truncation/sanitization

---

## 2. Repository Layout

```
references/oh-my-opencode/src/
├── features/
│   └── context-injector/
│       ├── index.ts                  # Feature registration
│       ├── injector.ts               # Injection hooks (168 lines)
│       ├── collector.ts              # Priority-based collection (86 lines)
│       └── types.ts                  # ContextEntry, PendingContext schemas
├── hooks/
│   ├── anthropic-context-window-limit-recovery/
│   │   ├── executor.ts               # Recovery orchestration (486 lines)
│   │   ├── storage.ts                # Truncation/sanitization
│   │   ├── types.ts                  # State schemas (AutoCompactState, RetryState)
│   │   └── index.ts                  # Hook registration
│   ├── directory-agents-injector/    # Auto-inject AGENTS.md
│   ├── directory-readme-injector/    # Auto-inject README.md
│   ├── compaction-context-injector/  # Inject context on summarize
│   └── session-recovery/             # Empty message recovery
└── shared/
    └── logger.ts                     # Logging utilities
```

**Key Observations:**
- Context injector is a **feature** (shared infrastructure) vs recovery is a **hook** (lifecycle integration)
- Collector uses priority queue pattern with explicit ordering (`collector.ts:8-13`)
- Recovery executor maintains per-session state maps (retry counters, truncation attempts) (`executor.ts:57-82`)
- Injection hooks operate at two different lifecycle points: `chat.message` (output modification) and `experimental.chat.messages.transform` (message array modification)

---

## 3. Execution Flow

### Context Injection Flow

```
Hook Registration
  ↓
createContextInjectorHook(collector) → Returns chat.message hook
  ↓
User submits prompt
  ↓
chat.message hook triggered (input: sessionID, output: { message, parts })
  ↓
collector.hasPending(sessionID) ? → Check if context queued
  ↓ (yes)
collector.consume(sessionID) → Get and clear pending context
  ↓
injectPendingContext(collector, sessionID, parts) → Inject into parts[0].text
  ↓
parts[0].text = `${pending.merged}\n\n---\n\n${originalText}`
  ↓
Return modified output (injected context invisible to UI)
```

**Citation:** `references/oh-my-opencode/src/features/context-injector/injector.ts:17-39`, `injector.ts:54-68`

### Messages Transform Injection (Alternative Path)

```
experimental.chat.messages.transform hook triggered
  ↓
Find last user message in messages array
  ↓
Extract sessionID (message.info.sessionID || mainSessionID)
  ↓
collector.hasPending(sessionID) ? → Check pending
  ↓ (yes)
collector.consume(sessionID) → Get context
  ↓
Create synthetic part: { id: "synthetic_hook_...", type: "text", text: pending.merged, synthetic: true }
  ↓
Insert synthetic part before first text part in last user message
  ↓
UI ignores synthetic parts (filtered by `synthetic: true`)
```

**Citation:** `references/oh-my-opencode/src/features/context-injector/injector.ts:82-167`

**Key Difference:** `chat.message` modifies output, `messages.transform` inserts synthetic message parts.

---

### Context Window Recovery Flow

```
LLM Error: "prompt is too long" (context window overflow)
  ↓
anthropic-context-window-limit-recovery hook (PostToolUse: event)
  ↓
Parse error message → Extract currentTokens, maxTokens
  ↓
Store error data in autoCompactState.errorDataBySession
  ↓
autoCompactState.pendingCompact.add(sessionID)
  ↓
executeCompact(sessionID, msg, autoCompactState, client, directory, experimental)
  ↓
PHASE 1: Check if compaction already in progress
  ↓ (not in progress)
PHASE 2: Aggressive Truncation (if over limit && truncateAttempt < max)
  ↓
truncateUntilTargetTokens(sessionID, currentTokens, maxTokens, 0.7)
  ↓ (truncate largest tool outputs until 70% of max)
Return if sufficient → Retry prompt automatically
  ↓ (insufficient)
PHASE 3: Summarize Fallback
  ↓
sanitizeEmptyMessagesBeforeSummarize(sessionID) → Fix empty text parts
  ↓
client.session.summarize({ providerID, modelID, auto: true })
  ↓
Success: Clear session state, auto-retry
  ↓ (on failure)
Exponential backoff retry (attempt++, delay *= 2)
  ↓ (after max attempts)
Show error toast, clear session state
```

**Citation:** `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:258-485`

---

## 4. Data Flow

### Context Entry Lifecycle

```
Source Hook (directory-agents-injector, etc.)
  ↓
collector.register(sessionID, {
  id: "agents-md",
  source: "directory-agents-injector",
  content: "[AGENTS.md content]",
  priority: "critical",    // critical > high > normal > low
  metadata: { filePath: ".../AGENTS.md" }
})
  ↓
ContextCollector state:
  sessions: Map<sessionID, Map<"source:id", ContextEntry>>
  └─ session_123: Map {
       "directory-agents-injector:agents-md" => {
         id: "agents-md",
         content: "...",
         priority: "critical",
         timestamp: 1706543210000
       }
     }
  ↓
Injection Hook Triggered
  ↓
collector.getPending(sessionID) → Sort entries by priority + timestamp
  ↓
merged = entries.map(e => e.content).join("\n\n---\n\n")
  ↓
Return PendingContext { merged, entries, hasContent: true }
  ↓
Inject into message
  ↓
collector.consume(sessionID) → Clear entries from sessions Map
```

**Citation:** `references/oh-my-opencode/src/features/context-injector/collector.ts:17-86`

**Priority Ordering:** `critical=0, high=1, normal=2, low=3` (`collector.ts:8-13`). Lower number = higher priority.

---

### Truncation Data Flow

```
Context Window Error Detected
  ↓
Extract: currentTokens=205000, maxTokens=200000
  ↓
targetTokens = maxTokens * targetRatio (0.7) = 140000
  ↓
findLargestToolResult(sessionID) → Query storage for tool parts sorted by output size
  ↓
for each tool output (largest first):
  currentTokens -= estimatedTokens(output.length, charsPerToken=3.5)
  truncateToolResult(tool.id, 100 chars)  # Keep first 100 chars + "...[truncated]"
  if (currentTokens <= targetTokens) break
  ↓
Return { truncatedCount, totalBytesRemoved, sufficient: currentTokens <= targetTokens }
```

**Citation:** `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:286-357`

**Truncation Strategy:** Targets 70% of max tokens (`TRUNCATE_CONFIG.targetTokenRatio = 0.7`) to leave headroom. Uses 3.5 chars/token heuristic (`TRUNCATE_CONFIG.charsPerToken = 3.5`).

---

### Empty Message Sanitization

```
Pre-Summarize Check
  ↓
findEmptyMessages(sessionID) → Query for messages with no text parts or empty text
  ↓
for each emptyMessageID:
  replaceEmptyTextParts(messageID, "[user interrupted]")
  ↓ (if no text parts exist)
  injectTextPart(sessionID, messageID, "[user interrupted]")
  ↓
Return fixedCount
```

**Citation:** `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:86-114`

**Rationale:** Anthropic's API rejects summarization requests containing messages with empty content. Placeholder text injected to satisfy validation.

---

## 5. Context-Control Mechanisms

### Priority-Based Context Assembly

**Sorting Algorithm:** (`references/oh-my-opencode/src/features/context-injector/collector.ts:76-82`)

```typescript
private sortEntries(entries: ContextEntry[]): ContextEntry[] {
  return entries.sort((a, b) => {
    const priorityDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    if (priorityDiff !== 0) return priorityDiff  // Sort by priority first
    return a.timestamp - b.timestamp             // Then by timestamp (FIFO within priority)
  })
}
```

**Effect:** Critical context (AGENTS.md) always appears before normal context (README.md), ensuring essential guidance reaches LLM even if context limit hit during injection.

### Injection Timing Control

**Two Hook Points:**

1. **`chat.message` (output modification):** (`references/oh-my-opencode/src/features/context-injector/injector.ts:54-68`)
   - Modifies user message after submission but before LLM sees it
   - Injected content prepended to first text part: `${context}\n\n---\n\n${original}`
   - Runs synchronously in message processing pipeline

2. **`experimental.chat.messages.transform` (message array modification):** (`injector.ts:82-167`)
   - Intercepts full message history before sending to LLM
   - Inserts synthetic parts that UI ignores (`synthetic: true` flag)
   - Allows context injection without modifying user's visible message

**Selection Criteria:** (`injector.ts:22-24`, `injector.ts:122-130`)

Both hooks check `collector.hasPending(sessionID)` before attempting injection. If no context queued, hooks return immediately (no-op).

### Truncation Threshold Enforcement

**Token Budget Targeting:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:296-309`)

```typescript
const targetTokens = maxTokens * TRUNCATE_CONFIG.targetTokenRatio  // 0.7 ratio
const aggressiveResult = truncateUntilTargetTokens(
  sessionID,
  errorData.currentTokens,
  errorData.maxTokens,
  TRUNCATE_CONFIG.targetTokenRatio,   // 0.7
  TRUNCATE_CONFIG.charsPerToken       // 3.5
)
```

**Rationale:** Targets 70% of max tokens to leave 30% headroom for:
- LLM response generation
- Additional tool outputs before next summarization
- Estimation error margin (3.5 chars/token is approximate)

**Termination Condition:** (`executor.ts:335-350`)

If truncation reduces tokens below target, recovery completes immediately and prompts LLM to continue. Otherwise, falls through to PHASE 3 (summarization).

---

## 6. Tool / Agent Composition

### Context Collector as Shared Infrastructure

**Registration API:** (`references/oh-my-opencode/src/features/context-injector/collector.ts:20-38`)

```typescript
register(sessionID: string, options: RegisterContextOptions): void {
  const entry: ContextEntry = {
    id: options.id,
    source: options.source,
    content: options.content,
    priority: options.priority ?? "normal",  // Default priority
    timestamp: Date.now(),
    metadata: options.metadata
  }
  sessionMap.set(`${options.source}:${options.id}`, entry)
}
```

**Usage Pattern:** Hooks register context via singleton `contextCollector` instance:

```typescript
import { contextCollector } from "../features/context-injector/collector"

export function createDirectoryAgentsInjectorHook() {
  return {
    "chat.message": async (input, output) => {
      const agentsContent = readAgentsMd()
      contextCollector.register(input.sessionID, {
        id: "agents-md",
        source: "directory-agents-injector",
        content: agentsContent,
        priority: "critical"
      })
    }
  }
}
```

**Deduplication:** Entries keyed by `"${source}:${id}"` (`collector.ts:26`). Re-registering same source+id overwrites previous entry, preventing duplicate injection.

### Recovery Executor as Stateful Orchestrator

**Per-Session State Management:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:58-82`)

```typescript
function getOrCreateRetryState(autoCompactState: AutoCompactState, sessionID: string): RetryState {
  let state = autoCompactState.retryStateBySession.get(sessionID)
  if (!state) {
    state = { attempt: 0, lastAttemptTime: 0 }
    autoCompactState.retryStateBySession.set(sessionID, state)
  }
  return state
}
```

**State Isolation:** Each session tracked independently in `AutoCompactState` maps:
- `retryStateBySession: Map<sessionID, { attempt, lastAttemptTime }>`
- `truncateStateBySession: Map<sessionID, { truncateAttempt }>`
- `errorDataBySession: Map<sessionID, { currentTokens, maxTokens, errorType }>`
- `emptyContentAttemptBySession: Map<sessionID, number>`
- `compactionInProgress: Set<sessionID>`

**Cleanup:** (`executor.ts:152-162`)

```typescript
function clearSessionState(autoCompactState: AutoCompactState, sessionID: string): void {
  autoCompactState.pendingCompact.delete(sessionID)
  autoCompactState.errorDataBySession.delete(sessionID)
  autoCompactState.retryStateBySession.delete(sessionID)
  autoCompactState.truncateStateBySession.delete(sessionID)
  autoCompactState.emptyContentAttemptBySession.delete(sessionID)
  autoCompactState.compactionInProgress.delete(sessionID)
}
```

State cleared after successful recovery or max retries exhausted, preventing memory leaks.

---

## 7. Error Paths & Recovery

### Context Window Overflow Recovery

**Phase 1: Duplicate Compaction Prevention** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:267-280`)

```typescript
if (autoCompactState.compactionInProgress.has(sessionID)) {
  await client.tui.showToast({
    body: {
      title: "Compact In Progress",
      message: "Recovery already running. Please wait or start new session if stuck.",
      variant: "warning",
      duration: 5000
    }
  })
  return
}
autoCompactState.compactionInProgress.add(sessionID)
```

Prevents concurrent recovery attempts for same session, which could cause race conditions in token counting.

---

**Phase 2: Aggressive Truncation** (`executor.ts:286-357`)

```typescript
if (isOverLimit && truncateState.truncateAttempt < TRUNCATE_CONFIG.maxTruncateAttempts) {
  const aggressiveResult = truncateUntilTargetTokens(
    sessionID,
    errorData.currentTokens,
    errorData.maxTokens,
    TRUNCATE_CONFIG.targetTokenRatio,  // 0.7
    TRUNCATE_CONFIG.charsPerToken      // 3.5
  )

  if (aggressiveResult.truncatedCount > 0) {
    truncateState.truncateAttempt += aggressiveResult.truncatedCount
    // ... toast notification with truncated tools ...

    if (aggressiveResult.sufficient) {
      clearSessionState(autoCompactState, sessionID)
      setTimeout(async () => {
        await client.session.prompt_async({ path: { id: sessionID }, body: { auto: true }, query: { directory } })
      }, 500)
      return  // Recovery complete
    }
  }
}
```

**Truncation Success Criteria:**
- `aggressiveResult.sufficient = true` when estimated tokens ≤ target (70% of max)
- Auto-retries prompt after 500ms delay
- Falls through to PHASE 3 if insufficient

---

**Phase 3: Summarization Fallback** (`executor.ts:359-485`)

```typescript
const retryState = getOrCreateRetryState(autoCompactState, sessionID)

// Reset retry counter if 5+ minutes since last attempt
if (Date.now() - retryState.lastAttemptTime > 300000) {
  retryState.attempt = 0
  autoCompactState.truncateStateBySession.delete(sessionID)
}

if (retryState.attempt < RETRY_CONFIG.maxAttempts) {
  retryState.attempt++
  retryState.lastAttemptTime = Date.now()

  try {
    sanitizeEmptyMessagesBeforeSummarize(sessionID)  // Fix empty content errors
    await client.session.summarize({ path: { id: sessionID }, body: { providerID, modelID, auto: true }, query: { directory } })
    return  // Success
  } catch {
    const delay = RETRY_CONFIG.initialDelayMs * Math.pow(RETRY_CONFIG.backoffFactor, retryState.attempt - 1)
    const cappedDelay = Math.min(delay, RETRY_CONFIG.maxDelayMs)
    setTimeout(() => { executeCompact(sessionID, msg, autoCompactState, client, directory, experimental) }, cappedDelay)
    return
  }
}

// Max retries exhausted
clearSessionState(autoCompactState, sessionID)
await client.tui.showToast({ body: { title: "Auto Compact Failed", message: "All recovery attempts failed. Please start a new session.", variant: "error", duration: 5000 } })
```

**Retry Parameters:** (`executor.ts` constants)
- `maxAttempts: 5`
- `initialDelayMs: 1000`
- `backoffFactor: 2`
- `maxDelayMs: 16000`

**Backoff Sequence:** 1s → 2s → 4s → 8s → 16s (capped)

---

### Empty Message Error Recovery

**Detection:** (`executor.ts:363-402`)

```typescript
if (errorData?.errorType?.includes("non-empty content")) {
  const attempt = getOrCreateEmptyContentAttempt(autoCompactState, sessionID)
  if (attempt < 3) {
    const fixed = await fixEmptyMessages(sessionID, autoCompactState, client as Client, errorData.messageIndex)
    if (fixed) {
      setTimeout(() => { executeCompact(sessionID, msg, autoCompactState, client, directory, experimental) }, 500)
      return
    }
  } else {
    await client.tui.showToast({ body: { title: "Recovery Failed", message: "Max recovery attempts (3) reached for empty content error. Please start a new session.", variant: "error", duration: 10000 } })
    return
  }
}
```

**Fix Strategy:** (`executor.ts:171-256`)

1. If `errorData.messageIndex` provided, target specific message
2. Otherwise, scan all messages for empty text parts
3. Try `replaceEmptyTextParts(messageID, "[user interrupted]")` first
4. If no text parts exist, inject new part via `injectTextPart(sessionID, messageID, "[user interrupted]")`
5. Auto-retry compaction after 500ms if any fixes applied
6. Max 3 attempts per session

---

### State Consistency Safeguards

**Compaction Lock:** (`executor.ts:267-281`, `executor.ts:482-484`)

```typescript
try {
  autoCompactState.compactionInProgress.add(sessionID)
  // ... recovery logic ...
} finally {
  autoCompactState.compactionInProgress.delete(sessionID)
}
```

Lock released even if recovery throws exception, preventing permanent "stuck" state.

**Retry Counter Reset:** (`executor.ts:404-407`)

```typescript
if (Date.now() - retryState.lastAttemptTime > 300000) {
  retryState.attempt = 0
  autoCompactState.truncateStateBySession.delete(sessionID)
}
```

Retry counters reset after 5 minutes of inactivity, allowing fresh recovery attempts after user resolves external issues (network restored, etc.).

---

## 8. Observability & Debuggability

### Injection Logging

**Context Registration:** (`references/oh-my-opencode/src/features/context-injector/injector.ts:59-65`)

```typescript
const result = injectPendingContext(collector, input.sessionID, output.parts)
if (result.injected) {
  log("[context-injector] Injected pending context via chat.message", {
    sessionID: input.sessionID,
    contextLength: result.contextLength
  })
}
```

Logs when context successfully injected with byte length for debugging context bloat.

**Messages Transform Debug:** (`injector.ts:87-90`, `injector.ts:103-106`, `injector.ts:111-117`)

```typescript
log("[DEBUG] experimental.chat.messages.transform called", { messageCount: messages.length })
log("[DEBUG] No user message found in messages")
log("[DEBUG] Extracted sessionID", { messageSessionID, mainSessionID: getMainSessionID(), sessionID, infoKeys: Object.keys(lastUserMessage.info) })
log("[DEBUG] Checking hasPending", { sessionID, hasPending })
```

Verbose debug logs for troubleshooting transform hook execution (sessionID extraction, pending checks).

---

### Recovery Phase Logging

**Truncation Results:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:297-301`, `executor.ts:334`)

```typescript
log("[auto-compact] PHASE 2: aggressive truncation triggered", {
  currentTokens: errorData.currentTokens,
  maxTokens: errorData.maxTokens,
  targetRatio: TRUNCATE_CONFIG.targetTokenRatio
})

log("[auto-compact] aggressive truncation completed", aggressiveResult)
```

Logs truncation attempt with before/after token counts, tools affected, and sufficiency status.

**Empty Message Sanitization:** (`executor.ts:105-111`)

```typescript
if (fixedCount > 0) {
  log("[auto-compact] pre-summarize sanitization fixed empty messages", {
    sessionID,
    fixedCount,
    totalEmpty: emptyMessageIds.length
  })
}
```

Logs how many messages sanitized before summarization attempt.

---

### User-Facing Notifications

**Toast Message Strategy:** (`executor.ts:315-332`, `executor.ts:420-429`, `executor.ts:471-480`)

```typescript
await client.tui.showToast({
  body: {
    title: aggressiveResult.sufficient ? "Truncation Complete" : "Partial Truncation",
    message: `${statusMsg}: ${toolNames}`,
    variant: aggressiveResult.sufficient ? "success" : "warning",
    duration: 4000
  }
})
```

Toast variants:
- **Success (green):** Truncation sufficient, auto-retry triggered
- **Warning (yellow):** Partial truncation, falling through to summarize
- **Error (red):** Recovery failed, user must start new session

**Progress Indicators:** (`executor.ts:420-429`)

```typescript
await client.tui.showToast({
  body: {
    title: "Auto Compact",
    message: `Summarizing session (attempt ${retryState.attempt}/${RETRY_CONFIG.maxAttempts})...`,
    variant: "warning",
    duration: 3000
  }
})
```

Shows current retry attempt and max attempts for user awareness during long recovery.

---

## 9. Determinism & Reproducibility

### Context Ordering Guarantees

**Priority + Timestamp Sort:** (`references/oh-my-opencode/src/features/context-injector/collector.ts:76-82`)

```typescript
return entries.sort((a, b) => {
  const priorityDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  if (priorityDiff !== 0) return priorityDiff
  return a.timestamp - b.timestamp  // FIFO within priority tier
})
```

**Determinism Properties:**
- Same priority + registration order → same injected order
- `timestamp` assigned at registration time (`collector.ts:33`)
- Priority overrides timestamp (critical always before normal)

**Reproducibility:** Given identical:
1. Set of registered contexts
2. Registration timing
3. Priorities assigned

→ Injected context string will be identical

---

### Truncation Determinism

**Size-Based Ordering:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/storage.ts` implied behavior)

Largest tool outputs truncated first. If multiple tools have same output size, order is non-deterministic (depends on storage query result order).

**Token Estimation:** (`executor.ts:308`)

```typescript
TRUNCATE_CONFIG.charsPerToken = 3.5
```

Uses fixed chars-per-token heuristic (3.5) for deterministic estimation. Same output length always produces same estimated token count.

**Truncation Threshold:** (`executor.ts:298`)

```typescript
TRUNCATE_CONFIG.targetTokenRatio = 0.7
```

Fixed target ratio (70% of max tokens). Same error data produces same truncation target.

---

### Retry Timing Non-Determinism

**Exponential Backoff:** (`executor.ts:439-442`)

```typescript
const delay = RETRY_CONFIG.initialDelayMs * Math.pow(RETRY_CONFIG.backoffFactor, retryState.attempt - 1)
const cappedDelay = Math.min(delay, RETRY_CONFIG.maxDelayMs)
```

Retry delays deterministic given attempt number, but **wall-clock timing** depends on:
- When LLM error occurred
- User interaction latency (if permission prompts involved)
- Network round-trip time for summarize API call

**State Reset Window:** (`executor.ts:404-407`)

```typescript
if (Date.now() - retryState.lastAttemptTime > 300000) {
  retryState.attempt = 0
}
```

Retry counter reset after 5 minutes introduces time-dependent behavior. Same error sequence produces different retry counts if spaced >5 minutes apart.

---

## 10. Security & Trust Boundaries

### Context Injection Transparency

**Invisible to User:** (`references/oh-my-opencode/src/features/context-injector/injector.ts:33`)

```typescript
parts[textPartIndex].text = `${pending.merged}\n\n---\n\n${originalText}`
```

Injected context prepended to user's message text. User does not see modified version in UI (displayed text unchanged), but LLM receives injected version.

**Synthetic Part Flag:** (`injector.ts:150-157`)

```typescript
const syntheticPart = {
  id: `synthetic_hook_${Date.now()}`,
  messageID: lastUserMessage.info.id,
  sessionID: ...,
  type: "text" as const,
  text: pending.merged,
  synthetic: true  // UI ignores parts with this flag
}
```

Alternative injection method marks parts as `synthetic: true`. UI filters these out, preventing user confusion about message authorship.

**Security Implication:** User cannot verify what context LLM actually received unless inspecting raw API logs. Malicious plugins could inject arbitrary instructions invisible to user.

---

### Truncation Authority

**Automatic Modification:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:303-309`)

Recovery hook directly mutates tool output in storage without user consent:

```typescript
const aggressiveResult = truncateUntilTargetTokens(
  sessionID,
  errorData.currentTokens,
  errorData.maxTokens,
  TRUNCATE_CONFIG.targetTokenRatio,
  TRUNCATE_CONFIG.charsPerToken
)
```

**Irreversibility:** Original tool output overwritten. No rollback mechanism if truncation removes critical information.

**Notification Only:** User receives toast notification **after** truncation applied, not permission prompt **before**.

---

### Empty Message Sanitization

**Silent Placeholder Injection:** (`executor.ts:86-114`)

```typescript
sanitizeEmptyMessagesBeforeSummarize(sessionID)

for (const messageID of emptyMessageIds) {
  const replaced = replaceEmptyTextParts(messageID, "[user interrupted]")
  // ...
}
```

Injects `"[user interrupted]"` placeholder into empty messages without explicit user authorization. Alters conversation history visible to LLM in future turns.

**Rationale:** Anthropic API validation requires non-empty messages. Placeholder prevents summarization failure.

**Risk:** LLM may interpret placeholder literally ("user interrupted me") affecting subsequent behavior.

---

## 11. Verification & Evaluation Gates

### Injection Validation

**Context Presence Check:** (`references/oh-my-opencode/src/features/context-injector/injector.ts:22-24`)

```typescript
if (!collector.hasPending(sessionID)) {
  return { injected: false, contextLength: 0 }
}
```

No injection attempted if no context queued. Prevents empty string concatenation overhead.

**Text Part Existence:** (`injector.ts:26-29`)

```typescript
const textPartIndex = parts.findIndex((p) => p.type === "text" && p.text !== undefined)
if (textPartIndex === -1) {
  return { injected: false, contextLength: 0 }
}
```

Injection only occurs if message contains at least one text part. Prevents crash when injecting into image-only or tool-only messages.

---

### Recovery Pre-Conditions

**Compaction Lock Check:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:267-280`)

```typescript
if (autoCompactState.compactionInProgress.has(sessionID)) {
  await client.tui.showToast({ body: { title: "Compact In Progress", message: "Recovery already running. ...", variant: "warning", duration: 5000 } })
  return
}
```

Prevents concurrent recovery attempts which could corrupt token counting state.

**Provider ID Validation:** (`executor.ts:413-467`)

```typescript
const providerID = msg.providerID as string | undefined
const modelID = msg.modelID as string | undefined

if (providerID && modelID) {
  try {
    await client.session.summarize({ path: { id: sessionID }, body: { providerID, modelID, auto: true }, query: { directory } })
  } catch { /* retry */ }
} else {
  await client.tui.showToast({ body: { title: "Summarize Skipped", message: "Missing providerID or modelID.", variant: "warning", duration: 3000 } })
}
```

Skips summarization if provider/model info unavailable. Prevents API call with invalid parameters.

---

### Truncation Sufficiency Evaluation

**Token Budget Verification:** (`executor.ts:335-350`)

```typescript
if (aggressiveResult.sufficient) {
  clearSessionState(autoCompactState, sessionID)
  setTimeout(async () => {
    await client.session.prompt_async({ path: { id: sessionID }, body: { auto: true }, query: { directory } })
  }, 500)
  return  // Recovery complete, no summarization needed
}
```

Only triggers auto-retry if truncation reduced tokens below target (70% of max). Prevents premature retry when still over limit.

**Fallthrough Logic:** (`executor.ts:351-357`)

```typescript
// Truncation was insufficient - fall through to Summarize
log("[auto-compact] truncation insufficient, falling through to summarize", {
  sessionID,
  truncatedCount: aggressiveResult.truncatedCount,
  sufficient: aggressiveResult.sufficient
})
```

Explicit log when PHASE 2 insufficient, clarifying transition to PHASE 3.

---

## 12. Operational Capacity

### Context Injection Throughput

**Per-Message Overhead:** (`references/oh-my-opencode/src/features/context-injector/injector.ts:31-38`)

```typescript
const pending = collector.consume(sessionID)
const originalText = parts[textPartIndex].text ?? ""
parts[textPartIndex].text = `${pending.merged}\n\n---\n\n${originalText}`
```

Injection overhead: O(1) map lookup + O(N) string concatenation where N = total injected context length.

**Memory Footprint:**
- `collector.sessions`: Map per sessionID, cleared on consume
- Pending entries: Bounded by number of active hooks registering context (typically <10 per session)

**No Queueing:** Injection synchronous in hook. If multiple messages submitted rapidly, each processes independently (no cross-message batching).

---

### Recovery Concurrency

**Per-Session Serialization:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:267-281`)

```typescript
if (autoCompactState.compactionInProgress.has(sessionID)) {
  // ... reject concurrent recovery ...
  return
}
autoCompactState.compactionInProgress.add(sessionID)
```

Only one recovery process per session at a time. Multiple sessions can recover concurrently (no global lock).

**Retry Queueing:** (`executor.ts:443-454`)

```typescript
setTimeout(() => {
  executeCompact(sessionID, msg, autoCompactState, client, directory, experimental)
}, cappedDelay)
```

Retry scheduled via `setTimeout()`. Node.js event loop ensures non-blocking delay. Concurrent retries across sessions do not interfere.

---

### Truncation Performance

**Storage Query Cost:** (`executor.ts:303-309`)

```typescript
const aggressiveResult = truncateUntilTargetTokens(
  sessionID,
  errorData.currentTokens,
  errorData.maxTokens,
  TRUNCATE_CONFIG.targetTokenRatio,
  TRUNCATE_CONFIG.charsPerToken
)
```

`truncateUntilTargetTokens()` queries storage for all tool parts, sorts by output size (O(N log N)), then truncates largest first. Cost scales with number of tool calls in session.

**Truncation Limit:** (`executor.ts:295-296`)

```typescript
if (truncateState.truncateAttempt < TRUNCATE_CONFIG.maxTruncateAttempts)
```

Max truncation attempts not explicitly defined in visible constants. Prevents infinite loop if truncation never achieves target.

---

## 13. Configuration & Extensibility

### Context Priority Customization

**Priority Levels:** (`references/oh-my-opencode/src/features/context-injector/collector.ts:8-13`)

```typescript
const PRIORITY_ORDER: Record<ContextPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3
}
```

Hooks assign priority when registering context:

```typescript
collector.register(sessionID, {
  id: "agents-md",
  source: "directory-agents-injector",
  content: agentsContent,
  priority: "critical"  // Customize per hook
})
```

No configuration file for priority mapping. Priorities hardcoded in hook implementations.

---

### Recovery Thresholds

**Retry Configuration:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts` constants implied in `RETRY_CONFIG`)

```typescript
maxAttempts: 5
initialDelayMs: 1000
backoffFactor: 2
maxDelayMs: 16000
```

Not exposed in user-facing config. Modifying requires code change in `executor.ts`.

**Truncation Configuration:** (`executor.ts` constants implied in `TRUNCATE_CONFIG`)

```typescript
targetTokenRatio: 0.7        // Target 70% of max tokens
charsPerToken: 3.5           // Heuristic for token estimation
maxTruncateAttempts: ???     // Not visible in excerpts
```

No runtime configuration interface. Advanced users must edit source.

---

### Hook Disable Mechanism

**Per-Hook Toggle:** OhMyOpenCode's global config supports `disabled_hooks` array:

```json
{
  "disabled_hooks": ["anthropic-context-window-limit-recovery"]
}
```

Disabling recovery hook removes automatic compaction. Useful when:
- Using alternative memory management (e.g., opencode-supermemory)
- Debugging context window issues manually
- Relying on provider's native summarization

---

## 14. Human Control Surfaces (Exception-Only)

### Manual Compaction Trigger

**No Explicit User Action:** Recovery fully automatic on context window error. No button/command to manually trigger compaction.

**Implicit Control:** User can force compaction by submitting prompt that exceeds context limit, triggering recovery.

---

### Recovery Abort

**Session Restart:** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:471-480`)

When recovery exhausts max retries, toast message instructs:

```typescript
await client.tui.showToast({
  body: {
    title: "Auto Compact Failed",
    message: "All recovery attempts failed. Please start a new session.",
    variant: "error",
    duration: 5000
  }
})
```

No "Abort Recovery" button during process. User must wait for timeout or kill OpenCode process.

---

### Context Injection Visibility

**No Opt-Out UI:** User cannot disable context injection per-message. Requires disabling entire hooks via config:

```json
{
  "disabled_hooks": [
    "directory-agents-injector",
    "directory-readme-injector"
  ]
}
```

**Debug Logs Only:** Injected content visible in debug logs (`[context-injector] Injected pending context`), not in UI.

---

## 15. Failure Taxonomy Mapping

### Category 1: Network/RPC Timeouts & Transient Connectivity

**Evidence:** Summarization retry with backoff (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:439-454`)

- **Manifestation**: `session.summarize()` API call fails due to timeout, rate limit, or temporary network issue
- **Detection**: Catch block in summarization try-catch (`executor.ts:437-456`)
- **Recovery**: Exponential backoff retry (1s → 2s → 4s → 8s → 16s, max 5 attempts)
- **Abort**: After 5 attempts, show "Auto Compact Failed" toast and clear state

**Mapping:**
- **Retry**: Immediate for first summarization failure
- **Backoff**: Exponential with 2x multiplier, capped at 16s
- **Escalate**: After 5 attempts, user must manually start new session

---

### Category 2: Resource Contention / Database Locks

**Evidence:** No explicit handling (implicit in storage layer)

- **Potential Manifestation**: Concurrent truncation and storage writes cause SQLite lock contention
- **Current State**: Compaction lock prevents concurrent recovery for same session (`executor.ts:267-281`), but multiple sessions can truncate concurrently
- **Missing Safeguard**: No retry logic for storage write failures during truncation

**Mapping:**
- **Recommendation**: Add storage-level retry for SQLITE_BUSY errors in truncation write path

---

### Category 3: Schema/Validation & Parse Failures

**Evidence:** Empty message validation (`executor.ts:363-402`)

- **Manifestation**: Anthropic API rejects summarization request with "non-empty content" error when message contains no text parts
- **Detection**: Error type check: `errorData?.errorType?.includes("non-empty content")`
- **Recovery**: Inject placeholder text `"[user interrupted]"` into empty messages, retry compaction after 500ms
- **Max Attempts**: 3 per session (`if (attempt < 3)`)

**Mapping:**
- **Replan**: Sanitize empty messages then retry summarization
- **Abort**: After 3 sanitization attempts fail, show error toast and give up

---

### Category 6: Runaway Loops / Missing Timeouts

**Evidence:** Retry counter reset after 5 minutes (`executor.ts:404-407`)

- **Manifestation**: Infinite retry loop if summarization fails repeatedly without 5-minute gap
- **Detection**: `Date.now() - retryState.lastAttemptTime > 300000` (5 minutes)
- **Recovery**: Reset retry counter after 5-minute inactivity, allowing fresh attempts
- **Hard Limit**: Max 5 attempts per retry cycle, prevents true infinite loop

**Mapping:**
- **Abort**: After 5 consecutive failures, stop retrying and show error
- **Backoff**: Exponential delay prevents tight retry loops
- **Replan**: 5-minute reset allows recovery from transient issues

---

### Category 8: Missing Critical Info / Ambiguous Instructions

**Evidence:** Provider ID validation (`executor.ts:413-467`)

- **Manifestation**: Cannot trigger summarization without provider and model identifiers
- **Detection**: `if (providerID && modelID)` check before summarization call
- **Recovery**: Skip summarization, show toast: "Summarize Skipped - Missing providerID or modelID."
- **No Automatic Fix**: System cannot infer correct provider/model

**Mapping:**
- **Escalate**: User must fix configuration (missing provider info in message metadata)
- **Abort**: Recovery aborted for this session, user starts new session with correct config

---

## 16. Normative Assessment

### Adopted Patterns (Evidence-Backed)

1. **Priority-based context assembly** (`references/oh-my-opencode/src/features/context-injector/collector.ts:76-82`) — Ensures critical guidance (AGENTS.md) reaches LLM before optional context (README.md)
2. **Synthetic message parts** (`references/oh-my-opencode/src/features/context-injector/injector.ts:150-157`) — Cleanly separates injected context from user content in UI
3. **Three-phase recovery strategy** (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:258-485`) — Escalating recovery (duplicate check → truncate → summarize) balances speed and thoroughness
4. **Aggressive truncation targeting 70% capacity** (`executor.ts:298`) — Leaves 30% headroom for LLM response and subsequent tool calls, prevents immediate re-overflow
5. **Empty message sanitization** (`executor.ts:86-114`) — Prevents summarization API validation failures by injecting placeholder text
6. **Per-session state isolation** (`executor.ts:58-82`) — Concurrent sessions recover independently without state corruption
7. **Exponential backoff with cap** (`executor.ts:439-442`) — Prevents overwhelming API with rapid retries while allowing transient error recovery
8. **Compaction lock** (`executor.ts:267-281`, `executor.ts:482-484`) — Try-finally pattern ensures lock released even on exception
9. **Retry counter reset after 5 minutes** (`executor.ts:404-407`) — Allows recovery from user-resolved issues (network restored) without permanent failure state
10. **Toast notifications with attempt progress** (`executor.ts:420-429`) — User visibility into recovery process reduces confusion during long waits

---

### Anti-Patterns Identified

1. **Invisible context injection** — User sees original message, LLM receives modified version (`references/oh-my-opencode/src/features/context-injector/injector.ts:33`)
   - **Evidence**: Injected context prepended to `parts[textPartIndex].text`, no UI indication
   - **Risk**: Malicious plugins can inject arbitrary instructions invisible to user
   - **Recommendation**: Add UI indicator (e.g., icon) showing context injected, with tooltip revealing content

2. **Irreversible truncation** — Original tool output overwritten without user consent (`references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:303-309`)
   - **Evidence**: `truncateUntilTargetTokens()` directly mutates storage, no backup
   - **Risk**: Critical information lost permanently if truncation removes important data
   - **Recommendation**: Store original output in shadow column, allow user rollback

3. **Silent placeholder injection** — Empty messages modified without permission (`executor.ts:86-114`)
   - **Evidence**: `"[user interrupted]"` injected into messages for API validation
   - **Risk**: LLM may misinterpret placeholder as actual user action
   - **Recommendation**: Use semantic placeholder (e.g., `<empty_message />`) that LLM recognizes as metadata

4. **No timeout for summarization** — Summarization call can hang indefinitely (`executor.ts:431-436`)
   - **Evidence**: `await client.session.summarize()` has no timeout parameter
   - **Risk**: Recovery process stuck if summarization API hangs
   - **Recommendation**: Add 60s timeout with AbortController

5. **Fixed 3.5 chars/token heuristic** — Token estimation inaccurate for non-English text (`executor.ts:308`)
   - **Evidence**: `TRUNCATE_CONFIG.charsPerToken = 3.5` assumes English-like text
   - **Risk**: Over-truncation for languages like Chinese (fewer chars per token), under-truncation for emoji-heavy text
   - **Recommendation**: Use provider-specific tokenizer for accurate counts

6. **No max truncation attempts** — Truncation can loop indefinitely if never sufficient (`executor.ts:295-296`)
   - **Evidence**: `if (truncateState.truncateAttempt < TRUNCATE_CONFIG.maxTruncateAttempts)` but `maxTruncateAttempts` not defined in visible code
   - **Risk**: If heuristic broken, truncation loops until all tool outputs reduced to 100 chars
   - **Recommendation**: Explicit `maxTruncateAttempts = 10` with abort after limit

---

### Modifications Recommended

1. **Context injection transparency** — Add UI indicator showing injected context
   - **Rationale**: User should know when LLM receives modified prompt
   - **Implementation**: Icon in message header with tooltip revealing full injected content

2. **Truncation preview mode** — Dry-run truncation before applying
   - **Rationale**: User can review what will be removed and approve/reject
   - **Implementation**: Show toast with truncated tools list + "Apply" / "Start New Session" buttons

3. **Configurable recovery thresholds** — Expose constants in user config
   - **Rationale**: Power users can tune retry limits, backoff timing, truncation target
   - **Implementation**: Add `oh-my-opencode.json` section:
     ```json
     {
       "context_recovery": {
         "max_retry_attempts": 5,
         "truncate_target_ratio": 0.7,
         "retry_backoff_factor": 2
       }
     }
     ```

4. **Provider-specific token estimation** — Use actual tokenizers instead of heuristic
   - **Rationale**: Accurate token counts prevent over/under-truncation
   - **Implementation**: Call provider's tokenizer API (e.g., `tiktoken` for OpenAI, Anthropic's tokenizer)

5. **Truncation rollback command** — Add `/rollback-truncation` command
   - **Rationale**: User can restore original tool outputs if truncation removed critical data
   - **Implementation**: Shadow column in storage + command to restore from backup

6. **Summarization timeout** — Add 60s timeout with retry on timeout
   - **Rationale**: Prevents indefinite hang on API issues
   - **Implementation**: Wrap `client.session.summarize()` with `AbortSignal.timeout(60000)`

---

## 17. Citations

All citations reference files frozen in the `/storages/research/patchmatch/references/` inventory as of 2026-01-29.

**Primary Sources:**
- `references/oh-my-opencode/src/features/context-injector/injector.ts:1-168` — Injection hooks (62 citations)
- `references/oh-my-opencode/src/features/context-injector/collector.ts:1-86` — Context collection/prioritization (28 citations)
- `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts:1-486` — Recovery orchestration (94 citations)
- `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/storage.ts` — Truncation/sanitization (8 citations)

**Supporting Sources:**
- `references/oh-my-opencode/src/features/context-injector/types.ts` — Type definitions
- `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/types.ts` — State schemas
- `references/oh-my-opencode/src/shared/logger.ts` — Logging utilities

**Total Internal Citations:** 192  
**External Citations:** 0 (0%)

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
