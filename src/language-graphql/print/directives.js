import { group, indent, join, line, softline } from "../../document/index.js";
import { printArguments } from "./arguments.js";
import { printDescription } from "./description.js";

function printDirectiveDefinition(path, options, print) {
  return [
    printDescription(path, options, print),
    "directive ",
    "@",
    print("name"),
    printArguments(path, options, print),
    printDirectives(path, print),
    path.node.repeatable ? " repeatable" : "",
    " on ",
    ...join(" | ", path.map(print, "locations")),
  ];
}

function printDirectiveExtension(path, options, print) {
  return ["extend directive @", print("name"), printDirectives(path, print)];
}

function printDirectives(path, print) {
  const { node } = path;

  if (!node.directives) {
    return "";
  }

  const printed = join(line, path.map(print, "directives"));

  if (
    node.kind === "FragmentDefinition" ||
    node.kind === "OperationDefinition"
  ) {
    return group([line, printed]);
  }

  return [" ", group(indent([softline, printed]))];
}

export { printDirectiveDefinition, printDirectiveExtension, printDirectives };
