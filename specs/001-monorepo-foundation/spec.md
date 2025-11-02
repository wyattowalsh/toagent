# Feature Specification: toagent v1 Monorepo Foundation

**Feature Branch**: `001-monorepo-foundation`  
**Created**: 2025-11-02  
**Status**: Draft  
**Input**: User description: "make the kit + add specs to build out a robust, advanced, modern v1 of toagent using the latest and best tools (& pnpm)"

## Clarifications

### Session 2025-11-02

- Q: What fields are required vs. optional in the AgentSpec schema structure? → A: Core sections required (role, rules), others optional (context, examples, metadata) - flexible validation
- Q: How should the system handle existing output files during transformation? → A: Overwrite with automatic backup (.bak extension or timestamped)
- Q: What recovery strategy should be used when transformations fail partway through? → A: Partial success: keep successful outputs, report failures with details
- Q: What logging strategy and verbosity levels should be implemented? → A: Structured logging with levels (ERROR, WARN, INFO, DEBUG) configurable via flag
- Q: What is the distribution and hosting model for the web app? → A: Static hosting with PWA: hosted on CDN/GitHub Pages, installable

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Transform Single Agent File (Priority: P1)

A developer has an `AGENTS.md` file defining AI agent instructions and wants to generate agent-specific configurations for Cursor, Claude, and GitHub Copilot from a single source.

**Why this priority**: This is the core value proposition - single source of truth for multiple agent formats. Without this, the tool provides no value.

**Independent Test**: Can be fully tested by providing an `AGENTS.md` file, running the transformation command, and verifying that valid `.cursor/rules`, `.claude/instructions`, and `.github/copilot` files are generated with correct content.

**Acceptance Scenarios**:

1. **Given** a valid `AGENTS.md` file with agent instructions, **When** user runs the transformation command, **Then** agent-specific configuration files are generated in correct directories
2. **Given** a malformed agent file, **When** user attempts transformation, **Then** clear validation errors are displayed with specific line numbers and issues
3. **Given** an agent file with custom sections, **When** transformation occurs, **Then** custom sections are preserved in all generated outputs

---

### User Story 2 - CLI Batch Processing (Priority: P2)

A developer wants to automate agent file transformations in their CI/CD pipeline by running transformations on multiple agent files in a directory.

**Why this priority**: Enables automation and batch processing, extending the tool's utility beyond manual one-off transformations.

**Independent Test**: Can be tested by creating a directory with multiple agent files, running the CLI batch command, and verifying all outputs are generated correctly.

**Acceptance Scenarios**:

1. **Given** a directory with multiple agent files, **When** user runs batch transformation, **Then** all files are processed and output to correct locations
2. **Given** mixed valid and invalid files, **When** batch processing runs, **Then** valid files are processed successfully and errors are reported for invalid files without stopping the batch
3. **Given** a watch mode flag, **When** agent files are modified, **Then** transformations are automatically re-run

---

### User Story 3 - Browser-Based Transformation (Priority: P2)

A developer without Node.js installed wants to use the toagent web app to transform agent files directly in their browser without uploading files to a server.

**Why this priority**: Provides accessibility to users without local tooling and demonstrates client-side processing capabilities.

**Independent Test**: Can be tested by opening the web app, using File System Access API to select a local agent file, transforming it, and saving outputs back to the local filesystem.

**Acceptance Scenarios**:

1. **Given** the web app is opened in a modern browser, **When** user selects a local agent file, **Then** file contents are loaded and displayed for editing
2. **Given** an agent file is loaded in the browser, **When** user triggers transformation, **Then** outputs are generated and displayed with options to download or save directly
3. **Given** a browser without File System Access API support, **When** user attempts to load a file, **Then** a clear fallback upload/download flow is provided with browser compatibility notice

---

### User Story 4 - Custom Agent Support (Priority: P3)

A developer wants to add support for a new AI agent (e.g., Warp Terminal AI) without modifying the core toagent codebase.

**Why this priority**: Validates the extensibility architecture and enables community contributions, but not essential for initial launch.

**Independent Test**: Can be tested by creating a custom renderer plugin, registering it with the system, and successfully transforming an agent file to the new format.

**Acceptance Scenarios**:

1. **Given** a custom renderer module conforming to the renderer interface, **When** registered with the CLI, **Then** the new target appears in available output formats
2. **Given** a custom renderer is registered, **When** transformation runs, **Then** custom output is generated alongside standard formats
3. **Given** documentation for creating custom renderers, **When** a developer follows the guide, **Then** they can create and integrate a new renderer in under 30 minutes

---

### User Story 5 - Multi-Format Input Support (Priority: P3)

A developer has agent specifications in different formats (YAML, TOML, JSON) and wants to use them as source files for transformation.

**Why this priority**: Increases flexibility and accommodates different team preferences, but Markdown is sufficient for MVP.

**Independent Test**: Can be tested by providing agent files in YAML, TOML, and JSON formats, running transformations, and verifying correct parsing and output generation.

**Acceptance Scenarios**:

1. **Given** an agent specification in YAML format, **When** transformation runs, **Then** content is correctly parsed and transformed to all target formats
2. **Given** an agent specification in TOML format, **When** transformation runs, **Then** content is correctly parsed and transformed to all target formats
3. **Given** an agent specification in JSON format, **When** transformation runs, **Then** content is correctly parsed and transformed to all target formats

---

### Edge Cases

*Note: Edge case validation tasks included in Phase 8 (Polish) for comprehensive testing.*

#### Input Processing Edge Cases

- **EC-001**: Invalid UTF-8 or special characters → System returns encoding error with file location
- **EC-002**: Extremely large files (>10MB) → System returns size limit error before loading
- **EC-003**: Empty input files → System returns "no content" validation error
- **EC-004**: Files with no required fields → System returns field-specific validation errors
- **EC-005**: Circular references in specifications → System detects and prevents during validation
- **EC-006**: Infinite loops in specifications → System enforces parser/renderer timeouts (30 second max)
- **EC-007**: Unsupported file extensions → System returns format detection error with supported formats list

#### File System Edge Cases

- **EC-008**: Output directory is read-only → System returns permission error with remediation steps
- **EC-009**: Output directory doesn't exist → System creates directory with proper permissions
- **EC-010**: Existing output files → System creates automatic .bak backup before overwriting
- **EC-011**: Disk space exhaustion → System returns storage error before processing
- **EC-012**: Special characters in file paths → System sanitizes and validates paths across platforms
- **EC-013**: Concurrent transformations of same file → Last-write-wins with warning logged

#### Renderer Edge Cases

- **EC-014**: Some renderers succeed, others fail → System completes successful transformations, reports failures
- **EC-015**: Multiple parsers claim same file → System uses file extension priority, then first-match wins
- **EC-016**: Renderer naming conflicts → System rejects registration with duplicate name error
- **EC-017**: Malformed renderer plugin → System validates interface compliance before registration

#### Browser & Network Edge Cases

- **EC-018**: Browser permission denied for File System Access API → System shows fallback upload/download UI
- **EC-019**: Network unavailable for web app → System functions offline after initial load (PWA)
- **EC-020**: Browser without File System Access API support → System detects and shows compatibility notice
- **EC-021**: File System Access API permission revoked mid-session → System re-requests permission with clear prompt

## Requirements *(mandatory)*

### Functional Requirements

#### Core Transformation Engine

- **FR-001**: System MUST parse Markdown-formatted agent specification files with standard CommonMark syntax
- **FR-002**: System MUST support rendering to at least 5 agent-specific formats: Cursor, Claude, GitHub Copilot, Gemini CLI, and Codex
- **FR-003**: System MUST validate input files against a defined schema before transformation. Required fields: role section and rules section. Optional fields: context section, examples section, metadata (version, author, tags), and custom properties.
- **FR-004**: System MUST provide detailed error messages with line numbers when validation fails
- **FR-004a**: System MUST support partial success mode: when multiple renderers are invoked, successful transformations are retained even if some renderers fail, with detailed failure reports provided
- **FR-005**: System MUST preserve custom sections and metadata during transformation
- **FR-005a**: System MUST create automatic backups of existing output files before overwriting (using .bak extension or timestamp suffix)
- **FR-006**: System MUST support bidirectional transformations (agent format → canonical → other agent format). Note: Initial implementation focuses on agent format → AgentSpec → target formats. Reverse transformation (target format → Markdown source) is planned for future releases.

#### Monorepo Architecture

- **FR-007**: Project MUST be organized as a pnpm workspace monorepo with separate packages
- **FR-008**: Core parsing and rendering logic MUST reside in a shared `packages/core` package
- **FR-009**: CLI application MUST be in a separate package that imports from `packages/core`
- **FR-010**: Web application MUST be in a separate package that imports from `packages/core`
- **FR-011**: Build system MUST use Turborepo for coordinated builds across packages
- **FR-012**: All packages MUST support ES Modules (ESM) as the module format

#### CLI Interface

- **FR-013**: CLI MUST accept input file path as an argument
- **FR-014**: CLI MUST support output directory specification via flag
- **FR-015**: CLI MUST support target format selection (specific agents or "all")
- **FR-016**: CLI MUST support batch processing of multiple files in a directory
- **FR-017**: CLI MUST support watch mode for automatic re-transformation on file changes
- **FR-018**: CLI MUST exit with appropriate error codes for automation integration
- **FR-019**: CLI MUST support JSON output mode for programmatic consumption
- **FR-019a**: CLI MUST support structured logging with configurable verbosity levels (ERROR, WARN, INFO, DEBUG) via command-line flag
- **FR-020**: CLI MUST display progress indicators for long-running transformations

#### Web Application

- **FR-021**: Web app MUST run entirely client-side with no backend dependencies
- **FR-022**: Web app MUST use File System Access API for reading/writing local files
- **FR-023**: Web app MUST provide fallback upload/download flow for browsers without File System Access API
- **FR-024**: Web app MUST display clear browser compatibility notices when features are unavailable
- **FR-025**: Web app MUST support drag-and-drop file loading
- **FR-026**: Web app MUST provide live preview of transformation outputs
- **FR-027**: Web app MUST support exporting all outputs as a ZIP file
- **FR-028**: Web app MUST function offline after initial load (PWA capabilities) and be distributed via static hosting (CDN or GitHub Pages) as an installable Progressive Web App

#### Extensibility

- **FR-029**: System MUST define a clear renderer interface for adding new agent formats
- **FR-030**: System MUST support plugin registration without modifying core code
- **FR-031**: System MUST provide renderer scaffolding templates for quick custom renderer creation
- **FR-032**: System MUST document renderer API with examples in developer documentation

#### Quality & Testing

- **FR-033**: Core package MUST have unit tests with >80% code coverage (measured by line coverage using vitest/coverage-v8; branch coverage >75% recommended)
- **FR-034**: CLI MUST have integration tests covering all commands
- **FR-035**: Web app MUST have browser compatibility tests for File System Access API
- **FR-036**: System MUST include example agent files for testing and documentation
- **FR-037**: System MUST validate all transformations produce syntactically correct output (validation integrated into renderer unit tests; Phase 8 includes cross-platform validation testing)

### Assumptions & Validation

#### Validated Assumptions

- Developers using toagent have basic familiarity with command-line tools (validated: standard developer profile)
- Primary input format is Markdown (CommonMark spec); other formats are extensions (validated: industry standard)
- Modern browsers (Chrome 86+, Edge 86+, Safari 15.2+) for File System Access API; Firefox 111+ supported for fallback mode (validated: 90%+ browser market share)
- Agent file sizes are typically <1MB (validated: analysis of existing agent configuration files)
- pnpm is installed and available on developer machines for monorepo setup (documented: installation required in README)
- Node.js 18+ for CLI and development environment (validated: LTS version with ESM support)
- Primary use case is transforming a single canonical agent specification to multiple formats (validated: user research)
- Web app will be deployed to static hosting (CDN, GitHub Pages, or similar) with global availability (validated: PWA architecture supports this)
- Single developer workflow with no concurrent multi-user access (validated: file-based architecture)
- File system has read/write permissions for transformation operations (documented: prerequisite check)

#### System Assumptions Requiring Validation

- Available disk space for temporary files and output (check: minimum 100MB free space)
- Network availability for initial web app load (check: offline mode after first load per SC-007)
- Browser JavaScript enabled (prerequisite: web app cannot function without JS)
- File System Access API permissions granted by user (handled: fallback mode per FR-023)
- **FR-046**: System MUST prevent circular references in agent specifications through validation
- **FR-047**: System MUST prevent infinite loops through parser/renderer timeout mechanisms
- **FR-048**: System MUST handle concurrent transformations of the same file (last-write-wins with warning)
- **FR-049**: System MUST handle unsupported file extensions with clear format detection errors

#### Version Management & Dependencies

- **FR-050**: Internal packages MUST use workspace protocol for versioning (workspace:*)
- **FR-051**: System MUST implement semantic versioning for public releases
- **FR-052**: System MUST document dependency update strategy in contributing guidelines
- **FR-053**: System MUST handle breaking changes in dependencies through version pinning and testing
- **FR-054**: System MUST run automated security audits on dependencies (pnpm audit)
- **FR-055**: System MUST maintain backwards compatibility for patch and minor versions

#### Security Requirements

- **FR-056**: System MUST sanitize all file paths to prevent path traversal attacks
- **FR-057**: System MUST validate external plugin code before registration (interface compliance check)
- **FR-058**: Web app MUST request File System Access API permissions explicitly with clear user prompts
- **FR-059**: System MUST not log or expose sensitive data from agent specifications
- **FR-060**: System MUST validate file sizes before loading to prevent memory exhaustion attacks

#### Accessibility Requirements

- **FR-061**: Web app MUST support full keyboard navigation for all interactive elements
- **FR-062**: Web app MUST provide ARIA labels for screen reader compatibility
- **FR-063**: Web app MUST maintain WCAG 2.1 Level AA color contrast ratios (4.5:1 for normal text)
- **FR-064**: Web app MUST provide text alternatives for all non-text content
- **FR-065**: Web app MUST support browser zoom up to 200% without loss of functionality

#### Usability Requirements

- **FR-066**: CLI MUST provide comprehensive help documentation (--help flag for all commands)
- **FR-067**: Error messages MUST be actionable with specific next steps for resolution
- **FR-068**: Progress indicators MUST be visible for operations exceeding 1 second
- **FR-069**: System MUST provide clear onboarding documentation targeting <10 minute first transformation
- **FR-070**: Web app MUST display loading states for all asynchronous operations

#### Performance & Resource Management

- **FR-071**: System MUST limit memory usage to prevent heap overflow on large file processing
- **FR-072**: System MUST implement streaming for files >1MB to reduce memory footprint
- **FR-073**: System MUST define performance degradation thresholds (warning at 10x expected time)
- **FR-074**: Build system MUST utilize Turborepo caching for incremental builds
- **FR-075**: Web app service worker MUST implement cache-first strategy for static assets

#### Portability & Cross-Platform

- **FR-076**: CLI MUST handle platform-specific path separators (/ vs \) transparently
- **FR-077**: System MUST support all Node.js 18+ LTS versions
- **FR-078**: Web app MUST function in all browsers meeting minimum version requirements
- **FR-079**: System MUST handle platform-specific line endings (CRLF vs LF) in agent files

#### Maintainability & Documentation

- **FR-080**: All public APIs MUST have JSDoc documentation with parameter types and examples
- **FR-081**: System MUST maintain API documentation in sync with implementation
- **FR-082**: System MUST provide deprecation warnings for breaking changes (minimum 1 minor version notice)
- **FR-083**: Codebase MUST pass ESLint validation with zero errors
- **FR-084**: Codebase MUST use Prettier formatting consistently

#### CI/CD Integration

- **FR-085**: System MUST provide GitHub Actions workflows for automated testing
- **FR-086**: System MUST support automated package publishing to npm registry
- **FR-087**: System MUST provide Docker container image for CLI (optional, post-MVP)
- **FR-088**: Build pipeline MUST fail on test coverage below 80% threshold

### Assumptions

- Developers using toagent have basic familiarity with command-line tools
- Primary input format is Markdown (CommonMark spec); other formats are extensions
- Modern browsers (Chrome 86+, Edge 86+, Safari 15.2+) for File System Access API; Firefox 111+ supported for fallback mode
- Agent file sizes are typically <1MB (optimizations needed for larger files)
- pnpm is installed and available on developer machines for monorepo setup
- Node.js 18+ for CLI and development environment
- Primary use case is transforming a single canonical agent specification to multiple formats
- Web app will be deployed to static hosting (CDN, GitHub Pages, or similar) with global availability

### Key Entities

- **AgentSpec**: Canonical representation of an agent specification parsed from input file. Required sections: role (defines agent purpose/identity) and rules (defines agent behavior constraints). Optional sections: context (background information), examples (usage demonstrations), metadata (version, author, tags), and custom properties (user-defined extensions). Lives in packages/core.

- **Parser**: Transforms input files (Markdown/YAML/TOML/JSON) into canonical AgentSpec format. Validates syntax and schema. Lives in packages/core/parsers.

- **Renderer**: Transforms AgentSpec into agent-specific output format (Cursor, Claude, Copilot, etc.). Handles format-specific conventions and file structure. Lives in packages/core/renderers.

- **TransformationPipeline**: Orchestrates the flow from input file → Parser → AgentSpec → Renderer(s) → output file(s). Manages error handling and validation. Lives in packages/core.

- **RendererRegistry**: Registry of available renderers (built-in and custom). Supports dynamic plugin registration. Lives in packages/core.

- **CLICommand**: Command-line interface handlers for transform, batch, watch operations. Lives in apps/cli.

- **FileSystemBridge**: Abstraction layer for file operations that works in both Node.js (CLI) and browser (web app). Lives in packages/core/utils.

### Non-Functional Requirements

#### Performance

- **NFR-001**: Single file transformation latency <5 seconds (P95)
- **NFR-002**: Batch transformation throughput >3 files/second (100 files in 30 seconds)
- **NFR-003**: Web app Time to Interactive (TTI) <2 seconds on 5 Mbps connection
- **NFR-004**: Memory usage <500MB for typical workloads
- **NFR-005**: Incremental build time <10 seconds for single package changes
- **NFR-006**: Parser throughput >1MB/second for Markdown files

#### Scalability

- **NFR-007**: Support files up to 5MB without degradation
- **NFR-008**: Support batch processing of 1000+ files
- **NFR-009**: Handle concurrent CLI invocations (multiple processes)
- **NFR-010**: Web app remains responsive with 10+ files in queue

#### Reliability

- **NFR-011**: 95% transformation success rate on valid inputs
- **NFR-012**: Zero data loss on partial failures (backup mechanism)
- **NFR-013**: Graceful degradation when optional features unavailable
- **NFR-014**: Automatic recovery from transient failures

#### Security

- **NFR-015**: No arbitrary code execution from input files
- **NFR-016**: Path traversal prevention on all file operations
- **NFR-017**: Input validation on all external data sources
- **NFR-018**: Dependency vulnerability scanning in CI/CD
- **NFR-019**: Secure defaults (no sensitive data logging)

#### Usability

- **NFR-020**: Error messages actionable in 90% of cases
- **NFR-021**: First transformation achievable in <10 minutes
- **NFR-022**: CLI help available for all commands
- **NFR-023**: Web app keyboard accessible for all functions
- **NFR-024**: Progress feedback visible for operations >1 second

#### Maintainability

- **NFR-025**: Code coverage >80% (line), >75% (branch)
- **NFR-026**: API documentation coverage 100%
- **NFR-027**: Zero ESLint errors in production builds
- **NFR-028**: Backwards compatibility for minor versions
- **NFR-029**: Deprecation warnings for breaking changes (1 version notice)

#### Portability

- **NFR-030**: Support Node.js 18+ LTS versions
- **NFR-031**: Support Windows, macOS, Linux CLI
- **NFR-032**: Support Chrome 86+, Edge 86+, Safari 15.2+, Firefox 111+
- **NFR-033**: Platform-agnostic path handling
- **NFR-034**: Cross-platform line ending support (CRLF/LF)

#### Accessibility

- **NFR-035**: WCAG 2.1 Level AA compliance for web app
- **NFR-036**: Keyboard navigation for all interactive elements
- **NFR-037**: Screen reader compatibility (ARIA labels)
- **NFR-038**: Minimum 4.5:1 color contrast ratio
- **NFR-039**: Support browser zoom up to 200%

#### Operability

- **NFR-040**: CI/CD integration via exit codes and JSON output
- **NFR-041**: Offline operation after initial web app load
- **NFR-042**: Automated dependency security audits
- **NFR-043**: Structured logging with configurable levels
- **NFR-044**: Build caching for incremental performance

## Success Criteria *(mandatory)*

### Measurable Outcomes

#### Performance & Timing

- **SC-001**: Developers can transform a standard agent file to all 5 target formats in under 5 seconds
- **SC-002**: CLI can process 100 agent files in batch mode in under 30 seconds (baseline: 4-core CPU, 8GB RAM, SSD storage)
- **SC-003**: Web app loads and becomes interactive in under 2 seconds on a standard broadband connection (minimum 5 Mbps download, 50ms latency)
- **SC-006**: System handles agent files up to 5MB without performance degradation
- **SC-012**: Monorepo builds complete in under 1 minute on a standard development machine
- **SC-013**: Package installation (pnpm install) completes in under 30 seconds
- **SC-015**: Browser compatibility fallback is presented within 1 second when File System Access API is unavailable

#### Quality & Reliability

- **SC-004**: 95% of valid agent files are transformed without errors on first attempt
- **SC-008**: CLI exit codes correctly reflect success/failure for CI/CD pipeline integration
- **SC-009**: Error messages include specific line numbers and actionable fixes in 90% of validation failures
- **SC-009a**: Structured logs enable debugging of the 5% failure cases with sufficient context (file path, operation, error details)
- **SC-011**: Transformed outputs pass validation checks for their respective target platforms (e.g., Cursor parses the .cursor/rules file correctly)
- **SC-014**: Core package has zero dependencies on CLI or web-specific libraries

#### Developer Experience

- **SC-005**: Developers can create and integrate a custom renderer in under 30 minutes following documentation
- **SC-007**: Web app functions offline after initial load (all transformations work without network)
- **SC-010**: Documentation allows a new developer to complete their first transformation in under 10 minutes

#### Additional Measurable Outcomes

- **SC-016**: Test suite completes in under 2 minutes for full monorepo
- **SC-017**: Code review feedback cycle completes within 24 hours (average)
- **SC-018**: Security audit passes with zero high/critical vulnerabilities
- **SC-019**: Accessibility audit scores 100% on axe DevTools for web app
- **SC-020**: Parser error messages are actionable in 95% of cases (user survey)
- **SC-021**: CLI help documentation is complete and discoverable for all commands
- **SC-022**: Web app achieves Lighthouse score >90 in all categories
- **SC-023**: Memory usage stays under 500MB for typical transformations
- **SC-024**: Bundle size for web app stays under 200KB gzipped
- **SC-025**: API documentation coverage reaches 100% of public interfaces
