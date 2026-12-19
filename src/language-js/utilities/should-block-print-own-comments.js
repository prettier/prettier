import { createTypeCheckFunction } from "./create-type-check-function.js";
import { hasNodeIgnoreComment } from "./has-node-ignore-comment.js";

/**
@import AstPath from "../../common/ast-path.js";
*/

const isControlFlowStatement = createTypeCheckFunction([
  "IfStatement",
  "WhileStatement",
  "DoWhileStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WithStatement",
]);

/**
@param {AstPath} path
@returns {boolean}
*/
function shouldBlockPrintOwnComments(path) {
  const { node, parent } = path;
  return (
    node.type === "BlockStatement" &&
    isControlFlowStatement(parent) &&
    !hasNodeIgnoreComment(node)
  );
}

export { shouldBlockPrintOwnComments };
