import { outdent } from "outdent";

const fixtures = {
  importMeta: import.meta,
  snippets: [
    {
      name: "Re-indent multiline comment with its parent element",
      code: outdent`
        <template>
          <div>
        <!--
            Test
        -->
        </div>
        </template>
      `,
      output: outdent`
        <template>
          <div>
            <!--
                Test
            -->
          </div>
        </template>\n
      `,
    },
  ],
};

runFormatTest(fixtures, ["vue"]);
