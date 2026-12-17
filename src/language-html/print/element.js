import {
  breakParent,
  dedentToRoot,
  group,
  ifBreak,
  indent,
  indentIfBreak,
  line,
  replaceEndOfLine,
  softline,
} from "../../document/index.js";
import htmlWhitespace from "../../utilities/html-whitespace.js";
import getNodeContent from "../utilities/get-node-content.js";
import {
  forceBreakContent,
  isPreLikeNode,
  isScriptLikeTag,
  shouldPreserveContent,
} from "../utilities/index.js";
import { isVueCustomBlock } from "../utilities/vue-sfc.js";
import { printChildren } from "./children.js";
import {
  isIgnoredNodeWithClosingTag,
  needsToBorrowLastChildClosingTagEndMarker,
  needsToBorrowParentClosingTagStartMarker,
  needsToBorrowPrevClosingTagEndMarker,
  printClosingTag,
  printOpeningTag,
} from "./tag.js";

function hasHuggableChildren({ children }) {
  if (children.length === 1) {
    return (
      children[0].kind === "interpolation" ||
      children[0].kind === "angularIcuExpression"
    );
  }

  if (children.length < 2 || children.length > 3) {
    return false;
  }

  const interpolation = children.find(
    (child) => child.kind === "interpolation",
  );
  return (
    interpolation !== undefined &&
    children.every(
      (child) =>
        child === interpolation ||
        (child.kind === "text" &&
          !child.hasLeadingSpaces &&
          !child.hasTrailingSpaces &&
          !htmlWhitespace.hasWhitespaceCharacter(child.value)),
    )
  );
}

function printElement(path, options, print) {
  const { node } = path;

  if (shouldPreserveContent(node, options)) {
    return [
      group(printOpeningTag(path, options, print)),
      replaceEndOfLine(getNodeContent(node, options)),
      ...printClosingTag(node, options),
    ];
  }
  /**
   * do not break:
   *
   *     <span>({{
   *         ~
   *       interpolation
   *     }})</span>
   *            ~
   *
   * exception: break if the opening tag breaks
   *
   *     <div
   *       long
   *           ~
   *       >{{
   *         interpolation
   *       }}</div
   *              ~
   *     >
   */
  const shouldHugContent =
    hasHuggableChildren(node) &&
    node.firstChild.isLeadingSpaceSensitive &&
    !node.firstChild.hasLeadingSpaces &&
    node.lastChild.isTrailingSpaceSensitive &&
    !node.lastChild.hasTrailingSpaces;

  const attrGroupId = Symbol("element-attr-group-id");

  const printTag = (doc) =>
    group([
      group(printOpeningTag(path, options, print), { id: attrGroupId }),
      doc,
      printClosingTag(node, options),
    ]);

  if (node.children.length === 0) {
    return printTag(
      node.hasDanglingSpaces && node.isDanglingSpaceSensitive ? line : "",
    );
  }

  const printChildrenDoc = (childrenDoc) => {
    if (shouldHugContent) {
      return indentIfBreak(childrenDoc, { groupId: attrGroupId });
    }
    if (
      (isScriptLikeTag(node, options) || isVueCustomBlock(node, options)) &&
      node.parent.kind === "root" &&
      options.parser === "vue" &&
      !options.vueIndentScriptAndStyle
    ) {
      return childrenDoc;
    }
    return indent(childrenDoc);
  };

  const printLineBeforeChildren = () => {
    if (shouldHugContent) {
      return ifBreak(softline, "", { groupId: attrGroupId });
    }
    if (
      node.firstChild.hasLeadingSpaces &&
      node.firstChild.isLeadingSpaceSensitive
    ) {
      return line;
    }
    if (
      node.firstChild.kind === "text" &&
      node.isWhitespaceSensitive &&
      node.isIndentationSensitive
    ) {
      return dedentToRoot(softline);
    }
    return softline;
  };

  const printLineAfterChildren = () => {
    const needsToBorrow = node.next
      ? needsToBorrowPrevClosingTagEndMarker(node.next)
      : needsToBorrowLastChildClosingTagEndMarker(node.parent);
    if (needsToBorrow) {
      if (
        node.lastChild.hasTrailingSpaces &&
        node.lastChild.isTrailingSpaceSensitive
      ) {
        return " ";
      }
      return "";
    }
    if (
      isPreLikeNode(node) &&
      needsToBorrowParentClosingTagStartMarker(node.lastChild)
    ) {
      return "";
    }
    /**
     *     <span><!-- prettier-ignore --><br></span>
     *                                       ~
     */
    if (
      isIgnoredNodeWithClosingTag(node.lastChild) &&
      node.lastChild.isTrailingSpaceSensitive &&
      !node.lastChild.hasTrailingSpaces &&
      !needsToBorrowParentClosingTagStartMarker(node.lastChild)
    ) {
      return "";
    }
    if (shouldHugContent) {
      return ifBreak(softline, "", { groupId: attrGroupId });
    }
    if (
      node.lastChild.hasTrailingSpaces &&
      node.lastChild.isTrailingSpaceSensitive
    ) {
      return line;
    }
    if (
      (node.lastChild.kind === "comment" ||
        (node.lastChild.kind === "text" &&
          node.isWhitespaceSensitive &&
          node.isIndentationSensitive)) &&
      new RegExp(
        String.raw`\n[\t ]{${options.tabWidth * (path.ancestors.length - 1)}}$`,
      ).test(node.lastChild.value)
    ) {
      return "";
    }
    return softline;
  };

  return printTag([
    forceBreakContent(node) ? breakParent : "",
    printChildrenDoc([
      printLineBeforeChildren(),
      printChildren(path, options, print),
    ]),
    printLineAfterChildren(),
  ]);
}

export { printElement };
