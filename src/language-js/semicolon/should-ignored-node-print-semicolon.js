import { shouldAddContentEnd } from "../location/index.js";
import { shouldIgnoredNodeOmitSemicolon } from "./should-omit-semicolon.js";

function shouldPrintSemicolon(node) {
  const { type } = node;

  if (shouldAddContentEnd(node) && node.__contentEnd) {
    return true;
  }

  if (
    type === "BreakStatement" ||
    type === "ContinueStatement" ||
    type === "DebuggerStatement" ||
    type === "VariableDeclaration"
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
  return (
    !shouldIgnoredNodeOmitSemicolon(path) && shouldPrintSemicolon(path.node)
  );
}

export { shouldIgnoredNodePrintSemicolon };
