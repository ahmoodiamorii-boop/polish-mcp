---
name: polish-code-quality
description: Use Polish formatting and readability tools when creating, editing, or reviewing local source code in a project.
---

# Polish code quality workflow

Before significant source changes, call `polish_get_project_rules` for the project root. Respect the project's existing formatter configuration and conventions.

After editing, use Polish on only the changed source files. For a larger task, prefer `polish_format_changed` or a bounded `polish_format_project` dry run. Review previews before writing when the change set is broad.

Use `polish_check_file` or `polish_check_project` before reporting formatting as validated. `polish_analyze_quality` reports deterministic line lengths and an explicitly heuristic bracket-nesting count. Polish currently supports only the formatter adapters documented by the project; detection alone does not mean a formatter or linter is available.

Never claim formatting, lint, or syntax validation succeeded when Polish reports an error or skipped file. Do not enable import sorting, unused-import removal, or semantic fixes without explicit user direction. Keep unrelated formatting changes out of the result.
