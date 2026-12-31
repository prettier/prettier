import {
  align,
  group,
  hardline,
  ifBreak,
  indent,
  line,
  lineSuffixBoundary,
  softline,
} from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import hasNewline from "../../utilities/has-newline.js";
import hasNewlineInRange from "../../utilities/has-newline-in-range.js";
import { locEnd, locStart } from "../location/index.js";
import { isLineComment } from "../utilities/comment-types.js";
import {
  CommentCheckFlags,
  getComments,
  hasComment,
} from "../utilities/comments.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { hasNodeIgnoreComment } from "../utilities/has-node-ignore-comment.js";
import { isUnionType } from "../utilities/node-types.js";
import { stripComments } from "../utilities/strip-comments.js";
import { printAssignment } from "./assignment.js";
import { printClassMemberSemicolon } from "./class.js";

/**
@import {Doc} from "../../document/index.js"
*/

/**
 * @param {string | null} optional
 * @returns {string}
 */
function printFlowMappedTypeOptionalModifier(optional) {
  switch (optional) {
    case null:
      return "";
    case "PlusOptional":
      return "+?";
    case "MinusOptional":
      return "-?";
    case "Optional":
      return "?";
  }
}

function printFlowMappedTypeProperty(path, options, print) {
  const { node } = path;
  const hasTrailingVarianceComment = hasComment(
    node.variance,
    CommentCheckFlags.Trailing,
  );
  const hasTrailingVarianceLineComment = hasComment(
    node.variance,
    CommentCheckFlags.Trailing | CommentCheckFlags.Line,
  );
  const spaceAfterVariance =
    !hasTrailingVarianceLineComment &&
    (hasTrailingVarianceComment ||
      (node.variance &&
        node.variance.kind !== "plus" &&
        node.variance.kind !== "minus"))
      ? " "
      : "";
  return [
    group([
      node.variance
        ? [
            node.varianceOp ?? "",
            print("variance"),
            lineSuffixBoundary,
            spaceAfterVariance,
          ]
        : "",
      group([
        "[",
        indent([
          softline,
          print("keyTparam"),
          " in ",
          print("sourceType"),
          node.nameType ? [" as ", print("nameType")] : "",
        ]),
        softline,
        "]",
      ]),
      printFlowMappedTypeOptionalModifier(node.optional),
      ": ",
      print("propType"),
    ]),
    printClassMemberSemicolon(path, options),
  ];
}

/**
 * @param {string} tokenNode
 * @param {string} keyword
 * @returns {string}
 */
function printTypeScriptMappedTypeModifier(tokenNode, keyword) {
  if (tokenNode === "+" || tokenNode === "-") {
    return tokenNode + keyword;
  }

  return keyword;
}

function printTypeScriptMappedType(path, options, print) {
  const { node } = path;
  // Break after `{` like `printObject`
  let shouldBreak = false;
  if (options.objectWrap === "preserve") {
    const text = stripComments(options);
    // Skip `{`
    const start = locStart(node) + 1;
    const textAfter = text.slice(start);
    const nextTokenIndex = start + textAfter.search(/\S/);
    if (hasNewlineInRange(options.originalText, start, nextTokenIndex)) {
      shouldBreak = true;
    }
  }

  /** @type {Doc[]} */
  const danglingCommentsDoc = [];
  const danglingComments = getComments(node, CommentCheckFlags.Dangling);
  if (danglingComments.length > 0) {
    const lastComment = danglingComments.at(-1);
    const parts = /** @type {Doc[]} */ (printDanglingComments(path, options));
    danglingCommentsDoc.push(
      ...parts.slice(0, -1),
      group([
        parts.at(-1),
        isLineComment(lastComment) ||
        hasNewline(options.originalText, locEnd(lastComment))
          ? hardline
          : line,
      ]),
    );
  }

  const key = [print("key"), align(1, lineSuffixBoundary)];
  // Keep end-of-line ignores on unions in place. Moving one to its own line
  // would cause it to apply only to the first member of the union.
  const keyAndConstraint =
    hasLeadingOwnLineComment(options.originalText, node.constraint) &&
    !(isUnionType(node.constraint) && hasNodeIgnoreComment(node.constraint))
      ? printAssignment(path, options, print, key, " in", "constraint")
      : [key, " in ", print("constraint")];

  return group(
    [
      "{",
      indent([
        options.bracketSpacing ? line : softline,
        ...danglingCommentsDoc,
        group([
          node.readonly
            ? [
                printTypeScriptMappedTypeModifier(node.readonly, "readonly"),
                " ",
              ]
            : "",
          group([
            "[",
            indent([
              softline,
              keyAndConstraint,
              node.nameType ? [" as ", print("nameType")] : "",
            ]),
            softline,
            "]",
          ]),
          node.optional
            ? printTypeScriptMappedTypeModifier(node.optional, "?")
            : "",
          node.typeAnnotation ? ": " : "",
          print("typeAnnotation"),
        ]),
        options.semi ? ifBreak(";") : "",
      ]),
      options.bracketSpacing ? line : softline,
      "}",
    ],
    { shouldBreak },
  );
}

export { printFlowMappedTypeProperty, printTypeScriptMappedType };
