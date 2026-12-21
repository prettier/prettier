import {
  group,
  ifBreak,
  indent,
  join,
  softline,
} from "../../document/index.js";
import { printSequence } from "./sequence.js";

function printArgumentsLike(path, options, print, property) {
  const { node } = path;
  if (!node[property]) {
    return "";
  }

  return group([
    "(",
    indent([
      softline,
      join(
        [ifBreak("", ", "), softline],
        printSequence(path, options, print, property),
      ),
    ]),
    softline,
    ")",
  ]);
}

function printArguments(path, options, print) {
  return printArgumentsLike(path, options, print, "arguments");
}

function printVariableDefinitions(path, options, print) {
  return printArgumentsLike(path, options, print, "variableDefinitions");
}

export { printArguments, printVariableDefinitions };
