import { getOrInsertComputed } from "../../utilities/get-or-insert.js";
import hasNewline from "../../utilities/has-newline.js";
import hasNewlineInRange from "../../utilities/has-newline-in-range.js";
import { locEnd, locStart } from "../location/index.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { CommentCheckFlags, hasComment } from "./comments.js";
import { getLeftSide, hasNakedLeftSide } from "./left-side.js";
import { isJsxElement, isMemberExpression } from "./node-types.js";

function hasMemberDanglingOwnLineComment(text, node) {
  return (
    isMemberExpression(node) &&
    hasComment(node, CommentCheckFlags.Dangling, (comment) =>
      hasNewline(text, locEnd(comment)),
    )
  );
}

// This recurses the return argument, looking for the first token
// (the leftmost leaf node) and, if it (or its parents) has any
// leadingComments, returns true (so it can be wrapped in parens).
function returnArgumentHasLeadingCommentWithoutCache(node, options) {
  if (
    hasLeadingOwnLineComment(options.originalText, node) ||
    hasMemberDanglingOwnLineComment(options.originalText, node) ||
    (hasComment(node, CommentCheckFlags.Leading, (comment) =>
      hasNewlineInRange(
        options.originalText,
        locStart(comment),
        locEnd(comment),
      ),
    ) &&
      !isJsxElement(node))
  ) {
    return true;
  }

  if (hasNakedLeftSide(node)) {
    let leftMost = node;
    let newLeftMost;
    while ((newLeftMost = getLeftSide(leftMost))) {
      leftMost = newLeftMost;

      if (
        hasLeadingOwnLineComment(options.originalText, leftMost) ||
        hasMemberDanglingOwnLineComment(options.originalText, leftMost)
      ) {
        return true;
      }
    }
  }

  return false;
}

const cache = new WeakMap();
function returnArgumentHasLeadingComment(node, options) {
  return getOrInsertComputed(cache, node, (node) =>
    returnArgumentHasLeadingCommentWithoutCache(node, options),
  );
}

export { returnArgumentHasLeadingComment };
