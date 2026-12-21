import { group, ifBreak, indent, join, line } from "../../document/index.js";
import { printCommentsSeparately } from "../../main/comments/print.js";
import { printDirectives } from "./directives.js";
import { printExtendToken } from "./miscellaneous.js";

/**
@import {
  UnionTypeExtensionNode as UnionTypeExtension,
  UnionTypeDefinitionNode as UnionTypeDefinition,
} from "graphql";
*/

function printUnionType(path, options, print) {
  /** @type {{node: UnionTypeExtension | UnionTypeDefinition}} */
  const { node } = path;

  return group([
    printExtendToken(path),
    "union ",
    print("name"),
    printDirectives(path, print),
    node.types
      ? [
          " =",
          ifBreak("", " "),
          indent([
            ifBreak(line),
            join(
              line,
              path.map(({ isFirst }) => {
                const printed = print();
                // Print leading comments before the `|`
                const { leading, trailing } = printCommentsSeparately(
                  path,
                  options,
                );
                return [
                  leading,
                  isFirst ? ifBreak("| ") : "| ",
                  printed,
                  trailing,
                ];
              }, "types"),
            ),
          ]),
        ]
      : "",
  ]);
}

export { printUnionType };
