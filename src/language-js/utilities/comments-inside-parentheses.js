import { commentsPropertyInOptions } from "../../constants.js";
import hasNewline from "../../utilities/has-newline.js";
import hasNewlineInRange from "../../utilities/has-newline-in-range.js";
import { locEnd, locStart } from "../location/index.js";
import { isLineComment } from "./comment-types.js";
import { CommentCheckFlags, hasComment } from "./comments.js";
import isIgnored from "./is-ignored.js";
import { isIifeCalleeOrTaggedTemplateExpressionTag } from "./is-iife-callee-or-tagged-template-expression-tag.js";
import { isTypeCastComment } from "./is-type-cast-comment.js";
import { isJsxElement, isUnionType } from "./node-types.js";
import { stripComments } from "./strip-comments.js";

/**
@import AstPath from "../../common/ast-path.js";
@import {Comment, Node} from "../types/estree.js";
*/

const tsSuppressionCommentRegex = /^\s*@ts-(?:ignore|expect-error)\b/;

/**
 * @param {Comment} comment
 * @returns {boolean}
 */
function isTsSuppressionComment(comment) {
  return tsSuppressionCommentRegex.test(comment.value);
}

/**
 * @param {Comment} comment
 * @param {Node} node
 * @param {*} options
 * @returns {boolean}
 */
function isLeadingCommentInsideParentheses(comment, node, options) {
  if (
    isTypeCastComment(comment) ||
    !(isLineComment(comment) || isTsSuppressionComment(comment)) ||
    !(
      hasNewline(options.originalText, locEnd(comment)) ||
      hasNewlineInRange(
        options.originalText,
        locStart(comment),
        locEnd(comment),
      )
    )
  ) {
    return false;
  }

  const commentStart = locStart(comment);
  const commentEnd = locEnd(comment);
  const nodeStart = locStart(node);
  if (commentEnd > nodeStart) {
    return false;
  }

  const strippedText = stripComments(options);
  return (
    strippedText.slice(commentEnd, nodeStart).trim().length === 0 &&
    strippedText.slice(0, commentStart).trimEnd().endsWith("(")
  );
}

/**
 * @param {AstPath} path
 * @param {*} options
 * @returns {boolean}
 */
function hasLeadingCommentInsideParentheses(path, options) {
  const { node, parent } = path;
  if (
    isIgnored(path) ||
    isUnionType(node) ||
    isJsxElement(node) ||
    parent?.type === "UnaryExpression" ||
    isIifeCalleeOrTaggedTemplateExpressionTag(path) ||
    !Array.isArray(options[commentsPropertyInOptions])
  ) {
    return false;
  }

  return hasComment(node, CommentCheckFlags.Leading, (comment) =>
    isLeadingCommentInsideParentheses(comment, node, options),
  );
}

export {
  hasLeadingCommentInsideParentheses,
  isLeadingCommentInsideParentheses,
};
