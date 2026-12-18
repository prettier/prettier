// @ts-expect-error -- Safe
import { Kind } from "graphql/language/kinds";

const kindsWithExtendToken = new Set(
  /** @type {const} */ ([
    Kind.SCALAR_TYPE_EXTENSION,
    Kind.UNION_TYPE_EXTENSION,
    Kind.OBJECT_TYPE_EXTENSION,
    Kind.INPUT_OBJECT_TYPE_EXTENSION,
    Kind.INTERFACE_TYPE_EXTENSION,
    Kind.ENUM_TYPE_EXTENSION,
    Kind.SCHEMA_EXTENSION,
  ]),
);

function printExtendToken(path) {
  return kindsWithExtendToken.has(path.node.kind) ? "extend " : "";
}

export { printExtendToken };
