# toagent

**toagent** is a TypeScript + pnpm monorepo that takes one AI/prompt/context file (like `AGENTS.md` or a slash-command spec) and generates agent-specific outputs for Cursor, Claude Code, GitHub Copilot Agent, Gemini CLI, Codex, and custom targets (e.g. Warp). It organizes everything into a shared `packages/core` so both the CLI and the browser app reuse the same parsers/renderers, in the same way TS monorepos with Turborepo/pnpm share internal packages. ([Reddit][1])

Because it runs fully client-side, the web app can read/write local files and folders using the File System Access API — the same capability modern browser IDEs use — so you can transform agent assets without a backend. ([MDN Web Docs][2])

The design is **extensible** (add a new renderer = new agent dialect), **flexible** (same core for CLI, web, or even Electron/PWA), and **performant enough** for text-heavy Markdown/YAML/TOML transforms; if you ever outgrow TS, you can drop in a Rust→WASM core later without changing the public surface. ([GitHub][3])

[1]: https://www.reddit.com/r/webdev/comments/146rzbh/monorepo_dependency_management_pnpm_turborepo/?utm_source=chatgpt.com "Monorepo Dependency Management - PNPM / Turborepo"
[2]: https://developer.mozilla.org/en-US/docs/Web/API/File_System_API?utm_source=chatgpt.com "File System API - MDN Web Docs"
[3]: https://github.com/github/spec-kit?utm_source=chatgpt.com "Toolkit to help you get started with Spec-Driven Development