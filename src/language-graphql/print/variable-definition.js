import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";

/**
@import {
  VariableDefinitionNode as VariableDefinition,
} from "graphql";
*/

function printVariableDefinition(path, options, print) {
  /** @type {{node: VariableDefinition}} */
  const { node } = path;

  return [
    printDescription(path, options, print),
    print("variable"),
    ": ",
    print("type"),
    node.defaultValue ? [" = ", print("defaultValue")] : "",
    printDirectives(path, print),
  ];
}

export { printVariableDefinition };
