import { group, indent, join, line } from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { printBody } from "./body.js";
import { printDescription } from "./description.js";
import { printDirectives } from "./directives.js";

/**
@import AstPath from "../../common/ast-path.js";
*/

const createObjectTypePrinter =
  ({ keyword, bodyProperty = "fields" }) =>
  (path, options, print) => {
    /** @type {{node: ObjectLike}} */
    const { node } = path;
    const { kind } = node;
    const parts = [
      kind.endsWith("Extension")
        ? "extend "
        : printDescription(path, options, print),
      keyword,
    ];

    if (node.name) {
      parts.push(" ", print("name"));
    }

    if (isNonEmptyArray(node.interfaces)) {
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

const printObjectType = /* #__PURE__ */ createObjectTypePrinter({
  keyword: "type",
});
const printInputObjectType = /* #__PURE__ */ createObjectTypePrinter({
  keyword: "input",
});
const printInterfaceType = /* #__PURE__ */ createObjectTypePrinter({
  keyword: "interface",
});
const printEnumType = /* #__PURE__ */ createObjectTypePrinter({
  keyword: "enum",
  bodyProperty: "values",
});
const printSchema = /* #__PURE__ */ createObjectTypePrinter({
  keyword: "schema",
  bodyProperty: "operationTypes",
});

export {
  printEnumType,
  printInputObjectType,
  printInterfaceType,
  printObjectType,
  printSchema,
};
