runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        name: "unclosed-html-template.js",
        code: "const foo = html`<div>`;\n",
        output: "const foo = html`<div>`;\n",
      },
    ],
  },
  ["babel", "flow", "typescript"],
);
runFormatTest(import.meta, ["babel", "flow", "typescript"], {
  htmlWhitespaceSensitivity: "ignore",
});
