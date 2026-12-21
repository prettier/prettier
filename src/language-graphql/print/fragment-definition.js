import { printVariableDefinitions } from "./arguments.js";
import { printDirectives } from "./directives.js";
import { printSelectionSetField } from "./selection-set.js";

/**
@import {
  FragmentDefinitionNode as FragmentDefinition,
} from "graphql";
*/

function printFragmentDefinition(path, options, print) {
  return [
    "fragment ",
    print("name"),
    printVariableDefinitions(path, options, print),
    " on ",
    print("typeCondition"),
    printDirectives(path, print),
    printSelectionSetField(path, options, print),
  ];
}

export { printFragmentDefinition };
