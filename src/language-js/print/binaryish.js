import {
  align,
  cleanDoc,
  DOC_TYPE_ARRAY,
  DOC_TYPE_FILL,
  DOC_TYPE_GROUP,
  DOC_TYPE_LABEL,
  getDocType,
  group,
  indent,
  indentIfBreak,
  join,
  label,
  line,
  softline,
} from "../../document/index.js";
import { printComments } from "../../main/comments/print.js";
import { getOrInsertComputed } from "../../utilities/get-or-insert.js";
import { CommentCheckFlags, hasComment } from "../utilities/comments.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { hasNode } from "../utilities/has-node.js";
import { isBooleanTypeCoercion } from "../utilities/is-boolean-type-coercion.js";
import { isObjectProperty } from "../utilities/is-object-property.js";
import { isTypeCastComment } from "../utilities/is-type-cast-comment.js";
import {
  isAbstractPropertyDefinition,
  isArrayExpression,
  isBinaryish,
  isCallOrNewExpression,
  isJsxElement,
  isMemberExpression,
  isObjectExpression,
  isReturnOrThrowStatement,
  isUnaryLikeNode,
} from "../utilities/node-types.js";
import { shouldFlatten } from "../utilities/should-flatten.js";

/** @import {Doc} from "../../document/index.js" */

let uid = 0;

function isInlineLogicalExpression(node) {
  if (node.type !== "LogicalExpression") {
    return false;
  }

  if (!shouldInlineLogicalExpression(node)) {
    return false;
  }

  if (
    isBinaryish(node.left) &&
    shouldFlatten(node.operator, node.left.operator)
  ) {
    return isInlineLogicalExpression(node.left);
  }

  return true;
}

const topicReferenceCheckResult = new WeakMap();
const isHackStylePipeline = (path) =>
  path.node.type === "BinaryExpression" &&
  path.node.operator === "|>" &&
  getOrInsertComputed(topicReferenceCheckResult, path.root, () =>
    hasNode(path.node, (node) => node.type === "TopicReference"),
  );

/*
- `BinaryExpression`
- `LogicalExpression`
- `NGPipeExpression`(Angular)
*/
function printBinaryishExpression(path, options, print, args) {
  const { node, parent, grandparent, key } = path;
  const shouldHugCssInterpolation =
    args?.inCssInterpolation &&
    node.left.type !== "LogicalExpression" &&
    !hasComment(node) &&
    !hasComment(node.left) &&
    !hasComment(node.right) &&
    node.right.type === "TaggedTemplateExpression" &&
    print("right").label?.embeddedCss;
  const isInsideParenthesis =
    key !== "body" &&
    (parent.type === "IfStatement" ||
      parent.type === "WhileStatement" ||
      parent.type === "WithStatement" ||
      parent.type === "SwitchStatement" ||
      parent.type === "DoWhileStatement" ||
      parent.type === "MatchStatement" ||
      parent.type === "MatchExpression");

  const parts = printBinaryishExpressions(
    path,
    options,
    print,
    /* isNested */ false,
    isInsideParenthesis,
    shouldHugCssInterpolation,
  );

  //   if (
  //     this.hasPlugin("dynamicImports") && this.lookahead().type === tt.parenLeft
  //   ) {
  //
  // looks super weird, we want to break the children if the parent breaks
  //
  //   if (
  //     this.hasPlugin("dynamicImports") &&
  //     this.lookahead().type === tt.parenLeft
  //   ) {
  if (isInsideParenthesis) {
    return parts;
  }

  if (isHackStylePipeline(path)) {
    return group(parts);
  }

  // Break between the parens in
  // unaries or in a member or specific call expression, i.e.
  //
  //   (
  //     a &&
  //     b &&
  //     c
  //   ).call()
  if (
    (key === "callee" && isCallOrNewExpression(parent)) ||
    // `UnaryExpression` adds parentheses and indention when argument has comment
    (parent.type === "UnaryExpression" && !hasComment(node)) ||
    (isMemberExpression(parent) && !parent.computed)
  ) {
    return group([indent([softline, ...parts]), softline]);
  }

  // Avoid indenting sub-expressions in some cases where the first sub-expression is already
  // indented accordingly. We should indent sub-expressions where the first case isn't indented.
  const shouldNotIndent =
    (key === "argument" && isUnaryLikeNode(parent)) ||
    (parent.type === "JSXExpressionContainer" &&
      grandparent.type === "JSXAttribute") ||
    (node.operator !== "|" && parent.type === "JsExpressionRoot") ||
    (node.type !== "NGPipeExpression" &&
      ((parent.type === "NGRoot" && options.parser === "__ng_binding") ||
        (parent.type === "NGMicrosyntaxExpression" &&
          grandparent.type === "NGMicrosyntax" &&
          grandparent.body.length === 1))) ||
    (node === parent.body && parent.type === "ArrowFunctionExpression") ||
    (node !== parent.body && parent.type === "ForStatement") ||
    (parent.type === "ConditionalExpression" &&
      !isReturnOrThrowStatement(grandparent) &&
      !isCallOrNewExpression(grandparent)) ||
    parent.type === "TemplateLiteral" ||
    (key === "arguments" && isBooleanTypeCoercion(parent));

  const shouldIndentIfInlining =
    parent.type === "AssignmentExpression" ||
    parent.type === "VariableDeclarator" ||
    parent.type === "ClassProperty" ||
    parent.type === "PropertyDefinition" ||
    isAbstractPropertyDefinition(parent) ||
    parent.type === "ClassPrivateProperty" ||
    isObjectProperty(parent);

  if (
    shouldNotIndent ||
    isInlineLogicalExpression(node) ||
    (!shouldInlineLogicalExpression(node) && shouldIndentIfInlining)
  ) {
    return label(
      shouldHugCssInterpolation ? { hugCssInterpolation: true } : undefined,
      group(parts),
    );
  }

  // If the right part is a JSX node, we include it in a separate group to
  // prevent it breaking the whole chain, so we can print the expression like:
  //
  //   foo && bar && (
  //     <Foo>
  //       <Bar />
  //     </Foo>
  //   )

  const hasJsx = isJsxElement(node.right);

  const firstGroupIndex = parts.findIndex(
    (part) => getDocType(part) === DOC_TYPE_GROUP,
  );

  // Separate the leftmost expression, possibly with its leading comments.
  const headParts = parts.slice(
    0,
    firstGroupIndex === -1 ? 1 : firstGroupIndex + 1,
  );

  const rest = parts.slice(headParts.length, hasJsx ? -1 : undefined);

  const groupId = Symbol("logicalChain-" + ++uid);

  const chain = group(
    [
      // Don't include the initial expression in the indentation
      // level. The first item is guaranteed to be the first
      // left-most expression.
      ...headParts,
      indent(rest),
    ],
    { id: groupId },
  );

  if (!hasJsx) {
    return chain;
  }

  const jsxPart = parts.at(-1);
  return group([chain, indentIfBreak(jsxPart, { groupId })]);
}

// For binary expressions to be consistent, we need to group
// subsequent operators with the same precedence level under a single
// group. Otherwise they will be nested such that some of them break
// onto new lines but not all. Operators with the same precedence
// level should either all break or not. Because we group them by
// precedence level and the AST is structured based on precedence
// level, things are naturally broken up correctly, i.e. `&&` is
// broken before `+`.
function printBinaryishExpressions(
  path,
  options,
  print,
  isNested,
  isInsideParenthesis,
  shouldHugCssInterpolation = false,
) {
  const { node } = path;

  if (!isBinaryish(node)) {
    return [group(print())];
  }

  // Flatten left-associative chains without recursing into every left node.
  const flattenedLeft = [];
  let currentNode = node;
  while (isBinaryish(currentNode.left)) {
    const leftNode = currentNode.left;
    const operator =
      "operator" in currentNode ? currentNode.operator : undefined;
    const leftOperator = "operator" in leftNode ? leftNode.operator : undefined;
    if (!shouldFlatten(operator, leftOperator)) {
      break;
    }

    flattenedLeft.push("left");
    currentNode = leftNode;
  }

  /** @type {Doc[]} */
  let parts = [];
  for (let depth = flattenedLeft.length; depth >= 0; depth--) {
    parts = path.call(
      () =>
        printBinaryishExpressionPart(
          path,
          options,
          print,
          parts,
          isNested || depth !== 0,
          isInsideParenthesis,
          depth === 0 && shouldHugCssInterpolation,
        ),
      ...flattenedLeft.slice(0, depth),
    );
  }

  return parts;
}

function printBinaryishExpressionPart(
  path,
  options,
  print,
  parts,
  isNested,
  isInsideParenthesis,
  shouldHugCssInterpolation,
) {
  const { node } = path;

  // The innermost expression prints its left operand. Every outer expression
  // adds an operator and right operand to the already flattened parts.
  if (parts.length === 0) {
    parts.push(group(print("left")));
  }

  const shouldInline =
    shouldHugCssInterpolation || shouldInlineLogicalExpression(node);
  const rightNodeToCheckComments =
    node.right.type === "ChainExpression" ? node.right.expression : node.right;
  const lineBeforeOperator =
    (node.type === "NGPipeExpression" ||
      node.operator === "|>" ||
      isVueFilterSequenceExpression(path, options)) &&
    !hasLeadingOwnLineComment(options.originalText, rightNodeToCheckComments);
  const hasTypeCastComment = hasComment(
    rightNodeToCheckComments,
    CommentCheckFlags.Leading,
    isTypeCastComment,
  );
  const commentBeforeOperator =
    !hasTypeCastComment &&
    hasLeadingOwnLineComment(options.originalText, rightNodeToCheckComments);

  const operator = node.type === "NGPipeExpression" ? "|" : node.operator;
  const rightSuffix =
    node.type === "NGPipeExpression" && node.arguments.length > 0
      ? group(
          indent([
            softline,
            ": ",
            join(
              [line, ": "],
              path.map(() => align(2, group(print())), "arguments"),
            ),
          ]),
        )
      : "";

  /** @type {Doc} */
  let right;
  if (shouldInline) {
    right = [
      operator,
      hasLeadingOwnLineComment(options.originalText, rightNodeToCheckComments)
        ? indent([line, print("right"), rightSuffix])
        : [" ", print("right"), rightSuffix],
    ];
  } else {
    const rightContent = isHackStylePipeline(path)
      ? path.call(
          () =>
            printBinaryishExpressions(
              path,
              options,
              print,
              /* isNested */ true,
              isInsideParenthesis,
            ),
          "right",
        )
      : print("right");
    if (options.experimentalOperatorPosition === "start") {
      let comment = "";
      if (commentBeforeOperator) {
        switch (getDocType(rightContent)) {
          case DOC_TYPE_ARRAY:
            comment = rightContent[0];
            rightContent.shift();
            break;
          case DOC_TYPE_LABEL:
            comment = rightContent.contents[0];
            rightContent.contents.shift();
            break;
        }
      }
      right = [line, comment, operator, " ", rightContent, rightSuffix];
    } else {
      right = [
        lineBeforeOperator ? line : "",
        operator,
        lineBeforeOperator ? " " : line,
        rightContent,
        rightSuffix,
      ];
    }
  }

  // If there's only a single binary expression, we want to create a group
  // in order to avoid having a small right part like -1 be on its own line.
  const { parent } = path;
  const shouldBreak = hasComment(
    node.left,
    CommentCheckFlags.Trailing | CommentCheckFlags.Line,
  );
  const shouldGroup =
    shouldBreak ||
    (!(isInsideParenthesis && node.type === "LogicalExpression") &&
      parent.type !== node.type &&
      node.left.type !== node.type &&
      node.right.type !== node.type);
  if (shouldGroup) {
    right = group(right, { shouldBreak });
  }

  if (options.experimentalOperatorPosition === "start") {
    parts.push(shouldInline || commentBeforeOperator ? " " : "", right);
  } else {
    parts.push(lineBeforeOperator ? "" : " ", right);
  }

  // The root comments are already printed, but we need to manually print
  // the other ones since we don't call the normal print on BinaryExpression,
  // only for the left and right parts
  if (isNested && hasComment(node)) {
    const printed = cleanDoc(printComments(path, parts, options));
    /* c8 ignore next 3 */
    if (printed.type === DOC_TYPE_FILL) {
      return printed.parts;
    }

    return Array.isArray(printed) ? printed : [printed];
  }

  return parts;
}

function shouldInlineLogicalExpression(node) {
  if (node.type !== "LogicalExpression") {
    return false;
  }

  if (isObjectExpression(node.right) && node.right.properties.length > 0) {
    return true;
  }

  if (isArrayExpression(node.right) && node.right.elements.length > 0) {
    return true;
  }

  if (isJsxElement(node.right)) {
    return true;
  }

  return false;
}

const isBitwiseOrExpression = (node) =>
  node.type === "BinaryExpression" && node.operator === "|";

function isVueFilterSequenceExpression(path, options) {
  return (
    (options.parser === "__vue_expression" ||
      options.parser === "__vue_ts_expression") &&
    isBitwiseOrExpression(path.node) &&
    !path.hasAncestor(
      (node) =>
        !isBitwiseOrExpression(node) && node.type !== "JsExpressionRoot",
    )
  );
}

export { printBinaryishExpression, shouldInlineLogicalExpression };
