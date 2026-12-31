import {
  group,
  hardline,
  indent,
  label,
  lineSuffixBoundary,
  softline,
} from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import hasNewline from "../../utilities/has-newline.js";
import isPreviousLineEmpty from "../../utilities/is-previous-line-empty.js";
import { skipSpaces } from "../../utilities/skip.js";
import skipNewline from "../../utilities/skip-newline.js";
import { locEnd, locStart } from "../location/index.js";
import { getCallArguments } from "../utilities/call-arguments.js";
import { isBlockComment } from "../utilities/comment-types.js";
import { CommentCheckFlags, getComments } from "../utilities/comments.js";
import {
  isCallExpression,
  isChainElementWrapper,
  isMemberExpression,
  isNonNullExpression,
  isNumericLiteral,
} from "../utilities/node-types.js";
import { stripChainElementWrappers } from "../utilities/strip-chain-element-wrappers.js";
import { printOptionalToken } from "./miscellaneous.js";

/**
@import {Doc} from "../../document/index.js"
*/

const isCallExpressionWithArguments = (node) =>
  isCallExpression(node) && getCallArguments(node).length > 0;

function shouldInlineNewExpressionCallee(path) {
  let { node: child, ancestors } = path;
  for (const ancestor of ancestors) {
    if (!(
      (isMemberExpression(ancestor) && ancestor.object === child) ||
      (isNonNullExpression(ancestor) && ancestor.expression === child)
    )) {
      return ancestor.type === "NewExpression" && ancestor.callee === child;
    }

    child = ancestor;
  }

  return false;
}

function printMemberExpression(path, options, print) {
  const objectDoc = print("object");
  const lookupDoc = printMemberLookup(path, options, print);
  const { node } = path;

  const danglingComments = getComments(node, CommentCheckFlags.Dangling);
  if (danglingComments.length > 0) {
    const hasEmptyLineBeforeComment = isPreviousLineEmpty(
      options.originalText,
      locStart(danglingComments[0]),
    );
    return label(objectDoc.label, [
      objectDoc,
      group(
        indent([
          hardline,
          hasEmptyLineBeforeComment ? hardline : "",
          lookupDoc,
        ]),
      ),
    ]);
  }

  const firstNonMemberParent = path.findAncestor(
    (node) => !(isMemberExpression(node) || isNonNullExpression(node)),
  );
  const firstNonChainElementWrapperParent = path.findAncestor(
    (node) => !isChainElementWrapper(node),
  );

  const shouldInline =
    firstNonMemberParent.type === "BindExpression" ||
    (firstNonMemberParent.type === "AssignmentExpression" &&
      firstNonMemberParent.left.type !== "Identifier") ||
    shouldInlineNewExpressionCallee(path) ||
    node.computed ||
    (node.object.type === "Identifier" &&
      node.property.type === "Identifier" &&
      !isMemberExpression(firstNonChainElementWrapperParent)) ||
    ((firstNonChainElementWrapperParent.type === "AssignmentExpression" ||
      firstNonChainElementWrapperParent.type === "VariableDeclarator") &&
      (isCallExpressionWithArguments(stripChainElementWrappers(node.object)) ||
        objectDoc.label?.memberChain));

  return label(objectDoc.label, [
    objectDoc,
    lineSuffixBoundary,
    shouldInline ? lookupDoc : group(indent([softline, lookupDoc])),
  ]);
}

function printTrailingBreakAfterMemberComment(comment, options) {
  const { originalText } = options;
  /** @type {Doc[]} */
  const parts = [
    isBlockComment(comment) && !hasNewline(originalText, locEnd(comment))
      ? " "
      : hardline,
  ];

  const index = skipNewline(
    originalText,
    skipSpaces(originalText, locEnd(comment)),
  );

  if (index !== false && hasNewline(originalText, index)) {
    parts.push(hardline);
  }

  return parts;
}

function printMemberDanglingComments(path, options) {
  const danglingComments = getComments(path.node, CommentCheckFlags.Dangling);
  if (danglingComments.length === 0) {
    return "";
  }

  return [
    printDanglingComments(path, options, {
      separator: ({ previous }) =>
        printTrailingBreakAfterMemberComment(previous, options),
    }),
    printTrailingBreakAfterMemberComment(danglingComments.at(-1), options),
  ];
}

function printMemberLookup(path, options, print) {
  const property = print("property");
  const { node } = path;
  const optional = printOptionalToken(path);
  const danglingComments = printMemberDanglingComments(path, options);

  if (!node.computed) {
    return [danglingComments, optional, ".", property];
  }

  if (!node.property || isNumericLiteral(node.property)) {
    return [danglingComments, optional, "[", property, "]"];
  }

  const lookup = group([
    optional,
    "[",
    indent([softline, property]),
    softline,
    "]",
  ]);
  return danglingComments ? [danglingComments, lookup] : lookup;
}

export { printMemberExpression, printMemberLookup };
