import * as Kind from "graphql/language/kinds_";
import { group, hardline, join } from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { printArguments } from "./arguments.js";
import { printDescription } from "./description.js";
import {
  printDirectiveDefinition,
  printDirectiveExtension,
  printDirectives,
} from "./directives.js";
import { printFragmentDefinition } from "./fragment-definition.js";
import { printListValue } from "./list-value.js";
import {
  printEnumType,
  printInputObjectType,
  printInterfaceType,
  printObjectType,
  printSchema,
} from "./object-type.js";
import { printObjectValue } from "./object-value.js";
import { printOperationDefinition } from "./operation-definition.js";
import { printScalarType } from "./scalar-type.js";
import { printSelectionSet, printSelectionSetField } from "./selection-set.js";
import { printSequence } from "./sequence.js";
import { printStringValue } from "./string-value.js";
import { printUnionType } from "./union-type.js";
import { printVariableDefinition } from "./variable-definition.js";

/**
@import {
  ASTNode,
} from "graphql";
*/

function print(path, options, print) {
  return [
    printDescription(path, options, print),
    printWithoutDescription(path, options, print),
  ];
}

function printWithoutDescription(path, options, print) {
  /** @type {{node: ASTNode}} */
  const { node } = path;

  switch (node.kind) {
    case Kind.DOCUMENT:
      if (node.definitions.length === 0) {
        return [printDanglingComments(path, options), hardline];
      }
      return [
        ...join(hardline, printSequence(path, options, print, "definitions")),
        hardline,
      ];

    case Kind.OPERATION_DEFINITION:
      return printOperationDefinition(path, options, print);

    case Kind.OPERATION_TYPE_DEFINITION:
      return [node.operation, ": ", print("type")];

    case Kind.FRAGMENT_DEFINITION:
      return printFragmentDefinition(path, options, print);

    case Kind.SELECTION_SET:
      return printSelectionSet(path, options, print);

    case Kind.FIELD:
      return group([
        node.alias ? [print("alias"), ": "] : "",
        print("name"),
        printArguments(path, options, print),
        printDirectives(path, print),
        printSelectionSetField(path, options, print),
      ]);

    case Kind.STRING:
      return printStringValue(path, options /* , print */);

    case Kind.NAME:
    case Kind.INT:
    case Kind.FLOAT:
    case Kind.ENUM:
      return node.value;

    case Kind.BOOLEAN:
      return node.value ? "true" : "false";

    case Kind.NULL:
      return "null";

    case Kind.VARIABLE:
      return ["$", print("name")];

    case Kind.LIST:
      return printListValue(path, options, print);

    case Kind.OBJECT:
      return printObjectValue(path, options, print);

    case Kind.OBJECT_FIELD:
    case Kind.ARGUMENT:
    case Kind.FRAGMENT_ARGUMENT:
      return [print("name"), ": ", print("value")];

    case Kind.DIRECTIVE:
      return ["@", print("name"), printArguments(path, options, print)];

    case Kind.NAMED_TYPE:
      return print("name");

    case Kind.VARIABLE_DEFINITION:
      return printVariableDefinition(path, options, print);

    case Kind.OBJECT_TYPE_DEFINITION:
    case Kind.OBJECT_TYPE_EXTENSION:
      return printObjectType(path, options, print);

    case Kind.INPUT_OBJECT_TYPE_DEFINITION:
    case Kind.INPUT_OBJECT_TYPE_EXTENSION:
      return printInputObjectType(path, options, print);

    case Kind.INTERFACE_TYPE_DEFINITION:
    case Kind.INTERFACE_TYPE_EXTENSION:
      return printInterfaceType(path, options, print);

    case Kind.ENUM_TYPE_DEFINITION:
    case Kind.ENUM_TYPE_EXTENSION:
      return printEnumType(path, options, print);

    case Kind.SCHEMA_DEFINITION:
    case Kind.SCHEMA_EXTENSION:
      return printSchema(path, options, print);

    case Kind.FIELD_DEFINITION:
      return [
        print("name"),
        printArguments(path, options, print),
        ": ",
        print("type"),
        printDirectives(path, print),
      ];

    case Kind.DIRECTIVE_DEFINITION:
      return printDirectiveDefinition(path, options, print);

    case Kind.DIRECTIVE_EXTENSION:
      return printDirectiveExtension(path, options, print);

    case Kind.ENUM_VALUE_DEFINITION:
      return [print("name"), printDirectives(path, print)];

    case Kind.INPUT_VALUE_DEFINITION:
      return [
        print("name"),
        ": ",
        print("type"),
        node.defaultValue ? [" = ", print("defaultValue")] : "",
        printDirectives(path, print),
      ];

    case Kind.FRAGMENT_SPREAD:
      return [
        "...",
        print("name"),
        printArguments(path, options, print),
        printDirectives(path, print),
      ];

    case Kind.INLINE_FRAGMENT:
      return [
        "...",
        node.typeCondition ? [" on ", print("typeCondition")] : "",
        printDirectives(path, print),
        printSelectionSetField(path, options, print),
      ];

    case Kind.UNION_TYPE_DEFINITION:
    case Kind.UNION_TYPE_EXTENSION:
      return printUnionType(path, options, print);

    case Kind.SCALAR_TYPE_DEFINITION:
    case Kind.SCALAR_TYPE_EXTENSION:
      return printScalarType(path, options, print);

    case Kind.NON_NULL_TYPE:
      return [print("type"), "!"];

    case Kind.LIST_TYPE:
      return ["[", print("type"), "]"];

    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "Graphql", "kind");
  }
}

export { print };
