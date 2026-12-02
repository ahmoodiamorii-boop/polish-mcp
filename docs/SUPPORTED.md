# Supported language coverage

Detection is based on extensions and exact filenames, with shebang recognition for Python and shell and content hints for `.h`. Detection does not itself mean formatting is available. A formatter executes only when its binary exists.

| Language group | Detection | Implemented formatter adapter | Notes |
|---|---:|---|---|
| JS/TS/JSX/TSX, HTML, CSS/SCSS/Less, JSON/JSONC, YAML, Markdown/MDX, XML/SVG, Vue/Svelte/Astro/GraphQL | Yes | Prettier, Biome | Project plugins/config are not installed or evaluated by Polish. |
| Python | Yes | Ruff format, Black | Uses `ruff format`/`black` stdin. |
| Rust, Go | Yes | rustfmt, gofmt | Deterministic standard formatters. |
| C/C++ | Yes | clang-format | `.h` ambiguity is surfaced unless C++ syntax is found. |
| Shell | Yes | shfmt | ShellCheck lint dispatch is not implemented. |
| SQL | Yes | SQLFluff format | Uses ANSI dialect fallback; dialect inference is not implemented. |
| TOML | Yes | Taplo | Adapter enabled when installed. |
| Terraform/HCL, Zig | Yes | terraform fmt, zig fmt | Enabled when respective binaries are installed. |
| Java, C#, Kotlin, Swift, Dart, PHP, Ruby, Lua, PowerShell, Dockerfile, protobuf, functional languages, Nix, LaTeX, INI, Makefile | Yes | Not implemented | Detection only; no safe formatter dispatch yet. |

The formatters above are established open-source tools; users install them from their official sources. Polish has not packaged, redistributed, or independently audited their licenses. Linting, semantic fixes, import sorting, syntax validation and language-aware config merging are not implemented in this release.
