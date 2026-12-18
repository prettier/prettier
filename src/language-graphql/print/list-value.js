import {
  group,
  ifBreak,
  indent,
  join,
  softline,
} from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";

function printListValue(path, options, print) {
  const { node } = path;
  const isEmpty = !isNonEmptyArray(node.values);
  return group([
    "[",
    printDanglingComments(path, options, { indent: true }),
    isEmpty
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
