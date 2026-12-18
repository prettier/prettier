// @ts-expect-error -- Safe
import { Kind } from "graphql/language/kinds";
import { hardline, line } from "../../document/index.js";

function printDescription(path, options, print) {
  const { node } = path;
  if (!node.description) {
    return "";
  }

  const parts = [print("description")];
  if (node.kind === Kind.INPUT_VALUE_DEFINITION && !node.description.block) {
    parts.push(line);
  } else {
    parts.push(hardline);
  }

  return parts;
}

export { printDescription };
