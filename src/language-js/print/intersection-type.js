import { group, hardline, indent, line } from "../../document/index.js";
import { printCommentsSeparately } from "../../main/comments/print.js";
import getNextNonSpaceNonCommentCharacterIndex from "../../utilities/get-next-non-space-non-comment-character-index.js";
import { locEnd, locStart } from "../location/index.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { isObjectType } from "../utilities/node-types.js";

/** @import {Doc} from "../../document/index.js" */

// `TSIntersectionType` and `IntersectionTypeAnnotation`
function printIntersectionType(path, options, print) {
  const isOperatorAtStart = options.experimentalOperatorPosition === "start";
  let wasIndented = false;
  return group(
    path.map(({ isFirst, previous, node, index }) => {
      let doc = print();
      /** @type {Doc} */
      let commentsBeforeOperator = "";
      /** @type {Doc} */
      let leadingComments = "";
      if (isOperatorAtStart) {
        const operatorIndex =
          (!isFirst &&
            getNextNonSpaceNonCommentCharacterIndex(
              options.originalText,
              locEnd(previous),
            )) ||
          -1;
        const isBeforeOperator = (comment) => locStart(comment) < operatorIndex;
        commentsBeforeOperator = printCommentsSeparately(path, options, {
          filter: isBeforeOperator,
        }).leading;
        const { leading, trailing } = printCommentsSeparately(path, options, {
          filter: (comment) => !isBeforeOperator(comment),
        });
        leadingComments = leading;
        doc = [doc, trailing];
      }

      if (isFirst) {
        return [leadingComments, doc];
      }

      const currentIsObjectType = isObjectType(node);
      const previousIsObjectType = isObjectType(previous);

      if (commentsBeforeOperator) {
        if (currentIsObjectType) {
          wasIndented = true;
        }
        return indent([
          hardline,
          commentsBeforeOperator,
          "& ",
          leadingComments,
          doc,
        ]);
      }

      // If both are objects, don't indent
      if (previousIsObjectType && currentIsObjectType) {
        doc = [leadingComments, doc];
        return [" & ", wasIndented ? indent(doc) : doc];
      }

      const hasOwnLineComment = hasLeadingOwnLineComment(
        options.originalText,
        node,
      );
      if (
        // If no object is involved, go to the next line if it breaks
        (!previousIsObjectType && !currentIsObjectType) ||
        hasOwnLineComment
      ) {
        if (isOperatorAtStart) {
          return indent([line, "& ", leadingComments, doc]);
        }
        return indent([" &", line, doc]);
      }

      // If you go from object to non-object or vis-versa, then inline it
      if (index > 1) {
        wasIndented = true;
      }

      doc = [leadingComments, doc];
      return [" & ", index > 1 ? indent(doc) : doc];
    }, "types"),
  );
}

export { printIntersectionType };
