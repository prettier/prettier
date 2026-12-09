import { shouldAddContentEnd } from "../location/index.js";

function shouldPrintSemicolon(node) {
  if (shouldAddContentEnd(node) && node.__contentEnd) {
    return true;
  }

  const { type } = node;

  if (
    type === "BreakStatement" ||
    type === "ContinueStatement" ||
    type === "DebuggerStatement"
  ) {
    return true;
  }

  if (type === "IfStatement") {
    return shouldPrintSemicolon(node.alternate ?? node.consequent);
  }

  if (
    type === "ForInStatement" ||
    type === "ForOfStatement" ||
    type === "ForStatement" ||
    type === "LabeledStatement" ||
    type === "WithStatement" ||
    type === "WhileStatement"
  ) {
    return shouldPrintSemicolon(node.body);
  }

  return false;
}

function shouldIgnoredNodePrintSemicolon(path) {
  return shouldPrintSemicolon(path.node);
}

export { shouldIgnoredNodePrintSemicolon };
