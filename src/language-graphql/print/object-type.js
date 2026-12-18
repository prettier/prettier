import { group, indent, join, line } from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { printBody } from "./body.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";

/**
@import {
  ObjectTypeExtensionNode as ObjectTypeExtension,
  ObjectTypeDefinitionNode as ObjectTypeDefinition,
  InputObjectTypeExtensionNode as InputObjectTypeExtension,
  InputObjectTypeDefinitionNode as InputObjectTypeDefinition,
  InterfaceTypeExtensionNode as InterfaceTypeExtension,
  InterfaceTypeDefinitionNode as InterfaceTypeDefinition,
} from "graphql";
@import AstPath from "../../common/ast-path.js";

@typedef {
  | ObjectTypeExtension
  | ObjectTypeDefinition
  | InputObjectTypeExtension
  | InputObjectTypeDefinition
  | InterfaceTypeExtension
  | InterfaceTypeDefinition
} ObjectLike
*/

const createObjectTypePrinter =
  ({ keyword, hasInterfaces, bodyProperty = "fields" }) =>
  (path, options, print) => {
    /** @type {{node: ObjectLike}} */
    const { node } = path;
    const { kind } = node;
    const parts = [
      kind.endsWith("Extension")
        ? "extend "
        : printDescription(path, options, print),
      keyword,
      " ",
      print("name"),
    ];

    if (hasInterfaces && isNonEmptyArray(node.interfaces)) {
      parts.push(
        " implements ",
        indent([group([join([" &", line], path.map(print, "interfaces"))])]),
      );
    }

    parts.push(
      printDirectives(path, print),
      printBody(path, options, print, bodyProperty),
    );

    return parts;
  };

function printSchema(path, options, print) {
  return [
    path.node.kind === "SchemaExtension"
      ? "extend "
      : printDescription(path, options, print),
    "schema",
    printDirectives(path, print),
    printBody(path, options, print, "operationTypes"),
  ];
}

const printObjectType = createObjectTypePrinter({
  keyword: "type",
  hasInterfaces: true,
});
const printInputObjectType = createObjectTypePrinter({
  keyword: "input",
  hasInterfaces: false,
});
const printInterfaceType = createObjectTypePrinter({
  keyword: "interface",
  hasInterfaces: true,
});
const printEnumType = createObjectTypePrinter({
  keyword: "enum",
  hasInterfaces: false,
  bodyProperty: "values",
});

export {
  printEnumType,
  printInputObjectType,
  printInterfaceType,
  printObjectType,
  printSchema,
};
