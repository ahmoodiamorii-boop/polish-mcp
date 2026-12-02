# Polish coding-agent instructions

Use these instructions in a repository or global agent instruction file when Polish is configured for the client:

1. Before significant code changes, call `polish_get_project_rules` and follow the project's existing conventions.
2. After creating or modifying source files, call Polish on only the files relevant to the current task.
3. Check formatting and validate syntax with the project's available tools before declaring work complete.
4. Report formatter, linter, or validation failures. Never claim validation succeeded after a tool failure.
5. Avoid unrelated formatting changes and do not enable semantic fixes unless explicitly requested.

Polish does not currently install these instructions into any client automatically. Confirm the client uses the documented instruction-file mechanism before copying them.
