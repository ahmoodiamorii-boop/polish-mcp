# Codex plugin setup

This repository contains a Codex plugin manifest at its root, local MCP server configuration, and a bundled workflow skill. A compatibility marketplace catalog is included in `.claude-plugin/marketplace.json`; the current Codex marketplace location is `.agents/plugins/marketplace.json`.

## Requirements

- Node.js 20 or newer
- npm access to install the official MCP SDK, Zod, TypeScript, and Node type definitions
- Formatter executables installed separately for languages you want to format
- Codex CLI with plugin marketplace commands

## Setup

From the repository root, build the MCP server:

```powershell
npm install
npm run build
```

Then register the local marketplace:

```powershell
codex plugin marketplace add .
codex plugin marketplace list
```

Codex starts the Polish MCP server using Node. The source checkout needs its own `node_modules` and `dist` build output. This setup does not edit global Codex configuration or install formatter toolchains.

## Remote distribution

Once published as the `polish-mcp` GitHub repository, users can add it with:

```powershell
codex plugin marketplace add owner/polish-mcp --ref main
```

Replace `owner` with the repository owner. The remote repository setup is pending GitHub write authentication.
