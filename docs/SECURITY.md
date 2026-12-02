# Security

Polish is designed for local use. It sends no code to remote services. It runs only explicitly mapped formatter executable names, passes an argument array without a shell, limits formatter time to 15 seconds by default (`POLISH_TIMEOUT_MS`), and caps source size at 2 MiB. Symlinks, binary data, secret-like names, lockfiles, hidden folders, and common generated folders are skipped.

Formatter executable discovery and use are trust decisions: binaries on PATH and project-local formatter binaries can execute code. Polish does not install dependencies, load arbitrary plugins directly, or execute project configuration itself, but some third-party formatters may load their own plugins/config. Use trusted binaries and review project config before formatting. Backups are plain local files and inherit the source directory's access controls.
