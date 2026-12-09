---
name: prettier-contribute
description: >
  Contribute to the Prettier repository: install with yarn, run and update Jest
  format tests via runFormatTest, lint/format with yarn fix, add
  changelog_unreleased entries, and respect the no-new-options policy. Use when
  working on a Prettier PR, adding a format fixture, debugging a printer change,
  or when the user mentions CONTRIBUTING.md, changelog_unreleased, or
  runFormatTest.
---

# Contribute to Prettier

Follow [CONTRIBUTING.md](../../CONTRIBUTING.md) and the
[pull request template](../../.github/PULL_REQUEST_TEMPLATE.md). Submit only
code you understand and have tested.

## Setup

```bash
yarn
yarn test
```

Node.js `>=22` is required (`package.json` `engines`).

Useful scripts from this repo:

| Command                   | Purpose                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `yarn test`               | Jest test suite                                                                         |
| `yarn test -u`            | Update Jest snapshots after intentional output changes                                  |
| `yarn fix`                | ESLint --fix then Prettier --write on the repo                                          |
| `yarn lint`               | Typecheck, ESLint, changelog lint, Prettier check, cspell, deps, knip, format-test lint |
| `yarn debug <file>`       | Run local Prettier on a file (`bin/prettier.js`)                                        |
| `yarn generate-changelog` | Scaffold a `changelog_unreleased` entry (see script comments)                           |
| `yarn build`              | Production build into `dist/`                                                           |

## Format tests

Tests under `tests/format` use Jest snapshots. Each directory has a
`format.test.js` that calls `runFormatTest`:

```js
runFormatTest(import.meta, ["babel", "flow", "typescript"]);
```

Optional third argument passes Prettier options or expected errors:

```js
runFormatTest(import.meta, ["babel"], { trailingComma: "es5" });
runFormatTest(import.meta, ["babel"], { errors: true });
```

Rules of thumb from CONTRIBUTING.md:

- Always update snapshots when opening a PR that changes output (`yarn test -u`),
  then review `git diff`.
- If parsers include `typescript`, `babel-ts`, `oxc-ts`, and `yuku-ts` are
  included implicitly.
- If parsers include `babel` under `tests/format/js` or `tests/format/jsx`,
  `acorn`, `espree`, `meriyah`, `oxc`, and `yuku` are included implicitly.
- Do not hand-edit `tests/format/flow/flow-repo/`; sync via
  `node scripts/sync-flow-tests.cjs`.

Deeper checks (`FULL_TEST=1 jest`) compare ASTs, second format stability, EOL
variants, and BOM handling. CI runs these; local use is optional.

## No new options

Prettier does **not** accept PRs that add new formatting options. See
[docs/option-philosophy.md](../../docs/option-philosophy.md). Redirect option
requests to existing options or document why the default behavior should change
for everyone.

## Changelog entries

For user-facing changes, add a file under `changelog_unreleased/<area>/` using
[changelog_unreleased/TEMPLATE.md](../../changelog_unreleased/TEMPLATE.md)
(or `yarn generate-changelog`). Commit it with the PR.

## Pull request expectations

- Lint and format with `yarn fix` before pushing.
- Follow `.github/PULL_REQUEST_TEMPLATE.md` (description + checklist).
- Do not invent CLI flags, options, or scripts; verify against `docs/` and
  `package.json` `scripts`.
- Performance-related work can use `yarn perf`, `yarn perf:inspect`, and
  `yarn perf:benchmark` as described in CONTRIBUTING.md.

## Agent checklist

1. Reproduce with a `tests/format/...` fixture and `runFormatTest`.
2. Implement the smallest printer/parser fix; do not add options.
3. Update snapshots deliberately; read the diff.
4. Run `yarn fix` and relevant `yarn test` paths.
5. Add `changelog_unreleased` when the change is user-facing.
