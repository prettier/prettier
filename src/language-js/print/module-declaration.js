import { group } from "../../document/index.js";
import { locEnd, locStart } from "../location/index.js";
import { stripComments } from "../utilities/strip-comments.js";
import { printDeclareToken, printSemicolon } from "./miscellaneous.js";
import { printModuleAttributes } from "./object.js";

function printModuleDeclarationKind(node) {
  if (node.type === "DeclareModule") {
    return "module";
  }

  if (node.type === "DeclareNamespace") {
    return node.global ? "" : (node.keyword ?? "namespace");
  }

  if (node.type === "TSModuleDeclaration") {
    return node.kind === "global" ? "" : node.kind;
  }
}

function shouldPrintModuleAttributes(node, options) {
  if (node.type !== "TSModuleDeclaration") {
    return false;
  }

  // Currently, `oxc` emits an empty array when there is `with {}`, other parsers may implement differently
  if (options.parser === "oxc-ts") {
    return Array.isArray(node.attributes);
  }

  const text = stripComments(options).slice(
    locEnd(node.id),
    node.body ? locStart(node.body) : locEnd(node),
  );

  return text.trimStart().startsWith("with");
}

/*
- `TSModuleDeclaration` (TypeScript)
- `DeclareModule` (Flow)
- `DeclareNamespace` (Flow)
*/
function printModuleDeclaration(path, options, print) {
  const { node } = path;
  const kind = printModuleDeclarationKind(node);

  const parts = [printDeclareToken(path), kind ? `${kind} ` : "", print("id")];

  if (shouldPrintModuleAttributes(node, options)) {
    parts.push(" with ", printModuleAttributes(path, options, print));
  }

  if (node.body) {
    parts.push(" ", group(print("body")));
  } else {
    parts.push(printSemicolon(options));
  }

  return parts;
}

export { printModuleDeclaration };
