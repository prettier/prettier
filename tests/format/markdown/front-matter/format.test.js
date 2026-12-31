import { outdent } from "outdent";

runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      outdent`
        ---
        hello
        world
        ---
      `,
    ],
  },
  ["markdown"],
);
