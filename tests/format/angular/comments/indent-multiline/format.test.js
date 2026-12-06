import { outdent } from "outdent";

const fixtures = {
  importMeta: import.meta,
  snippets: [
    {
      name: "Re-indent multiline comment inside control flow block",
      code: outdent`
        @switch (role) {
        @case ('admin') {
          <!--
            Admins see every section,
            including billing.
          -->
          <app-admin-dashboard />
        }
        @default {
          <app-sign-in />
        }
        }
      `,
      output: outdent`
        @switch (role) {
          @case ("admin") {
            <!--
              Admins see every section,
              including billing.
            -->
            <app-admin-dashboard />
          }
          @default {
            <app-sign-in />
          }
        }\n
      `,
    },
  ],
};

runFormatTest(fixtures, ["angular"]);
