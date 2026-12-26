import { group, hardline, indent } from "../../document/index.js";
import {
  printCommentsSeparately,
  printDanglingComments,
} from "../../main/comments/print.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { CommentCheckFlags, hasComment } from "../utilities/comments.js";
import { isNextLineEmpty } from "../utilities/is-next-line-empty.js";
import { isModuleDeclaration } from "../utilities/node-types.js";
import { shouldBlockPrintOwnComments } from "../utilities/should-block-print-own-comments.js";
import { printStatementSequence } from "./statement-sequence.js";

/** @import {Doc} from "../../document/index.js" */

/*
- `Program`
- `BlockStatement`
- `StaticBlock`
- `TSModuleBlock` (TypeScript)
*/
function printBlock(path, options, print) {
  const bodyDoc = printBlockBody(path, options, print);
  const { node, parent } = path;

  if (node.type === "Program" && parent?.type !== "ModuleExpression") {
    return bodyDoc ? [bodyDoc, hardline] : "";
  }

  const parts = [];

  if (node.type === "StaticBlock") {
    parts.push("static ");
  }

  const { leading: leadingComments, trailing: trailingComments } =
    hasComment(node) && shouldBlockPrintOwnComments(path)
      ? printCommentsSeparately(path, options)
      : { leading: "", trailing: "" };

  parts.push(leadingComments ? group([leadingComments, "{"]) : "{");
  if (bodyDoc) {
    parts.push(indent([hardline, bodyDoc]), hardline);
  } else {
    const parentParent = path.grandparent;
    if (!(
      parent.type === "ArrowFunctionExpression" ||
      parent.type === "FunctionExpression" ||
      parent.type === "FunctionDeclaration" ||
      parent.type === "ComponentDeclaration" ||
      parent.type === "HookDeclaration" ||
      parent.type === "ObjectMethod" ||
      parent.type === "ClassMethod" ||
      parent.type === "ClassPrivateMethod" ||
      parent.type === "ForStatement" ||
      parent.type === "WhileStatement" ||
      parent.type === "DoWhileStatement" ||
      parent.type === "DoExpression" ||
      parent.type === "ModuleExpression" ||
      (parent.type === "CatchClause" && !parentParent.finalizer) ||
      isModuleDeclaration(parent) ||
      parent.type === "MatchStatementCase" ||
      node.type === "StaticBlock"
    )) {
      parts.push(hardline);
    }
  }

  parts.push("}");

  if (trailingComments) {
    parts.push(trailingComments);
  }

  return parts;
}

/*
- `Program`
- `BlockStatement`
- `StaticBlock`
- `TSModuleBlock` (TypeScript)
*/
function printBlockBody(path, options, print) {
  const { node } = path;

  const hasDirectives = isNonEmptyArray(node.directives);
  const hasBody = node.body.some((node) => node.type !== "EmptyStatement");
  const hasDanglingComments = hasComment(node, CommentCheckFlags.Dangling);

  if (!hasDirectives && !hasBody && !hasDanglingComments) {
    return "";
  }

  const parts = [];
  // Babel
  if (hasDirectives) {
    parts.push(printStatementSequence(path, options, print, "directives"));

    if (hasBody || hasDanglingComments) {
      parts.push(hardline);
      if (isNextLineEmpty(node.directives.at(-1), options)) {
        parts.push(hardline);
      }
    }
  }

  if (hasBody) {
    parts.push(printStatementSequence(path, options, print, "body"));
  }

  if (hasDanglingComments) {
    parts.push(printDanglingComments(path, options));
  }

  return parts;
}

export { printBlock };
