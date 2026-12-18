import { printDirectives } from "./directives.js";
import { printExtendToken } from "./miscellaneous.js";

/**
@import {
  ScalarTypeExtensionNode as ScalarTypeExtension,
  ScalarTypeDefinitionNode as ScalarTypeDefinition,
} from "graphql";
*/

function printScalarType(path, options, print) {
  return [
    printExtendToken(path),
    "scalar ",
    print("name"),
    printDirectives(path, print),
  ];
}

export { printScalarType };
