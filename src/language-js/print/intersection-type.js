import { group, indent, line } from "../../document/index.js";
import { printLeadingComments } from "../../main/comments/print.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { isObjectType } from "../utilities/node-types.js";

// `TSIntersectionType` and `IntersectionTypeAnnotation`
function printIntersectionType(path, options, print) {
  let wasIndented = false;
  return group(
    path.map((typePath) => {
      const { isFirst, previous, node, index } = typePath;
      if (
        !isFirst &&
        options.experimentalOperatorPosition === "start" &&
        !(isObjectType(previous) && isObjectType(node)) &&
        hasLeadingOwnLineComment(options.originalText, node)
      ) {
        // Keep leading comments before the operator so they remain attached
        // to this type when the formatted result is parsed again.
        const comments = printLeadingComments(typePath, options, {
          markPrinted: true,
        });
        return indent([line, comments, "& ", print()]);
      }

      const doc = print();
      if (isFirst) {
        return doc;
      }

      const currentIsObjectType = isObjectType(node);
      const previousIsObjectType = isObjectType(previous);

      // If both are objects, don't indent
      if (previousIsObjectType && currentIsObjectType) {
        return [" & ", wasIndented ? indent(doc) : doc];
      }

      if (
        // If no object is involved, go to the next line if it breaks
        (!previousIsObjectType && !currentIsObjectType) ||
        hasLeadingOwnLineComment(options.originalText, node)
      ) {
        if (options.experimentalOperatorPosition === "start") {
          return indent([line, "& ", doc]);
        }
        return indent([" &", line, doc]);
      }

      // If you go from object to non-object or vis-versa, then inline it
      if (index > 1) {
        wasIndented = true;
      }

      return [" & ", index > 1 ? indent(doc) : doc];
    }, "types"),
  );
}

export { printIntersectionType };
