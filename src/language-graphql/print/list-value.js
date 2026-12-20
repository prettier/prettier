import {
  group,
  ifBreak,
  indent,
  join,
  softline,
} from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";

/**
@import {
  ListValueNode as ListValue,
} from "graphql";
*/

function printListValue(path, options, print) {
  /** @type {{node: ListValue}} */
  const { node } = path;
  return group([
    "[",
    printDanglingComments(path, options, { indent: true }),
    node.values.length === 0
      ? ""
      : indent([
          softline,
          join([ifBreak("", ", "), softline], path.map(print, "values")),
        ]),
    softline,
    "]",
  ]);
}

export { printListValue };
