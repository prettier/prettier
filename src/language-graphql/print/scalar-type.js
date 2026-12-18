import { group, ifBreak, indent, join, line } from "../../document/index.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";

/**
@import {
  ScalarTypeExtensionNode as ScalarTypeExtension,
  ScalarTypeDefinitionNode as ScalarTypeDefinition,
} from "graphql";
*/

function printScalarType(path, options, print) {
  /** @type {{node: ScalarTypeExtension | ScalarTypeDefinition}} */
  const { node } = path;

  return [
    printDescription(path, options, print),
    node.kind === "ScalarTypeExtension" ? "extend " : "",
    "scalar ",
    print("name"),
    printDirectives(path, print),
  ];
}

export { printScalarType };
