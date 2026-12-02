# Codex plugin setup

This repository contains a Codex plugin manifest at its root, a bundled local tool server, and a workflow skill. Marketplace catalogs are included in `.agents/plugins/marketplace.json` and `.claude-plugin/marketplace.json`.

## Requirements

- Node.js 20 or newer
- Node.js 20 or newer to run the bundled local tool server
- Formatter executables installed separately for languages you want to format
- Codex CLI with plugin marketplace commands

## Setup

For development, install dependencies and build the bundled plugin runtime:

```powershell
npm install
npm run build
```

Then register the local marketplace:

```powershell
codex plugin marketplace add .
codex plugin marketplace list
```

Codex starts the bundled Polish tool server using Node. End users installing the marketplace do not need a local source checkout, `node_modules`, or a build step. The plugin does not edit global Codex configuration or install formatter toolchains.

## Remote distribution

Users can add the GitHub marketplace with:

```powershell
codex plugin marketplace add ahmoodiamorii-boop/polish-mcp --ref main
```

Then install Polish from the plugin directory in Codex. Formatter executables remain user-managed and must be installed separately for the languages they want to format.
