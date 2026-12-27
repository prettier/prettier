import {
  addDanglingComment,
  addLeadingComment,
  addTrailingComment,
} from "../../../main/comments/utilities.js";
import { getOrInsertComputed } from "../../../utilities/get-or-insert.js";
import hasNewlineInRange from "../../../utilities/has-newline-in-range.js";
import { skip } from "../../../utilities/skip.js";
import { locEnd, locStart } from "../../location/index.js";
import { isLineComment } from "../../utilities/comment-types.js";
import { isPrettierIgnoreComment } from "../../utilities/is-prettier-ignore-comment.js";
import { isTypeAnnotation } from "../../utilities/node-types.js";
import { stripComments } from "../../utilities/strip-comments.js";

/**
@import {CommentContext} from "../handle-comments.js"
*/

const arrayHolePositions = new WeakMap();
// Parentheses around a neighboring element may not be part of its range.
const skipOpeningParens = skip(/[\s(]/);
const skipClosingParens = skip(/[\s)]/);

// Holes are null in ESTree. Map the delimiters on either side of a hole
// to the index of the slot that follows, skipping over real expressions.
function getArrayHolePositions(node, options) {
  const { elements } = node;
  let index = elements.indexOf(null);
  if (index === -1) {
    return;
  }

  const positions = new Map();
  const text = stripComments(options);
  // A decorated parameter starts at the decorator, not the opening bracket.
  const lastDecorator = node.decorators?.at(-1);
  let delimiter = lastDecorator
    ? text.indexOf("[", locEnd(lastDecorator))
    : locStart(node);
  while (index !== -1) {
    const previous = elements[index - 1];
    if (previous) {
      delimiter = text.indexOf(",", locEnd(previous));
    }
    positions.set(delimiter, index);
    delimiter = text.indexOf(",", delimiter + 1);
    positions.set(delimiter, index + 1);
    index = elements.indexOf(null, index + 1);
  }
  return positions;
}

/**
@param {CommentContext} param0
*/
function handleArrayHoleComments({
  enclosingNode: node,
  comment,
  followingNode,
  options,
  placement,
  text,
}) {
  if (node?.type !== "ArrayExpression" && node?.type !== "ArrayPattern") {
    return false;
  }

  const positions = getOrInsertComputed(arrayHolePositions, node, () =>
    getArrayHolePositions(node, options),
  );
  if (!positions) {
    return false;
  }

  const source = stripComments(options);
  const delimiter = skipOpeningParens(source, locStart(comment) - 1, {
    backwards: true,
  });
  if (delimiter === false) {
    return false;
  }

  const ignore = isPrettierIgnoreComment(comment);
  let index = positions.get(delimiter);
  if (index === undefined) {
    // In [a /* A */, /* B */, b], an own-line A would otherwise become
    // a leading comment of b, reversing the order of A and B.
    if (placement !== "ownLine" && !(ignore && isLineComment(comment))) {
      return false;
    }
    const next = positions.get(skipClosingParens(source, locEnd(comment)));
    if (next === undefined || !node.elements[next - 1]) {
      return false;
    }
    index = next - 1;
  } else if (node.elements[index]) {
    // The comment is past the hole and belongs to the next real element.
    return addLeadingComment(node.elements[index], comment);
  }

  // A trailing line comment prints after the comma. Keep it on the
  // preceding element when formatting that output a second time.
  const previous = node.elements[index - 1];
  if (
    placement === "endOfLine" &&
    isLineComment(comment) &&
    !ignore &&
    previous &&
    !hasNewlineInRange(text, locEnd(previous), delimiter) &&
    !text.slice(delimiter + 1, locStart(comment)).trim()
  ) {
    return addTrailingComment(previous, comment);
  }

  if (ignore) {
    // Ignore the next real node, not the array we attach the comment to.
    if (followingNode && !isTypeAnnotation(followingNode)) {
      followingNode.prettierIgnore = true;
    }
    comment.unignore = true;
  }
  return addDanglingComment(
    node,
    comment,
    index === node.elements.length ? undefined : `before-comma-${index}`,
  );
}

export { handleArrayHoleComments };
