/** @import {Doc} from "../../document/index.js" */

import {
  dedent,
  dedentToRoot,
  fill,
  hardline,
  join,
  line,
  literalline,
  markAsRoot,
  trim,
} from "../../document/index.js";
import {
  getBlockValueLineContents,
  hasIndicatorComment,
  hasTrailingContentWhitespace,
  isLastDescendantNode,
} from "../utilities.js";
import { alignWithSpaces, markNextEmptyLinePrinted } from "./misc.js";

function printBlock(path, options, print) {
  const { node } = path;
  const parentIndent = path.ancestors.filter(
    (node) => node.type === "sequence" || node.type === "mapping",
  ).length;
  const isLastDescendant = isLastDescendantNode(path);
  /** @type {Doc[]} */
  const parts = [node.type === "blockFolded" ? ">" : "|"];
  if (node.indent !== null) {
    parts.push(node.indent.toString());
  }

  if (node.chomping !== "clip") {
    parts.push(node.chomping === "keep" ? "+" : "-");
  }

  if (hasIndicatorComment(node)) {
    // Empty lines after the comment are part of the block's content
    markNextEmptyLinePrinted(path, node.indicatorComment);
    parts.push(" ", print("indicatorComment"));
  }

  const lineContents = getBlockValueLineContents(node, {
    parentIndent,
    isLastDescendant,
    options,
  });
  /** @type {Doc[]} */
  const contentsParts = [];
  for (const [index, lineWords] of lineContents.entries()) {
    if (index === 0) {
      contentsParts.push(hardline);
    }
    contentsParts.push(fill(join(line, lineWords)));
    if (index !== lineContents.length - 1) {
      contentsParts.push(
        lineWords.length === 0 ? hardline : markAsRoot(literalline),
      );
    } else if (
      isLastDescendant &&
      (node.chomping === "keep" || hasTrailingContentWhitespace(node))
    ) {
      contentsParts.push(
        dedentToRoot(lineWords.length === 0 ? hardline : literalline),
      );
    } else if (lineWords.length === 0 && hasTrailingContentWhitespace(node)) {
      // The `literalline` printed after the block doesn't trim the indentation
      contentsParts.push(trim);
    }
  }
  if (node.indent === null) {
    parts.push(dedent(alignWithSpaces(options.tabWidth, contentsParts)));
  } else {
    parts.push(
      dedentToRoot(
        alignWithSpaces(node.indent - 1 + parentIndent, contentsParts),
      ),
    );
  }

  return parts;
}

export default printBlock;
