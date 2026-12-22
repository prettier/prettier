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
  ObjectValueNode as ObjectValue,
} from "graphql";
*/

function printObjectValue(path, options, print) {
  /** @type {{node: ObjectValue}} */
  const { node } = path;
  const isEmpty = node.fields.length === 0;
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
