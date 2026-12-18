import { group, hardline, indent, join, line } from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";
import { printSequence } from "./sequence.js";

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

function printObjectLike(path, options, print) {
  /** @type {{node: ObjectLike}} */
  const { node } = path;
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

  if (!kind.startsWith("InputObjectType") && isNonEmptyArray(node.interfaces)) {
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

export { printObjectLike };
