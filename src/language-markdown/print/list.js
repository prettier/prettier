import { align } from "../../document/index.js";
import {
  getNthListSiblingIndex,
  hasGitDiffFriendlyOrderedList,
  isIndentedCodeBlock,
} from "../utilities.js";
import { printChildren } from "./children.js";

/**
 * @import AstPath from "../../common/ast-path.js"
 * @import {Doc} from "../../document/index.js"
 */

// 999,999,999 is the maximum number that can be parsed as a list item number as intended in CommonMark
// https://spec.commonmark.org/0.31.2/#ordered-list-marker
const MAXIMUM_ORDERED_LIST_MARKER = 999_999_999;

/**
 * @param {AstPath} path
 * @param {*} options
 * @param {() => Doc} print
 * @return {Doc}
 */
function printList(path, options, print) {
  const { node } = path;
  const nthSiblingIndex = getNthListSiblingIndex(node, path.parent);

  const isGitDiffFriendlyOrderedList = hasGitDiffFriendlyOrderedList(
    node,
    options,
  );

  const minIndent = requiredIndent(path);

  return printChildren(path, options, print, {
    processor() {
      const prefix = getPrefix();
      const { node: childNode } = path;

      if (
        childNode.children.length === 2 &&
        childNode.children[1].type === "html" &&
        childNode.children[0].position.start.column !==
          childNode.children[1].position.start.column
      ) {
        return [prefix, printListItem(path, options, print, prefix)];
      }

      return [
        prefix,
        align(
          " ".repeat(prefix.length),
          printListItem(path, options, print, prefix),
        ),
      ];

      function getPrefix() {
        const rawPrefix = node.ordered
          ? (path.isFirst
              ? node.start
              : isGitDiffFriendlyOrderedList
                ? 1
                : Math.min(
                    node.start + path.index,
                    MAXIMUM_ORDERED_LIST_MARKER,
                  )) + (nthSiblingIndex % 2 === 0 ? ". " : ") ")
          : nthSiblingIndex % 2 === 0
            ? "- "
            : "* ";

        let prefix =
          node.isAligned && node.ordered
            ? alignListPrefix(rawPrefix, options)
            : rawPrefix;

        if (prefix.length >= minIndent) {
          return prefix;
        }

        prefix = prefix.trimEnd();
        const trailingSpaces = Math.min(minIndent - prefix.length, 4); // 5+ will cause indented code block
        if (trailingSpaces > 0) {
          prefix += " ".repeat(trailingSpaces);
        }
        const leadingSpaces = Math.min(minIndent - prefix.length, 3); // 4+ will cause indented code block
        if (leadingSpaces > 0) {
          prefix = " ".repeat(leadingSpaces) + prefix;
        }

        return prefix;
      }
    },
  });
}

function printListItem(path, options, print, listPrefix) {
  const { node } = path;
  const prefix = node.checked === null ? "" : node.checked ? "[x] " : "[ ] ";
  return [
    prefix,
    printChildren(path, options, print, {
      processor({ node, isFirst }) {
        if ((isFirst && node.type !== "list") || node.type === "html") {
          return align(" ".repeat(prefix.length), print());
        }

        if (node.type === "code" && node.isIndented) {
          return print();
        }

        const maxAlignment =
          4 - (listPrefix.length - listPrefix.trimEnd().length);
        const alignment = " ".repeat(
          clamp(options.tabWidth - listPrefix.length, 0, maxAlignment), // 4+ will cause indented code block
        );
        return [alignment, align(alignment, print())];
      },
    }),
  ];
}

/**
 * If the list is followed by an indented code block, its content has to be
 * indented deeper than the code block.
 * @param {AstPath} path
 * @return {number}
 */
function requiredIndent(path) {
  const { node, next } = path;
  if (!(next?.type === "code" && next.isIndented)) {
    return 0;
  }

  const lastItem = node.children.at(-1);
  if (
    !lastItem ||
    (lastItem.children.length === 0 && lastItem.checked === null)
  ) {
    return 0;
  }

  return getRequiredIndentForIndentedCodeBlock(next);
}

function getRequiredIndentForIndentedCodeBlock(codeNode) {
  const leadingSpaces = /^[ \t]*/.exec(codeNode.value)?.[0] ?? "";
  return (
    4 + // base indent of the code block
    // Conservatively count each tab as 4 columns because tabs inside containers
    // (e.g. `> `) can align to a 4-column stop up to 4 columns ahead.
    [...leadingSpaces].reduce(
      (count, char) => count + (char === "\t" ? 4 : 1),
      0,
    ) +
    1 // at least one space more than the code block
  );
}

function canListKeepFollowingIndentedCodeBlock(
  listNode,
  codeNode,
  options,
  parent,
) {
  if (
    parent?.type === "listItem" &&
    (parent.children[0]?.type === "list" || !parent.spread)
  ) {
    return false;
  }

  const lastItem = listNode.children.at(-1);
  if (
    !lastItem ||
    (lastItem.children.length === 0 && lastItem.checked === null)
  ) {
    return true;
  }

  if (
    listNode.children.some(
      (item) =>
        item.checked === null &&
        item.children[0]?.type === "code" &&
        isIndentedCodeBlock(item.children[0], options),
    )
  ) {
    return false;
  }

  const minIndent = getRequiredIndentForIndentedCodeBlock(codeNode);
  if (parent?.type === "listItem") {
    // Outer `printListItem` may add up to 3 alignment spaces before this nested
    // list, so none of its items may add leading spaces without risking 4+ total
    // spaces before a list marker.
    const minMarkerLength = listNode.ordered
      ? String(
          listNode.children.length > 1 &&
            hasGitDiffFriendlyOrderedList(listNode, options)
            ? Math.min(listNode.start, 1)
            : listNode.start,
        ).length + 1
      : 1;
    return minIndent <= minMarkerLength + 4;
  }

  const lastItemMarkerLength = listNode.ordered
    ? String(
        listNode.children.length === 1
          ? listNode.start
          : hasGitDiffFriendlyOrderedList(listNode, options)
            ? 1
            : Math.min(
                listNode.start + listNode.children.length - 1,
                MAXIMUM_ORDERED_LIST_MARKER,
              ),
      ).length + 1
    : 1;

  // A CommonMark list marker can have at most 3 leading spaces and 4 trailing spaces
  const maxContentColumn = 3 + lastItemMarkerLength + 4;
  return minIndent <= maxContentColumn;
}

/**
 * @param {AstPath} path
 * @param {*} options
 * @param {() => Doc} print
 * @return {Doc}
 */
function printListLegacy(path, options, print) {
  const { node } = path;
  const nthSiblingIndex = getNthListSiblingIndex(node, path.parent);

  const isGitDiffFriendlyOrderedList = hasGitDiffFriendlyOrderedList(
    node,
    options,
  );

  return printChildren(path, options, print, {
    processor() {
      const prefix = getPrefix();
      const { node: childNode } = path;

      if (
        childNode.children.length === 2 &&
        childNode.children[1].type === "html" &&
        childNode.children[0].position.start.column !==
          childNode.children[1].position.start.column
      ) {
        return [prefix, printListItemLegacy(path, options, print, prefix)];
      }

      return [
        prefix,
        align(
          " ".repeat(prefix.length),
          printListItemLegacy(path, options, print, prefix),
        ),
      ];

      function getPrefix() {
        const rawPrefix = node.ordered
          ? (path.isFirst
              ? node.start
              : isGitDiffFriendlyOrderedList
                ? 1
                : node.start + path.index) +
            (nthSiblingIndex % 2 === 0 ? ". " : ") ")
          : nthSiblingIndex % 2 === 0
            ? "- "
            : "* ";

        return (node.isAligned ||
          /* workaround for https://github.com/remarkjs/remark/issues/315 */ node.hasIndentedCodeblock) &&
          node.ordered
          ? alignListPrefix(rawPrefix, options)
          : rawPrefix;
      }
    },
  });
}

function printListItemLegacy(path, options, print, listPrefix) {
  const { node } = path;
  const prefix = node.checked === null ? "" : node.checked ? "[x] " : "[ ] ";
  return [
    prefix,
    printChildren(path, options, print, {
      processor({ node, isFirst }) {
        if (isFirst && node.type !== "list") {
          return align(" ".repeat(prefix.length), print());
        }

        if (node.type === "code" && node.isIndented) {
          return print();
        }

        const alignment = " ".repeat(
          clamp(options.tabWidth - listPrefix.length, 0, 3), // 4+ will cause indented code block
        );
        return [alignment, align(alignment, print())];
      },
    }),
  ];
}

function alignListPrefix(prefix, options) {
  const additionalSpaces = getAdditionalSpaces();
  return (
    prefix +
    " ".repeat(
      additionalSpaces >= 4 ? 0 : additionalSpaces, // 4+ will cause indented code block
    )
  );

  function getAdditionalSpaces() {
    const restSpaces = prefix.length % options.tabWidth;
    return restSpaces === 0 ? 0 : options.tabWidth - restSpaces;
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

export { canListKeepFollowingIndentedCodeBlock, printList, printListLegacy };
