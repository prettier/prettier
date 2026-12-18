import { hardline, indent, join } from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { printSequence } from "./sequence.js";

function printBody(path, options, print, property) {
  if (!isNonEmptyArray(path.node[property])) {
    return "";
  }

  return [
    " {",
    indent([
      hardline,
      join(hardline, printSequence(path, options, print, "fields")),
    ]),
    hardline,
    "}",
  ];
}

export { printBody };
