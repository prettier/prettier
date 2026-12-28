import { hardline } from "../../document/index.js";
import { isSetextHeading } from "../utilities.js";
import { printChildren } from "./children.js";

/** @import AstPath from "../../common/ast-path.js" */

function printAtxHeading(path, options, print) {
  return [
    "#".repeat(path.node.depth) + " ",
    printChildren(path, options, print),
  ];
}

function printSetextHeading(path, options, print) {
  const { originalText } = options;
  const { node } = path;
  const end = node.position.end.offset;
  const lineStart = originalText.lastIndexOf("\n", end - 1) + 1;
  const lastLine = originalText.slice(lineStart, end);
  const start = Math.max(lastLine.indexOf("="), lastLine.indexOf("-"));
  const underline = lastLine.slice(start);
  return [printChildren(path, options, print), hardline, underline];
}

const shouldPrintSetextHeading = (node, options) =>
  options.parser !== "mdx" && isSetextHeading(node);

function printHeading(path, options, print) {
  if (shouldPrintSetextHeading(path.node, options)) {
    return printSetextHeading(path, options, print);
  }

  return printAtxHeading(path, options, print);
}

/**
 * Check if a word would be parsed as the closing sequence of an ATX heading,
 * e.g. the last `#` in `## Phone #`, which is not part of the heading text.
 *
 * https://spec.commonmark.org/0.31.2/#atx-headings
 *
 * @param {AstPath} path
 * @param {*} options
 * @returns {boolean}
 */
function isAtxHeadingClosingSequence(path, options) {
  const { node, previous, grandparent } = path;

  return (
    /^#+$/.test(node.value) &&
    grandparent?.type === "heading" &&
    !shouldPrintSetextHeading(grandparent, options) &&
    path.isLast &&
    path.callParent(() => path.isLast) &&
    (previous
      ? previous.type === "whitespace" && previous.value !== ""
      : path.callParent(() => path.isFirst))
  );
}

export { isAtxHeadingClosingSequence, printHeading };
