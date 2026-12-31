import { outdent } from "outdent";

const snippets = [
  outdent`
    // prettier-ignore
    export default enum E {}
  `,
  outdent`
    // prettier-ignore
    export default enum E {}
  `,
];

const fixtures = { importMeta: import.meta, snippets };

runFormatTest(fixtures, ["flow"]);
runFormatTest(fixtures, ["flow"], { semi: false });
