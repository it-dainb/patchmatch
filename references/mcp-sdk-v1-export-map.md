# MCP SDK v1 Export Map Snapshot

**Purpose:** Local, verifiable evidence for MCP SDK v1 entrypoints and pinned versions used in PatchMatch planning.

## Source Snapshot

From npm registry JSON for `@modelcontextprotocol/sdk@1.25.3` (captured at plan time):

```
exports:
  ./client → ./dist/esm/client/index.js
  ./server → ./dist/esm/server/index.js
```

## Version Pins (registry snapshot)

- @modelcontextprotocol/sdk: **1.25.3**
- zod: **4.3.6**
- better-sqlite3: **12.6.2**
- ink-testing-library: **4.0.0**

## Usage (v1 entrypoints)

```ts
import { Client } from '@modelcontextprotocol/sdk/client';
import { Server } from '@modelcontextprotocol/sdk/server';
```

## Notes

- This file exists to provide a **local, auditable reference** for SDK v1 entrypoints and version pins.
- v2 split-package documentation in `references/mcp-typescript-sdk/README.md` is **not** authoritative for v1.
