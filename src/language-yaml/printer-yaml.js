/** @import {Doc} from "../document/index.js" */

import {
  breakParent,
  dedent,
  fill,
  group,
  hardline,
  join,
  line,
  lineSuffix,
  literalline,
  markAsRoot,
  replaceEndOfLine,
} from "../document/index.js";
import isPreviousLineEmpty from "../utilities/is-previous-line-empty.js";
import UnexpectedNodeError from "../utilities/unexpected-node-error.js";
import embed from "./embed.js";
import getVisitorKeys from "./get-visitor-keys.js";
import { locEnd, locStart } from "./loc.js";
import { massageAstNode } from "./massage-ast/index.js";
import { insertPragma } from "./pragma.js";
import printBlock from "./print/block.js";
import {
  printFlowMapping,
  printFlowSequence,
} from "./print/flow-mapping-sequence.js";
import printMappingItem from "./print/mapping-item.js";
import {
  alignWithSpaces,
  markNextEmptyLinePrinted,
  printNextEmptyLine,
  shouldPrintEndComments,
} from "./print/misc.js";
import preprocess from "./print-preprocess.js";
import {
  endsWithBlockWithTrailingWhitespace,
  getFlowScalarLineContents,
  getLastDescendantNode,
  hasEndComments,
  hasLeadingComments,
  hasMiddleComments,
  hasPrettierIgnore,
  hasTrailingComment,
  hasTrailingContentWhitespace,
  isInlineNode,
  isLastDescendantNode,
  isNode,
} from "./utilities.js";

function genericPrint(path, options, print) {
  const { node } = path;

  /** @type {Doc[]} */
  const parts = [];

  if (node.type !== "mappingValue" && hasLeadingComments(node)) {
    parts.push([join(hardline, path.map(print, "leadingComments")), hardline]);
  }

  const tagAndAnchor = ["tag", "anchor"].filter((property) => node[property]);
  if (tagAndAnchor.length > 1) {
    tagAndAnchor.sort(
      (propertyA, propertyB) =>
        locStart(node[propertyA]) - locStart(node[propertyB]),
    );
  }

  for (const [index, property] of tagAndAnchor.entries()) {
    if (index > 0) {
      parts.push(" ");
    }

    parts.push(print(property));
  }

  /** @type {Doc} */
  let nextEmptyLine = "";

  if (
    isNode(node, [
      "mapping",
      "sequence",
      "comment",
      "directive",
      "mappingItem",
      "sequenceItem",
    ]) &&
    !isLastDescendantNode(path)
  ) {
    nextEmptyLine = printNextEmptyLine(path, options.originalText);
  }

  if (tagAndAnchor.length > 0) {
    if (isNode(node, ["sequence", "mapping"]) && !hasMiddleComments(node)) {
      parts.push(hardline);
    } else {
      parts.push(" ");
    }
  }

  if (hasMiddleComments(node)) {
    parts.push([
      node.middleComments.length === 1 ? "" : hardline,
      join(hardline, path.map(print, "middleComments")),
      hardline,
    ]);
  }

  if (hasPrettierIgnore(path)) {
    parts.push(
      replaceEndOfLine(
        options.originalText
          .slice(node.position.start.offset, node.position.end.offset)
          .trimEnd(),
      ),
    );
  } else {
    parts.push(group(printNode(path, options, print)));
  }

  if (hasTrailingComment(node) && !isNode(node, ["document", "documentHead"])) {
    parts.push(
      lineSuffix([
        node.type === "mappingValue" && !node.content ? "" : " ",
        path.parent.type === "mappingKey" &&
        path.getParentNode(2).type === "mapping" &&
        isInlineNode(node)
          ? ""
          : breakParent,
        print("trailingComment"),
      ]),
    );
  }

  if (shouldPrintEndComments(node)) {
    const endComments = alignWithSpaces(node.type === "sequenceItem" ? 2 : 0, [
      // Same as below, `hardline` would trim the whitespace of the block
      endsWithBlockWithTrailingWhitespace(node)
        ? markAsRoot(literalline)
        : hardline,
      join(
        hardline,
        path.map(
          ({ node }) => [
            isPreviousLineEmpty(options.originalText, locStart(node))
              ? hardline
              : "",
            print(),
          ],
          "endComments",
        ),
      ),
    ]);
    // End comments of a mapping value with an inline scalar value that sits
    // on the same line as its key (e.g. `a: property` followed by an
    // indented comment) belong to the mapping item, not to the value: the
    // value is printed inline, so without this the comments would be
    // indented as if they were part of the value.
    // https://github.com/prettier/prettier/issues/17734
    parts.push(
      shouldDedentMappingValueEndComments(path, options)
        ? dedent(endComments)
        : endComments,
    );
  }

  // `hardline` trims the trailing whitespace of the block, use `literalline`
  // (`markAsRoot` makes it indent like `hardline`) before `nextEmptyLine`
  if (
    isNode(node, ["mappingItem", "sequenceItem"]) &&
    !path.isLast &&
    endsWithBlockWithTrailingWhitespace(node)
  ) {
    parts.push(markAsRoot(literalline));
  }

  parts.push(nextEmptyLine);
  return parts;
}

function printNode(path, options, print) {
  const { node } = path;
  switch (node.type) {
    case "root": {
      const lastDescendantNode = getLastDescendantNode(node);
      const lastBlockUsesKeepChomping =
        isNode(lastDescendantNode, ["blockLiteral", "blockFolded"]) &&
        lastDescendantNode.chomping === "keep";
      const lastBlockPrintsTrailingLine =
        lastBlockUsesKeepChomping ||
        (isNode(lastDescendantNode, ["blockLiteral", "blockFolded"]) &&
          hasTrailingContentWhitespace(lastDescendantNode));
      const shouldPrintHardline = !lastBlockPrintsTrailingLine;
      const parts = [];
      let lastDocumentEndMarkerPrinted = false;
      let previousDocumentPrintsTrailingLine = false;
      path.each(({ node: document, isFirst, isLast }) => {
        if (!isFirst && !previousDocumentPrintsTrailingLine) {
          parts.push(hardline);
        }
        parts.push(print());
        const documentLastDescendantNode = getLastDescendantNode(document);
        const documentBlockPrintsTrailingLine =
          isNode(documentLastDescendantNode, ["blockLiteral", "blockFolded"]) &&
          (hasTrailingContentWhitespace(documentLastDescendantNode) ||
            (isLast && documentLastDescendantNode.chomping === "keep"));
        // Same as `genericPrint`, `hardline` would trim the whitespace
        if (documentBlockPrintsTrailingLine && !isLast) {
          parts.push(literalline);
        }
        const documentEndMarkerPrinted = shouldPrintDocumentEndMarker(path);
        lastDocumentEndMarkerPrinted = documentEndMarkerPrinted;
        if (documentEndMarkerPrinted) {
          if (!documentBlockPrintsTrailingLine) {
            parts.push(hardline);
          }

          parts.push("...");
          if (hasTrailingComment(document)) {
            parts.push(" ", print("trailingComment"));
          }
        }
        previousDocumentPrintsTrailingLine =
          documentBlockPrintsTrailingLine && !documentEndMarkerPrinted;
      }, "children");

      if (
        shouldPrintHardline ||
        (lastDocumentEndMarkerPrinted && !lastBlockUsesKeepChomping)
      ) {
        parts.push(hardline);
      }

      return parts;
    }
    case "document": {
      const parts = [];
      if (shouldPrintDocumentHeadEndMarker(path)) {
        if (node.head.children.length > 0 || node.head.endComments.length > 0) {
          parts.push(print("head"));
        }

        if (hasTrailingComment(node.head)) {
          parts.push(["---", " ", print(["head", "trailingComment"])]);
        } else {
          parts.push("---");
        }
      }

      if (shouldPrintDocumentBody(node)) {
        parts.push(print("body"));
      }

      return join(hardline, parts);
    }
    case "documentHead":
      return join(hardline, [
        ...path.map(print, "children"),
        ...path.map(print, "endComments"),
      ]);
    case "documentBody": {
      const { children, endComments } = node;
      /** @type {Doc} */
      let separator = "";
      if (children.length > 0 && endComments.length > 0) {
        const lastDescendantNode = getLastDescendantNode(node);
        // there's already a newline printed at the end of blockValue (chomping=keep, lastDescendant=true)
        if (isNode(lastDescendantNode, ["blockFolded", "blockLiteral"])) {
          // an extra newline for better readability
          if (lastDescendantNode.chomping !== "keep") {
            separator = [hardline, hardline];
          }
        } else {
          // Check if we need to preserve empty line before end comments
          const lastChild = children.at(-1);
          const shouldPreserveEmptyLine =
            isNode(lastChild, ["mapping"]) &&
            isPreviousLineEmpty(options.originalText, locStart(endComments[0]));

          if (shouldPreserveEmptyLine) {
            markNextEmptyLinePrinted(path, lastChild);
          }

          separator = shouldPreserveEmptyLine ? [hardline, hardline] : hardline;
        }
      }

      return [
        join(hardline, path.map(print, "children")),
        separator,
        join(hardline, path.map(print, "endComments")),
      ];
    }
    case "directive":
      return ["%", join(" ", [node.name, ...node.parameters])];
    case "comment":
      return ["#", node.value];
    case "alias":
      return ["*", node.value];
    case "tag":
      return options.originalText.slice(
        node.position.start.offset,
        node.position.end.offset,
      );
    case "anchor":
      return ["&", node.value];
    case "plain":
      return printFlowScalarContent(
        node.type,
        options.originalText.slice(
          node.position.start.offset,
          node.position.end.offset,
        ),
        options,
      );
    case "quoteDouble":
    case "quoteSingle": {
      const singleQuote = "'";
      const doubleQuote = '"';

      const raw = options.originalText.slice(
        node.position.start.offset + 1,
        node.position.end.offset - 1,
      );

      if (
        (node.type === "quoteSingle" && raw.includes("\\")) ||
        (node.type === "quoteDouble" && /\\[^"]/.test(raw))
      ) {
        // only quoteDouble can use escape chars
        // and quoteSingle do not need to escape backslashes
        const originalQuote =
          node.type === "quoteDouble" ? doubleQuote : singleQuote;
        return [
          originalQuote,
          printFlowScalarContent(node.type, raw, options),
          originalQuote,
        ];
      }

      if (raw.includes(doubleQuote)) {
        return [
          singleQuote,
          printFlowScalarContent(
            node.type,
            node.type === "quoteDouble"
              ? raw
                  // double quote needs to be escaped by backslash in quoteDouble
                  .replaceAll(String.raw`\"`, doubleQuote)
                  .replaceAll("'", singleQuote.repeat(2))
              : raw,
            options,
          ),
          singleQuote,
        ];
      }

      if (raw.includes(singleQuote)) {
        return [
          doubleQuote,
          printFlowScalarContent(
            node.type,
            node.type === "quoteSingle"
              ? // single quote needs to be escaped by 2 single quotes in quoteSingle
                raw.replaceAll("''", singleQuote)
              : raw,
            options,
          ),
          doubleQuote,
        ];
      }

      const quote = options.singleQuote ? singleQuote : doubleQuote;
      return [quote, printFlowScalarContent(node.type, raw, options), quote];
    }
    case "blockFolded":
    case "blockLiteral":
      return printBlock(path, options, print);

    case "mapping":
    case "sequence":
      return path.map(
        ({ node, isLast }) => [
          print(),
          // The line break is printed by the child, see `genericPrint`
          !isLast && !endsWithBlockWithTrailingWhitespace(node) ? hardline : "",
        ],
        "children",
      );
    case "sequenceItem":
      return ["- ", alignWithSpaces(2, node.content ? print("content") : "")];
    case "mappingKey":
    case "mappingValue":
      return !node.content ? "" : print("content");
    case "mappingItem":
    case "flowMappingItem":
      return printMappingItem(path, options, print);

    case "flowMapping":
      return printFlowMapping(path, options, print);
    case "flowSequence":
      return printFlowSequence(path, options, print);
    case "flowSequenceItem":
      return print("content");
    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "YAML");
  }
}

function shouldDedentMappingValueEndComments(path, options) {
  const { node } = path;

  // Only inline scalar values (`a: property`); flow collections (`{}`/`[]`),
  // block values and block mappings/sequences keep their comments indented
  // as part of the value.
  if (
    !isNode(node, ["mappingValue"]) ||
    !node.content ||
    !isNode(node.content, ["plain", "quoteSingle", "quoteDouble", "alias"])
  ) {
    return false;
  }

  // Only when the value sits on the same line as its key. When the value is
  // on its own line (e.g. after a trailing comment on the key, or with
  // explicit `? key` / `: value` syntax), the comments belong to the value
  // and keep its indentation.
  const keyContent = path.parent?.key?.content;
  if (!keyContent) {
    return false;
  }

  return !options.originalText
    .slice(locEnd(keyContent), locStart(node.content))
    .includes("\n");
}

function shouldPrintDocumentBody(document) {
  return document.body.children.length > 0 || hasEndComments(document.body);
}

function shouldPrintDocumentEndMarker(path) {
  const document = path.node;

  if (document.documentEndMarker) {
    return true;
  }

  /**
   *... # trailingComment
   */
  if (hasTrailingComment(document)) {
    return true;
  }

  if (path.isLast) {
    return false;
  }

  const nextDocument = path.next;

  return (
    /**
     * ...
     * %DIRECTIVE
     * ---
     */
    nextDocument.head.children.length > 0 ||
    /**
     * ...
     * # endComment
     * ---
     */
    hasEndComments(nextDocument.head)
  );
}

function shouldPrintDocumentHeadEndMarker(path) {
  const document = path.node;
  return (
    /**
     * ---
     * preserve the first document head end marker
     */
    document.directivesEndMarker ||
    /**
     * %DIRECTIVE
     * ---
     */
    document.head.children.length > 0 ||
    /**
     * # end comment
     * ---
     */
    hasEndComments(document.head) ||
    /**
     * --- # trailing comment
     */
    hasTrailingComment(document.head)
  );
}

function printFlowScalarContent(nodeType, content, options) {
  const lineContents = getFlowScalarLineContents(nodeType, content, options);
  return join(
    hardline,
    lineContents.map((lineContentWords) => fill(join(line, lineContentWords))),
  );
}

const printer = {
  preprocess,
  embed,
  print: genericPrint,
  massageAstNode,
  insertPragma,
  getVisitorKeys,
};

export default printer;
