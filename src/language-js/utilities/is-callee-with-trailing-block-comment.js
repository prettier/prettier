import { CommentCheckFlags, hasComment } from "./comments.js";
import isIgnored from "./is-ignored.js";

function isCalleeWithTrailingBlockComment(path) {
  const { node, key, parent } = path;
  return (
    key === "callee" &&
    (parent.type === "CallExpression" || parent.type === "NewExpression") &&
    !parent.optional &&
    !parent.typeArguments &&
    parent.arguments.length > 0 &&
    !isIgnored(path) &&
    hasComment(
      node,
      CommentCheckFlags.Trailing |
        CommentCheckFlags.Last |
        CommentCheckFlags.Block,
    )
  );
}

export { isCalleeWithTrailingBlockComment };
