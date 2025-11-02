# Implementation Plan: toagent v1 Monorepo Foundation

**Branch**: `001-monorepo-foundation` | **Date**: 2025-11-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-monorepo-foundation/spec.md`

## Summary

Build a robust, modern monorepo-based transformation toolkit that converts AI agent specifications between multiple formats (Cursor, Claude, GitHub Copilot, Gemini CLI, Codex, and custom targets). The system consists of a shared core package with parsers and renderers, a CLI application for automation, and a client-side web application using File System Access API for browser-based transformations without server dependencies.

**Technical Approach**: TypeScript + pnpm workspaces + Turborepo for coordinated builds. Shared `packages/core` containing parser/renderer architecture with CommonMark/YAML/TOML/JSON support. CLI built with Commander.js for command-line interface. Web app built with Vite + React 18+ (chosen for best PWA tooling support and large ecosystem) deployed as PWA to static hosting.

## Technical Context

**Language/Version**: TypeScript 5.3+ (strict mode, ES2022 target)
**Primary Dependencies**: 
- Core: `unified` (Markdown parsing), `js-yaml`, `@iarna/toml`, `zod` (schema validation)
- CLI: `commander` (CLI framework), `chalk` (colors), `ora` (spinners), `chokidar` (watch mode)
- Web: Vite 5+ (build tool), React 18+ or Vue 3+ (UI framework), `file-saver` (downloads), `jszip` (ZIP export)
- Build: Turborepo (monorepo orchestration), `tsup` or `unbuild` (package bundling)
- Testing: Vitest (unit/integration tests), Playwright (browser E2E tests)

**Storage**: File-based (no database). Local filesystem via Node.js fs for CLI, File System Access API for web app

**Testing**: Vitest for unit/integration tests, Playwright for browser E2E testing, @vitest/coverage-v8 for coverage reports

**Target Platform**: 
- CLI: Node.js 18+ (Linux, macOS, Windows)
- Web: Modern browsers (Chrome 86+, Edge 86+, Firefox 111+, Safari 15.2+) with File System Access API support

**Project Type**: Monorepo with full stack (core + CLI + web)

**Performance Goals**: 
- Transform single file to 5 formats in <5 seconds (SC-001)
- Batch process 100 files in <30 seconds (SC-002)
- Web app interactive in <2 seconds (SC-003)
- Handle files up to 5MB without degradation (SC-006)
- Monorepo build in <1 minute (SC-012)
- Package install (pnpm install) in <30 seconds (SC-013)

**Constraints**: 
- Client-side only for web (no backend)
- Core package must have zero Node.js or browser-specific dependencies (SC-014)
- 95% transformation success rate (SC-004)
- Offline-capable web app after initial load (SC-007)
- 80%+ test coverage for core package (FR-033)
- No arbitrary code execution from input files (security)
- Parser/renderer timeout maximum 30 seconds (prevent infinite loops)
- Memory usage limit 500MB for typical workloads (resource management)
- Zero high/critical security vulnerabilities in dependencies
- WCAG 2.1 Level AA compliance for web app (accessibility)

**Scale/Scope**: 
- Support 5 initial agent formats (Cursor, Claude, Copilot, Gemini CLI, Codex)
- Extensible to unlimited custom renderers via plugin system
- Typical file size <1MB, optimized for up to 5MB maximum
- Maximum file size hard limit: 10MB (rejected with error)
- Single developer workflow (not concurrent multi-user)
- Batch processing: 1000+ files supported
- Concurrent CLI processes supported (multiple terminal instances)
- Browser support: Chrome 86+, Edge 86+, Safari 15.2+, Firefox 111+ (fallback mode)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify compliance with toagent constitution principles:

- [x] **Monorepo Architecture**: Using TypeScript + pnpm workspaces + Turborepo pattern
- [x] **Shared Core Package**: All parsing/rendering logic in `packages/core`, no duplication
- [x] **Client-Side First**: Web app uses File System Access API, zero backend dependencies
- [x] **Extensibility**: Renderer pattern with plugin registration system
- [x] **Multi-Target Support**: Core functionality accessible via CLI and web interface
- [x] **File System Access API**: Browser file operations use modern API with fallback for unsupported browsers
- [x] **Performance**: Text processing in TypeScript (WASM path not needed for MVP)

**Status**: ✅ All constitutional gates pass. No violations requiring justification.

## Project Structure

### Documentation (this feature)

```text
specs/001-monorepo-foundation/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output (technical research)
├── data-model.md        # Phase 1 output (entity definitions)
├── quickstart.md        # Phase 1 output (developer guide)
├── contracts/           # Phase 1 output (API contracts)
│   ├── parser-interface.ts      # Parser contract
│   ├── renderer-interface.ts    # Renderer contract
│   └── agentspec-schema.ts      # AgentSpec schema
└── checklists/
    └── requirements.md  # Quality checklist (already created)
```

### Source Code (repository root)

**Selected Structure**: Option 4 - Full stack (core + CLI + web)

```text
toagent/
├── packages/
│   └── core/
│       ├── src/
│       │   ├── parsers/
│       │   │   ├── index.ts
│       │   │   ├── markdown-parser.ts
│       │   │   ├── yaml-parser.ts
│       │   │   ├── toml-parser.ts
│       │   │   └── json-parser.ts
│       │   ├── renderers/
│       │   │   ├── index.ts
│       │   │   ├── base-renderer.ts
│       │   │   ├── cursor-renderer.ts
│       │   │   ├── claude-renderer.ts
│       │   │   ├── copilot-renderer.ts
│       │   │   ├── gemini-renderer.ts
│       │   │   └── codex-renderer.ts
│       │   ├── types/
│       │   │   ├── agentspec.ts
│       │   │   ├── parser.ts
│       │   │   └── renderer.ts
│       │   ├── utils/
│       │   │   ├── filesystem-bridge.ts
│       │   │   ├── validation.ts
│       │   │   └── logger.ts
│       │   ├── pipeline.ts
│       │   ├── registry.ts
│       │   └── index.ts
│       ├── tests/
│       │   ├── unit/
│       │   │   ├── parsers/
│       │   │   ├── renderers/
│       │   │   └── utils/
│       │   └── integration/
│       │       └── pipeline.test.ts
│       ├── package.json
│       └── tsconfig.json
│
├── apps/
│   ├── cli/
│   │   ├── src/
│   │   │   ├── commands/
│   │   │   │   ├── transform.ts
│   │   │   │   ├── batch.ts
│   │   │   │   └── watch.ts
│   │   │   ├── utils/
│   │   │   │   ├── cli-logger.ts
│   │   │   │   └── progress.ts
│   │   │   └── index.ts
│   │   ├── tests/
│   │   │   └── integration/
│   │   │       ├── transform.test.ts
│   │   │       ├── batch.test.ts
│   │   │       └── watch.test.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/
│       ├── src/
│       │   ├── components/
│       │   │   ├── FileSelector.tsx
│       │   │   ├── Editor.tsx
│       │   │   ├── OutputPreview.tsx
│       │   │   └── BrowserCompatNotice.tsx
│       │   ├── pages/
│       │   │   └── Home.tsx
│       │   ├── services/
│       │   │   ├── file-system.ts
│       │   │   └── transformer.ts
│       │   ├── utils/
│       │   │   └── feature-detection.ts
│       │   ├── App.tsx
│       │   ├── main.tsx
│       │   └── vite-env.d.ts
│       ├── public/
│       │   ├── manifest.json
│       │   └── service-worker.js
│       ├── tests/
│       │   └── e2e/
│       │       ├── file-system-api.test.ts
│       │       └── fallback.test.ts
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts
│
├── examples/
│   ├── AGENTS.md
│   ├── sample-cursor.txt
│   ├── sample-claude.txt
│   └── README.md
│
├── pnpm-workspace.yaml
├── turbo.json
├── package.json
├── tsconfig.base.json
└── README.md
```

**Structure Decision**: Full monorepo structure with three distinct packages:
1. **packages/core**: Platform-agnostic transformation engine (parsers, renderers, pipeline)
2. **apps/cli**: Node.js command-line interface wrapping core
3. **apps/web**: Browser-based PWA wrapping core with File System Access API

This structure satisfies all constitutional requirements: shared core prevents duplication, clear separation enables independent deployment, and cross-platform compatibility is achieved through the filesystem bridge abstraction.

## Complexity Tracking

No constitutional violations. All requirements align with established principles.

