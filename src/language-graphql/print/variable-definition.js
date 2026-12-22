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
    print("variable"),
    ": ",
    print("type"),
    node.defaultValue ? [" = ", print("defaultValue")] : "",
    printDirectives(path, print),
  ];
}

export { printVariableDefinition };
