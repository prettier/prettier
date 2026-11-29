import { outdent } from "outdent";

const conditionalStyle = `${outdent`
  <!--[if mso]>
  <style>
    td,th,div,p,a,h1,h2,h3,h4,h5,h6 {font-family: "Segoe UI", sans-serif; mso-line-height-rule: exactly;}
  </style>
  <![endif]-->
`}\n`;

runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        name: "preserves a style-only conditional comment",
        code: conditionalStyle,
        output: conditionalStyle,
      },
      {
        name: "only preserves CSS inside a mixed conditional comment",
        code: outdent`
          <!--[if mso]>
          <div style="color:red">
            <style>td,th {color:red}</style>
          </div>
          <script>f( 1 )</script>
          <![endif]-->
          <style>td,th {color:red}</style>
        `,
        output: `${outdent`
          <!--[if mso]>
            <div style="color: red">
              <style>td,th {color:red}</style>
            </div>
            <script>
              f(1);
            </script>
          <![endif]-->
          <style>
            td,
            th {
              color: red;
            }
          </style>
        `}\n`,
      },
    ],
  },
  ["html"],
);
