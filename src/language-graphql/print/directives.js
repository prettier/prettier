import { group, indent, join, line, softline } from "../../document/index.js";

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

export { printDirectives };
