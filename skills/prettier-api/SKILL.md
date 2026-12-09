---
name: prettier-api
description: >
  Use Prettier's programmatic JavaScript API: prettier.format, prettier.check,
  prettier.formatWithCursor, prettier.resolveConfig, prettier.getFileInfo,
  prettier.getSupportInfo, and loading plugins. Use when integrating Prettier
  into a tool, editor, script, or test, or when the user asks to format a string
  or file through the API instead of the CLI.
---

# Prettier API

Public APIs are asynchronous. Import from the `prettier` package:

```js
import * as prettier from "prettier";
```

For a synchronous wrapper, use [`@prettier/sync`](https://github.com/prettier/prettier-synchronized)
instead of inventing a sync API on `prettier` itself.

Official docs: https://prettier.io/docs/api · https://prettier.io/docs/options ·
https://prettier.io/docs/plugins

## `prettier.format(source, options)`

Formats text. Set `options.parser` for the language, or set `options.filepath`
so Prettier can infer the parser from the extension. Other options match the
documented option set.

```js
await prettier.format("foo ( );", { semi: false, parser: "babel" });
// -> 'foo()\n'
```

## `prettier.check(source [, options])`

Returns `Promise<boolean>`: `true` if `source` is already formatted with the
given options. Same idea as CLI `--check` / `--list-different`.

## `prettier.formatWithCursor(source [, options])`

Formats and maps a cursor offset from unformatted to formatted text. Pass
`cursorOffset`.

```js
await prettier.formatWithCursor(" 1", { cursorOffset: 2, parser: "babel" });
// -> { formatted: '1;\n', cursorOffset: 1 }
```

## Config helpers

### `prettier.resolveConfig(fileUrlOrPath [, options])`

Walks up from the file's directory for a config file. Resolves to an options
object, or `null` if none found. Rejects on parse errors.

- `options.useCache: false` bypasses caches.
- `options.editorconfig: true` merges supported `.editorconfig` keys
  (`end_of_line`, `indent_style`, `indent_size`/`tab_width`, `max_line_length`),
  overridden by Prettier config files.
- `options.config` can point at a specific config path.

```js
const text = await fs.readFile(filePath, "utf8");
const options = await prettier.resolveConfig(filePath);
const formatted = await prettier.format(text, {
  ...options,
  filepath: filePath,
});
```

### `prettier.resolveConfigFile([fileUrlOrPath])`

Returns the config file path Prettier would use, or `null`.

### `prettier.clearConfigCache()`

Clears config/plugin filesystem caches (mainly for editor integrations).

## `prettier.getFileInfo(fileUrlOrPath [, options])`

For editor-style “should we format this?” checks:

```ts
{
  ignored: boolean;
  inferredParser: string | null;
}
```

- `options.ignorePath` and `options.withNodeModules` affect `ignored`.
- Ignored files always get `inferredParser: null`.
- `options.plugins` helps infer parsers for plugin languages.
- `options.resolveConfig: false` skips config search when you only need ignore
  status.

## `prettier.getSupportInfo()`

Resolves to `{ languages: [...] }` describing languages, parsers, and
extensions Prettier (plus loaded plugins) supports.

## Plugins via API

Load plugins with the `plugins` option (values are passed to `import()` when
strings):

```js
import * as prettierPluginFoo from "prettier-plugin-foo";

await prettier.format("code", {
  parser: "foo",
  plugins: [prettierPluginFoo],
});
```

The old custom-parser API was removed in v3.0.0; use the Plugin API instead
(see https://prettier.io/docs/plugins and the migration notes in the API docs).

## Agent checklist

1. Always `await` API calls.
2. Pass `filepath` or `parser` so the correct parser is selected.
3. Resolve project config with `resolveConfig` before formatting project files.
4. Do not invent option names; use https://prettier.io/docs/options.
