import { hardline, line } from "../../document/index.js";
import { isFrontMatter } from "../../main/front-matter/index.js";
import hasNewline from "../../utilities/has-newline.js";
import isNextLineEmpty from "../../utilities/is-next-line-empty.js";
import { locEnd, locStart } from "../loc.js";

function printSequence(path, options, print) {
  const parts = [];
  path.each(() => {
    const { node, previous } = path;
    if (
      previous?.type === "css-comment" &&
      previous.text.trim() === "prettier-ignore"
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
        !(node.type === "css-comment" && (node.inline || node.raws.inline)) &&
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
        !isFrontMatter(node) &&
        (isNextLineEmpty(options.originalText, locEnd(node)) ||
          (typeof node.raws?.semicolonEndOffset === "number" &&
            hasNewline(options.originalText, locStart(next), {
              backwards: true,
            }) &&
            isNextLineEmpty(
              options.originalText,
              node.raws.semicolonEndOffset,
            )))
      ) {
        parts.push(hardline);
      }
    }
  }, "nodes");

  return parts;
}

export default printSequence;
