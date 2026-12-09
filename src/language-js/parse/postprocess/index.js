import * as assert from "#universal/assert";
import { commentsPropertyInOptions } from "../../../constants.js";
import {
  locEnd,
  locEndWithFullText,
  locStart,
  shouldAddContentEnd,
} from "../../location/index.js";
import { shouldIgnoredExportDeclarationOmitSemicolon } from "../../semicolon/should-omit-semicolon.js";
import {
  isBlockComment,
  isLineComment,
} from "../../utilities/comment-types.js";
import { createTypeCheckFunction } from "../../utilities/create-type-check-function.js";
import { getRaw } from "../../utilities/get-raw.js";
import { isTypeCastComment } from "../../utilities/is-type-cast-comment.js";
import { isExportDeclaration } from "../../utilities/node-types.js";
import { stripComments } from "../../utilities/strip-comments.js";
import { mergeNestledJsdocComments } from "./merge-nestled-jsdoc-comments.js";
import visitNode from "./visit-node.js";

/**
@import {Node, Comment, NodeMap} from "../../types/estree.js"
*/

const isNodeWithRaw = createTypeCheckFunction([
  // Babel
  "RegExpLiteral",
  "BigIntLiteral",
  "NumericLiteral",
  "StringLiteral",
  // "NullLiteral",
  // "BooleanLiteral",
  "DirectiveLiteral",

  // ESTree
  "Literal",
  "JSXText",
  "TemplateElement",

  // Flow
  "StringLiteralTypeAnnotation",
  "NumberLiteralTypeAnnotation",
  "BigIntLiteralTypeAnnotation",
]);

/**
@param {{
  text: string,
  astType?:
    | "espree"
    | "flow"
    | "meriyah"
    | "oxc-js"
    | "oxc-ts"
    | "yuku-js"
    | "yuku-ts"
    | "typescript"
}} options
*/
function postprocess(ast, options) {
  const { text, astType } = options;
  const { comments } = ast;

  mergeNestledJsdocComments(comments);

  // `InterpreterDirective` from babel parser and flow parser
  // Other parsers parse it as comment, babel treat it as comment too
  // https://github.com/babel/babel/issues/15116
  const program = ast.type === "File" ? ast.program : ast;
  if (program.interpreter) {
    comments.unshift(program.interpreter);
    delete program.interpreter;
  }

  if (ast.hashbang) {
    if (
      astType === "oxc-ts" ||
      astType === "yuku-js" ||
      astType === "yuku-ts"
    ) {
      comments.unshift(ast.hashbang);
    }
    delete ast.hashbang;
  }

  let typeCastCommentsEnds;

  /** @type {WeakSet<Node>} */
  const forXStatementInitializers = new WeakSet();

  ast = visitNode(ast, {
    onEnter(node) {
      if (!forXStatementInitializers.has(node)) {
        setContentEnd(node, comments, text);
      }

      const { type } = node;

      // Variable declarations in the head of a `for` loop never take a semicolon
      if (type === "ForStatement" && node.init) {
        forXStatementInitializers.add(node.init);
      } else if (type === "ForInStatement" || type === "ForOfStatement") {
        forXStatementInitializers.add(node.left);
      }

      switch (type) {
        case "ParenthesizedExpression": {
          const { expression } = node;
          const start = locStart(node);

          // Align range with `flow`
          if (expression.type === "TypeCastExpression") {
            expression.range = [start, locEnd(node)];
            return expression;
          }

          let shouldKeepParenthesizedExpression = false;
          if (astType !== "oxc-ts") {
            if (!typeCastCommentsEnds) {
              typeCastCommentsEnds = [];

              for (const comment of comments) {
                if (isTypeCastComment(comment)) {
                  typeCastCommentsEnds.push(locEnd(comment));
                }
              }
            }

            // Keep ParenthesizedExpression nodes only if they have Closure-style type cast comments.
            const previousCommentEnd = typeCastCommentsEnds.findLast(
              (end) => end <= start,
            );
            shouldKeepParenthesizedExpression =
              previousCommentEnd &&
              // check that there are only white spaces between the comment and the parenthesis
              text.slice(previousCommentEnd, start).trim().length === 0;
          }

          if (shouldKeepParenthesizedExpression) {
            return;
          }

          expression.extra = { ...expression.extra, parenthesized: true };
          return expression;
        }

        // `babel` still produces the legacy Flow enum bodies
        // https://github.com/facebook/flow/blob/HEAD/Changelog.md#03370
        case "EnumBooleanBody":
        case "EnumNumberBody":
        case "EnumBigIntBody":
        case "EnumStringBody":
        case "EnumSymbolBody":
          node.explicitType =
            node.explicitType || type === "EnumSymbolBody"
              ? type
                  .slice(
                    // `Enum`
                    4,
                    // `Body`
                    -4,
                  )
                  .toLowerCase()
              : null;
          node.type = "EnumBody";
          break;

        // This happened when use `oxc-parser` to parse `` `${foo satisfies bar}`; ``
        // https://github.com/oxc-project/oxc/issues/11313
        case "TemplateLiteral":
          /* c8 ignore next 3 */
          if (node.expressions.length !== node.quasis.length - 1) {
            throw new Error("Malformed template literal.");
          }
          break;

        case "TemplateElement":
          // `flow`, `typescript`, and `oxc`(with `{astType: 'ts'}`) follows the `espree` style positions
          // https://github.com/eslint/js/blob/5826877f7b33548e5ba984878dd4a8eac8448f87/packages/espree/lib/espree.js#L213
          if (
            astType === "flow" ||
            astType === "espree" ||
            astType === "typescript" ||
            astType === "oxc-ts" ||
            astType === "yuku-ts"
          ) {
            const start = locStart(node) + 1;
            const end = locEnd(node) - (node.tail ? 1 : 2);

            node.range = [start, end];
          }
          break;

        // remove redundant TypeScript nodes
        case "TSParenthesizedType":
          return node.typeAnnotation;

        // In Flow parser, it doesn't generate union/intersection types for single type
        case "TSUnionType":
        case "TSIntersectionType":
          if (node.types.length === 1) {
            return node.types[0];
          }
          break;

        // babel-flow
        case "TupleTypeAnnotation":
          if (node.types && !node.elementTypes) {
            node.elementTypes = node.types;
            delete node.types;
          }
          break;

        // Since flow@0.313.0 (reverted during 0.320.0~0.337.0), `TypeParameter.bound` is a bare type node without the `TypeAnnotation` wrapper
        // https://github.com/facebook/flow/blob/HEAD/Changelog.md#03130
        // https://github.com/facebook/flow/issues/9449
        case "TypeParameter":
          if (astType !== "flow" && node.bound?.type === "TypeAnnotation") {
            node.bound = node.bound.typeAnnotation;
          }
          break;

        // `babel-flow`
        case "GenericTypeAnnotation":
        case "ClassImplements":
        case "InterfaceExtends":
          if (
            astType !== "flow" &&
            node.typeParameters &&
            !node.typeArguments
          ) {
            node.typeArguments = node.typeParameters;
            delete node.typeParameters;
          }
          break;

        // `babel-flow`
        case "DeclareVariable":
          if (astType !== "flow" && !Array.isArray(node.declarations)) {
            node.kind ??= "var";
            node.declarations = [
              {
                type: "VariableDeclarator",
                id: node.id,
                range: [locStart(node.id), locEnd(node.id)],
              },
            ];
            delete node.id;
          }
          break;
      }
    },
    onLeave(node) {
      switch (node.type) {
        // Children can be parenthesized, need do this in `onLeave`
        case "LogicalExpression":
          // We remove unneeded parens around same-operator LogicalExpressions
          if (isUnbalancedLogicalTree(node)) {
            return rebalanceLogicalTree(node);
          }
          break;
      }

      /* c8 ignore next 3 */
      if (process.env.NODE_ENV !== "production") {
        assertRaw(node, text);
      }
    },
  });

  /* c8 ignore next 3 */
  if (process.env.NODE_ENV !== "production") {
    assertComments(comments, text);
  }
  return ast;
}

function isUnbalancedLogicalTree(node) {
  return (
    node.type === "LogicalExpression" &&
    node.right.type === "LogicalExpression" &&
    node.operator === node.right.operator
  );
}

function rebalanceLogicalTree(node) {
  if (!isUnbalancedLogicalTree(node)) {
    return node;
  }

  return rebalanceLogicalTree({
    type: "LogicalExpression",
    operator: node.operator,
    left: rebalanceLogicalTree({
      type: "LogicalExpression",
      operator: node.operator,
      left: node.left,
      right: node.right.left,
      range: [locStart(node.left), locEnd(node.right.left)],
    }),
    right: node.right.right,
    range: [locStart(node), locEnd(node)],
  });
}

/* c8 ignore next */
function assertComments(comments, text) {
  for (const comment of comments) {
    const commentText = text.slice(locStart(comment), locEnd(comment));

    if (isLineComment(comment)) {
      const openingMark = text.slice(
        0,
        text.startsWith("<--") || text.startsWith("-->") ? 3 : 2,
      );
      assert.ok(openingMark + comment.value, commentText);
      return;
    }

    if (isBlockComment(comment)) {
      // Flow
      const closingMark = commentText.endsWith("*-/") ? "*-/" : "*/";
      assert.equal("/*" + comment.value + closingMark, commentText);
      return;
    }

    throw new Error(`Unknown comment type '${comment.type}'.`);
  }
}

/* c8 ignore next */
function assertRaw(node, text) {
  if (!isNodeWithRaw(node)) {
    return;
  }

  const raw = node.type === "TemplateElement" ? node.value.raw : getRaw(node);
  assert.equal(raw, text.slice(locStart(node), locEnd(node)));
}

/**
@param {Node} node
@param {Comment[]} comments
@param {string} originalText
*/
function setContentEnd(node, comments, originalText) {
  if (
    !shouldAddContentEnd(node) ||
    (isExportDeclaration(node) &&
      shouldIgnoredExportDeclarationOmitSemicolon(node))
  ) {
    return;
  }

  let end = locEndWithFullText(node);
  if (originalText[end - 1] !== ";") {
    node.__contentEnd = end;
    return;
  }

  const text = stripComments({
    [commentsPropertyInOptions]: comments,
    originalText,
  });

  end -= 1;
  const textBeforeSemicolon = text.slice(locStart(node), end);
  const cleaned = textBeforeSemicolon.trimEnd();

  node.__contentEnd = end - (textBeforeSemicolon.length - cleaned.length);
}

export default postprocess;
