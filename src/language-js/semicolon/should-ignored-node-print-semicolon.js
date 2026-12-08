import { locEndWithFullText } from "../location/end-with-full-text.js";
import { shouldAddContentEnd } from "../location/index.js";
import { shouldOmitSemicolon } from "../print/module.js";
import { isForXStatementInitializer } from "../utilities/is-for-x-statement-initializer.js";

function shouldPrintSemicolon(node) {
  const { type } = node;

  if (
    (type === "ExportNamedDeclaration" ||
      type === "ExportDefaultDeclaration") &&
    node.declaration &&
    node.__contentEnd === locEndWithFullText(node)
  ) {
    return type === "ExportDefaultDeclaration"
      ? !shouldOmitSemicolon(node.declaration)
      : shouldPrintSemicolon(node.declaration);
  }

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
  return !isForXStatementInitializer(path) && shouldPrintSemicolon(path.node);
}

export { shouldIgnoredNodePrintSemicolon };
