import { group, ifBreak, indent, join, line } from "../../document/index.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";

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
    printDescription(path, options, print),
    group([
      node.kind === "UnionTypeExtension" ? "extend " : "",
      "union ",
      print("name"),
      printDirectives(path, print),
      node.types
        ? [
            " =",
            ifBreak("", " "),
            indent([
              ifBreak([line, "| "]),
              join([line, "| "], path.map(print, "types")),
            ]),
          ]
        : "",
    ]),
  ]);
}

export { printUnionType };
