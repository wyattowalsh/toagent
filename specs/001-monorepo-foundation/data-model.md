# Data Model: toagent v1 Monorepo Foundation

**Date**: 2025-11-02  
**Phase**: 1 - Design & Contracts  
**Status**: Complete

## Overview

This document defines all entities, their relationships, validation rules, and state transitions for the toagent transformation system.

---

## Core Entities

### 1. AgentSpec

**Description**: Canonical representation of an AI agent specification. Central data structure that all parsers produce and all renderers consume.

**Location**: `packages/core/src/types/agentspec.ts`

**Structure**:

```typescript
interface AgentSpec {
  // Required fields
  role: string;                    // Agent purpose/identity
  rules: string[];                 // Behavior constraints
  
  // Optional fields
  context?: string;                // Background information
  examples?: Example[];            // Usage demonstrations
  metadata?: AgentMetadata;        // Version, author, tags
  custom?: Record<string, unknown>; // User-defined extensions
  
  // System fields (set by parser)
  _source: SourceInfo;
  _validated: boolean;
}

interface Example {
  input: string;
  output: string;
  explanation?: string;
}

interface AgentMetadata {
  version?: string;
  author?: string;
  tags?: string[];
  created?: Date;
  modified?: Date;
}

interface SourceInfo {
  format: 'markdown' | 'yaml' | 'toml' | 'json';
  filePath: string;
  parsed At: Date;
}
```

**Validation Rules**:

| Field | Rule | Error Message |
|-------|------|---------------|
| `role` | Required, min 1 char, max 1000 chars | "Role is required and must be 1-1000 characters" |
| `rules` | Required, array with min 1 item | "At least one rule is required" |
| `rules[]` | Each item is non-empty string | "Rule cannot be empty" |
| `context` | Optional, max 10000 chars | "Context must be less than 10000 characters" |
| `examples` | Optional array | N/A |
| `metadata.version` | Optional, semver format | "Version must follow semver format (e.g., 1.0.0)" |
| `metadata.tags` | Optional array of strings | N/A |
| `custom` | Optional object | "Custom properties must be valid JSON-serializable objects" |

**Zod Schema**:

```typescript
import { z } from 'zod';

const ExampleSchema = z.object({
  input: z.string(),
  output: z.string(),
  explanation: z.string().optional()
});

const AgentMetadataSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/).optional(),
  author: z.string().optional(),
  tags: z.array(z.string()).optional(),
  created: z.date().optional(),
  modified: z.date().optional()
});

const SourceInfoSchema = z.object({
  format: z.enum(['markdown', 'yaml', 'toml', 'json']),
  filePath: z.string(),
  parsedAt: z.date()
});

export const AgentSpecSchema = z.object({
  role: z.string().min(1).max(1000),
  rules: z.array(z.string().min(1)).min(1),
  context: z.string().max(10000).optional(),
  examples: z.array(ExampleSchema).optional(),
  metadata: AgentMetadataSchema.optional(),
  custom: z.record(z.unknown()).optional(),
  _source: SourceInfoSchema,
  _validated: z.boolean()
});

export type AgentSpec = z.infer<typeof AgentSpecSchema>;
```

**State Transitions**:

```
[Created] → [Parsed] → [Validated] → [Rendered] → [Written]
   ↓          ↓            ↓             ↓           ↓
[Error]   [Error]      [Error]       [Error]    [Error]
```

---

### 2. Parser

**Description**: Transforms input files (Markdown/YAML/TOML/JSON) into canonical AgentSpec format.

**Location**: `packages/core/src/parsers/`

**Interface**:

```typescript
interface Parser {
  readonly name: string;
  readonly supportedFormats: string[];
  
  /**
   * Parse input content into AgentSpec
   * @throws ParserError if content is malformed
   */
  parse(content: string, filePath: string): AgentSpec;
  
  /**
   * Check if parser can handle this file
   */
  canParse(filePath: string): boolean;
}

class ParserError extends Error {
  constructor(
    message: string,
    public readonly line?: number,
    public readonly column?: number,
    public readonly source?: string
  ) {
    super(message);
    this.name = 'ParserError';
  }
}
```

**Implementations**:

| Parser | Formats | Priority |
|--------|---------|----------|
| `MarkdownParser` | `.md`, `.markdown` | High (primary format) |
| `YAMLParser` | `.yaml`, `.yml` | Medium |
| `TOMLParser` | `.toml` | Medium |
| `JSONParser` | `.json` | Medium |

**Relationships**:
- Parser → AgentSpec (1:1 - produces one spec per parse)
- Parser → ValidationError (1:N - can produce multiple validation errors)

---

### 3. Renderer

**Description**: Transforms AgentSpec into agent-specific output format.

**Location**: `packages/core/src/renderers/`

**Interface**:

```typescript
abstract class BaseRenderer {
  abstract readonly name: string;
  abstract readonly fileExtension: string;
  abstract readonly description: string;
  
  /**
   * Render AgentSpec to string format
   */
  abstract render(spec: AgentSpec): string;
  
  /**
   * Render and write to file with backup
   */
  async renderToFile(
    spec: AgentSpec,
    outputPath: string,
    options?: RenderOptions
  ): Promise<RenderResult> {
    // Common logic: validation, backup, write
  }
  
  /**
   * Validate spec before rendering
   */
  protected validate(spec: AgentSpec): ValidationResult {
    return AgentSpecSchema.safeParse(spec);
  }
  
  /**
   * Create backup of existing file
   */
  protected async backup(filePath: string): Promise<void> {
    // Implementation in base class
  }
}

interface RenderOptions {
  createBackup?: boolean;
  overwrite?: boolean;
  formatting?: FormattingOptions;
}

interface RenderResult {
  success: boolean;
  outputPath?: string;
  backupPath?: string;
  error?: Error;
  bytesWritten?: number;
}

interface FormattingOptions {
  indent?: number;
  lineWidth?: number;
  preserveNewlines?: boolean;
}
```

**Implementations**:

| Renderer | Target | Output Path | Notes |
|----------|--------|-------------|-------|
| `CursorRenderer` | Cursor | `.cursor/rules` | Plain text format |
| `ClaudeRenderer` | Claude Code | `.claude/instructions` | Markdown format |
| `CopilotRenderer` | GitHub Copilot | `.github/copilot-instructions.md` | Markdown with YAML frontmatter |
| `GeminiRenderer` | Gemini CLI | `.gemini/config.yaml` | YAML format |
| `CodexRenderer` | Codex | `.codex/agent.json` | JSON format |

**Relationships**:
- Renderer → AgentSpec (N:1 - many renderers use one spec)
- Renderer → RenderResult (1:1 - one result per render)

---

### 4. TransformationPipeline

**Description**: Orchestrates the flow from input file → Parser → AgentSpec → Renderer(s) → output file(s).

**Location**: `packages/core/src/pipeline.ts`

**Structure**:

```typescript
interface TransformationPipeline {
  /**
   * Transform single file to one or more formats
   */
  transform(options: TransformOptions): Promise<TransformResult>;
  
  /**
   * Transform multiple files in batch
   */
  transformBatch(options: BatchOptions): Promise<BatchResult>;
}

interface TransformOptions {
  inputPath: string;
  outputDir: string;
  targetFormats: string[]; // Renderer names or 'all'
  logLevel?: LogLevel;
  createBackups?: boolean;
}

interface TransformResult {
  input: string;
  successes: RendererSuccess[];
  failures: RendererFailure[];
  duration: number; // milliseconds
}

interface RendererSuccess {
  renderer: string;
  outputPath: string;
  backupPath?: string;
  bytesWritten: number;
}

interface RendererFailure {
  renderer: string;
  error: Error;
  stage: 'validation' | 'render' | 'write';
}

interface BatchOptions extends Omit<TransformOptions, 'inputPath'> {
  inputPaths: string[];
  continueOnError?: boolean;
  maxConcurrency?: number;
}

interface BatchResult {
  total: number;
  succeeded: number;
  failed: number;
  results: TransformResult[];
  totalDuration: number;
}
```

**State Flow**:

```
Input File
    ↓
[Select Parser] (based on file extension)
    ↓
[Parse] → AgentSpec (or ParserError)
    ↓
[Validate] (Zod schema validation)
    ↓
[Select Renderers] (based on targetFormats)
    ↓
[Render All] (Promise.allSettled for partial success)
    ↓
[Write Files] (with backup)
    ↓
TransformResult
```

**Error Handling**:
- Parse errors: Return failure, stop pipeline for that file
- Validation errors: Return failure, stop pipeline for that file
- Render errors: Continue with other renderers (partial success)
- Write errors: Return failure for that renderer, continue with others

---

### 5. RendererRegistry

**Description**: Registry of available renderers with plugin registration support.

**Location**: `packages/core/src/registry.ts`

**Structure**:

```typescript
class RendererRegistry {
  private renderers: Map<string, BaseRenderer>;
  
  /**
   * Register a renderer
   */
  register(renderer: BaseRenderer): void;
  
  /**
   * Unregister a renderer
   */
  unregister(name: string): boolean;
  
  /**
   * Get renderer by name
   */
  get(name: string): BaseRenderer | undefined;
  
  /**
   * Get all registered renderers
   */
  getAll(): BaseRenderer[];
  
  /**
   * Get renderer names
   */
  getNames(): string[];
  
  /**
   * Check if renderer exists
   */
  has(name: string): boolean;
  
  /**
   * Clear all renderers
   */
  clear(): void;
}

// Global singleton instance
export const renderers = new RendererRegistry();

// Register built-in renderers
renderers.register(new CursorRenderer());
renderers.register(new ClaudeRenderer());
renderers.register(new CopilotRenderer());
renderers.register(new GeminiRenderer());
renderers.register(new CodexRenderer());
```

**Plugin Registration Pattern**:

```typescript
// Custom renderer
class WarpRenderer extends BaseRenderer {
  name = 'warp';
  fileExtension = '.warp/config.toml';
  description = 'Warp Terminal AI configuration';
  
  render(spec: AgentSpec): string {
    return `[agent]\nrole = "${spec.role}"\n...`;
  }
}

// Register plugin
import { renderers } from '@toagent/core';
renderers.register(new WarpRenderer());
```

---

### 6. FileSystemBridge

**Description**: Abstraction layer for file operations that works in both Node.js (CLI) and browser (web app).

**Location**: `packages/core/src/utils/filesystem-bridge.ts`

**Interface**:

```typescript
interface FileSystemBridge {
  /**
   * Read file as string
   */
  readFile(path: string): Promise<string>;
  
  /**
   * Write string to file
   */
  writeFile(path: string, content: string): Promise<void>;
  
  /**
   * Check if file exists
   */
  exists(path: string): Promise<boolean>;
  
  /**
   * Copy file
   */
  copyFile(source: string, dest: string): Promise<void>;
  
  /**
   * List files in directory
   */
  readDir(path: string): Promise<string[]>;
  
  /**
   * Get file stats
   */
  stat(path: string): Promise<FileStats>;
}

interface FileStats {
  size: number;
  created: Date;
  modified: Date;
  isFile: boolean;
  isDirectory: boolean;
}

// Node.js implementation
class NodeFileSystemBridge implements FileSystemBridge {
  async readFile(path: string): Promise<string> {
    return fs.promises.readFile(path, 'utf-8');
  }
  // ... other methods use Node.js fs
}

// Browser implementation
class BrowserFileSystemBridge implements FileSystemBridge {
  private handles = new Map<string, FileSystemFileHandle>();
  
  async readFile(path: string): Promise<string> {
    const handle = await this.getHandle(path);
    const file = await handle.getFile();
    return await file.text();
  }
  
  private async getHandle(path: string): Promise<FileSystemFileHandle> {
    // Use File System Access API
    if (!this.handles.has(path)) {
      const [handle] = await window.showOpenFilePicker();
      this.handles.set(path, handle);
    }
    return this.handles.get(path)!;
  }
  // ... other methods use File System Access API
}

// Factory
export function createFileSystemBridge(): FileSystemBridge {
  if (typeof window !== 'undefined' && 'showOpenFilePicker' in window) {
    return new BrowserFileSystemBridge();
  }
  return new NodeFileSystemBridge();
}
```

---

### 7. Logger

**Description**: Structured logging with configurable verbosity levels.

**Location**: `packages/core/src/utils/logger.ts`

**Structure**:

```typescript
enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
  context?: Record<string, unknown>;
}

interface Logger {
  error(message: string, context?: object): void;
  warn(message: string, context?: object): void;
  info(message: string, context?: object): void;
  debug(message: string, context?: object): void;
  setLevel(level: LogLevel): void;
  getLevel(): LogLevel;
}

class StructuredLogger implements Logger {
  constructor(private level: LogLevel = LogLevel.INFO) {}
  
  error(message: string, context?: object): void {
    if (this.level >= LogLevel.ERROR) {
      this.log('ERROR', message, context);
    }
  }
  
  warn(message: string, context?: object): void {
    if (this.level >= LogLevel.WARN) {
      this.log('WARN', message, context);
    }
  }
  
  info(message: string, context?: object): void {
    if (this.level >= LogLevel.INFO) {
      this.log('INFO', message, context);
    }
  }
  
  debug(message: string, context?: object): void {
    if (this.level >= LogLevel.DEBUG) {
      this.log('DEBUG', message, context);
    }
  }
  
  setLevel(level: LogLevel): void {
    this.level = level;
  }
  
  getLevel(): LogLevel {
    return this.level;
  }
  
  private log(level: string, message: string, context?: object): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(context && { context })
    };
    console.log(JSON.stringify(entry));
  }
}

// Global logger instance
export const logger = new StructuredLogger();
```

---

## Entity Relationships

```
┌─────────────┐
│   Input     │
│    File     │
└──────┬──────┘
       │
       ↓
┌─────────────┐       ┌──────────────┐
│   Parser    │──────→│  AgentSpec   │
└─────────────┘  1:1  └───────┬──────┘
                              │
                              │ N:1
                              ↓
                       ┌──────────────┐
                       │  Renderer    │
                       └───────┬──────┘
                              │
                              │ 1:1
                              ↓
                       ┌──────────────┐
                       │ RenderResult │
                       └──────────────┘

┌──────────────────────┐
│ TransformationPipeline│
│   (Orchestrator)      │
└───────────┬───────────┘
            │ uses
            ├─→ Parser
            ├─→ AgentSpec
            ├─→ Renderer
            ├─→ RendererRegistry
            ├─→ FileSystemBridge
            └─→ Logger
```

---

## Data Flow

### Single File Transformation

```
1. User provides: inputPath, outputDir, targetFormats
2. Pipeline selects appropriate Parser based on file extension
3. Parser reads file content (via FileSystemBridge)
4. Parser transforms content → AgentSpec
5. Pipeline validates AgentSpec (Zod schema)
6. Pipeline queries RendererRegistry for target renderers
7. For each renderer (parallel):
   a. Renderer.validate(spec)
   b. Renderer.backup(outputPath) if file exists
   c. Renderer.render(spec) → string
   d. FileSystemBridge.writeFile(outputPath, content)
8. Pipeline collects all results → TransformResult
9. Logger records operations at appropriate levels
```

### Batch Transformation

```
1. User provides: inputPaths[], outputDir, targetFormats, maxConcurrency
2. Pipeline creates task queue from inputPaths
3. Pipeline processes tasks with concurrency limit (Promise.allSettled)
4. Each task runs single file transformation (above)
5. Pipeline aggregates results → BatchResult
6. Logger records batch summary
```

---

## Validation Summary

| Entity | Required Fields | Optional Fields | Constraints |
|--------|----------------|-----------------|-------------|
| AgentSpec | role, rules | context, examples, metadata, custom | role: 1-1000 chars, rules: min 1 item |
| Parser | name, supportedFormats | - | name must be unique |
| Renderer | name, fileExtension, description | - | name must be unique |
| TransformOptions | inputPath, outputDir, targetFormats | logLevel, createBackups | targetFormats: non-empty array |
| RenderResult | success | outputPath, backupPath, error, bytesWritten | - |
| LogEntry | timestamp, level, message | context | timestamp: ISO 8601 |

---

## Performance Considerations

- **AgentSpec**: Lightweight object, typically <100KB in memory
- **Parsers**: Streaming not needed for files <5MB (spec requirement)
- **Renderers**: Stateless, can run in parallel safely
- **Pipeline**: Supports concurrent batch processing with configurable limit
- **Registry**: Uses Map for O(1) renderer lookup
- **FileSystemBridge**: Abstracts I/O, no caching to keep memory low

All entities designed for <5 second single-file transformation (SC-001) and <30 second batch of 100 files (SC-002).
