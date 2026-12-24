import { hardline, join } from "../../document/index.js";
import { locEnd, locStart } from "../loc.js";

function printBlockString(node) {
  const lines = node.value.replaceAll('"""', String.raw`\"""`).split("\n");
  if (lines.length === 1) {
    lines[0] = lines[0].trim();
  }

  if (lines.every((line) => line === "")) {
    lines.length = 0;
  }

  return join(hardline, ['"""', ...lines, '"""']);
}

function printStringValue(path, options /* , print */) {
  const { node } = path;
  if (node.block) {
    return printBlockString(node);
  }

  return options.originalText.slice(locStart(node), locEnd(node));
}

export { printStringValue };
