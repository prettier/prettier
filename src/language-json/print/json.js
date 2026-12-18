import {
  hardline,
  hardlineWithoutBreakParent,
  indent,
} from "../../document/index.js";
import printString from "../../utilities/print-string.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { getRaw } from "../utilities.js";

// Only skip core's per-node cache for standalone JSON trees that don't
// need cursor markers or plugin callbacks for their descendants.
function canPrintDirectly({ parser, cursorOffset, parentParser, printer }) {
  return (
    parser === "json-stringify" &&
    cursorOffset < 0 &&
    !parentParser &&
    printer.print === printJson &&
    !printer.embed &&
    !printer.hasPrettierIgnore &&
    !printer.printComment &&
    !printer.preprocess
  );
}

function printJson(path, options, print) {
  const { node } = path;
  switch (node.type) {
    case "JsonRoot":
      return [
        canPrintDirectly(options)
          ? printDirect(node.node, options)
          : print("node"),
        hardline,
      ];
    case "ArrayExpression":
    case "ObjectExpression": {
      const isArray = node.type === "ArrayExpression";
      const items = [];
      path.each(
        () => {
          if (items.length > 0) {
            items.push(",");
          }
          items.push(hardline, path.node === null ? "null" : print());
        },
        isArray ? "elements" : "properties",
      );
      return printCollection(isArray, items, hardline);
    }
    case "ObjectProperty":
      return [print("key"), ": ", print("value")];
    case "UnaryExpression":
      return [node.operator === "+" ? "" : node.operator, print("argument")];
    case "TemplateLiteral":
      return print(["quasis", 0]);
    default:
      return printLiteral(node, options, isObjectKey(path));
  }
}

function printCollection(isArray, contents, line) {
  if (contents.length === 0) {
    return isArray ? "[]" : "{}";
  }
  return [isArray ? "[" : "{", indent(contents), line, isArray ? "]" : "}"];
}

function printDirect(node, options, isKey = false) {
  switch (node.type) {
    case "ArrayExpression":
    case "ObjectExpression": {
      const isArray = node.type === "ArrayExpression";
      const children = isArray ? node.elements : node.properties;
      // A standalone JSON document has no enclosing group to break.
      const contents = [];
      for (const child of children) {
        if (contents.length > 0) {
          contents.push(",");
        }
        contents.push(
          hardlineWithoutBreakParent,
          child === null ? "null" : printDirect(child, options),
        );
      }
      return printCollection(isArray, contents, hardlineWithoutBreakParent);
    }
    case "ObjectProperty":
      return [
        printDirect(node.key, options, true),
        ": ",
        printDirect(node.value, options),
      ];
    case "UnaryExpression":
      return [
        node.operator === "+" ? "" : node.operator,
        printDirect(node.argument, options),
      ];
    case "TemplateLiteral":
      return printDirect(node.quasis[0], options);
    default:
      return printLiteral(node, options, isKey);
  }
}

function printLiteral(node, options, isKey) {
  switch (node.type) {
    case "NullLiteral":
      return "null";
    case "BooleanLiteral":
      return node.value ? "true" : "false";
    case "StringLiteral":
      return printString(getRaw(node), options);
    case "NumericLiteral": {
      // Intentionally to not use `printNumber`
      // We may start stop support number normalization like the string print
      const raw = getRaw(node);
      if (isKey && String(Number(raw)) === raw) {
        return `"${raw}"`;
      }

      return raw;
    }
    case "Identifier":
      return isKey ? JSON.stringify(node.name) : node.name;
    case "TemplateElement":
      return JSON.stringify(node.value.cooked);
    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "JSON");
  }
}

function isObjectKey(path) {
  return path.key === "key" && path.parent.type === "ObjectProperty";
}

export { printJson };
