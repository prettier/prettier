import { hardline, line } from "../../document/index.js";
import { isFrontMatter } from "../../main/front-matter/index.js";
import hasNewline from "../../utilities/has-newline.js";
import isNextLineEmpty from "../../utilities/is-next-line-empty.js";
import { locEnd, locStart } from "../loc.js";

function getIgnoreRanges(nodes) {
  const ranges = [];
  let start = null;

  for (const [index, node] of nodes.entries()) {
    if (node.type !== "css-comment") {
      continue;
    }

    const text = node.text.trim();
    if (text === "prettier-ignore-start") {
      if (start === null) {
        start = index;
      }
    } else if (text === "prettier-ignore-end" && start !== null) {
      ranges.push([start, index]);
      start = null;
    }
  }

  return ranges;
}

function printSequence(path, options, print) {
  const ignoreRanges = getIgnoreRanges(path.node.nodes);
  const parts = [];
  path.each(() => {
    const { node, previous, index } = path;
    const isInIgnoreRange =
      node.type !== "css-comment" &&
      ignoreRanges.some(([start, end]) => index > start && index < end);
    if (
      isInIgnoreRange ||
      (previous?.type === "css-comment" &&
        previous.text.trim() === "prettier-ignore")
    ) {
      parts.push(options.originalText.slice(locStart(node), locEnd(node)));
    } else {
      parts.push(print());
    }

    if (path.isLast) {
      return;
    }

    const { next } = path;
    if (
      (next.type === "css-comment" &&
        !hasNewline(options.originalText, locStart(next), {
          backwards: true,
        }) &&
        !isFrontMatter(node)) ||
      (next.type === "css-atrule" &&
        next.name === "else" &&
        node.type !== "css-comment")
    ) {
      parts.push(" ");
    } else {
      parts.push(options.__isHTMLStyleAttribute ? line : hardline);
      if (
        isNextLineEmpty(options.originalText, locEnd(node)) &&
        !isFrontMatter(node)
      ) {
        parts.push(hardline);
      }
    }
  }, "nodes");

  return parts;
}

export default printSequence;
