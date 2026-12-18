import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";
import { printSelectionSetField } from "./selection-set.js";
import { printVariableDefinitions } from "./variable-definitions.js";

/**
@import {
  FragmentDefinitionNode as FragmentDefinition,
} from "graphql";
*/

function printFragmentDefinition(path, options, print) {
  return [
    printDescription(path, options, print),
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
