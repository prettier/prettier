import { outdent } from "outdent";

runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      outdent`
        // prettier-ignore-start
        should.   format(   )
      `,
      outdent`
        should.   format(   )
        // prettier-ignore-end
      `,
      outdent`
        // prettier-ignore-start
        // prettier-ignore-start
        should.  not. format(   )
        // prettier-ignore-end
      `,
      outdent`
        // prettier-ignore-start
        should.  not. format(   )
        // prettier-ignore-end
        should.   format(   )
        // prettier-ignore-end
      `,
    ],
  },
  ["babel", "flow", "typescript"],
);
