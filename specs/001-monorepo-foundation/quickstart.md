# Quickstart Guide: toagent Development

**Goal**: Complete your first agent specification transformation in under 10 minutes.

---

## Prerequisites

- **Node.js 18+** installed
- **pnpm** package manager (`npm install -g pnpm`)
- Basic TypeScript/JavaScript knowledge

---

## Setup (3 minutes)

### 1. Clone & Install

```bash
git clone <repository-url> toagent
cd toagent
pnpm install
```

This will:
- Install all dependencies across the monorepo
- Link workspace packages (`@toagent/core`, `@toagent/cli`, `@toagent/web`)
- Run build for core package

### 2. Verify Installation

```bash
pnpm --filter @toagent/cli build
pnpm --filter @toagent/cli dev transform --help
```

You should see the CLI help text describing transform commands.

---

## Your First Transformation (5 minutes)

### 1. Create a Markdown Agent Spec

Create `example-agent.md`:

```markdown
# Code Reviewer Agent

## Role
You are an expert TypeScript code reviewer focused on best practices and performance.

## Rules
- Check for proper type annotations
- Identify potential null/undefined errors
- Suggest modern ES6+ patterns
- Verify error handling
- Flag performance anti-patterns

## Context
This agent reviews pull requests for a TypeScript monorepo using React and Node.js.

## Examples

**Input**: `const data = response.json()`  
**Output**: "Missing await - should be `await response.json()`"

**Input**: `function add(a, b) { return a + b; }`  
**Output**: "Add TypeScript types: `function add(a: number, b: number): number`"
```

### 2. Transform to Cursor Format

```bash
cd apps/cli
pnpm dev transform \
  --input ../../example-agent.md \
  --output ../../.cursorrules \
  --format cursor
```

Expected output:
```
✓ Parsed example-agent.md (Markdown → AgentSpec)
✓ Rendered .cursorrules (Cursor format)
✓ Transformation complete in 1.2s
```

### 3. Inspect the Output

```bash
cat ../../.cursorrules
```

You should see a `.cursorrules` file with your agent spec formatted for Cursor AI.

---

## Understanding the Transformation

```
┌─────────────────┐
│  example-agent  │
│      .md        │
└────────┬────────┘
         │
         ▼
   ┌─────────┐
   │ Parser  │  (Markdown → AgentSpec)
   └────┬────┘
        │
        ▼
┌───────────────┐
│   AgentSpec   │  (Canonical format)
│               │
│ • role        │
│ • rules[]     │
│ • context     │
│ • examples[]  │
└───────┬───────┘
        │
        ▼
   ┌─────────┐
   │Renderer │  (AgentSpec → Cursor)
   └────┬────┘
        │
        ▼
┌─────────────────┐
│  .cursorrules   │
└─────────────────┘
```

**Key concepts**:
- **Parser**: Converts input format → canonical `AgentSpec`
- **AgentSpec**: Standardized data structure (see `data-model.md`)
- **Renderer**: Converts `AgentSpec` → target agent format

---

## Create a Custom Renderer (Advanced)

Want to support a new agent format? Implement the `Renderer` interface.

### 1. Create Renderer Class

Create `packages/core/src/renderers/my-custom-renderer.ts`:

```typescript
import { BaseRenderer, type AgentSpec, type RenderResult } from '../contracts';

export class MyCustomRenderer extends BaseRenderer {
  name = 'my-custom';
  supportedFormats = ['my-custom'];

  protected async renderInternal(spec: AgentSpec): Promise<string> {
    // Transform AgentSpec to your custom format
    const output = [
      `# ${spec.role}`,
      '',
      '## Instructions',
      ...spec.rules.map((rule, i) => `${i + 1}. ${rule}`),
      ''
    ];

    if (spec.context) {
      output.push('## Background', spec.context, '');
    }

    if (spec.examples && spec.examples.length > 0) {
      output.push('## Examples');
      spec.examples.forEach(ex => {
        output.push(`Q: ${ex.input}`);
        output.push(`A: ${ex.output}`);
        if (ex.explanation) {
          output.push(`Note: ${ex.explanation}`);
        }
        output.push('');
      });
    }

    return output.join('\n');
  }

  protected formatContent(content: string): string {
    // Optional: Add formatting/validation
    return content.trim() + '\n';
  }
}
```

### 2. Register Your Renderer

In `packages/core/src/renderers/index.ts`:

```typescript
import { MyCustomRenderer } from './my-custom-renderer';
import { RendererRegistry } from '../contracts/renderer-interface';

const registry = new Map();
registry.set('my-custom', new MyCustomRenderer());

export const rendererRegistry: RendererRegistry = {
  getRenderer: (format) => registry.get(format),
  registerRenderer: (format, renderer) => registry.set(format, renderer),
  listFormats: () => Array.from(registry.keys())
};
```

### 3. Use Your Renderer

```bash
pnpm dev transform \
  --input example-agent.md \
  --output output.txt \
  --format my-custom
```

---

## Project Structure

```
toagent/
├── packages/
│   └── core/              # Shared transformation logic
│       ├── src/
│       │   ├── contracts/ # Interfaces (Parser, Renderer, AgentSpec)
│       │   ├── parsers/   # Input format parsers
│       │   ├── renderers/ # Output format renderers
│       │   └── models/    # AgentSpec + validation
│       └── package.json
│
├── apps/
│   ├── cli/               # Node.js CLI tool
│   │   ├── src/
│   │   │   └── commands/  # transform, validate, batch
│   │   └── package.json
│   │
│   └── web/               # Browser-based web app
│       ├── src/
│       │   ├── components/
│       │   └── utils/     # File System Access API bridge
│       └── package.json
│
└── specs/                 # Design docs & implementation plans
    └── 001-monorepo-foundation/
```

**Key files**:
- `packages/core/src/contracts/agentspec-schema.ts` - Zod schema + types
- `packages/core/src/contracts/parser-interface.ts` - Parser contract
- `packages/core/src/contracts/renderer-interface.ts` - Renderer contract
- `apps/cli/src/commands/transform.ts` - CLI entry point
- `apps/web/src/App.tsx` - Web app entry point

---

## Common Tasks

### Run Tests

```bash
# All tests
pnpm test

# Specific package
pnpm --filter @toagent/core test

# Watch mode
pnpm --filter @toagent/core test:watch
```

### Build Everything

```bash
pnpm build
```

Uses Turborepo to build packages in dependency order with caching.

### Run CLI in Dev Mode

```bash
cd apps/cli
pnpm dev transform --help
```

### Run Web App Locally

```bash
cd apps/web
pnpm dev
```

Opens browser at `http://localhost:5173`

### Lint & Format

```bash
pnpm lint        # Check
pnpm lint:fix    # Fix
pnpm format      # Prettier
```

---

## Next Steps

1. **Read the architecture**: See `specs/001-monorepo-foundation/plan.md`
2. **Understand the data model**: See `specs/001-monorepo-foundation/data-model.md`
3. **Implement a parser**: Start with `CursorParser` or `ClaudeParser`
4. **Add more renderers**: Support additional agent formats
5. **Enhance the web app**: Add drag-and-drop, batch processing UI

---

## Performance Goals

- **Single transform**: < 5 seconds
- **Batch (100 files)**: < 30 seconds
- **First input**: < 10 minutes (you just did it! 🎉)

---

## Getting Help

- **Docs**: See `specs/` folder for detailed design documents
- **Issues**: Check GitHub issues for known problems
- **Contributing**: Follow constitutional principles in `.specify/memory/constitution.md`

---

## Constitution Compliance

This quickstart follows toagent's constitutional principles:

- ✅ **I. Monorepo Architecture** - Uses pnpm workspaces
- ✅ **II. Shared Core Package** - `@toagent/core` used by CLI and web
- ✅ **III. Client-Side First** - Web app uses File System Access API
- ✅ **IV. Extensibility** - Plugin system via `Parser` and `Renderer` interfaces
- ✅ **V. Multi-Target Support** - CLI (Node.js) and web (browser) use same core
- ✅ **VI. File System Access API** - Modern browser API for file operations
- ✅ **VII. Performance** - Optimized for fast transformations

---

**Congratulations!** You've completed your first agent transformation. Now explore the codebase and add your own parsers and renderers.
