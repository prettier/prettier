import { hasJsxIgnoreComment } from "./has-jsx-ignore-comment.js";
import { hasNodeIgnoreComment } from "./has-node-ignore-comment.js";
import { isNodeInIgnoreRange } from "./is-node-in-ignore-range.js";

function isIgnored(path, options) {
  return (
    hasNodeIgnoreComment(path.node) ||
    hasJsxIgnoreComment(path) ||
    isNodeInIgnoreRange(path.node, options)
  );
}

export default isIgnored;
