runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      { code: "# Hello", output: "[//]: @format\n\n# Hello\n" },
      {
        code: "---\ntitle: Hello\n---\n\n# Hello",
        output: "---\ntitle: Hello\n---\n\n[//]: @format\n\n# Hello\n",
      },
      {
        code: "[link][//]\n\n[//]: /example",
        output: "[///]: @format\n\n[link][//]\n\n[//]: /example\n",
      },
    ],
  },
  ["mdx"],
  { insertPragma: true },
);

runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        code: "[//]: @format\n\n#   Hello",
        output: "[//]: @format\n\n# Hello\n",
      },
    ],
  },
  ["mdx"],
  { requirePragma: true },
);
