import { hasExplicitOperation } from "../utilities/has-explicit-operation.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";
import { printVariableDefinitions } from "./variable-definitions.js";

/**
@import {
  OperationDefinitionNode as OperationDefinition,
} from "graphql";
*/

function printOperationDefinition(path, options, print) {
  /** @type {{node: OperationDefinition}} */
  const { node } = path;
  const hasOperation = hasExplicitOperation(node, options);
  const hasName = Boolean(node.name);

  return [
    printDescription(path, options, print),
    hasOperation ? node.operation : "",
    hasOperation && hasName ? [" ", print("name")] : "",
    hasOperation && !hasName && node.variableDefinitions ? " " : "",
    printVariableDefinitions(path, options, print),
    printDirectives(path, print),
    !hasOperation && !hasName ? "" : " ",
    print("selectionSet"),
  ];
}

export { printOperationDefinition };
