import { group, hardline, join, line } from "../../../document/index.js";
import { insideAtRuleNode } from "../../utilities/index.js";

function printSelectorRoot(path, options, print) {
  const isLessVariable =
    path.parent.type === "css-atrule" && path.parent.variable;
  return group([
    !isLessVariable && insideAtRuleNode(path, "custom-selector")
      ? [
          path.findAncestor((node) => node.type === "css-atrule")
            .customSelector,
          // `@custom-selector :--foo;` has no selector list after the name
          path.node.nodes.some((selector) => selector.nodes.length > 0)
            ? line
            : "",
        ]
      : "",
    join(
      [
        ",",
        isLessVariable ||
        insideAtRuleNode(path, ["extend", "custom-selector", "nest"])
          ? line
          : hardline,
      ],
      path.map(print, "nodes"),
    ),
  ]);
}

export { printSelectorRoot };
