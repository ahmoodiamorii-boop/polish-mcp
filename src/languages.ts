import path from 'node:path';

export interface Language { id: string; extensions: string[]; filenames?: string[]; formatter?: string; linter?: string; confidence: number }

export const languages: Language[] = [
  { id:'javascript', extensions:['.js','.cjs','.mjs'], formatter:'prettier', linter:'eslint', confidence:.9 },
  { id:'typescript', extensions:['.ts','.mts','.cts'], formatter:'prettier', linter:'eslint', confidence:.9 },
  { id:'jsx', extensions:['.jsx'], formatter:'prettier', linter:'eslint', confidence:.95 },
  { id:'tsx', extensions:['.tsx'], formatter:'prettier', linter:'eslint', confidence:.95 },
  { id:'html', extensions:['.html','.htm'], formatter:'prettier', confidence:.95 },
  { id:'css', extensions:['.css','.scss','.less'], formatter:'prettier', linter:'stylelint', confidence:.95 },
  { id:'json', extensions:['.json','.jsonc'], formatter:'prettier', confidence:.95 },
  { id:'yaml', extensions:['.yaml','.yml'], formatter:'prettier', confidence:.95 },
  { id:'markdown', extensions:['.md','.mdx'], formatter:'prettier', confidence:.95 },
  { id:'python', extensions:['.py','.pyi'], formatter:'ruff', linter:'ruff', confidence:.95 },
  { id:'rust', extensions:['.rs'], formatter:'rustfmt', linter:'clippy', confidence:.98 },
  { id:'go', extensions:['.go'], formatter:'gofmt', linter:'go vet', confidence:.98 },
  { id:'c', extensions:['.c','.h'], formatter:'clang-format', linter:'clang-tidy', confidence:.82 },
  { id:'cpp', extensions:['.cc','.cpp','.cxx','.hpp','.hh','.hxx'], formatter:'clang-format', linter:'clang-tidy', confidence:.95 },
  { id:'csharp', extensions:['.cs'], formatter:'dotnet format', confidence:.95 },
  { id:'java', extensions:['.java'], formatter:'google-java-format', confidence:.95 },
  { id:'kotlin', extensions:['.kt','.kts'], formatter:'ktlint', confidence:.95 },
  { id:'swift', extensions:['.swift'], formatter:'swift-format', confidence:.95 },
  { id:'dart', extensions:['.dart'], formatter:'dart', linter:'dart analyze', confidence:.95 },
  { id:'php', extensions:['.php'], formatter:'php-cs-fixer', linter:'phpcs', confidence:.95 },
  { id:'ruby', extensions:['.rb'], formatter:'rubocop', confidence:.95 },
  { id:'lua', extensions:['.lua'], formatter:'stylua', confidence:.95 },
  { id:'shell', extensions:['.sh','.bash'], formatter:'shfmt', linter:'shellcheck', confidence:.95 },
  { id:'powershell', extensions:['.ps1','.psm1','.psd1'], linter:'PSScriptAnalyzer', confidence:.95 },
  { id:'sql', extensions:['.sql'], formatter:'sqlfluff', linter:'sqlfluff', confidence:.9 },
  { id:'xml', extensions:['.xml','.svg'], formatter:'prettier', confidence:.9 },
  { id:'toml', extensions:['.toml'], formatter:'taplo', confidence:.95 },
  { id:'dockerfile', extensions:[], filenames:['Dockerfile','Containerfile'], linter:'hadolint', confidence:.95 },
  { id:'terraform', extensions:['.tf','.hcl'], formatter:'terraform fmt', confidence:.95 },
  { id:'vue', extensions:['.vue'], formatter:'prettier', linter:'eslint', confidence:.95 },
  { id:'svelte', extensions:['.svelte'], formatter:'prettier', confidence:.9 },
  { id:'astro', extensions:['.astro'], formatter:'prettier', confidence:.9 },
  { id:'graphql', extensions:['.graphql','.gql'], formatter:'prettier', confidence:.95 },
  { id:'protobuf', extensions:['.proto'], formatter:'buf format', confidence:.95 },
  { id:'zig', extensions:['.zig'], formatter:'zig fmt', confidence:.95 },
  { id:'elixir', extensions:['.ex','.exs'], formatter:'mix format', confidence:.9 },
  { id:'erlang', extensions:['.erl','.hrl'], formatter:'erlfmt', confidence:.9 },
  { id:'haskell', extensions:['.hs','.lhs'], formatter:'fourmolu', confidence:.9 },
  { id:'scala', extensions:['.scala','.sc'], formatter:'scalafmt', confidence:.9 },
  { id:'clojure', extensions:['.clj','.cljs','.cljc','.edn'], formatter:'cljfmt', confidence:.9 },
  { id:'ocaml', extensions:['.ml','.mli'], formatter:'ocamlformat', confidence:.9 },
  { id:'r', extensions:['.r','.R'], formatter:'Rscript', confidence:.9 },
  { id:'julia', extensions:['.jl'], formatter:'JuliaFormatter', confidence:.9 },
  { id:'solidity', extensions:['.sol'], formatter:'forge fmt', confidence:.9 },
  { id:'nix', extensions:['.nix'], formatter:'nixfmt', confidence:.9 },
  { id:'latex', extensions:['.tex'], formatter:'latexindent', confidence:.9 },
  { id:'makefile', extensions:[], filenames:['Makefile','GNUmakefile'], confidence:.9 },
  { id:'ini', extensions:['.ini','.cfg'], confidence:.65 },
];

export function detectLanguage(filePath: string, content = ''): { language?: Language; confidence: number; reason: string; ambiguous: boolean } {
  const base = path.basename(filePath);
  if (base === 'justfile' || base === 'Justfile') return { language: { id:'just', extensions:[], formatter:'', confidence:.9 }, confidence:.9, reason:'Exact filename', ambiguous:false };
  const byName = languages.find(x => x.filenames?.includes(base));
  if (byName) return { language:byName, confidence:byName.confidence, reason:'Exact filename', ambiguous:false };
  const extension = path.extname(base);
  const candidates = languages.filter(x => x.extensions.includes(extension));
  if (!candidates.length) {
    const shebang = content.split(/\r?\n/,1)[0] ?? '';
    if (/^#!.*\b(?:python|python3)\b/.test(shebang)) return { language:languages.find(x=>x.id==='python'), confidence:.85, reason:'Python shebang', ambiguous:false };
    if (/^#!.*\b(?:bash|sh|zsh)\b/.test(shebang)) return { language:languages.find(x=>x.id==='shell'), confidence:.85, reason:'Shell shebang', ambiguous:false };
    return { confidence:0, reason:'No safe adapter matched', ambiguous:false };
  }
  const chosen = candidates[0]!;
  if (extension === '.h') {
    const cpp = /\b(class|namespace|template|std::)\b|#\s*include\s*<\w+>/.test(content);
    return { language: languages.find(x=>x.id===(cpp?'cpp':'c')), confidence:cpp?.88:.72, reason:cpp?'C++ syntax in header':'C header extension is ambiguous', ambiguous:!cpp };
  }
  return { language:chosen, confidence:chosen.confidence, reason:'File extension', ambiguous:false };
}
