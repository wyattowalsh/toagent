<!--
Sync Impact Report:
- Version: N/A → 1.0.0
- Initial constitution creation for toagent project
- Principles established:
  1. Monorepo Architecture (TypeScript + pnpm)
  2. Shared Core Package (packages/core reuse)
  3. Client-Side First (browser-native APIs)
  4. Extensibility (renderer pattern)
  5. Multi-Target Support (CLI, web, future Electron/PWA)
  6. File System Access API (browser file operations)
  7. Performance & Upgrade Path (TS with WASM escape hatch)
- Templates alignment:
  ✅ plan-template.md: Updated constitution check section
  ✅ spec-template.md: Aligned with monorepo and extensibility principles
  ✅ tasks-template.md: Updated to reflect shared package development patterns
- No deferred placeholders
-->

# toagent Constitution

## Core Principles

### I. Monorepo Architecture
All code MUST be organized as a TypeScript + pnpm monorepo. Projects MUST use:
- pnpm workspaces for package management
- Turborepo or similar for build orchestration
- Shared internal packages via workspace protocol

**Rationale**: Enables code reuse between CLI and web applications while maintaining independent deployability. Simplifies dependency management and ensures consistent tooling across all targets.

### II. Shared Core Package
All parsing and rendering logic MUST reside in `packages/core`. Both CLI and web applications MUST import from this shared package. No duplication of core logic is permitted across targets.

**Rationale**: Single source of truth for agent transformations ensures consistency. Changes to parsers/renderers automatically propagate to all consuming applications. Reduces maintenance burden and prevents version drift.

### III. Client-Side First
The web application MUST run fully client-side without backend dependencies. File operations MUST use the File System Access API for reading/writing local files and folders.

**Rationale**: Eliminates server costs and complexity. Enables offline operation. Preserves user privacy by keeping all data local. Follows modern browser IDE patterns (e.g., VS Code for Web, StackBlitz).

### IV. Extensibility
New agent dialects MUST be added by creating new renderers. The architecture MUST support custom targets (e.g., Warp) without modifying core infrastructure.

**Rationale**: Future-proofs the system against new AI agents and platforms. Reduces coupling between agent formats and core logic. Enables community contributions and proprietary extensions.

### V. Multi-Target Support
Features MUST be accessible via both CLI and web interface. Core functionality MUST NOT depend on environment-specific APIs (Node.js vs. browser).

**Rationale**: Maximizes reach and user choice. CLI serves automation and CI/CD pipelines. Web serves interactive use and users without local tooling. Shared core ensures feature parity.

### VI. File System Access API
Browser-based file operations MUST use the File System Access API. Fallback to legacy file input/download MUST be provided for unsupported browsers, with clear UX indication.

**Rationale**: Modern browsers support native file system access. Enables seamless local file workflows without uploads. Degrades gracefully for older browsers while encouraging modern browser adoption.

### VII. Performance & Upgrade Path
Text processing MUST perform adequately in TypeScript. If performance becomes a bottleneck, a Rust→WASM core MAY be introduced without changing the public API surface.

**Rationale**: TypeScript provides rapid development and broad ecosystem. Markdown/YAML/TOML transforms are typically fast enough in JS/TS. Rust→WASM provides escape hatch for compute-intensive operations while preserving interfaces.

## Technology Constraints

### Required Stack
- **Language**: TypeScript (strict mode enabled)
- **Package Manager**: pnpm (workspaces required)
- **Build Tool**: Turborepo or equivalent monorepo orchestrator
- **Browser APIs**: File System Access API for web target
- **Module System**: ES Modules (ESM)

### Supported Agent Targets
Initial renderers MUST support:
- Cursor (.cursor rules)
- Claude Code (.claude instructions)
- GitHub Copilot Agent (copilot extensions)
- Gemini CLI (CLI configurations)
- Codex (prompts/contexts)
- Custom/Warp (extensible)

### Testing Requirements
- Unit tests for parsers and renderers (core package)
- Integration tests for CLI commands
- Browser compatibility tests for File System Access API
- Fallback behavior tests for unsupported browsers

## Development Workflow

### Package Structure
All changes MUST consider impact on:
1. `packages/core`: Shared parsers/renderers
2. CLI application: Command-line interface
3. Web application: Browser-based interface

### Adding Agent Support
To add a new agent dialect:
1. Create parser in `packages/core/src/parsers/`
2. Create renderer in `packages/core/src/renderers/`
3. Register in CLI commands
4. Add to web application UI
5. Document in README with example

### File System Access API Usage
Web features touching files MUST:
- Check for File System Access API support
- Provide clear permission prompts
- Handle permission denial gracefully
- Implement fallback for unsupported browsers
- Document browser compatibility

### Code Standards
- ESLint with TypeScript rules enforced
- Prettier for consistent formatting
- Strict TypeScript configuration (no implicit any)
- Explicit return types on public APIs
- JSDoc comments for exported functions

## Governance

This constitution supersedes all other development practices. All code reviews and pull requests MUST verify compliance with these principles.

Amendments to this constitution require:
1. Documented rationale for the change
2. Impact analysis on existing code and templates
3. Version bump per semantic versioning rules
4. Update to all affected template files
5. Sync Impact Report documenting changes

Complexity that violates principles (e.g., adding a backend, supporting a third package manager) MUST be justified in the feature plan's Complexity Tracking section with evidence that simpler alternatives are insufficient.

**Version**: 1.0.0 | **Ratified**: 2025-11-02 | **Last Amended**: 2025-11-02
