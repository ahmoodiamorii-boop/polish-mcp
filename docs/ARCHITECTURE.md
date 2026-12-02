# Architecture

- `languages.ts`: static extension/exact-name registry and confidence reporting.
- `engine.ts`: installed-tool discovery, safe subprocess invocation, formatting, scanning, preview, backups, and lexical quality measurements.
- `server.ts`: official MCP TypeScript SDK v2 stdio server and validated tools.
- `cli.ts`: command-line entry point.

Adapters are intentionally explicit and use stdin. Unknown extensions are skipped. Linter metadata is recorded separately from formatter adapters. The MCP server is local stdio only. No watcher, remote transport, agent config writer, managed package installer, or plugin loader is included yet.
