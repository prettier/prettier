import { parsers } from "../../src/plugins/babel.js";
import { printers } from "../../src/plugins/estree.js";
import { format } from "../../src/standalone.js";

test.each(["embed", "print"])(
  "json-stringify respects nested %s hooks",
  async (hook) => {
    const printer = printers["estree-json"];
    const plugin = {
      parsers: { "json-stringify": parsers["json-stringify"] },
      printers: {
        "estree-json": {
          ...printer,
          [hook](path, options, ...args) {
            if (path.node.type === "StringLiteral" && path.key === "value") {
              return hook === "embed" ? () => '"replacement"' : '"replacement"';
            }
            if (hook === "print") {
              return printer.print(path, options, ...args);
            }
          },
        },
      },
    };
    expect(
      await format('[{"key":"input"}]', {
        parser: "json-stringify",
        plugins: [plugin],
      }),
    ).toBe('[\n  {\n    "key": "replacement"\n  }\n]\n');
  },
);
