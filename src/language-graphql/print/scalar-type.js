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
    node.kind === "ScalarTypeExtension" ? "extend " : "",
    "scalar ",
    print("name"),
    printDirectives(path, print),
  ];
}

export { printScalarType };
