# Tasks: toagent v1 Monorepo Foundation

**Input**: Design documents from `/workspaces/toagent/specs/001-monorepo-foundation/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: Tests are NOT explicitly requested in the specification. Test tasks have been OMITTED. Only core implementation tasks are included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Monorepo initialization and basic structure

- [ ] T001 Initialize repository with pnpm workspace configuration in pnpm-workspace.yaml
- [ ] T002 Create root package.json with shared dev dependencies (TypeScript, ESLint, Prettier, Vitest)
- [ ] T003 Configure Turborepo pipeline in turbo.json for coordinated builds
- [ ] T004 Create base TypeScript configuration in tsconfig.base.json
- [ ] T005 [P] Create packages/core directory structure with src/, tests/, package.json, tsconfig.json
- [ ] T006 [P] Create apps/cli directory structure with src/, tests/, package.json, tsconfig.json
- [ ] T007 [P] Create apps/web directory structure with src/, tests/, public/, package.json, tsconfig.json
- [ ] T008 [P] Create examples directory with sample agent files (AGENTS.md, sample-cursor.txt, sample-claude.txt)
- [ ] T009 Configure ESLint and Prettier rules at repository root
- [ ] T010 [P] Setup Vitest configuration for packages/core in vitest.config.ts
- [ ] T011 [P] Setup Vite configuration for apps/web in vite.config.ts with PWA plugin
- [ ] T012 [P] Add build scripts to root package.json using Turborepo (build, test, lint)
- [ ] T013 Create .gitignore with node_modules/, dist/, .turbo/, .env patterns
- [ ] T014 Install all dependencies with pnpm install

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core interfaces and utilities that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T015 Implement AgentSpec TypeScript interfaces in packages/core/src/types/agentspec.ts
- [ ] T016 Implement Zod validation schemas in packages/core/src/types/agentspec.ts (AgentSpecSchema, ExampleSchema, AgentMetadataSchema)
- [ ] T017 Create Parser interface in packages/core/src/types/parser.ts with parse() and canParse() methods
- [ ] T018 Create ParserError class in packages/core/src/types/parser.ts with line/column tracking
- [ ] T019 Create BaseRenderer abstract class in packages/core/src/renderers/base-renderer.ts with render(), renderToFile(), validate(), backup() methods
- [ ] T020 Create RendererError class in packages/core/src/types/renderer.ts with stage tracking
- [ ] T021 Create RenderOptions and RenderResult interfaces in packages/core/src/types/renderer.ts
- [ ] T022 Implement RendererRegistry class in packages/core/src/registry.ts with register(), get(), getAll(), has() methods
- [ ] T023 Implement Logger class in packages/core/src/utils/logger.ts with structured logging (ERROR, WARN, INFO, DEBUG levels)
- [ ] T024 Create FileSystemBridge interface in packages/core/src/utils/filesystem-bridge.ts
- [ ] T025 [P] Implement NodeFileSystemBridge in packages/core/src/utils/filesystem-bridge.ts using Node.js fs promises
- [ ] T026 [P] Implement BrowserFileSystemBridge in packages/core/src/utils/filesystem-bridge.ts using File System Access API
- [ ] T027 Create createFileSystemBridge factory function in packages/core/src/utils/filesystem-bridge.ts
- [ ] T028 Create TransformationPipeline class in packages/core/src/pipeline.ts with transform() and transformBatch() methods
- [ ] T029 Create TransformOptions, TransformResult, BatchOptions, BatchResult interfaces in packages/core/src/types/pipeline.ts
- [ ] T030 Export all public APIs from packages/core/src/index.ts
- [ ] T031 Configure tsup for packages/core to bundle ESM and CJS formats with type declarations

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Transform Single Agent File (Priority: P1) 🎯 MVP

**Goal**: Enable transformation of a Markdown agent file to multiple agent formats (Cursor, Claude, Copilot, Gemini, Codex)

**Independent Test**: Provide an AGENTS.md file, run transformation command, verify that valid agent-specific configuration files are generated with correct content in their respective directories

### Implementation for User Story 1

- [ ] T032 [P] [US1] Create MarkdownParser in packages/core/src/parsers/markdown-parser.ts implementing Parser interface using unified/remark
- [ ] T033 [P] [US1] Create CursorRenderer in packages/core/src/renderers/cursor-renderer.ts extending BaseRenderer for .cursor/rules format
- [ ] T034 [P] [US1] Create ClaudeRenderer in packages/core/src/renderers/claude-renderer.ts extending BaseRenderer for .claude/instructions format
- [ ] T035 [P] [US1] Create CopilotRenderer in packages/core/src/renderers/copilot-renderer.ts extending BaseRenderer for .github/copilot-instructions.md format
- [ ] T036 [P] [US1] Create GeminiRenderer in packages/core/src/renderers/gemini-renderer.ts extending BaseRenderer for .gemini/config.yaml format
- [ ] T037 [P] [US1] Create CodexRenderer in packages/core/src/renderers/codex-renderer.ts extending BaseRenderer for .codex/agent.json format
- [ ] T038 [US1] Update RendererRegistry to auto-register all built-in renderers in packages/core/src/registry.ts
- [ ] T039 [US1] Implement TransformationPipeline.transform() logic in packages/core/src/pipeline.ts with parser selection, validation, and multi-renderer support
- [ ] T040 [US1] Add error handling with partial success mode in packages/core/src/pipeline.ts (some renderers succeed, others fail)
- [ ] T041 [US1] Implement automatic backup functionality (.bak extension) in BaseRenderer.renderToFile()
- [ ] T042 [US1] Add detailed validation error messages with line numbers in packages/core/src/parsers/markdown-parser.ts
- [ ] T043 [US1] Create CLI command structure using Commander.js in apps/cli/src/index.ts
- [ ] T044 [US1] Implement transform command in apps/cli/src/commands/transform.ts with input, output, format, verbose flags
- [ ] T045 [US1] Add CLI progress indicators using ora in apps/cli/src/utils/progress.ts
- [ ] T046 [US1] Add CLI colored output using chalk in apps/cli/src/utils/cli-logger.ts
- [ ] T047 [US1] Configure CLI entry point and bin field in apps/cli/package.json
- [ ] T048 [US1] Add example AGENTS.md file in examples/AGENTS.md demonstrating all required/optional sections

**Checkpoint**: At this point, User Story 1 should be fully functional - users can transform a single Markdown file to all 5 agent formats via CLI

---

## Phase 4: User Story 2 - CLI Batch Processing (Priority: P2)

**Goal**: Enable automated batch transformation of multiple agent files in a directory with watch mode support

**Independent Test**: Create a directory with multiple agent files, run CLI batch command, verify all outputs are generated correctly. Modify a file in watch mode and verify auto-retransformation

### Implementation for User Story 2

- [ ] T049 [US2] Implement batch command in apps/cli/src/commands/batch.ts accepting directory path and output directory
- [ ] T050 [US2] Implement TransformationPipeline.transformBatch() in packages/core/src/pipeline.ts with Promise.allSettled for concurrent processing
- [ ] T051 [US2] Add maxConcurrency option to BatchOptions in packages/core/src/types/pipeline.ts with default limit of 10
- [ ] T052 [US2] Add continueOnError flag to batch command for resilient processing
- [ ] T053 [US2] Implement batch progress reporting in apps/cli/src/utils/progress.ts showing N/M files processed
- [ ] T054 [US2] Add batch result summary display (total, succeeded, failed) in apps/cli/src/commands/batch.ts
- [ ] T055 [US2] Implement watch command in apps/cli/src/commands/watch.ts using chokidar for file system monitoring
- [ ] T056 [US2] Add debouncing to watch mode (wait 500ms after last change before re-transforming) in apps/cli/src/commands/watch.ts
- [ ] T057 [US2] Add JSON output mode to batch command with --json flag in apps/cli/src/commands/batch.ts
- [ ] T058 [US2] Implement appropriate CLI exit codes (0 = success, 1 = error) in apps/cli/src/index.ts
- [ ] T059 [US2] Add detailed error reporting for batch failures showing which files failed and why

**Checkpoint**: At this point, User Stories 1 AND 2 should both work - users can transform single files or entire directories, with optional watch mode for automation

---

## Phase 5: User Story 3 - Browser-Based Transformation (Priority: P2)

**Goal**: Enable client-side agent file transformation in browser without Node.js installation, using File System Access API

**Independent Test**: Open web app, use File System Access API to select a local agent file, transform it, and save outputs back to local filesystem. Test fallback flow in unsupported browsers

### Implementation for User Story 3

- [ ] T060 [P] [US3] Create React component structure in apps/web/src/App.tsx with main layout
- [ ] T061 [P] [US3] Create FileSelector component in apps/web/src/components/FileSelector.tsx with drag-and-drop support
- [ ] T062 [P] [US3] Create Editor component in apps/web/src/components/Editor.tsx for live preview of agent spec
- [ ] T063 [P] [US3] Create OutputPreview component in apps/web/src/components/OutputPreview.tsx showing all generated outputs
- [ ] T064 [P] [US3] Create BrowserCompatNotice component in apps/web/src/components/BrowserCompatNotice.tsx
- [ ] T065 [US3] Implement feature detection for File System Access API in apps/web/src/utils/feature-detection.ts
- [ ] T066 [US3] Implement modern file operations using showOpenFilePicker and showSaveFilePicker in apps/web/src/services/file-system.ts
- [ ] T067 [US3] Implement fallback file upload/download flow using file input and blob downloads in apps/web/src/services/file-system.ts
- [ ] T068 [US3] Create transformer service in apps/web/src/services/transformer.ts wrapping @toagent/core pipeline
- [ ] T069 [US3] Implement transformation flow: load file → parse → transform → preview → save in apps/web/src/App.tsx
- [ ] T070 [US3] Add real-time validation and error display in Editor component showing line numbers and error messages
- [ ] T071 [US3] Implement ZIP export functionality using jszip for downloading all outputs at once in apps/web/src/services/transformer.ts
- [ ] T072 [US3] Add loading states and progress indicators during transformations in apps/web/src/App.tsx
- [ ] T073 [US3] Configure PWA manifest in apps/web/public/manifest.json with app metadata and icons
- [ ] T074 [US3] Implement service worker caching strategy using vite-plugin-pwa in apps/web/vite.config.ts
- [ ] T075 [US3] Add browser compatibility detection and display notice when File System Access API unavailable
- [ ] T076 [US3] Configure Vite build for production deployment to static hosting in apps/web/vite.config.ts
- [ ] T077 [US3] Create responsive layout supporting mobile and desktop browsers in apps/web/src/App.tsx

**Checkpoint**: All user stories 1, 2, AND 3 should now be independently functional - CLI batch processing and browser-based transformation both work

---

## Phase 6: User Story 4 - Custom Agent Support (Priority: P3)

**Goal**: Enable developers to add custom agent format support via plugin system without modifying core codebase

**Independent Test**: Create a custom renderer module conforming to BaseRenderer interface, register it with the registry, transform an agent file to the new format and verify output

### Implementation for User Story 4

- [ ] T078 [US4] Create renderer template/example in packages/core/src/renderers/example-custom-renderer.ts demonstrating plugin pattern
- [ ] T079 [US4] Document renderer plugin API in packages/core/README.md with interface requirements and examples
- [ ] T080 [US4] Add plugin registration documentation to specs/001-monorepo-foundation/quickstart.md showing how to create and register custom renderers
- [ ] T081 [US4] Implement dynamic renderer loading in CLI with --plugin flag in apps/cli/src/commands/transform.ts
- [ ] T082 [US4] Add registry.register() call example to CLI documentation for programmatic plugin registration
- [ ] T083 [US4] Create plugin scaffolding script in packages/core/scripts/create-renderer.js to generate new renderer boilerplate
- [ ] T084 [US4] Add plugin validation in RendererRegistry.register() ensuring name uniqueness and interface compliance
- [ ] T085 [US4] Document custom renderer requirements (name, fileExtension, render method) in developer documentation

**Checkpoint**: Plugin system validated - developers can create and integrate custom renderers in under 30 minutes (SC-005)

---

## Phase 7: User Story 5 - Multi-Format Input Support (Priority: P3)

**Goal**: Support agent specifications in YAML, TOML, and JSON input formats (in addition to Markdown)

**Independent Test**: Provide agent files in YAML, TOML, and JSON formats, run transformations, verify correct parsing and output generation for all formats

### Implementation for User Story 5

- [ ] T086 [P] [US5] Create YAMLParser in packages/core/src/parsers/yaml-parser.ts implementing Parser interface using js-yaml
- [ ] T087 [P] [US5] Create TOMLParser in packages/core/src/parsers/toml-parser.ts implementing Parser interface using @iarna/toml
- [ ] T088 [P] [US5] Create JSONParser in packages/core/src/parsers/json-parser.ts implementing Parser interface using native JSON.parse
- [ ] T089 [US5] Implement parser auto-detection in TransformationPipeline based on file extension in packages/core/src/pipeline.ts
- [ ] T090 [US5] Add parser registry or selection logic to handle multiple input formats with priority/disambiguation (file extension takes precedence, then canParse() with first-match wins) in packages/core/src/pipeline.ts
- [ ] T091 [P] [US5] Create example YAML agent spec in examples/sample-agent.yaml
- [ ] T092 [P] [US5] Create example TOML agent spec in examples/sample-agent.toml
- [ ] T093 [P] [US5] Create example JSON agent spec in examples/sample-agent.json
- [ ] T094 [US5] Update CLI to support --input-format flag (optional, auto-detect by default) in apps/cli/src/commands/transform.ts
- [ ] T095 [US5] Update web app FileSelector to accept .yaml, .yml, .toml, .json extensions in apps/web/src/components/FileSelector.tsx
- [ ] T096 [US5] Add format-specific error messages for YAML, TOML, JSON parsing failures with line numbers

**Checkpoint**: All 5 user stories complete - full feature set delivered

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories and final delivery preparation

- [ ] T097 [P] Add comprehensive examples to examples/README.md demonstrating all use cases
- [ ] T098 [P] Create main README.md with installation, quickstart, and architecture overview
- [ ] T099 [P] Update specs/001-monorepo-foundation/quickstart.md with final API examples and screenshots
- [ ] T100 Validate quickstart.md tutorial - ensure first transformation completes in under 10 minutes (SC-010)
- [ ] T101 [P] Add inline code documentation (JSDoc) to all public APIs in packages/core
- [ ] T102 Performance profiling: Verify single file transformation <5 seconds (SC-001)
- [ ] T103 Performance profiling: Verify batch of 100 files <30 seconds (SC-002)
- [ ] T104 Performance profiling: Verify web app interactive in <2 seconds (SC-003)
- [ ] T105 Performance profiling: Verify files up to 5MB process without degradation (SC-006)
- [ ] T106 [P] Add GitHub Actions workflow for CI/CD (.github/workflows/ci.yml) with build, test, lint
- [ ] T107 [P] Configure package publishing scripts for npm registry in root package.json
- [ ] T108 Security audit: Run pnpm audit and resolve vulnerabilities
- [ ] T109 Code cleanup: Remove debug logs, TODOs, and unused imports across all packages
- [ ] T110 Final build verification: pnpm build completes in <1 minute (SC-012)
- [ ] T111 Final install verification: pnpm install completes in <30 seconds (SC-013)
- [ ] T112 Verify core package has zero Node.js or browser-specific dependencies (SC-014)
- [ ] T113 Browser compatibility testing: Test File System Access API fallback flow
- [ ] T114 Cross-platform CLI testing: Verify CLI works on Linux, macOS, Windows
- [ ] T115 Edge case validation: Test all 9 edge cases from spec.md (invalid UTF-8, large files >10MB, read-only directories, permission denial, concurrent transforms, offline mode)
- [ ] T116 Update constitutional compliance checklist in specs/001-monorepo-foundation/plan.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup (Phase 1) completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational (Phase 2) completion
  - User stories can then proceed in parallel (if team capacity allows)
  - Or sequentially in priority order: US1 (P1) → US2 (P2) → US3 (P2) → US4 (P3) → US5 (P3)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories ✅ INDEPENDENT
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - Uses US1's core transformations but independently testable ✅ INDEPENDENT
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - Uses US1's core transformations but independently testable ✅ INDEPENDENT
- **User Story 4 (P3)**: Can start after Foundational (Phase 2) - Validates extensibility of US1-3 but independently testable ✅ INDEPENDENT
- **User Story 5 (P3)**: Can start after Foundational (Phase 2) - Adds input formats to US1's pipeline but independently testable ✅ INDEPENDENT

### Within Each User Story

**User Story 1** (Transform Single Agent File):
1. Parsers and renderers can be built in parallel [P] (T032-T037)
2. Registry update (T038) after renderers complete
3. Pipeline implementation (T039-T042) after registry update
4. CLI commands (T043-T047) after pipeline complete
5. Example files can be created anytime [P] (T048)

**User Story 2** (CLI Batch Processing):
1. Batch command (T049) and BatchOptions (T051-T052) can start immediately after US1
2. Pipeline enhancement (T050) extends existing pipeline
3. CLI utilities (T053-T054, T058) can be built in parallel with batch command
4. Watch mode (T055-T056) depends on batch command
5. Enhancements (T057, T059) can be added anytime after batch command

**User Story 3** (Browser-Based Transformation):
1. All React components (T060-T064) can be built in parallel [P]
2. Services (T065-T068) can be built in parallel [P]
3. Integration (T069-T072) after components and services complete
4. PWA setup (T073-T074) can be done anytime
5. Deployment config (T075-T077) at the end

**User Story 4** (Custom Agent Support):
1. Template and documentation (T078-T080) can be built in parallel [P]
2. Dynamic loading (T081-T082) after template complete
3. Scaffolding script (T083) can be built anytime
4. Validation (T084-T085) at the end

**User Story 5** (Multi-Format Input Support):
1. All parsers (T086-T088) can be built in parallel [P]
2. Pipeline auto-detection (T089-T090) after parsers complete
3. Example files (T091-T093) can be created anytime in parallel [P]
4. CLI/web updates (T094-T095) after pipeline changes
5. Error messages (T096) at the end

### Parallel Opportunities

**Phase 1 (Setup)**: T005, T006, T007, T008, T010, T011, T012 can all run in parallel

**Phase 2 (Foundational)**: T025, T026 can run in parallel (different filesystem implementations)

**Phase 3 (US1)**: T032, T033, T034, T035, T036, T037, T048 can all run in parallel (different files, no dependencies)

**Phase 5 (US3)**: T060, T061, T062, T063, T064 can run in parallel (different components)

**Phase 5 (US3)**: T065, T066, T067, T068 can run in parallel (different services)

**Phase 7 (US5)**: T086, T087, T088 can run in parallel (different parsers)

**Phase 7 (US5)**: T091, T092, T093 can run in parallel (different example files)

**Phase 8 (Polish)**: T097, T098, T099, T101, T106, T107 can run in parallel (different documentation/config files)

---

## Parallel Example: User Story 1

```bash
# Step 1: Launch all parsers and renderers together
Task T032: "Create MarkdownParser in packages/core/src/parsers/markdown-parser.ts"
Task T033: "Create CursorRenderer in packages/core/src/renderers/cursor-renderer.ts"
Task T034: "Create ClaudeRenderer in packages/core/src/renderers/claude-renderer.ts"
Task T035: "Create CopilotRenderer in packages/core/src/renderers/copilot-renderer.ts"
Task T036: "Create GeminiRenderer in packages/core/src/renderers/gemini-renderer.ts"
Task T037: "Create CodexRenderer in packages/core/src/renderers/codex-renderer.ts"
Task T048: "Add example AGENTS.md file in examples/AGENTS.md"
# Wait for all to complete

# Step 2: Update registry (sequential)
Task T038: "Update RendererRegistry to auto-register all built-in renderers"

# Step 3: Implement pipeline logic (sequential)
Task T039: "Implement TransformationPipeline.transform() logic"
Task T040: "Add error handling with partial success mode"
Task T041: "Implement automatic backup functionality"
Task T042: "Add detailed validation error messages"

# Step 4: Build CLI (sequential, depends on pipeline)
Task T043: "Create CLI command structure using Commander.js"
Task T044: "Implement transform command"
Task T045: "Add CLI progress indicators"
Task T046: "Add CLI colored output"
Task T047: "Configure CLI entry point"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

**Goal**: Get to working single-file transformation as fast as possible

1. ✅ Complete Phase 1: Setup (T001-T014) → ~2-3 hours
2. ✅ Complete Phase 2: Foundational (T015-T031) → ~1-2 days (CRITICAL FOUNDATION)
3. ✅ Complete Phase 3: User Story 1 (T032-T048) → ~2-3 days
4. **STOP and VALIDATE**: 
   - Create test AGENTS.md
   - Run `toagent transform AGENTS.md -o outputs/ -f all`
   - Verify 5 output files generated correctly
   - Time transformation (should be <5 seconds per SC-001)
5. ✅ If passing: MVP COMPLETE! Can demo and deploy CLI tool

**Total MVP Time**: ~4-6 days for a single developer

### Incremental Delivery (After MVP)

**Iteration 1**: MVP (User Story 1 only) → Deployable CLI tool
**Iteration 2**: Add User Story 2 (Batch Processing) → ~1-2 days → Automation-ready CLI
**Iteration 3**: Add User Story 3 (Browser App) → ~3-4 days → No-install web tool
**Iteration 4**: Add User Story 4 (Custom Plugins) → ~1 day → Extensible system
**Iteration 5**: Add User Story 5 (Multi-Format) → ~1-2 days → Full format support
**Iteration 6**: Polish (Phase 8) → ~1-2 days → Production-ready release

Each iteration adds value without breaking previous functionality.

### Parallel Team Strategy

**With 3 developers after Foundational phase (Phase 2) completes:**

- **Developer A**: Phase 3 (User Story 1) → Core transformation → 2-3 days
- **Developer B**: Phase 4 (User Story 2) → Batch processing (wait for US1 core to stabilize) → Start day 2, complete day 4
- **Developer C**: Phase 5 (User Story 3) → Browser app (can import US1's core immediately) → 3-4 days

**With 2 developers:**
- Both complete Phase 1 + 2 together (~3 days)
- Dev A: User Story 1 (days 4-6) while Dev B: Sets up web app scaffolding
- Dev A: User Story 2 (days 7-8) while Dev B: User Story 3 (days 4-10)
- Both: Polish together (days 11-12)

---

## Task Summary

- **Total Tasks**: 116 tasks
- **Phase 1 (Setup)**: 14 tasks (~2-3 hours)
- **Phase 2 (Foundational)**: 17 tasks (~1-2 days) ⚠️ BLOCKS ALL STORIES
- **Phase 3 (US1 - Transform Single File)**: 17 tasks (~2-3 days) 🎯 MVP
- **Phase 4 (US2 - CLI Batch)**: 11 tasks (~1-2 days)
- **Phase 5 (US3 - Browser App)**: 18 tasks (~3-4 days)
- **Phase 6 (US4 - Custom Plugins)**: 8 tasks (~1 day)
- **Phase 7 (US5 - Multi-Format Input)**: 11 tasks (~1-2 days)
- **Phase 8 (Polish)**: 20 tasks (~1-2 days)

**Parallel Opportunities Identified**: 47 tasks marked [P] can run in parallel with others in their phase

**Independent Test Criteria**:
- ✅ **US1**: Transform single Markdown file → 5 agent formats in <5 seconds
- ✅ **US2**: Batch transform 100 files in <30 seconds, watch mode auto-retransforms on file change
- ✅ **US3**: Open web app → select file → transform → save outputs (all client-side)
- ✅ **US4**: Create custom renderer → register → transform to new format in <30 minutes
- ✅ **US5**: Transform agent file in YAML/TOML/JSON format → all outputs generated correctly

**MVP Scope**: Phase 1 + Phase 2 + Phase 3 (User Story 1 only) = 48 tasks, ~4-6 days single developer

---

## Notes

- All file paths follow monorepo structure from plan.md (packages/core, apps/cli, apps/web)
- [P] tasks are in different files with no dependencies - safe to parallelize
- [Story] labels (US1-US5) map to user stories in spec.md for traceability
- Each user story is independently completable and testable
- Foundation phase (Phase 2) is CRITICAL and BLOCKS all user stories
- Tests were NOT explicitly requested in spec.md, so test tasks are OMITTED
- Constitutional compliance verified: monorepo ✅, shared core ✅, client-side ✅, extensibility ✅, multi-target ✅, File System Access API ✅, performance ✅
