import { hardline } from "../../document/index.js";
import {
  INLINE_NODE_TYPES,
  INLINE_NODE_WRAPPER_TYPES,
  isPrettierIgnore,
  isSetextHeading,
} from "../utilities.js";

/**
 * @import AstPath from "../../common/ast-path.js"
 * @import {Doc} from "../../document/index.js"
 */

/**
 * @param {AstPath} path
 * @param {*} options
 * @param {() => Doc} print
 * @param {*} [events]
 * @return {Doc}
 */
function printChildren(path, options, print, events = {}) {
  const { processor = print } = events;

  const parts = [];

  path.each(() => {
    const result = processor(path);
    if (result !== false) {
      if (parts.length > 0 && shouldPrePrintHardline(path)) {
        parts.push(hardline);

        if (shouldPrePrintDoubleHardline(path, options)) {
          parts.push(hardline);
        }
      }

      parts.push(result);
    }
  }, "children");

  return parts;
}

function shouldPrePrintHardline({ node, parent }) {
  const isInlineNode =
    INLINE_NODE_TYPES.has(node.type) &&
    !(
      node.type === "liquidNode" && !INLINE_NODE_WRAPPER_TYPES.has(parent.type)
    );

  const isInlineHTML =
    node.type === "html" && INLINE_NODE_WRAPPER_TYPES.has(parent.type);

  return !isInlineNode && !isInlineHTML;
}

const SIBLING_NODE_TYPES = new Set(["listItem", "definition"]);

// Blockquote-only lines (e.g. `>`) end nested lists in the AST but still act as blank
// lines between blocks inside list items (prettier/prettier#20886).
const BLOCKQUOTE_ONLY_LINE = /^[ \t]*(?:>[ \t]*)+$/;

/**
 * @param {AstPath} path
 * @returns {boolean}
 */
function shouldPrePrintDoubleHardline(path, options) {
  const { node, previous, parent } = path;

  if (options.parser === "mdx") {
    if (
      isLooseListItemLegacy(previous, options) ||
      (node.type === "list" &&
        parent.type === "listItem" &&
        (previous.type === "code" ||
          // Preserve blank line before nested list within listItem (issue #17746)
          previous.type === "paragraph") &&
        previous.position.end.line + 1 < node.position.start.line)
    ) {
      return true;
    }
  } else {
    if (
      isSetextHeading(node) &&
      node.position.start.line < previous.position.end.line
    ) {
      return false;
    }

    if (
      isPreviousNodeLooseListItem(path, options) ||
      (node.type === "list" &&
        parent.type === "listItem" &&
        (previous.type === "code" ||
          // Preserve blank line before nested list within listItem (issue #17746)
          previous.type === "paragraph" ||
          // Most HTML blocks only end at a blank line,
          // without it the list becomes part of the HTML (issue #17738)
          previous.type === "html") &&
        previous.position.end.line + 1 < node.position.start.line)
    ) {
      return true;
    }
  }

  const isSequence = previous.type === node.type;
  const isSiblingNode = isSequence && SIBLING_NODE_TYPES.has(node.type);
  let isInTightListItem;
  if (options.parser === "mdx") {
    isInTightListItem =
      parent.type === "listItem" &&
      (node.type === "list" || !isLooseListItemLegacy(parent, options));
  } else {
    isInTightListItem =
      parent.type === "listItem" &&
      (node.type === "list" ||
        !path.callParent(() => isLooseListItem(path, options)));
  }
  const isPrevNodePrettierIgnore = isPrettierIgnore(previous) === "next";
  const isBlockHtmlWithoutBlankLineBetweenPrevHtml =
    node.type === "html" &&
    previous.type === "html" &&
    previous.position.end.line + 1 === node.position.start.line;
  const isBlockHtmlWithoutBlankLineBetweenPrevParagraph =
    options.parser !== "mdx" &&
    node.type === "html" &&
    previous.type === "paragraph" &&
    previous.position.end.line + 1 === node.position.start.line;
  const isHtmlDirectAfterListItem =
    node.type === "html" &&
    parent.type === "listItem" &&
    previous.type === "paragraph" &&
    previous.position.end.line + 1 === node.position.start.line;
  const isBlockLiquidWithoutBlankLine =
    (node.type === "liquidNode" || previous.type === "liquidNode") &&
    previous.position.end.line + 1 === node.position.start.line;

  return !(
    isSiblingNode ||
    isInTightListItem ||
    isPrevNodePrettierIgnore ||
    isBlockHtmlWithoutBlankLineBetweenPrevHtml ||
    isBlockHtmlWithoutBlankLineBetweenPrevParagraph ||
    isHtmlDirectAfterListItem ||
    isBlockLiquidWithoutBlankLine
  );
}

function isLooseListItemLegacy(node, options) {
  return (
    node.type === "listItem" &&
    (node.spread ||
      // Check if `listItem` ends with `\n`
      // since it can't be empty, so we only need check the last character
      options.originalText.charAt(node.position.end.offset - 1) === "\n")
  );
}

/**
 * @param {AstPath | {node: *, parent: *, next: *}} path
 * @param {*} options
 * @returns {boolean}
 */
function isLooseListItem(path, options) {
  const { node, parent, next } = path;
  return (
    node.type === "listItem" &&
    (node.spread ||
      (parent.type === "list" &&
        next?.type === "listItem" &&
        node.position.end.line + 1 < next.position.start.line) ||
      listItemHasLooseBlockquoteGap(node, options))
  );
}

/**
 * @param {*} listItem
 * @param {*} options
 * @returns {boolean}
 */
function listItemHasLooseBlockquoteGap(listItem, options) {
  const { children } = listItem;
  if (!children || children.length < 2) {
    return false;
  }

  const lines = options.originalText.split("\n");

  for (let index = 0; index < children.length - 1; index++) {
    const current = children[index];
    const next = children[index + 1];

    if (
      current.type !== "list" ||
      (next.type !== "paragraph" &&
        next.type !== "code" &&
        next.type !== "html")
    ) {
      continue;
    }

    if (current.position.end.line + 1 < next.position.start.line) {
      continue;
    }

    const lineBeforeNext = lines[next.position.start.line - 2];
    if (
      lineBeforeNext !== undefined &&
      BLOCKQUOTE_ONLY_LINE.test(lineBeforeNext)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * @param {AstPath} path
 * @param {*} options
 * @returns {boolean}
 */
function isPreviousNodeLooseListItem(path, options) {
  if (path.index === 0) {
    return false;
  }
  return isLooseListItem(
    {
      node: path.previous,
      parent: path.parent,
      next: path.node,
    },
    options,
  );
}

export { printChildren };
