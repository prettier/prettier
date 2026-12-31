import { hardline, join } from "../../document/index.js";
import { locEnd, locStart } from "../loc.js";

function printBlockString(node, isDescription) {
  const lines = node.value.replaceAll('"""', String.raw`\"""`).split("\n");
  if (lines.length === 1) {
    const [line] = lines;
    if (!isDescription && line !== line.trim()) {
      // Moving the value onto its own line can strip significant indentation.
      const needsNewline = line.endsWith('"') || line.endsWith("\\");
      return ['"""', line, needsNewline ? hardline : "", '"""'];
    }
    lines[0] = line.trim();
  }

  if (lines.every((line) => line === "")) {
    lines.length = 0;
  }

  return join(hardline, ['"""', ...lines, '"""']);
}

function printStringValue(path, options /* , print */) {
  const { node } = path;
  if (node.block) {
    return printBlockString(node, path.key === "description");
  }

  return options.originalText.slice(locStart(node), locEnd(node));
}

export { printStringValue };
