import { getOrInsertComputed } from "../../utilities/get-or-insert.js";
import hasNewlineInRange from "../../utilities/has-newline-in-range.js";
import { locEnd, locStart } from "../location/index.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { CommentCheckFlags, hasComment } from "./comments.js";
import { getLeftSide, hasNakedLeftSide } from "./left-side.js";
import { isJsxElement } from "./node-types.js";

function hasLeadingCommentWithNewline(node, options) {
  return (
    hasLeadingOwnLineComment(options.originalText, node) ||
    (!isJsxElement(node) &&
      hasComment(node, CommentCheckFlags.Leading, (comment) =>
        hasNewlineInRange(
          options.originalText,
          locStart(comment),
          locEnd(comment),
        ),
      ))
  );
}

// This recurses the return argument, looking for the first token
// (the leftmost leaf node) and, if it (or its parents) has any
// leadingComments, returns true (so it can be wrapped in parens).
function returnArgumentHasLeadingCommentWithoutCache(node, options) {
  if (hasLeadingCommentWithNewline(node, options)) {
    return true;
  }

  let leftMost = node;
  while (hasNakedLeftSide(leftMost)) {
    leftMost = getLeftSide(leftMost);

    if (hasLeadingCommentWithNewline(leftMost, options)) {
      return true;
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
