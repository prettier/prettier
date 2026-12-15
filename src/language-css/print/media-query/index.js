import { join } from "../../../document/index.js";
import { getOrInsertComputed } from "../../../utilities/get-or-insert.js";
import UnexpectedNodeError from "../../../utilities/unexpected-node-error.js";
import { maybeToLowerCase } from "../../utilities/index.js";
import { adjustNumbers, adjustStrings } from "../misc.js";
import { printFeatureExpression } from "./feature-expression.js";
import { printMediaList } from "./query-list.js";

const valueCache = new WeakMap();
function getCssModuleValues(root) {
  const values = new Set();
  for (const { type, name, params } of root.nodes) {
    if (
      type !== "css-atrule" ||
      name.toLowerCase() !== "value" ||
      typeof params !== "string"
    ) {
      continue;
    }

    const [bindings, source] = params.split(/\sfrom\s/, 2);
    if (!source || bindings.includes(":")) {
      values.add(params.split(/[\s:]/, 1)[0]);
      continue;
    }

    // @value (small as bpSmall, bpLarge) from "./breakpoints.css";
    for (const binding of bindings.replaceAll(/[()]/g, "").split(",")) {
      const [imported, local = imported] = binding.split(/\sas\s/, 2);
      values.add(local.trim());
    }
  }
  return values;
}

function printMediaQueryNode(path, options, print) {
  const { node } = path;

  switch (node.type) {
    case "media-query-list":
      return printMediaList(path, options, print);

    case "media-query":
      return [join(" ", path.map(print, "nodes")), path.isLast ? "" : ","];

    case "media-type":
      return adjustNumbers(adjustStrings(node.value, options));

    case "media-feature-expression":
      return printFeatureExpression(path, options, print);

    case "media-feature": {
      const value = adjustStrings(node.value.replaceAll(/ +/g, " "), options);
      const lowercased = maybeToLowerCase(value);
      if (value === lowercased) {
        return value;
      }
      const values = getOrInsertComputed(
        valueCache,
        path.root,
        getCssModuleValues,
      );
      return values.has(value) ? value : lowercased;
    }

    case "media-colon":
      return [node.value, " "];

    case "media-value":
      return adjustNumbers(adjustStrings(node.value, options));

    case "media-keyword":
      return adjustStrings(node.value, options);

    case "media-url":
      return adjustStrings(
        node.value.replaceAll(/^url\(\s+/gi, "url(").replaceAll(/\s+\)$/g, ")"),
        options,
      );

    case "media-unknown":
      return node.value;

    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "Media query");
  }
}

export { printMediaQueryNode };
