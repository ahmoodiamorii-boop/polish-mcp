# Configuration

Polish reports detected project config filenames and the intended precedence (operation options, project formatter config, repository `.polish.json`, user config, defaults). Currently adapters defer formatting rules to the selected formatter itself. Explicit option-level rule overrides, global config loading, and `.polish.json` parsing are not implemented. Polish does not overwrite configuration files.

Supported command options: `--dry-run`, `--backup`, `--exclude <directory>`, and `--json`.
