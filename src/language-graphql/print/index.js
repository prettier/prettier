import { group, hardline, indent, join, line } from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { printArguments } from "./arguments.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";
import { printFragmentDefinition } from "./fragment-definition.js";
import { printListValue } from "./list-value.js";
import { printObjectValue } from "./object-value.js";
import { printOperationDefinition } from "./operation-definition.js";
import { printScalarType } from "./scalar-type.js";
import { printSelectionSet, printSelectionSetField } from "./selection-set.js";
import { printSequence } from "./sequence.js";
import { printStringValue } from "./string-value.js";
import { printUnionType } from "./union-type.js";
import { printVariableDefinition } from "./variable-definition.js";

function print(path, options, print) {
  const { node } = path;

  switch (node.kind) {
    case "Document":
      return [
        ...join(hardline, printSequence(path, options, print, "definitions")),
        hardline,
      ];

    case "OperationDefinition":
      return printOperationDefinition(path, options, print);

    case "FragmentDefinition":
      return printFragmentDefinition(path, options, print);

    case "SelectionSet":
      return printSelectionSet(path, options, print);

    case "Field":
      return group([
        node.alias ? [print("alias"), ": "] : "",
        print("name"),
        printArguments(path, options, print),
        printDirectives(path, print),
        printSelectionSetField(path, options, print),
      ]);

    case "StringValue":
      return printStringValue(path, options /* , print */);

    case "Name":
    case "IntValue":
    case "FloatValue":
    case "EnumValue":
      return node.value;

    case "BooleanValue":
      return node.value ? "true" : "false";

    case "NullValue":
      return "null";

    case "Variable":
      return ["$", print("name")];

    case "ListValue":
      return printListValue(path, options, print);

    case "ObjectValue":
      return printObjectValue(path, options, print);

    case "ObjectField":
    case "Argument":
    case "FragmentArgument":
      return [print("name"), ": ", print("value")];

    case "Directive":
      return ["@", print("name"), printArguments(path, options, print)];

    case "NamedType":
      return print("name");

    case "VariableDefinition":
      return printVariableDefinition(path, options, print);

    case "ObjectTypeExtension":
    case "ObjectTypeDefinition":
    case "InputObjectTypeExtension":
    case "InputObjectTypeDefinition":
    case "InterfaceTypeExtension":
    case "InterfaceTypeDefinition": {
      const { kind } = node;
      const parts = [];

      if (kind.endsWith("TypeDefinition")) {
        parts.push(printDescription(path, options, print));
      } else {
        parts.push("extend ");
      }

      if (kind.startsWith("ObjectType")) {
        parts.push("type");
      } else if (kind.startsWith("InputObjectType")) {
        parts.push("input");
      } else {
        parts.push("interface");
      }
      parts.push(" ", print("name"));

      if (
        !kind.startsWith("InputObjectType") &&
        isNonEmptyArray(node.interfaces)
      ) {
        parts.push(
          " implements ",
          indent([group([join([" &", line], path.map(print, "interfaces"))])]),
        );
      }

      parts.push(printDirectives(path, print));

      if (isNonEmptyArray(node.fields)) {
        parts.push([
          " {",
          indent([
            hardline,
            join(hardline, printSequence(path, options, print, "fields")),
          ]),
          hardline,
          "}",
        ]);
      }

      return parts;
    }

    case "FieldDefinition":
      return [
        printDescription(path, options, print),
        print("name"),
        printArguments(path, options, print),
        ": ",
        print("type"),
        printDirectives(path, print),
      ];

    case "DirectiveDefinition":
      return [
        printDescription(path, options, print),
        "directive ",
        "@",
        print("name"),
        printArguments(path, options, print),
        printDirectives(path, print),
        node.repeatable ? " repeatable" : "",
        " on ",
        ...join(" | ", path.map(print, "locations")),
      ];

    case "DirectiveExtension":
      return [
        "extend directive @",
        print("name"),
        printDirectives(path, print),
      ];

    case "EnumTypeExtension":
    case "EnumTypeDefinition":
      return [
        printDescription(path, options, print),
        node.kind === "EnumTypeExtension" ? "extend " : "",
        "enum ",
        print("name"),
        printDirectives(path, print),
        isNonEmptyArray(node.values)
          ? [
              " {",
              indent([
                hardline,
                join(hardline, printSequence(path, options, print, "values")),
              ]),
              hardline,
              "}",
            ]
          : "",
      ];

    case "EnumValueDefinition":
      return [
        printDescription(path, options, print),
        print("name"),
        printDirectives(path, print),
      ];

    case "InputValueDefinition":
      return [
        printDescription(path, options, print),
        print("name"),
        ": ",
        print("type"),
        node.defaultValue ? [" = ", print("defaultValue")] : "",
        printDirectives(path, print),
      ];

    case "SchemaExtension":
      return [
        "extend schema",
        printDirectives(path, print),
        ...(isNonEmptyArray(node.operationTypes)
          ? [
              " {",
              indent([
                hardline,
                join(
                  hardline,
                  printSequence(path, options, print, "operationTypes"),
                ),
              ]),
              hardline,
              "}",
            ]
          : []),
      ];

    case "SchemaDefinition":
      return [
        printDescription(path, options, print),
        "schema",
        printDirectives(path, print),
        " {",
        isNonEmptyArray(node.operationTypes)
          ? indent([
              hardline,
              join(
                hardline,
                printSequence(path, options, print, "operationTypes"),
              ),
            ])
          : "",
        hardline,
        "}",
      ];

    case "OperationTypeDefinition":
      return [node.operation, ": ", print("type")];

    case "FragmentSpread":
      return [
        "...",
        print("name"),
        printArguments(path, options, print),
        printDirectives(path, print),
      ];

    case "InlineFragment":
      return [
        "...",
        node.typeCondition ? [" on ", print("typeCondition")] : "",
        printDirectives(path, print),
        printSelectionSetField(path, options, print),
      ];

    case "UnionTypeExtension":
    case "UnionTypeDefinition":
      return printUnionType(path, options, print);

    case "ScalarTypeExtension":
    case "ScalarTypeDefinition":
      return printScalarType(path, options, print);

    case "NonNullType":
      return [print("type"), "!"];

    case "ListType":
      return ["[", print("type"), "]"];

    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "Graphql", "kind");
  }
}

export { print };
