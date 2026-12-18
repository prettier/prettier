import {
  group,
  ifBreak,
  indent,
  join,
  softline,
} from "../../document/index.js";
import { printDanglingComments } from "../../main/comments/print.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";

function printObjectValue(path, options, print) {
  const { node } = path;
  const isEmpty = !isNonEmptyArray(node.fields);
  const bracketSpace = options.bracketSpacing && !isEmpty ? " " : "";
  return group([
    "{",
    bracketSpace,
    printDanglingComments(path, options, { indent: true }),
    isEmpty
      ? ""
      : indent([
          softline,
          join([ifBreak("", ", "), softline], path.map(print, "fields")),
        ]),
    softline,
    ifBreak("", bracketSpace),
    "}",
  ]);
}

export { printObjectValue };
