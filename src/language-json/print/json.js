import {
  hardline,
  hardlineWithoutBreakParent,
  indent,
} from "../../document/index.js";
import printString from "../../utilities/print-string.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { getRaw } from "../utilities.js";

function printJson(path, options, print) {
  const { node } = path;
  if (node.type === "JsonRoot") {
    // The json-stringify parser rejects comments and produces a tree with no
    // shared nodes. Skip the per-node print cache, but let core handle cursor
    // markers and embedded documents.
    const direct =
      options.parser === "json-stringify" &&
      options.cursorOffset < 0 &&
      !options.parentParser;
    return [direct ? printNode(node.node, options) : print("node"), hardline];
  }

  return printNode(node, options, path.key === "key", print);
}

function printNode(node, options, isKey, print) {
  switch (node.type) {
    case "ArrayExpression":
    case "ObjectExpression": {
      const isArray = node.type === "ArrayExpression";
      const key = isArray ? "elements" : "properties";
      const children = node[key];
      if (children.length === 0) {
        return isArray ? "[]" : "{}";
      }

      // A standalone JSON document has no enclosing group to break.
      const line = print ? hardline : hardlineWithoutBreakParent;
      const contents = [];
      for (let index = 0; index < children.length; index++) {
        if (index > 0) {
          contents.push(",");
        }
        contents.push(line);
        const child = children[index];
        if (child === null) {
          contents.push("null");
        } else if (print) {
          contents.push(print([key, index]));
        } else {
          contents.push(printNode(child, options));
        }
      }

      return [isArray ? "[" : "{", indent(contents), line, isArray ? "]" : "}"];
    }
    case "ObjectProperty":
      return print
        ? [print("key"), ": ", print("value")]
        : [
            printNode(node.key, options, true),
            ": ",
            printNode(node.value, options),
          ];
    case "UnaryExpression":
      return [
        node.operator === "+" ? "" : node.operator,
        print ? print("argument") : printNode(node.argument, options),
      ];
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
    case "TemplateLiteral":
      // There is only one `TemplateElement`
      return print ? print(["quasis", 0]) : printNode(node.quasis[0], options);
    case "TemplateElement":
      return JSON.stringify(node.value.cooked);
    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "JSON");
  }
}

export { printJson };
