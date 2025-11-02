# Technical Research: toagent v1 Monorepo Foundation

**Date**: 2025-11-02  
**Phase**: 0 - Outline & Research  
**Status**: Complete

## Overview

This document consolidates technical research for building the toagent monorepo, covering monorepo tooling, parser/renderer patterns, client-side file operations, and testing strategies.

---

## 1. Monorepo Architecture

### Decision: pnpm Workspaces + Turborepo

**Rationale**:
- **pnpm**: Fast, disk-efficient package manager with native workspace support. Prevents phantom dependencies through strict node_modules structure. Superior to npm/yarn for monorepos (2-3x faster installs).
- **Turborepo**: Best-in-class task orchestration with intelligent caching. Automatically parallelizes builds and understands package dependencies. Minimal configuration compared to alternatives (Nx, Lerna).

**Alternatives Considered**:
- **npm workspaces + Nx**: More complex configuration, heavier tooling
- **yarn workspaces + Lerna**: Lerna is in maintenance mode, less active development
- **Standalone packages**: Eliminates code reuse benefits, violates constitution

**Implementation Details**:
```yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
  - 'apps/*'
```

```json
// turbo.json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "test": {
      "dependsOn": ["build"]
    }
  }
}
```

**Best Practices**:
- Use workspace protocol (`workspace:*`) for internal dependencies
- Keep root package.json for shared dev dependencies only
- Each package has independent versioning
- Turborepo cache stored in `.turbo/` (add to .gitignore)

---

## 2. Markdown/YAML/TOML/JSON Parsing

### Decision: Unified Ecosystem + Specialized Parsers

**Markdown Parser: unified + remark**

**Rationale**: Unified is the de-facto standard for Markdown processing in Node.js/browser environments. Extensible plugin architecture, AST-based processing, supports CommonMark spec.

```typescript
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';

const processor = unified()
  .use(remarkParse) // Parse Markdown to AST
  .use(remarkStringify); // Serialize AST back to Markdown
```

**Alternatives Considered**:
- **marked**: Faster but less extensible, no AST manipulation
- **markdown-it**: Plugin system but imperative API, harder to extend
- **commonmark.js**: Strict CommonMark only, limited ecosystem

**YAML Parser: js-yaml**

**Rationale**: Most popular YAML parser (45M weekly downloads). Supports YAML 1.2, handles complex structures, good error messages.

```typescript
import yaml from 'js-yaml';
const doc = yaml.load(content);
```

**Alternatives**: `yaml` (newer but less mature), `gray-matter` (frontmatter-specific)

**TOML Parser: @iarna/toml**

**Rationale**: Spec-compliant TOML 1.0.0 parser. Handles edge cases properly (dates, arrays).

```typescript
import toml from '@iarna/toml';
const doc = toml.parse(content);
```

**Alternatives**: `@ltd/j-toml` (newer), `toml-js` (outdated)

**JSON Parser: Native JSON.parse**

**Rationale**: Built-in, fastest, sufficient for structured JSON. Use zod for validation.

---

## 3. Schema Validation

### Decision: Zod

**Rationale**: TypeScript-first schema validation with excellent DX. Type inference from schemas prevents duplication. Better error messages than alternatives.

```typescript
import { z } from 'zod';

const AgentSpecSchema = z.object({
  role: z.string().min(1), // Required
  rules: z.array(z.string()).min(1), // Required
  context: z.string().optional(),
  examples: z.array(z.any()).optional(),
  metadata: z.object({
    version: z.string().optional(),
    author: z.string().optional(),
    tags: z.array(z.string()).optional()
  }).optional()
});

type AgentSpec = z.infer<typeof AgentSpecSchema>;
```

**Alternatives Considered**:
- **ajv**: JSON Schema standard but verbose, no TS inference
- **yup**: Similar to zod but less TypeScript-native
- **io-ts**: Functional but steeper learning curve

---

## 4. CLI Framework

### Decision: Commander.js

**Rationale**: Most popular Node.js CLI framework (32M weekly downloads). Simple API, good help generation, subcommand support.

```typescript
import { Command } from 'commander';

const program = new Command();

program
  .name('toagent')
  .version('1.0.0')
  .description('Transform agent specifications between formats');

program
  .command('transform')
  .argument('<input>', 'Input file path')
  .option('-o, --output <dir>', 'Output directory')
  .option('-f, --format <agents>', 'Target formats (cursor,claude,all)')
  .option('-v, --verbose', 'Verbose logging')
  .action(transformCommand);

program.parse();
```

**Alternatives Considered**:
- **yargs**: More features but heavier, complex API
- **oclif**: Framework overkill for our needs
- **cac**: Lighter but less mature ecosystem

**Enhancements**:
- **chalk**: Terminal colors (8M weekly downloads)
- **ora**: Spinners for progress indication
- **chokidar**: File watching for watch mode

---

## 5. Web Framework & Build Tool

### Decision: Vite + React (or Vue/Svelte)

**Rationale for Vite**:
- Lightning-fast dev server with HMR
- Native ESM support (aligns with constitution)
- Optimized production builds
- Excellent TypeScript support
- PWA plugin ecosystem

**Framework Choice** (Recommended: React):
- **React 18**: Most popular, best PWA tooling support, large ecosystem
- **Vue 3**: Lighter bundle, composition API, good DX
- **Svelte**: Smallest bundle but smaller ecosystem

**Recommendation**: Start with React for best PWA/File System Access API examples.

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      }
    })
  ],
  build: {
    target: 'es2022'
  }
});
```

**Alternatives Considered**:
- **Next.js/Nuxt**: Overkill, requires Node.js backend
- **Webpack/Parcel**: Slower, more configuration
- **Create React App**: Deprecated, unmaintained

---

## 6. File System Access API

### Decision: Native Browser API + Fallback

**Rationale**: Native File System Access API provides best UX for supported browsers. Graceful degradation to file input/download for unsupported browsers.

**Support Matrix** (as of 2025):
- ✅ Chrome 86+
- ✅ Edge 86+
- ✅ Safari 15.2+
- ❌ Firefox (behind flag, not production-ready)

**Implementation Pattern**:

```typescript
// Feature detection
const supportsFileSystemAccess = 
  'showOpenFilePicker' in window &&
  'showSaveFilePicker' in window;

// Modern API
async function openFileModern() {
  const [fileHandle] = await window.showOpenFilePicker({
    types: [{
      description: 'Agent Files',
      accept: { 'text/markdown': ['.md'] }
    }]
  });
  const file = await fileHandle.getFile();
  return await file.text();
}

// Fallback
function openFileLegacy() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files[0];
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(file);
    };
    input.click();
  });
}
```

**Libraries**:
- **file-saver**: Fallback download functionality (blob save)
- **jszip**: ZIP export for multiple outputs

**Best Practices**:
- Always request permission before file operations
- Show clear permission prompts
- Provide browser compatibility notices
- Cache permission states to reduce prompts

---

## 7. Renderer Pattern Architecture

### Decision: Abstract Base Class + Plugin Registry

**Rationale**: Base renderer class provides common functionality (validation, error handling, backup). Concrete renderers implement format-specific transformation. Registry enables dynamic plugin registration.

```typescript
// Base renderer
abstract class BaseRenderer {
  abstract name: string;
  abstract fileExtension: string;
  
  abstract render(spec: AgentSpec): string;
  
  async renderToFile(spec: AgentSpec, outputPath: string): Promise<void> {
    // Common logic: validation, backup, write
    await this.backup(outputPath);
    const content = this.render(spec);
    await fs.writeFile(outputPath, content);
  }
  
  private async backup(path: string): Promise<void> {
    if (await exists(path)) {
      await fs.copyFile(path, `${path}.bak`);
    }
  }
}

// Concrete renderer
class CursorRenderer extends BaseRenderer {
  name = 'cursor';
  fileExtension = '.cursor/rules';
  
  render(spec: AgentSpec): string {
    return `# ${spec.role}\n\n${spec.rules.join('\n')}`;
  }
}

// Registry
class RendererRegistry {
  private renderers = new Map<string, BaseRenderer>();
  
  register(renderer: BaseRenderer): void {
    this.renderers.set(renderer.name, renderer);
  }
  
  get(name: string): BaseRenderer | undefined {
    return this.renderers.get(name);
  }
  
  getAll(): BaseRenderer[] {
    return Array.from(this.renderers.values());
  }
}
```

**Alternatives Considered**:
- **Function-based**: Less structure, harder to extend
- **Class hierarchy**: Over-engineering for our needs
- **Adapter pattern**: More complexity without benefits

---

## 8. Testing Strategy

### Decision: Vitest + Playwright

**Unit/Integration Testing: Vitest**

**Rationale**: Vite-native test runner. Faster than Jest, better ESM support, compatible with Jest APIs.

```typescript
import { describe, it, expect } from 'vitest';
import { MarkdownParser } from './markdown-parser';

describe('MarkdownParser', () => {
  it('should parse valid markdown', () => {
    const parser = new MarkdownParser();
    const result = parser.parse('# Role\n\nAgent role');
    expect(result.role).toBe('Agent role');
  });
});
```

**Coverage**: `@vitest/coverage-v8` for coverage reports (target: 80%+ for core)

**E2E Testing: Playwright**

**Rationale**: Best browser automation tool. Tests File System Access API, fallback flows, PWA installation.

```typescript
import { test, expect } from '@playwright/test';

test('should open file with File System Access API', async ({ page }) => {
  await page.goto('/');
  
  // Grant file permission
  await page.evaluate(() => {
    // Mock file system access
  });
  
  await page.click('[data-testid="open-file"]');
  await expect(page.locator('.editor')).toBeVisible();
});
```

**Alternatives Considered**:
- **Jest**: Slower, worse ESM support
- **Cypress**: E2E only, Playwright is more modern
- **Testing Library**: Good for components, but Vitest + Playwright covers all needs

---

## 9. Logging Strategy

### Decision: Custom Logger with Log Levels

**Rationale**: Simple structured logger with levels (ERROR, WARN, INFO, DEBUG). Different implementations for CLI (console) vs core (structured objects).

```typescript
enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

class Logger {
  constructor(private level: LogLevel = LogLevel.INFO) {}
  
  error(message: string, context?: object) {
    if (this.level >= LogLevel.ERROR) {
      this.log('ERROR', message, context);
    }
  }
  
  warn(message: string, context?: object) {
    if (this.level >= LogLevel.WARN) {
      this.log('WARN', message, context);
    }
  }
  
  info(message: string, context?: object) {
    if (this.level >= LogLevel.INFO) {
      this.log('INFO', message, context);
    }
  }
  
  debug(message: string, context?: object) {
    if (this.level >= LogLevel.DEBUG) {
      this.log('DEBUG', message, context);
    }
  }
  
  private log(level: string, message: string, context?: object) {
    const timestamp = new Date().toISOString();
    console.log(JSON.stringify({ timestamp, level, message, ...context }));
  }
}
```

**CLI Enhancement** (with chalk):
```typescript
class CLILogger extends Logger {
  private log(level: string, message: string) {
    const colors = {
      ERROR: chalk.red,
      WARN: chalk.yellow,
      INFO: chalk.blue,
      DEBUG: chalk.gray
    };
    console.log(colors[level](`[${level}]`), message);
  }
}
```

**Alternatives Considered**:
- **winston/pino**: Overkill for our needs, adds dependencies
- **debug**: Good but less structured
- **console only**: No log levels or filtering

---

## 10. Error Handling & Partial Success

### Decision: Result Type Pattern

**Rationale**: Explicit error handling without exceptions. Supports partial success (some renderers succeed, others fail).

```typescript
type Result<T, E = Error> = 
  | { success: true; value: T }
  | { success: false; error: E };

interface TransformResult {
  successes: Array<{ renderer: string; outputPath: string }>;
  failures: Array<{ renderer: string; error: Error }>;
}

async function transformAll(
  spec: AgentSpec,
  renderers: BaseRenderer[]
): Promise<TransformResult> {
  const results = await Promise.allSettled(
    renderers.map(r => r.renderToFile(spec, getOutputPath(r)))
  );
  
  const successes = results
    .filter((r, i) => r.status === 'fulfilled')
    .map((_, i) => ({ renderer: renderers[i].name, outputPath: '...' }));
    
  const failures = results
    .filter((r, i) => r.status === 'rejected')
    .map((r, i) => ({ 
      renderer: renderers[i].name, 
      error: (r as PromiseRejectedResult).reason 
    }));
  
  return { successes, failures };
}
```

**Best Practices**:
- Never throw exceptions in core library
- Always return Result or Promise<Result>
- CLI layer can convert to exit codes
- Web layer can show user-friendly error messages

---

## 11. PWA & Offline Support

### Decision: Vite PWA Plugin + Service Worker

**Rationale**: `vite-plugin-pwa` generates service worker automatically. Workbox strategies for caching.

```typescript
// vite.config.ts
VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.ico', 'robots.txt'],
  manifest: {
    name: 'toagent',
    short_name: 'toagent',
    description: 'Transform agent specifications',
    theme_color: '#ffffff',
    icons: [
      {
        src: 'icon-192.png',
        sizes: '192x192',
        type: 'image/png'
      },
      {
        src: 'icon-512.png',
        sizes: '512x512',
        type: 'image/png'
      }
    ]
  },
  workbox: {
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/cdn\./,
        handler: 'CacheFirst',
        options: {
          cacheName: 'cdn-cache',
          expiration: {
            maxEntries: 50,
            maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
          }
        }
      }
    ]
  }
})
```

**Offline Strategy**:
- **App Shell**: Cache HTML, CSS, JS (cache-first)
- **Assets**: Cache fonts, icons (cache-first, 1 year)
- **Transformations**: Run entirely client-side (no network needed)

---

## 12. Package Bundling

### Decision: tsup for Libraries, Vite for Apps

**tsup for packages/core**

**Rationale**: Zero-config TypeScript bundler. Fast, generates ESM + CJS, includes type declarations.

```typescript
// packages/core/tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true
});
```

**Vite for apps/cli and apps/web**

Already using Vite for web. For CLI, Vite can bundle Node.js apps too.

```typescript
// apps/cli/vite.config.ts
export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es']
    },
    rollupOptions: {
      external: ['commander', 'chalk', 'ora']
    }
  }
});
```

**Alternatives Considered**:
- **esbuild**: Fast but less TypeScript features
- **tsc only**: No bundling, large output
- **unbuild**: Similar to tsup, less popular

---

## Summary of Key Decisions

| Area | Decision | Rationale |
|------|----------|-----------|
| **Monorepo** | pnpm + Turborepo | Fast, efficient, intelligent caching |
| **Language** | TypeScript 5.3+ | Type safety, best tooling, constitutional requirement |
| **Markdown** | unified + remark | Industry standard, extensible, AST-based |
| **Validation** | Zod | TypeScript-first, type inference, great DX |
| **CLI** | Commander.js | Popular, simple, good help generation |
| **Web Framework** | Vite + React | Fast builds, PWA support, large ecosystem |
| **File API** | Native + Fallback | Best UX when available, graceful degradation |
| **Testing** | Vitest + Playwright | Fast, modern, comprehensive coverage |
| **Logging** | Custom structured logger | Simple, flexible, no heavy dependencies |
| **Error Handling** | Result type pattern | Explicit, supports partial success |
| **PWA** | vite-plugin-pwa | Automatic service worker, workbox integration |
| **Bundling** | tsup (lib) + Vite (apps) | Fast, type-safe, zero-config |

All decisions align with constitutional principles and support the success criteria defined in the specification.
