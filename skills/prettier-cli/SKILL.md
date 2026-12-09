---
name: prettier-cli
description: >
  Install and run Prettier from the command line: format files with --write,
  check formatting with --check or --list-different, configure options via
  .prettierrc, ignore files with .prettierignore, and use cache/plugin flags.
  Use when the user asks to format a project with Prettier, set up Prettier in
  a repo, fix CI formatting failures, or mentions prettier --write, --check,
  .prettierrc, or .prettierignore.
---

# Prettier CLI

Prettier is an opinionated code formatter. Prefer a config file over repeating
CLI option flags so editors and CI share the same settings.

Official docs: https://prettier.io/docs/cli · https://prettier.io/docs/install ·
https://prettier.io/docs/configuration · https://prettier.io/docs/ignore

## Install (local project)

Install an exact version as a dev dependency (examples from the install docs):

```bash
npm install --save-dev --save-exact prettier
# or: yarn add --dev --exact prettier
# or: pnpm add --save-dev --save-exact prettier
```

Create an empty config so tools know the project uses Prettier:

```bash
node --eval "fs.writeFileSync('.prettierrc','{}\n')"
```

Create a `.prettierignore` for build artifacts (gitignore syntax):

```bash
node --eval "fs.writeFileSync('.prettierignore','# Ignore artifacts:\nbuild\ncoverage\n')"
```

Run the locally installed binary via `npx prettier`, `yarn exec prettier`,
`pnpm exec prettier`, or `bunx prettier` (see CLI docs). Prefer the local
install over a global one.

## Format and check

```bash
prettier . --write
prettier . --check
prettier . --list-different
```

- `--write` / `-w` rewrites matched files in place.
- `--check` / `-c` reports unformatted files and exits `1` if any need formatting;
  exit `2` means Prettier itself failed.
- `--list-different` / `-l` prints paths only (useful for piping).

Quote globs so Prettier expands them, not the shell:

```bash
prettier "src/**/*.{js,ts,tsx}" --write --ignore-unknown
```

Use `--ignore-unknown` / `-u` when a broad pattern may hit unsupported files.

## Configuration

Config resolution order (see configuration docs): `prettier` key in
`package.json`, then `.prettierrc` / `.prettierrc.*` / `prettier.config.*`
(JSON, YAML, JS, TS, TOML variants). Search walks up from the file being
formatted. There is no global Prettier config.

Prefer putting options like `singleQuote` and `trailingComma` in the config
file instead of CLI flags.

Useful CLI config switches:

| Flag                                | Purpose                                  |
| ----------------------------------- | ---------------------------------------- |
| `--find-config-path <path>`         | Print the config file Prettier would use |
| `--config <path>`                   | Use a specific config file               |
| `--no-config`                       | Ignore config files; use defaults        |
| `--config-precedence cli-override`  | CLI wins over file (default)             |
| `--config-precedence file-override` | File wins over CLI                       |
| `--config-precedence prefer-file`   | Use file only when found                 |
| `--no-editorconfig`                 | Do not read `.editorconfig`              |

Prettier will not accept new formatting options. Do not invent flags; if an
option is not documented at https://prettier.io/docs/options, it does not exist.

## Ignoring code

- Files: `.prettierignore` (gitignore syntax). Prettier also respects `.gitignore`
  when present, and skips VCS dirs and `node_modules` by default.
- `--ignore-path` replaces the default ignore files; pass multiple times to
  keep `.gitignore` / `.prettierignore` and add more.
- `--with-node-modules` includes `node_modules` (skipped by default).
- In source: `// prettier-ignore` (or language-appropriate) ignores the next AST
  node. See https://prettier.io/docs/ignore.

## Other common flags

| Flag                                 | Purpose                                                              |
| ------------------------------------ | -------------------------------------------------------------------- |
| `--plugin <path\|package>`           | Load a plugin (repeatable)                                           |
| `--stdin-filepath <path>`            | Treat stdin as this filepath (parser/inference)                      |
| `--log-level <level>`                | `error` \| `warn` \| `log` \| `debug` \| `silent`                    |
| `--cache`                            | Format only when cache keys change                                   |
| `--cache-location <path>`            | Cache file path                                                      |
| `--cache-strategy metadata\|content` | How `--cache` detects changes (default `content`)                    |
| `--debug-check`                      | Error if formatting may change code correctness (not with `--write`) |
| `--no-error-on-unmatched-pattern`    | Do not fail when a pattern matches nothing                           |

Running without `--cache` deletes the cache. Default cache path:
`./node_modules/.cache/prettier/.prettier-cache`.

## Agent checklist

1. Prefer `prettier --check .` / `--write .` at the project root with existing
   config and ignore files.
2. Do not invent CLI flags or options.
3. Put shared options in `.prettierrc` (or equivalent), not one-off CLI flags.
4. After formatting, re-run `--check` if CI uses it.
