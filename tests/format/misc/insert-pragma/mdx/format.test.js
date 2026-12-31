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
      {
        code: "[//]: @format\n\n[link][//]",
        output: "[///]: @format\n[//]: @format\n\n[link][//]\n",
      },
      {
        code: "<!-- @format -->\n#   Hello",
        output: "[//]: @format\n\n# Hello\n",
      },
      {
        code: "{/* @format */}\n\n#   Hello",
        output: "{/* @format */}\n\n# Hello\n",
      },
      {
        code: "# Hello\n\n<!-- @format -->",
        output: "[//]: @format\n\n# Hello\n\n<!-- @format -->\n",
      },
      {
        code: '"Title"',
        output: '[//]: @format "Prettier"\n\n"Title"\n',
      },
      {
        code: "<!-- @format -->\n\n<<<PRETTIER_RANGE_START>>># Hello\n",
        output: "<!-- @format -->\n\n# Hello\n",
      },
    ],
  },
  ["mdx"],
  { insertPragma: true },
);

const definition = "[//]: @format\n\n#   Hello\n";
const ignored = "[//]: @noformat\n\n#   Hello\n";
const link = "\n[link][//]\n";

for (const parsers of [["mdx"], ["markdown", "remark"]]) {
  const isMdx = parsers[0] === "mdx";

  runFormatTest(
    {
      importMeta: import.meta,
      snippets: [
        {
          code: definition,
          output: isMdx ? "[//]: @format\n\n# Hello\n" : definition,
        },
        { code: definition + link, output: definition + link },
      ],
    },
    parsers,
    { requirePragma: true },
  );

  runFormatTest(
    {
      importMeta: import.meta,
      snippets: [
        {
          code: ignored,
          output: isMdx ? ignored : "[//]: @noformat\n\n# Hello\n",
        },
        { code: ignored + link, output: "[//]: @noformat\n\n# Hello\n" + link },
      ],
    },
    parsers,
    { checkIgnorePragma: true },
  );
}
