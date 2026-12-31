import { outdent } from "outdent";

const snippets = [
  outdent`
    // prettier-ignore
    export default interface I {}
  `,
  outdent`
    // prettier-ignore
    export default interface I {};
  `,
];

const fixtures = { importMeta: import.meta, snippets };

runFormatTest(fixtures, ["typescript"]);
runFormatTest(fixtures, ["typescript"], { semi: false });
