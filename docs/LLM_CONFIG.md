# LLM Configuration

PatchMatch supports flexible LLM configuration with multi-source precedence: CLI > Environment Variables > Config File.

## Configuration Sources

### 1. CLI Arguments (Highest Priority)

```bash
patchmatch run --intent intent.json \
  --provider anthropic \
  --model claude-3-opus \
  --base-url https://api.anthropic.com/v1 \
  --api-key sk-ant-xxx
```

### 2. Environment Variables (Medium Priority)

```bash
export PATCHMATCH_LLM_PROVIDER=openai
export OPENAI_MODEL=gpt-4-turbo
export OPENAI_BASE_URL=https://api.openai.com/v1
export OPENAI_API_KEY=sk-xxx

patchmatch run --intent intent.json
```

### 3. Config File (Lowest Priority)

`patchmatch.config.json`:
```json
{
  "retentionRuns": 20,
  "logPageSize": 200,
  "verification": {
    "strict": true
  },
  "sync": {
    "enabled": false,
    "basePath": ""
  },
  "mcpServers": [],
  "llm": {
    "provider": "openai",
    "model": "gpt-4.1",
    "baseUrl": "https://api.openai.com/v1",
    "apiKey": "sk-xxx",
    "stream": true
  }
}
```

## Precedence Rules

Configuration values are resolved in this order:

1. **CLI arguments** always override everything
2. **Environment variables** override config file
3. **Config file** provides defaults
4. **Built-in defaults** used if nothing else specified

### Example: Partial Override

Config file:
```json
{
  "llm": {
    "provider": "openai",
    "model": "gpt-4",
    "apiKey": "config-key"
  }
}
```

Environment:
```bash
export OPENAI_MODEL=gpt-4-turbo
```

CLI:
```bash
patchmatch run --intent intent.json --provider anthropic
```

**Resolved configuration**:
- `provider`: `anthropic` (from CLI)
- `model`: `gpt-4-turbo` (from env)
- `apiKey`: `config-key` (from config file)
- `stream`: `true` (built-in default)

## Security Best Practices

### DO NOT commit API keys to config files

Instead, use environment variables:

```bash
# .env (add to .gitignore)
OPENAI_API_KEY=sk-xxx

# Load before running
source .env
patchmatch run --intent intent.json
```

### Or use CLI arguments for one-off runs

```bash
patchmatch run --intent intent.json --api-key $OPENAI_API_KEY
```

## Supported Providers

The `provider` field is a string identifier. Common values:

- `openai` (default)
- `anthropic`
- `azure`
- `cohere`
- `custom` (with custom `baseUrl`)

## Schema

```typescript
interface LLMConfig {
  provider: string;        // Default: "openai"
  model: string;           // Default: "gpt-4.1"
  baseUrl?: string;        // Optional, provider-specific
  apiKey?: string;         // Optional, can be from env/config
  stream: boolean;         // Default: true
}
```

## Testing Precedence

Run the test suite to verify precedence rules:

```bash
npm test -- src/persistence/config-loader.test.ts
```

The test suite includes comprehensive precedence verification tests.
