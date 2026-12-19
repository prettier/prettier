import { group, hardline, indent, line } from "../../document/index.js";
import { hasLeadingOwnLineComment } from "../utilities/has-leading-own-line-comment.js";
import { isUnionType } from "../utilities/node-types.js";
import { printDeclareToken, printSemicolon } from "./miscellaneous.js";

/*
- `DeclareOpaqueType`(flow)
- `OpaqueType`(flow)
*/
function printOpaqueType(path, options, print) {
  const { node } = path;
  const parts = [
    printDeclareToken(path),
    "opaque type ",
    print("id"),
    print("typeParameters"),
  ];

  if (node.supertype) {
    parts.push(
      !isUnionType(node.supertype) &&
        hasLeadingOwnLineComment(options.originalText, node.supertype)
        ? [":", indent([hardline, print("supertype")])]
        : [": ", print("supertype")],
    );
  }

  if (node.lowerBound || node.upperBound) {
    const lowerAndUpperBoundParts = [];
    if (node.lowerBound) {
      lowerAndUpperBoundParts.push(
        indent([line, "super ", print("lowerBound")]),
      );
    }
    if (node.upperBound) {
      lowerAndUpperBoundParts.push(
        indent([line, "extends ", print("upperBound")]),
      );
    }
    parts.push(group(lowerAndUpperBoundParts));
  }

  if (node.impltype) {
    parts.push(
      !isUnionType(node.impltype) &&
        hasLeadingOwnLineComment(options.originalText, node.impltype)
        ? [" =", indent([hardline, print("impltype")])]
        : [" = ", print("impltype")],
    );
  }

  parts.push(printSemicolon(options));

  return parts;
}

export { printOpaqueType };
