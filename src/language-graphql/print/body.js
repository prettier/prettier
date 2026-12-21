import { hardline, indent, join } from "../../document/index.js";
import { printSequence } from "./sequence.js";

function printBody(path, options, print, property) {
  if (!path.node[property]) {
    return "";
  }

  return [
    " {",
    indent([
      hardline,
      join(hardline, printSequence(path, options, print, property)),
    ]),
    hardline,
    "}",
  ];
}

export { printBody };
