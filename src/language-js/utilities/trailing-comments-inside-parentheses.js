import { locEnd, locStart } from "../location/index.js";
import needsParentheses from "../parentheses/needs-parentheses.js";
import { CommentCheckFlags, getComments } from "./comments.js";
import isIgnored from "./is-ignored.js";
import { isBinaryish } from "./node-types.js";
import { stripComments } from "./strip-comments.js";

function isTrailingCommentInsideParentheses(node, comment, options) {
  const nodeEnd = locEnd(node);
  const commentStart = locStart(comment);
  if (commentStart < nodeEnd) {
    return false;
  }

  const text = stripComments(options);
  return (
    text.slice(nodeEnd, commentStart).trim() === "" &&
    text.slice(locEnd(comment)).trimStart().startsWith(")")
  );
}

function getTrailingCommentsInsideParentheses(path, options) {
  const { node } = path;
  if (!isBinaryish(node)) {
    return [];
  }

  const trailingComments = getComments(node, CommentCheckFlags.Trailing);
  if (
    trailingComments.length === 0 ||
    isIgnored(path) ||
    !needsParentheses(path, options)
  ) {
    return [];
  }

  return trailingComments.filter((comment) =>
    isTrailingCommentInsideParentheses(node, comment, options),
  );
}

export { getTrailingCommentsInsideParentheses };
