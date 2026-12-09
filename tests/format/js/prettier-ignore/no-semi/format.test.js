import { outdent } from "outdent";

const errors = {
  acorn: ["class-expression-decorator.js", "asi-bind-expression.js"],
  espree: ["class-expression-decorator.js", "asi-bind-expression.js"],
  flow: ["asi-bind-expression.js"],
  typescript: ["asi-bind-expression.js"],
  meriyah: ["asi-bind-expression.js"],
  oxc: ["asi-bind-expression.js"],
  "oxc-ts": ["asi-bind-expression.js"],
  yuku: ["asi-bind-expression.js"],
  "yuku-ts": ["asi-bind-expression.js"],
};

const snippets = [
  outdent`
    // prettier-ignore
    export default function () {}
  `,
  outdent`
    // prettier-ignore
    export default function () {};
  `,
  outdent`
    const bar = 1
    // prettier-ignore
    export default bar
  `,
  outdent`
    const bar = 1
    // prettier-ignore
    export default bar;
  `,
];

const fixtures = { importMeta: import.meta, snippets };

runFormatTest(fixtures, ["babel", "flow", "typescript"], { errors });
runFormatTest(fixtures, ["babel", "flow", "typescript"], {
  semi: false,
  errors,
});
