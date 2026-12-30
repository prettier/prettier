import * as assert from "#universal/assert";
import {
  group,
  hardline,
  indent,
  line,
  removeLines,
  softline,
} from "../../document/index.js";
import {
  printComments,
  printDanglingComments,
} from "../../main/comments/print.js";
import hasNewline from "../../utilities/has-newline.js";
import hasNewlineInRange from "../../utilities/has-newline-in-range.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { locEnd, locStart } from "../location/index.js";
import {
  CommentCheckFlags,
  getComments,
  hasComment,
} from "../utilities/comments.js";
import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { isNextLineEmpty } from "../utilities/is-next-line-empty.js";
import { isObjectType, isStringLiteral } from "../utilities/node-types.js";
import { stripComments } from "../utilities/strip-comments.js";
import { shouldHugTheOnlyParameter } from "./function-parameters.js";
import {
  printDanglingCommentsInList,
  printOptionalToken,
  printTrailingComma,
} from "./miscellaneous.js";
import { printTypeAnnotationProperty } from "./type-annotation.js";

/** @import {Doc} from "../../document/index.js" */

const isPrintingImportAttributes = createTypeCheckFunction([
  "ImportDeclaration",
  "ExportDefaultDeclaration",
  "ExportNamedDeclaration",
  "ExportAllDeclaration",
  "DeclareExportDeclaration",
  "DeclareExportAllDeclaration",
  "TSModuleDeclaration",
]);

/*
- `ObjectExpression`
- `ObjectPattern`
- `ImportDeclaration`
- `ExportDefaultDeclaration`
- `ExportNamedDeclaration`
- `ExportAllDeclaration`
- `ImportNamespaceSpecifier`
- `ExportNamespaceSpecifier`
- `EnumBody` (Flow)
- `DeclareExportDeclaration` (Flow)
- `DeclareExportAllDeclaration` (Flow)
- `TSEnumDeclaration` (TypeScript)
- `TSModuleDeclaration` (TypeScript)
*/
function printObjectLike(
  path,
  options,
  print,
  { property, shouldBreakAfterOpeningBrace, printOwnComments = false },
) {
  const { node } = path;
  const children = node[property];
  const shouldBreak = shouldBreakAfterOpeningBrace(path, children, options);

  /** @type {Doc[]} */
  let separatorParts = [];
  const parts = children
    ? path.map(({ node }) => {
        let printed = print();
        if (printOwnComments && hasComment(node)) {
          printed = printComments(path, printed, options, {
            breakInlineBlockComment: true,
          });
        }
        const result = [...separatorParts, printed];
        separatorParts = [",", line];
        if (isNextLineEmpty(node, options)) {
          separatorParts.push(hardline);
        }
        return result;
      }, property)
    : [];

  const hasUnknownMembers = node.type === "EnumBody" && node.hasUnknownMembers;
  if (hasUnknownMembers) {
    let printed;
    if (hasComment(node, CommentCheckFlags.Dangling)) {
      const hasLineComments = hasComment(node, CommentCheckFlags.Line);
      const printedDanglingComments = printDanglingComments(path, options);
      printed = [
        printedDanglingComments,
        hasLineComments ||
        hasNewline(options.originalText, locEnd(getComments(node).at(-1)))
          ? hardline
          : line,
        "...",
      ];
    } else {
      printed = ["..."];
    }
    parts.push([...separatorParts, ...printed]);
  }

  const canHaveTrailingSeparator = !(
    hasUnknownMembers || children?.at(-1)?.type === "RestElement"
  );

  let content;
  if (parts.length === 0) {
    content = group([
      "{",
      printDanglingCommentsInList(path, options),
      "}",
      printOptionalToken(path),
      printTypeAnnotationProperty(path, print),
    ]);
  } else {
    const spacing = options.bracketSpacing ? line : softline;
    content = [
      "{",
      indent([spacing, ...parts]),
      canHaveTrailingSeparator ? printTrailingComma(options) : "",
      spacing,
      "}",
      printOptionalToken(path),
      printTypeAnnotationProperty(path, print),
    ];
  }

  // If we inline the object as first argument of the parent, we don't want
  // to create another group so that the object breaks before the return
  // type
  if (
    path.match(
      (node) =>
        node.type === "ObjectPattern" && !isNonEmptyArray(node.decorators),
      shouldHugTheOnlyParameter,
    ) ||
    (isObjectType(node) &&
      (path.match(
        undefined,
        (node, name) => name === "typeAnnotation",
        (node, name) => name === "typeAnnotation",
        shouldHugTheOnlyParameter,
      ) ||
        path.match(
          undefined,
          (node, name) =>
            node.type === "FunctionTypeParam" && name === "typeAnnotation",
          shouldHugTheOnlyParameter,
        ))) ||
    // Assignment printing logic (printAssignment) is responsible
    // for adding a group if needed
    (!shouldBreak &&
      path.match(
        (node) => node.type === "ObjectPattern",
        (node) =>
          node.type === "AssignmentExpression" ||
          node.type === "VariableDeclarator",
      ))
  ) {
    return content;
  }

  return group(content, { shouldBreak });
}

function hasNewLineAfterOpeningBrace(node, firstProperty, options) {
  const text = options.originalText;
  const firstPropertyStart = locStart(firstProperty);

  let openingBraceIndex = locStart(node);
  if (isPrintingImportAttributes(node)) {
    openingBraceIndex = stripComments(options).lastIndexOf(
      "{",
      firstPropertyStart,
    );
    /* c8 ignore next 3 */
    if (process.env.NODE_ENV !== "production") {
      assert.ok(openingBraceIndex !== -1);
    }
  }

  /* c8 ignore next 3 */
  if (process.env.NODE_ENV !== "production") {
    assert.equal(text.charAt(openingBraceIndex), "{");
  }

  return hasNewlineInRange(text, openingBraceIndex, firstPropertyStart);
}

function shouldBreakAfterOpeningBrace({ node }, children, options) {
  return (
    options.objectWrap === "preserve" &&
    isNonEmptyArray(children) &&
    hasNewLineAfterOpeningBrace(node, children[0], options)
  );
}

function printObjectExpression(path, options, print) {
  return printObjectLike(path, options, print, {
    property: "properties",
    shouldBreakAfterOpeningBrace,
    printOwnComments: true,
  });
}

function printObjectPattern(path, options, print) {
  return printObjectLike(path, options, print, {
    property: "properties",
    printOwnComments: true,
    shouldBreakAfterOpeningBrace: ({ parent }, children) =>
      parent.type !== "FunctionDeclaration" &&
      parent.type !== "FunctionExpression" &&
      parent.type !== "ArrowFunctionExpression" &&
      parent.type !== "ObjectMethod" &&
      parent.type !== "ClassMethod" &&
      parent.type !== "ClassPrivateMethod" &&
      parent.type !== "AssignmentPattern" &&
      parent.type !== "CatchClause" &&
      children.some(
        (property) =>
          property.value?.type === "ObjectPattern" ||
          property.value?.type === "ArrayPattern",
      ),
  });
}

function printEnumBody(path, options, print) {
  return printObjectLike(path, options, print, {
    property: "members",
    shouldBreakAfterOpeningBrace: () => true,
  });
}

const isSingleTypeImportAttributes = (node) => {
  const { attributes } = node;

  if (attributes?.length !== 1) {
    return false;
  }

  const [attribute] = attributes;
  const { type, key, value } = attribute;
  return (
    type === "ImportAttribute" &&
    ((key.type === "Identifier" && key.name === "type") ||
      (isStringLiteral(key) && key.value === "type")) &&
    isStringLiteral(value) &&
    !hasComment(attribute) &&
    !hasComment(key) &&
    !hasComment(value)
  );
};

function printModuleAttributes(path, options, print) {
  const attributesDoc = printObjectLike(path, options, print, {
    property: "attributes",
    shouldBreakAfterOpeningBrace,
  });

  if (isSingleTypeImportAttributes(path.node)) {
    return removeLines(attributesDoc);
  }

  return attributesDoc;
}

function printModuleExportsFilter(path, options, print) {
  return printObjectLike(path, options, print, {
    property: "exportsFilter",
    shouldBreakAfterOpeningBrace,
  });
}

function printRecordExpressionProperties(path, options, print) {
  return printObjectLike(path, options, print, {
    property: "properties",
    shouldBreakAfterOpeningBrace,
    printOwnComments: true,
  });
}

export {
  printEnumBody,
  printModuleAttributes,
  printModuleExportsFilter,
  printObjectExpression,
  printObjectPattern,
  printRecordExpressionProperties,
};
